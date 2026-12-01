import research from './wheel-research.json';
import type { VehicleId } from '../domain/model';

export function wheelGuide(vehicle:VehicleId) {
  const guide=research.vehicles[vehicle];
  const torque=Number(guide.operations.rotate.specification[0].value);
  return {...guide,torque,torqueLbFt:Math.round(torque*0.737562),
    treadLimit:Number(guide.operations.tires.specification[0].value)};
}

export const supportBlock={
  camry:'Have a qualified technician verify level all-wheel support and how to secure the hybrid in the required shift and power state.',
  crv:'Have a qualified technician verify level all-wheel support, including the jack and stand contact points and saddle fit.',
} satisfies Record<VehicleId,string>;
