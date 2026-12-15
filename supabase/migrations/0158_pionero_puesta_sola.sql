-- La insignia Pionero queda puesta sola en el perfil (Mis insignias), sin que la persona la elija.
-- Antes (0152) solo se entregaba la insignia y cada persona tenía que elegirla a mano.
-- Regla: solo se pone si la persona NO tiene ninguna insignia elegida; a quien ya eligió otras no se le toca nada.
-- Requiere 0152. Se puede volver a correr sin problema.
-- Deshacer: update profiles set featured_badge = null where featured_badge = 'pionero';

-- 1) A quienes ya recibieron Pionero y no eligieron nada.
update public.profiles p
   set featured_badge = 'pionero'
  from public.pioneer_badges b
 where b.user_id = p.id
   and coalesce(p.featured_badge, '') = '';

-- 2) La entrega la deja puesta sola desde ahora.
create or replace function public._award_pioneer(p_at timestamptz) returns integer
language plpgsql security definer set search_path = public
as $f$
declare
  v_n integer;
begin
  if p_at < official_launch_at() or p_at > official_launch_at() + interval '30 days' then
    return 0;
  end if;
  with nuevos as (
    insert into pioneer_badges (user_id, awarded_at)
    select p.id, p_at from profiles p
    where p.created_at < official_launch_at() and not coalesce(p.is_seed, false)
    on conflict (user_id) do nothing
    returning user_id
  ),
  puesta as (
    update profiles pr set featured_badge = 'pionero'
    from nuevos n where n.user_id = pr.id and coalesce(pr.featured_badge, '') = ''
    returning 1
  ),
  regalo as (
    insert into points_ledger (user_id, amount, reason, note, earned_at, expires_at)
    select user_id, 5, 'challenge', 'Regalo Pionero', p_at, p_at + (points_ttl_days() || ' days')::interval from nuevos
    returning 1
  )
  select count(*) into v_n from regalo;
  return v_n;
end;
$f$;
revoke execute on function public._award_pioneer(timestamptz) from public, anon, authenticated;
