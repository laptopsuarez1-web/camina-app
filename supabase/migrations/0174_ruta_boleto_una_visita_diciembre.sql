-- Ruta del mes: en diciembre 2026 (lo acordado con Rouss Cafe, que regala el premio) basta 1 visita
-- confirmada para tener boleto del sorteo. Insignia, Día doble y 2 cambios siguen pidiendo las 3 paradas.
-- Desde enero 2027 vuelve la regla de siempre: boleto al completar los 3 locales.

create or replace function public.route_ticket_min_visits(p_month date)
returns integer
language sql
immutable
set search_path to 'public'
as $$
  select case when p_month = date '2026-12-01' then 1 else 3 end;
$$;

grant execute on function public.route_ticket_min_visits(date) to authenticated;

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
    if p_code = (select code from business_local_codes where business_id = p_business) then
      return jsonb_build_object('ok', false, 'reason', 'codigo_de_canjes');
    end if;
    insert into code_attempts (user_id, business_id, kind) values (v_user, p_business, 'ruta');
    return jsonb_build_object('ok', false, 'reason', 'codigo_incorrecto');
  end if;
  insert into route_visits (user_id, month, business_id, distance_m)
    values (v_user, v_month, p_business, v_dist) returning id into v_id;
  update route_visits set status = 'confirmed', decided_at = now() where id = v_id;
  insert into business_notifications (business_id, title, body)
    values (p_business, 'Visita de la Ruta', 'Alguien vino por la Ruta del mes y marcó su visita con tu código.');
  select count(*) into v_done from route_visits rv
    join route_stops s on s.user_id = rv.user_id and s.month = rv.month and s.business_id = rv.business_id
    where rv.user_id = v_user and rv.month = v_month and rv.status = 'confirmed';
  if v_done >= 3 then
    update route_participants set completed_at = now(), ticket_no = coalesce(ticket_no, nextval('route_ticket_seq'))
      where user_id = v_user and month = v_month and completed_at is null;
  elsif v_done >= route_ticket_min_visits(v_month) then
    update route_participants set ticket_no = nextval('route_ticket_seq')
      where user_id = v_user and month = v_month and ticket_no is null;
  end if;
  select ticket_no into v_ticket from route_participants where user_id = v_user and month = v_month;
  return jsonb_build_object('ok', true, 'status', 'confirmed', 'done', v_done, 'ticket_no', v_ticket);
end;
$function$;

create or replace function public.route_decide_visit(p_visit uuid, p_bought boolean)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v route_visits%rowtype;
  v_done integer;
  v_had_ticket boolean;
begin
  select * into v from route_visits where id = p_visit for update;
  if not found or not is_business_member(v.business_id) then raise exception 'No autorizado'; end if;
  if v.status <> 'pending' then raise exception 'Esa visita ya fue revisada.'; end if;
  update route_visits set status = case when p_bought then 'confirmed' else 'rejected' end,
    decided_at = now(), decided_by = auth.uid() where id = p_visit;
  if not p_bought then
    perform queue_notification(v.user_id, 'Visita no confirmada',
      'El local no confirmó una compra. Si compraste, vuelve a marcar tu visita.', jsonb_build_object('screen', 'ruta'), null);
    return jsonb_build_object('ok', true, 'status', 'rejected');
  end if;
  select count(*) into v_done from route_visits rv
    join route_stops s on s.user_id = rv.user_id and s.month = rv.month and s.business_id = rv.business_id
    where rv.user_id = v.user_id and rv.month = v.month and rv.status = 'confirmed';
  select ticket_no is not null into v_had_ticket from route_participants where user_id = v.user_id and month = v.month;
  if v_done >= 3 then
    update route_participants set completed_at = now(), ticket_no = coalesce(ticket_no, nextval('route_ticket_seq'))
      where user_id = v.user_id and month = v.month and completed_at is null;
    if found then
      perform queue_notification(v.user_id, '¡Completaste tu Ruta del mes!',
        case when coalesce(v_had_ticket, false)
          then 'Ganaste tu insignia y tu Día doble. Elige tu día.'
          else 'Ganaste tu insignia, un boleto para el sorteo y tu Día doble. Elige tu día.' end,
        jsonb_build_object('screen', 'ruta'), 'route_done:' || v.user_id || ':' || v.month);
    end if;
  else
    if v_done >= route_ticket_min_visits(v.month) then
      update route_participants set ticket_no = nextval('route_ticket_seq')
        where user_id = v.user_id and month = v.month and ticket_no is null;
    end if;
    perform queue_notification(v.user_id, '¡Visita confirmada!',
      case when not coalesce(v_had_ticket, false) and v_done >= route_ticket_min_visits(v.month)
        then 'Ya tienes tu boleto para el sorteo. Vas ' || v_done || ' de 3 en tu Ruta del mes.'
        else 'Vas ' || v_done || ' de 3 en tu Ruta del mes.' end,
      jsonb_build_object('screen', 'ruta'), 'route_visit:' || v.id);
  end if;
  return jsonb_build_object('ok', true, 'status', 'confirmed', 'done', v_done);
end;
$function$;

create or replace function public.route_state()
returns jsonb
language plpgsql
stable security definer
set search_path to 'public'
as $function$
declare
  v_user uuid := auth.uid();
  v_month date := route_month();
  v_p route_participants%rowtype;
  v_prev route_participants%rowtype;
