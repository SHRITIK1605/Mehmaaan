import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emailKinds, emailEnvelope } from '../../api/_lib/email-templates.js';
import { assertNoPublicSecrets, emailConfig } from '../../api/_lib/server-config.js';
import { drainEmailQueue, sendEmail, database } from '../../api/_lib/email-worker.js';
import { authorized } from '../../api/jobs/email.js';
const config = { url: 'https://test.supabase.co', key: 'private', resendKey:'test' };
const envelope = () => emailEnvelope({ kind:'welcome', name:'Guest', actionUrl:'https://example.com/app', appOrigin:'https://example.com', from:'host@example.com', to:'guest@example.com' });
const row = { id:'outbox-1', lease_token:'lease-1', envelope:envelope() };
test('all seven templates provide plain text and escaped responsive HTML', () => {
  assert.equal(emailKinds.length,7);
  for (const kind of emailKinds) {
    const email = emailEnvelope({ kind, name:'<script> & "Guest"', actionUrl:'https://example.com/checkin/code?a=1&b=2', appOrigin:'https://example.com', from:'host@example.com', to:'guest@example.com' });
    assert.match(email.html,/&lt;script&gt;/); assert.doesNotMatch(email.html,/<script>/); assert.match(email.html,/viewport/); assert.match(email.text,/https:\/\/example.com/);
  }
});
test('untrusted links, recipients and unknown templates rejected', () => {
  for (const actionUrl of ['javascript:alert(1)', 'https://evil.example/', 'https://me:secret@example.com/']) assert.throws(() => emailEnvelope({ kind:'welcome', actionUrl, appOrigin:'https://example.com', from:'host@example.com', to:'guest@example.com' }));
  assert.throws(() => emailEnvelope({ kind:'evil' }));
  assert.throws(() => emailEnvelope({ kind:'welcome', from:'a@example.com\r\nbcc:x@example.com', to:'x@example.com' }));
});
test('server secrets cannot use VITE_ and sending is opt-in', () => {
  for (const key of ['VITE_SUPABASE_SERVER_KEY','VITE_SUPABASE_SERVER_SECRET','VITE_SUPABASE_SERVICE_ROLE_KEY','VITE_R2_ACCESS_KEY_ID','VITE_RESEND_API_KEY','VITE_DATABASE_URL']) assert.throws(() => assertNoPublicSecrets({[key]:'x'}));
  assert.throws(() => emailConfig({}),/disabled/);
  const env = { APP_ENV:'preview', EMAIL_DELIVERY_ENABLED:'true', SUPABASE_URL:'https://example.supabase.co', SUPABASE_SERVER_KEY:'s', RESEND_API_KEY:'r', EMAIL_JOB_TOKEN:'x'.repeat(32) };
  assert.equal(emailConfig(env).appEnv,'preview');
  assert.throws(() => emailConfig({...env, SUPABASE_URL:'http://example.com'}));
});
test('job authentication requires the exact bearer token', () => {
  assert.equal(authorized('Bearer secret','secret'),true); assert.equal(authorized('Bearer wrong!','secret'),false); assert.equal(authorized(undefined,'secret'),false);
});
test('provider receives frozen envelope and stable idempotency key', async () => {
  const calls=[];
  const f=async (url,opts) => {calls.push([url,opts]);return new Response(JSON.stringify({id:'provider-1'}));};
  assert.equal(await sendEmail(row,config,f),'provider-1'); await sendEmail(row,config,f);
  assert.equal(calls[0][1].headers['Idempotency-Key'],calls[1][1].headers['Idempotency-Key']);
  assert.deepEqual(JSON.parse(calls[0][1].body),row.envelope);
});
async function run(response, ackFails=false) {
  const calls=[];
  const rpc=async (name,body) => {calls.push([name,body]); if(name==='email_claim')return[row]; if(ackFails)throw Error('db offline'); return {};};
  const counts=await drainEmailQueue(config,{rpc,fetcher:async()=>{if(response instanceof Error)throw response;return response;}});
  return {counts,calls};
}
test('acceptance is recorded only for provider success with an ID',async()=>{
  const r=await run(new Response(JSON.stringify({id:'accepted-id'})));
  assert.equal(r.counts.accepted,1); assert.equal(r.calls[1][1].p_provider_id,'accepted-id');
  const bad=await run(new Response('{}')); assert.equal(bad.counts.accepted,0); assert.equal(bad.counts.deferred,1);
});
test('429, 5xx and transport failure defer; permanent rejection fails',async()=>{
  for(const response of [new Response('{}',{status:429}),new Response('{}',{status:503}),new Error('timeout')]) {
    const r=await run(response);assert.equal(r.counts.deferred,1);assert.equal(r.counts.accepted,0);
    assert.equal(r.calls[1][1].p_retry,true);
  }
  const r=await run(new Response('{}',{status:422}));assert.equal(r.counts.failed,1);assert.equal(r.calls[1][1].p_retry,false);
});
test('database acknowledgement failure never reclassifies provider acceptance',async()=>{
  const r=await run(new Response(JSON.stringify({id:'accepted-id'})),true);
  assert.equal(r.counts.accepted,1);assert.equal(r.counts.acknowledgementFailures,1);assert.equal(r.calls.length,2);
});
test('provider diagnostics never persist response bodies containing personal data',async()=>{
  const r=await run(new Response('guest@example.com private',{status:500}));
  assert.equal(r.calls[1][1].p_error,'provider_http_500');
});

test('opaque Supabase secret keys use apikey, legacy JWT keys also use bearer', async () => {
  for (const key of ['sb_secret_test', 'legacy.jwt.key']) {
    let headers;
    const rpc=database({...config,key},async (_url,opts)=>{headers=opts.headers;return new Response('[]');});
    await rpc('email_claim',{p_limit:3});
    assert.equal(headers.apikey,key);
    assert.equal(headers.Authorization,key.startsWith('sb_secret_')?undefined:`Bearer ${key}`);
  }
});
