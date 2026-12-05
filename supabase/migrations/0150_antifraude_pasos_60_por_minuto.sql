-- Antifraude de pasos más estricto: el servidor admite 60 pasos por minuto desde la medianoche de La Paz (antes 300).
-- Con 300, 20.000 pasos (tope de 20 Puntos) "se alcanzaban" a la 1:06 de la mañana, así que una app que escribe pasos falsos
-- en Health Connect cobraba el tope casi sin esperar. Con 60, 20.000 pasos recién se admiten a las 5:33 (2.000 + 60 x min).
-- Una persona que camina de verdad no se ve afectada: a las 8:00 ya se admiten 30.800 pasos y a las 12:00 más de 45.000; si
-- sincroniza antes de tiempo, el recorte es silencioso y se recupera en la siguiente sincronización (la curva es acumulada).
-- Solo cambia un número: steps_max_per_minute(). Se revierte volviendo a 300. Idempotente.
create or replace function public.steps_max_per_minute() returns integer
language sql immutable set search_path = public
as $$ select 60 $$;
