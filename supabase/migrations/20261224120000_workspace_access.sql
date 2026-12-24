-- Phase 3: existing tenancy and role names retained; no data is implicitly assigned.
-- Existing frontdesk/viewer users require explicit property assignments before cutover.
alter table public.workspace_members drop constraint workspace_members_role_check;
alter table public.workspace_members add constraint workspace_members_role_check
 check(role in ('owner','manager','frontdesk','viewer','property_manager','staff'));

create table public.member_properties (
 workspace_id uuid not null, user_id uuid not null, property_id uuid not null,
 created_at timestamptz not null default now(),
 primary key(workspace_id,user_id,property_id),
 foreign key(workspace_id,user_id) references public.workspace_members(workspace_id,user_id) on delete cascade,
 foreign key(property_id,workspace_id) references public.properties(id,workspace_id) on delete cascade
);
create index member_properties_property_idx on public.member_properties(property_id,workspace_id);
alter table public.member_properties enable row level security;
revoke all on public.member_properties from public,anon,authenticated;
grant select on public.member_properties to authenticated;
create policy member_properties_read on public.member_properties for select to authenticated
 using(user_id=auth.uid() or private.has_role(workspace_id,array['owner','manager']));

create function private.can_access_property(ws uuid,prop uuid,write_access boolean default false) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.properties p join public.workspace_members m on m.workspace_id=p.workspace_id
 where p.id=prop and p.workspace_id=ws and m.user_id=auth.uid() and
 (m.role in ('owner','manager') or (exists(select 1 from public.member_properties a
 where a.workspace_id=ws and a.property_id=prop and a.user_id=m.user_id)
 and (not write_access or m.role in ('property_manager','staff','frontdesk')))))
