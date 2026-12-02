import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import sharp from 'sharp';
import { conditions, photoMoments, profiles, type Session, type Vehicle, type Photo } from '../domain/model';

import {positionLabel,workStatus} from '../domain/labels';
import { reportRows } from './report-rows';
import {tireStep} from '../domain/tire-inspection';
import {corners as origins,cornerNames,pattern} from '../domain/rotation';

const inks={black:rgb(.08,.15,.19),muted:rgb(.31,.37,.40),line:rgb(.83,.87,.87),dark:rgb(.06,.19,.18),mint:rgb(.75,.95,.84)};
const colors={green:rgb(.05,.38,.23),yellow:rgb(.48,.26,.02),red:rgb(.62,.12,.21),gray:inks.muted,na:inks.muted};
function printable(value:string){
  return Array.from(value.replace(/\t/g,' ')).map(char=>/^[\x20-\x7e\xA0-\xFF\n–—’“”°]$/.test(char)?char:'?').join('');
}
function wrap(text:string,font:PDFFont,size:number,width:number){
  return printable(text).split('\n').flatMap(raw=>{
    let line='';
    const lines:string[]=[];
    for(const word of raw.split(/ +/)){
      if(font.widthOfTextAtSize(line+' '+word,size)>width && line){lines.push(line);line='';}
      for(const char of word){
        if(font.widthOfTextAtSize(line+char,size)>width){lines.push(line);line='';}
        line+=char;
      }
      if(line)line+=' ';
    }
    return [...lines,line.trimEnd()];
  });
}
type Report = {id:string; revision:number;session:Session;vehicle:Vehicle;photos:Photo[];costs:boolean;detailed:boolean;sample?:boolean; image?:(id:string)=>Promise<Buffer>};
export async function renderReport(input:Report){
  const {session,vehicle}=input;
  const rows=reportRows(session);
  const pdf=await PDFDocument.create();
  pdf.setTitle('Homebase Garage vehicle inspection');
  pdf.setAuthor('Homebase Garage');
  pdf.registerFontkit(fontkit);
  const fontDir=join(process.cwd(),'public','fonts');
  const [regular,bold]=await Promise.all([
    readFile(join(fontDir,'DejaVuSans.ttf')).then(bytes=>pdf.embedFont(bytes,{subset:true})),
    readFile(join(fontDir,'DejaVuSans-Bold.ttf')).then(bytes=>pdf.embedFont(bytes,{subset:true})),
  ]);
  let page:PDFPage;
  let y=0;
  const label=(text:string,x:number,at:number,size=10,font=regular,color=inks.black)=>page.drawText(printable(text),{x,y:at,size,font,color});
  const rect=(x:number,at:number,width:number,height:number,color=inks.line)=>page.drawRectangle({x,y:at,width,height,color});
  const start=()=>{
    page=pdf.addPage([612,792]);
    rect(0,725,612,67,inks.dark);
    label('HOMEBASE GARAGE',40,759,13,bold,inks.mint);
    label(input.sample?'SAMPLE REPORT':'SERVICE RECORD',40,741,8,bold,rgb(1,1,1));
    label(`Revision ${input.revision}`,492,749,9,bold,rgb(1,1,1));
    y=699;
  };
  const ensure=(height:number)=>{if(y-height<55)start();};
  const lineGap=input.detailed?5:3;
  const para=(text:string,size=10,font=regular,color=inks.black,indent=0)=>{
    for(const line of wrap(text,font,size,532-indent)){
      ensure(size+lineGap);label(line,40+indent,y,size,font,color);y-=size+lineGap;
    }
  };
  const heading=(text:string)=>{ensure(46);y-=input.detailed?12:9;para(text,14,bold);rect(40,y+3,532,1);y-=input.detailed?10:8;};
  start();
  para(rows.length?'Multipoint inspection':'Service summary',22,bold);
  para(profiles[vehicle.id].name,15,bold);
  if(vehicle.vin)para(`VIN ${vehicle.vin}`);
  para(`${session.work.date}    |    ${session.work.odometer===null?'Odometer not recorded':session.work.odometer.toLocaleString('en-US')+' mi'}    |    ${session.work.performedBy}${session.work.code?'    |    Code '+session.work.code:''}`,11,regular,inks.muted);
  if(session.work.wheelReport)para('Shop report '+session.work.wheelReport,9);
  if(session.work.tireMove){
    heading('Documented tire positions');
    for(const [from,to] of Object.entries(session.work.tireMove.destinations))
      para(`${positionLabel(from)} to ${positionLabel(to)}`,9);
    para(session.work.tireMove.reference,9,regular,inks.muted);
  }
  if(session.status==='draft')para('In progress',10,bold,inks.muted);
  if(rows.length){
    y-=10;
    for(const [i,status] of (['green','yellow','red','gray','na'] as const).entries()){
      const x=40+i*108;
      rect(x,y-44,99,44,rgb(.93,.96,.95));
      label(String(rows.filter(row=>row.result.status===status).length),x+9,y-20,17,bold,colors[status]);
      label(conditions[status].label.toUpperCase(),x+9,y-34,7,bold,inks.black);
    }
    y-=51;
  }else para('No inspection items in this service.',9,regular,inks.muted);
  const rotation=session.work.rotation;
  if(rotation){
    const route=pattern(session.vehicleId,rotation.plan.setup);
    heading('Tire rotation');
    for(const c of origins){
      const observation=rotation.observations?.[c];
      para(`${cornerNames[c]} to ${route?cornerNames[route[c]]:'unverified'}: ${['pending','removed','moved','installed','torque confirmed'][rotation.stages[c]]}`,10,bold);
      if(observation)para([observation.psi!==null?`${observation.psi} psi`:'',observation.tread!==null?`${observation.tread}/32 in`:'',observation.note].filter(Boolean).join(', '),9);
    }
    para(`Factory wheel torque ${session.vehicleId==='camry'?76:80} lb-ft. Legacy final-check flag ${rotation.tpms?'marked complete':'pending'}.`,9);
  }
  const priority=rows.filter(row=>row.result.status==='red'||row.result.status==='yellow').sort((a,b)=>a.result.status===b.result.status?0:a.result.status==='red'?-1:1);
  if(priority.length){heading('Findings to address');for(const row of priority){
    ensure(38);
    para(`${conditions[row.result.status].label.toUpperCase()}  /  ${[row.label,positionLabel(row.position)].filter(Boolean).join(' / ')}`,10,bold,colors[row.result.status]);
    if(row.readings.length)para(row.readings.join(', '),9,regular,inks.black,12);
    if(row.result.notes)para(row.result.notes,9,regular,inks.black,12);
    if(row.result.followUp)para(`Next: ${row.result.followUp}`,9,bold,inks.black,12);
  }}
  const corners=['Left front','Right front','Left rear','Right rear'];
  const wheelTire=(position:string)=>session.work.results['tires/'+tireStep+'/'+position]??session.work.results['tires/tire/'+position];
  const wheelBrakes=(position:string)=>session.work.results['brakes/pads/'+position];
  const wheelData=corners.some(position=>Object.keys(wheelTire(position)?.readings??{}).length || Object.keys(wheelBrakes(position)?.readings??{}).length);
  if(wheelData){
    ensure(150);heading('Wheel measurements');
    const columns=[40,157,278,351,460];
    const titles=['Position','Tread (1/32 in)','Cold psi','Pads (mm)','Rotor (mm)'];
    for(const [index,text] of titles.entries())label(text,columns[index],y,8,bold,inks.muted);
    y-=20;
    const value=(reading:number|undefined)=>reading===undefined?'—':String(reading);
    for(const position of corners){
      const tire=wheelTire(position)?.readings??{}, brake=wheelBrakes(position)?.readings??{};
      const cells=[position,[tire.inner,tire.center,tire.outer].map(value).join(' / '),value(tire.psi),[brake.inner,brake.outer].map(value).join(' / '),value(brake.rotor)];
      for(const [index,text] of cells.entries())label(text,columns[index],y,9,index===0?bold:regular);
      rect(40,y-6,532,.5);
      y-=18;
    }
    para('Tread: inner / center / outer. Pads: inboard / outboard. A dash means no reading.',8,regular,inks.muted);
  }
  const other=rows.filter(row=>!priority.includes(row));
  if(other.length){
    heading('Inspection results');
    const grouped=new Map<string,typeof rows>();
    for(const row of other){
      const independent=input.detailed||row.result.notes||row.result.followUp||row.otherReadings.length;
      const key=[row.category,row.label,row.result.status,independent?row.position:''].join('/');
      grouped.set(key,[...(grouped.get(key)??[]),row]);
    }
    for(const group of grouped.values()){
      const row=group[0];
      const places=group.map(item=>positionLabel(item.position)).filter(Boolean);
      let location=places.join(' / ');
      if(places.length===4&&corners.every(c=>places.includes(c))){
        location='All four wheels';
      }else if(places.length>=3){
        const others=rows.filter(item=>item.category===row.category&&item.label===row.label&&!group.includes(item));
        if(others.length===1&&others[0].position!=='Vehicle'){
          location='All except '+positionLabel(others[0].position).toLowerCase();
        }
      }
      const observations=wheelData?row.otherReadings:row.readings;
      ensure(32);
      para([conditions[row.result.status].label,row.label,location].filter(Boolean).join('  /  '),9,bold,colors[row.result.status]);
      if(observations.length)para(observations.join(', '),9,regular,inks.black,12);
      if(row.result.notes)para(row.result.notes,9,regular,inks.black,12);
      if(row.result.followUp)para(`Next: ${row.result.followUp}`,9,bold,inks.black,12);
    }
  }
  const service=session.tasks.filter(({procedure})=>procedure.action!=='inspect'||session.work.taskStates[procedure.id]==='deferred');
  if(service.length||session.work.notes||input.costs){
    heading('Service details');
    for(const {procedure} of service){
      const state=session.work.taskStates[procedure.id]??'pending';
      para(`${procedure.title}  /  ${workStatus[state]}`,9,bold);
      const reason=session.work.reasons[procedure.id];
      if(reason)para(reason,9,regular,inks.muted,12);
    }
    if(session.work.notes)para(session.work.notes);
    if(input.costs)para(session.work.cents===null?'Cost not recorded':`Service cost: $${(session.work.cents/100).toFixed(2)}`,11,bold);
  }
  if(input.photos.length && input.image){
    heading('Inspection photos');
    for(const photo of input.photos){
      const data=await input.image(photo.id);
      const jpg=await sharp(data).resize({width:1100,height:760,fit:'inside',withoutEnlargement:true}).jpeg({quality:84}).toBuffer();
      const img=await pdf.embedJpg(jpg);
      const scale=Math.min(500/img.width,265/img.height);
      ensure(img.height*scale+42);
      para([positionLabel(photo.position),photo.evidence&&photoMoments[photo.evidence.moment],photo.date,photo.odometer===null?'Mileage unknown':photo.odometer+' mi'].filter(Boolean).join(' / '),10,bold);
      page!.drawImage(img,{x:40,y:y-img.height*scale,width:img.width*scale,height:img.height*scale});
      y-=img.height*scale+17;
      const task=session.tasks.find(({procedure})=>procedure.id===photo.task)?.procedure.title;
      if(task)para(task,9,regular,inks.muted);
      if(photo.notes)para(photo.notes,9);
    }
  }
  const pages=pdf.getPages();
  for(const [i,item] of pages.entries()){
    page=item;
    rect(40,41,532,1);
    label(`Report ${(input.sample?input.id:input.id.slice(0,8)).toUpperCase()}`,40,25,8,regular,inks.muted);
    label(`${i+1} / ${pages.length}`,542,25,8,bold,inks.muted);
  }
  return pdf.save();
}
