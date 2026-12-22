'use client';
import {useEffect,useState} from 'react';
import {TickIcon} from './tick';
import {UsedStock} from './service-stock';
import {serviceNotes} from '../domain/job-decisions';
import { Check,WarningAmberRounded } from '@mui/icons-material';
import { Box,Stack,Typography } from '@mui/material';
import { conditions,type Photo,type Session } from '../domain/model';
import { visitSummary } from '../server/report-rows';
import { Disclosure,FindingChip } from './common';
import { soft } from './theme';
import { cardSx,JobThumb,rowLine,thumbInset } from './group';
import { miles,shortDate,shortReason,useNeeds } from './needs';
import { PhotoGallery } from './photos';
import {RecordMenu,VisitPdf,dashboardFor} from './visit-actions';
import type {Overview} from './api';
import type {ReportItem} from '../domain/model';

const findingColor={green:'success.main',yellow:'warning.main',red:'error.main',gray:'text.secondary'} as const;
const section={fontSize:20,fontWeight:700,letterSpacing:'-.015em',lineHeight:1.25,px:.5,pt:.5} as const;
const card={...cardSx,'& > *':{px:2}} as const;
type Corner=ReturnType<typeof visitSummary>['corners'][number];
/** "33 psi front, 30 psi rear" when each axle's pair agrees, else each corner. */
function pressures(corners:Corner[],key:'after'|'psi'){
  const value=(position:string)=>corners.find(corner=>corner.position===position)?.[key]??null;
  const axle=(left:string,right:string,name:string)=>{
    const a=value(left),b=value(right);
    if(a===null&&b===null)return [];
    return a===b?[`${a} psi ${name}`]:[a!==null?`${a} psi ${left.toLowerCase()}`:'',b!==null?`${b} psi ${right.toLowerCase()}`:''].filter(Boolean);
  };
  return [...axle('Left front','Right front','front'),...axle('Left rear','Right rear','rear')].join(', ');
}
/** A corner nobody looked at: no condition, tread, pad or other result, at most a pressure. */
const unseen=(corner:Corner)=>corner.tone==='gray'&&(!corner.tread||corner.tread==='Not measured')&&(!corner.pad||corner.pad==='Not measured')&&!corner.extra.length;
/** The record's own status words, without "still due" (the section says it). */
const dueStatus=(status:string)=>status.replace(/, still due$/,'');
const rule={borderTop:1,borderColor:'divider'} as const;

function VisitPhoto({photo,label}:{photo:Photo;label:string}){
  return <Box component="a" href={`/api/file/${photo.id}/full`} target="_blank" rel="noreferrer"
    aria-label={photo.notes||label} sx={{display:'block',flexShrink:0,borderRadius:1.25,overflow:'hidden',width:56,height:56,bgcolor:'action.hover'}}>
    <Box component="img" src={`/api/file/${photo.id}/thumb`} alt="" loading="lazy" sx={{display:'block',width:'100%',height:'100%',objectFit:'cover'}}/>
  </Box>;
}

/** Right after Finish, once: the tick draws itself. The bar has the date and mileage. */
function Saved(){
  const [on,setOn]=useState(false);
  useEffect(()=>{const timer=setTimeout(()=>setOn(true),220);return()=>clearTimeout(timer);},[]);
  return <Stack role="status" alignItems="center" sx={{textAlign:'center',pt:3,pb:1}}>
    <TickIcon state={on?'on':'off'} sx={{fontSize:76,color:'primary.main',mb:1.5}}/>
    <Typography component="h2" sx={{fontSize:26,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.2}}>Visit saved</Typography>
  </Stack>;
}

