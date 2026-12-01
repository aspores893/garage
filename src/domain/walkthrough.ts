import {missingTireChecks,tireStep} from './tire-inspection';
import { emptyResult,resultKey,type Session,type Work } from './model';
import { resettable } from './schedule';

export function walkthroughSteps(session:Session){
  return session.tasks.flatMap(({procedure})=>procedure.steps.flatMap(step=>step.positions.map(position=>({
    procedure,step,position,key:resultKey(procedure.id,step.id,position),
  }))));
}
export type WalkthroughStep=ReturnType<typeof walkthroughSteps>[number];

export function resumeStep(session:Session){
  const steps=walkthroughSteps(session);
  return steps[Math.min(session.work.cursor,steps.length-1)];
}

export function withTaskState(session:Session,work:Work,id:string,state:Work['taskStates'][string]){
  const taskStates={...work.taskStates,[id]:state};
  const resetOptions=session.vehicleId==='crv'?resettable(work.code,taskStates):taskStates.reset==='done'?['scheduled']:[];
  return {...work,taskStates,resets:work.resets.filter(reset=>resetOptions.includes(reset))};
}

export function incompleteInspection(stepId:string,result:Work['results'][string]){
  return stepId===tireStep?missingTireChecks(result).length>0:['gray','na'].includes(result.status);
}

export function recordStep(session:Session,work:Work,current:WalkthroughStep,steps:WalkthroughStep[],cursor:number){
  const result=work.results[current.key]??emptyResult();
  const results={...work.results,[current.key]:{...result,done:true}};
  const next={...work,cursor,results};
  const others=steps.filter(step=>step.procedure.id===current.procedure.id);
  if(others.some(step=>!results[step.key]?.done)){
    return work.taskStates[current.procedure.id]==='done'
      ?next:withTaskState(session,next,current.procedure.id,'pending');
  }
  const incomplete=current.procedure.action==='inspect' && others.some(step=>incompleteInspection(step.step.id,results[step.key]));
  return withTaskState(session,next,current.procedure.id,incomplete?'skipped':'done');
}
