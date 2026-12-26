-- Separate paid entitlements from school and owner-issued seats.
create table nox_learning.nclex_sales(
 payment text primary key check(payment ~ '^pi_[a-zA-Z0-9]+$'),
 uid uuid not null references auth.users(id) on delete cascade,
 paid_at timestamptz not null,
 ends_at timestamptz not null,
 refunded boolean not null,
 check(ends_at>paid_at)
);
create index nclex_active on nox_learning.nclex_sales(uid,ends_at) where not refunded;
revoke all on nox_learning.nclex_sales from public,anon,authenticated;
create function public.nox_store_ready() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.nox_products where id=1 and cents=4900 and published and category='Digital learning')
 and (select count(*) from nox_learning.reviews where status='Approved')=2000
 and exists(select from nox_learning.course where id=1 and length(bundle)>0)
$$;
revoke all on function public.nox_store_ready() from public;
grant execute on function public.nox_store_ready() to anon,authenticated;
create function public.nox_record_prep(p_payment text,p_uid uuid,p_time bigint,p_refunded boolean)
returns void language plpgsql security definer set search_path='' set timezone='UTC' as $$
begin
 insert into nox_learning.nclex_sales as s(payment,uid,paid_at,ends_at,refunded)
 values(p_payment,p_uid,to_timestamp(p_time),to_timestamp(p_time)+interval '12 months',p_refunded)
 on conflict(payment) do update set refunded=s.refunded or excluded.refunded
 where s.uid=excluded.uid and s.paid_at=excluded.paid_at;
 if not found then raise exception 'Inconsistent payment';end if;
end $$;
revoke all on function public.nox_record_prep(text,uuid,bigint,boolean) from public,anon,authenticated;
grant execute on function public.nox_record_prep(text,uuid,bigint,boolean) to service_role;
-- Preserve existing school, progress and review logic. Abort if its expected structure changed.
do $$
declare f text:=pg_get_functiondef('public.nox_learn(jsonb)'::regprocedure);
begin
 if position('seat_ok:=exists' in f)=0 or position('access_ok:=boss or (seat_ok and' in f)=0 or position('nclex_sales' in f)>0 then
  raise exception 'Review current access function before applying';
 end if;
 execute replace(f,'seat_ok:=exists','seat_ok:=exists(select 1 from nox_learning.nclex_sales sale where sale.uid=u and not sale.refunded and sale.paid_at<=now() and sale.ends_at>now()) or exists');
end $$;
