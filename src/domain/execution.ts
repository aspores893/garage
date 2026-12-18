import {ftlb} from './units';
// Execution modes and task evidence. Pure and framework-free.
// Owner decision (2026-12-03): no execution gates. The owner verifies their own lifting setup and chooses how each job is
// done; nothing is blocked, hidden or downgraded for safety, and no technician confirmation is ever required. Safety
// content (support setup, stop conditions) lives inside the walkthrough steps (src/content/guided.ts).
import type {ExecutionMode,Procedure,RecordField,TaskEvidence,Work} from './model';
import {wheelPart} from './wheel-area';

/** Jobs a shop usually does (contract §2 "Performer"). Only the planner's suggested performer: never a restriction. */
export const shopByDefault=new Set(['cvt','diff','engine-coolant','inverter','transaxle','brake-fluid','valves','idle-check','chassis']);
/** @deprecated Renamed to shopByDefault; it suggests a performer and restricts nothing. */
export const professionalOnly=shopByDefault;

/**
 * Catalog tasks done with the vehicle raised and supported, so preparation lists the jack, stands and chocks.
 * research/automotive/workflows/routine-dependencies.json prerequisites:
 *   T-ROTATE, T-BRAKE-MEASURE, T-PADS, T-ROTORS, T-CALIPER, T-CV-BOOT, T-BALL-JOINT -> requires T-LIFT;
 *   H-ROTATE, H-PADS, H-ROTORS, H-CALIPER, H-CV-BOOT, H-BALL-JOINT -> requires H-LIFT.
 *   T-EXHAUST / H-EXHAUST: "Cold, supported visual check".
 * research/automotive/workflows/guided-garage-sessions.json WF-OIL: "establish correct support" (T-OIL, H-OIL).
 */
const raised=new Set(['rotate','brakes','pads-replace','pads-front','pads-rear','oil','oil-filter','exhaust','fuel','fuel-toyota','underbody','trans-leak','awd-check']);
/** Wheel-area inspections are grounded owner checks when the catalog built them from wheel-area steps
 *  (hidden surfaces are left for a shop); otherwise they need underbody access. */
const wheelChecks=new Set(['hoses','steering','suspension','ball','cv','brake-visual']);

export function needsRaisedVehicle(procedure:Procedure){
  if(raised.has(procedure.id))return true;
  return wheelChecks.has(procedure.id)&&!procedure.steps.every(step=>wheelPart(step.id));
}

/** @deprecated There are no execution gates. Kept only so callers compile until they drop it; always allowed. */
export type GateReason='support-unverified'|'professional-only'|'walkthrough-unverified';
/** @deprecated See GateReason. */
export type DiyGate={allowed:true}|{allowed:false;reason:GateReason;message:string};
/** @deprecated See GateReason. Always allowed: remove the call (src/ui/session.tsx). */
export function diyGate(..._unused:unknown[]):DiyGate{
  return {allowed:true};
}

export const taskMode=(task:{mode?:ExecutionMode})=>task.mode??'guided';
const shops:readonly Work['performedBy'][]=['Dealership','Independent shop'];
export const shopPerformed=(work:Pick<Work,'performedBy'>)=>shops.includes(work.performedBy);
/** Evidence assigned when a live (non-historical) session finishes. */
export function modeEvidence(mode:ExecutionMode):TaskEvidence{
  return mode==='guided'?'guided':mode==='record'?'recorded':'shop-document';
}
/** Evidence for a historical record entered after the fact. */
export const recordEvidence=(work:Pick<Work,'performedBy'>):TaskEvidence=>shopPerformed(work)?'shop-document':'recorded';
/** Whether a task's completion must be backed by a full step-by-step result set. */
export function needsStepResults(task:{procedure:{id:string};mode?:ExecutionMode},work:Pick<Work,'taskEvidence'>){
  return (work.taskEvidence[task.procedure.id]??modeEvidence(taskMode(task)))==='guided';
}

/** A value entered for a record-only or shop field (procedure.record): the error to show, or null when it fits the field. */
export function recordValueError(field:RecordField,value:Work['recordFields'][string][string]):string|null{
  if(field.kind==='yes-no')return typeof value==='boolean'?null:`${field.label}: answer yes or no.`;
  if(field.kind==='text'){
    if(typeof value!=='string')return `${field.label}: enter text.`;
    return value.trim()?null:`${field.label}: enter a value or leave it out.`;
  }
  if(typeof value!=='number'||!Number.isFinite(value))return `${field.label}: enter a number.`;
  const torque=field.unit==='N·m';
  const unit=torque?' ft-lbs':field.unit?' '+field.unit:'';
  const bound=(n:number|undefined)=>torque&&n!==undefined?ftlb(n):n;
  if(field.min!==undefined&&value<field.min||field.max!==undefined&&value>field.max)
    return field.max===undefined?`${field.label}: enter at least ${bound(field.min)}${unit}.`:field.min===undefined?`${field.label}: enter at most ${bound(field.max)}${unit}.`
      :`${field.label}: enter ${bound(field.min)} to ${bound(field.max)}${unit}.`;
  return null;
}
/** Required record fields a done record-only or shop task is missing (none unless research marks a field required). */
export function missingRecordFields(procedure:Pick<Procedure,'id'|'record'>,work:Pick<Work,'recordFields'>){
  const values=work.recordFields[procedure.id]??{};
  return (procedure.record??[]).filter(field=>field.required&&!Object.hasOwn(values,field.id));
}
/** A rotation entered after the fact (a record or an imported visit): one step and no tire positions, whatever the
 *  length of the guided walkthrough. Every historical rotation snapshot uses this step identity. */
export function historicalRotation(procedure:Procedure):Procedure{
  return {...procedure,steps:[{id:'historical-rotation',label:'Previously performed rotation',instruction:'Rotation done before this record was entered.',
    location:'Four road wheels',positions:['Vehicle'],measures:[]}]};
}
