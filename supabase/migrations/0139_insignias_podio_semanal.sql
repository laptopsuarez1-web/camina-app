-- 0139: Insignias del podio del ranking global semanal (1.º oro, 2.º plata, 3.º bronce).
-- Se entregan al cerrar la semana (lunes a domingo, hora de Bolivia), con las mismas reglas del ranking global y de la escena
-- "Subiste al podio" (my_last_week_rank, 0072): solo quien tiene «aparecer en el ranking» encendido y sumó pasos; si hay empate,
-- las dos personas comparten el puesto. Se ven en el perfil como las demás insignias (user_badges) y se pueden elegir para la
-- fila del perfil (set_featured_badge acepta podio:1, podio:2 y podio:3). No da Puntos ni cambia nada más.
-- Cuándo: el lunes a las 0:05 de Bolivia se entregan (así ya están cuando sale el festejo del podio) las de la semana que cerró, y el martes a las 0:05 se confirman (el
-- domingo todavía se puede sincronizar hasta el lunes a la noche; si eso cambió el podio, se corrige ahí).
-- Idempotente: sí. Cómo se revierte: cron.unschedule de 'award-weekly-podium' y 'award-weekly-podium-final'; drop function
--   award_weekly_podium(); drop table weekly_podium_badges; volver a correr user_badges de 0126 (con el parche de 0135) y
--   set_featured_badge de 0088.

-- ---------- 1) Tabla: un puesto por persona por semana ----------
create table if not exists public.weekly_podium_badges (
  week_start date not null,                     -- lunes de la semana ganada
  user_id uuid not null references public.profiles (id) on delete cascade,
  position smallint not null check (position between 1 and 3),
  steps bigint not null,
  awarded_at timestamptz not null default now(),
  primary key (week_start, user_id)
);
create index if not exists weekly_podium_badges_user_idx on public.weekly_podium_badges (user_id);
alter table public.weekly_podium_badges enable row level security;
-- Sin políticas: nadie la lee ni la escribe directo. Se lee con user_badges y se escribe solo con award_weekly_podium.
revoke all on table public.weekly_podium_badges from public, anon, authenticated;

-- ---------- 2) Entregar el podio de la semana que cerró ----------
create or replace function public.award_weekly_podium() returns void
language plpgsql security definer set search_path = public
as $f$
declare
  v_a date := date_trunc('week', local_today())::date - 7;  -- lunes de la semana que cerró
  v_b date := date_trunc('week', local_today())::date;      -- lunes de esta semana
begin
  with podio as (
    select user_id, pos, steps from (
      select t.user_id, t.steps, rank() over (order by t.steps desc)::smallint as pos
      from (
        select s.user_id, sum(s.steps)::bigint as steps
        from steps_daily s
        join profiles p on p.id = s.user_id
        where p.ranking_visible = true and s.day >= v_a and s.day < v_b
        group by s.user_id
        having sum(s.steps) > 0
      ) t
    ) r
    where pos <= 3
  ),
  -- Si el podio cambió desde la primera entrega (pasos del domingo que llegaron tarde), se corrige.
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

-- ---------- 3) Insignias de una persona: se suma el podio ----------
-- Igual que 0126 (+ imagen propia del local de 0135). Nuevo: 'podium' = una por puesto ganado, con cuántas veces y la
-- última semana. Mismas reglas de quién las ve.
create or replace function public.user_badges(p_user uuid)
returns jsonb
language sql
stable security definer
set search_path to 'public'
as $f$
  with v as (
    select p_user = auth.uid()
        or coalesce((select ranking_visible from profiles where id = p_user), true)
        or exists (select 1 from friendships f where f.status = 'accepted'
                   and ((f.requester_id = auth.uid() and f.addressee_id = p_user) or (f.requester_id = p_user and f.addressee_id = auth.uid()))) as ok
  )
  select jsonb_build_object(
    'featured', case when (select ok from v) then (select featured_badge from profiles where id = p_user) end,
    'banner_url', (select case when profile_bg = 'foto' then profile_banner_url end from profiles where id = p_user),
    'routes', case when (select ok from v) then coalesce((select jsonb_agg(jsonb_build_object('month', month, 'completed_at', completed_at) order by month desc)
                        from route_participants where user_id = p_user and completed_at is not null), '[]'::jsonb) else '[]'::jsonb end,
    'locals', case when (select ok from v) then coalesce((select jsonb_agg(x order by x->>'points' desc) from (
        select jsonb_build_object('business_id', b.id, 'name', b.name, 'logo_url', coalesce(b.badge_image_url, b.logo_url), 'category', b.category,
          'points', sum(l.points)::int, 'level', level_name(sum(l.points)::int)) x
        from business_level_points l join businesses b on b.id = l.business_id
        where l.user_id = p_user group by b.id) t), '[]'::jsonb) else '[]'::jsonb end,
    'podium', case when (select ok from v) then coalesce((select jsonb_agg(jsonb_build_object('position', position, 'times', times, 'last_week', last_week) order by position)
        from (select position, count(*)::int as times, max(week_start) as last_week
              from weekly_podium_badges where user_id = p_user group by position) t), '[]'::jsonb) else '[]'::jsonb end
  );
$f$;

-- ---------- 4) Elegir para el perfil: también podio:1, podio:2 y podio:3 ----------
create or replace function set_featured_badge(p_badge text) returns void as $f$
declare
  v_keys text[];
  k text;
begin
  if auth.uid() is null then raise exception 'No autorizado'; end if;
  if p_badge is not null and p_badge <> '' then
    v_keys := string_to_array(p_badge, ',');
    if cardinality(v_keys) > 5 then raise exception 'Máximo 5 insignias'; end if;
    if cardinality(v_keys) <> (select count(distinct x) from unnest(v_keys) x) then raise exception 'Insignia inválida'; end if;
    foreach k in array v_keys loop
      if k !~ '^(ruta:[0-9]{4}-[0-9]{2}-01|local:[0-9a-f-]{36}|podio:[123])$' then raise exception 'Insignia inválida'; end if;
    end loop;
  end if;
  update profiles set featured_badge = nullif(p_badge, '') where id = auth.uid();
end;
$f$ language plpgsql security definer set search_path = public;
revoke execute on function set_featured_badge(text) from public, anon;
grant execute on function set_featured_badge(text) to authenticated;

-- ---------- 5) Cuándo corre (pg_cron va en hora UTC; Bolivia = UTC-4) ----------
-- Lunes 0:05 de Bolivia: se entregan. Martes 0:05 de Bolivia: se confirman con los pasos del domingo ya cerrados.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('award-weekly-podium', 'award-weekly-podium-final');
    perform cron.schedule('award-weekly-podium', '5 4 * * 1', 'select public.award_weekly_podium()');
    perform cron.schedule('award-weekly-podium-final', '5 4 * * 2', 'select public.award_weekly_podium()');
  end if;
end $$;
