// Organize every selected job's steps into one visit (owner, 2026-12-12: "put ALL OF THE STEPS for ALL JOBS SELECTED …
// then INTELLIGENTLY organize the steps"). Plan: docs/plans/2026-12-12-visit-organizer.md.
//
// Each job is a fixed sequence of actions (its researched order, which never changes). A visit interleaves those
// sequences, the way a shortest common supersequence merges strings: identical shared actions (raise, lower, warm up,
// loosen the wheel nuts, refit the wheels) happen once for every job that needs them, which is plan merging in the
// planning literature (Yang, Li and Foulser). The car, the engine and the wheels are a small world state; every line
// needs some of it (car on the ground, raised or on four stands; engine cold or warm; wheels off) and a few lines change
// it (warming up, draining a fluid the engine needs, removing the wheels). Raising, lowering, warming up and cooling down
// are the costly setups between actions, as in scheduling with sequence-dependent setup times. A uniform-cost search over
// (position in each job, world state) finds the visit with the cheapest setups; work that needs no change is done greedily
// as soon as it can be (staying with the same job where possible), with fill-in jobs (filters, wipers) done while a fluid
// drains. Hard limits it never breaks: a job's own order, a cold engine where a step opens the cooling system, never
// running the engine with a fluid it needs drained, never lowering a car with its wheels off.
import { guidedTask } from '../content/guided';
import { jobRule,moveLabel,movedBefore,moveSources,type CarNeed,type JobRule,type LineFlags,type LineRule,type Move } from '../content/visit-rules';
import type { Procedure,Session,Step } from './model';
import { tireStep } from './tire-inspection';
import { roadPositions,wheelPart } from './wheel-area';
import type { Covered,RunItem,RunPhase } from './run-order';

type Line=Exclude<NonNullable<Step['guide']>['checklist'][number],string>;
type Guide=NonNullable<Step['guide']>;
type Item={procedure:Procedure;step:Step;position:string;key:string};
type Car=0|1|2;
/** plug: jobs whose drain is open (drained, plug not yet back): the car stays up until each job's next action. */
type World={car:Car;warm:boolean;wheelsOff:boolean;loose:boolean;dry:string[];open:string[];plug:number[]};
type Flags=LineFlags;
type Act={job:number;item:Item;lines:Line[];ensure?:Move;car:CarNeed;engine?:'cold'|'warm';runs?:boolean;drains?:string;
  refills?:string;waits?:boolean;wheels?:'off'|'on';wheelsOff?:boolean;open?:string[];keep?:boolean;drives?:boolean;title?:string;rank:number;
  /** A check at the under-the-hood stop (visit-rules hood). */hood?:boolean;
  /** Done by another job's step (visit-rules sameAs, "task:step"). */sameAs?:string};
/** fluids: what the job drains or otherwise changes (afterFluids waits for these). */
type Job={acts:Act[];
  /** Readings another job's step in the visit makes (sameAs): placed on that step's screen, outside the job's order. */
  mirrors:Act[];filler:boolean;afterFluids:true|string[]|undefined;last:boolean;fluids:string[];underCar:boolean};
/** drains: the fluids whose drain is open after this entry (World.plug by fluid), for the screen's car state. */
type Entry={kind:'act';act:Act;silent?:boolean;car:Car;wheelsOff:boolean;drains:string[]}|{kind:'move';move:Move;with:Act[];trigger?:Act;from:Car;car:Car;drains:string[]};
/** The car as the owner finds it on reaching a screen (UI council, Theo 1): stands, wheels, open drains. A cue, never a record. */
export type CarState={car:Car;wheelsOff:boolean;drains:string[]};

export type PlannedItem<T extends Item>=RunItem<T>&{
  /** The keys this screen completes: a step is complete on the screen that shows its last action. */
  finishes:Covered[];
  /** Unique per screen (checklist ticks, list keys). */
  part:string;
  /** The screen was built from parts of steps; it never follows a draft's live wording. */
  built?:boolean;
  /** The car movement or engine change this screen makes. */
  move?:Move;
  /** Clips of a shared action from a job not in this visit (the jack points of the car). */
  clipSteps?:{task:string;step:string}[];
  /** The under-the-hood stop: every check on this screen is a hood check. */
  hood?:boolean;
  /** On a built hood screen: the step each checklist line comes from (its result key), so each check is its own row. */
  lineKeys?:string[];
  /** Steps this screen completes by another step's reading (visit-rules sameAs): each takes that step's condition. */
  mirrors?:{key:string;from:string}[];
  /** A built screen: the job each checklist line comes from (its clips play on this screen). */
  lineTasks?:string[];
  /** Done with the wheels off (a rotation, or a brake bleed that removes them): a tire check joins its wheel's screen. */
  wheelsOff?:boolean;
  /** The car's state on reaching this screen, from the run order. */
  state?:CarState;
};

const objectLines=(step:Pick<Step,'guide'>)=>(step.guide?.checklist??[]).filter((line):line is Line=>typeof line!=='string');
const carOk=(need:CarNeed,car:Car)=>need==='any'||(need==='ground'?car===0:need==='raised'?car>0:need==='all'?car===2:car!==1);
const covers=(move:Move)=>move.split(':')[1]?.split(',')??[];
const satisfied=(move:Move,w:World)=>move.startsWith('cover-off')?covers(move).every(id=>w.open.includes(id)):
  move.startsWith('cover-on')?!covers(move).some(id=>w.open.includes(id)):move==='raise-front'?w.car>0:move==='raise-all'?w.car===2:move==='lower'?w.car===0:
  move==='warm'?w.warm:move==='cool'?!w.warm:move==='loosen'?w.loose||w.wheelsOff:!w.wheelsOff;
const moveCost=(move:Move,w:World)=>move.startsWith('cover')?2:move==='raise-front'?10:move==='raise-all'?(w.car===1?6:12):move==='lower'?6:move==='warm'?(w.car?8:4):
  move==='cool'?30:move==='loosen'?1:4;
