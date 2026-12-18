import {z} from 'zod';
import type {Result,Session,Step,VehicleId} from './model';
import {cornerNames,corners} from './rotation';
import {surfaceState} from './tire-inspection';
import research from '../content/wheel-area-research.json';

type Surface={id:string;label:string};
const seen=(id:string,label:string):Surface=>({id,label});
const part=(label:string,location:string,instruction:string,surfaces:Surface[],stop?:string)=>({label,location,instruction,surfaces,stop});
const brakeStop='Don’t drive the car if brake fluid is leaking, metal is touching metal, the rotor is cracked or the brakes feel wrong. Have the brakes repaired first.';
// The owner checks every part (owner, 2026-12-14: "no shop only restriction"). Each part's condition covers all its surfaces.
export const wheelParts={
  pads:part('Brake pads','At the caliper behind the wheel','The pad lining is the layer between the rotor and the metal backing plate. Check the inner and outer pad for thin or uneven lining.',[seen('outer','Outer lining'),seen('inner','Inner lining')],brakeStop),
  rotor:part('Brake rotor','The round disc behind the wheel spokes','Check both faces for deep grooves, cracks, deep pitting, oil or grease. Light surface rust is different from pitting, which eats into the metal.',[seen('outer','Outer rotor face'),seen('inner','Inner rotor face')],brakeStop),
  caliper:part('Brake caliper','The housing that fits over the rotor','Look for wet fluid or damage on the caliper and its hardware. Keep your hands and tools off the brake parts.',[seen('body','Caliper body'),seen('hidden','Caliper hardware')],brakeStop),
  hose:part('Flexible brake hose','The rubber line that goes into the caliper','Follow the hose to the caliper. Look for wet fluid, rubbing, cracks or a bulge.',[seen('section','Hose'),seen('remainder','Hose fittings')],'Don’t drive the car if the hose leaks, bulges, shows its inner layer or has a damaged fitting. Have it towed.'),
  line:part('Rigid brake lines','The metal brake lines under the car','Follow the metal lines under the car. Look for leaks, rust and loose clips.',[seen('lines','Rigid lines and fittings')],brakeStop),
  'cv-outer':part('Outer CV boot','The folded rubber boot on the axle, next to the wheel','Look for a split fold, a missing clamp or grease thrown onto nearby parts.',[seen('visible','Boot and thrown grease'),seen('hidden','Boot folds and clamps')],'Have a torn boot or leaking grease fixed soon. Stop driving if the car vibrates badly or something feels loose.'),
  'cv-inner':part('Inner CV boot','The folded boot at the inner end of the axle','Look under the car for a split fold, a missing clamp or leaking grease.',[seen('boot','Inner boot and clamps')],'Have a torn boot or leaking grease fixed soon.'),
  damper:part('Damper','The strut or shock inside the wheel well','Look for wet oil trails, damage or a loose mount. A light film of oil is different from a wet, active leak.',[seen('body','Damper body'),seen('mounts','Damper mounts')]),
  spring:part('Coil spring','The steel coil spring in the wheel well','Check the coils and spring seat for a break, a spring out of place or rubbing on the tire.',[seen('coils','Spring coils'),seen('seats','Spring seats')],'Stop driving if a broken or displaced spring is near the tire.'),
  arm:part('Control arms and bushings','The suspension arms and rubber mounts near the wheel','Look for bent arms, split or shifted bushings and loose bolts.',[seen('arms','Arms and bushings')],'Stop driving if an arm is bent or the car feels unstable.'),
  link:part('Stabilizer link','The short link between the stabilizer bar and the suspension','Look for a loose or bent link or a split boot.',[seen('link','Link'),seen('joints','Link joints and bushings')],'Stop driving if a link has come off or the car feels unstable.'),
  ball:part('Ball joint dust cover','Front lower control arm where it meets the steering knuckle','Look for a torn dust cover, a missing retainer or leaking grease.',[seen('cover','Dust cover'),seen('hidden','Joint seal')]),
  tie:part('Steering linkage','The tie rod at the front wheel. The rack boots are farther in.','Look for a torn tie-rod boot or rack boot, or leaking grease.',[seen('outer','Outer tie-rod boot'),seen('rack','Rack boots')]),
} as const;
export type WheelPart=keyof typeof wheelParts;
export const wheelAccess=z.enum(['grounded','shop-report']);
export const wheelCoverage=z.record(z.string().max(28),surfaceState);
export const componentInstances=z.record(z.string().max(90),z.string().min(1).max(90));
export const roadPositions=corners.map(c=>cornerNames[c]);
const front=roadPositions.slice(0,2);
export const groundedPrep='Set the parking brake and turn the car off.';
export const shopAccess='Enter only what the shop report lists for this part and wheel. Leave anything else blank.';

