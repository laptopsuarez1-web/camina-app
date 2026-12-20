-- 0165: Pasos dobles (x2) completo: funciones que faltaban de 0133 + revisiones de ubicación y reglas contra trampas.
-- Qué hace:
--  1) Termina lo que quedó a medias de 0133: boost_places_for_me, boost_start, boost_update, admin_boost_stats.
--  2) Cada revisión de ubicación (al Empezar, al abrir la app, a mano, al Terminar) queda en boost_checks.
--  3) GPS falso (Android manda p_mocked): no empieza ni suma; queda marcado 'mock'. Cuentas de prueba y admins no se bloquean.
--  4) Salto imposible: si entre dos revisiones la persona «viajó» a más de 25 km/h, esa revisión no vale, la sesión se cierra
--     y queda marcado 'salto'. Lo ya ganado se queda.
--  5) Cierre solo: una sesión sin revisión hace más de 65 minutos se cierra (boost_close_stale, cada 10 min con pg_cron).
--     Cuenta solo hasta la última revisión adentro: los Puntos ya se dieron en cada revisión.
-- Los Puntos extra siguen aparte del tope diario (points_ledger reason 'challenge', nota 'Pasos dobles: <lugar>').
-- Cómo se revierte: select cron.unschedule('boost-close-stale'); drop table boost_checks; y volver a las funciones de 0133.

