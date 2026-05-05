create extension if not exists "pgcrypto";

create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  ports text not null,
  ctp_status text not null,
  created_at timestamp with time zone not null default now()
);

alter table public.scans enable row level security;

drop policy if exists "Allow read scans" on public.scans;
create policy "Allow read scans"
on public.scans
for select
using (true);

drop policy if exists "Allow insert scans" on public.scans;
create policy "Allow insert scans"
on public.scans
for insert
with check (true);
