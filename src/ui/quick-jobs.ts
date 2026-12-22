// Plan's quick jobs, shared with Home so both name and count the same work (2026-12-22: Home said 22 jobs, Plan ticked 6).
import { catalog,multipoint } from '../content/catalog';
import { inBundle } from '../domain/bundle';
import type { ExecutionMode,VehicleId } from '../domain/model';
import type { NeedItem } from '../domain/needs';
import type { Intent } from './dashboard';
import { camryCoolantTasks } from './journey-steps';

/** Tasks to tick on arrival (an intent or "Change plan"). keepDefaults adds them to the recommended selection (the Library's Add to service). */
export type Seed={tasks:{id:string;title?:string;mode?:ExecutionMode}[];keepDefaults?:boolean};
// Due the way the plan rows say it: missing history counts (owner, 2026-12-20: a "Due" filter replaces its check).
const isDue=(items:NeedItem[],task:string)=>items.some(item=>item.taskId===task&&!item.deferral&&
  (item.defaultSelected||['due','overdue','condition','unknown'].includes(item.category)));
export const airFilterWithOil=(items:NeedItem[])=>isDue(items,'engine-filter');
export function seedFor(intent:Intent,vid:VehicleId,items:NeedItem[]):Seed|null{
  if(vid==='crv'&&(intent==='task:cvt'||intent==='task:diff'))return {tasks:[{id:intent.slice(5),mode:'guided'}]};
  // The air and cabin filter checks come with every oil change, or the filter itself when it's due (owner, 2026-12-20).
  const due=(task:string)=>isDue(items,task);
  const ids=intent==='oil'?['oil-filter',airFilterWithOil(items)?'engine-filter':'air-check',due('cabin-filter')?'cabin-filter':'cabin-check']:
    intent==='coolant'&&vid==='camry'?camryCoolantTasks:
    intent==='rotate'?['rotate','tires']:intent==='wheel-area'?['tires','brake-visual']:intent==='filters'?['engine-filter','cabin-filter']:
    intent==='inspection'?multipoint(vid):intent.startsWith('task:')?[intent.slice(5)]:null;
  return ids&&{tasks:ids.filter(id=>catalog[vid][id]).map(id=>({id}))};
}
/** Quick select (owner, 2026-12-20: "sets of common jobs … pick multiple, which quickly builds your job"). */
export const quickJobs:Record<VehicleId,[Intent,string][]>={
  camry:[['oil','Oil change'],['rotate','Tire rotation'],['filters','Air filter change'],['wheel-area','Wheel area check'],['coolant','Coolant change'],['task:transaxle','Transaxle fluid change'],['task:brake-fluid','Brake fluid change']],
  crv:[['oil','Oil change'],['rotate','Tire rotation'],['filters','Air filter change'],['wheel-area','Wheel area check'],['task:cvt','CVT fluid change'],['task:diff','Rear differential fluid change'],['task:coolant-drain-fill','Coolant change'],['task:brake-fluid','Brake fluid change']],
};
/** The last row: due checks no quick job covers. */
export type QuickKey=Intent|'checks';
export type QuickRow={key:QuickKey;label:string;tasks:string[];due:boolean;/** The task whose picture stands for the row. */picture:string|undefined};

function dueTaskIds(items:NeedItem[]){
  return new Set(items.filter(item=>['due','overdue','condition','unknown'].includes(item.category)&&!item.deferral).map(item=>item.taskId));
}
/** Every quick job, the due ones first, then "Other checks" when something else is due. */
export function quickRows(vid:VehicleId,items:NeedItem[]):QuickRow[]{
  const due=dueTaskIds(items);
  const rows=quickJobs[vid].map(([key,label]):QuickRow=>{
    const tasks=seedFor(key,vid,items)?.tasks.map(task=>task.id)??[];
    return {key,label,tasks,due:tasks.some(id=>due.has(id)),picture:key==='wheel-area'?'brakes':tasks[0]};
  });
  const covered=new Set(rows.flatMap(row=>row.tasks));
  const others=[...new Set(items.filter(item=>item.taskId&&inBundle(item)&&!covered.has(item.taskId)).map(item=>item.taskId))];
  return [...rows.filter(row=>row.due),...rows.filter(row=>!row.due),
    ...others.length?[{key:'checks' as const,label:'Other checks',tasks:others,due:true,picture:others.includes('fluids')?'fluids':others[0]}]:[]];
}
const count=(n:number,word:string)=>`${n} ${word}${n===1?'':'s'}`;
/** "5 jobs", "5 jobs and 16 checks", "3 checks". */
export const workCount=(jobs:number,checks:number)=>[jobs&&count(jobs,'job'),checks&&count(checks,'check')].filter(Boolean).join(' and ');
