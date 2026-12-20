import {missingWheelObservations,padWearBands,roadPositions,wheelPart,wheelParts} from '../domain/wheel-area';
import {missingTireChecks,tireStep,tireSurfaces,treadZones,type TireCoverage} from '../domain/tire-inspection';
import {observationStep} from '../domain/walkthrough';
import { conditions, emptyResult, resultKey, type Condition, type Photo, type Procedure, type RecordField, type Session, type Work } from '../domain/model';
import { positionLabel } from '../domain/labels';
import { cornerNames, corners, pattern } from '../domain/rotation';
import { maintenanceSpecs } from '../domain/supplies';
import {decisionLabels} from '../domain/job-decisions';
import { ftlb } from '../domain/units';

/** Shown instead of "Not inspected" when a record or shop document says the check was done without itemized results. */
export const undocumentedCheck='Checked, result not recorded';
/** A record or shop check with values entered from its record fields. Never a condition: nothing was observed here. */
export const recordedCheck='Checked, values recorded';

const unitSuffix=(unit:string)=>unit?(unit.startsWith('/')?unit:' '+unit):'';
function recordValue(field:RecordField,value:Work['recordFields'][string][string]){
  const shown=typeof value==='boolean'?(value?'yes':'no'):typeof value==='number'?field.unit==='N·m'?`${ftlb(value)} ft-lbs`:`${value}${unitSuffix(field.unit)}`:value;
  return `${field.label}: ${shown}`;
}
/** Record-field values entered for a task, in the procedure's field order. */
export function recordedValues(procedure:Pick<Procedure,'id'|'record'>,work:Pick<Work,'recordFields'>){
  const values=work.recordFields[procedure.id]??{};
  return (procedure.record??[]).filter(field=>Object.hasOwn(values,field.id)).map(field=>recordValue(field,values[field.id]));
}
/** Measurements taken on a task's completed steps, e.g. "Oil added 3.4 L". */
export function stepMeasurements(procedure:Procedure,work:Pick<Work,'results'>){
  return procedure.steps.flatMap(step=>step.positions.flatMap(position=>{
    const result=work.results[resultKey(procedure.id,step.id,position)];
    if(!result?.done)return [];
    return step.measures.filter(field=>field.id in result.readings).map(field=>`${field.label} ${result.readings[field.id]}${unitSuffix(field.unit)}`);
  }));
}
/** What a completed service (non-inspection) task recorded: its record-field values and step measurements. */
export function serviceDetails(session:Pick<Session,'tasks'|'work'>,procedure:Procedure){
  if(session.work.taskStates[procedure.id]!=='done')return [];
  return [...recordedValues(procedure,session.work),...stepMeasurements(procedure,session.work)];
}

type ReportRow={category:string;label:string;taskId:string;stepId?:string;position:string;result:ReturnType<typeof emptyResult>;
  observationStatus?:Condition;note?:string;readings:string[];otherReadings:string[];statusLabel?:string};
export function reportRows(session:Session):ReportRow[]{
  return session.tasks.filter(({procedure})=>procedure.action==='inspect').flatMap<ReportRow>(({procedure})=>{
    const evidence=session.work.taskEvidence[procedure.id];
    const itemized=procedure.steps.some(step=>step.positions.some(position=>session.work.results[resultKey(procedure.id,step.id,position)]?.done));
    if(session.work.taskStates[procedure.id]==='done'&&evidence&&evidence!=='guided'&&!itemized){
      const values=recordedValues(procedure,session.work);
      return [{category:procedure.category,label:procedure.title,taskId:procedure.id,position:'',result:emptyResult(),note:'',readings:values,otherReadings:values,
        statusLabel:values.length?recordedCheck:undocumentedCheck}];
    }
    // A guided walkthrough's action steps (warm up, top up) report only their measurements; observation steps report a condition.
    const reported=procedure.steps.filter(step=>observationStep(step)||step.positions.some(position=>
      Object.keys(session.work.results[resultKey(procedure.id,step.id,position)]?.readings??{}).length));
    return reported.flatMap(step=>step.positions.map(position=>{
    const draft=session.work.results[resultKey(procedure.id,step.id,position)]??emptyResult();
    const observation=observationStep(step);
    const result=draft.done&&observation?draft:{...draft,status:'gray' as const};
    const subjects:Record<string,string>={tires:'Tires and wheels',brakes:'Pads and rotors',cv:'CV boot',hoses:'Brake hose',battery:'12 V battery'};
    const measured=step.measures.filter(m=>m.id in result.readings);
    const format=(m:typeof measured[number])=>`${m.label} ${result.readings[m.id]}${unitSuffix(m.unit)}`;
    const part=wheelPart(step.id);
    const tabulated=procedure.id==='tires'?['inner','center','outer','psi']:procedure.id==='brakes'&&!part?['inner','outer','rotor']:[];
    const unseen=!result.done?[]:step.id===tireStep?missingTireChecks(result):part?[
      ...missingWheelObservations(part,result).map(surface=>surface.label),
      ...step.measures.filter(field=>field.required&&result.readings[field.id]===undefined).map(field=>field.label),
    ]:[];
    const withCoverage=unseen.length?{...result,notes:[result.notes,`Not inspected or measured: ${unseen.join(', ')}.`].filter(Boolean).join(' ')}:result;
    const label=part||step.guide?step.label:subjects[procedure.id]??step.label;
    const observationStatus=observation&&(draft.done||draft.status==='red'||draft.status==='yellow'||draft.status==='na')
      ?draft.status:undefined;
    const topUps=draft.done&&draft.toppedUp?.includes('washer')?['Washer fluid topped up']:[];
    return {category:procedure.category,label,taskId:procedure.id,stepId:step.id,position,result:withCoverage,note:draft.notes,observationStatus,
      readings:[...measured.map(format),...topUps],otherReadings:[...measured.filter(m=>!tabulated.includes(m.id)).map(format),...topUps],
      ...!observationStep(step)&&draft.done?{statusLabel:'Measured'}:{}};

  }));});
}

