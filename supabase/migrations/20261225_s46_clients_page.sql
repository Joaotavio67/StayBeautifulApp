-- S46 (AS-67): the professional finds clients and corrects their data.
--
-- Reading goes through RLS (clients_read_admin, appointments_read_admin).
-- Writing goes only through update_client, so every rule is checked here and
-- the clients table stays closed to direct changes.

-- RN5: free text, seen only by the professional.
alter table public.clients
  add column notes text check (char_length(notes) <= 1000);

-- AC1 and RN4: one row per client; past appointments count unless cancelled.
create function public.list_clients()
returns table (id uuid, name text, phone text, notes text, visits integer)
language sql stable security invoker set search_path = ''
as $$
  select c.id, c.name, c.phone, c.notes,
         (select count(*)::integer
          from public.appointments a
          where a.client_id = c.id
            and a.status <> 'cancelled'
            and a.appointment_date + a.appointment_time
                < (now() at time zone 'America/Sao_Paulo'))
  from public.clients c
  order by c.name, c.id;
$$;

-- AC4, AC5 and AC8. SB0xx messages are written to be shown on the screen.
create function public.update_client(p_id uuid, p_name text, p_phone text, p_notes text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_name text := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_phone text := public.client_phone_key(p_phone);
  v_notes text := nullif(trim(coalesce(p_notes, '')), '');
  v_current public.clients;
  v_other text;
begin
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'Acesso negado.';
  end if;

  select * into v_current from public.clients where id = p_id for update;
  if not found then
    raise exception using errcode = 'SB404', message = 'Cliente não encontrada. Atualize a página.';
  end if;

  if public.client_name_key(v_name) = '' then
    raise exception using errcode = 'SB010', message = 'Digite o nome da cliente.';
  end if;

  -- Only a client who never had a phone can stay without one (RN6 of T07).
  if v_phone is null
     and (v_current.phone is not null or trim(coalesce(p_phone, '')) <> '') then
    raise exception using errcode = 'SB011', message = 'Digite um telefone válido, com DDD.';
  end if;

  if v_phone = (select public.client_phone_key(s.value ->> 'whatsapp')
                from public.settings s where s.key = 'salon_info') then
    raise exception using errcode = 'SB012',
      message = 'Esse é o WhatsApp do salão. Digite o telefone da cliente.';
  end if;

  select c.name into v_other from public.clients c where c.phone = v_phone and c.id <> p_id;
  if found then
    raise exception using errcode = 'SB013',
      message = format('Esse número já está cadastrado para outra cliente: %s.', v_other);
  end if;

  if char_length(v_notes) > 1000 then
    raise exception using errcode = 'SB015', message = 'A observação pode ter até 1000 letras.';
  end if;

  begin
    update public.clients
    set name = v_name, phone = v_phone, notes = v_notes, updated_at = now()
    where id = p_id;
  exception when unique_violation then
    -- Two clients without a phone cannot share a name; a phone only gets here
    -- when someone else registered it at this very moment.
    raise exception using errcode = 'SB014', message = case when v_phone is null
      then 'Já existe outra cliente sem telefone com esse nome. Mude o nome ou informe o telefone.'
      else 'Esse número já está cadastrado para outra cliente.' end;
  end;
end;
$$;

revoke all on function public.list_clients() from public, anon, authenticated;
revoke all on function public.update_client(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.list_clients() to authenticated;
grant execute on function public.update_client(uuid, text, text, text) to authenticated;
