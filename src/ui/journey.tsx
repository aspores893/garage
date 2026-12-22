'use client';
// The central journey: Plan -> Prepare -> Do -> Done (docs/PLANNING-CONTRACTS.md §4, docs/PRODUCT-DIRECTION.md).
import { useContext,useMemo,useState,type ReactNode } from 'react';
import { TicksContext } from './step-aids';
import { useMutation } from '@tanstack/react-query';
import { ChevronRight,Close,ExpandMore,MenuBookOutlined,Search,ShoppingCartOutlined } from '@mui/icons-material';
import { Alert,Box,Button,ButtonBase,Checkbox,Collapse,IconButton,InputAdornment,Stack,Step,StepLabel,Stepper,TextField,ToggleButton,ToggleButtonGroup,Typography } from '@mui/material';
import { catalog,customProcedure,multipoint,pickable } from '../content/catalog';
import { professionalOnly,taskMode } from '../domain/execution';
import { localDate,work,type ExecutionMode,type Procedure,type Session,type VehicleId } from '../domain/model';
import { RotationDemo } from './rotation';
import { scheduleRules,type NeedItem,type NeedsResult } from '../domain/needs';
import { preparation,recordChecklist,setupNotes,taskSpecs,type Material } from '../domain/preparation';
import { supplyKey } from '../domain/supplies';
import { stockPhotoUrl } from '../domain/stock';
import { BrandTitle,brandOf,productRest } from './brand';
import { type Overview,request } from './api';
import { DelayedSpinner,Message,SpecReading } from './common';
import { useUndo } from './snackbar';
import { Sheet,SheetActions } from './sheet';
import { ChromeActions,SlotBar } from './task-page';
import { soft } from './theme';
import { areaOf,areaRank,bundleTitle,inBundle } from '../domain/bundle';
import { checkInLabel,CheckInSheet,DisplayCamera,type CheckInStart,groupNeeds,Limited,miles,minderReadingText,MoreRow,moreSummary,NeedLine,readingText,Section,shortDate,shortReason,sourceParts,useNeeds,useRefreshPlanning,type NeedGroups } from './needs';
import { GuideDialog } from './planner';
import { toolGroup,toolGroupNames } from './tool-groups';
import {lastUsed} from "../domain/stock";
import {ProductPhoto,ProductSummary} from './stock';
import { PartRow,ToolRow,ToolThumb } from './tools';
import { useToolOwnership,type Ownership } from './tool-list';
import { SourceRow } from './manual-page';
import {SetupHint} from './setup-hint';
import { camryCoolantTasks,camryCoolantTitle,isCamryCoolantChange,jobLabel,jobName,lowerFirst,startLabel } from './journey-steps';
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
// Due the way the plan rows say it: missing history counts (owner, 2026-12-20: a "Due" filter replaces its check).
const isDue=(items:NeedItem[],task:string)=>items.some(item=>item.taskId===task&&!item.deferral&&
  (item.defaultSelected||['due','overdue','condition','unknown'].includes(item.category)));
function airFilterWithOil(items:NeedItem[]){
  return isDue(items,'engine-filter');
}
function seedFor(intent:Intent,vid:VehicleId,items:NeedItem[]):Seed|null{
  if(vid==='crv'&&(intent==='task:cvt'||intent==='task:diff'))return {tasks:[{id:intent.slice(5),mode:'guided'}]};
  // The air and cabin filter checks come with every oil change, or the filter itself when it's due (owner, 2026-12-20).
  const due=(task:string)=>isDue(items,task);
  const ids=intent==='oil'?['oil-filter',airFilterWithOil(items)?'engine-filter':'air-check',due('cabin-filter')?'cabin-filter':'cabin-check']:
    intent==='coolant'&&vid==='camry'?camryCoolantTasks:
    intent==='rotate'?['rotate','tires']:intent==='wheel-area'?['tires','brake-visual']:intent==='filters'?['engine-filter','cabin-filter']:
    intent==='inspection'?multipoint(vid):intent.startsWith('task:')?[intent.slice(5)]:null;
  return ids&&{tasks:ids.filter(id=>catalog[vid][id]).map(id=>({id}))};
}
/** Quick select (owner, 2026-12-20: "sets of common jobs … pick multiple, which quickly builds your job"). The first chip
 * replaces the due bundle with its job; more chips add theirs; turning every chip off restores the bundle. */
const jobs:Record<VehicleId,[Intent,string][]>={
  camry:[['oil','Oil change'],['rotate','Rotate tires'],['filters','Air filters'],['wheel-area','Inspect wheel area'],['coolant','Coolant change'],['task:brake-fluid','Brake fluid change']],
  crv:[['oil','Oil change'],['rotate','Rotate tires'],['filters','Air filters'],['wheel-area','Inspect wheel area'],['task:cvt','CVT fluid change'],['task:diff','Rear differential fluid change'],['task:coolant-drain-fill','Coolant change'],['task:brake-fluid','Brake fluid change']],
};
/** Quick select as rows (owner, 2026-12-20: "give the quick selects rows instead of being chips"): a tick for each job
 * and "Due" when a task in it is due. */
