create table if not exists public.nox_partnerships (
id uuid primary key default gen_random_uuid(), company text not null unique, email text not null default '', category text not null default '', discount integer not null default 0 check(discount between 0 and 100), stage text not null default 'Pending' check(stage in ('Pending','Contacted','Replied','Negotiating','Secured','Declined','Opted out')), last_outreach date, notes text not null default '', step integer not null default 0 check(step between 0 and 2), draft_subject text not null default '', draft_body text not null default '');
alter table public.nox_partnerships enable row level security;
revoke all on public.nox_partnerships from public,anon,authenticated;
grant select,insert,update on public.nox_partnerships to authenticated;
drop policy if exists partnerships_owner on public.nox_partnerships;
create policy partnerships_owner on public.nox_partnerships for all to authenticated using ((select public.nox_my_admin()->>'owner')='true') with check ((select public.nox_my_admin()->>'owner')='true');
