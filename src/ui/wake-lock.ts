'use client';
import { useEffect } from 'react';

/** Keep the screen on while active: request on mount, re-acquire when the page is shown again, release on unmount. Fails silently. */
export function useWakeLock(active:boolean){
  useEffect(()=>{
    if(!active||typeof navigator==='undefined'||!('wakeLock' in navigator))return;
    let lock:WakeLockSentinel|null=null;
    let done=false;
    const acquire=async()=>{
      if(done||document.visibilityState!=='visible'||lock&&!lock.released)return;
      try{const next=await navigator.wakeLock.request('screen');if(done)void next.release();else lock=next;}catch{/* Not allowed or not supported. */}
    };
    void acquire();
    document.addEventListener('visibilitychange',acquire);
    return ()=>{done=true;document.removeEventListener('visibilitychange',acquire);void lock?.release().catch(()=>{});};
  },[active]);
}