// Each picked job holds its own tasks, indented under it (owner, 2026-12-20), so the dash sits over the unticked task.
// Jobs fold (owner, 2026-12-20: "i want them collapsable"): the row ticks the job, the chevron opens its tasks.
function JobChips({vid,state,pick,due,tasks}:{vid:VehicleId;state:(intent:Intent)=>'on'|'mixed'|'off';pick:(intent:Intent)=>void;due:(intent:Intent)=>boolean;tasks:(intent:Intent)=>ReactNode}){
  const [open,setOpen]=useState<Intent[]>([]);
  return <Box role="group" aria-label="Quick select" sx={{mx:{xs:-2,sm:0},mt:1,borderTop:1,borderColor:'divider'}}>
    {jobs[vid].map(([key,label])=>{
      const now=state(key),on=now!=='off',expanded=open.includes(key);
      return <Box key={key} sx={{borderBottom:1,borderColor:'divider'}}><Stack direction="row" alignItems="stretch">
        <ButtonBase role="checkbox" aria-checked={now==='mixed'?'mixed':on} onClick={()=>pick(key)}
        sx={{display:'flex',flex:1,minWidth:0,justifyContent:'start',textAlign:'left',minHeight:52,pl:'4px',pr:.5,gap:.5}}>
        <Checkbox checked={now==='on'} indeterminate={now==='mixed'} tabIndex={-1} disableRipple slotProps={{input:{'aria-hidden':true}}}
          sx={{p:'11px',pointerEvents:'none',color:'text.secondary','& .MuiSvgIcon-root':{fontSize:26}}}/>
        <Typography sx={{flex:1,minWidth:0,fontWeight:on?600:400}}>{label}</Typography>
        {due(key)&&<Typography component="span" sx={{fontSize:13,fontWeight:650,color:'primary.main'}}>Due</Typography>}
      </ButtonBase>
      <IconButton aria-label={`${label} tasks`} aria-expanded={expanded} onClick={()=>setOpen(expanded?open.filter(item=>item!==key):[...open,key])}
        sx={{width:48,borderRadius:0,mr:.5}}>
        <ExpandMore sx={{color:'text.secondary',transform:expanded?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
      </IconButton></Stack>
      {expanded&&tasks(key)}</Box>;
    })}
  </Box>;
}
export function PlanView({data,open,intent='schedule',seed,go}:{data:Overview;open:(session:Session)=>void;intent?:Intent;seed?:Seed|null;go:(screen:'History'|'Settings',intent?:Intent)=>void;choose:(intent:Intent)=>void}){
  const needs=useNeeds(data.vehicle.id);
  if(needs.isPending)return <DelayedSpinner label="Loading maintenance needs"/>;
  if(needs.error)return <Alert severity="error" action={<Button onClick={()=>needs.refetch()}>Retry</Button>}>{needs.error.message}</Alert>;
  return <Plan data={data} needs={needs.data} open={open} seed={seed??seedFor(intent,data.vehicle.id,needs.data.items)} go={go} intent={intent}/>;
}

/** The row's one label, only where it applies (UI overhaul §4.3). */
function rowLabel(row:Row,mode:ExecutionMode):{text:string;warn?:boolean;tone?:'due'}|null{
  if(row.item?.deferral)return {text:'Deferred'};
  if(row.item?.category==='overdue')return {text:'Past due',warn:true};
  // Nothing starts ticked; the tag says why a job is listed (owner, 2026-12-20): Due is maintenance the schedule needs
  // (missing history included), Suggested is good to do but not required.
  if(row.item&&['due','condition','unknown'].includes(row.item.category))return {text:'Due',tone:'due'};
  if(row.item?.recommended)return {text:'Suggested'};
  if(mode==='record')return {text:'Record only'};
  return null;
}
const subSx={fontSize:14,fontWeight:650,color:'text.secondary',pt:'18px',pb:'4px'} as const;
const linkRowSx={display:'flex',alignItems:'center',gap:1.5,minHeight:60,width:'100%',justifyContent:'start',textAlign:'left',borderTop:1,borderColor:'divider'} as const;

function Plan({data,needs,open,seed,go,intent}:{data:Overview;needs:NeedsResult;open:(session:Session)=>void;seed:Seed|null;go:(screen:'History'|'Settings',intent?:Intent)=>void;intent:Intent}){
  const {vehicle}=data,vid=vehicle.id;
  const needRows=useMemo(()=>needs.items.filter(item=>item.taskId).map(item=>rowFor(item,vid)),[needs.items,vid]);
  const [extra,setExtra]=useState<Row[]>(()=>(seed?.tasks??[]).filter(task=>!needs.items.some(item=>item.taskId===task.id)).map(task=>{
    const procedure=catalog[vid][task.id];
    return {taskId:task.id,title:procedure?.title??task.title??task.id,reason:'Added',milestone:null,requirementKey:null,performer:performerOf(vid,task.id),custom:!procedure};
  }));
  const defaults=needs.items.flatMap(item=>inBundle(item)&&item.taskId?[item.taskId]:[]);
  const dueTasks=new Set(needs.items.filter(item=>['due','overdue','condition','unknown'].includes(item.category)&&!item.deferral).map(item=>item.taskId));
  // Quick-select jobs picked; a chip intent from elsewhere (a Home shortcut) starts picked, otherwise every quick job with
  // a due task starts picked, easy to untick (owner, 2026-12-20).
  const chipIds=(key:Intent)=>seedFor(key,vid,needs.items)?.tasks.map(task=>task.id)??[];
  const startChip=jobs[vid].some(([key])=>key===intent);
  const [picked,setPicked]=useState<Intent[]>(()=>startChip?[intent]:seed?[]:
    jobs[vid].flatMap(([key])=>chipIds(key).some(id=>dueTasks.has(id))?[key]:[]));
  const [selected,setSelected]=useState(()=>new Set(seed?seed.tasks.map(task=>task.id):picked.flatMap(chipIds)));
  const [modes,setModes]=useState<Record<string,ExecutionMode>>(()=>Object.fromEntries((seed?.tasks??[]).flatMap(task=>task.mode?[[task.id,task.mode]]:[])));
  const [checkIn,setCheckIn]=useState<CheckInStart>(false);
  const [sheet,setSheet]=useState<string|null>(null);
  const [searching,setSearching]=useState(false);
  const [query,setQuery]=useState('');
  const [startId]=useState(()=>crypto.randomUUID());
  // Quick: the chips and the jobs they queue. Advanced: every area, Add more and search (owner, 2026-12-20).
  const [advanced,setAdvancedState]=useState(()=>{try{return localStorage.getItem('garage-plan-mode')==='advanced';}catch{return false;}});
  const setAdvanced=(on:boolean)=>{setAdvancedState(on);try{localStorage.setItem('garage-plan-mode',on?'advanced':'quick');}catch{}};
  const libraryRows=pickable(vid).sort((a,b)=>a.title.localeCompare(b.title)).map(procedure=>({taskId:procedure.id,title:procedure.title,
    reason:'',milestone:null,requirementKey:null,performer:performerOf(vid,procedure.id)} satisfies Row));
  // One row per task: today's needs first (due, then the rest), the owner's additions, then the rest of the catalog.
  const byTask=new Map<string,Row>();
  for(const row of [...extra,...needRows,...libraryRows])if(!byTask.has(row.taskId))byTask.set(row.taskId,row);
  const modeOf=(row:Row)=>modes[row.taskId]??defaultMode(vid,row);
  const chosen=[...selected].flatMap(task=>{const row=byTask.get(task);return row?[{row,mode:modeOf(row)}]:[];});
  const pickedIds=[...new Set(picked.flatMap(chipIds))];
  // A job (chips, Change plan or a Library addition) narrows the list to its tasks; otherwise the list is the due bundle.
  const seeded=!startChip&&!!seed&&!seed.keepDefaults;
  const focused=picked.length>0||seeded;
  const seedIds=startChip?[]:seed?.tasks.map(task=>task.id)??[];
  const scope=new Set([...focused?[]:defaults,...picked.length?pickedIds:seedIds,...extra.map(row=>row.taskId)]);
  const coolantShortcut=focused&&isCamryCoolantChange(vid,picked.length?pickedIds:seedIds);
  // A picked job with some of its tasks unticked shows a dash (owner, 2026-12-20); tapping it ticks them all again.
  // The tick follows the job's tasks: all ticked, some (a dash) or none. A task two jobs share counts in both.
  const jobState=(key:Intent):'on'|'mixed'|'off'=>{
    const ids=chipIds(key),count=ids.filter(id=>selected.has(id)).length;
    return count&&count===ids.length?'on':count?'mixed':'off';
  };
  const pick=(key:Intent)=>{
    const ids=chipIds(key);
    if(jobState(key)==='on'){
      const rest=picked.filter(item=>item!==key);
      setPicked(rest);
      setSelected(current=>{
        if(!rest.length)return new Set<string>();
        const next=new Set(current);for(const id of ids)next.delete(id);return next;
      });
      return;
    }
    const fresh=!picked.length;
    if(!picked.includes(key))setPicked([...picked,key]);
    setSelected(current=>{const next=fresh?new Set<string>():new Set(current);for(const id of ids)next.add(id);return next;});
    const guided=seedFor(key,vid,needs.items)?.tasks.filter(task=>task.mode)??[];
    if(guided.length)setModes(current=>({...current,...Object.fromEntries(guided.map(task=>[task.id,task.mode!]))}));
  };
  const inScope=[...byTask.values()].filter(row=>scope.has(row.taskId));
  const others=[...byTask.values()].filter(row=>!scope.has(row.taskId));
  const areaFor=(row:Row)=>row.custom?'Your jobs':areaOf(catalog[vid][row.taskId]?.category,false);
  const byArea=(rows:Row[])=>{
    const groups=new Map<string,Row[]>();
    for(const row of rows)groups.set(areaFor(row),[...groups.get(areaFor(row))??[],row]);
    return [...groups].sort(([a],[b])=>areaRank(a)-areaRank(b));
  };
  const labels=picked.map(key=>jobs[vid].find(([item])=>item===key)?.[1]).filter((label):label is string=>!!label);
  const job=labels.length===1?labels[0]:labels.length===2?labels[0]+' and '+lowerFirst(labels[1]):labels.length?labels.length+' jobs':undefined;
  const scopeItems=inScope.flatMap(row=>row.item?[row.item]:[]);
  const findings=focused?[]:needs.items.filter(item=>!item.taskId&&inBundle(item));
  // Without a current reading (or Honda Minder code) "nothing due" would be a guess.
  const checkInFirst=!needs.odometer||needs.blockers.some(row=>['stale-odometer','enter-minder-code','minder-stale'].includes(row.kind));
  const empty=!inScope.length&&!findings.length;
  const title=job??(coolantShortcut?camryCoolantTitle:focused?jobName([...scope])??bundleTitle(needs,scopeItems):empty?checkInFirst?null:'Nothing due':bundleTitle(needs,scopeItems));
  const queued=[...selected].flatMap(id=>{const row=byTask.get(id);return row?[row]:[];});
  const quickIds=new Set(jobs[vid].flatMap(([key])=>chipIds(key)));
  const loose=queued.filter(row=>!quickIds.has(row.taskId));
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
  const notices=useUndo();
  const create=useMutation({mutationFn:()=>{
    const minderTasks=chosen.some(({row})=>row.item?.basis==='honda-minder');
    // Today's check-in reading carries into the visit, so Review doesn't ask for it again (cleanup chunk 1).
    const today=localDate();
    const record=work.parse({date:today,odometer:needs.odometer?.observedOn===today?needs.odometer.miles:null,performedBy:'DIY',
      code:minderTasks&&needs.minder?needs.minder.rawCode:'',oilLife:minderTasks&&needs.minder?needs.minder.oilLifePct:null,stage:'prepare',plan:2});
    return request<Session>(`vehicle/${vid}/sessions`,'POST',{id:startId,historical:false,work:record,
      tasks:chosen.map(({row,mode})=>({id:row.taskId,...(row.custom&&{title:row.title}),reason:row.reason,milestone:row.milestone,mode,requirementKey:row.requirementKey}))});
  },onSuccess:async session=>{await refreshPlanning();open(session);},
  // The plan can be long, so the reason shows in the snackbar, not at the end of the list.
  onError:error=>notices.show(error.message)});
  // One service at a time: with a session in progress, the plan stays visible for reference and the button resumes it.
  const draft=data.sessions.filter(row=>row.status==='draft').sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))[0];
  const row=(item:Row,nested?:string,also?:()=>void)=><PlanRow key={item.taskId} nested={nested} row={item} checked={selected.has(item.taskId)} toggle={()=>{also?.();toggle(item);}}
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
    {advanced&&<ChromeActions><IconButton aria-label={searching?'Close search':'Search jobs'} aria-pressed={searching}
      onClick={()=>{setSearching(!searching);setQuery('');}}>{searching?<Close/>:<Search/>}</IconButton></ChromeActions>}
    {advanced&&searching?<>
      <TextField autoFocus fullWidth placeholder="Search jobs" value={query} onChange={event=>setQuery(event.target.value)} sx={{mt:1}}
        slotProps={{htmlInput:{maxLength:160,'aria-label':'Search jobs',enterKeyHint:'search'},input:{startAdornment:<InputAdornment position="start"><Search/></InputAdornment>}}}/>
      <Box sx={{mx:{xs:-2,sm:0},mt:1}}>{(own?matches:[]).map(item=>row(item))}</Box>
      {own&&!matches.length&&<Typography color="text.secondary" sx={{py:1.5}}>No matching job.</Typography>}
      {own&&<Button onClick={addOwn} sx={{mt:1,ml:-1}}>Add “{own}” as your own job</Button>}
    </>:<>
      <Stack direction="row" alignItems="center" sx={{borderBottom:1,borderColor:'divider',mb:1}}>
        <ButtonBase onClick={()=>setCheckIn(true)} sx={{...linkRowSx,borderTop:0,flex:1,minWidth:0}}>
          <Box flex={1} minWidth={0}><Typography fontWeight={600}>{checkInLabel(vid,!!reading)}</Typography>
            {last&&<Typography sx={{fontSize:14,color:'text.secondary'}}>Last: {last}</Typography>}</Box>
        </ButtonBase>
        <DisplayCamera onPhoto={setCheckIn}/>
      </Stack>
      <ToggleButtonGroup exclusive fullWidth size="small" value={advanced?'advanced':'quick'} aria-label="Plan mode"
        onChange={(_,value)=>{if(value){setAdvanced(value==='advanced');setSearching(false);}}} sx={{mt:1}}>
        <ToggleButton value="quick">Quick</ToggleButton><ToggleButton value="advanced">Advanced</ToggleButton>
      </ToggleButtonGroup>
      {!advanced&&<Stack direction="row" justifyContent="flex-end" sx={{mt:1}}>{(()=>{
        const all=jobs[vid].every(([key])=>jobState(key)==='on');
        return <Button size="small" sx={{minWidth:0,px:1,mr:-1,fontWeight:600}} onClick={()=>{
          if(all){setPicked([]);setSelected(new Set());return;}
          setPicked(jobs[vid].map(([key])=>key));
          setSelected(current=>new Set([...current,...jobs[vid].flatMap(([key])=>chipIds(key))]));
          const guided=jobs[vid].flatMap(([key])=>seedFor(key,vid,needs.items)?.tasks.filter(task=>task.mode)??[]);
          if(guided.length)setModes(current=>({...current,...Object.fromEntries(guided.map(task=>[task.id,task.mode!]))}));
        }}>{all?'Select none':'Select all'}</Button>;})()}</Stack>}
      {!advanced&&<JobChips vid={vid} state={jobState} pick={pick} due={key=>chipIds(key).some(id=>dueTasks.has(id))}
        tasks={key=><Box sx={{mt:-.75,pb:.75}} role="group" aria-label={jobs[vid].find(([item])=>item===key)?.[1]}>
          {chipIds(key).flatMap(id=>{const item=byTask.get(id);return item?[row(item,key,()=>{if(!picked.includes(key))setPicked([...picked,key]);})]:[];})}</Box>}/>}
      {advanced?<>
      {(title||inScope.length>1)&&<Stack direction="row" alignItems="baseline" justifyContent="space-between" gap={1} sx={{mt:3,mb:.5}}>
        {title&&<Typography component="h2" sx={{fontSize:24,fontWeight:750,letterSpacing:'-.015em',lineHeight:1.25}}>{title}</Typography>}
        {inScope.length>1&&allToggle(inScope,'')}
      </Stack>}
      {findings.length>0&&<Box component="section" aria-label="Findings"><Typography component="h3" sx={subSx}>Findings</Typography>
        {findings.map(item=><NeedLine key={item.requirementKey} item={item}/>)}</Box>}
      {areas(inScope,inScope.length>8)}
      <AddMore initial={empty} conditions={needs.items.some(item=>item.category==='conditional')?()=>go('Settings'):undefined}>{areas(others,true)}</AddMore>
      </>:<>
        {/* Quick: tasks outside the picked jobs (a Home shortcut, an Advanced addition). */}
        {loose.length>0&&<Typography component="h2" sx={{fontSize:20,fontWeight:700,mt:3}}>{picked.length?'Other jobs':'Jobs'}</Typography>}
        {findings.length>0&&<Box component="section" aria-label="Findings"><Typography component="h3" sx={subSx}>Findings</Typography>
          {findings.map(item=><NeedLine key={item.requirementKey} item={item}/>)}</Box>}
        {areas(loose,false)}
      </>}
    </>}
    <SlotBar>
      {draft?<Button variant="contained" size="large" fullWidth onClick={()=>open(draft)}>{startLabel(draft,'Resume')}</Button>:
        <Button variant="contained" size="large" fullWidth disabled={!chosen.length||create.isPending} onClick={()=>create.mutate()}>
          {chosen.length?`Prepare ${chosen.length} ${chosen.length===1?'job':'jobs'}`:'Prepare'}
        </Button>}
    </SlotBar>
    <CheckInSheet start={checkIn} close={()=>setCheckIn(false)} data={data} needs={needs}/>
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
            {inline(rows.map(item=>item.title))}</Typography>}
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
  // Sits right under the last area row, sharing its divider (UI council M5 drawing). borderBottomColor, because a
  // re-assigned borderColor key keeps its earlier place and the border shorthand would reset it to the text color.
  return <Box sx={{mt:'-1px'}}>
    <ButtonBase aria-expanded={open} onClick={()=>setOpen(!open)} sx={{...linkRowSx,minHeight:56,mx:{xs:-2,sm:0},px:{xs:2,sm:0},width:{xs:'calc(100% + 32px)',sm:'100%'},borderBottom:open?0:1,borderBottomColor:'divider'}}>
      <Typography fontWeight={600} flex={1}>Add more</Typography>
      <ExpandMore sx={{color:'text.secondary',transform:open?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
    </ButtonBase>
    <Collapse in={open} unmountOnExit>
      {children}
      {conditions&&<Button onClick={conditions} sx={{mt:1,ml:-1}}>Set driving conditions</Button>}
    </Collapse>
  </Box>;
}

function PlanRow({row,checked,toggle,label,details,nested}:{row:Row;checked:boolean;toggle:()=>void;label:{text:string;warn?:boolean;tone?:'due'}|null;details:()=>void;nested?:string}){
  const id='plan-'+(nested?nested+'-':'')+row.taskId;
  // Tasks inside a quick job have no lines of their own: one line closes the whole job (owner, 2026-12-20).
  return <Stack direction="row" alignItems="stretch" sx={{borderBottom:nested?0:1,borderColor:'divider',minHeight:nested?44:52,pl:nested?'42px':'4px',pr:1.5}}>
    <Checkbox checked={checked} onChange={toggle} slotProps={{input:{'aria-labelledby':id}}}
      sx={{p:nested?'8px':'11px',alignSelf:'center',color:'text.secondary','& .MuiSvgIcon-root':{fontSize:nested?22:26}}}/>
    <ButtonBase onClick={details} aria-haspopup="dialog" aria-label={`${row.title} details`}
      sx={{flex:1,minWidth:0,justifyContent:'start',textAlign:'left',gap:1.5,pl:'3px'}}>
      <Box sx={{flex:1,minWidth:0,py:1.25}}>
        <Typography id={id} sx={{lineHeight:1.35,fontSize:nested?15:undefined}}>{row.title}</Typography>
      </Box>
      {label&&<Typography component="span" sx={{fontSize:13,fontWeight:650,flexShrink:0,color:label.warn?'warning.main':label.tone==='due'?'primary.main':'text.secondary'}}>{label.text}</Typography>}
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
const amount=(n:number,unit:string)=>unit==='each'?String(n):n+' '+unit;
function supplySummary(item:Material){
  const shelf=item.onShelf;
  const inStock=item.shelfItems?.filter(row=>(row.quantity??0)>0)??[];
  const one=inStock.length<=1&&shelf&&(shelf.quantity??0)>0?shelf:undefined;
  const product=inStock.length>1?inStock.length+' items':one?[productRest(one),one.state==='Fluid'&&!one.product?one.title:undefined].filter(Boolean).join(' ')||undefined:undefined;
  const spec=item.kind==='fluid'?item.specLabel?.split(' (')[0]:undefined;
  const qty=item.quantity!==null&&item.kind==='fluid'?amount(item.quantity,item.unit)+' needed':undefined;
  const secondary=product??spec;
  const listed=item.pending>0&&!item.buy&&item.status!=='In stock';
  // How many are on hand (owner, 2026-12-20): "20 in stock", "4.5 qt in stock".
  const onHand=item.available>0?amount(item.available,item.unit):shelf&&(shelf.quantity??0)>0?amount(shelf.quantity!,shelf.unit):undefined;
  const count=item.status==='In stock'&&onHand?onHand+' in stock':undefined;
  const label=listed?'On list':count??item.status;
  return {secondary,needed:qty,label,brand:one?brandOf(one)||undefined:undefined,attention:!item.optional&&!listed&&(item.status==='Low'||item.status==='Buy')};
}

function SupplyRow({item,open,jobs,got}:{item:Material;open:()=>void;jobs?:string[];got:Got}){
  const {secondary,needed,label,attention,brand}=supplySummary(item);
  // The stock line sits under the name, so the name has the row's width (owner, 2026-12-20).
  return <Box sx={{display:'flex',alignItems:'center',borderBottom:1,borderColor:'divider',pr:{xs:1,sm:0}}}>
    <ButtonBase onClick={open} aria-haspopup="dialog" sx={{flex:1,minWidth:0,textAlign:'left',gap:1.5,minHeight:66,py:1.25,
      pl:{xs:2,sm:0},justifyContent:'flex-start'}}>
      {item.onShelf?<ProductPhoto row={item.onShelf} size={44}/>:<ToolThumb part/>}
      <Box flex={1} minWidth={0} sx={{overflowWrap:'anywhere'}}>
        <Typography sx={{fontWeight:600,lineHeight:1.3}}><BrandTitle brand={brand}>{item.title}</BrandTitle></Typography>
        {secondary&&<Typography variant="body2" color="text.secondary" sx={{mt:.25}}>{secondary}</Typography>}
        <Typography variant="body2" sx={{color:'text.secondary',fontVariantNumeric:'tabular-nums'}}>
          {needed&&<>{needed}, </>}
          <Box component="span" sx={attention?{color:'primary.main',fontWeight:650}:undefined}>{needed?lowerFirst(label):label}</Box>
        </Typography>
        {jobs&&<JobTags jobs={jobs}/>}
      </Box>
    </ButtonBase>
    <GotIt item={item} got={got}/>
  </Box>;
}

/** One line of job tags; the ones that would wrap become "+N" (owner, 2026-12-20). The budget is in characters at the
 * tag's 12 px type, for the narrowest phone row. */
function JobTags({jobs}:{jobs:string[]}){
  const budget=30;
  const fits=(count:number)=>jobs.slice(0,count).reduce((total,job)=>total+job.length+3,0)<=(count===jobs.length?budget:budget-4);
  const count=Math.max(1,[...jobs.keys()].map(index=>jobs.length-index).find(fits)??1);
  const shown=jobs.slice(0,count);
  const tag={fontSize:12,fontWeight:600,lineHeight:'20px',px:.75,borderRadius:1,bgcolor:'action.selected',color:'text.secondary',whiteSpace:'nowrap'} as const;
  return <Box component="span" title={jobs.join(', ')} sx={{display:'flex',flexWrap:'nowrap',gap:.5,mt:.5,overflow:'hidden'}}>
    {shown.map(job=><Box key={job} component="span" sx={{...tag,overflow:'hidden',textOverflow:'ellipsis',minWidth:0}}>{job}</Box>)}
    {jobs.length>shown.length&&<Box component="span" sx={{...tag,flex:'none'}} aria-label={`and ${jobs.length-shown.length} more: ${jobs.slice(shown.length).join(', ')}`}>+{jobs.length-shown.length}</Box>}
  </Box>;
}

/** Ticks for what has been got out, kept on this device for the visit (owner, 2026-12-20: the boxes didn't work as a
 * get-out list when they meant "I own this"). */
type Got={has:(key:string)=>boolean;toggle:(key:string)=>void};
function useGotOut(sessionId:string):Got{
  const storageKey='garage-got-out/'+sessionId;
  const visit=useContext(TicksContext);
  // Prepare renders only after the visit has loaded in the browser, so storage is there on the first render.
  const [local,setLocal]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem(storageKey)??'[]');}catch{return [];}});
  // Saved with the visit (cleanup plan chunk 6); ticks made on this device before that still show.
  const keys=(visit?.get('got-out')?.map(String))??local;
  return {has:key=>keys.includes(key),toggle:key=>{
    const next=keys.includes(key)?keys.filter(item=>item!==key):[...keys,key];
    if(visit){visit.set('got-out',next);try{localStorage.removeItem(storageKey);}catch{}}
    else{setLocal(next);try{localStorage.setItem(storageKey,JSON.stringify(next));}catch{}}
  }};
}
function GotIt({item,got}:{item:Material;got:Got}){
  return <Checkbox checked={got.has(item.key)} onChange={()=>got.toggle(item.key)}
    slotProps={{input:{'aria-label':'Got out '+lowerFirst(item.label??item.title)}}}
    sx={{width:48,height:48,flex:'none'}}/>;
}

