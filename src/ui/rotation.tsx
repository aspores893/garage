'use client';
import {MissingPressure,SetupHint} from './setup-hint';
import {PressureTarget} from './pressure-target';
import { useState } from 'react';
import { useMutation,useQuery } from '@tanstack/react-query';
import { Alert,Box,Button,Divider,Link,Stack,Typography } from '@mui/material';
import { ArrowBack,ArrowForward,Replay } from '@mui/icons-material';
import {toolStatus} from '../domain/preparation';
import { wheelGuide } from '../content/wheels';
import { cornerNames,corners,emptyStages,makePlan,pattern,type Corner,type RotationPlan,type RotationRecord } from '../domain/rotation';
import { wheelProgress,type Demo,type WheelAction } from '../domain/wheel-demo';
import { resultKey,type Session,type VehicleId,type Work } from '../domain/model';
import { applicablePressures,tireStep,treadZones } from '../domain/tire-inspection';
import { withTaskState } from '../domain/walkthrough';
import { request,type Overview } from './api';
import { Message, NumberField } from './common';
import { WheelMap } from './wheel-map';

const phaseTitles={
  remove:'Take the wheels off',
  move:'Move wheels',
  install:'Put the wheels on',
  ground:'Lower the car',
  torque:'Final torque',
  pressure:'Cold pressure',
  'tpms-start':'Start TPMS',
  'tpms-verify':'Check TPMS',
  complete:'Practice complete',
};

function DemoControls({id,demo,pending,run}:{
  id:VehicleId;demo:Demo;pending:boolean;run:(action:WheelAction|{type:'restart'})=>void;
}){
  const progress=wheelProgress(id,demo.actions);
  const {phase,route,origin,torqued,removed,moved,installed,pressures,pressureTarget}=progress;
  const guide=wheelGuide(id);
  const [selection,setSelection]=useState<{revision:number;corner:Corner}>();
  const [entry,setEntry]=useState<{revision:number;corner:Corner;value:number|null}>();
  const done=(c:Corner)=>phase==='remove'?removed.has(c):phase==='move'?moved.has(c):phase==='install'?installed.has(c):
    phase==='torque'?torqued.has(c):phase==='pressure'?pressures[c]===pressureTarget(c):false;
  const active=selection?.revision===demo.revision?selection.corner:(corners.find(c=>!done(c))??'LF');
  const value=entry?.revision===demo.revision&&entry.corner===active?entry.value:pressures[active]??null;
  const statusLabels:Record<string,string>={remove:'Removed',move:'Moved',install:'Installed',torque:'Torqued',pressure:'Checked'};
  const statuses=Object.fromEntries(corners.map(c=>[c,phase==='pressure'&&pressures[c]!==undefined?`${pressures[c]} psi`:
    done(c)?statusLabels[phase]:'']));
  const perCorner=['remove','move','install','torque','pressure'].includes(phase);
  const tpms=id==='camry'?'TPWS initialization':'TPMS calibration';
  const action=()=>{
    if(phase==='move')run({type:phase,origin:active,destination:route[active]});
    else if(phase==='pressure'&&value!==null)run({type:phase,corner:active,psi:value});
    else if(phase==='remove'||phase==='install'||phase==='torque')run({type:phase,corner:active});
    else if(phase==='ground'||phase==='tpms-start'||phase==='tpms-verify')run({type:phase});
    else if(phase==='complete')run({type:'restart'});
  };
  const stepLabel=phase==='move'?`${cornerNames[active]} to ${cornerNames[route[active]].toLowerCase()}`:
    phase==='install'||phase==='torque'?`${cornerNames[active]} ← ${cornerNames[origin[active]].toLowerCase()} tire`:
    perCorner?cornerNames[active]:null;
  const actionText={remove:'Mark removed',move:'Mark moved',install:'Mark installed',ground:'Car is lowered',
    torque:'Confirm torque',pressure:'Record pressure','tpms-start':`${tpms} started`,'tpms-verify':'TPMS learning done',complete:'Practice again'}[phase];
  return <Stack gap={1.6}>
    <Stack direction="row" alignItems="baseline" justifyContent="space-between" gap={1}>
      <Typography component="h2" variant="h5">{phaseTitles[phase]}</Typography>
      {perCorner&&<Typography variant="body2" fontWeight={700} color="text.secondary">{corners.filter(done).length} of 4 wheels</Typography>}
    </Stack>
    {(perCorner||phase==='ground')&&<WheelMap vehicle={id} active={perCorner?active:undefined} statuses={statuses}
      onPick={perCorner?corner=>setSelection({revision:demo.revision,corner}):undefined} route={phase==='move'?route:undefined} movement={active}/>}
    {stepLabel&&<Box>
      <Typography component="h3" variant="subtitle1" fontWeight={800}>{stepLabel}</Typography>
      {phase==='torque'&&<>
        <Typography color="primary.main" fontWeight={800}>{guide.torqueLbFt} ft-lbs</Typography>
        <Typography variant="body2" color="text.secondary">Tighten all five lug nuts in a star pattern.</Typography>
      </>}
    </Box>}
    {phase==='pressure'&&<Stack gap={1}>
      <NumberField label="Practice cold pressure" unit="psi" decimal value={value} set={v=>setEntry({revision:demo.revision,corner:active,value:v})} max={100}/>
      <Typography variant="body2">Practice target {pressureTarget(active)} psi</Typography>
      {pressures[active]!==undefined&&pressures[active]!==pressureTarget(active)&&<Typography color="warning.main" variant="body2">This doesn’t match the target. Adjust the pressure and enter the new reading.</Typography>}
    </Stack>}
    {(phase==='tpms-start'||phase==='tpms-verify')&&<Stack gap={.75}>
      <Typography variant="body2">{guide.operations.tpms.manualSteps[phase==='tpms-start'?0:1]}</Typography>
      <Link href={guide.ownerManual.url} target="_blank" rel="noreferrer" sx={{alignSelf:'start'}}>Owner’s manual</Link>
    </Stack>}
    <Button variant="contained" endIcon={<ArrowForward/>} sx={{minHeight:50}} disabled={pending||perCorner&&done(active)||phase==='pressure'&&(!value||value>100)} onClick={action}>{actionText}</Button>
    {demo.actions.length>0&&phase!=='complete'&&<Button startIcon={<Replay/>} disabled={pending} onClick={()=>run({type:'undo'})} sx={{alignSelf:'start',minHeight:48}}>Undo last action</Button>}
  </Stack>;
}

