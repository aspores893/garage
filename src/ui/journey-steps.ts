// Step list for the Do stage. Guided tasks keep every walkthrough step; a task recorded from the owner's work or a shop's
// report is one compact result step (docs/PLANNING-CONTRACTS.md §3).
import { rotationActionsRecorded } from '../domain/rotation';
import { decisionFor } from '../domain/job-decisions';
import { taskMode } from '../domain/execution';
import { currentStepGuide } from '../content/guided';
import type { ExecutionMode,Session,VehicleId,Work } from '../domain/model';
import { liftOnce,type Covered,type RunPhase,type RunSplit } from '../domain/run-order';
import { planVisit,type CarState } from '../domain/visit-plan';
import type { Move } from '../content/visit-rules';
import { walkthroughSteps } from '../domain/walkthrough';
import { roadPositions,wheelPart } from '../domain/wheel-area';
import { tireStep } from '../domain/tire-inspection';

export const modeOf=(session:Session,procedureId:string):ExecutionMode=>{
  const task=session.tasks.find(row=>row.procedure.id===procedureId);
  return task?taskMode(task):'guided';
};
type WalkRow=ReturnType<typeof walkthroughSteps>[number];
export type JourneyRow=WalkRow&{covers?:Covered[];phase?:RunPhase;split?:RunSplit;
  /** Organized visits (work.plan): the steps this screen completes, a per-screen id, and the shared action it makes. */
  finishes?:Covered[];part?:string;built?:boolean;move?:Move;clipSteps?:{task:string;step:string}[];
  /** The under-the-hood stop (round 4 frame A2): every hood check of the visit on one screen, each line's step. */
  hood?:boolean;lineKeys?:string[];
  /** Steps this screen completes by another step's reading (the fluid check's dipstick on the oil change's). */mirrors?:{key:string;from:string}[];
  /** One wheel's brake, boot, hose and steering checks on one screen (plan 2): every part's row, this one first. */
  corner?:WalkRow[];group?:Covered[];
  /** With the wheels off for a rotation, the corner's tire check shares the wheel screen (owner, 2026-12-14). */tire?:WalkRow;
  /** Organized visits: this screen is done with the wheels off (a rotation, or the CR-V brake bleed). */wheelsOff?:boolean;
  /** Organized visits: the car as the owner finds it on reaching this screen. */state?:CarState};
/** Each car's drain as its steps name it, open from the drain until the job's next action refits it. */
const drainNames:Record<VehicleId,Record<string,string>>={
  camry:{oil:'oil drain plug out',transaxle:'transaxle drain plug out',coolant:'coolant drain cocks open',inverter:'inverter drain cock open'},
  crv:{oil:'oil drain bolt out',cvt:'CVT drain bolt out',diff:'differential drain plug out',coolant:'radiator drain plug open'},
};
/**
 * The header's state line (UI council, Theo 1): "On four stands, wheels off, oil drain bolt out". Empty when the car is on
 * the ground with nothing open. It comes from the run order, never from which screens were viewed.
 */