function SupplyDetails({item,data}:{item:Material;data:Overview}){
  const key=supplyKey.safeParse(item.key);
  const vid=data.vehicle.id;
  const used=key.success?lastUsed(data.sessions,vid,key.data):undefined;
  return <Stack gap={1.5} py={1}>
    {item.quantity!==null&&<Typography>{amount(item.quantity,item.unit)} needed{item.pending>0?', '+amount(item.pending,item.unit)+' on the shopping list':''}</Typography>}
    {item.detail&&<Typography variant="body2">{item.detail}</Typography>}
    {item.needsBuildMonth&&<SetupHint vehicle={vid} setting="build"/>}
    {item.shelfItems?.map(row=><ProductSummary key={row.id} row={row}/>)}
    {used&&<Typography variant="body2">Last used: {used.item.name}, {shortDate(used.date)}</Typography>}
  </Stack>;
}

/** A Prepare tool: have it or not. A torque range that misses the spec opens the tool's details, which are the same as in
 * Inventory > Tools (UI council M2). */
function PrepTool({item,own,jobs,got}:{item:Material;own:Ownership;jobs?:string[];got:Got}){
  // Which size to get out; torque stays on the job's step (owner, 2026-12-20).
  const spec=item.detail;
  // The owner's go-to product for this tool, its photo on the row, so the row shows which one to get out.
  // Kept apart by look (owner, 2026-12-20: "its all blending together"): product in gray, the size to use in dark, the
  // jobs as tags.
  // The brand leads the row's name; the line under it is the product itself.
  const product=item.onShelf?.product?productRest(item.onShelf):undefined;
  const detail=product||spec||jobs?<>
    {product&&<Box component="span" sx={{display:'block'}}>{product}</Box>}
    {spec&&<Box component="span" sx={{display:'block',color:'text.primary',fontWeight:600}}>{spec}</Box>}
    {jobs&&<JobTags jobs={jobs}/>}
  </>:undefined;
  const missing=item.status==='Missing';
  const label=item.status==='Check torque range'?item.status:missing&&item.pending?'On list':undefined;
  // The go-to product's documents in the tool's sheet (owner, 2026-12-20: PDFs from Prepare).
  return <ToolRow name={item.title} label={item.label} brand={item.onShelf?.product?brandOf(item.onShelf):undefined}
    products={!!item.onShelf} extra={item.onShelf?()=><ProductSummary row={item.onShelf!} photo={false}/>:undefined} stockPhoto={item.onShelf&&stockPhotoUrl(item.onShelf)} detail={detail} trailing={label?
    <Typography sx={{fontSize:14,fontWeight:600,textAlign:'right',maxWidth:'40%',color:missing?'text.secondary':'warning.main',pr:{xs:2,sm:0}}}>{label}</Typography>:
    missing?<Button size="small" disabled={own.busy} onClick={own.toggle} sx={{flex:'none',mr:{xs:.5,sm:0}}}>I have it</Button>:
    <GotIt item={item} got={got}/>}/>;
}
/** A step's tools and parts as Prepare shows them, with the same photos, stock, sheets and got-out ticks (owner,
 * 2026-12-21). The step names its items in its own words ("Oil filter matched to your car"); each name takes the job's
 * prepared items that share most of their words with it, else a plain row. */
