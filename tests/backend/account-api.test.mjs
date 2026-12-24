import {test} from 'node:test';
import assert from 'node:assert/strict';
import {authHandler} from '../../api/auth.js';
import {workspaceHandler} from '../../api/workspaces.js';
import {authConfig,sessionClient} from '../../api/_lib/auth-server.js';
const cfg={appUrl:'https://app.example.test/mehmaaan',origin:'https://app.example.test',url:'https://db.example.test',key:'sb_publishable_test',secure:true};
function response(){const headers={};return {headers,statusCode:200,getHeader:n=>headers[n],setHeader(n,v){headers[n]=v;},status(n){this.statusCode=n;return this;},json(value){this.body=value;return this;}};}
function request(body,extra={}){return {method:body?'POST':'GET',headers:{origin:cfg.origin,'content-type':'application/json'},body,...extra};}
function fake(){const calls=[];const auth={getUser:async()=>({data:{user:{id:'user',email:'user@example.test'}},error:null})};for(const name of ['signInWithPassword','signUp','resetPasswordForEmail','exchangeCodeForSession','updateUser','signOut'])auth[name]=async(...args)=>{calls.push([name,...args]);return {data:{session:{access_token:'DO_NOT_RETURN',refresh_token:'DO_NOT_RETURN'}},error:null};};auth.signInWithOAuth=async args=>{calls.push(['signInWithOAuth',args]);return {data:{url:cfg.url+'/auth/v1/authorize?provider=google'},error:null};};return {calls,client:{auth,from:()=>({select:()=>({eq:async()=>({data:[{workspace_id:'w',role:'staff'}],error:null})})}),rpc:async(name,args)=>{calls.push([name,args]);return {data:'workspace',error:null};}}};}
test('account API rejects cross-origin/oversized requests and never returns authentication tokens',async()=>{
 const {client,calls}=fake(),handler=authHandler({config:()=>cfg,clientFor:()=>client});
 for(const req of [request({action:'logout'},{headers:{origin:'https://evil.test','content-type':'application/json'}}),request({action:'logout'},{headers:{origin:cfg.origin,'content-type':'text/plain'}})]){const res=response();await handler(req,res);assert.equal(res.statusCode,403);}
 assert.equal(calls.length,0);
 const res=response();await handler(request({action:'login',email:'USER@example.test',password:'existing-password'}),res);
 assert.equal(res.statusCode,200);assert.deepEqual(res.body,{ok:true});assert.equal(res.headers['Cache-Control'],'private, no-store, max-age=0');
 assert.deepEqual(calls[0],['signInWithPassword',{email:'user@example.test',password:'existing-password'}]);
 const huge=response();await handler(request({action:'login',email:'a'.repeat(20000)}),huge);assert.notEqual(huge.statusCode,200);
});
test('recovery requires verified server identity and uses the approved redirect; OAuth does not redirect off-provider',async()=>{
 const {client,calls}=fake(),handler=authHandler({config:()=>cfg,clientFor:()=>client});
 let res=response();await handler(request({action:'reset',email:'user@example.test'}),res);assert.equal(res.statusCode,200);assert.equal(calls[0][2].redirectTo,cfg.appUrl+'/auth/callback?flow=recovery');
 client.auth.getUser=async()=>({data:{user:null},error:{message:'expired'}});
 res=response();await handler(request({action:'password',password:'strong-new-password'}),res);assert.equal(res.statusCode,401);assert.equal(calls.length,1);
 client.auth.signInWithOAuth=async()=>({data:{url:'https://evil.test'},error:null});res=response();await handler(request({action:'google'}),res);assert.equal(res.statusCode,503);
});
test('server sessions enforce HttpOnly Secure SameSite cookies and preserve refresh headers',()=>{
 let options;const res=response();sessionClient(request(),res,cfg,(_u,_k,opts)=>{options=opts;return {};});
 options.cookies.setAll([{name:'sb-auth',value:'sensitive',options:{httpOnly:false,secure:false,path:'/bad'}}],{'Cache-Control':'private, no-store'});
 assert.match(res.headers['Set-Cookie'][0],/HttpOnly/);assert.match(res.headers['Set-Cookie'][0],/Secure/);assert.match(res.headers['Set-Cookie'][0],/SameSite=Lax/);assert.match(res.headers['Set-Cookie'][0],/Path=\//);
 assert.throws(()=>authConfig({APP_URL:'http://evil.test',SUPABASE_URL:cfg.url,SUPABASE_PUBLISHABLE_KEY:cfg.key}));
});
test('workspace API uses request identity, ignores supplied roles, and only invokes allowlisted RPCs',async()=>{
 const {client,calls}=fake(),handler=workspaceHandler({config:()=>cfg,clientFor:()=>client});let res=response();
 await handler(request({action:'member',role:'owner',args:{p_workspace:'ws',p_user:'user',p_role:'staff',p_properties:[],service_role:'SECRET'}}),res);
 assert.equal(res.statusCode,200);assert.deepEqual(calls[0],['member_update',{p_workspace:'ws',p_user:'user',p_role:'staff',p_properties:[]}]);
 res=response();await handler(request({action:'execute_sql',args:{sql:'select 1'}}),res);assert.equal(res.statusCode,400);
 client.auth.getUser=async()=>({data:{user:null},error:null});res=response();await handler(request({action:'accept',args:{p_token:'token'}}),res);assert.equal(res.statusCode,401);assert.equal(calls.length,1);
});