function legal(move:Move,w:World){
  if(satisfied(move,w))return false;
  if(move.startsWith('cover'))return w.car>0;
  if(move==='lower')return !w.wheelsOff&&!w.plug.length;
  if(move==='raise-front'||move==='raise-all')return !w.wheelsOff;
  if(move==='warm')return !w.dry.length&&!w.wheelsOff;
  if(move==='loosen')return w.car===0;
  if(move==='wheels-on')return w.car>0;
  return true;
}
function applyMove(move:Move,w:World):World{
  if(move.startsWith('cover-off'))return {...w,open:[...new Set([...w.open,...covers(move)])].sort()};
  if(move.startsWith('cover-on'))return {...w,open:w.open.filter(id=>!covers(move).includes(id))};
  if(move==='raise-front')return {...w,car:1};
  if(move==='raise-all')return {...w,car:2};
  if(move==='lower')return {...w,car:0,loose:false};
  if(move==='warm')return {...w,warm:true};
  if(move==='cool')return {...w,warm:false};
  if(move==='loosen')return {...w,loose:true};
  return {...w,wheelsOff:false};
}
/** A move that would satisfy an act's need for the car or the engine. */
function fixes(act:Act,w:World):Move[]{
  const out:Move[]=[];
  if(!carOk(act.car,w.car)){
    if(act.car==='ground')out.push('lower');
    else if(act.car==='raised')out.push('raise-front','raise-all');
    else if(act.car==='all')out.push('raise-all');
    else if(act.car==='level')out.push('raise-all','lower');
  }
  if(act.engine==='cold'&&w.warm)out.push('cool');
  if(act.engine==='warm'&&!w.warm)out.push('warm');
  if(act.runs&&!w.warm&&!w.dry.length)out.push('warm');
  return out;
}

function lineRule(rule:JobRule,stepKey:string,line:Line|null):Flags&{split?:LineRule['split']}{
  const step=rule.steps?.[stepKey]?.all??{};
  const own=line?rule.lines?.find(row=>row.match.test(line.label)):undefined;
  return {...step,...own};
}
const flagsOf=(rule:Flags&{split?:unknown}):Flags=>Object.fromEntries(Object.entries(rule).filter(([key])=>key!=='split'));
function ordered(rule:JobRule,stepKey:string,lines:Line[]){
  const order=rule.steps?.[stepKey]?.order;
  if(!order)return lines;
  const at=(line:Line)=>{const index=order.findIndex(pattern=>pattern.test(line.label));return index<0?order.length:index;};
  return lines.map((line,index)=>({line,index})).sort((a,b)=>at(a.line)-at(b.line)||a.index-b.index).map(row=>row.line);
}
const plain=(act:Act)=>!act.ensure&&!act.runs&&!act.drains&&!act.refills&&!act.waits&&!act.wheels&&!act.engine;

/** One job's actions, with what each needs: explicit rules first, then the research's car-state tags, then the job's own
 *  car state at that point (a line between the job's raise and lower needs the car raised). */
