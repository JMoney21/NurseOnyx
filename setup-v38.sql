begin;
create or replace function public.nox_enroll_v38(sid uuid, details jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare cid uuid; prefix text; uname text; n integer; result uuid;
begin
if not public.nox_v3_access(sid) or not exists(select 1 from public.nox_schools where id=sid and not archived) then raise exception 'Access denied'; end if;
cid := (details->>'cohort')::uuid;
if not exists(select 1 from public.nox_cohorts where id=cid and school_id=sid) then raise exception 'Invalid cohort'; end if;
if length(trim(coalesce(details->>'first',''))) not between 1 and 100 or length(trim(coalesce(details->>'last',''))) not between 1 and 100 then raise exception 'Names required'; end if;
prefix := lower(left(trim(details->>'first'),1)||left(trim(details->>'last'),1));
if prefix !~ '^[a-z]{2}$' then raise exception 'Initials must be A-Z'; end if;
perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(sid::text||prefix,0));
for n in 1..999 loop
 uname := prefix||lpad(n::text,3,'0');
 if not exists(select 1 from public.nox_students where school_id=sid and username=uname) then
 insert into public.nox_students(school_id,cohort_id,first_name,last_name,username) values(sid,cid,trim(details->>'first'),trim(details->>'last'),uname) returning id into result;
 return result;
 end if;
end loop;
raise exception 'Username range exhausted';
end $$;
revoke all on function public.nox_enroll_v38(uuid,jsonb) from public,anon;
grant execute on function public.nox_enroll_v38(uuid,jsonb) to authenticated;
commit;
