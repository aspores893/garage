// The under-the-hood stop (owner, 2026-12-14; round 4 frame A2): every hood check of a visit on one screen, under one engine
// bay photo with numbered marks. Each check's short name and where to look come from its researched step text
// (src/content/guided-research.json); the marks are the bay views' own (src/content/photo-views.json).
import type { VehicleId } from '../domain/model';

export type HoodCheck={title:string;sub:string;mark?:string};
/** The engine bay photo each car's stop leads with. */
export const hoodBay:Record<VehicleId,string>={camry:'camry-own-bay',crv:'crv-bay'};
/** Keyed by job and step id. A step not listed shows its own label. */
export const hoodChecks:Record<VehicleId,Record<string,HoodCheck>>={
  camry:{
    'fluids:engine-coolant-level':{title:'Engine coolant',sub:'Pink tank by the headlight, between F and L',mark:'coolant'},
    'fluids:inverter-coolant-level':{title:'Inverter coolant',sub:'Pink tank beside it, between FULL and LOW',mark:'coolant'},
    'fluids:brake-fluid-level':{title:'Brake fluid',sub:'White tank at the back, between MIN and MAX',mark:'brake'},
    'cool-inspect:cooling':{title:'Hoses and radiator',sub:'Stains, damaged hoses, blocked fins'},
  },
  crv:{
    'fluids:engine-coolant-level':{title:'Engine coolant',sub:'See-through tank, between MAX and MIN',mark:'coolant'},
    'fluids:brake-fluid-level':{title:'Brake fluid',sub:'Black cap, between MIN and MAX',mark:'brake'},
    'cool-inspect:cooling':{title:'Hoses and radiator',sub:'Stains, damaged hoses, blocked fins'},
    'battery:inspect':{title:'Battery',sub:'Terminals and case',mark:'battery'},
    'belt:belt':{title:'Drive belt',sub:'Fraying, missing ribs, glazing'},
  },
};
/** Washer fluid is topped up at every visit; its row is a tick, not a condition. */
export const washerCap:Record<VehicleId,string>={camry:'Cap with the spray symbol',crv:'Blue cap'};
