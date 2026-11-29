-- 0142: avisos "se sumó a Camina" solo para locales del plan Paso Adelante, Bs 299 (máx. 2 por semana) + interruptor "Locales y novedades".
-- No escribe nada por sí sola: crea la columna, la función y un cron diario (13:00 de Bolivia = 17:00 UTC). Se revierte con cron.unschedule('queue-new-locals').
alter table profiles add column if not exists push_novedades boolean not null default true;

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
    select b.id, b.name from businesses b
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
           'Ve a visitarlos y canjea tus Puntos.',
           jsonb_build_object('type', 'new_local', 'business_id', v_b.id),
           'new_local:' || v_b.id || ':' || p.id
    from profiles p
    on conflict (dedupe_key) where dedupe_key is not null do nothing;
  end loop;
end;
$f$;
revoke execute on function queue_new_local_notifications() from public, anon, authenticated;
grant execute on function queue_new_local_notifications() to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'queue-new-locals';
    perform cron.schedule('queue-new-locals', '0 17 * * *', 'select queue_new_local_notifications()');
  end if;
end $$;
