'use client';
// Quick card (round 4 frame B4): a job done without the walkthrough. The job's numbers lead, then one line per guide
// screen; the box ticks (saved on this device) and the name opens that screen's video, photos and lines in a sheet.
// Recording stays the owner's own act (Work completed); ticking lines records nothing.
import { useMemo,useState } from 'react';
import { ChevronRight,ImageOutlined,OndemandVideoOutlined } from '@mui/icons-material';
import { Box,ButtonBase,Checkbox,Stack,Typography } from '@mui/material';
import type { Session,Step } from '../domain/model';
import { currentStepGuide } from '../content/guided';
import { clipChapters,runClips,type ClipScreen } from '../content/step-clips';
import { SpecReading,specReading } from './common';
import { Sheet } from './sheet';
import { MaintenanceImages,stepGallery,type ShowView } from './maintenance-visuals';
import { Caution,StepChecklist,lineSpec } from './step-aids';
import { MediaSwitch,VideoStage,clock } from './step-clip';

type Procedure=Session['tasks'][number]['procedure'];

/** The job's guide screens as the draft would walk them (current guide wording), or as recorded once finished. */
export function quickSteps(session:Session,procedure:Procedure):Step[]{
  const ids=procedure.steps.map(step=>step.id);
  return procedure.steps.flatMap(step=>{
    const live=session.status==='draft'?currentStepGuide(session.vehicleId,procedure.id,step.id,ids):undefined;
    const guide=live?.guide??step.guide;
    return guide?[{...step,label:live?.label??step.label,guide}]:[];
  });
}

function useTicks(key:string){
  // Read once: the card renders only on the client, after the visit loads (and is keyed by its job).
  const [ticks,setTicks]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem(key)??'[]') as string[];}catch{return [];}});
  const toggle=(id:string)=>setTicks(current=>{
    const next=current.includes(id)?current.filter(item=>item!==id):[...current,id];
    try{localStorage.setItem(key,JSON.stringify(next));}catch{/* private mode: ticks last for this visit only */}
    return next;
  });
  return [ticks,toggle] as const;
}

export function QuickCard({session,procedure,readOnly}:{session:Session;procedure:Procedure;readOnly:boolean}){
  const steps=useMemo(()=>quickSteps(session,procedure),[session,procedure]);
  const [ticks,toggle]=useTicks(`quick:${session.id}:${procedure.id}`);
  const [open,setOpen]=useState<string|null>(null);
  const clips=useMemo(()=>runClips(session.vehicleId,steps.map(step=>({procedure:{id:procedure.id},step}) as ClipScreen)),[session.vehicleId,procedure.id,steps]);
  const specs=[...new Set(steps.flatMap(step=>step.guide!.specs.map(spec=>spec.text)))];
  const numbers=specs.filter(text=>!!lineSpec(text)),others=specs.filter(text=>!lineSpec(text));
  const shown=steps.find(step=>step.id===open);
  if(!steps.length)return null;
  return <Stack gap={1.5}>
    {numbers.length>0&&<Box sx={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(104px, 1fr))',gap:1}}>
      {numbers.map(text=><SpecReading key={text} text={text} compact/>)}
    </Box>}
    {others.length>0&&<Box>{others.map(text=><Typography key={text} sx={{fontSize:15,color:'text.secondary',lineHeight:1.45}}>{text}</Typography>)}</Box>}
    <Box component="ol" aria-label="Steps" sx={{m:0,p:0,listStyle:'none'}}>
      {steps.map((step,index)=>{
        const done=ticks.includes(step.id),video=clips[index]?.length>0;
        return <Stack component="li" key={step.id} direction="row" alignItems="center" sx={{minHeight:60,borderBottom:1,borderColor:'divider'}}>
          <Checkbox checked={done} disabled={readOnly} onChange={()=>toggle(step.id)} slotProps={{input:{'aria-label':`${step.label} done`}}} sx={{ml:-1.25,p:1.25}}/>
          <ButtonBase onClick={()=>setOpen(step.id)} aria-haspopup="dialog"
            sx={{flex:1,minWidth:0,minHeight:60,justifyContent:'flex-start',textAlign:'left',gap:1,pl:.25}}>
            <Typography sx={{flex:1,fontSize:17,lineHeight:1.35,color:done?'text.secondary':'text.primary'}}>{step.label}</Typography>
            {video?<OndemandVideoOutlined aria-label="Video" sx={{color:'text.secondary',fontSize:20}}/>:<ImageOutlined aria-label="Photos" sx={{color:'text.secondary',fontSize:20}}/>}
            <ChevronRight aria-hidden sx={{color:'text.secondary'}}/>
          </ButtonBase>
        </Stack>;
      })}
    </Box>
    <Sheet name="quick-step" open={!!shown} close={()=>setOpen(null)} title={shown?.label}>
      {shown&&<QuickStep key={shown.id} session={session} procedure={procedure} step={shown} clips={clips[steps.indexOf(shown)]??[]}/>}
    </Sheet>
  </Stack>;
}

