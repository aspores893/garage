import { lookup } from 'node:dns/promises';
import { request as httpsRequest } from 'node:https';
import { isIP, type LookupFunction } from 'node:net';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { productDocuments } from './schema';
import { loadFile, put, readLimited, removeFiles, sha256 } from './media';
import { publicAddress } from './net-guard';
import { RequestError } from './store';
import { documentInput, type ProductDocument } from '../domain/documents';
import { localDate } from '../domain/model';

/** Largest PDF kept (upload or download). */
const maxPdf=30*1024*1024;
const isPdf=(bytes:Buffer)=>bytes.subarray(0,5).toString('latin1')==='%PDF-';

function toDocument(row:typeof productDocuments.$inferSelect):ProductDocument{
  const {retrievedOn,...data}=row.data;
  return {id:row.id,productKey:row.productKey,revision:row.revision,...data,
    ...row.sha256&&row.size?{file:{sha256:row.sha256,size:row.size,retrievedOn:retrievedOn??''}}:{}};
}

export async function listDocuments(){
  return (await db().select().from(productDocuments).orderBy(productDocuments.createdAt)).map(toDocument);
}

/** Create or update one document. A stale revision is refused, as for every other record. */
export async function saveDocument(input:unknown){
  const {id,productKey,revision,...fields}=documentInput.parse(input);
  return db().transaction(async tx=>{
    const [existing]=await tx.select().from(productDocuments).where(eq(productDocuments.id,id)).for('update');
    if(!existing){
      const [row]=await tx.insert(productDocuments).values({id,productKey,data:fields,revision:1}).returning();
      return toDocument(row);
    }
    if(existing.revision!==revision)throw new RequestError('This document changed on another screen. Reopen it and try again.',409);
    // A new link drops the cached copy of the old one.
    const relinked=existing.data.url!==fields.url&&!!existing.sha256&&!!fields.url;
    const [row]=await tx.update(productDocuments).set({productKey,revision:existing.revision+1,
      data:{...fields,...!relinked&&existing.data.retrievedOn?{retrievedOn:existing.data.retrievedOn}:{}},
      ...relinked?{sha256:null,size:null}:{}}).where(eq(productDocuments.id,id)).returning();
    if(relinked)await removeFiles(id,['pdf']);
    return toDocument(row);
  });
}

export async function deleteDocument(id:string){
  const [removed]=await db().delete(productDocuments).where(eq(productDocuments.id,id)).returning();
  if(!removed)throw new RequestError('Document not found.',404);
  await removeFiles(id,['pdf']);
}

async function keepPdf(id:string,bytes:Buffer,retrievedOn:string){
  if(!isPdf(bytes))throw new RequestError('That file isn’t a PDF.',415);
  const [row]=await db().select().from(productDocuments).where(eq(productDocuments.id,id));
  if(!row)throw new RequestError('Document not found.',404);
  await put(id,'pdf',bytes);
  const [saved]=await db().update(productDocuments).set({sha256:sha256(bytes),size:bytes.byteLength,revision:row.revision+1,
    data:{...row.data,retrievedOn}}).where(eq(productDocuments.id,id)).returning();
  return toDocument(saved);
}

/** A PDF the owner uploads: multipart field "file". */
export async function uploadDocumentFile(request:Request,id:string){
  const form=await new Response(await readLimited(request,maxPdf+64*1024),{headers:{'content-type':request.headers.get('content-type')??''}}).formData();
  const file=form.get('file');
  if(!(file instanceof File))throw new RequestError('Choose a PDF.',422);
  if(file.size>maxPdf)throw new RequestError('The PDF is larger than 30 MB.',413);
  return keepPdf(id,Buffer.from(await file.arrayBuffer()),localDate());
}

// Every address a download connects to is checked at connection time, so a name that resolves to a private address
// (or changes to one between checks) is refused.
const guardedLookup:LookupFunction=(hostname,options,callback)=>{
  lookup(hostname,{all:true}).then(addresses=>{
    const safe=addresses.filter(row=>publicAddress(row.address));
    if(!safe.length||safe.length!==addresses.length){callback(Object.assign(new Error('Blocked address'),{code:'EBLOCKED'}),'',4);return;}
    if((options as {all?:boolean}).all)(callback as unknown as (error:null,addresses:{address:string;family:number}[])=>void)(null,safe);
    else callback(null,safe[0].address,safe[0].family);
  },error=>callback(error,'',4));
};

function fetchPdf(url:string,redirects=3):Promise<Buffer>{
  const target=new URL(url);
  if(target.protocol!=='https:'||target.username||target.password||target.port&&target.port!=='443')
    return Promise.reject(new RequestError('Only plain https:// links can be saved.',422));
  // Node skips the lookup for an address written as an IP, so check it here.
  const literal=target.hostname.replace(/^\[|\]$/g,'');
  if(isIP(literal)&&!publicAddress(literal))return Promise.reject(new RequestError('That address can’t be reached from the garage.',422));
  return new Promise((resolve,reject)=>{
    const req=httpsRequest(target,{method:'GET',lookup:guardedLookup,timeout:20_000,
      headers:{'User-Agent':'HomebaseGarage/1.0 (private document cache)','Accept':'application/pdf'}},response=>{
      const status=response.statusCode??0;
      if(status>=300&&status<400&&response.headers.location){
        response.resume();
        if(!redirects){reject(new RequestError('The link redirects too many times.',502));return;}
        fetchPdf(new URL(response.headers.location,target).toString(),redirects-1).then(resolve,reject);
        return;
      }
      if(status!==200){response.resume();reject(new RequestError(`The site answered ${status}.`,502));return;}
      const type=String(response.headers['content-type']??'').toLowerCase();
      if(!/application\/(pdf|octet-stream|x-pdf)/.test(type)){response.resume();reject(new RequestError('The link isn’t a PDF.',415));return;}
      const declared=Number(response.headers['content-length']??0);
      if(declared>maxPdf){response.destroy();reject(new RequestError('The PDF is larger than 30 MB.',413));return;}
      const parts:Buffer[]=[];let length=0;
      response.on('data',(chunk:Buffer)=>{length+=chunk.length;if(length>maxPdf){response.destroy();reject(new RequestError('The PDF is larger than 30 MB.',413));}else parts.push(chunk);});
      response.on('end',()=>resolve(Buffer.concat(parts,length)));
      response.on('error',reject);
    });
    req.on('timeout',()=>req.destroy(new Error('Timed out')));
    req.on('error',error=>reject((error as {code?:string}).code==='EBLOCKED'?new RequestError('That address can’t be reached from the garage.',422):
      new RequestError('The document couldn’t be downloaded. The link stays.',502)));
    req.end();
  });
}

/** Keep a local copy of a linked PDF so it opens without the internet. An HTML page stays a link. */
export async function cacheDocument(id:string){
  const [row]=await db().select().from(productDocuments).where(eq(productDocuments.id,id));
  if(!row)throw new RequestError('Document not found.',404);
  if(!row.data.url)throw new RequestError('This document has no link.',422);
  return keepPdf(id,await fetchPdf(row.data.url),localDate());
}

export async function viewDocument(id:string){
  const [row]=await db().select().from(productDocuments).where(eq(productDocuments.id,id));
  if(!row?.sha256)throw new RequestError('Document not found.',404);
  const bytes=await loadFile(id,'pdf');
  const name=(row.data.title||row.data.type).replace(/[^\w .-]+/g,'').trim().slice(0,80)||'document';
  return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'application/pdf','Content-Length':String(bytes.length),
    'Content-Disposition':`inline; filename="${name}.pdf"`,'Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff'}});
}
