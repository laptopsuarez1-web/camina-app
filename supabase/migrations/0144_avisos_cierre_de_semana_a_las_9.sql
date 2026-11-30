-- 0144: los avisos de "terminó la semana" salían a las 00:05 (grupos) y 08:00 (ranking global) de Bolivia, fuera de la ventana de push
-- (9:00-21:00), así que el servidor los marcaba como "sin push" y solo quedaban en la bandeja.
-- Ahora el cierre de la semana sigue a las 00:05 (guarda resultados), pero los avisos se crean el lunes a las 9:10 de Bolivia (13:10 UTC):
--   1) Ranking global: a quien no está en ningún grupo, y a quien está en un grupo pero quedó entre los 10 primeros del mundo.
--   2) Grupos: "Terminó la semana en ..." a cada miembro.
-- Con el tope de 1 push por día, quien está en el top 10 recibe el del ranking global y el resto el de su grupo.
-- No cambia Puntos. Se revierte con cron.unschedule('queue-week-close') y volviendo a 0028/0110.

create or replace function close_group_week(p_week_start date) returns integer as $f$
declare
  v_count integer := 0;
begin
  insert into group_weekly_results (group_id, week_start, user_id, steps, goal_days, rank)
  select group_id, p_week_start, user_id, steps, goal_days,
         rank() over (partition by group_id order by steps desc, goal_days desc)::int
  from (
    select m.group_id, m.user_id,
           coalesce(sum(s.steps), 0)::int as steps,
           coalesce(count(*) filter (where s.steps >= p.daily_goal), 0)::int as goal_days
    from group_members m
    join profiles p on p.id = m.user_id
    left join steps_daily s on s.user_id = m.user_id and s.day >= p_week_start and s.day < p_week_start + 7
    where m.joined_at < (p_week_start + 7)::timestamp
    group by m.group_id, m.user_id
  ) t
  on conflict do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$f$ language plpgsql security definer set search_path = public;

create or replace function queue_group_week_notifications(p_week_start date) returns void
language sql security definer set search_path = public
as $f$
  insert into notifications_outbox (user_id, title, body, data, dedupe_key)
  select r.user_id,
         'Terminó la semana en ' || g.name || ' 🏁',
         case when r.rank = 1 then '¡Ganaste la semana con ' || r.steps || ' pasos!'
              else 'Quedaste #' || r.rank || ' con ' || r.steps || ' pasos. Ganó ' || w.full_name || '.' end,
         jsonb_build_object('type', 'group_week', 'group_id', r.group_id),
         'gweek:' || r.group_id || ':' || p_week_start || ':' || r.user_id
  from group_weekly_results r
  join groups g on g.id = r.group_id
  join group_weekly_results top on top.group_id = r.group_id and top.week_start = r.week_start and top.rank = 1
  join profiles w on w.id = top.user_id
  where r.week_start = p_week_start and r.steps > 0
  on conflict (dedupe_key) where dedupe_key is not null do nothing;
$f$;
revoke execute on function queue_group_week_notifications(date) from public, anon, authenticated;
grant execute on function queue_group_week_notifications(date) to service_role;

create or replace function queue_weekly_rank_notifications() returns void
language sql security definer set search_path = public
as $f$
  with w as (
    select (date_trunc('week', (now() at time zone 'America/La_Paz')::date)::date - 7) as d0,
           (date_trunc('week', (now() at time zone 'America/La_Paz')::date)::date - 1) as d1
  ),
  tot as (
    select s.user_id, sum(s.steps)::bigint as steps
    from steps_daily s
    join profiles p on p.id = s.user_id
    cross join w
    where s.day between w.d0 and w.d1 and coalesce(p.ranking_visible, true)
    group by s.user_id having sum(s.steps) > 0
  ),
  ranked as (select user_id, steps, rank() over (order by steps desc) as pos, count(*) over () as n from tot)
  insert into notifications_outbox (user_id, title, body, data, dedupe_key)
  select r.user_id,
         case when r.pos <= 3 then 'Subiste al podio mundial 🏆' else 'Tu semana en Camina' end,
         'Caminaste ' || replace(to_char(r.steps, 'FM999,999,999'), ',', '.') || ' pasos y quedaste #' || r.pos || ' de ' || r.n || ' en el ranking global. Hoy arranca el ranking nuevo.',
         jsonb_build_object('type', 'weekly_rank'),
         'weekly_rank:' || (select d0 from w) || ':' || r.user_id
  from ranked r
  where r.pos <= 10 or not exists (select 1 from group_members gm where gm.user_id = r.user_id)
  on conflict (dedupe_key) where dedupe_key is not null do nothing;
