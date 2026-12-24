begin;
create table if not exists public.nox_scan_log (
 event_id uuid primary key, school_id uuid not null, student_uid uuid not null,
 patient text not null, outcome text not null check(outcome in ('patient','medication','matched')),
 barcode text not null, logged_at timestamptz not null default clock_timestamp()
);
create index if not exists nox_scan_lookup on public.nox_scan_log(school_id,logged_at,student_uid);
alter table public.nox_scan_log enable row level security;
revoke all on public.nox_scan_log from public,anon,authenticated;

create or replace function public.nox_log_scan(p_slug text, event_key uuid, pid text, result text, code text)
returns void language plpgsql security definer set search_path='' as $$
declare sid uuid; profile jsonb;
begin
 sid:=(to_jsonb(public.nox_login_brand(p_slug=>p_slug))->>'id')::uuid;
 profile:=to_jsonb(public.nox_clinical(p_slug=>p_slug));
 if auth.uid() is null or sid is null or not coalesce((profile->'patients') ? pid,false)
 or pid !~ '^[0-9]{1,6}$' then raise exception 'No assigned patient'; end if;
 if (result='patient' and (code !~ '^SIM-[0-9]{1,12}$' or code='SIM-'||(10024+pid::integer)::text))
 or (result='medication' and code !~ '^(SIM-MED-[A-Za-z0-9_-]{1,48}|[0-9]{4,32})$')
 then raise exception 'Invalid scan'; end if;
 insert into public.nox_scan_log(event_id,school_id,student_uid,patient,outcome,barcode)
 values(event_key,sid,auth.uid(),pid,result,case when code ~ '^SIM-[A-Za-z0-9_-]{1,52}$' then code else 'Barcode withheld' end)
 on conflict(event_id) do nothing;
end $$;

create or replace function public.nox_scan_report(sid uuid, since_time timestamptz, until_time timestamptz)
returns jsonb language plpgsql security definer set search_path='' as $$
declare staff jsonb; events jsonb;
begin
 staff:=to_jsonb(public.nox_my_admin());
 if auth.uid() is null or not coalesce((staff->>'owner')::boolean or
 ((staff->>'school_id')::uuid=sid and staff->>'role' in ('lead_instructor','instructor')),false)
 then raise exception 'Instructor access required'; end if;
 if since_time is null or until_time is null or until_time<=since_time or until_time-since_time>interval '32 days'
 then raise exception 'Invalid grading period'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('student',student_uid,'at',logged_at,'patient',patient,'kind',outcome,'code',barcode) order by logged_at,event_id),'[]'::jsonb)
 into events from public.nox_scan_log where school_id=sid and logged_at>=since_time and logged_at<until_time;
 return events;
end $$;
revoke all on function public.nox_log_scan(text,uuid,text,text,text),public.nox_scan_report(uuid,timestamptz,timestamptz) from public,anon;
grant execute on function public.nox_log_scan(text,uuid,text,text,text),public.nox_scan_report(uuid,timestamptz,timestamptz) to authenticated;
commit;
