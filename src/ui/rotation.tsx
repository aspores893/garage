'use client';
import {useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import {Accordion,AccordionSummary,AccordionDetails,Alert,Box,Button,Paper,Stack,TextField,Typography} from '@mui/material';
import ExpandMore from '@mui/icons-material/ExpandMore';
import {cornerNames,corners,emptyStages,makePlan,pattern,rotationError,rotationReady,type Corner,type RotationRecord} from '../domain/rotation';
import {entry,type Photo,type Session} from '../domain/model';
import {manuals} from '../content/field-guide';
import {sources} from '../content/sources';
import {type Overview,request} from './api';
import {GarageEquipment,TireSetup} from './setup';
import {PhotoPanel} from './photos';
import {Message,NumberField} from './common';

const wheelStates=['On car','Removed','Moved','Installed','Torqued'];
const points:Record<Corner,[number,number]>={LF:[45,54],RF:[255,54],LR:[45,199],RR:[255,199]};
function WheelDiagram({id,route,record,active,select}:{id:Session['vehicleId'];route:Record<Corner,Corner>;record?:RotationRecord;active:Corner;select:(c:Corner)=>void}){
  return <Box sx={{position:'relative',width:'100%',maxWidth:{xs:310,sm:340},mx:'auto',color:'primary.main'}} aria-label="Rotation map, front at top">
    <svg viewBox="0 0 300 250" aria-hidden="true" style={{width:'100%',display:'block'}}>
      <defs><marker id="selected-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="currentColor"/></marker></defs>
      <path d={id==='camry'?'M118 16Q150 4 182 16Q197 24 198 56L201 180Q201 228 182 237Q150 246 118 237Q99 228 99 180L102 56Q103 24 118 16Z':'M115 14Q150 7 185 14Q200 16 201 45L202 216Q201 236 185 239H115Q99 235 98 216L99 45Q100 16 115 14Z'} fill="currentColor" fillOpacity=".10" stroke="currentColor" strokeOpacity=".5" strokeWidth="2"/>
      <path d="M110 71Q150 51 190 71L181 93Q150 83 119 93ZM119 166Q150 175 181 166L189 190Q150 203 111 190Z" fill="currentColor" fillOpacity=".24"/>
      <path d="M113 91L113 164M187 91L187 164" stroke="currentColor" strokeOpacity=".35" strokeWidth="2"/>
      <text x="150" y="35" style={{fill:'currentColor',font:'bold 9px system-ui',letterSpacing:2}} textAnchor="middle">FRONT</text>
      {corners.map(c=>{const [x,y]=points[c], [dx,dy]=points[route[c]],v=y<dy?1:-1;
        return <path key={c} d={`M ${x+(v===1?-7:7)} ${y+24*v} L ${dx+(v===1?-7:7)} ${dy-24*v}`} stroke="currentColor" fill="none" strokeWidth={c===active?4:1.5} strokeDasharray={c===active?undefined:'4 4'} opacity={c===active?1:.38} markerEnd="url(#selected-arrow)"/>;})}
    </svg>
    {corners.map(c=>{
      const stage=record?.stages[c]??0;
      return <Button key={c} aria-label={`Select ${cornerNames[c].toLowerCase()} tire`} aria-describedby={`wheel-state-${c}`} aria-pressed={c===active}
        onClick={()=>select(c)} variant={c===active?'contained':'outlined'} color={stage===4?'success':'primary'}
        sx={{position:'absolute',left:points[c][0]/3+'%',top:points[c][1]/2.5+'%',transform:'translate(-50%,-50%)',minWidth:68,minHeight:48,px:1,py:.45,flexDirection:'column',lineHeight:1.15,whiteSpace:'nowrap',bgcolor:c===active?undefined:'background.paper',fontWeight:850}}>
        <span>{c}{stage===4?' ✓':''}</span>
        <Typography component="span" id={`wheel-state-${c}`} sx={{fontSize:11,fontWeight:550}}>{wheelStates[stage]}</Typography>
      </Button>;
    })}
  </Box>;
}
type Props={session:Session;data:Overview;photos:Photo[];refresh:()=>Promise<unknown>;flush:()=>Promise<boolean>;update:(r:RotationRecord)=>void;readOnly:boolean;inspect:(id:string)=>void;finish:(record:RotationRecord)=>void};
export function RotationWorkspace({session,data,photos,refresh,flush,update,readOnly,inspect,finish}:Props){
  const id=session.vehicleId,record=session.work.rotation;
  const [previewCorner,select]=useState<Corner>(record?.focus??'LF');
  const selected=readOnly?previewCorner:record?.focus??previewCorner;
  const plan=record?.plan??(!readOnly&&data.setup?makePlan(id,data.setup,data.sessions):null);
  const route=plan&&pattern(id,plan.setup);
  const torque=id==='camry'?76:80;
  const change=(next:RotationRecord)=>{if(!readOnly&&!rotationError(next))update(next);};
  const dest=route?.[selected],stage=record?.stages[selected]??0;
  const obs=record?.observations?.[selected]??{psi:null,tread:null,note:''};
  const setObservation=(patch:Partial<typeof obs>)=>{if(record)change({...record,observations:{...record.observations,[selected]:{...obs,...patch}}});};
  const setStage=(value:number)=>{if(record)change({...record,focus:selected,stages:{...record.stages,[selected]:value}});};
  const allInstalled=record&&corners.every(c=>record.stages[c]>=3),allTorqued=record&&corners.every(c=>record.stages[c]===4);
  const taskState=(key:string)=>session.work.taskStates[key];
  const finding=useMutation({mutationFn:async()=>{
    if(!await flush())throw new Error('Save the rotation first.');
    return request(`vehicle/${id}/entries`,'PUT',entry.parse({id:crypto.randomUUID(),vehicleId:id,kind:'issue',title:'Tire rotation finding',date:session.work.date,odometer:session.work.odometer,notes:obs.note,state:'Open',component:'rotate',position:cornerNames[selected],sku:'',quantity:null,unit:'',cents:null,vendor:'',link:'',revision:0,linkedSessionId:session.id}));
  },onSuccess:refresh});
  const blockedDestination=!!record&&stage===2&&dest!==undefined&&record.stages[dest]===0;
  const waitingForWheels=!!record&&stage===3&&!record.grounded&&!allInstalled;
  const nextWheel=blockedDestination?dest:record&&corners.find(c=>record.stages[c]<(record.grounded?4:3));
  const nearby=session.tasks.filter(({procedure})=>['brakes','brake-visual','suspension'].includes(procedure.id)&&taskState(procedure.id)!=='done');
  const focusWheel=(c:Corner)=>{select(c);if(record&&!readOnly)change({...record,focus:c});};
  const inFinalChecks=!!allTorqued&&!record?.tpms;
  const manualPage=manuals[id]+'#page='+(id==='camry'?455:605);
  const tpmsPage=manuals[id]+'#page='+(id==='camry'?457:531);
  const needSupport=!record&&!readOnly;
  const earlyPosition=plan?.tires[selected].split('/').at(-1) as Corner|undefined;
  return <Paper variant="outlined" sx={{p:{xs:1.75,sm:2.5}}}><Stack gap={1.4}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{position:'sticky',top:{xs:64,sm:72},zIndex:3,bgcolor:'background.paper',py:.8}}>
      <Typography variant="h5" component="h1">Tire rotation</Typography>
      <Box textAlign="right"><Typography variant="caption" color="text.secondary" display="block">Factory wheel nut torque</Typography><Typography fontWeight={800}>{torque} lb-ft</Typography></Box>
    </Stack>
    {readOnly&&!record&&<Typography>No wheel positions on file for this rotation.</Typography>}
    {!route&&!readOnly&&<>
      <Alert severity="info">{data.setup?.fit==='other'||data.setup&&data.setup.frontSize&&data.setup.rearSize&&data.setup.frontSize.toUpperCase().trim()!==data.setup.rearSize.toUpperCase().trim()
        ?'Different axle sizes or aftermarket wheels need a rotation pattern from the wheel or tire manufacturer.'
        :'Use the original-wheel pattern only when the front and rear wheels are interchangeable.'}</Alert>
      <TireSetup compact id={id} data={data} refresh={refresh}/>
    </>}
    {route&&plan&&<>
      <WheelDiagram id={id} route={route} record={record} active={selected} select={focusWheel}/>
      {needSupport&&<>
        <Typography variant="body2">Use a hard, level surface. Support the vehicle at the factory points with four rated stands. A sloped driveway or an emergency jack alone is unsafe.</Typography>
        <Button sx={{alignSelf:'start'}} href={id==='camry'?sources.L.url:sources.HT.url} target="_blank" rel="noreferrer">Factory lift and support points</Button>
        {rotationReady(data.equipment)?<Button variant="contained" onClick={()=>change({plan,stages:emptyStages(),grounded:false,tpms:false,focus:selected})}>Confirm safe support</Button>:<>
          <Alert severity="info">This rotation needs a floor jack, four stands, two chocks, a torque wrench and a wheel nut socket. Add any missing equipment or defer the rotation.</Alert>
          <GarageEquipment id={id} data={data} refresh={refresh}/></>}
      </>}
      {record&&<>
        {record.tpms&&<Alert severity="success">All four wheels torqued. Cold pressures and tire pressure monitoring checked.</Alert>}
        {stage>=1&&stage<3&&nearby.length>0&&!readOnly&&<Box><Typography variant="body2" fontWeight={700}>While the wheel is off</Typography>
          {nearby.map(({procedure})=><Button key={procedure.id} onClick={()=>inspect(procedure.id)}>{procedure.title}</Button>)}</Box>}
        <Accordion disableGutters variant="outlined"><AccordionSummary expandIcon={<ExpandMore/>}>Tire readings and photos</AccordionSummary><AccordionDetails><Stack gap={1.3}>
          {earlyPosition&&earlyPosition!==selected&&<Typography variant="body2">First installed at {cornerNames[earlyPosition].toLowerCase()}.</Typography>}
          <NumberField label="Cold pressure" unit="psi" decimal disabled={readOnly} value={obs.psi} set={v=>setObservation({psi:v})} max={100}/>
          <NumberField label="Lowest tread depth" unit="/32 in" disabled={readOnly} value={obs.tread} set={v=>setObservation({tread:v})} max={40}/>
          <TextField label="Tire note" disabled={readOnly} value={obs.note} onChange={e=>setObservation({note:e.target.value})} slotProps={{htmlInput:{maxLength:1000}}}/>
          {!readOnly&&obs.note&&<Button disabled={finding.isPending||data.entries.some(e=>e.linkedSessionId===session.id&&e.component==='rotate'&&e.position===cornerNames[selected])} onClick={()=>finding.mutate()}>Save finding</Button>}<Message error={finding.error}/>
          <PhotoPanel key={selected} row={session} existing={photos} location={{task:'rotate',step:'rotation-map',position:selected,instance:record.plan.tires[selected]}} ready={flush} refresh={refresh}/>
        </Stack></AccordionDetails></Accordion>
      </>}
      <Box sx={{display:'flex',justifyContent:'space-between',alignItems:'baseline',gap:.8,flexWrap:'wrap',color:'text.secondary'}}>
        <Typography variant="caption">{plan.setup.frontPsi===null&&plan.setup.rearPsi===null?'Cold pressure: see driver’s door label':`Cold pressure: front ${plan.setup.frontPsi===null?'see door label':plan.setup.frontPsi+' psi'}, rear ${plan.setup.rearPsi===null?'see door label':plan.setup.rearPsi+' psi'}`}</Typography>
        <Typography variant="caption" component="a" color="primary.main" href={manualPage} target="_blank" rel="noreferrer">Rotation diagram</Typography>
      </Box>
      {record&&!readOnly&&!record.tpms&&<Box sx={{position:'sticky',bottom:0,zIndex:4,bgcolor:'background.paper',pt:1,pb:'max(8px,env(safe-area-inset-bottom))',borderTop:1,borderColor:'divider'}}>
        {allInstalled&&!record.grounded?<Stack gap={.6}><Typography variant="body2">Once all four wheels are seated, lower the vehicle for final tightening.</Typography>
          <Button fullWidth variant="contained" onClick={()=>change({...record,grounded:true})}>Confirm vehicle is on the ground</Button></Stack>:
        inFinalChecks?<Stack gap={.6}><Typography fontWeight={750}>Final checks</Typography><Typography variant="body2">Set cold pressures to the door label. <Box component="a" href={tpmsPage} target="_blank" rel="noreferrer" sx={{color:'primary.main'}}>Start {id==='crv'?'TPMS calibration':'TPMS initialization'}</Box> and check the warning light as directed.</Typography>
          <Button fullWidth variant="contained" onClick={()=>finish({...record,tpms:true})}>Finish rotation</Button></Stack>:
        <Stack gap={.6}>
          <Typography id="rotation-route" fontWeight={750}>{cornerNames[selected]} <span aria-hidden="true">→</span> <span className="sr-only">to </span>{cornerNames[dest!]}</Typography>
          {blockedDestination&&<Typography variant="body2">Remove the wheel still at {cornerNames[dest!].toLowerCase()} before installing this one.</Typography>}
          {waitingForWheels&&<Typography variant="body2">Install the other wheels before lowering the vehicle.</Typography>}
          {record.grounded&&stage===3&&<Typography variant="body2">Tighten the nuts evenly in a crisscross pattern.</Typography>}
          {stage<4&&!waitingForWheels&&!blockedDestination?<Button fullWidth variant="contained" aria-describedby="rotation-route" onClick={()=>setStage(stage+1)}>
            {['Mark as removed','Mark as moved','Mark as installed','Confirm torque'][stage]}</Button>:
          nextWheel&&<Button fullWidth variant="outlined" onClick={()=>focusWheel(nextWheel)}>Go to {cornerNames[nextWheel].toLowerCase()}</Button>}
        </Stack>}
      </Box>}
    </>}
  </Stack></Paper>;
}
