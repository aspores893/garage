// Imported service history (CARFAX export), docs/PLANNING-CONTRACTS.md §5. Pure: parses the file, maps each
// original description to catalog tasks and builds an import plan. src/server/history-import.ts applies it.
import {createHash} from 'node:crypto';
import {z} from 'zod';
import {catalog} from '../content/catalog';
import {historyProvenance,mileage,provenanceQualifier,type HistoryProvenance,type VehicleId,type Work} from './model';

export const historyImportFormat='homebase-garage.history-import/1';
const description=z.string().trim().min(1).max(200);
const provider=z.string().trim().min(1).max(120);
const serviceEvent=z.object({date:z.iso.date(),odometer:mileage.nullable(),provider,items:z.array(description).min(1).max(60)});
const administrativeEvent=z.object({date:z.iso.date(),odometer:mileage.nullable().optional(),provider,items:z.array(description).min(1).max(60)});
const vehicleHistory=z.object({
  reportedColor:z.string().max(60).optional(),
  latestReportedOdometer:z.object({miles:mileage,date:z.iso.date()}).optional(),
  services:z.array(serviceEvent).max(500).default([]),
  administrative:z.array(administrativeEvent).max(500).default([]),
});
/** Only the two owned vehicles are accepted; any other vehicle key is rejected. */
export const historyFile=z.object({
  format:z.literal(historyImportFormat),
  source:z.object({id:z.string().trim().min(1).max(80),publisher:z.string().max(120).optional()}),
  vehicles:z.object({camry:vehicleHistory.optional(),crv:vehicleHistory.optional()}).strict(),
});
export type HistoryFile=z.infer<typeof historyFile>;
type Qualifier=z.infer<typeof provenanceQualifier>;
type ProvenanceItem=HistoryProvenance['items'][number];

// ---------------------------------------------------------------- description mapping
export type DescriptionMapping=
  |{kind:'task';tasks:string[];qualifier?:Qualifier;note?:string}
  |{kind:'visit-level';milestone:number|null}
  |{kind:'unmapped';note?:string};

const normalize=(text:string)=>text.trim().replace(/\s+/g,' ').replace(/\.$/,'').toLowerCase();
/** Recognizes a named service visit in any spelling ("15000 mile service performed.") so it is visit-level, never unmapped. */
const namedService=/^(\d{1,3}(?:,\d{3})+|\d+) mile service performed$/;
const namedMilestone=/^(\d{1,3}(?:,\d{3})*) mile service performed$/i;
/**
 * The milestone a named service description claims, or null. Same rule as the needs engine (src/domain/needs.ts
 * namedMilestones), which reads it from the stored provenance text: only a milestone the engine will use is reported.
 */
