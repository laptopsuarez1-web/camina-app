-- 0180: en las fiestas Summer los Pasos dobles se activan UNA vez al llegar y cuentan toda la noche.
--
-- Antes: había que abrir Camina cada rato; sin revisión en 65 minutos, o al abrirla fuera de la zona, se cerraban.
-- Ahora, solo en las fiestas (boost_places con dirección «Fiesta Summer…»):
--   1) La ubicación se mira al tocar «Sumar doble». Después no se vuelve a verificar.
--   2) Cuentan los pasos desde ese toque hasta que termina la fiesta (6:00), aunque Camina esté cerrada.
--   3) Se suman al abrir la app, esa noche o hasta 24 horas después de que termina.
-- Siguen igual: el tope de Puntos por lugar, los 200 pasos por minuto, el GPS falso y un solo celular por cuenta.
-- Los demás lugares (plazas, parques) siguen con las revisiones de siempre.
-- Sirve con la app que ya está publicada: last_inside_at queda en el final de la noche y la app lee los pasos hasta ahí.
-- Cómo se revierte: volver a pegar boost_places_for_me, boost_start y boost_update de 0173 y boost_close_stale de 0165.

create or replace function boost_all_night(pl boost_places) returns boolean as $f$
  select coalesce(pl.address, '') ilike 'fiesta summer%';
$f$ language sql immutable set search_path = public;

-- 36 minutos después del final: así la app publicada no programa sus avisos de «¿Sigues en…?» y «Cerramos tus pasos dobles».
-- Los pasos se siguen topando con ends_at.
create or replace function boost_night_until(pl boost_places) returns timestamptz as $f$
  select pl.ends_at + interval '36 minutes';
$f$ language sql immutable set search_path = public;
revoke execute on function boost_all_night(boost_places), boost_night_until(boost_places) from public, anon, authenticated;

-- El lugar se sigue mandando mientras la persona tenga ahí una sesión abierta: así, a la mañana siguiente, la app la suma.
create or replace function boost_places_for_me() returns table (
  id uuid, name text, address text, logo_url text, cover_url text, lat double precision, lng double precision, radius_m integer,
  starts_at timestamptz, ends_at timestamptz, max_points integer, steps_per_point integer, my_points integer, area jsonb
) as $f$
  select p.id, p.name, p.address, p.logo_url, p.cover_url, p.lat, p.lng, p.radius_m, p.starts_at, p.ends_at,
         p.max_points, p.steps_per_point, boost_points_at(auth.uid(), p.id), p.area
  from boost_places p
  where p.active and p.starts_at < now() + interval '14 days'
    and (p.ends_at > now()
         or exists (select 1 from boost_sessions s where s.place_id = p.id and s.user_id = auth.uid() and s.ended_at is null))
  order by p.starts_at;
$f$ language sql stable security definer set search_path = public;
revoke execute on function boost_places_for_me() from public, anon;
grant execute on function boost_places_for_me() to authenticated;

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
  if not boost_in_zone(pl, p_lat, p_lng) then
    v_dist := boost_zone_distance(pl, p_lat, p_lng);
    return jsonb_build_object('ok', false, 'reason', 'lejos', 'distance_m', v_dist);
  end if;
  if not device_allows_steps(v_user) then return jsonb_build_object('ok', false, 'reason', 'celular'); end if;
  if boost_points_at(v_user, p_place) >= pl.max_points then return jsonb_build_object('ok', false, 'reason', 'tope'); end if;

  update boost_sessions set ended_at = now() where user_id = v_user and ended_at is null;
  -- Fiesta: la sesión ya nace valiendo hasta que termina la noche.
  insert into boost_sessions (place_id, user_id, last_inside_at)
  values (p_place, v_user, case when boost_all_night(pl) then boost_night_until(pl) else now() end) returning * into s;
  insert into boost_checks (session_id, user_id, place_id, inside, lat, lng, kind) values (s.id, v_user, p_place, true, p_lat, p_lng, 'start');
  return jsonb_build_object('ok', true, 'session', boost_session_json(s));
end;
$$ language plpgsql security definer set search_path = public;
revoke execute on function boost_start(uuid, double precision, double precision, boolean) from public, anon;
grant execute on function boost_start(uuid, double precision, double precision, boolean) to authenticated;

create or replace function boost_update(p_session uuid, p_lat double precision, p_lng double precision, p_steps integer, p_end boolean default false, p_mocked boolean default false)
returns jsonb as $$
declare
  v_user uuid := auth.uid();
  v_exempt boolean;
  s boost_sessions;
  pl boost_places;
  v_inside boolean;
  v_night boolean;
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

  v_night := boost_all_night(pl);
  v_limit_at := case when v_night then pl.ends_at else least(pl.ends_at, s.started_at + boost_max_session()) end;
  v_inside := pl.active and v_now < v_limit_at and p_lat is not null and p_lng is not null
              and boost_in_zone(pl, p_lat, p_lng);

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
  if v_night and not v_exempt and coalesce(p_mocked, false) then v_flag := 'mock'; end if;
  if v_flag is not null then v_inside := false; end if;
  if v_night then
    s.last_inside_at := boost_night_until(pl);
  elsif v_inside then
    s.last_inside_at := v_now;
  end if;

  insert into boost_checks (session_id, user_id, place_id, inside, lat, lng, mocked, flag, kind)
  values (s.id, v_user, pl.id, v_inside, p_lat, p_lng, coalesce(p_mocked, false), v_flag, case when p_end then 'end' else 'update' end);

  -- Pasos creíbles para el tiempo adentro: desde Empezar hasta la última revisión adentro (en una fiesta, hasta ahora).
  v_allowed := floor(greatest(extract(epoch from (least(s.last_inside_at, v_limit_at, v_now) - s.started_at)), 0) / 60.0 * boost_max_steps_per_minute())::integer;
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
    ended_at = case when v_flag is not null or p_end or v_now >= v_limit_at or not (v_inside or v_night) then v_now end
  where id = s.id
  returning * into s;

  return jsonb_build_object('ok', true, 'inside', v_inside or (v_night and s.ended_at is null), 'flag', v_flag, 'session', boost_session_json(s));
end;
$$ language plpgsql security definer set search_path = public;
revoke execute on function boost_update(uuid, double precision, double precision, integer, boolean, boolean) from public, anon;
grant execute on function boost_update(uuid, double precision, double precision, integer, boolean, boolean) to authenticated;

create or replace function boost_close_stale() returns integer as $f$
declare n integer;
begin
  with c as (
    update boost_sessions s set ended_at = now()
    from boost_places p
    where p.id = s.place_id and s.ended_at is null
      and case when boost_all_night(p) then p.ends_at + interval '24 hours' < now()
               else s.last_inside_at < now() - boost_stale_after() end
    returning s.id, s.user_id, s.place_id
  ), l as (
    insert into boost_checks (session_id, user_id, place_id, inside, kind) select id, user_id, place_id, false, 'auto' from c returning 1
  )
  select count(*) into n from l;
  return coalesce(n, 0);
end;
$f$ language plpgsql security definer set search_path = public;
revoke execute on function boost_close_stale() from public, anon, authenticated;

-- Quien ya activó en una fiesta de hoy también queda contando toda la noche.
update boost_sessions s set last_inside_at = boost_night_until(p)
from boost_places p
where p.id = s.place_id and s.ended_at is null and boost_all_night(p) and p.ends_at > now();

notify pgrst, 'reload schema';
