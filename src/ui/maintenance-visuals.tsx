'use client';
import type { ReactNode } from 'react';
import { Accordion,AccordionDetails,AccordionSummary,Box,Stack,Typography } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import { guidePhases } from '../content/guided';
import { maintenanceReferenceIds } from '../content/maintenance-references';
import sourceGalleries from '../content/guide-comparisons.json';
import type { Procedure,Step,VehicleId } from '../domain/model';
import { StepViews,cachedRefs,gallerySize,leadPath,viewRefs } from './photo-view';
import { ReferencePhotos } from './reference-photo';
import { stepClips,type StepClip } from '../content/step-clips';
import { ClipFrame } from './step-clip';
import { torqueText } from '../domain/units';

const comparisons:Record<string,{note:string;refs:string[];order:string[]}>=sourceGalleries;

function references(vehicle:VehicleId,taskId:string,step:Step,guide=step.guide,position?:string){
  const views=guide?.views??[];
  // A combined screen also carries the galleries and reference choices of the sub-steps it covers.
  // A visit screen built from some of a step's lines lists only their sub-steps (src/domain/visit-plan.ts).
  const keys=[...new Set(guide?.from?.length?guide.from:[step.id])];
  const found=keys.map(key=>comparisons[`${vehicle}:${taskId}:${key}`]).filter(Boolean);
  const available=new Set([...viewRefs(views),...(guide?.refs??[]),...keys.flatMap(key=>maintenanceReferenceIds(vehicle,taskId,key,position)),...found.flatMap(row=>row.refs)]);
  const refs=[...new Set([...found.flatMap(row=>row.order).filter(ref=>available.has(ref)),...available])];
  const notes=found.length?Object.fromEntries(found.flatMap(row=>row.refs.map(ref=>[ref,row.note]))):undefined;
  // The sub-step each gallery or research photo belongs to, so Watch step on it starts that sub-step's clip.
  const refSteps:Record<string,string>={};
  for(const key of keys)for(const ref of [...comparisons[`${vehicle}:${taskId}:${key}`]?.refs??[],...maintenanceReferenceIds(vehicle,taskId,key,position)])refSteps[ref]??=key;
  return {views,refs,notes,refSteps};
}

/** The step's photos: how many there are and the gallery's width over height (the video frame keeps the same height). */
export function stepGallery(vehicle:VehicleId,taskId:string,step:Step,guide=step.guide,position?:string){
  const {views,refs}=references(vehicle,taskId,step,guide,position);
  return gallerySize(views,refs);
}
/** One picture for a job (home feed, round 4 frame C1): a frame from the video of its middle step, else its first photo. */
export function taskThumb(vehicle:VehicleId,procedure:Pick<Procedure,'id'|'steps'>|undefined):string|undefined{
  if(!procedure)return undefined;
  const filmed=procedure.steps.map(step=>stepClips(vehicle,procedure.id,step.id)).filter(list=>list.length);
  if(filmed.length)return filmed[Math.floor(filmed.length/2)][0].poster;
  for(const step of procedure.steps){
    const {views,refs}=references(vehicle,procedure.id,step);
    const path=leadPath(views,refs);
    if(path)return path;
  }
  return undefined;
}
/** A request to bring one photo view to the front; at changes on every request, so asking twice works. */
export type ShowView={view:string;at:number;label?:string;from?:string[]};
export function MaintenanceImages({vehicle,taskId,step,guide=step.guide,position,variant,overlay,show,clips}:{vehicle:VehicleId;taskId:string;step:Step;guide?:Step['guide'];position?:string;
  variant?:'step';overlay?:ReactNode;show?:ShowView;clips?:StepClip[]}){
  const {views,refs,notes,refSteps}=references(vehicle,taskId,step,guide,position);
  const chapters=(guide?.checklist??[]).flatMap(line=>typeof line!=='string'&&line.from?[{label:line.label,from:line.from}]:[]);
  if(!refs.length)return variant==='step'&&clips?.length?<ClipFrame clips={clips} line={show} lines={chapters} overlay={overlay}/>:null;
  return <Stack gap={.5}>
    <StepViews list={views} refs={refs} notes={notes} variant={variant} overlay={overlay} show={show} clips={clips} chapters={chapters} refSteps={refSteps}
      lines={(guide?.checklist??[]).flatMap(line=>typeof line!=='string'&&line.views&&line.from?[{views:line.views,from:line.from}]:[])}/>
    <ReferencePhotos ids={refs} exclude={cachedRefs(refs)}/>
  </Stack>;
}

export function StepInstructions({instruction,fallback,compact=false}:{instruction:string;fallback?:NonNullable<Step['guide']>['fallback'];compact?:boolean}){
  return <Stack gap={.9}>
    {instruction.split('\n\n').map((text,index)=><Typography key={index} variant={compact?'body2':'body1'} sx={{whiteSpace:'pre-line'}}>{text}</Typography>)}
    {fallback&&<Box component="details" sx={{'& summary':{minHeight:48,py:1.25,color:'primary.main',fontWeight:650,cursor:'pointer'}}}>
      <Box component="summary">{fallback.label}</Box>
      <Typography variant={compact?'body2':'body1'}>{fallback.instruction}</Typography>
    </Box>}
  </Stack>;
}

