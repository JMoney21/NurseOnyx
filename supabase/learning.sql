begin;
create schema if not exists nox_learning;
revoke all on schema nox_learning from public, anon, authenticated;
create table nox_learning.licenses(sid uuid primary key references public.nox_schools(id) on delete cascade,cap int not null check(cap between 0 and 10000),until date not null);
create table nox_learning.seats(student uuid primary key references public.nox_students(id) on delete cascade,sid uuid not null references nox_learning.licenses(sid) on delete cascade);
create table nox_learning.progress(uid uuid primary key references auth.users(id) on delete cascade, rev bigint not null default 0,doc jsonb);
create table nox_learning.individual(uid uuid primary key references auth.users(id) on delete cascade,until date not null);
create table nox_learning.reviews(n int primary key check(n between 1 and 2000),status text not null check(status in ('Approved','Revise')),note text not null check(length(trim(note)) between 8 and 1200),reviewer uuid not null,at_time timestamptz not null default now());
create table nox_learning.course(id int primary key check(id=1),bundle text not null);
create table nox_learning.audit(actor uuid,action jsonb,at_time timestamptz default now());
revoke all on all tables in schema nox_learning from public,anon,authenticated;
create function public.nox_learn(cmd jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); staff jsonb:=public.nox_my_admin(); op text:=cmd->>'op';
 boss boolean:=coalesce((staff->>'owner')::boolean,false);
 my_sid uuid:=(staff->>'school_id')::uuid; admin boolean:=boss or coalesce(staff->>'role' in ('lead_instructor','instructor'),false);
 school uuid; lic nox_learning.licenses%rowtype; prog nox_learning.progress%rowtype;
 access_ok boolean; seat_ok boolean; roster jsonb:='[]'; reviews jsonb:='{}'; d date:=(now() at time zone 'UTC')::date;
begin
 if u is null then raise exception 'Sign in first'; end if;
 if op in ('terms','seat') then
  school:=(cmd->>'sid')::uuid;
  if not (boss or (admin and my_sid is not distinct from school)) or not exists(select 1 from public.nox_schools where id=school and not archived) then raise exception 'School access denied'; end if;
  perform pg_advisory_xact_lock(hashtextextended(school::text,0));
  if op='terms' then
   if not boss then raise exception 'Owner required'; end if;
   if (cmd->>'cap')::int<(select count(*) from nox_learning.seats z where z.sid=school) then raise exception 'Release extra seats first'; end if;
   insert into nox_learning.licenses values(school,(cmd->>'cap')::int,(cmd->>'until')::date) on conflict on constraint licenses_pkey do update set cap=excluded.cap,until=excluded.until;
  elsif (cmd->>'active')::boolean then
   select * into lic from nox_learning.licenses l where l.sid=school;
   if lic.until is null or lic.until<d or lic.cap<=(select count(*) from nox_learning.seats s where s.sid=school) then raise exception 'License expired or full'; end if;
   insert into nox_learning.seats select id,school from public.nox_students where school_id=school and id=(cmd->>'id')::uuid;
   if not found then raise exception 'Invalid student'; end if;
  else delete from nox_learning.seats s where s.sid=school and student=(cmd->>'id')::uuid; end if;
 elsif op='review' then
  if not boss then raise exception 'Owner required'; end if;
  insert into nox_learning.reviews values((cmd->>'id')::int,cmd->>'status',cmd->>'note',u,now())
  on conflict(n) do update set status=excluded.status,note=excluded.note,reviewer=u,at_time=now();
 elsif op='individual' then
  if not boss then raise exception 'Owner required'; end if;
  insert into nox_learning.individual values((cmd->>'id')::uuid,(cmd->>'until')::date) on conflict(uid) do update set until=excluded.until;
 elsif op is null or op not in ('read','save','open') then raise exception 'Unknown action'; end if;
 if op not in ('read','save','open') then insert into nox_learning.audit values(u,cmd,now()); end if;
 seat_ok:=exists(select 1 from nox_learning.seats a join public.nox_students b on b.id=a.student and b.school_id=a.sid join public.nox_schools c on c.id=a.sid and not c.archived join nox_learning.licenses l on l.sid=a.sid and l.until>=d where b.auth_user_id=u) or exists(select 1 from nox_learning.individual where uid=u and until>=d);
 access_ok:=boss or (seat_ok and (select count(*) from nox_learning.reviews where status='Approved')=2000);
 if op='save' then
  if not access_ok or jsonb_typeof(cmd->'state') is distinct from 'object' or octet_length((cmd->'state')::text)>1000000 then raise exception 'Invalid progress or inactive access'; end if;
  insert into nox_learning.progress(uid) values(u) on conflict do nothing;
  update nox_learning.progress set doc=cmd->'state',rev=rev+1 where uid=u and rev=(cmd->>'rev')::bigint returning * into prog;
  if not found then raise exception 'Progress changed in another session.'; end if;
  return jsonb_build_object('rev',prog.rev);
 end if;
 if admin then
  select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'cap',coalesce(l.cap,0),'until',l.until,'roster',
  (select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'name',b.username,'active',a.student is not null) order by b.username),'[]') from public.nox_students b left join nox_learning.seats a on a.student=b.id and a.sid=s.id where b.school_id=s.id)) order by s.name),'[]')
  into roster from public.nox_schools s left join nox_learning.licenses l on l.sid=s.id where not s.archived and (boss or s.id=my_sid);
 end if;
 if boss then select coalesce(jsonb_object_agg(n,jsonb_build_object('note',note,'status',status)),'{}') into reviews from nox_learning.reviews;end if;
 select * into prog from nox_learning.progress where uid=u;
 return jsonb_build_object('bundle',case when op='open' and access_ok then (select bundle from nox_learning.course where id=1) end,'id',u,'access',access_ok,'seat',seat_ok,'owner',boss,'admin',admin,'rev',coalesce(prog.rev,0),'state',prog.doc,'ops',jsonb_build_object('reviews',reviews,'schools',roster));
end $$;
revoke all on function public.nox_learn(jsonb) from public,anon;
grant execute on function public.nox_learn(jsonb) to authenticated;
commit;
