import{test}from'node:test';
import assert from'node:assert/strict';
import{createDatabase,sqlFile}from'./helpers/database.mjs';
test('portable staging security suite reaches all 27 checks and rolls back every fixture',async()=>{
 const db=await createDatabase();try{
 for(const f of ['20261223190000_email_outbox.sql','20261224100000_form_versions.sql','20261224110000_auth_roles.sql','20261224120000_workspace_access.sql'])await db.exec(await sqlFile('supabase/migrations/'+f));
 let result;try{await db.exec(await sqlFile('supabase/tests/phase3_security.sql'));}catch(e){result=e.message;}
 assert.match(result??'',/PHASE3 SECURITY RESULTS \(rolled back\)/);
 const lines=result.split('\n').filter(s=>/^S\d{2}\b/.test(s));assert.equal(lines.length,27);assert.equal(new Set(lines.map(s=>s.slice(0,3))).size,27);
 assert.deepEqual(lines.filter(s=>!s.endsWith(': true')),[]);
 assert.equal((await db.query('select count(*)::int n from auth.users')).rows[0].n,0);
 assert.equal((await db.query('select count(*)::int n from public.workspace_invitations')).rows[0].n,0);
 }finally{await db.close();}
});
