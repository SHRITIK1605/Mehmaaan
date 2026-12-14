-- Business rules, row-level security, grants, host and guest RPCs, storage.

grant usage on schema private to anon, authenticated;

-- Files waiting to be removed from Storage by the purge job (never exposed).
create table private.storage_trash (
  id bigint generated always as identity primary key,
  bucket text not null,
  path text not null,
  reason text not null,
  queued_at timestamptz not null default now(),
  attempts integer not null default 0,
  last_error text
);
create index storage_trash_queued_idx on private.storage_trash(queued_at);

-- ---------- membership helpers ----------
create or replace function private.is_member(ws uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workspace_members m
                 where m.workspace_id = ws and m.user_id = (select auth.uid()))
$$;

create or replace function private.is_member_text(ws text) returns boolean
language sql stable security definer set search_path = '' as $$
  select ws ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         and private.is_member(ws::uuid)
$$;

create or replace function private.today_ist() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

create or replace function private.gen_checkin_code() returns text
language plpgsql volatile set search_path = '' as $$
declare alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; c text; i int; bytes bytea;
begin
  loop
    bytes := extensions.gen_random_bytes(10); c := '';
    for i in 0..9 loop c := c || substr(alphabet, (get_byte(bytes, i) % 31) + 1, 1); end loop;
    exit when not exists (select 1 from public.bookings where checkin_code = c);
  end loop;
  return c;
end $$;

create or replace function private.status_label(s public.booking_status) returns text
language sql immutable set search_path = '' as $$
  select case s when 'draft' then 'Link not sent' when 'scheduled' then 'Link scheduled'
    when 'sent' then 'Awaiting guest' when 'partial' then 'Awaiting guest' when 'submitted' then 'Needs review'
    when 'changes' then 'Changes requested' when 'accepted' then 'Completed' else 'Cancelled' end
$$;

create or replace function private.log_event(b uuid, ws uuid, txt text, kind text default 'host') returns void
language sql security definer set search_path = '' as $$
  insert into public.booking_events(booking_id, workspace_id, actor, actor_kind, detail)
  values (b, ws, case when kind = 'host' then (select auth.uid()) else null end, kind, left(txt, 500));
$$;

-- ---------- booking triggers ----------
create or replace function private.bookings_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare arch timestamptz; found_prop boolean;
begin
  select true, p.archived_at into found_prop, arch from public.properties p
   where p.id = new.property_id and p.workspace_id = new.workspace_id;
  if not coalesce(found_prop, false) then raise exception 'property_not_found' using errcode = 'P0001'; end if;
  if arch is not null then raise exception 'property_archived' using errcode = 'P0001'; end if;
  if new.arrival < private.today_ist() - 365 or new.arrival > private.today_ist() + 730 then
    raise exception 'arrival_out_of_range' using errcode = 'P0001'; end if;
  new.status := 'draft'; new.prev_status := null;
  new.link_channel := null; new.link_scheduled_at := null; new.link_sent_at := null;
  new.changes_message := null; new.submitted_at := null; new.accepted_at := null; new.cancelled_at := null;
  new.created_by := (select auth.uid());
  new.created_at := now(); new.updated_at := now();
  new.checkin_code := private.gen_checkin_code();
  new.lead_name := btrim(new.lead_name);
  new.lead_phone := nullif(btrim(new.lead_phone), '');
  new.lead_email := nullif(lower(btrim(new.lead_email)), '');
  new.reference := btrim(coalesce(new.reference, ''));
  update public.workspaces set next_booking_no = next_booking_no + 1
   where id = new.workspace_id returning next_booking_no - 1 into new.booking_no;
  if new.booking_no is null then raise exception 'workspace_not_found' using errcode = 'P0001'; end if;
  return new;
end $$;

