'use client';
// Tire wear on Home and in History (owner, 2026-12-24: "id like a number but labelled predicted"): the miles left on the tire that wears
// out first, its readings drawn down to the wear limit, the same number at every wheel, and when the tires went on. Filled
// dots are measured, open ones predicted.
import {useEffect,useRef,useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import {ChevronRight} from '@mui/icons-material';
import {Box,Button,ButtonBase,Stack,Typography} from '@mui/material';
import {wheelGuide} from '../content/wheels';
import {blankSetup,cornerNames,corners,newTireSet,type Corner} from '../domain/rotation';
import {dateAt,drivingRate,newTire,tireWear,wearMiles,type Driving,type WearEstimate} from '../domain/tire-wear';
import {localDate} from '../domain/model';
import {request,type Overview} from './api';
import {DateBox,Message,ReadingField,Segmented} from './common';
import {Group} from './group';
import {miles,shortDate} from './needs';
import {Sheet,SheetActions} from './sheet';
import {remember} from './storage';
import {CornerStrip,type CornerTone} from './wheel-map';

const limitOf=(data:Overview)=>wheelGuide(data.vehicle.id).treadLimit;
/** Every mileage with a date this car has; both cars are 2021 models, for one whose first day in service isn't saved. */
const drivingOf=({vehicle,sessions,entries,readings,imports}:Overview)=>drivingRate([
  ...vehicle.odometer!==null&&vehicle.asOf?[{date:vehicle.asOf,miles:vehicle.odometer}]:[],
  ...sessions.flatMap(row=>row.status==='finished'&&row.work.odometer!==null?[{date:row.work.date,miles:row.work.odometer}]:[]),
  ...entries.flatMap(row=>row.kind==='odometer'&&row.odometer!==null?[{date:row.date,miles:row.odometer}]:[]),
  ...readings.map(row=>({date:row.observedOn,miles:row.miles})),
  ...imports.flatMap(row=>row.miles!==null?[{date:row.eventDate,miles:row.miles}]:[]),
],vehicle.inService??'2021-01-01');
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const monthOf=(date:string,short=false)=>{const name=months[Number(date.slice(5,7))-1];return `${short?name.slice(0,3):name} ${date.slice(0,4)}`;};
const depthText=(value:number)=>`${Number(value.toFixed(1))}/32 in`;
const worn=(wear:WearEstimate,limit:number)=>wear.readings.length>0&&wear.readings.at(-1)!.depth<=limit;
function source({readings,installedMiles}:WearEstimate){
  const count=readings.length;
  if(!count)return 'typical wear';
  return `${count} ${count===1?'reading':'readings'}${installedMiles!==null?' and the installation mileage':count<3?' and typical wear':''}`;
}

/** open: the Home version, the number and its chart as one button to the History card, which also has every wheel. */
export function TireWear({data,refresh,focus,open}:{data:Overview;refresh:()=>Promise<unknown>;/** Opened from Home. */focus?:boolean;open?:()=>void}){
  const [picked,setPicked]=useState<Corner|null>(null);
  const [editing,setEditing]=useState(false);
  const card=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!focus)return;
    const frame=requestAnimationFrame(()=>card.current?.scrollIntoView({block:'start'}));
    return ()=>cancelAnimationFrame(frame);
  },[focus]);
  const {setup}=data,limit=limitOf(data),driving=drivingOf(data);
  const wear=tireWear(data.vehicle.id,data.sessions,setup,data.entries,data.vehicle.odometer,limit,driving);
  // Four tires with only an installation date share one number, so no wheel is singled out.
  const alike=!!wear&&corners.every(at=>wear.tires[at]&&!wear.tires[at].readings.length&&wear.tires[at].left===wear.first.left);
  const corner=alike?null:picked&&wear?.tires[picked]?picked:wear?.first.corner??null;
  const shown=wear&&(corner?wear.tires[corner]!:wear.first);
  const last=shown?.readings.at(-1),done=!!shown&&worn(shown,limit),left=shown?wearMiles(shown.left):0;
  const date=wear&&shown&&!done&&left>0&&driving?dateAt(driving,wear.odometer+shown.left):null,ahead=date&&date>localDate()?date:null;
  const states=Object.fromEntries(corners.map(at=>{const tire=wear?.tires[at],out=!!tire&&worn(tire,limit);
    return [at,tire&&{text:out?'Worn out':miles(wearMiles(tire.left)),tone:(out?'error':'muted') as CornerTone}];}));
  const on=wear?.installed&&Math.max(0,wear.odometer-wear.installed.miles),fitted=[setup?.installedMiles!=null&&miles(setup.installedMiles),setup?.installedDate&&shortDate(setup.installedDate)].filter(Boolean).join(', ');
  const summary=wear&&shown&&<>
    <Box>
      <Typography sx={{fontSize:14,color:'text.secondary'}}>{[corner&&`${cornerNames[corner]} tire`,last?`${depthText(last.depth)} at ${miles(last.miles)}`:`${corner?'about':'About'} ${Math.round(shown.depth)}/32 in now`].filter(Boolean).join(', ')}</Typography>
      <Typography sx={{fontSize:28,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.2,mt:.25}}>{done?'Replace the tire':left>0&&(ahead||!date)?`${miles(left)} left`:'Measure the tread'}</Typography>
      {ahead&&<Typography sx={{fontSize:17,fontWeight:650,lineHeight:1.3,mt:.25}}>New tires in {monthOf(ahead)}</Typography>}
      {!done&&<Typography sx={{fontSize:14,color:'text.secondary',mt:.5}}>Predicted from {source(shown)}</Typography>}
    </Box>
    {!done&&<WearChart wear={shown} odometer={wear.odometer} limit={limit} date={ahead} estimated={!!wear.installed?.estimated}/>}
  </>;
  const grid={p:2,display:'grid',gap:2,gridTemplateColumns:{xs:'minmax(0,1fr)',md:'minmax(0,1fr) minmax(0,1.1fr)'},alignItems:'center'} as const;
  return <Box ref={card} sx={{scrollMarginTop:72}}><Group title="Tire wear">
    {wear&&(open?<ButtonBase onClick={open} sx={{...grid,width:'100%',textAlign:'left'}}>{summary}</ButtonBase>:<Box sx={grid}>
      {summary}
      {!alike&&corners.some(at=>wear.tires[at])&&<Box sx={{gridColumn:'1 / -1'}}>
        <CornerStrip vehicle={data.vehicle.id} active={corner??undefined} current={corner?states[corner]?.text:undefined} onPick={setPicked} states={states} disabledCorners={corners.filter(at=>!wear.tires[at])}/>
      </Box>}
    </Box>)}
    <ButtonBase onClick={()=>setEditing(true)} sx={{width:'100%',minHeight:60,px:2,py:1,gap:1,justifyContent:'flex-start',textAlign:'left',...wear&&{borderTop:1,borderColor:'divider'}}}>
      <Box sx={{flex:1,minWidth:0}}><Typography sx={{fontWeight:600,lineHeight:1.3}}>
        {on!=null&&wear?.installed?`${wear.installed.estimated?`About ${miles(wearMiles(on))}`:miles(on)} on these tires`:fitted?'Tires installed':'When were the tires installed?'}</Typography>
        {fitted&&<Typography sx={{fontSize:14,color:'text.secondary'}}>{on!=null?`Installed ${setup?.installedMiles!=null?'at ':''}${fitted}`:fitted}</Typography>}</Box>
      <ChevronRight sx={{color:'text.secondary',mr:-.75}}/>
    </ButtonBase>
  </Group>
  <Sheet name="tires-installed" open={editing} close={()=>setEditing(false)} title="Tires installed">
    <InstalledForm data={data} driving={driving} refresh={refresh} close={()=>setEditing(false)}/>
  </Sheet></Box>;
}

