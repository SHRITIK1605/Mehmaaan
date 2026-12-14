-- Host RPCs (workspace onboarding, booking status changes), guest check-in RPCs,
-- storage buckets and policies, and the document purge queue.

-- ---------- onboarding ----------
create or replace function public.create_workspace(p jsonb) returns uuid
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
  select m.workspace_id into ws from public.workspace_members m where m.user_id = uid limit 1;
  if ws is not null then return ws; end if;  -- idempotent: one workspace per account for now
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
revoke all on function public.create_workspace(jsonb) from public, anon;
grant execute on function public.create_workspace(jsonb) to authenticated;

-- ---------- booking status changes (the only way status can change for hosts) ----------
create or replace function public.booking_action(p_booking uuid, p_action text, p_args jsonb default '{}'::jsonb)
returns public.bookings
language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings; checked int; ch text; kind text; at timestamptz; msg text; chl text;
begin
  select * into b from public.bookings where id = p_booking for update;
  if not found or not private.is_member(b.workspace_id) then raise exception 'booking_not_found' using errcode = 'P0001'; end if;
  select count(*) into checked from public.booking_guests where booking_id = b.id;
  perform set_config('app.status_ctx', 'on', true);
  ch := p_args->>'channel';
  chl := case ch when 'whatsapp' then 'WhatsApp' when 'sms' then 'SMS' when 'email' then 'email' else null end;

  if p_action = 'send' then
    kind := coalesce(p_args->>'kind', 'invite');
    if chl is null then raise exception 'invalid_channel' using errcode = 'P0001'; end if;
    if kind not in ('invite','reminder','custom') then raise exception 'invalid_kind' using errcode = 'P0001'; end if;
    if b.status = 'cancelled' then raise exception 'booking_cancelled' using errcode = 'P0001'; end if;
    if b.status in ('draft','scheduled') then
      update public.bookings set status = 'sent', link_sent_at = now(), link_scheduled_at = null, link_channel = ch
       where id = b.id returning * into b;
    else
      update public.bookings set link_sent_at = coalesce(link_sent_at, now()), link_channel = ch where id = b.id returning * into b;
    end if;
    perform private.log_event(b.id, b.workspace_id,
      case kind when 'invite' then 'Check-in link shared on ' when 'reminder' then 'Reminder shared on ' else 'Message shared on ' end || chl);

  elsif p_action = 'schedule' then
    if chl is null then raise exception 'invalid_channel' using errcode = 'P0001'; end if;
    begin at := (p_args->>'at')::timestamptz; exception when others then raise exception 'invalid_time' using errcode = 'P0001'; end;
    if at is null or at < now() + interval '1 minute' or at > now() + interval '400 days' then raise exception 'invalid_time' using errcode = 'P0001'; end if;
    if b.status not in ('draft','scheduled') then raise exception 'invalid_transition' using errcode = 'P0001'; end if;
    update public.bookings set status = 'scheduled', link_scheduled_at = at, link_channel = ch where id = b.id returning * into b;
    perform private.log_event(b.id, b.workspace_id, 'Check-in link scheduled for ' ||
      to_char(at at time zone 'Asia/Kolkata', 'DD Mon YYYY, HH12:MI AM') || ' on ' || chl);

  elsif p_action = 'unschedule' then
    if b.status <> 'scheduled' then raise exception 'invalid_transition' using errcode = 'P0001'; end if;
    update public.bookings set status = 'draft', link_scheduled_at = null where id = b.id returning * into b;
    perform private.log_event(b.id, b.workspace_id, 'Scheduled link cancelled');

  elsif p_action = 'request_changes' then
    msg := btrim(coalesce(p_args->>'message', ''));
    if length(msg) not between 1 and 2000 then raise exception 'invalid_message' using errcode = 'P0001'; end if;
    if checked = 0 or b.status not in ('partial','submitted','changes') then raise exception 'invalid_transition' using errcode = 'P0001'; end if;
    update public.bookings set status = 'changes', changes_message = msg where id = b.id returning * into b;
    perform private.log_event(b.id, b.workspace_id, 'Changes requested');

  elsif p_action = 'accept' then
    if checked = 0 or b.status not in ('partial','submitted','changes') then raise exception 'invalid_transition' using errcode = 'P0001'; end if;
    update public.bookings set status = 'accepted', accepted_at = now() where id = b.id returning * into b;
    perform private.log_event(b.id, b.workspace_id, 'Check-in accepted');

  elsif p_action = 'reopen' then
    if b.status <> 'accepted' then raise exception 'invalid_transition' using errcode = 'P0001'; end if;
    update public.bookings set status = case when checked >= guests_count then 'submitted'::public.booking_status else 'partial'::public.booking_status end,
      accepted_at = null where id = b.id returning * into b;
    perform private.log_event(b.id, b.workspace_id, 'Review reopened');

  elsif p_action = 'cancel' then
    if b.status = 'cancelled' then raise exception 'invalid_transition' using errcode = 'P0001'; end if;
    update public.bookings set prev_status = case when status = 'scheduled' then 'draft'::public.booking_status else status end,
      status = 'cancelled', cancelled_at = now(), link_scheduled_at = null where id = b.id returning * into b;
    perform private.log_event(b.id, b.workspace_id, 'Booking cancelled');

  elsif p_action = 'restore' then
    if b.status <> 'cancelled' then raise exception 'invalid_transition' using errcode = 'P0001'; end if;
    update public.bookings set status = coalesce(prev_status, 'draft'), prev_status = null, cancelled_at = null
     where id = b.id returning * into b;
    perform private.log_event(b.id, b.workspace_id, 'Booking restored');
  else
    raise exception 'invalid_action' using errcode = 'P0001';
  end if;
  perform set_config('app.status_ctx', '', true);
  return b;
