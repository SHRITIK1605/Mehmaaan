import {test}from'node:test';
import assert from'node:assert/strict';
import {reconcileAccount}from'../../src/backend/account.ts';
test('background session polling preserves editor identity while confirmed revocation clears access',()=>{
 const current={user:{id:'user',email:'host@example.test'},memberships:[{workspace_id:'b',role:'staff'},{workspace_id:'a',role:'manager'}]};
 assert.equal(reconcileAccount(current,{...current,memberships:[...current.memberships].reverse()}),current);
 assert.notEqual(reconcileAccount(current,{...current,memberships:[]}),current);
 assert.deepEqual(reconcileAccount(current,{user:null}),{user:null});
});
