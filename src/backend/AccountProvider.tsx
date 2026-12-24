import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {accountRequest,reconcileAccount,type Account} from './account';
type State={account:Account|null;loading:boolean;error:string;refresh:()=>Promise<void>;clear:()=>void};
const Context=createContext<State|null>(null);
export function AccountProvider({children}:{children:ReactNode}){
 const [account,setAccount]=useState<Account|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const generation=useRef(0);
 const refresh=useCallback(async()=>{
  const current=++generation.current;
  // Background checks must not unmount in-progress host forms. Only the initial
  // identity lookup blocks rendering. Every server operation verifies identity.
  try{
   const next=await accountRequest<Account>('auth');
   if(current===generation.current){setAccount(previous=>reconcileAccount(previous,next));setError('');}
  }catch{
   if(current===generation.current)setError('Unable to check your session. Changes require a connection. Please try again.');
  }finally{if(current===generation.current)setLoading(false);}
 },[]);
 useEffect(()=>{void refresh();const onFocus=()=>void refresh();window.addEventListener('focus',onFocus);const timer=window.setInterval(onFocus,60_000);return()=>{generation.current++;window.removeEventListener('focus',onFocus);window.clearInterval(timer);};},[refresh]);
 const clear=useCallback(()=>{generation.current++;setAccount({user:null});setLoading(false);setError('');},[]);
 return <Context.Provider value={{account,loading,error,refresh,clear}}>{children}</Context.Provider>;
}
export function useAccount(){const value=useContext(Context);if(!value)throw new Error('Account provider missing');return value;}
