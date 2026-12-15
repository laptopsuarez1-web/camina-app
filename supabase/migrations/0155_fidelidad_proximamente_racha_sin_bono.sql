-- 15 dic 2026: (1) la tarjeta de fidelidad queda «Próximamente»: no se puede elegir ni canjear el premio gratis todavía.
-- (2) la racha deja de dar +5 Puntos (solo cuenta días seguidos). (3) se quita el +5 de «primera vez en un local nuevo'.
-- Para habilitar la tarjeta otra vez, volver a aplicar choose_camina_prize de 0080_tarjeta_general.sql.

create or replace function choose_camina_prize(p_benefit_id uuid) returns jsonb
language plpgsql security definer set search_path = public
as $f$
begin
  raise exception 'La tarjeta de fidelidad llega muy pronto';
end;
$f$;
revoke execute on function choose_camina_prize(uuid) from public, anon;
grant execute on function choose_camina_prize(uuid) to authenticated;

-- La función sigue existiendo (las apps viejas la llaman) pero ya no acredita nada.
create or replace function claim_streak_bonus() returns integer as $f$
begin
  if auth.uid() is null then
    raise exception 'No autorizado';
  end if;
  return 0;
end;
$f$ language plpgsql security definer set search_path = public;
revoke execute on function claim_streak_bonus() from public, anon;
grant execute on function claim_streak_bonus() to authenticated;

-- (3) «Primera vez en un local nuevo» ya no da +5 Puntos: el bono vale 0 y finish_redemption no acredita nada (ni avisa) si vale 0.
create or replace function new_place_bonus_points() returns integer as $f$
  select 0;
$f$ language sql immutable;
create or replace function streak_bonus_points() returns integer as $f$
  select 0;
$f$ language sql immutable;
revoke execute on function new_place_bonus_points(), streak_bonus_points() from public, anon, authenticated;

create or replace function finish_redemption(p_redemption_id uuid, p_by uuid, p_via text, p_distance integer)
returns redemptions as $f$
declare
  v_row redemptions;
  v_was_charged boolean;
  v_bname text;
  v_plan business_plan;
  v_bonus integer := new_place_bonus_points();
begin
  select * into v_row from redemptions where id = p_redemption_id and status = 'pending' for update;
  if not found then
    raise exception 'Ese código ya venció';
  end if;

  v_was_charged := v_row.points_charged;

  update redemptions
  set status = 'confirmed', confirmed_at = now(), confirmed_by = p_by, points_charged = true,
      confirmed_via = p_via, confirm_distance_m = p_distance
  where id = v_row.id
  returning * into v_row;

  select name, plan into v_bname, v_plan from businesses where id = v_row.business_id;

  if not v_was_charged and v_row.cost_points > 0 then
    insert into points_ledger (user_id, amount, reason, note)
    values (v_row.user_id, -v_row.cost_points, 'redemption', 'Canje en ' || coalesce(v_bname, 'un comercio'));
  end if;

  if v_bonus > 0 and v_plan in ('paso_firme', 'paso_adelante')
     and not exists (select 1 from qa_accounts where user_id = v_row.user_id)
     and not exists (
       select 1 from redemptions r
       where r.user_id = v_row.user_id and r.business_id = v_row.business_id
         and r.status = 'confirmed' and r.id <> v_row.id
     ) then
    insert into points_ledger (user_id, amount, reason, expires_at, note)
    values (v_row.user_id, v_bonus, 'challenge', now() + (points_ttl_days() || ' days')::interval,
            'Primera vez en ' || coalesce(v_bname, 'un local'));
    update redemptions set new_place_bonus = v_bonus where id = v_row.id returning * into v_row;

    insert into notifications_outbox (user_id, title, body, data, dedupe_key)
    values (v_row.user_id, '¡+' || v_bonus || ' Puntos por probar un local nuevo! 🎉',
            'Es tu primera vez en ' || coalesce(v_bname, 'este local') || '. Te acreditamos ' || v_bonus || ' Puntos.',
            jsonb_build_object('type', 'new_place', 'business_id', v_row.business_id),
            'new_place:' || v_row.user_id || ':' || v_row.business_id)
    on conflict (dedupe_key) where dedupe_key is not null do nothing;
  end if;

  -- Tarjeta general: el canje gratis cierra la tarjeta; cualquier otro canje confirmado puede completar una tarjeta nueva.
  if v_row.loyalty_card_id is not null then
    update loyalty_cards set status = 'used', closed_at = v_row.confirmed_at, used_redemption_id = v_row.id
    where id = v_row.loyalty_card_id and status = 'open';
  end if;
  if not v_row.loyalty_free then
    perform camina_sync_card(v_row.user_id);
    insert into notifications_outbox (user_id, title, body, data, dedupe_key)
    select c.user_id, '¡Completaste tu tarjeta de fidelidad! 🎁',
           'Elige tu premio gratis. Tienes ' || loyalty_card_days() || ' días para canjearlo.',
           jsonb_build_object('type', 'camina_card_ready', 'card_id', c.id),
           'camina_card_ready:' || c.id
    from loyalty_cards c
    where c.user_id = v_row.user_id and c.completed_at = v_row.confirmed_at and c.status = 'open'
    on conflict (dedupe_key) where dedupe_key is not null do nothing;
  end if;

  return v_row;
end;
$f$ language plpgsql security definer set search_path = public;
revoke execute on function finish_redemption(uuid, uuid, text, integer) from public, anon, authenticated;
