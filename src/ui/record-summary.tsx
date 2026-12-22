'use client';
// What a finished service record did, in the same groups as the journey's Done summary: Done, Not done, Deferred,
// Findings. Each task opens its own step results.
import {jobLabel} from '../domain/job-names';
import type { ReactNode } from 'react';
import { ChevronRight } from '@mui/icons-material';
import { Box,ButtonBase,Typography } from '@mui/material';
import { conditions,type Entry,type Session } from '../domain/model';
import {decisionLabels} from '../domain/job-decisions';
import { taskMode } from '../domain/execution';
import { recordedValues,serviceDetails } from '../server/report-rows';
import { longDate } from './history-visit';
import { Section } from './needs';

/** "December 2, 2026, 80,050 mi, DIY": the shop name when every task was a shop task. */
export function recordMeta(session:Session){
  const {date,odometer,provider,performedBy}=session.work;
  return [longDate(date),odometer===null?'Mileage not recorded':odometer.toLocaleString('en-US')+' mi',provider||performedBy].join(', ');
}

/** Shop that did one task: the per-task shop in a mixed session, otherwise the session's shop. */
export function taskShop(session:Session,id:string){
  const task=session.tasks.find(row=>row.procedure.id===id);
  if(!task||taskMode(task)!=='professional')return '';
  return session.work.taskProviders[id]||session.work.provider||'Shop';
}

/** Worst recorded condition across an inspection's positions. */
function conditionNote(session:Session,id:string){
  const statuses=Object.entries(session.work.results).filter(([key,result])=>key.startsWith(id+'/')&&result.done).map(([,result])=>result.status);
  const red=statuses.filter(status=>status==='red').length,yellow=statuses.filter(status=>status==='yellow').length;
  const parts=[red&&`${red} ${conditions.red.label.toLowerCase()}`,yellow&&`${yellow} ${conditions.yellow.label.toLowerCase()}`].filter(Boolean);
  if(parts.length)return parts.join(', ');
  return statuses.includes('green')?conditions.green.label:'';
}

/** Values entered for a done task: record fields, and for a service its step measurements, e.g. "Amount added: 4.2 L". */
export function taskValues(session:Session,row:Session['tasks'][number]){
  const values=row.procedure.action==='inspect'?recordedValues(row.procedure,session.work):serviceDetails(session,row.procedure);
  return values.join('; ');
}

export function RecordSummary({session,entries,open}:{session:Session;entries:Entry[];open?:(procedureId:string)=>void}){
  const states=session.work.taskStates;
  const done=session.tasks.filter(task=>states[task.procedure.id]==='done');
  const incomplete=session.tasks.filter(task=>states[task.procedure.id]==='skipped');
  const deferred=session.tasks.filter(task=>states[task.procedure.id]==='deferred');
  const findings=entries.filter(row=>row.kind==='issue'&&row.linkedSessionId===session.id);
  const note=(id:string,...extra:(string|undefined)[])=>[...extra,taskShop(session,id)].filter(Boolean).join(', ');
  const line=(key:string,text:string,detail:string,go?:()=>void)=>{
    const body=<><Box sx={{flex:1,minWidth:0}}><Typography fontWeight={650}>{text}</Typography>
      {detail&&<Typography variant="body2" color="text.secondary">{detail}</Typography>}</Box>
      {go&&<ChevronRight fontSize="small" sx={{color:'text.secondary'}} aria-hidden/>}</>;
    const sx={display:'flex',alignItems:'center',gap:1,width:'100%',textAlign:'left',py:.9,minHeight:48,borderTop:1,borderColor:'divider'} as const;
    return go?<ButtonBase key={key} onClick={go} sx={{...sx,justifyContent:'flex-start','&:hover':{bgcolor:'action.hover'},'&.Mui-focusVisible':{bgcolor:'action.focus'}}}>{body}</ButtonBase>:
      <Box key={key} sx={sx}>{body}</Box>;
  };
  const task=(row:Session['tasks'][number],...extra:(string|undefined)[])=>line(row.procedure.id,jobLabel(row.procedure),note(row.procedure.id,...extra,session.work.jobNotes?.[row.procedure.id]),open&&(()=>open(row.procedure.id)));
  const list=(title:string,rows:ReactNode[])=>rows.length>0&&<Section title={title} count={rows.length}>{rows}</Section>;
  return <>
    {list('Done',done.map(row=>task(row,row.procedure.action==='inspect'?conditionNote(session,row.procedure.id):undefined,taskValues(session,row))))}
    {list('Not done',incomplete.map(row=>task(row,'Some positions not inspected')))}
    {list('Still due',deferred.map(row=>{
      const choice=session.work.jobDecisions?.[row.procedure.id];
      return task(row,choice?decisionLabels[choice]:'Deferred',session.work.reasons[row.procedure.id]);
    }))}
    {list('Findings',findings.map(row=>line(row.id,row.title,row.state==='Open'?conditions.red.label:row.state==='Monitor'?conditions.yellow.label:row.state)))}
  </>;
}
