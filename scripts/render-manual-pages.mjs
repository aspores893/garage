// Renders the cited manual pages to WebP for the in-app viewer (UI overhaul §4.11), with each page's text for the
// offset checks. Private use only: output goes to gitignored public/guide/local-manuals/pages/ and is never committed.
// Needs pdfjs-dist in the tools folder (npm install pdfjs-dist@5 in ~/.local/share/homebase-garage-tools/pdfjs) and
// GARAGE_CHROMIUM from env.sh. Usage: node scripts/render-manual-pages.mjs [doc ...]
import { chromium } from '@playwright/test';
import { mkdirSync,readFileSync,writeFileSync,existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const root=new URL('..',import.meta.url).pathname;
const manuals=join(root,'public/guide/local-manuals');
const pdfjs=process.env.GARAGE_PDFJS??join(homedir(),'.local/share/homebase-garage-tools/pdfjs/node_modules/pdfjs-dist/build');
// Keep in step with src/content/manual-pages.ts.
const docs={
  'camry-om':{file:'OM06188U.pdf',offset:0,ranges:[[431,481],[555,565]]},
  'camry-guide':{file:'T-MMS-21CamryHV.pdf',offset:2,ranges:[[1,65]]},
  'crv-om':{file:'ATLA2121OM.pdf',offset:2,ranges:[[567,656]]},
  'crv-minder':{file:'2021_CR-V_Maintenance_Minder_System.pdf',offset:0,ranges:[[1,5]]},
};
const wanted=process.argv.slice(2).length?process.argv.slice(2):Object.keys(docs);
const browser=await chromium.launch({executablePath:process.env.GARAGE_CHROMIUM});
const page=await browser.newPage();
await page.route('http://render.local/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'});
  if(path.startsWith('/pdfjs/'))return route.fulfill({contentType:'text/javascript',body:readFileSync(join(pdfjs,path.slice(7)))});
  if(path.startsWith('/pdf/'))return route.fulfill({contentType:'application/pdf',body:readFileSync(join(manuals,decodeURIComponent(path.slice(5))))});
  return route.fulfill({status:404,body:''});
});
await page.goto('http://render.local/');
for(const key of wanted){
  const doc=docs[key];
  if(!doc)throw new Error('Unknown manual '+key);
  if(!existsSync(join(manuals,doc.file))){console.log('missing',doc.file);continue;}
  const out=join(manuals,'pages',key);
  mkdirSync(out,{recursive:true});
  const printed=doc.ranges.flatMap(([from,to])=>Array.from({length:to-from+1},(_,i)=>from+i));
  const text={};
  for(const number of printed){
    const result=await page.evaluate(async({file,index})=>{
      const lib=await import('http://render.local/pdfjs/pdf.min.mjs');
      lib.GlobalWorkerOptions.workerSrc='http://render.local/pdfjs/pdf.worker.min.mjs';
      window.__pdfs??={};
      window.__pdfs[file]??=await lib.getDocument({url:'http://render.local/pdf/'+encodeURIComponent(file)}).promise;
      const pdf=window.__pdfs[file];
      if(index<1||index>pdf.numPages)return null;
      const pdfPage=await pdf.getPage(index);
      const base=pdfPage.getViewport({scale:1});
      const viewport=pdfPage.getViewport({scale:1400/base.width});
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(viewport.width);canvas.height=Math.round(viewport.height);
      const context=canvas.getContext('2d');
      context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);
      await pdfPage.render({canvasContext:context,canvas,viewport}).promise;
      const content=await pdfPage.getTextContent();
      return {image:canvas.toDataURL('image/webp',.82),width:canvas.width,height:canvas.height,
        text:content.items.map(item=>item.str??'').join(' ').replace(/\s+/g,' ').trim()};
    },{file:doc.file,index:number+doc.offset});
    if(!result){console.log(key,'no pdf page for printed',number);continue;}
    writeFileSync(join(out,number+'.webp'),Buffer.from(result.image.split(',')[1],'base64'));
    text[number]=result.text;
  }
  writeFileSync(join(out,'text.json'),JSON.stringify(text));
  console.log(key,Object.keys(text).length,'pages');
}
await browser.close();
