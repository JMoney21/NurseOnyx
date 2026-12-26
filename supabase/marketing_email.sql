begin;
create table nox_learning.mail_log(
 token uuid primary key default gen_random_uuid(), batch uuid not null,
 sent_at timestamptz not null default now(), email text not null, subject text not null,
 purpose text not null, status text not null default 'Pending', provider_id text,
 unique(batch,email)
);
create index mail_time on nox_learning.mail_log(sent_at desc);
create table nox_learning.mail_stop(email text primary key);
revoke all on nox_learning.mail_log,nox_learning.mail_stop from public,anon,authenticated;
create function public.nox_mail(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.nox_marketing%rowtype; addr text; t uuid; purpose text:=p->>'purpose'; batch_id uuid; op text:=p->>'op';
begin
 if op='stop' then
  select email into addr from nox_learning.mail_log ml where token=(p->>'token')::uuid and ml.purpose<>'test';
  if addr is not null then
   perform pg_advisory_xact_lock(hashtextextended('nox-mail-limit',2026));
   insert into nox_learning.mail_stop values(addr) on conflict do nothing;
   update public.nox_marketing set stage='Opted out',follow_up=null,revision=gen_random_uuid(),reminders=false,launch=false where lower(trim(email))=addr;
  end if;
  return '{"ok":true}';
 end if;
 if not exists(select from public.nox_owners where user_id=(p->>'actor')::uuid) then raise exception 'Owner only';end if;
 if op='history' then
  return jsonb_build_object('items',coalesce((select jsonb_agg(i) from (select email,subject,sent_at,status,ml.purpose from nox_learning.mail_log ml order by sent_at desc limit 40)i),'[]'::jsonb));
 elsif op='result' then
  if p->>'status' not in ('Accepted','Rejected','Unknown') then raise exception 'Bad status';end if;
  update nox_learning.mail_log set status=p->>'status',provider_id=p->>'provider' where token=(p->>'token')::uuid and status='Pending';
  if not found then raise exception 'Unknown attempt';end if;
  return '{"ok":true}';
 elsif op is distinct from 'claim' then raise exception 'Invalid operation';end if;
 batch_id:=(p->>'batch')::uuid;
 perform pg_advisory_xact_lock(hashtextextended('nox-mail-limit',2026));
 if purpose='test' then addr:='jamie@nurseonyx.com';
 else
  select * into r from public.nox_marketing where id=(p->>'id')::uuid and revision=(p->>'revision')::uuid;
  if not found or r.stage in ('Closed','Opted out') or (case purpose
   when 'study' then r.kind='challenge' and r.reminders
   when 'launch' then r.kind='challenge' and r.launch
   when 'demo' then r.kind='demo'
   when 'pilot' then r.kind='pilot'
   when 'ambassador' then r.kind='ambassador' else false end) is not true then return '{"blocked":true}'; end if;
  addr:=lower(trim(r.email));
  if exists(select from public.nox_marketing where lower(trim(email))=addr and stage='Opted out') or exists(select from nox_learning.mail_stop where email=addr) then return '{"blocked":true}';end if;
 end if;
 if exists(select from nox_learning.mail_log where batch=batch_id and email=addr) then return '{"duplicate":true}';end if;
 if (select count(*) from nox_learning.mail_log where sent_at>now()-interval '1 hour')>=100
 or (select count(*) from nox_learning.mail_log where batch=batch_id)>=25 then return '{"limited":true}';end if;
 insert into nox_learning.mail_log(batch,email,subject,purpose) values(batch_id,addr,p->>'subject',purpose) returning token into t;
 return jsonb_build_object('email',addr,'name',coalesce(r.name,'Jamie'),'token',t);
end $$;
revoke all on function public.nox_mail(jsonb) from public,anon,authenticated;
grant execute on function public.nox_mail(jsonb) to service_role;
commit;
