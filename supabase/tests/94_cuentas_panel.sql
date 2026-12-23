-- Cuentas del panel separadas de las de la app (0177). Se vuelve a correr la migración sobre datos de prueba.
begin;

create temp table antes (dueno uuid, cajero uuid, admin uuid, comercio uuid);
do $$
declare d uuid; c uuid; a uuid; b uuid;
begin
  d := tt.mk_user(); c := tt.mk_user(); a := tt.mk_user();
  update auth.users set email = 'Dueno@Prueba.com', encrypted_password = 'hash-dueno' where id = d;
  update auth.users set email = 'cajero@prueba.com', encrypted_password = 'hash-cajero' where id = c;
  update auth.users set email = 'admin@prueba.com', encrypted_password = 'hash-admin' where id = a;
  insert into businesses (owner_user_id, name, category) values (d, 'Local de prueba', 'Café') returning id into b;
  insert into business_staff (business_id, email, user_id) values (b, 'cajero@prueba.com', c);
  insert into app_admins (user_id) values (a);
  insert into antes values (d, c, a, b);
end $$;

\i supabase/migrations/0177_cuentas_panel_separadas.sql
\i supabase/migrations/0177_cuentas_panel_separadas.sql

do $$
declare x antes; n uuid; u record; nc uuid;
begin
  select * into x from antes;
  select owner_user_id into n from businesses where id = x.comercio;
  perform tt.t_true('el comercio pasa a una cuenta nueva', n <> x.dueno);
  select * into u from auth.users where id = n;
  perform tt.t_eq('correo interno', u.email, public.correo_interno_panel('dueno@prueba.com'));
  perform tt.t_eq('guarda el correo real', u.raw_app_meta_data->>'correo', 'dueno@prueba.com');
  perform tt.t_eq('misma contraseña de hoy', u.encrypted_password, 'hash-dueno');
  perform tt.t_true('la cuenta de la app sigue igual',
    exists (select 1 from auth.users where id = x.dueno and email = 'Dueno@Prueba.com') and exists (select 1 from profiles where id = x.dueno));
  perform tt.t_true('la cuenta del panel no aparece como persona de la app', not exists (select 1 from profiles where id = n));
  select user_id into nc from business_staff where business_id = x.comercio;
  perform tt.t_true('la caja pasa a su cuenta del panel', nc <> x.cajero);
  perform tt.t_eq('el administrador queda en las dos', (select count(*)::int from app_admins a join panel_account_map m on a.user_id in (m.old_id, m.new_id) where m.old_id = x.admin), 2);
  perform tt.t_eq('correrla dos veces no duplica', (select count(*)::int from panel_account_map), 3);

  perform tt.as_admin();
  delete from auth.users where id = x.dueno;
  perform tt.t_eq('borrar la cuenta de la app no toca el comercio', (select owner_user_id from businesses where id = x.comercio), n);
  delete from businesses where id = x.comercio;
  delete from auth.users where id = n;
  perform tt.t_true('borrar la del panel no toca otras cuentas de la app', exists (select 1 from auth.users where id = x.cajero));
end $$;

rollback;
