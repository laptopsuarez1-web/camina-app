-- Camina. Ciudades que todavía no abren (pedido de Marcos, 15 dic 2026).
-- Quien se registra en una ciudad donde Camina aún no llegó (cities.active = false) NO puede sumar pasos ni Puntos.
-- El bloqueo es en el servidor (la app solo muestra «Próximamente»):
--   1) device_allows_steps(): sin ciudad abierta no entra ningún paso (cubre pasos, Ruta del mes y pasos dobles).
--   2) Triggers: ninguna fila nueva en points_ledger (ganar), steps_daily ni pioneer_badges para cuentas de ciudad cerrada
--      (cubre retos, racha, regalo Pionero, referidos, etc.). Gastar Puntos (amount < 0) no se bloquea.
-- Abrir una ciudad: select public.open_city('Santa Cruz de la Sierra');  (archiva y reinicia SOLO a la gente de esa ciudad, y la activa).
-- Es idempotente y no toca a Tarija. Se aplica una vez en el SQL Editor de Supabase.

create or replace function public.city_is_open(p_city text) returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce((select c.active from cities c where c.name = p_city), false) $$;
revoke execute on function public.city_is_open(text) from public, anon, authenticated;

create or replace function public.user_city_is_open(p_user uuid) returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce((select city_is_open(p.city) from profiles p where p.id = p_user), true) $$;
revoke execute on function public.user_city_is_open(uuid) from public, anon, authenticated;

-- 1) Pasos: mismo candado de celular de antes, más ciudad abierta.
create or replace function public.device_allows_steps(p_user uuid) returns boolean as $$
  select coalesce(
    (select o.user_id = p_user
       from user_devices d join device_owners o on o.device_id = d.device_id
      where d.user_id = p_user
      order by d.last_seen desc
      limit 1),
    false)
  and user_city_is_open(p_user);
$$ language sql stable security definer set search_path = public;
revoke execute on function public.device_allows_steps(uuid) from public, anon, authenticated;

-- 2) Candado general: la fila se descarta en silencio si la cuenta es de una ciudad cerrada.
create or replace function public._skip_closed_city_row() returns trigger
language plpgsql security definer set search_path = public
as $f$
begin
  if tg_table_name = 'points_ledger' and new.amount <= 0 then return new; end if;
  if not user_city_is_open(new.user_id) then return null; end if;
  return new;
end;
$f$;
revoke execute on function public._skip_closed_city_row() from public, anon, authenticated;

drop trigger if exists closed_city_points on public.points_ledger;
create trigger closed_city_points before insert on public.points_ledger
  for each row execute function public._skip_closed_city_row();
drop trigger if exists closed_city_steps on public.steps_daily;
create trigger closed_city_steps before insert on public.steps_daily
  for each row execute function public._skip_closed_city_row();
drop trigger if exists closed_city_pioneer on public.pioneer_badges;
create trigger closed_city_pioneer before insert on public.pioneer_badges
  for each row execute function public._skip_closed_city_row();

-- 3) Abrir una ciudad: reinicia solo a su gente (copia a archivo y borra Puntos, pasos y rachas) y la activa.
create table if not exists public.archivo_apertura_ciudad (
  id bigserial primary key,
  ciudad text not null,
  tabla text not null,
  fila jsonb not null,
  archivado_en timestamptz not null default now()
);
alter table public.archivo_apertura_ciudad enable row level security;
revoke all on table public.archivo_apertura_ciudad from public, anon, authenticated;

create or replace function public.open_city(p_city text) returns jsonb
language plpgsql security definer set search_path = public
as $f$
declare
  n_l int; n_s int; n_c int;
begin
  if not exists (select 1 from cities where name = p_city) then raise exception 'Esa ciudad no existe: %', p_city; end if;
  if p_city = 'Tarija' then raise exception 'Tarija ya está abierta y no se reinicia aquí'; end if;
  -- Retiene lo ganado antes de abrir (por si alguna fila se coló).
  insert into archivo_apertura_ciudad (ciudad, tabla, fila) select p_city, 'points_ledger', to_jsonb(l) from points_ledger l join profiles p on p.id = l.user_id where p.city = p_city;
  delete from points_ledger l using profiles p where p.id = l.user_id and p.city = p_city;
  get diagnostics n_l = row_count;
  insert into archivo_apertura_ciudad (ciudad, tabla, fila) select p_city, 'steps_daily', to_jsonb(s) from steps_daily s join profiles p on p.id = s.user_id where p.city = p_city;
  delete from steps_daily s using profiles p where p.id = s.user_id and p.city = p_city;
  get diagnostics n_s = row_count;
  insert into archivo_apertura_ciudad (ciudad, tabla, fila) select p_city, 'streak_claims', to_jsonb(c) from streak_claims c join profiles p on p.id = c.user_id where p.city = p_city;
  delete from streak_claims c using profiles p where p.id = c.user_id and p.city = p_city;
  get diagnostics n_c = row_count;
  update cities set active = true where name = p_city;
  return jsonb_build_object('ciudad', p_city, 'puntos_borrados', n_l, 'pasos_borrados', n_s, 'rachas_borradas', n_c);
end;
$f$;
revoke execute on function public.open_city(text) from public, anon, authenticated;
