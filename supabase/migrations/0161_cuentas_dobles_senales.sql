-- 0161: cuentas dobles en el MISMO celular con la app "en dos" (Dual Messenger, segundo espacio, app clonada).
-- En esos casos Android da un ANDROID_ID distinto a cada copia, así que register_device (0068) las ve como celulares
-- distintos. Acá se guardan señales que son IGUALES en las dos copias (modelo, huella del sistema, pantalla, zona
-- horaria) y pistas de que la app corre en un espacio clonado, para revisarlas en el panel (Alertas).
-- NO bloquea a nadie por defecto: el bloqueo de clones nuevos queda apagado hasta que Marcos lo active.

create table if not exists device_signals (
  user_id uuid not null references profiles (id) on delete cascade,
  hw text not null check (char_length(hw) between 6 and 128),   -- huella del aparato (igual en ambas copias)
  platform text,
  model text,
  app_user integer,        -- Android: usuario/espacio donde corre la app (0 = normal; otro = segundo espacio/Dual)
  clone_hint text,         -- 'user' (espacio distinto), 'container' (app clonadora) o null
  raw_id text,             -- identificador del sistema de esa copia
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (user_id, hw)
);
create index if not exists device_signals_hw_idx on device_signals (hw);
alter table device_signals enable row level security;
-- Sin policies: solo escribe register_device_v2() y solo lo lee el equipo.

-- Interruptor del bloqueo de clones nuevos (apagado).
create table if not exists device_signal_rules (
  id boolean primary key default true check (id),
  block_clones boolean not null default false
);
insert into device_signal_rules (id) values (true) on conflict do nothing;
alter table device_signal_rules enable row level security;

-- Versión nueva de register_device: además del id, recibe las señales. Las apps viejas siguen usando register_device.
create or replace function register_device_v2(p_device_id text, p_signals jsonb default '{}'::jsonb) returns text as $$
declare
  v_status text;
  v_hw text := nullif(left(p_signals->>'hw', 128), '');
  v_clone text := nullif(left(p_signals->>'clone_hint', 20), '');
  v_alias text := nullif(left(p_signals->>'current_id', 128), '');
  v_other_owner uuid;
  v_other_device text;
begin
  v_status := register_device(p_device_id);

  -- Reinstalar en iPhone cambia el identificador del sistema; el código guardado en el llavero (p_device_id) se
  -- mantiene, y el nuevo se anota como del mismo dueño para no perderlo.
  if v_alias is not null and v_alias <> p_device_id and char_length(v_alias) >= 6 then
    insert into device_owners (device_id, user_id) values (v_alias, auth.uid()) on conflict (device_id) do nothing;
    insert into user_devices (device_id, user_id, last_seen) values (v_alias, auth.uid(), clock_timestamp())
    on conflict (device_id, user_id) do update set last_seen = clock_timestamp();
    if v_status = 'ok' and (select user_id from device_owners where device_id = v_alias) <> auth.uid() then
      v_status := 'blocked';
    end if;
  end if;

  if v_hw is not null and char_length(v_hw) >= 6 then
    insert into device_signals (user_id, hw, platform, model, app_user, clone_hint, raw_id)
    values (auth.uid(), v_hw, left(p_signals->>'platform', 20), left(p_signals->>'model', 80),
            case when (p_signals->>'app_user') ~ '^[0-9]{1,6}$' then (p_signals->>'app_user')::int end, v_clone,
            coalesce(v_alias, p_device_id))
    on conflict (user_id, hw) do update
      set last_seen = clock_timestamp(), app_user = excluded.app_user, clone_hint = excluded.clone_hint,
          model = excluded.model, raw_id = excluded.raw_id;

    -- Bloqueo de clones (apagado por defecto): mismo aparato, otra cuenta más antigua, y esta copia o la otra es clon.
    if v_status = 'ok' and (select block_clones from device_signal_rules where id) then
      select o.user_id, o.device_id into v_other_owner, v_other_device
        from device_signals s
        join device_owners o on o.user_id = s.user_id
       where s.hw = v_hw and s.user_id <> auth.uid()
         and (v_clone is not null or s.clone_hint is not null)
         and o.bound_at < (select min(bound_at) from device_owners where user_id = auth.uid())
       order by o.bound_at limit 1;
      if v_other_owner is not null then
        -- Se anota como si esta cuenta usara el celular de la dueña: device_allows_steps() ya la deja sin sumar.
        insert into user_devices (device_id, user_id, last_seen) values (v_other_device, auth.uid(), clock_timestamp())
        on conflict (device_id, user_id) do update set last_seen = clock_timestamp();
        v_status := 'blocked';
      end if;
    end if;
  end if;

  return v_status;
