import {authConfig,sessionClient,privateResponse,validMutation,requestBody,identity,uuid,pendingInvitation,rememberInvitation} from './_lib/auth-server.js';
// Explicitly allowlist RPCs. The request session and database permissions remain
// authoritative; this endpoint never uses a service-role key or trusts UI roles.
const actions={
 create:['workspace_create',['p','p_request']],
 invite:['workspace_invite',['p_workspace','p_email','p_role','p_properties']],
 accept:['workspace_invite_accept',['p_token']],
 revoke:['workspace_invite_revoke',['p_workspace','p_invitation']],
 member:['member_update',['p_workspace','p_user','p_role','p_properties']],
 remove:['member_remove',['p_workspace','p_user']],
 transfer:['workspace_transfer_request',['p_workspace','p_user']],
 acceptTransfer:['workspace_transfer_accept',['p_workspace']],
 cancelTransfer:['workspace_transfer_cancel',['p_workspace']],
};
export function workspaceHandler({config=authConfig,clientFor=sessionClient}={}){return async(req,res)=>{
 privateResponse(res);
 if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'Method not allowed.'});}
 let cfg;try{cfg=config();}catch{return res.status(503).json({error:'Workspace access is not configured yet.'});}
 if(req.method==='POST'&&!validMutation(req,cfg))return res.status(403).json({error:'Request origin is not allowed.'});
 try{
  const client=clientFor(req,res,cfg);
  if(!await identity(client))return res.status(401).json({error:'Please sign in again.'});
  if(req.method==='GET'){
   const ws=req.query?.workspace;
   if(ws&&!uuid(ws))return res.status(400).json({error:'Invalid workspace.'});
   const result=await client.from('workspaces').select('id,name,business_type,owner_name,timezone,phone,email');
   if(result.error)throw result.error;
   if(!ws)return res.status(200).json({workspaces:result.data});
   if(!result.data.some(w=>w.id===ws))return res.status(403).json({error:'Workspace access denied.'});
   const tables=[['properties','id,name,brand,city,address,rooms,checkin_time,checkout_time,color,wifi,rules,welcome,archived_at'],['workspace_members','user_id,role'],['member_properties','user_id,property_id'],['workspace_invitations','id,email,role,expires_at,revoked_at,accepted_at,accepted_by']];
   const values=await Promise.all(tables.map(async([table,columns])=>{const r=await client.from(table).select(columns).eq('workspace_id',ws);if(r.error)throw r.error;return [table,r.data];}));
   const transfer=await client.rpc('workspace_transfer_pending',{p_workspace:ws});if(transfer.error)throw transfer.error;
   return res.status(200).json({workspaces:result.data,...Object.fromEntries(values),transfer:transfer.data});
  }
  const p=requestBody(req);
  if(['propertyCreate','propertyUpdate','workspaceDetails'].includes(p.action)){
   if(!uuid(p.workspace)||!p.values||typeof p.values!=='object'||Array.isArray(p.values))return res.status(400).json({error:'Invalid property or workspace details.'});
   const allowed=p.action==='workspaceDetails'?['name','business_type','owner_name','phone','email']:['name','brand','city','address','rooms','checkin_time','checkout_time','color','wifi','rules','welcome'];
   if(!Object.keys(p.values).length||Object.keys(p.values).some(k=>!allowed.includes(k)))return res.status(400).json({error:'Some fields cannot be changed here.'});
   if(p.action==='propertyUpdate'&&!uuid(p.property))return res.status(400).json({error:'Invalid property.'});
   let operation;
   if(p.action==='workspaceDetails')operation=client.from('workspaces').update(p.values).eq('id',p.workspace);
   else if(p.action==='propertyCreate')operation=client.from('properties').insert({...p.values,workspace_id:p.workspace});
   else operation=client.from('properties').update(p.values).eq('id',p.property).eq('workspace_id',p.workspace);
   const updated=await operation.select('id');
   if(updated.error||updated.data?.length!==1)return res.status(400).json({error:'Changes could not be saved. Check your access and details.'});
   return res.status(200).json({data:updated.data[0]});
  }
  const spec=Object.hasOwn(actions,p.action)?actions[p.action]:null;
  if(!spec||!p.args||typeof p.args!=='object')return res.status(400).json({error:'Invalid workspace action.'});
  const args={};for(const key of spec[1]){if(!(key in p.args))return res.status(400).json({error:'Missing workspace details.'});args[key]=p.args[key];}
  if(p.action==='accept'&&!args.p_token)args.p_token=pendingInvitation(req);
  const r=await client.rpc(spec[0],args);
  if(r.error)return res.status(400).json({error:'Workspace action was not allowed. Check your permissions and details, then refresh.'});
  if(p.action==='accept')rememberInvitation(res,null,cfg);
  return res.status(200).json({data:r.data});
 }catch{return res.status(503).json({error:'Workspace access is temporarily unavailable.'});}
};}
export default workspaceHandler();
