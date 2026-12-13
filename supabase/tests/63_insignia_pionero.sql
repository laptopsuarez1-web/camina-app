-- Insignia Pionero + 5 Puntos (0152): quién la recibe, una sola vez, fuera de fecha no hace nada, se ve y se elige.
begin;

do $$
declare
  viejo uuid; nuevo uuid; interna uuid; n integer; res jsonb; corte timestamptz := official_launch_at();
begin
  viejo := tt.mk_user(6000, 'Antes');
  interna := tt.mk_user(6000, 'Interna');
  nuevo := tt.mk_user(6000, 'Despues');
  update profiles set created_at = corte - interval '3 days' where id in (viejo, interna);
  update profiles set is_seed = true where id = interna;
  update profiles set created_at = corte + interval '1 minute' where id = nuevo;

  perform tt.t_eq('antes del 15 no entrega nada', _award_pioneer(corte - interval '1 minute'), 0);
  perform tt.t_eq('pasados 30 días no entrega nada', _award_pioneer(corte + interval '31 days'), 0);
  select count(*) into n from pioneer_badges;
  perform tt.t_eq('fuera de fecha nadie la tiene', n, 0);

  n := _award_pioneer(corte + interval '10 minutes');
  perform tt.t_true('el 15 la entrega a quien ya tenía cuenta', exists (select 1 from pioneer_badges where user_id = viejo));
  perform tt.t_true('no a quien se registró desde el 15', not exists (select 1 from pioneer_badges where user_id = nuevo));
  perform tt.t_true('no a las cuentas internas', not exists (select 1 from pioneer_badges where user_id = interna));
  perform tt.t_eq('+5 Puntos de regalo', user_points_balance(viejo), 5);
  perform tt.t_eq('el regalo queda marcado', (select note from points_ledger where user_id = viejo), 'Regalo Pionero');

  perform tt.t_eq('correrla otra vez no repite a nadie', _award_pioneer(corte + interval '8 hours'), 0);
  perform tt.t_eq('sigue con 5 Puntos', user_points_balance(viejo), 5);

  perform tt.t_as(viejo);
  res := user_badges(viejo);
  perform tt.t_true('user_badges trae pioneer', res->'pioneer' is not null and jsonb_typeof(res->'pioneer') = 'object');
  perform set_featured_badge('pionero');
  perform tt.t_eq('se puede elegir para el perfil', (select featured_badge from profiles where id = viejo), 'pionero');
  perform tt.t_as(nuevo);
  res := user_badges(nuevo);
  perform tt.t_true('sin la insignia, pioneer es null', res->'pioneer' is null or jsonb_typeof(res->'pioneer') = 'null');

  perform tt.as_client(viejo);
  perform tt.t_raises('un cliente no puede entregarla', 'select award_pioneer_badges()', 'permission denied');
  perform tt.t_raises('ni con otra fecha', 'select _award_pioneer(now())', 'permission denied');
  perform tt.as_admin();
end $$;

rollback;
