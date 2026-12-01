import { catalog } from '../content/catalog';
import { type Flag, type Session, type Vehicle, type TaskSnapshot } from './model';

import { physicalOrder } from './preparation';

const bInspections = ['brakes','steering','suspension','cv','hoses','fluids','exhaust','fuel'];
export const hondaCodes:Record<string,string[]> = {
  A:['oil'], B:['oil-filter',...bInspections], '1':['rotate'],
  '2':['engine-filter','cabin-filter','belt'], '3':['cvt'], '4':['plugs','valves'],
  '5':['engine-coolant'], '6':['diff'], '7':['brake-fluid'],
};
export function parseMinder(raw:string) {
  const items = [...raw.toUpperCase().replace(/\s/g,'')];
  if (!items.length || items.some(item=>!hondaCodes[item]) || (items.includes('A') && items.includes('B'))) {
    throw new Error('Enter a U.S. Maintenance Minder code such as B1, B123, B167, or the displayed item number.');
  }
  return [...new Set(items)].sort((a,b)=>'AB1234567'.indexOf(a)-'AB1234567'.indexOf(b));
}
export function completed(task:string, row:Session) {
  return row.status==='finished' && (row.work.taskStates[task]==='done' || (task==='oil' && row.work.taskStates['oil-filter']==='done'));
}
export function resettable(code:string, states:Session['work']['taskStates']){
  return code.trim() ? parseMinder(code).filter(item=>hondaCodes[item].every(task=>states[task]==='done' || (task==='oil' && states['oil-filter']==='done'))) : [];
}
export function addMonths(date:string, months:number) {
  const [year,month,day]=date.split('-').map(Number);
  const last=new Date(Date.UTC(year,month-1+months+1,0)).getUTCDate();
  return new Date(Date.UTC(year,month-1+months,Math.min(day,last))).toISOString().slice(0,10);
}
const base = ['floor','fluids','wipers','rotate','brake-visual','hv-inspect','reset'];
const expanded = ['ball','hoses','cv','cool-inspect','exhaust','steering'];
const thirty = ['engine-filter','brakes','trans-leak','fuel','fuel-toyota'];
const severeOil:Flag[]=['dust','heavy','cold','idle','otherOil'];
const scanPages=[40,40,41,42,42,43,44,44,45,46,46,47,48,48,49,50,50,51,52,52,53,54,54,55];
export function toyotaMilestone(miles:number, flags:Flag[]) {
  if (miles<=0 || miles%5000) throw new Error('Choose a 5,000-mile milestone.');
  const page=scanPages[miles/5000-1];
  const list = new Set(base);
  if (miles%10000===0 || flags.some(flag=>severeOil.includes(flag))) list.add('oil-filter');
  if (miles%10000===0) list.add('cabin-filter');
  if (miles%20000===0) {list.delete('hv-inspect');list.add('hv-clean');}
  if (miles%15000===0) expanded.forEach(item=>list.add(item));
  if (miles%30000===0) {
    thirty.forEach(item=>list.add(item));
    list.delete('brake-visual');
  }
  if (flags.includes('dust')) {
    for(const item of ['ball','cv','steering','air-check']) list.add(item);
    if(list.has('engine-filter')) list.delete('air-check');
  }
  if (flags.includes('dust') || flags.includes('heavy')) list.add('chassis');
  if (flags.includes('heavy') && miles%60000===0) list.add('transaxle');
  if (flags.includes('islands')) list.add('additive');
  if ([100000,120000].includes(miles)) list.add(miles===100000?'engine-coolant':'plugs');
  if(miles===150000) list.add('inverter');
  return {page:page ?? null, miles, months:(miles/5000)*6,tasks:[...list]};
}
export const scheduledToyotaPages = scanPages.map((page,i)=>({page,miles:(i+1)*5000,url:`https://www.carmanualsonline.info/img/14/42477/w960_42477-${page+1}.png`}));
type PlanRow=TaskSnapshot & {status:'Due'|'Overdue'|'Upcoming'|'History needed'|'Observed'|'Planned'; date:string|null};
function makeRow(id:Vehicle['id'],key:string,reason:string,status:PlanRow['status'],milestone:number|null=null,date:string|null=null):PlanRow{
  return {procedure:catalog[id][key],reason,status,milestone,date};
}
export function arrange<T extends TaskSnapshot>(rows:T[]):T[]{
  const unique=new Map(rows.map(item=>[item.procedure.id,item]));
  if(unique.has('oil-filter')) unique.delete('oil');
  if(unique.has('brakes')) unique.delete('brake-visual');
  if(unique.has('hv-clean')) unique.delete('hv-inspect');
  return physicalOrder([...unique.values()]);
}
function state(threshold:number|null,date:string|null,v:Vehicle,asOf:string){
  if((threshold!==null && v.odometer!==null && v.odometer>threshold)||(date&&asOf>date))return 'Overdue';
  if((threshold!==null && v.odometer===threshold)||date===asOf)return 'Due';
  return 'Upcoming';
}
export function planToyota(v:Vehicle,history:Session[],asOf:string){
  const list:PlanRow[]=[];
  const past=new Map<string,PlanRow>();
  let firstNext=false;
  for(let miles=5000;miles<=Math.max(155000,(v.odometer??0)+50000);miles+=5000) {
    const row=toyotaMilestone(miles,v.flags);
    const date=v.inService?addMonths(v.inService,row.months):null;
    const status=state(miles,date,v,asOf);
    const reason=`${miles.toLocaleString('en-US')} mi / ${row.months} months / ${row.page?'Toyota guide p. '+row.page:'projected continuation of recurring Toyota schedule'}`;
    for (const key of row.tasks) {
      if (['engine-coolant','inverter'].includes(key)) continue;
      const matching=history.filter(entry=>entry.work.date<=asOf).filter(entry=> completed(key,entry) || (key==='brake-visual' && completed('brakes',entry)) || (key==='hv-inspect' && completed('hv-clean',entry)));
      const covered=matching.some(entry=>{
        const selected=entry.tasks.find(task=>task.procedure.id===key)?.milestone;
        return selected===miles || (selected==null && ((entry.work.odometer!==null && entry.work.odometer>=miles && entry.work.odometer<miles+5000) || (!!date && entry.work.date>=date && entry.work.date<addMonths(date,6))));
      });
      if(covered){past.delete(key);continue;}
      if(status==='Upcoming'){
        if(!firstNext && (v.odometer!==null || v.inService))list.push(makeRow('camry',key,reason,status,miles,date));
      } else past.set(key,makeRow('camry',key,reason,matching.length ? status : 'History needed',miles,date));
    }
    if(status==='Upcoming'){firstNext=true;break;}
  }
  for(const [key,initial,interval] of [['engine-coolant',100000,120],['inverter',150000,180]] as const) {
    const last=history.filter(row=>row.work.date<=asOf && completed(key,row)).sort((a,b)=>b.work.date.localeCompare(a.work.date))[0];
    const miles=last ? (last.work.odometer===null?null:last.work.odometer+50000) : initial;
    const date=last ? addMonths(last.work.date,60) : v.inService?addMonths(v.inService,interval):null;
    const status=state(miles,date,v,asOf);
    list.push(makeRow('camry',key,last?'50,000 mi / 60 months since recorded replacement / Toyota guide pp. 52–53':`Initial ${initial.toLocaleString('en-US')} mi / ${interval} months / Toyota guide pp. 52–53`,status==='Upcoming'||last?status:'History needed',last?null:initial,date));
  }
  const combined = new Map(list.map(row=>[row.procedure.id,row]));
  for(const [id,row] of past) combined.set(id,row);
  return [...combined.values()].sort((a,b)=>Number(a.status==='Upcoming')-Number(b.status==='Upcoming'));
}
export function planHonda(v:Vehicle,history:Session[],asOf:string,raw=''){
  const rows:PlanRow[]=[];
  const flags=v.flags;
  const due:[string,number|null,number|null,string][]=[['oil',12,null,'Annual oil exception after the dashboard reset'],['brake-fluid',36,null,'Brake fluid exception after item 7 reset']];
  if (flags.includes('dust'))due.push(['engine-filter',null,15000,'Dusty driving exception']);
  if (flags.includes('soot'))due.push(['cabin-filter',null,15000,'High-soot urban driving exception']);
  if (flags.includes('mountain'))due.push(['cvt',null,25000,'Low-speed mountain driving or regular towing exception']);
  due.push(['idle-check',null,160000,'Idle speed inspection']);
  for(const [key,months,miles,reason] of due){
    const group=key==='oil'?['A','B']:key==='brake-fluid'?['7']:[];
    const events=history.filter(entry=>entry.work.date<=asOf).filter(entry=>months ? entry.status==='finished' && entry.work.resets.some(reset=>group.includes(reset)):completed(key,entry)).sort((a,b)=>b.work.date.localeCompare(a.work.date));
    const last=events[0];
    const date=months && (last || v.inService)? addMonths(last?.work.date ?? v.inService!,months):null;
    const threshold=miles===null?null:(last?.work.odometer??0)+miles;
    const status=state(threshold,date,v,asOf);
    rows.push(makeRow('crv',key,reason+' / Honda Owner’s Manual p. 572',(!last && (months!==null || status!=='Upcoming'))?'History needed':status,null,date));
  }
  if(raw.trim()){
    for(const code of parseMinder(raw)) for(const key of hondaCodes[code])rows.push(makeRow('crv',key,`Observed Honda code ${code} / Owner’s Manual p. 572`,'Observed'));
  }
  return arrange(rows);
}
