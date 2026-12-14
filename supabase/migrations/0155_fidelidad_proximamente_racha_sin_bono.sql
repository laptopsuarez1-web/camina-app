-- 15 dic 2026: (1) la tarjeta de fidelidad queda «Próximamente»: no se puede elegir ni canjear el premio gratis todavía.
-- (2) la racha deja de dar +5 Puntos (solo cuenta días seguidos).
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
