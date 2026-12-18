'use client';
import {ServiceStock} from './service-stock';
import {useMutation} from '@tanstack/react-query';
import {request} from './api';
import {useState,type ReactNode} from 'react';
import {Add,EditOutlined,ExpandMore} from '@mui/icons-material';
import {Box,Button,ButtonBase,Checkbox,FormControlLabel,Stack,TextField,Typography} from '@mui/material';
import {emptyResult,entry,type Entry,type Photo,type Session,type Work} from '../domain/model';
import {tireInstance,missingTireChecks,tireStep,tireSurfaces} from '../domain/tire-inspection';
import {wheelInstance,missingWheelObservations,wheelPart,wheelParts} from '../domain/wheel-area';
import {decisionFor} from '../domain/job-decisions';
import {walkthroughSteps,markableDone,observationStep} from '../domain/walkthrough';
import {positionLabel} from '../domain/labels';
import {Message,DateBox,FindingChip,ReadingField} from './common';
import {journeySteps,modeOf} from './journey-steps';
import {shortDate} from './needs';
import {taskValues} from './record-summary';
import {undocumentedCheck} from '../server/report-rows';
import {PhotoPanel,PhotoGallery,type PhotoUploads} from './photos';
import type {Overview} from './api';

function ReviewGroup({label,count,children}:{label:string;count?:number;children:ReactNode}){
  return <Box component="details" sx={{borderBottom:1,borderColor:'divider','&[open] > summary svg':{transform:'rotate(180deg)'}}}>
    <Box component="summary" sx={{display:'flex',alignItems:'center',gap:1,minHeight:52,cursor:'pointer',listStyle:'none','&::-webkit-details-marker':{display:'none'}}}>
      <Typography fontWeight={650} flex={1}>{label}</Typography>
      <Typography color="text.secondary">{count}</Typography><ExpandMore color="action"/>
    </Box>
    <Box sx={{pb:1.5}}>{children}</Box>
  </Box>;
}

