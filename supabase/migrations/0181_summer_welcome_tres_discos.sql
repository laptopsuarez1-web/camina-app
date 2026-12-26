-- 0181: Pasos dobles en las fiestas Summer (26 al 31 dic). Necesita 0180.
--   1) Distancia de verdad para todos: distance_m devuelve 0 si la cuenta es del equipo (admin), y por eso una cuenta
--      admin podía activar desde cualquier lado. A los demás usuarios siempre se les revisó. Pasos dobles ya no la usa.
--   2) Un toque en Mango, Mónaco o Greenwood vale para las 3: una sola cuenta y un solo tope (20) para toda la fiesta.
--   3) Las 6 fiestas valen de medianoche a 6:00. Empiezan 23:59 de su día y no 0:00 del siguiente porque la app reconoce
--      la fiesta por el día en que empieza.
-- Cómo se revierte: volver a pegar boost_zone_distance y boost_in_zone de 0173, boost_points_at de 0133, boost_start de 0180
-- y poner starts_at = ends_at - interval '18 hours' en las fiestas Summer.

create or replace function boost_distance_m(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns integer as $f$
  select round(2 * 6371000 * asin(sqrt(power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2))))::int;
$f$ language sql immutable set search_path = public;

create or replace function boost_same_night(a boost_places, b boost_places) returns boolean as $f$
  select a.id = b.id or (boost_all_night(a) and a.address = b.address and a.ends_at = b.ends_at);
$f$ language sql immutable set search_path = public;
revoke execute on function boost_distance_m(double precision, double precision, double precision, double precision),
  boost_same_night(boost_places, boost_places) from public, anon, authenticated;

create or replace function boost_zone_distance(pl boost_places, p_lat double precision, p_lng double precision) returns integer as $$
declare
  n integer;
  kx double precision;
  ky double precision := 111320.0;
  xi double precision; yi double precision; xj double precision; yj double precision;
  inside boolean := false;
  best double precision := 1e12;
  t double precision; dx double precision; dy double precision; d double precision;
  i integer;
begin
  if p_lat is null or p_lng is null then return null; end if;
  if pl.area is null then
    return greatest(boost_distance_m(pl.lat, pl.lng, p_lat, p_lng) - pl.radius_m, 0);
  end if;
  n := jsonb_array_length(pl.area);
  kx := 111320.0 * cos(radians(p_lat));
  for i in 0 .. n - 1 loop
    -- Punto (persona) en el origen; esquinas en metros.
    xi := ((pl.area -> i ->> 1)::double precision - p_lng) * kx;
    yi := ((pl.area -> i ->> 0)::double precision - p_lat) * ky;
    xj := ((pl.area -> ((i + 1) % n) ->> 1)::double precision - p_lng) * kx;
    yj := ((pl.area -> ((i + 1) % n) ->> 0)::double precision - p_lat) * ky;
    -- Rayo hacia la derecha desde el origen: cuántos bordes cruza.
    if (yi > 0) <> (yj > 0) and (xi + (0 - yi) * (xj - xi) / (yj - yi)) > 0 then
      inside := not inside;
    end if;
    -- Distancia del origen al segmento.
    dx := xj - xi; dy := yj - yi;
    if dx = 0 and dy = 0 then
      d := sqrt(xi * xi + yi * yi);
    else
      t := greatest(0, least(1, -(xi * dx + yi * dy) / (dx * dx + dy * dy)));
      d := sqrt((xi + t * dx) ^ 2 + (yi + t * dy) ^ 2);
    end if;
    best := least(best, d);
  end loop;
  if inside then return 0; end if;
  return round(best)::integer;
end;
$$ language plpgsql immutable set search_path = public;
revoke execute on function boost_zone_distance(boost_places, double precision, double precision) from public, anon, authenticated;

create or replace function boost_in_zone(pl boost_places, p_lat double precision, p_lng double precision) returns boolean as $f$
  select p_lat is not null and p_lng is not null and
    case when pl.area is null then boost_distance_m(pl.lat, pl.lng, p_lat, p_lng) <= pl.radius_m + boost_gps_slack_m()
         else boost_zone_distance(pl, p_lat, p_lng) <= boost_area_slack_m() end;
$f$ language sql immutable set search_path = public;
revoke execute on function boost_in_zone(boost_places, double precision, double precision) from public, anon, authenticated;

-- Puntos extra ya ganados: en una fiesta de varios lugares, los de toda la fiesta.
create or replace function boost_points_at(p_user uuid, p_place uuid) returns integer as $f$
  select coalesce(sum(s.points), 0)::integer
  from boost_places p join boost_places b on boost_same_night(b, p) join boost_sessions s on s.place_id = b.id
  where p.id = p_place and s.user_id = p_user;
$f$ language sql stable security definer set search_path = public;
revoke execute on function boost_points_at(uuid, uuid) from public, anon, authenticated;

create or replace function boost_start(p_place uuid, p_lat double precision, p_lng double precision, p_mocked boolean default false) returns jsonb as $$
declare
  v_user uuid := auth.uid();
  v_exempt boolean;
  pl boost_places;
  s boost_sessions;
  v_dist integer;
  v_other boost_places;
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
  -- Una fiesta en varios lugares (la Welcome): sirve estar en cualquiera de ellos.
  if boost_all_night(pl) and not boost_in_zone(pl, p_lat, p_lng) then
    select b.* into v_other from boost_places b
      where b.active and boost_same_night(b, pl) and boost_in_zone(b, p_lat, p_lng)
      order by boost_zone_distance(b, p_lat, p_lng) limit 1;
    if found then pl := v_other; end if;
  end if;
  if not boost_in_zone(pl, p_lat, p_lng) then
    v_dist := boost_zone_distance(pl, p_lat, p_lng);
    return jsonb_build_object('ok', false, 'reason', 'lejos', 'distance_m', v_dist);
  end if;
  if not device_allows_steps(v_user) then return jsonb_build_object('ok', false, 'reason', 'celular'); end if;
  if boost_points_at(v_user, pl.id) >= pl.max_points then return jsonb_build_object('ok', false, 'reason', 'tope'); end if;

  -- Ya activó en otro lugar de la misma fiesta: sigue con esa, no empieza de cero.
  if boost_all_night(pl) then
    select x.* into s from boost_sessions x join boost_places b on b.id = x.place_id
      where x.user_id = v_user and x.ended_at is null and boost_same_night(b, pl);
    if found then return jsonb_build_object('ok', true, 'session', boost_session_json(s)); end if;
  end if;

  update boost_sessions set ended_at = now() where user_id = v_user and ended_at is null;
  -- Fiesta: la sesión ya nace valiendo hasta que termina la noche.
  insert into boost_sessions (place_id, user_id, last_inside_at)
  values (pl.id, v_user, case when boost_all_night(pl) then boost_night_until(pl) else now() end) returning * into s;
  insert into boost_checks (session_id, user_id, place_id, inside, lat, lng, kind) values (s.id, v_user, pl.id, true, p_lat, p_lng, 'start');
  return jsonb_build_object('ok', true, 'session', boost_session_json(s));
end;
$$ language plpgsql security definer set search_path = public;
revoke execute on function boost_start(uuid, double precision, double precision, boolean) from public, anon;
grant execute on function boost_start(uuid, double precision, double precision, boolean) to authenticated;

update boost_places set starts_at = ends_at - interval '6 hours 1 minute'
where address ilike 'Fiesta Summer:%' and ends_at between '2026-12-27 00:00-04' and '2027-01-01 12:00-04';

notify pgrst, 'reload schema';
