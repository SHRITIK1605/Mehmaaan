import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
// Disposable PostgreSQL engine, not a live Supabase integration test. Bootstrap
// only the pre-existing tables/helpers required by this forward migration.
test('outbox SQL: leases, uniqueness, immutable payloads, RLS, retries and acceptance', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema private; grant usage on schema private to authenticated;
      create table public.workspaces(id uuid primary key);
      create table public.bookings(id uuid, workspace_id uuid, unique(id,workspace_id));
      create function private.is_member(ws uuid) returns boolean language sql stable as
        $$ select ws::text = current_setting('app.test_workspace',true) $$;
    `);
    await db.exec(await readFile(new URL('../../supabase/migrations/20261223190000_email_outbox.sql',import.meta.url),'utf8'));
    const a='00000000-0000-0000-0000-000000000001', b='00000000-0000-0000-0000-000000000002';
    await db.query('insert into public.workspaces values ($1),($2)',[a,b]);
    const insert = (ws,event) => db.query(`insert into public.email_outbox(workspace_id,event_key,kind,envelope) values($1,$2,'welcome','{"from":"host@example.com"}') returning id`,[ws,event]);
    const one=(await insert(a,'event-1')).rows[0].id;
    await assert.rejects(insert(a,'event-1'),/duplicate/);
    await insert(b,'event-1');
    await assert.rejects(db.query('update public.email_outbox set envelope=$1 where id=$2',['{}',one]),/immutable_email_payload/);
    await db.exec(`set role authenticated; set app.test_workspace='${a}'`);
    assert.equal((await db.query('select id from public.email_outbox')).rows.length,1);
    await assert.rejects(db.query('select envelope from public.email_outbox'),/permission denied/);
    await assert.rejects(db.query('select * from public.email_claim(3)'),/permission denied/);
    await assert.rejects(insert(a,'unauthorized'),/permission denied/);
    await db.exec('reset role');
    const claimed=(await db.query('select * from public.email_claim(3)')).rows;
    assert.equal(claimed.length,2);assert.equal((await db.query('select * from public.email_claim(3)')).rows.length,0);
    const first=claimed.find((x)=>x.id===one);
    await assert.rejects(db.query('select public.email_complete($1,$2,null,true,$3)',[one,'00000000-0000-0000-0000-000000000000','test']),/stale_email_lease/);
    await db.query('select public.email_complete($1,$2,$3,false,null)',[one,first.lease_token,'provider-accepted']);
    assert.equal((await db.query('select status from public.email_outbox where id=$1',[one])).rows[0].status,'accepted');
    const second=claimed.find((x)=>x.id!==one);
    await db.query('select public.email_complete($1,$2,null,true,$3)',[second.id,second.lease_token,'provider_http_429']);
    assert.equal((await db.query('select * from public.email_claim(3)')).rows.length,0);
    await db.query("update public.email_outbox set available_at=now()-interval '1 second', first_attempt_at=now()-interval '24 hours' where id=$1",[second.id]);
    assert.equal((await db.query('select * from public.email_claim(3)')).rows.length,0);
    assert.equal((await db.query('select status from public.email_outbox where id=$1',[second.id])).rows[0].status,'needs_review');
    const third=(await insert(a,'event-3')).rows[0].id;
    const old=(await db.query('select * from public.email_claim(1)')).rows[0];
    await db.query("update public.email_outbox set lease_until=now()-interval '1 second' where id=$1",[third]);
    const renewed=(await db.query('select * from public.email_claim(1)')).rows[0];
    assert.notEqual(renewed.lease_token,old.lease_token);assert.equal(renewed.attempts,2);
    await assert.rejects(db.query('select public.email_complete($1,$2,$3,false,null)',[third,old.lease_token,'old-provider']),/stale_email_lease/);
  } finally { await db.close(); }
});
