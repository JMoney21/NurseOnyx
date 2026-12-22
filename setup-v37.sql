begin;
alter table public.nox_telemetry add column if not exists condition jsonb not null default '{}';
create or replace function public.nox_sim_read(sid uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
if not exists(select 1 from public.nox_schools sc where sc.id=sid and not sc.archived and (public.nox_v3_access(sid) or exists(select 1 from public.nox_memberships m where m.user_id=auth.uid() and m.school_id=sid and m.role='monitor') or exists(select 1 from public.nox_students s where s.auth_user_id=auth.uid() and s.school_id=sid))) then raise exception 'Access denied'; end if;
return (select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from public.nox_telemetry t join public.nox_schools sc on sc.id=t.school_id where t.school_id=sid and not sc.archived and (public.nox_v3_access(sid) or exists(select 1 from public.nox_memberships m where m.user_id=auth.uid() and m.school_id=sid and m.role='monitor') or exists(select 1 from public.nox_students s where s.auth_user_id=auth.uid() and s.school_id=sid and t.patient_id=any(s.assigned_patients)))); end $$;
create or replace function public.nox_sim_write(sid uuid,pid text,patch jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
if not public.nox_v3_access(sid) or not exists(select 1 from public.nox_schools where id=sid and not archived) then raise exception 'Access denied'; end if;
if pid not in ('1','2','3','4','5') or jsonb_typeof(patch) is distinct from 'object' or octet_length(patch::text)>100000 then raise exception 'Invalid simulation'; end if;
insert into public.nox_telemetry(school_id,patient_id,vitals,ranges,condition) values(sid,pid,coalesce(patch->'vitals','{}'),patch->'ranges',patch-'vitals'-'ranges') on conflict(school_id,patient_id) do update set vitals=coalesce(patch->'vitals',nox_telemetry.vitals),ranges=case when patch ? 'ranges' then patch->'ranges' else nox_telemetry.ranges end,condition=nox_telemetry.condition||(patch-'vitals'-'ranges'),revision=nox_telemetry.revision+1;
end $$;
create or replace function public.nox_sim_school(p_slug text) returns uuid language sql stable security definer set search_path='' as $$ select sc.id from public.nox_schools sc where not sc.archived and (sc.slug=p_slug or (p_slug='' and exists(select 1 from public.nox_memberships m where m.user_id=auth.uid() and m.school_id=sc.id))) and (public.nox_v3_access(sc.id) or exists(select 1 from public.nox_memberships m where m.user_id=auth.uid() and m.school_id=sc.id) or exists(select 1 from public.nox_students s where s.auth_user_id=auth.uid() and s.school_id=sc.id)) $$;
revoke all on function public.nox_sim_read(uuid),public.nox_sim_write(uuid,text,jsonb),public.nox_sim_school(text) from public,anon;
grant execute on function public.nox_sim_read(uuid),public.nox_sim_write(uuid,text,jsonb),public.nox_sim_school(text) to authenticated;
commit;
