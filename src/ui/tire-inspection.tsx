'use client';
// One tire corner on one stacked screen (UI overhaul §4.6, mockup frame 10): the corner strip, tread depth, cold pressure and
// condition rows. A surface left unselected stays "not inspected"; How to check holds the method and the reference photos.
import { useState,type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Box,Link,Stack,TextField,Typography } from '@mui/material';
import { wheelGuide } from '../content/wheels';
import references from '../content/wheel-photo-assets.json';
import { conditions, resultKey, type Photo, type Result, type Session } from '../domain/model';
import { cornerNames, corners, type Corner } from '../domain/rotation';
import { blankCoverage, missingTireChecks, tireInstance, tireStep, tireSurfaces, tireTarget, type TireCoverage } from '../domain/tire-inspection';
import { request,type Overview } from './api';
import { ChoiceChips,LinkRow,NotePhotos,Reveal,SurfaceFinding,usePhotoPanel } from './common';
import { PhotoPanel,StepCamera,usePhotoUploads } from './photos';
import { Sheet } from './sheet';
import { Caution } from './step-aids';
import { MarkRest,PressureRow,RowTitle,rowLine,TreadRow,Verdict } from './tire-rows';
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

function ReferencePhoto({id,alt}:{id:ReferenceId;alt:string}){
  const item=references[id];
  const [missing,setMissing]=useState(false);
  return missing?<Typography variant="body2" color="text.secondary"><Link href={item.sourcePage} target="_blank" rel="noreferrer">Reference photo</Link></Typography>:
    <Box component="img" src={item.path} alt={alt} onError={()=>setMissing(true)} loading="lazy"
      sx={{display:'block',width:'100%',height:{xs:180,sm:220},objectFit:'contain',bgcolor:'action.hover',borderRadius:'12px'}}/>;
}

/** How to check: gauge placement, cold pressure and the wear and damage examples, with this tire's earlier photo beside them. */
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
  const [showNotes,setShowNotes]=useState(!!result.notes);
  const {showPhotos,photoPanel,photosShown,openPhotos,togglePhotos}=usePhotoPanel();
  const uploads=usePhotoUploads({row:session,ready:flush,refresh});
  const key=(c:Corner)=>resultKey('tires',tireStep,cornerNames[c]);
  const surface=result.tireCoverage??blankCoverage;
  const currentInstance=tireInstance(session,cornerNames[corner]);
  const location={task:'tires',step:tireStep,position:cornerNames[corner],instance:currentInstance};
  const stepPhotos=photos.filter(photo=>photo.kind==='photo'&&photo.task==='tires'&&photo.position===cornerNames[corner]).length;
  const camera=!readOnly&&!editing&&<StepCamera label="Take a photo of this tire" count={stepPhotos}
    onFiles={files=>{if(files.length){uploads.add(files,location);openPhotos();}}}/>;
  const visible=(Object.keys(tireSurfaces) as (keyof TireCoverage)[]).filter(part=>!(diy&&part==='inner'));
  const serious=visible.some(part=>surface[part]==='stop')||(result.readings.after??result.readings.psi)===0;
  const unset=visible.filter(part=>surface[part]==='unseen');
  const states=Object.fromEntries(corners.map(c=>[c,cornerState(session.work.results[key(c)],diy)]));
  const adjusted=result.readings.after!==undefined&&result.readings.after!==result.readings.psi;
  return <Stack sx={{maxWidth:760,mx:'auto',width:'100%'}}>
    <Box sx={{display:{xs:'block',md:'none'}}}><CornerStrip vehicle={session.vehicleId} active={corner} onPick={readOnly?undefined:go} states={states}/></Box>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:'minmax(260px,1fr) minmax(330px,1.15fr)'},gap:{md:3},alignItems:'start'}}>
      <Box sx={{display:{xs:'none',md:'block'},position:'sticky',top:96}}>
        <WheelMap vehicle={session.vehicleId} active={corner} onPick={readOnly?undefined:go}
          statuses={Object.fromEntries(corners.map(c=>[c,states[c]?.text??'']))}/>
      </Box>
      <Box minWidth={0}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{mt:{xs:2,md:0}}}>
          <Typography component="h1" sx={{fontSize:26,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.15}}>{cornerNames[corner]} tire</Typography>
          {!actionBar&&camera}
        </Stack>
        <Box component="ul" sx={{listStyle:'none',m:0,p:0,mt:1,'& > li:last-of-type':{borderBottom:0}}}>
          <TreadRow vehicle={session.vehicleId} result={result} readOnly={readOnly} update={update}/>
          <PressureRow vehicle={session.vehicleId} result={result} readOnly={readOnly} update={update} target={target} setup={data.setup} open={session.status==='draft'}
            note={adjusted&&<Typography variant="body2" sx={{mt:1}}>
              After setting all four, <Link href={guide.ownerManual.url} target="_blank" rel="noreferrer">{session.vehicleId==='camry'?'initialize the TPWS':'calibrate the TPMS'}</Link>.
            </Typography>}/>
          {visible.map(part=><Box component="li" key={part} sx={rowLine}>
            <Stack direction="row" alignItems="center" gap={1} sx={{minHeight:48}}>
              <RowTitle>{tireSurfaces[part]}</RowTitle>
              {readOnly?<SurfaceFinding label={tireSurfaces[part]} readOnly value={surface[part]} set={()=>{}}/>:
                <Verdict part={tireSurfaces[part]} readOnly={false} value={surface[part]} set={value=>update({tireCoverage:{...surface,[part]:value}})}/>}
            </Stack>
          </Box>)}
        </Box>
        {serious&&<Box mt={2}><Caution text="Don’t drive on a tire with a bulge, exposed cords, separated tread or no air."/></Box>}
        {!readOnly&&!editing&&unset.length>0&&<MarkRest onClick={()=>update({tireCoverage:{...surface,...Object.fromEntries(unset.map(part=>[part,'clear']))}})}/>}
        <LinkRow title="How to check" thumb={references.PR0009.path} onClick={()=>setHowOpen(true)}/>
        <Box mt={2}><NotePhotos noted={!!result.notes} notesOpen={showNotes} toggleNotes={()=>setShowNotes(!showNotes)}
          photos={stepPhotos} photosOpen={showPhotos} togglePhotos={togglePhotos}/></Box>
        <Reveal open={showNotes}><TextField fullWidth label="Notes" multiline minRows={2} value={result.notes} disabled={readOnly} onChange={e=>update({notes:e.target.value})}
          slotProps={{htmlInput:{maxLength:5000}}}/></Reveal>
        <Reveal open={showPhotos} panel={photoPanel} entered={photosShown}><PhotoPanel key={corner} row={session} existing={photos} readOnly={readOnly||editing} ready={flush} refresh={refresh}
          location={location} uploads={uploads}/></Reveal>
      </Box>
    </Box>
    <HowToCheck session={session} corner={corner} instance={currentInstance} open={howOpen} close={()=>setHowOpen(false)}/>
    {actionBar?.()}
  </Stack>;
}
