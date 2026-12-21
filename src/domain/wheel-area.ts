import {z} from 'zod';
import type {Result,Session,Step,VehicleId} from './model';
import {cornerNames,corners} from './rotation';
import {surfaceState} from './tire-inspection';
import research from '../content/wheel-area-research.json';

type Surface={id:string;label:string};
const seen=(id:string,label:string):Surface=>({id,label});
const part=(label:string,location:string,instruction:string,surfaces:Surface[],stop?:string)=>({label,location,instruction,surfaces,stop});
const brakeStop='Don’t drive the car if brake fluid is leaking, metal is touching metal, the rotor is cracked or the brakes feel wrong. Repair the brakes first.';
// The owner checks every part (owner, 2026-12-14: "no shop only restriction"). Each part's condition covers all its surfaces.
export const wheelParts={
  pads:part('Brake pads','At the caliper behind the wheel','Shine a light through the wheel spokes at the caliper. Find the outer pad on the wheel side of the rotor and the inner pad behind the rotor. On each pad, find the lining, the layer between the rotor and the metal backing plate. Check the lining for thin spots, uneven wear from end to end, cracks, chips and oil or brake fluid. Replace the pads if either lining is cracked, soaked with oil or fluid, or worn to the limit.',[seen('outer','Outer lining'),seen('inner','Inner lining')],brakeStop),
  rotor:part('Brake rotor','The round disc behind the wheel spokes','Check the outer face, and the inner face where you can see it, for cracks, deep grooves, pitting, heat marks, oil and grease. Check that the shiny band where the pads rub is even all the way around. Ignore a light rust film after rain and rust on the center of the rotor. Replace the rotor if it’s cracked.',[seen('outer','Outer rotor face'),seen('inner','Inner rotor face')],brakeStop),
  caliper:part('Brake caliper','The housing that fits over the rotor','Leave the brake pedal and the parking brake switch alone while you check the brakes. Check the caliper body and the hose connection for wet brake fluid. Check the rubber slide-pin boots for tears. Check for missing clips and loose bolts. Replace the caliper if brake fluid leaks from it.',[seen('body','Caliper body'),seen('hidden','Caliper hardware')],brakeStop),
  hose:part('Flexible brake hose','The rubber line that goes into the caliper','Find the rubber hose that runs from the metal line on the body to the caliper. Follow the hose from end to end, all the way around. Check it for cracks, rubbing, bulges, kinks, twists, wet fluid and an inner layer showing through. Check both metal ends and the clip at the bracket. Check that the hose doesn’t touch the tire, the suspension or the exhaust.',[seen('section','Hose'),seen('remainder','Hose fittings')],'Don’t drive the car if the hose leaks, bulges, shows its inner layer or has a damaged fitting. Replace the hose first.'),
  line:part('Rigid brake lines','The metal brake lines under the car','Find the thin metal brake lines that run from the engine bay along the underside to each wheel hose. Follow each line with a light. Check for wet spots, heavy rust or pitting, kinks and crushed or bent sections. Check that each clip and grommet holds its line. Check that no line rubs on a moving part or touches the exhaust.',[seen('lines','Rigid lines and fittings')],brakeStop),
  'cv-outer':part('Outer CV boot','The folded rubber boot on the axle, next to the wheel','Shine a light into each fold of the boot, all the way around. Check the bottoms of the folds for cracks and splits. Check that both clamps are tight and in place. Look for grease thrown onto the parts nearby. Replace a torn boot soon.',[seen('visible','Boot and thrown grease'),seen('hidden','Boot folds and clamps')],'Stop driving if the car vibrates badly or something feels loose.'),
  'cv-inner':part('Inner CV boot','The folded boot at the inner end of the axle','Find the folded boot where the axle meets the transmission or differential. Shine a light into each fold, all the way around. Check the bottoms of the folds for cracks and splits. Check that both clamps are tight and in place. Look for leaking grease. Replace a torn boot soon.',[seen('boot','Inner boot and clamps')],'Stop driving if the car vibrates badly or something feels loose.'),
  damper:part('Damper','The strut or shock inside the wheel well','Find the strut at the front or the shock absorber at the rear. Check its body for a fresh, wet oil trail. Don’t count a light, dry mist of oil as a leak. Check the body, the dust cover and both mounts for damage and loose bolts.',[seen('body','Damper body'),seen('mounts','Damper mounts')]),
  spring:part('Coil spring','The steel coil spring in the wheel well','Find the coil spring. At the front it wraps around the strut, and at the rear it sits on its own. Check every coil for a break, deep rust and rubbing on the tire. Check that the spring sits fully in its upper and lower seats. Compare it with the spring on the other side.',[seen('coils','Spring coils'),seen('seats','Spring seats')],'Stop driving if a broken or displaced spring is near the tire.'),
  arm:part('Control arms and bushings','The suspension arms and rubber mounts near the wheel','Find the control arms that run from the body to the wheel. Check each arm for bends, cracks and rust holes. Check the rubber bushings at each end for splits and rubber pushed out of place. Check the bolts at each end for looseness.',[seen('arms','Arms and bushings')],'Stop driving if an arm is bent or the car feels unstable.'),
  link:part('Stabilizer link','The short link between the stabilizer bar and the suspension','Find the stabilizer link, the short rod from the stabilizer bar to the suspension. Check the link for bends and looseness. Check the boots on its joints for splits and leaking grease. Check the bar’s rubber bushings for damage and rubbing.',[seen('link','Link'),seen('joints','Link joints and bushings')],'Stop driving if a link has come off or the car feels unstable.'),
  ball:part('Ball joint dust cover','Front lower control arm where it meets the steering knuckle','Find the ball joint where the front lower control arm meets the steering knuckle. Check its small rubber dust cover for tears, cracks and leaking grease. Check that the dust cover and its retainer sit fully in place. A torn dust cover or leaking grease needs repair.',[seen('cover','Dust cover'),seen('hidden','Joint seal')]),
  tie:part('Steering linkage','Behind the front wheel and in to the steering gearbox','Find the tie rod where it joins the steering knuckle behind the front wheel. Check the dust boot on the tie-rod end for tears and leaking grease. Check the tie rod for bends. Follow the tie rod inward to the rubber rack boot. Check every fold of the rack boot for splits and check that its clamps are tight. Replace a torn boot soon.',[seen('outer','Outer tie-rod boot'),seen('rack','Rack boots')]),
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
    // The pad wear limit is the car's (same front and rear on both cars), so the step names it.
    const limit=component==='pads'?padWearLimit(vehicle,'Left front'):undefined;
    const instruction=limit!==undefined&&limit===padWearLimit(vehicle,'Left rear')?part.instruction.replace('worn to the limit',`worn to ${limit.toFixed(1)} mm`):part.instruction;
    return {id:'area-'+component,label:part.label,location:part.location,instruction,positions:wheelPartPositions(vehicle,component),measures};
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
