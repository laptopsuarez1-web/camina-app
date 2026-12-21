-- Resumen del mes ("Tu diciembre en Camina"): lugar de la persona entre todas las que caminaron con Camina ese mes.
-- Con esto la app muestra "Estás entre el 18 % que más se movió en Camina" (o "Te moviste más que el 64 %").
-- Solo suma una función de lectura: no hay tablas ni permisos nuevos y no devuelve datos de otras personas,
-- solo el puesto de quien pregunta y cuántas personas caminaron ese mes.
-- Cuenta a todas las personas con pasos en el mes (no hace falta "Aparecer en el ranking"); no cuenta las cuentas semilla (is_seed).
-- Sin filas (no caminó ese mes o sin sesión) = la app no muestra esa lámina.
-- Bloques $f$ para poder aplicarlo por la API.

create or replace function my_month_percentile(p_month date)
returns table (rank_position bigint, participants bigint, total_steps bigint) as $f$
  with m as (
    select date_trunc('month', p_month)::date as m0
  ),
  totals as (
    select s.user_id, sum(s.steps)::bigint as total
    from m
    cross join steps_daily s
    join profiles p on p.id = s.user_id and not coalesce(p.is_seed, false)
    where s.day >= m.m0 and s.day < (m.m0 + interval '1 month')::date
    group by s.user_id
    having sum(s.steps) > 0
  ),
  mine as (
    select total from totals where user_id = auth.uid()
  )
  select 1 + (select count(*) from totals t where t.total > mine.total),
         (select count(*) from totals),
         mine.total
  from mine
  where auth.uid() is not null;
$f$ language sql stable security definer set search_path = public;

revoke execute on function my_month_percentile(date) from public, anon;
grant execute on function my_month_percentile(date) to authenticated;