$$;
create function private.can_access_booking(ws uuid,bid uuid,write_access boolean default false) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.bookings b where b.id=bid and b.workspace_id=ws and private.can_access_property(ws,b.property_id,write_access))
$$;
create function private.can_read_form(ws uuid,fid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select private.has_role(ws,array['owner','manager']) or exists(select 1 from public.properties p
 where p.workspace_id=ws and private.can_access_property(ws,p.id) and private.resolve_form(ws,p.id)=fid)
$$;
revoke all on function private.can_access_property(uuid,uuid,boolean),private.can_access_booking(uuid,uuid,boolean),private.can_read_form(uuid,uuid) from public,anon;
grant execute on function private.can_access_property(uuid,uuid,boolean),private.can_access_booking(uuid,uuid,boolean),private.can_read_form(uuid,uuid) to authenticated;

drop policy props_select on public.properties;
create policy props_select on public.properties for select to authenticated using(private.has_role(workspace_id,array['owner','manager']) or private.can_access_property(workspace_id,id));
drop policy props_update on public.properties;
create policy props_update on public.properties for update to authenticated
 using(private.has_role(workspace_id,array['owner','manager']) or (private.has_role(workspace_id,array['property_manager']) and private.can_access_property(workspace_id,id,true)))
 with check(private.has_role(workspace_id,array['owner','manager']) or (private.has_role(workspace_id,array['property_manager']) and private.can_access_property(workspace_id,id,true)));
drop policy bookings_select on public.bookings;
create policy bookings_select on public.bookings for select to authenticated using(private.can_access_property(workspace_id,property_id));
drop policy bookings_insert on public.bookings;
create policy bookings_insert on public.bookings for insert to authenticated with check(private.can_access_property(workspace_id,property_id,true));
drop policy bookings_update on public.bookings;
create policy bookings_update on public.bookings for update to authenticated using(private.can_access_property(workspace_id,property_id,true)) with check(private.can_access_property(workspace_id,property_id,true));
drop policy guests_select on public.booking_guests;
create policy guests_select on public.booking_guests for select to authenticated using(private.can_access_booking(workspace_id,booking_id));
drop policy events_select on public.booking_events;
create policy events_select on public.booking_events for select to authenticated using(private.can_access_booking(workspace_id,booking_id));
drop policy forms_all on public.forms;
create policy forms_read on public.forms for select to authenticated using(private.can_read_form(workspace_id,id));
create policy forms_write on public.forms for all to authenticated using(private.can_manage_forms(workspace_id)) with check(private.can_manage_forms(workspace_id));
drop policy versions_read on public.form_versions;
create policy versions_read on public.form_versions for select to authenticated using(private.can_read_form(workspace_id,form_id));
drop policy exp_select on public.export_log;
create policy exp_select on public.export_log for select to authenticated using(private.has_role(workspace_id,array['owner','manager']));
drop policy exp_insert on public.export_log;
create policy exp_insert on public.export_log for insert to authenticated with check(private.has_role(workspace_id,array['owner','manager']) and user_id=auth.uid());
drop policy email_outbox_member_read on public.email_outbox;
create policy email_outbox_member_read on public.email_outbox for select to authenticated using(
 private.has_role(workspace_id,array['owner','manager']) or (booking_id is not null and private.can_access_booking(workspace_id,booking_id)));
-- Templates and notification settings include other properties' operational information.
drop policy tpl_read on public.message_templates;
create policy tpl_read on public.message_templates for select to authenticated using(private.has_role(workspace_id,array['owner','manager']));
drop policy rules_read on public.notification_rules;
create policy rules_read on public.notification_rules for select to authenticated using(private.has_role(workspace_id,array['owner','manager']));
drop policy wm_select on public.workspace_members;
create policy wm_select on public.workspace_members for select to authenticated using(user_id=auth.uid() or private.has_role(workspace_id,array['owner','manager']));
create or replace function private.doc_readable(p_name text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.bookings b where b.checkin_code=split_part(p_name,'/',1) and private.can_access_property(b.workspace_id,b.property_id))
$$;
create or replace function public.booking_action(p_booking uuid,p_action text,p_args jsonb default '{}') returns public.bookings
language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin
 select * into b from public.bookings where id=p_booking for update;
 if not found or not private.can_access_property(b.workspace_id,b.property_id,true) then raise exception 'booking_not_found' using errcode='42501';end if;
 return public.booking_action_legacy(p_booking,p_action,p_args);
end $$;

create table public.workspace_audit (
 id bigint generated always as identity primary key,
 workspace_id uuid not null references public.workspaces(id) on delete restrict,
 actor uuid references auth.users(id) on delete set null, subject uuid,
 action text not null, at timestamptz not null default now(), details jsonb not null default '{}'
);
create index workspace_audit_ws_idx on public.workspace_audit(workspace_id,at desc);
alter table public.workspace_audit enable row level security;
revoke all on public.workspace_audit from public,anon,authenticated;
grant select on public.workspace_audit to authenticated;
create policy audit_read on public.workspace_audit for select to authenticated using(private.has_role(workspace_id,array['owner','manager']));
create function private.audit_membership(ws uuid,subject_id uuid,act text,detail jsonb default '{}') returns void
language sql security definer set search_path='' as $$
 insert into public.workspace_audit(workspace_id,actor,subject,action,details) values(ws,auth.uid(),subject_id,act,detail)
$$;
revoke all on function private.audit_membership(uuid,uuid,text,jsonb) from public,anon,authenticated;

create function private.valid_member_role(r text) returns boolean language sql immutable set search_path='' as $$
 select coalesce(r in ('manager','frontdesk','viewer','property_manager','staff'),false)
$$;
create function private.manage_member_allowed(ws uuid,target uuid,r text) returns boolean
language sql stable security definer set search_path='' as $$
 select private.has_role(ws,array['owner']) or (private.has_role(ws,array['manager']) and r not in ('owner','manager')
 and not exists(select 1 from public.workspace_members where workspace_id=ws and user_id=target and role in ('owner','manager')))
$$;
revoke all on function private.valid_member_role(text),private.manage_member_allowed(uuid,uuid,text) from public,anon,authenticated;
create function public.member_update(p_workspace uuid,p_user uuid,p_role text,p_properties uuid[]) returns void
language plpgsql security definer set search_path='' as $$
declare oldrole text;
begin
 perform 1 from public.workspaces where id=p_workspace for update;
 select role into oldrole from public.workspace_members where workspace_id=p_workspace and user_id=p_user;
 if oldrole is null or oldrole='owner' or not private.valid_member_role(p_role) or not private.manage_member_allowed(p_workspace,p_user,p_role) then raise exception 'not_authorized' using errcode='42501';end if;
 if p_properties is null or cardinality(p_properties)>1000 or exists(select 1 from unnest(p_properties) v where v is null or not exists(select 1 from public.properties where workspace_id=p_workspace and id=v)) then raise exception 'invalid_properties';end if;
 update public.workspace_members set role=p_role where workspace_id=p_workspace and user_id=p_user;
 delete from public.member_properties where workspace_id=p_workspace and user_id=p_user;
 insert into public.member_properties select p_workspace,p_user,v,now() from (select distinct unnest(p_properties) v) q;
 perform private.audit_membership(p_workspace,p_user,'member_updated',jsonb_build_object('from',oldrole,'to',p_role,'properties',p_properties));
end $$;
create function public.member_remove(p_workspace uuid,p_user uuid) returns void
language plpgsql security definer set search_path='' as $$
declare r text;
begin
 perform 1 from public.workspaces where id=p_workspace for update;
 select role into r from public.workspace_members where workspace_id=p_workspace and user_id=p_user;
 if r is null or r='owner' or not private.manage_member_allowed(p_workspace,p_user,r) then raise exception 'not_authorized' using errcode='42501';end if;
 delete from public.workspace_members where workspace_id=p_workspace and user_id=p_user;
 perform private.audit_membership(p_workspace,p_user,'member_removed');
end $$;

create table public.workspace_invitations (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 email text not null check(length(email)<=254 and email=lower(btrim(email)) and private.valid_email(email)),
 role text not null check(private.valid_member_role(role)),
 token_hash text not null unique check(length(token_hash)=64),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), expires_at timestamptz not null,
 revoked_at timestamptz, accepted_at timestamptz, accepted_by uuid references auth.users(id) on delete set null,
 check(expires_at>created_at), unique(id,workspace_id)
);
create unique index invitation_active_email on public.workspace_invitations(workspace_id,email) where revoked_at is null and accepted_at is null;
create table public.invitation_properties (
 invitation_id uuid not null, workspace_id uuid not null, property_id uuid not null,
 primary key(invitation_id,property_id),
 foreign key(invitation_id,workspace_id) references public.workspace_invitations(id,workspace_id) on delete cascade,
 foreign key(property_id,workspace_id) references public.properties(id,workspace_id) on delete restrict
);
alter table public.workspace_invitations enable row level security;
alter table public.invitation_properties enable row level security;
revoke all on public.workspace_invitations,public.invitation_properties from public,anon,authenticated;
grant select(id,workspace_id,email,role,created_by,created_at,expires_at,revoked_at,accepted_at,accepted_by) on public.workspace_invitations to authenticated;
grant select on public.invitation_properties to authenticated;
create policy invitations_read on public.workspace_invitations for select to authenticated using(private.has_role(workspace_id,array['owner','manager']));
create policy invitation_properties_read on public.invitation_properties for select to authenticated using(private.has_role(workspace_id,array['owner','manager']));
create function public.workspace_invite(p_workspace uuid,p_email text,p_role text,p_properties uuid[]) returns jsonb
language plpgsql security definer set search_path='' as $$
declare token text; iid uuid; mail text:=lower(btrim(p_email));
begin
 perform 1 from public.workspaces where id=p_workspace for update;
 if not private.valid_member_role(p_role) or not private.manage_member_allowed(p_workspace,null,p_role) then raise exception 'not_authorized' using errcode='42501';end if;
 if mail is null or not private.valid_email(mail) or p_properties is null or cardinality(p_properties)>1000 then raise exception 'invalid_invitation';end if;
 if exists(select 1 from public.workspace_members m join auth.users u on m.user_id=u.id where m.workspace_id=p_workspace and lower(u.email)=mail) then raise exception 'already_member';end if;
 if exists(select 1 from unnest(p_properties) v where v is null or not exists(select 1 from public.properties where id=v and workspace_id=p_workspace and archived_at is null)) then raise exception 'invalid_properties';end if;
 update public.workspace_invitations set revoked_at=now() where workspace_id=p_workspace and email=mail and expires_at<=now() and revoked_at is null and accepted_at is null;
 if (select count(*) from public.workspace_invitations where workspace_id=p_workspace and created_at>now()-interval '1 hour')>=50 then raise exception 'invitation_rate_limited';end if;
 token:=encode(extensions.gen_random_bytes(32),'hex');
 insert into public.workspace_invitations(workspace_id,email,role,token_hash,created_by,expires_at)
 values(p_workspace,mail,p_role,encode(extensions.digest(token,'sha256'),'hex'),auth.uid(),now()+interval '7 days') returning id into iid;
 insert into public.invitation_properties select iid,p_workspace,v from (select distinct unnest(p_properties) v) q;
 perform private.audit_membership(p_workspace,null,'invitation_created',jsonb_build_object('invitation',iid,'role',p_role));
 return jsonb_build_object('id',iid,'token',token,'expires_at',now()+interval '7 days');