end $$;
revoke all on function public.booking_action(uuid, text, jsonb) from public, anon;
grant execute on function public.booking_action(uuid, text, jsonb) to authenticated;

-- ---------- guest check-in (anonymous, by unguessable code) ----------
create or replace function private.valid_code(c text) returns boolean
language sql immutable set search_path = '' as $$ select c ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{10}$' $$;

create or replace function private.checkin_open(b public.bookings) returns boolean
language sql stable set search_path = '' as $$
  select b.status not in ('accepted','cancelled') and b.departure >= private.today_ist()
$$;

-- An uploaded object path is acceptable for this booking.
create or replace function private.upload_ok(p_code text, p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_path ~ ('^' || p_code || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$')
     and exists (select 1 from storage.objects o where o.bucket_id = 'guest-docs' and o.name = p_path)
$$;

-- Storage insert check for anonymous guest uploads.
create or replace function private.checkin_upload_allowed(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare c text := split_part(p_name, '/', 1); b public.bookings;
begin
  if not private.valid_code(c) then return false; end if;
  if p_name !~ ('^' || c || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$') then return false; end if;
  select * into b from public.bookings where checkin_code = c;
  if not found or not private.checkin_open(b) then return false; end if;
  return (select count(*) from storage.objects o where o.bucket_id = 'guest-docs' and o.name like c || '/%') < 6 * b.guests_count + 20;
end $$;
grant execute on function private.checkin_upload_allowed(text) to anon, authenticated;

-- Host may read a document only if the booking that owns the folder is in their workspace.
create or replace function private.doc_readable(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bookings b where b.checkin_code = split_part(p_name, '/', 1)
                 and private.is_member(b.workspace_id))
$$;
grant execute on function private.doc_readable(text) to authenticated;

create or replace function public.checkin_get(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare b public.bookings; p public.properties; w public.workspaces; f public.forms; checked int; done boolean;
begin
  if not private.valid_code(p_code) then return null; end if;
  select * into b from public.bookings where checkin_code = p_code;
  if not found then return null; end if;
  select * into p from public.properties where id = b.property_id;
  select * into w from public.workspaces where id = b.workspace_id;
  if b.status = 'cancelled' then
    return jsonb_build_object('status', 'cancelled', 'workspace', jsonb_build_object('name', w.name, 'phone', w.phone),
      'property', jsonb_build_object('name', p.name, 'brand', coalesce(p.brand, w.name), 'color', p.color));
  end if;
  select * into f from public.forms where id = p.form_id;
  select count(*) into checked from public.booking_guests where booking_id = b.id;
  done := b.status = 'accepted';
  return jsonb_build_object(
    'status', b.status,
    'open', private.checkin_open(b),
    'ref', w.booking_prefix || lpad(b.booking_no::text, 4, '0'),
    'arrival', b.arrival, 'departure', b.departure, 'guests_count', b.guests_count, 'checked', checked,
    'changes_message', case when b.status = 'changes' then b.changes_message end,
    'lead', case when checked = 0 then jsonb_build_object('name', b.lead_name, 'phone', b.lead_phone, 'email', b.lead_email)
                 else jsonb_build_object('name', split_part(b.lead_name, ' ', 1)) end,
    'property', jsonb_build_object('name', p.name, 'brand', coalesce(p.brand, w.name), 'city', p.city,
      'checkin_time', to_char(p.checkin_time, 'HH24:MI'), 'checkout_time', to_char(p.checkout_time, 'HH24:MI'),
      'color', p.color, 'welcome', p.welcome, 'rules', p.rules,
      'address', case when done then p.address end, 'wifi', case when done then nullif(p.wifi, '') end),
    'workspace', jsonb_build_object('name', w.name, 'logo_path', w.logo_path,
      'owner_name', case when done then w.owner_name end, 'phone', w.phone,
      'retention', case when w.retention_never then null else w.retention_n::text || w.retention_unit end),
    'fields', f.fields,
    'guests', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'position', g.position, 'is_lead', g.is_lead,
       'name', g.name, 'nationality', g.nationality, 'doc_type', g.doc_type,
       'front', g.id_front_path is not null, 'back', g.id_back_path is not null,
       'photo', g.photo_path is not null, 'sign', g.signature_path is not null) order by g.position)
       from public.booking_guests g where g.booking_id = b.id), '[]'::jsonb));
end $$;
revoke all on function public.checkin_get(text) from public;
grant execute on function public.checkin_get(text) to anon, authenticated;

-- Shared field/document validation for a guest submission. Returns a normalised record.
create or replace function private.checkin_parse(b public.bookings, is_lead boolean, p_data jsonb, docs_only boolean default false)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  fields jsonb; fld jsonb; t text; v text; ans jsonb := coalesce(p_data->'answers', '{}'::jsonb);
  out_answers jsonb := '{}'::jsonb; extra jsonb := '{}'::jsonb; r jsonb := '{}'::jsonb;
  doc text := nullif(p_data->>'doc_type', ''); nat text; req boolean;
  need_front boolean := false; need_back boolean := false; need_photo boolean := false; need_sign boolean := false; need_tnc boolean := false;
  has_id boolean := false; has_photo boolean := false; has_sign boolean := false; k text; pth text;
begin
  if jsonb_typeof(ans) <> 'object' then raise exception 'invalid_data' using errcode = 'P0001'; end if;
  select fo.fields into fields from public.properties p join public.forms fo on fo.id = p.form_id where p.id = b.property_id;
  for fld in select * from jsonb_array_elements(fields) loop
    if fld->>'sc' = 'lead' and not is_lead then continue; end if;
    t := fld->>'t'; req := (fld->>'req')::boolean;
    if t = 'id' then has_id := true; need_front := need_front or req; continue; end if;
    if t = 'photo' then has_photo := true; need_photo := need_photo or req; continue; end if;
    if t = 'sign' then has_sign := true; need_sign := need_sign or req; continue; end if;
    if t = 'tnc' then need_tnc := need_tnc or req; continue; end if;
    if docs_only then continue; end if;
    v := nullif(btrim(ans->>(fld->>'id')), '');
    if v is null then
      if req then raise exception 'missing_field:%', fld->>'id' using errcode = 'P0001'; end if;
      continue;
    end if;
    if length(v) > 1000 then raise exception 'too_long:%', fld->>'id' using errcode = 'P0001'; end if;
    if fld ? 'o' and t in ('gender','age','nationality','purpose','dropdown') and not ((fld->'o') ? v) then
      raise exception 'invalid_option:%', fld->>'id' using errcode = 'P0001'; end if;
    if t = 'email' then v := lower(v); if not private.valid_email(v) then raise exception 'invalid_email:%', fld->>'id' using errcode = 'P0001'; end if; end if;
    if t in ('phone','whatsapp') and not private.valid_phone(v) then raise exception 'invalid_phone:%', fld->>'id' using errcode = 'P0001'; end if;
    if t in ('dob','date') then
      if v !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'invalid_date:%', fld->>'id' using errcode = 'P0001'; end if;
      begin perform v::date; exception when others then raise exception 'invalid_date:%', fld->>'id' using errcode = 'P0001'; end;
      if t = 'dob' and (v::date > private.today_ist() or v::date < date '1900-01-01') then raise exception 'invalid_date:%', fld->>'id' using errcode = 'P0001'; end if;
    end if;
    out_answers := out_answers || jsonb_build_object(fld->>'id', v);
    case t
      when 'name' then r := r || jsonb_build_object('name', v);
      when 'gender' then r := r || jsonb_build_object('gender', v);
      when 'age' then r := r || jsonb_build_object('age_group', v);
      when 'nationality' then r := r || jsonb_build_object('nationality', v);
      when 'purpose' then r := r || jsonb_build_object('purpose', v);
      when 'phone' then r := r || jsonb_build_object('phone', v);
      when 'email' then r := r || jsonb_build_object('email', v);
      else extra := extra || jsonb_build_object(left(fld->>'l', 200), v);
    end case;
  end loop;

  nat := coalesce(p_data->>'nationality', r->>'nationality', 'Indian');
  if has_id then
    if doc is not null and doc not in ('Aadhaar','Passport','Driving licence','Voter ID') then raise exception 'invalid_doc_type' using errcode = 'P0001'; end if;
    if need_front and doc is null and not docs_only then raise exception 'missing_doc_type' using errcode = 'P0001'; end if;
    need_back := need_front and not (doc = 'Passport' and nat = 'Indian');
    if doc is not null then r := r || jsonb_build_object('doc_type', doc); end if;
  end if;
  foreach k in array array['front','back','photo','sign'] loop
    pth := nullif(p_data->>k, '');
    if pth is not null then
      if (k in ('front','back') and not has_id) or (k = 'photo' and not has_photo) or (k = 'sign' and not has_sign) then
        raise exception 'unexpected_file:%', k using errcode = 'P0001'; end if;
      if not private.upload_ok(b.checkin_code, pth) then raise exception 'invalid_file:%', k using errcode = 'P0001'; end if;
      r := r || jsonb_build_object(k, pth);
    elsif not docs_only and ((k = 'front' and need_front) or (k = 'back' and need_back) or (k = 'photo' and need_photo) or (k = 'sign' and need_sign)) then
      raise exception 'missing_file:%', k using errcode = 'P0001';
    end if;
  end loop;
  if not docs_only and need_tnc and coalesce((p_data->>'tnc')::boolean, false) is not true then
    raise exception 'terms_not_accepted' using errcode = 'P0001'; end if;
  return r || jsonb_build_object('answers', out_answers, 'extra', extra, 'tnc', need_tnc or coalesce((p_data->>'tnc')::boolean, false));
end $$;

create or replace function public.checkin_submit(p_code text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare b public.bookings; checked int; lead boolean; r jsonb; gid uuid; pos int; st public.booking_status; nm text;
begin
  if not private.valid_code(p_code) then raise exception 'invalid_link' using errcode = 'P0001'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 64000 then raise exception 'invalid_data' using errcode = 'P0001'; end if;
  select * into b from public.bookings where checkin_code = p_code for update;
  if not found then raise exception 'invalid_link' using errcode = 'P0001'; end if;
  if not private.checkin_open(b) then raise exception 'checkin_closed' using errcode = 'P0001'; end if;
  select count(*) into checked from public.booking_guests where booking_id = b.id;
  if checked >= b.guests_count then raise exception 'party_full' using errcode = 'P0001'; end if;
  lead := checked = 0;
  r := private.checkin_parse(b, lead, p_data);
  nm := coalesce(r->>'name', case when lead then b.lead_name else 'Guest ' || (checked + 1) end);
  pos := checked + 1;
  insert into public.booking_guests(booking_id, workspace_id, position, is_lead, name, gender, age_group, nationality, purpose,
    phone, email, doc_type, id_front_path, id_back_path, photo_path, signature_path, answers, extra, terms_accepted_at)
  values (b.id, b.workspace_id, pos, lead, nm, r->>'gender', r->>'age_group', r->>'nationality', r->>'purpose',
    r->>'phone', r->>'email', r->>'doc_type', r->>'front', r->>'back', r->>'photo', r->>'sign',
    r->'answers', r->'extra', case when (r->>'tnc')::boolean then now() end)
  returning id into gid;
  st := case when pos >= b.guests_count then 'submitted'::public.booking_status else 'partial'::public.booking_status end;
  perform set_config('app.status_ctx', 'on', true);
  update public.bookings set status = st,
    submitted_at = case when st = 'submitted' then now() else submitted_at end
   where id = b.id;
  perform set_config('app.status_ctx', '', true);
  perform private.log_event(b.id, b.workspace_id, nm || ' completed check-in', 'guest');
  return jsonb_build_object('guest_id', gid, 'position', pos, 'status', st, 'checked', pos, 'total', b.guests_count);
end $$;
revoke all on function public.checkin_submit(text, jsonb) from public;
grant execute on function public.checkin_submit(text, jsonb) to anon, authenticated;

create or replace function public.checkin_update_docs(p_code text, p_guest uuid, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare b public.bookings; g public.booking_guests; r jsonb;
begin
  if not private.valid_code(p_code) then raise exception 'invalid_link' using errcode = 'P0001'; end if;
  select * into b from public.bookings where checkin_code = p_code for update;
  if not found then raise exception 'invalid_link' using errcode = 'P0001'; end if;
  if b.status <> 'changes' or not private.checkin_open(b) then raise exception 'checkin_closed' using errcode = 'P0001'; end if;
  select * into g from public.booking_guests where id = p_guest and booking_id = b.id;
  if not found then raise exception 'guest_not_found' using errcode = 'P0001'; end if;
  r := private.checkin_parse(b, g.is_lead, p_data || jsonb_build_object('nationality', g.nationality), true);
  if not (r ? 'front' or r ? 'back' or r ? 'photo' or r ? 'sign') then raise exception 'no_files' using errcode = 'P0001'; end if;
  update public.booking_guests set
    doc_type = coalesce(r->>'doc_type', doc_type),
    id_front_path = coalesce(r->>'front', id_front_path),
    id_back_path = case when r ? 'back' then r->>'back' when (r->>'doc_type') = 'Passport' and coalesce(nationality, 'Indian') = 'Indian' then null else id_back_path end,
    photo_path = coalesce(r->>'photo', photo_path),
    signature_path = coalesce(r->>'sign', signature_path),
    docs_deleted_at = null
   where id = g.id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.checkin_update_docs(text, uuid, jsonb) from public;
grant execute on function public.checkin_update_docs(text, uuid, jsonb) to anon, authenticated;

create or replace function public.checkin_finish_fixes(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare b public.bookings; checked int; st public.booking_status;
begin
  if not private.valid_code(p_code) then raise exception 'invalid_link' using errcode = 'P0001'; end if;
  select * into b from public.bookings where checkin_code = p_code for update;
  if not found then raise exception 'invalid_link' using errcode = 'P0001'; end if;
  if b.status <> 'changes' then raise exception 'checkin_closed' using errcode = 'P0001'; end if;
  select count(*) into checked from public.booking_guests where booking_id = b.id;
  st := case when checked >= b.guests_count then 'submitted'::public.booking_status else 'partial'::public.booking_status end;
  perform set_config('app.status_ctx', 'on', true);
  update public.bookings set status = st, submitted_at = case when st = 'submitted' then now() else submitted_at end where id = b.id;
  perform set_config('app.status_ctx', '', true);
  perform private.log_event(b.id, b.workspace_id, 'Guest sent the changes you asked for', 'guest');
  return jsonb_build_object('status', st);
end $$;
revoke all on function public.checkin_finish_fixes(text) from public;
grant execute on function public.checkin_finish_fixes(text) to anon, authenticated;

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('guest-docs', 'guest-docs', false, 6291456, array['image/jpeg','image/png','image/webp']),
       ('brand', 'brand', true, 1048576, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "guest docs: guests upload to an open check-in" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'guest-docs' and private.checkin_upload_allowed(name));
create policy "guest docs: hosts read their bookings" on storage.objects for select to authenticated
  using (bucket_id = 'guest-docs' and private.doc_readable(name));

create policy "brand: members read" on storage.objects for select to authenticated
  using (bucket_id = 'brand' and private.is_member_text(split_part(name, '/', 1)));
create policy "brand: members upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'brand' and private.is_member_text(split_part(name, '/', 1)));
create policy "brand: members update" on storage.objects for update to authenticated
  using (bucket_id = 'brand' and private.is_member_text(split_part(name, '/', 1)))
  with check (bucket_id = 'brand' and private.is_member_text(split_part(name, '/', 1)));
create policy "brand: members delete" on storage.objects for delete to authenticated
  using (bucket_id = 'brand' and private.is_member_text(split_part(name, '/', 1)));

-- ---------- retention: queue documents that are past the workspace's retention window ----------
create or replace function private.queue_expired_documents() returns integer
language plpgsql security definer set search_path = '' as $$
declare n int := 0; r record;
begin
  for r in
    select g.id from public.booking_guests g
      join public.bookings b on b.id = g.booking_id
      join public.workspaces w on w.id = b.workspace_id
     where not w.retention_never and g.docs_deleted_at is null
       and coalesce(g.id_front_path, g.id_back_path, g.photo_path, g.signature_path) is not null
       and b.departure + make_interval(days => case w.retention_unit when 'd' then w.retention_n else 0 end,
                                       months => case w.retention_unit when 'm' then w.retention_n else 0 end,
                                       years => case w.retention_unit when 'y' then w.retention_n else 0 end)
           < private.today_ist()
     for update of g skip locked
  loop
    update public.booking_guests set id_front_path = null, id_back_path = null, photo_path = null,
      signature_path = null, docs_deleted_at = now() where id = r.id;   -- trigger queues the files
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function private.queue_expired_documents() from public, anon, authenticated;
