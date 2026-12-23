import {purchase} from './rockauto';
import {stockFitment,supplyKey} from './supplies';
import {componentInstances,wheelAccess,wheelCoverage} from './wheel-area';
import { z } from 'zod';
import {documentedTireMove,rotationRecord,toolName} from './rotation';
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
  red:{label:'Needs service',tone:'#ac303c',mark:'×'},
  gray:{label:'Not inspected',tone:'#606875',mark:'–'},
  na:{label:'Not applicable',tone:'#606875',mark:'○'},
} as const;
export const flagNames = {
  dust:'Mostly dirt or dusty roads', heavy:'Mostly heavy loads or a roof carrier',
  cold:'Repeated trips under 5 miles below 32°F', idle:'Lots of idling or slow delivery-type driving',
  otherOil:'Last oil change wasn’t 0W-16', soot:'Mostly city driving with heavy soot',
  mountain:'Regular slow mountain driving or towing a trailer', islands:'Hawaii or Puerto Rico fuel additive schedule',
} as const;
export const flag = z.enum(['dust','heavy','cold','idle','otherOil','soot','mountain','islands']);
export type Flag = z.infer<typeof flag>;
export const vehicle = z.object({id:vehicleId, odometer:mileage.nullable(), asOf:z.iso.date().nullable(),
  vin:z.string().regex(/^[A-HJ-NPR-Z0-9]{17}$/).or(z.literal('')), trim:z.string().trim().max(80),
  plate:z.string().trim().toUpperCase().max(12).optional(),
  inService:z.iso.date().nullable(), flags:z.array(flag).max(8),
  /** The owner's service intervals in miles, by care-policy interval id ('oil', 'cabin-filter', …); absent ids use the
   *  default schedule (src/content/care-policy.json). */
  intervals:z.record(z.string().max(40),z.number().int().min(500).max(200_000)).optional(),
  /** Retained for older vehicle records. */
  washedOn:z.iso.date().nullable().optional()}).refine(car=>(car.odometer===null)===(car.asOf===null),{message:'Mileage and reading date must be recorded together.',path:['asOf']});
export type Vehicle = z.infer<typeof vehicle>;
export const order = z.enum(['Cabin','Under hood','Wheels','Underbody','Finalize']);
export const sourceId = z.enum(['H','T','O','F','L','HT','TT','D','HC','CCN','SG']);
export const measure = z.object({id:z.string(), label:z.string(), unit:z.string(), min:z.number().default(0), max:z.number().default(10000),required:z.boolean().default(false)});
/** Milestone 4: one evidence field on a record-only or shop entry. Values live in work.recordFields[taskId][fieldId]. */
export const recordField = z.object({id:z.string(), label:z.string(), kind:z.enum(['number','text','yes-no']), unit:z.string().default(''),
  min:z.number().optional(), max:z.number().optional(), required:z.boolean().default(false), source:z.string().optional()});
