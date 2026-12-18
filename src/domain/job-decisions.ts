import type {Session,Work} from './model';
import {withTaskState} from './walkthrough';

export type JobDecision=NonNullable<Work['jobDecisions']>[string];
export const decisionLabels={done:'Complete',skipped:'Skipped',deferred:'Deferred',incomplete:'Incomplete'} as const;

// taskStates drives scheduling and inspection evidence. A saved screen can change it
// automatically, so only a separate owner decision can settle a job for Finish.
export function decisionFor(work:Work,id:string){
  const choice=work.jobDecisions?.[id];
  if(!choice)return;
  if(work.taskStates[id]===(choice==='done'?'done':'deferred'))return choice;
}

export function decideJob(session:Session,work:Work,id:string,choice:JobDecision,note=''):Work{
  const reasons={...work.reasons};
  if(note.trim())reasons[id]=note.trim();
  else delete reasons[id];
  const next=withTaskState(session,work,id,choice==='done'?'done':'deferred');
  return {...next,reasons,jobDecisions:{...next.jobDecisions,[id]:choice}};
}

export function serviceNotes(session:Pick<Session,'work'|'tasks'>){
  return [session.work.notes,...session.tasks.flatMap(({procedure})=>{
    const note=session.work.jobNotes?.[procedure.id]?.trim();
    return note?[`${procedure.title}: ${note}`]:[];
  })].filter(Boolean);
}