export function RotationDemo({vehicle,onLeave}:{vehicle:VehicleId;onLeave:()=>void}){
  const path=`vehicle/${vehicle}/wheel-demo`;
  const query=useQuery({queryKey:[path],queryFn:()=>request<Demo|null>(path)});
  const start=useMutation({mutationFn:()=>request<Demo>(path,'POST'),onSuccess:()=>query.refetch()});
  const save=useMutation({mutationFn:(action:WheelAction|{type:'restart'})=>request<Demo>(path,'PUT',{action,revision:query.data?.revision}),onSuccess:()=>query.refetch()});
  return <Stack gap={1.6}>
    <Button startIcon={<ArrowBack/>} onClick={onLeave} sx={{alignSelf:'start',minHeight:48}}>Back to preparation</Button>
    <Alert severity="info">Rotation practice uses sample readings.</Alert>
    <Message error={query.error??start.error??save.error}/>
    {save.error&&<Button onClick={()=>{save.reset();void query.refetch();}}>Reload practice</Button>}
    {query.data?<DemoControls id={vehicle} demo={query.data} pending={save.isPending} run={save.mutate}/>:
      !query.isPending&&!query.error&&<Button variant="contained" onClick={()=>start.mutate()} disabled={start.isPending}>Start practice</Button>}
  </Stack>;
}

export function RotationWorkspace({session,data,defer,embedded=false}:{session:Session;data:Overview;defer?:()=>void;embedded?:boolean}){
  const id=session.vehicleId;
  const history=session.work.rotation;
  const guide=wheelGuide(id);
  const plan=history?.plan??(data.setup?makePlan(id,data.setup,data.sessions,data.entries):null);
  const route=plan&&pattern(id,plan.setup);
  const finished=session.status==='finished';
  const tools=['Floor jack','Jack stands','Wheel chocks','Torque wrench','Wheel nut socket','Tire pressure gauge'] as const;
  const missing=tools.filter(tool=>toolStatus(tool,data.equipment,data.entries)==='Missing');
  const torqueTool=toolStatus('Torque wrench',data.equipment,data.entries,guide.torque);
  return <Box sx={embedded?undefined:{maxWidth:640,mx:'auto',width:'100%',p:{xs:1.5,sm:3},borderRadius:3,bgcolor:'background.paper',border:1,borderColor:'divider'}}>
    <Stack gap={1.65}>
      {!embedded&&<Typography component="h1" variant="h4" sx={{fontSize:{xs:'1.65rem',sm:'2rem'}}}>Rotate tires</Typography>}
      <WheelMap vehicle={id} route={route}/>
      {finished&&route&&history?<Stack gap={.5}>{corners.map(c=><Typography variant="body2" key={c}>{cornerNames[c]} → {cornerNames[route[c]].toLowerCase()} / {['On vehicle','Removed','Moved','Installed','Torqued'][history.stages[c]]}</Typography>)}</Stack>:
        <>
          <Box>
            <Typography variant="subtitle1" fontWeight={800}>Rotation pattern</Typography>
            {!route&&!finished&&<SetupHint vehicle={id} setting="direction"/>}
          </Box>
          <Divider/>
          {route&&<Typography variant="body2"><strong>Lug nut torque</strong> {guide.torqueLbFt} ft-lbs</Typography>}
          {data.equipment.length>0&&missing.length>0&&<Typography variant="body2" color="text.secondary">
            Missing from your equipment list: {missing.join(', ').toLowerCase()}.
          </Typography>}
          {route&&data.equipment.some(item=>item.name==='Torque wrench')&&torqueTool!=='Ready'&&<Typography variant="body2" color="warning.main">Torque wrench / {torqueTool}</Typography>}
          <Link href={guide.ownerManual.url} target="_blank" rel="noreferrer" variant="body2" sx={{alignSelf:'start'}}>Owner’s manual</Link>
          {!finished&&defer&&<Button onClick={defer} sx={{minHeight:48,alignSelf:'center'}}>Defer rotation</Button>}
        </>}
    </Stack>
  </Box>;
}

