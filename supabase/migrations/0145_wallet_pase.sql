-- Tarjeta de Camina en Apple Wallet (pase pass.bo.camina.app): pasos de hoy, tarjeta de fidelidad (10 canjes), Puntos y racha.
-- Las tablas y funciones de abajo solo las usa la Edge Function "wallet" (service_role); la persona solo pide su enlace con wallet_link().

create table if not exists wallet_passes (
  serial uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references profiles (id) on delete cascade,
  -- Clave que Apple devuelve en cada pedido del pase (no es la sesión de la persona).
  auth_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  snapshot jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table wallet_passes enable row level security;
-- Sin políticas: nadie la lee ni la escribe desde la app.

create table if not exists wallet_registrations (
  device_id text not null,
  serial uuid not null references wallet_passes (serial) on delete cascade,
  push_token text not null,
  created_at timestamptz not null default now(),
  primary key (device_id, serial)
);
alter table wallet_registrations enable row level security;
create index if not exists wallet_registrations_serial_idx on wallet_registrations (serial);

revoke all on wallet_passes, wallet_registrations from anon, authenticated;

-- La persona pide (o recupera) los datos de su pase.
create or replace function wallet_link() returns jsonb
language plpgsql security definer set search_path = public
as $f$
declare
  v_user uuid := auth.uid();
  v_row wallet_passes%rowtype;
begin
  if v_user is null then
    raise exception 'No autorizado';
  end if;
  insert into wallet_passes (user_id) values (v_user) on conflict (user_id) do nothing;
  select * into v_row from wallet_passes where user_id = v_user;
  return jsonb_build_object('serial', v_row.serial, 'token', v_row.auth_token);
end;
$f$;
revoke execute on function wallet_link() from public, anon;
grant execute on function wallet_link() to authenticated;

-- Lo que muestra el pase hoy. Mismas cuentas de la tarjeta (my_camina_card), pero para un usuario dado.
create or replace function wallet_snapshot(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public
as $f$
declare
  v_goal integer := loyalty_goal();
  v_card loyalty_cards%rowtype;
  v_base integer;
  v_total integer;
  v_stamps integer;
  v_steps integer;
  v_daily_goal integer;
begin
  perform camina_sync_card(p_user);
  select * into v_card from loyalty_cards where user_id = p_user and status = 'open' order by seq desc limit 1;
  select coalesce(max(stamp_end), 0) into v_base from loyalty_cards where user_id = p_user;
  select count(*) into v_total from redemptions where user_id = p_user and status = 'confirmed' and not loyalty_free;
  if v_card.id is not null then
    v_goal := v_card.stamp_end - coalesce((select max(stamp_end) from loyalty_cards where user_id = p_user and seq < v_card.seq), 0);
    v_stamps := v_goal;
  else
    v_stamps := least(greatest(v_total - v_base, 0), v_goal);
  end if;
  select coalesce(sum(steps), 0)::int into v_steps from steps_daily where user_id = p_user and day = local_today();
  select daily_goal into v_daily_goal from profiles where id = p_user;
  return jsonb_build_object(
    'steps', v_steps,
    'daily_goal', coalesce(v_daily_goal, 8000),
    'stamps', v_stamps,
    'goal', v_goal,
    'points', user_points_balance(p_user),
    'streak', user_streak(p_user)
  );
end;
$f$;
revoke execute on function wallet_snapshot(uuid) from public, anon, authenticated;
grant execute on function wallet_snapshot(uuid) to service_role;

-- Recalcula el pase; si cambió algo, mueve updated_at (así Apple sabe que hay versión nueva). Devuelve null si la clave no corresponde.
create or replace function wallet_pass_refresh(p_serial uuid, p_token text default null) returns jsonb
language plpgsql security definer set search_path = public
as $f$
declare
  v_row wallet_passes%rowtype;
  v_snap jsonb;
begin
  select * into v_row from wallet_passes where serial = p_serial;
  if v_row.serial is null then
    return null;
  end if;
  if p_token is not null and v_row.auth_token is distinct from p_token then
    return null;
  end if;
  v_snap := wallet_snapshot(v_row.user_id);
  if v_row.snapshot is distinct from v_snap then
    update wallet_passes set snapshot = v_snap, updated_at = now() where serial = p_serial returning updated_at into v_row.updated_at;
  end if;
  return jsonb_build_object('serial', v_row.serial, 'snapshot', v_snap, 'updated_at', v_row.updated_at, 'auth_token', v_row.auth_token);
end;
$f$;
revoke execute on function wallet_pass_refresh(uuid, text) from public, anon, authenticated;
grant execute on function wallet_pass_refresh(uuid, text) to service_role;

-- Acceso de la Edge Function a las tablas (service_role no pasa por RLS, pero sí necesita permisos de tabla).
grant select, insert, update, delete on wallet_passes, wallet_registrations to service_role;
