export type Role='owner'|'manager'|'property_manager'|'staff'|'frontdesk'|'viewer';
export type Account={pendingInvite?:boolean;user:{id:string;email?:string;displayName?:string}|null;memberships?:{workspace_id:string;role:Role}[]};
export const roleLabels:Record<Role,string>={owner:'Owner',manager:'Administrator',property_manager:'Property Manager',staff:'Staff',frontdesk:'Front desk',viewer:'Viewer'};
export async function accountRequest<T>(endpoint:'auth'|'workspaces',body?:unknown,workspace?:string):Promise<T>{
 const base=typeof window!=='undefined'&&window.location.pathname.startsWith('/mehmaaan')?'/mehmaaan':'';
 const result=await fetch(`${base}/api/${endpoint}${workspace?'?workspace='+encodeURIComponent(workspace):''}`,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,cache:'no-store'});
 let data;try{data=await result.json();}catch{throw new Error('Server access is temporarily unavailable. Please try again.');}if(!result.ok)throw new Error(data.error||'Please try again.');return data;
}

/** Keep unchanged verified access referentially stable so polling does not reset editors. */
export function reconcileAccount(previous:Account|null,next:Account):Account{
 const normalize=(value:Account)=>JSON.stringify({user:value.user,pendingInvite:Boolean(value.pendingInvite),memberships:[...(value.memberships??[])].sort((a,b)=>a.workspace_id.localeCompare(b.workspace_id))});
 return previous&&normalize(previous)===normalize(next)?previous:next;
}
