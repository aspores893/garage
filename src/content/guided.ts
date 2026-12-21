// Milestone 4: turns the generated research crosswalk (src/content/guided-research.json, from
// scripts/integrate-guided.mjs) into catalog procedure fields. Every number in step text, specs and record fields comes
// from that file, which the integration script checks against research/automotive; nothing here adds a value.
import generated from './guided-research.json';
import {withTorque} from '../domain/units';
import {recordField,step as stepSchema,stepGuide,type Procedure,type RecordField,type Step,type VehicleId} from '../domain/model';

type ResearchSpec={text:string;source:string;section:string};
type ResearchStep={key:string;researchId:string;supportingResearchIds:string[];label:string;instruction:string;location:string;
  guide:unknown;measures:Step['measures'];support?:'raise'|'lower';fitment?:string|string[];context?:string};
export type GuidedTask={vehicle:VehicleId;taskId:string;title:string;researchOperationIds:string[];
  /** Research's suggested way to do it: a default choice, never a restriction. */
  mode:'guided'|'record'|'professional';modeReason:string;lift:'front'|'all'|null;
  tools:string[];supplies:string[];prep:string[];stop:string;final:string;specs:ResearchSpec[];notes:string[];
  steps:ResearchStep[];record:RecordField[];
  /** What to ask a shop for and how to record its paperwork. */
  shop:string[]};

// Convert torque for display while keeping the original research values.
const research=withTorque(generated);
const tasks=research.tasks as unknown as Record<string,GuidedTask>;

export function guidedTask(vehicle:VehicleId,taskId:string):GuidedTask|undefined{
  return tasks[`${vehicle}:${taskId}`];
}

type PhaseStart={title:string;stepId:string};
const oilPhases:PhaseStart[]=[
  {title:'Prepare and get access',stepId:'oil-parts'},
  {title:'Drain and replace',stepId:'drain-oil'},
  {title:'Refill and finish',stepId:'refill'},
];
const engineFilterPhases:PhaseStart[]=[
  {title:'Open and inspect',stepId:'open-airbox'},
  {title:'Refit and close',stepId:'fit-element'},
];
const hybridFilterPhases:PhaseStart[]=[
  {title:'Access and clean',stepId:'power-off'},
  {title:'Refit the hybrid battery intake filter',stepId:'refit-filter'},
];
const procedurePhaseStarts:Record<string,PhaseStart[]>={
  'camry:brake-fluid':[
    {title:'Get ready',stepId:'check-fluid'},
    {title:'Change the fluid',stepId:'hybrid-precautions'},
    {title:'Finish',stepId:'finish-check'},
  ],
  'crv:brake-fluid':[
    {title:'Get ready',stepId:'brake-reservoir'},
    {title:'Change the fluid',stepId:'brake-connect'},
    {title:'Refit the wheels and check',stepId:'brake-refit-wheels'},
  ],
  fluids:[
    {title:'Check the cold reservoirs',stepId:'cold-start'},
    {title:'Check the engine oil',stepId:'oil-warm-off'},
  ],
  oil:oilPhases,
  'oil-filter':oilPhases,
  rotate:[
    {title:'Check the tires and plan the moves',stepId:'note-tires'},
    {title:'Raise and move the wheels',stepId:'raise-support-all'},
    {title:'Lower, torque and set pressures',stepId:'lower-car'},
  ],
  'engine-filter':engineFilterPhases,
  'air-check':engineFilterPhases,
  'cabin-filter':[
    {title:'Access and inspect the filter',stepId:'empty-glovebox'},
    {title:'Fit the filter and check airflow',stepId:'fit-new'},
  ],
  'hv-inspect':hybridFilterPhases,
  'hv-clean':hybridFilterPhases,
  plugs:[
    {title:'Access and remove the plugs',stepId:'plugs-check'},
    {title:'Install the spark plugs and check',stepId:'install-plugs'},
  ],
  cvt:[
    {title:'Prepare and get access',stepId:'cvt-parts'},
    {title:'Drain and seal',stepId:'drain-cvt'},
    {title:'Refill and check the level',stepId:'fill-cvt'},
    {title:'Run the CVT pump and finish',stepId:'bleed-auxiliary-pump'},
  ],
  diff:[
    {title:'Prepare and find the plugs',stepId:'diff-parts'},
    {title:'Open, drain and seal',stepId:'diff-open-fill'},
    {title:'Refill and seal',stepId:'diff-fill'},
    {title:'Check AWD and finish',stepId:'diff-awd-check'},
  ],
  transaxle:[
    {title:'Prepare and find the plugs',stepId:'trans-parts'},
    {title:'Open, drain and seal',stepId:'open-fill'},
    {title:'Fill the transaxle and close up',stepId:'fill'},
  ],
  'camry:engine-coolant':[
    {title:'Prepare and drain',stepId:'open-caps'},
    {title:'Restore access and refill',stepId:'refit-undercover'},
    {title:'Bleed and check',stepId:'bleed'},
  ],
  inverter:[
    {title:'Prepare and drain',stepId:'open-cap'},
    {title:'Refill and bleed',stepId:'refit-undercover'},
  ],
  'coolant-drain-fill':[
    {title:'Access and drain',stepId:'locate-drain'},
    {title:'Refill, bleed and check',stepId:'fill-to-max'},
  ],
};

