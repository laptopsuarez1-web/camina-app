-- 0141: Insignias del podio del ranking global del MES (1.º oro, 2.º plata, 3.º bronce), en forma de hexágono con el mes.
-- Igual que las semanales (0139): mismas reglas del ranking (solo quien tiene «aparecer en el ranking» encendido y sumó
-- pasos; si hay empate, comparten el puesto). Se entregan el día 1 a las 0:10 de Bolivia (las del mes que cerró) y el día 2
-- a las 0:10 se confirman (el último día del mes se puede sincronizar hasta el día 1 a la noche). Se ven en el perfil
-- (user_badges devuelve 'podium_month') y se pueden elegir para la fila del perfil (set_featured_badge acepta mes:AAAA-MM-01).
-- La app festeja una vez al entrar, con la insignia del mes que acaba de cerrar. No da Puntos ni cambia nada más.
-- Requiere 0139. Idempotente: sí.
-- Cómo se revierte: cron.unschedule de 'award-monthly-podium' y 'award-monthly-podium-final'; drop function
--   award_monthly_podium(); drop table monthly_podium_badges; volver a correr user_badges y set_featured_badge de 0139.

-- ---------- 1) Tabla y entrega del mes que cerró ----------
create table if not exists public.monthly_podium_badges (
  month date not null,                          -- día 1 del mes ganado
  user_id uuid not null references public.profiles (id) on delete cascade,
  position smallint not null check (position between 1 and 3),
  steps bigint not null,
  awarded_at timestamptz not null default now(),
  primary key (month, user_id)
);
create index if not exists monthly_podium_badges_user_idx on public.monthly_podium_badges (user_id);
alter table public.monthly_podium_badges enable row level security;
revoke all on table public.monthly_podium_badges from public, anon, authenticated;

create or replace function public.award_monthly_podium() returns void
language plpgsql security definer set search_path = public
as $f$
declare
  v_b date := date_trunc('month', local_today())::date;            -- día 1 de este mes
  v_a date := (date_trunc('month', local_today()) - interval '1 month')::date;  -- día 1 del mes que cerró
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

-- ---------- 2) Insignias de una persona: se suma el podio del mes ----------
-- Igual que 0139; nuevo: 'podium_month' = una por mes ganado, con el puesto (el más reciente primero).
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
              from weekly_podium_badges where user_id = p_user group by position) t), '[]'::jsonb) else '[]'::jsonb end,
    'podium_month', case when (select ok from v) then coalesce((select jsonb_agg(jsonb_build_object('month', month, 'position', position) order by month desc)
        from monthly_podium_badges where user_id = p_user), '[]'::jsonb) else '[]'::jsonb end
  );
$f$;

-- ---------- 3) Elegir para el perfil: también mes:AAAA-MM-01 ----------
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
      if k !~ '^(ruta:[0-9]{4}-[0-9]{2}-01|local:[0-9a-f-]{36}|podio:[123]|mes:[0-9]{4}-[0-9]{2}-01)$' then raise exception 'Insignia inválida'; end if;
    end loop;
  end if;
  update profiles set featured_badge = nullif(p_badge, '') where id = auth.uid();
end;
$f$ language plpgsql security definer set search_path = public;
revoke execute on function set_featured_badge(text) from public, anon;
grant execute on function set_featured_badge(text) to authenticated;

-- ---------- 4) Cuándo corre (pg_cron va en hora UTC; Bolivia = UTC-4) ----------
-- Día 1 a las 0:10 de Bolivia: se entregan. Día 2 a las 0:10: se confirman.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname in ('award-monthly-podium', 'award-monthly-podium-final');
    perform cron.schedule('award-monthly-podium', '10 4 1 * *', 'select public.award_monthly_podium()');
    perform cron.schedule('award-monthly-podium-final', '10 4 2 * *', 'select public.award_monthly_podium()');
  end if;
end $$;