/** When the tires on the car went on, or a new set: its wear starts over and the old readings stay with the old tires. */
function InstalledForm({data,driving,refresh,close}:{data:Overview;driving:Driving|null;refresh:()=>Promise<unknown>;close:()=>void}){
  const {setup,vehicle:{id,odometer}}=data;
  const [set,setSet]=useState<'current'|'new'>('current');
  const [current,setCurrent]=useState({miles:setup?.installedMiles??null,date:setup?.installedDate??''});
  const [fresh,setFresh]=useState<{miles:number|null;date:string}>({miles:odometer,date:localDate()});
  const [form,change]=set==='new'?[fresh,setFresh] as const:[current,setCurrent] as const;
  const save=useMutation({mutationFn:()=>{
    const base=setup??blankSetup();
    return request<{revision:number}>(`vehicle/${id}/setup`,'PUT',{revision:data.setupRevision,
      data:{...set==='new'?newTireSet(base):base,installedMiles:form.miles,installedDate:form.date}});
  },onSuccess:async saved=>{remember(`garage.setup.${id}`,String(saved.revision));await refresh();close();}});
  const ready=form.miles!==null||!!form.date&&!!driving;
  return <Stack gap={2} component="form" onSubmit={event=>{event.preventDefault();if(ready)save.mutate();}}>
    <Message error={save.error}/>
    <Segmented label="Tires" value={set} options={[{value:'current',label:'Tires on the car'},{value:'new',label:'New tires'}]} set={value=>{if(value){setSet(value);save.reset();}}}/>
    <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1.25}}>
      <Box sx={{gridColumn:'1 / -1'}}><DateBox label="Installed" value={form.date} display={form.date?shortDate(form.date):'Date'} max={localDate()} set={date=>change({...form,date})}/></Box>
      <Box sx={set==='new'||odometer===null?{gridColumn:'1 / -1'}:undefined}><ReadingField key={set} label="Odometer that day" unit="mi" decimal={false} grouped value={form.miles} set={value=>change({...form,miles:value})}/></Box>
      {/* The same fact the other way round: typing one fills the other. */}
      {set==='current'&&odometer!==null&&<ReadingField label="Miles on these tires" unit="mi" decimal={false} grouped max={odometer}
        value={form.miles===null||form.miles>odometer?null:odometer-form.miles} set={value=>change({...form,miles:value===null?null:odometer-value})}/>}
    </Box>
    {set==='new'&&<Typography variant="body2">The wear prediction will start over for the new tires. Past tread readings will stay in History.</Typography>}
    <SheetActions><Button onClick={close}>Cancel</Button><Button type="submit" variant="contained" disabled={!ready||save.isPending}>{set==='new'?'Save new tires':'Save'}</Button></SheetActions>
  </Stack>;
}

