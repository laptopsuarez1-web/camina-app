-- 0164: Ranking global semanal sin el tope de 100 personas (pedido de Marcos, 15 dic).
-- Qué hace: global_weekly_ranking(p_limit) ahora permite hasta 1000 filas (antes 100). La app pide de 25 en 25 con «Ver más».
-- Misma consulta y mismos permisos que 0056; solo cambia el tope.
-- Cómo se revierte: volver a aplicar global_weekly_ranking de 0056 (limit greatest(1, least(p_limit, 100))).
create or replace function global_weekly_ranking(p_limit integer default 20)
returns table (user_id uuid, full_name text, photo_url text, total_steps bigint) as $$
  select
    p.id,
    p.full_name,
    p.photo_url,
    coalesce(sum(s.steps), 0)::bigint as total_steps
  from profiles p
  left join steps_daily s
    on s.user_id = p.id
    and s.day >= date_trunc('week', local_today())::date
  where p.ranking_visible = true
    and (p.id = auth.uid() or not users_blocked(auth.uid(), p.id))
  group by p.id, p.full_name, p.photo_url
  having coalesce(sum(s.steps), 0) > 0
  order by total_steps desc
  limit greatest(1, least(p_limit, 1000));
$$ language sql stable security definer set search_path = public;

revoke execute on function global_weekly_ranking(integer) from public, anon;
grant execute on function global_weekly_ranking(integer) to authenticated;
