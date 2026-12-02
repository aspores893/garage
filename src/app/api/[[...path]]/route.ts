import {wheelPart} from '@/domain/wheel-area';
import {inputError} from '../../../domain/input-errors';
import { NextResponse, type NextRequest } from 'next/server';
import { and,eq,sql } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/server/db';
import {demoCommand,getWheelDemo,saveWheelDemo,startWheelDemo,wheelDemoEnabled} from '@/server/wheel-demo';
import {saveSetup} from '@/server/setup';
import { createReport,deleteMedia,priorPhotos,reportOptions,upload,viewMedia,viewReport } from '@/server/files';
import { readLimited } from '@/server/media';
import { csv } from '@/server/csv';
import { addPreparationShopping,consume,deleteEntry,receivePurchase,saveEntry } from '@/server/records';
import { sessions } from '@/server/schema';
import { createSession,createTask,getFleet,getOverview,placardSave,RequestError,saveInspectionPlacard,saveSession,saveVehicle,sessionDetails,wholeExport } from '@/server/store';
import { entry,uuid,vehicle,vehicleId,work } from '@/domain/model';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{path?:string[]}>};
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
const error=(message:string,status:number)=>json({error:message},status);
const sessionCreate=z.object({id:uuid,tasks:z.array(createTask).min(1).max(80),work,historical:z.boolean()});
const sessionSave=z.object({revision:z.number().int().nonnegative(),work,finish:z.boolean().default(false),correct:z.boolean().default(false)});

