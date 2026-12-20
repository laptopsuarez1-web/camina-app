-- 0171: Medición de uso de la app (pedido de Marcos, 19 dic 2026).
-- Qué guarda: qué pantalla abre cada persona y a qué local toca (ficha o pin del mapa), con la hora,
-- la versión de la app y el sistema (ios/android/web). NO guarda ubicación, texto escrito ni nada más.
-- Quién escribe: solo la app, por log_app_events (lote de hasta 50 eventos), siempre a nombre de auth.uid().
-- Quién lee: solo administradores (app_admins), por app_usage_summary y app_business_taps. Nadie lee la tabla directo.
-- Se borra con la cuenta (on delete cascade). La política de privacidad lo menciona (web y app, dic 2026).
-- Cómo se revierte: drop function app_business_taps, app_usage_summary, log_app_events; drop table app_events.

create table if not exists app_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles (id) on delete cascade,
  event text not null check (event in ('screen_view', 'business_open', 'map_pin_tap')),
  screen text check (screen is null or length(screen) <= 60),
  business_id uuid references businesses (id) on delete cascade,
  source text check (source is null or length(source) <= 30),
  app_version text check (app_version is null or length(app_version) <= 20),
  platform text check (platform is null or platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default now()
);

create index if not exists app_events_created_idx on app_events (created_at desc);
create index if not exists app_events_business_idx on app_events (business_id, created_at desc) where business_id is not null;
create index if not exists app_events_user_idx on app_events (user_id, created_at desc);

alter table app_events enable row level security;
-- Sin políticas: nadie lee ni escribe directo; todo pasa por las funciones de abajo.
revoke all on table app_events from public, anon, authenticated;

-- Recibe un lote de eventos de la app. Ignora en silencio lo que no tenga forma válida
-- (la medición nunca debe hacer fallar la app). Tope: 50 por llamada y 600 por persona por hora.
create or replace function log_app_events(p_events jsonb, p_app_version text default null, p_platform text default null)
returns integer as $$
declare
  v_uid uuid := auth.uid();
  v_recent integer;
  v_inserted integer := 0;
  v_platform text := case when p_platform in ('ios', 'android', 'web') then p_platform end;
  v_version text := left(p_app_version, 20);
begin
  if v_uid is null or p_events is null or jsonb_typeof(p_events) <> 'array' then
    return 0;
  end if;

  select count(*) into v_recent
  from app_events
  where user_id = v_uid and created_at > now() - interval '1 hour';
  if v_recent >= 600 then
    return 0;
  end if;

  with raw as (
    select e
    from jsonb_array_elements(p_events) with ordinality as x(e, n)
    where jsonb_typeof(e) = 'object'
    order by n
    limit least(50, 600 - v_recent)
  ), parsed as (
    select
      e ->> 'e' as event,
      nullif(left(e ->> 's', 60), '') as screen,
      case when (e ->> 'b') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (e ->> 'b')::uuid end as business_id,
      nullif(left(e ->> 'src', 30), '') as source,
      -- La hora la pone el teléfono (el lote sale cada unos segundos), pero no se acepta del futuro ni de más de 1 día atrás.
      case
        when (e ->> 't') ~ '^\d{4}-\d{2}-\d{2}T' then
          greatest(now() - interval '1 day', least(now(), (e ->> 't')::timestamptz))
        else now()
      end as created_at
    from raw
  )
  insert into app_events (user_id, event, screen, business_id, source, app_version, platform, created_at)
  select v_uid, p.event, p.screen, b.id, p.source, v_version, v_platform, p.created_at
  from parsed p
  left join businesses b on b.id = p.business_id
  where p.event in ('screen_view', 'business_open', 'map_pin_tap')
    and (p.event = 'screen_view') = (p.screen is not null)
    and (p.event = 'screen_view' or b.id is not null);

  get diagnostics v_inserted = row_count;
  return v_inserted;
exception when others then
  return 0;
end;
$$ language plpgsql volatile security definer set search_path = public;

revoke execute on function log_app_events(jsonb, text, text) from public, anon;
grant execute on function log_app_events(jsonb, text, text) to authenticated;

-- Resumen por pantalla (solo admin): cuántas veces se abrió y cuántas personas distintas, en los últimos p_days días.
-- Deja afuera cuentas de administrador y de prueba.
create or replace function app_usage_summary(p_days integer default 7)
returns table (screen text, opens bigint, people bigint) as $$
begin
  if not is_admin() then
    raise exception 'solo administradores';
  end if;
  return query
  select ev.screen, count(*)::bigint, count(distinct ev.user_id)::bigint
  from app_events ev
  where ev.event = 'screen_view'
    and ev.created_at > now() - make_interval(days => greatest(1, least(p_days, 365)))
    and not exists (select 1 from app_admins a where a.user_id = ev.user_id)
    and not exists (select 1 from qa_accounts q where q.user_id = ev.user_id)
  group by ev.screen
  order by 2 desc;
end;
$$ language plpgsql stable security definer set search_path = public;

-- Toques por local (solo admin): fichas abiertas y pines tocados en el mapa, con personas distintas.
create or replace function app_business_taps(p_days integer default 7)
returns table (business_id uuid, business_name text, profile_opens bigint, map_pin_taps bigint, people bigint) as $$
begin
  if not is_admin() then
    raise exception 'solo administradores';
  end if;
  return query
  select b.id, b.name,
    count(*) filter (where ev.event = 'business_open')::bigint,
    count(*) filter (where ev.event = 'map_pin_tap')::bigint,
    count(distinct ev.user_id)::bigint
  from app_events ev
  join businesses b on b.id = ev.business_id
  where ev.event in ('business_open', 'map_pin_tap')
    and ev.created_at > now() - make_interval(days => greatest(1, least(p_days, 365)))
    and not exists (select 1 from app_admins a where a.user_id = ev.user_id)
    and not exists (select 1 from qa_accounts q where q.user_id = ev.user_id)
  group by b.id, b.name
  order by 3 desc, 4 desc;
end;
$$ language plpgsql stable security definer set search_path = public;

revoke execute on function app_usage_summary(integer) from public, anon;
revoke execute on function app_business_taps(integer) from public, anon;
grant execute on function app_usage_summary(integer) to authenticated;
grant execute on function app_business_taps(integer) to authenticated;