$f$;
revoke execute on function queue_weekly_rank_notifications() from public, anon, authenticated;
grant execute on function queue_weekly_rank_notifications() to service_role;

create or replace function queue_week_close_notifications() returns void
language plpgsql security definer set search_path = public
as $f$
declare v_week date := date_trunc('week', (now() at time zone 'America/La_Paz')::date)::date - 7;
begin
  perform close_group_week(v_week); -- por si el cierre de las 00:05 no corrió; no repite nada
  perform queue_weekly_rank_notifications();
  perform queue_group_week_notifications(v_week);
end;
$f$;
revoke execute on function queue_week_close_notifications() from public, anon, authenticated;
grant execute on function queue_week_close_notifications() to service_role;

do $f$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('queue-weekly-rank', 'queue-week-close');
    -- lunes 13:10 UTC = lunes 9:10 en Bolivia (dentro de la ventana de push)
    perform cron.schedule('queue-week-close', '10 13 * * 1', 'select queue_week_close_notifications()');
  end if;
end $f$;

-- Aviso "X se sumó" (solo plan 299 Bs, ya existe desde 0142): textos propios con la ciudad del local, cuatro variantes.
create or replace function queue_new_local_notifications() returns void
language plpgsql security definer set search_path = public
as $f$
declare
  v_week text := date_trunc('week', (now() at time zone 'America/La_Paz')::date)::date::text;
  v_done int;
  v_b record;
begin
  -- cuántos locales ya se anunciaron esta semana (tope 2)
  select count(distinct data->>'business_id') into v_done
  from notifications_outbox
  where data->>'type' = 'new_local' and created_at > now() - interval '7 days';
  if v_done >= 2 then return; end if;

  for v_b in
    select b.id, b.name, nullif(trim(b.city), '') as city from businesses b
    where coalesce(b.approved, false)
      and b.plan = 'paso_adelante'
      and b.created_at > now() - interval '14 days'
      and exists (select 1 from benefits be where be.business_id = b.id and be.active)
      and not exists (select 1 from notifications_outbox o where o.data->>'type' = 'new_local' and o.data->>'business_id' = b.id::text)
    order by b.created_at
    limit (2 - v_done)
  loop
    insert into notifications_outbox (user_id, title, body, data, dedupe_key)
    select p.id,
           v_b.name || ' se sumó a Camina',
           -- Cuatro frases que rotan según el local, con su ciudad.
           (array[
             'Abrió sus puertas' || coalesce(' en ' || v_b.city, '') || '. Camina hasta ahí y cambia tus Puntos.',
             'Nuevo' || coalesce(' en ' || v_b.city, '') || ': tus pasos ya valen aquí. Ve a conocerlo.',
             'Te espera' || coalesce(' en ' || v_b.city, '') || ' con un beneficio. Suma pasos y canjéalo.',
             'Llegó' || coalesce(' a ' || v_b.city, ' a tu ciudad') || '. Date una vuelta y mira qué puedes canjear.'
           ])[1 + abs(hashtext(v_b.id::text)) % 4],
           jsonb_build_object('type', 'new_local', 'business_id', v_b.id),
           'new_local:' || v_b.id || ':' || p.id
    from profiles p
    on conflict (dedupe_key) where dedupe_key is not null do nothing;
  end loop;
end;
$f$;
revoke execute on function queue_new_local_notifications() from public, anon, authenticated;
grant execute on function queue_new_local_notifications() to service_role;
