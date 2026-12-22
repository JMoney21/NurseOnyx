begin;
alter table public.nox_students add column if not exists assigned_patients text[] not null default '{}';
update public.nox_students set assigned_patients=array[assigned_patient] where assigned_patient in ('1','2','3','4','5') and cardinality(assigned_patients)=0;
create or replace function public.nox_student_home(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('username',s.username,'name',s.first_name||' '||s.last_name,'school',sc.name,'course',c.course,'cohort',c.name,'patient',s.assigned_patient,'patients',s.assigned_patients) from public.nox_students s join public.nox_schools sc on sc.id=s.school_id join public.nox_cohorts c on c.id=s.cohort_id and c.school_id=s.school_id where s.auth_user_id=auth.uid() and sc.slug=p_slug and not sc.archived
$$;
revoke all on function public.nox_student_home(text) from public,anon;
grant execute on function public.nox_student_home(text) to authenticated;
commit;
