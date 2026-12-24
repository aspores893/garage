import {supplyKey} from '@/domain/supplies';
import {assignment} from '@/domain/rockauto';
import {wheelPart} from '@/domain/wheel-area';
import {inputError} from '../../../domain/input-errors';
import { NextResponse, type NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/server/db';
import {demoCommand,getWheelDemo,saveWheelDemo,startWheelDemo,wheelDemoEnabled} from '@/server/wheel-demo';
import {saveSetup} from '@/server/setup';
import { assignPhotos,photoAssignment,createReport,deleteMedia,deleteToolPhoto,toolPhotos,uploadToolPhoto,saveAndReport,reportSavedService,refreshServiceReport,mediaPatch,priorPhotos,visitPhotos,reportOptions,updateMedia,upload,uploadReadingPhoto,viewMedia,viewReport } from '@/server/files';
import { readLimited } from '@/server/media';
import { cacheDocument,deleteDocument,listDocuments,saveDocument,uploadDocumentFile,viewDocument } from '@/server/documents';
import { csv } from '@/server/csv';
import { addPreparationShopping,moveStock,consume,deleteEntry,receivePurchase,saveEntry,saveProductPhoto } from '@/server/records';
import { checkIn,createDeferral,needs,withdrawDeferral } from '@/server/planning';
import { createSession,createTask,setServiceRemoved,deleteDraft,getFleet,getOverview,RequestError,saveVehicle,sessionDetails,wholeExport } from '@/server/store';
import {lookupOrder,importOrder,stockPhoto} from '@/server/rockauto';
import {listUsage,loadReplay,saveReplay,saveUsage} from '@/server/usage';
import { entry,uuid,vehicle,vehicleId,work } from '@/domain/model';

export const runtime='nodejs';
export const dynamic='force-dynamic';
type Context={params:Promise<{path?:string[]}>};
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
const error=(message:string,status:number,details?:Record<string,unknown>)=>json({...details,error:message},status);
const sessionCreate=z.object({id:uuid,tasks:z.array(createTask).min(1).max(80),work,historical:z.boolean()});
const sessionSave=z.object({revision:z.number().int().nonnegative(),work,finish:z.boolean().default(false),correct:z.boolean().default(false)});
const confirmCancel=z.object({revision:z.number().int().nonnegative(),attachments:z.array(uuid)}).strict();

async function dispatch(request:NextRequest,{params}:Context){
  const [resource='',key='',kind='',sub='']=(await params).path??[];
  const method=request.method;
  const mutation=method!=='GET';
  const body=async()=>JSON.parse((await readLimited(request,2*1024*1024)).toString('utf8')) as unknown;
  if(resource==='health' && !mutation){
    if(key==='live')return json({ok:true});
    try{await db().execute(sql`select id from vehicles limit 1`);return json({ok:true});}catch{return error('The garage database isn’t ready. Try again in a minute.',503);}
  }
  if(resource==='rockauto'){
    if(key==='preview'&&method==='POST')return json(await lookupOrder(await body()));
    if(key==='import'&&method==='POST')return json(await importOrder(await body()),201);
    if(key==='photo'&&!mutation)return stockPhoto(uuid.parse(kind));
  }
  if(resource==='file' && !mutation)return viewMedia(uuid.parse(key),kind);
  if(resource==='report' && !mutation)return viewReport(uuid.parse(key),request.nextUrl.searchParams.has('download'));
  if(resource==='export' && !mutation){
    const response=json(await wholeExport());
    response.headers.set('Content-Disposition','attachment; filename="homebase-garage-data.json"');
    return response;
  }
  // How the owner uses the app, for finding trouble spots (src/ui/usage.ts sends it, scripts/usage-report.ts reads it).
  if(resource==='usage'&&key==='replay'){
    if(method==='POST')return json(await saveReplay(request,uuid.parse(kind),sub));
    if(!mutation)return loadReplay(uuid.parse(kind));
  }
  if(resource==='usage'&&!key){
    if(method==='POST')return json(await saveUsage(await body()));
    if(!mutation)return json(await listUsage(request.nextUrl.searchParams.get('since')));
  }
  // The owner's tool photos (shared by both vehicles): /api/tools/photos[/<id>].
  if(resource==='tools' && key==='photos'){
    if(method==='GET' && !kind)return json(await toolPhotos());
    if(method==='POST' && !kind)return json(await uploadToolPhoto(request),201);
    if(method==='DELETE' && kind){await deleteToolPhoto(uuid.parse(kind));return json({ok:true});}
  }
  // Product documentation, shared by both vehicles: /api/documents[/<id>[/file|/cache]].
  if(resource==='documents'){
    if(!key&&method==='GET')return json(await listDocuments());
    if(!key&&method==='PUT')return json(await saveDocument(await body()));
    if(key&&kind==='file'&&method==='GET')return viewDocument(uuid.parse(key));
    if(key&&kind==='file'&&method==='POST')return json(await uploadDocumentFile(request,uuid.parse(key)),201);
    if(key&&kind==='cache'&&method==='POST')return json(await cacheDocument(uuid.parse(key)));
    if(key&&!kind&&method==='DELETE'){await deleteDocument(uuid.parse(key));return json({ok:true});}
  }
  if(resource!=='vehicle')return error('Page not found.',404);
  const vid=vehicleId.parse(key);
  if(kind==='wheel-demo'&&wheelDemoEnabled()){
    if(method==='GET')return json(await getWheelDemo(vid));
    if(method==='POST')return json(await startWheelDemo(vid),201);
    if(method==='PUT')return json(await saveWheelDemo(vid,demoCommand.parse(await body())));
  }
  if((kind==='setup'||kind==='equipment')&&method==='PUT'){
    const input=z.object({revision:z.number().int().min(0),data:z.unknown(),stock:z.object({id:uuid,revision:z.number().int().nonnegative(),key:supplyKey}).optional()}).parse(await body());
    return json(await saveSetup(kind==='equipment'?'equipment':vid,input.revision,input.data,input.stock));
  }
  if(kind==='fleet' && !mutation)return json(await getFleet());
  if(kind==='needs' && !mutation)return json(await needs(vid));
  if(kind==='check-in' && sub && (await params).path?.[4]==='photo' && method==='POST')return json(await uploadReadingPhoto(request,vid,uuid.parse(sub)),201);
  if(kind==='check-in' && !sub && method==='POST')return json(await checkIn(vid,await body()));
  if(kind==='deferrals' && !sub && method==='POST')return json(await createDeferral(vid,await body()));
  if(kind==='deferrals' && sub && method==='PUT')return json(await withdrawDeferral(vid,uuid.parse(sub),await body()));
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
  if(kind==='entries'&&sub&&(await params).path?.[4]==='assign'&&method==='POST'){
    const {revision,to}=z.object({revision:z.number().int().nonnegative(),to:assignment}).parse(await body());
    return json(await moveStock(vid,uuid.parse(sub),revision,to));
  }
  if(kind==='entries' && method==='PUT'){
    const record=entry.parse(await body());
    if(record.vehicleId!==vid)throw new RequestError('Record vehicle does not match.');
    return json(await saveEntry(record));
  }
  if(kind==='entries' && sub && (await params).path?.[4]==='photo' && method==='POST'){
    if(!request.headers.get('content-type')?.startsWith('multipart/form-data;'))throw new RequestError('Choose a file to upload.');
    const form=await new Response(new Uint8Array(await readLimited(request,20*1024*1024+16384)),{headers:{'content-type':request.headers.get('content-type')!}}).formData();
    const file=form.get('file');
    if(!(file instanceof File)||file.size<1)throw new RequestError('Choose a photo.');
    return json(await saveProductPhoto(vid,uuid.parse(sub),Buffer.from(await file.arrayBuffer())),201);
  }
  if(kind==='entries' && sub && (await params).path?.[4]==='receive' && method==='POST'){
    const value=z.object({id:uuid,state:z.enum(['Tool','Part','Fluid','Consumable'])}).parse(await body());
    return json(await receivePurchase(vid,uuid.parse(sub),value.id,value.state),201);
  }
  if(kind==='entries' && method==='DELETE'){await deleteEntry(uuid.parse(sub),vid);return json({ok:true});}
  if(kind==='gallery' && !mutation)return json(await visitPhotos(vid));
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
    return json(await reportSavedService(await createSession(input.id,vid,input.tasks,input.work,input.historical)),201);
  }
  if(kind==='sessions'){
    const id=uuid.parse(sub);
    const path=(await params).path??[];
    const action=path[4];
    if(action==='history'&&method==='POST'){
      const input=z.object({revision:z.number().int().nonnegative(),removed:z.boolean()}).strict().parse(await body());
      const result=await setServiceRemoved(id,vid,input.revision,input.removed);
      if(!input.removed)await refreshServiceReport(vid,id);
      return json(result);
    }
    if(!action && !mutation)return json(await sessionDetails(id,vid));
    if(!action && method==='PUT'){
      const input=sessionSave.parse(await body());
      if(input.finish&&!input.work.jobDecisions)throw new RequestError('Review each job before finishing.');
      return json(await saveAndReport(id,vid,input.revision,input.work,input.finish,input.correct));
    }
    if(!action && method==='DELETE'){
      // Next can wrap a bodyless HTTP DELETE in an empty stream.
      const payload=request.body?await readLimited(request,2*1024*1024):null;
      if(payload?.length){
        const input=confirmCancel.parse(JSON.parse(payload.toString('utf8')));
        await deleteDraft(id,vid,input.revision,input.attachments);
        return json({ok:true});
      }
      const revision=request.nextUrl.searchParams.get('revision');
      await deleteDraft(id,vid,revision===null?undefined:z.coerce.number().int().nonnegative().parse(revision));
      return json({ok:true});
    }
    if(action==='media'&&['POST','PATCH','DELETE'].includes(method)){
      let result;
      if(method==='POST')result=await upload(request,vid,id);
      else if(method==='DELETE'){await deleteMedia(uuid.parse(path[5]),vid,id);result={ok:true};}
      else if(!path[5])result=await assignPhotos(vid,id,photoAssignment.parse(await body()));
      else result=await updateMedia(uuid.parse(path[5]),vid,id,mediaPatch.parse(await body()));
      await refreshServiceReport(vid,id);
      return json(result,method==='POST'?201:200);
    }
    if(action==='report' && method==='POST')return json(await createReport(vid,id,reportOptions.parse(await body())),201);
  }
  return error('Page not found.',404);
}
async function handle(request:NextRequest,context:Context){
  try{return await dispatch(request,context);}
  catch(cause){
    if(cause instanceof RequestError)return error(cause.message,cause.status,cause.details);
    if(cause instanceof z.ZodError)return error(inputError(cause),422);
    if(cause instanceof SyntaxError)return error('The submitted information could not be read. Try again.',400);
    if(cause instanceof Error&&/Input image|Input buffer|pixel limit/i.test(cause.message))return error('This photo could not be opened. Try a smaller JPEG or PNG.',400);
    if(cause instanceof Error&&/Configure a valid/i.test(cause.message))return error('Photo storage is unavailable. Check the media folder on the server.',500);
    if(cause instanceof Error && /Enter a U.S.|exceeds the allowed|request body is empty|Use a JPEG|still image|Image processor/i.test(cause.message))return error(cause.message,400);
    console.error('Garage request failed',cause instanceof Error ? cause.name : 'Unknown error');
    return error('This action could not be completed. Try again.',500);
  }
}
export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
