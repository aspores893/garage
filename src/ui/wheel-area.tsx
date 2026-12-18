'use client';
// One wheel-area part at one corner, in the tire screen's pattern (UI overhaul §4.6): the corner strip, the part, its reference
// photo and one condition row per surface. A surface left unselected stays "not inspected"; hidden surfaces wait for a shop.
import {useRef,useState,type ReactNode} from 'react';
import {Box,Button,ButtonBase,Checkbox,Collapse,FormControlLabel,Link,Stack,TextField,Typography} from '@mui/material';
import {EditNoteOutlined,ExpandMore,PhotoCameraOutlined} from '@mui/icons-material';
import {conditions,type Photo,type Result,type Session} from '../domain/model';
import {cornerNames,corners,type Corner} from '../domain/rotation';
import {cornerAt,tireStep} from '../domain/tire-inspection';
import {padWearLimit,shopAccess,wheelInstance,wheelPart,wheelParts,wheelResearch,type WheelPart} from '../domain/wheel-area';
import type {WalkthroughStep} from '../domain/walkthrough';
import { maintenanceReferenceIds } from '../content/maintenance-references';
import {FieldLabel,NumberField,SurfaceFinding} from './common';
import {PhotoPanel,StepCamera,usePhotoUploads} from './photos';
import {MaintenanceImages} from './maintenance-visuals';
import {Caution} from './step-aids';
import {CornerStrip,WheelMap,type CornerTone} from './wheel-map';

