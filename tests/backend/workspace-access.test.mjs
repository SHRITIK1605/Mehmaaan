import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createDatabase,sqlFile} from './helpers/database.mjs';
const migrations=['20261223190000_email_outbox.sql','20261224100000_form_versions.sql','20261224110000_auth_roles.sql','20261224120000_workspace_access.sql'];
async function setup(){
 const db=await createDatabase();
 try{for(const f of migrations)await db.exec(await sqlFile('supabase/migrations/'+f));}catch(e){await db.close();throw e;}
 const act=async(id)=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,role:'authenticated'})]);await db.exec('set role authenticated');};
 const user=async(confirmed=true)=>{await db.exec('reset role');const id=randomUUID();await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,$3)',[id,`${id}@example.test`,confirmed?new Date():null]);return id;};
 return {db,act,user};
}
test('Phase 3 properties, invitations, membership and ownership remain isolated',async(t)=>{
 const {db,act,user}=await setup();try{
 const owner=await user(),staff=await user(),manager=await user(),other=await user(),unverified=await user(false);
 await act(owner);
 const create=async(key=randomUUID())=>(await db.query("select public.workspace_create('{\"business_name\":\"Host\",\"owner_name\":\"Owner\",\"property_name\":\"First property\"}',$1) id",[key])).rows[0].id;
 const key=randomUUID(),ws=await create(key);assert.equal(await create(key),ws);
 const ws2=await create();assert.notEqual(ws,ws2);
 const a=(await db.query('select id from public.properties where workspace_id=$1',[ws])).rows[0].id;
 const b=(await db.query("insert into public.properties(workspace_id,name) values($1,'Second') returning id",[ws])).rows[0].id;
 const foreignProp=(await db.query('select id from public.properties where workspace_id=$1',[ws2])).rows[0].id;
 const booking=async(prop)=>(await db.query("insert into public.bookings(workspace_id,property_id,arrival,departure,lead_name,lead_email) values($1,$2,current_date+1,current_date+2,'Guest','guest@example.test') returning *",[ws,prop])).rows[0];
 const ba=await booking(a),bb=await booking(b);
 const invite=async(uid,role='staff',props=[a])=>(await db.query('select public.workspace_invite($1,$2,$3,$4) i',[ws,`${uid}@example.test`,role,props])).rows[0].i;
 const accept=async(token)=>(await db.query('select public.workspace_invite_accept($1) ws',[token])).rows[0].ws;
 await t.test('invitations hash tokens, reject wrong and unverified identities, reject cross-workspace assignments',async()=>{
  await assert.rejects(invite(staff,'staff',[foreignProp]),/invalid_properties/);
  const i=await invite(staff);assert.match(i.token,/^[0-9a-f]{64}$/);
  await assert.rejects(db.query('select token_hash from public.workspace_invitations'),/permission denied/);
  await assert.rejects(invite(staff),/unique/);
  await act(other);await assert.rejects(accept(i.token),/invalid_invitation/);
  await act(staff);assert.equal(await accept(i.token),ws);assert.equal(await accept(i.token),ws);
  await act(owner);const uv=await invite(unverified);await act(unverified);await assert.rejects(accept(uv.token),/invalid_invitation/);
 });
 await t.test('staff only sees assigned properties/bookings and cannot move bookings or escalate',async()=>{
  await act(staff);
  assert.deepEqual((await db.query('select id from public.properties')).rows.map(x=>x.id),[a]);
  assert.deepEqual((await db.query('select id from public.bookings')).rows.map(x=>x.id),[ba.id]);
  assert.equal((await db.query('select count(*)::int n from public.workspace_members')).rows[0].n,1);
  await assert.rejects(db.query("update public.bookings set property_id=$1 where id=$2",[b,ba.id]),/row-level security/);
  await assert.rejects(db.query("select public.booking_action($1,'send','{\"channel\":\"email\"}')",[bb.id]),/booking_not_found/);
  await db.query("select public.booking_action($1,'send','{\"channel\":\"email\"}')",[ba.id]);
  await assert.rejects(db.query("select public.member_update($1,$2,'manager','{}')",[ws,staff]),/not_authorized/);
  await assert.rejects(db.query("insert into public.member_properties values($1,$2,$3,now())",[ws,staff,b]),/permission denied/);
  assert.equal((await db.query("update public.properties set rules='No' returning id")).rows.length,0);
 });
 await t.test('revocation immediately removes row/RPC/document access',async()=>{
  await act(owner);await db.query("select public.member_update($1,$2,'staff','{}')",[ws,staff]);
  await act(staff);assert.equal((await db.query('select count(*)::int n from public.bookings')).rows[0].n,0);
  assert.equal((await db.query('select private.doc_readable($1) ok',[ba.checkin_code+'/'+randomUUID()+'.jpg'])).rows[0].ok,false);
  await act(owner);await db.query('select public.member_remove($1,$2)',[ws,staff]);
  await act(staff);assert.equal((await db.query('select count(*)::int n from public.workspaces')).rows[0].n,0);
 });
 await t.test('manager cannot grant administrator, remove owner, or accept revoked invitations',async()=>{
  await act(owner);const i=await invite(manager,'manager',[]);await act(manager);await accept(i.token);
  await assert.rejects(invite(other,'manager'),/not_authorized/);
  await assert.rejects(db.query('select public.member_remove($1,$2)',[ws,owner]),/not_authorized/);
  const s=await invite(staff);await db.query('select public.workspace_invite_revoke($1,$2)',[ws,s.id]);
  await act(staff);await assert.rejects(accept(s.token),/invalid_invitation/);
 });
 await t.test('expired or demoted-inviter invitations do not grant access',async()=>{
  await act(manager);const i=await invite(other);
  await act(owner);await db.query("select public.member_update($1,$2,'viewer','{}')",[ws,manager]);
  await act(other);await assert.rejects(accept(i.token),/invalid_invitation/);
  await act(owner);await db.query('select public.workspace_invite_revoke($1,$2)',[ws,i.id]);const expired=await invite(other);
  await db.exec('reset role');await db.query("update public.workspace_invitations set created_at=now()-interval '8 days',expires_at=now()-interval '1 day' where id=$1",[expired.id]);
  await act(other);await assert.rejects(accept(expired.token),/invalid_invitation/);
 });
 await t.test('only nominated member can consent to ownership transfer, old owner becomes administrator',async()=>{
  await act(owner);await db.query('select public.workspace_transfer_request($1,$2)',[ws,manager]);
  await act(other);await assert.rejects(db.query('select public.workspace_transfer_accept($1)',[ws]),/not_authorized/);
  await act(manager);await db.query('select public.workspace_transfer_accept($1)',[ws]);
  const members=(await db.query('select user_id,role from public.workspace_members where workspace_id=$1',[ws])).rows;
  assert.equal(members.find(x=>x.user_id===owner).role,'manager');assert.equal(members.find(x=>x.user_id===manager).role,'owner');
  assert.equal((await db.query("select count(*)::int n from public.workspace_audit where workspace_id=$1 and action='ownership_transferred'",[ws])).rows[0].n,1);
 });
 }finally{await db.close();}
});