export type RecordField = z.infer<typeof recordField>;
/** Milestone 4 (additive, optional so older session snapshots still parse). Everything a guided step shows in context. */
export const stepSpec = z.object({text:z.string(), source:z.string(), section:z.string().default('')});
export const stepGuide = z.object({
  /** Research action id this step comes from, e.g. T-OIL-LEVEL-P01-STEP-03 (provenance; never shown as text). */
  researchId:z.string().optional(),
  /** Vehicle diagram under public/guide (e.g. /guide/camry-bay.svg), optionally with a highlighted region key. */
  figure:z.object({src:z.string(), alt:z.string(), highlight:z.string().optional()}).optional(),
  /** Interactive views (src/content/photo-views.json) shown in the step, first one open, with the step's part marked. */
  views:z.array(z.object({id:z.string(),mark:z.string().optional()})).default([]),
  /** Reference photo ids from src/content/guided-photo-assets.json, in display order. */
  refs:z.array(z.string()).default([]),
  /** Values needed at this step (torque, quantity, grade, limit), with source. */
  specs:z.array(stepSpec).default([]),
  /** Stop condition specific to this step. */
  stop:z.string().optional(),
  /** Instructions for an alternative method when the main method does not work. */
  fallback:z.object({label:z.string(),instruction:z.string()}).optional(),
  /** Condition cues for observation steps. */
  normal:z.string().optional(), trouble:z.string().optional(),
  /** Suggested owner photo for documentation, e.g. "Dipstick showing the level". */
  photo:z.string().optional(),
  /** The step's actions as a short checklist the owner can tick while working (an aid only: never recorded as a result).
   *  Each item is a short action name, optionally with the full instruction shown when expanded. Plain strings are older snapshots. */
  checklist:z.array(z.union([z.string(),z.object({label:z.string(),detail:z.string().optional(),
    /** On a screen that combines several researched sub-steps: the sub-step's own actions, shown when the line expands. */
    items:z.array(z.object({label:z.string(),detail:z.string().optional()})).optional(),
    /** Photo views (src/content/photo-views.json ids) for this line; opening or reaching the line shows the first. */
    views:z.array(z.string()).optional(),
    /** A sub-step's stop condition, on a combined screen whose own stop covers its main sub-step. */
    stop:z.string().optional(),
    /** On a raise or lower screen: the car's state for this line (ground, raise, raised, lower). A service with several lift
     *  jobs merges these screens so the car goes up once and comes down once (src/domain/run-order.ts). */
    state:z.enum(['ground','raise','raised','lower']).optional(),
    /** On a combined screen: the researched sub-steps this line comes from, so its photo can start that sub-step's clip. */
    from:z.array(z.string()).optional(),
    /** On a combined screen: the tools and parts this line itself uses, so a screen the visit organizer rebuilds from
     *  some of these lines lists only theirs. */
    tools:z.array(z.string()).optional(), parts:z.array(z.string()).optional(),
    /** On a combined screen: the photos and figures this line itself uses (its views' images and its sub-steps' figures). */
    refs:z.array(z.string()).optional(),
    /** The screen's specs (guide.specs texts) this line uses: each sits on the last line built from its sub-step
     *  (round 4 frame B3: "30 ft-lbs" beside "Refit the drain plug"). */
    specs:z.array(z.string()).optional()})])).default([]),
  /** The researched sub-steps a combined screen covers, in order (its own key among them). Absent on a single sub-step. */
  from:z.array(z.string()).optional(),
  /** A researched wait or run time, offered as a countdown, e.g. {seconds:300,label:'More than 5 minutes off'}. */
  timer:z.object({seconds:z.number().int().positive(),label:z.string(),
    /** On a screen built from several sub-steps, the sub-step it waits in: the countdown sits in that line. */from:z.string().optional()}).optional(),
  /** Items from the job's own tool and part lists that this step uses (owner request: "Parts needed" / "Tools needed"). */
  tools:z.array(z.string()).default([]), parts:z.array(z.string()).default([]),
});
export const step = z.object({id:z.string(), label:z.string(), instruction:z.string(), location:z.string(), positions:z.array(z.string()).min(1), measures:z.array(measure),
  guide:stepGuide.optional()});
export const procedure = z.object({id:z.string(), title:z.string(), category:order, action:z.enum(['inspect','replace','clean','service','reset']),
  description:z.string(), skill:z.enum(['Owner check','Service procedure','Factory procedure needed','Owner record']),
  minutes:z.tuple([z.number(),z.number()]).nullable(), tools:z.array(z.string()), supplies:z.array(z.string()),
  specs:z.array(z.object({text:z.string(),source:sourceId,section:z.string()})), sources:z.array(sourceId),
  prep:z.array(z.string()), steps:z.array(step).min(1), stop:z.string(), final:z.string(), disposal:z.string(),
  /** Milestone 4 (additive): what a record-only or shop entry captures for this task (research completion_contract evidence fields). */
  record:z.array(recordField).optional()});
