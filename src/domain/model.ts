import {stockFitment} from './supplies';
import {componentInstances,wheelAccess,wheelCoverage} from './wheel-area';
import { z } from 'zod';
import {documentedTireMove,rotationRecord} from './rotation';
import {inspectionSet,tireCoverage,tirePhase} from './tire-inspection';

export const profiles = {
  camry: {name:'2021 Toyota Camry Hybrid LE', short:'Camry Hybrid', details:'2.5L A25A-FXS hybrid / FWD / eCVT', approximate:80000},
  crv: {name:'2021 Honda CR-V', short:'CR-V', details:'1.5L turbo gasoline / AWD / CVT', approximate:60000},
} as const;
export const vehicleId = z.enum(['camry','crv']);
export type VehicleId = z.infer<typeof vehicleId>;
export const uuid = z.uuid();
export const mileage = z.number().int().min(0).max(2_000_000);
export const condition = z.enum(['green','yellow','red','gray','na']);
export type Condition = z.infer<typeof condition>;
export const conditions = {
  green:{label:'Acceptable',tone:'#237652',mark:'✓'},
  yellow:{label:'Monitor',tone:'#a15805',mark:'!'},
  red:{label:'Action required',tone:'#ac303c',mark:'×'},
  gray:{label:'Not inspected',tone:'#606875',mark:'–'},
  na:{label:'Not applicable',tone:'#606875',mark:'○'},
} as const;
export const flagNames = {
  dust:'Primarily dirt or dusty roads', heavy:'Primarily heavy load / roof carrier',
  cold:'Repeated trips under 5 miles below 32°F', idle:'Extensive idling or low-speed commercial driving',
  otherOil:'Last oil change used something other than 0W-16', soot:'Primarily urban driving with high soot',
  mountain:'Regular very slow mountain driving or trailer towing', islands:'Toyota Hawaii / Puerto Rico fuel additive schedule',
} as const;
export const flag = z.enum(['dust','heavy','cold','idle','otherOil','soot','mountain','islands']);
export type Flag = z.infer<typeof flag>;
export const vehicle = z.object({id:vehicleId, odometer:mileage.nullable(), asOf:z.iso.date().nullable(),
  vin:z.string().regex(/^[A-HJ-NPR-Z0-9]{17}$/).or(z.literal('')), trim:z.string().trim().max(80),
  inService:z.iso.date().nullable(), flags:z.array(flag).max(8)}).refine(car=>(car.odometer===null)===(car.asOf===null),{message:'Mileage and reading date must be recorded together.',path:['asOf']});
export type Vehicle = z.infer<typeof vehicle>;
export const order = z.enum(['Cabin','Under hood','Wheels','Underbody','Finalize']);
export const sourceId = z.enum(['H','T','O','F','L','HT','TT','D']);
export const measure = z.object({id:z.string(), label:z.string(), unit:z.string(), min:z.number().default(0), max:z.number().default(10000),required:z.boolean().default(false)});
export const step = z.object({id:z.string(), label:z.string(), instruction:z.string(), location:z.string(), positions:z.array(z.string()).min(1), measures:z.array(measure)});
export const procedure = z.object({id:z.string(), title:z.string(), category:order, action:z.enum(['inspect','replace','clean','service','reset']),
  description:z.string(), skill:z.enum(['Owner check','Service procedure','Factory procedure needed','Owner record']),
  minutes:z.tuple([z.number(),z.number()]).nullable(), tools:z.array(z.string()), supplies:z.array(z.string()),
  specs:z.array(z.object({text:z.string(),source:sourceId,section:z.string()})), sources:z.array(sourceId),
  prep:z.array(z.string()), steps:z.array(step).min(1), stop:z.string(), final:z.string(), disposal:z.string()});
export type Procedure = z.infer<typeof procedure>;
export type Step = z.infer<typeof step>;
export const result = z.object({done:z.boolean().default(false), status:condition.default('gray'),
  notes:z.string().max(5000).default(''), followUp:z.string().max(500).default(''),
  tireCoverage:tireCoverage.optional(),
  wheelCoverage:wheelCoverage.optional(),originalBrakeFit:z.boolean().optional(),
  readings:z.record(z.string(),z.number().finite()).default({})});