export function carStateText(vehicle:VehicleId,state?:CarState){
  if(!state)return '';
  const text=[state.car===2?'on four stands':state.car===1?'front on stands':'',state.wheelsOff?'wheels off':'',
    ...state.drains.map(fluid=>drainNames[vehicle][fluid]??`${fluid} drained`)].filter(Boolean).join(', ');
  return text&&text[0].toUpperCase()+text.slice(1);
}
// The organizer's search is cheap but runs on every render; a session's tasks only change when the plan changes.
const planned=new WeakMap<Session['tasks'],JourneyRow[]>();
export function journeySteps(session:Session):JourneyRow[]{
  const cached=session.work.plan?planned.get(session.tasks):undefined;
  if(cached)return cached;
  const seen=new Set<string>();
  const steps=walkthroughSteps(session).filter(step=>{
    if(modeOf(session,step.procedure.id)==='guided')return true;
    if(seen.has(step.procedure.id))return false;
    seen.add(step.procedure.id);
    return true;
  });
  const guided=(id:string)=>modeOf(session,id)==='guided';
  if(session.work.plan){
    // Every selected job's steps, organized around the car's state (src/domain/visit-plan.ts).
    // A visit the organizer can't order (a draft saved with older guide wording) keeps the older run order, and says so.
    const plan=planVisit(session,steps,guided);
    if(!plan)console.warn(`Visit ${session.id}: the organizer found no order; using one job after another.`);
    const organized=plan??liftOnce(session,steps,guided);
    const rows=session.work.plan>=2&&session.work.wheelAccess!=='shop-report'?groupWheels(organized,guided):organized;
    planned.set(session.tasks,rows);
    return rows;
  }
  // Several lift jobs: one raise and one lower for the whole service (src/domain/run-order.ts).
  return liftOnce(session,steps,guided);
}
/**
 * One screen per wheel (owner, 2026-12-14, round 4 frame A3): a wheel's guided brake, boot, hose and steering checks, which
 * stand next to each other in corner order (walkthroughSteps), become one screen at the first one's place. In a visit with a
 * guided rotation, or with a brake bleed that takes the wheels off, the wheels are off for these checks (visit-rules
 * wheelsOffChecks), so the corner's tire check next to them joins the screen too (the inner sidewall can be seen); otherwise
 * the tire keeps its own screen. Each part keeps its own
 * result; the screen saves them all (recordStep: group, or the organizer's finishes).
 */
export function groupWheels(rows:JourneyRow[],guided:(id:string)=>boolean):JourneyRow[]{
  const part=(row:JourneyRow)=>!!wheelPart(row.step.id)&&roadPositions.includes(row.position)&&guided(row.procedure.id)&&!row.covers?.length&&!row.split;
  const rotation=rows.some(row=>row.procedure.id==='rotate')&&guided('rotate');
  const tireAt=(row:JourneyRow|undefined,position:string)=>!!row&&row.step.id===tireStep&&row.position===position&&guided(row.procedure.id)&&!row.covers?.length&&!row.split&&
    (rotation||!!row.wheelsOff);
  const out:JourneyRow[]=[];
  for(let at=0;at<rows.length;){
    const row=rows[at];
    if(!part(row)){out.push(row);at++;continue;}
    // The run of this wheel's checks; a tire check inside it stays where it is, after the wheel screen.
    const members:JourneyRow[]=[],tires:JourneyRow[]=[];
    let end=at;
    for(;end<rows.length;end++){
      const next=rows[end];
      if(part(next)&&next.position===row.position)members.push(next);
      else if(next.step.id===tireStep&&next.position===row.position)tires.push(next);
      else break;
    }
    // Wheels off: the tire check just before the run, or inside it, joins the screen.
    const tire=tireAt(out.at(-1),row.position)?out.pop():tires.find(item=>tireAt(item,row.position));
    const left=tires.filter(item=>item!==tire);
    const together=tire?[...members,tire]:members;
    if(members.length<2&&!tire){out.push(row,...members.slice(1),...left);at=end;continue;}
    const finishes=together.every(item=>item.finishes)?together.flatMap(item=>item.finishes!):undefined;
    const group=[...members.slice(1),...tire?[tire]:[]].map(({procedure,step,key})=>({procedure,step,key}));
    out.push({...row,corner:members,...tire&&{tire},...finishes?{finishes}:{group}});
    out.push(...left);
    at=end;
  }
  return out;
}
/** The researched sub-steps a screen shows: its lines' own. A visit splits "Lower and torque the wheel nuts" into a lower
 *  screen and a torque screen; each must show and save only its own (owner, 2026-12-14: "torqued on the lower step"). */
