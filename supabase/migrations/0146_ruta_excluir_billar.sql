-- Ruta del mes: los billares (Billarmanía) no entran a la ruta. Se suma "billar" a la lista de rubros
-- excluidos (route_eligible ya la usa al armar la ruta, cambiar local y elegir protagonista) y, por si el
-- rubro se cambia después, Billarmanía queda además marcado con route_opt_out.
-- Cómo se revierte: volver a correr route_excluded_category de 0136 y poner route_opt_out = false en ese local.
create or replace function route_excluded_category(p_category text) returns boolean as $f$
  select coalesce(lower(p_category), '') in (
    'gimnasio & deporte', 'yoga & pilates', 'fitness', 'deporte', 'deportes', 'gimnasio',
    'tienda online', 'óptica', 'joyería & relojería', 'tecnología', 'lavandería'
  ) or coalesce(lower(p_category), '') ~ '(artes marciales|fisioterap|kinesi|barber|peluquer|belleza|estética|estetica|manicur|uñas|masaje|billar)';
$f$ language sql immutable set search_path = public;

update businesses set route_opt_out = true where name ilike 'billarman%';
