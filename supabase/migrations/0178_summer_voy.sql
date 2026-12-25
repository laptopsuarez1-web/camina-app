-- 0178: «Voy» en las fiestas Summer (26 al 31 de diciembre de 2026). Cada persona marca a qué fiestas va y ve cuáles de sus
-- amigos van. Los nombres solo se muestran entre amigos aceptados y sin bloqueos. Para todos sale únicamente cuánta gente
-- va en total, y recién desde 20 personas.
-- Cómo se revierte: drop function summer_go(date, boolean); drop function summer_going(); drop function summer_going_counts(); drop table summer_going_days;

create table if not exists summer_going_days (
  user_id uuid not null references profiles (id) on delete cascade,
  day date not null check (day between date '2026-12-26' and date '2026-12-31'),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table summer_going_days enable row level security;  -- sin políticas: se usa solo con las dos funciones de abajo
revoke all on summer_going_days from anon, authenticated;

-- Quiénes van: yo y mis amigos.
create or replace function summer_going()
returns table (day date, user_id uuid, full_name text, photo_url text, is_me boolean) as $$
  with people as (
    select auth.uid() as id
    union
    select case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
    from friendships f
    where f.status = 'accepted' and (f.requester_id = auth.uid() or f.addressee_id = auth.uid())
  )
  select g.day, p.id, p.full_name, p.photo_url, p.id = auth.uid()
  from people x
  join summer_going_days g on g.user_id = x.id
  join profiles p on p.id = x.id
  where auth.uid() is not null
    and (p.id = auth.uid() or not users_blocked(auth.uid(), p.id))
  order by g.day, g.created_at;
$$ language sql stable security definer set search_path = public;

create or replace function summer_go(p_day date, p_going boolean) returns void as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión para marcar tus fiestas'; end if;
  if p_going then
    insert into summer_going_days (user_id, day) values (auth.uid(), p_day) on conflict do nothing;
  else
    delete from summer_going_days where user_id = auth.uid() and day = p_day;
  end if;
end;
$$ language plpgsql security definer set search_path = public;

-- Cuánta gente va a cada fiesta: solo el número, y solo desde 20 personas (con menos, la fiesta no aparece).
create or replace function summer_going_counts() returns table (day date, people integer) as $$
  select g.day, count(*)::integer
  from summer_going_days g
  where auth.uid() is not null
  group by g.day
  having count(*) >= 20
  order by g.day;
$$ language sql stable security definer set search_path = public;

revoke execute on function summer_going_counts() from public, anon;
grant execute on function summer_going_counts() to authenticated;
revoke execute on function summer_going() from public, anon;
revoke execute on function summer_go(date, boolean) from public, anon;
grant execute on function summer_going() to authenticated;
grant execute on function summer_go(date, boolean) to authenticated;
