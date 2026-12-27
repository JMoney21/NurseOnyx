create table nox_learning.school_workspace(
  singleton boolean primary key default true check(singleton),
  revision int not null default 0,
  records jsonb not null default '[]' check(jsonb_typeof(records)='array' and octet_length(records::text)<2000000)
);
alter table nox_learning.school_workspace enable row level security;
revoke all on nox_learning.school_workspace from public, anon, authenticated;
insert into nox_learning.school_workspace default values;

create function public.nox_school_workspace(expected int default null, changes jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare w nox_learning.school_workspace%rowtype;
begin
  if not exists(select from public.nox_owners where user_id=auth.uid()) then
    raise insufficient_privilege;
  end if;
  if changes is null then
    select * into strict w from nox_learning.school_workspace;
  else
    update nox_learning.school_workspace set records=changes, revision=revision+1
    where revision=expected returning * into w;
    if not found then return '{"conflict":true}'; end if;
  end if;
  return to_jsonb(w) || jsonb_build_object('blocked',array(
    select email from nox_learning.mail_stop
    union select lower(trim(email)) from public.nox_marketing where stage='Opted out'
  ));
end $$;
revoke all on function public.nox_school_workspace(int,jsonb) from public,anon;
grant execute on function public.nox_school_workspace(int,jsonb) to authenticated;

-- Server-only authorization for individual campaign messages.
create function public.nox_prospect_claim(p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  kind text:=p->>'purpose'; step int:=(p->>'step')::int; rows_json jsonb; r jsonb;
  addr text; fresh_token uuid; batch_id uuid:=(p->>'batch')::uuid; label text;
begin
  if not exists(select from public.nox_owners where user_id=(p->>'actor')::uuid) then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(hashtextextended('nox-mail-limit',2026));
  if kind='school' then
    select records into rows_json from nox_learning.school_workspace where revision=(p->>'revision')::int for update;
  elsif kind='partner' then
    select records into rows_json from nox_learning.brand_workspace where revision=(p->>'revision')::int for update;
  else raise invalid_parameter_value; end if;
  select item into r from jsonb_array_elements(rows_json) item where item->>'id'=p->>'id';
  addr:=lower(trim(r->>'email'));
  if (addr<>'' and addr=p->>'to' and r->>'consent'='Opted in' and r->>'permissionEmail'=addr
    and length(trim(r->>'permissionSource'))>=4
    and (r->>'permissionDate')::date <= (now() at time zone 'America/New_York')::date
    and r->>'stage' in ('Prospect','In outreach')
    and step between 0 and (case when kind='school' then 1 else 2 end)
    and jsonb_array_length(r->'history')=step
    and (step=0 or (lower(r->'history'->-1->>'recipient')=addr and nullif(r->>'due','')::date <= (now() at time zone 'America/New_York')::date))
  ) is not true then return '{"blocked":true}'; end if;
  if exists(select from nox_learning.mail_stop where email=addr)
   or exists(select from public.nox_marketing where lower(trim(email))=addr and stage='Opted out')
   or exists(select from (select records from nox_learning.school_workspace union all select records from nox_learning.brand_workspace) w,
     lateral jsonb_array_elements(w.records) x where lower(trim(x->>'email'))=addr and x->>'stage'='Do not contact')
  then return '{"blocked":true}';end if;
  label:=kind||'-'||step;
  if exists(select from nox_learning.mail_log where email=addr and (batch=batch_id or (purpose=label and status<>'Rejected'))) then return '{"duplicate":true}';end if;
  if (select count(*) from nox_learning.mail_log where sent_at>now()-interval '1 hour')>=100 then return '{"limited":true}'; end if;
  insert into nox_learning.mail_log(batch,email,subject,purpose) values(batch_id,addr,p->>'subject',label) returning token into fresh_token;
  return jsonb_build_object('token',fresh_token,'email',addr,'name',r->>'name');
end $$;
revoke all on function public.nox_prospect_claim(jsonb) from public,anon,authenticated;
grant execute on function public.nox_prospect_claim(jsonb) to service_role;
