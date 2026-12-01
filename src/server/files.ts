import { and,desc,eq,sql } from 'drizzle-orm';
import { z } from 'zod';
import { uuid, type Photo, type VehicleId } from '../domain/model';
import { db } from './db';
import { loadFile,maxUpload,normalizeImage,put,readLimited,removeFiles,sha256, type Variant } from './media';
import { renderReport } from './report';
import { entries,media,reports } from './schema';
import {corners,type Corner} from '../domain/rotation';
import { getSession,getVehicle,reportLock,RequestError,sessionDetails } from './store';

const formValidation=z.object({
  id:uuid,task:z.string().max(100),step:z.string().max(100),position:z.string().max(80),
  notes:z.string().max(500),kind:z.enum(['photo','document']),
});
export async function priorPhotos(vid:VehicleId,task:string,step:string,position:string,offset=0,limit=50,instance?:string){
  const rows=await db().select({data:media.data}).from(media)
    .where(and(eq(media.vehicleId,vid),eq(media.task,task),eq(media.step,step),instance?eq(media.instance,instance):eq(media.position,position)))
    .orderBy(desc(sql`${media.data}->>'date'`),desc(media.id)).offset(offset).limit(limit);
  return rows.map(row=>row.data);
}
export async function upload(request:Request,vid:VehicleId,sessionId:string){
  const current=await getSession(sessionId,vid);
  if(!request.headers.get('content-type')?.startsWith('multipart/form-data;'))throw new RequestError('Choose a file to upload.');
  const payload=await readLimited(request,maxUpload+16384);
  const form=await new Response(new Uint8Array(payload),{headers:{'content-type':request.headers.get('content-type')!}}).formData();
  const fields=formValidation.parse(Object.fromEntries([...form.entries()].filter(([key])=>key!=='file')));
  const file=form.get('file');
  if(!(file instanceof File) || file.size<1 || file.size>maxUpload)throw new RequestError('Choose a file under 20 MB.');
  const proc=current.tasks.find(item=>item.procedure.id===fields.task)?.procedure;
  const wheelPhoto=fields.task==='rotate'&&fields.step==='rotation-map'&&current.work.rotation&&corners.some(c=>c===fields.position);
  if(fields.kind==='photo' && !wheelPhoto && !proc?.steps.some(step=>step.id===fields.step && step.positions.includes(fields.position)))throw new RequestError('Select a valid step and component position.');
  if(fields.kind==='document' && (fields.task!=='' || fields.step!=='' || fields.position!==''))throw new RequestError('Attach documents to the session.');
  const body=Buffer.from(await file.arrayBuffer());
  const image=fields.kind==='photo'?await normalizeImage(body):null;
  if(!image && (!body.subarray(0,5).equals(Buffer.from('%PDF-')) || !body.subarray(Math.max(0,body.length-3000)).includes(Buffer.from('%%EOF'))))throw new RequestError('Choose a valid PDF document.');
  const variants:Variant[]=image?['full','medium','thumb']:['pdf'];
  return db().transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${fields.id}, 34))`);
    const [existing]=await tx.select().from(media).where(eq(media.id,fields.id));
    if(existing){
      if(existing.sessionId!==sessionId || existing.vehicleId!==vid || existing.task!==fields.task || existing.step!==fields.step || existing.position!==fields.position)throw new RequestError('Choose the file again to attach it to this step.',409);
      return existing.data;
    }
    const replacements=fields.kind==='photo'?await tx.select({data:entries.data}).from(entries).where(and(
      eq(entries.kind,'replacement'),eq(entries.vehicleId,vid),sql`${entries.data}->>'component'=${fields.task}`,
      sql`${entries.data}->>'position'=${fields.position}`,sql`${entries.data}->>'date'<=${current.work.date}`))
      .orderBy(desc(sql`${entries.data}->>'date'`)).limit(1):[];
    const data:Photo={...fields,vehicleId:vid,sessionId,date:current.work.date,odometer:current.work.odometer,
      instance:wheelPhoto?current.work.rotation!.plan.tires[fields.position as Corner]:replacements[0]?.data.id??'original',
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
export async function viewMedia(id:string,variant:string){
  const [asset]=await db().select().from(media).where(eq(media.id,id));
  if(!asset)throw new RequestError('File not found.',404);
  const allowed:Variant[]=asset.data.kind==='photo'?['full','medium','thumb']:['pdf'];
  if(!allowed.includes(variant as Variant))throw new RequestError('File version not found.',404);
  const bytes=await loadFile(id,variant as Variant);
  return binary(bytes,variant==='pdf'?'application/pdf':'image/webp',variant==='pdf'?'attachment; filename="garage-document.pdf"':undefined);
}
export async function deleteMedia(id:string,vid:VehicleId,sessionId:string){
  const [asset]=await db().delete(media).where(and(eq(media.id,id),eq(media.vehicleId,vid),eq(media.sessionId,sessionId))).returning();
  if(!asset)return;
  await removeFiles(id,asset.data.kind==='photo'?['full','medium','thumb']:['pdf']);
}
export const reportOptions=z.object({id:uuid,photos:z.boolean(),costs:z.boolean(),detailed:z.boolean()});
export async function createReport(vid:VehicleId,sessionId:string,options:z.infer<typeof reportOptions>){
  const details=await sessionDetails(sessionId,vid);
  const vehicle=await getVehicle(vid);
  const included=options.photos?details.photos.filter(photo=>photo.kind==='photo').slice(0,24):[];
  return db().transaction(async tx=>{
    await tx.execute(reportLock(sessionId));
    const [found]=await tx.select().from(reports).where(eq(reports.id,options.id));
    if(found){
      if(found.sessionId!==sessionId)throw new RequestError('Reopen this session and generate the PDF again.',409);
      return {id:found.id,revision:found.revision};
    }
    const [last]=await tx.select({revision:reports.revision}).from(reports).where(eq(reports.sessionId,sessionId)).orderBy(desc(reports.revision)).limit(1);
    const revision=(last?.revision??0)+1;
    const bytes=await renderReport({...options,...{photos:included},revision,vehicle,session:details.session,image:id=>loadFile(id,'full')});
    try {
      await put(options.id,'report',bytes);
      await tx.insert(reports).values({id:options.id,sessionId,revision,options:{photos:options.photos,costs:options.costs,detailed:options.detailed},
        data:{session:details.session,vehicle,photos:included}});
    }catch(error){await removeFiles(options.id,['report']);throw error;}
    return {id:options.id,revision};
  });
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
