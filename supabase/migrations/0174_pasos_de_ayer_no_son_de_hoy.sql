-- 0174: pasos de ayer que se guardaban como de hoy tras la medianoche (21 dic: Marcos veía 6.359 en el ranking con 397 reales).
-- Causa: la app mandaba los pasos viejos en memoria con el día de «ahora»; pasada la medianoche eran los de ayer con fecha de hoy.
-- Qué hace: earn_points_core ignora un envío de HOY cuyo total es idéntico al total de AYER de la misma persona (y aún no lo alcanzó hoy).
-- Es una guarda extra para apps viejas; la app nueva ya manda el día en que leyó los pasos.
-- Cómo se revierte: volver a aplicar earn_points_core sin el bloque «Guarda 0174».
do $mig$
declare
  v_def text := pg_get_functiondef('earn_points_core(uuid,date,integer)'::regprocedure);
  v_marker constant text := E'  if not device_allows_steps(p_user_id) then';
  v_guard constant text := E'  -- Guarda 0174: total de ayer reenviado como de hoy (app abierta/dormida al pasar la medianoche).\n  if p_day = v_today and coalesce(p_steps, 0) >= 1000 and exists (\n    select 1 from steps_daily y\n    where y.user_id = p_user_id and y.day = p_day - 1 and y.steps = p_steps\n  ) and coalesce((select steps from steps_daily t where t.user_id = p_user_id and t.day = p_day), 0) < p_steps then\n    return user_points_balance(p_user_id);\n  end if;\n\n';
begin
  if position('Guarda 0174' in v_def) > 0 then return; end if;
  if position(v_marker in v_def) = 0 then raise exception 'marcador no encontrado'; end if;
  execute replace(v_def, v_marker, v_guard || v_marker);
end
$mig$;
