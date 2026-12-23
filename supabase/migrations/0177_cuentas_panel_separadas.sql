-- Las cuentas del panel (comercios, cajeros, partners y administradores) quedan SEPARADAS de las de la app:
-- con el mismo correo son dos cuentas y dos contraseñas. La del panel usa un correo interno que sale del real
-- (misma fórmula que apps/partner/src/lib/cuenta.ts y la función panel-email) y guarda el real en app_metadata.correo.
--
-- Qué hace con las cuentas que ya existen: crea la cuenta del panel con LA MISMA contraseña de hoy y le pasa el
-- comercio, la caja o el perfil de partner. La cuenta de la app no se toca (pasos, puntos y canjes siguen igual).
-- Los administradores conservan su cuenta de la app como administradora y suman la del panel.
-- Se puede correr dos veces sin problema.

create or replace function public.correo_interno_panel(p_correo text)
returns text language sql immutable set search_path = public as $$
  select 'c.' || left(encode(sha256(convert_to(lower(btrim(p_correo)), 'UTF8')), 'hex'), 32) || '@panel.caminaapp.com';
$$;
revoke all on function public.correo_interno_panel(text) from public, anon, authenticated;

-- Registro de lo que se movió (para poder revisar o deshacer). Nadie lo lee desde afuera.
create table if not exists public.panel_account_map (
  old_id uuid primary key,
  new_id uuid not null,
  created_at timestamptz not null default now()
);
alter table public.panel_account_map enable row level security;
revoke all on public.panel_account_map from anon, authenticated;

do $$
declare
  r record;
  v_new uuid;
  v_interno text;
  v_meta jsonb;
begin
  for r in
    select u.id, lower(u.email) as correo, u.encrypted_password as clave, coalesce(u.raw_user_meta_data, '{}'::jsonb) as datos
      from auth.users u
     where u.email is not null
       and coalesce(u.raw_app_meta_data ->> 'panel', '') <> 'true'
       and u.id in (
         select owner_user_id from public.businesses where owner_user_id is not null
         union select user_id from public.business_staff where user_id is not null
         union select user_id from public.partners where user_id is not null
         union select user_id from public.app_admins
       )
       and not exists (select 1 from public.panel_account_map m where m.old_id = u.id)
  loop
    v_interno := public.correo_interno_panel(r.correo);
    select id into v_new from auth.users where lower(email) = v_interno and raw_app_meta_data ->> 'panel' = 'true';
    if v_new is null then
      -- Si alguien ocupó el correo interno por fuera (sin la marca del panel), se quita.
      delete from auth.users where lower(email) = v_interno;
      v_new := gen_random_uuid();
      v_meta := jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'panel', true, 'correo', r.correo);
      insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change, email_change_token_new)
      values ('00000000-0000-0000-0000-000000000000', v_new, 'authenticated', 'authenticated', v_interno, coalesce(r.clave, ''), now(),
        v_meta, jsonb_strip_nulls(jsonb_build_object('pending_business', r.datos -> 'pending_business', 'pending_partner', r.datos -> 'pending_partner')),
        now(), now(), '', '', '', '');
      insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at)
      values (gen_random_uuid(), v_new, v_new::text, 'email',
        jsonb_build_object('sub', v_new::text, 'email', v_interno, 'email_verified', true), now(), now());
      -- El estado de "correo verificado" pasa igual.
      insert into public.panel_email_verifications (user_id, email, created_at, verified_at)
      select v_new, r.correo, v.created_at, v.verified_at
        from public.panel_email_verifications v
       where v.user_id = r.id and lower(v.email) = r.correo;
    end if;

    update public.businesses set owner_user_id = v_new where owner_user_id = r.id;
    update public.business_staff set user_id = v_new where user_id = r.id;
    update public.partners set user_id = v_new where user_id = r.id;
    insert into public.app_admins (user_id) select v_new where exists (select 1 from public.app_admins where user_id = r.id)
      on conflict (user_id) do nothing;
    insert into public.panel_account_map (old_id, new_id) values (r.id, v_new);
  end loop;
end $$;

-- Lo que miraba el correo de la cuenta ahora mira el correo real.
create or replace function public.my_email_verified()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  with yo as (
    select u.id, lower(coalesce(u.raw_app_meta_data ->> 'correo', u.email)) as correo from auth.users u where u.id = auth.uid()
  )
  select case
    when not exists (
      select 1 from public.panel_email_verifications v join yo on yo.id = v.user_id and yo.correo = lower(v.email)
    ) then true
    else exists (
      select 1 from public.panel_email_verifications v join yo on yo.id = v.user_id and yo.correo = lower(v.email)
      where v.verified_at is not null
    )
  end;
$$;

-- Cajeros: la invitación se toma con el correo real. Una cuenta del panel tiene que tener ese correo comprobado
-- (código verificado, o haber entrado por el link que llegó a ese correo).
create or replace function public.claim_staff_invite() returns uuid as $$
declare
  v_email text := lower(coalesce(auth.jwt() -> 'app_metadata' ->> 'correo', auth.jwt() ->> 'email', ''));
  v_business uuid;
begin
  if auth.uid() is null or v_email = '' then
    return null;
  end if;
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'panel', '') <> 'true'
     or public.my_email_verified()
     or coalesce(auth.jwt() -> 'amr', '[]'::jsonb) @> '[{"method":"otp"}]'
     or coalesce(auth.jwt() -> 'amr', '[]'::jsonb) @> '[{"method":"recovery"}]' then
    update business_staff set user_id = auth.uid() where email = v_email and user_id is null;
  end if;
  select business_id into v_business from business_staff where user_id = auth.uid() order by created_at limit 1;
  return v_business;
end;
$$ language plpgsql security definer set search_path = public;
grant execute on function public.claim_staff_invite() to authenticated;

create or replace function public.add_staff(p_business_id uuid, p_email text) returns business_staff
language plpgsql security definer set search_path to 'public' as $$
declare
  r business_staff;
  v_email text := lower(btrim(p_email));
begin
  if not exists (select 1 from businesses where id = p_business_id and owner_user_id = auth.uid()) then
    raise exception 'No autorizado';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Escribe un correo válido.';
  end if;
  if (select count(*) from business_staff where business_id = p_business_id) >= 5 then
    raise exception 'Puedes tener hasta 5 cajeros.';
  end if;
  if exists (select 1 from businesses b join auth.users u on u.id = b.owner_user_id
              where b.id = p_business_id and lower(coalesce(u.raw_app_meta_data ->> 'correo', u.email)) = v_email) then
    raise exception 'Ese correo es el tuyo.';
  end if;
  insert into business_staff (business_id, email) values (p_business_id, v_email)
  on conflict (business_id, email) do update set email = excluded.email
  returning * into r;
  return r;
end;
$$;

create or replace function public.admin_partner_overview()
returns table (
  id uuid, code text, full_name text, phone text, zone text, status text, created_at timestamptz, email text, totals jsonb
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if not is_admin() then raise exception 'No tienes permiso.'; end if;
  return query
    select p.id, p.code, p.full_name, p.phone, p.zone, p.status, p.created_at,
           coalesce(u.raw_app_meta_data ->> 'correo', u.email)::text, public.partner_totals(p.id)
    from public.partners p
    left join auth.users u on u.id = p.user_id
    order by p.created_at desc;
end;
$$;
