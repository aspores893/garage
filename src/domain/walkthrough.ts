import {rotationComplete} from './rotation';
import {missingTireChecks,tireStep} from './tire-inspection';
import {incompleteWheelObservation,roadPositions,wheelPart} from './wheel-area';
import { emptyResult,resultKey,type Session,type Step,type Work } from './model';
import { resettable } from './schedule';
import type { Covered,RunSplit } from './run-order';

export function walkthroughSteps(session:Session){
  const steps=session.tasks.flatMap(({procedure})=>procedure.steps.flatMap(step=>step.positions.map(position=>({
    procedure,step,position,key:resultKey(procedure.id,step.id,position),
  }))));
  // Only new wheel-area snapshots use corner order. Legacy cursors retain their original order.
  const isArea=(item:typeof steps[number])=>roadPositions.includes(item.position)&&!!wheelPart(item.step.id);
  if(!steps.some(isArea))return steps;
  const atWheel=(item:typeof steps[number])=>isArea(item)||item.step.id===tireStep;
  const first=steps.findIndex(atWheel);
  return [...steps.slice(0,first),...roadPositions.flatMap(position=>steps.filter(item=>atWheel(item)&&item.position===position)),
    ...steps.slice(first).filter(item=>!atWheel(item))];
}
export type WalkthroughStep=ReturnType<typeof walkthroughSteps>[number];

export function resumeStep(session:Session){
  const steps=walkthroughSteps(session);
  return steps[Math.min(session.work.cursor,steps.length-1)];
}

export function withTaskState(session:Session,work:Work,id:string,state:Work['taskStates'][string]){
  if(work.jobDecisions?.[id]&&work.taskStates[id]!==state){
    const jobDecisions={...work.jobDecisions};
    delete jobDecisions[id];
    work={...work,jobDecisions};
  }
  if((state==='deferred'||state==='skipped')&&work.stockUsed?.length)
    work={...work,stockUsed:work.stockUsed.filter(item=>item.task!==id)};
  const taskStates={...work.taskStates,[id]:state};
  const resetOptions=session.vehicleId==='crv'?resettable(work.code,taskStates):taskStates.reset==='done'?['scheduled']:[];
  return {...work,taskStates,resets:work.resets.filter(reset=>resetOptions.includes(reset))};
}

/**
 * Whether the owner may mark a guided task done without saving each of its steps (owner, 2026-12-03: "just let me save
 * it"). Such a task is filed as recorded, never as guided, so it carries no observed condition. Tire and wheel position
 * work and the rotation keep their per-position records.
 */
export function markableDone(procedure:{id:string;steps:{positions:string[]}[]}){
  return procedure.id!=='rotate'&&procedure.steps.every(step=>step.positions.every(position=>position==='Vehicle'));
}

/**
 * Whether a step records an observed condition. Catalog steps without research guidance, tire and wheel-area steps always
 * do. A research-guided step does when it carries condition cues (normal or trouble), except the raise and lower steps;
 * the other guided steps are actions (warm up, drain, refit), which are done or not and never establish a condition.
 */
export function observationStep(step:Step){
  if(!step.guide)return true;
  if(/^[TH]-LIFT-/.test(step.guide.researchId??''))return false;
  return step.guide.normal!==undefined||step.guide.trouble!==undefined;
}

/** An inspection step left without an observed condition (not inspected, not applicable, or missing wheel checks). */
export function incompleteInspection(step:Step,result:Work['results'][string]){
  const component=wheelPart(step.id);
  if(component)return incompleteWheelObservation(step,component,result);
  if(step.id===tireStep)return missingTireChecks(result).length>0;
  return observationStep(step)&&['gray','na'].includes(result.status);
}

/** Correct a saved observation without marking any additional steps done. */
export function correctObservation(session:Session,work:Work,row:WalkthroughStep,result:Work['results'][string]){
  const next={...work,results:{...work.results,[row.key]:result}};
  const id=row.procedure.id;
  const state=work.taskStates[id];
  if(row.procedure.action!=='inspect'||(state!=='done'&&state!=='skipped'))return next;
  const own=row.procedure.steps.flatMap(step=>step.positions.map(position=>({step,result:next.results[resultKey(id,step.id,position)]})));
  if(own.some(check=>!check.result?.done))return next;
  return withTaskState(session,next,id,own.some(check=>incompleteInspection(check.step,check.result))?'skipped':'done');
}

type RunStep=WalkthroughStep&{covers?:Covered[];split?:RunSplit;finishes?:Covered[];
  /** Steps done by another step's reading on this screen (visit-plan sameAs): each takes its condition. */mirrors?:{key:string;from:string}[];
  /** One wheel's checks on one screen (src/ui/journey-steps.ts groupWheels): the parts after this row's own. */group?:Covered[]};
/**
 * Save the current step and settle its task. A merged raise or lower screen (src/domain/run-order.ts) also saves the other
 * jobs' screens it covers, and a job counts as finished only when its covered screens are saved too.
 */
export function recordStep(session:Session,work:Work,current:RunStep,steps:RunStep[],cursor:number){
  const covered=[...current.covers??[],...current.group??[]];
  const results={...work.results};
  // An organized visit (src/domain/visit-plan.ts) says which steps each screen completes.
  const finished=current.finishes;
  // The raised half of a split lower screen leaves the step open; its half back on the ground completes it.
  const half=current.split==='raised'&&steps.some(step=>step.key===current.key&&step.split==='ground');
  const keys=finished?finished.map(row=>row.key):[...half?[]:[current.key],...covered.map(row=>row.key)];
  for(const key of keys)results[key]={...results[key]??emptyResult(),done:true};
  // One dipstick reading serves the oil change and the fluid check.
  for(const {key,from} of current.mirrors??[])if(results[from])results[key]={...results[key]??emptyResult(),status:results[from].status,done:true};
  let next:Work={...work,cursor,results};
  if(work.pausedSteps?.[current.procedure.id]===work.cursor){
    const pausedSteps={...work.pausedSteps};
    delete pausedSteps[current.procedure.id];
    next={...next,pausedSteps};
  }
  for(const id of new Set([current.procedure.id,...covered.map(row=>row.procedure.id),...(finished??[]).map(row=>row.procedure.id)])){
    if(work.taskStates[id]==='deferred')continue;
    const own=[...steps.filter(step=>step.procedure.id===id),...steps.flatMap(step=>[...step.covers??[],...step.finishes??[],...step.group??[]]).filter(row=>row.procedure.id===id)];
    if((id==='rotate'&&(!work.rotation||!rotationComplete(work.rotation)))||own.some(step=>!results[step.key]?.done)){
      if(work.taskStates[id]!=='done')next=withTaskState(session,next,id,'pending');
      continue;
    }
    const procedure=own[0].procedure;
    const incomplete=procedure.action==='inspect'&&own.some(step=>incompleteInspection(step.step,results[step.key]));
    next=withTaskState(session,next,id,incomplete?'skipped':'done');
  }
  return next;
}