export function namedServiceMilestone(text:string):number|null{
  const match=text.trim().match(namedMilestone);
  return match?Number(match[1].replaceAll(',','')):null;
}
const visitLevel=new Set(['vehicle serviced','maintenance inspection completed','pre-delivery inspection completed']);
const rearDifferential='rear differential fluid flushed/changed';
type Rule={tasks:string[];qualifier?:Qualifier;note?:string};
/** The contract mapping table (§5). Keys are normalized CARFAX descriptions. */
const rules:Record<string,Rule|((vehicle:VehicleId,siblings:Set<string>)=>Rule|null)>={
  'oil and filter changed':{tasks:['oil-filter']},
  'tires rotated':{tasks:['rotate']},
  'cabin air filter replaced/cleaned':{tasks:['cabin-filter'],qualifier:'replaced-or-cleaned',note:'Replaced or cleaned; the record does not say which.'},
  'air filter replaced':{tasks:['engine-filter'],qualifier:'interpreted',note:'Read as the engine air filter; listed separately from the cabin air filter.'},
  'brake fluid flushed/changed':{tasks:['brake-fluid']},
  [rearDifferential]:{tasks:['diff']},
  'differential fluid flushed/changed':(_vehicle,siblings)=>siblings.has(rearDifferential)
    ?{tasks:['diff'],qualifier:'duplicate-description',note:'Same service as the rear differential fluid listed on this visit. No CVT service inferred.'}
    :null,
  'brakes checked':{tasks:['brake-visual']},
  'fluids checked':{tasks:['fluids']},
  'floor mat(s) checked':{tasks:['floor']},
  'wipers/washers checked':{tasks:['wipers']},
  'exhaust system checked':{tasks:['exhaust']},
  'steering/suspension checked':{tasks:['steering','suspension']},
  'cooling system checked':{tasks:['cool-inspect']},
  'radiator checked':{tasks:['cool-inspect']},
  'antifreeze/coolant checked':{tasks:['cool-inspect']},
  'driveshaft checked':vehicle=>vehicle==='camry'?{tasks:['cv'],qualifier:'interpreted',note:'Toyota schedules the drive shaft boots.'}:null,
  'maintenance reminder reset':vehicle=>({tasks:['reset'],...vehicle==='crv'&&{note:'No Maintenance Minder codes recorded.'}}),
};
/** Map one original description. `siblings` are the other descriptions on the same visit. */
export function mapDescription(vehicle:VehicleId,text:string,siblings:readonly string[]=[]):DescriptionMapping{
  const key=normalize(text);
  if(namedService.test(key))return {kind:'visit-level',milestone:namedServiceMilestone(text)};
  if(visitLevel.has(key))return {kind:'visit-level',milestone:null};
  const rule=rules[key];
  const resolved=typeof rule==='function'?rule(vehicle,new Set(siblings.map(normalize))):rule;
  return resolved?{kind:'task',...resolved}:{kind:'unmapped'};
}