export function screenSubSteps(row:JourneyRow){
  const own=(row.step.guide?.checklist??[]).flatMap(line=>typeof line!=='string'&&line.from?line.from:[]);
  return own.length?[...new Set(own)]:row.step.guide?.from??[row.step.id];
}
/** Whether a screen of the step list is saved. */
export function screenSaved(steps:JourneyRow[],index:number,work:Pick<Work,'results'|'cursor'|'rotation'>){
  const row=steps[index];
  if(row.procedure.id==='rotate'&&!rotationActionsRecorded(screenSubSteps(row),work.rotation))return false;
  if(row.finishes)return row.finishes.length?row.finishes.every(item=>work.results[item.key]?.done):index<work.cursor;
  return !!work.results[row.key]?.done&&(row.group??[]).every(item=>work.results[item.key]?.done)&&!(row.split==='raised'&&steps.some(other=>other.key===row.key&&other.split==='ground'));
}
/** A draft's screen follows the current guide wording, except a screen the run order built (merged or split). */
export function liveStep(session:Session,row:JourneyRow){
  if(session.status!=='draft'||row.covers?.length||row.split||row.built||row.corner||row.hood)return undefined;
  return currentStepGuide(session.vehicleId,row.procedure.id,row.step.id,row.procedure.steps.map(item=>item.id));
}
// A job done without the guide is one record screen headed with the job's name; the step list says the same (spec triage
// 2026-12-21: the list said "Raise the car").
export const runStepLabel=(session:Session,row:JourneyRow)=>row.corner?`${row.position} wheel`:row.hood?'Under the hood'
  :modeOf(session,row.procedure.id)==='record'?row.procedure.title:liveStep(session,row)?.label??row.step.label;
/** The car's state for a screen of a lift-once service. */
export const phaseNames:Record<RunPhase,string>={before:'Car on ground',raised:'Car raised',after:'Car lowered'};

function liftAction(row:JourneyRow,action:'raise'|'lower'){
  return row.step.guide?.checklist.some(line=>typeof line!=='string'&&line.state===action)||
    (action==='raise'?['raise-support','raise-support-all'].includes(row.step.id):row.step.id==='lower-car');
}

/** The approach to a raise or lower starts in the car state before that movement. */
export function servicePhase(steps:JourneyRow[],index:number):RunPhase{
  const here=steps[index];
  // An organized visit knows each screen's car movement (a cover screen is not a raise because of its step's id).
  if(here.finishes)return here.move==='raise-front'||here.move==='raise-all'?'before':here.move==='lower'?'raised':here.phase??'before';
  if(liftAction(here,'raise'))return 'before';
  if(liftAction(here,'lower')&&!here.split)return 'raised';
  if(here.phase)return here.phase;
  const earlier=steps.slice(0,index).filter(row=>row.procedure.id===here.procedure.id);
  const last=earlier.findLast(row=>liftAction(row,'raise')||liftAction(row,'lower'));
  return !last?'before':liftAction(last,'lower')?'after':'raised';
}

/** The visit's car states in order (a second raise is a second "Car raised"), and the one a screen is in. */
export function phaseRuns(steps:JourneyRow[],index:number){
  const runs:RunPhase[]=[];let at=0;
  steps.forEach((_,row)=>{const phase=servicePhase(steps,row);if(runs.at(-1)!==phase)runs.push(phase);if(row===index)at=runs.length-1;});
  return {runs,at};
}

