import {verifiedSupplies} from './supplies';
import {z} from 'zod';

export const corners=['LF','RF','LR','RR'] as const;
export type Corner=typeof corners[number];
export const cornerNames:Record<Corner,string>={LF:'Left front',RF:'Right front',LR:'Left rear',RR:'Right rear'};
const notes=z.string().trim().max(160);
export const pressure=z.number().positive().max(100).nullable();
export const installedSetup=z.object({
  setId:z.uuid(), frontSize:notes, rearSize:notes, tireModel:notes,
  direction:z.enum(['unknown','directional','unmarked']),
  fit:z.enum(['unknown','original-interchangeable','other']),
  installedDate:z.iso.date().or(z.literal('')), installedMiles:z.number().int().nonnegative().max(2000000).nullable(),
  frontPsi:pressure,rearPsi:pressure,pressureSource:z.enum(['door-placard','fitment-spec']).optional(),pressureReference:notes.optional(),
  verifiedSupplies:verifiedSupplies.optional(),oil:notes,oilFilter:notes,battery:notes,fluids:notes,preferences:notes,
  /** Build month from the manufacturer label (research vehicle-records owner_fields.build_date). Decides the Camry oil certification. */
  buildMonth:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/,'Enter the build month.').or(z.literal('')).optional(),
});
export type InstalledSetup=z.infer<typeof installedSetup>;
export function blankSetup():InstalledSetup{
  return {setId:crypto.randomUUID(),frontSize:'',rearSize:'',tireModel:'',direction:'unknown',fit:'original-interchangeable',
    installedDate:'',installedMiles:null,frontPsi:null,rearPsi:null,oil:'',oilFilter:'',battery:'',fluids:'',preferences:''};
}
/** A new set on the same car: its own identity and no tire details, with the car's supplies and pressures kept. */
export function newTireSet(old:InstalledSetup):InstalledSetup{
  return {...blankSetup(),oil:old.oil,oilFilter:old.oilFilter,battery:old.battery,fluids:old.fluids,preferences:old.preferences,
    verifiedSupplies:old.verifiedSupplies,frontPsi:old.frontPsi,rearPsi:old.rearPsi,...old.buildMonth!==undefined&&{buildMonth:old.buildMonth}};
}
// Append only: saved equipment rows reference these names. The later names are the hand tools named by the research
// tool_plan for the grounded under-hood, filter, battery and hybrid-intake tasks, the oil service (T-OIL / H-OIL
// "matching six-point drain socket"), spark plugs (T-PLUGS / H-PLUGS "14 mm thin-wall spark plug retaining socket") and the
// dipstick check (T-OIL-LEVEL / H-OIL-LEVEL "Rag, light, funnel").
export const equipmentNames=['Flashlight','Phillips screwdriver','Flat-blade screwdriver','Filter wrench','Under-cover fastener tools','Floor jack','Jack stands','Wheel chocks','Torque wrench','Wheel nut socket','Tire pressure gauge','Diagnostic scan tool','Tread-depth gauge','Brake pad gauge','Drain pan','Other tools and supplies',
  '8 mm socket and ratchet','Vacuum with nozzle','12V battery tester','Safety glasses','Face shield','Gloves','Funnel',
  'Six-point drain plug socket','14 mm spark plug socket','Rag'] as const;
export type EquipmentName=typeof equipmentNames[number];
/**
 * Tool names are the IDs saved equipment, products (`serves`, `primary`) and tool photos point at. A rename keeps the old
 * name here, so saved links read as the new one (owner, 2026-12-20: "just 12V battery tester"); tests/tool-names.test.ts
 * fails when a name disappears without one.
 */
export const renamedTools:Record<string,string>={'Compatible 12V battery tester':'12V battery tester','Dedicated fluid pump and hose':'Fluid pump with hose'};
// Tool photos are kept under the lowercase name.
const renamedKeys=new Map(Object.entries(renamedTools).map(([old,now])=>[old.toLowerCase(),now]));
export const toolName=(name:string)=>renamedKeys.get(name.trim().toLowerCase())??name;
const renamedEquipment=renamedTools as Record<string,EquipmentName>;
export const equipment=z.array(z.object({name:z.preprocess(value=>typeof value==='string'?renamedEquipment[value]??value:value,z.enum(equipmentNames)),quantity:z.number().int().min(1).max(99),details:notes,
  condition:z.enum(['unknown','ready','service-due','unavailable']).optional(),
  torqueRange:z.object({min:z.number().nonnegative().max(2000),max:z.number().positive().max(2000)})
    .refine(range=>range.min<range.max,'The maximum torque has to be higher than the minimum.').optional(),
  checkedOn:z.iso.date().optional(),
})).max(equipmentNames.length)
  .refine(rows=>new Set(rows.map(row=>row.name)).size===rows.length,'This item is already on the list.');
