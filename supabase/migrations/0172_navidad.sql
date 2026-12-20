-- 0172: Navidad en Camina (temporada). Todo lo navideño de la app que necesita al servidor se prende y se apaga solo
-- con las fechas de esta tabla, sin hacer otra build. Necesita 0165 (Pasos dobles) aplicada antes.
--   * app_seasons: la temporada "navidad" (1 dic al 6 ene + ajustes del árbol). La app pregunta con season_now().
--   * app_season_testers: personas que ven la temporada antes de que empiece (para probarla en su teléfono).
--   * global_double_days: días dobles para TODOS (el Aguinaldo del 25 de diciembre). Usa el mismo Día doble de la
--     Ruta del mes: 1 Punto cada 500 pasos y tope 40. is_double_day() ahora mira también esta tabla.
--   * Árbol del grupo: 10 luces, una por día, desde el día en que se aplica esto (no antes del 21 de diciembre). La luz de
--     un día se enciende si al menos la mitad del grupo cumplió su meta ese día. Con 7 luces se enciende la estrella y todo
--     el grupo gana la insignia «Árbol encendido» (tree_badges). Vale para todos los grupos. No da Puntos.
--   * 25 de diciembre: Pasos dobles en la Plaza principal (Luis de Fuentes) y en la Plazuela Sucre, de 8:00 a 22:00
--     (boost_places, el mismo sistema de 0133/0165): adentro de la plaza cada 1.000 pasos dan 1 Punto más, hasta 20 por plaza.
-- Cómo se revierte: select cron.unschedule('award-tree-badges'); drop table tree_badges; user_badges y set_featured_badge de 0152;
--   delete from boost_places where name in ('Plaza principal', 'Plazuela Sucre') and starts_at::date = '2026-12-25';
--   delete from global_double_days; delete from app_seasons; y volver is_double_day() a la versión de la Ruta.

-- ---------- 1) Tablas ----------
create table if not exists app_seasons (
  key text primary key,
  starts_on date not null,
  ends_on date not null,
  config jsonb not null default '{}'::jsonb,
  check (ends_on >= starts_on)
);
alter table app_seasons enable row level security;  -- sin políticas: se lee solo con season_now()

create table if not exists app_season_testers (
  user_id uuid primary key references profiles (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table app_season_testers enable row level security;

create table if not exists global_double_days (
  day date primary key,
  label text not null
);
alter table global_double_days enable row level security;

-- El árbol arranca el día en que se aplica esto (o el 21 si se aplica antes) y dura 10 días. Si se vuelve a correr, no se mueve.
insert into app_seasons (key, starts_on, ends_on, config)
select 'navidad', '2026-12-01', '2027-01-06',
       jsonb_build_object('tree_from', d, 'tree_to', d + 9, 'tree_goal', 7)
from (select greatest(date '2026-12-21', local_today()) as d) x
on conflict (key) do nothing;

-- Insignia «Árbol encendido»: una por persona y por año, con el grupo con el que la ganó.
create table if not exists tree_badges (
  user_id uuid not null references profiles (id) on delete cascade,
  year integer not null,
  group_id uuid references groups (id) on delete set null,
  group_name text,
  awarded_at timestamptz not null default now(),
  primary key (user_id, year)
);
alter table tree_badges enable row level security;  -- sin políticas: se lee con user_badges()
revoke all on table tree_badges from public, anon, authenticated;

insert into global_double_days (day, label) values ('2026-12-25', 'Aguinaldo de Camina')
on conflict (day) do nothing;

-- ---------- 2) Temporada activa ----------
-- La temporada que vale hoy para esta persona: la de las fechas de hoy o, si es probador, la próxima que todavía no terminó.
create or replace function active_season(p_user uuid) returns app_seasons as $f$
  select s.* from app_seasons s
  where local_today() <= s.ends_on
    and (local_today() >= s.starts_on or exists (select 1 from app_season_testers t where t.user_id = p_user))
  order by s.starts_on
  limit 1;
$f$ language sql stable security definer set search_path = public;

-- Lo que la app necesita saber: qué temporada hay, si es vista previa y el próximo día doble para todos.
create or replace function season_now() returns jsonb as $f$
declare
  s app_seasons;
  v_today date := local_today();
  d global_double_days;
begin
  if auth.uid() is null then return null; end if;
  s := active_season(auth.uid());
  if s.key is null then return null; end if;
  select * into d from global_double_days where day >= v_today and day <= s.ends_on + 7 order by day limit 1;
  return jsonb_build_object(
    'key', s.key,
    'starts_on', s.starts_on,
    'ends_on', s.ends_on,
    'preview', v_today < s.starts_on,
    'double_day', case when d.day is null then null else jsonb_build_object('day', d.day, 'label', d.label, 'today', d.day = v_today) end
  );
end;
$f$ language plpgsql stable security definer set search_path = public;

-- ---------- 3) Aguinaldo: días dobles para todos ----------
create or replace function is_double_day(p_user uuid, p_day date) returns boolean as $f$
  select exists (select 1 from route_participants where user_id = p_user and double_day = p_day and completed_at is not null)
      or exists (select 1 from global_double_days where day = p_day);