function buildJob(vehicle:Session['vehicleId'],job:number,items:Item[],guided:boolean,raises:boolean,rotation:boolean,visit:Set<string>,removes:boolean):Job{
  const first=items[0].procedure;
  const rule=jobRule(vehicle,first.id,visit);
  const last=!guided||first.category==='Finalize';
  const lift=guidedTask(vehicle,first.id)?.lift;
  const level:Move=lift==='all'?'raise-all':'raise-front';
  const defaultCar:CarNeed=first.category==='Under hood'?'any':'ground';
  const raw:{item:Item;lines:Line[];flags:Flags;state?:Line['state']}[]=[];
  for(const item of items){
    const rules=jobRule(vehicle,item.procedure.id,visit);
    const lines=objectLines(item.step);
    const atomic=!guided||item.position!=='Vehicle'||item.step.measures.length>0||!lines.length;
    if(atomic){
      const flags:Flags=lines.reduce<Flags>((all,line)=>({...flagsOf(lineRule(rules,item.step.id,line)),...all}),flagsOf(lineRule(rules,item.step.id,null)));
      if(!flags.ensure&&!lines.length&&/^raise-support/.test(item.step.id))flags.ensure=level;
      if(!flags.ensure&&!lines.length&&item.step.id==='lower-car')flags.ensure='lower';
      raw.push({item,lines,flags});
      continue;
    }
    for(const line of ordered(rules,item.step.id,lines)){
      const {split,...flags}=lineRule(rules,item.step.id,line);
      if(split)for(const part of split){
        const {label,detail,repeatFrom,...own}=part;
        if(repeatFrom){
          const source=items.flatMap(row=>objectLines(row.step)).find(candidate=>candidate.from?.includes(repeatFrom));
          if(source){
            // The second lift has its own screen. Reuse the method after that action.
            const method=source.detail?.replace(/^Raise the car level onto the four stands again\. /,'');
            raw.push({item,lines:[{...source,label:label??source.label,detail:[method,detail].filter(Boolean).join('\n\n')}],flags:own});
            continue;
          }
        }
        raw.push({item,lines:own.ensure&&!label?[]:[{...line,label:label??line.label,...(!repeatFrom&&detail&&{detail})}],flags:own});
      }
      else if(!flags.skip)raw.push({item,lines:[line],flags,state:line.state});
    }
  }
  // Lines another job in the visit moves earlier (the oil change's under cover and lowering before the refill).
  for(const [moving,anchor] of movedBefore(vehicle,first.id,visit)){
    const from=raw.findIndex(row=>row.lines.some(line=>moving.test(line.label)));
    const to=raw.findIndex(row=>row.lines.some(line=>anchor.test(line.label)));
    if(from<0||to<0||from<to)continue;
    const [row]=raw.splice(from,1);
    raw.splice(to,0,row);
  }
  // The job's own car state at each action decides what an untagged action needs.
  let car:Car=0,wheelsOff=false,open:string[]=[];
  const acts:Act[]=[];
  for(const row of raw){
    // A job's own wheel removal: the rotation's lines do it when the visit has one.
    if(row.flags.wheelsAlone&&rotation&&!row.flags.ensure)continue;
    const wheels=row.flags.wheels??(rotation?undefined:row.flags.wheelsAlone);
    const ensure=(row.flags.rotationOnly&&!rotation?undefined:row.flags.ensure)??(row.state==='raise'?level:row.state==='lower'?'lower':undefined);
    const sources=ensure?moveSources[ensure as keyof typeof moveSources]??[]:[];
    const source=sources.findIndex(src=>src.task===row.item.procedure.id&&src.step===row.item.step.id);
    const rank=source<0?1:10-source;
    if(ensure==='raise-front')car=Math.max(car,1) as Car;
    if(ensure==='raise-all')car=2;
    if(ensure==='lower'){car=0;open=[];}
    if(ensure?.startsWith('cover-off'))open=[...new Set([...open,...covers(ensure)])];
    if(ensure?.startsWith('cover-on'))open=open.filter(id=>!covers(ensure).includes(id));
    const local:CarNeed=car===0?(raw.some(other=>other.flags.ensure==='raise-front'||other.flags.ensure==='raise-all'||other.state==='raise')?'ground':defaultCar)
      :car===2?'all':'raised';
    const underCar=rule.underCar&&!ensure;
    const need:CarNeed=row.flags.car??(row.state==='ground'?'ground':row.state==='raised'?local:underCar?(raises?'raised':'any'):last?'any':local);
    if(wheels==='off')wheelsOff=true;
    const act:Act={job,item:row.item,lines:row.lines,ensure,car:ensure?'any':need,engine:row.flags.engine,runs:row.flags.runs,
      drains:row.flags.drains,refills:row.flags.refills,waits:row.flags.waits,wheels,keep:row.flags.keep,drives:row.flags.drives,title:row.flags.title,
      wheelsOff:wheelsOff&&!wheels||(removes&&!!row.flags.wheelsOff),...(!ensure&&open.length&&{open:[...open]}),rank,
      ...(row.flags.hood&&!ensure&&{hood:true}),...(row.flags.sameAs&&!ensure&&{sameAs:row.flags.sameAs})};
    if(wheels==='on')wheelsOff=false;
    // Consecutive plain lines of one step with the same needs stay one action; so do the lines of one shared action.
    const previous=acts.at(-1);
    const same=previous&&previous.item.key===act.item.key&&previous.car===act.car&&previous.wheelsOff===act.wheelsOff&&
      String(previous.open)===String(act.open)&&!!previous.hood===!!act.hood&&previous.sameAs===act.sameAs;
    if(same&&(plain(previous)&&plain(act)||previous.ensure&&previous.ensure===act.ensure))previous.lines.push(...act.lines);
    // Lines that set up an action in the same step go with it: the pan before the drain, parking outdoors before starting.
    else if(same&&plain(previous)&&!act.ensure&&!act.wheels)acts[acts.length-1]={...act,lines:[...previous.lines,...act.lines]};
    else acts.push(act);
  }
  const fluids=[...new Set([...acts.flatMap(act=>act.drains?[act.drains]:[]),...rule.changes??[]])];
  // A reading another job's step makes (the dipstick, the brake fluid level) is done unseen on that step's screen, wherever
  // that falls: it never holds up the job's other checks (the under-the-hood stop) or waits behind them.
  const mirrors=acts.filter(act=>act.sameAs&&visit.has(act.sameAs.split(':')[0]));
  return {acts:acts.filter(act=>!mirrors.includes(act)),mirrors,filler:!!rule.filler,afterFluids:rule.afterFluids,last,fluids,underCar:!!rule.underCar};
}

/**
 * Jobs: each procedure's actions. The wheel-corner checks (walkthroughSteps puts every job's corner steps together, corner
 * by corner) are one job, so a check job's other steps (the hoses' brake-line check under the car) stay a job of their own
 * instead of joining everything between them into one job no order can satisfy (review board, 2026-12-18). Other
 * procedures whose steps interleave stay one job.
 */
function groupJobs<T extends Item>(items:T[]){
  const id=(item:T)=>roadPositions.includes(item.position)&&(!!wheelPart(item.step.id)||item.step.id===tireStep)?'#wheels':item.procedure.id;
  const span=new Map<string,[number,number]>();
  items.forEach((item,index)=>{const own=span.get(id(item));span.set(id(item),own?[own[0],index]:[index,index]);});
  const groups:T[][]=[];
  let end=-1;
  items.forEach((item,index)=>{
    if(index>end)groups.push([]);
    groups.at(-1)!.push(item);
    end=Math.max(end,span.get(id(item))![1]);
  });
  return groups;
}

type Node={pos:number[];w:World;cost:number;entries:Entry[];lastJob:number;waiting:number};
const worldKey=(w:World)=>`${w.car}${+w.warm}${+w.wheelsOff}${+w.loose}${w.dry.join(',')}/${w.open.join(',')}/${w.plug.join(',')}`;

