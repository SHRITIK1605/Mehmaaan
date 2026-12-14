-- Database test suite. Runs everything inside one transaction and always rolls back
-- (the final RAISE reports results and undoes all test data).
do $$
declare
  res text[] := '{}';
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
  wa uuid; wb uuid; pa uuid; pb uuid; fa uuid; bk public.bookings; bk2 public.bookings; j jsonb; n int; code text; c2 text;
  f1 text; f2 text; f3 text; f4 text; f5 text; f6 text; f7 text; f8 text; g1 uuid; e text; tpl uuid;
  procedure_dummy int;
begin
  insert into auth.users(id, instance_id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (ua, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-a@mehmaaan.test', now(), '{}', '{}', now(), now()),
         (ub, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'test-b@mehmaaan.test', now(), '{}', '{}', now(), now());

  -- ===== as user A =====
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  wa := public.create_workspace('{"business_name":"Aarya Stays","owner_name":"Rohit","phone":"+91 98200 12345","property_name":"Bohemian 3BHK","city":"Goa"}');
  res := res || ('T01 create_workspace A: ' || (wa is not null)::text);
  res := res || ('T02 idempotent: ' || (public.create_workspace('{}') = wa)::text);
  select id into pa from public.properties where workspace_id = wa;
  select id into fa from public.forms where workspace_id = wa;
  select count(*) into n from public.message_templates where workspace_id = wa;
  res := res || ('T03 defaults (2 templates, prefix AS): ' || (n = 2 and (select booking_prefix from public.workspaces where id = wa) = 'AS')::text);

  -- ===== as user B =====
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  wb := public.create_workspace('{"business_name":"Blue Door","owner_name":"Meera","property_name":"Harbour Flat"}');
  select id into pb from public.properties where workspace_id = wb;
  select count(*) into n from public.workspaces;
  res := res || ('T04 B sees only own workspace: ' || (n = 1)::text);
  select count(*) into n from public.properties where workspace_id = wa;
  res := res || ('T05 B cannot see A properties: ' || (n = 0)::text);

  -- B tries to write into A
  begin
    insert into public.bookings(workspace_id, property_id, arrival, departure, lead_name, lead_phone)
    values (wa, pa, current_date + 3, current_date + 5, 'X', '9876543210');
    res := res || 'T06 cross-tenant insert blocked: false';
  exception when others then res := res || ('T06 cross-tenant insert blocked: true (' || sqlerrm || ')'); end;
  begin
    insert into public.bookings(workspace_id, property_id, arrival, departure, lead_name, lead_phone)
    values (wb, pa, current_date + 3, current_date + 5, 'X', '9876543210');
    res := res || 'T07 foreign property blocked: false';
  exception when others then res := res || ('T07 foreign property blocked: true (' || sqlerrm || ')'); end;
  update public.properties set name = 'hacked' where workspace_id = wa;
  get diagnostics n = row_count;
  res := res || ('T08 B update A property affects 0 rows: ' || (n = 0)::text);

  -- ===== back to A =====
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  insert into public.bookings(workspace_id, property_id, arrival, departure, guests_count, lead_name, lead_phone, amount)
  values (wa, pa, current_date + 2, current_date + 4, 2, '  Aarav Mehta ', '98765 43210', 28500) returning * into bk;
  res := res || ('T09 booking created: no=' || bk.booking_no || ' status=' || bk.status || ' code_ok=' || (bk.checkin_code ~ '^[23456789A-Z]{10}$')::text || ' name_trim=' || (bk.lead_name = 'Aarav Mehta')::text);
  select count(*) into n from public.booking_events where booking_id = bk.id;
  res := res || ('T10 created event logged: ' || (n = 1)::text);

  begin update public.bookings set status = 'accepted' where id = bk.id; res := res || 'T11 direct status update blocked: false';
  exception when others then res := res || ('T11 direct status update blocked: true (' || sqlerrm || ')'); end;
  begin update public.bookings set checkin_code = 'AAAAAAAAAA' where id = bk.id; res := res || 'T12 code immutable: false';
  exception when others then res := res || ('T12 code immutable: true (' || sqlerrm || ')'); end;
  begin insert into public.bookings(workspace_id, property_id, arrival, departure, lead_name, lead_phone) values (wa, pa, current_date + 5, current_date + 5, 'X', '9876543210'); res := res || 'T13 same-day departure rejected: false';
  exception when others then res := res || ('T13 same-day departure rejected: true (' || sqlerrm || ')'); end;
  begin insert into public.bookings(workspace_id, property_id, arrival, departure, lead_name) values (wa, pa, current_date + 5, current_date + 6, 'X'); res := res || 'T14 contact required: false';
  exception when others then res := res || ('T14 contact required: true (' || sqlerrm || ')'); end;
  begin insert into public.bookings(workspace_id, property_id, arrival, departure, lead_name, lead_phone) values (wa, pa, current_date + 5, current_date + 6, 'X', '12345'); res := res || 'T15 bad phone rejected: false';
  exception when others then res := res || ('T15 bad phone rejected: true (' || sqlerrm || ')'); end;
  begin insert into public.bookings(workspace_id, property_id, arrival, departure, lead_name, lead_email) values (wa, pa, current_date + 5, current_date + 6, 'X', 'not-an-email'); res := res || 'T16 bad email rejected: false';
  exception when others then res := res || ('T16 bad email rejected: true (' || sqlerrm || ')'); end;
  begin insert into public.bookings(workspace_id, property_id, arrival, departure, guests_count, lead_name, lead_phone) values (wa, pa, current_date + 5, current_date + 6, 0, 'X', '9876543210'); res := res || 'T17 zero guests rejected: false';
  exception when others then res := res || ('T17 zero guests rejected: true (' || sqlerrm || ')'); end;
  begin insert into public.bookings(workspace_id, property_id, arrival, departure, lead_name, lead_phone, amount) values (wa, pa, current_date + 5, current_date + 6, 'X', '9876543210', -5); res := res || 'T18 negative amount rejected: false';
  exception when others then res := res || ('T18 negative amount rejected: true (' || sqlerrm || ')'); end;

  begin perform public.booking_action(bk.id, 'accept'); res := res || 'T19 accept with no guests blocked: false';
  exception when others then res := res || ('T19 accept with no guests blocked: true (' || sqlerrm || ')'); end;
  begin perform public.booking_action(bk.id, 'schedule', jsonb_build_object('channel','whatsapp','at', now() - interval '1 hour')); res := res || 'T20 schedule in past blocked: false';
  exception when others then res := res || ('T20 schedule in past blocked: true (' || sqlerrm || ')'); end;
  bk := public.booking_action(bk.id, 'schedule', jsonb_build_object('channel','whatsapp','at', now() + interval '1 day'));
  res := res || ('T21 scheduled: ' || (bk.status = 'scheduled')::text);
  bk := public.booking_action(bk.id, 'send', jsonb_build_object('channel','whatsapp','kind','invite'));
  res := res || ('T22 sent clears schedule: ' || (bk.status = 'sent' and bk.link_scheduled_at is null and bk.link_sent_at is not null)::text);
  code := bk.checkin_code;

  -- ===== B cannot act on A's booking =====
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  begin perform public.booking_action(bk.id, 'cancel'); res := res || 'T23 B cannot cancel A booking: false';
  exception when others then res := res || ('T23 B cannot cancel A booking: true (' || sqlerrm || ')'); end;
  select count(*) into n from public.booking_events where booking_id = bk.id;
  res := res || ('T24 B cannot read A events: ' || (n = 0)::text);

  -- ===== anonymous guest =====
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('role', 'anon', true);
  begin perform count(*) from public.bookings; res := res || 'T25 anon cannot read bookings: false';
  exception when others then res := res || ('T25 anon cannot read bookings: true (' || sqlerrm || ')'); end;
  j := public.checkin_get(code);
  res := res || ('T26 anon checkin_get works, hides address: ' || (j->>'status' = 'sent' and j->'property'->>'address' is null and j->>'ref' = 'AS0001')::text);
  res := res || ('T27 invalid code returns null: ' || (public.checkin_get('ZZZZZZZZZZ') is null and public.checkin_get('bad') is null)::text);
  res := res || ('T28 upload allowed for open booking: ' || private.checkin_upload_allowed(code || '/' || gen_random_uuid() || '.jpg')::text
     || ', bad path refused: ' || (not private.checkin_upload_allowed(code || '/../x.jpg'))::text
     || ', unknown code refused: ' || (not private.checkin_upload_allowed('ZZZZZZZZZZ/' || gen_random_uuid() || '.jpg'))::text);
  begin perform public.checkin_submit(code, '{"answers":{}}'); res := res || 'T29 missing fields rejected: false';
  exception when others then res := res || ('T29 missing fields rejected: true (' || sqlerrm || ')'); end;
  begin perform public.checkin_submit(code, jsonb_build_object('answers', jsonb_build_object('f1','Aarav Mehta','f2','9876543210','f4','Male','f5','31–45','f6','Indian','f7','Leisure'),
      'doc_type','Aadhaar','front', code || '/' || gen_random_uuid() || '.jpg','back', code || '/' || gen_random_uuid() || '.jpg','photo', code || '/' || gen_random_uuid() || '.jpg','sign', code || '/' || gen_random_uuid() || '.png','tnc',true));
    res := res || 'T30 non-existent files rejected: false';
  exception when others then res := res || ('T30 non-existent files rejected: true (' || sqlerrm || ')'); end;

  -- create real storage objects (as owner) so the guest can reference them
  perform set_config('role', 'postgres', true);
  f1 := code || '/' || gen_random_uuid() || '.jpg'; f2 := code || '/' || gen_random_uuid() || '.jpg'; f3 := code || '/' || gen_random_uuid() || '.jpg'; f4 := code || '/' || gen_random_uuid() || '.png';
  f5 := code || '/' || gen_random_uuid() || '.jpg'; f6 := code || '/' || gen_random_uuid() || '.jpg'; f7 := code || '/' || gen_random_uuid() || '.jpg'; f8 := code || '/' || gen_random_uuid() || '.jpg';
  insert into storage.objects(bucket_id, name) select 'guest-docs', x from unnest(array[f1,f2,f3,f4,f5,f6,f7,f8]) x;
  perform set_config('role', 'anon', true);

  begin perform public.checkin_submit(code, jsonb_build_object('answers', jsonb_build_object('f1','Aarav Mehta','f2','9876543210','f4','Robot','f5','31–45','f6','Indian','f7','Leisure'),
      'doc_type','Aadhaar','front',f1,'back',f2,'photo',f3,'sign',f4,'tnc',true)); res := res || 'T31 invalid option rejected: false';
  exception when others then res := res || ('T31 invalid option rejected: true (' || sqlerrm || ')'); end;
  begin perform public.checkin_submit(code, jsonb_build_object('answers', jsonb_build_object('f1','Aarav Mehta','f2','9876543210','f4','Male','f5','31–45','f6','Indian','f7','Leisure'),
      'doc_type','Aadhaar','front',f1,'back',f2,'photo',f3,'sign',f4,'tnc',false)); res := res || 'T32 terms required: false';
  exception when others then res := res || ('T32 terms required: true (' || sqlerrm || ')'); end;
  begin perform public.checkin_submit(code, jsonb_build_object('answers', jsonb_build_object('f1','Aarav Mehta','f2','9876543210','f4','Male','f5','31–45','f6','Indian','f7','Leisure'),
      'doc_type','Aadhaar','front',f1,'photo',f3,'sign',f4,'tnc',true)); res := res || 'T33 Aadhaar back required: false';
  exception when others then res := res || ('T33 Aadhaar back required: true (' || sqlerrm || ')'); end;
  j := public.checkin_submit(code, jsonb_build_object('answers', jsonb_build_object('f1','Aarav Mehta','f2','9876543210','f3','AARAV@Example.com','f4','Male','f5','31–45','f6','Indian','f7','Leisure'),
      'doc_type','Aadhaar','front',f1,'back',f2,'photo',f3,'sign',f4,'tnc',true));
  res := res || ('T34 lead submitted -> partial: ' || (j->>'status' = 'partial')::text);
  g1 := (j->>'guest_id')::uuid;
  begin perform public.checkin_submit(code, jsonb_build_object('answers', jsonb_build_object('f1','Nisha','f4','Female','f5','31–45','f6','Indian'),
      'doc_type','Passport','front',f1,'photo',f5)); res := res || 'T35 file reuse rejected: false';
  exception when others then res := res || ('T35 file reuse rejected: true (' || sqlerrm || ')'); end;
  j := public.checkin_submit(code, jsonb_build_object('answers', jsonb_build_object('f1','Nisha Mehta','f4','Female','f5','31–45','f6','Indian'),
      'doc_type','Passport','front',f5,'photo',f6));
  res := res || ('T36 co-guest (Indian passport, no back) -> submitted: ' || (j->>'status' = 'submitted')::text);
  begin perform public.checkin_submit(code, jsonb_build_object('answers', jsonb_build_object('f1','Extra','f4','Male','f5','31–45','f6','Indian'),'doc_type','Passport','front',f7,'photo',f8));
    res := res || 'T37 party full: false';
  exception when others then res := res || ('T37 party full: true (' || sqlerrm || ')'); end;

  -- ===== host reviews =====
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role', 'authenticated')::text, true);
  select * into bk from public.bookings where id = bk.id;
  res := res || ('T38 host sees submitted + email lowercased: ' || (bk.status = 'submitted' and (select email from public.booking_guests where id = g1) = 'aarav@example.com')::text);
  begin update public.bookings set guests_count = 1 where id = bk.id; res := res || 'T39 guests below checked-in blocked: false';
  exception when others then res := res || ('T39 guests below checked-in blocked: true (' || sqlerrm || ')'); end;
  update public.bookings set guests_count = 3 where id = bk.id returning * into bk;
  res := res || ('T40 raising guests reverts to partial: ' || (bk.status = 'partial')::text);
  update public.bookings set guests_count = 2 where id = bk.id returning * into bk;
  res := res || ('T41 lowering back -> submitted: ' || (bk.status = 'submitted')::text);
  bk := public.booking_action(bk.id, 'request_changes', '{"message":"Please re-upload a clearer photo."}');
  res := res || ('T42 changes requested: ' || (bk.status = 'changes')::text);

  perform set_config('role', 'anon', true);
  j := public.checkin_get(code);
  res := res || ('T43 guest sees change message: ' || (j->>'changes_message' = 'Please re-upload a clearer photo.')::text);
  perform public.checkin_update_docs(code, g1, jsonb_build_object('photo', f7));
  j := public.checkin_finish_fixes(code);
  res := res || ('T44 fixes -> submitted: ' || (j->>'status' = 'submitted')::text);

  perform set_config('role', 'postgres', true);
  select count(*) into n from private.storage_trash where path = f3;
  res := res || ('T45 replaced photo queued for deletion: ' || (n = 1)::text);
  perform set_config('role', 'authenticated', true);

  bk := public.booking_action(bk.id, 'accept');
  res := res || ('T46 accepted: ' || (bk.status = 'accepted' and bk.accepted_at is not null)::text);
  perform set_config('role', 'anon', true);
  j := public.checkin_get(code);
  res := res || ('T47 accepted shows address: ' || (j->'property'->>'address' is not null)::text);
  res := res || ('T48 uploads closed after accept: ' || (not private.checkin_upload_allowed(code || '/' || gen_random_uuid() || '.jpg'))::text);
  perform set_config('role', 'authenticated', true);
  bk := public.booking_action(bk.id, 'cancel');
  res := res || ('T49 cancel keeps prev: ' || (bk.status = 'cancelled' and bk.prev_status = 'accepted')::text);
  begin update public.bookings set amount = 1 where id = bk.id; res := res || 'T50 cancelled booking locked: false';
  exception when others then res := res || ('T50 cancelled booking locked: true (' || sqlerrm || ')'); end;
  bk := public.booking_action(bk.id, 'restore');
  res := res || ('T51 restore -> accepted: ' || (bk.status = 'accepted')::text);

  -- templates/forms guards
  select id into tpl from public.message_templates where workspace_id = wa and kind = 'invite';
  begin delete from public.message_templates where id = tpl; res := res || 'T52 last invite kept: false';
  exception when others then res := res || ('T52 last invite kept: true (' || sqlerrm || ')'); end;
  begin delete from public.forms where id = fa; res := res || 'T53 last form kept: false';
  exception when others then res := res || ('T53 last form kept: true (' || sqlerrm || ')'); end;
  begin insert into public.forms(workspace_id, name, fields) values (wa, 'Bad', '[{"id":"x","t":"evil","l":"x","req":true,"sc":"all"}]');
    res := res || 'T54 invalid form rejected: false';
  exception when others then res := res || ('T54 invalid form rejected: true (' || sqlerrm || ')'); end;
  begin insert into public.properties(workspace_id, name, form_id) values (wa, 'bohemian 3bhk', fa); res := res || 'T55 duplicate property name rejected: false';
  exception when others then res := res || ('T55 duplicate property name rejected: true (' || sqlerrm || ')'); end;
  begin update public.workspaces set next_booking_no = 1 where id = wa; res := res || 'T56 counter not writable: false';
  exception when others then res := res || ('T56 counter not writable: true (' || sqlerrm || ')'); end;
  begin update public.workspaces set retention_n = 20, retention_unit = 'y' where id = wa; res := res || 'T57 retention > 10y rejected: false';
  exception when others then res := res || ('T57 retention > 10y rejected: true (' || sqlerrm || ')'); end;

  -- second booking numbering and archived property
  insert into public.bookings(workspace_id, property_id, arrival, departure, lead_name, lead_email)
  values (wa, pa, current_date + 10, current_date + 12, 'Ishita', 'ishita@example.com') returning * into bk2;
  res := res || ('T58 next booking no = 2: ' || (bk2.booking_no = 2)::text);
  update public.properties set archived_at = now() where id = pa;
  begin insert into public.bookings(workspace_id, property_id, arrival, departure, lead_name, lead_email) values (wa, pa, current_date + 10, current_date + 12, 'Z', 'z@example.com');
    res := res || 'T59 archived property blocked: false';
  exception when others then res := res || ('T59 archived property blocked: true (' || sqlerrm || ')'); end;

  -- delete booking cascades guests and queues documents
  delete from public.bookings where id = bk.id;
  perform set_config('role', 'postgres', true);
  select count(*) into n from public.booking_guests where booking_id = bk.id;
  res := res || ('T60 guests cascade-deleted: ' || (n = 0)::text);
  select count(*) into n from private.storage_trash where path in (f1, f2, f4, f5, f6, f7);
  res := res || ('T61 all remaining files queued: ' || (n = 6)::text);

  raise exception E'TEST RESULTS (rolled back)\n%', array_to_string(res, E'\n');
end $$;
