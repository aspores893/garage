'use client';
import { useId,useRef,useState } from 'react';
import { useMutation,useQuery } from '@tanstack/react-query';
import { ArrowBack, ArrowForward, ExpandMore, PhotoLibraryOutlined, Straighten } from '@mui/icons-material';
import {
  Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Link, MenuItem, Stack,
  Tab, Tabs, TextField, Typography,
} from '@mui/material';
import { wheelGuide } from '../content/wheels';
import references from '../content/wheel-photo-assets.json';
import {toolStatus} from '../domain/preparation';
import { conditions, resultKey, type Photo, type Result, type Session } from '../domain/model';
import { cornerNames, corners, type Corner } from '../domain/rotation';
import { blankCoverage, missingTireChecks, tireInstance, tirePhases, tireStep, tireSurfaces, tireTarget, treadZones, type TireCoverage, type TirePhase,type PlacardValues } from '../domain/tire-inspection';
import { request,type Overview } from './api';
import { Message,NumberField } from './common';
import { PhotoPanel } from './photos';
import { WheelMap } from './wheel-map';

type ReferenceId=Exclude<keyof typeof references,'PR0008'>;
const comparisons={
  even:{title:'Even visible grooves',id:'PR0009',caption:'The grooves in view look uniform. Measure all reachable zones and inspect the casing separately.'},
  uneven:{title:'One-sided wear',id:'PR0001',caption:'One shoulder has worn much faster than the rest. This example is worn out. Have uneven wear evaluated early.'},
  bar:{title:'Flush wear bars',id:'PR0005',caption:'The raised bar is level with the neighboring tread blocks. Replace the tire at this point.'},
  bulge:{title:'Sidewall bulge',id:'PR0006',caption:'An outward bubble can indicate internal casing damage. Do not drive on it.'},
  cords:{title:'Exposed cords',id:'PR0007',caption:'The reinforcement is visible where rubber has worn away. Do not drive on the tire. This photo shows a trailer tire.'},
} as const;

function ReferencePhoto({id,alt,compact=false}:{id:ReferenceId;alt:string;compact?:boolean}){
  const item=references[id];
  const [missing,setMissing]=useState(false);
  return <Box component="figure" margin={0} minWidth={0}>
    {!missing&&<Box component="img" src={item.path} alt={alt} onError={()=>setMissing(true)} loading="lazy"
      sx={{display:'block',width:'100%',height:compact?{xs:104,sm:132}:220,objectFit:'contain',bgcolor:'action.hover',borderRadius:1.5}}/>}
    <Typography component="figcaption" variant="caption" color="text.secondary" sx={{display:'block',pt:.4}}>
      {missing?'Reference photo unavailable. ':null}<Link href={item.sourcePage} target="_blank" rel="noreferrer">{missing?'See the source':item.creator.split(' — ')[0]}</Link>
    </Typography>
  </Box>;
}

