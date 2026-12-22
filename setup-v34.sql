begin;
alter table public.nox_students add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null, add column if not exists assigned_patient text;
create or replace function public.nox_student_target(sid uuid, student uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.nox_v3_access(sid) or not exists(select 1 from public.nox_schools where id=sid and not archived) then raise exception 'Access denied'; end if;
 return (select to_jsonb(s) from public.nox_students s where s.id=student and s.school_id=sid);
end $$;
create or replace function public.nox_student_home(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('username',s.username,'name',s.first_name||' '||s.last_name,'school',sc.name,'course',c.course,'cohort',c.name,'patient',s.assigned_patient) from public.nox_students s join public.nox_schools sc on sc.id=s.school_id join public.nox_cohorts c on c.id=s.cohort_id and c.school_id=s.school_id where s.auth_user_id=auth.uid() and sc.slug=p_slug and not sc.archived
$$;
revoke all on function public.nox_student_target(uuid,uuid),public.nox_student_home(text) from public,anon;
grant execute on function public.nox_student_target(uuid,uuid),public.nox_student_home(text) to authenticated;
grant select,update on public.nox_students to service_role;
commit;
create or replace function public.nox_login_brand(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$ select jsonb_build_object('id',id,'name',name,'slug',slug,'branding',case when branding_enabled then branding else '{}'::jsonb end) from public.nox_schools where slug=p_slug and not archived $$;
