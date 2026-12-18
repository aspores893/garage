import type {VehicleId} from '../domain/model';
import selection from './maintenance-reference-selection.json';

type TaskReferences=Record<string,Record<string,string[]>>;
const byVehicle:Record<VehicleId|'shared',TaskReferences>=selection;
const axleByReference:Record<string,'front'|'rear'>={PR0080:'front',PR0104:'rear',PR0419:'front'};

export function maintenanceReferenceIds(vehicle:VehicleId,task:string,step:string,position?:string){
  // The two brake inspection entries use the same physical steps.
  const key=task==='brake-visual'?'brakes':task;
  const refs=[...(byVehicle.shared[key]?.[step]??[]),...(byVehicle[vehicle][key]?.[step]??[])];
  return position?refs.filter(id=>!axleByReference[id]||position.endsWith(axleByReference[id])):refs;
}