export type Procedure = z.infer<typeof procedure>;
export type Step = z.infer<typeof step>;
export const result = z.object({done:z.boolean().default(false), status:condition.default('gray'),
  notes:z.string().max(5000).default(''), followUp:z.string().max(500).default(''),
  tireCoverage:tireCoverage.optional(),
  wheelCoverage:wheelCoverage.optional(),originalBrakeFit:z.boolean().optional(),
  /** Fluids topped up at this check: washer fluid at the under-the-hood stop (owner, 2026-12-14). */
  toppedUp:z.array(z.enum(['washer'])).optional(),
  readings:z.record(z.string(),z.number().finite()).default({})});
export type Result = z.infer<typeof result>;
export const taskState = z.enum(['pending','done','deferred','skipped']);
// Milestone 3 planning contracts (see docs/PLANNING-CONTRACTS.md).
/** plan: selecting operations; prepare: consolidated preparation; work: performing or recording. */
export const workStage = z.enum(['plan','prepare','work']);
export type WorkStage = z.infer<typeof workStage>;
/** How a task is carried out: step-by-step guidance, a compact result record, or arranged with a shop. */
export const executionMode = z.enum(['guided','record','professional']);
export type ExecutionMode = z.infer<typeof executionMode>;
/** How a 'done' task is known. Only 'guided' can carry owner-observed conditions; the others never imply a passed inspection. */
export const taskEvidence = z.enum(['guided','recorded','shop-document','import']);
export type TaskEvidence = z.infer<typeof taskEvidence>;
export const provenanceQualifier = z.enum(['replaced-or-cleaned','interpreted','visit-level','duplicate-description','unmapped']);
export const historyProvenance = z.object({
  source:z.literal('import'), sourceId:z.string().max(80), importKey:z.string().max(200), provider:z.string().max(120),
  items:z.array(z.object({text:z.string().max(200), task:z.string().max(100).nullable(), qualifier:provenanceQualifier.optional(), note:z.string().max(300).optional()})).max(60),
});
export type HistoryProvenance = z.infer<typeof historyProvenance>;
export const odometerSource = z.enum(['owner','session','record','import','backfill']);
export const odometerReading = z.object({id:z.uuid(), vehicleId:z.enum(['camry','crv']), observedOn:z.iso.date(), miles:z.number().int().min(0).max(2_000_000),
  source:odometerSource, sessionId:z.uuid().nullable(), note:z.string().max(500)});
export type OdometerReading = z.infer<typeof odometerReading>;
/** A photo of the dashboard saved with an odometer reading. */
export const readingPhoto = z.object({id:z.uuid(), vehicleId:z.enum(['camry','crv']), readingId:z.uuid(), observedOn:z.iso.date(), width:z.number().nullable(), height:z.number().nullable()});
export type ReadingPhoto = z.infer<typeof readingPhoto>;
/** The owner's photo of one of their tools (migration 008). `tool` is the normalized tool name (toolKey). */
export const toolPhoto = z.object({id:z.uuid(), tool:z.string().min(1).max(120).transform(toolName), name:z.string().max(120), width:z.number().nullable(), height:z.number().nullable()});
export type ToolPhoto = z.infer<typeof toolPhoto>;
/** One key per tool name, so "Floor jack" in any job finds the same photo. */
export const toolKey = (name:string) => name.toLowerCase().replace(/\s+/g,' ').trim().slice(0,120);
export const minderObservation = z.object({id:z.uuid(), vehicleId:z.literal('crv'), observedOn:z.iso.date(), miles:z.number().int().min(0).max(2_000_000).nullable(),
  rawCode:z.string().max(20), mainCode:z.enum(['A','B']).nullable(), subCodes:z.array(z.enum(['1','2','3','4','5','6','7'])), oilLifePct:z.number().int().min(0).max(100).nullable()});
export type MinderObservation = z.infer<typeof minderObservation>;
export const deferral = z.object({id:z.uuid(), vehicleId:z.enum(['camry','crv']), taskId:z.string().min(1).max(100), requirementKey:z.string().max(200).nullable(),
  reason:z.string().trim().min(1,'Say why this is deferred.').max(500), deferredOn:z.iso.date(), miles:z.number().int().min(0).max(2_000_000).nullable(),
  untilDate:z.iso.date().nullable(), untilMiles:z.number().int().min(0).max(2_000_000).nullable(), sessionId:z.uuid().nullable(),
  status:z.enum(['open','resolved','withdrawn']), resolvedSessionId:z.uuid().nullable(), resolvedOn:z.iso.date().nullable(), revision:z.number().int().min(0)});