end;
$$ language plpgsql security definer set search_path = public;
revoke execute on function register_device_v2(text, jsonb) from public, anon;
grant execute on function register_device_v2(text, jsonb) to authenticated;

-- Parejas de cuentas que parecen el mismo celular, con puntaje y motivos. Solo para el equipo; no cambia nada.
create or replace function admin_suspect_accounts()
returns table (user_a uuid, name_a text, user_b uuid, name_b text, score integer, reasons text, model text, last_seen timestamptz)
as $$
  with pairs as (
    select a.user_id ua, b.user_id ub, a.hw, a.model,
           (a.clone_hint is not null or b.clone_hint is not null) as clon,
           (select count(distinct x.user_id) from device_signals x where x.hw = a.hw) as users_hw,
           greatest(a.last_seen, b.last_seen) as seen
      from device_signals a
      join device_signals b on b.hw = a.hw and b.user_id > a.user_id
  ), scored as (
    select p.*,
      (select count(*) from steps_daily s1 join steps_daily s2 on s1.day = s2.day and s1.steps = s2.steps
        where s1.user_id = p.ua and s2.user_id = p.ub and s1.steps >= 1000) as dias_iguales,
      (select abs(extract(epoch from (pa.created_at - pb.created_at))) from profiles pa, profiles pb
        where pa.id = p.ua and pb.id = p.ub) as seg_entre_altas
    from pairs p
  )
  select s.ua, coalesce(pa.full_name, '(sin nombre)'), s.ub, coalesce(pb.full_name, '(sin nombre)'),
         (2
          + case when s.clon then 3 else 0 end
          + case when s.users_hw = 2 then 2 when s.users_hw <= 4 then 1 else 0 end
          + case when s.dias_iguales >= 1 then 3 else 0 end
          + case when s.seg_entre_altas < 86400 then 1 else 0 end)::int,
         concat_ws(', ', 'mismo modelo y huella',
           case when s.clon then 'app en espacio clonado' end,
           case when s.users_hw = 2 then 'solo estas 2 cuentas comparten la huella' end,
           case when s.dias_iguales >= 1 then s.dias_iguales || ' día(s) con los mismos pasos' end,
           case when s.seg_entre_altas < 86400 then 'cuentas creadas el mismo día' end),
         s.model, s.seen
    from scored s
    join profiles pa on pa.id = s.ua
    join profiles pb on pb.id = s.ub
   where is_admin() and not coalesce(pa.is_seed, false) and not coalesce(pb.is_seed, false)
   order by 5 desc, s.seen desc
   limit 200;
$$ language sql stable security definer set search_path = public;
revoke execute on function admin_suspect_accounts() from public, anon;
grant execute on function admin_suspect_accounts() to authenticated;

-- Para el equipo: prender o apagar el bloqueo de clones nuevos (solo con OK de Marcos).
create or replace function admin_set_block_clones(p_on boolean) returns void as $$
begin
  if not is_admin() then raise exception 'Solo el equipo de Camina puede hacer esto.'; end if;
  update device_signal_rules set block_clones = p_on where id;
end;
$$ language plpgsql security definer set search_path = public;
revoke execute on function admin_set_block_clones(boolean) from public, anon;
grant execute on function admin_set_block_clones(boolean) to authenticated;