type FollowUp={component:string;position:string;notes:string};
type Line={issue?:FollowUp;title:string;detail?:string;photo?:Photo;index:number;status?:'yellow'|'red'};
export function reviewLines(session:Session,entries:Entry[],photos:Photo[],history:Session[]=[]){
  const done:Line[]=[],unseen:Line[]=[],attention:Line[]=[],deferred:Line[]=[];
  const steps=journeySteps(session);
  // A merged screen can carry several distinct observations. Read each original key once.
  const observations=walkthroughSteps(session);
  const itemized=new Set(observations.filter(row=>session.work.results[row.key]?.done).map(row=>row.procedure.id));
  const linked=entries.filter(entry=>entry.kind==='issue'&&entry.linkedSessionId===session.id&&entry.state!=='Resolved');
  const shown=new Set<string>();
  for(const {procedure,step,position,key} of observations){
    const match=steps.findIndex(row=>row.finishes?.some(item=>item.key===key)||row.corner?.some(item=>item.key===key)||row.tire?.key===key);
    const index=match>=0?match:steps.findIndex(row=>row.key===key||row.covers?.some(item=>item.key===key)||row.group?.some(item=>item.key===key));

    const result=session.work.results[key]??emptyResult();
    const state=session.work.taskStates[procedure.id];
    const first=observations.find(row=>row.procedure.id===procedure.id)?.key===key;
    if(state==='deferred'&&first)deferred.push({index,title:procedure.title,detail:session.work.reasons[procedure.id]});
    const guided=modeOf(session,procedure.id)==='guided';
    const filedAsRecord=markableDone(procedure)&&!itemized.has(procedure.id)&&!observations.some(row=>row.procedure.id===procedure.id&&session.work.results[row.key]);
    if(procedure.action!=='inspect'||!guided||filedAsRecord){
      if(first&&state==='done'){
        const values=taskValues(session,{procedure,milestone:null,reason:''});
        const detail=values||(procedure.action==='inspect'?undocumentedCheck:undefined);
        if(result.status==='red'||result.status==='yellow'){
          attention.push({index,title:procedure.title,status:result.status,detail:[result.notes,values].filter(Boolean).join(', ')});
        }else if(decisionFor(session.work,procedure.id)==='done'&&detail)done.push({index,title:procedure.title,detail});
      }
      continue;
    }
    if(!observationStep(step))continue;
    const title=step.id===tireStep?position+' tire':[positionLabel(position),step.label].filter(Boolean).join(' ');
    if(result.status==='na'){unseen.push({index,title,detail:'Not applicable'});continue;}
    const part=wheelPart(step.id);
    const missing=step.id===tireStep?missingTireChecks(result):part?[
      ...missingWheelObservations(part,result).map(row=>row.label),
      ...step.measures.filter(field=>field.required&&result.readings[field.id]===undefined).map(field=>field.label),
    ]:[];
    // Unvisited positions are covered by the job awaiting review.
    const openTask=state!=='done'&&state!=='skipped';
    if((missing.length||!result.done||result.status==='gray')&&(result.done||!openTask))unseen.push({index,title,detail:missing.join(', ')});
    const measured=step.measures.filter(field=>result.readings[field.id]!==undefined);
    const values=measured.map(field=>`${field.label} ${result.readings[field.id]}${field.unit.startsWith('/')?'':' '}${field.unit}`);
    const surfaces=step.id===tireStep?Object.entries(tireSurfaces).map(([id,label])=>({label,state:result.tireCoverage?.[id as keyof typeof tireSurfaces]})):
      part?wheelParts[part].surfaces.map(surface=>({label:surface.label,state:result.wheelCoverage?.[surface.id]})):[];
    const clear=surfaces.filter(surface=>surface.state==='clear').map(surface=>surface.label);
    if(result.done&&(clear.length>0||values.length>0)&&(part||step.id===tireStep)){
      done.push({index,title,detail:[...clear,...values].join(', ')});
    }
    if(result.status==='red'||result.status==='yellow'){
      const component=part?step.id:procedure.id;
      const instance=(visit:Session,at:string)=>part?wheelInstance(visit,part,at):step.id===tireStep?tireInstance(visit,at):undefined;
      const current=instance(session,position);
      const finding=entries.find(row=>{
        if(row.kind!=='issue'||row.state==='Resolved'||row.component!==component)return false;
        const visit=row.linkedSessionId===session.id?session:history.find(item=>item.id===row.linkedSessionId);
        if(current&&visit)return current===instance(visit,row.position);
        return row.position===position&&(part||step.id===tireStep||row.title===title||row.title.startsWith(step.label));
      });
      if(finding)shown.add(finding.id);
      const photo=photos.find(item=>item.kind==='photo'&&item.task===procedure.id&&item.position===position&&(item.step===step.id||item.component===step.id));
      const affected=surfaces.filter(surface=>surface.state==='stop'||surface.state==='monitor').map(surface=>surface.label);
      const findingText=[...affected,result.notes||finding?.notes,result.followUp].filter(Boolean).join(', ');
      const detail=findingText||values.join(', ');
      attention.push({index,title,photo,status:result.status,detail,issue:finding?undefined:{component,position,notes:detail}});
    }else if(result.done&&result.status==='green'&&!part&&step.id!==tireStep)done.push({index,title,detail:values.join(', ')});
  }
  for(const entry of linked.filter(row=>!shown.has(row.id))){
    attention.push({index:steps.findIndex(row=>(row.procedure.id===entry.component||row.step.id===entry.component)&&row.position===entry.position),
      title:entry.title,detail:entry.notes,status:entry.state==='Open'?'red':'yellow'});
  }
  return {done,unseen,attention,deferred};
}