create table if not exists boost_checks (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references boost_sessions (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  place_id uuid not null references boost_places (id) on delete cascade,
  at timestamptz not null default now(),
  inside boolean not null,
  lat double precision,
  lng double precision,
  mocked boolean not null default false,
  flag text check (flag in ('mock', 'salto')),
  kind text not null default 'update' check (kind in ('start', 'update', 'end', 'auto'))
);
create index if not exists boost_checks_session on boost_checks (session_id, at);
create index if not exists boost_checks_flag on boost_checks (at desc) where flag is not null;
alter table boost_checks enable row level security;
revoke all on boost_checks from public, anon, authenticated;
-- Solo el equipo de Camina las lee (panel); la persona ve las suyas por boost_session_json.
drop policy if exists "boost_checks: admin read" on boost_checks;
create policy "boost_checks: admin read" on boost_checks for select to authenticated using (is_admin());
grant select on boost_checks to authenticated;

create or replace function boost_max_speed_kmh() returns integer as $f$ select 25 $f$ language sql immutable;
create or replace function boost_stale_after() returns interval as $f$ select interval '65 minutes' $f$ language sql immutable;
revoke execute on function boost_max_speed_kmh(), boost_stale_after() from public, anon, authenticated;

-- La sesión en JSON, ahora con sus últimas revisiones.
create or replace function boost_session_json(s boost_sessions) returns jsonb as $f$
  select jsonb_build_object(
    'id', s.id, 'place_id', s.place_id, 'started_at', s.started_at, 'last_inside_at', s.last_inside_at,
    'ended_at', s.ended_at, 'steps', s.steps, 'points', s.points,
    'place_points', boost_points_at(s.user_id, s.place_id),
    'checks', coalesce((
      select jsonb_agg(jsonb_build_object('at', c.at, 'inside', c.inside) order by c.at)
      from (select at, inside from boost_checks where session_id = s.id and flag is null order by at desc limit 12) c
    ), '[]'::jsonb));
$f$ language sql stable security definer set search_path = public;
revoke execute on function boost_session_json(boost_sessions) from public, anon, authenticated;

-- Lugares vigentes (o que empiezan pronto) con lo que la persona ya ganó en cada uno.
create or replace function boost_places_for_me() returns table (
  id uuid, name text, address text, logo_url text, cover_url text, lat double precision, lng double precision,
  radius_m integer, starts_at timestamptz, ends_at timestamptz, max_points integer, steps_per_point integer, my_points integer
) as $$
  select p.id, p.name, p.address, p.logo_url, p.cover_url, p.lat, p.lng, p.radius_m, p.starts_at, p.ends_at,
         p.max_points, p.steps_per_point, boost_points_at(auth.uid(), p.id)
  from boost_places p
  where p.active and p.ends_at > now() and p.starts_at < now() + interval '14 days'
  order by p.starts_at;
$$ language sql stable security definer set search_path = public;
revoke execute on function boost_places_for_me() from public, anon;
grant execute on function boost_places_for_me() to authenticated;

-- Las versiones de 0133 (sin p_mocked) se borran: si quedaran, llamar con 3 o 5 datos sería ambiguo.
-- (En producción nunca se crearon; en una base nueva sí.)
drop function if exists boost_start(uuid, double precision, double precision);
drop function if exists boost_update(uuid, double precision, double precision, integer, boolean);

-- Empezar: estar dentro de la zona y de las fechas, GPS real. Cierra cualquier otra sesión abierta.
create or replace function boost_start(p_place uuid, p_lat double precision, p_lng double precision, p_mocked boolean default false) returns jsonb as $$
declare
  v_user uuid := auth.uid();
  v_exempt boolean;
  pl boost_places;
  s boost_sessions;
  v_dist integer;
begin
  if v_user is null then raise exception 'No autorizado'; end if;
  v_exempt := exists (select 1 from qa_accounts where user_id = v_user) or is_admin();
  select * into pl from boost_places where id = p_place and active;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_existe'); end if;
  if now() < pl.starts_at then return jsonb_build_object('ok', false, 'reason', 'no_empezo'); end if;
  if now() >= pl.ends_at then return jsonb_build_object('ok', false, 'reason', 'termino'); end if;
  if p_lat is null or p_lng is null then return jsonb_build_object('ok', false, 'reason', 'sin_ubicacion'); end if;
  if coalesce(p_mocked, false) and not v_exempt then
    -- Sin sesión no hay dónde colgar la revisión: se guarda en una sesión cerrada al instante para que el equipo la vea.
    insert into boost_sessions (place_id, user_id, ended_at) values (p_place, v_user, now()) returning * into s;
    insert into boost_checks (session_id, user_id, place_id, inside, lat, lng, mocked, flag, kind)
    values (s.id, v_user, p_place, false, p_lat, p_lng, true, 'mock', 'start');
    return jsonb_build_object('ok', false, 'reason', 'gps_falso');
  end if;
  v_dist := distance_m(pl.lat, pl.lng, p_lat, p_lng);
  if v_dist > pl.radius_m + boost_gps_slack_m() then
    return jsonb_build_object('ok', false, 'reason', 'lejos', 'distance_m', v_dist);
  end if;
  if not device_allows_steps(v_user) then return jsonb_build_object('ok', false, 'reason', 'celular'); end if;
  if boost_points_at(v_user, p_place) >= pl.max_points then return jsonb_build_object('ok', false, 'reason', 'tope'); end if;

  update boost_sessions set ended_at = now() where user_id = v_user and ended_at is null;
  insert into boost_sessions (place_id, user_id) values (p_place, v_user) returning * into s;
  insert into boost_checks (session_id, user_id, place_id, inside, lat, lng, kind) values (s.id, v_user, p_place, true, p_lat, p_lng, 'start');
  return jsonb_build_object('ok', true, 'session', boost_session_json(s));
end;
$$ language plpgsql security definer set search_path = public;
revoke execute on function boost_start(uuid, double precision, double precision, boolean) from public, anon;
grant execute on function boost_start(uuid, double precision, double precision, boolean) to authenticated;

-- Revisar / terminar. p_steps = pasos desde Empezar hasta ahora (si está adentro) o hasta la última vez que estuvo adentro.
create or replace function boost_update(p_session uuid, p_lat double precision, p_lng double precision, p_steps integer, p_end boolean default false, p_mocked boolean default false)
returns jsonb as $$
declare
  v_user uuid := auth.uid();
  v_exempt boolean;
  s boost_sessions;
  pl boost_places;
  v_inside boolean;
  v_now timestamptz := now();
  v_limit_at timestamptz;
  v_allowed integer;
  v_steps integer;
  v_other integer;
  v_target integer;
  v_delta integer;
  v_flag text;
  v_prev record;
  v_kmh numeric;
begin
  select * into s from boost_sessions where id = p_session and user_id = v_user for update;
  if not found then raise exception 'No autorizado'; end if;
  if s.ended_at is not null then
    return jsonb_build_object('ok', true, 'inside', false, 'session', boost_session_json(s));
  end if;
  select * into pl from boost_places where id = s.place_id;
  v_exempt := exists (select 1 from qa_accounts where user_id = v_user) or is_admin();

  v_limit_at := least(pl.ends_at, s.started_at + boost_max_session());
  v_inside := pl.active and v_now < v_limit_at and p_lat is not null and p_lng is not null
              and distance_m(pl.lat, pl.lng, p_lat, p_lng) <= pl.radius_m + boost_gps_slack_m();

  -- Trampas: GPS falso o «viaje» imposible desde la revisión anterior. Esa revisión no vale y la sesión se cierra.
  if v_inside and not v_exempt then
    if coalesce(p_mocked, false) then
      v_flag := 'mock';
    else
      select at, lat, lng into v_prev from boost_checks
        where session_id = s.id and flag is null and inside and lat is not null order by at desc limit 1;
      if found and p_lat is not null and extract(epoch from (v_now - v_prev.at)) >= 60 then
        v_kmh := (distance_m(v_prev.lat, v_prev.lng, p_lat, p_lng) / 1000.0) / (extract(epoch from (v_now - v_prev.at)) / 3600.0);
        if v_kmh > boost_max_speed_kmh() then v_flag := 'salto'; end if;
      end if;
    end if;
  end if;
  if v_flag is not null then v_inside := false; end if;
  if v_inside then s.last_inside_at := v_now; end if;

  insert into boost_checks (session_id, user_id, place_id, inside, lat, lng, mocked, flag, kind)
  values (s.id, v_user, pl.id, v_inside, p_lat, p_lng, coalesce(p_mocked, false), v_flag, case when p_end then 'end' else 'update' end);

  -- Pasos creíbles para el tiempo adentro (desde Empezar hasta la última revisión adentro).
  v_allowed := floor(greatest(extract(epoch from (least(s.last_inside_at, v_limit_at) - s.started_at)), 0) / 60.0 * boost_max_steps_per_minute())::integer;
  v_steps := greatest(s.steps, least(greatest(coalesce(p_steps, 0), 0), v_allowed, 60000));

  v_other := boost_points_at(v_user, pl.id) - s.points;
  v_target := least(floor(v_steps / pl.steps_per_point::numeric)::integer, greatest(pl.max_points - v_other, 0));
  v_delta := v_target - s.points;
  if v_delta > 0 and v_flag is null then
    insert into points_ledger (user_id, amount, reason, ref_day, note, expires_at)
    values (v_user, v_delta, 'challenge', local_today(), 'Pasos dobles: ' || pl.name, now() + (points_ttl_days() || ' days')::interval);
  else
    v_target := s.points;
    if v_flag is not null then v_steps := s.steps; end if;
  end if;

  update boost_sessions set
    last_inside_at = s.last_inside_at,
    steps = v_steps,
    points = v_target,
    ended_at = case when (not v_inside) or p_end or v_now >= v_limit_at then v_now end
  where id = s.id
  returning * into s;

  return jsonb_build_object('ok', true, 'inside', v_inside, 'flag', v_flag, 'session', boost_session_json(s));
end;
$$ language plpgsql security definer set search_path = public;
revoke execute on function boost_update(uuid, double precision, double precision, integer, boolean, boolean) from public, anon;
grant execute on function boost_update(uuid, double precision, double precision, integer, boolean, boolean) to authenticated;

-- Cierre solo de sesiones abandonadas (app cerrada): lo ganado se queda, no se suma nada nuevo.
create or replace function boost_close_stale() returns integer as $$
declare n integer;
begin
  with c as (
    update boost_sessions set ended_at = now()
    where ended_at is null and last_inside_at < now() - boost_stale_after()
    returning id, user_id, place_id
  ), l as (
    insert into boost_checks (session_id, user_id, place_id, inside, kind) select id, user_id, place_id, false, 'auto' from c returning 1
  )
  select count(*) into n from l;
  return coalesce(n, 0);
end;
$$ language plpgsql security definer set search_path = public;
revoke execute on function boost_close_stale() from public, anon, authenticated;

-- Para el admin: gente por lugar, Puntos extra dados y alertas (GPS falso / saltos).
-- (Se borra antes porque cambia lo que devuelve respecto de 0133; en producción todavía no existe.)
drop function if exists admin_boost_stats();
create or replace function admin_boost_stats() returns table (place_id uuid, people integer, points integer, alerts integer) as $$
begin
  if not is_admin() then raise exception 'Solo el equipo de Camina puede hacer esto.'; end if;
  return query
    select bp.id,
           (select count(distinct bs.user_id) from boost_sessions bs where bs.place_id = bp.id and bs.points > 0)::integer,
           coalesce((select sum(bs.points) from boost_sessions bs where bs.place_id = bp.id), 0)::integer,
           (select count(*) from boost_checks bc where bc.place_id = bp.id and bc.flag is not null)::integer
    from boost_places bp;
end;
$$ language plpgsql stable security definer set search_path = public;
revoke execute on function admin_boost_stats() from public, anon;
grant execute on function admin_boost_stats() to authenticated;

-- Reloj de la base: cada 10 minutos. Si pg_cron no está, se omite sin romper la migración.
do $$
begin
  perform cron.unschedule('boost-close-stale');
exception when others then null;
end $$;
do $$
begin
  perform cron.schedule('boost-close-stale', '*/10 * * * *', 'select public.boost_close_stale()');
exception when others then raise notice 'pg_cron no disponible: programar boost_close_stale a mano';
end $$;
