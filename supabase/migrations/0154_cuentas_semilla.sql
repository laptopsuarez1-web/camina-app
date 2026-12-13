-- Camina. 10 cuentas semilla (equipo de Camina) que caminan todos los días, para que la comunidad se vea viva desde el lanzamiento.
-- Reglas: sin ninguna etiqueta visible en la app; solo la bandera interna profiles.is_seed. No pueden iniciar sesión (sin clave),
-- no canjean, no pagan y no entran en métricas, número de usuarios ni podios (semanal/mensual).
-- Pasos: cada hora (7:07 a 1:07 de Bolivia) un trabajo de pg_cron sube los pasos de hoy de cada cuenta con un total distinto cada día.
-- Cómo se apaga: select cron.unschedule('pasos-cuentas-semilla');  Cómo se quitan: delete from auth.users where id in (select id from profiles where is_seed);

alter table profiles add column if not exists is_seed boolean not null default false;

-- ---------- 1) Las 10 cuentas ----------
do $$
declare
  r record;
begin
  for r in
    select * from (values
      ('5eed0001-0000-4000-8000-000000000001'::uuid, 'Camila Rojas',        'Miraflores',       3000, 9),
      ('5eed0001-0000-4000-8000-000000000002'::uuid, 'Diego Vaca',          'Centro',           8000, 14),
      ('5eed0001-0000-4000-8000-000000000003'::uuid, 'Valeria Flores',      'San Roque',        6000, 6),
      ('5eed0001-0000-4000-8000-000000000004'::uuid, 'Sebastián Lazcano',   'El Molino',       10000, 21),
      ('5eed0001-0000-4000-8000-000000000005'::uuid, 'Andrea Mamani',       'Las Panosas',      6000, 11),
      ('5eed0001-0000-4000-8000-000000000006'::uuid, 'Mauricio Cuéllar',    'Aeropuerto',       8000, 17),
      ('5eed0001-0000-4000-8000-000000000007'::uuid, 'Daniela Guzmán',      'Luis Pizarro',     5000, 4),
      ('5eed0001-0000-4000-8000-000000000008'::uuid, 'Rodrigo Arancibia',   'Juan XXIII',       7000, 19),
      ('5eed0001-0000-4000-8000-000000000009'::uuid, 'Fernanda Quiroga',    'Bella Vista',      6000, 8),
      ('5eed0001-0000-4000-8000-000000000010'::uuid, 'Gonzalo Montaño',     'Morros Blancos',  10000, 13)
    ) as t(id, nombre, zona, meta, dias)
  loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', r.id, 'authenticated', 'authenticated',
      'cuenta.' || right(r.id::text, 2) || '@semilla.camina.invalid', '', now(),
      '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', r.nombre),
      now() - (r.dias || ' days')::interval, now(), '', '', '', '')
    on conflict (id) do nothing;

    insert into profiles (id, full_name, zone, city, daily_goal, ranking_visible, is_seed, created_at)
    values (r.id, r.nombre, r.zona, 'Tarija', r.meta, true, true, now() - (r.dias || ' days')::interval)
    on conflict (id) do update set is_seed = true;
  end loop;
end $$;

-- ---------- 2) Pasos de hoy, distintos cada día ----------
-- Pocos pasos a propósito (entre ~900 y ~5.000 al día). Además, el ranking global los esconde del top 30 (ver sección 4).
-- Total del día = promedio de la persona (según su id) x variación del día (según id+día); 1 de cada ~9 días descansa.
-- Durante el día va subiendo (empieza 6:30, termina ~21:00 de Bolivia). Nunca baja.
create or replace function public.seed_steps_tick() returns integer
language plpgsql security definer set search_path = public
as $f$
declare
  v_dia date := local_today();
  v_hora numeric := extract(hour from (now() at time zone 'America/La_Paz')) + extract(minute from (now() at time zone 'America/La_Paz')) / 60.0;
  v_frac numeric := least(1, greatest(0, (v_hora - 6.5) / 14.5));
  r record;
  v_prom numeric; v_var numeric; v_desc numeric; v_total numeric; v_pasos integer; n integer := 0;
begin
  for r in select id, daily_goal from profiles where is_seed loop
    v_prom := (array[1600, 2200, 2900, 3600])[1 + abs(hashtext(r.id::text)) % 4];
    v_var  := 0.55 + 0.9 * ((abs(hashtext(r.id::text || v_dia::text)) % 10000) / 10000.0);
    v_desc := case when abs(hashtext('d' || r.id::text || v_dia::text)) % 9 = 0 then 0.4 else 1 end;
    v_total := v_prom * v_var * v_desc;
    -- pequeño desfase por persona para que no suban todas parejas
    v_pasos := floor(v_total * least(1, v_frac * (0.93 + 0.14 * ((abs(hashtext('f' || r.id::text || v_dia::text)) % 100) / 100.0))));
    if v_pasos > 0 then
      insert into steps_daily (user_id, day, steps, updated_at, goal)
      values (r.id, v_dia, v_pasos, now(), r.daily_goal)
      on conflict (user_id, day) do update set steps = greatest(steps_daily.steps, excluded.steps), updated_at = now();
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$f$;
revoke execute on function public.seed_steps_tick() from public, anon, authenticated;
grant execute on function public.seed_steps_tick() to service_role;

-- Cada hora, de 7:07 a 1:07 de Bolivia (UTC-4 = 11:07 a 05:07 UTC).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'pasos-cuentas-semilla';
    perform cron.schedule('pasos-cuentas-semilla', '7 0-5,11-23 * * *', 'select public.seed_steps_tick()');
  end if;
