-- 0137: Leyenda del mes en Canjes, GENERAL: quien más canjeó en el mes sumando todos los locales
-- (canjes confirmados + visitas confirmadas de la Ruta del mes). Mes en curso, hora de Bolivia.
-- Cada quien solo recibe su propio dato: is_me = true solo para el primero. Idempotente. Se revierte con: drop function public.redeem_legend();
create or replace function public.redeem_legend()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
stable
as $f$
declare
  v_month date := date_trunc('month', (now() at time zone 'America/La_Paz'))::date;
  v_from timestamptz := (v_month::timestamp at time zone 'America/La_Paz');
  v_top record;
begin
  if auth.uid() is null then raise exception 'No autorizado'; end if;
  with v as (
    select user_id, confirmed_at as at from redemptions where status = 'confirmed' and confirmed_at >= v_from
    union all
    select user_id, coalesce(decided_at, created_at) from route_visits where status = 'confirmed' and month = v_month
  ), c as (
    select user_id, count(*)::int as n, max(at) as last_at from v group by user_id
  )
  select c.user_id, c.n into v_top
  from c join profiles p on p.id = c.user_id
  where coalesce(p.suspended, false) = false
  order by c.n desc, c.last_at asc
  limit 1;
  return jsonb_build_object('month', v_month, 'redeems', coalesce(v_top.n, 0), 'is_me', coalesce(v_top.user_id = auth.uid(), false));
end;
$f$;
revoke all on function public.redeem_legend() from public, anon;
grant execute on function public.redeem_legend() to authenticated;
