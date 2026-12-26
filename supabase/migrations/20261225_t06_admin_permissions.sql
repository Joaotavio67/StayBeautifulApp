-- T06 (AS-55): only the salon's admin has admin permissions.
--
-- Before: every *_admin policy accepted any logged-in user
-- (auth.role() = 'authenticated'), so any new account became an admin.
-- After: only the users listed in public.admins do.
--
-- Apply before publishing the site that calls is_admin(). The site already
-- live keeps working, because the current account is added to the list.

-- 1. Who is an admin. Linked to the account id, not the e-mail, so the
--    professional can change her e-mail in Configurações without losing access.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- No policy and no grants: the site can neither read nor change this list.
alter table public.admins enable row level security;
revoke all on public.admins from public, anon, authenticated;
grant select, insert, update, delete on public.admins to service_role;

-- 2. The only account today is the professional's. Anything else means someone
--    has to decide who the admin is, so stop without changing anything.
do $$
begin
  if (select count(*) from auth.users) <> 1 then
    raise exception 'T06: expected exactly 1 account in auth.users; choose the admin by hand';
  end if;
  insert into public.admins (user_id) select id from auth.users;
end;
$$;

-- 3. Is the current user an admin? Only answers about the caller.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- 4. Same policies as before, now limited to the admin.
alter policy appointments_read_admin on public.appointments
  using ((select public.is_admin()));

alter policy appointments_update_admin on public.appointments
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

alter policy services_write_admin on public.services
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

alter policy combos_write_admin on public.combos
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

alter policy blocked_write_admin on public.blocked_slots
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

alter policy settings_write_admin on public.settings
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
