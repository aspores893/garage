import {usedLine} from '../domain/stock';
import {serviceNotes} from '../domain/job-decisions';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import sharp from 'sharp';
import { conditions, photoMoments, profiles, type Photo, type Procedure, type Session, type Vehicle } from '../domain/model';
import {padNewThickness,padWearBands,padWearLimit,wheelPart} from '../domain/wheel-area';

import {positionLabel} from '../domain/labels';
import { inspectionItemName, visitSummary, type VisitTone } from './report-rows';
import {taskMode} from '../domain/execution';

/** Who did the work: the named shop; for a mixed DIY + shop visit, each task's shop ("DIY + Example Shop"). */
export function performerLabel({tasks,work}:Pick<Session,'tasks'|'work'>){
  if(work.provider)return work.provider;
  const shops=[...new Set(tasks.map(task=>work.taskProviders[task.procedure.id]).filter(Boolean))];
  if(!shops.length)return work.performedBy;
  const evidence=(id:string)=>work.taskEvidence[id];
  const own=tasks.some(task=>{
    const id=task.procedure.id;
    return !work.taskProviders[id]&&taskMode(task)!=='professional'&&evidence(id)!=='shop-document'&&evidence(id)!=='import';
  });
  return (own?'DIY + ':'')+shops.join(', ');
}


type Color=ReturnType<typeof rgb>;
const inks={black:rgb(.10,.13,.16),muted:rgb(.38,.42,.46),faint:rgb(.74,.77,.79),line:rgb(.86,.88,.89),panel:rgb(.96,.97,.97),
  accent:rgb(.06,.33,.27),white:rgb(1,1,1)};
