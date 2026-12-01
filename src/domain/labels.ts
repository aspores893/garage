import type {Work} from './model';

export const workStatus:Record<Work['taskStates'][string],string>={
  pending:'To do',done:'Complete',deferred:'Deferred',skipped:'Inspection incomplete',
};

export function positionLabel(position:string){
  const names:Record<string,string>={LF:'Left front',RF:'Right front',LR:'Left rear',RR:'Right rear'};
  if(position==='Vehicle')return '';
  return position.replace(/^(LF|RF|LR|RR)\b/,corner=>names[corner]).replace(/ (inner|outer)$/,', $1');
}
