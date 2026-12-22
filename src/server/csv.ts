import {jobLabel} from '../domain/job-names';
import {serviceNotes} from '../domain/job-decisions';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { entries,sessions } from './schema';
import { reportRows, serviceDetails } from './report-rows';
import type { VehicleId } from '../domain/model';

function quote(value:unknown){
  let cell=value==null?'':String(value);
  if(typeof value==='string' && /^\s*[+=@-]/.test(cell))cell="'"+cell;
  return '"'+cell.replaceAll('"','""')+'"';
}
export async function csv(vid:VehicleId,kind:string){
  let records:unknown[][];
  if(kind==='history'||kind==='measurements'){
    const history=(await db().select().from(sessions).where(eq(sessions.vehicleId,vid))).filter(row=>row.status==='finished'&&!row.work.removedAt);
    // Recorded values and measurements of each completed service task, e.g. "Oil change: Amount added: 3.5 L, ...".
    const details=(row:typeof history[number])=>row.tasks.filter(({procedure})=>procedure.action!=='inspect').flatMap(({procedure})=>{
      const values=serviceDetails(row,procedure);
      return values.length?[{procedure,values}]:[];
    });
    if(kind==='history') records=[['Date','Mileage','Code','Performed by','Jobs','Recorded values','Notes','Cost cents'],...history.map(row=>[row.work.date,row.work.odometer,row.work.code,row.work.performedBy,row.tasks.map(item=>jobLabel(item.procedure)+' ('+(row.work.jobDecisions?.[item.procedure.id]??row.work.taskStates[item.procedure.id]??'pending')+')').join(' | '),
      details(row).map(({procedure,values})=>`${jobLabel(procedure)}: ${values.join(', ')}`).join(' | '),serviceNotes(row).join('\n'),row.work.cents])];
    else records=[['Date','Mileage','Category','Item','Position','Condition','Measurements','Notes'],...history.flatMap(row=>[
      ...reportRows({...row,vehicleId:vid}).filter(row=>row.readings.length||row.result.status!=='gray'||row.statusLabel).map(item=>[row.work.date,row.work.odometer,item.category,item.label,item.position,item.statusLabel??item.result.status,item.readings.join(' | '),item.result.notes]),
      ...details(row).map(({procedure,values})=>[row.work.date,row.work.odometer,procedure.category,jobLabel(procedure),'','done',values.join(' | '),'']),
    ])];
  }else{
    const rows=(await db().select().from(entries).where(eq(entries.vehicleId,vid))).filter(row=>row.kind===kind);
    records=[['Date','Title','State','Quantity','Unit','Cost cents','Part code','Notes'],...rows.map(({data:r})=>[r.date,r.title,r.state,r.quantity,r.unit,r.cents,r.sku,r.notes])];
  }
  return new Response('\uFEFF'+records.map(row=>row.map(quote).join(',')).join('\r\n'),{headers:{'Cache-Control':'no-store','Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="garage-${vid}-${kind}.csv"`}});
}