// Guided rotation (research steps T-ROTATE / H-ROTATE, src/content/guided-research.json). The tire moves are kept in
// work.rotation against the current tire plan so tire identity follows each tire to its new corner. Stages per tire, by
// the corner it started at: 1 removed, 3 installed at its new corner, 4 torqued there. The server checks every update.
const rotationStepIds=new Set(['note-tires','measure-before','plan-pattern','remove-wheels','mount-wheels','torque-nuts','set-pressure']);
type Destination=Record<Corner,Corner>;

/** The plan this session's rotation follows: the one it already recorded, or the current plan for the saved tire setup. */
export function rotationPlanFor(session:Session,data:Overview):RotationPlan|null{
  if(session.work.rotation)return session.work.rotation.plan;
  if(!data.setup)return null;
  return makePlan(session.vehicleId,data.setup,data.sessions,data.entries.filter(row=>row.kind==='replacement'),session.work.date);
}
const startRecord=(plan:RotationPlan):RotationRecord=>({plan,stages:emptyStages(),grounded:false,tpms:false});
const origins=(route:Destination)=>Object.fromEntries(corners.map(c=>[route[c],c])) as Destination;

// One explicit action at a time, even on an older screen combining lowering and torque.
export function rotationConfirmation(session:Session,data:Overview,steps:string[],work:Work){
  const plan=work.rotation?.plan??rotationPlanFor(session,data);
  const route=plan&&pattern(session.vehicleId,plan.setup);
  if(!plan||!route)return;
  const record=work.rotation??startRecord(plan);
  const all=(stage:number)=>corners.every(c=>record.stages[c]>=stage);
  const wheels=(stage:number,verb:string)=>{
    const remaining=corners.filter(c=>record.stages[c]<stage);
    const subject=remaining.length===4?'all four wheels':remaining.length===1
      ?cornerNames[stage===1?remaining[0]:route[remaining[0]]].toLowerCase()+' wheel':remaining.length+' remaining wheels';
    const stages={...record.stages};
    for(const c of remaining)stages[c]=stage;
    return {label:`Confirm ${subject} ${verb}`,rotation:{...record,stages}};
  };
  if(steps.includes('remove-wheels')&&!all(1))return wheels(1,'removed');
  if(steps.includes('mount-wheels')&&all(1)&&!all(3))return wheels(3,'installed');
  if(!all(3))return;
  if(!record.grounded){
    if(steps.includes('lower-car'))return {label:'Confirm car lowered',rotation:{...record,grounded:true}};
    return;
  }
  if(steps.includes('torque-nuts')&&!all(4))return wheels(4,'torqued');
  if(steps.includes('tpms')&&all(4)&&!record.tpms)return {
    label:session.vehicleId==='crv'?'Confirm TPMS calibration started':'Confirm TPWS initialization started',
    rotation:{...record,tpms:true},
  };
}

/**
 * Tap a wheel on the car to mark it (UI council, Theo 5): the wheel itself is the button, tap again to undo, and the step
 * bar keeps the only primary. Never blocks: the owner can go on with any number marked.
 */