function TireComparisons({session,corner,instance}:{session:Session;corner:Corner;instance?:string}){
  const [tab,setTab]=useState<keyof typeof comparisons>('even');
  const [open,setOpen]=useState(false),[zoom,setZoom]=useState(false);
  const example=comparisons[tab];
  const params=new URLSearchParams({task:'tires',step:tireStep,position:cornerNames[corner],instance:instance??'',limit:'12'});
  const prior=useQuery({
    queryKey:['tire-comparison',session.vehicleId,instance],
    enabled:open&&!!instance,
    queryFn:()=>request<Photo[]>(`vehicle/${session.vehicleId}/photos?${params}`),
  });
  const previous=prior.data?.find(photo=>photo.sessionId!==session.id&&photo.date<=session.work.date);
  return <Accordion disableGutters elevation={0} variant="outlined" expanded={open} onChange={(_,value)=>setOpen(value)}
    slotProps={{transition:{unmountOnExit:true}}} sx={{'&::before':{display:'none'}}}>
    <AccordionSummary expandIcon={<ExpandMore/>} sx={{minHeight:48}}><PhotoLibraryOutlined fontSize="small" sx={{mr:1}}/>Compare wear and damage</AccordionSummary>
    <AccordionDetails><Stack gap={1}>
      <TextField select label="Condition example" value={tab} onChange={e=>setTab(e.target.value as keyof typeof comparisons)}>
        {(Object.keys(comparisons) as (keyof typeof comparisons)[]).map(key=><MenuItem key={key} value={key}>{comparisons[key].title}</MenuItem>)}
      </TextField>
      <Box sx={{display:'grid',gridTemplateColumns:previous?'repeat(2,minmax(0,1fr))':'1fr',gap:1.2}}>
        <Box minWidth={0}>
          {previous&&<Typography variant="caption" fontWeight={750}>Reference</Typography>}
          <ReferencePhoto key={example.id} id={example.id} alt={example.title} compact={!!previous}/>
        </Box>
        {previous&&<Box minWidth={0}>
          <Typography variant="caption" fontWeight={750}>Your tire</Typography>
          <Button fullWidth onClick={()=>setZoom(true)} aria-label="Enlarge your earlier tire photo" sx={{p:0}}>
            <Box component="img" src={`/api/file/${previous.id}/medium`} alt={previous.notes||'Earlier photo from this tire'}
              sx={{display:'block',width:'100%',height:{xs:104,sm:132},objectFit:'contain',bgcolor:'action.hover',borderRadius:1.5}}/>
          </Button>
          <Typography variant="caption" color="text.secondary">{previous.date} / {previous.position}</Typography>
        </Box>}
      </Box>
      <Typography variant="body2">{example.caption}</Typography>
      <Dialog open={zoom&&!!previous} onClose={()=>setZoom(false)} fullWidth maxWidth="md">
        <DialogTitle>Earlier photo of this tire</DialogTitle>
        <DialogContent>{previous&&<Box component="img" src={`/api/file/${previous.id}/full`} alt={previous.notes||'Earlier photo of this tire'} sx={{width:'100%',height:'auto'}}/>}</DialogContent>
      </Dialog>
    </Stack></AccordionDetails>
  </Accordion>;
}

const phaseTitles:Record<TirePhase,string>={tread:'Tread',pressure:'Pressure',condition:'Condition'};

