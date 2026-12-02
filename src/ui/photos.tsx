'use client';
import { useState,type ReactNode } from 'react';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import { AddAPhotoOutlined,AttachFile,DeleteOutline,PhotoLibraryOutlined,ZoomIn } from '@mui/icons-material';
import { Box,Button,Dialog,DialogContent,DialogTitle,IconButton,MenuItem,Stack,TextField,Typography } from '@mui/material';
import {positionLabel} from '../domain/labels';
import {conditions,photoMoments,resultKey,servicePhotoStep,type Photo,type Session} from '../domain/model';
import {tireInstance,tireStep} from '../domain/tire-inspection';
import {wheelInstance,wheelPart} from '../domain/wheel-area';
import {cornerNames} from '../domain/rotation';
import { formatMiles,request } from './api';
import { Confirm,Message } from './common';
type Location={task:string;step:string;position:string;instance?:string;component?:string};
type Upload={id:string;file:File};
export function PhotoPanel({row,existing,location,ready,refresh,readOnly=false,library=false,reference}:{row:Session;existing:Photo[];location?:Location;readOnly?:boolean;library?:boolean;reference?:ReactNode;ready:()=>Promise<boolean>;refresh:()=>Promise<unknown>}){
  const cache=useQueryClient();
  const path=`vehicle/${row.vehicleId}/sessions/${row.id}/media`;
  const photos=existing.filter(item=>library?item.kind==='photo':location?item.kind==='photo'&&item.task===location.task&&item.step===location.step&&item.position===location.position&&(!location.component||item.component===location.component):item.kind==='document').sort((a,b)=>a.date.localeCompare(b.date)||(a.evidence?.attachedAt??'').localeCompare(b.evidence?.attachedAt??''));
  const [upload,setUpload]=useState<Upload|null>(null);
  const [caption,setCaption]=useState('');
  const [moment,setMoment]=useState<keyof typeof photoMoments>('progress');
  const [zoom,setZoom]=useState<Photo|null>(null);
  const [removal,setRemoval]=useState<Photo|null>(null);
  const [first,setFirst]=useState('');
  const [second,setSecond]=useState('');
  const [scale,setScale]=useState(1);
  const [historyPage,setHistoryPage]=useState(0);
  const historySize=12;
  const query=location?new URLSearchParams({task:location.task,step:location.instance&&location.component?location.component:location.step,position:location.position,...(location.instance&&{instance:location.instance}),offset:String(historyPage*historySize),limit:String(historySize)}):null;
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
    const input={id:upload.id,kind:location?'photo':'document',task:location?.task??'',step:location?.step??'',position:location?.position??'',notes:caption,moment,...(location?.component&&{component:location.component})};
    for(const [name,value] of Object.entries(input))form.set(name,value);
    form.set('file',upload.file);
    return request<Photo>(path,'POST',form);
  },onSuccess:async()=>{setUpload(null);setCaption('');setMoment('progress');await changed();}});
  const discard=useMutation({mutationFn:(id:string)=>request(path+'/'+id,'DELETE'),onSuccess:async()=>{setRemoval(null);await changed();}});
  function picker(label:string,camera=false){
    return <Button component="label" role="presentation" tabIndex={-1} variant="outlined" sx={{
      minHeight:44,'&:has(input:focus-visible)':{outline:'2px solid',outlineColor:'primary.main',outlineOffset:2},
    }} startIcon={camera?<AddAPhotoOutlined/>:location?<PhotoLibraryOutlined/>:<AttachFile/>}>
      {label}
      <Box component="input" aria-label={label} type="file" accept={location?'image/jpeg,image/png,image/webp,image/heic,image/heif':'application/pdf'} capture={camera?'environment':undefined}
        sx={{clip:'rect(0 0 0 0)',clipPath:'inset(50%)',height:1,width:1,overflow:'hidden',position:'absolute',whiteSpace:'nowrap'}}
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
          {item.evidence&&<Typography variant="caption" display="block">{photoMoments[item.evidence.moment]}{item.evidence.findingId?' / Linked finding':''}</Typography>}
          {item.evidence&&Object.keys(item.evidence.readings).length>0&&<Typography variant="caption" display="block">
            {Object.entries(item.evidence.readings).map(([name,reading])=>{
              const measure=row.tasks.find(({procedure})=>procedure.id===item.task)?.procedure.steps.find(step=>step.id===item.step)?.measures.find(value=>value.id===name);
              return measure?`${measure.label} ${reading}${measure.unit.startsWith('/')?'':' '}${measure.unit}`:`${name} ${reading}`;
            }).join(', ')}
          </Typography>}
          {item.notes&&<Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{item.notes}</Typography>}
        </Box>
        {fromThisSession&&!readOnly&&<IconButton size="small" aria-label={'Remove '+item.name} onClick={()=>setRemoval(item)}><DeleteOutline fontSize="small"/></IconButton>}
      </Stack>
    </Box>;
  }
  return <Stack gap={1.2}>
    {!location&&!library&&<Typography component="h2" variant="h6">Receipts and documents</Typography>}
    <Message error={submit.error??discard.error??earlier.error}/>
    {!readOnly&&<Stack direction="row" gap={1} flexWrap="wrap">{location&&picker('Take photo',true)}{picker(location?'Choose image':'Attach PDF')}</Stack>}
    {!readOnly&&upload&&<Stack gap={1}>
      <Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{upload.file.name}</Typography>
      {location&&<TextField select label="Photo stage" value={moment} onChange={event=>setMoment(event.target.value as keyof typeof photoMoments)}>
        {Object.entries(photoMoments).map(([value,label])=><MenuItem key={value} value={value}>{label}</MenuItem>)}
      </TextField>}
      <TextField label={location?'Photo caption (optional)':'Document note (optional)'} value={caption} onChange={e=>setCaption(e.target.value)} slotProps={{htmlInput:{maxLength:500}}}/>
      <Stack direction="row" gap={1}>
        <Button variant="contained" disabled={submit.isPending} onClick={()=>submit.mutate()}>{submit.isPending?'Uploading…':'Upload'}</Button>
        <Button onClick={()=>{setUpload(null);submit.reset();}}>Cancel</Button>
      </Stack>
    </Stack>}
    {library&&<Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,minmax(0,1fr))',sm:'repeat(3,minmax(0,1fr))'},gap:1.5}}>{photos.map(item=><Box key={item.id}>{card(item)}</Box>)}</Box>}
    {reference&&<Box sx={{display:'grid',gridTemplateColumns:other?'repeat(2,minmax(0,1fr))':'minmax(0,1fr)',gap:1.25}}>
      {reference}{other&&<Box minWidth={0}><Typography variant="caption" fontWeight={750}>Your earlier photo</Typography>{card(other)}</Box>}
    </Box>}
    {location&&(!reference||selectedB||latest||!other)&&<>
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
    {!library&&photos.filter(item=>!location||item.id!==selectedA?.id&&item.id!==selectedB?.id).map(item=><Stack direction="row" alignItems="center" gap={1} key={item.id}>
      <Box flex={1} minWidth={0}>{location?<Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{item.name}{item.notes?' / '+item.notes:''}</Typography>:<Button href={`/api/file/${item.id}/pdf`} sx={{overflowWrap:'anywhere'}}>{item.name}</Button>}</Box>
      {!readOnly&&<IconButton aria-label={'Remove '+item.name} onClick={()=>setRemoval(item)}><DeleteOutline/></IconButton>}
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


export function ServicePhotos({row,existing,ready,refresh}:{
  row:Session;existing:Photo[];ready:()=>Promise<boolean>;refresh:()=>Promise<unknown>;
}){
  const [task,setTask]=useState(row.tasks[0]?.procedure.id??'');
  const [position,setPosition]=useState('Vehicle');
  const [component,setComponent]=useState('');
  const procedure=row.tasks.find(item=>item.procedure.id===task)?.procedure;
  if(!procedure)return null;
  const areaSteps=procedure.steps.filter(step=>wheelPart(step.id));
  const photographed=areaSteps.find(step=>step.id===component);
  const kind=photographed&&wheelPart(photographed.id);
  const positions=photographed?photographed.positions:[...new Set(['Vehicle',...procedure.steps.flatMap(step=>step.positions),
    ...(procedure.id==='rotate'?Object.values(cornerNames):[])])];
  const location={task,step:servicePhotoStep,position,...(kind&&{component,instance:wheelInstance(row,kind,position)})};
  return <Stack gap={1.5}>
    {existing.some(photo=>photo.kind==='photo')&&<PhotoPanel row={row} existing={existing} ready={ready} refresh={refresh} readOnly library/>}
    <Stack direction={{xs:'column',sm:'row'}} gap={1}>
      <TextField label="Work photographed" select fullWidth value={task} onChange={e=>{setTask(e.target.value);setPosition('Vehicle');setComponent('');}}>
        {row.tasks.map(({procedure})=><MenuItem key={procedure.id} value={procedure.id}>{procedure.title}</MenuItem>)}
      </TextField>
      {!!areaSteps.length&&<TextField label="Component photographed" select fullWidth value={component} onChange={event=>{
        setComponent(event.target.value);
        setPosition(areaSteps.find(step=>step.id===event.target.value)?.positions[0]??'Vehicle');
      }}>
        <MenuItem value="">General service photo</MenuItem>
        {areaSteps.map(step=><MenuItem value={step.id} key={step.id}>{step.label}</MenuItem>)}
      </TextField>}
      {positions.length>1&&<TextField label="Position in photo" select fullWidth value={position} onChange={event=>setPosition(event.target.value)}>
        {positions.map(at=><MenuItem key={at} value={at}>{positionLabel(at)||'Whole vehicle'}</MenuItem>)}
      </TextField>}
    </Stack>
    <PhotoPanel key={task+'/'+component+'/'+position} row={row} existing={existing} location={location} ready={ready} refresh={refresh}/>
  </Stack>;
}

export function TirePhotoHistory({sessions,refresh,open}:{
  sessions:Session[];refresh:()=>Promise<unknown>;open:(session:Session)=>void;
}){
  const [selected,setSelected]=useState('');
  const identities=new Map<string,{row:Session;position:string}>();
  for(const row of [...sessions].sort((a,b)=>b.work.date.localeCompare(a.work.date)||b.updatedAt.localeCompare(a.updatedAt))){
    if(row.status!=='finished'||!row.work.inspectionSet)continue;
    for(const position of Object.values(cornerNames)){
      const id=tireInstance(row,position);
      if(id&&!identities.has(id))identities.set(id,{row,position});
    }
  }
  const instance=identities.has(selected)?selected:identities.keys().next().value;
  const tire=instance?identities.get(instance):undefined;
  if(!tire)return <Typography color="text.secondary">No tire history yet.</Typography>;
  return <Stack gap={1.5}>
    <TextField select label="Tire last recorded at" value={instance} onChange={e=>setSelected(e.target.value)}>
      {[...identities].map(([id,{row,position}])=><MenuItem key={id} value={id}>{position}, {row.work.date}</MenuItem>)}
    </TextField>
    <PhotoPanel key={instance} row={tire.row} existing={[]} location={{task:'tires',step:tireStep,position:tire.position,instance}}
      ready={async()=>true} refresh={refresh} readOnly/>
    <Button onClick={()=>open(tire.row)} sx={{alignSelf:'start'}}>Open last inspection</Button>
  </Stack>;
}

export function WheelComponentHistory({sessions,refresh,open}:{
  sessions:Session[];refresh:()=>Promise<unknown>;open:(session:Session)=>void;
}){
  const [selected,setSelected]=useState('');
  const instances=new Map<string,{label:string;task:string;step:string;position:string;instance:string;observations:{row:Session;key:string}[]}>();
  const latest=[...sessions].filter(row=>row.status==='finished').sort((a,b)=>b.work.date.localeCompare(a.work.date)||b.updatedAt.localeCompare(a.updatedAt));
  for(const row of latest)for(const {procedure} of row.tasks)for(const step of procedure.steps){
    const component=wheelPart(step.id);
    if(!component)continue;
    for(const position of step.positions){
      const instance=wheelInstance(row,component,position);
      const key=resultKey(procedure.id,step.id,position);
      if(!instance)continue;
      const id=[step.id,position,instance].join('/');
      const item=instances.get(id)??{label:step.label,task:procedure.id,step:step.id,position,instance,observations:[]};
      item.observations.push({row,key});
      instances.set(id,item);
    }
  }
  const active=instances.has(selected)?selected:instances.keys().next().value;
  const component=active?instances.get(active):undefined;
  if(!component)return <Typography color="text.secondary">No wheel component history yet.</Typography>;
  const row=component.observations[0].row;
  return <Stack gap={1.5}>
    <TextField select label="Component last inspected" value={active} onChange={event=>setSelected(event.target.value)}>
      {[...instances].map(([id,item])=><MenuItem key={id} value={id}>
        {item.label} / {positionLabel(item.position)||'Vehicle'} / {item.observations[0].row.work.date}
      </MenuItem>)}
    </TextField>
    <PhotoPanel key={active} row={row} existing={[]} location={component} ready={async()=>true} refresh={refresh} readOnly/>
    {component.observations.map(({row:observed,key})=>{
      const result=observed.work.results[key];
      if(!result?.done)return null;
      const rowType=observed.tasks.find(({procedure})=>procedure.id===key.split('/')[0]);
      const readings=rowType?.procedure.steps.find(step=>step.id===component.step)?.measures
        .filter(metric=>result.readings[metric.id]!==undefined).map(metric=>metric.label+' '+result.readings[metric.id]+' '+metric.unit);
      return <Box key={observed.id}>
        <Button onClick={()=>open(observed)}>{observed.work.date} / {conditions[result.status].label}</Button>
        {!!readings?.length&&<Typography variant="body2">{readings.join(', ')}</Typography>}
        {result.notes&&<Typography variant="body2">{result.notes}</Typography>}
      </Box>;
    })}
  </Stack>;
}
