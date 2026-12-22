// One square photo per part on the wheel screen, cut from the private photo cache with the recipe in
// src/content/part-thumbs.json: [source under public/guide, center x, center y, zoom], fractions of the source.
// Output: public/guide/local-guided/jobs/parts-<part>.webp (gitignored, never committed). Run after the photo cache changes.
// Jobs have drawn icons (src/ui/job-icons.tsx).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const root=path.resolve(import.meta.dirname,'../public/guide');
const recipe=JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname,'../src/content/part-thumbs.json'),'utf8'));
const out=path.join(root,'local-guided/jobs');
fs.mkdirSync(out,{recursive:true});
const clamp=(value,max)=>Math.round(Math.max(0,Math.min(max,value)));
const missing=[];
await Promise.all(Object.entries(recipe).map(async([part,[source,x,y,zoom]])=>{
  const file=path.join(root,source);
  if(!fs.existsSync(file)){missing.push(`${part}: ${source}`);return;}
  const {width,height}=await sharp(file).metadata();
  const size=Math.floor(Math.min(width,height)/zoom);
  await sharp(file).extract({left:clamp(width*x-size/2,width-size),top:clamp(height*y-size/2,height-size),width:size,height:size})
    .resize(240,240).webp({quality:82}).toFile(path.join(out,`parts-${part}.webp`));
}));
// The car at the top of Home, 2:1: [left, top, width] of the source, from src/content/car-photos.json.
const cars=JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname,'../src/content/car-photos.json'),'utf8'));
await Promise.all(Object.entries(cars).map(async([car,{source,crop:[x,y,w]}])=>{
  const file=path.join(root,source);
  if(!fs.existsSync(file)){missing.push(`${car} photo: ${source}`);return;}
  const {width,height}=await sharp(file).metadata();
  const across=Math.round(width*w),down=Math.min(height,Math.round(across/2));
  await sharp(file).extract({left:clamp(width*x,width-across),top:clamp(height*y,height-down),width:across,height:down})
    .resize(1280,640,{fit:'cover'}).webp({quality:82}).toFile(path.join(root,'local-guided/cars',`${car}.webp`));
}));
console.log(`${fs.readdirSync(out).filter(name=>name.startsWith('parts-')).length} part pictures`);
if(missing.length){console.error('Missing sources:\n'+missing.join('\n'));process.exitCode=1;}