export type Deferral = z.infer<typeof deferral>;
/** A history_imports row as returned by the API (kind 'administrative' never affects maintenance). */
export const historyImport = z.object({importKey:z.string(), vehicleId:z.enum(['camry','crv']), sourceId:z.string(), kind:z.enum(['service','administrative']),
  eventDate:z.iso.date(), miles:z.number().int().nullable(), provider:z.string(), descriptions:z.array(z.string()), sessionId:z.uuid().nullable(),
  sourceHash:z.string(), importedAt:z.string()});
export type HistoryImport = z.infer<typeof historyImport>;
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
  pausedSteps:z.record(z.string(),z.number().int().nonnegative()).optional(),
  /** What's ticked on screen: step lines (line numbers) and Prepare's get-out list (item keys). Saved with the visit so it
   *  follows the owner to another device (cleanup plan chunk 6). Never a result: a tick records nothing as done. */
  ticks:z.record(z.string().max(300),z.array(z.union([z.number().int().min(0).max(500),z.string().max(200)])).max(300)).optional(),
  stockUsed:z.array(z.object({task:z.string().min(1).max(100),key:supplyKey,inventoryId:uuid,
    name:z.string().min(1).max(350),unit:z.string().max(35),quantity:z.number().min(0).max(1e7).nullable()})).max(150).optional(),
  jobNotes:z.record(z.string(),z.string().max(1000)).optional(),
  jobDecisions:z.record(z.string(),z.enum(['done','skipped','incomplete','deferred'])).optional(),
  taskStates:z.record(z.string(),taskState).default({}), reasons:z.record(z.string(),z.string().max(500)).default({}),
  results:z.record(z.string(),result).default({}),
  // Milestone 3 (additive; older rows parse with defaults).
  provider:z.string().trim().max(120).default(''),
  /** Shop per professional task in a mixed DIY + shop session; `provider` is the session's shop only when every task is a shop task. */
  taskProviders:z.record(z.string(),z.string().trim().max(120)).default({}),
  /** Milestone 4: record-only / shop evidence per task (see procedure.record). Never inferred; absent means not recorded. */
  recordFields:z.record(z.string(),z.record(z.string(),z.union([z.number(),z.string().max(200),z.boolean()]))).default({}),
  stage:workStage.default('work'),
  /** 1: the visit's screens come from the organizer (src/domain/visit-plan.ts). Absent on drafts saved before it, which keep
   *  their run order so a saved cursor points at the same screen. 2 (2026-12-14): also one screen per wheel for the
   *  brake, boot, hose and steering checks (src/ui/journey-steps.ts groupWheels); plan 1 drafts keep a screen per part. */
  plan:z.union([z.literal(1),z.literal(2)]).optional(),
  removedAt:z.iso.datetime().optional(),
  taskEvidence:z.record(z.string(),taskEvidence).default({}),
  provenance:historyProvenance.optional(),
});
export type Work = z.infer<typeof work>;
export const taskSnapshot = z.object({
  procedure, reason:z.string().max(1000),
  milestone:z.number().int().positive().nullable().default(null),
  // Milestone 3 (additive). requirementKey ties the task to the recommendation it answers.
  mode:executionMode.optional(),               // absent = 'guided'
  requirementKey:z.string().max(200).nullable().optional(),
});
export type TaskSnapshot = z.infer<typeof taskSnapshot>;
export const session = z.object({id:uuid,vehicleId,version:z.string(),revision:z.number().int(),status:z.enum(['draft','finished']),
  tasks:z.array(taskSnapshot),work,updatedAt:z.string()});