end $$;
create function public.workspace_invite_revoke(p_workspace uuid,p_invitation uuid) returns void
language plpgsql security definer set search_path='' as $$
declare r text;
begin
 perform 1 from public.workspaces where id=p_workspace for update;
 select role into r from public.workspace_invitations where workspace_id=p_workspace and id=p_invitation;
 if r is null or not private.manage_member_allowed(p_workspace,null,r) then raise exception 'not_authorized' using errcode='42501';end if;
 update public.workspace_invitations set revoked_at=now() where workspace_id=p_workspace and id=p_invitation and accepted_at is null and revoked_at is null;
 perform private.audit_membership(p_workspace,null,'invitation_revoked',jsonb_build_object('invitation',p_invitation));
end $$;
create function public.workspace_invite_accept(p_token text) returns uuid
language plpgsql security definer set search_path='' as $$
declare inv public.workspace_invitations; uid uuid:=auth.uid(); mail text; confirmed timestamptz;
begin
 if uid is null or p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'invalid_invitation' using errcode='42501';end if;
 select * into inv from public.workspace_invitations where token_hash=encode(extensions.digest(p_token,'sha256'),'hex');
 if not found then raise exception 'invalid_invitation' using errcode='42501';end if;
 perform 1 from public.workspaces where id=inv.workspace_id for update;
 select * into inv from public.workspace_invitations where id=inv.id for update;
 select lower(email),email_confirmed_at into mail,confirmed from auth.users where id=uid;
 if confirmed is null or mail is distinct from inv.email or inv.revoked_at is not null or inv.expires_at<=now() then raise exception 'invalid_invitation' using errcode='42501';end if;
 if inv.accepted_at is not null then
   if inv.accepted_by=uid and private.is_member(inv.workspace_id) then return inv.workspace_id;end if;
   raise exception 'invalid_invitation' using errcode='42501';
 end if;
 -- Revoking or demoting an inviter prevents an unused invitation granting old authority.
 if not exists(select 1 from public.workspace_members where workspace_id=inv.workspace_id and user_id=inv.created_by and
 (role='owner' or (role='manager' and inv.role<>'manager'))) then raise exception 'invalid_invitation' using errcode='42501';end if;
 if exists(select 1 from public.workspace_members where workspace_id=inv.workspace_id and user_id=uid) then raise exception 'already_member';end if;
 insert into public.workspace_members(workspace_id,user_id,role) values(inv.workspace_id,uid,inv.role);
 insert into public.member_properties select inv.workspace_id,uid,p.property_id,now() from public.invitation_properties p join public.properties r on r.id=p.property_id and r.workspace_id=p.workspace_id where p.invitation_id=inv.id and r.archived_at is null;
 update public.workspace_invitations set accepted_at=now(),accepted_by=uid where id=inv.id;
 perform private.audit_membership(inv.workspace_id,uid,'invitation_accepted',jsonb_build_object('invitation',inv.id));
 return inv.workspace_id;
