-- 0162: Alertas de cuentas dobles más claras (pedido de Marcos, 15 dic).
-- Ahora la lista del panel trae TRES tipos de aviso, todos solo para revisar (no bloquea ni borra nada):
--  1) 'clon'    : cuenta cuya app corre en un segundo espacio / copia clonada (clone_hint), aunque no tenga pareja todavía.
--                 Incluye «cuentas creadas cerca» (Android, ±90 min) para encontrar a la otra.
--  2) 'pareja'  : dos cuentas con la misma huella del aparato (device_signals) pero otro identificador.
--  3) 'mismo_id': dos cuentas que pasaron por el mismo identificador de celular (user_devices), p. ej. dos cuentas dentro
--                 de la misma copia clonada.
drop function if exists admin_suspect_accounts();

create or replace function admin_suspect_accounts()
returns table (kind text, user_a uuid, name_a text, email_a text, user_b uuid, name_b text, email_b text,
               score integer, label text, reasons text, model text, last_seen timestamptz)
as $$
  with real_users as (
    select p.id, coalesce(p.full_name, '(sin nombre)') as name, u.email::text as email, p.created_at
      from profiles p join auth.users u on u.id = p.id
     where not coalesce(p.is_seed, false)
  ),
  hw_pairs as (
    select a.user_id ua, b.user_id ub, a.model,
           (a.clone_hint is not null or b.clone_hint is not null) as clon,
           (select count(distinct x.user_id) from device_signals x where x.hw = a.hw) as users_hw,
           greatest(a.last_seen, b.last_seen) as seen
      from device_signals a join device_signals b on b.hw = a.hw and b.user_id > a.user_id
  ),
  id_pairs as (
    select a.user_id ua, b.user_id ub, max(greatest(a.last_seen, b.last_seen)) as seen
      from user_devices a join user_devices b on b.device_id = a.device_id and b.user_id > a.user_id
     group by 1, 2
  ),
  paired as (
    select ua u from hw_pairs union select ub from hw_pairs union select ua from id_pairs union select ub from id_pairs
  ),
  rows_pair as (
    select 'pareja'::text as kind, h.ua, h.ub,
           (2 + case when h.clon then 3 else 0 end
              + case when h.users_hw = 2 then 2 when h.users_hw <= 4 then 1 else 0 end
              + case when exists (select 1 from steps_daily s1 join steps_daily s2 on s1.day = s2.day and s1.steps = s2.steps
                                   where s1.user_id = h.ua and s2.user_id = h.ub and s1.steps >= 1000) then 3 else 0 end
              + case when abs(extract(epoch from (pa.created_at - pb.created_at))) < 86400 then 1 else 0 end)::int as score,
           'Usa dos cuentas en el mismo celular'::text as label,
           concat_ws(', ', 'mismo modelo y huella del aparato',
             case when h.clon then 'una está en un segundo espacio' end,
             case when h.users_hw = 2 then 'solo estas 2 cuentas comparten la huella' end,
             case when abs(extract(epoch from (pa.created_at - pb.created_at))) < 3600 then 'creadas con menos de 1 hora de diferencia' end) as reasons,
           h.model, h.seen
      from hw_pairs h join real_users pa on pa.id = h.ua join real_users pb on pb.id = h.ub
    union all
    select 'mismo_id', i.ua, i.ub,
           (6 + case when abs(extract(epoch from (pa.created_at - pb.created_at))) < 86400 then 1 else 0 end
              + case when exists (select 1 from device_signals s where s.user_id in (i.ua, i.ub) and s.clone_hint is not null) then 3 else 0 end)::int,
           'Usa dos cuentas en el mismo celular',
           concat_ws(', ', 'pasaron por el mismo identificador de celular',
             case when exists (select 1 from device_signals s where s.user_id in (i.ua, i.ub) and s.clone_hint is not null) then 'una está en un segundo espacio' end,
             case when abs(extract(epoch from (pa.created_at - pb.created_at))) < 3600 then 'creadas con menos de 1 hora de diferencia' end),
           (select s.model from device_signals s where s.user_id in (i.ua, i.ub) and s.model is not null limit 1),
           i.seen
      from id_pairs i join real_users pa on pa.id = i.ua join real_users pb on pb.id = i.ub
  ),
  rows_clon as (
    select 'clon'::text as kind, s.user_id ua, null::uuid ub,
           (4 + case when s.app_user is not null and s.app_user <> 0 then 1 else 0 end)::int as score,
           'App en segundo espacio, posible cuenta doble'::text as label,
           concat_ws(', ',
             case when s.clone_hint = 'user' then 'corre en el espacio ' || coalesce(s.app_user::text, '?') || ' del celular'
                  else 'corre dentro de una app clonadora' end,
             (select 'cuentas Android creadas cerca (±90 min): ' || string_agg(o.name, ', ')
                from real_users o
               where o.id <> s.user_id and abs(extract(epoch from (o.created_at - ru.created_at))) < 5400
                 and exists (select 1 from user_devices d where d.user_id = o.id and d.device_id ~ '^[0-9a-f]{16}$'))) as reasons,
           s.model, s.last_seen
      from device_signals s join real_users ru on ru.id = s.user_id
     where s.clone_hint is not null and s.user_id not in (select u from paired)
  ),
  allrows as (select * from rows_pair union all select * from rows_clon)
  select r.kind, r.ua, ra.name, ra.email, r.ub, rb.name, rb.email, r.score, r.label, r.reasons, r.model, r.seen
    from allrows r
    join real_users ra on ra.id = r.ua
    left join real_users rb on rb.id = r.ub
   where is_admin()
   order by r.score desc, r.seen desc
   limit 200;
$$ language sql stable security definer set search_path = public;
revoke execute on function admin_suspect_accounts() from public, anon;
grant execute on function admin_suspect_accounts() to authenticated;