export type Session = z.infer<typeof session>;
export const photoMoment=z.enum(['progress','before','after','finding']);
export const photoMoments={progress:'During work',before:'Before',after:'After',finding:'Finding'} as const;
export const servicePhotoStep='service-photo';
export const unassignedPhoto={task:'',step:servicePhotoStep,position:'Vehicle'} as const;
export const photoLocation=z.object({task:z.string().max(100),step:z.string().max(100),position:z.string().max(80),component:z.string().max(100).optional()}).strict();
const photoContext=photoLocation.strip().extend({
  instance:z.string(),
  evidence:z.object({moment:photoMoment,resultKey:z.string().nullable(),status:condition.nullable(),
    readings:z.record(z.string(),z.number().finite()),findingId:uuid.nullable(),attachedAt:z.iso.datetime().optional()}).optional(),
});
export const photo = photoContext.extend({
  id:uuid,vehicleId,sessionId:uuid,date:z.iso.date(),odometer:mileage.nullable(),notes:z.string(),
  revision:z.number().int().nonnegative().optional(),
  originalLocation:photoContext.optional(),
  width:z.number().nullable(),height:z.number().nullable(),kind:z.enum(['photo','document']),name:z.string()});
export type Photo = z.infer<typeof photo>;
export const entryKinds = z.enum(['issue','diagnostic','replacement','inventory','expense','odometer','shopping','minder']);
export type EntryKind = z.infer<typeof entryKinds>;
/**
 * A bought product's identity, kept apart from the retailer (vendor) and retailer SKU (sku): maker, model number, what
 * it's used for and its photo (owner, 2026-12-20). `serves` names the generic requirements it satisfies: tool names as the
 * guides list them ("Filter wrench", "Pliers") or supply keys ("diff-drain-washer"); one product can serve several, and
 * several products can serve one. `photo` is set only by the server (the hash of the stored thumbnail). `bought` is the
 * purchased count, history only; the item's quantity is what's on hand.
 */
export const product = z.object({
  maker:z.string().trim().max(80), model:z.string().trim().max(80).optional(),
  serves:z.array(z.string().trim().min(1).max(120).transform(toolName)).max(12).transform(names=>[...new Set(names)]).optional(),
  photo:z.string().regex(/^[a-f0-9]{64}$/).optional(), bought:z.number().positive().max(1e7).optional(),
  /** The requirements this is the owner's go-to product for: the one Prepare and Inventory show (owner, 2026-12-20). */
  primary:z.array(z.string().trim().min(1).max(120).transform(toolName)).max(12).transform(names=>[...new Set(names)]).optional(),
});
export type Product = z.infer<typeof product>;
export const entry = z.object({
  id:uuid, vehicleId, kind:entryKinds, title:z.string().trim().min(1).max(160), date:z.iso.date(),
  odometer:mileage.nullable(), notes:z.string().max(6000), state:z.string().max(40),
  component:z.string().max(100), position:z.string().max(80), quantity:z.number().min(0).max(1e7).nullable(),
  unit:z.string().max(35), cents:z.number().int().min(0).max(1e8).nullable(), sku:z.string().max(80),
  vendor:z.string().max(120), link:z.url({protocol:/^https?$/}).or(z.literal('')), revision:z.number().int().min(0),
  stockFitment:stockFitment.optional(),
  purchase:purchase.optional(),product:product.optional(),shared:z.literal(true).optional(),capacity:z.number().positive().max(1e7).optional(),
  tireSetId:uuid.optional(),recordedAt:z.iso.datetime().optional(),
  linkedSessionId:uuid.or(z.literal('')).default(''), resolutionSessionId:uuid.optional(), resolvedOn:z.iso.date().or(z.literal('')).default(''),
});
export type Entry = z.infer<typeof entry>;
export const reportItem = z.object({id:uuid,sessionRevision:z.number().optional(),revision:z.number(),createdAt:z.string(),photos:z.boolean(),costs:z.boolean(),detailed:z.boolean()});
export type ReportItem = z.infer<typeof reportItem>;
export function emptyResult(): Result {return {done:false,status:'gray',notes:'',followUp:'',readings:{}};}
export function resultKey(task:string,stepId:string,position:string){return [task,stepId,position].join('/');}
export function localDate(date = new Date()){
  return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Indiana/Indianapolis',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
}
