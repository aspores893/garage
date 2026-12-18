'use client';
// The central journey: Plan -> Prepare -> Do -> Done (docs/PLANNING-CONTRACTS.md §4, docs/PRODUCT-DIRECTION.md).
import { ftlb } from '../domain/units';
import { useMemo,useState,type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ChevronRight,Close,ExpandMore,MenuBookOutlined,Search,ShoppingCartOutlined } from '@mui/icons-material';
import { Alert,Box,Button,ButtonBase,Checkbox,Collapse,IconButton,InputAdornment,Stack,Step,StepLabel,Stepper,TextField,ToggleButton,ToggleButtonGroup,Typography } from '@mui/material';
import { catalog,customProcedure,multipoint,pickable } from '../content/catalog';
import { professionalOnly,taskMode } from '../domain/execution';
import { entry,localDate,work,type Entry,type ExecutionMode,type Procedure,type Session,type VehicleId } from '../domain/model';
import { RotationDemo } from './rotation';
import { equipmentNames,type Equipment } from '../domain/rotation';
import { scheduleRules,type NeedItem,type NeedsResult } from '../domain/needs';
import { ownsTool,preparation,recordChecklist,setupNotes,taskSpecs,type Material } from '../domain/preparation';
import { supplyKey } from '../domain/supplies';
import { type Overview,request } from './api';
import { DelayedSpinner,Message,SpecReading } from './common';
import { Sheet,SheetActions } from './sheet';
import { ChromeActions,SlotBar } from './task-page';
import { soft } from './theme';
import { areaOf,areaRank,bundleTitle,inBundle } from '../domain/bundle';
import { checkInLabel,CheckInSheet,groupNeeds,Limited,miles,minderReadingText,MoreRow,moreSummary,NeedLine,readingText,Section,shortDate,shortReason,sourceParts,useNeeds,useRefreshPlanning,type NeedGroups } from './needs';
import { GuideDialog } from './planner';
import {lastUsed,measure,sharedStock} from "../domain/stock";
import {ProductPhoto} from './stock';
import { ToolRow,ToolThumb } from './tools';
import { SourceRow } from './manual-page';
import {SetupHint} from './setup-hint';
import { camryCoolantTasks,camryCoolantTitle,draftTitle,isCamryCoolantChange,jobName,lowerFirst,startLabel } from './journey-steps';
import type { Intent } from './dashboard';

// ------------------------------------------------------------------ stepper
const stages=['Plan','Prepare','Do','Done'] as const;
export function JourneyStepper({active}:{active:typeof stages[number]}){
  const index=stages.indexOf(active);
  return <Stepper activeStep={index} aria-label="Service progress" sx={{mb:2,'& .MuiStepLabel-label':{fontSize:13,mt:'2px !important'},'& .MuiStepLabel-label.Mui-active':{fontWeight:800}}} alternativeLabel>
    {stages.map(label=><Step key={label} completed={stages.indexOf(label)<index}><StepLabel>{label}</StepLabel></Step>)}
  </Stepper>;
}

// ------------------------------------------------------------------ plan
/** Tasks carried back into the plan (an intent or "Change plan"). */
/** Tasks to tick on arrival. keepDefaults adds them to the recommended selection (the Library's Add to service). */
export type Seed={tasks:{id:string;title?:string;mode?:ExecutionMode}[];keepDefaults?:boolean};
type Row={taskId:string;title:string;reason:string;milestone:number|null;requirementKey:string|null;performer:NeedItem['performer'];item?:NeedItem;custom?:boolean};
/** Performer from the generated schedule crosswalk; tasks outside it (custom work) are the owner's. */
const fullHondaCoolant=(vid:VehicleId,task:string)=>vid==='crv'&&task==='engine-coolant';
const performerOf=(vid:VehicleId,task:string):NeedItem['performer']=>fullHondaCoolant(vid,task)?'professional':
  scheduleRules[vid].performer[task]??(professionalOnly.has(task)?'professional':'diy');
/** A published walkthrough leads directly to guided work. Other professional-scope tasks can be logged. */
const defaultMode=(vehicle:VehicleId,row:Pick<Row,'performer'|'taskId'>):ExecutionMode=>
  row.performer==='professional'&&!catalog[vehicle][row.taskId]?.steps.some(step=>step.guide)?'record':'guided';
function rowFor(item:NeedItem,vid:VehicleId):Row{
  return {taskId:item.taskId,title:item.title,reason:shortReason(item),milestone:item.due.milestone,requirementKey:item.requirementKey,
    performer:fullHondaCoolant(vid,item.taskId)?'professional':item.performer,item};
}
function airFilterWithOil(items:NeedItem[]){
  return items.some(item=>item.taskId==='engine-filter'&&!item.deferral&&item.defaultSelected);
}
function seedFor(intent:Intent,vid:VehicleId,items:NeedItem[]):Seed|null{
  if(vid==='crv'&&(intent==='task:cvt'||intent==='task:diff'))return {tasks:[{id:intent.slice(5),mode:'guided'}]};
  const ids=intent==='oil'?['oil-filter',...airFilterWithOil(items)?['engine-filter']:[]]:
    intent==='coolant'&&vid==='camry'?camryCoolantTasks:
    intent==='rotate'?['rotate','tires']:intent==='wheel-area'?['tires','brake-visual']:
    intent==='inspection'?multipoint(vid):intent.startsWith('task:')?[intent.slice(5)]:null;
  return ids&&{tasks:ids.filter(id=>catalog[vid][id]).map(id=>({id}))};
}
/** One-job chips (the former Garage shortcuts): each replaces the selection with that job; the active one restores the bundle. */
const jobs:Record<VehicleId,[Intent,string][]>={
  camry:[['oil','Oil change'],['rotate','Rotate tires'],['wheel-area','Inspect wheel area'],['coolant','Coolant change']],
  crv:[['oil','Oil change'],['rotate','Rotate tires'],['wheel-area','Inspect wheel area'],['task:cvt','CVT fluid change'],['task:diff','Rear differential fluid change'],['task:coolant-drain-fill','Coolant change']],
};
/** Chips scroll sideways in one line, as in the mockup; each keeps a 48 px target around its 36 px pill. */
function JobChips({vid,intent,choose}:{vid:VehicleId;intent:Intent;choose:(intent:Intent)=>void}){
  return <Box role="group" aria-label="One job" sx={{display:'flex',gap:1,overflowX:'auto',mx:{xs:-2,sm:0},px:{xs:2,sm:0},scrollbarWidth:'none','&::-webkit-scrollbar':{display:'none'}}}>
    {jobs[vid].map(([key,label])=>{
      const on=intent===key;
      return <ButtonBase key={key} aria-pressed={on} onClick={()=>choose(on?'schedule':key)} sx={{height:48,flex:'none',borderRadius:'18px'}}>
        <Box component="span" sx={[{height:36,px:'14px',borderRadius:'18px',border:1,borderColor:'divider',bgcolor:'background.paper',display:'inline-flex',alignItems:'center',
          fontSize:15,fontWeight:550,whiteSpace:'nowrap'},on&&soft('primarySoft'),on&&{borderColor:'transparent',fontWeight:650}]}>{label}</Box>
      </ButtonBase>;
    })}
  </Box>;
}
export function PlanView({data,open,intent='schedule',seed,go,choose}:{data:Overview;open:(session:Session)=>void;intent?:Intent;seed?:Seed|null;go:(screen:'History'|'Settings',intent?:Intent)=>void;choose:(intent:Intent)=>void}){
  const needs=useNeeds(data.vehicle.id);
  if(needs.isPending)return <DelayedSpinner label="Loading maintenance needs"/>;
  if(needs.error)return <Alert severity="error" action={<Button onClick={()=>needs.refetch()}>Retry</Button>}>{needs.error.message}</Alert>;
  return <Plan data={data} needs={needs.data} open={open} seed={seed??seedFor(intent,data.vehicle.id,needs.data.items)} go={go} intent={intent}
    chips={<JobChips vid={data.vehicle.id} intent={intent} choose={choose}/>}/>;
}

