-- Mush: la categoría visible pasa de "Juguería" a "Juice bar" (su Instagram dice MÜSH • Juice Bar).
update public.businesses set category = 'Juice bar' where name ilike 'mush' and category = 'Juguería';

-- Cancheritos F.C (cuenta Bros FC Tarija, cesarlizarazu42@gmail.com): dirección de Google Maps (código F759+JC4, Tarija).
-- Si ya cargó su comercio desde el panel, solo se completa la ubicación; si no, se crea para que pueda entrar.
do $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = 'cesarlizarazu42@gmail.com';
  if uid is null then return; end if;
  if exists (select 1 from public.businesses where owner_user_id = uid) then
    update public.businesses
       set address = 'Cancheritos F.C, F759+JC4, Tarija', lat = -21.54094, lng = -64.73144
     where owner_user_id = uid and (address is null or address = '');
  else
    insert into public.businesses (owner_user_id, name, category, address, is_virtual, plan, city, account_kind, lat, lng)
    values (uid, 'Cancheritos F.C', 'Fútbol', 'Cancheritos F.C, F759+JC4, Tarija', false, 'primer_paso', 'Tarija', 'commerce', -21.54094, -64.73144);
  end if;
end $$;