$f$ language sql stable security definer set search_path = public;

-- ---------- 4) Árbol del grupo ----------
-- El cálculo, sin mirar quién pregunta (lo usan group_tree, el premio y el reloj). Por día: cuántos cumplieron y quiénes.
create or replace function group_tree_core(p_group uuid, s app_seasons) returns jsonb as $f$
declare
  v_from date := coalesce((s.config->>'tree_from')::date, s.starts_on);
  v_to date := coalesce((s.config->>'tree_to')::date, s.ends_on);
  v_goal integer := coalesce((s.config->>'tree_goal')::int, 7);
  v_n integer;
  v_need integer;
  v_today date := local_today();
  v_days jsonb;
  v_lit integer;
  v_today_met uuid[];
begin
  select count(*) into v_n from group_members where group_id = p_group;
  if v_n = 0 then return null; end if;
  v_need := greatest(1, ceil(v_n / 2.0)::int);

  with days as (
    select d::date as day from generate_series(v_from, v_to, interval '1 day') d
  ), met as (
    select dd.day,
           coalesce(array_agg(m.user_id) filter (where sd.steps >= greatest(coalesce(nullif(sd.goal, 0), p.daily_goal), 1000)), '{}') as ids
    from days dd
    cross join group_members m
    join profiles p on p.id = m.user_id
    left join steps_daily sd on sd.user_id = m.user_id and sd.day = dd.day
    where m.group_id = p_group
    group by dd.day
  )
  select jsonb_agg(jsonb_build_object('day', day, 'met', cardinality(ids), 'ids', to_jsonb(ids),
                                      'lit', day <= v_today and cardinality(ids) >= v_need) order by day),
         count(*) filter (where day <= v_today and cardinality(ids) >= v_need)::int
    into v_days, v_lit
  from met;

  select coalesce((select array(select jsonb_array_elements_text(d->'ids')::uuid)), '{}') into v_today_met
  from jsonb_array_elements(v_days) d where (d->>'day')::date = v_today;

  return jsonb_build_object(
    'from', v_from,
    'to', v_to,
    'goal', v_goal,
    'members', v_n,
    'need', v_need,
    'lights', jsonb_array_length(v_days),
    'lit', v_lit,
    'complete', v_lit >= v_goal,
    'days', v_days,
    'today', case when v_today between v_from and v_to
                  then jsonb_build_object('day', v_today, 'met', cardinality(coalesce(v_today_met, '{}')), 'need', v_need,
                                          'lit', cardinality(coalesce(v_today_met, '{}')) >= v_need,
                                          'met_ids', to_jsonb(coalesce(v_today_met, '{}')))
                  else null end
  );
end;
$f$ language plpgsql stable security definer set search_path = public;

-- El árbol de un grupo para quien es parte de él.
create or replace function group_tree(p_group uuid) returns jsonb as $f$
declare
  v_user uuid := auth.uid();
  s app_seasons;
begin
  if v_user is null or not exists (select 1 from group_members where group_id = p_group and user_id = v_user) then
    return null;
  end if;
  s := active_season(v_user);
  if s.key is distinct from 'navidad' then return null; end if;
  return group_tree_core(p_group, s);
end;
$f$ language plpgsql stable security definer set search_path = public;

-- Los árboles de todos mis grupos (para la lista de Grupos).
create or replace function my_group_trees() returns jsonb as $f$
  select coalesce(jsonb_agg(jsonb_build_object('group_id', m.group_id, 'tree', t.tree)), '[]'::jsonb)
  from group_members m
  cross join lateral (select group_tree(m.group_id) as tree) t
  where m.user_id = auth.uid() and t.tree is not null;
$f$ language sql stable security definer set search_path = public;

-- Insignia «Árbol encendido»: a todo el grupo cuyo árbol llegó a la estrella. Una por persona y por año (la primera vale).
create or replace function _award_tree_badges(p_group uuid default null) returns integer as $f$
declare
  s app_seasons;
  g record;
  t jsonb;
  n integer := 0;
  k integer;
