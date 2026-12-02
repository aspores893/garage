import {and,eq,sql} from 'drizzle-orm';
import {localDate,type TaskSnapshot,type VehicleId,type Work} from '../domain/model';
import {fixedComponentKey,wheelPart} from '../domain/wheel-area';
import type {db} from './db';
import {entries} from './schema';

export function wheelObservationDate(work:Work){
  if(work.wheelAccess==='shop-report')return work.date;
  const today=localDate();
  return work.date>today?work.date:today;
}

type Connection=Pick<ReturnType<typeof db>,'select'>;
export async function replacements(connection:Connection,id:VehicleId,date:string){
  return (await connection.select({data:entries.data}).from(entries).where(and(eq(entries.vehicleId,id),eq(entries.kind,'replacement'),
    sql`${entries.data}->>'date'<=${date}`))).map(row=>row.data);
}
export async function componentSnapshot(connection:Connection,id:VehicleId,tasks:TaskSnapshot[],date:string){
  const history=await replacements(connection,id,date);
  history.sort((a,b)=>b.date.localeCompare(a.date)||(b.recordedAt??'').localeCompare(a.recordedAt??'')||b.id.localeCompare(a.id));
  return Object.fromEntries(tasks.flatMap(({procedure})=>procedure.steps.flatMap(step=>{
    const part=wheelPart(step.id);
    if(!part)return [];
    return step.positions.map(position=>{
      const key=fixedComponentKey(part,position);
      const swap=history.find(row=>row.component===step.id&&row.position===position);
      return [key,swap?.id??'original/'+key];
    });
  })));
}
