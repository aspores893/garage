'use client';
import {MissingPressure} from './setup-hint';
// One guided walkthrough step (any task without a dedicated workspace). Research-guided steps (step.guide) show their
// spec, stop condition, vehicle references and condition cues in the step.
import { useMemo,useRef,useState,type ReactNode,type RefObject } from 'react';
import { Block,Check,Close,EditNoteOutlined,ErrorOutlineRounded,HandymanOutlined,ChevronRight,PhotoCameraOutlined,WarningAmberRounded } from '@mui/icons-material';
import { Alert,Box,Button,Stack,TextField,Typography } from '@mui/material';
import { conditions,type Condition,type Photo,type Result,type Session } from '../domain/model';
import { sources } from '../content/sources';
import { catalog } from '../content/catalog';
import { fieldGuide } from '../content/field-guide';
import { guidedStepExtras } from '../content/guided';
import { clipChapters,runClips,type ClipScreen } from '../content/step-clips';
import { observationStep } from '../domain/walkthrough';
import { hondaCodes,parseMinder,resettable } from '../domain/schedule';
import { supplyKey,supplyNames,type SupplyKey } from '../domain/supplies';
import { lastUsed } from '../domain/stock';
import { positionLabel } from '../domain/labels';
import { applicablePressures } from '../domain/tire-inspection';
import { liveStep,lowerFirst,type journeySteps } from './journey-steps';
import { useNeeds } from './needs';
import type { Overview } from './api';
import { shortDate } from './history-visit';
import { ChoiceChips,ConditionChip,NumberField,Segmented,SpecReadings,specReading } from './common';
import { Sheet } from './sheet';
import { PhotoPanel,StepCamera,usePhotoUploads } from './photos';
import { GuideManual } from './planner';
import { SourceRow } from './manual-page';
import { sectionCitation } from '../content/manual-pages';
import { MaintenanceImages,StepInstructions,stepGallery,type ShowView } from './maintenance-visuals';
import { Caution,StepChecklist,StepTimer,lineSpec } from './step-aids';
import { StepKitList } from './journey';
import { MediaSwitch,VideoStage,clock } from './step-clip';

type JourneyStep=ReturnType<typeof journeySteps>[number];
const chipSx={minHeight:44,px:1.75,pl:1.5,borderRadius:'11px',border:1,borderColor:'divider',bgcolor:'background.paper',color:'text.primary',fontSize:15,fontWeight:600} as const;
const roadPositions=['Left front','Right front','Left rear','Right rear'];

/** Pressed-state styling for a neutral choice (Not inspected, Not applicable, Not done): a muted outline until pressed. */
export const neutralSx=(selected:boolean)=>selected?{bgcolor:conditions.gray.tone,color:'common.white','&:hover':{bgcolor:conditions.gray.tone}}:
  {borderColor:'divider',color:'text.primary'};

function readingAdvice(vehicle:Session['vehicleId'],task:string,readings:Result['readings']){
  const lines:string[]=[];
  if(task==='tires'){
    const depths=['inner','center','outer'].flatMap(key=>readings[key]===undefined?[]:[readings[key]]);
    if(depths.length)lines.push(Math.min(...depths)<=2?'At least one groove is at 2/32 in or less. Replace the tire.':'All grooves are above 2/32 in. Check for uneven wear and sidewall damage.');
  }
  if(task==='brakes'){
    const pads=[readings.inner,readings.outer].filter(n=>n!==undefined);
    if(vehicle==='camry'&&pads.length)lines.push(Math.min(...pads)<=1?'A pad is at or below the 1.0 mm wear limit.':'The pad lining is above the 1.0 mm wear limit.');
    if(readings.rotor!==undefined)lines.push('Compare the rotor thickness with the minimum stamped on the rotor or listed in the factory manual.');
  }
  if(task==='battery'&&readings.cca!==undefined)lines.push('Compare the CCA reading with the rating on the battery label and the tester’s result.');
  return lines;
}