end $$;

-- ---------- 3) Fuera de métricas, número de usuarios y podios ----------
create or replace function app_user_count() returns integer
language sql stable security definer set search_path = public
as $$ select count(*)::integer from profiles where not is_seed; $$;

create or replace function community_weekly_average() returns numeric as $$
  select coalesce(avg(total), 0)
  from (
    select s.user_id, sum(s.steps) as total
    from steps_daily s join profiles p on p.id = s.user_id and not p.is_seed
    where s.day >= date_trunc('week', local_today())::date
    group by s.user_id
  ) totals;
$$ language sql stable security definer set search_path = public;

create or replace function public.award_weekly_podium() returns void
language plpgsql security definer set search_path = public
as $f$
declare
  v_a date := date_trunc('week', local_today())::date - 7;
  v_b date := date_trunc('week', local_today())::date;
begin
  with podio as (
    select user_id, pos, steps from (
      select t.user_id, t.steps, rank() over (order by t.steps desc)::smallint as pos
      from (
        select s.user_id, sum(s.steps)::bigint as steps
        from steps_daily s
        join profiles p on p.id = s.user_id
        where p.ranking_visible = true and not p.is_seed and s.day >= v_a and s.day < v_b
        group by s.user_id
        having sum(s.steps) > 0
      ) t
    ) r
    where pos <= 3
  ),
  fuera as (
    delete from weekly_podium_badges w
    where w.week_start = v_a and not exists (select 1 from podio x where x.user_id = w.user_id)
  )
  insert into weekly_podium_badges (week_start, user_id, position, steps)
  select v_a, user_id, pos, steps from podio
  on conflict (week_start, user_id) do update set position = excluded.position, steps = excluded.steps
  where weekly_podium_badges.position is distinct from excluded.position or weekly_podium_badges.steps is distinct from excluded.steps;
end;
$f$;
revoke execute on function public.award_weekly_podium() from public, anon, authenticated;
grant execute on function public.award_weekly_podium() to service_role;

create or replace function public.award_monthly_podium() returns void
language plpgsql security definer set search_path = public
as $f$
declare
  v_b date := date_trunc('month', local_today())::date;
  v_a date := (date_trunc('month', local_today()) - interval '1 month')::date;
begin
  with podio as (
    select user_id, pos, steps from (
      select t.user_id, t.steps, rank() over (order by t.steps desc)::smallint as pos
      from (
        select s.user_id, sum(s.steps)::bigint as steps
        from steps_daily s
        join profiles p on p.id = s.user_id
        where p.ranking_visible = true and not p.is_seed and s.day >= v_a and s.day < v_b
        group by s.user_id
        having sum(s.steps) > 0
      ) t
    ) r
    where pos <= 3
  ),
  fuera as (
    delete from monthly_podium_badges w
    where w.month = v_a and not exists (select 1 from podio x where x.user_id = w.user_id)
  )
  insert into monthly_podium_badges (month, user_id, position, steps)
  select v_a, user_id, pos, steps from podio
  on conflict (month, user_id) do update set position = excluded.position, steps = excluded.steps
  where monthly_podium_badges.position is distinct from excluded.position or monthly_podium_badges.steps is distinct from excluded.steps;
end;
$f$;
revoke execute on function public.award_monthly_podium() from public, anon, authenticated;
grant execute on function public.award_monthly_podium() to service_role;

-- ---------- 4) Ranking global: las cuentas semilla nunca quedan en el top 30 ----------
-- Una cuenta semilla solo aparece si al menos 30 personas reales tienen más pasos que ella esta semana.
-- Mi puesto (my_weekly_rank) no cuenta las cuentas semilla, así que no empujan a nadie hacia abajo.
create or replace function global_weekly_ranking(p_limit integer default 20)
returns table (user_id uuid, full_name text, photo_url text, total_steps bigint) as $$
  with tot as (
    select p.id, p.full_name, p.photo_url, p.is_seed, coalesce(sum(s.steps), 0)::bigint as total_steps
    from profiles p
    left join steps_daily s
      on s.user_id = p.id
      and s.day >= date_trunc('week', local_today())::date
    where p.ranking_visible = true
      and (p.id = auth.uid() or not users_blocked(auth.uid(), p.id))
    group by p.id, p.full_name, p.photo_url, p.is_seed
    having coalesce(sum(s.steps), 0) > 0
  )
  select t.id, t.full_name, t.photo_url, t.total_steps
  from tot t
  where not t.is_seed
     or (select count(*) from tot r where not r.is_seed and r.total_steps > t.total_steps) >= 30
  order by t.total_steps desc
  limit greatest(1, least(p_limit, 100));
$$ language sql stable security definer set search_path = public;

create or replace function my_weekly_rank() returns table (rank_position bigint, total_steps bigint) as $$
  with mine as (
    select coalesce(sum(s.steps), 0)::bigint as total
    from steps_daily s
    where s.user_id = auth.uid() and s.day >= date_trunc('week', local_today())::date
  )
  select 1 + (
           select count(*) from (
             select s.user_id from steps_daily s
             join profiles p on p.id = s.user_id
             where p.ranking_visible = true and not p.is_seed and s.day >= date_trunc('week', local_today())::date
             group by s.user_id having sum(s.steps) > (select total from mine)
           ) above
         ),
         mine.total
  from mine
  where auth.uid() is not null
    and mine.total > 0
    and coalesce((select ranking_visible from profiles where id = auth.uid()), false);
$$ language sql stable security definer set search_path = public;
