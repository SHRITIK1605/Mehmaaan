import {authConfig,sessionClient,privateResponse,validMutation,requestBody,identity,pendingInvitation,rememberInvitation} from './_lib/auth-server.js';
export function authHandler({config=authConfig,clientFor=sessionClient}={}){return async(req,res)=>{
 privateResponse(res);
 if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'Method not allowed.'});}
 let cfg;try{cfg=config();}catch{return res.status(503).json({error:'Account access is not configured yet.'});}
 if(req.method==='POST'&&!validMutation(req,cfg))return res.status(403).json({error:'Request origin is not allowed.'});
 try{
  const client=clientFor(req,res,cfg);
  if(req.method==='GET'){
   const user=await identity(client);if(!user)return res.status(200).json({user:null,pendingInvite:Boolean(pendingInvitation(req))});
   const memberships=await client.from('workspace_members').select('workspace_id,role').eq('user_id',user.id);
   if(memberships.error)throw memberships.error;
   const profile=await client.from('user_profiles').select('display_name').eq('user_id',user.id);
   if(profile.error)throw profile.error;
   return res.status(200).json({user:{id:user.id,email:user.email,displayName:profile.data?.[0]?.display_name||''},memberships:memberships.data,pendingInvite:Boolean(pendingInvitation(req))});
  }
  const p=requestBody(req);let result;
  const callback=cfg.appUrl+'/auth/callback';
  const email=typeof p.email==='string'?p.email.trim().toLowerCase():'';
  const password=typeof p.password==='string'?p.password:'';
  if(['login','signup','reset'].includes(p.action)&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254))return res.status(400).json({error:'Enter a valid email address.'});
  if(['login','signup','password'].includes(p.action)&&(password.length<(p.action==='login'?1:12)||password.length>128))return res.status(400).json({error:'Use a password between 12 and 128 characters.'});
  switch(p.action){
   case 'rememberInvitation':
    if(typeof p.token!=='string'||!/^[0-9a-f]{64}$/.test(p.token))return res.status(400).json({error:'Invalid invitation link.'});
    rememberInvitation(res,p.token,cfg);return res.status(200).json({ok:true});

   case 'login':result=await client.auth.signInWithPassword({email,password});break;
   case 'signup':
    result=await client.auth.signUp({email,password,options:{emailRedirectTo:callback+'?flow=verify'}});
    // Avoid exposing account existence through provider-specific results/errors.
    if(result.error)return res.status(200).json({message:'Check your email to verify your account, or sign in if you already have one.'});
    return res.status(200).json({message:'Check your email to verify your account, or sign in if you already have one.'});
   case 'reset':
    await client.auth.resetPasswordForEmail(email,{redirectTo:callback+'?flow=recovery'});
    return res.status(200).json({message:'If an account exists, a recovery email will arrive shortly.'});
   case 'google':
    result=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback,skipBrowserRedirect:true}});
    if(result.error||!result.data.url)throw result.error||new Error('OAuth unavailable');
    // Only redirect to the configured project's authorization endpoint.
    if(new URL(result.data.url).origin!==cfg.url)throw new Error('Invalid OAuth destination');
    return res.status(200).json({url:result.data.url});
   case 'callback':
    if(typeof p.code!=='string'||!p.code||p.code.length>2048)return res.status(400).json({error:'Invalid sign-in callback.'});
    result=await client.auth.exchangeCodeForSession(p.code);break;
   case 'password':
    if(!await identity(client))return res.status(401).json({error:'Please sign in again.'});
    result=await client.auth.updateUser({password});break;
   case 'profile':{
    const user=await identity(client);if(!user)return res.status(401).json({error:'Please sign in again.'});
    if(typeof p.displayName!=='string'||p.displayName.trim().length<1||p.displayName.length>120)return res.status(400).json({error:'Enter a name between 1 and 120 characters.'});
    const saved=await client.from('user_profiles').update({display_name:p.displayName.trim()}).eq('user_id',user.id).select('user_id');
    if(saved.error||saved.data?.length!==1)throw saved.error||new Error('Profile not found');
    return res.status(200).json({ok:true});
   }
   case 'logout':result=await client.auth.signOut({scope:'local'});break;
   default:return res.status(400).json({error:'Unknown account action.'});
  }
  if(result.error)return res.status(400).json({error:p.action==='login'?'Sign-in failed. Check your email and password, and verify your email.':'Account action failed. Please try again.'});
  return res.status(200).json({ok:true,pendingInvite:Boolean(pendingInvitation(req))});
 }catch{return res.status(503).json({error:'Account access is temporarily unavailable. Please try again.'});}
};}
export default authHandler();
