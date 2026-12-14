-- T03 (AS-47), part 1 of 2: safe, read-only-by-design entry points for visitors.
-- Additive only: the site keeps working with the old policies while this is live.

-- Busy slots for the booking calendar: no names, phones or tokens.
create or replace function public.get_busy_slots()
returns table (
  appointment_date date,
  appointment_time time,
  status text,
  service_id uuid,
  duration_minutes integer,
  combo_group_id uuid,
  combo_name text
)
language sql stable security definer set search_path = public
as $$
  select a.appointment_date, a.appointment_time, a.status, a.service_id,
         s.duration_minutes, a.combo_group_id, a.combo_name
  from appointments a
  left join services s on s.id = a.service_id
  where a.status in ('confirmed', 'completed');
$$;

-- The appointment behind a cancel link (only the link holder knows the token).
create or replace function public.get_appointment_by_token(p_token uuid)
returns json
language sql stable security definer set search_path = public
as $$
  select row_to_json(t) from (
    select a.*, (select row_to_json(s) from services s where s.id = a.service_id) as service
    from appointments a
    where a.cancel_token = p_token and a.status = 'confirmed'
  ) t;
$$;

-- Cancel through the link: the session itself, or every open session of its combo.
create or replace function public.cancel_by_token(p_token uuid, p_entire_combo boolean default false)
returns integer
language plpgsql security definer set search_path = public
as $$
declare
  target appointments%rowtype;
  affected integer;
begin
  select * into target from appointments where cancel_token = p_token and status = 'confirmed';
  if not found then return 0; end if;

  if p_entire_combo and target.combo_group_id is not null then
    update appointments set status = 'cancelled'
    where combo_group_id = target.combo_group_id and status = 'confirmed';
  else
    update appointments set status = 'cancelled' where id = target.id;
  end if;
  get diagnostics affected = row_count;
  return affected;
end;
$$;

-- "Avisei pelo WhatsApp" on the confirmation page (whole combo when it is one).
create or replace function public.mark_whatsapp_notified(p_token uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  target appointments%rowtype;
begin
  select * into target from appointments where cancel_token = p_token;
  if not found then return; end if;
  if target.combo_group_id is not null then
    update appointments set avisado_whatsapp = true where combo_group_id = target.combo_group_id;
  else
    update appointments set avisado_whatsapp = true where id = target.id;
  end if;
end;
$$;

revoke all on function public.get_busy_slots() from public;
revoke all on function public.get_appointment_by_token(uuid) from public;
revoke all on function public.cancel_by_token(uuid, boolean) from public;
revoke all on function public.mark_whatsapp_notified(uuid) from public;
grant execute on function public.get_busy_slots() to anon, authenticated;
grant execute on function public.get_appointment_by_token(uuid) to anon, authenticated;
grant execute on function public.cancel_by_token(uuid, boolean) to anon, authenticated;
grant execute on function public.mark_whatsapp_notified(uuid) to anon, authenticated;