function search(jobs:Job[]):Entry[]|null{
  const drainsOf=(plug:number[])=>plug.flatMap(job=>jobs[job].acts.find(act=>act.drains)?.drains??[]);
  const done=(node:Node,job:number)=>node.pos[job]>=jobs[job].acts.length;
  const next=(node:Node,job:number)=>jobs[job].acts[node.pos[job]];
  // A job waiting to drive (the CVT pump) has finished its parked work: later work no longer waits for it.
  const settled=(node:Node,job:number)=>done(node,job)||!!next(node,job).drives;
  const gate=(node:Node,job:number)=>{
    const own=jobs[job];
    if(own.last)return jobs.every((other,at)=>other.last||done(node,at));
    if(own.afterFluids){
      const watched=own.afterFluids;
      return jobs.every((other,at)=>at===job||!other.fluids.some(fluid=>watched===true||watched.includes(fluid))||settled(node,at));
    }
    if(own.filler)return node.waiting>=0||jobs.every((other,at)=>other.filler||other.last||other.afterFluids||settled(node,at));
    return true;
  };
  /** 0: can do now at no cost without changing anything that matters; a number: can do at that cost; null: blocked. */
  const assess=(node:Node,act:Act):{cost:number;free:boolean}|null=>{
    const w=node.w;
    if(act.ensure)return satisfied(act.ensure,w)?{cost:0,free:true}:null;
    if(!gate(node,act.job)||!carOk(act.car,w.car))return null;
    // Driving comes after every other job's work that needs the car parked.
    if(act.drives&&!jobs.every((other,at)=>at===act.job||other.last||done(node,at)))return null;
    if(act.engine==='cold'&&w.warm)return null;
    if(act.runs&&(w.dry.length||w.wheelsOff))return null;
    if(act.wheelsOff&&!w.wheelsOff)return null;
    if(act.open&&!act.open.every(id=>w.open.includes(id)))return null;
    if(act.wheels==='off'&&(w.car!==2||w.wheelsOff))return null;
    if(act.wheels==='on'&&!w.wheelsOff)return null;
    // While a fluid drains, the draining job's next action waits too when other work can fill the time.
    const soft=(act.engine==='warm'&&!w.warm?3:0)+(node.waiting===act.job?3:0);
    const changes=act.runs&&!w.warm||!!act.wheels;
    return {cost:soft,free:!soft&&!changes};
  };
  // A step is shown once its last action is done (an oil change's final check can start on an earlier screen).
  const stepOf=(act:Act)=>`${act.item.procedure.id}:${act.item.step.id}`;
  const shown=(node:Node,step:string)=>node.entries.some(entry=>entry.kind==='act'&&!entry.silent&&stepOf(entry.act)===step)&&
    jobs.every((job,at)=>!job.acts.slice(node.pos[at]).some(act=>stepOf(act)===step));
  const doAct=(node:Node,act:Act,cost:number,silent=false):Node=>{
    let w=node.w;
    if(act.runs)w={...w,warm:true};
    if(act.drains)w={...w,dry:[...new Set([...w.dry,act.drains])].sort()};
    if(act.refills)w={...w,dry:w.dry.filter(id=>id!==act.refills)};
    if(act.wheels==='off')w={...w,wheelsOff:true};
    if(act.wheels==='on')w={...w,wheelsOff:false};
    // The draining job's next action closes the drain (refits the plug).
    if(act.drains)w={...w,plug:[...new Set([...w.plug,act.job])].sort()};
    else if(w.plug.includes(act.job))w={...w,plug:w.plug.filter(job=>job!==act.job)};
    const pos=[...node.pos];pos[act.job]++;
    const waiting=act.waits?act.job:node.waiting===act.job?-1:node.waiting;
    return {pos,w,cost:node.cost+cost,entries:[...node.entries,{kind:'act',act,silent,car:w.car,wheelsOff:w.wheelsOff,drains:drainsOf(w.plug)}],lastJob:silent?node.lastJob:act.job,waiting};
  };
  const closure=(start:Node)=>{
    let node=start;
    for(let guard=0;guard<500;guard++){
      const ready=jobs.map((_,job)=>job).filter(job=>!done(node,job));
      const silent=ready.find(job=>{const act=next(node,job);return act.ensure&&satisfied(act.ensure,node.w);});
      if(silent!==undefined){node=doAct(node,next(node,silent),0,true);continue;}
      // A line another job's step already covers is done, unseen, as soon as that step has been shown.
      const covered=ready.find(job=>{const act=next(node,job);return !!act.sameAs&&shown(node,act.sameAs);});
      if(covered!==undefined){node=doAct(node,next(node,covered),0,true);continue;}
      const free=(job:number)=>{const result=assess(node,next(node,job));return !!result?.free;};
      const base=node.waiting>=0
        ?[...ready.filter(job=>jobs[job].filler),...ready.filter(job=>!jobs[job].filler&&job!==node.waiting),...ready.filter(job=>job===node.waiting)]
        :[...ready.filter(job=>job===node.lastJob),...ready.filter(job=>job!==node.lastJob&&!jobs[job].filler),...ready.filter(job=>jobs[job].filler&&job!==node.lastJob)];
      // Once the under-the-hood stop starts, every hood check that can be done now follows it, so they share one screen.
      const last=node.entries.findLast(entry=>!(entry.kind==='act'&&entry.silent));
      const order=last?.kind==='act'&&last.act.hood?[...base.filter(job=>next(node,job).hood),...base.filter(job=>!next(node,job).hood)]:base;
      const pick=order.filter(job=>!next(node,job).sameAs).find(free);
      if(pick===undefined)return node;
      node=doAct(node,next(node,pick),0);
    }
    return node;
  };
  const doMove=(node:Node,move:Move,trigger?:Act):Node=>{
    const from=node.w.car;
    const w=applyMove(move,node.w);
    let pos=[...node.pos];
    const joined:Act[]=[];
    // Every job waiting on this action (or a weaker one it covers) does it now.
    for(let job=0;job<jobs.length;job++){
      const act=jobs[job].acts[pos[job]];
      if(act?.ensure&&satisfied(act.ensure,w)&&!satisfied(act.ensure,node.w)){joined.push(act);pos=pos.map((value,at)=>at===job?value+1:value);}
    }
    const plug=w.plug.filter(job=>!joined.some(act=>act.job===job));
    if(plug.length!==w.plug.length)Object.assign(w,{plug});
    const lead=joined.toSorted((a,b)=>Number(b.ensure===move)-Number(a.ensure===move)||b.rank-a.rank)[0];
    return {pos,w,cost:node.cost+moveCost(move,node.w),lastJob:lead?lead.job:node.lastJob,waiting:-1,
      entries:[...node.entries,{kind:'move',move,with:joined,trigger:joined.length?undefined:trigger,from,car:w.car,drains:drainsOf(w.plug)}]};
  };
  const goal=(node:Node)=>jobs.every((_,job)=>done(node,job));
  const open:Node[]=[closure({pos:jobs.map(()=>0),w:{car:0,warm:false,wheelsOff:false,loose:false,dry:[],open:[],plug:[]},cost:0,entries:[],lastJob:0,waiting:-1})];
  const seen=new Map<string,number>();
  for(let expanded=0;open.length&&expanded<20000;expanded++){
    let best=0;
    for(let at=1;at<open.length;at++)if(open[at].cost<open[best].cost)best=at;
    const node=open.splice(best,1)[0];
    if(goal(node)){
      if(node.w.car===0)return node.entries;
      if(!node.w.wheelsOff)open.push({...doMove(node,'lower'),pos:node.pos});
      continue;
    }
    const key=`${node.pos.join('.')}|${worldKey(node.w)}|${node.waiting}`;
    if((seen.get(key)??Infinity)<=node.cost)continue;
    seen.set(key,node.cost);
    const children:Node[]=[];
    const moves=new Map<Move,Act|undefined>();
    for(let job=0;job<jobs.length;job++){
      if(done(node,job))continue;
      const act=next(node,job);
      if(act.ensure){if(legal(act.ensure,node.w))moves.set(act.ensure,moves.get(act.ensure));continue;}
      if(act.sameAs)continue;
      const result=assess(node,act);
      if(result&&!result.free)children.push(doAct(node,act,result.cost));
      if(!result&&gate(node,job))for(const move of fixes(act,node.w))if(legal(move,node.w)&&!moves.has(move))moves.set(move,act);
    }
    // A job that warms the engine later (the CVT) warms it before the car goes up, not on stands.
    if(node.w.car===0&&!moves.has('warm')&&legal('warm',node.w)){
      const later=jobs.flatMap((job,at)=>job.acts.slice(node.pos[at]+1)).find(act=>act.ensure==='warm');
      if(later)moves.set('warm',later);
    }
    for(const [move,trigger] of moves)children.push(doMove(node,move,trigger));
    for(const child of children)open.push(closure(child));
  }
  return null;
}