function WheelTaps({vehicle,done,count,complete,onDo,onUndo,readOnly}:{vehicle:VehicleId;done:(c:Corner)=>boolean;
  /** "2 of 4 wheels off". */count:(n:number)=>string;complete:string;onDo:(c:Corner)=>void;onUndo:(c:Corner)=>void;readOnly:boolean}){
  const n=corners.filter(done).length;
  return <Stack gap={1}>
    <Typography component="h3" variant="subtitle1" fontWeight={800}>{n===4?complete:count(n)}</Typography>
    <WheelMap vehicle={vehicle} done={corners.filter(done)} onPick={readOnly?undefined:c=>done(c)?onUndo(c):onDo(c)}/>
  </Stack>;
}
function WheelSequence({vehicle,done,title,actionText,status,onDo,onUndo,readOnly,route,complete}:{
  vehicle:VehicleId;done:(c:Corner)=>boolean;title:(c:Corner)=>string;actionText:string;status:(c:Corner)=>string;
  /** The heading once every wheel is done ("All four wheels off"). */complete:string;
  onDo:(c:Corner)=>void;onUndo?:(c:Corner)=>void;readOnly:boolean;route?:Destination;
}){
  const [picked,setPicked]=useState<Corner>();
  const next=corners.find(c=>!done(c));
  const active=picked??next;
  return <Stack gap={1}>
    <Stack direction="row" justifyContent="space-between" alignItems="baseline" gap={1}>
      <Typography component="h3" variant="subtitle1" fontWeight={800}>{active?title(active):complete}</Typography>
      <Typography variant="body2" fontWeight={700} color="text.secondary">{corners.filter(done).length} of 4 wheels</Typography>
    </Stack>
    <WheelMap vehicle={vehicle} active={active} route={route} movement={route&&active?active:undefined}
      statuses={Object.fromEntries(corners.map(c=>[c,status(c)]))} onPick={readOnly?undefined:setPicked}/>
    {!readOnly&&active&&(done(active)
      ?onUndo&&<Button startIcon={<Replay/>} onClick={()=>onUndo(active)} sx={{alignSelf:'start',minHeight:48}}>Undo</Button>
      :<Button variant="contained" endIcon={<ArrowForward/>} sx={{minHeight:50}}
        aria-label={`${actionText}, ${cornerNames[route?.[active]??active].toLowerCase()}`}
        onClick={()=>{onDo(active);setPicked(undefined);}}>{actionText}</Button>)}
  </Stack>;
}

