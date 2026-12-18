// Lift once per service (owner, 2026-12-07: "we dont have steps back to back like lower then raise"). A service with two
// or more jobs done on a raised car runs as: every job's work on the ground, one raise screen, each job's work while raised,
// one lower screen, then the work back on the ground. The raise and lower screens are merged from each job's own screens by
// the car state of their checklist lines (scripts/integrate-guided.mjs tags them), so no researched action is lost:
// warming the engine and loosening the wheel nuts happen on the ground before the one raise, which saves the raise screens
// it absorbs. Another job's lower screen is split: closing up while raised, then refilling or the dipstick after the lower.
import { guidedTask } from '../content/guided';
import type { Procedure,Session,Step } from './model';

type Line=Exclude<NonNullable<Step['guide']>['checklist'][number],string>;
export type RunPhase='before'|'raised'|'after';
/** A step the merged screen also completes: another job's raise or lower screen. */
export type Covered={procedure:Procedure;step:Step;key:string};
type Item={procedure:Procedure;step:Step;position:string;key:string};
/** Half of another job's lower screen: its work while raised, or its work back on the ground. */
export type RunSplit='raised'|'ground';
export type RunItem<T extends Item>=T&{covers?:Covered[];phase?:RunPhase;split?:RunSplit};

const lines=(step:Step):Line[]=>(step.guide?.checklist??[]).filter((line):line is Line=>typeof line!=='string');
const has=(step:Step,state:Line['state'])=>lines(step).some(line=>line.state===state);
const pick=(step:Step,state:Line['state'])=>lines(step).filter(line=>line.state===state);
function unique<T>(rows:T[],key:(row:T)=>string){
  const seen=new Set<string>();
  return rows.filter(row=>{const k=key(row);if(seen.has(k))return false;seen.add(k);return true;});
}
/** "Close up and check the level" → "Close up", "Check the level"; "Lower and fill" → "Fill". */
function splitLabel(label:string,both:boolean){
  const parts=label.split(/ and /i).filter(part=>!/^lower\b/i.test(part));
  const cap=(text:string)=>text.charAt(0).toUpperCase()+text.slice(1);
  if(both&&parts.length===2)return parts.map(cap);
  return parts.length?[cap(parts.join(' and '))]:[];
}
const viewKey=(view:{id:string;mark?:string})=>view.mark?`${view.id}#${view.mark}`:view.id;

/** One screen from several: the base step's identity (its result key and sub-steps), the given lines, every step's aids. */
function merge(base:Step,steps:Step[],label:string,checklist:Line[]):Step{
  const guides=steps.map(step=>step.guide!);
  const join=(texts:(string|undefined)[])=>[...new Set(texts.filter(Boolean))].join(' ')||undefined;
  return {...base,label,
    instruction:join(steps.map(step=>step.instruction))??base.instruction,
    guide:{...base.guide!,checklist,
      views:unique(guides.flatMap(guide=>guide.views),viewKey),
      refs:[...new Set(guides.flatMap(guide=>guide.refs))],
      specs:unique(guides.flatMap(guide=>guide.specs),spec=>spec.text),
      tools:[...new Set(guides.flatMap(guide=>guide.tools))],
      parts:[...new Set(guides.flatMap(guide=>guide.parts))],
      normal:join(guides.map(guide=>guide.normal)),
      timer:base.guide!.timer??guides.find(guide=>guide.timer)?.timer}};
}

/**
 * The run order for a service. Unchanged unless at least two guided jobs each have a tagged raise screen before a tagged
 * lower screen; drafts saved before the tags existed keep their order, so their saved cursor still points at the same step.
 */
