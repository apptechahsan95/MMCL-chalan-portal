-- MMCL Safety Challan Portal
-- Run this script once in the Supabase SQL Editor before seeding the admin.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  member_id text not null unique,
  name text not null,
  password_hash text not null,
  role text not null check (role in ('ADMIN', 'MEMBER')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.users add column if not exists active boolean not null default true;

create table if not exists public.challan_counters (
  counter_date date primary key,
  last_value integer not null default 0
);

create table if not exists public.challans (
  id uuid primary key default gen_random_uuid(),
  challan_no text not null unique,
  employee_name text not null,
  employee_id text not null,
  department text not null,
  location text not null,
  incident_date date not null,
  incident_time text not null default '',
  violation_id text not null,
  violation_type text not null,
  violation_detail text not null,
  hse_comments text not null default '',
  warning_stage smallint not null check (warning_stage between 1 and 3),
  penalty_amount integer not null default 0 check (penalty_amount >= 0),
  supervisor_name text not null default '',
  area_incharge text not null default '',
  created_by uuid not null constraint challans_created_by_fkey references public.users(id),
  created_at timestamptz not null default now()
);

create index if not exists challans_created_at_idx on public.challans (created_at desc);
create index if not exists challans_created_by_idx on public.challans (created_by, created_at desc);
create index if not exists challans_employee_idx on public.challans (employee_id, violation_id, created_at desc);

create or replace function public.assign_challan_number()
returns trigger
language plpgsql
as $$
declare
  issue_date date := (now() at time zone 'Asia/Karachi')::date;
  next_number integer;
begin
  insert into public.challan_counters (counter_date, last_value)
  values (issue_date, 1)
  on conflict (counter_date) do update
    set last_value = public.challan_counters.last_value + 1
  returning last_value into next_number;

  new.challan_no := 'MMCL-' || to_char(issue_date, 'YYYYMMDD') || '-' || lpad(next_number::text, 4, '0');
  return new;
end;
$$;

drop trigger if exists challans_assign_number on public.challans;
create trigger challans_assign_number
before insert on public.challans
for each row execute function public.assign_challan_number();

-- The app accesses these tables only through its server API using the service key.
-- Keep browser roles out of direct table access; the service key must stay server-side.
alter table public.users enable row level security;
alter table public.challans enable row level security;
alter table public.challan_counters enable row level security;

-- Some Supabase projects revoke automatic grants on newly created tables.
-- service_role bypasses RLS, but still needs explicit SQL table privileges.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.users, public.challans, public.challan_counters to service_role;
grant execute on function public.assign_challan_number() to service_role;
