'use client';
import {jobLabel} from '../domain/job-names';
import { createContext,useContext,useEffect,useId,useRef,useState,type ReactNode } from 'react';
import { Held } from './motion';
import { useQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import { AddAPhotoOutlined,Check,AttachFile,DeleteOutline,PhotoCameraOutlined,PhotoLibraryOutlined,Refresh,ZoomIn } from '@mui/icons-material';
import { Box,Button,ButtonBase,Dialog,DialogContent,DialogTitle,IconButton,LinearProgress,MenuItem,Stack,TextField,Typography } from '@mui/material';
import {positionLabel} from '../domain/labels';
import {conditions,photoMoments,resultKey,servicePhotoStep,unassignedPhoto,type Photo,type Session} from '../domain/model';
import {tireInstance,tireStep} from '../domain/tire-inspection';
import {wheelInstance,wheelPart} from '../domain/wheel-area';
import {cornerNames} from '../domain/rotation';
import { ApiError,formatMiles,request } from './api';
import { ChoiceChips,Disclosure,Empty,Message } from './common';
import { Sheet,SheetActions } from './sheet';
import { useUndo } from './snackbar';
import { srOnly } from './theme';
export type Location={task:string;step:string;position:string;instance?:string;component?:string};
type Pending={id:string;file:File;url:string;location?:Location;error?:string};

// Step panels have independent queues. Keep Save and quit aware of unsent files.
export const TrackStepUploads=createContext<React.Dispatch<React.SetStateAction<number>>|null>(null);
const imageTypes='image/jpeg,image/png,image/webp,image/heic,image/heif';
/**
 * Immediate uploads (UI overhaul Slice 8): a picked file shows at once as a local thumbnail and sends without a form.
 * A step photo is "During work", or "Finding" when the step's result is Watch or Repair; both are editable afterwards.
 * A step can own the hook so its camera button opens capture directly and the panel shows the same uploads.
 */
export function usePhotoUploads({row,ready,refresh}:{row:Session;ready:()=>Promise<boolean>;refresh:()=>Promise<unknown>}){
  const cache=useQueryClient();
  const [pending,setPending]=useState<Pending[]>([]);
  const track=useContext(TrackStepUploads);
  useEffect(()=>{
    if(!track||!pending.length)return;
    track(count=>count+pending.length);
    return ()=>track(count=>count-pending.length);
  },[track,pending.length]);
  // Discarded uploads must not be resent by a scheduled offline retry.
  const dropped=useRef(new Set<string>());
  const alive=useRef(true);
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false;};},[]);
  const later=(items:Pending[])=>setTimeout(()=>{const left=items.filter(item=>!dropped.current.has(item.id));if(alive.current&&left.length)void send(left);},5000);
  const path=`vehicle/${row.vehicleId}/sessions/${row.id}/media`;
  const fail=(id:string,error:string)=>setPending(list=>list.map(item=>item.id===id?{...item,error}:item));
  async function send(items:Pending[]){
    if(!await ready()){for(const item of items)fail(item.id,'Waiting for a connection');later(items);return;}
    for(const item of items){
      if(dropped.current.has(item.id))continue;
      const status=item.location&&row.work.results[resultKey(item.location.task,item.location.step,item.location.position)]?.status;
      const form=new FormData();
      const input={id:item.id,kind:item.location?'photo':'document',task:item.location?.task??'',step:item.location?.step??'',
        position:item.location?.position??'',notes:'',moment:status==='yellow'||status==='red'?'finding':'progress',
        ...(item.location?.component&&{component:item.location.component})};
      for(const [name,value] of Object.entries(input))form.set(name,value);
      form.set('file',item.file);
      try{
        await request<Photo>(path,'POST',form);
        dropped.current.add(item.id);
        await refresh();
        await cache.invalidateQueries({queryKey:['photos',row.vehicleId]});
        setPending(list=>list.filter(entry=>entry.id!==item.id));
        URL.revokeObjectURL(item.url);
      }catch(error){
        // Offline: keep the photo and resend on its own, like draft saves.
        if(error instanceof ApiError&&error.status===0){
          fail(item.id,'Waiting for a connection');
          later([item]);
        }else fail(item.id,error instanceof Error?error.message:'Not sent.');
      }
    }
  }
  return {
    pending,
    add(files:File[],location?:Location){
      const items=files.map(file=>({id:crypto.randomUUID(),file,url:URL.createObjectURL(file),location}));
      if(!items.length)return;
      setPending(list=>[...list,...items]);
      void send(items);
    },
    retry(id:string){
      const item=pending.find(entry=>entry.id===id);
      if(!item)return;
      setPending(list=>list.map(entry=>entry.id===id?{...entry,error:undefined}:entry));
      void send([{...item,error:undefined}]);
    },
    dismiss(id:string){
      const item=pending.find(entry=>entry.id===id);
      dropped.current.add(id);
      if(item)URL.revokeObjectURL(item.url);
      setPending(list=>list.filter(entry=>entry.id!==id));
    },
  };
}
export type PhotoUploads=ReturnType<typeof usePhotoUploads>;