const viewKey=(view:{id:string;mark?:string})=>view.mark?`${view.id}#${view.mark}`:view.id;
function unique<T>(rows:T[],key:(row:T)=>string){
  const seen=new Set<string>();
  return rows.filter(row=>{const k=key(row);if(seen.has(k))return false;seen.add(k);return true;});
}
/**
 * The title of a screen that shows part of a step: its first line when that reads as a title, otherwise the half of the
 * step's title it covers ("Refill and check for oil leaks" → "Refill" or "Check for oil leaks"); a rule can name it.
 */
function partTitle(step:Step,shown:Line[],named?:string){
  if(named)return named;
  const first=shown[0]?.label??step.label;
  if(first.length<=28&&!first.includes(','))return first;
  const all=objectLines(step).map(line=>line.label);
  const labels=shown.map(line=>line.label);
  const parts=step.label.split(/ and /i);
  if(parts.length===2&&all.length){
    const pick=labels.includes(all.at(-1)!)?parts[1]:labels.includes(all[0])?parts[0]:undefined;
    if(pick&&!/^lower\b/i.test(pick.trim()))return pick.trim().charAt(0).toUpperCase()+pick.trim().slice(1);
  }
  return first;
}
/** A step without lines, as one line on a combined screen. */
const asLine=(step:Step|undefined):Line[]=>step?[{label:step.label,...(step.instruction&&{detail:step.instruction})}]:[];
const sameLines=(a:Line[],b:Line[])=>a.length===b.length&&a.every((line,index)=>line===b[index]);
/** The lines a shared action shows when no job in the visit brings its own (the car's jack points). */
function canonical(vehicle:Session['vehicleId'],move:Move):{lines:Line[];clip?:{task:string;step:string};guide?:Guide}{
  if(move==='cool'||move==='wheels-on'||move.startsWith('cover'))return {lines:[{label:moveLabel(move)}]};
  for(const source of moveSources[move as keyof typeof moveSources]){
    const step=guidedTask(vehicle,source.task)?.steps.find(row=>row.key===source.step);
    if(!step)continue;
    const rule=jobRule(vehicle,source.task);
    const lines=objectLines(step as unknown as Step).filter(line=>{
      const own=rule.lines?.find(row=>row.match.test(line.label))?.ensure;
      return own===move||!own&&(line.state==='raise'&&move.startsWith('raise')||line.state==='lower'&&move==='lower');
    });
    if(lines.length)return {lines,clip:source,guide:(step as unknown as Step).guide};
  }
  return {lines:[{label:moveLabel(move)}]};
}

/**
 * The visit's screens for a session started with the organizer (work.plan). Returns null when the visit cannot be
 * organized (the caller keeps the older run order).
 */
