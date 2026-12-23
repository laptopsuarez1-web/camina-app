-- El código de la Ruta no se veía cuando se entra al panel como administrador (modo "como dueño"):
-- my_route_code y reset_route_code solo aceptaban al dueño o empleado del local y respondían «No autorizado».
create or replace function my_route_code(p_business uuid) returns text as $f$
declare v text;
begin
  if not (is_business_member(p_business) or is_admin()) then raise exception 'No autorizado'; end if;
  select code into v from business_route_codes where business_id = p_business;
  if v is null then
    insert into business_route_codes (business_id, code) values (p_business, new_route_code(p_business))
    on conflict (business_id) do nothing;
    select code into v from business_route_codes where business_id = p_business;
  end if;
  return v;
end;
$f$ language plpgsql security definer set search_path = public;

create or replace function reset_route_code(p_business uuid) returns text as $f$
declare v text;
begin
  if not (is_business_member(p_business) or is_admin()) then raise exception 'No autorizado'; end if;
  v := new_route_code(p_business);
  insert into business_route_codes (business_id, code, changed_at) values (p_business, v, now())
  on conflict (business_id) do update set code = excluded.code, changed_at = excluded.changed_at;
  return v;
end;
$f$ language plpgsql security definer set search_path = public;

revoke execute on function my_route_code(uuid), reset_route_code(uuid) from public, anon;
grant execute on function my_route_code(uuid), reset_route_code(uuid) to authenticated;

-- Billarmania, Bros FC y SPORTLINE salen de la Ruta del mes.
-- 1) No entran a rutas nuevas. 2) Se quitan de las rutas ya armadas este mes (menos paradas ya visitadas).
-- 3) Cada parada quitada se reemplaza por otro local participante al azar que la persona no tenga.
do $f$
declare
  r record;
  v_new uuid;
begin
  update businesses set route_opt_out = true where name in ('Billarmania', 'Bros FC', 'SPORTLINE');

  for r in
    select s.user_id, s.month, s.business_id
    from route_stops s
    join businesses b on b.id = s.business_id
    where s.month = route_month() and b.name in ('Billarmania', 'Bros FC', 'SPORTLINE')
      and not exists (select 1 from route_visits v
                      where v.user_id = s.user_id and v.month = s.month and v.business_id = s.business_id)
  loop
    delete from route_stops where user_id = r.user_id and month = r.month and business_id = r.business_id;
    select b.id into v_new from businesses b
    where route_eligible(b.id)
      and not exists (select 1 from route_stops x where x.user_id = r.user_id and x.month = r.month and x.business_id = b.id)
    order by random() limit 1;
    if v_new is not null then
      insert into route_stops (user_id, month, business_id) values (r.user_id, r.month, v_new);
    end if;
  end loop;
end;
$f$;