/** Group the guide without changing saved step IDs or cursor positions. */
export function guidePhases(vehicle:VehicleId,procedure:Pick<Procedure,'id'|'steps'>){
  const definition=procedurePhaseStarts[`${vehicle}:${procedure.id}`]??procedurePhaseStarts[procedure.id]??[];
  const phases=definition.map(({title,stepId})=>({
    title,start:procedure.steps.findIndex(step=>step.id===stepId),
  }));
  if(phases.some(({start},index)=>start<0||(index===0?start!==0:start<=phases[index-1].start)))return [];
  return phases.map(({title,start},index)=>({title,start,steps:procedure.steps.slice(start,phases[index+1]?.start)}));
}

/** Step facts the step schema does not carry: saved fitment keys to show, the lift step role, and the Minder code context. */
export function guidedStepExtras(vehicle:VehicleId,taskId:string,stepId:string){
  const step=guidedTask(vehicle,taskId)?.steps.find(row=>row.key===stepId);
  if(!step)return undefined;
  return {fitment:step.fitment===undefined?[]:[step.fitment].flat(),support:step.support??null,context:step.context??null};
}

/** The current research text and aids for a step, so an open walkthrough shows content fixes made after it started.
 *  Finished records keep their own snapshot; this is display only. */
/**
 * The current guidance for a saved step. A draft keeps the steps it was created with, so when the current guide combines
 * this step with others that the draft still has as separate steps, the draft's own copy is used instead.
 */
export function currentStepGuide(vehicle:VehicleId,taskId:string,stepId:string,draftStepIds:string[]=[]){
  const row=guidedTask(vehicle,taskId)?.steps.find(item=>item.key===stepId);
  const from=(row?.guide as {from?:string[]}|undefined)?.from??[];
  if(from.some(key=>key!==stepId&&draftStepIds.includes(key)))return undefined;
  return row?{label:row.label,instruction:row.instruction,guide:stepGuide.parse(row.guide)}:undefined;
}

/** Research source ids map to the catalog's source register: owner's manuals (T-OM, H-OM, H-SPEC printed pages) to O and H,
 *  everything else (service information articles) to TT and HT. The research ids stay in the section text. */
function catalogSource(spec:ResearchSpec):Procedure['specs'][number]['source']{
  const register=spec.section.split(':')[0].trim();
  if(spec.source.startsWith('T-'))return register==='T-OM'?'O':'TT';
  return register==='H-OM'||register==='H-SPEC'?'H':'HT';
}
const procedureSpec=(spec:ResearchSpec)=>({text:spec.text,source:catalogSource(spec),section:`${spec.section} (${spec.source})`});

function toStep(row:ResearchStep):Step{
  return stepSchema.parse({id:row.key,label:row.label,instruction:row.instruction,location:row.location,positions:['Vehicle'],
    measures:row.measures,guide:stepGuide.parse(row.guide)});
}

/**
 * Catalog fields from research for one vehicle task, or nothing when research has no entry. Tasks without walkthrough
 * steps (a battery replacement, shop-scope fluids) keep the catalog's single step and take everything else from research.
 */
export function guidedFields(vehicle:VehicleId,taskId:string):Partial<Procedure>|undefined{
  const task=guidedTask(vehicle,taskId);
  if(!task)return undefined;
  const steps=task.steps.map(toStep);
  const allSpecs=[...task.specs,...task.steps.flatMap(row=>(row.guide as {specs?:ResearchSpec[]}).specs??[])];
  const specs=[...new Map(allSpecs.map(spec=>[spec.text,procedureSpec(spec)])).values()];
  const fields:Partial<Procedure>={
    title:task.title,
    record:task.record.map(field=>recordField.parse(field)),
    ...(specs.length?{specs,sources:[...new Set(specs.map(spec=>spec.source))]}:{}),
    ...(task.tools.length?{tools:task.tools}:{}),
    ...(task.supplies.length?{supplies:task.supplies}:{}),
    ...(task.stop?{stop:task.stop}:{}),
    ...(task.final?{final:task.final}:{}),
  };
  if(steps.length)return {...fields,steps,prep:task.prep,description:steps[0].instruction,
    skill:task.mode==='professional'?'Factory procedure needed':'Service procedure'};
  return {...fields,...(task.notes.length?{description:task.notes.join(' ')}:{}),...(task.prep.length?{prep:task.prep}:{})};
}
