-- Forward-only role enforcement. No new tenancy model or provider credentials.
create function private.has_role(ws uuid,allowed text[]) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.workspace_members where workspace_id=ws and user_id=auth.uid() and role=any(allowed))
$$;
revoke all on function private.has_role(uuid,text[]) from public,anon;
grant execute on function private.has_role(uuid,text[]) to authenticated;
drop policy ws_update on public.workspaces;
create policy ws_update on public.workspaces for update to authenticated using(private.has_role(id,array['owner','manager'])) with check(private.has_role(id,array['owner','manager']));
drop policy props_insert on public.properties;
drop policy props_update on public.properties;
create policy props_insert on public.properties for insert to authenticated with check(private.has_role(workspace_id,array['owner','manager']));
create policy props_update on public.properties for update to authenticated using(private.has_role(workspace_id,array['owner','manager'])) with check(private.has_role(workspace_id,array['owner','manager']));
-- Assignment changes must be atomic through form_save, not direct pointer writes.
revoke update(form_id) on public.properties from authenticated;
drop policy bookings_insert on public.bookings;
drop policy bookings_update on public.bookings;
drop policy bookings_delete on public.bookings;
create policy bookings_insert on public.bookings for insert to authenticated with check(private.has_role(workspace_id,array['owner','manager','frontdesk']));
create policy bookings_update on public.bookings for update to authenticated using(private.has_role(workspace_id,array['owner','manager','frontdesk'])) with check(private.has_role(workspace_id,array['owner','manager','frontdesk']));
create policy bookings_delete on public.bookings for delete to authenticated using(private.has_role(workspace_id,array['owner','manager']));
drop policy tpl_all on public.message_templates;
create policy tpl_read on public.message_templates for select to authenticated using(private.is_member(workspace_id));
create policy tpl_write on public.message_templates for all to authenticated using(private.has_role(workspace_id,array['owner','manager'])) with check(private.has_role(workspace_id,array['owner','manager']));
drop policy rules_all on public.notification_rules;
create policy rules_read on public.notification_rules for select to authenticated using(private.is_member(workspace_id));
create policy rules_write on public.notification_rules for all to authenticated using(private.has_role(workspace_id,array['owner','manager'])) with check(private.has_role(workspace_id,array['owner','manager']));
drop policy exp_insert on public.export_log;
create policy exp_insert on public.export_log for insert to authenticated with check(private.has_role(workspace_id,array['owner','manager','frontdesk']) and user_id=auth.uid());
-- Membership removal also removes access to retained preferences.
drop policy prefs_select on public.user_preferences;
drop policy prefs_update on public.user_preferences;
drop policy prefs_delete on public.user_preferences;
create policy prefs_select on public.user_preferences for select to authenticated using(user_id=auth.uid() and private.is_member(workspace_id));
create policy prefs_update on public.user_preferences for update to authenticated using(user_id=auth.uid() and private.is_member(workspace_id)) with check(user_id=auth.uid() and private.is_member(workspace_id));
create policy prefs_delete on public.user_preferences for delete to authenticated using(user_id=auth.uid() and private.is_member(workspace_id));

alter function public.booking_action(uuid,text,jsonb) rename to booking_action_legacy;
revoke all on function public.booking_action_legacy(uuid,text,jsonb) from public,anon,authenticated;
create function public.booking_action(p_booking uuid,p_action text,p_args jsonb default '{}') returns public.bookings
language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin
 select * into b from public.bookings where id=p_booking;
 if not found or not private.has_role(b.workspace_id,array['owner','manager','frontdesk']) then raise exception 'booking_not_found' using errcode='42501';end if;
 return public.booking_action_legacy(p_booking,p_action,p_args);
end $$;
revoke all on function public.booking_action(uuid,text,jsonb) from public,anon;
grant execute on function public.booking_action(uuid,text,jsonb) to authenticated;
create function public.checkin_revoke(p_booking uuid) returns void
language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin
 select * into b from public.bookings where id=p_booking for update;
 if not found or not private.has_role(b.workspace_id,array['owner','manager']) then raise exception 'booking_not_found' using errcode='42501';end if;
 update public.bookings set guest_access_revoked_at=now() where id=b.id;
 perform private.log_event(b.id,b.workspace_id,'Guest check-in access revoked');
end $$;
revoke all on function public.checkin_revoke(uuid) from public,anon;
grant execute on function public.checkin_revoke(uuid) to authenticated;

create table public.user_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check(length(display_name)<=120),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
alter table public.user_profiles enable row level security;
revoke all on public.user_profiles from public,anon,authenticated;
grant select on public.user_profiles to authenticated;
grant update(display_name) on public.user_profiles to authenticated;
create policy profile_read on public.user_profiles for select to authenticated using(user_id=auth.uid());
create policy profile_update on public.user_profiles for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create trigger profile_touch before update on public.user_profiles for each row execute function private.touch_updated_at();
create function private.create_user_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.user_profiles(user_id,display_name) values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',''),120)) on conflict(user_id) do nothing;
 return new;
end $$;
revoke all on function private.create_user_profile() from public,anon,authenticated;
create trigger auth_user_profile after insert on auth.users for each row execute function private.create_user_profile();
insert into public.user_profiles(user_id,display_name) select id,left(coalesce(raw_user_meta_data->>'full_name',''),120) from auth.users on conflict(user_id) do nothing;
-- Make preference privileges explicit rather than relying on project-specific
-- platform default grants. Identity/workspace keys are not client-updatable.
grant select,insert,delete on public.user_preferences to authenticated;
grant update(filters) on public.user_preferences to authenticated;
