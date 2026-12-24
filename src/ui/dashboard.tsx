'use client';
// Garage home (round 4 frame C1): one feed per car. Now (the due work or the paused job), coming up, then done; the done
// list is the history, one tap from each visit. The car name in the bar switches cars; search opens the guides; Log work heads the done list.
import {lowerFirst} from '../domain/job-names';
import {useState} from 'react';
import { useArrival } from './motion';
import {useQuery} from '@tanstack/react-query';
import {Add,BuildRounded,ChevronRight,ExpandMore,Search} from '@mui/icons-material';
import {Alert,Box,Button,ButtonBase,IconButton,LinearProgress,Link,Menu,MenuItem,Stack,Typography} from '@mui/material';
import {catalog} from '../content/catalog';
import {bundleFor,carState,planLabel,type CarState} from '../domain/bundle';
import {profiles,type ReadingPhoto,type Session,type VehicleId,vehicleId} from '../domain/model';
import type {NeedItem,NeedsResult} from '../domain/needs';
import {ago,resumeSummary} from '../domain/resume';
import {request,type Overview} from './api';
import {CancelJob} from './cancel-job';
import {Loading} from './loading';
import {opensAsVisit,shortDate,VisitRow} from './history-visit';
import {carStateText,draftTitle,journeySteps,runStepLabel} from './journey-steps';
import {quickRows,type QuickRow} from './quick-jobs';
import {cardSx,Group,JobThumb,rowLine,thumbInset} from './group';
import {JobIcon} from './job-icons';
import {LogWorkSheet} from './planner';
import {checkInLabel,CheckInSheet,DisplayCamera,type CheckInStart,InServiceSheet,miles,shortReason,useNeeds} from './needs';
import {Sheet} from './sheet';
import {ChromeActions} from './task-page';
import {TireWear} from './tire-wear';

export type Screen='Garage'|'Service'|'History'|'Library'|'Inventory'|'Usage'|'Settings';
/** Planner entry points. `task:<id>` seeds the plan with one catalog task. */
export type Intent='setup-tires'|'setup-oil'|'schedule'|'oil'|'coolant'|'rotate'|'filters'|'wheel-area'|'inspection'|'issues'|'specifications'|'shopping'|'past'|'tire-wear'|'edit-record'|`task:${string}`;

const latestDraft=(sessions:Session[])=>sessions.filter(row=>row.status==='draft').sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];
const attention:CarState[]=['Past due','Finding','Needs reading','Due'];
const visitSx={...cardSx,p:2} as const;
const DONE_SHOWN=4,COMING_SHOWN=3,ALSO_SHOWN=3;

