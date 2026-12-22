'use client';
// Garage home (round 4 frame C1): one feed per car. Now (the due work or the paused job), coming up, then done; the done
// list is the history, one tap from each visit. The car name in the bar switches cars; search opens the guides; Log work floats.
import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {Add,BuildRounded,ChevronRight,ExpandMore,Search} from '@mui/icons-material';
import {Alert,Box,Button,ButtonBase,Fab,IconButton,LinearProgress,Link,Menu,MenuItem,Stack,Typography} from '@mui/material';
import {catalog} from '../content/catalog';
import {bundleFor,carState,planLabel,type CarState} from '../domain/bundle';
import {localDate,profiles,type ReadingPhoto,type Session,type VehicleId,vehicleId} from '../domain/model';
import type {NeedItem,NeedsResult} from '../domain/needs';
import {ago,resumeSummary} from '../domain/resume';
import {visitSummary as visitReport} from '../server/report-rows';
import {request,type Overview} from './api';
import {CancelJob} from './cancel-job';
import {DelayedSpinner,FindingChip} from './common';
import {opensAsVisit,shortDate,visitMiles,visitSummary} from './history-visit';
import {carStateText,draftTitle,journeySteps,lowerFirst,runStepLabel} from './journey-steps';
import {taskThumb} from './maintenance-visuals';
import {LogWorkSheet} from './planner';
import {checkInLabel,CheckInSheet,DisplayCamera,type CheckInStart,InServiceSheet,miles,shortReason,useNeeds} from './needs';
import {Sheet} from './sheet';
import {ChromeActions} from './task-page';

export type Screen='Garage'|'Service'|'History'|'Library'|'Inventory'|'Settings';
/** Planner entry points. `task:<id>` seeds the plan with one catalog task. */
export type Intent='setup-tires'|'setup-oil'|'schedule'|'oil'|'coolant'|'rotate'|'filters'|'wheel-area'|'inspection'|'issues'|'specifications'|'shopping'|'past'|'edit-record'|`task:${string}`;

const latestDraft=(sessions:Session[])=>sessions.filter(row=>row.status==='draft').sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];
const attention:CarState[]=['Past due','Finding','Needs reading','Due'];
const sectionSx={fontSize:16,fontWeight:700,color:'text.secondary',pt:1.5,pb:.5} as const;
const cardSx={p:2,borderRadius:'20px',bgcolor:'background.paper'} as const;
const DONE_SHOWN=4,COMING_SHOWN=3;