/** One guide screen in the sheet: its video (or photos), warning and lines, each line playing from its chapter. */
function QuickStep({session,procedure,step,clips}:{session:Session;procedure:Procedure;step:Step;clips:ReturnType<typeof runClips>[number]}){
  const guide=step.guide!;
  const [failed,setFailed]=useState(false);
  const [media,setMedia]=useState<'video'|'photos'>();
  const [playing,setPlaying]=useState<string|null>(null);
  const [moving,setMoving]=useState(false);
  const [videoOpen,setVideoOpen]=useState(false);
  const [show,setShow]=useState<ShowView>();
  const hasVideo=clips.length>0&&!failed;
  const mode=media??(hasVideo?'video':'photos');
  const checklist=guide.checklist??[];
  const lines=checklist.flatMap(line=>typeof line!=='string'&&line.from?[{label:line.label,from:line.from}]:[]);
  const chapters=hasVideo?clipChapters(clips,lines):[];
  const labelOf=(line:(typeof checklist)[number])=>typeof line==='string'?line:line.label;
  const times=mode==='video'&&chapters.length?checklist.map(line=>{const chapter=chapters.find(row=>row.title===labelOf(line));return chapter?clock(chapter.at):undefined;}):undefined;
  // The line the video has reached stays open while Photos is shown; only the video's own view marks it.
  const reachedLine=videoOpen&&playing?checklist.findIndex(line=>labelOf(line)===playing):-1;
  const playingLine=mode==='video'?reachedLine:-1;
  const photos=stepGallery(session.vehicleId,procedure.id,step,guide).count;
  const lowOilLife=session.work.oilLife!==null&&session.work.oilLife<=15;
  const stop=guide.stop&&!(lowOilLife&&/^Oil life above 15%/.test(guide.stop))?guide.stop:null;
  const showLine=(index:number)=>{
    const line=checklist[index];
    const view=typeof line==='string'?undefined:line?.views?.[0];
    setShow({view:view??'',label:labelOf(line),from:typeof line==='string'?[]:line?.from??[],at:Date.now()});
  };
  // Specs on no line (the checklist shows the rest at their line).
  const onLines=new Set(checklist.flatMap(line=>typeof line==='string'?[]:(line.specs??[]).filter(text=>!!lineSpec(text))));
  const rest=guide.specs.filter(spec=>!onLines.has(spec.text)&&specReading(spec.text));
  return <Stack gap={1.5} sx={{pb:1}}>
    {hasVideo&&photos>0&&<MediaSwitch value={mode} set={setMedia} photos={photos}/>}
    <Box sx={{position:'relative',mx:-2,overflow:'hidden'}}>
      {hasVideo&&<VideoStage clips={clips} lines={lines} request={show} onChapter={setPlaying} onMoving={setMoving} onOpen={setVideoOpen} failed={()=>setFailed(true)} hidden={mode!=='video'}/>}
      {!(mode==='video'&&hasVideo)&&<Box sx={{px:2}}><MaintenanceImages vehicle={session.vehicleId} taskId={procedure.id} step={step} guide={guide} variant="step" show={show}/></Box>}
    </Box>
    {stop&&<Caution text={stop}/>}
    {rest.length>0&&<Box sx={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(150px, 1fr))',gap:1}}>{rest.map(spec=><SpecReading key={spec.text} text={spec.text}/>)}</Box>}
    {checklist.length>0&&<StepChecklist items={checklist} onShow={showLine} times={times} playing={playingLine} moving={moving} follow={reachedLine} storageKey={`checklist:${session.id}:${procedure.id}:${step.id}:quick`}/>}
  </Stack>;
}
