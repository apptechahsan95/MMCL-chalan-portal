-- Run this in Supabase SQL Editor if seed:admin reports permission denied.
-- Limits direct Data API privileges to the server-side service role.
-- Also upgrades databases created before the login active flag was added.
alter table public.users add column if not exists active boolean not null default true;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.users, public.challans, public.challan_counters to service_role;
grant execute on function public.assign_challan_number() to service_role;
