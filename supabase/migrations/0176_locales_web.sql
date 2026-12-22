-- 0176: locales y premios para la web pública (caminaapp.com), siempre al día.
-- Por qué: la web se lee sin iniciar sesión y no puede consultar businesses/benefits (las reglas usan is_admin()).
-- Qué hace: una función de SOLO LECTURA que devuelve lo que ya se ve en la app: locales aprobados y sin pausa, con sus
-- premios activos y con cupo. No entrega dueños, teléfonos, planes ni estadísticas. No cambia tablas ni reglas.
-- Cómo se revierte: drop function public.locales_web();
create or replace function public.locales_web()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', b.id,
    'name', b.name,
    'category', b.category,
    'address', b.address,
    'logo_url', b.logo_url,
    'cover_url', b.cover_url,
    'lat', b.lat,
    'lng', b.lng,
    'benefits', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', x.name,
        'type', x.type,
        'discount_detail', x.discount_detail,
        'discount_percent', x.discount_percent,
        'cost_points', x.cost_points,
        'image_url', x.image_url,
        'combo_items', x.combo_items,
        'with_purchase', x.with_purchase
      ) order by x.cost_points), '[]'::jsonb)
      from public.benefits x
      where x.business_id = b.id and x.active and x.daily_quota is distinct from 0
    )
  ) order by b.created_at), '[]'::jsonb)
  from public.businesses b
  where b.approved and b.paused_at is null
$$;
revoke all on function public.locales_web() from public;
grant execute on function public.locales_web() to anon, authenticated;
