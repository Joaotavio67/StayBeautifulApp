-- T07 (AS-66): each client exists once, and every appointment points to her.
--
-- RN1: a client is identified by her phone (WhatsApp).
-- RN5: when one name completes the other ("Ana" / "Ana Paula") the fuller one
--      stays; when they are different names, the first one stays.
-- Exception (PO, 25/12): the professional types the salon's own number when she
--      does not have the client's. Those are told apart by name and registered
--      without a phone, so different people do not become one client.
--
-- Runs in the database at write time, so it covers the public site, the admin
-- panel and the API. The site needs no change.

-- 1. Comparison helpers.

-- Digits only, without the 55 country code. Null when it is not a full number.
create function public.client_phone_key(p_phone text)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when length(d) in (12, 13) and left(d, 2) = '55' then substr(d, 3)
    when length(d) in (10, 11) then d
  end
  from (select regexp_replace(coalesce(p_phone, ''), '\D', '', 'g') as d) t;
$$;

-- Lower case, no accents, single spaces: "  Glória " and "gloria" are the same.
create function public.client_name_key(p_name text)
returns text
language sql immutable set search_path = ''
as $$
  select trim(regexp_replace(
    translate(lower(normalize(coalesce(p_name, ''), NFC)),
              'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'),
    '\s+', ' ', 'g'));
$$;

-- True when p_new has every word of p_current and at least one more.
create function public.client_name_completes(p_new text, p_current text)
returns boolean
language sql immutable set search_path = ''
as $$
  select n @> c and cardinality(n) > cardinality(c)
  from (select string_to_array(public.client_name_key(p_new), ' ') as n,
               string_to_array(public.client_name_key(p_current), ' ') as c) t;
$$;

-- 2. The registry: only name and phone (RN3).
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (public.client_name_key(name) <> ''),
  phone text unique check (phone ~ '^\d{10,11}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index clients_name_without_phone
  on public.clients (public.client_name_key(name)) where phone is null;

-- RN4: nobody but the admin reads it. Editing comes with S46.
alter table public.clients enable row level security;
revoke all on public.clients from public, anon, authenticated;
grant select on public.clients to authenticated;
grant select, insert, update, delete on public.clients to service_role;
create policy clients_read_admin on public.clients
  for select using ((select public.is_admin()));

alter table public.appointments
  add column client_id uuid references public.clients (id) on delete set null;
create index idx_appointments_client on public.appointments (client_id);

-- 3. Finds or creates the client and returns her id.
create function public.register_client(p_name text, p_phone text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_name text := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_phone text := public.client_phone_key(p_phone);
  v_id uuid;
begin
  -- Never block a booking because of the registry.
  if public.client_name_key(v_name) = '' then
    return null;
  end if;

  if v_phone = (select public.client_phone_key(s.value ->> 'whatsapp')
                from public.settings s where s.key = 'salon_info') then
    v_phone := null;
  end if;

  if v_phone is null then
    insert into public.clients as c (name) values (v_name)
    on conflict (public.client_name_key(name)) where phone is null
      do update set name = c.name
    returning c.id into v_id;
  else
    insert into public.clients as c (name, phone) values (v_name, v_phone)
    on conflict (phone) do update set
      name = case when public.client_name_completes(excluded.name, c.name)
                  then excluded.name else c.name end,
      updated_at = case when public.client_name_completes(excluded.name, c.name)
                        then now() else c.updated_at end
    returning c.id into v_id;
  end if;
  return v_id;
end;
$$;

-- 4. Every new appointment is linked. A client_id sent by the caller is ignored.
create function public.link_appointment_client()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.client_id := public.register_client(new.client_name, new.client_phone);
  return new;
end;
$$;

-- Runs before appointments_prevent_overlap (alphabetical order). If that one
-- refuses the booking, the client created here is undone with it.
create trigger appointments_link_client
  before insert on public.appointments
  for each row execute function public.link_appointment_client();

-- Supabase grants new functions to the site's roles; none of these are for it.
revoke all on function public.client_phone_key(text) from public, anon, authenticated;
revoke all on function public.client_name_key(text) from public, anon, authenticated;
revoke all on function public.client_name_completes(text, text) from public, anon, authenticated;
revoke all on function public.register_client(text, text) from public, anon, authenticated;
revoke all on function public.link_appointment_client() from public, anon, authenticated;

-- 5. Link the appointments that already exist, oldest first (AC6).
do $$
declare
  a record;
begin
  for a in select id, client_name, client_phone from public.appointments
           order by created_at, id loop
    update public.appointments
    set client_id = public.register_client(a.client_name, a.client_phone)
    where id = a.id;
  end loop;
end;
$$;