/** A hidden file input inside a label: tapping it opens the camera (or the file picker) with no extra screen. */
export function CaptureInput({label,onFiles,camera=true,accept=imageTypes,multiple=false,describedBy}:{label:string;onFiles:(files:File[])=>void;camera?:boolean;accept?:string;multiple?:boolean;describedBy?:string}){
  return <Box component="input" aria-label={label} aria-describedby={describedBy} type="file" accept={accept} capture={camera?'environment':undefined} multiple={multiple}
    sx={{clip:'rect(0 0 0 0)',clipPath:'inset(50%)',height:1,width:1,overflow:'hidden',position:'absolute',whiteSpace:'nowrap'}}
    onChange={event=>{const files=[...(event.target.files??[])];event.target.value='';onFiles(files);}}/>;
}

/** Native capture. The count describes photos already saved with this camera's destination. */
export function StepCamera({label,count,onFiles,overPhoto=false}:{label:string;count:number;onFiles:(files:File[])=>void;overPhoto?:boolean}){
  const countId=useId();
  const size=overPhoto?48:56;
  return <IconButton component="label" role="presentation" tabIndex={-1}
    sx={{width:size,height:size,flex:'none',position:'relative',border:1,borderColor:'divider',
      ...(overPhoto?{bgcolor:'rgba(0,0,0,.62)',color:'#fff','&:hover':{bgcolor:'rgba(0,0,0,.78)'}}
        :{bgcolor:'background.paper',color:'text.primary'}),
      '&:has(input:focus-visible)':{outline:'2px solid',outlineColor:'primary.main',outlineOffset:2}}}>
    {/* The count sits on the icon's corner, whatever the button's width (the step bar's is wide). */}
    <Box component="span" sx={{position:'relative',display:'flex'}}><PhotoCameraOutlined/>
      {count>0&&<Box component="span" aria-hidden sx={{position:'absolute',bottom:12,left:14,minWidth:19,height:19,px:.5,borderRadius:10,
        display:'grid',placeItems:'center',bgcolor:'var(--count-bg, var(--mui-palette-primary-main))',color:'var(--count-text, var(--mui-palette-primary-contrastText))',fontSize:12,lineHeight:1,fontWeight:700,
        fontVariantNumeric:'tabular-nums',pointerEvents:'none'}}>{count}</Box>}
    </Box>
    {count>0&&<>
      <Box component="span" id={countId} sx={srOnly}>{count} saved {count===1?'photo':'photos'}</Box>
    </>}
    <CaptureInput label={label} describedBy={count>0?countId:undefined} onFiles={onFiles}/>
  </IconButton>;
}