create or replace function private.bookings_before_update() returns trigger
language plpgsql security definer set search_path = '' as $$
declare checked int; ctx text := coalesce(current_setting('app.status_ctx', true), '');
begin
  if new.id <> old.id or new.workspace_id <> old.workspace_id or new.booking_no <> old.booking_no
     or new.checkin_code <> old.checkin_code or new.created_by is distinct from old.created_by
     or new.created_at <> old.created_at then
    raise exception 'immutable_field' using errcode = 'P0001';
  end if;
  if ctx <> 'on' and (new.status <> old.status or new.prev_status is distinct from old.prev_status
     or new.link_channel is distinct from old.link_channel or new.link_scheduled_at is distinct from old.link_scheduled_at
     or new.link_sent_at is distinct from old.link_sent_at or new.changes_message is distinct from old.changes_message
     or new.submitted_at is distinct from old.submitted_at or new.accepted_at is distinct from old.accepted_at
     or new.cancelled_at is distinct from old.cancelled_at) then
    raise exception 'status_change_not_allowed' using errcode = 'P0001';
  end if;
  if ctx <> 'on' and old.status = 'cancelled' then
    raise exception 'booking_cancelled' using errcode = 'P0001';
  end if;
  if new.property_id <> old.property_id then
    if exists (select 1 from public.properties p where p.id = new.property_id and p.archived_at is not null) then
      raise exception 'property_archived' using errcode = 'P0001'; end if;
  end if;
  new.lead_name := btrim(new.lead_name);
  new.lead_phone := nullif(btrim(new.lead_phone), '');
  new.lead_email := nullif(lower(btrim(new.lead_email)), '');
  new.reference := btrim(coalesce(new.reference, ''));
  if new.guests_count <> old.guests_count then
    select count(*) into checked from public.booking_guests g where g.booking_id = new.id;
    if new.guests_count < checked then raise exception 'guests_below_checked_in' using errcode = 'P0001'; end if;
    if new.status in ('partial','submitted') then
      new.status := case when checked >= new.guests_count then 'submitted'::public.booking_status else 'partial'::public.booking_status end;
      if new.status = 'submitted' and old.status <> 'submitted' then new.submitted_at := now(); end if;
    end if;
  end if;
  return new;
end $$;

create or replace function private.bookings_after_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin perform private.log_event(new.id, new.workspace_id, 'Booking created'); return null; end $$;

create or replace function private.bookings_after_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('app.status_ctx', true), '') <> 'on' and
     (new.property_id, new.arrival, new.departure, new.guests_count, new.source, new.reference, new.amount,
      new.lead_name, new.lead_phone, new.lead_email) is distinct from
     (old.property_id, old.arrival, old.departure, old.guests_count, old.source, old.reference, old.amount,
      old.lead_name, old.lead_phone, old.lead_email) then
    perform private.log_event(new.id, new.workspace_id, 'Booking edited');
  end if;
  return null;
end $$;

create trigger t_bookings_bi before insert on public.bookings for each row execute function private.bookings_before_insert();
create trigger t_bookings_bu before update on public.bookings for each row execute function private.bookings_before_update();
create trigger t_bookings_ai after insert on public.bookings for each row execute function private.bookings_after_insert();
create trigger t_bookings_au after update on public.bookings for each row execute function private.bookings_after_update();

-- Guest rows: queue their files for removal whenever a row goes away.
create or replace function private.guests_after_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.storage_trash(bucket, path, reason)
  select 'guest-docs', p, 'guest_deleted'
    from unnest(array[old.id_front_path, old.id_back_path, old.photo_path, old.signature_path]) p where p is not null;
  return null;
end $$;
create trigger t_guests_ad after delete on public.booking_guests for each row execute function private.guests_after_delete();

create or replace function private.guests_before_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.booking_id <> old.booking_id or new.workspace_id <> old.workspace_id or new.position <> old.position
     or new.is_lead <> old.is_lead then raise exception 'immutable_field' using errcode = 'P0001'; end if;
  insert into private.storage_trash(bucket, path, reason)
  select 'guest-docs', o.p, 'replaced' from (values (old.id_front_path, new.id_front_path), (old.id_back_path, new.id_back_path),
    (old.photo_path, new.photo_path), (old.signature_path, new.signature_path)) o(p, n)
   where o.p is not null and o.p is distinct from o.n;
  return new;
end $$;
create trigger t_guests_bu before update on public.booking_guests for each row execute function private.guests_before_update();

-- Templates: kind is fixed, and a workspace keeps at least one invite and one reminder.
create or replace function private.templates_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.kind <> old.kind or new.workspace_id <> old.workspace_id then raise exception 'immutable_field' using errcode = 'P0001'; end if;
    return new;
  end if;
  if old.kind in ('invite','reminder')
     and exists (select 1 from public.workspaces w where w.id = old.workspace_id)
     and (select count(*) from public.message_templates t where t.workspace_id = old.workspace_id and t.kind = old.kind) <= 1 then
    raise exception 'keep_one_template' using errcode = 'P0001';
  end if;
  return old;
end $$;
create trigger t_templates_guard before update or delete on public.message_templates for each row execute function private.templates_guard();

-- Forms: a workspace keeps at least one form.
create or replace function private.forms_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.workspace_id <> old.workspace_id then raise exception 'immutable_field' using errcode = 'P0001'; end if;
    return new;
  end if;
  if exists (select 1 from public.workspaces w where w.id = old.workspace_id)
     and (select count(*) from public.forms f where f.workspace_id = old.workspace_id) <= 1 then
    raise exception 'keep_one_form' using errcode = 'P0001';
  end if;
  return old;