export type Equipment=z.infer<typeof equipment>;
export type SettingsBundle={setup:InstalledSetup|null;setupRevision:number;equipment:Equipment;equipmentRevision:number};
const cornersSchema=z.enum(corners);
export const documentedTireMove=z.object({
  destinations:z.record(cornersSchema,cornersSchema),reference:z.string().trim().min(1).max(500),
}).refine(move=>new Set(Object.values(move.destinations)).size===4&&corners.some(corner=>move.destinations[corner]!==corner),
  'Put one tire at every corner, and move at least one.');

export const rotationPlan=z.object({setup:installedSetup,vehicle:z.enum(['camry','crv']),tires:z.record(cornersSchema,z.string().max(90)),previous:z.uuid().nullable(),baseline:z.uuid().optional()});
export type RotationPlan=z.infer<typeof rotationPlan>;
export const rotationRecord=z.object({plan:rotationPlan,stages:z.record(cornersSchema,z.number().int().min(0).max(4)),grounded:z.boolean(),tpms:z.boolean(),
  focus:cornersSchema.optional(),observations:z.partialRecord(cornersSchema,z.object({psi:pressure,tread:z.number().min(0).max(40).nullable(),note:z.string().max(1000)})).optional()});
export type RotationRecord=z.infer<typeof rotationRecord>;
export const emptyStages=():RotationRecord['stages']=>({LF:0,RF:0,LR:0,RR:0});
/** The size part of a sidewall reading ("235/65R17 104H", "235 65 r17"): width/aspect R rim, plus whatever followed it. */
export function tireSize(text:string):{size:string;rest:string}|null{
  const match=/^\s*(P)?\s*(\d{3})\s*[\/\s]\s*(\d{2})\s*(?:Z?R\s*)?(\d{2})(?!\d)\s*(.*)$/i.exec(text);
  return match?{size:`${match[1]?'P':''}${match[2]}/${match[3]}R${match[4]}`,rest:match[5].trim().toUpperCase()}:null;
}
/** Tidy a typed tire size into sidewall form; anything unrecognised is kept as typed. */
export function formatTireSize(text:string){
  const read=tireSize(text);
  return read?[read.size,read.rest].filter(Boolean).join(' '):text.trim();
}
/**
 * What the rotation pattern still needs. Owner decision 2026-12-03: the tires are always the right (OEM) size on matching
 * original wheels, never staggered, so size and fitment are assumed. Only the CR-V's pattern depends on the tires:
 * Honda (H-ROTATE, owner p603) crosses the rears forward for non-directional tires and swaps same-side for directional
 * ones, so its sidewall arrow is asked. Toyota (T-ROTATE, owner p455) swaps front and rear on the same side either way.
 */
export function setupGaps(vehicle:'camry'|'crv',setup:InstalledSetup){
  return vehicle==='crv'&&setup.direction==='unknown'?['sidewall arrow']:[];
}
export function pattern(vehicle:'camry'|'crv',setup:InstalledSetup):Record<Corner,Corner>|null{
  if(setupGaps(vehicle,setup).length)return null;
  return vehicle==='crv'&&setup.direction==='unmarked'?{LF:'LR',RF:'RR',LR:'RF',RR:'LF'}:{LF:'LR',RF:'RR',LR:'LF',RR:'RF'};
}
export function rotationReady(kit:Equipment){
  const owns=(name:Equipment[number]['name'],quantity:number)=>kit.some(item=>item.name===name&&item.quantity>=quantity);
  return owns('Floor jack',1)&&owns('Jack stands',4)&&owns('Torque wrench',1)&&owns('Wheel nut socket',1)&&owns('Wheel chocks',2);
}
type RotationHistory={id:string;status:string;updatedAt?:string;work:{date:string;rotation?:RotationRecord;
  tireMove?:z.infer<typeof documentedTireMove>;tireMoveSet?:string;rotationLoggedAt?:string;taskStates:Record<string,string>}};
