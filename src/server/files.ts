import {wheelInstance,wheelPart} from '../domain/wheel-area';
import {tireInstance,tireStep} from '../domain/tire-inspection';
import { randomUUID } from 'node:crypto';
import { and,desc,eq,inArray,sql } from 'drizzle-orm';
import { z } from 'zod';
import { photoLocation,photoMoment,session,type Session,resultKey,servicePhotoStep,toolKey,uuid,type Photo,type ReadingPhoto,type ToolPhoto,type VehicleId,type Work } from '../domain/model';
import { db } from './db';
import { loadFile,maxUpload,normalizeImage,put,readLimited,removeFiles,sha256, type Variant } from './media';
import { renderReport } from './report';
import { entries,media,odometerReadings,readingMedia,reports,sessions,toolMedia } from './schema';
import {cornerNames,corners,type Corner} from '../domain/rotation';
import { type Transaction,inspectionSnapshot,lockWheelSetup,getSession,getVehicle,reportLock,RequestError,saveSession } from './store';
import {componentSnapshot,wheelObservationDate} from './component-history';
import {getSetup} from './setup';

const formValidation=z.object({
  id:uuid,task:z.string().max(100),step:z.string().max(100),position:z.string().max(80),
  component:z.string().max(100).optional(),notes:z.string().max(500),moment:photoMoment.default('progress'),kind:z.enum(['photo','document']),
});
export async function priorPhotos(vid:VehicleId,task:string,step:string,position:string,offset=0,limit=50,instance?:string){
  const component=instance&&wheelPart(step);
  const scope=component?sql`${media.data}->>'component'=${step}`:and(eq(media.task,task),
    instance&&task==='tires'?sql`${media.step} in (${step},${servicePhotoStep})`:eq(media.step,step));
  const rows=await db().select({data:media.data}).from(media).innerJoin(sessions,eq(media.sessionId,sessions.id))
    .where(and(eq(media.vehicleId,vid),sql`${sessions.work}->>'removedAt' is null`,scope,instance?eq(media.instance,instance):eq(media.position,position)))
    .orderBy(desc(sql`${media.data}->>'date'`),sql`${media.data}->'evidence'->>'attachedAt' desc nulls last`,desc(media.id)).offset(offset).limit(limit);
  return rows.map(row=>row.data);
}
/** Every photo of the car's visits, for the gallery in History. */
export async function visitPhotos(vid:VehicleId){
  const rows=await db().select({data:media.data}).from(media).innerJoin(sessions,eq(media.sessionId,sessions.id))
    .where(and(eq(media.vehicleId,vid),sql`${media.data}->>'kind'='photo'`,sql`${sessions.work}->>'removedAt' is null`));
  return rows.map(row=>row.data);
}
// Both direct capture and later assignment resolve against the visit's own saved parts and positions.
async function photoContext(tx:Transaction,current:Session,fields:z.infer<typeof photoLocation>,assignment:boolean){
  const {id:sessionId,vehicleId:vid}=current;
  const unassigned=!fields.task&&fields.step===servicePhotoStep&&fields.position==='Vehicle';
  const proc=current.tasks.find(item=>item.procedure.id===fields.task)?.procedure;
  const wheelPhoto=proc&&fields.task==='rotate'&&fields.step==='rotation-map'&&current.work.rotation&&corners.some(c=>c===fields.position);
  const recordPhoto=fields.step===servicePhotoStep&&!!proc&&(fields.position==='Vehicle'||
    proc.steps.some(step=>step.positions.includes(fields.position))||
    proc.id==='rotate'&&Object.values(cornerNames).some(name=>name===fields.position));
  const manualStep=fields.component&&recordPhoto?proc?.steps.find(step=>step.id===fields.component&&wheelPart(step.id)&&step.positions.includes(fields.position)):undefined;
  if(fields.component&&!manualStep)throw new RequestError('Choose the part and position for this photo.');
  if(!unassigned && !wheelPhoto && !recordPhoto && !proc?.steps.some(step=>step.id===fields.step && step.positions.includes(fields.position)))throw new RequestError('Choose the step and position for this photo.');
  const tirePhoto=fields.task==='tires'&&fields.step===tireStep;
  const area=wheelPart(fields.step);
  if(!assignment&&(tirePhoto||area)&&current.status!=='draft')throw new RequestError('Photos from a finished wheel inspection can’t be changed.');
  const observationKey=resultKey(fields.task,fields.step,fields.position);
  const observation=current.work.results[observationKey];
  const hasResult=!recordPhoto&&!!proc?.steps.some(step=>step.id===fields.step&&step.positions.includes(fields.position));
  const [finding]=hasResult?await tx.select({id:entries.id}).from(entries).where(and(
    eq(entries.vehicleId,vid),eq(entries.kind,'issue'),sql`${entries.data}->>'linkedSessionId'=${sessionId}`,
    sql`${entries.data}->>'component'=${area?fields.step:fields.task}`,sql`${entries.data}->>'position'=${fields.position}`)).orderBy(entries.id).limit(1):[];
  const replacements=unassigned?[]:await tx.select({data:entries.data}).from(entries).where(and(
    eq(entries.kind,'replacement'),eq(entries.vehicleId,vid),sql`${entries.data}->>'component'=${fields.task}`,
    sql`${entries.data}->>'position'=${fields.position}`,sql`${entries.data}->>'date'<=${current.work.date}`))
    .orderBy(desc(sql`${entries.data}->>'date'`)).limit(1);
  const recordedComponent=area||manualStep&&wheelPart(manualStep.id);
  const fixed=recordedComponent?wheelInstance(current,recordedComponent,fields.position):undefined;
  const tire=fields.task==='tires'?tireInstance(current,fields.position):undefined;
  if(current.status==='draft'&&(tirePhoto||area)){
    await lockWheelSetup(tx,vid);
    if(area){
      const latest=await componentSnapshot(tx,vid,current.tasks,wheelObservationDate(current.work));
      const updated=wheelInstance({...current,work:{...current.work,componentInstances:latest}},area,fields.position);
      if(updated!==fixed)throw new RequestError('This part was replaced after the inspection started.',409);
    }else{
      const {setup}=await getSetup(vid,tx);
      const latest=setup&&await inspectionSnapshot(tx,vid,setup,wheelObservationDate(current.work));
      if(!latest||tireInstance({...current,work:{...current.work,inspectionSet:latest}},fields.position)!==tire)
        throw new RequestError('The tires moved after the inspection started.',409);
    }
  }
  return {
    ...(recordedComponent&&{component:'area-'+recordedComponent}),
    instance:unassigned||((tirePhoto||area)&&!fixed&&!tire)?'untracked':wheelPhoto?current.work.rotation!.plan.tires[fields.position as Corner]
      :fixed??tire??replacements[0]?.data.id??(recordPhoto?'untracked':'original'),
    evidence:{resultKey:hasResult?observationKey:null,status:observation?.status??null,
      readings:observation?.readings??{},findingId:finding?.id??null},
  };
}