/** Owner-facing name of a research source register, e.g. "T-OM: pp438,447–448" → "Toyota owner’s manual pp438,447–448". */
export function shortSource(section:string){
  const [register,...rest]=section.split(':');
  const where=rest.join(':').trim();
  const make=register.startsWith('T')?'Toyota':'Honda';
  const name=/-OM$/.test(register)?`${make} owner’s manual`:register==='H-SPEC'?'Honda specifications':`${make} service information`;
  return /^(printed )?pp?\d/.test(where)?`${name} ${where.replace(/^printed /,'')}`:name;
}

/** Old step positions shown as buttons for legacy multi-position steps (tires and brakes snapshots). */
function PositionButtons({session,current,procedureId,goStep,steps}:{session:Session;current:string;procedureId:string;goStep:(n:number)=>void;steps:JourneyStep[]}){
  if(!roadPositions.includes(current))return null;
  return <Box aria-label="Vehicle wheel positions" sx={{display:'grid',gridTemplateColumns:'1fr 74px 1fr',gap:.7,alignItems:'center',maxWidth:360,mx:'auto'}}>
    {roadPositions.map((position,i)=>{
      const target=steps.findIndex(step=>step.procedure.id===procedureId&&step.position===position);
      const saved=target>=0&&session.work.results[steps[target].key]?.done;
      return <Button key={position} size="small" variant={current===position?'contained':'outlined'} color={saved?'success':'primary'} aria-pressed={current===position} onClick={()=>target>=0&&goStep(target)} sx={{gridColumn:i%2===0?1:3,gridRow:i<2?1:3,minHeight:48}}>{position}{saved?' ✓':''}</Button>;
    })}
    <Box aria-hidden sx={{gridColumn:2,gridRow:'1 / 4',height:112,border:'2px solid',borderColor:'divider',borderRadius:'34% 34% 25% 25%',position:'relative','&::before':{content:'"FRONT"',position:'absolute',top:6,width:'100%',textAlign:'center',fontSize:9,color:'text.secondary'}}}/>
  </Box>;
}

/** What the last service of this car used for the supplies a step uses (work.stockUsed), or the owner's own setup note. */
function SavedFitment({data,keys}:{data:Overview;keys:string[]}){
  const setup=data.setup;
  if(!keys.length)return null;
  const notes:Partial<Record<string,string>>={'engine-oil':setup?.oil,'oil-filter':setup?.oilFilter,'battery-12v':setup?.battery};
  const lines=keys.flatMap(key=>{
    const name=supplyNames[key as SupplyKey]??key;
    const used=supplyKey.safeParse(key).success?lastUsed(data.sessions,data.vehicle.id,key as SupplyKey):undefined;
    if(used)return [`${name}: ${used.item.name}`];
    return notes[key]?[`${name}: ${notes[key]}`]:[];
  });
  if(!lines.length)return null;
  return <Box sx={{borderLeft:3,borderColor:'primary.main',pl:1.25}}>
    <Typography variant="caption" fontWeight={750} color="text.secondary">Last used</Typography>
    {lines.map(line=><Typography key={line} variant="body2">{line}</Typography>)}
  </Box>;
}

