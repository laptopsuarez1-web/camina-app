-- 0179: cuántas personas tiene Camina, para la web pública (caminaapp.com), siempre al día.
-- Por qué: la web decía un número fijo ("Ya somos 740 personas") y quedaba viejo. La web se lee sin iniciar sesión y no puede
-- leer auth.users.
-- Qué hace: una función de SOLO LECTURA que devuelve un solo número: las cuentas de Camina sin las de prueba (qa_accounts) ni
-- las cuentas semilla (profiles.is_seed). No entrega correos, nombres, fechas ni ningún otro dato. No cambia tablas ni reglas.
-- Cómo se revierte: drop function public.cuentas_web();
create or replace function public.cuentas_web()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from auth.users u
  where u.deleted_at is null
    and not exists (select 1 from public.qa_accounts q where q.user_id = u.id)
    and not exists (select 1 from public.profiles p where p.id = u.id and p.is_seed)
$$;
revoke all on function public.cuentas_web() from public;
grant execute on function public.cuentas_web() to anon, authenticated;
