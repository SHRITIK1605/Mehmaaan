import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authCallback,createAuthService} from '../../src/backend/auth.ts';
function fake() {
 const calls=[];
 const auth={};
 for(const method of ['signInWithOtp','signInWithOAuth','exchangeCodeForSession','signOut'])auth[method]=async(...args)=>{calls.push([method,...args]);return {error:null};};
 auth.getUser=async()=>({data:{user:{id:'user-a'}},error:null});
 const client={auth,from:()=>({select:()=>({eq:async(...args)=>{calls.push(['memberships',...args]);return {data:[{workspace_id:'ws-a',role:'viewer'}],error:null};}})}),rpc:async()=>({data:'ws-new',error:null})};
 return {client,calls};
}
test('PKCE callbacks preserve app base paths and reject unsafe origins',()=>{
 assert.equal(authCallback('https://example.com/mehmaaan'),'https://example.com/mehmaaan/auth/callback');
 assert.equal(authCallback('http://localhost:5173'),'http://localhost:5173/auth/callback');
 for(const u of ['javascript:alert(1)','http://example.com','https://user:pass@example.com'])assert.throws(()=>authCallback(u));
});
test('email and Google sign-in go through Supabase and the approved callback',async()=>{
 const {client,calls}=fake();const auth=createAuthService(client,'https://example.com');
 await auth.signInWithEmail(' OWNER@EXAMPLE.COM ');await auth.signInWithGoogle();await auth.completeCallback('auth-code');await auth.signOut();
 assert.equal(calls[0][1].email,'owner@example.com');assert.equal(calls[1][1].provider,'google');assert.equal(calls[1][1].options.redirectTo,'https://example.com/auth/callback');
 assert.deepEqual(calls[2],['exchangeCodeForSession','auth-code']);assert.equal(calls[3][1].scope,'local');
});
test('an authenticated user needs explicit workspace membership and an allowed role',async()=>{
 const {client,calls}=fake();const auth=createAuthService(client,'https://example.com');
 assert.equal((await auth.requireWorkspace('ws-a')).role,'viewer');
 await assert.rejects(auth.requireWorkspace('ws-other'),/do not have access/);
 await assert.rejects(auth.requireWorkspace('ws-a',['owner','manager']),/do not have access/);
 assert.deepEqual(calls[0],['memberships','user_id','user-a']);
});
test('failed identity verification cannot fall back to prototype access',async()=>{
 const {client}=fake();client.auth.getUser=async()=>({data:{user:null},error:{message:'provider internal detail'}});
 await assert.rejects(createAuthService(client,'https://example.com').access(),/sign in again/);
});
