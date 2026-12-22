begin;
create table if not exists public.nox_school_patients (
 school_id uuid not null references public.nox_schools(id) on delete cascade,
 patient_id uuid not null default gen_random_uuid(),
 patient jsonb not null,
 primary key(school_id,patient_id)
);
alter table public.nox_school_patients enable row level security;
revoke all on public.nox_school_patients from public,anon,authenticated;
create or replace function public.nox_v3_access(sid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.nox_schools where id=sid) and (exists(select 1 from public.nox_owners where user_id=auth.uid()) or exists(select 1 from public.nox_memberships where user_id=auth.uid() and school_id=sid and role in ('instructor','lead_instructor')))
$$;
create or replace function public.nox_v3_workspace(sid uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.nox_v3_access(sid) then raise exception 'Access denied'; end if;
 return (select jsonb_build_object('id',s.id,'name',s.name,'branding',case when s.branding_enabled then s.branding else '{}'::jsonb end,'patients',coalesce((select jsonb_agg(jsonb_build_object('id',p.patient_id,'patient',p.patient)) from public.nox_school_patients p where p.school_id=sid),'[]'::jsonb)) from public.nox_schools s where s.id=sid);
end $$;
create or replace function public.nox_v3_add_patient(sid uuid, details jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare pid uuid;
begin
 if not public.nox_v3_access(sid) then raise exception 'Access denied'; end if;
 if jsonb_typeof(details) is distinct from 'object' or length(trim(coalesce(details->>'name',''))) not between 1 and 120 or octet_length(details::text)>20000 then raise exception 'Invalid patient'; end if;
 insert into public.nox_school_patients(school_id,patient) values(sid,details) returning patient_id into pid;
 return pid;
end $$;
revoke all on function public.nox_v3_access(uuid),public.nox_v3_workspace(uuid),public.nox_v3_add_patient(uuid,jsonb) from public,anon;
grant execute on function public.nox_v3_workspace(uuid),public.nox_v3_add_patient(uuid,jsonb) to authenticated;
commit;