export function planVisit<T extends Item>(session:Pick<Session,'vehicleId'>,items:T[],guided:(procedureId:string)=>boolean):PlannedItem<T>[]|null{
  if(!items.length)return [];
  const groups=groupJobs(items);
  const rotation=items.some(item=>item.procedure.id==='rotate'&&guided('rotate'));
  const visit=new Set(items.filter(item=>guided(item.procedure.id)).map(item=>item.procedure.id));
  const draft=groups.map((group,job)=>buildJob(session.vehicleId,job,group,guided(group[0].procedure.id),false,rotation,visit,rotation));
  const raises=draft.some(job=>job.acts.some(act=>act.ensure==='raise-front'||act.ensure==='raise-all'));
  // The wheels come off in this visit (a rotation, or a job that takes them off itself, the CR-V brake bleed): the wheel
  // checks use that window.
  const removes=rotation||draft.some(job=>job.acts.some(act=>act.wheels==='off'));
  const jobs=raises||removes?groups.map((group,job)=>buildJob(session.vehicleId,job,group,guided(group[0].procedure.id),raises,rotation,visit,removes)):draft;
  const entries=search(jobs);
  if(!entries)return null;
  for(const act of jobs.flatMap(job=>job.mirrors)){
    const at=entries.findLastIndex(entry=>entry.kind==='act'&&`${entry.act.item.procedure.id}:${entry.act.item.step.id}`===act.sameAs);
    if(at<0)return null;
    const from=entries[at];
    entries.splice(at+1,0,{kind:'act',act,silent:true,car:from.car,wheelsOff:from.kind==='act'&&from.wheelsOff,drains:from.drains});
  }
  return screens(session.vehicleId,entries,items);
}

