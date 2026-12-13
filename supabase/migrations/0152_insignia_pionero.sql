-- Insignia «Pionero» + 5 Puntos de regalo para quienes tenían cuenta antes del lanzamiento oficial (15 dic 2026).
-- Pedido de Marcos (13 dic). Va junto con el reinicio del 15 (otra migración, 0153+): primero corre el reinicio
-- (15 dic 00:05 Bolivia) y después esta entrega (00:10 Bolivia), así los 5 Puntos quedan en el saldo nuevo.
--
-- Quién la recibe: perfiles con created_at < 2026-12-15 00:00 America/La_Paz (= 2026-12-15 04:00 UTC) que no sean
-- cuentas internas (profiles.is_seed). Una sola vez por persona (pioneer_badges.user_id es la llave).
-- Los 5 Puntos van al points_ledger con reason 'challenge' y note 'Regalo Pionero' (el reinicio NO debe borrarlos),
-- vencen como cualquier Punto (points_ttl_days()).
-- La app la muestra con user_badges.pioneer y, la primera vez, el aviso «Desde hoy todo suma» (una vez por usuario).
--
-- Requiere 0141 (user_badges y set_featured_badge vienen de ahí, con 'pioneer' y 'pionero' agregados).
-- Idempotente: sí (se puede pegar dos veces; nadie recibe dos veces).
-- Cómo se revierte: cron.unschedule de 'award-pioneer' y 'award-pioneer-backup'; borrar del points_ledger las filas con
--   note = 'Regalo Pionero'; drop table pioneer_badges; volver a correr user_badges y set_featured_badge de 0141.

-- Bandera de cuentas internas (las crea el hilo del reinicio). Se agrega aquí también por si esta se pega primero.
alter table public.profiles add column if not exists is_seed boolean not null default false;

-- ---------- 1) Tabla ----------
create table if not exists public.pioneer_badges (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  awarded_at timestamptz not null default now()
);
alter table public.pioneer_badges enable row level security;
-- Sin políticas: se lee con user_badges y se escribe solo con la entrega.
revoke all on table public.pioneer_badges from public, anon, authenticated;

-- 15 dic 2026 00:00 en Bolivia: el corte del lanzamiento oficial.
create or replace function public.official_launch_at() returns timestamptz
language sql immutable as $f$ select timestamptz '2026-12-15 04:00:00+00' $f$;

-- ---------- 2) Entrega ----------
-- p_at = el momento de la entrega (now() en producción; las pruebas pasan otra hora). No hace nada antes del corte
-- ni pasados 30 días (por si el cron quedara vivo hasta el año siguiente).
create or replace function public._award_pioneer(p_at timestamptz) returns integer
language plpgsql security definer set search_path = public
as $f$
declare
  v_n integer;
begin
  if p_at < official_launch_at() or p_at > official_launch_at() + interval '30 days' then
    return 0;
  end if;
  with nuevos as (
    insert into pioneer_badges (user_id, awarded_at)
    select p.id, p_at from profiles p
    where p.created_at < official_launch_at() and not coalesce(p.is_seed, false)
    on conflict (user_id) do nothing
    returning user_id
  ),
  regalo as (
    insert into points_ledger (user_id, amount, reason, note, earned_at, expires_at)
    select user_id, 5, 'challenge', 'Regalo Pionero', p_at, p_at + (points_ttl_days() || ' days')::interval from nuevos
    returning 1
  )
  select count(*) into v_n from regalo;
  return v_n;
end;
$f$;
revoke execute on function public._award_pioneer(timestamptz) from public, anon, authenticated;

create or replace function public.award_pioneer_badges() returns integer
language sql security definer set search_path = public
as $f$ select public._award_pioneer(now()) $f$;
revoke execute on function public.award_pioneer_badges() from public, anon, authenticated;
grant execute on function public.award_pioneer_badges() to service_role;