/** The Minder code this service answers and which of its items can be reset from the work done so far. */
function MinderStatus({model,data}:{model:Session;data:Overview}){
  // An open visit answers the code still left, as its title does: an item another visit finished is not still to do.
  const left=useNeeds(model.vehicleId).data?.minder?.rawCode.trim();
  const code=model.work.code.trim()&&(model.status==='draft'&&left||model.work.code.trim());
  let items:string[]=[];
  try{items=code?parseMinder(code):[];}catch{items=[];}
  const ready=code?resettable(code,model.work.taskStates):[];
  const waiting=items.filter(item=>!ready.includes(item));
  const latest=data.minder;
  if(!code)return <Box sx={{borderLeft:3,borderColor:'warning.main',pl:1.25}}>
    <Typography variant="body2" fontWeight={700}>No Minder code for this visit</Typography>
    {latest&&<Typography variant="body2" color="text.secondary">Last seen {latest.rawCode||'no code'}{latest.oilLifePct!==null?`, oil life ${latest.oilLifePct}%`:''} on {shortDate(latest.observedOn)}</Typography>}
    <Typography variant="body2" color="text.secondary">Reset only the items you completed.</Typography>
  </Box>;
  const states=model.work.taskStates;
    const title=(task:string)=>model.tasks.find(row=>row.procedure.id===task)?.procedure.title??catalog.crv[task]?.title??task;
  const describe=(item:string)=>hondaCodes[item].filter(task=>!(states[task]==='done'||task==='oil'&&states['oil-filter']==='done')).map(title).reduce<string[]>((all,name,index,names)=>
    names.length>4&&index===3?[...all,`${names.length-3} more`]:names.length>4&&index>3?all:[...all,index?lowerFirst(name):name],[]).join(', ');
  return <Box sx={{borderLeft:3,borderColor:'primary.main',pl:1.25}}>
    <Typography variant="body2" fontWeight={700}>Minder {code}{model.work.oilLife!==null?`, oil life ${model.work.oilLife}%`:''}</Typography>
    <Typography variant="body2">{ready.length?`Ready to reset: ${ready.join(', ')}`:'Nothing ready to reset yet'}</Typography>
    {waiting.length>0&&<><Typography variant="body2" color="text.secondary">Reset each item once all its work is done. Still to do:</Typography>
      <Box component="ul" sx={{m:0,mt:.5,p:0,listStyle:'none',display:'grid',gap:.5}}>{waiting.map(item=><Typography key={item} component="li" variant="body2" color="text.secondary"
        sx={{display:'grid',gridTemplateColumns:'1.5em 1fr'}}><Box component="span" sx={{fontWeight:700,color:'text.primary'}}>{item}</Box><span>{describe(item)}</span></Typography>)}</Box></>}
  </Box>;
}

export type GuidedStepProps={
  model:Session;data:Overview;current:JourneyStep;steps:JourneyStep[];goStep:(n:number)=>void;
  found:Result;viewOnly:boolean;editing?:boolean;photos:Photo[];flush:()=>Promise<boolean>;refresh:()=>Promise<unknown>;
  heading:RefObject<HTMLHeadingElement|null>;validationMessage:string;
  changeResult:(fn:(value:Result)=>Result)=>void;chooseCondition:(value:Condition)=>void;
  /** Suffix on the Acceptable button when choosing it also saves the step (" & next"). */
  concerning:boolean;
  previous?:{date:string;result:Result};
  /** above: the screen's answer, pinned over Next. */actionBar?:(above?:ReactNode)=>ReactNode;
  /** Step-specific interaction (the guided rotation's wheel map). */
  extra?:ReactNode;
  /** The job name, its screen count and Skip: under the video (round 4 frame B1). */
  jobRow?:ReactNode;
};

