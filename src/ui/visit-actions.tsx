'use client';
import {useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import {Box,Button,IconButton,Stack,Typography} from '@mui/material';
import {PictureAsPdfOutlined} from '@mui/icons-material';
import type {Session,ReportItem} from '../domain/model';
import {formatMiles,request,type Overview} from './api';
import {Confirm,Message} from './common';
import {shortDate} from './needs';
import {ChromeActions} from './task-page';

export function DashboardPhotos({data,session}:{data:Overview;session?:Session}){
  const photos=(data.readingPhotos??[]).filter(photo=>!session||
    photo.observedOn===session.work.date);
  if(!photos.length)return null;
  const items=<Stack direction="row" gap={1.5} sx={{overflowX:'auto',py:1}}>
    {photos.map(photo=><Box key={photo.id} component="a" href={`/api/file/${photo.id}/full`} target="_blank" rel="noreferrer"
      sx={{color:'text.primary',textDecoration:'none',flex:'0 0 144px'}}>
      <Box component="img" loading="lazy" src={`/api/file/${photo.id}/thumb`} alt="Dashboard" sx={{width:'100%',height:90,borderRadius:2,objectFit:'cover'}}/>
      {!session&&<Typography variant="body2">{shortDate(photo.observedOn)}</Typography>}
      {photo.miles!=null&&<Typography variant="body2" color="text.secondary">{formatMiles(photo.miles)}</Typography>}
    </Box>)}
  </Stack>;
  return session?<Box><Typography component="h2" fontWeight={650}>Dashboard photos from this date</Typography>{items}</Box>:
    <Box component="details"><Box component="summary" sx={{cursor:'pointer',py:1.5,fontWeight:600}}>Dashboard photos ({photos.length})</Box>{items}</Box>;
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
export function RemoveVisit({session,close}:{session:Session;close:()=>void}){
  const [open,setOpen]=useState(false);
  const remove=useMutation({mutationFn:()=>setRemoved(session.vehicleId,session,true),onSuccess:close});
  return <>
    <Button color="error" sx={{alignSelf:'start'}} onClick={()=>setOpen(true)}>Remove from history</Button>
    <Confirm open={open} title={`Remove the ${shortDate(session.work.date)} service?`}
      text="This service will no longer count toward maintenance. Odometer readings and inventory stay unchanged. You can restore the service and its photos from Removed services."
      action="Remove service" close={()=>setOpen(false)} confirm={()=>remove.mutate()} busy={remove.isPending} error={remove.error}/>
  </>;
}
export function RemovedVisits({data,refresh}:{data:Overview;refresh:()=>Promise<unknown>}){
  const restore=useMutation({mutationFn:(row:{id:string;revision:number})=>setRemoved(data.vehicle.id,row,false),onSuccess:refresh});
  if(!data.removedServices?.length)return null;
  return <Box component="details"><Box component="summary" sx={{cursor:'pointer',py:1.5}}>Removed services ({data.removedServices.length})</Box>
    {data.removedServices.map(row=><Stack key={row.id} direction="row" alignItems="center" gap={1} py={1}>
      <Box flex={1}>{shortDate(row.date)}<Typography variant="body2">{row.title}</Typography></Box>
      <Button disabled={restore.isPending} onClick={()=>restore.mutate(row)}>Restore</Button>
    </Stack>)}
    <Message error={restore.error}/>
  </Box>;
}