/** The wheel map and corner controls inside a guided rotation step. */
export function RotationStep({session,data,stepId,from:covers,edit,readOnly}:{session:Session;data:Overview;stepId:string;
  /** The researched sub-steps a combined screen covers (guide.from). */
  from?:string[];edit:(update:(work:Work)=>Work)=>void;readOnly:boolean}){
  const id=session.vehicleId;
  const record=session.work.rotation;
  const [active,setActive]=useState<Corner>(record?.focus??'LF');
  const plan=rotationPlanFor(session,data);
  const route=plan&&pattern(id,plan.setup);
  if(!rotationStepIds.has(stepId))return null;
  // Readings already taken in this session's tire inspection, shown where each tire is now.
  const reading=(corner:Corner)=>{
    const values=session.work.results[resultKey('tires',tireStep,cornerNames[corner])]?.readings??{};
    const depths=treadZones.map(zone=>values[zone]).filter((value):value is number=>value!==undefined);
    return [depths.length?`${Math.min(...depths)}/32 in`:'',values.psi!==undefined?`${values.psi} psi`:''].filter(Boolean).join(', ');
  };
  const inspected=session.tasks.some(task=>task.procedure.id==='tires');
  if(stepId==='measure-before'){
    if(!inspected)return null;
    const statuses=Object.fromEntries(corners.map(c=>[c,reading(c)]));
    return <Stack gap={.75}>
      <Typography variant="body2" fontWeight={700}>{corners.some(c=>statuses[c])?'Readings before rotation':'No tire readings recorded.'}</Typography>
      {corners.some(c=>statuses[c])&&<WheelMap vehicle={id} statuses={statuses}/>}
    </Stack>;
  }
  if(!route)return session.status==='draft'?<SetupHint vehicle={id} setting="direction"/>:null;
  if(stepId==='note-tires')return null;
  const from=origins(route);
  const at=(corner:Corner)=>record?.stages[from[corner]]??0;
  const setRecord=(update:(record:RotationRecord)=>RotationRecord)=>edit(work=>{
    const base=work.rotation??(plan?startRecord(plan):null);
    return base?{...work,rotation:update(base)}:work;
  });
  if(stepId==='plan-pattern')return <WheelMap vehicle={id} route={route}/>;
  const stage=(c:Corner)=>record?.stages[c]??0;
  if(stepId==='remove-wheels')return <WheelTaps vehicle={id} readOnly={readOnly} done={c=>stage(c)>=1}
    count={n=>`${n} of 4 wheels off`} complete="All four wheels off"
    onDo={c=>setRecord(r=>({...r,stages:{...r.stages,[c]:Math.max(r.stages[c],1)}}))}
    onUndo={c=>setRecord(r=>r.stages[c]===1&&!corners.some(t=>route[t]===c&&r.stages[t]>=3)?{...r,stages:{...r.stages,[c]:0}}:r)}/>;
  if(stepId==='mount-wheels'&&corners.some(c=>stage(c)<1))return <Typography>Confirm wheel removal before recording installation.</Typography>;
  if(stepId==='mount-wheels')return <WheelSequence vehicle={id} readOnly={readOnly} route={route} done={t=>stage(t)>=3}
    title={t=>`${cornerNames[t]} tire → ${cornerNames[route[t]].toLowerCase()}`} actionText="Mark as installed" complete="All four wheels on"
    status={t=>stage(t)>=3?'Moved':''}
    onDo={t=>setRecord(r=>({...r,stages:{...r.stages,[t]:Math.max(r.stages[t],3)}}))}
    onUndo={t=>setRecord(r=>r.stages[t]===3&&corners.every(c=>r.stages[c]<4)?{...r,grounded:false,tpms:false,stages:{...r.stages,[t]:1}}:r)}/>;
  if(stepId==='torque-nuts'){
    const ready=record?.grounded&&corners.every(c=>record.stages[c]>=3);
    if(!ready)return covers?.includes('lower-car')&&corners.every(c=>stage(c)>=3)?null:<Typography>Confirm installation and lowering before recording torque.</Typography>;
    // By physical corner: the tire now there is from[corner].
    const torque=(corner:Corner,on:boolean)=>edit(work=>{
      const value=work.rotation;
      if(!value)return work;
      const tire=from[corner];
      const next={...work,rotation:{...value,tpms:on?value.tpms:false,stages:{...value.stages,[tire]:on?4:3}}};
      // Un-torquing a wheel reopens a finished rotation until the step is saved again.
      return !on&&work.taskStates.rotate==='done'?withTaskState(session,next,'rotate','pending'):next;
    });
    return <WheelSequence vehicle={id} readOnly={readOnly} done={c=>at(c)===4}
      title={c=>cornerNames[c]} actionText="Confirm torque" status={c=>at(c)===4?'Torqued':''} complete="All four wheels torqued"
      onDo={c=>torque(c,true)} onUndo={c=>torque(c,false)}/>;
  }
  // set-pressure: an optional cold reading at each physical corner after the move.
  if(!record||corners.some(c=>stage(c)<3))return <Typography>Confirm wheel installation before recording pressures at the new positions.</Typography>;
  const inspection=session.work.inspectionSet;
  const setup=session.status==='draft'&&data.setup?.setId===plan.setup.setId?data.setup:plan.setup;
  const pressures=inspection?.setId===plan.setup.setId?inspection:applicablePressures(plan.setup);
  const saved=applicablePressures(setup);
  const target=active.endsWith('F')?pressures.frontPsi??saved.frontPsi:pressures.rearPsi??saved.rearPsi;
  const setPressure=(value:number|null)=>setRecord(current=>{
    const observations={...current.observations};
    const prior=observations[active];
    if(value===null||value<=0){
      if(prior&&(prior.tread!==null||prior.note))observations[active]={...prior,psi:null};else delete observations[active];
    }else observations[active]={tread:null,note:'',...prior,psi:Math.min(value,100)};
    return {...current,observations};
  });
  const psi=record.observations?.[active]?.psi??null;
  const statuses=Object.fromEntries(corners.map(c=>[c,record.observations?.[c]?.psi!=null?`${record.observations[c]!.psi} psi`:'']));
  return <Stack gap={1}>
    <WheelMap vehicle={id} active={active} statuses={statuses} onPick={corner=>{
      setActive(corner);
      if(!readOnly)setRecord(current=>({...current,focus:corner}));
    }}/>
    <Stack direction="row" gap={1.5} alignItems="center" flexWrap="wrap">
      <Box sx={{minWidth:150,flex:1}}><NumberField label={`${cornerNames[active]} cold pressure`} unit="psi" decimal max={100} disabled={readOnly} value={psi}
        set={setPressure}/></Box>
      {target!=null?<PressureTarget target={target} cold={psi} readOnly={readOnly} set={(_,value)=>setPressure(value)}/>:
        session.status==='draft'&&<MissingPressure vehicle={id} setup={setup}/>}
    </Stack>
  </Stack>;
}