/** Tread depth against mileage: the readings, then the prediction dotted down to where the red (worn out) begins. */
function WearChart({wear,odometer,limit,date,estimated}:{wear:WearEstimate;odometer:number;limit:number;/** The installation mileage was worked out from its date. */estimated:boolean;/** The day it reaches the red. */date:string|null}){
  const W=340,H=158,top=20,bottom=132,from=6,to=334;
  const {readings}=wear,fitted=wear.installedMiles===null?null:{miles:wear.installedMiles,depth:newTire.depth};
  const last=readings.at(-1)??fitted!,first=fitted??readings[0];
  const end=Math.max(odometer+wear.left,last.miles+500);
  const start=first.miles<last.miles?first.miles:last.miles-(end-last.miles)*.08;
  const deepest=Math.max(limit+1,...readings.map(row=>row.depth),fitted?.depth??0);
  const x=(value:number)=>from+(to-from)*(value-start)/Math.max(1,end-start),y=(value:number)=>bottom-(bottom-top)*value/deepest;
  const text={fontSize:12.5,fill:'var(--mui-palette-text-secondary)',fontFamily:'inherit'} as const;
  const predicted=[...fitted?[[x(fitted.miles),y(fitted.depth)]]:[],[x(end),y(limit)]];
  const summary=[...fitted?[`installed at ${miles(fitted.miles)}`]:[],...readings.map(row=>`${depthText(row.depth)} at ${miles(row.miles)}`),`${limit}/32 in predicted at ${miles(wearMiles(end))}${date?`, ${monthOf(date)}`:''}`].join(', ');
  return <Box component="svg" role="img" aria-label={`Tread depth: ${summary}`} viewBox={`0 0 ${W} ${H}`} sx={{display:'block',width:'100%',maxWidth:420,justifySelf:'center',overflow:'visible'}}>
    <rect x={0} y={y(limit)} width={W} height={bottom-y(limit)} rx={4} fill="var(--mui-palette-error-main)" opacity={.16}/>
    <line x1={0} x2={W} y1={y(limit)} y2={y(limit)} stroke="var(--mui-palette-error-main)" strokeWidth={1.5}/>
    <text x={from} y={(y(limit)+bottom)/2+4.5} style={text}>Replace at {limit}/32 in</text>
    <g fill="none" stroke="var(--mui-palette-primary-main)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {readings.length>1&&<polyline points={readings.map(row=>`${x(row.miles)},${y(row.depth)}`).join(' ')}/>}
      {fitted&&readings.length>0&&<line x1={x(fitted.miles)} y1={y(fitted.depth)} x2={x(readings[0].miles)} y2={y(readings[0].depth)} strokeDasharray="2 6"/>}
      <line x1={x(last.miles)} y1={y(last.depth)} x2={x(end)} y2={y(limit)} strokeDasharray="2 6"/>
    </g>
    {readings.map(row=><circle key={row.miles} cx={x(row.miles)} cy={y(row.depth)} r={5} fill="var(--mui-palette-primary-main)" stroke="var(--mui-palette-background-paper)" strokeWidth={2}><title>{`${depthText(row.depth)} at ${miles(row.miles)}`}</title></circle>)}
    {predicted.map(([cx,cy],i)=><circle key={i} cx={cx} cy={cy} r={5} fill="var(--mui-palette-background-paper)" stroke="var(--mui-palette-primary-main)" strokeWidth={2}/>)}
    {readings.length>0&&<text x={Math.min(Math.max(x(last.miles),from),to-60)+8} y={y(last.depth)-8} style={{...text,fill:'var(--mui-palette-text-primary)',fontWeight:650}}>{depthText(last.depth)}</text>}
    <text x={from} y={H-8} style={text}>{miles(fitted&&estimated?wearMiles(first.miles):first.miles)}</text>
    <text x={to} y={H-8} textAnchor="end" style={text}>{miles(wearMiles(end))}</text>
    {date&&<text x={to-12} y={(y(limit)+bottom)/2+4.5} textAnchor="end" style={{...text,fill:'var(--mui-palette-text-primary)',fontWeight:650}}>{monthOf(date,true)}</text>}
  </Box>;
}
