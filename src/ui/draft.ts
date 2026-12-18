'use client';
import { useCallback,useEffect,useRef,useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Session,Work } from '../domain/model';
import { work } from '../domain/model';
import { ApiError,request,type Details } from './api';

type Pending={revision:number;work:Work};
export const draftStorageKey=(id:string)=>'garage.draft.'+id;
export function useDraft(initial:Session){
  const cache=useQueryClient();
  const path=`vehicle/${initial.vehicleId}/sessions/${initial.id}`;
  const key=draftStorageKey(initial.id);
  const committed=useRef(initial);
  const queued=useRef<Pending|null>(null);
  const running=useRef<Promise<boolean>|null>(null);
  // Offline: the work stays on this device and saves itself when the server answers again (owner 2026-12-07).
  const [offlineTries,setOfflineTries]=useState(0);
  const [model,setModel]=useState(initial);
  const [status,setStatus]=useState<'Saved'|'Saving…'|'Pending'|'Offline. Saved on this device'|'Conflict'|'Save failed'|'Can’t save on this device'>('Saved');
  const [error,setError]=useState<unknown>();
  const [conflict,setConflict]=useState(false);
  const commit=useCallback((saved:Session)=>{
    committed.current=saved;
    // A paused session can reopen while its original Prepare response is still fresh in the query cache.
    cache.setQueryData<Details>(['session',saved.id],details=>details&&details.session.revision<=saved.revision?{...details,session:saved}:details);
  },[cache]);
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
          const saved=await request<Session>(path,'PUT',{revision:sending.revision,work:sending.work});
          commit(saved);
          if(queued.current===sending){queued.current=null;persist(null);setModel(saved);}
          else if(queued.current){queued.current={...queued.current,revision:saved.revision};persist(queued.current);}
        }catch(error){
          if(error instanceof ApiError && error.status===409){setConflict(true);setStatus('Conflict');}
          else if(error instanceof ApiError&&error.status===0){
            setStatus(persist(queued.current)?'Offline. Saved on this device':'Can’t save on this device');
            setOfflineTries(count=>count+1);
          }
          else setStatus('Save failed');
          setError(error);return false;
        }
      }
      setStatus('Saved');return true;
    };
    running.current=run().finally(()=>{running.current=null;});
    return running.current;
  },[commit,path,persist]);
  useEffect(()=>{
    if(!offlineTries)return;
    const timer=setTimeout(()=>{if(queued.current&&queued.current.revision===committed.current.revision)void flush();},5000);
    return ()=>clearTimeout(timer);
  },[offlineTries,flush]);
  useEffect(()=>{
    if(initial.status==='finished')return;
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
    const onVisible=()=>{if(document.visibilityState==='visible')onOnline();};
    window.addEventListener('online',onOnline);
    document.addEventListener('visibilitychange',onVisible);
    return ()=>{
      window.removeEventListener('online',onOnline);
      document.removeEventListener('visibilitychange',onVisible);
    };
  },[flush,initial.status,key,persist]);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  function edit(update:(work:Work)=>Work){
    const next=update(queued.current?.work??committed.current.work);
    const pending={revision:queued.current?.revision??committed.current.revision,work:next};
    queued.current=pending;
    setModel(current=>({...current,work:next}));
    if(!conflict)setStatus(persist(pending)?'Pending':'Can’t save on this device');else persist(pending);
    if(timer.current)clearTimeout(timer.current);
    if(!conflict)timer.current=setTimeout(()=>void flush(),450);
  }
  async function reconcile(useLocal:boolean){
    try{
      const {session:latest}=await request<{session:Session}>(path);
      commit(latest);
      setConflict(false);setError(null);
      if(useLocal && queued.current){
        queued.current={...queued.current,revision:latest.revision};
        persist(queued.current);
        await flush();
      }else{queued.current=null;persist(null);setModel(latest);setStatus('Saved');}
    }catch(error){setError(error);}
  }
  /** Finish the draft; prepare adjusts the work sent with the finish (pending tasks counted as done). */
  async function finish(){
    if(conflict||!await flush())return false;
    try{
      const work=committed.current.work;
      const row=await request<Session>(path,'PUT',{revision:committed.current.revision,work,finish:true});
      commit(row);setModel(row);return true;
    }catch(error){setError(error);return false;}
  }
  async function saveCorrection(revision:number,work:Work){
    const saved=await request<Session>(path,'PUT',{revision,work,correct:true});
    commit(saved);
    setModel(saved);
  }
  async function reloadSaved(){
    const {session}=await request<Details>(path);
    commit(session);
    setModel(session);
  }
  return {model,status,error,conflict,edit,flush,finish,reconcile,path,saveCorrection,reloadSaved,savedSession:()=>committed.current};
}
