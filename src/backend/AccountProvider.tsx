import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {accountRequest,type Account} from './account';
type State={account:Account|null;loading:boolean;error:string;refresh:()=>Promise<void>};
const Context=createContext<State|null>(null);
export function AccountProvider({children}:{children:ReactNode}){
 const [account,setAccount]=useState<Account|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const generation=useRef(0);
 const refresh=useCallback(async()=>{const current=++generation.current;setLoading(true);try{const next=await accountRequest<Account>('auth');if(current===generation.current){setAccount(next);setError('');}}catch(e){if(current===generation.current){setAccount(null);setError((e as Error).message);}}finally{if(current===generation.current)setLoading(false);}},[]);
 useEffect(()=>{void refresh();const onFocus=()=>void refresh();window.addEventListener('focus',onFocus);const timer=window.setInterval(onFocus,60_000);return()=>{generation.current++;window.removeEventListener('focus',onFocus);window.clearInterval(timer);};},[refresh]);
 return <Context.Provider value={{account,loading,error,refresh}}>{children}</Context.Provider>;
}
export function useAccount(){const value=useContext(Context);if(!value)throw new Error('Account provider missing');return value;}
