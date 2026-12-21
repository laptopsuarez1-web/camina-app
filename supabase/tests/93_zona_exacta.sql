-- Pasos dobles con la forma exacta del lugar (0173): adentro de la plaza sí, al lado (aunque esté dentro del círculo) no.
begin;

do $$
declare
  pl uuid; circ uuid; u uuid; res jsonb; sid uuid;
begin
  perform tt.as_admin();
  -- La Plaza principal del 25 de diciembre, adelantada a hoy para probarla.
  perform tt.t_eq('un lugar por día, 4 días (22 al 25 de diciembre)',
    (select count(*)::int from boost_places where name in ('Plaza principal', 'Plazuela Sucre', 'Parque Bolívar', 'Plaza Uriondo')
       and starts_at >= '2026-12-22 00:00:00-04' and ends_at <= '2026-12-26 00:00:00-04'), 4);
  perform tt.t_eq('orden: 22 Uriondo, 23 Bolívar, 24 Plaza principal, 25 Plazuela Sucre',
    (select string_agg(name, ' > ' order by starts_at) from boost_places where starts_at >= '2026-12-22 00:00:00-04' and ends_at <= '2026-12-26 00:00:00-04'),
    'Plaza Uriondo > Parque Bolívar > Plaza principal > Plazuela Sucre');
  perform tt.t_true('nunca dos lugares el mismo día',
    (select count(distinct (starts_at at time zone 'America/La_Paz')::date) from boost_places where starts_at >= '2026-12-22 00:00:00-04' and ends_at <= '2026-12-26 00:00:00-04') = 4);
  perform tt.t_eq('cada día de 8:00 a 22:00, 1 Punto cada 1.000 pasos, tope 20, con su forma',
    (select count(*)::int from boost_places where starts_at >= '2026-12-22 00:00:00-04' and ends_at <= '2026-12-26 00:00:00-04'
       and extract(hour from starts_at at time zone 'America/La_Paz') = 8 and extract(hour from ends_at at time zone 'America/La_Paz') = 22
       and steps_per_point = 1000 and max_points = 20 and area is not null), 4);
  perform tt.t_true('ningún lugar se pisa con otro (aunque no coincidan en día)',
    not exists (select 1 from boost_places a, boost_places b
      where a.name < b.name and a.area is not null and b.area is not null
        and exists (select 1 from jsonb_array_elements(a.area) e where boost_in_zone(b, (e->>0)::float8, (e->>1)::float8))));
  select id into pl from boost_places where name = 'Plaza principal' order by starts_at limit 1;
  update boost_places set starts_at = now() - interval '1 hour', ends_at = now() + interval '5 hours' where id = pl;
  perform tt.t_true('la Plaza principal tiene su contorno real', jsonb_array_length((select area from boost_places where id = pl)) >= 4);
  perform tt.t_true('los otros 3 lugares también', (select bool_and(area is not null) from boost_places where name in ('Plazuela Sucre', 'Parque Bolívar', 'Plaza Uriondo')));
  perform tt.t_true('las dos plazas no se pisan',
    (select min(boost_zone_distance(a, b.lat, b.lng)) from boost_places a, boost_places b
      where a.name = 'Plaza principal' and b.name = 'Plazuela Sucre') > 100);

  -- Un lugar sin forma sigue con el círculo de siempre.
  insert into boost_places (name, lat, lng, radius_m, starts_at, ends_at, max_points)
  values ('Shopping', -21.5300, -64.7300, 150, now() - interval '1 day', now() + interval '1 day', 5) returning id into circ;
  perform tt.t_true('sin forma: 150 m + 40 de margen adentro', boost_in_zone((select b from boost_places b where id = circ), -21.5300, -64.73175));
  perform tt.t_true('sin forma: a 300 m afuera', not boost_in_zone((select b from boost_places b where id = circ), -21.5300, -64.7329));

  u := tt.mk_user();
  perform tt.as_client(u);
  perform tt.t_true('la app recibe la forma para dibujarla',
    (select area from boost_places_for_me() where id = pl) is not null);

  -- 35 m al este de la esquina este de la plaza: dentro del círculo viejo (r 50 + 40), fuera de la plaza.
  res := boost_start(pl, -21.5337489, -64.7334816);
  perform tt.t_eq('al lado de la plaza (cruzando la calle): no empieza', res->>'reason', 'lejos');
  perform tt.t_true('y dice a cuántos metros del borde está (unos 35)', (res->>'distance_m')::int between 30 and 40);

  -- 10 m afuera del borde (la vereda): vale por el margen del GPS.
  res := boost_start(pl, -21.5337489, -64.7337230);
  perform tt.t_eq('en la vereda de la plaza: empieza', (res->>'ok')::boolean, true);

  -- En el medio de la plaza.
  res := boost_start(pl, -21.5339022, -64.7342453);
  perform tt.t_eq('en el medio: empieza', (res->>'ok')::boolean, true);
  sid := (res->'session'->>'id')::uuid;

  res := boost_update(sid, -21.5339100, -64.7342000, 100, false);
  perform tt.t_eq('revisión adentro: sigue', (res->>'inside')::boolean, true);
  res := boost_update(sid, -21.5337489, -64.7334816, 100, false);
  perform tt.t_eq('revisión cruzando la calle: ya no cuenta', (res->>'inside')::boolean, false);
  perform tt.t_true('y la sesión se cierra', res->'session'->>'ended_at' is not null);
end $$;

rollback;
