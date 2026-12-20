-- Cuenta cuántas veces tocan los íconos de WhatsApp, Instagram, Facebook, TikTok, página web y catálogo
-- en la ficha de un local, para mostrarlo en Estadísticas del panel de comercios (pedido de Marcos, 13 dic).
-- Sin datos personales: solo local, red y momento. Nadie escribe directo: solo la función log_business_link_click.
-- Cada local ve solo lo suyo (dueño) y el admin ve todo.
-- Idempotente: sí. Se revierte: drop function log_business_link_click, business_link_clicks_summary; drop table business_link_clicks.

create table if not exists public.business_link_clicks (
  id bigint generated always as identity primary key,
  business_id uuid not null references public.businesses (id) on delete cascade,
  channel text not null check (channel in ('whatsapp', 'instagram', 'facebook', 'tiktok', 'web', 'catalog')),
  created_at timestamptz not null default now()
);
create index if not exists business_link_clicks_biz_time on public.business_link_clicks (business_id, created_at desc);

alter table public.business_link_clicks enable row level security;
revoke all on table public.business_link_clicks from public, anon, authenticated;
grant select on table public.business_link_clicks to authenticated;

drop policy if exists "business_link_clicks: owner or admin read" on public.business_link_clicks;
create policy "business_link_clicks: owner or admin read" on public.business_link_clicks for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.businesses b where b.id = business_id and b.owner_user_id = auth.uid())
  );

-- Registro: lo llama la app al tocar un ícono. Pide sesión; ignora al dueño del local (no se cuenta a sí mismo).
create or replace function public.log_business_link_click(p_business_id uuid, p_channel text) returns void
language plpgsql security definer set search_path = public
as $f$
begin
  if auth.uid() is null then return; end if;
  if p_channel not in ('whatsapp', 'instagram', 'facebook', 'tiktok', 'web', 'catalog') then return; end if;
  if exists (select 1 from businesses b where b.id = p_business_id and b.owner_user_id = auth.uid()) then return; end if;
  if not exists (select 1 from businesses b where b.id = p_business_id) then return; end if;
  insert into business_link_clicks (business_id, channel) values (p_business_id, p_channel);
end
$f$;
revoke all on function public.log_business_link_click(uuid, text) from public, anon;
grant execute on function public.log_business_link_click(uuid, text) to authenticated;

-- Resumen para el panel: total por red en los últimos p_days días (solo dueño del local o admin).
create or replace function public.business_link_clicks_summary(p_business_id uuid, p_days integer default 30)
returns table (channel text, clicks bigint)
language plpgsql stable security definer set search_path = public
as $f$
begin
  if not (public.is_admin() or exists (select 1 from businesses b where b.id = p_business_id and b.owner_user_id = auth.uid())) then
    raise exception 'sin permiso';
  end if;
  return query
    select c.channel, count(*)::bigint
    from business_link_clicks c
    where c.business_id = p_business_id and c.created_at >= now() - make_interval(days => greatest(1, least(p_days, 365)))
    group by c.channel;
end
$f$;
revoke all on function public.business_link_clicks_summary(uuid, integer) from public, anon;
grant execute on function public.business_link_clicks_summary(uuid, integer) to authenticated;