export function Dashboard({data,go,open,openVisit,refresh}:{data:Overview;go:(screen:Screen,intent?:Intent)=>void;open:(session:Session)=>void;
  openVisit:(id:string)=>void;refresh:()=>Promise<unknown>}){
  const id=data.vehicle.id;
  const needs=useNeeds(id);
  const arrival=useArrival(needs.isPending);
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
  const named=!!bundle&&/^Minder .* service$|-mile service$/.test(bundle.title);
  // The rows Plan shows as due, in Plan's order and words.
  const jobs=needs.data?quickRows(id,needs.data.items).filter(row=>row.due):[];
  const upcoming=bundle?[...bundle.comingUp,...bundle.conditional]:[];
  // Home shows a job once, at its first due point; the sheet lists its other conditions too.
  const soon=upcoming.filter((item,index)=>upcoming.findIndex(row=>row.taskId===item.taskId)===index);
  const finished=data.sessions.filter(row=>row.status==='finished').sort((a,b)=>b.work.date.localeCompare(a.work.date)||b.updatedAt.localeCompare(a.updatedAt));
  const reading=<ReadingLine vid={id} needs={needs.data} photo={(data.readingPhotos??[]).find(row=>row.readingId===data.readings[0]?.id)} open={()=>setCheckIn(true)} onPhoto={setCheckIn}/>;
  return <Stack sx={{pb:3,...arrival&&{'& > :not([role=status])':arrival}}}>
    <ChromeActions><IconButton aria-label="Search guides" onClick={()=>go('Library')}><Search/></IconButton></ChromeActions>
    {needs.isPending?<Loading shape="home" label="Loading"/>:needs.error?
      <Alert severity="error" action={<Button onClick={()=>needs.refetch()}>Retry</Button>}>{needs.error.message}</Alert>:bundle&&<>
      {draft?<ResumeCard key={draft.id} session={draft} reading={reading} resume={()=>open(draft)}/>:
        <Box sx={visitSx}><CarPhoto car={id}/>
          {reading}
          {/* A milestone or Minder code names the service; otherwise its first job does. */}
          <Typography component="h2" sx={{fontSize:24,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.2,mt:1.5}}>
            {!due.length?'Nothing due':named?bundle.title:jobs.length&&jobs[0].key!=='checks'?jobs[0].label:'Checks due'}</Typography>
          {checkInFirst&&!due.length&&<Typography color="text.secondary" mt={.5}>Add a current odometer reading to see what’s due.</Typography>}
          {due.length>0&&<DueJobs vid={id} rows={jobs} findings={due.filter(item=>!item.taskId).map(item=>item.title)} named={named}/>}
          <Stack gap={1} mt={2}>
            {checkInFirst&&<Button variant="contained" onClick={()=>setCheckIn(true)} sx={{minHeight:56}}>{checkInLabel(id,!!needs.data.odometer)}</Button>}
            <Button variant={checkInFirst||!due.length?'outlined':'contained'} onClick={()=>go('Service')} sx={{minHeight:56}}>
              {due.length?planLabel(bundle.title):'Plan'}</Button>
          </Stack>
        </Box>}
      {serviceBlocker&&<Link component="button" variant="body2" color="text.secondary" onClick={()=>setInService(true)} sx={{minHeight:48,textAlign:'left',alignSelf:'start'}}>
        Set in-service date
      </Link>}
      {draft&&alsoDue.length>0&&<Group title="Also due">
        {alsoDue.slice(0,ALSO_SHOWN).map(item=><JobRow key={item.requirementKey} vid={id} item={item} open={()=>go('Service')}/>)}
        {alsoDue.length>ALSO_SHOWN&&<MoreRow label={`${alsoDue.length-ALSO_SHOWN} more`} open={()=>go('Service')}/>}
      </Group>}
      {upcoming.length>0&&<Group title="Coming up">
        {soon.slice(0,COMING_SHOWN).map(item=><JobRow key={item.requirementKey} vid={id} item={item} detail={shortReason(item)}/>)}
        {upcoming.length>Math.min(soon.length,COMING_SHOWN)&&<MoreRow label={`${upcoming.length-Math.min(soon.length,COMING_SHOWN)} more`} open={()=>setComingUp(true)}/>}
      </Group>}
      <Sheet name="coming-up" open={comingUp} close={()=>setComingUp(false)} title="Coming up">
        <Stack sx={{mx:-2.5}}>{upcoming.map(item=><JobRow key={item.requirementKey} vid={id} item={item} detail={shortReason(item)}/>)}</Stack>
      </Sheet>
      <TireWear data={data} refresh={refresh} open={()=>go('History','tire-wear')}/>
    </>}
    {finished.length?<Group title="Done" list action={<Button startIcon={<Add/>} onClick={()=>setLogging(true)} sx={{px:1}}>Log work</Button>}>
      {finished.slice(0,DONE_SHOWN).map(row=><VisitRow key={row.id} row={row} onOpen={()=>opensAsVisit(row)?openVisit(row.id):open(row)}/>)}
      <Box component="li"><MoreRow label="All history" detail={finished.length>DONE_SHOWN?`${finished.length} visits`:undefined} open={()=>go('History')}/></Box>
    </Group>:<Box sx={{...cardSx,mt:3}}><ButtonBase onClick={()=>setLogging(true)} sx={{width:'100%',minHeight:64,px:2,gap:1.5,justifyContent:'flex-start',textAlign:'left'}}>
      <Box aria-hidden sx={{width:48,height:48,flex:'none',borderRadius:'11px',display:'grid',placeItems:'center',bgcolor:'action.hover',color:'primary.main'}}><Add/></Box>
      <Typography sx={{fontWeight:600}}>Log work</Typography>
    </ButtonBase></Box>}
    <CheckInSheet start={checkIn} close={()=>setCheckIn(false)} data={data} needs={needs.data}/>
    <LogWorkSheet open={logging} close={()=>setLogging(false)} data={data} refresh={refresh} saved={row=>opensAsVisit(row)?openVisit(row.id):open(row)}/>
    {serviceBlocker&&<InServiceSheet open={inService} close={()=>setInService(false)} data={data} hint={serviceBlocker.kind==='in-service-unknown'?serviceBlocker.hint:null}/>}
  </Stack>;
}

