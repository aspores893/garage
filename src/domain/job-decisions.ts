import type {Session,Work} from './model';
import {jobLabel} from './job-names';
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

/** The jobs "Keep the rest due" settles: no outcome chosen and not finished. A finished job still waits for its review. */
export const unfinishedJobs=({tasks,work}:Pick<Session,'work'|'tasks'>)=>tasks.map(task=>task.procedure.id)
  .filter(id=>!decisionFor(work,id)&&work.taskStates[id]!=='done');
/** Leaves every unfinished job due: Incomplete when some of it is recorded, else Deferred. Nothing recorded is lost. */
export function keepRestDue(session:Session,work:Work):Work{
  const started=(id:string)=>id==='rotate'&&!!work.rotation&&Object.values(work.rotation.stages).some(stage=>stage>0)||
    Object.entries(work.results).some(([key,result])=>key.startsWith(id+'/')&&result.done);
  return unfinishedJobs({tasks:session.tasks,work}).reduce((next,id)=>decideJob(session,next,id,started(id)?'incomplete':'deferred',work.reasons[id]),work);
}
/** Undo for keepRestDue: those jobs return to how they were, unless the owner has since chosen another outcome. */
export function undoRestDue(work:Work,before:Work,ids:readonly string[]):Work{
  const back=ids.filter(id=>['deferred','incomplete'].includes(work.jobDecisions?.[id]??''));
  const restore=<T>(now:Record<string,T>|undefined,then:Record<string,T>|undefined)=>{
    const next={...now};
    for(const id of back){if(then&&id in then)next[id]=then[id];else delete next[id];}
    return next;
  };
  return {...work,taskStates:restore(work.taskStates,before.taskStates),jobDecisions:restore(work.jobDecisions,before.jobDecisions),
    reasons:restore(work.reasons,before.reasons),resets:[...new Set([...work.resets,...before.resets])],
    ...before.stockUsed&&{stockUsed:[...work.stockUsed??[],...before.stockUsed.filter(item=>back.includes(item.task))]}};
}

export function serviceNotes(session:Pick<Session,'work'|'tasks'>){
  return [session.work.notes,...session.tasks.flatMap(({procedure})=>{
    const note=session.work.jobNotes?.[procedure.id]?.trim();
    return note?[`${jobLabel(procedure)}: ${note}`]:[];
  })].filter(Boolean);
}
