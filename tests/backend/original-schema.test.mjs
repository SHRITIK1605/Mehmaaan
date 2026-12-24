import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase,sqlFile } from './helpers/database.mjs';
import { parseBaseline } from '../../scripts/backend/db-baseline.mjs';
test('original unchanged 61-observation suite in isolated PostgreSQL with Auth/Storage scaffolds', async()=>{
  const db=await createDatabase();
  try {
    let message;
    try { await db.exec(await sqlFile('supabase/tests/db_tests.sql')); }
    catch(error) { message=error.message; }
    const report=parseBaseline(message??'',3);
    assert.deepEqual(report.failed,[]); assert.equal(report.passed,61);
    assert.equal((await db.query('select count(*)::int n from auth.users')).rows[0].n,0);
  } finally { await db.close(); }
});
