import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Link,Navigate,useLocation,useNavigate} from 'react-router-dom';
import {accountRequest} from '../backend/account';
import {useAccount} from '../backend/AccountProvider';
const input='mt-1 w-full rounded-lg border border-line bg-white px-3 py-3 text-ink';
const button='rounded-lg bg-pine px-5 py-3 text-white disabled:opacity-50';
export function AccountPage(){
 const {account,loading,refresh}=useAccount(),[mode,setMode]=useState<'login'|'signup'|'reset'|'password'>('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const navigate=useNavigate(),location=useLocation();const recovery=location.pathname==='/account/recover';
 if(!loading&&account?.user&&!recovery)return <Navigate to={account.pendingInvite?'/join':'/workspaces'} replace/>;
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');setMessage('');try{const result=await accountRequest<{message?:string;pendingInvite?:boolean}>('auth',{action:recovery?'password':mode,email,password});setPassword('');if(result.message)setMessage(result.message);else{await refresh();navigate(result.pendingInvite?'/join':'/workspaces',{replace:true});}}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function google(){setBusy(true);setError('');try{const result=await accountRequest<{url:string}>('auth',{action:'google'});window.location.assign(result.url);}catch(e){setError((e as Error).message);setBusy(false);}}
 return <div className='min-h-screen bg-cream px-5 py-12 text-ink'><div className='mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-2'><div><Link to='/' className='font-display text-4xl'>Mehmaaan</Link><h1 className='mt-6 font-display text-5xl'>A warm welcome starts here.</h1><p className='mt-5 text-muted'>Sign in to your workspace to manage your properties and team.</p></div><div className='rounded-3xl border border-line bg-paper p-7'><h2 className='font-display text-3xl'>{recovery?'Set a new password':mode==='signup'?'Create your account':mode==='reset'?'Recover your account':'Welcome back'}</h2><form onSubmit={submit} className='mt-6 space-y-4'>{!recovery&&<label className='block text-sm'>Email<input className={input} type='email' autoComplete='email' required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>}{(recovery||mode!=='reset')&&<label className='block text-sm'>Password<input className={input} type='password' autoComplete={mode==='login'&&!recovery?'current-password':'new-password'} minLength={mode==='login'&&!recovery?1:12} maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)}/>{(recovery||mode==='signup')&&<span className='text-muted'>Use at least 12 characters.</span>}</label>}{error&&<p role='alert' className='text-terra'>{error}</p>}{message&&<p role='status'>{message}</p>}<button className={button} disabled={busy}>{busy?'Please wait…':recovery?'Save password':mode==='signup'?'Create account':mode==='reset'?'Send recovery email':'Sign in'}</button></form>{!recovery&&<><button type='button' className='mt-4 w-full rounded-lg border border-line bg-white p-3 text-pine disabled:opacity-50' disabled={busy} onClick={google}>Continue with Google</button><div className='mt-5 flex flex-wrap gap-4 text-sm text-pine'>{(['login','signup','reset'] as const).filter(m=>m!==mode).map(m=><button disabled={busy} key={m} onClick={()=>{setMode(m);setError('');setMessage('');setPassword('');}}>{m==='login'?'Sign in':m==='signup'?'Create account':'Forgot password?'}</button>)}</div></>}</div></div></div>;
}
// A module-level promise survives StrictMode's effect replay, but only for the
// current callback code. Never persist OAuth codes or sessions in browser storage.
let callbackAttempt:{code:string;promise:Promise<{pendingInvite?:boolean}>}|null=null;
export function AuthCallbackPage(){
 const {refresh}=useAccount(),navigate=useNavigate(),[error,setError]=useState(''),started=useRef(false);
 useEffect(()=>{if(started.current)return;started.current=true;const query=new URLSearchParams(window.location.search),code=query.get('code'),recovery=query.get('flow')==='recovery';window.history.replaceState(null,'',window.location.pathname);
 if(!code||query.has('error')){setError('Sign-in could not be completed. Please start again.');return;}
 if(callbackAttempt?.code!==code)callbackAttempt={code,promise:accountRequest<{pendingInvite?:boolean}>('auth',{action:'callback',code})};
 callbackAttempt.promise.then(async result=>{await refresh();navigate(recovery?'/account/recover':result.pendingInvite?'/join':'/workspaces',{replace:true});}).catch(()=>setError('This sign-in link could not be used. It may have expired. Please start again.'));
 },[navigate,refresh]);
 return <div className='min-h-screen bg-cream p-10 text-ink'><h1 className='font-display text-3xl'>Completing sign-in</h1>{error?<p role='alert'>{error} <Link to='/account' className='text-pine underline'>Return to sign-in</Link></p>:<p role='status'>Please wait…</p>}</div>;
}
