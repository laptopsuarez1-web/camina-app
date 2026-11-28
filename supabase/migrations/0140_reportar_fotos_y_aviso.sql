-- Reportar también la foto/portada de un grupo y la portada del perfil, y avisar al equipo cuando llega un reporte.
-- Reutiliza content_reports (0027). Nuevos tipos: 'group_photo' (foto o portada del grupo; message_id guarda el id del grupo)
-- y 'banner' (portada con foto del perfil). El aviso usa la cola de notificaciones (push) hacia cada cuenta de app_admins.
-- Cómo se revierte: restaurar report_content/admin_resolve_report de 0027, quitar el trigger y volver a poner el check de kind.

alter table content_reports drop constraint if exists content_reports_kind_check;
alter table content_reports add constraint content_reports_kind_check
  check (kind in ('message', 'photo', 'user', 'group_photo', 'banner'));

create or replace function report_content(p_kind text, p_target_user uuid, p_message uuid, p_reason text)
returns void as $$
declare
  v_snap text;
begin
  if auth.uid() is null then
    raise exception 'No autorizado';
  end if;
  if p_kind = 'message' then
    select text, user_id into v_snap, p_target_user from group_notes where id = p_message;
    if p_target_user is null then
      raise exception 'Mensaje no encontrado';
    end if;
  elsif p_kind = 'photo' then
    select photo_url into v_snap from profiles where id = p_target_user;
  elsif p_kind = 'banner' then
    select profile_banner_url into v_snap from profiles where id = p_target_user;
  elsif p_kind = 'group_photo' then
    select coalesce(banner_url, photo_url), created_by into v_snap, p_target_user from groups where id = p_message;
    if p_target_user is null then
      raise exception 'Grupo no encontrado';
    end if;
  end if;
  if exists (
    select 1 from content_reports
    where reporter_id = auth.uid() and kind = p_kind and target_user_id = p_target_user
      and coalesce(message_id::text, '') = coalesce(p_message::text, '') and status = 'open'
  ) then
    return;
  end if;
  insert into content_reports (reporter_id, kind, message_id, target_user_id, reason, snapshot)
  values (auth.uid(), p_kind, p_message, p_target_user, p_reason, v_snap);
end;
$$ language plpgsql security definer set search_path = public;
grant execute on function report_content(text, uuid, uuid, text) to authenticated;

create or replace function admin_resolve_report(p_id uuid, p_action text) returns void as $$
declare
  r content_reports;
begin
  if not is_admin() then
    raise exception 'Solo el equipo de Camina puede resolver reportes.';
  end if;
  select * into r from content_reports where id = p_id and status = 'open';
  if r.id is null then
    return;
  end if;
  if p_action = 'delete_content' then
    if r.kind = 'message' and r.message_id is not null then
      delete from group_notes where id = r.message_id;
    elsif r.kind = 'photo' then
      update profiles set photo_url = null where id = r.target_user_id;
    elsif r.kind = 'banner' then
      update profiles set profile_banner_url = null, profile_bg = null where id = r.target_user_id;
    elsif r.kind = 'group_photo' and r.message_id is not null then
      update groups set photo_url = null, banner_url = null where id = r.message_id;
    end if;
  elsif p_action = 'suspend_user' then
    update profiles set suspended = true, photo_url = null, profile_banner_url = null, profile_bg = null where id = r.target_user_id;
    delete from group_notes where user_id = r.target_user_id;
    update groups set photo_url = null, banner_url = null where created_by = r.target_user_id;
  end if;
  update content_reports
     set status = case when p_action = 'dismiss' then 'dismissed' else 'resolved' end, decided_at = now()
   where id = p_id;
end;
$$ language plpgsql security definer set search_path = public;
grant execute on function admin_resolve_report(uuid, text) to authenticated;

-- Aviso al equipo: una notificación por cada reporte nuevo.
create or replace function notify_admins_new_report() returns trigger as $$
declare
  a record;
begin
  for a in select user_id from app_admins loop
    perform queue_notification(a.user_id, 'Nuevo reporte',
      case new.kind when 'message' then 'Reportaron un mensaje' when 'group_photo' then 'Reportaron la foto de un grupo'
                    when 'banner' then 'Reportaron una portada' when 'photo' then 'Reportaron una foto de perfil' else 'Reportaron a una persona' end
        || '. Revísalo en el panel > Reportes.',
      jsonb_build_object('type', 'report'), 'report:' || new.id::text || ':' || a.user_id::text);
  end loop;
  return new;
end;
$$ language plpgsql security definer set search_path = public;
drop trigger if exists content_reports_notify on content_reports;
create trigger content_reports_notify after insert on content_reports for each row execute function notify_admins_new_report();
revoke execute on function notify_admins_new_report() from public, anon, authenticated;
