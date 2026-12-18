import generated from './wheel-research.json';
import type { VehicleId } from '../domain/model';
import { ftlb,withTorque } from '../domain/units';

const research=withTorque(generated);

export function wheelGuide(vehicle:VehicleId) {
  const guide=research.vehicles[vehicle];
  const torque=Number(guide.operations.rotate.specification[0].value);
  return {...guide,torque,torqueLbFt:Number(ftlb(torque)),
    treadLimit:Number(guide.operations.tires.specification[0].value)};
}

