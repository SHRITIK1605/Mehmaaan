import {createServerClient,parseCookieHeader,serializeCookieHeader} from '@supabase/ssr';
import {assertNoPublicSecrets} from './server-config.js';
export function authConfig(env=process.env){
 assertNoPublicSecrets(env);
 const app=new URL(env.APP_URL||'');const database=new URL(env.SUPABASE_URL||'');
 if(app.username||app.password||app.search||app.hash||!(app.protocol==='https:'||(app.protocol==='http:'&&['localhost','127.0.0.1'].includes(app.hostname))))throw new Error('Invalid APP_URL');
 if(database.protocol!=='https:'||database.username||database.password||database.pathname!=='/'||database.search||database.hash)throw new Error('Invalid database origin');
 if(!env.SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_'))throw new Error('Publishable key required');
 return {appUrl:app.href.replace(/\/$/,''),origin:app.origin,url:database.origin,key:env.SUPABASE_PUBLISHABLE_KEY,secure:app.protocol==='https:'};
}
export function sessionClient(req,res,config,factory=createServerClient){
 return factory(config.url,config.key,{
  cookieOptions:{httpOnly:true,secure:config.secure,sameSite:'lax',path:'/'},
  cookies:{
   getAll:()=>parseCookieHeader(req.headers.cookie||'').map(({name,value})=>({name,value:value??''})),
   setAll:(items,headers)=>{
    const existing=res.getHeader('Set-Cookie')||[];
    res.setHeader('Set-Cookie',[...(Array.isArray(existing)?existing:[existing]),...items.map(({name,value,options})=>serializeCookieHeader(name,value,{...options,httpOnly:true,secure:config.secure,sameSite:'lax',path:'/'}))]);
    for(const [name,value] of Object.entries(headers||{}))res.setHeader(name,value);
   },
  },
 });
}
export function privateResponse(res){res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('Pragma','no-cache');res.setHeader('Vary','Cookie');res.setHeader('X-Content-Type-Options','nosniff');}
export function validMutation(req,config){return req.headers.origin===config.origin&&String(req.headers['content-type']||'').split(';')[0]==='application/json';}
export function requestBody(req){
 const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
 if(!body||typeof body!=='object'||Array.isArray(body)||Buffer.byteLength(JSON.stringify(body))>16000)throw new Error('Invalid request');
 return body;
}
export async function identity(client){const {data,error}=await client.auth.getUser();return error?null:data.user;}
export const uuid=(value)=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