test('unchanged original baseline also passes after the Phase 3 access migration',async()=>{
 const {db}=await setup();try{
  const {parseBaseline}=await import('../../scripts/backend/db-baseline.mjs');
  let report;try{await db.exec(await sqlFile('supabase/tests/db_tests.sql'));}catch(e){report=e.message;}
  assert.deepEqual(parseBaseline(report??'',3).failed,[]);
 }finally{await db.close();}
});

test('Property Manager edits only assigned property details and cannot create properties or change workspace settings',async()=>{
 const {db,act,user}=await setup();try{
  const owner=await user(),manager=await user();await act(owner);
  const ws=(await db.query("select public.workspace_create('{\"business_name\":\"Host\",\"owner_name\":\"Owner\",\"property_name\":\"First\"}',$1) id",[randomUUID()])).rows[0].id;
  const a=(await db.query('select id from public.properties where workspace_id=$1',[ws])).rows[0].id;
  const b=(await db.query("insert into public.properties(workspace_id,name) values($1,'Other') returning id",[ws])).rows[0].id;
  const invite=(await db.query("select public.workspace_invite($1,$2,'property_manager',$3) i",[ws,`${manager}@example.test`,[a]])).rows[0].i;
  await act(manager);await db.query('select public.workspace_invite_accept($1)',[invite.token]);
  assert.equal((await db.query("update public.properties set rules='Property rule',address='Guest address' where id=$1 returning id",[a])).rows.length,1);
  assert.equal((await db.query("update public.properties set rules='Wrong property' where id=$1 returning id",[b])).rows.length,0);
  assert.equal((await db.query("update public.workspaces set name='Wrong workspace settings' where id=$1 returning id",[ws])).rows.length,0);
  await assert.rejects(db.query("insert into public.properties(workspace_id,name) values($1,'Not allowed')",[ws]),/row-level security/);
 }finally{await db.close();}
});