function screens<T extends Item>(vehicle:Session['vehicleId'],entries:Entry[],items:T[]):PlannedItem<T>[]{
  const leadOf=(entry:Extract<Entry,{kind:'move'}>)=>
    entry.with.toSorted((a,b)=>Number(b.ensure===entry.move)-Number(a.ensure===entry.move)||b.rank-a.rank)[0];
  /** The step whose screen an entry belongs to: an action's own, or the step that shows a shared action. */
  const home=(entry:Entry)=>entry.kind==='act'?[entry.act.item.key]:entry.with.length?[leadOf(entry).item.key]:[];
  const moveLines=(entry:Extract<Entry,{kind:'move'}>)=>{
    const lead=leadOf(entry);
    if(lead?.lines.length)return {lines:lead.lines,item:lead.item as T,clip:undefined};
    // A step that is only this action (no lines of its own) shows as itself.
    if(lead&&!objectLines(lead.item.step).length)return {lines:[] as Line[],item:lead.item as T,clip:undefined};
    // Done ahead of the job that needs it (warming up before the car goes up): that job's own line.
    if(!lead&&entry.trigger?.ensure===entry.move&&entry.trigger.lines.length)return {lines:entry.trigger.lines,item:entry.trigger.item as T,clip:undefined};
    const fallback=canonical(vehicle,entry.move);
    return {lines:fallback.lines,item:(lead?.item??entry.trigger?.item) as T|undefined,clip:fallback.clip,guide:fallback.guide};
  };
  const shown=(entry:Entry)=>entry.kind==='act'?(entry.silent?0:Math.max(1,entry.act.lines.length)):moveLines(entry).lines.length;
  // Group entries into screens: an action joins the screen before it when they share a step, a shared action joins a
  // screen of shared actions while it stays short (warm up, loosen the nuts and raise the car are one screen).
  // Raising and lowering the car are screens of their own: nothing joins them, and only the set-up moves before a raise
  // (warm up, loosen the wheel nuts) share its screen.
  const lift=(entry:Entry)=>entry.kind==='move'&&(entry.move.startsWith('raise')||entry.move==='lower');
  const groups:Entry[][]=[];
  for(const entry of entries){
    const current=groups.at(-1);
    if(!current){groups.push([entry]);continue;}
    if(entry.kind==='act'&&entry.silent){current.push(entry);continue;}
    const visible=current.filter(row=>!(row.kind==='act'&&row.silent));
    // The under-the-hood stop is a screen of its own: hood checks join only each other, whatever their job.
    const hoodEntry=(row:Entry)=>row.kind==='act'&&!!row.act.hood;
    if(hoodEntry(entry)||visible.some(hoodEntry)){
      if(hoodEntry(entry)&&visible.length>0&&visible.every(hoodEntry))current.push(entry);else groups.push([entry]);
      continue;
    }
    const previous=visible.at(-1);
    const keys=new Set(previous?home(previous):[]);
    const shares=home(entry).some(key=>keys.has(key));
    const count=visible.reduce((sum,row)=>sum+shown(row),0)+shown(entry);
    const moves=visible.every(row=>row.kind==='move');
    const join=!previous||visible.some(lift)?false
      :lift(entry)?entry.kind==='move'&&entry.move!=='lower'&&moves&&count<=5
      :shares&&count<=6||entry.kind==='move'&&entry.move!=='cool'&&(moves||entry.move==='warm')&&count<=5
        // A job's own set-up move (taking off its under cover) goes on the screen of the work it opens up.
        ||entry.kind==='act'&&moves&&visible.every(row=>row.kind==='move'&&row.move.startsWith('cover')&&row.with.some(act=>act.job===entry.act.job))&&count<=6;
    if(join)current.push(entry);else groups.push([entry]);
  }
  // A piece of a step left short by interleaving (one or two lines) joins the screen before it when that screen is the
  // same job's, so a job's work doesn't jump through near-empty screens. Whole steps keep their researched screens.
  const visible=(entry:Entry)=>!(entry.kind==='act'&&entry.silent);
  const count=(group:Entry[])=>group.filter(visible).reduce((sum,entry)=>sum+shown(entry),0);
  const jobs=(group:Entry[])=>new Set(group.filter(visible).flatMap(entry=>entry.kind==='act'?[entry.act.item.procedure.id]:entry.with.map(act=>act.item.procedure.id)));
  const hoodGroup=(group:Entry[])=>group.some(entry=>entry.kind==='act'&&!entry.silent&&!!entry.act.hood);
  const pieces=new Map<string,number>();
  for(const group of groups)for(const key of new Set(group.flatMap(entry=>entry.kind==='act'?entry.silent?[]:[entry.act.item.key]:entry.with.map(act=>act.item.key))))
    pieces.set(key,(pieces.get(key)??0)+1);
  for(let at=groups.length-1;at>0;at--){
    const group=groups[at],before=groups[at-1];
    const acts=group.filter(entry=>entry.kind==='act'&&!entry.silent);
    if(!acts.length||group.some(entry=>entry.kind==='move')||before.some(lift)||count(group)>2||count(before)+count(group)>6)continue;
    if(hoodGroup(group)||hoodGroup(before))continue;
    if(!acts.every(entry=>entry.kind==='act'&&(pieces.get(entry.act.item.key)??1)>1))continue;
    const own=jobs(group),previous=jobs(before);
    if(own.size!==1||previous.size!==1||[...own][0]!==[...previous][0])continue;
    groups.splice(at-1,2,[...before,...group]);
  }
  // A one-line piece that could not join the screen before it joins the same job's next screen.
  for(let at=0;at<groups.length-1;at++){
    const group=groups[at],after=groups[at+1];
    const acts=group.filter(entry=>entry.kind==='act'&&!entry.silent);
    if(!acts.length||group.some(entry=>entry.kind==='move')||after.some(lift)||count(group)>1||count(group)+count(after)>6)continue;
    if(hoodGroup(group)||hoodGroup(after))continue;
    // A named action (torque the wheel nuts) keeps its own screen.
    if(!acts.every(entry=>entry.kind==='act'&&!entry.act.title&&(pieces.get(entry.act.item.key)??1)>1))continue;
    const own=jobs(group),next=jobs(after);
    if(own.size!==1||next.size!==1||[...own][0]!==[...next][0])continue;
    groups.splice(at,2,[...group,...after]);
  }
  // The screen that shows each step's last action completes it.
  const lastScreen=new Map<string,number>();
  groups.forEach((group,index)=>{for(const entry of group){
    if(entry.kind==='act')lastScreen.set(entry.act.item.key,index);else for(const act of entry.with)lastScreen.set(act.item.key,index);
  }});
  const byKey=new Map(items.map(item=>[item.key,item]));
  // The state each screen starts from: where the screens before it left the car. Moves don't change the wheels.
  const states:CarState[]=[];
  let now:CarState={car:0,wheelsOff:false,drains:[]};
  for(const group of groups){
    states.push(now);
    const last=group.at(-1)!;
    const wheels=group.findLast((entry):entry is Extract<Entry,{kind:'act'}>=>entry.kind==='act');
    now={car:last.car,wheelsOff:wheels?wheels.wheelsOff:now.wheelsOff,drains:last.drains};
  }
  let raised=false;
  return groups.map((group,index)=>{
    const content:{item:T;lines:Line[];title?:string;main?:boolean;task?:string}[]=[];
    let clip:{task:string;step:string}|undefined;
    let source:Guide|undefined;
    let move:Move|undefined;
    for(const entry of group){
      if(entry.kind==='act'){
        if(entry.silent)continue;
        const act=entry.act;
        content.push({item:act.item as T,lines:act.lines.length?act.lines:asLine(act.item.step),title:act.title,
          main:!!(act.drains||act.refills||act.drives||act.runs&&act.title)});
      } else {
        const shown=moveLines(entry);
        move=move&&['raise-front','raise-all','lower'].includes(move)?move:entry.move;
        if(entry.move.startsWith('raise')||entry.move==='lower')move=entry.move;
        clip??=shown.clip;
        if('guide' in shown)source??=shown.guide;
        content.push({item:(shown.item??items[0]) as T,lines:shown.lines.length?shown.lines:asLine(shown.item?.step),
          ...(shown.clip&&{task:shown.clip.task})});
        // Another job's conditions for the same raise (support it level, empty car) stay on the screen.
        const lead=leadOf(entry);
        for(const act of entry.with)if(act!==lead&&act.keep&&act.lines.length)content.push({item:act.item as T,lines:act.lines});
      }
    }
    const base=content[0]?.item??items[0];
    const lines=content.flatMap(row=>row.lines);
    const finishes=[...lastScreen].filter(([,at])=>at===index).map(([key])=>byKey.get(key)!).filter(Boolean)
      .map(item=>({procedure:item.procedure,step:item.step,key:item.key}));
    const contentItems=unique(content.map(row=>row.item),item=>item.key);
    const borrowed=!!move&&!group.some(entry=>entry.kind==='move'&&entry.with.length);
    const own=objectLines(base.step);
    const whole=contentItems.length===1&&!borrowed&&finishes.some(row=>row.key===base.key)&&(own.length?sameLines(lines,own):lines.length<=1);
    const carAfter=group.at(-1)!.car;
    if(group.some(entry=>entry.kind==='move'&&entry.move.startsWith('raise')))raised=true;
    const phase:RunPhase=move?.startsWith('raise')?'raised':move==='lower'?'after':carAfter>0?'raised':raised?'after':'before';
    const finishesBase=finishes.some(row=>row.key===base.key);
    const hood=hoodGroup(group)&&group.every(entry=>entry.kind==='act'&&(entry.silent||entry.act.hood));
    const shownKey=(step:string)=>group.find(entry=>entry.kind==='act'&&!entry.silent&&`${entry.act.item.procedure.id}:${entry.act.item.step.id}`===step);
    const acts=group.filter((entry):entry is Extract<Entry,{kind:'act'}>=>entry.kind==='act'&&!entry.silent);
    const wheelsOff=acts.length>0&&acts.every(entry=>entry.wheelsOff);
    const mirrors=group.flatMap(entry=>{
      if(entry.kind!=='act'||!entry.act.sameAs)return [];
      const from=shownKey(entry.act.sameAs);
      return from?.kind==='act'&&finishes.some(row=>row.key===entry.act.item.key)?[{key:entry.act.item.key,from:from.act.item.key}]:[];
    });
    const state=states[index];
    if(whole)return {...base,finishes,part:`${index}`,phase,state,...(move&&{move}),...(hood&&{hood}),...(mirrors.length&&{mirrors}),...(wheelsOff&&{wheelsOff})} as PlannedItem<T>;
    const steps=contentItems.map(item=>item.step);
    // A screen the organizer added shows the car's own references for that action, not the next job's.
    const guides=borrowed?(source?[source]:[]):steps.map(step=>step.guide).filter((guide):guide is Guide=>!!guide);
    const join=(texts:(string|undefined)[])=>[...new Set(texts.filter(Boolean))].join(' ')||undefined;
    const baseLines=content.filter(row=>row.item.key===base.key).flatMap(row=>row.lines);
    // A screen is named for its main action (the drain or the fill), else for its first line.
    const titled=content.find(row=>row.main&&row.title)?.title??content[0]?.title;
    const label=move&&!borrowed&&sameLines(lines,own)?base.step.label
      :move&&!/^cover|^wheels/.test(move)?moveLabel(move)
      :move?titled??lines[0]?.label??moveLabel(move)
      :sameLines(baseLines,own)?base.step.label
      :partTitle(base.step,baseLines,titled);
    const timerStep=steps.find(step=>step.guide?.timer&&finishes.some(row=>row.step===step));
    // Photos of the lines on this screen; jack tools and the support warning only where the car goes up or down.
    const shownViews=new Set(lines.flatMap(line=>line.views??[]));
    // A repeated check carries its original views and specification onto the later screen.
    const fromIds=new Set(lines.flatMap(line=>line.from??[]));
    const references=items.filter(item=>item.procedure.id===base.procedure.id&&
      objectLines(item.step).some(line=>line.from?.some(id=>fromIds.has(id))));
    const sourceGuides=[...guides,...references.flatMap(item=>item.step.guide?[item.step.guide]:[])];
    const objects=lines.filter((line):line is Exclude<Line,string>=>typeof line!=='string');
    const ownFrom=objects.length&&objects.every(line=>line.from?.length)?[...new Set(objects.flatMap(line=>line.from!))]:undefined;
    const ownRefs=objects.length&&objects.every(line=>line.refs)?[...new Set(objects.flatMap(line=>line.refs!))]:undefined;
    const lineSpecs=new Set(guides.flatMap(guide=>guide.checklist.flatMap(line=>typeof line==='string'?[]:line.specs??[])));
    const shownSpecs=new Set(lines.flatMap(line=>typeof line==='string'?[]:line.specs??[]));
    const lifts=!!move&&(move.startsWith('raise')||move==='lower');
    const jackTool=/jack|stand|chock|lift/i;
    // Only the kit of the lines on this screen (owner review 2026-12-12: under-cover tools on the dipstick screen). A line
    // without its own kit (a whole step, older data) brings its step's.
    const kitOf=(kind:'tools'|'parts')=>content.flatMap(row=>row.lines.flatMap(line=>line[kind]??row.item.step.guide?.[kind]??[]));
    const liftStep=objectLines(base.step).some(line=>line.state==='raise'||line.state==='lower');
    // A screen led by a step without guided research (the drive belt at the hood stop) takes its frame from the first
    // guided step on it; that step's own cues and warning stay with its own screen.
    const lent=base.step.guide?undefined:steps.find(row=>row.guide)?.guide;
    const frame=base.step.guide??(lent&&{...lent,normal:undefined,trouble:undefined,stop:undefined,photo:undefined});
    const step:Step={...base.step,
      id:borrowed?`visit-${move}`:base.step.id,
      label,
      instruction:borrowed?'':join(steps.map(row=>row.instruction))??base.step.instruction,
      measures:finishesBase&&!borrowed?base.step.measures:[],
      guide:frame&&{...frame,checklist:lines,
        ...(borrowed&&{from:[],researchId:undefined,normal:undefined,trouble:undefined,photo:undefined,stop:undefined}),
        // The step's own warning, cues and checks belong with its last action (the leak run's warning, not the refill's).
        ...(!finishesBase&&{normal:undefined,trouble:undefined,stop:undefined}),
        views:unique(sourceGuides.flatMap(guide=>guide.views),viewKey).filter(view=>shownViews.has(viewKey(view))||shownViews.has(view.id)),
        // The sub-steps, photos and figures of the lines on this screen, not of the whole step it was cut from (owner,
        // 2026-12-14: jack photos on the inverter cap screen).
        ...(!borrowed&&ownFrom&&{from:ownFrom}),
        refs:!borrowed&&ownRefs?ownRefs:[...new Set(guides.flatMap(guide=>guide.refs))],
        // A spec a line carries shows only where that line is (no lug nut torque on the lower screen).
        specs:unique([...guides.flatMap(guide=>guide.specs).filter(spec=>!lineSpecs.has(spec.text)),...sourceGuides.flatMap(guide=>guide.specs).filter(spec=>shownSpecs.has(spec.text))],spec=>spec.text),
        tools:[...new Set(borrowed?guides.flatMap(guide=>guide.tools):kitOf('tools'))].filter(tool=>lifts||!jackTool.test(tool)),
        ...(liftStep&&!lifts&&{stop:undefined}),
        parts:[...new Set(borrowed?guides.flatMap(guide=>guide.parts):kitOf('parts'))],
        timer:timerStep?.guide?.timer}};
    const covers=contentItems.slice(1).map(item=>({procedure:item.procedure,step:item.step,key:item.key}));
    const lineTasks=content.flatMap(row=>row.lines.filter(line=>typeof line!=='string').map(()=>row.task??row.item.procedure.id));
    return {...base,step,finishes,part:`${index}`,phase,built:true,lineTasks,
      ...(move&&{move}),...(covers.length&&{covers}),...(clip&&{clipSteps:[clip]}),
      ...(hood&&{hood,lineKeys:content.flatMap(row=>row.lines.map(()=>row.item.key))}),...(mirrors.length&&{mirrors}),...(wheelsOff&&{wheelsOff}),state} as PlannedItem<T>;
  });
}