-- ---------- 3) Insignias de una persona: se suma 'pioneer' ----------
-- Igual que 0141; nuevo: 'pioneer' = { awarded_at } si la tiene, null si no.
create or replace function public.user_badges(p_user uuid)
returns jsonb
language sql
stable security definer
set search_path to 'public'
as $f$
  with v as (
    select p_user = auth.uid()
        or coalesce((select ranking_visible from profiles where id = p_user), true)
        or exists (select 1 from friendships f where f.status = 'accepted'
                   and ((f.requester_id = auth.uid() and f.addressee_id = p_user) or (f.requester_id = p_user and f.addressee_id = auth.uid()))) as ok
  )
  select jsonb_build_object(
    'featured', case when (select ok from v) then (select featured_badge from profiles where id = p_user) end,
    'banner_url', (select case when profile_bg = 'foto' then profile_banner_url end from profiles where id = p_user),
    'routes', case when (select ok from v) then coalesce((select jsonb_agg(jsonb_build_object('month', month, 'completed_at', completed_at) order by month desc)
                        from route_participants where user_id = p_user and completed_at is not null), '[]'::jsonb) else '[]'::jsonb end,
    'locals', case when (select ok from v) then coalesce((select jsonb_agg(x order by x->>'points' desc) from (
        select jsonb_build_object('business_id', b.id, 'name', b.name, 'logo_url', coalesce(b.badge_image_url, b.logo_url), 'category', b.category,
          'points', sum(l.points)::int, 'level', level_name(sum(l.points)::int)) x
        from business_level_points l join businesses b on b.id = l.business_id
        where l.user_id = p_user group by b.id) t), '[]'::jsonb) else '[]'::jsonb end,
    'podium', case when (select ok from v) then coalesce((select jsonb_agg(jsonb_build_object('position', position, 'times', times, 'last_week', last_week) order by position)
        from (select position, count(*)::int as times, max(week_start) as last_week
              from weekly_podium_badges where user_id = p_user group by position) t), '[]'::jsonb) else '[]'::jsonb end,
    'podium_month', case when (select ok from v) then coalesce((select jsonb_agg(jsonb_build_object('month', month, 'position', position) order by month desc)
        from monthly_podium_badges where user_id = p_user), '[]'::jsonb) else '[]'::jsonb end,
    'pioneer', case when (select ok from v) then (select jsonb_build_object('awarded_at', awarded_at) from pioneer_badges where user_id = p_user) end
  );
$f$;

-- ---------- 4) Elegir para el perfil: también 'pionero' ----------
create or replace function set_featured_badge(p_badge text) returns void as $f$
declare
  v_keys text[];
  k text;
begin
  if auth.uid() is null then raise exception 'No autorizado'; end if;
  if p_badge is not null and p_badge <> '' then
    v_keys := string_to_array(p_badge, ',');
    if cardinality(v_keys) > 5 then raise exception 'Máximo 5 insignias'; end if;
    if cardinality(v_keys) <> (select count(distinct x) from unnest(v_keys) x) then raise exception 'Insignia inválida'; end if;
    foreach k in array v_keys loop
      if k !~ '^(ruta:[0-9]{4}-[0-9]{2}-01|local:[0-9a-f-]{36}|podio:[123]|mes:[0-9]{4}-[0-9]{2}-01|pionero)$' then raise exception 'Insignia inválida'; end if;
    end loop;
  end if;
  update profiles set featured_badge = nullif(p_badge, '') where id = auth.uid();
end;
$f$ language plpgsql security definer set search_path = public;
revoke execute on function set_featured_badge(text) from public, anon;
grant execute on function set_featured_badge(text) to authenticated;

-- ---------- 5) Cuándo corre (pg_cron va en hora UTC; Bolivia = UTC-4) ----------
-- 15 dic a las 0:10 de Bolivia (después del reinicio de las 0:05) y, por las dudas, otra vez a las 8:00 (no repite a nadie).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('award-pioneer', 'award-pioneer-backup');
    perform cron.schedule('award-pioneer', '10 4 15 12 *', 'select public.award_pioneer_badges()');
    perform cron.schedule('award-pioneer-backup', '0 12 15 12 *', 'select public.award_pioneer_badges()');
  end if;
end $$;
