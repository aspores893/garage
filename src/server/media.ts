import { createHash, randomUUID } from 'node:crypto';
import { mkdir,readFile,rename,rm,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

export const maxUpload=20*1024*1024;
export const mediaPath=()=>resolve(/*turbopackIgnore: true*/ process.env.GARAGE_MEDIA_DIR??'./private-media');
export type Variant='full'|'medium'|'thumb'|'pdf'|'report';
export const fileName=(id:string,variant:Variant)=>resolve(mediaPath(),`${id}.${variant}`);
let active=0;
export async function normalizeImage(input:Buffer) {
  const supported=input[0]===0xff && input[1]===0xd8 ||
    input.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ||
    input.toString('ascii',0,4)==='RIFF' && input.toString('ascii',8,12)==='WEBP';
  if(!supported)throw new Error('Use a JPEG, PNG, or WebP image. If your phone uses HEIC, export the photo as JPEG first.');
  if(active>=2)throw new Error('Too many photos at once. Try again in a moment.');
  active++;
  try {
    const image=sharp(input,{limitInputPixels:40_000_000,failOn:'warning'}).timeout({seconds:15});
    const meta=await image.metadata();
    if((meta.pages??1)!==1)throw new Error('Choose a still photo.');
    const full=await image.autoOrient().toColourspace('srgb').resize({width:2800,height:2800,fit:'inside',withoutEnlargement:true}).webp({quality:89}).toBuffer({resolveWithObject:true});
    const sized=await sharp(full.data).resize({width:960,height:960,fit:'inside',withoutEnlargement:true}).webp({quality:86}).toBuffer();
    const thumb=await sharp(full.data).resize({width:480,height:480,fit:'inside',withoutEnlargement:true}).webp({quality:84}).toBuffer();
    return {full:full.data,medium:sized,thumb,width:full.info.width,height:full.info.height};
  } finally {active--;}
}
export async function put(id:string,kind:Variant,contents:Uint8Array){
  await mkdir(mediaPath(),{recursive:true,mode:0o700});
  const target=fileName(id,kind);
  const temporary=`${target}.${randomUUID()}.tmp`;
  try{await writeFile(temporary,contents,{mode:0o600,flag:'wx'});await rename(temporary,target);}
  finally{await rm(temporary,{force:true});}
}
export async function loadFile(id:string,kind:Variant){return readFile(/*turbopackIgnore: true*/ fileName(id,kind));}
export async function removeFiles(id:string,kinds:Variant[]){await Promise.all(kinds.map(kind=>rm(fileName(id,kind),{force:true})));}
export const sha256=(data:Uint8Array)=>createHash('sha256').update(data).digest('hex');

export async function readLimited(request:Pick<Request,'body'>,limit:number){
  const reader=request.body?.getReader();
  if(!reader) throw new Error('The request body is empty.');
  const parts:Buffer[]=[];
  let length=0;
  try{
    while(true){
      const chunk=await reader.read();
      if(chunk.done)break;
      length+=chunk.value.byteLength;
      if(length>limit)throw new Error('The upload exceeds the allowed size.');
      parts.push(Buffer.from(chunk.value));
    }
    return Buffer.concat(parts,length);
  }catch(error){await reader.cancel();throw error;}
}