export function Dashboard({data,go,open,openVisit,refresh}:{data:Overview;go:(screen:Screen,intent?:Intent)=>void;open:(session:Session)=>void;
  openVisit:(id:string)=>void;refresh:()=>Promise<unknown>}){
  const id=data.vehicle.id;
  const needs=useNeeds(id);
  const [checkIn,setCheckIn]=useState<CheckInStart>(false);
  const [inService,setInService]=useState(false);
  const [comingUp,setComingUp]=useState(false);
  const [logging,setLogging]=useState(false);
  const draft=latestDraft(data.sessions);
  const blocker=(kind:string)=>needs.data?.blockers.find(row=>row.kind===kind);
  const serviceBlocker=blocker('in-service-unknown');
  // An old reading or a missing Honda Minder code makes "nothing due" a guess: check-in becomes the next action.
  const checkInFirst=!!needs.data&&(!needs.data.odometer||!!blocker('stale-odometer')||!!blocker('enter-minder-code')||!!blocker('minder-stale'));
  const bundle=needs.data&&bundleFor(needs.data,catalog);
  const due=bundle?bundle.areas.flatMap(area=>area.items):[];
  // With a job paused, the due work it doesn't cover.
  const alsoDue=draft?due.filter(item=>!draft.tasks.some(task=>task.procedure.id===item.taskId)):[];
  const upcoming=bundle?[...bundle.comingUp,...bundle.conditional]:[];
  const finished=data.sessions.filter(row=>row.status==='finished').sort((a,b)=>b.work.date.localeCompare(a.work.date)||b.updatedAt.localeCompare(a.updatedAt));
  const reading=<ReadingLine vid={id} needs={needs.data} photo={(data.readingPhotos??[]).find(row=>row.readingId===data.readings[0]?.id)} open={()=>setCheckIn(true)} onPhoto={setCheckIn}/>;
  return <Stack sx={{maxWidth:640,pb:10}}>
    <ChromeActions><IconButton aria-label="Search guides" onClick={()=>go('Library')}><Search/></IconButton></ChromeActions>
    {needs.isPending?<DelayedSpinner label="Loading maintenance needs"/>:needs.error?
      <Alert severity="error" action={<Button onClick={()=>needs.refetch()}>Retry</Button>}>{needs.error.message}</Alert>:bundle&&<>
      {draft?<ResumeCard key={draft.id} session={draft} reading={reading} resume={()=>open(draft)}/>:
        <Box sx={cardSx}>
          {reading}
          {/* A milestone names the service and lists its jobs under it; otherwise the jobs are the heading. */}
          <Typography component="h2" sx={{fontSize:24,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.2,mt:1.5}}>
            {!due.length?'Nothing due':/-mile service$/.test(bundle.title)?bundle.title:dueLine(due)}</Typography>
          {due.length>0&&/-mile service$/.test(bundle.title)&&<Typography sx={{fontSize:17,color:'text.secondary',mt:.5}}>{dueLine(due)}</Typography>}
          {checkInFirst&&!due.length&&<Typography color="text.secondary" mt={.5}>Add a current odometer reading to see what’s due.</Typography>}
          {due.length>0&&<Thumbs vid={id} items={due}/>}
          <Stack gap={1} mt={2}>
            {checkInFirst&&<Button variant="contained" onClick={()=>setCheckIn(true)} sx={{minHeight:56}}>{checkInLabel(id,!!needs.data.odometer)}</Button>}
            <Button variant={checkInFirst||!due.length?'outlined':'contained'} onClick={()=>go('Service')} sx={{minHeight:56}}>
              {due.length?planLabel(bundle.title):'Plan'}</Button>
          </Stack>
        </Box>}
      {serviceBlocker&&<Link component="button" variant="body2" color="text.secondary" onClick={()=>setInService(true)} sx={{minHeight:48,textAlign:'left',alignSelf:'start'}}>
        Set in-service date
      </Link>}
      {draft&&alsoDue.length>0&&<>
        <Typography component="h2" sx={sectionSx}>Also due</Typography>
        <ButtonBase onClick={()=>go('Service')} sx={{display:'flex',alignItems:'center',gap:1,py:1.25,textAlign:'left',borderBottom:1,borderColor:'divider'}}>
          <Typography sx={{flex:1,minWidth:0,fontSize:17}}>{dueLine(alsoDue)}</Typography>
          <ChevronRight sx={{color:'text.secondary'}}/>
        </ButtonBase>
      </>}
      {upcoming.length>0&&<>
        <Typography component="h2" sx={sectionSx}>Coming up</Typography>
        {upcoming.slice(0,COMING_SHOWN).map(item=><Row key={item.requirementKey} title={item.title} detail={shortReason(item)}/>)}
        {upcoming.length>COMING_SHOWN&&<ButtonBase onClick={()=>setComingUp(true)} sx={{justifyContent:'flex-start',minHeight:48,color:'primary.main',fontWeight:650,fontSize:16}}>
          {upcoming.length-COMING_SHOWN} more</ButtonBase>}
      </>}
      <Sheet name="coming-up" open={comingUp} close={()=>setComingUp(false)} title="Coming up">
        <Stack>{upcoming.map(item=><Row key={item.requirementKey} title={item.title} detail={shortReason(item)}/>)}</Stack>
      </Sheet>
    </>}
    <Typography component="h2" sx={sectionSx}>Done</Typography>
    {finished.length?<Box component="ol" aria-label="Done" sx={{m:0,p:0,listStyle:'none'}}>
      {finished.slice(0,DONE_SHOWN).map(row=><DoneRow key={row.id} row={row} open={()=>opensAsVisit(row)?openVisit(row.id):open(row)}/>)}
    </Box>:<Typography color="text.secondary" sx={{py:1}}>No service history yet</Typography>}
    <ButtonBase onClick={()=>go('History')} sx={{display:'flex',alignItems:'center',minHeight:52,justifyContent:'space-between',borderTop:1,borderBottom:1,borderColor:'divider',mt:1}}>
      <Typography sx={{fontSize:17,fontWeight:600}}>All history</Typography>
      <Stack direction="row" alignItems="center" sx={{color:'text.secondary'}}>
        {finished.length>DONE_SHOWN&&<Typography sx={{color:'text.secondary'}}>{finished.length} visits</Typography>}<ChevronRight/>
      </Stack>
    </ButtonBase>
    <Fab variant="extended" color="primary" onClick={()=>setLogging(true)}
      sx={{position:'fixed',right:{xs:16,md:32},bottom:'calc(env(safe-area-inset-bottom, 0px) + 16px)',height:56,px:2.5,borderRadius:'16px',textTransform:'none',fontSize:16,fontWeight:650,gap:1,zIndex:6}}>
      <Add/>Log work</Fab>
    <CheckInSheet start={checkIn} close={()=>setCheckIn(false)} data={data} needs={needs.data}/>
    <LogWorkSheet open={logging} close={()=>setLogging(false)} data={data} refresh={refresh} saved={row=>opensAsVisit(row)?openVisit(row.id):open(row)}/>
    {serviceBlocker&&<InServiceSheet open={inService} close={()=>setInService(false)} data={data} hint={serviceBlocker.kind==='in-service-unknown'?serviceBlocker.hint:null}/>}
  </Stack>;
}