begin
  if v_user is null then raise exception 'No autorizado'; end if;
  select * into v_p from route_participants where user_id = v_user and month = v_month;
  -- La ruta del mes anterior importa para elegir el Día doble de este mes.
  select * into v_prev from route_participants
    where user_id = v_user and month = (v_month - interval '1 month')::date and completed_at is not null;
  return jsonb_build_object(
    'month', v_month,
    'ends_on', (v_month + interval '1 month' - interval '1 day')::date,
    'joined', v_p.user_id is not null,
    'swaps_left', greatest(0, route_swaps_allowed(v_user, v_month) - coalesce(v_p.swaps_used, 0)),
    'swaps_total', route_swaps_allowed(v_user, v_month),
    'completed_at', v_p.completed_at,
    'ticket_no', v_p.ticket_no,
    -- Visitas confirmadas que dan boleto este mes (1 en diciembre 2026, 3 el resto).
    'ticket_min_visits', route_ticket_min_visits(v_month),
    'prev_completed', v_prev.user_id is not null,
    'double_day', v_prev.double_day,
    'eligible_count', (select count(*) from businesses b where route_eligible(b.id)),
    -- Los locales que participan (para el fondo de la tarjeta: no dice cuáles te tocaron).
    'locales', coalesce((select jsonb_agg(jsonb_build_object('name', x.name, 'logo_url', x.logo_url, 'lat', x.lat, 'lng', x.lng))
                         from (select b.name, b.logo_url, b.lat, b.lng from businesses b where route_eligible(b.id) order by b.name limit 12) x), '[]'::jsonb),
    'stops', coalesce((
      select jsonb_agg(jsonb_build_object(
        'business_id', b.id, 'name', b.name, 'category', b.category, 'logo_url', b.logo_url,
        'lat', b.lat, 'lng', b.lng, 'address', b.address,
        'visit', (select v.status from route_visits v
                   where v.user_id = v_user and v.month = v_month and v.business_id = b.id and v.status <> 'rejected')
      ) order by s.added_at, b.name)
      from route_stops s join businesses b on b.id = s.business_id
      where s.user_id = v_user and s.month = v_month), '[]'::jsonb)
  );
end;
$function$;

create or replace function public.queue_route_reminder_notifications()
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_today date := (now() at time zone 'America/La_Paz')::date;
  v_month date := date_trunc('month', v_today)::date;
  v_last date := (v_month + interval '1 month' - interval '1 day')::date;
  v_left int := v_last - v_today;
  v_kind text;
  v_name text := (array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'])[extract(month from v_today)::int];
  v_min int := route_ticket_min_visits(v_month);
begin
  v_kind := case when v_left = 0 then 'ultimo' when v_left = 5 then 'cinco' when extract(day from v_today) = 15 then 'mitad' else null end;
  if v_kind is null then return; end if;

  insert into notifications_outbox (user_id, title, body, data, dedupe_key)
  select rp.user_id,
         case v_kind when 'ultimo' then 'Hoy termina tu Ruta de ' || v_name
                     when 'cinco' then 'Quedan 5 días para tu Ruta'
                     else 'Tu Ruta de ' || v_name || ' sigue abierta' end,
         case v_kind when 'ultimo' then 'Última oportunidad: ' else '' end
           || case when p.pending = 1 then 'Te falta 1 local' else 'Te faltan ' || p.pending || ' locales' end
           || case v_kind when 'mitad' then ' y quedan ' || v_left || ' días.' else '.' end
           || case when v_min >= 3 then ' Complétala y entra al sorteo.'
                   when rp.ticket_no is not null then ' Complétala y gana tu insignia y tu Día doble.'
                   else ' Con 1 visita ya entras al sorteo.' end,
         jsonb_build_object('type', 'route_reminder', 'screen', 'ruta'),
         'route_reminder:' || v_kind || ':' || v_month || ':' || rp.user_id
  from route_participants rp
  cross join lateral (
    select greatest(0, (select count(*) from route_stops s where s.user_id = rp.user_id and s.month = rp.month)
                     - (select count(*) from route_visits v where v.user_id = rp.user_id and v.month = rp.month and v.status = 'confirmed'))::int as pending
  ) p
  where rp.month = v_month and rp.completed_at is null and p.pending > 0
  on conflict (dedupe_key) where dedupe_key is not null do nothing;
end;
$function$;

-- Quienes ya tienen 1 o más visitas confirmadas en diciembre reciben su boleto, en orden de su primera visita.
do $$
declare r record;
begin
  for r in
    select rp.user_id, min(rv.decided_at) as first_at
    from route_participants rp
    join route_visits rv on rv.user_id = rp.user_id and rv.month = rp.month and rv.status = 'confirmed'
    join route_stops s on s.user_id = rv.user_id and s.month = rv.month and s.business_id = rv.business_id
    where rp.month = date '2026-12-01' and rp.ticket_no is null
    group by rp.user_id
    order by first_at
  loop
    update route_participants set ticket_no = nextval('route_ticket_seq')
      where user_id = r.user_id and month = date '2026-12-01' and ticket_no is null;
  end loop;
end $$;
