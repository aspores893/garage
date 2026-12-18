// Usage: node scripts/import-provided-guide-photos.mjs [main research archive override] [optional directory of manual JPEGs]
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {defaultGuideArchive,providedGuidePhotos} from './provided-guide-photos.mjs';

const root=new URL('../',import.meta.url);
const archiveOverride=process.argv[2]&&resolve(process.argv[2]);
const manualDir=process.argv[3];
const cacheDir=new URL('public/guide/local-guided/',root);
const cachePath=new URL('scripts/provided-guide-cache.json',root);
const previous=existsSync(cachePath)?JSON.parse(readFileSync(cachePath,'utf8')):{};
const cache={};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
mkdirSync(cacheDir,{recursive:true});

function animateClip(input){
  const temp=mkdtempSync(join(tmpdir(),'garage-guide-clip-'));
  try{
    const source=join(temp,'source.mp4'),output=join(temp,'motion.webp');
    writeFileSync(source,input);
    execFileSync(process.env.GARAGE_FFMPEG??'ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-i',source,
      '-an','-vf','fps=8,scale=720:-2','-c:v','libwebp_anim','-quality','83','-loop','0',output]);
    return readFileSync(output);
  }finally{
    rmSync(temp,{recursive:true,force:true});
  }
}

// An iPhone HEIC still is a grid of HEVC tiles plus a rotation (irot) that sharp cannot read: ffmpeg stitches the tiles,
// crops to the picture and applies the rotation, then sharp encodes the result like any other photo.
function decodeHeic(input){
  const ffmpeg=process.env.GARAGE_FFMPEG??'ffmpeg';
  const ffprobe=ffmpeg.replace(/ffmpeg$/,'ffprobe');
  const temp=mkdtempSync(join(tmpdir(),'garage-guide-heic-'));
  try{
    const source=join(temp,'source.heic'),output=join(temp,'still.png');
    writeFileSync(source,input);
    const grid=JSON.parse(execFileSync(ffprobe,['-v','error','-show_stream_groups','-of','json',source],{encoding:'utf8'}))
      .stream_groups.find(group=>group.type==='Tile Grid')?.components[0];
    if(!grid)throw new Error('No tile grid in HEIC');
    const tiles=grid.subcomponents;
    const at=input.indexOf('irot');
    const turns=at>0?input[at+4]&3:0;
    const rotate=['','transpose=2,','hflip,vflip,','transpose=1,'][turns];
    const filter=tiles.map(tile=>`[0:${tile.stream_index}]`).join('')+
      `xstack=inputs=${tiles.length}:layout=${tiles.map(tile=>`${tile.tile_horizontal_offset}_${tile.tile_vertical_offset}`).join('|')},`+
      `crop=${grid.width}:${grid.height}:${grid.horizontal_offset}:${grid.vertical_offset},${rotate}format=rgb24`;
    execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-nostdin','-i',source,'-filter_complex',filter,'-frames:v','1',output]);
    return readFileSync(output);
  }finally{
    rmSync(temp,{recursive:true,force:true});
  }
}

for(const photo of providedGuidePhotos){
  const output=new URL(photo.id.toLowerCase()+'.webp',cacheDir);
  if(photo.sourcePage&&!manualDir&&previous[photo.id]&&existsSync(output)&&sha(readFileSync(output))===previous[photo.id].cachedSha256){
    cache[photo.id]=previous[photo.id];
    continue;
  }
  let input;
  if(!photo.sourcePage){
    const archive=photo.archive===defaultGuideArchive&&archiveOverride?archiveOverride:new URL(photo.archive,root);
    const extracted=new URL('private-media/owner-guide-research/'+photo.file,root);
    if(existsSync(archive)){
      const archivePath=typeof archive==='string'?archive:fileURLToPath(archive);
      input=execFileSync('unzip',['-p',archivePath,photo.archiveEntry],{maxBuffer:32*1024*1024});
    }else{
      input=readFileSync(extracted);
    }
  }else if(manualDir){
    input=readFileSync(resolve(manualDir,photo.file));
  }else{
    const response=await fetch(photo.directUrl,{signal:AbortSignal.timeout(15_000)});
    if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw new Error(`Unable to retrieve ${photo.file}`);
    input=Buffer.from(await response.arrayBuffer());
  }
  const still=/\.heic$/i.test(photo.archiveEntry??'')?decodeHeic(input):input;
  const data=photo.motion?animateClip(input):await sharp(still,{limitInputPixels:40_000_000})
    .autoOrient().flatten({background:'#fff'}).resize({width:1500,height:1500,fit:'inside',withoutEnlargement:true})
    .webp({quality:photo.sourcePage?90:86}).toBuffer();
  const info=await sharp(data).metadata();
  if(photo.motion&&!(info.pages>1))throw new Error('Missing motion in '+photo.archiveEntry);
  writeFileSync(output,data);
  cache[photo.id]={width:info.width,height:info.height,sourceSha256:sha(input),cachedSha256:sha(data)};
}
writeFileSync(cachePath,JSON.stringify(cache,null,2)+'\n');
console.log(`Cached ${Object.keys(cache).length} selected guide images.`);