type TireReplacement={id:string;component:string;position:string;date:string;tireSetId?:string;recordedAt?:string};
function legacyPlan(vehicle:'camry'|'crv',setup:InstalledSetup,history:RotationHistory[]):RotationPlan{
  const completedWork=history.filter(row=>row.status==='finished'&&row.work.taskStates.rotate==='done'&&row.work.date>=setup.installedDate);
  const untracked=completedWork.filter(row=>!row.work.rotation)
    .sort((a,b)=>b.work.date.localeCompare(a.work.date)||b.id.localeCompare(a.id))[0];
  const completed=completedWork.filter(row=>row.work.rotation?.plan.setup.setId===setup.setId&&
    (!untracked||row.work.date>untracked.work.date||row.work.rotation.plan.baseline===untracked.id));
  const superseded=new Set(completed.map(row=>row.work.rotation!.plan.previous));
  const prior=completed.find(row=>!superseded.has(row.id));
  const tires={LF:'',RF:'',LR:'',RR:''};
  const rotation=prior?.work.rotation;
  if(rotation){
    const route=pattern(vehicle,rotation.plan.setup);
    if(route)for(const origin of corners)tires[route[origin]]=rotation.plan.tires[origin];
  }
  if(corners.some(c=>!tires[c]))for(const origin of corners)tires[origin]=[setup.setId,untracked?.id,origin].filter(Boolean).join('/');
  return {vehicle,setup,tires,previous:prior?.id??null,...untracked&&{baseline:untracked.id}};
}
export function makePlan(vehicle:'camry'|'crv',setup:InstalledSetup,history:RotationHistory[],changes:TireReplacement[]=[],asOf='9999-12-31'):RotationPlan{
  const rotations=history.filter(row=>row.status==='finished'&&row.work.taskStates.rotate==='done'&&row.work.date>=setup.installedDate&&row.work.date<=asOf&&
    (!row.work.tireMove||row.work.tireMoveSet===setup.setId));
  const changesForSet=changes.filter(row=>row.component==='tires'&&row.tireSetId===setup.setId&&row.date>=setup.installedDate&&row.date<=asOf);
  if(!changesForSet.length&&!rotations.some(row=>row.work.tireMove))return legacyPlan(vehicle,setup,rotations);
  const events=[
    ...rotations.map(row=>({key:[row.work.date,row.work.rotationLoggedAt??row.updatedAt??'',row.id].join('/'),row,change:undefined})),
    ...changesForSet.map(change=>({key:[change.date,change.recordedAt??'',change.id].join('/'),row:undefined,change})),
  ].sort((a,b)=>a.key.localeCompare(b.key));
  const first=events.findIndex(event=>event.change||event.row?.work.tireMove);
  const plan=legacyPlan(vehicle,setup,events.slice(0,first).flatMap(event=>event.row?[event.row]:[]));
  for(const {row,change} of events.slice(first)){
    if(change){
      const corner=corners.find(at=>cornerNames[at]===change.position);
      if(corner)plan.tires[corner]=change.id;
    }else if(row?.work.tireMove){
      const before={...plan.tires};
      for(const corner of corners)plan.tires[row.work.tireMove.destinations[corner]]=before[corner];
      plan.previous=row.id;
    }else if(row?.work.rotation?.plan.setup.setId===setup.setId){
      const route=pattern(vehicle,row.work.rotation.plan.setup);
      if(route)for(const corner of corners)plan.tires[route[corner]]=row.work.rotation.plan.tires[corner];
      plan.previous=row.id;
    }else if(row&&!row.work.rotation){
      for(const corner of corners)plan.tires[corner]=[setup.setId,row.id,corner].join('/');
      plan.previous=null;
      plan.baseline=row.id;
    }
  }
  return plan;
}
// A saved cursor is not evidence of a physical action. Older visits can combine several actions.
export function rotationActionsRecorded(steps:string[],record?:RotationRecord|null){
  return steps.every(id=>{
    switch(id){
      case 'remove-wheels':return record&&corners.every(c=>record.stages[c]>=1);
      case 'mount-wheels':return record&&corners.every(c=>record.stages[c]>=3);
      case 'lower-car':return record?.grounded;
      case 'torque-nuts':return record?.grounded&&corners.every(c=>record.stages[c]===4);
      case 'tpms':return record?.tpms;
      default:return true;
    }
  });
}
export function rotationComplete(record:RotationRecord){return corners.every(c=>record.stages[c]===4)&&record.grounded&&record.tpms;}
export function rotationError(record:RotationRecord):string|null{
  const route=pattern(record.plan.vehicle,record.plan.setup);
  if(!route)return 'Check the tire sizes, wheels and rotation arrows in Settings.';
  for(const c of corners){
    if(record.stages[c]>=3&&record.stages[route[c]]===0)return 'Take off the wheel at that corner before you mark this one installed.';
    if(record.stages[c]===4&&!record.grounded)return 'Lower the car before the final torque.';
  }
  if(record.grounded&&corners.some(c=>record.stages[c]<3))return 'Put all four wheels on before you lower the car.';
  if(record.tpms&&corners.some(c=>record.stages[c]<4))return 'Torque every wheel before the final checks.';
  return null;
}
