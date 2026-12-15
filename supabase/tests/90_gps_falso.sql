-- 0160: GPS falso (Android) rechazado y saltos imposibles marcados.
begin;
do $$
declare u uuid; b uuid; biz uuid; code text; res jsonb; n integer;
begin
  u := tt.mk_user(); b := tt.mk_benefit(10); perform tt.give(u, 25, 60);
  select business_id into biz from benefits where id = b;
  update businesses set lat = -17.7833, lng = -63.1821 where id = biz;
  select bc.code into code from business_local_codes bc where bc.business_id = biz;
  perform tt.t_as(u);
  res := redeem_with_local_code(b, code, -17.7834, -63.1822, true);
  perform tt.t_eq('ubicación simulada: rechazado', res->>'reason', 'gps_falso');
  select count(*) into n from redemptions where user_id = u;
  perform tt.t_eq('no deja canje', n, 0);
  res := redeem_with_local_code(b, code, -17.7834, -63.1822);
  perform tt.t_eq('sin marca (apps viejas o iPhone): canjea', (res->>'ok')::boolean, true);
  select count(*) into n from redeem_geo_log where user_id = u and redemption_id is not null;
  perform tt.t_eq('queda registrada la ubicación del canje', n, 1);
end $$;
rollback;