/** A screen's lines as the guide shows them: each line, its note and its numbered substeps (owner, 2026-12-18: no paragraphs). */
function PreviewLines({lines}:{lines:NonNullable<NonNullable<Step['guide']>['checklist']>}){
  return <Stack gap={.75}>
    {lines.map((line,index)=>{
      const row=typeof line==='string'?{label:line}:line;
      return <Box key={index}>
        <Typography variant="body2" fontWeight={650}>{torqueText(row.label)}</Typography>
        {'detail' in row&&row.detail&&<Typography variant="body2" color="text.secondary">{torqueText(row.detail)}</Typography>}
        {'items' in row&&row.items&&<Box component="ol" sx={{m:0,pl:2.5}}>
          {row.items.map((item,n)=><Box component="li" key={n}><Typography variant="body2">{torqueText(item.label)}</Typography>
            {item.detail&&<Typography variant="body2" color="text.secondary">{torqueText(item.detail)}</Typography>}</Box>)}
        </Box>}
      </Box>;
    })}
  </Stack>;
}
function StepPreviews({vehicle,item,steps,start=0}:{vehicle:VehicleId;item:Procedure;steps:Step[];start?:number}){
  const lead=steps.find(step=>cachedRefs(references(vehicle,item.id,step).refs).length);
  return <Box component="ol" start={start+1} sx={{m:0,pl:2.5}}>
    {steps.map(step=>{
      const {refs}=references(vehicle,item.id,step);
      const video=item.id==='brake-fluid'?stepClips(vehicle,item.id,step.id):[];
      const images=<MaintenanceImages vehicle={vehicle} taskId={item.id} step={step}/>;
      return <Box key={step.id} component="li" mb={1.25}>
        <Typography variant="body2" fontWeight={700}>{step.label}</Typography>
        {step.guide?.stop&&<Typography variant="body2" color="warning.main">{step.guide.stop}</Typography>}
        {video.length>0&&<Box component="details" sx={{'& summary':{minHeight:44,py:1,cursor:'pointer'}}}>
          <Typography component="summary" variant="body2" color="primary.main">Video demonstration</Typography>
          <ClipFrame clips={video}/>
        </Box>}
        {step===lead&&<Box my={.75}>{images}</Box>}
        {step.guide?.checklist?.some(line=>typeof line!=='string')?<PreviewLines lines={step.guide.checklist}/>:
          <StepInstructions instruction={step.instruction} fallback={step.guide?.fallback} compact/>}
        {step.guide?.specs.map(spec=><Typography key={spec.text} variant="body2" fontWeight={750}>{spec.text}</Typography>)}
        {step.guide?.normal&&<Typography variant="body2"><strong>Normal </strong>{step.guide.normal}</Typography>}
        {step.guide?.trouble&&<Typography variant="body2"><strong>Watch for </strong>{step.guide.trouble}</Typography>}
        {refs.length>0&&step!==lead&&(cachedRefs(refs).length>0?<Accordion disableGutters elevation={0}
            slotProps={{transition:{unmountOnExit:true}}} sx={{bgcolor:'transparent','&::before':{display:'none'}}}>
            <AccordionSummary expandIcon={<ExpandMore fontSize="small"/>} aria-label={`Images for ${step.label}`}
              sx={{px:0,minHeight:48,'& .MuiAccordionSummary-content':{my:.5}}}>
              <Typography variant="body2" color="primary.main">Reference images</Typography>
            </AccordionSummary>
            <AccordionDetails sx={{p:0,pb:.75}}>{images}</AccordionDetails>
          </Accordion>:images)}
      </Box>;
    })}
  </Box>;
}

export function ProcedureSteps({vehicle,item}:{vehicle:VehicleId;item:Procedure}){
  const phases=guidePhases(vehicle,item);
  if(!phases.length)return <StepPreviews vehicle={vehicle} item={item} steps={item.steps}/>;
  return <Stack gap={.5}>
    {phases.map(({title,steps,start},index)=><Accordion key={`${vehicle}:${item.id}:${title}`} defaultExpanded={index===0} disableGutters variant="outlined"
      slotProps={{transition:{unmountOnExit:true}}} sx={{'&::before':{display:'none'}}}>
      <AccordionSummary expandIcon={<ExpandMore/>} sx={{minHeight:48}}>
        <Typography fontWeight={700}>{title}</Typography>
      </AccordionSummary>
      <AccordionDetails sx={{px:{xs:1.25,sm:2}}}><StepPreviews vehicle={vehicle} item={item} steps={steps} start={start}/></AccordionDetails>
    </Accordion>)}
  </Stack>;
}
