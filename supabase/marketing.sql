create table public.nox_marketing (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 kind text not null check(kind in ('challenge','pilot','demo','ambassador')),
 name text not null, email text not null, school text,
 source text not null default 'Direct', details text,
 reminders boolean not null default false, launch boolean not null default false,
 code uuid unique default gen_random_uuid(), referred_by uuid,
 stage text not null default 'New' check(stage in ('New','Requested','Review','Contacted','Demo booked','Pilot','Won','Closed','Opted out')),
 notes text not null default '' check(length(notes)<=3000), follow_up date,
 revision uuid not null default gen_random_uuid(), bucket text);
create unique index nox_join_once on public.nox_marketing(lower(email)) where kind='challenge';
create index nox_marketing_referrals on public.nox_marketing(referred_by);
create index nox_marketing_time on public.nox_marketing(created_at desc);
alter table public.nox_marketing enable row level security;
revoke all on public.nox_marketing from public,anon,authenticated;
grant select(id,created_at,kind,name,email,school,source,details,reminders,launch,referred_by,stage,notes,follow_up,revision),
update(stage,notes,follow_up,revision) on public.nox_marketing to authenticated;
create policy marketing_owner on public.nox_marketing for all to authenticated
 using ((select public.nox_my_admin()->>'owner')='true')
 with check ((select public.nox_my_admin()->>'owner')='true');
insert into public.nox_marketing(id,created_at,kind,name,email,school,stage)
 select id,created_at,'demo',name,email,school,'Requested' from public.demo_requests;
create function public.nox_capture(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare who text:=lower(trim(p->>'email')); k text:=p->>'kind'; ref uuid; token uuid; b text:=p->>'bucket';
begin
 if p->>'check' is not null then
  return jsonb_build_object('earned',exists(select from public.nox_marketing where referred_by=(p->>'check')::uuid));
 end if;
 if length(b) is distinct from 64 or coalesce(length(who),0) not between 3 and 254 then raise exception 'invalid';end if;
 perform pg_advisory_xact_lock(hashtextextended(b,0));
 if (select count(*) from public.nox_marketing where bucket=b and created_at>now()-interval '1 hour')>=20 then return '{"limited":true}'; end if;
 if k='challenge' then
  select code into ref from public.nox_marketing where kind='challenge' and code=(p->>'ref')::uuid and lower(email)<>who;
 elsif exists(select from public.nox_marketing where lower(email)=who and kind=k and details is not distinct from p->>'details' and created_at>now()-interval '10 minutes') then
  return '{"saved":true}';
 end if;
 insert into public.nox_marketing(kind,name,email,school,source,details,reminders,launch,referred_by,stage,bucket)
 values(k,p->>'name',who,p->>'school',case when ref is null then p->>'source' else 'Referral' end,p->>'details',
 k='challenge' and coalesce((p->>'reminders')::boolean,false),k='challenge' and coalesce((p->>'launch')::boolean,false),ref,
 case when k='challenge' then 'New' when k='ambassador' then 'Review' else 'Requested' end,b)
 on conflict do nothing returning code into token;
 return jsonb_build_object('saved',true,'code',case when k='challenge' then token end);
end $$;
revoke all on function public.nox_capture(jsonb) from public,anon,authenticated;
grant execute on function public.nox_capture(jsonb) to service_role;
