import {z} from 'zod';
import type {Result,Session,Step,VehicleId} from './model';
import {cornerNames,corners} from './rotation';
import {surfaceState} from './tire-inspection';
import research from '../content/wheel-area-research.json';

type Surface={id:string;label:string;shop?:true};
const seen=(id:string,label:string):Surface=>({id,label});
const shop=(id:string,label:string):Surface=>({id,label,shop:true});
const part=(label:string,location:string,instruction:string,surfaces:Surface[],stop?:string)=>({label,location,instruction,surfaces,stop});
const brakeStop='Do not drive with brake-fluid leakage, metal-on-metal contact, a cracked rotor, or abnormal braking. Arrange qualified service.';
export const wheelParts={
  pads:part('Brake pads','At the caliper behind the wheel','Look through the wheel with a flashlight. The friction lining sits between the rotor and the metal backing plate. Check the exposed lining for uneven wear.',[seen('outer','Outer lining'),shop('inner','Inner lining')],brakeStop),
  rotor:part('Brake rotor','Round braking disc behind the wheel spokes','Look at the outer swept face for deep grooves, cracking, severe pitting, or contamination. A light surface rust film can differ from pitting that removes material.',[seen('outer','Outer rotor face'),shop('inner','Inner rotor face')],brakeStop),
  caliper:part('Brake caliper','Body that straddles the brake rotor','Look for wet fluid and obvious external damage through the wheel. Keep hands and tools clear of the brake hardware.',[seen('body','Visible caliper body'),shop('hidden','Hidden housing and hardware')],brakeStop),
  hose:part('Flexible brake hose','Flexible line where it enters the caliper','From outside the wheel opening, look for wet fluid, rubbing, cracks, or a bulge. Leave anything behind the wheel or out of view for the shop.',[seen('section','Visible hose section'),shop('remainder','Hidden hose and fittings')],'Do not drive with a fluid leak, hose bulge, exposed reinforcement, or a damaged fitting. Arrange towing.'),
  line:part('Rigid brake lines','Hydraulic lines and fittings under the vehicle','A shop can check the routing, supports, corrosion and leaks along the lines.',[shop('lines','Rigid lines and fittings')],brakeStop),
  'cv-outer':part('Outer CV boot','Folded rubber boot at the wheel end of the axle shaft','From outside the wheel opening, look for a split rubber fold, a missing clamp, or grease thrown onto nearby parts. Record only what you can see.',[seen('visible','Visible boot or grease sling'),shop('hidden','Hidden folds and clamps')],'Arrange prompt service for a torn boot or escaped grease. Stop driving for severe vibration or looseness.'),
  'cv-inner':part('Inner CV boot','Folded boot at the inboard end of the axle shaft','The inner boot and clamps require verified access. A shop checks the folds and nearby surfaces for splitting and escaped grease.',[shop('boot','Inner boot and clamps')],'Arrange prompt service for grease loss or a torn boot.'),
  damper:part('Damper','Strut or shock body inside the wheel well','Look for wet fluid trails, physical damage, or a loose mounting point in view. A light film alone is different from an active wet leak.',[seen('body','Visible damper body'),shop('mounts','Hidden body and mounts')]),
  spring:part('Coil spring','Coiled steel spring in the wheel well','Look at the visible coils and seat for a break, displacement, or contact with the tire.',[seen('coils','Visible spring coils'),shop('seats','Hidden coils and seats')],'Stop driving if a broken or displaced spring is near the tire.'),
  arm:part('Control arms and bushings','Wheel-end suspension arms and rubber mounts','A shop checks for bent arms, split or shifted bushings, and loose attachments.',[shop('arms','Arms and bushings')],'Stop driving if an arm is bent or the vehicle is unstable.'),
  link:part('Stabilizer link','Short link between the stabilizer bar and suspension','Look for a visibly detached or bent link or a split boot. A shop can assess play.',[seen('link','Visible link'),shop('joints','Hidden joints and bushings')],'Stop driving if a link has detached or the vehicle is unstable.'),
  ball:part('Ball joint dust cover','Front lower control arm where it meets the steering knuckle','Look for a torn dust cover, missing retainer, or escaped grease if the joint is visible outside the wheel opening.',[seen('cover','Visible dust cover'),shop('hidden','Hidden seal and joint area')]),
  tie:part('Steering linkage','Tie rod at the front steering knuckle, with rack bellows farther inboard','Look for a torn outer dust boot or escaped grease. A shop can inspect hidden linkage, rack bellows and suspected play.',[seen('outer','Outer tie-rod boot'),shop('rack','Hidden linkage and rack bellows')]),
} as const;
export type WheelPart=keyof typeof wheelParts;
export const wheelAccess=z.enum(['grounded','shop-report']);
export const wheelCoverage=z.record(z.string().max(28),surfaceState);
export const componentInstances=z.record(z.string().max(90),z.string().min(1).max(90));
export const roadPositions=corners.map(c=>cornerNames[c]);
const front=roadPositions.slice(0,2);
export const groundedPrep='Park on hard, level ground, set the parking brake, and switch the vehicle fully off. Work from outside the wheel opening with the vehicle grounded. Leave hidden areas for a shop.';
export const shopAccess='The shop report needs to identify the component and corner. Leave any missing observations or measurements unrecorded.';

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
  if(!component)return result.wheelCoverage||result.originalBrakeFit?'Wheel observations belong to a wheel-area inspection.':null;
  if(result.originalBrakeFit&&(component!=='pads'||access!=='shop-report'||!step.measures.length))return 'Confirm brake fitment only for documented brake measurements.';
  const surfaces=wheelParts[component].surfaces;
  if(Object.keys(result.wheelCoverage??{}).some(id=>!surfaces.some(surface=>surface.id===id)))return 'Unknown wheel surface.';
  for(const surface of surfaces){
    if(surface.shop&&access!=='shop-report'&&(result.wheelCoverage?.[surface.id]??'unseen')!=='unseen')return 'Leave hidden surfaces uninspected during the grounded check.';
  }
  if(access!=='shop-report'&&Object.keys(result.readings).length)return 'Record formal brake measurements from a shop report.';
  if(result.status!==wheelCondition(vehicle,step,component,position,result))return 'Wheel condition must match the observed surfaces and readings.';
  return null;
}
