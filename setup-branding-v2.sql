begin;
create or replace function public.nox_save_branding(sid uuid,settings jsonb,enabled boolean) returns void language plpgsql security definer set search_path='' as $$ begin if not exists(select 1 from public.nox_owners where user_id=auth.uid()) then raise exception 'Owner required'; end if; if coalesce(settings->>'accent','') !~ '^#[0-9a-fA-F]{6}$' or coalesce(settings->>'background','') !~ '^#[0-9a-fA-F]{6}$' or length(coalesce(settings->>'logo',''))>410000 or (coalesce(settings->>'logo','')<>'' and settings->>'logo' !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$') then raise exception 'Invalid branding'; end if; update public.nox_schools set branding=settings,
  branding_enabled=enabled where id=sid; end $$;

create or replace function public.nox_create_school(school_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare sid uuid;
begin
if not exists(select 1 from public.nox_owners where user_id=auth.uid()) then raise exception 'Owner required'; end if;
if school_name is null or length(trim(school_name)) not between 1 and 120 then raise exception 'Invalid school name'; end if;
insert into public.nox_schools(name) values(trim(school_name)) returning id into sid;
return sid;
end $$;
revoke all on function public.nox_create_school(text), public.nox_save_branding(uuid,jsonb,boolean) from public,anon;
grant execute on function public.nox_create_school(text), public.nox_save_branding(uuid,jsonb,boolean) to authenticated;
commit;
