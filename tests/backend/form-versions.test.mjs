import { test } from 'node:test';
import assert from 'node:assert/strict';
import {createDatabase,sqlFile} from './helpers/database.mjs';
import {parseBaseline} from '../../scripts/backend/db-baseline.mjs';
test('original guest workflow baseline after forward-only form version migration',async()=>{
 const db=await createDatabase();
 try{
  await db.exec(await sqlFile('supabase/migrations/20261224100000_form_versions.sql'));
  let message;
  try{await db.exec(await sqlFile('supabase/tests/db_tests.sql'));}catch(e){message=e.message;}
  assert.deepEqual(parseBaseline(message??'',3).failed,[]);
 }finally{await db.close();}
});

import {randomUUID} from 'node:crypto';
test('form assignment, publication, immutable submission and workspace boundaries',async(t)=>{
 const db=await createDatabase();
 const act=async(uid)=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:uid,role:'authenticated'})]);await db.exec('set role authenticated');};
 const config={schema:'phase1-v1',brandName:'Host A',headline:'Welcome A',intro:'Hello',accent:'#233f35',fields:[
  {id:'firstName',type:'text',label:'First name',required:true,section:'personal',forRole:'all'},
  {id:'rules',type:'rules',label:'House rules',required:true,section:'rules',forRole:'lead',rules:['Default form rule']},
 ]};
 const ownerA=randomUUID(),ownerB=randomUUID(),viewer=randomUUID();
 try{
  await db.exec(await sqlFile('supabase/migrations/20261224100000_form_versions.sql'));
  for(const id of [ownerA,ownerB,viewer])await db.query('insert into auth.users(id,email) values($1,$2)',[id,`${id}@example.test`]);
  await act(ownerA);const wsA=(await db.query("select public.create_workspace('{\"business_name\":\"Host A\",\"owner_name\":\"Owner\",\"property_name\":\"Legacy A\"}') id")).rows[0].id;
  const legacy=(await db.query('select * from public.forms where workspace_id=$1',[wsA])).rows[0];
  const props=[];
  for(const name of ['Cedar','Pine'])props.push((await db.query('insert into public.properties(workspace_id,name,rules) values($1,$2,$3) returning id',[wsA,name,`${name} override`])).rows[0].id);
  const first=randomUUID(),second=randomUUID();
  const save=async(id,c=config,all=false,ids=[],rev=null,ws=wsA)=> (await db.query('select * from public.form_save($1,$2,$3,$4,$5,$6,$7)',[ws,id,'Canonical '+id,c,all,ids,rev])).rows[0];
  let f=await save(first,config,false,[props[0]]);
  await t.test('draft is independent, optimistic edits and assignment conflicts reject atomically',async()=>{
   await assert.rejects(save(second,config,false,[props[0]]),/already_assigned/);
   assert.equal((await db.query('select count(*)::int n from public.forms where id=$1',[second])).rows[0].n,0);
   await assert.rejects(save(first,config,false,[props[0]],999),/stale_form_revision/);
   await assert.rejects(save(randomUUID(),{...config,fields:[{...config.fields[0],required:undefined}]}),/invalid_form_config/);
  });
  const publish=async(id,rev)=>(await db.query('select * from public.form_publish($1,$2,$3)',[wsA,id,rev])).rows[0];
  const v1=await publish(first,f.revision);
  assert.equal((await publish(first,f.revision)).id,v1.id);
  const booking=(await db.query("insert into public.bookings(workspace_id,property_id,arrival,departure,lead_name,lead_email) values($1,$2,current_date+1,current_date+3,'Guest','guest@example.test') returning *",[wsA,props[0]])).rows[0];
  await db.exec('set role anon');
  const get=async(code)=>(await db.query('select public.checkin_get($1) data',[code])).rows[0].data;
  const opened=await get(booking.checkin_code);
  assert.equal(opened.form_version_id,v1.id);assert.deepEqual(opened.rules_by_field.rules,['Cedar override']);
  await act(ownerA);
  const changed={...config,headline:'New version',fields:[...config.fields,{id:'newQuestion',type:'text',label:'New required question',required:true,section:'personal',forRole:'all'}]};
  f=await save(first,changed,false,[props[0]],f.revision);const v2=await publish(first,f.revision);
  assert.notEqual(v2.id,v1.id);
  await db.query("update public.properties set rules='Changed property rules' where id=$1",[props[0]]);
  await db.exec('set role anon');
  await t.test('opened check-in stays pinned after editing/publishing and property rule changes',async()=>{
   const current=await get(booking.checkin_code);assert.equal(current.form_version_id,v1.id);assert.equal(current.form.headline,'Welcome A');assert.deepEqual(current.rules_by_field.rules,['Cedar override']);
   await assert.rejects(db.query('select public.checkin_submit($1,$2)',[booking.checkin_code,{answers:{firstName:'Guest'}}]),/rules_not_accepted/);
   const result=(await db.query('select public.checkin_submit($1,$2) data',[booking.checkin_code,{answers:{firstName:'Guest',rules:'accepted'}}])).rows[0].data;
   assert.equal(result.status,'submitted');
  });
  await act(ownerA);
  const submitted=(await db.query('select * from public.booking_guests where booking_id=$1',[booking.id])).rows[0];
  assert.equal(submitted.form_version_id,v1.id);assert.equal(submitted.legacy_unversioned,false);assert.deepEqual(submitted.effective_rules.rules,['Cedar override']);
  await t.test('published versions cannot be altered or deleted, including by database owner',async()=>{
   await db.exec('reset role');
   await assert.rejects(db.query("update public.form_versions set config='{}' where id=$1",[v1.id]),/immutable/);
   await assert.rejects(db.query('delete from public.form_versions where id=$1',[v1.id]),/immutable/);
   await act(ownerA);
   await assert.rejects(db.query('select public.form_delete($1,$2)',[wsA,first]),/remove_assignments/);
  });
  await act(ownerB);const wsB=(await db.query("select public.create_workspace('{\"business_name\":\"Host B\",\"owner_name\":\"Other\",\"property_name\":\"Other stay\"}') id")).rows[0].id;
  await t.test('cross-workspace versions and writes are denied',async()=>{
   assert.equal((await db.query('select count(*)::int n from public.form_versions where workspace_id=$1',[wsA])).rows[0].n,0);
   await assert.rejects(save(randomUUID(),config,false,[],null,wsA),/not_authorized/);
   await assert.rejects(db.query('insert into public.properties(workspace_id,name,form_id) values($1,$2,$3)',[wsB,'Cross workspace',first]),/foreign key/);
  });
  await db.exec('reset role');await db.query("insert into public.workspace_members(workspace_id,user_id,role) values($1,$2,'viewer')",[wsA,viewer]);await act(viewer);
  await assert.rejects(save(randomUUID()),/not_authorized/);
  await act(ownerA);
  await t.test('all-properties mode and default are distinct and conflict safe',async()=>{
   // Release explicit claims first, including the legacy onboarding form.
   await save(legacy.id,config,false,[],legacy.revision);
   f=await save(first,changed,false,[],f.revision);
   const all=await save(second,config,true,[]);const allVersion=await publish(second,all.revision);
   const future=(await db.query('insert into public.properties(workspace_id,name) values($1,$2) returning id',[wsA,'Future property'])).rows[0].id;
   await assert.rejects(save(first,config,false,[future],f.revision),/form_assignment_conflict/);
   const futureBooking=(await db.query("insert into public.bookings(workspace_id,property_id,arrival,departure,lead_name,lead_email) values($1,$2,current_date+1,current_date+2,'Guest','a@example.test') returning *",[wsA,future])).rows[0];
   await db.exec('set role anon');assert.equal((await get(futureBooking.checkin_code)).form_version_id,allVersion.id);await act(ownerA);
   await db.query('select public.form_set_default($1,$2)',[wsA,first]);
   await assert.rejects(db.query('select public.form_delete($1,$2)',[wsA,first]),/replace_default/);
   await save(second,config,false,[],all.revision);
   const other=(await db.query("insert into public.bookings(workspace_id,property_id,arrival,departure,lead_name,lead_email) values($1,$2,current_date+1,current_date+2,'Guest','a@example.test') returning *",[wsA,props[1]])).rows[0];
   await db.exec('set role anon');assert.equal((await get(other.checkin_code)).form_version_id,v2.id);assert.equal(await get('bad'),null);await act(ownerA);
  });
  await t.test('revoked/expired tokens fail closed, and private legacy RPCs cannot bypass wrappers',async()=>{
   await db.exec('reset role');await db.query('update public.bookings set guest_access_revoked_at=now() where id=$1',[booking.id]);await db.exec('set role anon');
   assert.equal(await get(booking.checkin_code),null);
   assert.equal((await db.query('select private.checkin_upload_allowed($1) allowed',[booking.checkin_code+'/'+randomUUID()+'.jpg'])).rows[0].allowed,false);
   await assert.rejects(db.query('select public.checkin_submit($1,$2)',[booking.checkin_code,{answers:{}}]),/invalid_link/);
   await assert.rejects(db.query('select public.checkin_get_legacy($1)',[booking.checkin_code]),/permission denied/);
   await db.exec('reset role');await db.query("update public.bookings set guest_access_revoked_at=null,guest_access_expires_at=now()-interval '1 second' where id=$1",[booking.id]);await db.exec('set role anon');
   assert.equal(await get(booking.checkin_code),null);
  });
 }finally{await db.close();}
});
