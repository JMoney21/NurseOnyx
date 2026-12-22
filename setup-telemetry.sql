-- Run once in Supabase SQL editor. One school per account for this pilot.
create table public.nox_schools(id uuid primary key default gen_random_uuid(), name text not null);
create table public.nox_memberships(user_id uuid primary key references auth.users(id) on delete cascade, school_id uuid not null references public.nox_schools(id), role text not null check(role in ('instructor','monitor')));
create table public.nox_telemetry(school_id uuid not null references public.nox_schools(id), patient_id text not null, vitals jsonb not null, ranges jsonb, revision bigint not null default 1, primary key(school_id,patient_id));
alter table public.nox_schools enable row level security;
alter table public.nox_memberships enable row level security;
alter table public.nox_telemetry enable row level security;
revoke all on public.nox_schools,public.nox_memberships,public.nox_telemetry from anon,authenticated;
grant select on public.nox_memberships,public.nox_telemetry to authenticated;
create policy own_membership on public.nox_memberships for select to authenticated using(user_id=auth.uid());
create policy school_read on public.nox_telemetry for select to authenticated using(exists(select 1 from public.nox_memberships m where m.user_id=auth.uid() and m.school_id=nox_telemetry.school_id));
create function public.nox_set_telemetry(p_patient text,p_vitals jsonb,p_ranges jsonb) returns void language plpgsql security definer set search_path='' as $$
declare sid uuid;
begin
select school_id into sid from public.nox_memberships where user_id=auth.uid() and role='instructor';
if sid is null then raise exception 'Instructor membership required'; end if;
if p_patient not in ('1','2','3','4','5') or jsonb_typeof(p_vitals) <> 'object' or octet_length(p_vitals::text)>10000 or coalesce(octet_length(p_ranges::text),0)>10000 then raise exception 'Invalid simulation data'; end if;
insert into public.nox_telemetry(school_id,patient_id,vitals,ranges) values(sid,p_patient,p_vitals,p_ranges) on conflict(school_id,patient_id) do update set vitals=excluded.vitals,ranges=excluded.ranges,revision=nox_telemetry.revision+1;
end; $$;
revoke all on function public.nox_set_telemetry(text,jsonb,jsonb) from public,anon;
grant execute on function public.nox_set_telemetry(text,jsonb,jsonb) to authenticated;
insert into public.nox_schools(name) values('NurseOnyx Pilot');
-- After creating two users in Authentication > Users, run separately with actual emails:
-- insert into public.nox_memberships(user_id,school_id,role) select u.id,s.id,'instructor' from auth.users u cross join public.nox_schools s where u.email='INSTRUCTOR_EMAIL' and s.name='NurseOnyx Pilot';
-- insert into public.nox_memberships(user_id,school_id,role) select u.id,s.id,'monitor' from auth.users u cross join public.nox_schools s where u.email='MONITOR_EMAIL' and s.name='NurseOnyx Pilot';
