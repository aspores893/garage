'use client';
import { useState } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import { AddAPhotoOutlined,AttachFile,DeleteOutline,PhotoLibraryOutlined,ZoomIn } from '@mui/icons-material';
import { Box,Button,Dialog,DialogContent,DialogTitle,IconButton,MenuItem,Stack,TextField,Typography } from '@mui/material';
import {positionLabel} from '../domain/labels';
import type { Photo,Session } from '../domain/model';
import { formatMiles,request } from './api';
import { Confirm,Message } from './common';
type Location={task:string;step:string;position:string;instance?:string};
type Upload={id:string;file:File};
export function PhotoPanel({row,existing,location,ready,refresh}:{row:Session;existing:Photo[];location?:Location;ready:()=>Promise<boolean>;refresh:()=>Promise<unknown>}){
  const cache=useQueryClient();
  const path=`vehicle/${row.vehicleId}/sessions/${row.id}/media`;
  const photos=existing.filter(item=>location?item.kind==='photo'&&item.task===location.task&&item.step===location.step&&item.position===location.position:item.kind==='document');
  const [upload,setUpload]=useState<Upload|null>(null);
  const [caption,setCaption]=useState('');
  const [zoom,setZoom]=useState<Photo|null>(null);
  const [removal,setRemoval]=useState<Photo|null>(null);
  const [first,setFirst]=useState('');
  const [second,setSecond]=useState('');
  const [scale,setScale]=useState(1);
  const [historyPage,setHistoryPage]=useState(0);
  const historySize=12;
  const query=location?new URLSearchParams({...location,offset:String(historyPage*historySize),limit:String(historySize)}):null;
  const key=['photos',row.vehicleId,query?.toString()];
  const earlier=useQuery({queryKey:key,enabled:!!query,queryFn:()=>request<Photo[]>(`vehicle/${row.vehicleId}/photos?${query}`)});
  const latest=photos.at(-1);
  const other=earlier.data?.find(item=>item.sessionId!==row.id && (!latest || item.instance===latest.instance))??earlier.data?.find(item=>item.sessionId!==row.id);
  const options=[...new Map([...photos,...(earlier.data??[])].map(item=>[item.id,item])).values()];
  const selectedA=options.find(item=>item.id===first)??latest??other??options[0];
  const alternatives=options.filter(item=>item.id!==selectedA?.id);
  const selectedB=alternatives.find(item=>item.id===second)??alternatives.find(item=>item.id===other?.id)??alternatives[0];
  const changed=async()=>{await refresh();if(query)await cache.invalidateQueries({queryKey:key});};
  const submit=useMutation({mutationFn:async()=>{
    if(!upload)throw new Error('Select a file.');
    if(!await ready())throw new Error('Save your inspection before uploading.');
    const form=new FormData();
    const input={id:upload.id,kind:location?'photo':'document',task:location?.task??'',step:location?.step??'',position:location?.position??'',notes:caption};
    for(const [name,value] of Object.entries(input))form.set(name,value);
    form.set('file',upload.file);
    return request<Photo>(path,'POST',form);
  },onSuccess:async()=>{setUpload(null);setCaption('');await changed();}});
  const discard=useMutation({mutationFn:(id:string)=>request(path+'/'+id,'DELETE'),onSuccess:async()=>{setRemoval(null);await changed();}});
  function picker(label:string,camera=false){
    return <Button component="label" tabIndex={-1} variant="outlined" startIcon={camera?<AddAPhotoOutlined/>:location?<PhotoLibraryOutlined/>:<AttachFile/>}>
      {label}
      <Box component="input" aria-label={label} type="file" accept={location?'image/jpeg,image/png,image/webp,image/heic,image/heif':'application/pdf'} capture={camera?'environment':undefined}
        sx={{clip:'rect(0 0 0 0)',clipPath:'inset(50%)',height:1,width:1,overflow:'hidden',position:'absolute',whiteSpace:'nowrap','&:focus-visible':{clip:'auto',clipPath:'none',position:'fixed',width:220,height:30,bottom:90,left:15,zIndex:99}}}
        onChange={e=>{const file=e.target.files?.[0];if(file){setUpload({id:crypto.randomUUID(),file});submit.reset();}e.target.value='';}}/>
    </Button>;
  }
  function card(item:Photo){
    const fromThisSession=item.sessionId===row.id;
    return <Box component="figure" m={0} minWidth={0}>
      <Button aria-label={`Zoom photo from ${item.date} at ${positionLabel(item.position)}`} onClick={()=>{setScale(1);setZoom(item);}} sx={{p:0,overflow:'hidden',width:'100%',display:'block',position:'relative',bgcolor:'action.hover'}}>
        <Box component="img" src={`/api/file/${item.id}/thumb`} loading="lazy" alt="" sx={{width:'100%',height:{xs:120,sm:170},objectFit:'contain',display:'block'}}/>
        <ZoomIn sx={{position:'absolute',right:5,bottom:5,bgcolor:'background.paper',color:'text.primary',borderRadius:1}}/>
      </Button>
      <Stack component="figcaption" direction="row" justifyContent="space-between" alignItems="start" gap={.25}>
        <Box minWidth={0}><Typography variant="body2" fontWeight={700}>{item.date}</Typography>
          <Typography variant="caption" color="text.secondary">{formatMiles(item.odometer)}{location?.instance?' / '+positionLabel(item.position):''}</Typography>
          {selectedB&&selectedA?.instance!==selectedB.instance&&!location?.instance&&<Typography variant="caption" display="block">{item.instance==='original'?'Before replacement':'After replacement'}</Typography>}
          {item.notes&&<Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{item.notes}</Typography>}
        </Box>
        {fromThisSession&&<IconButton size="small" aria-label={'Remove '+item.name} onClick={()=>setRemoval(item)}><DeleteOutline fontSize="small"/></IconButton>}
      </Stack>
    </Box>;
  }
  return <Stack gap={1.2}>
    {!location&&<Typography component="h2" variant="h6">Receipts and documents</Typography>}
    <Message error={submit.error??discard.error??earlier.error}/>
    <Stack direction="row" gap={1} flexWrap="wrap">{location&&picker('Take photo',true)}{picker(location?'Choose image':'Attach PDF')}</Stack>
    {upload&&<Stack gap={1}>
      <Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{upload.file.name}</Typography>
      <TextField label={location?'Photo caption (optional)':'Document note (optional)'} value={caption} onChange={e=>setCaption(e.target.value)} slotProps={{htmlInput:{maxLength:500}}}/>
      <Stack direction="row" gap={1}>
        <Button variant="contained" disabled={submit.isPending} onClick={()=>submit.mutate()}>{submit.isPending?'Uploading…':'Upload'}</Button>
        <Button onClick={()=>{setUpload(null);submit.reset();}}>Cancel</Button>
      </Stack>
    </Stack>}
    {location&&<>
      {selectedA?<Box sx={{display:'grid',gridTemplateColumns:selectedB?'repeat(2,minmax(0,1fr))':'minmax(0,1fr)',gap:1.25}}>
        {card(selectedA)}{selectedB&&card(selectedB)}
      </Box>:!earlier.isPending&&!earlier.error&&<Typography variant="body2" color="text.secondary">{historyPage?'No more photos.':'For comparison later, photograph the same spot from the same angle.'}</Typography>}
      {selectedB&&<Stack direction={{xs:'column',sm:'row'}} gap={1}>
        {[{label:'First photo',value:selectedA!.id,set:setFirst,items:options},{label:'Compare with',value:selectedB.id,set:setSecond,items:alternatives}].map(({label,value,set,items})=><TextField key={label} select fullWidth label={label} value={value} onChange={e=>set(e.target.value)}>
          {items.map(item=><MenuItem value={item.id} key={item.id}>{item.date} / {item.name}</MenuItem>)}
        </TextField>)}
      </Stack>}
      {(historyPage>0||(earlier.data?.length??0)===historySize)&&<Stack direction="row" justifyContent="space-between" alignItems="center"><Button disabled={historyPage===0} onClick={()=>{setHistoryPage(value=>Math.max(0,value-1));setFirst('');setSecond('');}}>Newer photos</Button><Typography variant="caption" color="text.secondary">Page {historyPage+1}</Typography><Button disabled={(earlier.data?.length??0)<historySize} onClick={()=>{setHistoryPage(value=>value+1);setFirst('');setSecond('');}}>Older photos</Button></Stack>}
    </>}
    {photos.filter(item=>!location||item.id!==selectedA?.id&&item.id!==selectedB?.id).map(item=><Stack direction="row" alignItems="center" gap={1} key={item.id}>
      <Box flex={1} minWidth={0}>{location?<Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{item.name}{item.notes?' / '+item.notes:''}</Typography>:<Button href={`/api/file/${item.id}/pdf`} sx={{overflowWrap:'anywhere'}}>{item.name}</Button>}</Box>
      <IconButton aria-label={'Remove '+item.name} onClick={()=>setRemoval(item)}><DeleteOutline/></IconButton>
    </Stack>)}
    <Confirm open={!!removal} title={location?'Remove this photo?':'Remove this document?'} text={removal?.name??''}
      close={()=>setRemoval(null)} confirm={()=>removal&&discard.mutate(removal.id)} busy={discard.isPending}/>
    <Dialog open={!!zoom} onClose={()=>setZoom(null)} fullWidth maxWidth="md" aria-labelledby="photo-zoom-title">
      <DialogTitle id="photo-zoom-title">{zoom&&[positionLabel(zoom.position),zoom.date].filter(Boolean).join(' / ')}</DialogTitle><DialogContent>
        <Stack direction="row" justifyContent="space-between" gap={1} mb={1}><Button disabled={scale===1} onClick={()=>setScale(scale-.5)}>Zoom out</Button>
          <Button disabled={scale===3} onClick={()=>setScale(scale+.5)}>Zoom in</Button><Button onClick={()=>setZoom(null)}>Close</Button></Stack>
        <Box sx={{overflow:'auto',maxHeight:'68vh'}}>
          {zoom&&<Box component="img" alt={zoom.notes||zoom.position} src={`/api/file/${zoom.id}/full`} sx={{display:'block',width:(scale*100)+'%',maxWidth:'none'}}/>}
        </Box>
      </DialogContent>
    </Dialog>
  </Stack>;
}