const carMove=(row:JourneyRow)=>row.move==='raise-front'||row.move==='raise-all'?'raise':row.move==='lower'?'lower':undefined;
const jobsOf=(row:JourneyRow)=>[row.procedure.id,...(row.covers??[]).map(item=>item.procedure.id),...(row.finishes??[]).map(item=>item.procedure.id),...(row.corner??[]).map(item=>item.procedure.id)];
/** An organized visit skips a deferred job's screens; a raise stays while later work needs it, a lower while the car is up. */
function nextPlannedStep(steps:JourneyRow[],index:number,active:(id:string)=>boolean){
  let raised=steps.slice(0,index+1).findLast(row=>carMove(row))?.move?.startsWith('raise')??false;
  for(let at=index+1;at<steps.length;at++){
    const row=steps[at];
    const car=carMove(row);
    if(car==='lower'){if(raised)return at;continue;}
    if(car==='raise'){
      const end=steps.findIndex((other,later)=>later>at&&carMove(other)==='lower');
      const work=steps.slice(at,end<0?undefined:end+1).some(other=>jobsOf(other).some(active));
      if(work&&!raised)return at;
      raised||=work;
      continue;
    }
    if(row.move&&!row.finishes?.length?steps.slice(at+1).some(other=>jobsOf(other).some(active)):jobsOf(row).some(active))return at;
  }
  return -1;
}
/** A deferred job can still host a lift step needed by the rest of the service. */
export function nextServiceStep(steps:JourneyRow[],index:number,work:Pick<Work,'taskStates'|'results'|'jobDecisions'>){
  const active=(id:string)=>work.taskStates[id]!=='deferred'&&!work.jobDecisions?.[id];
  if(steps.some(row=>row.finishes))return nextPlannedStep(steps,index,active);
  const shared=steps.some(row=>row.covers?.length);
  const lastLift=steps.slice(0,index+1).findLast(row=>!row.split&&work.results[row.key]?.done&&
    (liftAction(row,'raise')||liftAction(row,'lower')));
  const raised=lastLift&&liftAction(lastLift,'raise');
  const lowerNeeded=(row:JourneyRow)=>!row.split&&liftAction(row,'lower')&&(
    raised&&(shared||lastLift.procedure.id===row.procedure.id)||
    shared&&row.phase==='after'&&steps.some(item=>item.phase==='raised'&&active(item.procedure.id)));
  return steps.findIndex((row,at)=>at>index&&(active(row.procedure.id)||
    row.covers?.some(item=>active(item.procedure.id))||row.group?.some(item=>active(item.procedure.id))||lowerNeeded(row)));
}
/** The job a screen belongs to and where it is in that job: Rotate tires, 3 of 6. */
export function jobProgress(steps:JourneyRow[],index:number){
  const row=steps[index];
  const own=steps.flatMap((item,at)=>item.procedure.id===row.procedure.id?[at]:[]);
  return {title:row.procedure.title,at:own.indexOf(index)+1,total:own.length};
}
export function currentJourneyStep(session:Session){
  const steps=journeySteps(session);
  return steps[Math.min(session.work.cursor,steps.length-1)];
}
export const camryCoolantTasks=['engine-coolant','inverter'] as const;
export const camryCoolantTitle='Engine and inverter coolant';
export function isCamryCoolantChange(vehicle:VehicleId,tasks:readonly string[]){
  return vehicle==='camry'&&tasks.length===camryCoolantTasks.length&&camryCoolantTasks.every(id=>tasks.includes(id));
}
/** The one-job plans (the Plan chips) by their exact task set, named as a job: "Start oil change". */
const jobNames:[string[],string][]=[
  [['oil-filter'],'Oil change'],[['oil-filter','engine-filter'],'Oil change'],[['oil'],'Oil change'],[['oil','engine-filter'],'Oil change'],
  [['tires'],'Tire inspection'],[['rotate','tires'],'Tire rotation'],[['rotate'],'Tire rotation'],[['tires','brake-visual'],'Wheel area inspection'],
  [['cvt'],'CVT fluid change'],[['diff'],'Rear differential fluid change'],[['coolant-drain-fill'],'Coolant change'],
  [['engine-coolant'],'Coolant change'],[['inverter'],'Inverter coolant change'],[['transaxle'],'Transaxle fluid change'],
  [['brake-fluid'],'Brake fluid change'],[['engine-filter'],'Engine air filter change'],[['cabin-filter'],'Cabin air filter change'],
  [['plugs'],'Spark plug change'],[['battery-replace'],'12 V battery change'],[['battery'],'12 V battery check'],[['hv-clean'],'Hybrid filter cleaning'],
];
/** One job's short name: "Oil change", "Brake fluid change"; otherwise its title. */
export const jobLabel=(procedure:{id:string;title:string})=>jobName([procedure.id])??checkName(procedure.title)??procedure.title;
/** "Inspect engine drive belt" as a job's name: "Engine drive belt check", so "Skip engine drive belt check" reads as
 *  English (owner, 2026-12-21). Titles that don't name a part straight after the verb keep their wording. */
