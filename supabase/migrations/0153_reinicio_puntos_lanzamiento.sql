-- Camina. Reinicio de Puntos y pasos para el lanzamiento (15 dic 2026, 00:05 hora de Bolivia = 04:05 UTC).
-- Pedido de Marcos: lo que sumaron las cuentas de prueba antes del lanzamiento no cuenta; desde el 15 todo suma oficialmente.
-- Qué hace (una sola vez, solo en 15 dic 2026 04:05 UTC o después):
--   1) COPIA a tablas reinicio_20261215_* (archivo) y luego borra de las tablas vivas:
--      steps_daily (días antes del 15), points_ledger (todo lo ganado/gastado antes del corte, MENOS las entradas
--      con note 'Regalo Pionero'), streak_claims, weekly_podium_badges, monthly_podium_badges, group_weekly_results.
--   2) NO toca canjes (redemptions), comercios, beneficios, tarjetas de fidelidad, pagos, amigos, grupos ni referidos.
--   3) Queda anotado en reinicio_log; si se llama otra vez no hace nada.
-- Cuándo corre: pg_cron lo lanza el 15 dic 04:05 UTC (antes de la entrega del regalo Pionero de las 00:10 de Bolivia).
--   Si esta migración se aplica después de esa hora, corre al final de este archivo. Antes de esa hora no hace nada.
-- Cómo se revierte: select public.restore_reinicio_20261215(); devuelve las filas archivadas (no pisa nada nuevo).

create table if not exists public.reinicio_log (
  clave text primary key,
  ejecutado_en timestamptz not null default now(),
  detalle jsonb
);
alter table public.reinicio_log enable row level security;
revoke all on table public.reinicio_log from public, anon, authenticated;

create or replace function public.reset_points_for_launch() returns jsonb
language plpgsql security definer set search_path = public
as $f$
declare
  v_corte constant timestamptz := timestamptz '2026-12-15 00:05:00-04';
  v_dia constant date := date '2026-12-15';
  n_steps int; n_ledger int; n_claims int; n_weekly int; n_monthly int; n_groups int;
  v_res jsonb;
begin
  if now() < v_corte then raise exception 'Todavía no es hora del reinicio (15 dic 00:05 Bolivia)'; end if;
  if exists (select 1 from reinicio_log where clave = 'reinicio_20261215') then
    return jsonb_build_object('ya_ejecutado', true);
  end if;

  create table if not exists reinicio_20261215_steps_daily (like steps_daily including all);
  create table if not exists reinicio_20261215_points_ledger (like points_ledger including all);
  create table if not exists reinicio_20261215_streak_claims (like streak_claims including all);
  create table if not exists reinicio_20261215_weekly_podium_badges (like weekly_podium_badges including all);
  create table if not exists reinicio_20261215_monthly_podium_badges (like monthly_podium_badges including all);
  create table if not exists reinicio_20261215_group_weekly_results (like group_weekly_results including all);
  alter table reinicio_20261215_steps_daily enable row level security;
  alter table reinicio_20261215_points_ledger enable row level security;
  alter table reinicio_20261215_streak_claims enable row level security;
  alter table reinicio_20261215_weekly_podium_badges enable row level security;
  alter table reinicio_20261215_monthly_podium_badges enable row level security;
  alter table reinicio_20261215_group_weekly_results enable row level security;
  revoke all on table reinicio_20261215_steps_daily, reinicio_20261215_points_ledger, reinicio_20261215_streak_claims,
    reinicio_20261215_weekly_podium_badges, reinicio_20261215_monthly_podium_badges, reinicio_20261215_group_weekly_results
    from public, anon, authenticated;

  -- Pasos: solo días anteriores al 15 (los del 15 en adelante son oficiales).
  insert into reinicio_20261215_steps_daily select * from steps_daily where day < v_dia;
  delete from steps_daily where day < v_dia;
  get diagnostics n_steps = row_count;

  -- Puntos: todo lo anterior al corte, salvo el regalo Pionero.
  insert into reinicio_20261215_points_ledger
    select * from points_ledger where earned_at < v_corte and coalesce(note, '') not ilike 'Regalo Pionero%';
  delete from points_ledger where earned_at < v_corte and coalesce(note, '') not ilike 'Regalo Pionero%';
  get diagnostics n_ledger = row_count;

  insert into reinicio_20261215_streak_claims select * from streak_claims where block_end < v_dia;
  delete from streak_claims where block_end < v_dia;
  get diagnostics n_claims = row_count;

  insert into reinicio_20261215_weekly_podium_badges select * from weekly_podium_badges where week_start < v_dia;
  delete from weekly_podium_badges where week_start < v_dia;
  get diagnostics n_weekly = row_count;

  insert into reinicio_20261215_monthly_podium_badges select * from monthly_podium_badges where month < v_dia;
  delete from monthly_podium_badges where month < v_dia;
  get diagnostics n_monthly = row_count;

  insert into reinicio_20261215_group_weekly_results select * from group_weekly_results where week_start < v_dia;
  delete from group_weekly_results where week_start < v_dia;
  get diagnostics n_groups = row_count;

  v_res := jsonb_build_object('steps_daily', n_steps, 'points_ledger', n_ledger, 'streak_claims', n_claims,
    'weekly_podium', n_weekly, 'monthly_podium', n_monthly, 'group_weekly_results', n_groups);
  insert into reinicio_log (clave, detalle) values ('reinicio_20261215', v_res);

  -- Era un trabajo de una sola vez: se quita del cron.
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'reinicio-puntos-15-dic';
  end if;
  return v_res;
end;
$f$;
revoke execute on function public.reset_points_for_launch() from public, anon, authenticated;
grant execute on function public.reset_points_for_launch() to service_role;

-- Deshacer: vuelve a poner lo archivado (ignora lo que ya exista).
create or replace function public.restore_reinicio_20261215() returns void
language plpgsql security definer set search_path = public
as $f$
begin
  insert into steps_daily select * from reinicio_20261215_steps_daily on conflict do nothing;
  insert into points_ledger select * from reinicio_20261215_points_ledger on conflict do nothing;
  insert into streak_claims select * from reinicio_20261215_streak_claims on conflict do nothing;
  insert into weekly_podium_badges select * from reinicio_20261215_weekly_podium_badges on conflict do nothing;
  insert into monthly_podium_badges select * from reinicio_20261215_monthly_podium_badges on conflict do nothing;
  insert into group_weekly_results select * from reinicio_20261215_group_weekly_results on conflict do nothing;
  delete from reinicio_log where clave = 'reinicio_20261215';
end;
$f$;
revoke execute on function public.restore_reinicio_20261215() from public, anon, authenticated;
grant execute on function public.restore_reinicio_20261215() to service_role;

-- Cuándo corre: 15 dic, 04:05 UTC (00:05 en Bolivia).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'reinicio-puntos-15-dic';
    perform cron.schedule('reinicio-puntos-15-dic', '5 4 15 12 *', 'select public.reset_points_for_launch()');
  end if;
  -- Si se aplica tarde (después del corte), corre ahora mismo. Antes del corte no hace nada.
  if now() >= timestamptz '2026-12-15 00:05:00-04' then
    perform public.reset_points_for_launch();
  end if;
end $$;