end $$;

-- Ownership transfer requires consent by the named, existing verified member.
create table private.ownership_transfers (
 workspace_id uuid primary key references public.workspaces(id) on delete cascade,
 from_user uuid not null references auth.users(id) on delete cascade,
 to_user uuid not null references auth.users(id) on delete cascade,
 expires_at timestamptz not null, check(from_user<>to_user)
);
alter table private.ownership_transfers enable row level security;
create function public.workspace_transfer_request(p_workspace uuid,p_user uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.workspaces where id=p_workspace for update;
 if not private.has_role(p_workspace,array['owner']) or p_user=auth.uid() or not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_user and role<>'owner') or (select count(*) from public.workspace_members where workspace_id=p_workspace and role='owner')<>1 then raise exception 'not_authorized' using errcode='42501';end if;
 insert into private.ownership_transfers values(p_workspace,auth.uid(),p_user,now()+interval '24 hours') on conflict(workspace_id) do update set from_user=excluded.from_user,to_user=excluded.to_user,expires_at=excluded.expires_at;
 perform private.audit_membership(p_workspace,p_user,'ownership_transfer_requested');
end $$;
create function public.workspace_transfer_accept(p_workspace uuid) returns void
language plpgsql security definer set search_path='' as $$
declare t private.ownership_transfers;
begin
 perform 1 from public.workspaces where id=p_workspace for update;
 select * into t from private.ownership_transfers where workspace_id=p_workspace for update;
 if not found or t.to_user<>auth.uid() or t.expires_at<=now() or not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null)
 or not private.has_role(p_workspace,array['manager','frontdesk','viewer','property_manager','staff'])
 or not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=t.from_user and role='owner')
 or (select count(*) from public.workspace_members where workspace_id=p_workspace and role='owner')<>1 then raise exception 'not_authorized' using errcode='42501';end if;
 update public.workspace_members set role='manager' where workspace_id=p_workspace and user_id=t.from_user;
 update public.workspace_members set role='owner' where workspace_id=p_workspace and user_id=t.to_user;
 delete from private.ownership_transfers where workspace_id=p_workspace;
 perform private.audit_membership(p_workspace,t.to_user,'ownership_transferred',jsonb_build_object('previous_owner',t.from_user));