async function dispatch(request:NextRequest,{params}:Context){
  const [resource='',key='',kind='',sub='']=(await params).path??[];
  const method=request.method;
  const mutation=method!=='GET';
  const body=async()=>JSON.parse((await readLimited(request,2*1024*1024)).toString('utf8')) as unknown;
  if(resource==='health' && !mutation){
    if(key==='live')return json({ok:true});
    try{await db().execute(sql`select id from vehicles limit 1`);return json({ok:true});}catch{return error('Database not ready.',503);}
  }
  if(resource==='file' && !mutation)return viewMedia(uuid.parse(key),kind);
  if(resource==='report' && !mutation)return viewReport(uuid.parse(key),request.nextUrl.searchParams.has('download'));
  if(resource==='export' && !mutation){
    const response=json(await wholeExport());
    response.headers.set('Content-Disposition','attachment; filename="homebase-garage-data.json"');
    return response;
  }
  if(resource!=='vehicle')return error('Page not found.',404);
  const vid=vehicleId.parse(key);
  if(kind==='wheel-demo'&&wheelDemoEnabled()){
    if(method==='GET')return json(await getWheelDemo(vid));
    if(method==='POST')return json(await startWheelDemo(vid),201);
    if(method==='PUT')return json(await saveWheelDemo(vid,demoCommand.parse(await body())));
  }
  if((kind==='setup'||kind==='equipment')&&method==='PUT'){
    const input=z.object({revision:z.number().int().min(0),data:z.unknown()}).parse(await body());
    return json(await saveSetup(kind==='equipment'?'equipment':vid,input.revision,input.data));
  }
  if(kind==='fleet' && !mutation)return json(await getFleet());
  if(kind==='' && !mutation)return json(await getOverview(vid));
  if(kind==='' && method==='PUT'){
    const profile=vehicle.parse(await body());
    if(profile.id!==vid)throw new RequestError('Vehicle identifier does not match.');
    return json(await saveVehicle(profile));
  }
  if(kind==='csv'&&!mutation)return csv(vid,z.enum(['history','measurements','inventory','expense']).parse(sub));
  if(kind==='stock'&&method==='POST'){
    const value=z.object({id:uuid,inventory:uuid,amount:z.number().min(.000001).max(1e7)}).parse(await body());
    return json(await consume(vid,value.id,value.inventory,value.amount));
  }
  if(kind==='preparation-shopping'&&method==='POST'){
    const input=z.object({tasks:z.array(z.string().min(1).max(100)).min(1).max(80)}).parse(await body());
    return json(await addPreparationShopping(vid,input.tasks));
  }
  if(kind==='entries' && method==='PUT'){
    const record=entry.parse(await body());
    if(record.vehicleId!==vid)throw new RequestError('Record vehicle does not match.');
    return json(await saveEntry(record));
  }
  if(kind==='entries' && sub && (await params).path?.[4]==='receive' && method==='POST'){
    const value=z.object({id:uuid,state:z.enum(['Tool','Part','Fluid','Consumable'])}).parse(await body());
    return json(await receivePurchase(vid,uuid.parse(sub),value.id,value.state),201);
  }
  if(kind==='entries' && method==='DELETE'){await deleteEntry(uuid.parse(sub),vid);return json({ok:true});}
  if(kind==='photos' && !mutation){
    const values=(name:string)=>z.string().max(100).parse(request.nextUrl.searchParams.get(name));
    const offset=z.coerce.number().int().min(0).max(100000).default(0).parse(request.nextUrl.searchParams.get('offset')??undefined);
    const limit=z.coerce.number().int().min(1).max(50).default(50).parse(request.nextUrl.searchParams.get('limit')??undefined);
    const task=values('task');
    const step=values('step');
    const instance=(task==='rotate'&&step==='rotation-map'||task==='tires'&&step==='grounded-tire'||wheelPart(step))?z.string().min(1).max(90).optional().parse(request.nextUrl.searchParams.get('instance')??undefined):undefined;
    return json(await priorPhotos(vid,task,step,values('position'),offset,limit,instance));
  }
  if(kind==='sessions' && !sub && method==='POST'){
    const input=sessionCreate.parse(await body());
    return json(await createSession(input.id,vid,input.tasks,input.work,input.historical),201);
  }
  if(kind==='sessions'){
    const id=uuid.parse(sub);
    const path=(await params).path??[];
    const action=path[4];
    if(!action && !mutation)return json(await sessionDetails(id,vid));
    if(!action && method==='PUT'){
      const input=sessionSave.parse(await body());
      return json(await saveSession(id,vid,input.revision,input.work,input.finish,input.correct));
    }
    if(!action && method==='DELETE'){
      const removed=await db().delete(sessions).where(and(eq(sessions.id,id),eq(sessions.vehicleId,vid),eq(sessions.status,'draft'),
        sql`not exists (select 1 from media where session_id=${id}) and not exists (select 1 from reports where session_id=${id})`)).returning({id:sessions.id});
      if(!removed.length)throw new RequestError('Only drafts without attachments or reports can be removed.',409);
      return json({ok:true});
    }
    if(action==='placard' && method==='PUT')return json(await saveInspectionPlacard(id,vid,placardSave.parse(await body())));
    if(action==='media' && method==='POST')return json(await upload(request,vid,id),201);
    if(action==='media' && method==='DELETE'){await deleteMedia(uuid.parse(path[5]),vid,id);return json({ok:true});}
    if(action==='report' && method==='POST')return json(await createReport(vid,id,reportOptions.parse(await body())),201);
  }
  return error('Page not found.',404);
}
async function handle(request:NextRequest,context:Context){
  try{return await dispatch(request,context);}
  catch(cause){
    if(cause instanceof RequestError)return error(cause.message,cause.status);
    if(cause instanceof z.ZodError)return error(inputError(cause),422);
    if(cause instanceof SyntaxError)return error('Request data could not be read.',400);
    if(cause instanceof Error&&/Input image|Input buffer|pixel limit/i.test(cause.message))return error('This photo could not be opened. Try a smaller JPEG or PNG.',400);
    if(cause instanceof Error&&/Configure a valid/i.test(cause.message))return error('Photo storage is unavailable. Check the media folder on the server.',500);
    if(cause instanceof Error && /Enter a U.S.|exceeds the allowed|request body is empty|Use a JPEG|still image|Image processor/i.test(cause.message))return error(cause.message,400);
    console.error('Garage request failed',cause instanceof Error ? cause.name : 'Unknown error');
    return error('Homebase Garage could not finish this request. Try again.',500);
  }
}
export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
