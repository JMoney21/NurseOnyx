begin;
create table if not exists public.demo_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  school text not null,
  email text not null
);
alter table public.demo_requests enable row level security;
revoke all on public.demo_requests from public, anon, authenticated;
grant insert on public.demo_requests to service_role;
commit;
