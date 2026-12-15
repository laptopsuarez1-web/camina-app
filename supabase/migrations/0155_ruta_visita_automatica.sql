-- Ruta del mes: la visita se confirma sola al escribir el código de la Ruta.
-- Si el local le dio el código a la persona es porque compró: ya no hace falta que el local confirme en su panel.
-- Se guarda como 'pending' y enseguida pasa a 'confirmed' para que corra el disparador de niveles (AFTER UPDATE OF status).
create or replace function public.route_mark_visit(p_business uuid, p_code text, p_lat double precision, p_lng double precision)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_user uuid := auth.uid();
  v_month date := route_month();
  v_biz businesses%rowtype;
  v_code text;
  v_dist integer;
  v_id uuid;
  v_done integer;
  v_ticket integer;
begin
  if v_user is null then raise exception 'No autorizado'; end if;
  if not exists (select 1 from route_stops where user_id = v_user and month = v_month and business_id = p_business) then
    return jsonb_build_object('ok', false, 'reason', 'no_en_ruta');
  end if;
  if exists (select 1 from route_visits where user_id = v_user and month = v_month and business_id = p_business and status <> 'rejected') then
    return jsonb_build_object('ok', false, 'reason', 'ya_marcada');
  end if;
  if (select count(*) from route_visits where user_id = v_user and month = v_month and business_id = p_business) >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'demasiados_intentos');
  end if;
  select * into v_biz from businesses where id = p_business;
  select code into v_code from business_route_codes where business_id = p_business;
  if v_code is null then
    insert into business_route_codes (business_id, code) values (p_business, new_route_code(p_business)) on conflict (business_id) do nothing;
    select code into v_code from business_route_codes where business_id = p_business;
  end if;
  if v_biz.lat is null then return jsonb_build_object('ok', false, 'reason', 'sin_codigo'); end if;
  if p_lat is null or p_lng is null then return jsonb_build_object('ok', false, 'reason', 'sin_ubicacion'); end if;
  v_dist := distance_m(v_biz.lat, v_biz.lng, p_lat, p_lng);
  if v_dist > local_code_max_distance_m() then
    return jsonb_build_object('ok', false, 'reason', 'lejos', 'distance_m', v_dist);
  end if;
  if code_attempts_left(v_user, p_business, 'ruta') = 0 then
    return jsonb_build_object('ok', false, 'reason', 'demasiados_intentos');
  end if;
  if p_code is distinct from v_code then
    -- Escribió el código de canjes: se le avisa que la Ruta tiene su propio código.
    if p_code = (select code from business_local_codes where business_id = p_business) then
      return jsonb_build_object('ok', false, 'reason', 'codigo_de_canjes');
    end if;
    insert into code_attempts (user_id, business_id, kind) values (v_user, p_business, 'ruta');
    return jsonb_build_object('ok', false, 'reason', 'codigo_incorrecto');
  end if;

  -- Código correcto: visita confirmada al instante.
  insert into route_visits (user_id, month, business_id, distance_m)
    values (v_user, v_month, p_business, v_dist) returning id into v_id;
  update route_visits set status = 'confirmed', decided_at = now() where id = v_id;

  insert into business_notifications (business_id, title, body)
    values (p_business, 'Visita de la Ruta', 'Alguien vino por la Ruta del mes y marcó su visita con tu código.');

  select count(*) into v_done from route_visits rv
    join route_stops s on s.user_id = rv.user_id and s.month = rv.month and s.business_id = rv.business_id
    where rv.user_id = v_user and rv.month = v_month and rv.status = 'confirmed';
  if v_done >= 3 then
    v_ticket := nextval('route_ticket_seq');
    update route_participants set completed_at = now(), ticket_no = v_ticket
      where user_id = v_user and month = v_month and completed_at is null;
  end if;
  return jsonb_build_object('ok', true, 'status', 'confirmed', 'done', v_done);
end;
$function$;

-- Por si quedó alguna visita esperando del sistema anterior: se confirma igual que si el local la hubiera aprobado.
update route_visits set status = 'confirmed', decided_at = now() where status = 'pending';
