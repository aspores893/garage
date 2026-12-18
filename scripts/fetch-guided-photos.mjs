#!/usr/bin/env node
// Downloads the reference images the guided steps use into public/guide/local-guided/ (gitignored) and records their
// hashes in scripts/guided-photo-cache.json, which scripts/integrate-guided.mjs reads. Owner decision 2026-12-03: every
// referenced image is cached locally for the owner's private use on this self-hosted LAN app; files are never committed
// or redistributed, and attribution plus the source link stay with each image.
// Usage: node scripts/fetch-guided-photos.mjs [--only PR0031,PR0069] [--refetch]
// PDF figures: node scripts/fetch-guided-photos.mjs --pdf <id> <rendered-png> (a page rendered and cropped separately).
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';

const root=new URL('../',import.meta.url);
const assets=JSON.parse(readFileSync(new URL('src/content/guided-photo-assets.json',root),'utf8'));
const cacheFile=new URL('scripts/guided-photo-cache.json',root);
const cache=existsSync(cacheFile)?JSON.parse(readFileSync(cacheFile,'utf8')):{};
const folder=new URL('public/guide/local-guided/',root);
mkdirSync(folder,{recursive:true});
const sha=buffer=>createHash('sha256').update(buffer).digest('hex');
const today=new Date().toISOString().slice(0,10);
const args=process.argv.slice(2);
const only=args.includes('--only')?new Set(args[args.indexOf('--only')+1].split(',')):null;

async function store(id,source,origin){
  const image=sharp(source,{failOn:'error'}).rotate().flatten({background:'#ffffff'});
  const meta=await image.metadata();
  if(!meta.width||!meta.height)throw new Error('not a decodable image');
  // Keep diagnostic detail: up to 1400 px wide, high quality.
  const webp=await image.resize({width:Math.min(meta.width,1400),withoutEnlargement:true}).webp({quality:84}).toBuffer();
  const out=await sharp(webp).metadata();
  writeFileSync(new URL(`${id.toLowerCase()}.webp`,folder),webp);
  cache[id]={checkedOn:today,width:out.width,height:out.height,sourceSha256:sha(source),cachedSha256:sha(webp),origin};
  return `${out.width}x${out.height}`;
}

if(args[0]==='--pdf'||args[0]==='--file'){
  // A figure rendered from a PDF, or an image captured separately (a video frame); --file allows ids the manifest
  // doesn't list yet (scripts/integrate-guided.mjs addedRefs), which the generator then picks up from the cache.
  const [,id,png]=args;
  if(args[0]==='--pdf'&&!assets[id])throw new Error('Unknown reference '+id);
  console.log(id,await store(id,readFileSync(png),args[0]==='--pdf'?'pdf-figure':'local-capture'));
}else{
  const failures=[];
  for(const asset of Object.values(assets)){
    if(!(asset.status==='link-only'||cache[asset.id]?.origin==='direct')||!asset.directUrl||(only&&!only.has(asset.id)))continue;
    if(cache[asset.id]&&!args.includes('--refetch')&&existsSync(new URL(`${asset.id.toLowerCase()}.webp`,folder)))continue;
    try{
      const response=await fetch(asset.directUrl,{headers:{'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) personal-reference-cache',Referer:asset.sourcePage??''},redirect:'follow',signal:AbortSignal.timeout(30000)});
      if(!response.ok)throw new Error(`HTTP ${response.status}`);
      const type=response.headers.get('content-type')??'';
      if(!type.startsWith('image/')&&!type.includes('octet-stream'))throw new Error(`not an image (${type})`);
      console.log(asset.id,await store(asset.id,Buffer.from(await response.arrayBuffer()),'direct'),asset.title);
    }catch(error){failures.push(asset.id);console.log(asset.id,'FAILED',error.message,asset.directUrl);}
  }
  if(failures.length)console.log('Failed:',failures.join(' '));
}
writeFileSync(cacheFile,JSON.stringify(Object.fromEntries(Object.entries(cache).sort()),null,2)+'\n');