const chipSx={minHeight:44,px:1.75,pl:1.5,borderRadius:'22px',border:1,borderColor:'divider',bgcolor:'background.paper',color:'text.primary',fontSize:15,fontWeight:600} as const;
type Props={
  session:Session;current:WalkthroughStep;steps:WalkthroughStep[];component:WheelPart;result:Result;photos:Photo[];
  readOnly:boolean;editing?:boolean;go:(index:number)=>void;update:(value:Partial<Result>)=>void;
  flush:()=>Promise<boolean>;refresh:()=>Promise<unknown>;
  actionBar?:()=>ReactNode;
};
export function WheelAreaWorkspace({session,current,steps,component,result,photos,readOnly,editing,go,update,flush,refresh,actionBar}:Props){
  const {step,position}=current;
  const part=wheelParts[component],source=wheelResearch(session.vehicleId,component);
  const at=cornerAt(position),reported=session.work.wheelAccess==='shop-report';
  const instance=wheelInstance(session,component,position);
  const [showNotes,setShowNotes]=useState(!!result.notes),[showPhotos,setShowPhotos]=useState(false),[showStop,setShowStop]=useState(false);
  const photoPanel=useRef<HTMLDivElement>(null);
  const uploads=usePhotoUploads({row:session,ready:flush,refresh});
  const location={task:current.procedure.id,step:step.id,position,instance};
  const scoped=steps.filter(row=>row.step.id===tireStep||!!wheelPart(row.step.id));
  const target=(corner:Corner)=>{
    const name=cornerNames[corner];
    const equivalent=steps.findIndex(row=>row.step.id===step.id&&row.position===name);
    return equivalent>=0?equivalent:steps.findIndex(row=>scoped.includes(row)&&row.position===name);
  };
  // Each corner shows its worst recorded result, or how many of its checks are saved.
  const states=Object.fromEntries(corners.map(corner=>{
    const checks=scoped.filter(row=>row.position===cornerNames[corner]).map(row=>session.work.results[row.key]).filter(row=>row?.done);
    const total=scoped.filter(row=>row.position===cornerNames[corner]).length;
    const state:{text:string;tone:CornerTone}|undefined=!checks.length?undefined:checks.some(row=>row.status==='red')?{text:conditions.red.label,tone:'error'}
      :checks.some(row=>row.status==='yellow')?{text:conditions.yellow.label,tone:'warn'}:checks.length<total?{text:`${checks.length} of ${total}`,tone:'muted'}
      :checks.every(row=>row.status==='green')?{text:conditions.green.label,tone:'ok'}
      :checks.every(row=>row.status==='gray')?{text:conditions.gray.label,tone:'muted'}
      :checks.every(row=>row.status==='na')?{text:conditions.na.label,tone:'muted'}:{text:'Partial',tone:'muted'};
    return [corner,state];
  }));
  const pick=(corner:Corner)=>{const next=target(corner);if(next>=0)go(next);};
  const disabledCorners=corners.filter(c=>target(c)<0);
  const images=maintenanceReferenceIds(session.vehicleId,current.procedure.id,step.id,position).length>0
    ?<MaintenanceImages key={current.key} vehicle={session.vehicleId} taskId={current.procedure.id} step={step} position={position} variant="step"/>:undefined;
  const limit=component==='pads'&&step.measures.length>0&&Object.keys(result.readings).length>0?padWearLimit(session.vehicleId,position):undefined;
  const atWearLimit=limit!==undefined&&result.originalBrakeFit&&['inner','outer'].some(key=>result.readings[key]!==undefined&&result.readings[key]<=limit);
  const stop=part.stop??source?.stop;
  const surfaces=part.surfaces;
  const stepPhotos=photos.filter(photo=>photo.kind==='photo'&&photo.task===current.procedure.id&&photo.step===step.id&&photo.position===position).length;
  const openPhotos=()=>{setShowPhotos(true);requestAnimationFrame(()=>photoPanel.current?.scrollIntoView({behavior:'smooth',block:'center'}));};
  const camera=!readOnly&&!editing&&<StepCamera label="Take a photo of this part" count={stepPhotos}
    onFiles={files=>{if(files.length){uploads.add(files,location);openPhotos();}}}/>;
  return <Stack sx={{maxWidth:850,mx:'auto',width:'100%'}}>
    {at&&<Box sx={{display:{xs:'block',md:'none'}}}><CornerStrip active={at} onPick={readOnly?undefined:pick} states={states} disabledCorners={disabledCorners}/></Box>}
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:at?'minmax(240px,1fr) minmax(320px,1.2fr)':'minmax(0,1fr)'},alignItems:'start',gap:{md:3}}}>
      {at&&<Box sx={{display:{xs:'none',md:'block'},position:'sticky',top:96}}><WheelMap vehicle={session.vehicleId} active={at}
        onPick={readOnly?undefined:pick} disabledCorners={disabledCorners} statuses={Object.fromEntries(corners.map(c=>[c,states[c]?.text??'']))}/></Box>}
      <Box minWidth={0}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{mt:1.75}}>
          <Box minWidth={0}>
            <Typography component="h1" sx={{fontSize:26,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.15}}>{step.label}</Typography>
            <Typography sx={{fontSize:15,color:'text.secondary',mt:.5}}>{step.location}</Typography>
          </Box>
          {!actionBar&&camera}
        </Stack>
        {reported&&session.work.wheelReport&&<Typography variant="body2" color="text.secondary" mt={.5}>{session.work.wheelReport}</Typography>}
        {images&&<Box mt={1.5}>{images}</Box>}
        <Typography sx={{mt:1.5,fontSize:16,lineHeight:1.5}}>{reported?shopAccess:step.instruction}</Typography>
        {result.status==='red'&&<Box mt={1.25}><Caution text={atWearLimit?'Pad lining at or below the service limit. Have the brakes checked before driving.':stop??'Have this part checked before driving.'}/></Box>}
        <FieldLabel>Condition</FieldLabel>
        {surfaces.map(surface=><Box key={surface.id} sx={{mt:1.5}}>
          <Typography sx={{fontSize:14,fontWeight:550,color:'text.secondary'}}>{surface.label}</Typography>
          <SurfaceFinding label={surface.label} readOnly={readOnly} value={result.wheelCoverage?.[surface.id]??'unseen'}
            set={value=>update({wheelCoverage:{...result.wheelCoverage,[surface.id]:value}})}/>
        </Box>)}
        {step.measures.length>0&&<Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1.25,mt:2}}>
          {step.measures.map(metric=><NumberField key={metric.id} label={metric.label} unit={metric.unit} min={metric.min} max={metric.max}
            decimal disabled={readOnly} value={result.readings[metric.id]??null} set={reading=>{
              const readings={...result.readings};
              if(reading===null)delete readings[metric.id];else readings[metric.id]=reading;
              update({readings});
            }}/>)}
        </Box>}
        {limit!==undefined&&<>
          <FormControlLabel sx={{mt:1}} control={<Checkbox checked={result.originalBrakeFit??false} disabled={readOnly}
            onChange={event=>update({originalBrakeFit:event.target.checked})}/>} label="The brakes are the original factory parts"/>
          {result.originalBrakeFit&&<Typography variant="body2">Pad lining limit {limit} mm.</Typography>}
        </>}
        {reported&&component==='rotor'&&step.measures.length>0&&<Typography variant="body2" mt={1}>Use the limit for the installed rotor from the shop report.</Typography>}
        {result.status!=='red'&&stop&&<Box sx={{mt:1.5}}>
          <ButtonBase aria-expanded={showStop} onClick={()=>setShowStop(!showStop)} sx={{minHeight:48,width:'100%',justifyContent:'space-between',fontSize:15,fontWeight:600,color:'text.secondary'}}>
            When to stop<ExpandMore sx={{transform:showStop?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
          </ButtonBase>
          <Collapse in={showStop} unmountOnExit><Typography variant="body2">{stop}</Typography></Collapse>
        </Box>}
        <Stack direction="row" gap={1} alignItems="center" sx={{mt:1}}>
          <Button aria-expanded={showNotes} onClick={()=>setShowNotes(!showNotes)} startIcon={<EditNoteOutlined/>} sx={chipSx}>{result.notes?'Notes':'Note'}</Button>
          <Button aria-expanded={showPhotos} onClick={()=>showPhotos?setShowPhotos(false):openPhotos()} startIcon={<PhotoCameraOutlined/>} sx={chipSx}>
            Photos{stepPhotos>0&&<Box component="span" sx={{ml:.75,color:'text.secondary',fontVariantNumeric:'tabular-nums'}}>{stepPhotos}</Box>}
          </Button>
          <Box flex={1}/>
        </Stack>
        {showNotes&&<TextField label="Notes" value={result.notes} disabled={readOnly} onChange={event=>update({notes:event.target.value})}
          multiline minRows={2} slotProps={{htmlInput:{maxLength:5000}}} sx={{mt:1.25}}/>}
        <Box ref={photoPanel} sx={{mt:1.25}}>{showPhotos&&<PhotoPanel key={current.key} row={session} existing={photos} readOnly={readOnly||editing} ready={flush} refresh={refresh}
          location={location} uploads={uploads}/>}</Box>
        {source&&<Link href={source.manual.url} target="_blank" rel="noreferrer" sx={{display:'inline-block',mt:1}} variant="body2">Owner’s manual</Link>}
      </Box>
    </Box>
    {actionBar?.()}
  </Stack>;
}
