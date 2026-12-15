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
