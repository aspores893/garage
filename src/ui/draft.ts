'use client';
import { useCallback,useEffect,useRef,useState } from 'react';
import type {PlacardValues} from '../domain/tire-inspection';
import type { Session,Work } from '../domain/model';
import { work } from '../domain/model';
import { ApiError,request } from './api';

type Pending={revision:number;work:Work};
export function useDraft(initial:Session){
  const path=`vehicle/${initial.vehicleId}/sessions/${initial.id}`;
  const key='garage.draft.'+initial.id;
  const committed=useRef(initial);
  const queued=useRef<Pending|null>(null);
  const running=useRef<Promise<boolean>|null>(null);
  const [model,setModel]=useState(initial);
  const [status,setStatus]=useState<'Saved'|'Saving…'|'Pending'|'Offline / saved on device'|'Conflict'|'Save failed'|'Device storage unavailable'>('Saved');
  const [error,setError]=useState<unknown>();
  const [conflict,setConflict]=useState(false);
  const persist=useCallback((value:Pending|null)=>{
    try{if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);return true;}
    catch{return false;}
  },[key]);
  const flush=useCallback(()=>{
    if(running.current)return running.current;
    const run=async()=>{
      while(queued.current){
        const sending=queued.current;
        setStatus('Saving…');setError(null);
        try {
          const saved=await request<Session>(path,'PUT',{revision:sending.revision,work:sending.work,correct:committed.current.status==='finished'});
          committed.current=saved;
          if(queued.current===sending){queued.current=null;persist(null);setModel(saved);}
          else if(queued.current){queued.current={...queued.current,revision:saved.revision};persist(queued.current);}
        }catch(error){
          if(error instanceof ApiError && error.status===409){setConflict(true);setStatus('Conflict');}
          else if(error instanceof ApiError&&error.status===0)setStatus(persist(queued.current)?'Offline / saved on device':'Device storage unavailable');
          else setStatus('Save failed');
          setError(error);return false;
        }
      }
      setStatus('Saved');return true;
    };
    running.current=run().finally(()=>{running.current=null;});
    return running.current;
  },[path,persist]);
  useEffect(()=>{
    queueMicrotask(()=>{
      try{
        const saved=localStorage.getItem(key);
        if(!saved)return;
        const local=JSON.parse(saved) as Pending;
        local.work=work.parse(local.work);
        queued.current=local;
        setModel(item=>({...item,work:local.work}));
        if(local.revision===committed.current.revision)void flush();
        else if(JSON.stringify(local.work)===JSON.stringify(committed.current.work)){queued.current=null;persist(null);setModel(committed.current);}
        else{setConflict(true);setStatus('Conflict');}
      }catch(error){setError(error);setStatus('Save failed');}
    });
    const onOnline=()=>{if(queued.current && queued.current.revision===committed.current.revision)void flush();};
    window.addEventListener('online',onOnline);
    return ()=>window.removeEventListener('online',onOnline);
  },[flush,key,persist]);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  function edit(update:(work:Work)=>Work){
    const next=update(queued.current?.work??committed.current.work);
    const pending={revision:queued.current?.revision??committed.current.revision,work:next};
    queued.current=pending;
    setModel(current=>({...current,work:next}));
    if(!conflict)setStatus(persist(pending)?'Pending':'Device storage unavailable');else persist(pending);
    if(timer.current)clearTimeout(timer.current);
    if(!conflict)timer.current=setTimeout(()=>void flush(),450);
  }
  async function reconcile(useLocal:boolean){
    try{
      const {session:latest}=await request<{session:Session}>(path);
      committed.current=latest;
      setConflict(false);setError(null);
      if(useLocal && queued.current){
        queued.current={...queued.current,revision:latest.revision};
        persist(queued.current);
        await flush();
      }else{queued.current=null;persist(null);setModel(latest);setStatus('Saved');}
    }catch(error){setError(error);}
  }
  async function savePlacard(setupRevision:number,values:PlacardValues){
    if(conflict||!await flush())throw new Error('Save the current inspection first.');
    const latest=await request<Session>(path+'/placard','PUT',{revision:committed.current.revision,setupRevision,values});
    committed.current=latest;
    setModel(latest);
  }
  async function finish(){
    if(conflict||!await flush())return false;
    try{
      const row=await request<Session>(path,'PUT',{revision:committed.current.revision,work:committed.current.work,finish:true});
      committed.current=row;setModel(row);return true;
    }catch(error){setError(error);return false;}
  }
  return {model,status,error,conflict,edit,flush,finish,reconcile,path,savePlacard};
}