begin
  select * into s from app_seasons where key = 'navidad' and local_today() between starts_on and ends_on;
  if s.key is null then return 0; end if;
  for g in select gr.id, gr.name from groups gr where p_group is null or gr.id = p_group loop
    t := group_tree_core(g.id, s);
    if t is not null and (t->>'complete')::boolean then
      insert into tree_badges (user_id, year, group_id, group_name)
      select m.user_id, extract(year from s.starts_on)::int, g.id, g.name from group_members m where m.group_id = g.id
      on conflict (user_id, year) do nothing;
      get diagnostics k = row_count;
      n := n + k;
    end if;
  end loop;
  return n;
end;
$f$ language plpgsql volatile security definer set search_path = public;
revoke execute on function _award_tree_badges(uuid) from public, anon, authenticated;

-- La app la pide apenas ve la estrella encendida (así no espera al reloj). Solo para un grupo propio.
create or replace function claim_tree_badge(p_group uuid) returns integer as $f$
begin
  if auth.uid() is null or not exists (select 1 from group_members where group_id = p_group and user_id = auth.uid()) then
    return 0;
  end if;
  return _award_tree_badges(p_group);
end;
$f$ language plpgsql volatile security definer set search_path = public;

-- El reloj: cada 30 minutos revisa todos los grupos (por si nadie abrió la app).
create or replace function award_tree_badges() returns integer language sql security definer set search_path = public
as $f$ select public._award_tree_badges(null) $f$;
revoke execute on function award_tree_badges() from public, anon, authenticated;
grant execute on function award_tree_badges() to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'award-tree-badges';
    perform cron.schedule('award-tree-badges', '*/30 * * * *', 'select public.award_tree_badges()');
  end if;
end $$;

-- Insignias de una persona (igual que 0152) + 'tree' = { year, group_name, awarded_at } (la más reciente) o null.
create or replace function user_badges(p_user uuid) returns jsonb as $f$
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
        from monthly_podium_badges where user_id = p_user), '[]'::jsonb) else '[]'::jsonb end,
    'pioneer', case when (select ok from v) then (select jsonb_build_object('awarded_at', awarded_at) from pioneer_badges where user_id = p_user) end,
    'tree', case when (select ok from v) then (select jsonb_build_object('year', year, 'group_name', group_name, 'awarded_at', awarded_at)
        from tree_badges where user_id = p_user order by year desc limit 1) end
  );
$f$ language sql stable security definer set search_path = public;

-- Elegir para el perfil: también 'arbol'.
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
      if k !~ '^(ruta:[0-9]{4}-[0-9]{2}-01|local:[0-9a-f-]{36}|podio:[123]|mes:[0-9]{4}-[0-9]{2}-01|pionero|arbol)$' then raise exception 'Insignia inválida'; end if;
    end loop;
  end if;
  update profiles set featured_badge = nullif(p_badge, '') where id = auth.uid();
end;
$f$ language plpgsql security definer set search_path = public;
revoke execute on function set_featured_badge(text) from public, anon;
grant execute on function set_featured_badge(text) to authenticated;

-- ---------- 5) Permisos ----------
revoke execute on function active_season(uuid), is_double_day(uuid, date), group_tree_core(uuid, app_seasons) from public, anon, authenticated;
revoke execute on function season_now(), group_tree(uuid), my_group_trees(), claim_tree_badge(uuid) from public, anon;
grant execute on function season_now(), group_tree(uuid), my_group_trees(), claim_tree_badge(uuid) to authenticated;

-- ---------- 6) 25 de diciembre: Pasos dobles en la plaza principal y en la Plazuela Sucre ----------
-- Centro de cada plaza (OpenStreetMap y Google). Radio 90 m la principal y 70 m la plazuela (+40 m de margen del GPS que ya
-- suma boost_update): cubren la plaza y la vereda de enfrente, y las dos zonas no se tocan (están a ~275 m).
insert into boost_places (name, address, lat, lng, radius_m, starts_at, ends_at, max_points, steps_per_point)
select v.name, v.address, v.lat, v.lng, v.radius_m, '2026-12-25 08:00:00-04', '2026-12-25 22:00:00-04', 20, 1000
from (values
  ('Plaza principal', 'Plaza Luis de Fuentes y Vargas', -21.5339008::double precision, -64.7342452::double precision, 90),
  ('Plazuela Sucre', 'Plazuela Sucre, cerca de la Casa Dorada', -21.5354625::double precision, -64.7321719::double precision, 70)
) as v(name, address, lat, lng, radius_m)
where not exists (
  select 1 from boost_places b where b.name = v.name and b.starts_at = '2026-12-25 08:00:00-04'::timestamptz
);
