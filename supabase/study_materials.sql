begin;
create table if not exists nox_learning.study_materials(part text primary key, body jsonb not null);
revoke all on nox_learning.study_materials from public,anon,authenticated;
alter table nox_learning.study_materials enable row level security;
create or replace function public.nox_study_materials() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_object_agg(part,body) from nox_learning.study_materials
 where exists(select from public.nox_owners where user_id=auth.uid())
$$;
revoke all on function public.nox_study_materials() from public,anon;
grant execute on function public.nox_study_materials() to authenticated;
commit;