function checkName(title:string){
  const part=/^(?:Inspect|Check) (?!and )(.+)$/.exec(title)?.[1];
  return part&&!/ (for|with|from) /.test(part)?part[0].toUpperCase()+part.slice(1)+' check':null;
}
export function resumeJob(steps:JourneyRow[],work:Work,id:string){
  const belongs=(row:JourneyRow)=>row.tire?.procedure.id===id||screenJobs(row).some(job=>job.id===id);
  const paused=work.pausedSteps?.[id];
  if(paused!==undefined&&steps[paused]&&belongs(steps[paused])&&!decisionFor(work,id))return paused;
  if(id==='rotate'&&work.rotation){
    const {stages,grounded,tpms}=work.rotation;
    const min=Math.min(...Object.values(stages));
    const missing=min<1?'remove-wheels':min<3?'mount-wheels':!grounded?'lower-car':min<4?'torque-nuts':!tpms?'tpms':null;
    const target=missing&&steps.findIndex(row=>belongs(row)&&screenSubSteps(row).includes(missing));
    if(target!=null&&target>=0)return target;
  }
  const pending=steps.findIndex((row,index)=>belongs(row)&&!screenSaved(steps,index,work));
  return pending>=0?pending:steps.findIndex(belongs);
}
/** The jobs a screen works on: its own and, on an organized visit's shared screens, the others it completes or covers. */
export function screenJobs(row:JourneyRow){
  const all=[row.procedure,...(row.tire?[row.tire.procedure]:[]),...(row.group??[]).map(item=>item.procedure),...(row.covers??[]).map(item=>item.procedure),...(row.finishes??[]).map(item=>item.procedure),...(row.corner??[]).map(item=>item.procedure)];
  return all.filter((procedure,at)=>all.findIndex(other=>other.id===procedure.id)===at);
}
export function jobName(tasks:readonly string[]){
  return jobNames.find(([ids])=>ids.length===tasks.length&&ids.every(id=>tasks.includes(id)))?.[1]??null;
}
/** "Oil change" to "oil change"; acronyms ("CVT fluid change") and "Minder" keep their capital. */
export const lowerFirst=(text:string)=>text.startsWith('Minder ')?text:text.replace(/^[A-Z](?![A-Z0-9])/,letter=>letter.toLowerCase());
/**
 * Short name of a draft job for "Resume …". An open Minder visit takes the code still left (UI council M5, owner
 * "b237"): pass needs.minder, which is the stored reading minus finished jobs, never a code derived from mileage.
 */
export function draftTitle(session:Session,left?:{rawCode:string}|null){
  const job=jobName(session.tasks.map(task=>task.procedure.id));
  if(job)return job;
  if(session.tasks.length===1)return session.tasks[0].procedure.title;
  if(isCamryCoolantChange(session.vehicleId,session.tasks.map(task=>task.procedure.id)))return camryCoolantTitle;
  if(session.work.code)return `Minder ${session.status==='draft'&&left?.rawCode.trim()?left.rawCode.trim():session.work.code} service`;
  // The highest milestone, as the plan names it (bundleTitle): an overdue 75,000-mile job doesn't rename the 80,000-mile service.
  const milestones=session.tasks.flatMap(task=>task.milestone?[task.milestone]:[]);
  return milestones.length?`${Math.max(...milestones).toLocaleString('en-US')}-mile service`:`${session.tasks.length} jobs`;
}
/** The Prepare button: "Start oil change" for a named job, "Start visit" for a visit (TERMINOLOGY.md; the heading names it), else "Start". */
export function startLabel(session:Session,verb:'Start'|'Resume'='Start'){
  const ids=session.tasks.map(task=>task.procedure.id);
  const name=jobName(ids)??(isCamryCoolantChange(session.vehicleId,ids)?'Coolant change':null);
  return name?`${verb} ${lowerFirst(name)}`:session.tasks.length>1||verb==='Resume'?`${verb} visit`:verb;
}
