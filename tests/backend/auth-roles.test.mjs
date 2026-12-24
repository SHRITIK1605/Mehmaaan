import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createDatabase,sqlFile} from './helpers/database.mjs';
import {parseBaseline} from '../../scripts/backend/db-baseline.mjs';
const migrations=['20261223190000_email_outbox.sql','20261224100000_form_versions.sql','20261224110000_auth_roles.sql'];
test('existing 61 checks still pass after form and role migrations',async()=>{
 const db=await createDatabase();try{
 for(const file of migrations)await db.exec(await sqlFile('supabase/migrations/'+file));
 let message;try{await db.exec(await sqlFile('supabase/tests/db_tests.sql'));}catch(e){message=e.message;}
 assert.deepEqual(parseBaseline(message??'',3).failed,[]);
 }finally{await db.close();}
});
test('viewer is read-only, frontdesk can book, membership removal hides preferences',async()=>{
 const db=await createDatabase();try{
 for(const file of migrations)await db.exec(await sqlFile('supabase/migrations/'+file));
 const owner=randomUUID(),viewer=randomUUID(),front=randomUUID();
 for(const id of [owner,viewer,front])await db.query('insert into auth.users(id,email) values($1,$2)',[id,`${id}@example.test`]);
 const act=async(id)=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,role:'authenticated'})]);await db.exec('set role authenticated');};
 await act(owner);const ws=(await db.query("select public.create_workspace('{\"business_name\":\"Host\",\"owner_name\":\"Owner\",\"property_name\":\"Stay\"}') id")).rows[0].id;
 const prop=(await db.query('select id from public.properties where workspace_id=$1',[ws])).rows[0].id;
 await db.exec('reset role');await db.query("insert into public.workspace_members values($1,$2,'viewer',now()),($1,$3,'frontdesk',now())",[ws,viewer,front]);
 await act(viewer);
 assert.equal((await db.query('select count(*)::int n from public.properties')).rows[0].n,1);
 await assert.rejects(db.query("insert into public.bookings(workspace_id,property_id,arrival,departure,lead_name,lead_email) values($1,$2,current_date+1,current_date+2,'Guest','guest@example.test')",[ws,prop]),/row-level security/);
 assert.equal((await db.query("update public.properties set name='Not allowed' returning id")).rows.length,0);
 await db.query('insert into public.user_preferences(user_id,workspace_id) values($1,$2)',[viewer,ws]);
 await act(front);const b=(await db.query("insert into public.bookings(workspace_id,property_id,arrival,departure,lead_name,lead_email) values($1,$2,current_date+1,current_date+2,'Guest','guest@example.test') returning id",[ws,prop])).rows[0].id;
 await db.query("select public.booking_action($1,'send','{\"channel\":\"email\"}')",[b]);
 await act(viewer);await assert.rejects(db.query("select public.booking_action($1,'cancel')",[b]),/booking_not_found/);
 await assert.rejects(db.query('select public.checkin_revoke($1)',[b]),/booking_not_found/);
 assert.equal((await db.query('select count(*)::int n from public.user_profiles')).rows[0].n,1);
 await db.exec('reset role');await db.query('delete from public.workspace_members where workspace_id=$1 and user_id=$2',[ws,viewer]);
 await act(viewer);assert.equal((await db.query('select count(*)::int n from public.user_preferences')).rows[0].n,0);
 }finally{await db.close();}
});