export function liftOnce<T extends Item>(session:Pick<Session,'vehicleId'>,items:T[],guided:(procedureId:string)=>boolean):RunItem<T>[]{
  const jobs=[...new Set(items.map(item=>item.procedure.id))].flatMap(id=>{
    if(!guided(id))return [];
    const own=items.filter(item=>item.procedure.id===id);
    const raise=own.findIndex(item=>has(item.step,'raise'));
    const lower=own.findIndex(item=>has(item.step,'lower'));
    if(raise<0||lower<=raise)return [];
    return [{id,own,raise:own[raise],lower:own[lower],raised:own.slice(raise+1,lower),after:own.slice(lower+1),before:own.slice(0,raise),
      all:guidedTask(session.vehicleId,id)?.lift==='all'}];
  });
  if(jobs.length<2)return items;
  // The rotation's raise and lower screens drive its wheel record, so it leads; otherwise the job that raises the whole car.
  const lead=jobs.find(job=>job.id==='rotate')??jobs.find(job=>job.all)??jobs[0];
  const others=jobs.filter(job=>job!==lead);
  // Merge only what can be merged without losing anything: every absorbed line tagged, no readings on an absorbed screen.
  const tagged=jobs.every(job=>[job.raise,job.lower].every(item=>lines(item.step).every(line=>line.state)));
  const kept=(step:Step)=>has(step,'raised')||has(step,'ground');
  const mergeable=tagged&&others.every(job=>!job.raise.step.measures.length&&(kept(job.lower.step)||!job.lower.step.measures.length));
  if(!mergeable)return items;
  const label=(line:Line)=>line.label;
  const raiseLines=unique([
    ...jobs.flatMap(job=>pick(job.raise.step,'ground')),
    ...pick(lead.raise.step,'raise'),
    ...jobs.flatMap(job=>pick(job.raise.step,'raised')),
  ],label);
  // The lead's lower screen lowers the car. Another job's lower screen splits around it: its work while raised (closing up)
  // comes after every job's raised work, its work back on the ground (refilling, the dipstick) comes after the lower.
  const halves=others.map(job=>{
    const up=pick(job.lower.step,'raised'),down=pick(job.lower.step,'ground');
    const names=splitLabel(job.lower.step.label,up.length>0&&down.length>0);
    const half=(checklist:Line[],label:string,split:RunSplit,final:boolean):RunItem<T>=>({...job.lower,split,phase:split==='raised'?'raised':'after',
      step:{...job.lower.step,label,measures:final?job.lower.step.measures:[],
        guide:{...job.lower.step.guide!,checklist,timer:final?job.lower.step.guide!.timer:undefined}}});
    return {job,
      up:up.length?half(up,names[0]??up[0].label,'raised',!down.length):null,
      down:down.length?half(down,names[names.length-1]??down[0].label,'ground',true):null};
  });
  const absorbed=halves.filter(row=>!row.up&&!row.down).map(({job})=>({procedure:job.lower.procedure,step:job.lower.step,key:job.lower.key}));
  const lower:RunItem<T>={...lead.lower,phase:'after',step:lead.lower.step,...absorbed.length&&{covers:absorbed}};
  const covers=(pickItem:(job:typeof jobs[number])=>T)=>others.map(job=>{const item=pickItem(job);return {procedure:item.procedure,step:item.step,key:item.key};});
  const raise:RunItem<T>={...lead.raise,phase:'raised',covers:covers(job=>job.raise),
    step:merge(lead.raise.step,[lead.raise.step,...others.map(job=>job.raise.step)],lead.raise.step.label,raiseLines)};
  const inLift=new Set(jobs.flatMap(job=>job.own.filter(item=>!job.before.includes(item)).map(item=>item.key)));
  const last=(item:T)=>item.procedure.category==='Finalize';
  return [
    ...items.filter(item=>!inLift.has(item.key)&&!last(item)).map(item=>({...item,phase:'before' as const})),
    raise,
    ...jobs.flatMap(job=>job.raised).map(item=>({...item,phase:'raised' as const})),
    // Jobs that raised the whole car close up first; a job that only needed the front takes its tools out last.
    ...halves.toSorted((a,b)=>Number(b.job.all)-Number(a.job.all)).flatMap(row=>row.up?[row.up]:[]),
    lower,
    ...halves.flatMap(row=>row.down?[row.down]:[]),
    ...jobs.flatMap(job=>job.after).map(item=>({...item,phase:'after' as const})),
    ...items.filter(item=>!inLift.has(item.key)&&last(item)).map(item=>({...item,phase:'after' as const})),
  ];
}
