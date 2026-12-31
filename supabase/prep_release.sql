-- Signed off as a bank. Preserve every individual review.
begin;
create or replace function nox_learning.bank_ready() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from nox_learning.course c join nox_learning.audit a
  on a.action->>'bundle'=encode(sha256(convert_to(c.bundle,'UTF8')),'hex')
  where c.id=1 and a.action->>'op'='release_reviewed_bank')
 and not exists(select from nox_learning.reviews where status='Revise')
$$;
revoke all on function nox_learning.bank_ready() from public,anon,authenticated;
do $$
declare
 d text:='fc544a3f8bd337cf46a31886b971bc6e498a66f5f509974b018e59292b1470b8';
 gate text:='(select count(*) from nox_learning.reviews where status=''Approved'')=2000';
 f text;
begin
 if not exists(select from nox_learning.course where id=1 and encode(sha256(convert_to(bundle,'UTF8')),'hex')=d)
 then raise exception 'Different course version'; end if;
 insert into nox_learning.audit(action)
 select jsonb_build_object('op','release_reviewed_bank','bundle',d,'basis','Owner confirmed review of 2000 questions and requested launch')
 where not exists(select from nox_learning.audit where action->>'op'='release_reviewed_bank' and action->>'bundle'=d);
 for f in select pg_get_functiondef(p) from unnest(array['public.nox_learn(jsonb)'::regprocedure,'public.nox_store_ready()'::regprocedure]) p loop
  if position('nox_learning.bank_ready()' in f)>0 then continue; end if;
  if position(gate in f)=0 then raise exception 'Unexpected gate'; end if;
  execute replace(f,gate,'nox_learning.bank_ready()');
 end loop;
 if not nox_learning.bank_ready() then raise exception 'Revision pending'; end if;
end $$;
do $$
declare f text:=pg_get_functiondef('public.nox_owner_orders(jsonb)'::regprocedure);
begin
 if position('''bank_ready''' in f)=0 then
  if position('''approved'',(select count(*)' in f)=0 then raise exception 'Check orders'; end if;
  execute replace(f,'''approved'',(select count(*)','''bank_ready'',nox_learning.bank_ready(),''approved'',(select count(*)');
 end if;
end $$;
commit;
