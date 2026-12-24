import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baselineTarget, parseBaseline } from '../../scripts/backend/db-baseline.mjs';
const env = { TEST_DATABASE_VERIFIED_NONPRODUCTION:'true', TEST_DATABASE_PROJECT_REF:'a'.repeat(20), PRODUCTION_SUPABASE_PROJECT_REF:'b'.repeat(20), TEST_DATABASE_URL:`postgresql://postgres:pass@db.${'a'.repeat(20)}.supabase.co/postgres` };
const report=()=>`ERROR: TEST RESULTS (rolled back)\n${Array.from({length:61},(_,i)=>`T${String(i+1).padStart(2,'0')} observation: true`).join('\n')}`;
test('baseline requires a distinct explicitly approved non-production database',()=>{
  assert.equal(new URL(baselineTarget(env)).searchParams.get('sslmode'),'verify-full');
  for(const update of [{TEST_DATABASE_VERIFIED_NONPRODUCTION:'false'},{PRODUCTION_SUPABASE_PROJECT_REF:'a'.repeat(20)},{TEST_DATABASE_URL:'postgres://postgres:pass@evil.example/postgres'}]) assert.throws(()=>baselineTarget({...env,...update}));
});
test('baseline interprets expected rollback as report, not a successful psql exit',()=>{
  assert.equal(parseBaseline(report(),3).passed,61);
  assert.throws(()=>parseBaseline(report(),0));assert.throws(()=>parseBaseline('syntax error',3));
});
test('false, null and incomplete reports cannot pass',()=>{
  assert.equal(parseBaseline(report().replace('T01 observation: true','T01 observation: false'),3).failed.length,1);
  assert.equal(parseBaseline(report().replace('T02 observation: true','T02 observation: null'),3).failed.length,1);
  assert.throws(()=>parseBaseline(report().replace('T61','XXX'),3));
});

test('connection string cannot disable TLS verification',()=>{
  assert.throws(()=>baselineTarget({...env,TEST_DATABASE_URL:env.TEST_DATABASE_URL+'?sslmode=disable'}),/TLS/);
});

test('null/false in a label does not override a true observation',()=>{
  assert.equal(parseBaseline(report().replace('T27 observation: true','T27 invalid code returns null: true'),3).passed,61);
});
