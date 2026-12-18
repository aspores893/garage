import { z } from 'zod';
import type { Result, Session, VehicleId } from './model';
import { cornerNames, corners, pressure, type Corner,type InstalledSetup } from './rotation';
import { wheelGuide } from '../content/wheels';

export const tireStep='grounded-tire';
export const tirePhases=['tread','pressure','condition'] as const;
export const tirePhase=z.enum(tirePhases);
export type TirePhase=z.infer<typeof tirePhase>;
export const tireSurfaces={
  tread:'Visible tread', outer:'Outer sidewall', inner:'Inner sidewall', valve:'Valve stem',
} as const;
export const surfaceState=z.enum(['unseen','clear','monitor','stop']);
export const tireCoverage=z.object({
  tread:surfaceState,outer:surfaceState,inner:surfaceState,valve:surfaceState,
});
export type TireCoverage=z.infer<typeof tireCoverage>;
export const blankCoverage:TireCoverage={tread:'unseen',outer:'unseen',inner:'unseen',valve:'unseen'};
export const inspectionSet=z.object({
  setId:z.uuid(), previous:z.uuid().nullable(), baseline:z.uuid().optional(),
  tires:z.record(z.enum(corners),z.string().min(1).max(90)),
  frontPsi:pressure,rearPsi:pressure,
});
export function applicablePressures(setup:InstalledSetup){
  const approved=setup.pressureSource==='fitment-spec'&&!!setup.pressureReference;
  return setup.fit==='other'&&!approved?{frontPsi:null,rearPsi:null}:{frontPsi:setup.frontPsi,rearPsi:setup.rearPsi};
}
// Only fill blanks for the original tire set. Saved targets and measured values stay fixed.
export function fillPressureTargets(set:Session['work']['inspectionSet'],setup:InstalledSetup|null){
  if(!set||!setup||setup.setId!==set.setId)return set;
  const saved=applicablePressures(setup);
  const frontPsi=set.frontPsi??saved.frontPsi,rearPsi=set.rearPsi??saved.rearPsi;
  return frontPsi===set.frontPsi&&rearPsi===set.rearPsi?set:{...set,frontPsi,rearPsi};
}

export const treadZones=['inner','center','outer'] as const;
export function cornerAt(position:string):Corner|undefined {
  return corners.find(corner=>cornerNames[corner]===position);
}
export function missingTireChecks(result:Result) {
  const coverage=result.tireCoverage??blankCoverage;
  return [
    ...Object.entries(tireSurfaces).flatMap(([key,label])=>coverage[key as keyof TireCoverage]==='unseen'?[label]:[]),
    ...treadZones.flatMap(zone=>result.readings[zone]===undefined?[`${zone[0].toUpperCase()}${zone.slice(1)} depth`]:[]),
    ...result.readings.psi===undefined?['Cold pressure']:[],
  ];
}
export function tireCondition(vehicle:VehicleId,result:Result,target:number|null):Result['status'] {
  const surfaces=Object.values(result.tireCoverage??blankCoverage);
  if((result.readings.after??result.readings.psi)===0||surfaces.includes('stop')||treadZones.some(zone=>result.readings[zone]!==undefined&&result.readings[zone]<=wheelGuide(vehicle).treadLimit))return 'red';
  const pressure=result.readings.after??result.readings.psi;
  if(surfaces.includes('monitor')||target!==null&&pressure!==undefined&&pressure!==target)return 'yellow';
  return missingTireChecks(result).length?'gray':'green';
}
export function tireTarget(session:Session,corner:Corner) {
  const set=session.work.inspectionSet;
  return (corner.endsWith('F')?set?.frontPsi:set?.rearPsi)??null;
}
export function tireInstance(session:Session,position:string) {
  const corner=cornerAt(position);
  return corner?session.work.inspectionSet?.tires[corner]:undefined;
}