/** Tap a photo from this service: caption and moment, the full image, and Remove (with Undo). The sheet stays mounted. */
function PhotoSheet({photo,editable,removable,save,remove,zoom,close}:{photo:Photo|null;editable:boolean;removable:boolean;
  save:(patch:{notes:string;moment?:keyof typeof photoMoments})=>Promise<unknown>;remove:(photo:Photo)=>void;zoom:(photo:Photo)=>void;close:()=>void}){
  return <Sheet name="photo" open={!!photo} close={close} title={photo?[positionLabel(photo.position),photo.date].filter(Boolean).join(', '):undefined}>
    {photo&&<PhotoForm key={photo.id} photo={photo} editable={editable} removable={removable} save={save} remove={remove} zoom={zoom} close={close}/>}
  </Sheet>;
}
function PhotoForm({photo,editable,removable,save,remove,zoom,close}:{photo:Photo;editable:boolean;removable:boolean;
  save:(patch:{notes:string;moment?:keyof typeof photoMoments})=>Promise<unknown>;remove:(photo:Photo)=>void;zoom:(photo:Photo)=>void;close:()=>void}){
  const [notes,setNotes]=useState(photo.notes);
  const [moment,setMoment]=useState(photo.evidence?.moment);
  const mutation=useMutation({mutationFn:()=>save({notes,...(moment&&{moment})}),onSuccess:close});
  const changed=notes.trim()!==photo.notes||moment!==photo.evidence?.moment;
  return <Stack gap={1.5} pt={.5}>
    <ButtonBase aria-label="Full size" onClick={()=>zoom(photo)} sx={{display:'block',borderRadius:'12px',overflow:'hidden',bgcolor:'action.hover'}}>
      {photo.kind==='photo'?<Box component="img" src={`/api/file/${photo.id}/medium`} alt={photo.notes||'Photo'} sx={{display:'block',width:'100%',maxHeight:'42svh',objectFit:'contain'}}/>
        :<Typography sx={{p:2}}>{photo.name}</Typography>}
    </ButtonBase>
    {editable?<>
      <TextField label="Caption" value={notes} onChange={event=>setNotes(event.target.value)} slotProps={{htmlInput:{maxLength:500}}}/>
      {photo.evidence&&<ChoiceChips label="When taken" value={moment??null} set={value=>value&&setMoment(value)}
        options={(Object.keys(photoMoments) as (keyof typeof photoMoments)[]).map(key=>({value:key,label:photoMoments[key]}))}/>}
    </>:photo.notes&&<Typography>{photo.notes}</Typography>}
    <Message error={mutation.error}/>
    {(removable||editable)&&<SheetActions>
      {removable&&<Button color="error" onClick={()=>{remove(photo);close();}} sx={{mr:'auto'}}>Remove</Button>}
      {editable&&<Button variant="contained" disabled={!changed||mutation.isPending} onClick={()=>mutation.mutate()}>Save</Button>}
    </SheetActions>}
  </Stack>;
}
export function PhotoPanel({row,existing,location,ready,refresh,readOnly=false,library=false,reference,uploads:shared}:{row:Session;existing:Photo[];location?:Location;readOnly?:boolean;library?:boolean;reference?:ReactNode;ready:()=>Promise<boolean>;refresh:()=>Promise<unknown>;
  /** The step's own uploads, when its camera button captures directly. */uploads?:PhotoUploads}){
  const cache=useQueryClient();
  const path=`vehicle/${row.vehicleId}/sessions/${row.id}/media`;
  const own=usePhotoUploads({row,ready,refresh});
  const uploads=shared??own;
  const undo=useUndo();
  const [hidden,setHidden]=useState<string[]>([]);
  const [editing,setEditing]=useState<Photo|null>(null);
  const photos=existing.filter(item=>!hidden.includes(item.id)).filter(item=>library?item.kind==='photo':location?item.kind==='photo'&&item.task===location.task&&item.step===location.step&&item.position===location.position&&(!location.component||item.component===location.component):item.kind==='document').sort((a,b)=>a.date.localeCompare(b.date)||(a.evidence?.attachedAt??'').localeCompare(b.evidence?.attachedAt??''));
  const [zoom,setZoom]=useState<Photo|null>(null);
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
  const options=[...new Map([...photos,...(earlier.data??[]).filter(item=>!hidden.includes(item.id))].map(item=>[item.id,item])).values()];
  const selectedA=options.find(item=>item.id===first)??latest??other??options[0];
  const alternatives=options.filter(item=>item.id!==selectedA?.id);
  const selectedB=alternatives.find(item=>item.id===second)??alternatives.find(item=>item.id===other?.id)??alternatives[0];
  const changed=async()=>{await refresh();if(query)await cache.invalidateQueries({queryKey:key});};
  const save=(photo:Photo)=>async(patch:{notes:string;moment?:keyof typeof photoMoments})=>{
    await request<Photo>(path+'/'+photo.id,'PATCH',{revision:photo.revision??0,notes:patch.notes,...(photo.evidence&&patch.moment&&{moment:patch.moment})});
    await changed();
  };
  const remove=(photo:Photo)=>undo.run({label:location?'Photo removed':'Document removed',
    apply:()=>setHidden(list=>[...list,photo.id]),
    commit:async()=>{await request(path+'/'+photo.id,'DELETE');await changed();},
    revert:()=>setHidden(list=>list.filter(id=>id!==photo.id))});
  const mine=(item:Photo)=>item.sessionId===row.id&&!readOnly;
  const open=(item:Photo)=>{if(mine(item))setEditing(item);else{setScale(1);setZoom(item);}};
  const mineHere=uploads.pending.filter(item=>library||(location?item.location&&item.location.task===location.task&&item.location.step===location.step&&item.location.position===location.position:!item.location));
  function picker(label:string,camera=false){
    return <Button component="label" role="presentation" tabIndex={-1} variant="outlined" sx={{
      minHeight:48,'&:has(input:focus-visible)':{outline:'2px solid',outlineColor:'primary.main',outlineOffset:2},
    }} startIcon={camera?<AddAPhotoOutlined/>:location?<PhotoLibraryOutlined/>:<AttachFile/>}>
      {label}
      <CaptureInput label={label} camera={camera} multiple={!camera} accept={location?imageTypes:'application/pdf'} onFiles={files=>uploads.add(files,location)}/>
    </Button>;
  }
  function card(item:Photo){
    const fromThisSession=item.sessionId===row.id;
    return <Box component="figure" m={0} minWidth={0}>
      <Button aria-label={mine(item)?`Photo from ${item.date}, edit`:`Zoom photo from ${item.date} at ${positionLabel(item.position)}`} onClick={()=>open(item)} sx={{p:0,overflow:'hidden',width:'100%',display:'block',position:'relative',bgcolor:'action.hover'}}>
        <Box component="img" src={`/api/file/${item.id}/thumb`} loading="lazy" alt="" sx={{width:'100%',height:{xs:120,sm:170},objectFit:'contain',display:'block'}}/>
        <ZoomIn sx={{position:'absolute',right:5,bottom:5,bgcolor:'background.paper',color:'text.primary',borderRadius:1}}/>
      </Button>
      <Stack component="figcaption" direction="row" justifyContent="space-between" alignItems="start" gap={.25}>
        <Box minWidth={0}><Typography variant="body2" fontWeight={700}>{item.date}</Typography>
          <Typography variant="caption" color="text.secondary">{formatMiles(item.odometer)}{location?.instance?' / '+positionLabel(item.position):''}</Typography>
          {selectedB&&selectedA?.instance!==selectedB.instance&&!location?.instance&&<Typography variant="caption" display="block">{item.instance==='original'?'Before replacement':'After replacement'}</Typography>}
          {item.evidence&&<Typography variant="caption" display="block">{photoMoments[item.evidence.moment]}{item.evidence.findingId?' / Finding':''}</Typography>}
          {item.evidence&&Object.keys(item.evidence.readings).length>0&&<Typography variant="caption" display="block">
            {Object.entries(item.evidence.readings).map(([name,reading])=>{
              const measure=row.tasks.find(({procedure})=>procedure.id===item.task)?.procedure.steps.find(step=>step.id===item.step)?.measures.find(value=>value.id===name);
              return measure?`${measure.label} ${reading}${measure.unit.startsWith('/')?'':' '}${measure.unit}`:`${name} ${reading}`;
            }).join(', ')}
          </Typography>}
          {item.notes&&<Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{item.notes}</Typography>}
        </Box>
        {fromThisSession&&!readOnly&&<IconButton size="small" aria-label={'Remove '+item.name} onClick={()=>remove(item)}><DeleteOutline fontSize="small"/></IconButton>}
      </Stack>
    </Box>;
  }
  return <Stack gap={1.2}>
    {!location&&!library&&<Typography component="h2" variant="h6">Receipts and documents</Typography>}
    <Message error={earlier.error}/>
    {!readOnly&&<Stack direction="row" gap={1} flexWrap="wrap">{location&&picker('Take photo',true)}{picker(location?'Choose image':'Attach PDF')}</Stack>}
    {mineHere.length>0&&<Box sx={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(104px,1fr))',gap:1}}>
      {mineHere.map(item=><Box key={item.id} sx={{position:'relative',borderRadius:'10px',overflow:'hidden',bgcolor:'action.hover'}}>
        {item.location?<Box component="img" src={item.url} alt="" sx={{display:'block',width:'100%',height:104,objectFit:'cover',opacity:item.error?.5:1}}/>
          :<Typography variant="body2" sx={{p:1.25,height:104,overflowWrap:'anywhere'}}>{item.file.name}</Typography>}
        {item.error?<Stack sx={{position:'absolute',inset:0,justifyContent:'center',alignItems:'center',gap:.25,bgcolor:'rgba(0,0,0,.45)',color:'#fff',p:.5,textAlign:'center'}}>
          <Button size="small" startIcon={<Refresh/>} onClick={()=>uploads.retry(item.id)} sx={{color:'#fff',minHeight:40}}>Retry</Button>
          <Button size="small" onClick={()=>uploads.dismiss(item.id)} sx={{color:'#fff',minHeight:36,fontSize:13}}>Discard</Button>
        </Stack>:<LinearProgress aria-label="Uploading" sx={{position:'absolute',left:0,right:0,bottom:0,height:3}}/>}
      </Box>)}
    </Box>}
    {mineHere.some(item=>item.error)&&<Typography variant="body2" color="error">{mineHere.find(item=>item.error)!.error}</Typography>}
    {library&&<Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,minmax(0,1fr))',sm:'repeat(3,minmax(0,1fr))'},gap:1.5}}>{photos.map(item=><Box key={item.id}>{card(item)}</Box>)}</Box>}
    {reference&&<Box sx={{display:'grid',gridTemplateColumns:other?'repeat(2,minmax(0,1fr))':'minmax(0,1fr)',gap:1.25}}>
      {reference}{other&&<Box minWidth={0}><Typography variant="caption" fontWeight={750}>Your earlier photo</Typography>{card(other)}</Box>}
    </Box>}
    {location&&(!reference||selectedB||latest||!other)&&<>
      {selectedA?<Box sx={{display:'grid',gridTemplateColumns:selectedB?'repeat(2,minmax(0,1fr))':'minmax(0,1fr)',gap:1.25}}>
        {card(selectedA)}{selectedB&&card(selectedB)}
      </Box>:!earlier.isPending&&!earlier.error&&<Typography variant="body2" color="text.secondary">{historyPage?'No more photos.':'Take each photo from the same spot and angle so you can compare them later.'}</Typography>}
      {selectedB&&<Stack direction={{xs:'column',sm:'row'}} gap={1}>
        {[{label:'First photo',value:selectedA!.id,set:setFirst,items:options},{label:'Compare with',value:selectedB.id,set:setSecond,items:alternatives}].map(({label,value,set,items})=><TextField key={label} select fullWidth label={label} value={value} onChange={e=>set(e.target.value)}>
          {items.map(item=><MenuItem value={item.id} key={item.id}>{item.date} / {item.name}</MenuItem>)}
        </TextField>)}
      </Stack>}
      {(historyPage>0||(earlier.data?.length??0)===historySize)&&<Stack direction="row" justifyContent="space-between" alignItems="center"><Button disabled={historyPage===0} onClick={()=>{setHistoryPage(value=>Math.max(0,value-1));setFirst('');setSecond('');}}>Newer photos</Button><Typography variant="caption" color="text.secondary">Page {historyPage+1}</Typography><Button disabled={(earlier.data?.length??0)<historySize} onClick={()=>{setHistoryPage(value=>value+1);setFirst('');setSecond('');}}>Older photos</Button></Stack>}
    </>}
    {!library&&photos.filter(item=>!location||item.id!==selectedA?.id&&item.id!==selectedB?.id).map(item=><Stack direction="row" alignItems="center" gap={1} key={item.id}>
      <Box flex={1} minWidth={0}>{location?<Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{item.name}{item.notes?' / '+item.notes:''}</Typography>:<Button href={`/api/file/${item.id}/pdf`} sx={{overflowWrap:'anywhere'}}>{item.name}</Button>}</Box>
      {!readOnly&&<IconButton aria-label={'Remove '+item.name} onClick={()=>remove(item)}><DeleteOutline/></IconButton>}
    </Stack>)}
    <PhotoSheet photo={editing} editable={row.status==='draft'} removable={!!editing&&mine(editing)} save={editing?save(editing):async()=>{}}
      remove={remove} zoom={item=>{setScale(1);setZoom(item);}} close={()=>setEditing(null)}/>
    <Dialog open={!!zoom} onClose={()=>setZoom(null)} fullWidth maxWidth="md" aria-labelledby="photo-zoom-title">
      <Held open={!!zoom}><DialogTitle id="photo-zoom-title">{zoom&&[positionLabel(zoom.position),zoom.date].filter(Boolean).join(' / ')}</DialogTitle><DialogContent>
        <Stack direction="row" justifyContent="space-between" gap={1} mb={1}><Button disabled={scale===1} onClick={()=>setScale(scale-.5)}>Zoom out</Button>
          <Button disabled={scale===3} onClick={()=>setScale(scale+.5)}>Zoom in</Button><Button onClick={()=>setZoom(null)}>Close</Button></Stack>
        <Box sx={{overflow:'auto',maxHeight:'68vh'}}>
          {zoom&&<Box component="img" alt={zoom.notes||zoom.position} src={`/api/file/${zoom.id}/full`} sx={{display:'block',width:(scale*100)+'%',maxWidth:'none'}}/>}
        </Box>
      </DialogContent></Held>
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
    <PhotoGallery row={row} existing={existing} ready={ready} refresh={refresh}/>
    <Stack direction={{xs:'column',sm:'row'}} gap={1}>
      <TextField label="Task" select fullWidth value={task} onChange={e=>{setTask(e.target.value);setPosition('Vehicle');setComponent('');}}>
        {row.tasks.map(({procedure})=><MenuItem key={procedure.id} value={procedure.id}>{jobLabel(procedure)}</MenuItem>)}
      </TextField>
      {!!areaSteps.length&&<TextField label="Part" select fullWidth value={component} onChange={event=>{
        setComponent(event.target.value);
        setPosition(areaSteps.find(step=>step.id===event.target.value)?.positions[0]??'Vehicle');
      }}>
        <MenuItem value="">General service photo</MenuItem>
        {areaSteps.map(step=><MenuItem value={step.id} key={step.id}>{step.label}</MenuItem>)}
      </TextField>}
      {positions.length>1&&<TextField label="Position" select fullWidth value={position} onChange={event=>setPosition(event.target.value)}>
        {positions.map(at=><MenuItem key={at} value={at}>{positionLabel(at)||'Whole vehicle'}</MenuItem>)}
      </TextField>}
    </Stack>
    <PhotoPanel key={task+'/'+component+'/'+position} row={row} existing={existing} location={location} ready={ready} refresh={refresh}/>
  </Stack>;
}