export function ServiceReview({session,data,photos,uploads,pick,edit,flush,refresh,resetOptions,toggleReset}:{
  session:Session;data:Overview;photos:Photo[];uploads:PhotoUploads;pick:(index:number)=>void;edit:(update:(work:Work)=>Work)=>void;
  flush:()=>Promise<boolean>;refresh:()=>Promise<unknown>;resetOptions:string[];toggleReset:(id:string,checked:boolean)=>void;
}){
  // An empty odometer stays an open field while it is typed; a carried-over one is a line.
  const editing=session.status==='finished';
  const [editReading,setEditReading]=useState(session.work.odometer===null);
  const [details,setDetails]=useState(!!session.work.notes);
  const {done,unseen,attention}=reviewLines(session,data.entries,photos,data.sessions);
  const track=useMutation({mutationFn:async(line:Line)=>{
    if(!line.issue)return;
    if(!await flush())throw new Error('Save the inspection before tracking this issue.');
    const item=entry.parse({id:crypto.randomUUID(),vehicleId:session.vehicleId,kind:'issue',title:line.title,date:session.work.date,
      odometer:session.work.odometer,...line.issue,state:line.status==='red'?'Open':'Monitor',
      quantity:null,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0,linkedSessionId:session.id,resolvedOn:''});
    await request(`vehicle/${session.vehicleId}/entries`,'PUT',item);
    await refresh();
  }});
  const last=data.readings.find(row=>row.observedOn<=session.work.date);
  const previous=last?`Last ${last.miles.toLocaleString('en-US')} mi, ${shortDate(last.observedOn)}`:undefined;
  const row=(line:Line,i:number)=>{
    const body=<>{line.photo&&<Box component="img" alt="" src={'/api/file/'+line.photo.id+'/thumb'} sx={{width:56,height:56,flexShrink:0,borderRadius:'10px',objectFit:'cover'}}/>}
      <Box flex={1} minWidth={0}><Typography fontWeight={650}>{line.title}</Typography>{line.detail&&<Typography variant="body2" color="text.secondary">{line.detail}</Typography>}</Box>
      {line.status&&<FindingChip status={line.status}/>}</>;
    const sx={display:'flex',alignItems:'center',width:'100%',justifyContent:'start',gap:1.5,textAlign:'left',color:'text.primary',px:0,py:1,minHeight:56};
    return line.index<0?<Box key={i} sx={sx}>{body}</Box>:<Button key={i} onClick={()=>pick(line.index)} sx={sx}>{body}</Button>;
  };
  const findings=attention.every(line=>line.status==='red')?'Needs service':attention.every(line=>line.status!=='red')?'Monitor':'Findings';
  const heading=(text:string)=><Typography component="h2" sx={{fontSize:15,fontWeight:650,color:'text.secondary',pt:1.5}}>{text}</Typography>;
  return <Box>
    {attention.length>0&&<Box sx={{pb:.5,borderBottom:1,borderColor:'divider'}}>{heading(findings)}{attention.map((line,i)=><Box key={i}>
      {row(line,i)}
      {line.issue&&!editing&&<Button disabled={track.isPending} onClick={()=>track.mutate(line)} sx={{px:0}}>Track issue</Button>}
    </Box>)}<Message error={track.error}/></Box>}
    {unseen.length>0&&<ReviewGroup label="Not inspected" count={unseen.length}>{unseen.map(row)}</ReviewGroup>}
    {done.length>0&&<ReviewGroup label="Done" count={done.length}>{done.map(row)}</ReviewGroup>}
    <ServiceStock session={session} data={data} edit={edit}/>
    {/* The reading confirmed at the start carries over (mockup r3 10); the pencil opens the date and odometer. */}
    {session.work.odometer!==null&&!editReading?<ButtonBase onClick={()=>setEditReading(true)} aria-label={`Date and odometer: ${session.work.odometer.toLocaleString('en-US')} mi, ${shortDate(session.work.date)}. Edit`}
      sx={{width:'100%',minHeight:56,justifyContent:'space-between',gap:1.5,borderBottom:1,borderColor:'divider',fontSize:17,textAlign:'left'}}>
      <span><Box component="span" sx={{fontWeight:700}}>{session.work.odometer.toLocaleString('en-US')} mi</Box><Box component="span" sx={{color:'text.secondary'}}>, {shortDate(session.work.date)}</Box></span>
      <EditOutlined sx={{color:'text.secondary',fontSize:22}}/>
    </ButtonBase>:<Box sx={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',gap:1.25,mt:3}}>
      {editing&&(session.work.componentInstances||session.work.rotationLoggedAt)?<Typography>{shortDate(session.work.date)}</Typography>:<DateBox value={session.work.date} display={session.work.date?shortDate(session.work.date):'—'} set={date=>edit(work=>({...work,date}))}/>}
      <ReadingField label="Odometer" unit="mi" decimal={false} grouped value={session.work.odometer} last={previous}
        set={odometer=>edit(work=>({...work,odometer}))}/>
    </Box>}
    {resetOptions.map(id=><Box key={id}><FormControlLabel label={id==='scheduled'?'Maintenance reminder reset':'Reset code '+id}
      control={<Checkbox checked={session.work.resets.includes(id)} onChange={event=>toggleReset(id,event.target.checked)}/>}/></Box>)}
    {!editing&&<PhotoGallery uploads={uploads} row={session} existing={photos} ready={flush} refresh={refresh}/>}
    <Button startIcon={<Add/>} aria-expanded={details} onClick={()=>setDetails(!details)} sx={{px:.5,mt:1,minHeight:52}}>Note</Button>
    {details&&<Stack gap={1.5} mb={2}><TextField label="Note" multiline autoFocus={!session.work.notes} value={session.work.notes} onChange={event=>edit(work=>({...work,notes:event.target.value}))} slotProps={{htmlInput:{maxLength:10000}}}/>
      {!editing&&<ReviewGroup label="Documents" count={photos.filter(item=>item.kind==='document').length}><PhotoPanel row={session} existing={photos} ready={flush} refresh={refresh}/></ReviewGroup>}
    </Stack>}
  </Box>;
}