export type VisitTone=Exclude<Condition,'na'>;
type FindingTone='red'|'yellow';
const hasFinding=(tone:Condition):tone is FindingTone=>tone==='red'||tone==='yellow';
const upper=(text:string)=>text.charAt(0).toUpperCase()+text.slice(1);
const lower=(text:string)=>text.charAt(0).toLowerCase()+text.slice(1);

/** Inspection items read as parts in the visit and PDF. */
export function inspectionItemName(procedure:Procedure){
  if(procedure.id==='brakes')return 'Pads, rotors and calipers';
  if(procedure.id==='brake-visual')return 'Pads and rotors (visual)';
  return upper(procedure.title.replace(/^(Visually inspect|Inspect|Check)\s+(the\s+)?/i,''));
}

function inspectionStatus(rows:ReportRow[],allowAcceptable:boolean):Condition{
  const statuses=rows.map(row=>row.observationStatus??'gray');
  if(statuses.includes('red'))return 'red';
  if(statuses.includes('yellow'))return 'yellow';
  if(statuses.length&&statuses.every(tone=>tone==='na'))return 'na';
  if(allowAcceptable&&statuses.includes('green')&&statuses.every(tone=>tone==='green'||tone==='na'))return 'green';
  return 'gray';
}

function findingSurfaces(row:ReportRow){
  if(row.stepId===tireStep)return Object.entries(tireSurfaces).flatMap(([id,label])=>{
    const state=row.result.tireCoverage?.[id as keyof TireCoverage];
    return state==='monitor'||state==='stop'?[label]:[];
  });
  const part=wheelPart(row.stepId??'');
  return part?wheelParts[part].surfaces.flatMap(({id,label})=>{
    const state=row.result.wheelCoverage?.[id];
    return state==='monitor'||state==='stop'?[label]:[];
  }):[];
}

function recordedService(session:Session,procedure:Procedure){
  const {work,vehicleId}=session;
  const details=serviceDetails(session,procedure);
  if(procedure.id==='rotate'){
    const move=work.tireMove?.destinations??(work.rotation&&pattern(vehicleId,work.rotation.plan.setup));
    // One sentence: only its first corner is capitalized (council M5).
    if(move)details.push(corners.map((corner,i)=>`${i?lower(cornerNames[corner]):cornerNames[corner]} to ${lower(cornerNames[move[corner]])}`).join(', ')+'.');
    if(work.results[resultKey('rotate','torque-nuts','Vehicle')]?.done){
      const torque=maintenanceSpecs[vehicleId].wheelTorque;
      details.push(`Wheel nuts torqued to ${ftlb(torque.value)} ft-lbs (${torque.value} ${torque.unit})`);
    }
  }
  const shop=work.taskProviders[procedure.id];
  if(shop&&shop!==work.provider)details.push(shop);
  return details;
}

