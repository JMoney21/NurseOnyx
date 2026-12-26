-- Run once in the same transaction. No changes to existing purchases or reviews.
begin;
create table nox_learning.access_hold(
 uid uuid primary key references auth.users(id) on delete cascade,
 since timestamptz not null default now()
);
create table nox_learning.order_service(
 payment text primary key references nox_learning.nclex_sales(payment) on delete cascade,
 stage text not null check(stage in ('New','Follow up','Resolved')),
 note text not null check(length(note)<=500),
 version integer not null default 1
);
revoke all on nox_learning.access_hold,nox_learning.order_service from public,anon,authenticated;

-- Enforce holds on course delivery and progress writes. Preserve reserved seats
-- so suspended users are not prompted to buy again.
do $migration$
declare f text:=pg_get_functiondef('public.nox_learn(jsonb)'::regprocedure);
begin
 if position('access_ok:=boss or (seat_ok and' in f)=0 or position('''seat'',seat_ok' in f)=0 or position('access_hold' in f)>0 then
  raise exception 'Inspect current access function before applying';
 end if;
 f:=replace(f,'access_ok:=boss or (seat_ok and','access_ok:=boss or (seat_ok and not exists(select 1 from nox_learning.access_hold where uid=u) and');
 execute replace(f,'''seat'',seat_ok','''seat'',seat_ok,''suspended'',exists(select 1 from nox_learning.access_hold where uid=u)');
end $migration$;

create function public.nox_owner_orders(cmd jsonb) returns jsonb
language plpgsql security definer set search_path='' set timezone='UTC' as $owner$
declare
 actor_id uuid:=auth.uid(); target uuid; op text:=cmd->>'op'; d date:=current_date;
 term date; prev date; paused boolean; page_no integer:=coalesce((cmd->>'page')::int,0);
 needle text:=lower(btrim(left(cmd->>'search',120))); result jsonb;
begin
 if actor_id is null or not exists(select from public.nox_owners where user_id=actor_id)
 or (public.nox_my_admin()->>'owner') is distinct from 'true' then
  raise exception 'Owner only' using errcode='42501';
 end if;
 if op='list' then
  if page_no not between 0 and 100000 then raise exception 'Invalid page';end if;
  with accounts as (
   select u.id, u.email, coalesce(nullif(u.raw_user_meta_data->>'nox_display',''),nullif(u.raw_user_meta_data->>'full_name',''),split_part(u.email,'@',1)) as name,
    u.created_at, i.until, h.uid is not null as paused,
    (select max(l.until) from nox_learning.seats s join public.nox_students st on st.id=s.student and st.school_id=s.sid
     join public.nox_schools sc on sc.id=s.sid and not sc.archived join nox_learning.licenses l on l.sid=s.sid where st.auth_user_id=u.id) as school,
    (select max(p.ends_at) from nox_learning.nclex_sales p where p.uid=u.id and not p.refunded and p.paid_at<=now()) as paid
   from auth.users u left join nox_learning.individual i on i.uid=u.id left join nox_learning.access_hold h on h.uid=u.id
   where u.deleted_at is null and not coalesce(u.is_anonymous,false) and not exists(select from public.nox_owners where user_id=u.id)
  ), rows as (
   select a.*,p.payment,p.paid_at,p.ends_at,p.refunded,coalesce(o.stage,'New') as stage,coalesce(o.note,'') as note,coalesce(o.version,0) as version
   from accounts a left join nox_learning.nclex_sales p on p.uid=a.id and cmd->>'view'='orders'
   left join nox_learning.order_service o on o.payment=p.payment
   where (cmd->>'view'='accounts' or p.payment is not null)
    and (coalesce(needle,'')='' or strpos(lower(concat_ws(' ',a.name,a.email,a.id,p.payment)),needle)>0)
    and case cmd->>'filter' when 'Paid' then not p.refunded when 'Refunded' then p.refunded
        when 'Follow up' then o.stage='Follow up' when 'Paused' then a.paused else true end
  )
  select jsonb_build_object('total',(select count(*) from rows),
    'approved',(select count(*) from nox_learning.reviews where status='Approved'),
    'orders',(select count(*) from nox_learning.nclex_sales),
    'buyers',(select count(distinct uid) from nox_learning.nclex_sales),
    'holds',(select count(*) from nox_learning.access_hold),
    'rows',coalesce((select jsonb_agg(x) from (select * from rows order by paid_at desc nulls last,created_at desc,id,payment limit 25 offset page_no*25) x),'[]'::jsonb)) into result;
  return result;
 end if;
 target:=(cmd->>'id')::uuid;
 if not exists(select from auth.users where id=target and deleted_at is null and not coalesce(is_anonymous,false))
 or exists(select from public.nox_owners where user_id=target) then raise exception 'Invalid customer';end if;
 perform pg_advisory_xact_lock(hashtextextended(target::text,0));
 select until into prev from nox_learning.individual where uid=target for update;
 paused:=exists(select from nox_learning.access_hold where uid=target);
 if op='service' then
   if not exists(select from nox_learning.nclex_sales where uid=target and payment=cmd->>'payment') then raise exception 'Invalid order';end if;
   if (cmd->>'version')::integer is distinct from coalesce((select version from nox_learning.order_service where payment=cmd->>'payment'),0) then raise exception 'Order changed. Refresh.';end if;
   insert into nox_learning.order_service as svc(payment,stage,note) values(cmd->>'payment',cmd->>'stage',cmd->>'note')
   on conflict(payment) do update set stage=excluded.stage,note=excluded.note,version=svc.version+1;
 elsif op in ('grant','remove','pause','resume') then
   if prev is distinct from (cmd->>'previous')::date or paused is distinct from (cmd->>'wasPaused')::boolean then raise exception 'Access changed. Refresh.';end if;
   if op='grant' then
    term:=(cmd->>'until')::date;
    if term is null or term<d or term>d+3653 then raise exception 'Invalid expiry';end if;
    insert into nox_learning.individual(uid,until) values(target,term) on conflict(uid) do update set until=excluded.until;
   elsif op='remove' then delete from nox_learning.individual where uid=target;
   elsif op='pause' then insert into nox_learning.access_hold(uid) values(target);
   else delete from nox_learning.access_hold where uid=target;
   end if;
 else raise exception 'Unknown action';end if;
 insert into nox_learning.audit(actor,action,at_time) values(actor_id,jsonb_build_object('op','owner_'||op,'id',target,'previous',prev,'until',term,'payment',cmd->>'payment','stage',cmd->>'stage'),now());
 return jsonb_build_object('ok',true);
end $owner$;
revoke all on function public.nox_owner_orders(jsonb) from public,anon;
grant execute on function public.nox_owner_orders(jsonb) to authenticated;
commit;
