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
  perform tt.t_true('con puntaje y motivo de espacio clonado', (select score >= 7 and reasons like '%clonado%' from admin_suspect_accounts() limit 1));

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

rollback;
