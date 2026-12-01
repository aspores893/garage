import {missingTireChecks,tireStep} from '../domain/tire-inspection';
import { emptyResult, resultKey, type Session } from '../domain/model';

export function reportRows(session:Session){
  return session.tasks.filter(({procedure})=>procedure.action==='inspect').flatMap(({procedure})=>procedure.steps.flatMap(step=>step.positions.map(position=>{
    const draft=session.work.results[resultKey(procedure.id,step.id,position)]??emptyResult();
    const result=draft.done?draft:{...draft,status:'gray' as const};
    const subjects:Record<string,string>={tires:'Tires and wheels',brakes:'Pads and rotors',cv:'CV boot',hoses:'Brake hose',battery:'12 V battery'};
    const measured=step.measures.filter(m=>m.id in result.readings);
    const format=(m:typeof measured[number])=>`${m.label} ${result.readings[m.id]}${m.unit.startsWith('/')?'':' '}${m.unit}`;
    const tabulated=procedure.id==='tires'?['inner','center','outer','psi']:procedure.id==='brakes'?['inner','outer','rotor']:[];
    const unseen=step.id===tireStep&&result.done?missingTireChecks(result):[];
    const withCoverage=unseen.length?{...result,notes:[result.notes,`Not inspected or measured: ${unseen.join(', ')}.`].filter(Boolean).join(' ')}:result;
    return {category:procedure.category,label:subjects[procedure.id]??step.label,position,result:withCoverage,
      readings:measured.map(format),otherReadings:measured.filter(m=>!tabulated.includes(m.id)).map(format)};

  })));
}
