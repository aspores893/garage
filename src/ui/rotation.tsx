'use client';
import { useState } from 'react';
import { useMutation,useQuery } from '@tanstack/react-query';
import { Alert,Box,Button,Collapse,Divider,Link,Stack,Typography } from '@mui/material';
import { ArrowBack,ArrowForward,CheckCircleOutline,Replay } from '@mui/icons-material';
import { wheelGuide,supportBlock } from '../content/wheels';
import { cornerNames,corners,makePlan,pattern,type Corner } from '../domain/rotation';
import { wheelProgress,type Demo,type WheelAction } from '../domain/wheel-demo';
import type { Session,VehicleId } from '../domain/model';
import { request,type Overview } from './api';
import { Message, NumberField } from './common';
import { TireSetup } from './setup';
import { WheelMap } from './wheel-map';

const phases={
  remove:['Remove wheels','Choose the physical corner where the wheel came off.'],
  move:['Move wheels','Follow the highlighted route for the selected starting corner.'],
  install:['Install wheels','Choose the physical destination where the wheel was installed.'],
  ground:['Lowering','All four wheels are installed in this practice session.'],
  torque:['Final torque','Select the corner in front of you. Confirm all five wheel nuts in a star pattern.'],
  pressure:['Cold pressure','Enter a practice gauge reading for this physical corner.'],
  'tpms-start':['Start TPMS','All four cold pressure readings are recorded.'],
  'tpms-verify':['Verify TPMS','The system is learning. Record completion after the applicable check.'],
  complete:['Practice complete','All four corners, cold pressures and TPMS checks are recorded.'],
} as const;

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
  const [title,hint]=phases[phase];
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
  const actionText={remove:'Record removal',move:'Record move',install:'Record installation',ground:'Record vehicle grounded',
    torque:'Confirm torque',pressure:'Record pressure','tpms-start':`Record ${tpms} started`,'tpms-verify':'Confirm learning finished',complete:'Start another practice session'}[phase];
  return <Stack gap={1.6}>
    <Stack direction="row" alignItems="baseline" justifyContent="space-between" gap={1}>
      <Typography component="h2" variant="h5">{title}</Typography>
      {perCorner&&<Typography variant="body2" fontWeight={700} color="text.secondary">{corners.filter(done).length} of 4</Typography>}
    </Stack>
    {(perCorner||phase==='ground')&&<WheelMap vehicle={id} active={perCorner?active:undefined} statuses={statuses}
      onPick={perCorner?corner=>setSelection({revision:demo.revision,corner}):undefined} route={phase==='move'?route:undefined} movement={active}/>}
    <Box>
      {stepLabel&&<Typography component="h3" variant="subtitle1" fontWeight={800}>{stepLabel}</Typography>}
      {phase==='torque'&&<Typography color="primary.main" fontWeight={800}>{guide.torqueLbFt} lb-ft <Typography component="span" color="text.secondary">({guide.torque} N·m)</Typography></Typography>}
      <Typography variant="body2" color="text.secondary">{hint}</Typography>
    </Box>
    {phase==='pressure'&&<Stack gap={1}>
      <NumberField label="Practice cold pressure" unit="psi" decimal value={value} set={v=>setEntry({revision:demo.revision,corner:active,value:v})} max={100}/>
      <Typography variant="body2">Synthetic target for this axle {pressureTarget(active)} psi</Typography>
      {pressures[active]!==undefined&&pressures[active]!==pressureTarget(active)&&<Typography color="warning.main" variant="body2">Pressure differs from the practice target. Record the adjusted reading.</Typography>}
    </Stack>}
    {(phase==='tpms-start'||phase==='tpms-verify')&&<Stack gap={.75}>
      <Typography variant="body2">{guide.operations.tpms.manualSteps[phase==='tpms-start'?0:1]}</Typography>
      <Link href={guide.ownerManual.url} target="_blank" rel="noreferrer" sx={{alignSelf:'start'}}>Owner’s manual</Link>
    </Stack>}
    {phase==='complete'&&<Alert severity="success" icon={<CheckCircleOutline/>}>Practice saved in the demo.</Alert>}
    <Button variant="contained" endIcon={<ArrowForward/>} sx={{minHeight:50}} disabled={pending||perCorner&&done(active)||phase==='pressure'&&(!value||value>100)} onClick={action}>{actionText}</Button>
    {demo.actions.length>0&&phase!=='complete'&&<Button startIcon={<Replay/>} disabled={pending} onClick={()=>run({type:'undo'})} sx={{alignSelf:'start',minHeight:44}}>Undo last action</Button>}
  </Stack>;
}

