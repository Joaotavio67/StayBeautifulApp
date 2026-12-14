-- T01 (AS-45): refuse a new or changed appointment that overlaps another one.
-- Runs in the database at write time, so it covers every path: the public
-- site, the admin panel (manual booking, reschedule, reactivate) and the API.
-- RN5: only new rows and rows whose date, time, service or reactivation
-- changes are checked; overlaps already stored are left alone.
-- RN4: working hours are not checked here, so fitting someone in still works.

create or replace function public.check_appointment_conflict()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  new_start timestamp;
  new_end timestamp;
  clash record;
  is_staff boolean;
begin
  if new.status not in ('confirmed', 'completed') then
    return new;
  end if;
  if tg_op = 'UPDATE'
     and old.status in ('confirmed', 'completed')
     and new.appointment_date = old.appointment_date
     and new.appointment_time = old.appointment_time
     and new.service_id is not distinct from old.service_id then
    return new;
  end if;

  -- RN1: one booking is checked at a time, so the first to confirm wins.
  perform pg_advisory_xact_lock(hashtext('appointments_booking'));

  new_start := new.appointment_date + new.appointment_time;
  new_end := new_start + make_interval(mins =>
    coalesce((select duration_minutes from services where id = new.service_id), 60));

  select a.appointment_time, a.client_name, s.name as service_name,
         coalesce(s.duration_minutes, 60) as duration
    into clash
  from appointments a
  left join services s on s.id = a.service_id
  where a.appointment_date = new.appointment_date
    and a.status in ('confirmed', 'completed')
    and a.id <> new.id
    and a.appointment_date + a.appointment_time < new_end
    and new_start < a.appointment_date + a.appointment_time
                    + make_interval(mins => coalesce(s.duration_minutes, 60))
  order by a.appointment_time
  limit 1;

  if not found then
    return new;
  end if;

  -- Visitors never see who holds the slot; the professional does (AC4).
  is_staff := coalesce(auth.role(), '') in ('authenticated', 'service_role');
  raise exception using
    errcode = '23P01',
    message = case when is_staff then format(
        'Conflito de horário: %s às %s sobrepõe %s (%s, %s–%s).',
        to_char(new.appointment_date, 'DD/MM'),
        to_char(new.appointment_time, 'HH24:MI'),
        clash.client_name,
        coalesce(clash.service_name, 'serviço'),
        to_char(clash.appointment_time, 'HH24:MI'),
        to_char(clash.appointment_time + make_interval(mins => clash.duration), 'HH24:MI'))
      else 'Esse horário acabou de ser reservado, escolha outro.' end,
    detail = json_build_object(
      'date', new.appointment_date,
      'time', to_char(new.appointment_time, 'HH24:MI'))::text;
end;
$$;

revoke all on function public.check_appointment_conflict() from public;

drop trigger if exists appointments_prevent_overlap on public.appointments;
create trigger appointments_prevent_overlap
  before insert or update on public.appointments
  for each row execute function public.check_appointment_conflict();
