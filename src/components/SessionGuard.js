'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

export default function SessionGuard(){
  const path=usePathname();
  useEffect(()=>{
    if(path!=='/dashboard' && !path?.startsWith('/dashboard/'))return;
    let done=false;
    async function check(){
      if(document.hidden||done)return;
      try{
        const res=await fetch('/api/auth/session-status',{cache:'no-store'});
        if(!done && res.status===401 && window.location.pathname.startsWith('/dashboard')){
          done=true;
          window.location.replace('/login');
        }
      }catch{
        // A network interruption alone does not mean the session expired.
      }
    }
    check();
    const timer=setInterval(check,10000);
    window.addEventListener('pageshow',check);
    document.addEventListener('visibilitychange',check);
    return ()=>{
      done=true;
      clearInterval(timer);
      window.removeEventListener('pageshow',check);
      document.removeEventListener('visibilitychange',check);
    };
  },[path]);
  return null;
}
