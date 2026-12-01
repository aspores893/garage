import { catalog } from '../src/content/catalog';
import { emptyResult,resultKey,session,vehicle,work,type Result } from '../src/domain/model';

export function sample(){
  const car=vehicle.parse({id:'crv',odometer:60250,asOf:'2026-11-28',vin:'',trim:'',inService:null,flags:[]});
  const results:Record<string,Result>={};
  for (const [i,position] of ['Left front','Right front','Left rear','Right rear'].entries()) {
    results[resultKey('tires','tire',position)]={...emptyResult(),done:true,status:'green',readings:{inner:7,center:7,outer:6,psi:32}};
    results[resultKey('brakes','pads',position)]={...emptyResult(),done:true,status:'green',readings:{inner:i<2?7:5,outer:i<2?7:5}};
  }
  results['cv/boot/LF outer']={...emptyResult(),done:true,status:'yellow',notes:'Fine surface checking on the outer boot fold. No residue seen in the inspected area.',followUp:'Recheck from the same angle at the next service.'};
  results['hoses/hose/Right rear']={...emptyResult(),done:true,status:'red',notes:'Visible abrasion on the flexible brake hose near the bracket.',followUp:'Arrange professional inspection and service.'};
  results['battery/battery/Vehicle']={...emptyResult(),done:true,status:'green',readings:{volts:12.6,rated:500,cca:475}};
  results['lights/lights/Vehicle']={...emptyResult(),done:true,status:'gray'};
  const input=work.parse({date:'2026-11-28',odometer:60250,performedBy:'DIY',code:'B1',notes:'',cents:3850,results,
    taskStates:{'oil-filter':'done',rotate:'done',tires:'done',brakes:'done',cv:'skipped',hoses:'skipped',fuel:'deferred',battery:'done',lights:'skipped'},reasons:{fuel:'Awaiting safe access.'}});
  return {vehicle:car,session:session.parse({id:'1ab251a7-7899-48d9-a709-a084c57702fd',vehicleId:'crv',version:'sample',revision:1,status:'finished',work:input,updatedAt:'2026-11-28T15:00:00Z',
    tasks:['tires','brakes','cv','hoses','battery','lights','oil-filter','rotate','fuel'].map(id=>({procedure:catalog.crv[id],reason:'Sample service record',milestone:null}))})};
}