export async function upload(request:Request,vid:VehicleId,sessionId:string){
  await getSession(sessionId,vid);
  if(!request.headers.get('content-type')?.startsWith('multipart/form-data;'))throw new RequestError('Choose a file to upload.');
  const payload=await readLimited(request,maxUpload+16384);
  const form=await new Response(new Uint8Array(payload),{headers:{'content-type':request.headers.get('content-type')!}}).formData();
  const fields=formValidation.parse(Object.fromEntries([...form.entries()].filter(([key])=>key!=='file')));
  const file=form.get('file');
  if(!(file instanceof File) || file.size<1 || file.size>maxUpload)throw new RequestError('Choose a file under 20 MB.');
  if(fields.kind==='document' && (fields.component||fields.task!=='' || fields.step!=='' || fields.position!==''))throw new RequestError('Attach PDFs to the whole service record.');
  const body=Buffer.from(await file.arrayBuffer());
  const image=fields.kind==='photo'?await normalizeImage(body):null;
  if(!image && (!body.subarray(0,5).equals(Buffer.from('%PDF-')) || !body.subarray(Math.max(0,body.length-3000)).includes(Buffer.from('%%EOF'))))throw new RequestError('This file isn’t a PDF. Choose a PDF file.');
  const variants:Variant[]=image?['full','medium','thumb']:['pdf'];
  return db().transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${fields.id}, 34))`);
    const [existing]=await tx.select().from(media).where(eq(media.id,fields.id));
    if(existing){
      if(existing.sessionId!==sessionId || existing.vehicleId!==vid || existing.task!==fields.task || existing.step!==fields.step || existing.position!==fields.position||fields.component&&existing.data.component!==fields.component)throw new RequestError('Choose the file again to attach it to this step.',409);
      return existing.data;
    }
    const [parent]=await tx.select().from(sessions).where(and(eq(sessions.id,sessionId),eq(sessions.vehicleId,vid))).for('update');
    if(!parent||parent.work.removedAt)throw new RequestError('Service not found.',404);
    const {moment,...metadata}=fields;
    const context=image?await photoContext(tx,session.parse(parent),fields,false):null;
    const data:Photo={...metadata,vehicleId:vid,sessionId,date:parent.work.date,odometer:parent.work.odometer,
      instance:context?.instance??'original',component:context?.component,
      ...(context&&{evidence:{...context.evidence,moment,attachedAt:new Date().toISOString()}}),
      width:image?.width??null,height:image?.height??null,name:file.name.slice(0,180)};
    try{
      if(image){
        await put(fields.id,'full',image.full);
        await put(fields.id,'medium',image.medium);
        await put(fields.id,'thumb',image.thumb);
      } else await put(fields.id,'pdf',body);
      await tx.insert(media).values({...data,data,sha256:sha256(image?.full??body),size:(image?.full??body).byteLength});
      return data;
    }catch(error){await removeFiles(fields.id,variants);throw error;}
  });
}
/** A photo of the dashboard, saved with the odometer reading it shows. A retried upload (same id) returns the saved photo. */
export async function uploadReadingPhoto(request:Request,vid:VehicleId,readingId:string){
  if(!request.headers.get('content-type')?.startsWith('multipart/form-data;'))throw new RequestError('Choose a file to upload.');
  const payload=await readLimited(request,maxUpload+16384);
  const form=await new Response(new Uint8Array(payload),{headers:{'content-type':request.headers.get('content-type')!}}).formData();
  const id=uuid.parse(form.get('id'));
  const file=form.get('file');
  if(!(file instanceof File) || file.size<1 || file.size>maxUpload)throw new RequestError('Choose a file under 20 MB.');
  const [reading]=await db().select().from(odometerReadings).where(and(eq(odometerReadings.id,readingId),eq(odometerReadings.vehicleId,vid)));
  if(!reading)throw new RequestError('Reading not found.',404);
  const [existing]=await db().select().from(readingMedia).where(eq(readingMedia.id,id));
  if(existing){
    if(existing.readingId!==readingId||existing.vehicleId!==vid)throw new RequestError('Choose the photo again to attach it to this reading.',409);
    return existing.data;
  }
  const image=await normalizeImage(Buffer.from(await file.arrayBuffer()));
  const data:ReadingPhoto={id,vehicleId:vid,readingId,observedOn:reading.observedOn,width:image.width,height:image.height};
  const variants:Variant[]=['full','medium','thumb'];
  try{
    await put(id,'full',image.full);
    await put(id,'medium',image.medium);
    await put(id,'thumb',image.thumb);
    await db().insert(readingMedia).values({id,vehicleId:vid,readingId,data,sha256:sha256(image.full),size:image.full.byteLength});
    return data;
  }catch(error){await removeFiles(id,variants);throw error;}
}
/** The owner's tool photos, one per tool name. */
export async function toolPhotos(){
  return (await db().select().from(toolMedia).orderBy(toolMedia.createdAt)).map(row=>row.data);
}
/** A photo of one of the owner's tools. It replaces that tool's earlier photo. A retried upload (same id) returns the saved photo. */
export async function uploadToolPhoto(request:Request){
  if(!request.headers.get('content-type')?.startsWith('multipart/form-data;'))throw new RequestError('Choose a file to upload.');
  const payload=await readLimited(request,maxUpload+16384);
  const form=await new Response(new Uint8Array(payload),{headers:{'content-type':request.headers.get('content-type')!}}).formData();
  const id=uuid.parse(form.get('id'));
  const name=z.string().trim().min(1).max(120).parse(form.get('tool')).replace(/\s+/g,' ');
  const file=form.get('file');
  if(!(file instanceof File) || file.size<1 || file.size>maxUpload)throw new RequestError('Choose a file under 20 MB.');
  const [existing]=await db().select().from(toolMedia).where(eq(toolMedia.id,id));
  if(existing)return existing.data;
  const image=await normalizeImage(Buffer.from(await file.arrayBuffer()));
  const data:ToolPhoto={id,tool:toolKey(name),name,width:image.width,height:image.height};
  const variants:Variant[]=['full','medium','thumb'];
  let replaced:string[]=[];
  try{
    await put(id,'full',image.full);
    await put(id,'medium',image.medium);
    await put(id,'thumb',image.thumb);
    replaced=await db().transaction(async tx=>{
      const old=await tx.delete(toolMedia).where(eq(toolMedia.tool,data.tool)).returning({id:toolMedia.id});
      await tx.insert(toolMedia).values({id,tool:data.tool,data,sha256:sha256(image.full),size:image.full.byteLength});
      return old.map(row=>row.id);
    });
  }catch(error){await removeFiles(id,variants);throw error;}
  for(const old of replaced)await removeFiles(old,variants);
  return data;
}
export async function deleteToolPhoto(id:string){
  const [removed]=await db().delete(toolMedia).where(eq(toolMedia.id,id)).returning();
  if(removed)await removeFiles(id,['full','medium','thumb']);
}
export async function viewMedia(id:string,variant:string){
  const [found]=await db().select().from(media).where(eq(media.id,id));
  const [reading]=found?[]:await db().select().from(readingMedia).where(eq(readingMedia.id,id));
  const [tool]=found||reading?[]:await db().select().from(toolMedia).where(eq(toolMedia.id,id));
  const asset=found??((reading||tool)&&{data:{kind:'photo' as const}});
  if(!asset)throw new RequestError('File not found.',404);
  const allowed:Variant[]=asset.data.kind==='photo'?['full','medium','thumb']:['pdf'];
  if(!allowed.includes(variant as Variant))throw new RequestError('File version not found.',404);
  const bytes=await loadFile(id,variant as Variant);
  return binary(bytes,variant==='pdf'?'application/pdf':'image/webp',variant==='pdf'?'attachment; filename="garage-document.pdf"':undefined);
}
export async function deleteMedia(id:string,vid:VehicleId,sessionId:string){
  const asset=await db().transaction(async tx=>{
    const [parent]=await tx.select({status:sessions.status,work:sessions.work}).from(sessions)
      .where(and(eq(sessions.id,sessionId),eq(sessions.vehicleId,vid))).for('update');
    if(!parent||parent.work.removedAt)return;
    const [target]=await tx.select().from(media).where(and(eq(media.id,id),eq(media.vehicleId,vid),eq(media.sessionId,sessionId))).for('update');
    if(!target)return;
    const original=target.data.originalLocation;
    if(parent.status==='finished'&&[target.step,original?.step].some(step=>step&&(step===tireStep||wheelPart(step))))
      throw new RequestError('Photos from a finished wheel inspection can’t be changed.');
    const [removed]=await tx.delete(media).where(eq(media.id,id)).returning();
    return removed;
  });
  if(!asset)return;
  await removeFiles(id,asset.data.kind==='photo'?['full','medium','thumb']:['pdf']);
}
export const mediaPatch=z.object({
  notes:z.string().max(500).optional(),moment:photoMoment.optional(),revision:z.number().int().nonnegative().optional(),
}).strict().refine(row=>row.notes!==undefined||row.moment!==undefined,'Nothing to change.');
export const photoAssignment=z.object({
  photos:z.array(z.object({id:uuid,revision:z.number().int().nonnegative()}).strict()).min(1),
  location:photoLocation.optional(),notes:z.string().max(500).optional(),moment:photoMoment.optional(),
}).strict().refine(input=>input.photos.length===1||!!input.location&&input.notes===undefined&&input.moment===undefined,
  'Choose a step for these photos.');

/** Lock the visit first, like upload and cancellation. A stale photo cancels the whole selection. */
export async function assignPhotos(vid:VehicleId,sessionId:string,input:z.infer<typeof photoAssignment>){
  return db().transaction(async tx=>{
    const [parent]=await tx.select().from(sessions).where(and(eq(sessions.id,sessionId),eq(sessions.vehicleId,vid))).for('update');
    if(!parent||parent.work.removedAt)throw new RequestError('Service not found.',404);
    const selected=new Map(input.photos.map(item=>[item.id,item.revision]));
    const rows=await tx.select().from(media).where(and(eq(media.vehicleId,vid),eq(media.sessionId,sessionId),
      inArray(media.id,[...selected.keys()]))).for('update');
    if(rows.length!==selected.size||rows.some(row=>row.data.kind!=='photo'))throw new RequestError('Choose photos from this service.',404);
    if(rows.some(row=>selected.get(row.id)!==(row.data.revision??0)))throw new RequestError('A photo changed. Close the selection and try again.',409);
    const location=input.location;
    const context=location?await photoContext(tx,session.parse(parent),location,true):null;
    for(const row of rows){
      const photo=row.data;
      const data:Photo={...photo,notes:input.notes?.trim()??photo.notes,revision:(photo.revision??0)+1};
      if(location&&context&&(photo.task!==location.task||photo.step!==location.step||
        photo.position!==location.position||photo.component!==context.component)){
        const {task,step,position,component,instance,evidence}=photo;
        data.originalLocation??={task,step,position,component,instance,evidence};
        Object.assign(data,location,{component:context.component,instance:context.instance});
        data.evidence={...context.evidence,moment:evidence?.moment??'progress',attachedAt:evidence?.attachedAt};
      }
      if(input.moment&&data.evidence)data.evidence={...data.evidence,moment:input.moment};
      const {task,step,position,instance}=data;
      await tx.update(media).set({task,step,position,instance,data}).where(eq(media.id,row.id));
    }
    return {count:rows.length};
  });
}

export async function updateMedia(id:string,vid:VehicleId,sessionId:string,patch:z.infer<typeof mediaPatch>){
  return db().transaction(async tx=>{
    const [parent]=await tx.select({status:sessions.status,work:sessions.work}).from(sessions).where(and(eq(sessions.id,sessionId),eq(sessions.vehicleId,vid))).for('update');
    if(!parent||parent.work.removedAt)throw new RequestError('Service not found.',404);
    if(parent.status!=='draft')throw new RequestError('Open Photos on the finished service to edit this photo.');
    const [target]=await tx.select().from(media).where(and(eq(media.id,id),eq(media.vehicleId,vid),eq(media.sessionId,sessionId))).for('update');
    if(!target)throw new RequestError('File not found.',404);
    const revision=target.data.revision??0;
    if((patch.revision??0)!==revision)throw new RequestError('This photo changed. Reopen it to see the saved details.',409);
    if(patch.moment!==undefined&&!target.data.evidence)throw new RequestError('Only step photos can be marked before or after.');
    const data:Photo={...target.data,revision:revision+1,...(patch.notes!==undefined&&{notes:patch.notes.trim()}),
      ...(patch.moment!==undefined&&target.data.evidence&&{evidence:{...target.data.evidence,moment:patch.moment}})};
    await tx.update(media).set({data}).where(eq(media.id,id));
    return data;
  });
}
export const reportOptions=z.object({id:uuid,photos:z.boolean(),costs:z.boolean(),detailed:z.boolean()});
export async function createReport(vid:VehicleId,sessionId:string,options:z.infer<typeof reportOptions>,reuseCurrent=false){
  const vehicle=await getVehicle(vid);
  // Serialize the snapshot with service edits and photo assignments. Only retire the old
  // file after the replacement is on disk and its database transaction has committed.
  const retired:string[]=[];
  const result=await db().transaction(async tx=>{
    await tx.execute(reportLock(sessionId));
    const [row]=await tx.select().from(sessions).where(and(eq(sessions.id,sessionId),eq(sessions.vehicleId,vid))).for('share');
    if(!row||row.work.removedAt)throw new RequestError('Service not found.',404);
    if(row.status!=='finished')throw new RequestError('Finish this job to create a PDF report.',409);
    const [found]=await tx.select().from(reports).where(eq(reports.id,options.id));
    if(found){
      if(found.sessionId!==sessionId)throw new RequestError('The PDF could not be created. Open the service and try again.',409);
      return {id:found.id,revision:found.revision};
    }
    const included=options.photos?(await tx.select({data:media.data}).from(media)
      .where(and(eq(media.sessionId,sessionId),sql`${media.data}->>'kind' = 'photo'`))
      .orderBy(media.id).limit(24)).map(asset=>asset.data):[];
    const [last]=await tx.select().from(reports).where(eq(reports.sessionId,sessionId)).orderBy(desc(reports.revision)).limit(1);
    if(reuseCurrent&&last?.data.session.revision===row.revision&&last.options.photos===options.photos&&last.options.detailed===options.detailed&&
      last.data.photos.length===included.length&&included.every((photo,i)=>photo.id===last.data.photos[i].id&&photo.revision===last.data.photos[i].revision))
      return {id:last.id,revision:last.revision};
    const snapshot=session.parse(row);
    const revision=(last?.revision??0)+1;
    const bytes=await renderReport({...options,...{photos:included},revision,vehicle,session:snapshot,image:id=>loadFile(id,'full')});
    try {
      await put(options.id,'report',bytes);
      const old=await tx.delete(reports).where(eq(reports.sessionId,sessionId)).returning({id:reports.id});
      retired.push(...old.map(item=>item.id));
      await tx.insert(reports).values({id:options.id,sessionId,revision,options:{photos:options.photos,costs:options.costs,detailed:options.detailed},
        data:{session:snapshot,vehicle,photos:included}});
    }catch(error){await removeFiles(options.id,['report']);throw error;}
    return {id:options.id,revision};
  });
  for(const id of retired)await removeFiles(id,['report']).catch(error=>console.error('Could not remove previous PDF',error));
  return result;
}
/**
 * Save a job. Finishing it also writes its PDF report to the server's file store, photos included, even when some tasks
 * were deferred (owner, 2026-12-07). If the PDF fails to render, the job stays finished and the failure is logged; a
 * report can still be created from the finished record.
 */
export async function saveAndReport(id:string,vid:VehicleId,revision:number,work:Work,finish:boolean,correct:boolean){
  const saved=await saveSession(id,vid,revision,work,finish,correct);
  return reportSavedService(saved);
}
export async function reportSavedService(saved:Session,reuseCurrent=true){
  if(saved.status==='finished'&&!saved.work.removedAt){
    try{await createReport(saved.vehicleId,saved.id,{id:randomUUID(),photos:true,costs:false,detailed:true},reuseCurrent);}
    catch(error){console.error('Automatic PDF report failed for job',saved.id,error);}
  }
  return saved;
}
export async function refreshServiceReport(vid:VehicleId,id:string){
  const saved=await getSession(id,vid);
  await reportSavedService(saved,false);
}
export async function viewReport(id:string,download:boolean){
  const [report]=await db().select({id:reports.id}).from(reports).where(eq(reports.id,id));
  if(!report)throw new RequestError('Report not found.',404);
  return binary(await loadFile(id,'report'),'application/pdf',`${download?'attachment':'inline'}; filename="homebase-garage-${id.slice(0,8)}.pdf"`);
}
function binary(bytes:Buffer,contentType:string,disposition?:string){
  const headers:Record<string,string>={'Content-Type':contentType,'Content-Length':String(bytes.length),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
  if(disposition)headers['Content-Disposition']=disposition;
  return new Response(new Uint8Array(bytes),{headers});
}
