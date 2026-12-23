// The owner's photos as service history (owner, 2026-12-23: "a gallery intelligently mapped to the service history"):
// every visit with photos, newest first, and in it the photos under the job they were taken in, in the job's step order.
import { jobLabel } from './job-names';
import { positionLabel } from './labels';
import { resultKey,type Photo,type ReadingPhoto,type Session } from './model';

export type GalleryItem={id:string;/** The step and wheel, or the photo's own note. */caption:string;notes:string;
  /** The finding the photo shows, when the step it was taken in recorded one. */finding?:'yellow'|'red';miles?:number|null};
/** One job's photos; task is null for photos not assigned to a job and for the dashboard. */
export type GalleryJob={key:string;task:string|null;title:string;items:GalleryItem[]};
export type GalleryGroup={key:string;date:string;/** null: a dashboard photo from a day without a visit. */session:Session|null;jobs:GalleryJob[]};
export type DashboardPhoto=ReadingPhoto&{miles?:number|null};

/** Where a photo was taken: "Left front, Tire" in a step, else only its wheel. */
export function photoStep(session:Pick<Session,'tasks'>,photo:Pick<Photo,'task'|'step'|'component'|'position'>){
  const procedure=session.tasks.find(item=>item.procedure.id===photo.task)?.procedure;
  const step=procedure?.steps.find(item=>item.id===(photo.component??photo.step));
  return [positionLabel(photo.position),step?.label].filter(Boolean).join(', ');
}

export const unassignedJob='unassigned',dashboardJob='dashboard';
export function photoGallery(sessions:Session[],photos:Photo[],dashboard:DashboardPhoto[]):GalleryGroup[]{
  const newest=[...sessions].sort((a,b)=>b.work.date.localeCompare(a.work.date)||b.updatedAt.localeCompare(a.updatedAt));
  const shown=new Set<string>();
  const tile=(photo:DashboardPhoto):GalleryItem=>({id:photo.id,caption:photo.miles!=null?`${photo.miles.toLocaleString('en-US')} mi`:'',notes:'',miles:photo.miles??null});
  const groups=newest.flatMap((session):GalleryGroup[]=>{
    const own=photos.filter(photo=>photo.sessionId===session.id&&photo.kind==='photo');
    const jobs=session.tasks.flatMap(({procedure}):GalleryJob[]=>{
      const at=(photo:Photo)=>{const index=procedure.steps.findIndex(step=>step.id===(photo.component??photo.step));return index<0?procedure.steps.length:index;};
      const items=own.filter(photo=>photo.task===procedure.id)
        .sort((a,b)=>at(a)-at(b)||(a.evidence?.attachedAt??'').localeCompare(b.evidence?.attachedAt??'')||a.id.localeCompare(b.id));
      return items.length?[{key:procedure.id,task:procedure.id,title:jobLabel(procedure),items:items.map(photo=>item(session,photo))}]:[];
    });
    const placed=new Set(jobs.flatMap(job=>job.items.map(row=>row.id)));
    const loose=own.filter(photo=>!placed.has(photo.id));
    if(loose.length)jobs.push({key:unassignedJob,task:null,title:'Unassigned',items:loose.map(photo=>item(session,photo))});
    // The dashboard belongs to the visit of its day; with two visits that day, to the later one only.
    const read=dashboard.filter(photo=>photo.observedOn===session.work.date&&!shown.has(photo.id));
    read.forEach(photo=>shown.add(photo.id));
    if(read.length)jobs.push({key:dashboardJob,task:null,title:'Dashboard',items:read.map(tile)});
    return jobs.length?[{key:session.id,date:session.work.date,session,jobs}]:[];
  });
  const days=new Map<string,DashboardPhoto[]>();
  for(const photo of dashboard)if(!shown.has(photo.id))days.set(photo.observedOn,[...days.get(photo.observedOn)??[],photo]);
  for(const [date,list] of days)groups.push({key:'dashboard-'+date,date,session:null,jobs:[{key:dashboardJob,task:null,title:'Dashboard',items:list.map(tile)}]});
  return groups.sort((a,b)=>b.date.localeCompare(a.date));
}
function item(session:Session,photo:Photo):GalleryItem{
  // What the visit recorded for that step in the end; the photo's own copy is from the moment it was taken.
  const key=photo.evidence?.resultKey??resultKey(photo.task,photo.component??photo.step,photo.position);
  const result=session.work.results[key];
  const status=result?.done?result.status:photo.evidence?.status;
  return {id:photo.id,caption:photoStep(session,photo)||photo.notes,notes:photo.notes,...((status==='yellow'||status==='red')&&{finding:status})};
}

/** The gallery narrowed to the words searched for; `about` is what the screen says of the visit. */
export function filterGallery(groups:GalleryGroup[],query:string,about:(group:GalleryGroup)=>string){
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const findings={yellow:'monitor',red:'needs service'} as const;
  return groups.flatMap(group=>{
    const visit=about(group).toLowerCase();
    const jobs=group.jobs.flatMap(row=>{
      const items=row.items.filter(photo=>{
        const text=[visit,row.title,photo.caption,photo.notes,photo.finding?findings[photo.finding]:''].join(' ').toLowerCase();
        return words.every(word=>text.includes(word));
      });
      return items.length?[{...row,items}]:[];
    });
    return jobs.length?[{...group,jobs}]:[];
  });
}