type Props={
  session:Session; data:Overview; corner:Corner; result:Result; photos:Photo[];
  go:(pos:Corner)=>void; readOnly:boolean; update:(patch:Partial<Result>)=>void; save:()=>void;
  phase:TirePhase;setPhase:(phase:TirePhase)=>void;savePlacard:(values:PlacardValues)=>Promise<void>;
  finding?:()=>void;findingPending:boolean;findingError:unknown;
  isLast:boolean;nextAtSameCorner:boolean; flush:()=>Promise<boolean>; refresh:()=>Promise<unknown>;
};
export function TireInspectionWorkspace({session,data,corner,result,photos,go,readOnly,update,save,isLast,nextAtSameCorner,flush,refresh,phase,setPhase,savePlacard,finding,findingPending,findingError}:Props){
  const id=session.vehicleId, guide=wheelGuide(id), target=tireTarget(session,corner);
  const [placardOpen,setPlacardOpen]=useState(false);
  const placardAllowed=!readOnly&&session.work.performedBy==='DIY'&&session.work.wheelAccess!=='shop-report'&&
    data.setup?.fit!=='other'&&data.setup?.pressureSource!=='fitment-spec';
  const phaseId=useId();
  const stepContent=useRef<HTMLDivElement>(null);
  const [readPhase,setReadPhase]=useState<TirePhase>('tread');
  const active=readOnly?readPhase:phase;
  const phaseIndex=tirePhases.indexOf(active);
  const previousPhase=tirePhases[phaseIndex-1],nextPhase=tirePhases[phaseIndex+1];
  function selectPhase(next:TirePhase,focus=false){
    if(readOnly)setReadPhase(next);
    else setPhase(next);
    if(focus)requestAnimationFrame(()=>{
      stepContent.current?.focus({preventScroll:true});
      stepContent.current?.scrollIntoView({block:'start'});
    });
  }
  const key=(c:Corner)=>resultKey('tires',tireStep,cornerNames[c]);
  const count=corners.filter(c=>session.work.results[key(c)]?.done).length;
  const stateLabels={unseen:'Not inspected',clear:'Looks clear',monitor:'Needs attention',stop:'Serious damage'};
  const surface=result.tireCoverage??blankCoverage;
  const missing=missingTireChecks(result);
  const currentInstance=tireInstance(session,cornerNames[corner]);
  const past=session.work.inspectionSet&&data.sessions.filter(row=>row.status==='finished'&&row.id!==session.id&&row.work.date<=session.work.date)
    .sort((a,b)=>b.work.date.localeCompare(a.work.date))
    .flatMap(row=>corners.filter(c=>tireInstance(row,cornerNames[c])===currentInstance&&row.work.results[key(c)]?.done)
      .map(c=>({row,corner:c,result:row.work.results[key(c)]}))).at(0);
  const tool=active==='tread'?'Tread-depth gauge':active==='pressure'?'Tire pressure gauge':null;
  const readiness=tool&&data.equipment.length>0?toolStatus(tool,data.equipment,data.entries):null;
  const actionLabel=nextPhase?'Next':isLast?'Save and review':nextAtSameCorner?'Save and next':'Save corner';
  const comparison=<TireComparisons session={session} corner={corner} instance={currentInstance}/>;
  function reading(name:string,value:number|null){
    const readings={...result.readings};
    if(value===null){delete readings[name];if(name==='psi')delete readings.after;}
    else readings[name]=value;
    update({readings});
  }
  return <Stack sx={{maxWidth:850,mx:'auto',width:'100%'}} gap={1.6}>
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" gap={1}>
        <Typography component="h1" variant="h4" sx={{fontSize:{xs:'1.7rem',sm:'2rem'}}}>Inspect tires</Typography>
        <Typography variant="body2" fontWeight={750} color="text.secondary">{count} of 4 recorded</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" mt={.5}>Park on level ground with the parking brake set and the vehicle off.</Typography>
    </Box>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:'minmax(260px,1fr) minmax(330px,1.15fr)'},gap:{xs:1.5,md:2.5},alignItems:'start'}}>
      <Box sx={{width:'100%',maxWidth:{xs:326,sm:466},mx:'auto'}}>
        <WheelMap vehicle={id} active={corner} onPick={go} statuses={Object.fromEntries(corners.map(c=>{
          const row=session.work.results[key(c)];
          return [c,row?.done?row.status==='red'?'Action needed':missingTireChecks(row).length?'Partial':conditions[row.status].label:''];
        }))}/>
      </Box>
      <Box sx={{border:1,borderColor:'divider',borderRadius:3,bgcolor:'background.paper',p:{xs:1.65,sm:2.25}}}>
        <Stack gap={1.4}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={.5}>
            <Typography component="h2" variant="h6" fontWeight={800}>{cornerNames[corner]}</Typography>
            {result.status!=='gray'&&<Typography variant="body2" fontWeight={750} color={result.status==='red'?'error.main':result.status==='yellow'?'warning.main':'success.main'}>{conditions[result.status].label}</Typography>}
          </Stack>
          {result.status==='red'&&<Alert severity="error">Arrange tire service for a flush wear bar or serious damage. Do not drive on a bulge, exposed cords, separated tread, a flat tire or rapid air loss.</Alert>}
          <Tabs value={active} onChange={(_,value:TirePhase)=>selectPhase(value)} variant="fullWidth"
            aria-label="Tire inspection steps" sx={{'& .MuiTab-root':{minHeight:44,minWidth:0,px:.5}}}>
            {tirePhases.map((item,index)=><Tab key={item} id={`${phaseId}-${item}`} value={item}
              aria-controls={`${phaseId}-panel`} label={`${index+1} ${phaseTitles[item]}`}/>)}
          </Tabs>
          <Stack gap={1.35} role="tabpanel" ref={stepContent} tabIndex={-1} id={`${phaseId}-panel`}
            aria-labelledby={`${phaseId}-${active}`} sx={{scrollMarginTop:{xs:73,sm:81}}}>
            {readiness&&readiness!=='Ready'&&<Typography variant="caption" color="text.secondary">{tool} / {readiness}</Typography>}
            {active==='tread'&&<Box>
              <Typography component="h3" variant="subtitle1" fontWeight={800}>Measure tread depth</Typography>
              <Typography variant="body2" color="text.secondary">Rest a tread-depth gauge flat across two tread blocks and press the pin into a main groove. Avoid the raised wear bars. Keep the lowest reading you can safely measure in each zone.</Typography>
              <Typography variant="caption" display="block" color="text.secondary">Inner is toward the vehicle. Outer is toward the sidewall you face.</Typography>
              <Box sx={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:1,mt:1}}>
                {treadZones.map(zone=><NumberField key={zone} label={zone[0].toUpperCase()+zone.slice(1)} unit="/32" compact decimal value={result.readings[zone]??null}
                  disabled={readOnly} max={40} set={v=>reading(zone,v)}/>)}
              </Box>
              <Typography variant="caption" component="p" color="text.secondary" mt={.65}>{guide.treadLimit}/32 in is the wear-bar limit.</Typography>
              <Accordion disableGutters elevation={0} sx={{mt:.5,'&::before':{display:'none'}}}>
                <AccordionSummary expandIcon={<ExpandMore/>} sx={{minHeight:44,px:0}}><Straighten fontSize="small" sx={{mr:1}}/>Gauge placement</AccordionSummary>
                <AccordionDetails sx={{px:0}}>
                  <ReferencePhoto id="PR0009" alt="Depth gauge base resting on the tread blocks with the pin extended into a central groove" compact/>
                </AccordionDetails>
              </Accordion>
            </Box>}
            {active==='pressure'&&<Box>
              <Stack direction="row" justifyContent="space-between" gap={1} alignItems="baseline" flexWrap="wrap">
                <Typography component="h3" variant="subtitle1" fontWeight={800}>Check cold pressure</Typography>
                <Typography variant="body2" fontWeight={700}>{target!==null?`Target ${target} psi`:data.setup?.fit==='other'?'Approved fitment pressure needed':'Use the driver’s door label'}</Typography>
              </Stack>
              {target===null&&placardAllowed&&<Button onClick={()=>setPlacardOpen(true)} sx={{minHeight:44,my:.25}}>Save door placard pressure</Button>}
              {placardOpen&&<PlacardDialog targets={session.work.inspectionSet} save={savePlacard} close={()=>setPlacardOpen(false)}/>}
              <Typography variant="body2" color="text.secondary">After parking at least three hours or driving less than one mile, seat a pressure gauge straight on the valve. Wait for warm tires to cool before adjusting. Refit the cap after checking.</Typography>
              <Stack direction="row" gap={1} mt={.75}>
                <NumberField label="Gauge reading" unit="psi" compact decimal disabled={readOnly} value={result.readings.psi??null} max={100} set={v=>reading('psi',v)}/>
                <NumberField label="After adjustment" unit="psi" compact decimal disabled={readOnly||result.readings.psi===undefined} value={result.readings.after??null} max={100} set={v=>reading('after',v)}/>
              </Stack>
              <Accordion disableGutters elevation={0} sx={{mt:.25,'&::before':{display:'none'}}}>
                <AccordionSummary expandIcon={<ExpandMore/>} sx={{minHeight:44,px:0}}>Valve and gauge</AccordionSummary>
                <AccordionDetails sx={{px:0}}><ReferencePhoto id="PR0012" alt="Pressure gauge seated against the valve stem of a mounted wheel" compact/></AccordionDetails>
              </Accordion>
              {result.readings.after!==undefined&&result.readings.after!==result.readings.psi&&<Typography variant="body2" sx={{mt:1}}>
                After setting all four cold tires, follow the <Link href={guide.ownerManual.url} target="_blank" rel="noreferrer">{id==='camry'?'TPWS initialization':'TPMS calibration'} directions</Link>.
              </Typography>}
            </Box>}
            {active==='condition'&&<>
              <Box>
                <Typography component="h3" variant="subtitle1" fontWeight={800}>Check tread, sidewalls and valve</Typography>
                <Typography variant="body2" color="text.secondary">Look for uneven wear, cuts, cracks, bulges, exposed cords and embedded objects. Leave hidden areas uninspected. Keep the vehicle grounded.</Typography>
                <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1,mt:1.4}}>
                  {(Object.keys(tireSurfaces) as (keyof TireCoverage)[]).map(part=>
                    <TextField key={part} select label={tireSurfaces[part]} value={surface[part]}
                      disabled={readOnly||part==='inner'&&session.work.performedBy==='DIY'}
                      onChange={e=>update({tireCoverage:{...surface,[part]:e.target.value as TireCoverage[typeof part]}})}>
                      {Object.entries(stateLabels).map(([value,label])=><MenuItem key={value} value={value}>{label}</MenuItem>)}
                    </TextField>)}
                </Box>
              </Box>
              <TextField label="Notes" multiline minRows={2} value={result.notes} disabled={readOnly} onChange={e=>update({notes:e.target.value})} slotProps={{htmlInput:{maxLength:5000}}}/>
              {!readOnly&&finding&&<Button variant="outlined" onClick={finding} disabled={findingPending} sx={{alignSelf:'start',minHeight:44}}>Save finding</Button>}
              <Message error={findingError}/>
            </>}
            {(active==='tread'||active==='condition')&&comparison}
          </Stack>
          <Accordion disableGutters elevation={0} variant="outlined" slotProps={{transition:{unmountOnExit:true}}}>
            <AccordionSummary expandIcon={<ExpandMore/>}>Tire history and photos</AccordionSummary>
            <AccordionDetails>
              {past&&<Typography variant="body2" sx={{mb:1}}>Last observed {past.row.work.date} at {cornerNames[past.corner].toLowerCase()}{treadZones.some(zone=>past.result.readings[zone]!==undefined)?`. Tread ${treadZones.map(zone=>past.result.readings[zone]??'—').join(' / ')} in 32nds`:''}.</Typography>}
              <PhotoPanel key={corner} row={session} existing={photos} location={{task:'tires',step:tireStep,position:cornerNames[corner],instance:currentInstance}} ready={flush} refresh={refresh} readOnly={readOnly}/>
            </AccordionDetails>
          </Accordion>
        </Stack>
      </Box>
    </Box>
    {!readOnly&&<Stack direction="row" gap={1} alignItems="center" sx={{position:{xs:'sticky',md:'static'},bottom:0,zIndex:5,
      borderTop:1,borderColor:'divider',bgcolor:'background.default',pt:1,pb:'max(8px, env(safe-area-inset-bottom))'}}>
      {previousPhase&&<Button startIcon={<ArrowBack/>} sx={{minHeight:48}} onClick={()=>selectPhase(previousPhase,true)}>Back</Button>}
      <Box flex={1}>
        {!nextPhase&&missing.length>0&&<Typography variant="caption" color="text.secondary">Unobserved checks stay uninspected.</Typography>}
      </Box>
      <Button variant="contained" endIcon={<ArrowForward/>} sx={{minHeight:48}} onClick={()=>nextPhase?selectPhase(nextPhase,true):save()}>{actionLabel}</Button>
    </Stack>}
  </Stack>;
}

