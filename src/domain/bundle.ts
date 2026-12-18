// The due bundle for Garage home (UI overhaul §4.2, §5): everything the planner would preselect, grouped by area, with
// professional work as Shop. Pure and framework-free.
import type { NeedItem,NeedsResult } from './needs';
import type { Procedure,VehicleId } from './model';

export type BundleArea={area:string;items:NeedItem[];pastDue:boolean};
export type Bundle={title:string;areas:BundleArea[];comingUp:NeedItem[];conditional:NeedItem[]};
type Catalog=Record<VehicleId,Record<string,Pick<Procedure,'category'>>>;

const areaNames:Record<string,string>={'Under hood':'Under the hood',Wheels:'Wheels and brakes',Underbody:'Underbody',Cabin:'Cabin',Finalize:'Finish'};
export const areaOrder=['Under the hood','Wheels and brakes','Underbody','Cabin','Finish','Findings','Shop','Your tasks'];
/** A task's area on Garage and Plan: Shop for professional work, else its procedure category. */
export const areaOf=(category:string|undefined,professional:boolean)=>professional?'Shop':category?areaNames[category]??category:'Findings';
export const areaRank=(area:string)=>{const index=areaOrder.indexOf(area);return index<0?areaOrder.length:index;};

/** What the planner preselects. Missing history counts as due (the no-unknown-history rule), unless deferred. */
export const inBundle=(item:NeedItem)=>item.defaultSelected||item.category==='unknown'&&!item.deferral;

export function bundleTitle(needs:Pick<NeedsResult,'minder'|'items'>,items:NeedItem[]){
  if(needs.minder?.rawCode&&items.some(item=>item.basis==='honda-minder'))return `Minder ${needs.minder.rawCode}`;
  const milestones=items.flatMap(item=>item.basis==='toyota-schedule'&&item.due.milestone?[item.due.milestone]:[]);
  if(milestones.length)return `${Math.max(...milestones).toLocaleString('en-US')}-mile service`;
  return 'Due now';
}

export function bundleFor(needs:NeedsResult,catalog:Catalog):Bundle{
  const items=needs.items.filter(inBundle);
  const groups=new Map<string,NeedItem[]>();
  for(const item of items){
    const category=item.taskId?catalog[needs.vehicleId][item.taskId]?.category:undefined;
    const area=areaOf(category,item.performer==='professional');
    groups.set(area,[...groups.get(area)??[],item]);
  }
  const areas=[...groups].sort(([a],[b])=>areaRank(a)-areaRank(b)).map(([area,rows])=>({area,items:rows,pastDue:rows.some(item=>item.category==='overdue')}));
  const order=(item:NeedItem)=>item.due.miles??Number.MAX_SAFE_INTEGER;
  return {
    title:bundleTitle(needs,items),areas,
    comingUp:needs.items.filter(item=>item.category==='upcoming').sort((a,b)=>order(a)-order(b)||(a.due.date??'').localeCompare(b.due.date??'')),
    conditional:needs.items.filter(item=>item.category==='conditional'),
  };
}

/** One area line: up to two task names, then "+N". */
export function areaParts(items:NeedItem[]){
  const names=[...new Set(items.map(item=>item.title))];
  // Later names continue the sentence: "Change engine oil, check fluid levels".
  const shown=names.slice(0,2).map((name,index)=>index?name.replace(/^[A-Z](?![A-Z0-9])/,letter=>letter.toLowerCase()):name);
  return {names:shown.join(', '),more:Math.max(0,names.length-2)};
}
export function areaLine(items:NeedItem[]){
  const {names,more}=areaParts(items);
  return more?`${names} +${more}`:names;
}
/** The plan button: "Plan 80,000-mile service", "Plan Minder B12 service" or "Plan service". */
export function planLabel(title:string){
  if(title==='Due now')return 'Plan service';
  return /^Minder /.test(title)?`Plan ${title} service`:`Plan ${title}`;
}

/** One word for a car on the switch. */
export type CarState='In progress'|'Planned'|'Past due'|'Finding'|'Needs reading'|'Due'|'Up to date';
/** drafts: open visits; started: those past Prepare (a visit only being prepared reads Planned, audit 2026-12-14 item 3). */
export function carState(needs:Pick<NeedsResult,'items'|'blockers'>|undefined,drafts:number,started=drafts):CarState|null{
  if(started)return 'In progress';
  if(drafts)return 'Planned';
  if(!needs)return null;
  if(needs.items.some(item=>item.category==='overdue'))return 'Past due';
  if(needs.items.some(item=>item.category==='condition'))return 'Finding';
  if(needs.blockers.some(blocker=>['enter-odometer','stale-odometer','enter-minder-code','minder-stale'].includes(blocker.kind)))return 'Needs reading';
  if(needs.items.some(inBundle))return 'Due';
  return 'Up to date';
}
