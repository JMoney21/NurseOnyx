begin;
create or replace function public.nox_save_logo(sid uuid, logo_data text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.nox_owners where user_id=auth.uid()) then raise exception 'Owner required'; end if;
 if logo_data is null or length(logo_data)>410000 or logo_data !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$' then raise exception 'Invalid logo'; end if;
 update public.nox_schools set branding=jsonb_set(coalesce(branding,'{}'::jsonb),'{logo}',to_jsonb(logo_data),true) where id=sid;
 if not found then raise exception 'School not found'; end if;
end $$;
revoke all on function public.nox_save_logo(uuid,text) from public,anon;
grant execute on function public.nox_save_logo(uuid,text) to authenticated;
commit;
