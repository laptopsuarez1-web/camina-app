-- 0151 — Plan gratis (Primer Paso): 1 premio gratis (sin compra) y hasta 2 más (regalo con compra, descuento, 2x1 o combo).
-- Antes era 1 + 1 (0119). Los planes de pago siguen sin límite. Cupo fundador no se toca.
-- Cómo se revierte: volver a aplicar enforce_benefit_plan_rules() de 0119.

create or replace function public.enforce_benefit_plan_rules() returns trigger as $$
declare
  plan business_plan;
  v_puro integer;
  v_otros integer;
  v_es_puro boolean := new.type = 'gratis' and new.with_purchase is null;
begin
  select b.plan into plan from businesses b where b.id = new.business_id;

  if plan = 'primer_paso' then
    if new.daily_quota is null or new.daily_quota < 3 then
      raise exception 'El plan Primer Paso requiere un mínimo de 3 cupones por día';
    end if;
    if new.active then
      select count(*) filter (where type = 'gratis' and with_purchase is null),
             count(*) filter (where not (type = 'gratis' and with_purchase is null))
        into v_puro, v_otros
      from benefits
      where business_id = new.business_id and active and id <> coalesce(new.id, gen_random_uuid());
      if v_es_puro then
        if v_puro >= 1 then
          raise exception 'El plan Primer Paso permite un solo premio gratis';
        end if;
      else
        if v_puro < 1 then
          raise exception 'Primero crea un premio gratis (sin compra): después se habilitan los otros dos';
        end if;
        if v_otros >= 2 then
          raise exception 'El plan Primer Paso permite un premio gratis y hasta dos más';
        end if;
      end if;
    end if;
  end if;

  return new;
end;
$$ language plpgsql set search_path = public;
