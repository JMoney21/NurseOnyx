begin;
create table if not exists public.nox_student_charts (
 student_id uuid not null references public.nox_students(id) on delete cascade,
 patient_id text not null check(patient_id in ('1','2','3','4','5')),
 chart jsonb not null, primary key(student_id,patient_id)
);
alter table public.nox_student_charts enable row level security;
revoke all on public.nox_student_charts from public,anon,authenticated;
create or replace function public.nox_clinical(p_slug text,p_patient text default null,p_chart jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare st public.nox_students%rowtype;
begin
 select s.* into st from public.nox_students s join public.nox_schools sc on sc.id=s.school_id where s.auth_user_id=auth.uid() and sc.slug=p_slug and not sc.archived;
 if st.id is null then raise exception 'Access denied'; end if;
 if p_patient is not null then
  if not coalesce(p_patient=any(st.assigned_patients),false) or p_patient not in ('1','2','3','4','5') or jsonb_typeof(p_chart) is distinct from 'object' or octet_length(p_chart::text)>1000000 or p_chart->>'id' is distinct from p_patient then raise exception 'Invalid chart or assignment'; end if;
  insert into public.nox_student_charts values(st.id,p_patient,p_chart) on conflict(student_id,patient_id) do update set chart=excluded.chart;
 end if;
 return jsonb_build_object('name',st.first_name||' '||st.last_name,'username',st.username,'patients',st.assigned_patients,'charts',coalesce((select jsonb_agg(chart) from public.nox_student_charts where student_id=st.id and patient_id=any(st.assigned_patients)),'[]'::jsonb));
end $$;
revoke all on function public.nox_clinical(text,text,jsonb) from public,anon;
grant execute on function public.nox_clinical(text,text,jsonb) to authenticated;
commit;