export function GuidedStep({model,data,current,steps,goStep,found,viewOnly,editing,photos,flush,refresh,heading,validationMessage,changeResult,chooseCondition,
  concerning,previous,actionBar,extra,jobRow}:GuidedStepProps){
  const [showNotes,setShowNotes]=useState(!!editing&&!!(found.notes||found.followUp));
  const [showPhotos,setShowPhotos]=useState(false);
  const [showReference,setShowReference]=useState(false);
  const [kit,setKit]=useState<'kit'|'cues'|null>(null);
  const [media,setMedia]=useState<'video'|'photos'>();
  const [videoOpen,setVideoOpen]=useState(false);
  const [videoFailed,setVideoFailed]=useState(false);
  const [playing,setPlaying]=useState<string|null>(null);
  const [openSpec,setOpenSpec]=useState<string|null>(null);
  const photoPanel=useRef<HTMLDivElement>(null);
  const uploads=usePhotoUploads({row:model,ready:flush,refresh});
  const {procedure,step,position}=current;
  const [show,setShow]=useState<ShowView>();
  const visitClips=useMemo(()=>runClips(model.vehicleId,steps as unknown as ClipScreen[]),[model.vehicleId,steps]);
  const live=model.status==='finished'?undefined:liveStep(model,current);
  const guided=live?.guide??step.guide;
  const instruction=live?.instruction??step.instruction;
  // Drafts saved before per-step lists existed have neither field.
  const needParts=guided?.parts??[],needTools=guided?.tools??[];
  const direction=(model.work.rotation?.plan.setup??data.setup)?.direction;
  const savedPattern=model.status==='draft'&&model.vehicleId==='crv'&&procedure.id==='rotate'&&step.id==='plan-pattern'&&direction&&direction!=='unknown';
  const lines=savedPattern?[]:guided?.checklist??[];
  // A screen with one line shows what the line holds: its actions as the rows, else its text. The line's own name would
  // only repeat the title (owner, 2026-12-14: "lower the car has a step lower the car").
  const lone=lines.length===1&&typeof lines[0]!=='string'?lines[0]:undefined;
  const checklist:typeof lines=!lone?lines:lone.items?.length?lone.items.map((item,index)=>({...item,from:lone.from,views:lone.views,
    ...(index===0&&lone.stop&&{stop:lone.stop})})):[];
  const loneText=savedPattern?(direction==='directional'?'Keep directional tires on the same side. Swap front and rear.':'Move the front tires straight back. Cross the rear tires to the opposite front corners.')
    :lone&&!lone.items?.length?lone.detail:undefined;
  // A lone line with no actions or text of its own (a line split off a longer step) is the whole screen: show its name
  // when the title doesn't already say it, never the full step it came from (spec triage 2026-12-21: the CR-V
  // differential's first screen listed every raise and drain action).
  const loneBare=!savedPattern&&!!lone&&!lone.items?.length&&!lone.detail;
  // A timer that belongs to one line of a built screen sits in that line (owner review 2026-12-12: the dipstick wait
  // trailed the screen after "Cap on").
  const timer=guided?.timer?<StepTimer seconds={guided.timer.seconds} label={guided.timer.label} storageKey={`timer:${model.id}:${procedure.id}:${step.id}`}/>:null;
  const timerLine=guided?.timer?.from?checklist.findIndex(item=>typeof item!=='string'&&!!(item.detail||item.items?.length)&&!!item.from?.includes(guided.timer!.from!)):-1;
  // The revised Camry actions have a different order. Keep older ticks from carrying over by index.
  const revisedCoolantChecklist=!!live&&model.vehicleId==='camry'&&['engine-coolant','inverter'].includes(procedure.id);
  // The Minder's "above 15%" warning only applies while oil life is above 15% (or unknown).
  const lowOilLife=model.work.oilLife!==null&&model.work.oilLife<=15;
  const stopNote=guided?.stop&&!(lowOilLife&&/^Oil life above 15%/.test(guided.stop))?guided.stop:null;
  const extras=guidedStepExtras(model.vehicleId,procedure.id,step.id);
  const guide=fieldGuide(model.vehicleId,procedure);
  const isInspection=procedure.action==='inspect';
  const observation=isInspection&&observationStep(step);
  const at=steps.indexOf(current);
  const repeatedPosition=!current.split&&!current.part&&steps.slice(0,at).some(row=>row.procedure.id===procedure.id&&row.step.id===step.id);
  const reference=!repeatedPosition||showReference;
  const legacyPressure=data.setup?applicablePressures(data.setup):null;
  const storedPressure=(position.toLowerCase().includes('front')?legacyPressure?.frontPsi:legacyPressure?.rearPsi)??null;
  const legacyOil=!guided&&['oil','oil-filter'].includes(procedure.id);
  const stepPhotos=photos.filter(p=>p.kind==='photo'&&p.task===procedure.id&&p.step===step.id&&p.position===position).length;
  const openPhotos=()=>{setShowPhotos(true);requestAnimationFrame(()=>photoPanel.current?.scrollIntoView({behavior:'smooth',block:'center'}));};
  const photoLocation={task:procedure.id,step:step.id,position};
  const camera=!viewOnly&&!editing&&<StepCamera label="Take a photo of this step" count={stepPhotos} overPhoto={!actionBar}
    onFiles={files=>{if(files.length){uploads.add(files,photoLocation);openPhotos();}}}/>;
  // The clips of this screen's lines, each played on one screen of the run (src/content/step-clips.ts runClips).
  const screenIndex=steps.indexOf(current);
  const clips=(screenIndex>=0?visitClips[screenIndex]:runClips(model.vehicleId,[current as unknown as ClipScreen])[0])??[];
  // Watch-along (round 4 frames B1 to B3): the screen's video leads; a Video / Photos switch shows the photos instead.
  // Each checklist line is a chapter: tapping it plays from there (or shows its photo), and the line playing is lit.
  const gallery=stepGallery(model.vehicleId,procedure.id,step,guided,position);
  const hasVideo=clips.length>0&&!videoFailed;
  const mode=media??(hasVideo?'video':'photos');
  const chapterLines=checklist.flatMap(line=>typeof line!=='string'&&line.from?[{label:line.label,from:line.from}]:[]);
  const chapters=hasVideo?clipChapters(clips,chapterLines):[];
  const labelOf=(line:(typeof checklist)[number])=>typeof line==='string'?line:line.label;
  // Rows taken from one line share its one chapter, so they show no times.
  const times=mode==='video'&&chapters.length&&!lone?checklist.map(line=>{const chapter=chapters.find(row=>row.title===labelOf(line));return chapter?clock(chapter.at):undefined;}):undefined;
  const playingLine=mode==='video'&&videoOpen&&playing?checklist.findIndex(line=>labelOf(line)===playing):-1;
  const photosView=<MaintenanceImages key={current.part??current.key} vehicle={model.vehicleId} taskId={procedure.id} step={step} guide={guided}
    variant="step" overlay={actionBar?undefined:camera} show={show}/>;
  const referenceImages=hasVideo?<Stack gap={1.25}>
    {gallery.count>0&&<MediaSwitch value={mode} set={setMedia} photos={gallery.count}/>}
    <Box sx={{position:'relative',mx:{xs:-2,sm:0},borderRadius:{sm:1.5},overflow:'hidden'}}>
      <VideoStage clips={clips} lines={chapterLines} request={show} onChapter={setPlaying} hidden={mode!=='video'}
        onOpen={setVideoOpen} failed={()=>setVideoFailed(true)}/>
      {mode!=='video'&&<Box sx={{px:{xs:2,sm:0}}}>{photosView}</Box>}
    </Box>
  </Stack>:photosView;
  const showLine=(index:number)=>{
    const line=checklist[index];
    const view=typeof line==='string'?undefined:line?.views?.[0];
    setShow({view:view??'',label:typeof line==='string'?line:line?.label,from:typeof line==='string'?[]:line?.from??[],at:Date.now()});
  };
  const title=live?.label??step.label;
  // The location line only when it adds something: a position, or a place the title doesn't already name.
  // A position line only (Left front, …); the photo shows where the part is.
  const where=!roadPositions.includes(position)&&position!=='Vehicle'?positionLabel(position):'';
  const cues=guided?.normal||guided?.trouble?<Box sx={{borderLeft:2,borderColor:'divider',pl:1.25}}>
    {guided.normal&&<><Typography variant="caption" display="block" fontWeight={750} color="success.main">Normal</Typography><Typography variant="body2">{guided.normal}</Typography></>}
    {guided.trouble&&<><Typography variant="caption" display="block" fontWeight={750} color="error.main" mt={guided.normal?.5:0}>Signs of trouble</Typography><Typography variant="body2">{guided.trouble}</Typography></>}
  </Box>:null;
  // Specs that sit on a line show there; the rest stay as readings under the title.
  const onLines=new Set(checklist.flatMap(line=>typeof line==='string'?[]:(line.specs??[]).filter(text=>!!lineSpec(text))));
  const rowSpecs=(guided?.specs??[]).filter(row=>!onLines.has(row.text));
  const plural=(count:number,word:string)=>`${count} ${word}${count===1?'':'s'}`;
  const kitTitle=needTools.length&&needParts.length?'Tools and parts':needTools.length?'Tools':'Parts';
  const counts=[needTools.length&&plural(needTools.length,'tool'),needParts.length&&plural(needParts.length,'part')].filter(Boolean).join(' and ');
  const spec=guided?.specs.find(row=>row.text===openSpec);
  return <Stack gap={1}>
    <Box>
      {reference&&referenceImages}
      {jobRow}
    </Box>
    <Box>
      <Typography component="h1" ref={heading} tabIndex={-1} sx={{mt:jobRow?-1:0,fontSize:'clamp(23px,6.4vw,25px)',fontWeight:710,letterSpacing:'-.032em',lineHeight:1.16,scrollMarginTop:90,outline:'none'}}>{title}</Typography>
      {where&&<Typography sx={{fontSize:15,color:'text.secondary',mt:.5}}>{where}</Typography>}
    </Box>
    <PositionButtons session={model} current={position} procedureId={procedure.id} goStep={goStep} steps={steps}/>
    {stopNote&&<Caution text={stopNote}/>}
    {counts&&<Button onClick={()=>setKit('kit')} aria-haspopup="dialog" startIcon={<HandymanOutlined/>} endIcon={<ChevronRight/>}
      sx={{justifyContent:'start',width:'100%',minHeight:46,px:0,mt:.25,borderRadius:0,borderBlock:'1px solid',borderColor:'divider',
        color:'text.secondary',fontSize:14,fontWeight:560,'& .MuiButton-startIcon':{ml:0},'& .MuiButton-endIcon':{ml:'auto',mr:0},
        '& .MuiSvgIcon-root':{fontSize:18}}}>{counts}</Button>}
    {cues&&!observation&&<Button onClick={()=>setKit('cues')} startIcon={<ErrorOutlineRounded/>} aria-haspopup="dialog"
      sx={{...chipSx,alignSelf:'start'}}>{guided?.trouble?'Signs of trouble':'What’s normal'}</Button>}
    {rowSpecs.length>0&&<SpecReadings specs={rowSpecs.map(row=>row.text)} open={setOpenSpec}/>}
    {/* A checklist is the step's text split into actions; showing both repeats it. */}
    {reference&&loneText&&<StepInstructions instruction={loneText}/>}
    {reference&&loneText&&lone?.stop&&<Caution text={lone.stop}/>}
    {reference&&loneBare&&lone!.label!==title&&<StepInstructions instruction={lone!.label+'.'}/>}
    {reference&&!loneText&&!loneBare&&(checklist.length?<StepChecklist items={checklist} onShow={showLine} times={times} playing={playingLine} slot={timerLine>=0?{index:timerLine,node:timer}:undefined} storageKey={`checklist:${model.id}:${procedure.id}:${step.id}:${position}${revisedCoolantChecklist?':3':''}${guided?.from?':screen':''}${current.split?':'+current.split:''}${current.covers?.length?':run':''}${current.part?':v'+current.part:''}${lone?':lone':''}`}/>
      :<StepInstructions instruction={instruction} fallback={guided?.fallback}/>)}
    {guided?<>
      {(timerLine<0||!reference)&&timer}
      <SavedFitment data={data} keys={extras?.fitment??[]}/>
      {extras?.context==='minder-code'&&model.vehicleId==='crv'&&<MinderStatus model={model} data={data}/>}
      {extra}
      {observation&&cues}
    </>:<>
      {step.id==='prepare'&&legacyOil&&<Stack direction="row" flexWrap="wrap" gap={1}>
        <Button href={model.vehicleId==='camry'?sources.F.url:guide.url??sources.H.url} target="_blank" rel="noreferrer">Oil change procedure</Button>
        <Button href={model.vehicleId==='camry'?sources.L.url:sources.HT.url} target="_blank" rel="noreferrer">Lift and support points</Button>
      </Stack>}
      {procedure.id==='tires'&&(storedPressure!==null?<Typography variant="body2" fontWeight={700}>Cold pressure target {storedPressure} psi</Typography>:
        model.status==='draft'&&<MissingPressure vehicle={model.vehicleId} setup={data.setup}/>)}
      {data.setup&&<>
        {legacyOil&&step.id==='prepare'&&<SavedFitment data={data} keys={procedure.id==='oil-filter'?['engine-oil','oil-filter']:['engine-oil']}/>}
        {procedure.id==='battery'&&<SavedFitment data={data} keys={['battery-12v']}/>}</>}
      {repeatedPosition&&!showReference?<Button onClick={()=>setShowReference(true)} sx={{alignSelf:'start'}}>Inspection guide</Button>:
        <GuideManual vehicle={model.vehicleId} item={procedure}/>}
      {extra}
      {guide.cues&&isInspection&&reference&&<Box sx={{borderLeft:2,borderColor:'divider',pl:1.25}}>
        <Typography variant="caption" display="block" fontWeight={750} color="success.main">Normal</Typography><Typography variant="body2">{guide.cues[1]}</Typography>
        <Typography variant="caption" display="block" fontWeight={750} color="error.main" mt={.5}>Signs of trouble</Typography><Typography variant="body2">{guide.cues[2]}</Typography>
      </Box>}
      {isInspection&&procedure.specs.length>0&&!['tires','brakes'].includes(procedure.id)&&<SpecReadings specs={procedure.specs.map(row=>row.text)}/>}
    </>}
    {observation&&previous&&<Typography variant="body2" color="text.secondary">Last checked {shortDate(previous.date)}: {conditions[previous.result.status].label}</Typography>}
    {validationMessage&&<Alert severity="warning">{validationMessage}</Alert>}
    {step.measures.length>0&&<Box>
      <Typography component="h2" variant="h6">Measurements</Typography>
      {procedure.id==='brakes'&&model.vehicleId==='camry'&&found.readings.inner===undefined&&found.readings.outer===undefined&&<Typography variant="body2">Replace the pads at 1.0 mm of lining.</Typography>}
      {procedure.id==='tires'&&repeatedPosition&&found.readings.inner===undefined&&<Typography variant="body2">Replace the tire at 2/32 in.</Typography>}
    </Box>}
    {step.measures.length>0&&<Box sx={{display:'grid',gridTemplateColumns:{xs:step.measures.some(metric=>metric.label.length>22)?'1fr':'repeat(2,minmax(0,1fr))',sm:'repeat(2,minmax(0,1fr))',lg:'repeat(3,minmax(0,1fr))'},gap:1.3}}>
      {step.measures.map(metric=><Stack key={metric.id} gap={.45}>{viewOnly?<TextField label={metric.label+' ('+metric.unit+')'} value={found.readings[metric.id]??''} disabled/>:<NumberField label={metric.id==='after'?'After adjustment':metric.label} unit={metric.unit} min={metric.min} max={metric.max} decimal compact value={found.readings[metric.id]??null}
        set={reading=>changeResult(value=>{const readings={...value.readings};if(reading===null)delete readings[metric.id];else readings[metric.id]=reading;return {...value,readings};})}/>}
        {previous?.result.readings[metric.id]!==undefined&&<Typography variant="caption" color="text.secondary">Last {previous.result.readings[metric.id]} {metric.unit}{found.readings[metric.id]!==undefined?` / change ${(found.readings[metric.id]-previous.result.readings[metric.id]).toFixed(1)}`:''}</Typography>}
      </Stack>)}
    </Box>}
    {!viewOnly&&procedure.id==='tires'&&found.readings.inner!==undefined&&<Button variant="outlined" size="small" onClick={()=>changeResult(value=>({...value,readings:{...value.readings,center:value.readings.inner,outer:value.readings.inner}}))} sx={{alignSelf:'start'}}>Same across this tire</Button>}
    {readingAdvice(model.vehicleId,procedure.id,found.readings).map(line=><Typography key={line} variant="body2">{line}</Typography>)}
    {observation&&(viewOnly?<Box><ConditionChip status={found.status}/></Box>:!actionBar&&
      <ChoiceChips<Condition> label="Condition" value={found.status==='gray'?null:found.status}
        options={verdicts} set={value=>chooseCondition(value??'gray')}/>)}
    {concerning&&found.status==='green'&&<Alert severity="warning">A reading is at the wear limit. Check the reading and the condition you chose.</Alert>}
    <Stack direction="row" gap={1} alignItems="center" sx={{mt:.5}}>
      <Button aria-expanded={showNotes} onClick={()=>setShowNotes(!showNotes)} startIcon={<EditNoteOutlined/>} sx={chipSx}>{found.notes||found.followUp?'Notes':'Note'}</Button>
      <Button aria-expanded={showPhotos} onClick={()=>showPhotos?setShowPhotos(false):openPhotos()} startIcon={<PhotoCameraOutlined/>} sx={chipSx}>
        Photos{stepPhotos>0&&<Box component="span" sx={{ml:.75,color:'text.secondary',fontVariantNumeric:'tabular-nums'}}>{stepPhotos}</Box>}
      </Button>
    </Stack>
    {showNotes&&<>
      <TextField multiline minRows={2} label="Notes" disabled={viewOnly} value={found.notes} onChange={e=>changeResult(value=>({...value,notes:e.target.value}))} slotProps={{htmlInput:{maxLength:5000}}}/>
      {observation&&<TextField label="Follow-up action" disabled={viewOnly} value={found.followUp} onChange={e=>changeResult(value=>({...value,followUp:e.target.value}))} slotProps={{htmlInput:{maxLength:500}}}/>}
    </>}
    <Box ref={photoPanel}>{showPhotos&&<Stack gap={1}>
      {guided?.photo&&<Typography sx={{fontSize:15,color:'text.secondary'}}>{guided.photo}</Typography>}
      <PhotoPanel row={model} existing={photos} location={photoLocation} readOnly={editing} ready={flush} refresh={refresh} uploads={uploads}/>
    </Stack>}</Box>
    <Sheet name="kit" open={!!kit} close={()=>setKit(null)} title={kit==='kit'?kitTitle:guided?.trouble?'Signs of trouble':'What’s normal'}>
      {kit==='kit'&&<StepKitList session={model} procedureId={procedure.id} data={data} tools={needTools} parts={needParts} refresh={refresh}/>}
      {kit==='cues'&&cues}
    </Sheet>
    <Sheet name="spec" open={!!spec} close={()=>setOpenSpec(null)} title={spec?specReading(spec.text)?.label??'Spec':undefined}>
      {spec&&<Stack gap={1.5} pt={.5}><Typography sx={{fontSize:18,fontWeight:600}}>{spec.text}</Typography>
        {sectionCitation(spec.section)?<SourceRow citation={sectionCitation(spec.section)!}/>
          :<Typography sx={{fontSize:14,color:'text.secondary'}}>{shortSource(spec.section)}</Typography>}</Stack>}
    </Sheet>
    {actionBar?.(observation&&!viewOnly?<Segmented<Condition> fit label="Condition" value={found.status==='gray'?null:found.status}
      options={verdicts} set={value=>chooseCondition(value??'gray')}/>:undefined)}
  </Stack>;
}
// Each finding with its icon and tone, as the wheel screens show them (mockup r3 .vd3; owner 2026-12-21: "need to look nicer").
const verdictLook={green:[<Check key="i"/>,'primary'],yellow:[<WarningAmberRounded key="i"/>,'warning'],red:[<Close key="i"/>,'error'],na:[<Block key="i"/>,'neutral']} as const;
const verdicts=(['green','yellow','red','na'] as const).map(value=>({value,label:conditions[value].label,icon:verdictLook[value][0],tone:verdictLook[value][1]}));