export function wheelPart(stepId:string):WheelPart|undefined{
  const name=stepId.startsWith('area-')?stepId.slice(5):'';
  return Object.hasOwn(wheelParts,name)?name as WheelPart:undefined;
}
export function wheelPartPositions(vehicle:VehicleId,component:WheelPart){
  if(component==='line')return ['Vehicle'];
  if(component==='ball'||component==='tie'||(vehicle==='camry'&&component.startsWith('cv-')))return front;
  return roadPositions;
}
export function wheelResearch(vehicle:VehicleId,component:WheelPart){
  const models=research[vehicle] as Partial<Record<WheelPart,typeof research.camry.pads>>;
  return models[component];
}
const brake=['pads','rotor','caliper'] as const;
const wheelTasks:Partial<Record<string,readonly WheelPart[]>>={
  'brake-visual':brake,brakes:brake,hoses:['hose','line'],cv:['cv-outer','cv-inner'],
  suspension:['damper','spring','arm','link'],ball:['ball'],steering:['tie'],
};
export function areaSteps(vehicle:VehicleId,task:string):Step[]|undefined {
  const parts=wheelTasks[task]?.filter(component=>wheelResearch(vehicle,component));
  if(!parts?.length)return;
  return parts.map(component=>{
    const part=wheelParts[component];
    const measures:Step['measures']=task!=='brakes'?[]:component==='pads'?
      [{id:'inner',label:'Inner friction lining',unit:'mm',min:0,max:50,required:true},{id:'outer',label:'Outer friction lining',unit:'mm',min:0,max:50,required:true}]:
      component==='rotor'?[{id:'rotor',label:'Rotor thickness',unit:'mm',min:0,max:100,required:false}]:[];
    return {id:'area-'+component,label:part.label,location:part.location,instruction:part.instruction,positions:wheelPartPositions(vehicle,component),measures};
  });
}
export function fixedComponentKey(component:WheelPart,position:string){return component+'/'+position;}
export function wheelInstance(session:Session,component:WheelPart,position:string){
  return session.work.componentInstances?.[fixedComponentKey(component,position)];
}
export function missingWheelObservations(component:WheelPart,result:Result){
  return wheelParts[component].surfaces.filter(surface=>(result.wheelCoverage?.[surface.id]??'unseen')==='unseen');
}
export function padWearLimit(vehicle:VehicleId,position:string){
  const specs=research[vehicle].pads.specification;
  const rear=position.endsWith('rear');
  return specs.find(spec=>spec.id===(vehicle==='camry'?(rear?'T-PADS-SPEC-2':'T-PADS-SPEC-3'):(rear?'H-PADS-SPEC-4':'H-PADS-SPEC-2')))?.value;
}
/** Factory new pad lining thickness, mm, the full end of the report's pad gauge. tests/domain.test.ts checks each against the research spec. */
export const padNewThickness={
  camry:{front:{value:11,spec:'T-PADS-SPEC-4'},rear:{value:9.5,spec:'T-PADS-SPEC-1'}},
  crv:{front:{value:11,spec:'H-PADS-SPEC-1'},rear:{value:10,spec:'H-PADS-SPEC-3'}},
} as const;
/**
 * Pad wear bands for the report's pad gauge (owner decision 2026-12-07: a yellow watch band from common guidance). These
 * match the owner's Toyota dealer inspection sheet (green 12–7, yellow 6–4, red 3–0 mm) and general guidance to replace
 * pads at about 3 mm (Haynes, RAC). They are guidance, not factory limits; the factory minimum is padWearLimit and stays
 * the only value that sets a pad's condition.
 */
export const padWearBands={watch:6,replace:3} as const;
export function wheelCondition(vehicle:VehicleId,step:Step,component:WheelPart,position:string,result:Result):Result['status']{
  const observations=Object.values(result.wheelCoverage??{});
  const limit=component==='pads'&&result.originalBrakeFit?padWearLimit(vehicle,position):undefined;
  if(observations.includes('stop')||limit!==undefined&&['inner','outer'].some(id=>result.readings[id]!==undefined&&result.readings[id]<=limit))return 'red';
  if(observations.includes('monitor'))return 'yellow';
  return incompleteWheelObservation(step,component,result)?'gray':'green';
}
export function incompleteWheelObservation(step:Step,component:WheelPart,result:Result){
  return missingWheelObservations(component,result).length>0||step.measures.some(field=>field.required&&result.readings[field.id]===undefined);
}
export function wheelResultError(vehicle:VehicleId,step:Step,position:string,result:Result,access:z.infer<typeof wheelAccess>){
  const component=wheelPart(step.id);
  if(!component)return result.wheelCoverage||result.originalBrakeFit?'These checks belong to a wheel-area inspection.':null;
  if(result.originalBrakeFit&&(component!=='pads'||!step.measures.length))return 'Mark the brakes as factory parts only with pad measurements.';
  const surfaces=wheelParts[component].surfaces;
  if(Object.keys(result.wheelCoverage??{}).some(id=>!surfaces.some(surface=>surface.id===id)))return 'Unknown wheel surface.';
  if(Object.keys(result.readings).some(id=>!step.measures.some(field=>field.id===id)))return 'Unknown measurement.';
  if(result.status!==wheelCondition(vehicle,step,component,position,result))return 'The condition doesn’t match what you recorded. Check your entries.';
  return null;
}
