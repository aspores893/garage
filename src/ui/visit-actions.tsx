'use client';
import {useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import {Box,Button,IconButton,ListItemText,Menu,MenuItem,Stack,Typography} from '@mui/material';
import {MoreVert,PictureAsPdfOutlined} from '@mui/icons-material';
import type {Session,ReportItem} from '../domain/model';
import {formatMiles,request,type Overview} from './api';
import {Confirm,Disclosure,Message} from './common';
import {shortDate} from './needs';
import {ChromeActions} from './task-page';

/** Dashboard photos taken on the visit's date. */
export const dashboardFor=(data:Overview,session:Session)=>(data.readingPhotos??[]).filter(photo=>photo.observedOn===session.work.date)
  .map(photo=>({id:photo.id,miles:photo.miles??null}));

/** Dashboard photos no visit shows (UI council M8): a chevron row in History that opens to the photos. */
export function DashboardPhotos({data,skip}:{data:Overview;skip:Set<string>}){
  const photos=(data.readingPhotos??[]).filter(photo=>!skip.has(photo.observedOn));
  if(!photos.length)return null;
  return <Disclosure title="Dashboard photos" count={photos.length}>
    <Stack direction="row" gap={1.5} sx={{overflowX:'auto',py:1}}>
      {photos.map(photo=><Box key={photo.id} component="a" href={`/api/file/${photo.id}/full`} target="_blank" rel="noreferrer"
        sx={{color:'text.primary',textDecoration:'none',flex:'0 0 144px'}}>
        <Box component="img" loading="lazy" src={`/api/file/${photo.id}/thumb`} alt="Dashboard" sx={{width:'100%',height:90,borderRadius:2,objectFit:'cover'}}/>
        <Typography variant="body2">{shortDate(photo.observedOn)}</Typography>
        {photo.miles!=null&&<Typography variant="body2" color="text.secondary">{formatMiles(photo.miles)}</Typography>}
      </Box>)}
    </Stack>
  </Disclosure>;
}

export function VisitPdf({session,report,refresh}:{session:Session;report?:ReportItem;refresh:()=>Promise<unknown>}){
  const generate=useMutation({mutationFn:()=>request(`vehicle/${session.vehicleId}/sessions/${session.id}/report`,'POST',
    {id:crypto.randomUUID(),photos:true,detailed:true,costs:false}),onSuccess:refresh});
  if(!report||report.sessionRevision!==session.revision)return <Stack alignItems="start">
    <Button startIcon={<PictureAsPdfOutlined/>} disabled={generate.isPending} onClick={()=>generate.mutate()}>Create PDF</Button>
    <Message error={generate.error}/>
  </Stack>;
  return <ChromeActions><IconButton aria-label="Open PDF report" href={`/api/report/${report.id}`} target="_blank" rel="noreferrer"><PictureAsPdfOutlined/></IconButton></ChromeActions>;
}

function setRemoved(car:string,row:{id:string;revision:number},removed:boolean){
  return request(`vehicle/${car}/sessions/${row.id}/history`,'POST',{revision:row.revision,removed});
}
/** The record's secondary actions, in a menu in the top bar (council M1): edit, the full step record, remove. */
export function RecordMenu({session,edit,view,close}:{session:Session;edit?:()=>void;view?:()=>void;close:()=>void}){
  const [anchor,setAnchor]=useState<HTMLElement|null>(null);
  const [removing,setRemoving]=useState(false);
  const pick=(action:()=>void)=>()=>{setAnchor(null);action();};
  return <>
    <ChromeActions><IconButton aria-label="More actions" aria-haspopup="menu" aria-expanded={!!anchor} onClick={event=>setAnchor(event.currentTarget)}><MoreVert/></IconButton></ChromeActions>
    <Menu anchorEl={anchor} open={!!anchor} onClose={()=>setAnchor(null)} anchorOrigin={{vertical:'bottom',horizontal:'right'}} transformOrigin={{vertical:'top',horizontal:'right'}}>
      {edit&&<MenuItem onClick={pick(edit)} sx={{minHeight:48}}><ListItemText>Edit service record</ListItemText></MenuItem>}
      {view&&<MenuItem onClick={pick(view)} sx={{minHeight:48}}><ListItemText>View every step</ListItemText></MenuItem>}
      <MenuItem onClick={pick(()=>setRemoving(true))} sx={{minHeight:48,color:'error.main'}}><ListItemText>Remove from history</ListItemText></MenuItem>
    </Menu>
    <RemoveVisit session={session} close={close} open={removing} setOpen={setRemoving}/>
  </>;
}
export function RemoveVisit({session,close,open:shown,setOpen:show}:{session:Session;close:()=>void;open?:boolean;setOpen?:(open:boolean)=>void}){
  const [own,setOwn]=useState(false);
  const open=shown??own, setOpen=show??setOwn;
  const remove=useMutation({mutationFn:()=>setRemoved(session.vehicleId,session,true),onSuccess:close});
  return <>
    {!show&&<Button color="error" sx={{alignSelf:'start'}} onClick={()=>setOpen(true)}>Remove from history</Button>}
    <Confirm open={open} title={`Remove the ${shortDate(session.work.date)} service?`}
      text="This service will no longer count toward maintenance. Odometer readings and inventory stay unchanged. You can restore the service and its photos from Removed services."
      action="Remove service" close={()=>setOpen(false)} confirm={()=>remove.mutate()} busy={remove.isPending} error={remove.error}/>
  </>;
}
export function RemovedVisits({data,refresh}:{data:Overview;refresh:()=>Promise<unknown>}){
  const restore=useMutation({mutationFn:(row:{id:string;revision:number})=>setRemoved(data.vehicle.id,row,false),onSuccess:refresh});
  if(!data.removedServices?.length)return null;
  return <Disclosure small title="Removed services" count={data.removedServices.length}>
    {data.removedServices.map(row=><Stack key={row.id} direction="row" alignItems="center" gap={1} py={1}>
      <Box flex={1}>{shortDate(row.date)}<Typography variant="body2">{row.title}</Typography></Box>
      <Button disabled={restore.isPending} onClick={()=>restore.mutate(row)}>Restore</Button>
    </Stack>)}
    <Message error={restore.error}/>
  </Disclosure>;
}
