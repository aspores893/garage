import { catalog } from '../src/content/catalog';
import { emptyResult,resultKey,session,vehicle,work,type Result } from '../src/domain/model';

/** Synthetic CR-V service for report rendering and tests. Labeled SAMPLE on every page; never stored as history. */
export function sample(){
  const car=vehicle.parse({id:'crv',odometer:60250,asOf:'2026-11-28',vin:'',trim:'',inService:null,flags:[]});
  const results:Record<string,Result>={};
  const ok=(readings:Result['readings']={},more:Partial<Result>={}):Result=>({...emptyResult(),done:true,status:'green',readings,...more});
  const tread:Record<string,[number,number,number,number,number]>={'Left front':[6,6,5,33,35],'Right front':[5,5,4,32,35],'Left rear':[7,7,7,35,35],'Right rear':[7,7,6,34,35]};
  for (const [i,position] of ['Left front','Right front','Left rear','Right rear'].entries()) {
    const [inner,center,outer,psi,after]=tread[position];
    results[resultKey('tires','grounded-tire',position)]=ok({inner,center,outer,psi,after},i===1?{status:'yellow',notes:'Outer shoulder wearing faster than inner.',followUp:'Recheck at next rotation.'}:{});
    results[resultKey('brakes','area-pads',position)]=ok({inner:i<2?7:5,outer:i<2?7:6});
    results[resultKey('brakes','area-rotor',position)]=ok();
    results[resultKey('brakes','area-caliper',position)]=ok();
    results[resultKey('cv','area-cv-outer',position)]=i===0?ok({},{status:'yellow',notes:'Fine surface cracks on the fold. No grease leak.',followUp:'Recheck at next service.'}):ok();
    results[resultKey('cv','area-cv-inner',position)]=ok();
    results[resultKey('hoses','area-hose',position)]=i===3?ok({},{status:'red',notes:'Abrasion near the bracket.',followUp:'Replace before driving far.'}):ok();
  }
  results[resultKey('hoses','area-line','Vehicle')]=ok();
  results[resultKey('battery','inspect','Vehicle')]=ok();
  results[resultKey('battery','label-test','Vehicle')]=ok({volts:12.6,cca:475});
  for(const step of catalog.crv.fluids.steps)results[resultKey('fluids',step.id,'Vehicle')]=ok();
  results[resultKey('wipers','wet-test','Vehicle')]=ok({},{status:'yellow',notes:'Driver blade streaks across the upper glass.'});
  for(const step of catalog.crv['oil-filter'].steps)results[resultKey('oil-filter',step.id,'Vehicle')]=ok();
  for(const step of catalog.crv.rotate.steps)results[resultKey('rotate',step.id,'Vehicle')]=ok();
  const input=work.parse({date:'2026-11-28',odometer:60250,performedBy:'DIY',code:'B1',notes:'',cents:null,results,
    inspectionSet:{setId:'0b0e7a4e-8a52-4c3f-9a51-1f2d3c4b5a69',previous:null,tires:{LF:'A',RF:'B',LR:'C',RR:'D'},frontPsi:35,rearPsi:35},
    taskStates:{'oil-filter':'done',rotate:'done',tires:'done',brakes:'done',cv:'done',hoses:'done',battery:'done',fluids:'done',wipers:'done',fuel:'deferred','cabin-filter':'deferred'},
    reasons:{fuel:'Ran out of daylight.'}});
  return {vehicle:car,session:session.parse({id:'1ab251a7-7899-48d9-a709-a084c57702fd',vehicleId:'crv',version:'sample',revision:1,status:'finished',work:input,updatedAt:'2026-11-28T15:00:00Z',
    tasks:['oil-filter','rotate','tires','brakes','hoses','cv','fluids','battery','wipers','fuel','cabin-filter'].map(id=>({procedure:catalog.crv[id],reason:'Sample service record',milestone:null}))})};
}
