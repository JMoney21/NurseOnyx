begin;
alter table public.nox_schools add column if not exists slug text;
update public.nox_schools set slug=case when lower(name)='nurseonyx pilot' then 'pilot' else trim(both '-' from regexp_replace(lower(name),'[^a-z0-9]+','-','g')) end where slug is null;
create unique index if not exists nox_school_slug_unique on public.nox_schools(slug);
create or replace function public.nox_login_brand(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('name',name,'slug',slug,'branding',case when branding_enabled then branding else '{}'::jsonb end) from public.nox_schools where slug=p_slug and not archived
$$;
create or replace function public.nox_instructor_access(p_slug text) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.nox_memberships m join public.nox_schools s on s.id=m.school_id where m.user_id=auth.uid() and m.role in ('instructor','lead_instructor') and not s.archived and (p_slug='' or s.slug=p_slug)) or (p_slug='' and exists(select 1 from public.nox_owners where user_id=auth.uid()))
$$;
revoke all on function public.nox_login_brand(text),public.nox_instructor_access(text) from public,anon,authenticated;
grant execute on function public.nox_login_brand(text) to anon,authenticated;
grant execute on function public.nox_instructor_access(text) to authenticated;
commit;