/** The row's one label, only where it applies (UI overhaul §4.3). */
function rowLabel(row:Row,mode:ExecutionMode):{text:string;warn?:boolean}|null{
  if(row.item?.deferral)return {text:'Deferred'};
  if(row.item?.category==='overdue')return {text:'Past due',warn:true};
  if(mode==='record')return {text:'Record only'};
  return null;
}
const subSx={fontSize:14,fontWeight:650,color:'text.secondary',pt:'18px',pb:'4px'} as const;
const linkRowSx={display:'flex',alignItems:'center',gap:1.5,minHeight:60,width:'100%',justifyContent:'start',textAlign:'left',borderTop:1,borderColor:'divider'} as const;

function Plan({data,needs,open,seed,go,intent,chips}:{data:Overview;needs:NeedsResult;open:(session:Session)=>void;seed:Seed|null;go:(screen:'History'|'Settings',intent?:Intent)=>void;intent:Intent;chips:ReactNode}){
  const {vehicle}=data,vid=vehicle.id;
  const needRows=useMemo(()=>needs.items.filter(item=>item.taskId).map(item=>rowFor(item,vid)),[needs.items,vid]);
  const [extra,setExtra]=useState<Row[]>(()=>(seed?.tasks??[]).filter(task=>!needs.items.some(item=>item.taskId===task.id)).map(task=>{
    const procedure=catalog[vid][task.id];
    return {taskId:task.id,title:procedure?.title??task.title??task.id,reason:'Added',milestone:null,requirementKey:null,performer:performerOf(vid,task.id),custom:!procedure};
  }));
  const defaults=needs.items.flatMap(item=>inBundle(item)&&item.taskId?[item.taskId]:[]);
  const [selected,setSelected]=useState(()=>new Set(seed?[...(seed.keepDefaults?defaults:[]),...seed.tasks.map(task=>task.id)]:defaults));
  const [modes,setModes]=useState<Record<string,ExecutionMode>>(()=>Object.fromEntries((seed?.tasks??[]).flatMap(task=>task.mode?[[task.id,task.mode]]:[])));
  const [checkIn,setCheckIn]=useState(false);
  const [sheet,setSheet]=useState<string|null>(null);
  const [searching,setSearching]=useState(false);
  const [query,setQuery]=useState('');
  const [startId]=useState(()=>crypto.randomUUID());
  const libraryRows=pickable(vid).sort((a,b)=>a.title.localeCompare(b.title)).map(procedure=>({taskId:procedure.id,title:procedure.title,
    reason:'',milestone:null,requirementKey:null,performer:performerOf(vid,procedure.id)} satisfies Row));
  // One row per task: today's needs first (due, then the rest), the owner's additions, then the rest of the catalog.
  const byTask=new Map<string,Row>();
  for(const row of [...extra,...needRows,...libraryRows])if(!byTask.has(row.taskId))byTask.set(row.taskId,row);
  const modeOf=(row:Row)=>modes[row.taskId]??defaultMode(vid,row);
  const chosen=[...selected].flatMap(task=>{const row=byTask.get(task);return row?[{row,mode:modeOf(row)}]:[];});
  // A job (a chip, Change plan or a Library addition) narrows the list to its tasks; otherwise the list is the due bundle.
  const focused=!!seed&&!seed.keepDefaults;
  const scope=new Set([...focused?[]:defaults,...seed?.tasks.map(task=>task.id)??[],...extra.map(row=>row.taskId)]);
  const coolantShortcut=focused&&isCamryCoolantChange(vid,seed.tasks.map(task=>task.id));
  const inScope=[...byTask.values()].filter(row=>scope.has(row.taskId));
  const others=[...byTask.values()].filter(row=>!scope.has(row.taskId));
  const areaFor=(row:Row)=>row.custom?'Your tasks':areaOf(catalog[vid][row.taskId]?.category,false);
  const byArea=(rows:Row[])=>{
    const groups=new Map<string,Row[]>();
    for(const row of rows)groups.set(areaFor(row),[...groups.get(areaFor(row))??[],row]);
    return [...groups].sort(([a],[b])=>areaRank(a)-areaRank(b));
  };
  const job=jobs[vid].find(([key])=>key===intent)?.[1];
  const scopeItems=inScope.flatMap(row=>row.item?[row.item]:[]);
  const findings=focused?[]:needs.items.filter(item=>!item.taskId&&inBundle(item));
  // Without a current reading (or Honda Minder code) "nothing due" would be a guess.
  const checkInFirst=!needs.odometer||needs.blockers.some(row=>['stale-odometer','enter-minder-code','minder-stale'].includes(row.kind));
  const empty=!inScope.length&&!findings.length;
  const title=job??(coolantShortcut?camryCoolantTitle:focused?jobName([...scope])??bundleTitle(needs,scopeItems):empty?checkInFirst?null:'Nothing due':bundleTitle(needs,scopeItems));
  const toggle=(row:Row)=>setSelected(current=>{
    const next=new Set(current);
    if(next.has(row.taskId))next.delete(row.taskId);
    else {
      next.add(row.taskId);
      if(['oil','oil-filter'].includes(row.taskId)&&airFilterWithOil(needs.items))next.add('engine-filter');
    }
    return next;
  });
  // Starting a session can create server-side state the screens read (a first rotation creates the tire set), so the
  // vehicle data reloads before the session opens.
  const refreshPlanning=useRefreshPlanning(vid);
  const create=useMutation({mutationFn:()=>{
    const minderTasks=chosen.some(({row})=>row.item?.basis==='honda-minder');
    const record=work.parse({date:localDate(),odometer:null,performedBy:'DIY',
      code:minderTasks&&needs.minder?needs.minder.rawCode:'',oilLife:minderTasks&&needs.minder?needs.minder.oilLifePct:null,stage:'prepare',plan:2});
    return request<Session>(`vehicle/${vid}/sessions`,'POST',{id:startId,historical:false,work:record,
      tasks:chosen.map(({row,mode})=>({id:row.taskId,...(row.custom&&{title:row.title}),reason:row.reason,milestone:row.milestone,mode,requirementKey:row.requirementKey}))});
  },onSuccess:async session=>{await refreshPlanning();open(session);}});
  // One service at a time: with a session in progress, the plan stays visible for reference and the button resumes it.
  const draft=data.sessions.filter(row=>row.status==='draft').sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];
  const row=(item:Row)=><PlanRow key={item.taskId} row={item} checked={selected.has(item.taskId)} toggle={()=>toggle(item)}
    label={rowLabel(item,modeOf(item))} details={()=>setSheet(item.taskId)}/>;
  // Select all / none for the plan and for each area: one tap instead of a row at a time.
  const setAll=(rows:Row[],on:boolean)=>setSelected(current=>{const next=new Set(current);for(const item of rows){if(on)next.add(item.taskId);else next.delete(item.taskId);}return next;});
  const allToggle=(rows:Row[],label:string)=>{
    const on=rows.every(item=>selected.has(item.taskId));
    return <Button size="small" onClick={()=>setAll(rows,!on)} aria-label={`${on?'Select none':'Select all'}${label}`}
      sx={{minWidth:0,px:1,mr:-1,fontWeight:600,whiteSpace:'nowrap'}}>{on?'Select none':'Select all'}</Button>;
  };
  // Audit item 7 (2026-12-14): one Select all for the plan, no tag chips; a long list folds each area into one row with
  // its own checkbox, its jobs' names and how many are chosen. A short list shows every job.
  const areas=(rows:Row[],fold:boolean)=>byArea(rows).map(([area,list])=>fold&&list.length>2
    ?<AreaFold key={area} area={area} rows={list} selected={selected} setAll={on=>setAll(list,on)}>{list.map(item=>row(item))}</AreaFold>
    :<Box key={area} component="section" aria-label={area}>
      <Typography component="h3" sx={{...subSx,pt:'14px'}}>{area}</Typography>
      <Box sx={{mx:{xs:-2,sm:0}}}>{list.map(item=>row(item))}</Box>
    </Box>);
  const own=query.trim();
  const terms=own.toLowerCase().split(/\s+/).filter(Boolean);
  const matches=[...inScope,...others].filter(item=>terms.every(term=>[item.title,catalog[vid][item.taskId]?.description??''].join(' ').toLowerCase().includes(term)));
  const addOwn=()=>{
    const procedure=customProcedure('custom-'+crypto.randomUUID(),own);
    setExtra(current=>[...current,{taskId:procedure.id,title:procedure.title,reason:'Added',milestone:null,requirementKey:null,performer:'diy',custom:true}]);
    setSelected(current=>new Set(current).add(procedure.id));
    setQuery('');setSearching(false);
  };
  const reading=readingText(needs,data);
  const planMinder=vid==='crv'?minderReadingText(needs.minder,needs.odometer?.observedOn):null;
  const last=[reading,planMinder].filter(Boolean).join(', ');
  const open_=sheet?byTask.get(sheet)??null:null;
  return <Box sx={{maxWidth:760}}>
    <ChromeActions><IconButton aria-label={searching?'Close search':'Search tasks'} aria-pressed={searching}
      onClick={()=>{setSearching(!searching);setQuery('');}}>{searching?<Close/>:<Search/>}</IconButton></ChromeActions>
    {searching?<>
      <TextField autoFocus fullWidth placeholder="Search tasks" value={query} onChange={event=>setQuery(event.target.value)} sx={{mt:1}}
        slotProps={{htmlInput:{maxLength:160,'aria-label':'Search tasks',enterKeyHint:'search'},input:{startAdornment:<InputAdornment position="start"><Search/></InputAdornment>}}}/>
      <Box sx={{mx:{xs:-2,sm:0},mt:1}}>{(own?matches:[]).map(item=>row(item))}</Box>
      {own&&!matches.length&&<Typography color="text.secondary" sx={{py:1.5}}>No matching task.</Typography>}
      {own&&<Button onClick={addOwn} sx={{mt:1,ml:-1}}>Add “{own}” as your own task</Button>}
    </>:<>
      {checkInFirst&&<ButtonBase onClick={()=>setCheckIn(true)} sx={{...linkRowSx,borderTop:0,borderBottom:1,borderColor:'divider',mb:1}}>
        <Box flex={1} minWidth={0}><Typography fontWeight={600}>{checkInLabel(vid,!!reading)}</Typography>
          {last&&<Typography sx={{fontSize:14,color:'text.secondary'}}>Last: {last}</Typography>}</Box>
        <ChevronRight sx={{fontSize:20,color:'text.secondary'}}/>
      </ButtonBase>}
      {chips}
      {(title||inScope.length>1)&&<Stack direction="row" alignItems="baseline" justifyContent="space-between" gap={1} sx={{mt:3,mb:.5}}>
        {title&&<Typography component="h2" sx={{fontSize:24,fontWeight:750,letterSpacing:'-.015em',lineHeight:1.25}}>{title}</Typography>}
        {inScope.length>1&&allToggle(inScope,'')}
      </Stack>}
      {findings.length>0&&<Box component="section" aria-label="Findings"><Typography component="h3" sx={subSx}>Findings</Typography>
        {findings.map(item=><NeedLine key={item.requirementKey} item={item}/>)}</Box>}
      {areas(inScope,inScope.length>8)}
      <AddMore initial={empty} conditions={needs.items.some(item=>item.category==='conditional')?()=>go('Settings'):undefined}>{areas(others,true)}</AddMore>
    </>}
    <Message error={create.error}/>
    <SlotBar>
      {draft?<Button variant="contained" size="large" fullWidth onClick={()=>open(draft)}>Resume {lowerFirst(draftTitle(draft))}</Button>:
        <Button variant="contained" size="large" fullWidth disabled={!chosen.length||create.isPending} onClick={()=>create.mutate()}>
          {chosen.length?`Prepare ${chosen.length} ${chosen.length===1?'task':'tasks'}`:'Prepare'}
        </Button>}
    </SlotBar>
    <CheckInSheet open={checkIn} close={()=>setCheckIn(false)} data={data} needs={needs}/>
    <TaskSheet vid={vid} row={open_} close={()=>setSheet(null)} mode={open_?modeOf(open_):'guided'}
      setMode={mode=>{if(!open_)return;setModes(current=>({...current,[open_.taskId]:mode}));if(!selected.has(open_.taskId))toggle(open_);}}
      deferrals={data.deferrals} deferred={()=>open_&&setSelected(current=>{const next=new Set(current);next.delete(open_.taskId);return next;})}/>
  </Box>;
}

