import type {Entry, Procedure, TaskSnapshot, VehicleId} from './model';
import type {Equipment} from './rotation';

const phases = [
  ['Cold vehicle / on the ground','tires','cool-inspect','fluids','belt','air-check'],
  ['Cabin and engine bay','floor','wipers','lights','hv-clean','hv-inspect','cabin-filter','engine-filter','plugs','valves','battery','battery-replace'],
  ['Oil service / verify access','oil','oil-filter'],
  ['Wheel and underbody access','brake-visual','brakes','hoses','cv','steering','ball','suspension','underbody','exhaust','fuel','fuel-toyota','awd-check','trans-leak','diff','transaxle','cvt','brake-fluid','pads-replace','chassis'],
  ['Refit and check on the ground','rotate'],
  ['Final checks and dashboard','idle-check','reset'],
];
export function phase(p:Procedure){return phases.find(([, ...ids])=>ids.includes(p.id))?.[0]??p.category;}
const dependencies:Record<string,string[]>={
  'oil-filter':['tires','cool-inspect','fluids','belt'],oil:['tires','cool-inspect','fluids','belt'],
  rotate:['tires','brakes','brake-visual','hoses','cv','suspension','steering','ball','pads-replace'],
  'brake-fluid':['hoses'],transaxle:['trans-leak'],diff:['awd-check'],
};
export function physicalOrder<T extends TaskSnapshot>(tasks:T[]){
  const rank=(p:Procedure)=>{const n=phases.findIndex(([label])=>label===phase(p));return n<0?2:n;};
  const pending=[...tasks].sort((a,b)=>rank(a.procedure)-rank(b.procedure));
  const ordered:T[]=[];
  while(pending.length){
    const index=pending.findIndex(({procedure:p})=>!pending.some(({procedure:q})=>q.id!==p.id&&(p.id==='reset'||dependencies[p.id]?.includes(q.id))));
    if(index<0)throw new Error('Circular procedure dependency.');
    ordered.push(pending.splice(index,1)[0]);
  }
  return ordered;
}
export type Material={title:string;unit:string;quantity:number;tool:boolean;fit:string;available:number;needed:number};
export function preparation(vid:VehicleId,tasks:TaskSnapshot[],entries:Entry[],kit:Equipment=[]):Material[]{
  const materials=new Map<string,Material>();
  function add(title:string,unit:string,quantity:number,tool=false,fit=''){
    const key=[title.toLowerCase(),unit,tool].join('|');
    const prior=materials.get(key);
    const qty=tool?Math.max(prior?.quantity??0,quantity):(prior?.quantity??0)+quantity;
    const shared=tool?kit.find(i=>i.name.toLowerCase()===title.toLowerCase())?.quantity??0:0;
    const available=shared+entries.filter(e=>e.kind==='inventory'&&e.vehicleId===vid&&e.title.toLowerCase()===title.toLowerCase()&&
      (tool?e.state==='Tool':e.unit.toLowerCase()===unit&&e.state!=='Tool')).reduce((n,e)=>n+(e.quantity??(tool?1:0)),0);
    materials.set(key,{title,unit,quantity:qty,tool,fit,available,needed:Math.max(0,Number((qty-available).toFixed(3)))});
  }
  for(const {procedure:p} of tasks){
    if(p.id==='rotate'&&p.skill==='Factory procedure needed')continue;
    p.tools.forEach(t=>{if(p.id!=='rotate'||t!=='Vehicle-specific lifting and support equipment')add(t,'each',1,true);});
    if(p.id==='rotate'){
      add('Floor jack','each',1,true);add('Jack stands','each',4,true);add('Wheel chocks','each',2,true);add('Wheel nut socket','each',1,true);
    }
    for(const s of p.supplies){
      if(s.includes('oil filter and drain plug washer')){add('Engine oil filter','each',1,false,'Confirm installed filter and VIN');add('Drain plug washer','each',1,false,'Confirm VIN');}
      else if(s.includes('engine oil'))add(s,'qt',vid==='camry'?4.8:p.id==='oil'?3.4:3.7);
      else if(s==='Honda HCF-2')add(s,'qt',4.5);
      else if(s==='Honda DPSF-II')add(s,'qt',1.32);
      else if(s.includes('spark plugs'))add(s,'each',4,false,'Confirm exact plug by VIN');
      else if(/Coolant|ATF WS|Brake Fluid|DOT 3/i.test(s))add(s,'verify volume',1,false,'Confirm service quantity before purchase');
      else add(s,'each',1,false,/matched/i.test(s)?'Check installed part and VIN':'');
    }
  }
  return [...materials.values()];
}
