import { z } from 'zod';
import type { VehicleId } from './model';
import { blankSetup, cornerNames, corners, makePlan, pattern, type Corner } from './rotation';

const at=z.enum(corners);
export const wheelAction=z.discriminatedUnion('type',[
  z.object({type:z.literal('remove'),corner:at}),
  z.object({type:z.literal('move'),origin:at,destination:at}),
  z.object({type:z.literal('install'),corner:at}),
  z.object({type:z.literal('ground')}),
  z.object({type:z.literal('torque'),corner:at}),
  z.object({type:z.literal('pressure'),corner:at,psi:z.number().positive().max(100)}),
  z.object({type:z.literal('tpms-start')}),
  z.object({type:z.literal('tpms-verify')}),
  z.object({type:z.literal('undo')}),
]);
export type WheelAction=z.infer<typeof wheelAction>;
export type Demo={revision:number;updatedAt:string;actions:WheelAction[]};

export function demoConfig(vehicle:VehicleId){
  const setup={...blankSetup(),setId:vehicle==='camry'?'00000000-0000-4000-8000-000000000011':'00000000-0000-4000-8000-000000000012',
    frontSize:'215/55R17',rearSize:'215/55R17',direction:'unmarked' as const,fit:'original-interchangeable' as const,frontPsi:35,rearPsi:33};
  const plan=makePlan(vehicle,setup,[]);
  return {plan,route:pattern(vehicle,setup)!};
}

export function wheelProgress(vehicle:VehicleId,actions:WheelAction[]){
  const {plan,route}=demoConfig(vehicle);
  const origin=Object.fromEntries(corners.map(c=>[route[c],c])) as Record<Corner,Corner>;
  const removed=new Set<Corner>(), moved=new Set<Corner>(), installed=new Set<Corner>(), torqued=new Set<Corner>();
  const pressures:Partial<Record<Corner,number>>={};
  let grounded=false, tpms:'pending'|'learning'|'verified'='pending';
  for(const action of actions){
    switch(action.type){
      case 'remove': removed.add(action.corner);break;
      case 'move': moved.add(action.origin);break;
      case 'install': installed.add(action.corner);break;
      case 'ground': grounded=true;break;
      case 'torque': torqued.add(action.corner);break;
      case 'pressure': pressures[action.corner]=action.psi;break;
      case 'tpms-start': tpms='learning';break;
      case 'tpms-verify': tpms='verified';break;
    }
  }
  const pressureTarget=(corner:Corner)=>corner.endsWith('F')?plan.setup.frontPsi!:plan.setup.rearPsi!;
  const phase:'remove'|'move'|'install'|'ground'|'torque'|'pressure'|'tpms-start'|'tpms-verify'|'complete'=removed.size<4?'remove':moved.size<4?'move':installed.size<4?'install':!grounded?'ground':
    torqued.size<4?'torque':corners.some(c=>pressures[c]!==pressureTarget(c))?'pressure':
    tpms==='pending'?'tpms-start':tpms==='learning'?'tpms-verify':'complete';
  return {phase,plan,route,origin,removed,moved,installed,torqued,pressures,pressureTarget,tpms};
}

export function applyWheelAction(vehicle:VehicleId,actions:WheelAction[],action:WheelAction):WheelAction[]{
  const progress=wheelProgress(vehicle,actions);
  if(progress.phase==='complete')throw new Error('This demo is complete. Start a new demo to practice again.');
  if(action.type==='undo'){
    if(!actions.length)throw new Error('There is no saved action to undo.');
    return actions.slice(0,-1);
  }
  if(action.type!==progress.phase)throw new Error('Finish the current phase first.');
  const already=action.type==='remove'?progress.removed.has(action.corner):
    action.type==='move'?progress.moved.has(action.origin):action.type==='install'?progress.installed.has(action.corner):
    action.type==='torque'?progress.torqued.has(action.corner):action.type==='pressure'?progress.pressures[action.corner]===progress.pressureTarget(action.corner):false;
  if(already)throw new Error('That corner is already recorded.');
  if(action.type==='move'&&progress.route[action.origin]!==action.destination)
    throw new Error(`The destination is ${cornerNames[progress.route[action.origin]].toLowerCase()}.`);
  // A corrected pressure supersedes the earlier reading at that physical corner.
  if(actions.length>=40)throw new Error('Undo the last practice reading before recording another.');
  return [...actions,action];
}