const carPhoto=(car:VehicleId)=>`/guide/local-guided/cars/${car}.webp`;
/** The car across the top of its card (src/content/car-photos.json); nothing when the private cache lacks it. */
function CarPhoto({car}:{car:VehicleId}){
  const [failed,setFailed]=useState(false);
  if(failed)return null;
  return <Box component="img" src={carPhoto(car)} alt="" onError={()=>setFailed(true)}
    sx={{display:'block',width:'calc(100% + 32px)',maxWidth:'none',m:-2,mb:1.5,aspectRatio:'2',maxHeight:280,objectFit:'cover',objectPosition:'50% 60%',bgcolor:'action.hover'}}/>;
}

/** The due jobs, up to four with their pictures and names, then the rest in words: the jobs Plan opens with. */
function DueJobs({vid,rows,findings,named}:{vid:VehicleId;rows:QuickRow[];findings:string[];named:boolean}){
  const jobs=rows.filter(row=>row.key!=='checks'),checks=rows.find(row=>row.key==='checks')?.tasks.length??0;
  const rest=[...jobs.slice(4).map(row=>row.label),...findings,...checks?[`${checks} ${jobs.length?'other ':''}check${checks===1?'':'s'}`]:[]]
    .map((text,index)=>jobs.length&&!index||index?lowerFirst(text):text);
  return <>
    {jobs.length>(named?0:1)&&<Box component="ul" sx={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:1,m:0,p:0,mt:1.5,listStyle:'none',maxWidth:{sm:400}}}>
      {jobs.slice(0,4).map(row=><Box component="li" key={row.key}>
        <JobIcon vehicle={vid} task={row.picture} radius={14}/>
        <Typography sx={{fontSize:13,fontWeight:600,lineHeight:1.25,mt:.75,textWrap:'balance'}}>{row.label}</Typography>
      </Box>)}
    </Box>}
    {rest.length>0&&<Typography sx={{fontSize:16,color:'text.secondary',mt:1.25}}>{jobs.length?'Also ':''}{rest.join(', ')}</Typography>}
  </>;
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
      sx={{flexShrink:0,height:40,pl:1.75,pr:1,mr:1,gap:.25,borderRadius:'20px',border:1,borderColor:'divider',bgcolor:'background.paper',fontSize:15,fontWeight:650}}>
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
  return <Stack direction="row" alignItems="center" gap={1.5} sx={{py:.5}}>
    <Box component="img" src={carPhoto(vid)} alt="" sx={{width:72,height:44,objectFit:'cover',borderRadius:'10px',bgcolor:'action.hover'}}/>
    <Box><Typography sx={{fontWeight:650,fontSize:17,lineHeight:1.3}}>{profiles[vid].short}</Typography>
      {state&&<Typography sx={{fontSize:14,color:tone}}>{state}</Typography>}</Box>
  </Stack>;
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
  return <Box sx={visitSx}><CarPhoto car={session.vehicleId}/>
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

/** A due or coming job: its picture, its name and why it's listed. */
function JobRow({vid,item,detail,open}:{vid:VehicleId;item:NeedItem;detail?:string;open?:()=>void}){
  const body=<><JobThumb vehicle={vid} task={item.taskId}/>
    <Box flex={1} minWidth={0}><Typography sx={{fontWeight:600,lineHeight:1.3}}>{item.title}</Typography>
      {detail&&<Typography sx={{fontSize:14,color:'text.secondary'}}>{detail}</Typography>}</Box></>;
  const sx={...rowLine(thumbInset),display:'flex',alignItems:'center',justifyContent:'flex-start',gap:1.5,width:'100%',minHeight:68,px:2,py:1,textAlign:'left'} as const;
  return open?<ButtonBase onClick={open} sx={sx}>{body}<ChevronRight sx={{color:'text.secondary',mr:-.75}}/></ButtonBase>:<Box sx={sx}>{body}</Box>;
}
function MoreRow({label,detail,open}:{label:string;detail?:string;open:()=>void}){
  return <ButtonBase onClick={open} sx={{width:'100%',minHeight:52,px:2,gap:1,justifyContent:'flex-start',textAlign:'left',color:'primary.main'}}>
    <Typography sx={{flex:1,fontWeight:600}}>{label}</Typography>
    {detail&&<Typography color="text.secondary">{detail}</Typography>}<ChevronRight sx={{color:'text.secondary',mr:-.75}}/>
  </ButtonBase>;
}