function RotationDemo({vehicle,onLeave}:{vehicle:VehicleId;onLeave:()=>void}){
  const path=`vehicle/${vehicle}/wheel-demo`;
  const query=useQuery({queryKey:[path],queryFn:()=>request<Demo|null>(path)});
  const start=useMutation({mutationFn:()=>request<Demo>(path,'POST'),onSuccess:()=>query.refetch()});
  const save=useMutation({mutationFn:(action:WheelAction|{type:'restart'})=>request<Demo>(path,'PUT',{action,revision:query.data?.revision}),onSuccess:()=>query.refetch()});
  return <Stack gap={1.6}>
    <Button startIcon={<ArrowBack/>} onClick={onLeave} sx={{alignSelf:'start',minHeight:44}}>Back to rotation plan</Button>
    <Alert severity="warning">Synthetic demo. Practice on the screen only. The actual vehicles still require a verified support setup.</Alert>
    <Message error={query.error??start.error??save.error}/>
    {save.error&&<Button onClick={()=>{save.reset();void query.refetch();}}>Reload saved demo</Button>}
    {query.data?<DemoControls id={vehicle} demo={query.data} pending={save.isPending} run={save.mutate}/>:
      !query.isPending&&!query.error&&<Button variant="contained" onClick={()=>start.mutate()} disabled={start.isPending}>Start practice</Button>}
  </Stack>;
}

export function RotationWorkspace({session,data,refresh,defer}:{session:Session;data:Overview;refresh:()=>Promise<unknown>;defer:()=>void}){
  const id=session.vehicleId;
  const history=session.work.rotation;
  const [demo,setDemo]=useState(false),[showSetup,setShowSetup]=useState(false);
  const guide=wheelGuide(id);
  const plan=history?.plan??(data.setup?makePlan(id,data.setup,data.sessions):null);
  const route=plan&&pattern(id,plan.setup);
  const finished=session.status==='finished';
  const tools=['Floor jack','Jack stands','Wheel chocks','Torque wrench','Wheel nut socket','Tire pressure gauge'] as const;
  const missing=tools.filter(tool=>!data.equipment.some(item=>item.name===tool));
  return <Box sx={{maxWidth:640,mx:'auto',width:'100%',p:{xs:1.5,sm:3},borderRadius:3,bgcolor:'background.paper',border:1,borderColor:'divider'}}>
    {demo?<RotationDemo vehicle={id} onLeave={()=>setDemo(false)}/>:<Stack gap={1.65}>
      <Typography component="h1" variant="h4" sx={{fontSize:{xs:'1.65rem',sm:'2rem'}}}>Rotate tires</Typography>
      {finished&&history?<Typography variant="body2">Recorded wheel positions from the original service record.</Typography>:
        <Alert severity="warning"><Typography fontWeight={800}>Professional service for now</Typography>{supportBlock[id]} Use a tire shop while support is unverified.</Alert>}
      <WheelMap vehicle={id} route={route}/>
      {finished&&route&&history?<Stack gap={.5}>{corners.map(c=><Typography variant="body2" key={c}>{cornerNames[c]} → {cornerNames[route[c]].toLowerCase()} / {['On vehicle','Removed','Moved','Installed','Torqued'][history.stages[c]]}</Typography>)}</Stack>:
        <>
          <Box>
            <Typography variant="subtitle1" fontWeight={800}>Rotation pattern</Typography>
            <Typography variant="body2" color="text.secondary">{route?(id==='crv'&&plan?.setup.direction==='unmarked'?
              'Front tires move straight back. Rear tires cross to the front.':'Swap front and rear tires on the same side.'):'Check the fitted sizes, wheel compatibility and direction arrows to see the pattern for this set.'}</Typography>
            <Button onClick={()=>setShowSetup(!showSetup)} aria-expanded={showSetup} sx={{minHeight:44}}>{showSetup?'Hide tire setup':route?'View saved tire setup':'Check tire setup'}</Button>
            <Collapse in={showSetup} unmountOnExit><TireSetup compact id={id} data={data} refresh={refresh}/></Collapse>
          </Box>
          <Divider/>
          {route&&<Typography variant="body2"><strong>Original wheel nut torque</strong> {guide.torqueLbFt} lb-ft ({guide.torque} N·m)</Typography>}
          {data.equipment.length>0&&<Typography variant="body2" color="text.secondary">
            {missing.length>0?`Missing from your equipment list: ${missing.join(', ').toLowerCase()}.`:'Basic wheel tools are listed. A technician still needs to verify the support setup.'}
          </Typography>}
          <Link href={guide.ownerManual.url} target="_blank" rel="noreferrer" variant="body2" sx={{alignSelf:'start'}}>Owner’s manual</Link>
          {data.wheelDemo&&<Button variant="outlined" onClick={()=>setDemo(true)} sx={{minHeight:48}}>Open rotation practice</Button>}
          {!finished&&<Button onClick={defer} sx={{minHeight:44,alignSelf:'center'}}>Defer rotation</Button>}
        </>}
    </Stack>}
  </Box>;
}