export function FinishedVisit({fresh,data,close,session,photos,report,openRecord,editRecord,refresh}:{/** Just finished, not reopened. */fresh?:boolean;refresh:()=>Promise<unknown>;session:Session;photos:Photo[];data:Overview;close:()=>void;report?:ReportItem;openRecord:()=>void;editRecord:()=>void}){
  const visit=visitSummary(session,photos);
  const notes=serviceNotes(session);
  // What this visit set the next due point for (round 4 frame C4): the jobs whose last service is this one.
  const needs=useNeeds(session.vehicleId);
  const next=(needs.data?.items??[]).filter(item=>item.lastPerformed?.sessionId===session.id&&item.category!=='condition'&&(item.due.miles!==null||item.due.date!==null))
    .sort((a,b)=>(a.due.miles??Infinity)-(b.due.miles??Infinity));
  // CR-V: the Minder shown after this visit, when it is the newest service (round 4 frame C4).
  const newest=!data.sessions.some(row=>row.id!==session.id&&row.status==='finished'&&row.work.date>session.work.date);
  // The code still left (owner, 2026-12-20): the entered code minus the jobs finished since, never derived from mileage.
  const left=needs.data?.minder;
  const minder=newest&&left?.rawCode&&left.observedOn>=session.work.date?left:null;
  // Corners nobody looked at collapse into one line under the tire check (council M1); pressures set stay in it.
  const quiet=visit.corners.length>0&&visit.corners.every(unseen);
  const set=quiet?pressures(visit.corners,'after'):'',read=quiet&&!set?pressures(visit.corners,'psi'):'';
  const tireLine=['Tires not inspected.',set&&`Pressure set to ${set}.`,read&&`Pressure ${read}.`].filter(Boolean).join(' ');
  const warn=visit.counts.red+visit.counts.yellow;
  const chip={display:'inline-flex',alignItems:'center',gap:.5,px:1.25,py:.6,borderRadius:99,fontSize:14,fontWeight:650} as const;
  return <Stack gap={2.5} sx={{maxWidth:760,mx:'auto',width:'100%'}}>
    <VisitPdf report={report} session={session} refresh={refresh}/>
    <RecordMenu session={session} edit={editRecord} view={openRecord} close={close}/>
    {fresh&&<Saved/>}
    {(visit.done.length>0||visit.deferred.length>0||warn>0)&&<Box component="ul" aria-label="Summary" sx={{display:'flex',justifyContent:fresh?'center':undefined,flexWrap:'wrap',gap:.75,m:0,p:0,listStyle:'none'}}>
      {visit.done.length>0&&<Box component="li" sx={theme=>({...chip,color:'primary.main',...soft('primarySoft')(theme)})}><Check sx={{fontSize:18}} aria-hidden/>{visit.done.length} done</Box>}
      {visit.deferred.length>0&&<Box component="li" sx={theme=>({...chip,color:'warning.main',...soft('warnSoft')(theme)})}><WarningAmberRounded sx={{fontSize:18}} aria-hidden/>{visit.deferred.length} still due</Box>}
      {(['red','yellow'] as const).filter(tone=>visit.counts[tone]>0).map(tone=><Box component="li" key={tone}
        sx={theme=>({...chip,color:findingColor[tone],...soft(tone==='yellow'?'warnSoft':'errorSoft')(theme)})}>{visit.counts[tone]} {conditions[tone].label}</Box>)}
    </Box>}
    {visit.findings.length>0&&<Box component="section" aria-label="Findings">
      <Typography component="h2" sx={{...section,mb:1}}>Findings</Typography>
      <Box sx={card}>{visit.findings.map((finding,i)=><Stack direction="row" key={i} gap={1.25} sx={{...(i?rule:{}),py:1.5}}>
        {finding.photos[0]&&<VisitPhoto photo={finding.photos[0]} label={`Photo 1, ${finding.title}`}/>}
        <Stack gap={.75} flex={1} minWidth={0}>
          <Stack direction="row" flexWrap="wrap" alignItems="start" justifyContent="space-between" gap={.75}>
            <Typography fontWeight={650}>{finding.title}</Typography>
            <FindingChip status={finding.tone}/>
          </Stack>
          {finding.note&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{finding.note}</Typography>}
          {!finding.note&&finding.readings.length>0&&<Typography variant="body2" color="text.secondary">{finding.readings.join(', ')}</Typography>}
          {finding.next&&<Typography variant="body2" fontWeight={650} sx={{whiteSpace:'pre-wrap'}}>{finding.next}</Typography>}
          {finding.photos.length>1&&<Stack direction="row" flexWrap="wrap" gap={.75}>
            {finding.photos.slice(1).map((photo,j)=><VisitPhoto key={photo.id} photo={photo} label={`Photo ${j+2}, ${finding.title}`}/>)}
          </Stack>}
        </Stack>
      </Stack>)}</Box>
    </Box>}
    {visit.done.length>0&&<Box component="section" aria-label="Done">
      <Typography component="h2" sx={{...section,mb:1}}>Done</Typography>
      <Box sx={cardSx}>{visit.done.map(({id,title,details})=><Stack direction="row" alignItems="center" gap={1.5} key={id} sx={{...rowLine(thumbInset),px:2,py:1.25,minHeight:68}}>
        <JobThumb vehicle={session.vehicleId} task={id} badge="done"/>
        <Box flex={1} minWidth={0}><Typography fontWeight={600} lineHeight={1.3}>{title}</Typography>
          {details.map((text,j)=><Typography key={j} variant="body2" color="text.secondary">{text}</Typography>)}</Box>
      </Stack>)}</Box>
    </Box>}
    {visit.deferred.length>0&&<Box component="section" aria-label="Still due">
      <Typography component="h2" sx={{...section,mb:1}}>Still due</Typography>
      <Box sx={cardSx}>{visit.deferred.map(({id,title,detail,status})=><Stack direction="row" alignItems="center" gap={1.5} key={id} sx={{...rowLine(thumbInset),px:2,py:1.25,minHeight:68}}>
        <JobThumb vehicle={session.vehicleId} task={id} badge="due"/>
        <Box flex={1} minWidth={0}><Typography fontWeight={600} lineHeight={1.3}>{title}</Typography>
          <Typography variant="body2" color="text.secondary">{quiet&&id==='tires'?tireLine:dueStatus(status)}</Typography>
          {detail&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{detail}</Typography>}</Box>
      </Stack>)}</Box>
    </Box>}
    {visit.corners.length>0&&!(quiet&&visit.deferred.some(item=>item.id==='tires'))&&<Box component="section" aria-label="Tires and brakes">
      <Typography component="h2" sx={{...section,mb:1}}>Tires and brakes</Typography>
      {visit.corners.some(corner=>corner.tread&&corner.tread!=='Not measured')&&
        <Typography variant="body2" color="text.secondary" sx={{mb:1}}>Tread is listed inner, center, outer.</Typography>}
      <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1}}>
        {visit.corners.map(corner=><Stack key={corner.position} gap={.5}
          sx={{p:1.25,borderRadius:2,borderLeft:3,borderColor:findingColor[corner.tone],bgcolor:'background.paper'}}>
          <Typography component="h3" fontWeight={700}>{corner.position}</Typography>
          <Typography variant="body2" color={findingColor[corner.tone]} fontWeight={650}>
            {conditions[corner.status].label}
          </Typography>
          {[['Tread',corner.tread],['Pressure',corner.pressure],['Pad lining',corner.pad]].map(([label,value])=>value&&
            <Stack key={label} component="div" direction="row" justifyContent="space-between" flexWrap="wrap" columnGap={.5}>
              <Typography variant="body2" color="text.secondary">{label}</Typography>
              <Typography variant="body2" fontWeight={650}>{value}</Typography>
            </Stack>)}
          {corner.padTone==='red'&&<Typography variant="body2" color="error.main">Replace brake pads</Typography>}
          {corner.padTone==='yellow'&&<Typography variant="body2" color="warning.main">Plan to replace pads</Typography>}
          {corner.extra.map(({label,value,tone},i)=><Typography key={i} color={findingColor[tone]} variant="body2">{label}, {value}</Typography>)}
        </Stack>)}
      </Box>
    </Box>}
    {visit.checks.length>0&&<Disclosure title="Inspection details" count={visit.checks.length}>
      {visit.checks.map(({title,detail,status},i)=><Box key={i} sx={{...(i?rule:{}),py:1}}>
        <Typography fontWeight={650}>{title}</Typography>
        {status&&<Typography variant="body2" color={status==='na'?'text.secondary':findingColor[status]}>
          {conditions[status].label}
        </Typography>}
        {detail&&<Typography variant="body2" color="text.secondary">{detail}</Typography>}
      </Box>)}
    </Disclosure>}
    {visit.other.length>0&&<Box>
      <Typography component="h2" sx={{...section,mb:1}}>Other observations</Typography>
      <Box sx={card}>{visit.other.map(({title,note,next},i)=><Box key={i} sx={{...(i?rule:{}),py:1}}>
        <Typography fontWeight={650}>{title}</Typography>
        {note&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{note}</Typography>}
        {next&&<Typography variant="body2" fontWeight={650} sx={{whiteSpace:'pre-wrap'}}>{next}</Typography>}
      </Box>)}</Box>
    </Box>}
    <UsedStock session={session}/>
    <PhotoGallery row={session} existing={photos} ready={async()=>true} refresh={refresh} dashboard={dashboardFor(data,session)}/>
    {notes.length>0&&<Box>
      <Typography component="h2" sx={{...section,mb:1}}>Notes</Typography>
      <Box sx={cardSx}><Typography sx={{whiteSpace:'pre-wrap',px:2,py:1.75}}>{notes.join('\n')}</Typography></Box>
    </Box>}
    {(next.length>0||minder)&&<Box component="section" aria-label="Next due">
      <Typography component="h2" sx={{...section,mb:1}}>Next due</Typography>
      <Box sx={card}>{minder&&<Stack direction="row" alignItems="baseline" gap={2} sx={{py:1.5}}>
        <Typography fontWeight={650} sx={{flex:1,minWidth:0}}>Minder {minder.rawCode}</Typography>
        {minder.oilLifePct!=null&&<Typography color="text.secondary">oil life {minder.oilLifePct}%</Typography>}
      </Stack>}
      {next.map((item,i)=><Stack key={item.requirementKey} direction="row" alignItems="baseline" gap={2} sx={{...(i||minder?rule:{}),py:1.5}}>
        <Typography fontWeight={650} sx={{flex:1,minWidth:0}}>{item.title}</Typography>
        <Typography color="text.secondary" sx={{textAlign:'right'}}>{item.due.miles!==null?`at ${miles(item.due.miles)}`:item.due.date?`by ${shortDate(item.due.date)}`:shortReason(item)}</Typography>
      </Stack>)}</Box>
    </Box>}
  </Stack>;
}
