'use client';
import { useState } from 'react';
import { useMutation,useQueryClient } from '@tanstack/react-query';
import { Button } from '@mui/material';
import type { Session } from '../domain/model';
import { ApiError,request,type Details,type Overview } from './api';
import { Confirm } from './common';
import { draftStorageKey } from './draft';
import { needsKey } from './needs';
import { useUndo } from './snackbar';

export function CancelJob({session}:{session:Session}){
  const [confirmation,setConfirmation]=useState<Details|null>(null);
  const cache=useQueryClient();
  const undo=useUndo();
  const key=['overview',session.vehicleId];
  const path=`vehicle/${session.vehicleId}/sessions/${session.id}`;

  const hide=()=>{
    void cache.cancelQueries({queryKey:key});
    cache.setQueryData<Overview>(key,data=>data&&({...data,sessions:data.sessions.filter(row=>row.id!==session.id)}));
  };
  const refresh=()=>Promise.all([key,needsKey(session.vehicleId),['fleet']].map(queryKey=>cache.invalidateQueries({queryKey})));
  const clearDraft=async()=>{
    try{localStorage.removeItem(draftStorageKey(session.id));}catch{/* Storage may be disabled. */}
    cache.removeQueries({queryKey:['session',session.id]});
    await refresh();
  };
  const confirm=useMutation({
    mutationFn:(details:Details)=>request(path,'DELETE',{revision:details.session.revision,attachments:details.photos.map(photo=>photo.id)}),
    onSuccess:async()=>{setConfirmation(null);hide();await clearDraft();},
  });
  const begin=useMutation({
    mutationFn:async()=>{
      const details=await request<Details>(path);
      if(details.session.revision!==session.revision||details.session.status!=='draft')
        throw new ApiError('This job changed on another device before it could be canceled. Reload it and try again.',409);
      return details;
    },
    onSuccess:details=>{
      if(details.photos.length){confirm.reset();setConfirmation(details);return;}
      undo.run({label:'Job canceled',apply:hide,revert:()=>{
        cache.setQueryData<Overview>(key,data=>data&&!data.sessions.some(row=>row.id===session.id)
          ?{...data,sessions:[details.session,...data.sessions]}:data);
        void cache.invalidateQueries({queryKey:key});
      },commit:async()=>{
        await request(path+'?revision='+details.session.revision,'DELETE');
        await clearDraft();
      }});
    },
    onError:error=>{undo.show(error.message);void cache.invalidateQueries({queryKey:key});},
  });
  const busy=begin.isPending||confirm.isPending;
  return <>
    <Button color="inherit" disabled={busy} onClick={()=>begin.mutate()} sx={{minHeight:48,minWidth:0,px:1.5,fontWeight:650}}>Cancel visit</Button>
    <Confirm open={!!confirmation} title="Cancel this visit?" text={confirmation?.photos.some(photo=>photo.kind!=='photo')
      ?'Any photos and documents added during this visit will be deleted. This cannot be undone.'
      :'Any photos taken during this visit will be deleted. This cannot be undone.'}
      action="Cancel visit" dismiss="Keep working" error={confirm.error} busy={confirm.isPending}
      close={()=>{if(!confirm.isPending)setConfirmation(null);}} confirm={()=>{if(confirmation)confirm.mutate(confirmation);}}/>
  </>;
}
