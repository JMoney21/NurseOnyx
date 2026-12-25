-- Timed patient orders. Keep an independent chart and audit trail for every assigned learner.
create table public.nox_scenario_sessions (
 id uuid primary key default gen_random_uuid(), school_id uuid not null,
 pid int not null check (pid between 1 and 5), started_by uuid not null,
 start_ms bigint not null, end_ms bigint not null
);
create index nox_scenario_school on public.nox_scenario_sessions(school_id,pid,end_ms desc);
create table public.nox_scenario_records (
 session_id uuid references public.nox_scenario_sessions(id), student_id uuid not null,
 student text not null, chart jsonb, events jsonb not null default '[]', rev int not null default 0,
 primary key(session_id,student_id)
);
alter table public.nox_scenario_sessions enable row level security;
alter table public.nox_scenario_records enable row level security;
revoke all on public.nox_scenario_sessions, public.nox_scenario_records from public,anon,authenticated;

create function public.nox_scenario_faculty(sid uuid, patient int, op text, target uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare staff jsonb:=to_jsonb(public.nox_my_admin()); t bigint;
 r public.nox_scenario_sessions%rowtype; rows_out jsonb;
begin
 if auth.uid() is null or sid is null or not coalesce((staff->>'owner')::boolean or
 ((staff->>'school_id')::uuid=sid and staff->>'role' in ('lead_instructor','instructor')),false)
 then raise exception 'Instructor access required'; end if;
 if op='reports' then
   t:=floor(extract(epoch from clock_timestamp())*1000);
   return (select coalesce(jsonb_agg(doc order by started desc),'[]') from (
     select s.start_ms started,jsonb_build_object('id',s.id::text||a.student_id::text,'pid',s.pid,'start',s.start_ms,
      'end',case when t>=s.end_ms then s.end_ms end,'now',t,'student',a.student,'events',a.events) doc
     from public.nox_scenario_sessions s join public.nox_scenario_records a on a.session_id=s.id
     where s.school_id=sid order by s.start_ms desc,a.student limit 500) z);
 end if;
 if not coalesce(patient between 1 and 5 and op in ('read','start','end'),false) then raise exception 'Invalid request'; end if;
 perform pg_advisory_xact_lock(hashtextextended(sid::text,patient));
 t:=floor(extract(epoch from clock_timestamp())*1000);
 select * into r from public.nox_scenario_sessions where school_id=sid and pid=patient order by start_ms desc limit 1;
 if op='start' and (r.id is null or t>=r.end_ms) then
   insert into public.nox_scenario_sessions(school_id,pid,started_by,start_ms,end_ms)
   values(sid,patient,auth.uid(),t,t+1800000) returning * into r;
   insert into public.nox_scenario_records(session_id,student_id,student)
    select r.id,id,concat_ws(' ',first_name,last_name,'('||username||')') from public.nox_students
    where school_id=sid and patient::text=any(assigned_patients);
   if not found then raise exception 'Assign this patient to a student first'; end if;
 elsif op='end' and r.id=target and t<r.end_ms then
   update public.nox_scenario_sessions set end_ms=t where id=target returning * into r;
 end if;
 if r.id is null then return null; end if;
 select jsonb_agg(jsonb_build_object('student',student,'events',events) order by student)
 into rows_out from public.nox_scenario_records where session_id=r.id;
 return jsonb_build_object('id',r.id,'pid',patient,'start',r.start_ms,'now',t,'end',case when t>=r.end_ms then r.end_ms end,'learners',rows_out);
end $$;

create function public.nox_scenario_chart(p_slug text, cmd jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 st public.nox_students%rowtype; r public.nox_scenario_sessions%rowtype;
 a public.nox_scenario_records%rowtype; t bigint; e jsonb; k text; act text; d jsonb; mins int;
 ch jsonb:=cmd->'chart'; audit jsonb; seen text[]; expected text; row_id text; med jsonb; ord jsonb;
begin
 select x.* into st from public.nox_students x join public.nox_schools b on b.id=x.school_id
 where x.auth_user_id=auth.uid() and b.slug=p_slug and not b.archived;
 if st.id is null then raise exception 'Student access required'; end if;
 if cmd->>'op'='save' then
  select * into r from public.nox_scenario_sessions where id=(cmd->>'run')::uuid and school_id=st.school_id
   and pid::text=any(st.assigned_patients) for share;
  select * into a from public.nox_scenario_records where session_id=r.id and student_id=st.id for update;
  t:=floor(extract(epoch from clock_timestamp())*1000);
  if a.student_id is null or t>=r.end_ms or (cmd->>'rev')::int is distinct from a.rev
   then raise exception 'Scenario ended or changed. Refresh the chart.'; end if;
  if ch is not null and (jsonb_typeof(ch) is distinct from 'object' or ch->>'id' is distinct from r.pid::text
   or octet_length(ch::text)>1000000 or jsonb_typeof(ch->'orders') is distinct from 'array' or jsonb_typeof(ch->'meds') is distinct from 'array')
   then raise exception 'Invalid chart'; end if;
  audit:=a.events;
  if jsonb_array_length(cmd->'events')>24 or jsonb_array_length(audit)>500 then raise exception 'Invalid event count'; end if;
  for e in select value from jsonb_array_elements(cmd->'events') loop
    k:=e->>'key'; act:=e->>'kind'; d:=e->'data';
    mins:=case k when 'baseline' then 0 when 'first' then 0 when 'lab' then 4 when 'ortho' then 9 when 'focus' then 15 when 'second' then 19 when 'sbar' then 24 end;
    if mins is null or t<r.start_ms+mins*60000 or jsonb_typeof(d) is distinct from 'object' or length(d::text)>16000
    or exists(select from jsonb_each(d) where jsonb_typeof(value)<>'string') then raise exception 'Invalid event'; end if;
    select coalesce(array_agg(x->>'kind'),'{}') into seen from jsonb_array_elements(audit) x where x->>'key'=k;
    row_id:=r.id::text||k;
    select x into ord from jsonb_array_elements(ch->'orders') x where x->>'id'=row_id limit 1;
    select x into med from jsonb_array_elements(ch->'meds') x where x->>'orderId'=row_id limit 1;
    expected:='SIM-MED-'||(r.pid*100+case when k='first' then 1 else 2 end)::text;
    if not coalesce(case
      when act in ('wrongPatient','wrongMed') then length(d->>'code') between 1 and 80
      when act='ack' then not ('ack'=any(seen)) and ord->>'ack'='true'
      when seen && array['sent','hold','done'] then false
      when act='scan' then 'ack'=any(seen) and k in ('first','second') and d->>'code'=expected
      when act='hold' then k in ('first','second') and med->>'status' in ('Held','Refused','Missed')
      when act='done' and k in ('first','second') then 'scan'=any(seen) and med->>'status'='Given' and med->>'barcode'=expected
      when act='done' and k='sbar' then d ?& array['Situation','Background','Assessment','Recommendation'] and ch->'entries'->0->>'type'='SBAR' and ch->'entries'->0->'data'=d and not exists(select from jsonb_each_text(d) where trim(value)='')
      when act='done' then k in ('baseline','focus','ortho') and jsonb_array_length(ch->'flows')>coalesce(jsonb_array_length(a.chart->'flows'),0)
      when k<>'lab' or not ('ack'=any(seen)) or act=any(seen) then false
      when act='wrist' then ord->>'verified'='SIM-'||(10024+r.pid)::text
      when act='collected' then 'wrist'=any(seen) and ord ? 'collected'
      when act='sent' then 'collected'=any(seen) and ord ? 'sent'
      else false end,false) then raise exception 'Invalid chart action'; end if;
    audit:=audit||jsonb_build_array(jsonb_build_object('key',k,'kind',act,'at',t,'data',d));
  end loop;
  update public.nox_scenario_records set events=audit,chart=coalesce(ch,chart),rev=rev+1 where session_id=r.id and student_id=st.id;
 elsif cmd->>'op' is distinct from 'read' then raise exception 'Invalid operation'; end if;
 t:=floor(extract(epoch from clock_timestamp())*1000);
 return (select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'pid',s.pid,'start',s.start_ms,'now',t,'events',b.events,'chart',b.chart,'rev',b.rev)),'[]')
  from public.nox_scenario_sessions s join public.nox_scenario_records b on b.session_id=s.id
  where s.school_id=st.school_id and b.student_id=st.id and s.pid::text=any(st.assigned_patients) and t<s.end_ms);
end $$;
revoke all on function public.nox_scenario_chart(text,jsonb),public.nox_scenario_faculty(uuid,int,text,uuid) from public,anon;
grant execute on function public.nox_scenario_chart(text,jsonb),public.nox_scenario_faculty(uuid,int,text,uuid) to authenticated;
