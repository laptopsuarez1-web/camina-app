-- Camina. Ciudades donde Camina todavía no llegó (pedido de Marcos, 15 dic 2026).
-- Decisión: NO se bloquea a nadie. Quien elige Santa Cruz, La Paz, Cochabamba u otra ciudad usa la app y suma como todos;
-- canjear exige estar en el local (redeem_with_local_code ya valida la distancia), así que en la práctica canjean solo en Tarija.
-- Cuando Camina llegue a una ciudad (febrero), se limpian los Puntos de su gente y se activa:
--   select public.open_city('Santa Cruz de la Sierra');
-- Copia antes a archivo_apertura_ciudad (Puntos, pasos y rachas de esa ciudad), luego borra y pone cities.active = true.
-- No toca Tarija ni canjes hechos. Esta migración solo crea la función: no borra nada al aplicarla.

-- Abrir una ciudad: reinicia solo a su gente (copia a archivo y borra Puntos, pasos y rachas) y la activa.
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