/** An area of a long plan as one row: its checkbox chooses every job in it; tapping it lists the jobs. */
function AreaFold({area,rows,selected,setAll,children}:{area:string;rows:Row[];selected:Set<string>;setAll:(on:boolean)=>void;children:ReactNode}){
  const [open,setOpen]=useState(false);
  const count=rows.filter(item=>selected.has(item.taskId)).length;
  const all=count===rows.length;
  return <Box component="section" aria-label={area} sx={{mx:{xs:-2,sm:0}}}>
    <Stack direction="row" alignItems="stretch" sx={{borderBottom:1,borderColor:'divider',minHeight:60,pl:'4px',pr:1.5}}>
      <Checkbox checked={all} indeterminate={count>0&&!all} onChange={()=>setAll(!all)} slotProps={{input:{'aria-label':`All jobs in ${area}`}}}
        sx={{p:'11px',alignSelf:'center',color:'text.secondary','& .MuiSvgIcon-root':{fontSize:26}}}/>
      <ButtonBase aria-expanded={open} onClick={()=>setOpen(!open)} sx={{flex:1,minWidth:0,justifyContent:'start',textAlign:'left',gap:1.5,pl:'3px'}}>
        <Box sx={{flex:1,minWidth:0,py:1.25}}>
          <Typography component="h3" sx={{fontWeight:650,lineHeight:1.35}}>{area}</Typography>
          {!open&&<Typography sx={{fontSize:14,color:'text.secondary',lineHeight:1.35,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>
            {rows.map(item=>item.title).join(', ')}</Typography>}
        </Box>
        <Typography component="span" sx={{fontSize:13,fontWeight:600,flexShrink:0,color:'text.secondary'}}>{count} of {rows.length}</Typography>
        <ExpandMore sx={{fontSize:22,color:'text.secondary',flexShrink:0,transform:open?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
      </ButtonBase>
    </Stack>
    <Collapse in={open} unmountOnExit><Box sx={{pl:{xs:2,sm:2}}}>{children}</Box></Collapse>
  </Box>;
}

function AddMore({initial,conditions,children}:{initial:boolean;conditions?:()=>void;children:ReactNode}){
  const [open,setOpen]=useState(initial);
  return <Box sx={{mt:3}}>
    <ButtonBase aria-expanded={open} onClick={()=>setOpen(!open)} sx={{...linkRowSx,minHeight:56,mx:{xs:-2,sm:0},px:{xs:2,sm:0},width:{xs:'calc(100% + 32px)',sm:'100%'},borderBottom:open?0:1,borderColor:'divider'}}>
      <Typography fontWeight={600} flex={1}>Add more</Typography>
      <ExpandMore sx={{color:'text.secondary',transform:open?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
    </ButtonBase>
    <Collapse in={open} unmountOnExit>
      {children}
      {conditions&&<Button onClick={conditions} sx={{mt:1,ml:-1}}>Set driving conditions</Button>}
    </Collapse>
  </Box>;
}

function PlanRow({row,checked,toggle,label,details}:{row:Row;checked:boolean;toggle:()=>void;label:{text:string;warn?:boolean}|null;details:()=>void}){
  const id='plan-'+row.taskId;
  return <Stack direction="row" alignItems="stretch" sx={{borderBottom:1,borderColor:'divider',minHeight:52,pl:'4px',pr:1.5}}>
    <Checkbox checked={checked} onChange={toggle} slotProps={{input:{'aria-labelledby':id}}}
      sx={{p:'11px',alignSelf:'center',color:'text.secondary','& .MuiSvgIcon-root':{fontSize:26}}}/>
    <ButtonBase onClick={details} aria-haspopup="dialog" aria-label={`${row.title} details`}
      sx={{flex:1,minWidth:0,justifyContent:'start',textAlign:'left',gap:1.5,pl:'3px'}}>
      <Box sx={{flex:1,minWidth:0,py:1.25}}>
        <Typography id={id} sx={{lineHeight:1.35}}>{row.title}</Typography>
      </Box>
      {label&&<Typography component="span" sx={{fontSize:13,fontWeight:600,flexShrink:0,color:label.warn?'warning.main':'text.secondary'}}>{label.text}</Typography>}
      <ChevronRight sx={{fontSize:20,color:'text.secondary',flexShrink:0}}/>
    </ButtonBase>
  </Stack>;
}

/** Status in words for the task sheet. Missing history reads as plain Due. */
function statusOf(item:NeedItem):{text:string;warn:boolean}{
  if(item.deferral)return {text:'Deferred',warn:false};
  switch(item.category){
    case 'overdue':return {text:'Past due',warn:true};
    case 'condition':return {text:'Finding',warn:true};
    case 'upcoming':return {text:'Coming up',warn:false};
    case 'conditional':return {text:'If conditions apply',warn:false};
    case 'optional':return {text:item.recommended?'Recommended':'Optional',warn:false};
    default:return {text:'Due',warn:true};
  }
}
/** Reasons the owner can use: no "no record" notes (missing history is just Due). */
const usefulReason=(reason:string)=>!/^no (record|reset)\b|can.t be placed on the schedule/i.test(reason);

/** The task sheet (UI overhaul §4.3, mockup frame 05): why it's listed, the source, how it's done, with or without the guide, defer. */
function TaskSheet({vid,row,close,mode,setMode,deferrals,deferred}:{vid:VehicleId;row:Row|null;close:()=>void;mode:ExecutionMode;setMode:(mode:ExecutionMode)=>void;
  deferrals:Overview['deferrals'];deferred:()=>void}){
  const [guide,setGuide]=useState<Procedure|null>(null);
  const [deferring,setDeferring]=useState(false);
  const refresh=useRefreshPlanning(vid);
  const deferral=row?.item?.deferral?deferrals.find(item=>item.id===row.item!.deferral!.id):undefined;
  const withdraw=useMutation({mutationFn:()=>request(`vehicle/${vid}/deferrals/${deferral!.id}`,'PUT',{revision:deferral!.revision,status:'withdrawn'}),onSuccess:refresh});
  const item=row?.item;
  const procedure=row?catalog[vid][row.taskId]:undefined;
  const status=item&&statusOf(item);
  const reasons=item?.reasons.filter(usefulReason).map(reason=>item.basis==='finding'?reason:reason.replace(/\b\d{4}-\d{2}-\d{2}\b/g,shortDate))??[];
  const lastRecord=item?.lastPerformed&&!item.reasons.some(reason=>/^last\b/i.test(reason))?item.lastPerformed:null;
  const sources=item?sourceParts(item):[];
  const canDefer=!!item&&!item.deferral&&item.category!=='condition';
  return <Sheet name="task" open={!!row} close={close} title={row?.title}>
    {row&&<Stack>
      {status&&<Box sx={[{alignSelf:'start',fontSize:14,fontWeight:700,px:1.25,py:'3px',borderRadius:2,mt:.5,color:status.warn?'warning.main':'text.secondary',bgcolor:'action.hover'},
        status.warn&&soft('warnSoft')]}>{status.text}</Box>}
      {reasons.map((reason,index)=><Typography key={index} sx={{mt:index?1:1.25,overflowWrap:'anywhere'}}>{reason}</Typography>)}
      {item?.deferral&&<Typography sx={{mt:1}}>Deferred {shortDate(item.deferral.deferredOn)}. {item.deferral.reason}</Typography>}
      {lastRecord&&<Typography sx={{mt:1,fontSize:14,color:'text.secondary'}}>Last done {[shortDate(lastRecord.date),lastRecord.odometer!==null?miles(lastRecord.odometer):'',lastRecord.provider].filter(Boolean).join(', ')}</Typography>}
      {sources.length>0&&<Box sx={{mt:1.5,borderBottom:1,borderColor:'divider'}}>{sources.map((source,index)=>source.citation?
        <Box key={source.name+source.detail} sx={{mb:'-1px'}}><SourceRow citation={source.citation} detail={source.detail.replace(/^p\. [^,]*,?\s*/,'')||undefined} first={index===0||!sources[index-1].citation}/></Box>:
        <Stack key={source.name+source.detail} direction="row" alignItems="center" gap={1.75} sx={{minHeight:76,borderTop:1,borderColor:'divider'}}>
          <Box aria-hidden sx={{width:44,height:58,borderRadius:'4px',border:1,borderColor:'divider',display:'grid',placeItems:'center',flex:'none',color:'text.secondary'}}><MenuBookOutlined/></Box>
          <Box minWidth={0}><Typography fontWeight={600}>{source.name.replace(/^(Toyota|Honda) (?=Warranty|Owner)/,'')}</Typography>{source.detail&&<Typography sx={{fontSize:14,color:'text.secondary'}}>{source.detail}</Typography>}</Box>
        </Stack>)}</Box>}
      {!row.custom&&<ToggleButtonGroup exclusive fullWidth value={mode==='record'?'record':'guided'} aria-label="How you’ll do it"
        onChange={(_,value:ExecutionMode|null)=>value&&setMode(value)}
        sx={theme=>({mt:2,'& .MuiToggleButton-root':{height:48,fontSize:15,fontWeight:600,color:'text.secondary',...soft('fieldLine','borderColor')(theme)},
          '& .MuiToggleButtonGroup-firstButton':{borderRadius:'14px 0 0 14px'},'& .MuiToggleButtonGroup-lastButton':{borderRadius:'0 14px 14px 0'},
          '& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover':{color:'text.primary',fontWeight:700,...soft('primarySoft')(theme)}})}>
        <ToggleButton value="guided">With the guide</ToggleButton>
        <ToggleButton value="record">Without the guide</ToggleButton>
      </ToggleButtonGroup>}
      <Box sx={{mt:2}}>
        {procedure&&<ButtonBase onClick={()=>setGuide(procedure)} sx={linkRowSx}><Typography fontWeight={600} flex={1}>How it’s done</Typography><ChevronRight sx={{color:'text.secondary'}}/></ButtonBase>}
        {canDefer&&<ButtonBase onClick={()=>setDeferring(true)} sx={linkRowSx}><Typography fontWeight={600} flex={1}>Defer</Typography><ChevronRight sx={{color:'text.secondary'}}/></ButtonBase>}
        {deferral&&<ButtonBase disabled={withdraw.isPending} onClick={()=>withdraw.mutate()} sx={linkRowSx}><Typography fontWeight={600} flex={1}>Remove deferral</Typography></ButtonBase>}
        <Message error={withdraw.error}/>
      </Box>
    </Stack>}
    <GuideDialog vehicle={vid} item={guide} close={()=>setGuide(null)}/>
    {deferring&&row&&<DeferDialog vid={vid} row={row} close={()=>setDeferring(false)} done={deferred}/>}
  </Sheet>;
}


function DeferDialog({vid,row,close,done}:{vid:VehicleId;row:Row;close:()=>void;done:()=>void}){
  const [id]=useState(()=>crypto.randomUUID());
  const [reason,setReason]=useState('');
  const refresh=useRefreshPlanning(vid);
  const save=useMutation({mutationFn:()=>request(`vehicle/${vid}/deferrals`,'POST',{id,taskId:row.taskId,requirementKey:row.requirementKey,reason:reason.trim()}),
    onSuccess:async()=>{done();await refresh();close();}});
  return <Sheet name="defer" open close={close} title="Defer service">
    <Stack gap={1.5} pt={1}>
      <Typography fontWeight={650}>{row.title}</Typography>
      <Typography variant="body2" color="text.secondary">This service will stay on the plan until it’s recorded as complete.</Typography>
      <TextField autoFocus label="Reason" required value={reason} onChange={event=>setReason(event.target.value)} slotProps={{htmlInput:{maxLength:500}}}/>
      <Message error={save.error}/>
    </Stack>
    <SheetActions><Button variant="contained" disabled={!reason.trim()||save.isPending} onClick={()=>save.mutate()}>Defer</Button></SheetActions>
  </Sheet>;
}


// ------------------------------------------------------------------ prepare
/** One-tap ownership for a tool: saved to garage equipment (the Settings list) or, for tools that list doesn't name, to inventory. */
type Ownership={owned:boolean;canUndo:boolean;toggle:()=>void;busy:boolean};
function HaveIt({own,title}:{own:Ownership;title:string}){
  return <Checkbox checked={own.owned} disabled={own.busy||own.owned&&!own.canUndo} onChange={own.toggle}
    slotProps={{input:{'aria-label':'I have '+lowerFirst(title)}}}
    sx={{width:48,height:48,'&.Mui-disabled.Mui-checked':{color:'primary.main'}}}/>;
}
const amount=(n:number,unit:string)=>unit==='each'?String(n):n+' '+unit;
function productLabel(row:Entry){
  return [row.purchase?.brand,row.state==='Fluid'?row.title:undefined,row.sku].filter(Boolean).join(' ')||row.title;
}
function supplySummary(item:Material){
  const shelf=item.onShelf;
  const inStock=item.shelfItems?.filter(row=>(row.quantity??0)>0)??[];
  const product=inStock.length>1?inStock.length+' items':shelf&&(shelf.quantity??0)>0?productLabel(shelf):undefined;
  const spec=item.kind==='fluid'?item.specLabel?.split(' (')[0]:undefined;
  const secondary=[product??spec,item.quantity!==null&&item.kind==='fluid'&&amount(item.quantity,item.unit)].filter(Boolean).join(', ');
  const listed=item.pending>0&&!item.buy&&item.status!=='In stock';
  const label=listed?'On list':item.status;
  return {secondary,label,attention:!item.optional&&!listed&&(item.status==='Low'||item.status==='Buy')};
}

function SupplyRow({item,open}:{item:Material;open:()=>void}){
  const {secondary,label,attention}=supplySummary(item);
  return <ButtonBase onClick={open} aria-haspopup="dialog" sx={{width:'100%',textAlign:'left',gap:1.5,minHeight:66,py:1.25,
    px:{xs:2,sm:0},borderBottom:1,borderColor:'divider'}}>
    {item.onShelf?<ProductPhoto row={item.onShelf} size={44}/>:<ToolThumb part/>}
    <Box flex={1} minWidth={0} sx={{overflowWrap:'anywhere'}}>
      <Typography sx={{fontWeight:600,lineHeight:1.3}}>{item.title}</Typography>
      {secondary&&<Typography variant="body2" color="text.secondary" sx={{mt:.25}}>{secondary}</Typography>}
    </Box>
    <Typography sx={{fontSize:14,fontWeight:attention?650:500,color:attention?'primary.main':'text.secondary',textAlign:'right',maxWidth:'31%',fontVariantNumeric:'tabular-nums'}}>{label}</Typography>
  </ButtonBase>;
}

function SupplyDetails({item,data}:{item:Material;data:Overview}){
  const key=supplyKey.safeParse(item.key);
  const vid=data.vehicle.id;
  const used=key.success?lastUsed(data.sessions,vid,key.data):undefined;
  return <Stack gap={1.5} py={1}>
    {item.quantity!==null&&<Typography>{amount(item.quantity,item.unit)} needed{item.pending>0?', '+amount(item.pending,item.unit)+' on the shopping list':''}</Typography>}
    {item.detail&&<Typography variant="body2">{item.detail}</Typography>}
    {item.needsBuildMonth&&<SetupHint vehicle={vid} setting="build"/>}
    {item.shelfItems?.map(row=>{
      const balance=measure(row.unit,row.quantity);
      return <Stack key={row.id} direction="row" alignItems="center" gap={1.5}>
        <ProductPhoto row={row}/>
        <Box flex={1} minWidth={0} sx={{overflowWrap:'anywhere'}}>
          <Typography fontWeight={600}>{productLabel(row)}</Typography>
          <Typography color="text.secondary" variant="body2">{balance.quantity===null?'Quantity not set':amount(balance.quantity,balance.unit)+' on hand'}{sharedStock(row)?', both cars':''}</Typography>
        </Box>
      </Stack>;
    })}
    {used&&<Typography variant="body2">Last used: {used.item.name}, {shortDate(used.date)}</Typography>}
  </Stack>;
}

function PrepTool({item,own}:{item:Material;own:Ownership}){
  const detail=item.torqueNm!==undefined?'Drain plug '+ftlb(item.torqueNm)+' ft-lbs':item.detail;
  const issue=item.status!=='Ready'&&item.status!=='Missing';
  const label=issue?item.status:item.pending?'On list':undefined;
  return <ToolRow name={item.title} stockPhoto={item.onShelf?.purchase?.hash?'/api/rockauto/photo/'+item.onShelf.id:undefined} detail={detail} trailing={label?
    <Typography sx={{fontSize:14,fontWeight:600,textAlign:'right',maxWidth:'40%',color:issue?'warning.main':'text.secondary'}}>{label}</Typography>:
    <HaveIt own={own} title={item.title}/>}/>;
}
/** A garage equipment row added by "Have it" with nothing else recorded on it, so un-tapping loses nothing. */
const bareRow=(row:Equipment[number])=>row.quantity===1&&!row.details&&!row.condition&&!row.torqueRange&&!row.checkedOn;
function useToolOwnership(vid:VehicleId,data:Overview,refresh:()=>Promise<unknown>){
  const save=useMutation({mutationFn:async({name,have}:{name:string;have:boolean})=>{
    if((equipmentNames as readonly string[]).includes(name)){
      const rows=have?[...data.equipment.filter(row=>row.name!==name),{name:name as Equipment[number]['name'],quantity:1,details:''}]:data.equipment.filter(row=>row.name!==name);
      return request(`vehicle/${vid}/equipment`,'PUT',{revision:data.equipmentRevision,data:rows});
    }
    return request(`vehicle/${vid}/entries`,'PUT',entry.parse({id:crypto.randomUUID(),vehicleId:vid,kind:'inventory',title:name,date:localDate(),odometer:null,notes:'',
      state:'Tool',component:'',position:'',quantity:1,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0}));
  },onSuccess:refresh});
  const ownership=(item:Material):Ownership|undefined=>{
    if(item.kind!=='tool')return undefined;
    const saved=data.equipment.find(row=>row.name===item.title);
    const owned=ownsTool(item.title,data.equipment,data.entries,vid);
    const stocked=owned&&!saved;
    return {owned,canUndo:!!saved&&bareRow(saved)&&!stocked,busy:save.isPending,toggle:()=>save.mutate({name:item.title,have:!owned})};
  };
  return {ownership,error:save.error};
}
const liftingTool=/jack|stand|chock|lift|support|creeper|ramp/i;
/** Prep lines from several tasks often say the same thing in different words; keep the fuller one. */
function distinctLines(lines:string[]){
  const words=(line:string)=>new Set(line.toLowerCase().match(/[a-z]+/g)??[]);
  const similar=(a:string,b:string)=>{const x=words(a),y=words(b);const shared=[...x].filter(word=>y.has(word)).length;return shared/Math.min(x.size,y.size)>=.6;};
  const kept:string[]=[];
  for(const line of [...new Set(lines)].sort((a,b)=>b.length-a.length))if(!kept.some(other=>similar(other,line)))kept.push(line);
  return lines.filter(line=>kept.includes(line)).filter((line,index,all)=>all.indexOf(line)===index);
}
/** Checklist labels inline: "Oil grade, quantity added (qt), drain washer replaced". */
const inline=(labels:string[])=>labels.map((label,index)=>index?label.replace(/^[A-Z](?![A-Z0-9])/,letter=>letter.toLowerCase()):label).join(', ');
const prepSub={...subSx,px:{xs:2,sm:0}} as const;
export function PrepareView({session,data,start,refresh,busy}:{session:Session;data:Overview;start:()=>void;refresh:()=>Promise<unknown>;busy:boolean}){
  const vid=session.vehicleId;
  const own=useMemo(()=>session.tasks.filter(task=>taskMode(task)!=='professional'),[session.tasks]);
  const shop=session.tasks.filter(task=>taskMode(task)==='professional');
  const materials=useMemo(()=>preparation(vid,own,data.entries,data.equipment,data.setup),[vid,own,data.entries,data.equipment,data.setup]);
  // Branch-only items (a top-up if low, a blade if worn, an optional tester) follow what the work needs.
  const ordered=useMemo(()=>[...materials].sort((a,b)=>Number(!!a.optional)-Number(!!b.optional)),[materials]);
  const tools=ordered.filter(item=>item.kind==='tool'&&!liftingTool.test(item.title));
  const lifting=ordered.filter(item=>item.kind==='tool'&&liftingTool.test(item.title));
  const supplies=ordered.filter(item=>item.kind!=='tool');
  const prep=distinctLines(own.flatMap(task=>task.procedure.prep));
  const tool=useToolOwnership(vid,data,refresh);
  const missing=materials.some(item=>item.buy);
  const shopping=useMutation({mutationFn:()=>request<{added:number}>(`vehicle/${vid}/preparation-shopping`,'POST',
    {tasks:own.map(row=>row.procedure.id).filter(id=>!!catalog[vid][id])}),onSuccess:refresh});
  const specs=useMemo(()=>taskSpecs(session.tasks),[session.tasks]);
  const notes=setupNotes(own);
  const [practice,setPractice]=useState(false);
  const guidedRotation=own.some(task=>task.procedure.id==='rotate'&&taskMode(task)==='guided');
  const [selected,select]=useState<string>();
  const selectedItem=materials.find(item=>item.key===selected);
  const [guide,setGuide]=useState<Procedure|null>(null);
  const bleed={mx:{xs:-2,sm:0}} as const;
  const specTasks=[...new Set([...specs.map(row=>row.task),...notes.map(row=>row.task)])];
  const required=supplies.filter(item=>!item.optional).sort((a,b)=>Number(supplySummary(b).attention)-Number(supplySummary(a).attention));
  const kit=[...lifting,...tools].filter(item=>!item.optional);
  const optional=ordered.filter(item=>item.optional);
  const row=(item:Material)=>item.kind==='tool'?<PrepTool key={item.key} item={item} own={tool.ownership(item)!}/>:
    <SupplyRow key={item.key} item={item} open={()=>select(item.key)}/>;
  const section=(label:string,items:Material[])=>items.length>0&&<Box component="section" aria-label={label} sx={bleed}>
    <Stack direction="row" alignItems="baseline" justifyContent="space-between">
      <Typography component="h2" sx={{...prepSub,color:'text.primary',fontSize:18,pt:1.5,pb:.5}}>{label}</Typography>
      {label==='Tools'&&<Typography variant="body2" color="text.secondary" sx={{pr:{xs:2,sm:0}}}>In garage</Typography>}
    </Stack>
    {items.map(row)}
  </Box>;
  const reference=[specTasks.length>0&&'Specs',prep.length>0&&'notes','guides'].filter(Boolean).join(', ');
  return <Box sx={{maxWidth:760,mx:'auto',width:'100%'}}>
    {vid==='crv'&&guidedRotation&&(!data.setup||data.setup.direction==='unknown')&&
      <SetupHint vehicle={vid} setting="direction"/>}
    {section('Parts and fluids',required)}
    <Sheet fit open={!!selectedItem} name="supply" title={selectedItem?.title} close={()=>select(undefined)}>
      {selectedItem&&<SupplyDetails item={selectedItem} data={data}/>}
    </Sheet>
    {section('Tools',kit)}
    <Message error={tool.error}/>
    {(missing||shopping.isSuccess)&&<Box sx={{my:1}}>
      {missing&&<Button startIcon={<ShoppingCartOutlined/>} disabled={shopping.isPending} onClick={()=>shopping.mutate()} sx={{ml:-1}}>Add missing items to shopping list</Button>}
      <Message error={shopping.error}/>
      {shopping.isSuccess&&<Typography role="status" variant="body2" mt={.5}>{shopping.data.added?`Added ${shopping.data.added} ${shopping.data.added===1?'item':'items'} to the shopping list.`:'Already on the shopping list.'}</Typography>}
    </Box>}
    {!!optional.length&&<MoreRow label="If needed" summary={String(optional.length)}><Box sx={bleed}>{optional.map(row)}</Box></MoreRow>}
    {shop.length>0&&<Box component="section" aria-label="Shop" sx={bleed}>
      <Typography component="h2" sx={prepSub}>Shop</Typography>
      {shop.map(task=>{
        const ask=recordChecklist(task.procedure);
        return <Box key={task.procedure.id} sx={{px:2,py:1.25,borderBottom:1,borderColor:'divider'}}><Typography>{task.procedure.title}</Typography>
          {ask.length>0&&<Typography sx={{fontSize:13,color:'text.secondary'}}>Ask the shop for {inline(ask).replace(/^[A-Z](?![A-Z0-9])/,letter=>letter.toLowerCase())}</Typography>}</Box>;
      })}
    </Box>}
    {own.length>0&&<Box sx={{mt:1.5}}><MoreRow label="Service details" summary={reference}>
    {prep.length>0&&<Box component="section" aria-label="Notes" sx={bleed}>
      <Typography component="h2" sx={prepSub}>Notes</Typography>
      {prep.map(line=><Typography key={line} sx={{px:2,py:1.25,borderBottom:1,borderColor:'divider'}}>{line}</Typography>)}
    </Box>}
    {specTasks.length>0&&<Box component="section" aria-label="Specs">
      <Typography component="h2" sx={subSx}>Specs</Typography>
      {specTasks.map(id=>{
        const group=specs.find(row=>row.task===id);
        const lines=[...notes.filter(row=>row.task===id).map(row=>row.text),...group?.specs.map(spec=>spec.text)??[]];
        const title=session.tasks.find(task=>task.procedure.id===id)?.procedure.title;
        return <Box key={id} sx={{mt:1}}>
          {specTasks.length>1&&<Typography sx={{fontWeight:650,mb:.75}}>{title}</Typography>}
          <Box sx={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(150px, 1fr))',gap:1.5}}>{lines.map(line=><SpecReading key={line} text={line}/>)}</Box>
        </Box>;
      })}
    </Box>}
    {own.length>0&&<Box component="section" aria-label="Tasks" sx={bleed}>
      <Typography component="h2" sx={prepSub}>Tasks</Typography>
      {own.map(task=>{
        const record=taskMode(task)==='record';
        const note=record?recordChecklist(task.procedure):[];
        return <Stack key={task.procedure.id} direction="row" alignItems="center" gap={1} sx={{px:2,py:.5,borderBottom:1,borderColor:'divider',minHeight:52}}>
          <Box flex={1} minWidth={0}><Typography lineHeight={1.35}>{task.procedure.title}</Typography>
            {record&&<Typography sx={{fontSize:13,color:'text.secondary'}}><Box component="span" fontWeight={700}>Record only</Box>{note.length>0&&`. Write down ${inline(note).replace(/^./,letter=>letter.toLowerCase())}.`}</Typography>}</Box>
          {catalog[vid][task.procedure.id]&&<Button size="small" onClick={()=>setGuide(task.procedure)} aria-label={`Guide for ${task.procedure.title}`} sx={{mr:-1}}>Guide</Button>}
        </Stack>;
      })}
    </Box>}
    {guidedRotation&&data.wheelDemo&&<Button onClick={()=>setPractice(true)}>Practice tire rotation</Button>}
    </MoreRow></Box>}
    {practice&&<Sheet name="rotation-practice" open close={()=>setPractice(false)} title="Tire rotation">
      <RotationDemo vehicle={vid} onLeave={()=>setPractice(false)}/>
    </Sheet>}
    <SlotBar><Button variant="contained" size="large" fullWidth disabled={busy} onClick={start}>{startLabel(session)}</Button></SlotBar>
    <GuideDialog vehicle={vid} item={guide} close={()=>setGuide(null)}/>
  </Box>;
}

// ------------------------------------------------------------------ done
export function NeedsOverview({vid,actions}:{vid:VehicleId;actions?:{conditions?:()=>void}}){
  const needs=useNeeds(vid);
  if(needs.isPending)return <DelayedSpinner label="Loading maintenance needs"/>;
  if(needs.error)return <Alert severity="error" action={<Button onClick={()=>needs.refetch()}>Retry</Button>}>{needs.error.message}</Alert>;
  return <NeedsGroups groups={groupNeeds(needs.data.items)} hasReading={!!needs.data.odometer} actions={actions}/>;
}
export function NeedsGroups({groups,hasReading,empty,actions}:{groups:NeedGroups;hasReading:boolean;empty?:string;actions?:{conditions?:()=>void}}){
  return <>
    <Section title="Do now" count={groups.doNow.length||undefined}>
      {groups.doNow.length?<Limited rows={groups.doNow} render={item=><NeedLine key={item.requirementKey} item={item}/>}/>:
        <Typography color="text.secondary" sx={{py:1,borderTop:1,borderColor:'divider'}}>{empty??(hasReading?'Nothing due.':'Add an odometer reading to see what’s due.')}</Typography>}
    </Section>
    {groups.recommended.length>0&&<Section title="Recommended checks" count={groups.recommended.length}>
      <Limited rows={groups.recommended} render={item=><NeedLine key={item.requirementKey} item={item}/>}/>
    </Section>}
    {moreSummary(groups)&&<MoreRow summary={moreSummary(groups)}>
      {groups.upcoming.length>0&&<Section title="Coming up">{groups.upcoming.map(item=><NeedLine key={item.requirementKey} item={item}/>)}</Section>}
      {groups.conditional.length>0&&<Section title="Driving conditions" action={actions?.conditions&&<Button size="small" onClick={actions.conditions}>Edit conditions</Button>}>
        {groups.conditional.map(item=><NeedLine key={item.requirementKey} item={item}/>)}
      </Section>}
    </MoreRow>}
  </>;
}
