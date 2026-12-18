'use client';
import {MissingPressure} from './setup-hint';
import {PressureTarget} from './pressure-target';
// One tire corner on one stacked screen (UI overhaul §4.6, mockup frame 10): the corner strip, tread depth, cold pressure and
// condition rows. A surface left unselected stays "not inspected"; How to check holds the method and the reference photos.
import { useRef,useState,type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { EditNoteOutlined,OndemandVideoOutlined,PhotoCameraOutlined } from '@mui/icons-material';
import { Box,Button,Link,Stack,TextField,Typography } from '@mui/material';
import { wheelGuide } from '../content/wheels';
import references from '../content/wheel-photo-assets.json';
import { conditions, resultKey, type Photo, type Result, type Session } from '../domain/model';
import { cornerNames, corners, type Corner } from '../domain/rotation';
import { blankCoverage, missingTireChecks, tireInstance, tireStep, tireSurfaces, tireTarget, treadZones, type TireCoverage } from '../domain/tire-inspection';
import { request,type Overview } from './api';
import { ChoiceChips,FieldLabel,LinkRow,ReadingField,SurfaceFinding } from './common';
import { PhotoPanel,StepCamera,usePhotoUploads } from './photos';
import { Sheet } from './sheet';
import { Caution } from './step-aids';
import { VideoStage } from './step-clip';
import { treadClips } from '../content/step-clips';
import { CornerStrip,WheelMap,type CornerTone } from './wheel-map';

type ReferenceId=Exclude<keyof typeof references,'PR0008'>;
const comparisons={
  even:{title:'Even wear',id:'PR0009',caption:'Inner, center and outer grooves at about the same depth.'},
  uneven:{title:'One-sided wear',id:'PR0001',caption:'One shoulder worn down while the other grooves are deeper.'},
  bar:{title:'Flush wear bar',id:'PR0005',caption:'Replace the tire when a wear bar is flush with the tread.'},
  bulge:{title:'Bulge',id:'PR0006',caption:'Don’t drive on a tire with a bulge.'},
  cords:{title:'Exposed cords',id:'PR0007',caption:'Don’t drive on a tire with exposed cords. Trailer tire shown.'},
} as const;
type Example=keyof typeof comparisons;
const chipSx={minHeight:44,px:1.75,pl:1.5,borderRadius:'22px',border:1,borderColor:'divider',bgcolor:'background.paper',color:'text.primary',fontSize:15,fontWeight:600} as const;

function ReferencePhoto({id,alt}:{id:ReferenceId;alt:string}){
  const item=references[id];
  const [missing,setMissing]=useState(false);
  return missing?<Typography variant="body2" color="text.secondary"><Link href={item.sourcePage} target="_blank" rel="noreferrer">Reference photo</Link></Typography>:
    <Box component="img" src={item.path} alt={alt} onError={()=>setMissing(true)} loading="lazy"
      sx={{display:'block',width:'100%',height:{xs:180,sm:220},objectFit:'contain',bgcolor:'action.hover',borderRadius:'12px'}}/>;
}

/** How to check: gauge placement, cold pressure and the wear and damage examples, with this tire's earlier photo beside them. */
/** The tread depth gauge video (generic footage, both cars): open() shows it in a sheet. Hidden if the video won't play. */
export function useTreadVideo(){
  const [open,setOpen]=useState(false);
  const [failed,setFailed]=useState(false);
  return {available:treadClips.length>0&&!failed,
    button:<Button startIcon={<OndemandVideoOutlined/>} onClick={()=>setOpen(true)} sx={{minHeight:40,px:1,fontSize:14,fontWeight:650,flex:'none'}}>Watch</Button>,
    sheet:<Sheet name="tread-video" fit open={open} close={()=>setOpen(false)} title="Measure tread depth">
      <VideoStage clips={treadClips} lines={[]} onChapter={()=>{}} failed={()=>{setOpen(false);setFailed(true);}}/>
    </Sheet>};
}

export function HowToCheck({session,corner,instance,open,close}:{session:Session;corner:Corner;instance?:string;open:boolean;close:()=>void}){
  const [example,setExample]=useState<Example>('even');
  const shown=comparisons[example];
  const params=new URLSearchParams({task:'tires',step:tireStep,position:cornerNames[corner],instance:instance??'',limit:'12'});
  const prior=useQuery({
    queryKey:['tire-comparison',session.vehicleId,instance],
    enabled:open&&!!instance,
    queryFn:()=>request<Photo[]>(`vehicle/${session.vehicleId}/photos?${params}`),
  });
  const previous=prior.data?.find(photo=>photo.sessionId!==session.id&&photo.date<=session.work.date);
  const heading=(text:string)=><Typography component="h3" sx={{fontSize:17,fontWeight:700,mt:1}}>{text}</Typography>;
  return <Sheet name="how-to-check" open={open} close={close} title="How to check">
    <Stack gap={1.25}>
      {heading('Tread depth')}
      <Typography variant="body2">Rest the gauge flat across two tread blocks and push the pin into a main groove, clear of the wear bars. Enter the lowest reading in each zone. Inner is the groove nearest the car.</Typography>
      <ReferencePhoto id="PR0009" alt="Depth gauge resting on the tread blocks with the pin in a groove"/>
      {heading('Cold pressure')}
      <Typography variant="body2">Check after the car has been parked for 3 hours or driven less than 1 mile. Seat the gauge squarely on the valve stem, then refit the valve cap.</Typography>
      <ReferencePhoto id="PR0012" alt="Pressure gauge seated on the valve stem of a mounted wheel"/>
      {heading('Wear and damage')}
      <ChoiceChips label="Example" value={example} set={value=>value&&setExample(value)}
        options={(Object.keys(comparisons) as Example[]).map(key=>({value:key,label:comparisons[key].title}))}/>
      <Box sx={{display:'grid',gridTemplateColumns:previous?'repeat(2,minmax(0,1fr))':'1fr',gap:1.25}}>
        <ReferencePhoto key={shown.id} id={shown.id} alt={shown.title}/>
        {previous&&<Box minWidth={0}>
          <Box component="img" src={`/api/file/${previous.id}/medium`} alt={previous.notes||'Earlier photo of this tire'}
            sx={{display:'block',width:'100%',height:{xs:180,sm:220},objectFit:'contain',bgcolor:'action.hover',borderRadius:'12px'}}/>
          <Typography variant="caption" color="text.secondary">Your tire, {previous.date}</Typography>
        </Box>}
      </Box>
      <Typography variant="body2">{shown.caption}</Typography>
    </Stack>
  </Sheet>;
}

/** The strip's word for a recorded corner. DIY checks can't see the inner sidewall, so it doesn't make a corner partial. */
export function cornerState(result:Result|undefined,diy:boolean):{text:string;tone:CornerTone}|undefined{
  if(!result?.done)return undefined;
  if(result.status==='red')return {text:conditions.red.label,tone:'error'};
  if(result.status==='yellow')return {text:conditions.yellow.label,tone:'warn'};
  if(result.status==='na')return {text:conditions.na.label,tone:'muted'};
  const seen=Object.keys(result.readings).length>0||Object.values(result.tireCoverage??blankCoverage).some(value=>value!=='unseen');
  if(!seen)return {text:conditions.gray.label,tone:'muted'};
  const missing=missingTireChecks(result).filter(label=>!(diy&&label==='Inner sidewall'));
  return missing.length?{text:'Partial',tone:'muted'}:{text:conditions.green.label,tone:'ok'};
}

type Props={
  session:Session; data:Overview; corner:Corner; result:Result; photos:Photo[];
  go:(pos:Corner)=>void; readOnly:boolean; editing?:boolean; update:(patch:Partial<Result>)=>void;

  flush:()=>Promise<boolean>; refresh:()=>Promise<unknown>;
  actionBar?:()=>ReactNode;
};
export function TireInspectionWorkspace({session,data,corner,result,photos,go,readOnly,editing,update,flush,refresh,actionBar}:Props){
  const guide=wheelGuide(session.vehicleId), target=tireTarget(session,corner);
  const diy=session.work.performedBy==='DIY';
  const [howOpen,setHowOpen]=useState(false);
  const [showNotes,setShowNotes]=useState(!!result.notes),[showPhotos,setShowPhotos]=useState(false);
  const photoPanel=useRef<HTMLDivElement>(null);
  const uploads=usePhotoUploads({row:session,ready:flush,refresh});
  const key=(c:Corner)=>resultKey('tires',tireStep,cornerNames[c]);
  const surface=result.tireCoverage??blankCoverage;
  const currentInstance=tireInstance(session,cornerNames[corner]);
  const location={task:'tires',step:tireStep,position:cornerNames[corner],instance:currentInstance};
  const showAfter=result.readings.after!=null||result.readings.psi!=null&&result.readings.psi!==target;
  const stepPhotos=photos.filter(photo=>photo.kind==='photo'&&photo.task==='tires'&&photo.position===cornerNames[corner]).length;
  const openPhotos=()=>{setShowPhotos(true);requestAnimationFrame(()=>photoPanel.current?.scrollIntoView({behavior:'smooth',block:'center'}));};
  const camera=!readOnly&&!editing&&<StepCamera label="Take a photo of this tire" count={stepPhotos}
    onFiles={files=>{if(files.length){uploads.add(files,location);openPhotos();}}}/>;
  function reading(name:string,value:number|null){
    const readings={...result.readings};
    if(value===null){delete readings[name];if(name==='psi')delete readings.after;}
    else readings[name]=value;
    update({readings});
  }
  const visible=(Object.keys(tireSurfaces) as (keyof TireCoverage)[]).filter(part=>!(diy&&part==='inner'));
  const serious=visible.some(part=>surface[part]==='stop')||(result.readings.after??result.readings.psi)===0;
  const worn=treadZones.some(zone=>result.readings[zone]!==undefined&&result.readings[zone]<=guide.treadLimit);
  const video=useTreadVideo();
  const states=Object.fromEntries(corners.map(c=>[c,cornerState(session.work.results[key(c)],diy)]));
  const adjusted=result.readings.after!==undefined&&result.readings.after!==result.readings.psi;
  return <Stack sx={{maxWidth:850,mx:'auto',width:'100%'}}>
    <Box sx={{display:{xs:'block',md:'none'}}}><CornerStrip active={corner} onPick={readOnly?undefined:go} states={states}/></Box>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:'minmax(260px,1fr) minmax(330px,1.15fr)'},gap:{md:3},alignItems:'start'}}>
      <Box sx={{display:{xs:'none',md:'block'},position:'sticky',top:96}}>
        <WheelMap vehicle={session.vehicleId} active={corner} onPick={readOnly?undefined:go}
          statuses={Object.fromEntries(corners.map(c=>[c,states[c]?.text??'']))}/>
      </Box>
      <Box minWidth={0}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{mt:1.75}}>
          <Typography component="h1" sx={{fontSize:28,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.15}}>{cornerNames[corner]}</Typography>
          {!actionBar&&camera}
        </Stack>
        {serious?<Box mt={1.25}><Caution text="Don’t drive on a tire with a bulge, exposed cords, separated tread or no air."/></Box>
          :worn?<Box mt={1.25}><Caution text={`Tread at ${guide.treadLimit}/32 in or less. Replace the tire.`}/></Box>:null}
        <FieldLabel unit="/32 in" action={video.available&&<Box sx={{mr:-1}}>{video.button}</Box>}>Tread depth</FieldLabel>
        {video.sheet}
        <Box sx={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:1.25,mt:1}}>
          {treadZones.map(zone=><ReadingField key={zone} label={zone[0].toUpperCase()+zone.slice(1)} unit="/32" max={40} disabled={readOnly}
            value={result.readings[zone]??null} set={v=>reading(zone,v)}/>)}
        </Box>
        <Typography sx={{fontSize:13,color:'text.secondary',mt:.75}}>Replace at {guide.treadLimit}/32 in or less.</Typography>
        <FieldLabel unit="psi" action={target!==null&&<PressureTarget target={target} cold={result.readings.psi} after={result.readings.after} adjustable readOnly={readOnly} set={reading}/>}>Pressure</FieldLabel>
        {target===null&&session.status==='draft'&&<MissingPressure vehicle={session.vehicleId} setup={data.setup}/>}
        <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1.25,mt:1}}>
          <ReadingField label="Cold" unit="psi" max={100} disabled={readOnly} value={result.readings.psi??null} set={v=>reading('psi',v)}/>
          {showAfter&&<ReadingField label="After adjusting" unit="psi" max={100} disabled={readOnly||result.readings.psi===undefined} value={result.readings.after??null} set={v=>reading('after',v)}/>}
        </Box>
        {adjusted&&<Typography variant="body2" sx={{mt:1}}>
          After setting all four, <Link href={guide.ownerManual.url} target="_blank" rel="noreferrer">{session.vehicleId==='camry'?'initialize the TPWS':'calibrate the TPMS'}</Link>.
        </Typography>}
        <FieldLabel>Condition</FieldLabel>
        {visible.map(part=><Box key={part} sx={{mt:1.5}}>
          <Typography sx={{fontSize:14,fontWeight:550,color:'text.secondary'}}>{tireSurfaces[part]}</Typography>
          <SurfaceFinding label={tireSurfaces[part]} readOnly={readOnly}
            value={surface[part]} set={value=>update({tireCoverage:{...surface,[part]:value}})}/>
        </Box>)}
        <LinkRow title="How to check" thumb={references.PR0009.path} onClick={()=>setHowOpen(true)}/>
        <Stack direction="row" gap={1} alignItems="center" sx={{mt:1}}>
          <Button aria-expanded={showNotes} onClick={()=>setShowNotes(!showNotes)} startIcon={<EditNoteOutlined/>} sx={chipSx}>{result.notes?'Notes':'Note'}</Button>
          <Button aria-expanded={showPhotos} onClick={()=>showPhotos?setShowPhotos(false):openPhotos()} startIcon={<PhotoCameraOutlined/>} sx={chipSx}>
            Photos{stepPhotos>0&&<Box component="span" sx={{ml:.75,color:'text.secondary',fontVariantNumeric:'tabular-nums'}}>{stepPhotos}</Box>}
          </Button>
          <Box flex={1}/>
        </Stack>
        {showNotes&&<TextField label="Notes" multiline minRows={2} value={result.notes} disabled={readOnly} onChange={e=>update({notes:e.target.value})}
          slotProps={{htmlInput:{maxLength:5000}}} sx={{mt:1.25}}/>}
        <Box ref={photoPanel} sx={{mt:1.25}}>{showPhotos&&<PhotoPanel key={corner} row={session} existing={photos} readOnly={readOnly||editing} ready={flush} refresh={refresh}
          location={location} uploads={uploads}/>}</Box>
      </Box>
    </Box>
    <HowToCheck session={session} corner={corner} instance={currentInstance} open={howOpen} close={()=>setHowOpen(false)}/>
    {actionBar?.()}
  </Stack>;
}