function PlacardDialog({targets,save,close}:{targets?:PlacardValues;save:(value:PlacardValues)=>Promise<void>;close:()=>void}){
  const [values,setValues]=useState<PlacardValues>({frontPsi:targets?.frontPsi??null,rearPsi:targets?.rearPsi??null});
  const mutation=useMutation({mutationFn:()=>save(values),onSuccess:close});
  const fields=[['frontPsi','Front cold pressure'],['rearPsi','Rear cold pressure']] as const;
  const canSave=fields.some(([key])=>targets?.[key]==null&&values[key]!==null&&values[key]>0);
  return <Dialog open fullWidth maxWidth="xs" onClose={mutation.isPending?undefined:close}>
    <DialogTitle>Driver’s door placard</DialogTitle>
    <DialogContent><Stack gap={1.6} pt={.5}>
      <Typography variant="body2">Use the cold pressures printed on the door label. The maximum pressure on the tire sidewall is a different value.</Typography>
      {fields.map(([key,label])=><NumberField key={key} label={label} unit="psi" decimal min={1} max={100}
        value={values[key]} disabled={mutation.isPending||targets?.[key]!=null} set={value=>setValues(previous=>({...previous,[key]:value}))}/>)}
      <Message error={mutation.error}/>
    </Stack></DialogContent>
    <DialogActions><Button disabled={mutation.isPending} onClick={close}>Cancel</Button>
      <Button variant="contained" disabled={mutation.isPending||!canSave} onClick={()=>mutation.mutate()}>Save pressures</Button>
    </DialogActions>
  </Dialog>;
}
