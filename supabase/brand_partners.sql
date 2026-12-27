create table nox_learning.brand_workspace(
  singleton boolean primary key default true check(singleton),
  revision int not null default 0,
  records jsonb not null default '[]' check(jsonb_typeof(records)='array' and octet_length(records::text)<2000000)
);
alter table nox_learning.brand_workspace enable row level security;
revoke all on nox_learning.brand_workspace from public, anon, authenticated;
insert into nox_learning.brand_workspace default values;

create function public.nox_brand_workspace(expected int default null, changes jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare w nox_learning.brand_workspace%rowtype;
begin
  if not exists(select from public.nox_owners where user_id=auth.uid()) then
    raise insufficient_privilege;
  end if;
  if changes is null then
    select * into strict w from nox_learning.brand_workspace;
  else
    update nox_learning.brand_workspace set records=changes, revision=revision+1
    where revision=expected returning * into w;
    if not found then return '{"conflict":true}'; end if;
  end if;
  return to_jsonb(w) || jsonb_build_object('blocked',array(
    select email from nox_learning.mail_stop
    union select lower(trim(email)) from public.nox_marketing where stage='Opted out'
  ));
end $$;
revoke all on function public.nox_brand_workspace(int,jsonb) from public,anon;
grant execute on function public.nox_brand_workspace(int,jsonb) to authenticated;
