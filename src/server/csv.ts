import { eq } from 'drizzle-orm';
import { db } from './db';
import { entries,sessions } from './schema';
import { reportRows } from './report-rows';
import type { VehicleId } from '../domain/model';

function quote(value:unknown){
  let cell=value==null?'':String(value);
  if(typeof value==='string' && /^\s*[+=@-]/.test(cell))cell="'"+cell;
  return '"'+cell.replaceAll('"','""')+'"';
}
export async function csv(vid:VehicleId,kind:string){
  let records:unknown[][];
  if(kind==='history'||kind==='measurements'){
    const history=(await db().select().from(sessions).where(eq(sessions.vehicleId,vid))).filter(row=>row.status==='finished');
    if(kind==='history') records=[['Date','Mileage','Code','Performed by','Tasks','Notes','Cost cents'],...history.map(row=>[row.work.date,row.work.odometer,row.work.code,row.work.performedBy,row.tasks.map(item=>item.procedure.title+' ('+(row.work.taskStates[item.procedure.id]??'pending')+')').join(' | '),row.work.notes,row.work.cents])];
    else records=[['Date','Mileage','Category','Item','Position','Condition','Measurements','Notes'],...history.flatMap(row=>reportRows({...row,vehicleId:vid}).filter(row=>row.readings.length||row.result.status!=='gray').map(item=>[row.work.date,row.work.odometer,item.category,item.label,item.position,item.result.status,item.readings.join(' | '),item.result.notes]))];
  }else{
    const rows=(await db().select().from(entries).where(eq(entries.vehicleId,vid))).filter(row=>row.kind===kind);
    records=[['Date','Title','State','Quantity','Unit','Cost cents','Part code','Notes'],...rows.map(({data:r})=>[r.date,r.title,r.state,r.quantity,r.unit,r.cents,r.sku,r.notes])];
  }
  return new Response('\uFEFF'+records.map(row=>row.map(quote).join(',')).join('\r\n'),{headers:{'Cache-Control':'no-store','Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="garage-${vid}-${kind}.csv"`}});
}