/** Shared view for a finished visit and a new PDF. Saved readings and findings survive when a task is deferred. */
export function visitSummary(session:Session,photos:Photo[]=[]){
  const {work}=session;
  const rows=reportRows(session);
  const counts:Record<VisitTone,number>={green:0,yellow:0,red:0,gray:0};
  let notApplicable=0;
  const checks: {taskId:string;title:string;detail:string;status:Condition|null}[]=[];
  const findings: {tone:FindingTone;title:string;note:string;next:string;readings:string[];photos:Photo[]}[]=[];
  const other: {title:string;note:string;next:string}[]=[];
  const hasTires=session.tasks.some(({procedure})=>procedure.action==='inspect'&&procedure.id==='tires');
  const hasBrakes=session.tasks.some(({procedure})=>procedure.action==='inspect'&&['brakes','brake-visual'].includes(procedure.id));
  for(const {procedure} of session.tasks){
    if(procedure.action!=='inspect')continue;
    const taskRows=rows.filter(row=>row.taskId===procedure.id);
    const reported=taskRows.find(row=>row.statusLabel===recordedCheck||row.statusLabel===undocumentedCheck);
    const observations=taskRows.filter(row=>!row.statusLabel);
    const status=inspectionStatus(observations,work.taskStates[procedure.id]==='done');
    if(!reported){
      if(status==='na')notApplicable++;
      else counts[status]++;
    }
    // Corner tiles carry tire and brake conditions. Preserve documented checks and other recorded measurements in the list.
    if(reported||!['tires','brakes','brake-visual'].includes(procedure.id)){
      const values=taskRows.filter(row=>row.result.done||row===reported).flatMap(row=>row.readings);
      checks.push({taskId:procedure.id,title:inspectionItemName(procedure),detail:[reported?.statusLabel,...values].filter(Boolean).join(', '),status:reported?null:status});
    }
    for(const row of observations){
      const position=positionLabel(row.position);
      const subject=procedure.id==='tires'?'Tire':row.label;
      const title=position?`${subject}, ${lower(position)}`:row.label||inspectionItemName(procedure);
      const note=row.note??'';
      const next=row.result.followUp;
      const tone=row.observationStatus??'gray';
      if(hasFinding(tone)){
        const key=row.stepId&&resultKey(procedure.id,row.stepId,row.position);
        const attachments=photos.filter(photo=>photo.kind==='photo'&&photo.sessionId===session.id&&photo.task===procedure.id&&photo.position===row.position&&
          (photo.evidence?.resultKey?photo.evidence.resultKey===key:photo.step===row.stepId||photo.component===row.stepId));
        const detail=[...findingSurfaces(row),note].filter(Boolean).join(', ');
        const coveredByCorner=roadPositions.includes(position)&&(procedure.id==='tires'||row.stepId==='area-pads');
        findings.push({tone,title,note:detail,next,readings:coveredByCorner&&detail?[]:row.readings,photos:attachments});
      }else if(note||next)other.push({title,note,next});
    }
  }
  findings.sort((a,b)=>Number(b.tone==='red')-Number(a.tone==='red'));

  const cornersSummary=hasTires||hasBrakes?roadPositions.map(position=>{
    const atCorner=rows.filter(row=>positionLabel(row.position)===position&&!row.statusLabel);
    const status=inspectionStatus(atCorner,true);
    const tone:VisitTone=status==='na'?'gray':status;
    const tire=atCorner.find(row=>row.taskId==='tires'&&row.stepId===tireStep)??atCorner.find(row=>row.taskId==='tires');
    const depths=treadZones.flatMap(zone=>tire?.result.readings[zone]===undefined?[]:[{zone,value:tire.result.readings[zone]}]);
    const tread=depths.length===3?depths.map(({value})=>value).join(' / ')+' /32 in':depths.length
      ?depths.map(({zone,value})=>`${upper(zone)} ${value}/32 in`).join(', '):hasTires?'Not measured':null;
    const {psi,after}=tire?.result.readings??{};
    const placard=(position.endsWith('front')?work.inspectionSet?.frontPsi:work.inspectionSet?.rearPsi)??null;
    const pressure=psi!==undefined?`${psi}${after!==undefined&&after!==psi?' → '+after:''} psi${placard!==null?` (target ${placard} psi)`:''}`
      :after!==undefined?`${after} psi after adjustment`:hasTires?'Not measured':null;
    const pads=atCorner.filter(row=>row.taskId==='brakes'&&(row.stepId==='area-pads'||!wheelPart(row.stepId??'')))
      .flatMap(row=>['inner','outer'].map(id=>row.result.readings[id]).filter(value=>value!==undefined));
    const padValue=pads.length?Math.min(...pads):null;
    const pad=padValue!==null?`${padValue} mm`:hasBrakes?'Not measured':null;
    const padTone=padValue===null?undefined:padValue<=padWearBands.replace?'red':padValue<=padWearBands.watch?'yellow':'green';
    const extra=atCorner.flatMap(row=>{
      const tone=row.observationStatus??'gray';
      return row.taskId!=='tires'&&hasFinding(tone)?[{label:row.label,value:conditions[tone].label,tone}]:[];
    });
    return {position,tone,status,tread,pressure,pad,padValue,padTone,extra,psi:psi??null,after:after??null};
  }):[];
  const done=session.tasks.filter(({procedure})=>procedure.action!=='inspect'&&work.taskStates[procedure.id]==='done')
    .map(({procedure})=>({id:procedure.id,title:procedure.title,details:recordedService(session,procedure)}));
  const deferred=session.tasks.filter(({procedure})=>work.taskStates[procedure.id]!=='done').map(({procedure})=>({
    id:procedure.id,title:procedure.title,detail:work.reasons[procedure.id],
    status:work.jobDecisions?.[procedure.id]?decisionLabels[work.jobDecisions[procedure.id]]+', still due':procedure.action==='inspect'
      ?rows.some(row=>row.taskId===procedure.id&&(row.readings.length||row.observationStatus&&row.observationStatus!=='gray'
        ||[...Object.values(row.result.wheelCoverage??{}),...Object.values(row.result.tireCoverage??{})].some(value=>value!=='unseen')))
        ?'Inspection incomplete, still due':'Not inspected, still due'
      :'Work incomplete, still due',
  }));
  return {counts,notApplicable,checks,findings,other,corners:cornersSummary,done,deferred};
}