end $$;
create function public.workspace_transfer_cancel(p_workspace uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.workspaces where id=p_workspace for update;
 if not private.has_role(p_workspace,array['owner']) then raise exception 'not_authorized' using errcode='42501';end if;
 delete from private.ownership_transfers where workspace_id=p_workspace;
 perform private.audit_membership(p_workspace,null,'ownership_transfer_cancelled');
end $$;

create or replace function private.provision_workspace(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid()); ws uuid; fid uuid; uemail text; pref text;
  v_name text := btrim(coalesce(p->>'business_name', ''));
  v_owner text := btrim(coalesce(p->>'owner_name', ''));
  v_phone text := nullif(btrim(coalesce(p->>'phone', '')), '');
  v_type text := coalesce(nullif(p->>'business_type', ''), 'Homestay');
  v_pname text := btrim(coalesce(p->>'property_name', ''));
  v_city text := btrim(coalesce(p->>'city', ''));
  v_cin time := coalesce(nullif(p->>'checkin_time', '')::time, '14:00');
begin
  if uid is null then raise exception 'not_signed_in' using errcode = 'P0001'; end if;
  if v_name = '' or v_owner = '' or v_pname = '' then raise exception 'missing_fields' using errcode = 'P0001'; end if;
  select u.email into uemail from auth.users u where u.id = uid;
  pref := upper(regexp_replace(coalesce((select string_agg(left(w, 1), '') from regexp_split_to_table(v_name, '\s+') w where w ~ '^[A-Za-z]'), ''), '[^A-Z]', '', 'gi'));
  pref := left(case when length(pref) >= 2 then pref else upper(left(regexp_replace(v_name, '[^A-Za-z]', '', 'g') || 'MH', 2)) end, 3);
  if pref !~ '^[A-Z]{2,4}$' then pref := 'MH'; end if;

  insert into public.workspaces(name, business_type, owner_name, phone, email, booking_prefix, created_by)
  values (v_name, v_type, v_owner, v_phone, lower(uemail), pref, uid) returning id into ws;
  insert into public.workspace_members(workspace_id, user_id, role) values (ws, uid, 'owner');

  insert into public.forms(workspace_id, name, fields) values (ws, 'Standard check-in', jsonb_build_array(
    jsonb_build_object('id','f1','t','name','l','Full name','req',true,'sc','all'),
    jsonb_build_object('id','f2','t','phone','l','Contact number','req',true,'sc','lead'),
    jsonb_build_object('id','f3','t','email','l','Email address','req',false,'sc','lead'),
    jsonb_build_object('id','f4','t','gender','l','Gender','req',true,'sc','all','o',jsonb_build_array('Male','Female','Other')),
    jsonb_build_object('id','f5','t','age','l','Age group','req',true,'sc','all','o',jsonb_build_array('Under 18','18–30','31–45','46–60','Over 60')),
    jsonb_build_object('id','f6','t','nationality','l','Nationality','req',true,'sc','all','o',jsonb_build_array('Indian','American','British','German','French','Australian','Canadian','UAE','Other')),
    jsonb_build_object('id','f7','t','purpose','l','Purpose of visit','req',true,'sc','lead','o',jsonb_build_array('Leisure','Business','Family visit','Medical','Wedding / event','Other')),
    jsonb_build_object('id','f8','t','id','l','ID document','req',true,'sc','all'),
    jsonb_build_object('id','f9','t','photo','l','Live photo','req',true,'sc','all'),
    jsonb_build_object('id','f10','t','sign','l','Signature','req',true,'sc','lead'),
    jsonb_build_object('id','f11','t','tnc','l','I agree to the house rules and privacy terms','req',true,'sc','lead')))
  returning id into fid;

  insert into public.properties(workspace_id, name, brand, city, address, checkin_time, form_id, welcome)
  values (ws, v_pname, v_name, v_city, v_city, v_cin, fid,
          'Namaste! We’re looking forward to hosting you. A few quick details and you’re all set.');

  insert into public.message_templates(workspace_id, name, kind, body) values
   (ws, 'Check-in invite', 'invite', E'Hi {{guest_name}}! Greetings from {{brand}}. We’re looking forward to welcoming you at {{property}} on {{arrival_date}}.\n\nTo make your arrival seamless, please complete your online check-in here: {{checkin_link}}\n\nTravelling with others? Share this link so they can add their details too.\n\nWarm regards,\n{{host_name}}'),
   (ws, 'Gentle reminder', 'reminder', E'Hi {{guest_name}}, a quick reminder to finish your check-in for {{property}} before you arrive on {{arrival_date}}. It takes about 3 minutes: {{checkin_link}}\n\n{{host_name}}');

  insert into public.notification_rules(workspace_id, event, channels, at_time, days_before) values
   (ws, 'submit', array['app'], null, null),
   (ws, 'missing', array['whatsapp'], '18:00', 1),
   (ws, 'daily', array['email'], '08:00', null);
  return ws;
end $$;

revoke all on function private.provision_workspace(jsonb) from public,anon,authenticated;
create table private.workspace_creation_requests (
 user_id uuid not null references auth.users(id) on delete cascade, request_id uuid not null,
 workspace_id uuid not null references public.workspaces(id) on delete restrict, payload jsonb not null,
 primary key(user_id,request_id)
);
alter table private.workspace_creation_requests enable row level security;
create function public.workspace_create(p jsonb,p_request uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare ws uuid; f public.forms;
begin
 if auth.uid() is null or p_request is null or not exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null) then raise exception 'not_authorized' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 select workspace_id into ws from private.workspace_creation_requests where user_id=auth.uid() and request_id=p_request;
 if ws is not null then
 if not exists(select 1 from private.workspace_creation_requests where user_id=auth.uid() and request_id=p_request and payload=p) then raise exception 'idempotency_conflict';end if;
 if not private.is_member(ws) then raise exception 'not_authorized' using errcode='42501';end if;
 return ws;end if;
 if (select count(*) from private.workspace_creation_requests where user_id=auth.uid())>=20 then raise exception 'workspace_limit_reached';end if;
 ws:=private.provision_workspace(p);
 for f in select * from public.forms where workspace_id=ws loop perform public.form_publish(ws,f.id,f.revision);end loop;
 insert into private.workspace_creation_requests values(auth.uid(),p_request,ws,p);
 perform private.audit_membership(ws,auth.uid(),'workspace_created');
 return ws;
end $$;

revoke all on function public.member_update(uuid,uuid,text,uuid[]),public.member_remove(uuid,uuid),public.workspace_invite(uuid,text,text,uuid[]),public.workspace_invite_revoke(uuid,uuid),public.workspace_invite_accept(text),public.workspace_transfer_request(uuid,uuid),public.workspace_transfer_accept(uuid),public.workspace_transfer_cancel(uuid),public.workspace_create(jsonb,uuid) from public,anon;
grant execute on function public.member_update(uuid,uuid,text,uuid[]),public.member_remove(uuid,uuid),public.workspace_invite(uuid,text,text,uuid[]),public.workspace_invite_revoke(uuid,uuid),public.workspace_invite_accept(text),public.workspace_transfer_request(uuid,uuid),public.workspace_transfer_accept(uuid),public.workspace_transfer_cancel(uuid),public.workspace_create(jsonb,uuid) to authenticated;

-- Brand assets are workspace configuration; scoped staff cannot replace them.
drop policy "brand: members upload" on storage.objects;
drop policy "brand: members update" on storage.objects;
drop policy "brand: members delete" on storage.objects;
create function private.can_manage_brand(path text) returns boolean language plpgsql stable security definer set search_path='' as $$
begin
 if split_part(path,'/',1) !~ '^[0-9a-f-]{36}$' then return false;end if;
 return private.has_role(split_part(path,'/',1)::uuid,array['owner','manager']);
 exception when invalid_text_representation then return false;
end $$;
revoke all on function private.can_manage_brand(text) from public,anon;
grant execute on function private.can_manage_brand(text) to authenticated;
create policy brand_insert on storage.objects for insert to authenticated with check(bucket_id='brand' and private.can_manage_brand(name));
create policy brand_update on storage.objects for update to authenticated using(bucket_id='brand' and private.can_manage_brand(name)) with check(bucket_id='brand' and private.can_manage_brand(name));
create policy brand_delete on storage.objects for delete to authenticated using(bucket_id='brand' and private.can_manage_brand(name));

create function public.workspace_transfer_pending(p_workspace uuid) returns table(from_user uuid,expires_at timestamptz)
language sql stable security definer set search_path='' as $$
 select t.from_user,t.expires_at from private.ownership_transfers t where t.workspace_id=p_workspace and t.to_user=auth.uid() and t.expires_at>now() and private.is_member(p_workspace)
$$;
revoke all on function public.workspace_transfer_pending(uuid) from public,anon;
grant execute on function public.workspace_transfer_pending(uuid) to authenticated;
