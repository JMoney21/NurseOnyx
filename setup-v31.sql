begin;
alter table public.nox_schools add column if not exists archived boolean not null default false;
create table if not exists public.nox_cohorts(id uuid primary key default gen_random_uuid(),school_id uuid not null references public.nox_schools(id),course text not null, name text not null, unique(school_id,course,name));
create table if not exists public.nox_students(id uuid primary key default gen_random_uuid(),cohort_id uuid not null references public.nox_cohorts(id),school_id uuid not null references public.nox_schools(id),first_name text not null,last_name text not null,username text not null,unique(school_id,username));
alter table public.nox_cohorts enable row level security;
alter table public.nox_students enable row level security;
revoke all on public.nox_cohorts,public.nox_students from anon,authenticated;
create or replace function public.nox_v31(sid uuid, action text, data jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare owner_ok boolean; cid uuid; prefix text; uname text; n integer; begin
owner_ok:=exists(select 1 from public.nox_owners where user_id=auth.uid());
if not public.nox_v3_access(sid) then raise exception 'Access denied'; end if;
if action in ('rename','archive','restore') then
 if not owner_ok then raise exception 'Owner required'; end if;
 if action='rename' then if length(trim(coalesce(data->>'name',''))) not between 1 and 120 then raise exception 'Invalid name'; end if; update public.nox_schools set name=trim(data->>'name') where id=sid;
 else update public.nox_schools set archived=(action='archive') where id=sid; end if;
elsif action<>'list' then
 if exists(select 1 from public.nox_schools where id=sid and archived) then raise exception 'School archived'; end if;
 if action='cohort' then
 if length(trim(coalesce(data->>'course',''))) not between 1 and 120 or length(trim(coalesce(data->>'name',''))) not between 1 and 120 then raise exception 'Course and cohort required'; end if;
 insert into public.nox_cohorts(school_id,course,name) values(sid,trim(data->>'course'),trim(data->>'name'));
 elsif action='student' then
 cid:=(data->>'cohort')::uuid;
 if not exists(select 1 from public.nox_cohorts where id=cid and school_id=sid) then raise exception 'Invalid cohort'; end if;
 if length(trim(coalesce(data->>'first',''))) not between 1 and 100 or length(trim(coalesce(data->>'last',''))) not between 1 and 100 then raise exception 'Names required'; end if;
 prefix:=lower(left(trim(data->>'first'),1)||left(trim(data->>'last'),1)); if prefix !~ '^[a-z]{2}$' then raise exception 'Initials must be A-Z'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(sid::text||prefix,0));
 for n in 1..999 loop uname:=prefix||lpad(n::text,3,'0'); exit when not exists(select 1 from public.nox_students where school_id=sid and username=uname); end loop;
 insert into public.nox_students(school_id,cohort_id,first_name,last_name,username) values(sid,cid,trim(data->>'first'),trim(data->>'last'),uname);
 else raise exception 'Unknown action'; end if;
end if;
return jsonb_build_object('archived',(select archived from public.nox_schools where id=sid),'cohorts',coalesce((select jsonb_agg(to_jsonb(c)) from public.nox_cohorts c where school_id=sid),'[]'::jsonb),'students',coalesce((select jsonb_agg(to_jsonb(s)) from public.nox_students s where school_id=sid),'[]'::jsonb)); end $$;
revoke all on function public.nox_v31(uuid,text,jsonb) from public,anon;
grant execute on function public.nox_v31(uuid,text,jsonb) to authenticated;
commit;
