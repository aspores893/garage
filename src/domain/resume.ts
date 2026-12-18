// Resume summary for a paused session (UI overhaul §4.2): the last saved step, the next step, step N of M and when it
// was last saved. Step labels come from the caller, which uses the current guide labels like the step list does.
import type { Session } from './model';

export type ResumeStep={key:string;label:string};
export type ResumeSummary={started:boolean;step:number;total:number;lastDone:string|null;next:string|null;updatedAt:string};

export function resumeSummary(session:Pick<Session,'work'|'updatedAt'>,steps:ResumeStep[]):ResumeSummary{
  const total=steps.length;
  const started=session.work.stage==='work';
  const index=Math.max(0,Math.min(session.work.cursor,total-1));
  const done=(step:ResumeStep)=>!!session.work.results[step.key]?.done;
  const lastDone=started?steps.slice(0,index+1).reverse().find(done):undefined;
  const next=!started?steps[0]:done(steps[index])?steps.slice(index+1).find(step=>!done(step)):steps[index];
  return {started,step:started?index+1:0,total,lastDone:lastDone?.label??null,next:next?.label??null,updatedAt:session.updatedAt};
}

/** "25 min ago", "3 h ago", "2 days ago" (the paused time on the resume card). */
export function ago(iso:string,now=Date.now()){
  const minutes=Math.max(0,Math.round((now-Date.parse(iso))/60000));
  if(minutes<1)return 'just now';
  if(minutes<60)return `${minutes} min ago`;
  const hours=Math.round(minutes/60);
  if(hours<36)return `${hours} h ago`;
  const days=Math.round(hours/24);
  return `${days} ${days===1?'day':'days'} ago`;
}
