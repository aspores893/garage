'use client';
import {useRef,useState} from 'react';
import {useMutation,useQuery} from '@tanstack/react-query';
import {ArrowForward,BuildOutlined,ChecklistOutlined,ChevronRight,DirectionsCarFilledOutlined,History,Inventory2Outlined,LocalGasStationOutlined,SpeedOutlined} from '@mui/icons-material';
import {Box,Button,Divider,Stack,Typography} from '@mui/material';
import {profiles,localDate,work,type Session,type VehicleId} from '../domain/model';
import {resumeStep} from '../domain/walkthrough';
import {tireStep} from '../domain/tire-inspection';
import {planToyota,planHonda} from '../domain/schedule';
import {request,type Overview,formatMiles} from './api';
import {NumberField,Message} from './common';

export type Screen='Garage'|'Service'|'History'|'Library'|'Inventory'|'Settings';
export type Intent='schedule'|'milestone'|'oil'|'rotate'|'wheel-area'|'inspection'|'issues'|'specifications'|'shopping'|'past';
type VehicleSummary={id:VehicleId;miles:number|null;drafts:number;findings:number;due:number;historyNeeded:number};
function vehicleStatus(summary?:VehicleSummary){
  if(!summary)return null;
  if(summary.drafts)return 'Service in progress';
  if(summary.findings)return summary.findings+(summary.findings===1?' open finding':' open findings');
  if(summary.due)return summary.due+(summary.due===1?' service item due':' service items due');
  if(summary.historyNeeded)return summary.historyNeeded+(summary.historyNeeded===1?' item to verify':' items to verify');
  return null;
}
export function Dashboard({data,go,open,pick,refresh}:{data:Overview;go:(screen:Screen,intent?:Intent)=>void;open:(session:Session)=>void;pick:(id:VehicleId)=>void;refresh:()=>Promise<unknown>}){
  const {vehicle,sessions,entries}=data, id=vehicle.id,car=profiles[id];
  const fleet=useQuery({queryKey:['fleet'],queryFn:()=>request<VehicleSummary[]>('vehicle/'+id+'/fleet'),staleTime:0});
  const [editing,setEditing]=useState(false);
  const [miles,setMiles]=useState(vehicle.odometer);
  const save=useMutation({mutationFn:()=>request('vehicle/'+id,'PUT',{...vehicle,odometer:miles,asOf:localDate()}),onSuccess:async()=>{await refresh();await fleet.refetch();setEditing(false);}});
  const draft=sessions.find(s=>s.status==='draft'),step=draft&&resumeStep(draft);
  const tireDraft=sessions.find(row=>row.status==='draft'&&row.tasks.length===1&&row.tasks[0].procedure.steps.some(step=>step.id===tireStep));
  const tireRequestId=useRef<string>(undefined);
  const startTires=useMutation({mutationFn:()=>{
    tireRequestId.current??=crypto.randomUUID();
    return request<Session>(`vehicle/${id}/sessions`,'POST',{
      id:tireRequestId.current,historical:false,work:work.parse({date:localDate(),odometer:vehicle.odometer,performedBy:'DIY'}),
      tasks:[{id:'tires',reason:'Owner-selected grounded tire inspection',milestone:null}],
    });
  },onSuccess:()=>{void refresh();}});
  const recent=sessions.find(s=>s.status==='finished');
  const plan=id==='camry'?planToyota(vehicle,sessions,localDate()):planHonda(vehicle,sessions,localDate());
  const due=plan.filter(t=>['Overdue','Due'].includes(t.status)),upcoming=plan.filter(t=>t.status==='Upcoming').sort((a,b)=>(a.milestone??Infinity)-(b.milestone??Infinity));
  const issues=entries.filter(e=>e.kind==='issue'&&e.state!=='Resolved');
  const firstUse=!sessions.some(row=>row.status==='finished');
  const milestone=Math.max(5000,Math.floor((vehicle.odometer??car.approximate)/5000)*5000);
  const milestoneLabel=milestone.toLocaleString('en-US')+' mi service';
  const unknown=plan.some(t=>t.status==='History needed')||!recent;
  const action=draft?'Resume session':issues.length?'Review finding':due.length?'Review due service':id==='crv'?'Enter Minder code':firstUse?'Start inspection':'View service plan';
  const title=draft?step?.procedure.title??'Service in progress':issues[0]?.title??(due.length?due[0].procedure.title:id==='crv'?'Maintenance Minder':firstUse?'First inspection':milestoneLabel);
  const detail=draft?(step?.step.id==='rotation-map'?undefined:step?.position==='Vehicle'?step.step.label:step?.position):issues.length?issues[0].position:due.length?due[0].reason:id==='crv'?'Look for the wrench and service code on the instrument panel.':!firstUse&&vehicle.odometer===null?'Based on estimated mileage.':undefined;
  const primary=()=>draft?open(draft):issues.length?go('History','issues'):due.length?go('Service','schedule'):id==='crv'?go('Service','schedule'):firstUse?go('Service','inspection'):go('Service','milestone');
  const quick=[{name:'Oil change',icon:LocalGasStationOutlined,run:()=>go('Service','oil')},{name:'Inspect vehicle',icon:ChecklistOutlined,run:()=>go('Service','inspection'),hidden:action==='Start inspection'},
    {name:'Fluid specifications',icon:BuildOutlined,run:()=>go('Library','specifications')},{name:'Shopping list',icon:Inventory2Outlined,run:()=>go('Inventory','shopping')},
    {name:tireDraft?'Resume tire inspection':'Inspect tires',icon:ChecklistOutlined,disabled:startTires.isPending,hidden:!!tireDraft&&tireDraft.id===draft?.id,run:()=>tireDraft?open(tireDraft):startTires.mutate(undefined,{onSuccess:open})},
    {name:'Inspect wheel area',icon:ChecklistOutlined,run:()=>go('Service','wheel-area')},
    {name:'Rotate tires',icon:DirectionsCarFilledOutlined,run:()=>go('Service','rotate')}];
  return <Box className="vehicle-home">
    <Typography component="h1" variant="h5" mb={1.5}>Garage</Typography>
    <Box className="fleet" role="group" aria-label="Choose a vehicle">{(Object.keys(profiles) as VehicleId[]).map(vid=>{
      const summary=fleet.data?.find(row=>row.id===vid);
      const otherStatus=vehicleStatus(summary);
      return <Button key={vid} aria-pressed={id===vid} onClick={()=>pick(vid)} variant="outlined" sx={{display:'block',textAlign:'left',px:1.5,py:1,color:'text.primary',borderColor:id===vid?'primary.main':'divider',bgcolor:id===vid?'action.selected':'background.paper'}}>
        <Stack direction="row" gap={.7} alignItems="center"><DirectionsCarFilledOutlined fontSize="small"/>{vid==='camry'?'Camry Hybrid LE':'CR-V AWD'}</Stack>
        <Typography display="block" variant="caption" color="text.secondary">{id!==vid&&otherStatus?otherStatus:vid==='camry'?'2021 Toyota':'2021 Honda'}</Typography>
      </Button>;
    })}</Box>
    <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} my={1}>
      <Typography color="text.secondary" variant="body2">{due.length?due.length+(due.length===1?' service item due':' service items due'):unknown?'Service history incomplete':'No service due'}</Typography>
      <Button size="small" startIcon={<SpeedOutlined/>} onClick={()=>{setMiles(vehicle.odometer);setEditing(!editing);}}>{vehicle.odometer===null?'Confirm mileage':formatMiles(vehicle.odometer)}</Button>
    </Stack>
    {editing&&<Stack direction="row" gap={1} alignItems="center" mb={2}><NumberField label="Current odometer" unit="mi" value={miles} set={setMiles}/><Button disabled={miles===null||save.isPending} onClick={()=>save.mutate()}>Save mileage</Button><Message error={save.error}/></Stack>}
    <Box className="work-next">{!draft&&(issues.length>0||due.length>0)&&<Typography variant="overline">{issues.length?'Needs attention':'Due now'}</Typography>}
      <Typography variant="h5" component="h2">{title}</Typography>
      {detail&&<Typography variant="body2">{detail}</Typography>}
      <Button variant="contained" endIcon={<ArrowForward/>} onClick={primary}>{action}</Button>
    </Box>
    <Stack className="status-line" direction="row" justifyContent="flex-end"><Button aria-label="Open findings" onClick={()=>go('History','issues')}>{issues.length===0?'No open findings':issues.length+(issues.length===1?' open finding':' open findings')} <ChevronRight fontSize="small"/></Button></Stack>
    <div className="home-columns"><Box><Typography variant="h6" component="h3">Quick actions</Typography><Box className="quick-actions">{quick.filter(item=>!item.hidden).map(({name,icon:Icon,run,disabled})=><Button key={name} onClick={run} disabled={disabled} variant="outlined" startIcon={<Icon/>}>{name}</Button>)}</Box><Message error={startTires.error}/></Box>
    <Box><Typography variant="h6" component="h3">Service timeline</Typography>
    <Button className="timeline-row" startIcon={<History/>} onClick={()=>recent?open(recent):go('History','past')}><span><strong>{recent?recent.tasks[0]?.procedure.title:'Log past work'}</strong>{recent&&<small>{recent.work.date+' / '+formatMiles(recent.work.odometer)}</small>}</span><ChevronRight/></Button><Divider/>
    <Button className="timeline-row" startIcon={<ChecklistOutlined/>} onClick={()=>go('Service','schedule')}><span><strong>{upcoming[0]?.milestone?'Due at '+formatMiles(upcoming[0].milestone):'Maintenance schedule'}</strong><small>{upcoming[0]?.procedure.title??''}</small></span><ChevronRight/></Button></Box></div>
  </Box>;
}
