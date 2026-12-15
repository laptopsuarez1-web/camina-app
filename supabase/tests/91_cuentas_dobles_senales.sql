-- 0161: señales del aparato para detectar cuentas dobles (app en dos / segundo espacio).
begin;

do $$
declare
  a uuid; b uuid; c uuid; r text; n int;
begin
  perform tt.as_admin();
  a := tt.mk_user(5000, 'Polo');
  b := tt.mk_user(5000, 'Juan');
  c := tt.mk_user(5000, 'Otro');
  delete from user_devices where user_id in (a, b, c);
  delete from device_owners where user_id in (a, b, c);

  perform tt.t_as(a);
  perform tt.t_eq('Polo registra su copia', register_device_v2('aaaaaaaaaaaaaaaa', '{"hw":"hw-pixel-8-abc","model":"Pixel 8","platform":"android","app_user":0}'::jsonb), 'ok');
  perform tt.t_as(b);
  perform tt.t_eq('Juan en la copia clonada pasa (id distinto)', register_device_v2('bbbbbbbbbbbbbbbb', '{"hw":"hw-pixel-8-abc","model":"Pixel 8","platform":"android","app_user":95,"clone_hint":"user"}'::jsonb), 'ok');
  perform tt.t_as(c);
  perform tt.t_eq('Otro con otro modelo pasa', register_device_v2('cccccccccccccccc', '{"hw":"hw-galaxy-a15-zzz","model":"A15","platform":"android","app_user":0}'::jsonb), 'ok');

  perform tt.as_admin();
  update device_owners set bound_at = now() - interval '1 hour' where user_id = a;
  insert into app_admins (user_id) values (c);
  perform tt.t_as(c);
  n := (select count(*)::int from admin_suspect_accounts());
  perform tt.t_eq('queda 1 pareja sospechosa', n, 1);
  perform tt.t_true('con puntaje y motivo de segundo espacio', (select score >= 7 and reasons like '%segundo espacio%' and kind = 'pareja' and label like 'Usa dos cuentas%' from admin_suspect_accounts() limit 1));

  -- bloqueo apagado: Juan sigue sumando
  perform tt.t_eq('sin interruptor, Juan sigue ok', (select block_clones from device_signal_rules), false);

  -- prendido: la copia más nueva (Juan) queda bloqueada, sin pasos
  perform admin_set_block_clones(true);
  perform tt.as_admin();
  delete from steps_daily where user_id in (a, b);
  perform tt.t_as(b);
  perform tt.t_eq('con el bloqueo prendido Juan queda bloqueado', register_device_v2('bbbbbbbbbbbbbbbb', '{"hw":"hw-pixel-8-abc","model":"Pixel 8","platform":"android","app_user":95,"clone_hint":"user"}'::jsonb), 'blocked');
  perform earn_points_from_steps(b, local_today(), 8000);
  perform tt.t_eq('y no copia los pasos', (select count(*)::int from steps_daily where user_id = b), 0);
  perform tt.t_as(a);
  perform tt.t_eq('Polo sigue ok', register_device_v2('aaaaaaaaaaaaaaaa', '{"hw":"hw-pixel-8-abc","model":"Pixel 8","platform":"android","app_user":0}'::jsonb), 'ok');
  perform earn_points_from_steps(a, local_today(), 8000);
  perform tt.t_eq('Polo suma pasos', (select count(*)::int from steps_daily where user_id = a), 1);
  perform tt.t_as(c);
  perform tt.t_eq('Otro no se afecta', register_device_v2('cccccccccccccccc', '{"hw":"hw-galaxy-a15-zzz","model":"A15","platform":"android","app_user":0}'::jsonb), 'ok');

  -- iPhone reinstalado: el código guardado manda y el id nuevo queda del mismo dueño
  perform tt.t_as(c);
  perform admin_set_block_clones(false);
  perform tt.t_as(a);
  perform tt.t_eq('iPhone con código del llavero', register_device_v2('IOS-VIEJO-0001', '{"current_id":"IOS-NUEVO-0002","hw":"hw-iphone-1"}'::jsonb), 'ok');
  perform tt.t_as(c);
  perform tt.t_eq('otra cuenta con el id nuevo del mismo iPhone: bloqueada', register_device_v2('IOS-NUEVO-0002', '{}'::jsonb), 'blocked');
end $$;

-- 0162: clon sin pareja y dos cuentas con el mismo identificador
do $$
declare
  x uuid; y uuid; z uuid; w uuid; admin_id uuid;
begin
  perform tt.as_admin();
  admin_id := tt.mk_user(5000, 'Admin');
  x := tt.mk_user(5000, 'Solo clon'); y := tt.mk_user(5000, 'Copia A'); z := tt.mk_user(5000, 'Copia B'); w := tt.mk_user(5000, 'Normal');
  delete from user_devices where user_id in (x, y, z, w);
  delete from device_owners where user_id in (x, y, z, w);
  insert into app_admins (user_id) values (admin_id);

  perform tt.t_as(x);
  perform register_device_v2('xxxxxxxxxxxxxxxx', '{"hw":"hw-s25-clon","model":"samsung SM-S931B","app_user":10,"clone_hint":"user"}'::jsonb);
  perform tt.t_as(w);
  perform register_device_v2('wwwwwwwwwwwwwwww', '{"hw":"hw-otro-modelo-1","model":"Pixel 7","app_user":0}'::jsonb);
  -- dos cuentas dentro de la misma copia: mismo identificador (la segunda queda 'blocked', pero deja rastro)
  perform tt.t_as(y);
  perform register_device_v2('yyyyyyyyyyyyyyyy', '{"hw":"hw-copia-1","model":"Moto","app_user":0}'::jsonb);
  perform tt.t_as(z);
  perform register_device_v2('yyyyyyyyyyyyyyyy', '{"hw":"hw-copia-2","model":"Moto","app_user":0}'::jsonb);

  perform tt.t_as(admin_id);
  perform tt.t_true('cuenta en segundo espacio sale sola con su etiqueta', exists (
    select 1 from admin_suspect_accounts() where kind = 'clon' and user_a = x and label = 'App en segundo espacio, posible cuenta doble'));
  perform tt.t_true('con el modelo', exists (select 1 from admin_suspect_accounts() where kind = 'clon' and user_a = x and model like 'samsung%'));
  perform tt.t_true('el mismo identificador sale como pareja', exists (
    select 1 from admin_suspect_accounts() where kind = 'mismo_id' and label = 'Usa dos cuentas en el mismo celular'
      and ((user_a = y and user_b = z) or (user_a = z and user_b = y))));
  perform tt.t_true('la cuenta normal no sale', not exists (select 1 from admin_suspect_accounts() where user_a = w or user_b = w));
  perform tt.as_client(w);
  perform tt.t_eq('una cuenta común ve la lista vacía', (select count(*)::int from admin_suspect_accounts()), 0);
end $$;

rollback;
