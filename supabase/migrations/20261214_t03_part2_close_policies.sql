-- T03 (AS-47), part 2 of 2: close the open policies.
-- Apply only after the site that uses the part 1 functions is live.
-- Kept: appointments_insert_public (visitors still book), and the
-- *_admin policies (logged-in professional reads and edits everything).

drop policy if exists appointments_read_public on public.appointments;
drop policy if exists appointments_read_by_token on public.appointments;
drop policy if exists appointments_update_public on public.appointments;
drop policy if exists appointments_cancel_by_token on public.appointments;