function photoPlace(row:Session,photo:Photo){
  const procedure=row.tasks.find(item=>item.procedure.id===photo.task)?.procedure;
  if(!procedure)return 'Unassigned';
  const step=procedure.steps.find(item=>item.id===(photo.component??photo.step));
  return [positionLabel(photo.position),step?.label??jobLabel(procedure)].filter(Boolean).join(', ');
}

/** Dashboard photos taken on the visit's date: shown first in the visit's photos, linked to the full image. */
export type DashboardTile={id:string;miles?:number|null};
type GalleryProps={row:Session;existing:Photo[];ready:()=>Promise<boolean>;refresh:()=>Promise<unknown>;uploads?:PhotoUploads;dashboard?:DashboardTile[]};

/** One visit-wide gallery for review, finished walkthroughs and manually logged visits. */
export function PhotoGallery({row,existing,ready,refresh,uploads:shared,dashboard=[]}:GalleryProps){
  const cache=useQueryClient();
  const path=`vehicle/${row.vehicleId}/sessions/${row.id}/media`;
  const own=usePhotoUploads({row,ready,refresh});
  const uploads=shared??own;
  const undo=useUndo();
  const [hidden,setHidden]=useState<string[]>([]);
  const [selected,setSelected]=useState<Photo[]|null>(null);
  const [editing,setEditing]=useState<Photo[]>([]);
  const [unassigned,setUnassigned]=useState(false);
  const photos=existing.filter(item=>item.kind==='photo'&&!hidden.includes(item.id))
    .sort((a,b)=>(a.evidence?.attachedAt??'').localeCompare(b.evidence?.attachedAt??'')||a.id.localeCompare(b.id));
  const loose=photos.filter(photo=>!photo.task);
  const shown=unassigned?loose:photos;
  const changed=async()=>{
    await Promise.all([refresh(),cache.invalidateQueries({queryKey:['photos',row.vehicleId]}),
      cache.invalidateQueries({queryKey:['tire-comparison',row.vehicleId]})]);
  };
  const remove=(photo:Photo)=>undo.run({label:'Photo removed',apply:()=>setHidden(list=>[...list,photo.id]),
    commit:async()=>{await request(path+'/'+photo.id,'DELETE');await changed();},revert:()=>setHidden(list=>list.filter(id=>id!==photo.id))});
  const save=async(patch:{location?:Location;notes?:string;moment?:keyof typeof photoMoments})=>{
    if(!await ready())throw new Error('Save the visit before assigning photos.');
    try{
      await request(path,'PATCH',{photos:editing.map(photo=>({id:photo.id,revision:photo.revision??0})),...patch});
    }catch(error){
      if(error instanceof ApiError&&[404,409].includes(error.status)){setSelected(null);await changed();}
      throw error;
    }
    setEditing([]);
    setSelected(null);
    await changed();
  };
  const tile={aspectRatio:'1',borderRadius:1.5,overflow:'hidden',display:'block',width:'100%',position:'relative',bgcolor:'action.hover'} as const;
  return <Box component="section" aria-label="Service photos">
    <Stack direction="row" alignItems="center" columnGap={2} flexWrap="wrap">
      <Typography component="h2" sx={{fontSize:20,fontWeight:700,letterSpacing:'-.015em',px:.5,mr:'auto'}}>Photos{photos.length+dashboard.length>0&&<Box component="span" sx={{color:'text.secondary',fontWeight:600,ml:.75}}>{photos.length+dashboard.length}</Box>}</Typography>
      <Button component="label" startIcon={<PhotoLibraryOutlined/>} sx={{minHeight:48,px:0}}>
        Add photos<CaptureInput label="Add photos to service" camera={false} multiple onFiles={files=>uploads.add(files,unassignedPhoto)}/>
      </Button>
      {(shown.length>1||selected)&&<Button sx={{px:0,minWidth:0}} onClick={()=>setSelected(selected?null:[])}>{selected?'Cancel':'Select'}</Button>}
    </Stack>
    {(photos.length>0||unassigned)&&<Stack direction="row" gap={1} mb={1.25} flexWrap="wrap">
      <Button aria-pressed={!unassigned} variant={unassigned?'text':'outlined'} onClick={()=>{setSelected(null);setUnassigned(false);}}>All ({photos.length})</Button>
      <Button aria-pressed={unassigned} variant={unassigned?'outlined':'text'} onClick={()=>{setSelected(null);setUnassigned(true);}}>Unassigned ({loose.length})</Button>
    </Stack>}
    {selected&&<Stack direction="row" alignItems="center" justifyContent="space-between" mb={1}>
      <Button onClick={()=>setSelected(selected.length===shown.length?[]:shown)}>{selected.length===shown.length?'Clear selection':'Select all'}</Button>
      <Button variant="contained" disabled={!selected.length} onClick={()=>setEditing(selected)}>Assign{selected.length?' ('+selected.length+')':''}</Button>
    </Stack>}
    {unassigned&&photos.length>0&&!loose.length&&<Typography variant="body2" color="text.secondary">All photos assigned.</Typography>}
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(3,minmax(0,1fr))',sm:'repeat(5,minmax(0,1fr))'},gap:1}}>
      {!unassigned&&!selected&&dashboard.map(item=><Box key={item.id} component="a" href={`/api/file/${item.id}/full`} target="_blank" rel="noreferrer"
        aria-label={['Dashboard',item.miles!=null?item.miles.toLocaleString('en-US')+' mi':''].filter(Boolean).join(', ')}
        sx={{display:'block',alignSelf:'start',color:'text.primary',textDecoration:'none',borderRadius:1,'&:focus-visible':{outline:'2px solid',outlineColor:'primary.main'}}}>
        <Box component="span" sx={tile}>
          <Box component="img" src={`/api/file/${item.id}/thumb`} loading="lazy" alt="" sx={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
        </Box>
        <Typography component="span" sx={{display:'block',fontSize:13,lineHeight:1.3,mt:.5,fontWeight:500}}>Dashboard{item.miles!=null?`, ${item.miles.toLocaleString('en-US')} mi`:''}</Typography>
      </Box>)}
      {shown.map(item=>{
        const picked=selected?.some(photo=>photo.id===item.id);
        const label=photoPlace(row,item);
        return <ButtonBase key={item.id} aria-pressed={picked} aria-label={['Photo '+(photos.indexOf(item)+1),label,item.notes].filter(Boolean).join(', ')}
          onClick={()=>selected?setSelected(picked?selected.filter(photo=>photo.id!==item.id):[...selected,item]):setEditing([item])}
          sx={{display:'block',textAlign:'left',alignSelf:'start',borderRadius:1,'&:focus-visible':{outline:'2px solid',outlineColor:'primary.main'}}}>
          <Box component="span" sx={tile}>
            <Box component="img" src={`/api/file/${item.id}/thumb`} loading="lazy" alt="" sx={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
            {selected&&<Box component="span" sx={{position:'absolute',right:6,top:6,width:26,height:26,borderRadius:'50%',border:'2px solid white',
              bgcolor:picked?'primary.main':'rgba(0,0,0,.4)',color:'primary.contrastText',display:'grid',placeItems:'center'}}>{picked&&<Check fontSize="small"/>}</Box>}
          </Box>
          <Typography component="span" sx={{display:'-webkit-box',WebkitBoxOrient:'vertical',WebkitLineClamp:2,overflow:'hidden',fontSize:13,lineHeight:1.3,mt:.5,
            fontWeight:item.task?500:700,color:item.task?'text.primary':'primary.main'}}>{label}</Typography>
        </ButtonBase>;
      })}
      {uploads.pending.map(item=><ButtonBase key={item.id} aria-label={item.error?'Retry photo':'Uploading photo'} onClick={()=>{if(item.error)uploads.retry(item.id);}} sx={tile}>
        <Box component="img" src={item.url} alt="" sx={{width:'100%',height:'100%',objectFit:'cover',display:'block',opacity:item.error?.45:.8}}/>
        {item.error?<Refresh sx={{position:'absolute',color:'#fff'}}/>:<LinearProgress aria-hidden sx={{position:'absolute',left:0,right:0,bottom:0,height:3}}/>}
      </ButtonBase>)}
    </Box>
    {!shared&&<UploadErrors uploads={uploads}/>}
    <Sheet name="assign-photo" open={!!editing.length} close={()=>setEditing([])} title={editing.length>1?`Assign ${editing.length} photos`:'Assign photo'}>
      {editing.length>0&&<Assignment row={row} photos={editing} save={save} remove={photo=>{setEditing([]);setSelected(null);remove(photo);}}/>}
    </Sheet>
  </Box>;
}

export function UploadErrors({uploads}:{uploads:PhotoUploads}){
  return uploads.pending.filter(item=>item.error).map(item=><Stack key={item.id} direction="row" alignItems="center" gap={1}>
    <Typography role="alert" variant="body2" color="error">{item.error}</Typography>
    <Button onClick={()=>uploads.retry(item.id)}>Retry</Button>
    <Button onClick={()=>uploads.dismiss(item.id)}>Dismiss</Button>
  </Stack>);
}

function Assignment({row,photos,save,remove}:{row:Session;photos:Photo[];remove:(photo:Photo)=>void;
  save:(patch:{location?:Location;notes?:string;moment?:keyof typeof photoMoments})=>Promise<void>}){
  const single=photos.length===1?photos[0]:undefined;
  const [notes,setNotes]=useState(single?.notes??'');
  const [moment,setMoment]=useState(single?.evidence?.moment);
  const [location,setLocation]=useState<Location>();
  const [search,setSearch]=useState('');
  const mutation=useMutation({mutationFn:()=>save({location,...single&&{notes,moment}})});
  const query=search.trim().toLowerCase();
  const groups=row.tasks.map(({procedure})=>{
    const choices=procedure.steps.flatMap(step=>{
      const positions=step.id==='rotation-map'&&row.work.rotation?Object.keys(cornerNames):step.positions;
      return positions.map(position=>({
        location:{task:procedure.id,step:step.id,position},
        label:[positionLabel(position),step.label].filter(Boolean).join(', '),hint:step.guide?.photo,
      }));
    });
    choices.unshift({location:{task:procedure.id,step:servicePhotoStep,position:'Vehicle'},label:'General photo',hint:undefined});
    return {procedure,choices:choices.filter(choice=>{
      const text=[jobLabel(procedure),choice.label,choice.hint].join(' ').toLowerCase();
      return query.split(/\s+/).every(word=>text.includes(word));
    })};
  }).filter(group=>group.choices.length);
  const changed=!!location||notes!==(single?.notes??'')||moment!==single?.evidence?.moment;
  const destination=location??single;
  const choice=(place:Location,label:string,hint?:string)=>{
    const selected=destination?.task===place.task&&destination.step===place.step&&destination.position===place.position&&!destination.component;
    return <ButtonBase key={resultKey(place.task,place.step,place.position)} aria-pressed={selected} onClick={()=>setLocation(place)}
      sx={{display:'flex',textAlign:'left',width:'100%',justifyContent:'space-between',minHeight:48,py:1,px:1.25,borderRadius:1,
        bgcolor:selected?'action.selected':undefined,color:selected?'primary.main':'text.primary'}}>
      <Box component="span"><Typography component="span" fontWeight={selected?700:500}>{label}</Typography>
        {hint&&<Typography component="span" display="block" variant="body2" color="text.secondary">{hint}</Typography>}</Box>
      {selected&&<Check sx={{ml:1}}/>}
    </ButtonBase>;
  };
  return <Stack gap={1.25}>
    <Stack direction="row" gap={.75} sx={{overflowX:'auto'}}>
      {photos.map(photo=><ButtonBase key={photo.id} component="a" href={`/api/file/${photo.id}/full`} target="_blank" rel="noreferrer"
        aria-label="Open full photo" sx={{width:single?'100%':76,flexShrink:0,borderRadius:1.5,overflow:'hidden',bgcolor:'action.hover'}}>
        <Box component="img" src={`/api/file/${photo.id}/${single?'medium':'thumb'}`} alt={photo.notes} sx={{display:'block',width:'100%',height:single?'24svh':76,objectFit:single?'contain':'cover'}}/>
      </ButtonBase>)}
    </Stack>
    {single&&<Typography variant="body2" color="text.secondary">{photoPlace(row,single)}</Typography>}
    <TextField label="Find a step or position" type="search" value={search} onChange={event=>{setSearch(event.target.value);setLocation(undefined);}}/>
    <Box>
      {!query&&photos.some(photo=>photo.task)&&choice(unassignedPhoto,'Unassigned')}
      {groups.map(({procedure,choices})=><Box key={`${procedure.id}-${!!query}`} sx={{mt:'-1px'}}>
        <Disclosure title={jobLabel(procedure)} defaultOpen={!!query||row.tasks.length===1||destination?.task===procedure.id}>
          {choices.map(item=>choice(item.location,item.label,item.hint))}
        </Disclosure>
      </Box>)}
      {!groups.length&&<Typography>No matching steps.</Typography>}
    </Box>
    {single&&<>
      <TextField label="Caption" value={notes} onChange={event=>setNotes(event.target.value)} slotProps={{htmlInput:{maxLength:500}}}/>
      {single.evidence&&<ChoiceChips label="When taken" value={moment??null} set={value=>value&&setMoment(value)}
        options={(Object.keys(photoMoments) as (keyof typeof photoMoments)[]).map(key=>({value:key,label:photoMoments[key]}))}/>}
    </>}
    <Box sx={{position:'sticky',bottom:-16,bgcolor:'background.paper',zIndex:1,py:1}}>
      <Message error={mutation.error}/>
      <Stack direction="row" gap={1} alignItems="center">
        {single&&row.status==='draft'&&<Button color="error" onClick={()=>remove(single)} disabled={mutation.isPending}>Remove</Button>}
        <Button variant="contained" fullWidth disabled={!changed||mutation.isPending} onClick={()=>mutation.mutate()}>{location?'Assign':'Save'}</Button>
      </Stack>
    </Box>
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
  if(!tire)return <Empty icon={<PhotoLibraryOutlined/>} title="No tire photos yet"/>;
  return <Stack gap={2} pt={1}>
    <TextField select label="Tire last recorded at" value={instance} onChange={e=>setSelected(e.target.value)}>
      {[...identities].map(([id,{row,position}])=><MenuItem key={id} value={id}>{position}, {row.work.date}</MenuItem>)}
    </TextField>
    <PhotoPanel key={instance} row={tire.row} existing={[]} location={{task:'tires',step:tireStep,position:tire.position,instance}}
      ready={async()=>true} refresh={refresh} readOnly/>
    <Button onClick={()=>open(tire.row)} sx={{alignSelf:'start',px:0}}>Open last inspection</Button>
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
  if(!component)return <Empty icon={<PhotoLibraryOutlined/>} title="No wheel parts recorded yet"/>;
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