/** The due jobs as one sentence: "Change engine oil and filter, rotate tires, check fluid levels + 4 more". */
function dueLine(items:NeedItem[]){
  const names=[...new Set(items.map(item=>item.title))];
  const shown=names.slice(0,3).map((name,index)=>index?lowerFirst(name):name);
  return shown.join(', ')+(names.length>3?` + ${names.length-3} more`:'');
}

/** A picture per due job, up to four: the video frame or photo its guide opens with. */
function Thumbs({vid,items}:{vid:VehicleId;items:NeedItem[]}){
  // Video frames first: reference photos sometimes carry the source's own labels.
  const found=[...new Set(items.flatMap(item=>{const path=item.taskId?taskThumb(vid,catalog[vid][item.taskId]):undefined;return path?[path]:[];}))];
  const paths=[...found.filter(path=>path.includes('/local-video/')),...found.filter(path=>!path.includes('/local-video/'))].slice(0,4);
  if(!paths.length)return null;
  return <Box aria-hidden sx={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:1,mt:1.75,maxWidth:{sm:300}}}>
    {paths.map(path=><Box key={path} component="img" src={path} alt="" loading="lazy" sx={{width:'100%',aspectRatio:'1',objectFit:'cover',borderRadius:'14px',display:'block',bgcolor:'action.hover'}}/>)}
  </Box>;
}

/** The car's name in the bar (home only); the menu switches cars and says which one needs attention. */
export function CarTitle({car,open}:{car:VehicleId;open:(anchor:HTMLElement)=>void}){
  return <ButtonBase onClick={event=>open(event.currentTarget)} aria-haspopup="menu" aria-label={`${profiles[car].short}, switch car`}
    sx={{gap:.25,borderRadius:2,px:.5,ml:-.5,minHeight:48,justifyContent:'flex-start'}}>
    <Typography component="h1" sx={{fontSize:28,fontWeight:750,letterSpacing:'-.02em'}}>{profiles[car].short}</Typography>
    <ExpandMore sx={{color:'text.secondary'}}/>
  </ButtonBase>;
}
/**
 * The car switch on per-car task pages (History, Settings, Inventory; UI council M7): one "CR-V ⌄" chip in the bar,
 * the same menu as Home. Inventory adds "Both cars", a filter of its own.
 */
export function CarChip({car,pick,both}:{car:VehicleId|'both';pick:(id:VehicleId|'both')=>void;both?:boolean}){
  const [anchor,setAnchor]=useState<HTMLElement|null>(null);
  const label=car==='both'?'Both cars':profiles[car].short;
  const choose=(id:VehicleId|'both')=>{setAnchor(null);if(id!==car)pick(id);};
  return <>
    <ButtonBase onClick={event=>setAnchor(event.currentTarget)} aria-haspopup="menu" aria-label={`${label}, switch car`}
      sx={{flexShrink:0,height:40,pl:1.75,pr:1,mr:{xs:1,sm:0},gap:.25,borderRadius:'20px',border:1,borderColor:'divider',bgcolor:'background.paper',fontSize:15,fontWeight:650}}>
      {label}<ExpandMore sx={{fontSize:20,color:'text.secondary'}}/>
    </ButtonBase>
    <Menu anchorEl={anchor} open={!!anchor} onClose={()=>setAnchor(null)}>
      {vehicleId.options.map(id=><MenuItem key={id} selected={id===car} onClick={()=>choose(id)} sx={{minWidth:200}}><CarOption vid={id}/></MenuItem>)}
      {both&&<MenuItem selected={car==='both'} onClick={()=>choose('both')} sx={{minWidth:200,fontWeight:650,fontSize:17,minHeight:48}}>Both cars</MenuItem>}
    </Menu>
  </>;
}
export function CarOption({vid}:{vid:VehicleId}){
  const needs=useNeeds(vid);
  const overview=useQuery({queryKey:['overview',vid],queryFn:()=>request<Overview>('vehicle/'+vid)});
  const open=overview.data?.sessions.filter(row=>row.status==='draft')??[];
  const state=carState(needs.data,open.length,open.filter(row=>row.work.stage==='work').length);
  const tone=state==='In progress'||state==='Planned'?'success.main':state&&attention.includes(state)?state==='Past due'?'error.main':'warning.main':'text.secondary';
  return <Box sx={{py:.25}}>
    <Typography sx={{fontWeight:650,fontSize:17,lineHeight:1.3}}>{profiles[vid].short}</Typography>
    {state&&<Typography sx={{fontSize:14,color:tone}}>{state}</Typography>}
  </Box>;
}