const stopWords=new Set(['new','matched','to','your','car','only','if','replacing','low','the','of','a','and','or','small','amount','with','clean','premix','needed','for']);
const wordsOf=(text:string)=>(text.toLowerCase().match(/[a-z0-9][a-z0-9-]*/g)??[]).map(word=>word.replace(/s$/,'')).filter(word=>!stopWords.has(word));
export function matchKit(names:string[],materials:Material[],kind:'tool'|'part'){
  const pool=materials.filter(item=>(item.kind==='tool')===(kind==='tool'));
  return names.map(name=>{
    const words=new Set(wordsOf(name));
    const scored=pool.map(item=>{
      const own=wordsOf(item.title);
      const shared=own.filter(word=>words.has(word)).length;
      const spec=wordsOf(item.specLabel??'').filter(word=>words.has(word)).length;
      return {item,score:Math.max(own.length?shared/own.length:0,spec>=2?1:0),shared:Math.max(shared,spec)};
    }).filter(row=>row.shared>0&&row.score>=.5);
    const best=Math.max(0,...scored.map(row=>row.score));
    return {name,items:scored.filter(row=>row.score===best).map(row=>row.item)};
  });
}
export function StepKitList({session,procedureId,data,tools,parts,refresh}:{session:Session;procedureId:string;data:Overview;tools:string[];parts:string[];refresh:()=>Promise<unknown>}){
  const vid=session.vehicleId;
  const task=session.tasks.find(row=>row.procedure.id===procedureId);
  const materials=useMemo(()=>task?preparation(vid,[task],data.entries,data.equipment,data.setup):[],[vid,task,data.entries,data.equipment,data.setup]);
  const tool=useToolOwnership(vid,data,refresh);
  const got=useGotOut(session.id);
  const [selected,select]=useState<string>();
  const selectedItem=materials.find(item=>item.key===selected);
  const list=(names:string[],kind:'tool'|'part')=>{
    const seen=new Set<string>();
    return matchKit(names,materials,kind).flatMap(({name,items})=>items.length?items.filter(item=>!seen.has(item.key)&&seen.add(item.key)).map(item=>
      item.kind==='tool'?<PrepTool key={item.key} item={item} own={tool.ownership(item.title)} got={got}/>:
        <SupplyRow key={item.key} item={item} open={()=>select(item.key)} got={got}/>):
      [kind==='tool'?<ToolRow key={name} name={name}/>:<PartRow key={name} name={name}/>]);
  };
  const head={fontSize:14,fontWeight:650,color:'text.secondary',pt:'14px',pb:'4px',px:2} as const;
  return <Box sx={{mx:-2}}>
    {/* The sheet's title already says Tools or Parts when the step has only one kind. */}
    {tools.length>0&&<Box component="section" aria-label="Tools">{parts.length>0&&<Typography component="h2" sx={head}>Tools</Typography>}{list(tools,'tool')}</Box>}
    {parts.length>0&&<Box component="section" aria-label="Parts">{tools.length>0&&<Typography component="h2" sx={head}>Parts</Typography>}{list(parts,'part')}</Box>}
    <Message error={tool.error}/>
    <Sheet fit open={!!selectedItem} name="supply" title={selectedItem?.title} close={()=>select(undefined)}>
      {selectedItem&&<SupplyDetails item={selectedItem} data={data}/>}
    </Sheet>
  </Box>;
}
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
  const optional=ordered.filter(item=>item.optional);
  const got=useGotOut(session.id);
  // Which jobs use it, when the visit has several and not all of them do (owner, 2026-12-20).
  // Lifting gear serves the whole visit: the car goes up once (owner, 2026-12-20).
  const jobsOf=(item:Material)=>own.length>1&&item.tasks&&item.tasks.length<own.length&&!(item.kind==='tool'&&toolGroup(item.title)==='Lifting')?
    own.filter(task=>item.tasks!.includes(task.procedure.id)).map(task=>jobLabel(task.procedure)):undefined;
  const row=(item:Material)=>item.kind==='tool'?<PrepTool key={item.key} item={item} own={tool.ownership(item.title)} jobs={jobsOf(item)} got={got}/>:
    <SupplyRow key={item.key} item={item} open={()=>select(item.key)} jobs={jobsOf(item)} got={got}/>;
  // Prepare is the list of what to get out for the whole visit (owner, 2026-12-20): every tool open, grouped the way it
  // sits in the garage, then the parts and supplies the work uses up. Each row keeps its own status; nothing blocks Start.
  const section=(label:string,items:Material[])=>items.length>0&&<Box key={label} component="section" aria-label={label} sx={bleed}>
    <Typography component="h2" sx={{...prepSub,color:'text.primary',fontSize:18,pt:1.5,pb:.5}}>{label}</Typography>
    {items.map(row)}
  </Box>;
  const needed=ordered.filter(item=>!item.optional);
  const groups=toolGroupNames.map(label=>[label,needed.filter(item=>item.kind==='tool'&&toolGroup(item.title)===label)] as const);
  const used=[...needed.filter(item=>item.kind!=='tool'),...needed.filter(item=>item.kind==='tool'&&toolGroup(item.title)===null)];
  const reference=[specTasks.length>0&&'Specs',prep.length>0&&'notes','guides'].filter(Boolean).join(', ');
  return <Box sx={{maxWidth:760,mx:'auto',width:'100%'}}>
    {vid==='crv'&&guidedRotation&&(!data.setup||data.setup.direction==='unknown')&&
      <SetupHint vehicle={vid} setting="direction"/>}
    {groups.map(([label,items])=>section(label,items))}
    {section('Parts and supplies',used)}
    <Sheet fit open={!!selectedItem} name="supply" title={selectedItem?.title} close={()=>select(undefined)}>
      {selectedItem&&<SupplyDetails item={selectedItem} data={data}/>}
    </Sheet>
    <Message error={tool.error}/>
    {(missing||shopping.isSuccess)&&<Box sx={{my:1}}>
      {missing&&<Button startIcon={<ShoppingCartOutlined/>} disabled={shopping.isPending} onClick={()=>shopping.mutate()} sx={{ml:-1}}>Add missing items to shopping list</Button>}
      <Message error={shopping.error}/>
      {shopping.isSuccess&&<Typography role="status" variant="body2" mt={.5}>{shopping.data.added?`Added ${shopping.data.added} ${shopping.data.added===1?'item':'items'} to the shopping list.`:'Already on the shopping list.'}</Typography>}
    </Box>}
    {section('If needed',optional)}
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
    {own.length>0&&<Box component="section" aria-label="Jobs" sx={bleed}>
      <Typography component="h2" sx={prepSub}>Jobs</Typography>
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
