-- S08 (AS-16): the client moves her own appointment through the link she got.
-- Additive only: a counter column and one function; no policy changes.
--
-- RN1: only until 24h before the current appointment.
-- RN2: at most 2 reschedules through the link per appointment.
-- RN3: single services only; combo sessions stay cancel-only (S38).
-- Overlaps are refused by the T01 trigger (appointments_prevent_overlap),
-- which raises 23P01 and rolls the whole change back (AC7).

alter table public.appointments
  add column if not exists reschedule_count integer not null default 0;

-- Error codes the link page understands (custom SQLSTATEs, class SB):
--   SB404 link not found or appointment no longer confirmed
--   SB003 combo session (RN3)
--   SB024 less than 24h before the current appointment (RN1)
--   SB002 already rescheduled twice (RN2)
--   SB005 new time missing, unchanged or already past
create or replace function public.reschedule_by_token(p_token uuid, p_date date, p_time time)
returns json
language plpgsql security definer set search_path = public
as $$
declare
  target appointments%rowtype;
  now_local timestamp := now() at time zone 'America/Sao_Paulo';
begin
  select * into target from appointments
  where cancel_token = p_token and status = 'confirmed'
  for update;
  if not found then
    raise exception using errcode = 'SB404', message = 'Agendamento não encontrado ou já cancelado.';
  end if;

  if target.combo_group_id is not null then
    raise exception using errcode = 'SB003',
      message = 'Sessões de combo não podem ser reagendadas pelo link.';
  end if;

  if target.appointment_date + target.appointment_time < now_local + interval '24 hours' then
    raise exception using errcode = 'SB024',
      message = 'Faltam menos de 24h. Para trocar o horário, fale com a profissional pelo WhatsApp.';
  end if;

  if target.reschedule_count >= 2 then
    raise exception using errcode = 'SB002',
      message = 'Este agendamento já foi reagendado 2 vezes. Para trocar o horário, fale com a profissional pelo WhatsApp.';
  end if;

  if p_date is null or p_time is null
     or p_date + p_time <= now_local
     or (p_date = target.appointment_date and p_time = target.appointment_time) then
    raise exception using errcode = 'SB005', message = 'Escolha um novo horário válido.';
  end if;

  update appointments
  set appointment_date = p_date,
      appointment_time = p_time,
      reschedule_count = reschedule_count + 1
  where id = target.id;

  return (
    select row_to_json(t) from (
      select a.*, (select row_to_json(s) from services s where s.id = a.service_id) as service
      from appointments a
      where a.id = target.id
    ) t
  );
end;
$$;

revoke all on function public.reschedule_by_token(uuid, date, time) from public;
grant execute on function public.reschedule_by_token(uuid, date, time) to anon, authenticated;