type Tone=VisitTone;
/** Like the dealer forms: every status has its own icon shape and word as well as a colour, so a grayscale print still reads. */
const tones:Record<Tone,{ink:Color;text:Color;label:string}>={
  green:{ink:rgb(.09,.55,.31),text:rgb(.05,.42,.22),label:conditions.green.label},
  yellow:{ink:rgb(.93,.66,.05),text:rgb(.55,.34,0),label:conditions.yellow.label},
  red:{ink:rgb(.82,.16,.18),text:rgb(.70,.10,.13),label:conditions.red.label},
  gray:{ink:rgb(.45,.49,.52),text:rgb(.38,.42,.46),label:conditions.gray.label},
};
const order:Tone[]=['green','yellow','red','gray'];
function printable(value:string){
  return Array.from(value.replace(/\t/g,' ')).map(char=>/^[\x20-\x7e\xA0-\xFF\n–—’“”°→]$/.test(char)?char:'?').join('');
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
const longDate=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const miles=(value:number|null)=>value===null?'Mileage not recorded':value.toLocaleString('en-US')+' mi';
const lower=(text:string)=>text&&text[0].toLowerCase()+text.slice(1);
const upper=(text:string)=>text&&text[0].toUpperCase()+text.slice(1);
const areas=['Tires','Brakes','Under hood','Under vehicle','Interior and exterior'] as const;
type Area=typeof areas[number];
function areaOf(procedure:Procedure):Area{
  if(procedure.id==='tires')return 'Tires';
  if(['brakes','brake-visual','hoses'].includes(procedure.id))return 'Brakes';
  return procedure.category==='Under hood'?'Under hood':procedure.category==='Underbody'?'Under vehicle':procedure.category==='Wheels'?'Tires':'Interior and exterior';
}

type Report = {id:string; revision:number;session:Session;vehicle:Vehicle;photos:Photo[];costs:boolean;detailed:boolean;sample?:boolean; image?:(id:string)=>Promise<Buffer>};
/**
 * The job's PDF, laid out like a dealership repair order and multi-point inspection (owner's own dealer copies,
 * 2026-12-07): work performed as lettered lines, then the inspection grouped by area with a status icon row per item,
 * per-corner tire and brake values, inspection notes and deferred work. It lists only what this job covered, one row per
 * main task or corner; individual checks inside a task are not listed. Unobserved work is never shown as acceptable.
 */
export async function renderReport(input:Report){
  const {session,vehicle}=input;
  const work=session.work;
  const vid=vehicle.id;
  const pdf=await PDFDocument.create();
  const name=profiles[vid].name;
  pdf.setTitle(`${name} service record, ${longDate(work.date)}`);
  pdf.setAuthor('Homebase Garage');
  pdf.registerFontkit(fontkit);
  const fontDir=join(process.cwd(),'public','fonts');
  const [regular,bold]=await Promise.all([
    readFile(join(fontDir,'DejaVuSans.ttf')).then(bytes=>pdf.embedFont(bytes,{subset:true})),
    readFile(join(fontDir,'DejaVuSans-Bold.ttf')).then(bytes=>pdf.embedFont(bytes,{subset:true})),
  ]);
  const left=40,right=572,width=right-left,bottom=64,top=752;
  let page!:PDFPage;
  let y=0;
  const text=(value:string,x:number,at:number,size=9,font=regular,color=inks.black)=>page.drawText(printable(value),{x,y:at,size,font,color});
  const measure=(value:string,size=9,font=regular)=>font.widthOfTextAtSize(printable(value),size);
  const textRight=(value:string,x:number,at:number,size=9,font=regular,color=inks.black)=>text(value,x-measure(value,size,font),at,size,font,color);
  const rect=(x:number,at:number,w:number,h:number,color=inks.line)=>page.drawRectangle({x,y:at,width:w,height:h,color});
  const newPage=()=>{page=pdf.addPage([612,792]);y=top;};
  const ensure=(height:number)=>{if(y-height<bottom)newPage();};

  /** Status icons drawn as shapes: filled when chosen, a light outline otherwise. (x, at) is the icon's lower left. */
  const icon=(tone:Tone,x:number,at:number,chosen:boolean,size=10)=>{
    const ink=chosen?tones[tone].ink:inks.faint;
    const s=size/10, top=at+size;
    const mark={x,y:top,scale:s};
    if(tone==='green'){
      const box='M2,0 H8 Q10,0 10,2 V8 Q10,10 8,10 H2 Q0,10 0,8 V2 Q0,0 2,0 Z';
      page.drawSvgPath(box,{...mark,...chosen?{color:ink}:{borderColor:ink,borderWidth:.8}});
      page.drawSvgPath('M2.6,5.3 L4.4,7.1 L7.6,3.2',{...mark,borderColor:chosen?inks.white:ink,borderWidth:1.3*s});
    }else if(tone==='yellow'){
      page.drawSvgPath('M5,0.3 L10,9.6 L0,9.6 Z',{...mark,...chosen?{color:ink}:{borderColor:ink,borderWidth:.8}});
      page.drawSvgPath('M5,3.4 L5,6.4',{...mark,borderColor:chosen?inks.white:ink,borderWidth:1.3*s});
      page.drawCircle({x:x+5*s,y:top-8*s,size:.7*s,color:chosen?inks.white:ink});
    }else if(tone==='red'){
      page.drawCircle({x:x+5*s,y:top-5*s,size:5*s,...chosen?{color:ink}:{borderColor:ink,borderWidth:.8}});
      page.drawSvgPath('M3.2,3.2 L6.8,6.8 M6.8,3.2 L3.2,6.8',{...mark,borderColor:chosen?inks.white:ink,borderWidth:1.2*s});
    }else{
      page.drawCircle({x:x+5*s,y:top-5*s,size:5*s,...chosen?{color:ink}:{borderColor:ink,borderWidth:.8}});
      page.drawSvgPath('M2.8,5 L7.2,5',{...mark,borderColor:chosen?inks.white:ink,borderWidth:1.3*s});
    }
  };
  const iconRow=(tone:Tone|null,x:number,at:number)=>order.forEach((each,i)=>icon(each,x+i*14,at,each===tone));
  const iconRowWidth=4*14-4;

  // ---- Header: like a repair order's top block. The vehicle, the date and the mileage lead.
  const reportNo=(input.sample?input.id:input.id.slice(0,8)).toUpperCase();
  newPage();
  rect(0,786,612,6,inks.accent);
  text(input.sample?'SAMPLE SERVICE RECORD':'SERVICE RECORD',left,752,8,bold,inks.accent);
  text(name,left,728,19,bold);
  text(profiles[vid].details,left,712,9.5,regular,inks.muted);
  textRight(longDate(work.date),right,728,15,bold);
  textRight(miles(work.odometer),right,712,11,bold,inks.muted);
  rect(left,698,width,.8,inks.black);
  const schedule=work.code?`Maintenance Minder ${work.code}`
    :session.tasks.find(task=>task.milestone)?.milestone?`Toyota schedule, ${session.tasks.find(task=>task.milestone)!.milestone!.toLocaleString('en-US')} mi`:'';
  const performer=performerLabel(session);
  const facts:[string,string][]=([['Service',schedule],['Performed by',performer],['VIN',vehicle.vin],['License plate',vehicle.plate??''],
    ['Shop report',work.wheelReport??'']] as [string,string][]).filter(([,value])=>value);
  let fx=left;
  for(const [label,value] of facts){
    text(label,fx,682,8.5,regular,inks.muted);
    text(value,fx,668,10,bold);
    fx+=Math.max(measure(value,10,bold),measure(label,8.5))+36;
  }
  y=640;

  const heading=(title:string,keep=40)=>{
    if(y<top)y-=10;
    ensure(keep+30);
    text(title,left,y,13,bold);
    y-=8;rect(left,y,width,.8,inks.black);y-=18;
  };
  const lineItem=(tone:Tone,title:string,details:{text:string;strong?:boolean}[])=>{
    const detail=details.flatMap(item=>wrap(item.text,item.strong?bold:regular,9.5,width-18).map(line=>({line,strong:item.strong})));
    ensure(18+detail.length*13);
    icon(tone,left,y-1,true);
    text(title,left+18,y,10.5,bold);
    y-=14;
    for(const {line,strong} of detail){text(line,left+18,y,9.5,strong?bold:regular,inks.black);y-=13;}
    y-=8;
  };

  const recap=visitSummary(session,input.photos);
  const corners=recap.corners;
  type CornerLine={label:string;value:string;tone?:Tone};
  type GridRow={label:string;tone:Tone|null;value?:string};
  const grid=new Map<Area,GridRow[]>();
  for(const check of recap.checks){
    const procedure=session.tasks.find(task=>task.procedure.id===check.taskId)!.procedure;
    const area=areaOf(procedure);
    grid.set(area,[...grid.get(area)??[],{label:check.title,tone:check.status==='na'?null:check.status,
      value:check.status==='na'?conditions.na.label:check.detail}]);
  }
  const gridBlocks=areas.flatMap(area=>grid.has(area)?[{area,rows:grid.get(area)!}]:[]);
  if(session.tasks.some(({procedure})=>procedure.action==='inspect')){
    heading('Multi-point inspection',70);
    // Counts double as the legend. Each count represents an inspection task.
    let cx=left;
    for(const tone of order){
      const count=recap.counts[tone];
      if(tone==='gray'&&!count)continue;
      icon(tone,cx,y-1,count>0);
      const label=`${tones[tone].label} ${count}`;
      text(label,cx+15,y,9.5,count?bold:regular,count?inks.black:inks.muted);
      cx+=15+measure(label,9.5,bold)+24;
    }
    y-=recap.notApplicable?16:22;
    if(recap.notApplicable){
      text(`${conditions.na.label} ${recap.notApplicable}`,left,y,9.5,bold,inks.muted);
      y-=22;
    }
    if(recap.findings.length){
      heading('Findings',36);
      for(const finding of recap.findings){
        lineItem(finding.tone,finding.title,[
          {text:tones[finding.tone].label,strong:true},
          ...[finding.note,finding.readings.join(', '),finding.next].filter(Boolean).map(value=>({text:value})),
        ]);
      }
    }

    /** The Toyota sheet's pad wedge: new thickness (thick, left) to 0 mm (thin, right) in solid bands, the factory minimum
     *  marked, and each wheel's thinner pad as a tick with its reading. */
    type Gauge={axle:'front'|'rear';full:number;limit:number|undefined;marks:{label:string;value:number}[]};
    const wedge=(g:Gauge,x:number,base:number,w:number)=>{
      const gx=x, gw=w-10, tall=16, thin=3;
      text(`${upper(g.axle)} pads`,x,base+tall+22,10,bold);
      const slices=80;
      for(let i=0;i<slices;i++){
        const t=i/slices, thickness=(1-t)*g.full;
        const band=thickness<=padWearBands.replace?tones.red.ink:thickness<=padWearBands.watch?tones.yellow.ink:tones.green.ink;
        rect(gx+t*gw,base,gw/slices+.3,tall-(tall-thin)*t,band);
      }
      const along=(value:number)=>gx+Math.min(1,Math.max(0,1-value/g.full))*gw;
      text(`${g.full} mm`,gx,base-13,9,regular,inks.black);
      textRight('0 mm',gx+gw,base-13,9,regular,inks.black);
      if(g.limit!==undefined){
        const lx=along(g.limit);
        page.drawLine({start:{x:lx,y:base-16},end:{x:lx,y:base+tall-(tall-thin)*((lx-gx)/gw)+3},thickness:1.2,color:inks.black,dashArray:[2.5,1.5]});
        textRight(`Minimum ${g.limit} mm`,lx+6,base-26,9,bold);
      }
      const groups=new Map<number,string[]>();
      for(const mark of g.marks)groups.set(mark.value,[...groups.get(mark.value)??[],mark.label]);
      for(const [value,labels] of groups){
        const mx=along(value);
        rect(mx-1,base-3,2,tall+7,inks.black);
        const label=labels.length>1?`${value} mm`:`${labels[0]} ${value}`;
        const lw=measure(label,9.5,bold);
        text(label,Math.max(gx,Math.min(mx-lw/2,gx+gw-lw)),base+tall+7,9.5,bold);
      }
    };

    const hasWheels=corners.length>0;
    const drawWheels=()=>{
      const panelW=200, carW=88, carH=176;
      const lines=(corner:typeof corners[number]):CornerLine[]=>[
        ...corner.tread!==null?[{label:'Tread',value:corner.tread}]:[],
        ...corner.pressure!==null?[{label:'Pressure',value:corner.pressure}]:[],
        ...corner.pad!==null?[{label:'Pad lining',value:corner.pad}]:[],
        ...corner.extra,
      ];
      const detailLines=(line:CornerLine)=>line.tone
        ?wrap(line.label,regular,9.5,panelW-32-measure(line.value,9,bold))
        :wrap(line.value,bold,9.5,panelW-82);
      const lineHeight=(line:CornerLine)=>Math.max(1,detailLines(line).length)*14;
      const panelH=Math.max(...corners.map(corner=>25+lines(corner).reduce((sum,line)=>sum+lineHeight(line),0)));
      const gauges:Gauge[]=(['front','rear'] as const).flatMap(axle=>{
        const marks=corners.filter(corner=>corner.position.endsWith(axle)).flatMap(corner=>corner.padValue!==null
          ?[{label:corner.position.startsWith('Left')?'Left':'Right',value:corner.padValue}]:[]);
        return marks.length?[{axle,full:padNewThickness[vid][axle].value,limit:padWearLimit(vid,axle==='front'?'Left front':'Left rear'),marks}]:[];
      });
      heading('Tires and brakes',Math.max(carH,panelH*2+20)+12);
      const cx0=left+width/2-carW/2, ctop=y-6;
      text('FRONT',left+width/2-measure('FRONT',8.5,bold)/2,ctop+4,8.5,bold,inks.muted);
      const k=carW/100;
      const car={x:cx0,y:ctop-6,scale:k};
      const wheelAt:Record<string,{x:number;y:number}>={};
      for(const [i,{position,tone}] of corners.entries()){
        const wx=cx0+(i%2?88:0)*k, wy=ctop-6-(i<2?34:138)*k;
        page.drawRectangle({x:wx,y:wy-34*k,width:12*k,height:34*k,color:tone==='gray'?inks.faint:tones[tone].ink});
        wheelAt[position]={x:i%2?wx+12*k:wx,y:wy-17*k};
      }
      page.drawSvgPath('M24,6 Q50,-3 76,6 Q90,12 91,36 L92,168 Q92,190 76,194 Q50,199 24,194 Q8,190 8,168 L9,36 Q10,12 24,6 Z',{...car,color:inks.white,borderColor:inks.black,borderWidth:1.1});
      page.drawSvgPath('M17,66 Q50,54 83,66 L77,94 Q50,87 23,94 Z',{...car,color:inks.panel,borderColor:inks.muted,borderWidth:.7});
      page.drawSvgPath('M24,98 L76,98 L76,148 L24,148 Z',{...car,borderColor:inks.faint,borderWidth:.7});
      page.drawSvgPath('M23,152 Q50,158 77,152 L80,172 Q50,180 20,172 Z',{...car,color:inks.panel,borderColor:inks.muted,borderWidth:.7});
      page.drawSvgPath('M9,70 L2,74 L3,80 L10,78 Z M91,70 L98,74 L97,80 L90,78 Z',{...car,color:inks.white,borderColor:inks.black,borderWidth:.8});
      let lowestPanel=ctop-carH;
      for(const [i,corner] of corners.entries()){
        const {position,tone,status}=corner;
        const rightSide=i%2===1;
        const px=rightSide?right-panelW:left;
        const anchor=wheelAt[position];
        const ptop=i<2?ctop:Math.min(anchor.y+panelH/2,ctop-panelH-12);
        rect(px,ptop-panelH,panelW,panelH,inks.panel);
        rect(rightSide?px+panelW-3:px,ptop-panelH,3,panelH,tone==='gray'?inks.faint:tones[tone].ink);
        page.drawLine({start:{x:rightSide?px:px+panelW,y:Math.min(anchor.y,ptop-10)},end:{x:anchor.x+(rightSide?3:-3),y:anchor.y},thickness:.6,color:inks.muted});
        const tx=px+12;
        text(position,tx,ptop-16,10.5,bold);
        icon(tone,px+panelW-26,ptop-17.5,true);
        textRight(conditions[status].label,px+panelW-32,ptop-16,9,bold,tones[tone].text);
        let at=ptop-32;
        for(const line of lines(corner)){
          if(line.tone){
            detailLines(line).forEach((part,i)=>text(part,tx,at-i*14,9.5,regular,inks.black));
            textRight(line.value,px+panelW-14,at,9,bold,tones[line.tone].text);
          }else{
            text(line.label,tx,at,9.5,regular,inks.muted);
            detailLines(line).forEach((part,i)=>
              text(part,tx+64,at-i*14,9.5,bold,line.value==='Not measured'?inks.muted:inks.black));
          }
          at-=lineHeight(line);
        }
        lowestPanel=Math.min(lowestPanel,ptop-panelH);
      }
      y=lowestPanel-16;
      if(gauges.length){
        const gw=(width-30)/2;
        y-=12;
        ensure(80);
        y-=34;
        gauges.forEach((g,i)=>wedge(g,left+i*(gw+30),y,gw));
        y-=44;
        // Band legend in normal type: the yellow and red cut points are common guidance; the dashed tick is the factory value.
        let lx=left;
        for(const [tone,label] of [['green',`Over ${padWearBands.watch} mm`],['yellow',`Over ${padWearBands.replace} mm, plan to replace`],['red',`${padWearBands.replace} mm or less, replace`]] as [Tone,string][]){
          rect(lx,y-1,14,8,tones[tone].ink);
          text(label,lx+19,y,9,regular,inks.black);
          lx+=19+measure(label,9)+18;
        }
        y-=22;
      }
      y-=4;
    };

    const colWidth=(width-24)/2;
    const labelLines=(row:GridRow)=>wrap(row.label,regular,9.5,colWidth-iconRowWidth-10);
    const valueLines=(row:GridRow)=>row.value?wrap(row.value,bold,9,colWidth):[];
    const rowHeight=(row:GridRow)=>(labelLines(row).length+valueLines(row).length)*12+8;
    const blockHeight=(rows:GridRow[])=>24+rows.reduce((sum,row)=>sum+rowHeight(row),0)+14;
    const drawBlock=(area:Area,rows:GridRow[],x:number,at:number)=>{
      rect(x,at-12,3,14,inks.accent);
      text(area,x+10,at-9,11,bold);
      let yy=at-30;
      for(const row of rows){
        const labels=labelLines(row);
        labels.forEach((line,i)=>text(line,x,yy-i*12,9.5));
        valueLines(row).forEach((line,i)=>text(line,x,yy-(labels.length+i)*12,9,bold,inks.black));
        iconRow(row.tone,x+colWidth-iconRowWidth,yy-1.5);
        const h=rowHeight(row);
        rect(x,yy-h+9,colWidth,.4,inks.line);
        yy-=h;
      }
    };
    // Masonry: each block goes in whichever column has more room; a new page when neither has.
    const drawGrid=()=>{
      if(!gridBlocks.length)return;
      if(hasWheels)y-=8;
      const colX=[left,left+colWidth+24];
      let cols=[y,y];
      for(const {area,rows} of gridBlocks){
        const h=blockHeight(rows);
        let c=cols[0]>=cols[1]?0:1;
        if(cols[c]-h<bottom)c=1-c;
        if(cols[c]-h<bottom){newPage();cols=[y,y];c=0;}
        drawBlock(area,rows,colX[c],cols[c]);
        cols[c]-=h;
      }
      y=Math.min(...cols)-4;
    };
    if(hasWheels)drawWheels();
    drawGrid();
  }

  if(recap.done.length){
    heading('Done');
    for(const item of recap.done)lineItem('green',item.title,item.details.map(text=>({text})));
  }

  if(recap.deferred.length){
    heading('Still due');
    for(const item of recap.deferred)
      lineItem('gray',item.title,[item.status,item.detail].filter(Boolean).map(text=>({text})));
  }

  if(recap.other.length){
    heading('Other observations');
    for(const item of recap.other)lineItem('gray',item.title,[item.note,item.next].filter(Boolean).map(text=>({text})));
  }

  if(session.work.stockUsed?.length){
    heading('Parts and fluids used',24);
    for(const item of session.work.stockUsed)lineItem('gray',usedLine(item),[]);
  }
  const notes=serviceNotes(session);
  if(notes.length){
    heading('Notes',24);
    for(const note of notes)for(const line of wrap(note,regular,9.5,width)){ensure(15);text(line,left,y,9.5);y-=14;}
  }

  // ---- Photos: a three-column grid, each captioned with what it shows and where.
  if(input.photos.length&&input.image){
    heading('Photos',260);
    const gap=12, w=(width-2*gap)/3, h=w*.75;
    const captionOf=(photo:Photo)=>{
      const owner=session.tasks.find(({procedure})=>procedure.id===photo.task)?.procedure;
      const step=owner?.steps.find(item=>item.id===photo.step);
      const part=step&&wheelPart(step.id)?upper(step.label.replace(/^Flexible /,'')):undefined;
      const task=!owner?'Service photo':(owner.id==='tires'?'Tire':part??(owner.action==='inspect'?inspectionItemName(owner):owner.title));
      return [...photo.notes?wrap(photo.notes,regular,9,w).map(line=>({line,size:9,color:inks.black})):[],
        ...wrap([task,positionLabel(photo.position)&&lower(positionLabel(photo.position))].filter(Boolean).join(', ')+(photo.evidence&&photo.evidence.moment!=='finding'?` (${lower(photoMoments[photo.evidence.moment])})`:''),regular,8.5,w).map(line=>({line,size:8.5,color:inks.muted}))];
    };
    for(let i=0;i<input.photos.length;i+=3){
      const row=input.photos.slice(i,i+3);
      const captions=row.map(captionOf);
      const height=h+12+Math.max(...captions.map(lines=>lines.length))*12;
      ensure(height);
      for(const [col,photo] of row.entries()){
        const x0=left+col*(w+gap);
        const jpg=await sharp(await input.image(photo.id)).resize({width:900,height:675,fit:'inside',withoutEnlargement:true}).jpeg({quality:82}).toBuffer();
        const img=await pdf.embedJpg(jpg);
        const scale=Math.min(w/img.width,h/img.height);
        rect(x0,y-h,w,h,inks.panel);
        page.drawImage(img,{x:x0+(w-img.width*scale)/2,y:y-h+(h-img.height*scale)/2,width:img.width*scale,height:img.height*scale});
        captions[col].forEach(({line,size,color},j)=>text(line,x0,y-h-13-j*12,size,regular,color));
      }
      y-=height+10;
    }
  }

  // ---- Footer on every page.
  const pages=pdf.getPages();
  for(const [i,item] of pages.entries()){
    page=item;
    rect(left,46,width,.5,inks.line);
    text(`${name}    ${miles(work.odometer)}    ${longDate(work.date)}`,left,32,7.5,regular,inks.muted);
    textRight(`Record ${reportNo}    Page ${i+1} of ${pages.length}`,right,32,7.5,regular,inks.muted);
  }
  return pdf.save();
}