// ---------------------------------------------------------------- identities
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
/** Deterministic UUID (version-4 layout) derived from a stable name. */
export function stableUuid(name:string){
  const hex=hash(name);
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-${(8|parseInt(hex[16],16)&3).toString(16)}${hex.slice(17,20)}-${hex.slice(20,32)}`;
}
export const providerSlug=(name:string)=>name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'unknown';
export const importKey=(vehicle:VehicleId,kind:'service'|'administrative',date:string,name:string)=>
  `carfax:${vehicle}:${kind}:${date}:${providerSlug(name)}`;
export const importSessionId=(key:string)=>stableUuid('history-import/'+key);
/** Franchise dealers are named after the make they sell; any other provider is an independent shop. */
export function performedBy(name:string):Work['performedBy']{
  return /\b(toyota|honda|lexus|acura)\b/i.test(name)?'Dealership':'Independent shop';
}

// ---------------------------------------------------------------- plan
export type PlannedTask={id:string;title:string|null;reason:string};
type PlannedBase={vehicle:VehicleId;importKey:string;date:string;miles:number|null;provider:string;descriptions:string[];hash:string};
export type PlannedService=PlannedBase&{kind:'service';sessionId:string;performedBy:Work['performedBy'];tasks:PlannedTask[];provenance:HistoryProvenance};
export type PlannedAdministrative=PlannedBase&{kind:'administrative'};
export type PlannedEvent=PlannedService|PlannedAdministrative;
export type ImportPlan={sourceId:string;events:PlannedEvent[];errors:string[]};

const eventHash=(kind:string,vehicle:VehicleId,date:string,miles:number|null,name:string,items:string[])=>
  hash(JSON.stringify({kind,vehicle,date,miles,provider:name,items}));
const clip=(text:string,max:number)=>text.length<=max?text:text.slice(0,max-1).trimEnd()+'…';

function planService(vehicle:VehicleId,event:z.infer<typeof serviceEvent>,sourceId:string,errors:string[]):PlannedService{
  const key=importKey(vehicle,'service',event.date,event.provider);
  const tasks=new Map<string,PlannedTask>();
  const items:ProvenanceItem[]=[];
  const visit:number[]=[];
  const customId=(index:number,text:string)=>'custom-'+stableUuid(`${key}/custom/${index}/${text}`);
  event.items.forEach((text,index)=>{
    const mapping=mapDescription(vehicle,text,event.items.filter((_,other)=>other!==index));
    if(mapping.kind==='visit-level'){
      visit.push(items.length);
      items.push({text,task:null,qualifier:'visit-level'});
      return;
    }
    if(mapping.kind==='unmapped'){
      const id=customId(index,text);
      tasks.set(id,{id,title:clip(text,160),reason:text});
      items.push({text,task:id,qualifier:'unmapped',...mapping.note&&{note:mapping.note}});
      return;
    }
    const missing=mapping.tasks.filter(task=>!catalog[vehicle][task]);
    if(missing.length){
      errors.push(`${key}: "${text}" maps to ${missing.join(', ')}, which does not apply to the ${vehicle}.`);
      return;
    }
    for(const task of mapping.tasks){
      const prior=tasks.get(task);
      tasks.set(task,{id:task,title:null,reason:prior?`${prior.reason}; ${text}`:text});
    }
    const [first,...also]=mapping.tasks;
    const note=[mapping.note,also.length?`Also ${also.join(', ')}.`:''].filter(Boolean).join(' ');
    items.push({text,task:first,...mapping.qualifier&&{qualifier:mapping.qualifier},...note&&{note}});
  });
  if(!tasks.size&&visit.length){
    // Only visit-level descriptions: keep the visit as one service item so the record is never empty. The items point at
    // that placeholder (src/ui/history-visit.tsx shows it once); the needs engine recognizes visit-level inspections
    // from the description text and qualifier (rule 5b), never from task===null.
    const texts=visit.map(index=>items[index].text);
    const specific=texts.filter(text=>normalize(text)!=='vehicle serviced');
    const id=customId(-1,texts.join('/'));
    tasks.set(id,{id,title:clip((specific.length?specific:texts).join('; '),160),reason:texts.join('; ')});
    for(const index of visit)items[index]={...items[index],task:id,note:'Visit-level description; kept as the service item.'};
  }
  const provenance=historyProvenance.safeParse({source:'import',sourceId,importKey:key,provider:event.provider,items});
  if(!provenance.success)errors.push(`${key}: ${z.prettifyError(provenance.error)}`);
  return {kind:'service',vehicle,importKey:key,sessionId:importSessionId(key),date:event.date,miles:event.odometer,provider:event.provider,
    performedBy:performedBy(event.provider),descriptions:event.items,hash:eventHash('service',vehicle,event.date,event.odometer,event.provider,event.items),
    tasks:[...tasks.values()].map(task=>({...task,reason:clip(task.reason,1000)})),
    provenance:provenance.success?provenance.data:{source:'import',sourceId,importKey:key,provider:event.provider,items:[]}};
}

/** Parse and map a history file. A plan with errors must not be applied. */
export function buildImportPlan(raw:unknown,{today}:{today:string}):ImportPlan{
  const parsed=historyFile.safeParse(raw);
  if(!parsed.success)return {sourceId:'',events:[],errors:[z.prettifyError(parsed.error)]};
  const {source,vehicles}=parsed.data;
  const errors:string[]=[],events:PlannedEvent[]=[];
  for(const vehicle of ['camry','crv'] as const){
    const history=vehicles[vehicle];
    if(!history)continue;
    for(const event of history.services)events.push(planService(vehicle,event,source.id,errors));
    for(const event of history.administrative){
      const miles=event.odometer??null;
      events.push({kind:'administrative',vehicle,importKey:importKey(vehicle,'administrative',event.date,event.provider),date:event.date,miles,
        provider:event.provider,descriptions:event.items,hash:eventHash('administrative',vehicle,event.date,miles,event.provider,event.items)});
    }
  }
  const seen=new Set<string>();
  for(const event of events){
    if(seen.has(event.importKey))errors.push(`${event.importKey}: more than one event with this date and provider.`);
    seen.add(event.importKey);
    if(event.date>today)errors.push(`${event.importKey}: dated in the future.`);
  }
  // Chronological, services before administrative rows on the same date, so readings are applied in order.
  events.sort((a,b)=>a.vehicle.localeCompare(b.vehicle)||a.date.localeCompare(b.date)||a.kind.localeCompare(b.kind)*-1||a.importKey.localeCompare(b.importKey));
  return {sourceId:source.id,events,errors};
}
