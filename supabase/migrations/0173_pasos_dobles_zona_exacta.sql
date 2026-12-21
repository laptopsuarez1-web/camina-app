-- 0173: Pasos dobles con la FORMA EXACTA del lugar (no un círculo).
-- Un lugar x2 puede tener `area`: la lista de esquinas [[lat, lng], ...] del contorno (por ejemplo, el de la plaza en
-- OpenStreetMap). Si la tiene, cuenta solo adentro de esa forma, con 15 m de margen por el error del GPS
-- (la vereda de la plaza). Si no la tiene, sigue como antes: círculo de radius_m + 40 m.
-- Necesita 0165 (boost_start / boost_update con revisiones).
-- Al final crea los Pasos dobles de Navidad: del 22 al 25 de diciembre, de 8:00 a 22:00, en la Plaza principal, la
-- Plazuela Sucre, el Parque Bolívar y la Plaza Uriondo. Un lugar por día (así el tope de 20 Puntos es por lugar y por día).
-- Cómo se quitan: delete from boost_places where name in ('Plaza principal', 'Plazuela Sucre', 'Parque Bolívar', 'Plaza Uriondo')
--   and starts_at >= '2026-12-22 00:00:00-04' and starts_at < '2026-12-26 00:00:00-04';

alter table boost_places add column if not exists area jsonb;
alter table boost_places drop constraint if exists boost_places_area_chk;
alter table boost_places add constraint boost_places_area_chk
  check (area is null or (jsonb_typeof(area) = 'array' and jsonb_array_length(area) between 3 and 200));

create or replace function boost_area_slack_m() returns integer as $f$ select 15 $f$ language sql immutable;
revoke execute on function boost_area_slack_m() from public, anon, authenticated;

-- Metros desde el punto hasta la zona: 0 si está adentro. Con forma: distancia al borde más cercano
-- (en metros, proyectando alrededor del punto; a la escala de una plaza el error es de centímetros).
-- Sin forma: distancia al borde del círculo.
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
    return greatest(distance_m(pl.lat, pl.lng, p_lat, p_lng) - pl.radius_m, 0);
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

create or replace function boost_in_zone(pl boost_places, p_lat double precision, p_lng double precision) returns boolean as $$
  select p_lat is not null and p_lng is not null and
    case when pl.area is null then distance_m(pl.lat, pl.lng, p_lat, p_lng) <= pl.radius_m + boost_gps_slack_m()
         else boost_zone_distance(pl, p_lat, p_lng) <= boost_area_slack_m() end;
$$ language sql immutable set search_path = public;
revoke execute on function boost_in_zone(boost_places, double precision, double precision) from public, anon, authenticated;

-- La app recibe la forma para dibujarla en el mapa (cambia lo que devuelve: hay que borrarla y crearla de nuevo).
drop function if exists boost_places_for_me();
create function boost_places_for_me() returns table (
  id uuid, name text, address text, logo_url text, cover_url text, lat double precision, lng double precision,
  radius_m integer, starts_at timestamptz, ends_at timestamptz, max_points integer, steps_per_point integer, my_points integer,
  area jsonb
) as $$
  select p.id, p.name, p.address, p.logo_url, p.cover_url, p.lat, p.lng, p.radius_m, p.starts_at, p.ends_at,
         p.max_points, p.steps_per_point, boost_points_at(auth.uid(), p.id), p.area
  from boost_places p
  where p.active and p.ends_at > now() and p.starts_at < now() + interval '14 days'
  order by p.starts_at;
$$ language sql stable security definer set search_path = public;
revoke execute on function boost_places_for_me() from public, anon;
grant execute on function boost_places_for_me() to authenticated;

-- Empezar y revisar: igual que 0165, solo cambia la pregunta «¿está adentro?».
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
  insert into boost_sessions (place_id, user_id) values (p_place, v_user) returning * into s;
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

-- Pasos dobles de Navidad: 4 lugares × 4 días (22 al 25 de diciembre), de 8:00 a 22:00 hora de Bolivia.
-- 1 Punto más cada 1.000 pasos adentro, hasta 20 por lugar cada día. Contorno real de OpenStreetMap:
--   Plaza principal = Plaza Luis de Fuentes y Vargas (way 163307682)
--   Plazuela Sucre  = Plazuela Mariscal Sucre (way 110185788)
--   Parque Bolívar  = Parque Bolívar (way 203166554)
--   Plaza Uriondo   = Plaza Francisco de Uriondo (way 163684622)
-- lat/lng = centro; radius_m = el círculo que envuelve la forma (lo usan las versiones viejas de la app solo para dibujar).
-- Si ya existe ese lugar ese día, no se repite (se puede pegar dos veces).
insert into boost_places (name, address, lat, lng, radius_m, area, starts_at, ends_at, max_points, steps_per_point)
select v.name, v.address, v.lat, v.lng, v.radius_m, v.area::jsonb,
       (d::text || ' 08:00:00-04')::timestamptz, (d::text || ' 22:00:00-04')::timestamptz, 20, 1000
from (values
  ('Plaza principal', 'Plaza Luis de Fuentes y Vargas', -21.5339022::double precision, -64.7342453::double precision, 50,
   '[[-21.5340527,-64.734671],[-21.5340821,-64.7346659],[-21.534104,-64.7346463],[-21.5342932,-64.7340696],[-21.5342899,-64.7340306],[-21.5342668,-64.734012],[-21.5337489,-64.7338196],[-21.5337158,-64.7338234],[-21.5336895,-64.7338604],[-21.5335112,-64.7344286],[-21.5335147,-64.7344565],[-21.5335288,-64.7344758]]'),
  ('Plazuela Sucre', 'Plazuela Sucre, cerca de la Casa Dorada', -21.5354462::double precision, -64.7321061::double precision, 50,
   '[[-21.5356295,-64.7325214],[-21.5356673,-64.7325001],[-21.535843,-64.7319515],[-21.535836,-64.7319015],[-21.5358002,-64.7318851],[-21.5352816,-64.7316907],[-21.5352197,-64.7317255],[-21.5350494,-64.7322661],[-21.5350893,-64.7323222]]'),
  ('Parque Bolívar', 'Parque Bolívar', -21.5348519::double precision, -64.7245056::double precision, 170,
   '[[-21.5344849,-64.7260835],[-21.5355369,-64.7230688],[-21.5351596,-64.7229277],[-21.5341668,-64.7259071]]'),
  ('Plaza Uriondo', 'Plaza Francisco de Uriondo', -21.5315681::double precision, -64.7388316::double precision, 50,
   '[[-21.5317603,-64.7392247],[-21.5317941,-64.7391996],[-21.5319527,-64.738697],[-21.5319487,-64.7386643],[-21.5319267,-64.7386426],[-21.5313958,-64.7384385],[-21.5313583,-64.7384489],[-21.5311835,-64.7389769],[-21.5312004,-64.7390115]]')
) as v(name, address, lat, lng, radius_m, area)
cross join generate_series(date '2026-12-22', date '2026-12-25', interval '1 day') as g(d0)
cross join lateral (select g.d0::date as d) dd
where not exists (
  select 1 from boost_places b where b.name = v.name and b.starts_at = (dd.d::text || ' 08:00:00-04')::timestamptz
);