export type Result = z.infer<typeof result>;
export const taskState = z.enum(['pending','done','deferred','skipped']);
export const work = z.object({
  rotation:rotationRecord.optional(),
  tireMove:documentedTireMove.optional(),tireMoveSet:uuid.optional(),rotationLoggedAt:z.iso.datetime().optional(),
  inspectionSet:inspectionSet.optional(),
  tirePhase:tirePhase.optional(),
  wheelAccess:wheelAccess.optional(),wheelReport:z.string().trim().min(1).max(500).optional(),
  componentInstances:componentInstances.optional(),
  date:z.iso.date(), odometer:mileage.nullable(), performedBy:z.enum(['DIY','Dealership','Independent shop','Other']),
  code:z.string().max(50).default(''), oilLife:z.number().int().min(0).max(100).nullable().default(null),
  notes:z.string().max(10000).default(''), cents:z.number().int().min(0).max(1e8).nullable().default(null),
  cursor:z.number().int().min(0).max(1000).default(0), resets:z.array(z.string().max(15)).max(9).default([]),
  taskStates:z.record(z.string(),taskState).default({}), reasons:z.record(z.string(),z.string().max(500)).default({}),
  results:z.record(z.string(),result).default({}),
});
export type Work = z.infer<typeof work>;
export const taskSnapshot = z.object({
  procedure, reason:z.string().max(1000),
  milestone:z.number().int().positive().nullable().default(null),
});
export type TaskSnapshot = z.infer<typeof taskSnapshot>;
export const session = z.object({id:uuid,vehicleId,version:z.string(),revision:z.number().int(),status:z.enum(['draft','finished']),
  tasks:z.array(taskSnapshot),work,updatedAt:z.string()});
export type Session = z.infer<typeof session>;
export const photoMoment=z.enum(['progress','before','after','finding']);
export const photoMoments={progress:'During work',before:'Before',after:'After',finding:'Finding'} as const;
export const servicePhotoStep='service-photo';
export const photo = z.object({id:uuid,vehicleId,sessionId:uuid,task:z.string(),step:z.string(),position:z.string(),instance:z.string(),component:z.string().optional(),
  date:z.iso.date(),odometer:mileage.nullable(),notes:z.string(),
  evidence:z.object({moment:photoMoment,resultKey:z.string().nullable(),status:condition.nullable(),
    readings:z.record(z.string(),z.number().finite()),findingId:uuid.nullable(),attachedAt:z.iso.datetime().optional()}).optional(),
  width:z.number().nullable(),height:z.number().nullable(),kind:z.enum(['photo','document']),name:z.string()});
export type Photo = z.infer<typeof photo>;
export const entryKinds = z.enum(['issue','diagnostic','replacement','inventory','expense','odometer','shopping','minder']);
export type EntryKind = z.infer<typeof entryKinds>;
export const entry = z.object({
  id:uuid, vehicleId, kind:entryKinds, title:z.string().trim().min(1).max(160), date:z.iso.date(),
  odometer:mileage.nullable(), notes:z.string().max(6000), state:z.string().max(40),
  component:z.string().max(100), position:z.string().max(80), quantity:z.number().min(0).max(1e7).nullable(),
  unit:z.string().max(35), cents:z.number().int().min(0).max(1e8).nullable(), sku:z.string().max(80),
  vendor:z.string().max(120), link:z.url({protocol:/^https?$/}).or(z.literal('')), revision:z.number().int().min(0),
  stockFitment:stockFitment.optional(),
  tireSetId:uuid.optional(),recordedAt:z.iso.datetime().optional(),
  linkedSessionId:uuid.or(z.literal('')).default(''), resolutionSessionId:uuid.optional(), resolvedOn:z.iso.date().or(z.literal('')).default(''),
});
export type Entry = z.infer<typeof entry>;
export const reportItem = z.object({id:uuid,revision:z.number(),createdAt:z.string(),photos:z.boolean(),costs:z.boolean(),detailed:z.boolean()});
export type ReportItem = z.infer<typeof reportItem>;
export function emptyResult(): Result {return {done:false,status:'gray',notes:'',followUp:'',readings:{}};}
export function resultKey(task:string,stepId:string,position:string){return [task,stepId,position].join('/');}
export function localDate(date = new Date()){
  return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Indiana/Indianapolis',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
}