/** Odometer and date; the CR-V adds the owner-entered Minder code and oil life as a chip. Opens the check-in sheet. */
function ReadingLine({vid,needs,photo,open,onPhoto}:{vid:VehicleId;needs?:NeedsResult;photo?:ReadingPhoto;open:()=>void;onPhoto:(file:File)=>void}){
  const reading=needs?.odometer;
  const minder=vid==='crv'?needs?.minder:undefined;
  const code=minder?[minder.rawCode,minder.oilLifePct!==null&&`${minder.oilLifePct}%`].filter(Boolean).join(' '):'';
  const date=reading?shortDate(reading.observedOn,false):'';
  const minderDate=code&&minder&&reading&&minder.observedOn!==reading.observedOn?`Minder ${shortDate(minder.observedOn,false)}`:'';
  return <Stack direction="row" alignItems="center" gap={1}>
    <ButtonBase onClick={open} aria-label={[reading?`${miles(reading.miles)}, ${date}`:'Add odometer reading',code&&`Minder ${code}`].filter(Boolean).join('. ')}
      sx={{flex:1,minWidth:0,display:'flex',alignItems:'center',justifyContent:'flex-start',flexWrap:'wrap',columnGap:1.25,rowGap:.5,minHeight:44,textAlign:'left'}}>
      {code&&<Box component="span" sx={{display:'inline-flex',alignItems:'center',gap:.75,px:1.25,height:36,borderRadius:'10px',bgcolor:'#15241e',color:'#fff',fontWeight:750,fontSize:16}}>
        <BuildRounded sx={{fontSize:18,color:'#f2b84b'}}/>{code}</Box>}
      <Typography component="span" sx={{fontSize:16,color:reading?'text.secondary':'primary.main',fontWeight:reading?400:650}}>
        {reading?`${miles(reading.miles)}, ${date}`:'Add odometer reading'}
      </Typography>
      {vid==='crv'&&!minder&&<Typography component="span" sx={{fontSize:15,color:'primary.main',fontWeight:650,width:'100%'}}>Add Minder reading</Typography>}
      {minderDate&&<Typography component="span" sx={{fontSize:14,color:'text.secondary',width:'100%'}}>{minderDate}</Typography>}
    </ButtonBase>
    {photo&&<Box component="a" href={`/api/file/${photo.id}/full`} target="_blank" rel="noreferrer" aria-label="Photo of the display"
      sx={{flex:'none',width:44,height:44,borderRadius:'10px',overflow:'hidden',display:'block'}}>
      <Box component="img" src={`/api/file/${photo.id}/thumb`} alt="" sx={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/></Box>}
    <DisplayCamera onPhoto={onPhoto}/>
  </Stack>;
}

/** The paused job: last saved step, next step, progress and when it was paused. */
function ResumeCard({session,reading,resume}:{session:Session;reading:React.ReactNode;resume:()=>void}){
  const rows=journeySteps(session);
  const steps=rows.map(row=>({key:row.key,label:runStepLabel(session,row)}));
  const summary=resumeSummary(session,steps);
  // Where the car was left (UI council, Theo 2): the state on reaching the next screen, from the run order.
  const at=Math.max(0,Math.min(session.work.cursor,rows.length-1));
  const nextAt=session.work.results[rows[at]?.key]?.done?rows.findIndex((row,index)=>index>at&&!session.work.results[row.key]?.done):at;
  const state=summary.started?carStateText(session.vehicleId,rows[nextAt<0?at:nextAt]?.state):'';
  const title=draftTitle(session,useNeeds(session.vehicleId).data?.minder);
  return <Box sx={cardSx}>
    {reading}
    <Typography component="h2" sx={{fontSize:24,fontWeight:750,lineHeight:1.25,mt:1.5}}>{title}</Typography>
    {summary.started&&<Typography sx={{color:'text.secondary',fontWeight:650,mt:.25}}>Step {summary.step} of {summary.total}</Typography>}
    {summary.started&&<LinearProgress variant="determinate" value={summary.total?summary.step/summary.total*100:0} aria-hidden sx={{my:1.25,height:6,borderRadius:3}}/>}
    {state&&<Stack direction="row" gap={1} alignItems="center" sx={{mt:.25}}><BuildRounded fontSize="small" aria-hidden/><Typography sx={{fontWeight:700,fontSize:17}}>{state}</Typography></Stack>}
    {summary.lastDone&&<Typography sx={{color:'text.secondary',mt:.25}}>Last done: {summary.lastDone}</Typography>}
    {summary.next&&<Typography sx={{fontWeight:700,fontSize:18,mt:.5}}>{summary.started?'Next: ':'First: '}{summary.next}</Typography>}
    <Typography variant="body2" color="text.secondary" mt={.5}>{summary.started?'Paused':'Planned'} {ago(summary.updatedAt)}</Typography>
    <Stack direction="row" gap={1} alignItems="center" mt={1.5}>
      {/* Not started until Start on Prepare: it opens Prepare again. */}
      <Button variant="contained" onClick={resume} sx={{flex:1,minHeight:56}} aria-label={`${summary.started?'Resume':'Prepare'} ${lowerFirst(title)}`}>{summary.started?'Resume':'Prepare'}</Button>
      <CancelJob session={session}/>
    </Stack>
  </Box>;
}

function Row({title,detail}:{title:string;detail:string}){
  return <Stack direction="row" alignItems="baseline" gap={2} sx={{py:1.5,borderBottom:1,borderColor:'divider',minHeight:56}}>
    <Typography sx={{flex:1,minWidth:0,fontSize:17}}>{title}</Typography>
    {detail&&<Typography sx={{color:'text.secondary',textAlign:'right',maxWidth:'50%'}}>{detail}</Typography>}
  </Stack>;
}

/** A finished visit on the feed: date, what was done, the mileage and its worst finding. */
function DoneRow({row,open}:{row:Session;open:()=>void}){
  const report=visitReport(row,[]);
  const findings=report.findings.filter(finding=>finding.tone==='yellow'||finding.tone==='red');
  const worst=findings.some(finding=>finding.tone==='red')?'red':findings.length?'yellow':null;
  // The amber dot's meaning in words (Mara M4): "1 still due".
  const detail=[row.work.odometer!==null?visitMiles(row.work.odometer):'',report.deferred.length?`${report.deferred.length} still due`:'',findings[0]?lowerFirst(findings[0].title):''].filter(Boolean).join(', ');
  // Green when every job was done; amber when the visit was finished with jobs deferred or skipped (owner, 2026-12-14).
  const complete=row.tasks.every(({procedure})=>row.work.taskStates[procedure.id]==='done');
  return <Box component="li"><ButtonBase onClick={open} sx={{width:'100%',display:'grid',gridTemplateColumns:'56px 20px minmax(0,1fr) auto',alignItems:'center',columnGap:1,
    textAlign:'left',py:1.25,minHeight:64}}>
    <Typography sx={{color:'text.secondary',fontSize:16,whiteSpace:'nowrap'}}>{shortDate(row.work.date,row.work.date.slice(0,4)!==localDate().slice(0,4))}</Typography>
    <Box aria-hidden sx={{alignSelf:'stretch',display:'grid',placeItems:'center',position:'relative','&::before':{content:'""',position:'absolute',top:-10,bottom:-10,left:'50%',width:2,ml:'-1px',bgcolor:'divider'}}}>
      <Box sx={{width:12,height:12,borderRadius:'50%',bgcolor:complete?'primary.main':'warning.main',position:'relative'}}/></Box>
    <Box minWidth={0}>
      <Typography sx={{fontSize:18,fontWeight:700,lineHeight:1.3}}>{visitSummary(row)}</Typography>
      {detail&&<Typography sx={{color:'text.secondary',lineHeight:1.35}}>{detail}</Typography>}
    </Box>
    {worst?<FindingChip status={worst}/>:<span/>}
  </ButtonBase></Box>;
}