end $$;
create trigger t_forms_guard before update or delete on public.forms for each row execute function private.forms_guard();

create or replace function private.ws_child_immutable() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.workspace_id <> old.workspace_id then raise exception 'immutable_field' using errcode = 'P0001'; end if;
  return new;
end $$;
create trigger t_props_ws before update on public.properties for each row execute function private.ws_child_immutable();
create trigger t_rules_ws before update on public.notification_rules for each row execute function private.ws_child_immutable();

-- ---------- grants: nothing by default, then exactly what the app needs ----------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;

grant select on public.workspaces to authenticated;
grant update (name, business_type, owner_name, phone, email, gstin, logo_path, retention_never, retention_n, retention_unit)
  on public.workspaces to authenticated;
grant select on public.workspace_members to authenticated;
grant select, insert, update, delete on public.forms to authenticated;
grant select, insert on public.properties to authenticated;
grant update (name, brand, city, address, rooms, checkin_time, checkout_time, color, wifi, rules, welcome, form_id, archived_at)
  on public.properties to authenticated;
grant select, delete on public.bookings to authenticated;
grant insert (workspace_id, property_id, arrival, departure, guests_count, source, reference, amount, lead_name, lead_phone, lead_email)
  on public.bookings to authenticated;
grant update (property_id, arrival, departure, guests_count, source, reference, amount, lead_name, lead_phone, lead_email)
  on public.bookings to authenticated;
grant select on public.booking_guests to authenticated;
grant select on public.booking_events to authenticated;
grant select, insert, update, delete on public.message_templates to authenticated;
grant select, insert, update, delete on public.notification_rules to authenticated;
grant select on public.export_log to authenticated;
grant insert (workspace_id, file_name, format, row_count, filters) on public.export_log to authenticated;

-- ---------- row-level security ----------
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.forms enable row level security;
alter table public.properties enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_guests enable row level security;
alter table public.booking_events enable row level security;
alter table public.message_templates enable row level security;
alter table public.notification_rules enable row level security;
alter table public.export_log enable row level security;
alter table private.storage_trash enable row level security;

create policy ws_select on public.workspaces for select to authenticated using (private.is_member(id));
create policy ws_update on public.workspaces for update to authenticated using (private.is_member(id)) with check (private.is_member(id));
create policy wm_select on public.workspace_members for select to authenticated
  using (user_id = (select auth.uid()) or private.is_member(workspace_id));

create policy forms_all on public.forms for all to authenticated
  using (private.is_member(workspace_id)) with check (private.is_member(workspace_id));
create policy props_select on public.properties for select to authenticated using (private.is_member(workspace_id));
create policy props_insert on public.properties for insert to authenticated with check (private.is_member(workspace_id));
create policy props_update on public.properties for update to authenticated
  using (private.is_member(workspace_id)) with check (private.is_member(workspace_id));
create policy bookings_select on public.bookings for select to authenticated using (private.is_member(workspace_id));
create policy bookings_insert on public.bookings for insert to authenticated with check (private.is_member(workspace_id));
create policy bookings_update on public.bookings for update to authenticated
  using (private.is_member(workspace_id)) with check (private.is_member(workspace_id));
create policy bookings_delete on public.bookings for delete to authenticated using (private.is_member(workspace_id));
create policy guests_select on public.booking_guests for select to authenticated using (private.is_member(workspace_id));
create policy events_select on public.booking_events for select to authenticated using (private.is_member(workspace_id));
create policy tpl_all on public.message_templates for all to authenticated
  using (private.is_member(workspace_id)) with check (private.is_member(workspace_id));
create policy rules_all on public.notification_rules for all to authenticated
  using (private.is_member(workspace_id)) with check (private.is_member(workspace_id));
create policy exp_select on public.export_log for select to authenticated using (private.is_member(workspace_id));
create policy exp_insert on public.export_log for insert to authenticated
  with check (private.is_member(workspace_id) and user_id = (select auth.uid()));

-- export_log.user_id is always the caller
create or replace function private.export_log_bi() returns trigger
language plpgsql set search_path = '' as $$
begin new.user_id := (select auth.uid()); new.at := now(); return new; end $$;
create trigger t_export_bi before insert on public.export_log for each row execute function private.export_log_bi();

grant execute on function private.is_member(uuid) to authenticated;
grant execute on function private.is_member_text(text) to authenticated;
