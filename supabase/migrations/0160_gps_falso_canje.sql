-- 0160: detectar GPS falso al canjear con el código del local.
-- Qué hace:
--  1) La app (Android) avisa si la ubicación viene marcada como simulada (p_mocked). Si es así el canje se rechaza
--     con reason 'gps_falso'. iPhone no trae esa marca: ahí solo sirve el punto 2.
--  2) Cada canje guarda dónde estaba la persona. Si entre dos canjes de la misma persona hay un salto imposible
--     (más de 10 km a más de 250 km/h) el canje se deja pasar pero queda marcado 'salto' para revisar en admin.
-- No bloquea cuentas de prueba (qa_accounts) ni admins. Apps viejas (4 argumentos) siguen funcionando igual.
-- Cómo se revierte: renombrar redeem_with_local_code_core de vuelta a redeem_with_local_code (4 args) y borrar el wrapper.

create table if not exists redeem_geo_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  business_id uuid references businesses (id) on delete set null,
  redemption_id uuid,
  lat double precision,
  lng double precision,
  mocked boolean not null default false,
  jump_km numeric,
  jump_kmh numeric,
  flag text check (flag in ('mock', 'salto')),
  created_at timestamptz not null default now()
);
create index if not exists redeem_geo_log_user on redeem_geo_log (user_id, created_at desc);
create index if not exists redeem_geo_log_flag on redeem_geo_log (created_at desc) where flag is not null;
alter table redeem_geo_log enable row level security;
revoke all on redeem_geo_log from public, anon, authenticated;

-- La función original pasa a ser interna: nadie la llama directo, solo el wrapper de abajo.
do $$
begin
  if to_regprocedure('public.redeem_with_local_code_core(uuid, text, double precision, double precision)') is null then
    alter function public.redeem_with_local_code(uuid, text, double precision, double precision) rename to redeem_with_local_code_core;
  end if;
end $$;
revoke execute on function public.redeem_with_local_code_core(uuid, text, double precision, double precision) from public, anon, authenticated;

create or replace function public.redeem_with_local_code(
  p_benefit_id uuid, p_code text, p_lat double precision, p_lng double precision, p_mocked boolean default false
) returns jsonb
language plpgsql security definer set search_path = public
as $f$
declare
  v_user uuid := auth.uid();
  v_exempt boolean;
  v_biz uuid;
  v_res jsonb;
  v_prev record;
  v_km numeric;
  v_kmh numeric;
  v_flag text;
  v_red uuid;
begin
  if v_user is null then
    raise exception 'No autorizado';
  end if;
  v_exempt := exists (select 1 from qa_accounts where user_id = v_user) or is_admin();
  select business_id into v_biz from benefits where id = p_benefit_id;

  if coalesce(p_mocked, false) and not v_exempt then
    insert into redeem_geo_log (user_id, business_id, lat, lng, mocked, flag)
    values (v_user, v_biz, p_lat, p_lng, true, 'mock');
    return jsonb_build_object('ok', false, 'reason', 'gps_falso');
  end if;

  v_res := redeem_with_local_code_core(p_benefit_id, p_code, p_lat, p_lng);

  if coalesce((v_res ->> 'ok')::boolean, false) and p_lat is not null and p_lng is not null then
    begin
      select lat, lng, created_at into v_prev from redeem_geo_log
        where user_id = v_user and lat is not null and lng is not null order by created_at desc limit 1;
      if found then
        v_km := distance_m(v_prev.lat, v_prev.lng, p_lat, p_lng) / 1000.0;
        v_kmh := v_km / greatest(extract(epoch from (now() - v_prev.created_at)) / 3600.0, 1.0 / 60);
        if v_km > 10 and v_kmh > 250 then
          v_flag := 'salto';
        end if;
      end if;
      v_red := nullif(v_res -> 'redemption' ->> 'id', '')::uuid;
      insert into redeem_geo_log (user_id, business_id, redemption_id, lat, lng, mocked, jump_km, jump_kmh, flag)
      values (v_user, v_biz, v_red, p_lat, p_lng, false, round(v_km, 1), round(v_kmh), v_flag);
    exception when others then
      null; -- el registro nunca debe romper un canje legítimo
    end;
  end if;
  return v_res;
end;
$f$;
revoke execute on function public.redeem_with_local_code(uuid, text, double precision, double precision, boolean) from public, anon;
grant execute on function public.redeem_with_local_code(uuid, text, double precision, double precision, boolean) to authenticated;
-- Apps viejas llaman con 4 argumentos: la nueva función los acepta (p_mocked por defecto false).
drop function if exists public.redeem_with_local_code(uuid, text, double precision, double precision);

-- Para revisar en admin: intentos con GPS falso y saltos imposibles (últimos 30 días).
create or replace function public.admin_geo_flags() returns table (
  id uuid, user_id uuid, user_name text, business_name text, flag text, jump_km numeric, jump_kmh numeric, created_at timestamptz
) language plpgsql stable security definer set search_path = public
as $f$
begin
  if not is_admin() then
    raise exception 'No autorizado';
  end if;
  return query
    select g.id, g.user_id, p.display_name, b.name, g.flag, g.jump_km, g.jump_kmh, g.created_at
    from redeem_geo_log g
    left join profiles p on p.id = g.user_id
    left join businesses b on b.id = g.business_id
    where g.flag is not null and g.created_at > now() - interval '30 days'
    order by g.created_at desc limit 200;
end;
$f$;
revoke execute on function public.admin_geo_flags() from public, anon;
grant execute on function public.admin_geo_flags() to authenticated;
