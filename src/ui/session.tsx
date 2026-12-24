'use client';
import {jobLabel,lowerFirst} from '../domain/job-names';
import {ServiceStock} from './service-stock';
import { useEffect,useRef,useState,type ReactNode } from 'react';
import { TicksContext,type Ticks } from './step-aids';
import { toTop,useArrival,withTransition } from './motion';
import { useMutation,useQuery } from '@tanstack/react-query';
import { ArrowBack,ArrowForward,ImageOutlined,PictureAsPdfOutlined } from '@mui/icons-material';
import { Alert,Box,Button,ButtonBase,Checkbox,FormControlLabel,IconButton,MenuItem,Stack,TextField,Typography } from '@mui/material';
import { conditions,emptyResult,profiles,servicePhotoStep,unassignedPhoto,type Condition,type Entry,type Photo,type Procedure,type RecordField,type ReportItem,type Result,type Session,type Work } from '../domain/model';
import { guidePhases,guidedTask } from '../content/guided';
import { resettable } from '../domain/schedule';
import { JobReview } from './job-review';
import { decideJob,decisionFor,decisionLabels,serviceNotes } from '../domain/job-decisions';
import { correctObservation,observationStep,recordStep,withTaskState } from '../domain/walkthrough';
import { recordValueError } from '../domain/execution';
import { supplyNames,type SupplyKey } from '../domain/supplies';
import { lastUsed } from '../domain/stock';
import {carStateText,draftTitle,isCamryCoolantChange,journeySteps,modeOf,jobProgress,phaseNames,runStepLabel,resumeJob,screenJobs,nextServiceStep,screenSaved,screenSubSteps} from './journey-steps';
import type { RunPhase } from '../domain/run-order';
import { PrepareView,type Seed } from './journey';
import { FinishedVisit } from './finished-visit';
import { ApiError,type Details,type Overview,request } from './api';
import { shortDate } from './history-visit';
import { RecordSummary,recordMeta,taskValues } from './record-summary';
import { TrackStepUploads } from './photos';
import { useUndo } from './snackbar';
import { useNeeds } from './needs';
import { Loading } from './loading';
import { TickIcon } from './tick';
import { JobThumb } from './group';
import { Disclosure,Message,NumberField,Panel } from './common';
import { ChromeActions,SlotBar,useChrome } from './task-page';
import { soft,srOnly } from './theme';
import {ServiceReview} from './service-review';
import { useDraft } from './draft';
import { PhotoPanel,ServicePhotos,StepCamera,UploadErrors,usePhotoUploads } from './photos';
import { GuideManual,ProcedureDetails } from './planner';
import { reportRows } from '../server/report-rows';
import {RotationStep,RotationWorkspace,rotationConfirmation} from './rotation';
import { GuidedStep } from './guided-step';
import { QuickCard,quickSteps } from './quick-card';
import { ftlb } from '../domain/units';
import { ProcedureSteps } from './maintenance-visuals';
import { usePlace } from './usage';
import { useWakeLock } from './wake-lock';
import { Sheet,SheetActions } from './sheet';
import {TireInspectionWorkspace} from './tire-inspection';
import {WheelAreaWorkspace} from './wheel-area';
import {WheelCornerWorkspace,type CornerPart} from './wheel-corner';
import {HoodStop} from './hood-stop';
import {wheelCondition,wheelPart} from '../domain/wheel-area';
import {cornerAt,fillPressureTargets,tireCondition,tireStep,tireTarget} from '../domain/tire-inspection';
import {positionLabel,workStatus} from '../domain/labels';
import {corners,cornerNames,pattern,rotationActionsRecorded} from '../domain/rotation';

export function SessionView({id,data,close,refresh,replan,home,editOnOpen=false}:{id:string;data:Overview;close:()=>void;refresh:()=>Promise<unknown>;replan?:(seed:Seed)=>void;home?:()=>void;editOnOpen?:boolean}){
  const saved=useQuery({queryKey:['session',id],queryFn:()=>request<Details>(`vehicle/${data.vehicle.id}/sessions/${id}`)});
  const arrival=useArrival(saved.isPending);
  if(saved.isPending)return <Loading shape="step" label="Loading visit"/>;
  if(!saved.data)return <Stack gap={2}><Message error={saved.error}/><Button onClick={close}>Back</Button></Stack>;
  const row=saved.data.session;
  const editingLog=editOnOpen&&row.status==='finished'&&!row.work.provenance;
  // A guided visit can have recorded evidence when the owner marked a job complete early.
  // Keep its original sequence. Only infer a missing mode for a manually logged visit.
  const logged=row.status==='finished'&&!row.work.plan&&!row.work.jobDecisions&&!Object.values(row.work.taskEvidence).includes('guided')&&
    (!Object.keys(row.work.results).length||Object.values(row.work.taskEvidence).some(value=>value==='recorded'||value==='shop-document'));
  const initial=logged?{...row,tasks:row.tasks.map(task=>({...task,
    mode:task.mode??(row.work.taskEvidence[task.procedure.id]==='shop-document'?'professional' as const:'record' as const),
  }))}:row;
  return <Box sx={arrival}><Workspace key={id} data={data} initial={initial} editOnOpen={editingLog} history={data.sessions} entries={data.entries} photos={saved.data.photos} reports={saved.data.reports} close={close} home={home??close} replan={replan} refresh={async()=>{await saved.refetch();await refresh();}}/></Box>;
}
/** Dashboard resets the work allows: Honda codes whose items are all done; Toyota's one scheduled reset with its task. */
const allowedResets=(vehicle:Session['vehicleId'],work:Work)=>vehicle==='crv'?resettable(work.code,work.taskStates):work.taskStates.reset==='done'?['scheduled']:[];
function withPressureTargets(session:Session,setup:Overview['setup']):Session{
  if(session.status!=='draft')return session;
  const inspectionSet=fillPressureTargets(session.work.inspectionSet,setup);
  if(!inspectionSet||inspectionSet===session.work.inspectionSet)return session;
  const results={...session.work.results};
  for(const corner of corners){
    const key=`tires/${tireStep}/${cornerNames[corner]}`;
    const prior=results[key];
    if(!prior||prior.readings.psi==null)continue;
    const target=corner.endsWith('F')?inspectionSet.frontPsi:inspectionSet.rearPsi;
    results[key]={...prior,status:tireCondition(session.vehicleId,prior,target)};
  }
  return {...session,work:{...session.work,inspectionSet,results}};
}
function Workspace({initial,data,history,entries,photos,reports,close,home,refresh,replan,editOnOpen}:{initial:Session;data:Overview;history:Session[];entries:Entry[];photos:Photo[];reports:ReportItem[];close:()=>void;home:()=>void;refresh:()=>Promise<unknown>;replan?:(seed:Seed)=>void;editOnOpen:boolean}){
  const draft=useDraft(initial);
  const {status,flush}=draft;
  const [correction,setCorrection]=useState<Session|null>(editOnOpen?initial:null);
  const model=correction??withPressureTargets(draft.model,data.setup);
  const editing=correction!==null;
  const visitName=draftTitle(model,useNeeds(model.vehicleId).data?.minder);
  const uploads=usePhotoUploads({row:model,ready:flush,refresh});
  // A reset stays recorded only while its work is done, so un-doing a task never leaves a reset the server rejects.
  const edit=(update:(work:Work)=>Work)=>{
    const apply=(work:Work)=>{
      const next=update(work);
      const allowed=allowedResets(model.vehicleId,next);
      return next.resets.every(reset=>allowed.includes(reset))?next:{...next,resets:next.resets.filter(reset=>allowed.includes(reset))};
    };
    if(editing)setCorrection(saved=>saved&&({...saved,work:apply(saved.work)}));
    else draft.edit(work=>apply(withPressureTargets({...draft.model,work},data.setup).work));
  };
  // On-screen ticks are saved with a draft visit (cleanup plan chunk 6); a finished record shows none.
  const ticks:Ticks|null=model.status==='draft'&&!editing?{get:key=>model.work.ticks?.[key],
    set:(key,value)=>edit(work=>{const rest=Object.fromEntries(Object.entries(work.ticks??{}).filter(([other])=>other!==key));return {...work,ticks:value&&value.length?{...rest,[key]:value}:rest};})}:null;
  const [includePhotos,setIncludePhotos]=useState(false);
  const [reportOpen,setReportOpen]=useState(false);
  const reportSection=useRef<HTMLDivElement>(null);
  const [detailed,setDetailed]=useState(true);
  const [preview,setPreview]=useState(false);
  const [reportId,setReportId]=useState(()=>crypto.randomUUID());
  const [review,setReview]=useState(model.status==='finished'&&!editOnOpen);
  const [gallery,setGallery]=useState(false);
  const [finishing,setFinishing]=useState(false);
  const [finishFailed,setFinishFailed]=useState(false);
  const [justFinished,setJustFinished]=useState(false);
  const [reviewJob,setReviewJob]=useState<string|null>(null);
  const [reviewChecks,setReviewChecks]=useState<Record<string,boolean>>({});
  const [outline,setOutline]=useState(false);
  // Prepare opened again from the visit's first step (owner, 2026-12-23): only shown, so the visit stays started.
  const [checkingKit,setCheckingKit]=useState(false);
  const [defer,setDefer]=useState(false);
  const [skipNote,setSkipNote]=useState('');
  const [validationMessage,setValidationMessage]=useState('');
  const stepHeading=useRef<HTMLHeadingElement>(null);
  const [done,setDone]=useState(model.status==='finished'&&!editOnOpen);
  const steps=journeySteps(model);
  const [readCursor,setReadCursor]=useState<number|null>(editOnOpen?0:null);
  const index=Math.min(model.status==='finished'?(readCursor??model.work.cursor):model.work.cursor,steps.length-1);
  const current=steps[index];
  const selectedKey=current.key;
  const mode=modeOf(model,current.procedure.id);
  const recorded=mode!=='guided';
  const spatial=!recorded&&current.step.id==='rotation-map';
  const tireCorner=!recorded&&current.step.id===tireStep?cornerAt(current.position):undefined;
  // One wheel's checks on one screen (plan 2 visits): each part keeps its own result.
  const cornerParts:CornerPart[]|undefined=!recorded&&current.corner?.length?current.corner.flatMap(row=>{const part=wheelPart(row.step.id);return part?[{row,component:part}]:[];}):undefined;
  // Every hood check of the visit on one screen (round 4 frame A2): each check keeps its own result.
  const hoodStop=!recorded&&!!current.hood;
  const component=recorded||cornerParts||hoodStop?undefined:wheelPart(current.step.id);
  const following=nextServiceStep(steps,index,model.work);
  const [atJobEnd,setAtJobEnd]=useState(false);
  const jobId=current.procedure.id;
  const ending=screenJobs(current).filter(job=>model.status==='draft'&&!decisionFor(model.work,job.id)&&
    !steps.slice(index+1).some(row=>screenJobs(row).some(other=>other.id===job.id)));
  const endsJob=ending.length>0;
  // Scroll is local to this device. The service cursor and a paused job's step travel with the draft.
  useEffect(()=>{
    if(review||checkingKit||model.status!=='draft'||model.work.stage!=='work')return;
    const key=`garage-scroll:${model.id}:${index}`;
    let top=0;
    try{top=Number(localStorage.getItem(key))||0;}catch{}
    const restore=requestAnimationFrame(()=>window.scrollTo({top,behavior:'instant'}));
    const remember=()=>{try{localStorage.setItem(key,String(window.scrollY));}catch{}};
    window.addEventListener('scroll',remember,{passive:true});
    return ()=>{cancelAnimationFrame(restore);window.removeEventListener('scroll',remember);};
  },[index,review,checkingKit,model.id,model.status,model.work.stage]);
  const destination=endsJob||following<0?index:following;
  function afterStep(){
    if(endsJob){setAtJobEnd(true);setReviewJob(ending[0].id);}
    else if(following<0)showReview();
    else showStep();
  }
  const found=model.work.results[selectedKey]??emptyResult();
  const unresolved=model.tasks.find(({procedure})=>!decisionFor(model.work,procedure.id))?.procedure;
  const change=<K extends keyof Work>(key:K,value:Work[K])=>edit(work=>({...work,[key]:value}));
  const changeResult=(fn:(value:Result)=>Result)=>edit(work=>({...work,results:{...work.results,[selectedKey]:fn(work.results[selectedKey]??emptyResult())}}));
  const viewOnly=model.status==='finished'&&!editing;
  const lockedStep=editing&&!recorded&&current.procedure.id==='rotate';
  // The screen stays on for the whole session (UI overhaul §4.5).
  useWakeLock(model.status==='draft'&&!done);
  const isInspection=current.procedure.action==='inspect';
  const observation=isInspection&&observationStep(current.step);
  const conditionSelected=Object.hasOwn(model.work.results,selectedKey) && (found.status!=='gray'||found.done);
  const guidedRotation=current.procedure.id==='rotate'&&!recorded&&!spatial&&model.work.taskStates.rotate!=='deferred';
  // The rotation sub-steps this screen shows: its lines' own. A visit splits "Lower and torque" into a lower screen and a
  // torque screen, and the lower screen must not show or save the torque (owner, 2026-12-14: "torqued on the lower step").
  const rotationSteps=screenSubSteps(current);
  const rotationStepId=rotationSteps.includes(current.step.id)?current.step.id:rotationSteps.at(-1)!;
  const concerningReading=current.step.measures.some(metric=>{
    const value=found.readings[metric.id];
    return value!==undefined&&((current.procedure.id==='tires'&&['inner','center','outer'].includes(metric.id)&&value<=2)||
      (model.vehicleId==='camry'&&current.procedure.id==='brakes'&&['inner','outer'].includes(metric.id)&&value<=1));
  });
  const previous=[...history].filter(row=>row.id!==model.id&&row.status==='finished'&&row.work.date<=model.work.date&&row.work.results[selectedKey]?.done)
    .sort((a,b)=>b.work.date.localeCompare(a.work.date))[0];
  const previousResult=previous?.work.results[selectedKey];
  function showStep(){
    setAtJobEnd(false);setReviewJob(null);setValidationMessage('');setReview(false);
    if(model.status!=='draft')window.scrollTo({top:0});
    requestAnimationFrame(()=>stepHeading.current?.focus({preventScroll:true}));
  }
  function showReview(){
    setReview(true);setOutline(false);requestAnimationFrame(()=>window.scrollTo({top:0}));
  }
  function startEditing(){
    setCorrection(draft.savedSession());
    setReadCursor(0);
    setDone(false);
    showStep();
  }
  function endEditing(){
    if(editOnOpen){close();return;}
    setCorrection(null);
    setOutline(false);
    setReview(true);
    setDone(true);
    window.scrollTo({top:0});
  }
  const saveEdit=useMutation({mutationFn:(edited:Session)=>draft.saveCorrection(edited.revision,edited.work),
    onSuccess:()=>{endEditing();void refresh();}});
  const reloadEdit=useMutation({mutationFn:draft.reloadSaved,onSuccess:()=>{endEditing();void refresh();}});
  const savingEdit=saveEdit.isPending||reloadEdit.isPending;
  const staleEdit=saveEdit.error instanceof ApiError&&saveEdit.error.status===409;
  function cancelEditing(){
    if(savingEdit)return;
    if(staleEdit){reloadEdit.mutate();return;}
    saveEdit.reset();
    endEditing();
  }
  function goStep(to:number,resumeDeferred=false,targetId?:string){
    const cursor=Math.max(0,Math.min(steps.length-1,to));
    if(model.status==='finished')setReadCursor(cursor);
    else if(cursor!==index||resumeDeferred)edit(work=>{
      const next={...work,cursor,tirePhase:undefined};
      const task=targetId??steps[cursor].procedure.id;
      if(resumeDeferred&&task!==jobId&&!atJobEnd&&!decisionFor(work,jobId))
        next.pausedSteps={...work.pausedSteps,[jobId]:index};
      return resumeDeferred&&work.taskStates[task]==='deferred'?withTaskState(model,next,task,'pending'):next;
    });
    showStep();
  }
  const confirmation=guidedRotation&&model.status==='draft'?rotationConfirmation(model,data,rotationSteps,model.work):undefined;
  function advance(action?:typeof confirmation){
    if(model.status==='finished'){
      if(index===steps.length-1)showReview();else goStep(index+1);
      return;
    }
    if(spatial)return;
    if(recorded){
      if(endsJob||following<0)afterStep();else goStep(following);
      return;
    }
    if(cornerParts){
      // Each part's condition from what was chosen; an unset part is saved as not inspected, never as passed.
      edit(work=>{
        const results={...work.results};
        for(const {row,component:part} of cornerParts){
          const value=results[row.key]??emptyResult();
          results[row.key]={...value,status:wheelCondition(model.vehicleId,row.step,part,row.position,value)};
        }
        const tire=current.tire,corner=cornerAt(current.position);
        if(tire&&corner){const value=results[tire.key]??emptyResult();results[tire.key]={...value,status:tireCondition(model.vehicleId,value,tireTarget(model,corner))};}
        return recordStep(model,{...work,results},current,steps,destination);
      });
      afterStep();
      return;
    }
    if(hoodStop){
      // An unset check stays not inspected (its result's default), never passed.
      edit(work=>recordStep(model,work,current,steps,destination));
      afterStep();
      return;
    }
    if(tireCorner||component){
      edit(work=>{
        const value=work.results[selectedKey]??emptyResult();
        const status=component?wheelCondition(model.vehicleId,current.step,component,current.position,value):tireCondition(model.vehicleId,value,tireTarget(model,tireCorner!));
        const result={...value,status};
        return recordStep(model,{...work,tirePhase:undefined,results:{...work.results,[selectedKey]:result}},current,steps,destination);
      });
      afterStep();
      return;
    }
    if(observation && !conditionSelected){
      // Moving on without a condition records the part as not inspected (never as passed).
      edit(work=>{
        const old=work.results[selectedKey]??emptyResult();
        return recordStep(model,{...work,results:{...work.results,[selectedKey]:{...old,status:'gray',done:true}}},current,steps,destination);
      });
      afterStep();
      return;
    }
    const missing=current.step.measures.filter(metric=>metric.required&&!Object.hasOwn(found.readings,metric.id));
    if(observation&&!['gray','na'].includes(found.status)&&missing.length){
      setValidationMessage(`Enter ${missing.map(metric=>metric.label.toLowerCase()).join(', ')} or clear the condition.`);return;
    }
    if(action){
      edit(work=>{
        const latest=rotationConfirmation(model,data,rotationSteps,work);
        if(!latest||latest.label!==action.label||work.cursor!==index)return work;
        const updated={...work,rotation:latest.rotation};
        return rotationConfirmation(model,data,rotationSteps,updated)?updated:recordStep(model,updated,current,steps,destination);
      });
      if(rotationConfirmation(model,data,rotationSteps,{...model.work,rotation:action.rotation}))return;
    }else if(guidedRotation&&!rotationActionsRecorded(rotationSteps,model.work.rotation)){
      // A prerequisite was skipped. Leave the physical result open when browsing forward.
      if(following>=0&&!endsJob)change('cursor',following);
    }else edit(work=>recordStep(model,work,current,steps,destination));
    afterStep();
  }
  function chooseCondition(value:Condition){
    setValidationMessage('');
    edit(work=>{
      const old=work.results[selectedKey]??emptyResult();
      if(editing)return correctObservation(model,work,current,{...old,status:value});
      const next={...work,results:{...work.results,[selectedKey]:{...old,status:value,done:value==='gray'||old.done}}};
      const task=work.taskStates[current.procedure.id];
      return old.done&&(task==='done'||task==='skipped')?recordStep(model,next,current,steps,work.cursor):next;
    });
  }
  function moveDeferred(){
    const task=current.procedure.id;
    const next=nextServiceStep(steps,found.done?index:index-1,{
      ...model.work,taskStates:{...model.work.taskStates,[task]:'deferred'},
    });
    edit(work=>decideJob(model,{...work,cursor:next<0?index:next,jobNotes:{...work.jobNotes,[task]:skipNote}},task,'skipped'));
    setDefer(false);setSkipNote('');
    if(next<0)showReview();else showStep();
  }
  const makeReport=useMutation({mutationFn:async()=>{
    if(!await flush())throw new Error('Your latest changes haven’t been saved yet. Check your connection and try again.');
    return request<{id:string;revision:number}>(draft.path+'/report','POST',{id:reportId,photos:includePhotos,costs:false,detailed});
  },onSuccess:async()=>{setReportId(crypto.randomUUID());await refresh();}});
  const [stepUploads,setStepUploads]=useState(0);
  const [quitting,setQuitting]=useState(false);
  const notices=useUndo();
  async function saveAndQuit(){
    if(quitting||finishing||changePlan.isPending)return;
    if(stepUploads||uploads.pending.length){
      notices.show('Wait for photos to save or retry any failed uploads.');
      return;
    }
    if(draft.conflict){notices.show('Resolve the conflicting changes before leaving.');return;}
    setQuitting(true);
    try{
      if(!await flush()){
        notices.show('Couldn’t save the job. Your work is still open.');
        return;
      }
      home();
    }finally{setQuitting(false);}
  }
  const changePlan=useMutation({mutationFn:async()=>{if(!await flush())throw new Error('Your latest changes haven’t been saved yet. Check your connection and try again.');return request(draft.path,'DELETE');},onSuccess:()=>{
    void refresh();
    replan?.({tasks:model.tasks.map(task=>({id:task.procedure.id,title:task.procedure.title}))});
  }});
  // Toyota: the reset task itself records the reminder reset (the server adds it on finish), so it is never asked again.
  const allowedReset=allowedResets(model.vehicleId,model.work).filter(reset=>reset!=='scheduled'||!model.tasks.some(task=>task.procedure.id==='reset'));
  const openTask=(procedureId:string)=>goStep(steps.findIndex(item=>item.procedure.id===procedureId));
  const readings=reportRows(model);
  const rotation=model.work.rotation;
  const route=rotation&&pattern(model.vehicleId,rotation.plan.setup);
  const pause=async()=>{if(await flush()||status.startsWith('Offline'))close();};
  const quitButton=<Button color="inherit" disabled={quitting||finishing||changePlan.isPending||stepUploads>0||uploads.pending.length>0} onClick={saveAndQuit}
    sx={{minHeight:48,minWidth:0,px:1.5,fontSize:15,fontWeight:560,whiteSpace:'nowrap'}}>{quitting?'Saving…':'Save and quit'}</Button>;
  const openSkip=()=>{setSkipNote(model.work.jobNotes?.[current.procedure.id]??model.work.reasons[current.procedure.id]??'');setDefer(true);};
  const preparing=model.status==='draft'&&(model.work.stage!=='work'||checkingKit);
  const openKit=()=>{setCheckingKit(true);window.scrollTo({top:0});};
  // Moving straight to a screen (a wheel, a task from the list) crossfades.
  const jump=(to:number)=>withTransition(()=>goStep(to),'swap');
  const back=()=>withTransition(()=>index?goStep(index-1):openKit(),'back');
  // Prepare's back arrow is Change plan: the draft goes and the planner reopens with its tasks (UI overhaul §4.4).
  const backToPlan=()=>{if(replan)changePlan.mutate();else void pause();};
  const jobOrder=[...new Set(steps.flatMap(screenJobs).map(job=>job.id))];
  const jobNumber=jobOrder.indexOf(jobId)+1;
  const visit=model.tasks.length>1;
  const nextStep=steps[following];
  const nextTitle=nextStep&&(nextStep.procedure.id==='tires'&&nextStep.position!=='Vehicle'?positionLabel(nextStep.position):stepLabel(model,nextStep));
  const at={car:model.vehicleId,session:model.id};
  usePlace('step',preparing?{...at,label:'Prepare',screen:'Prepare'}
    :done?{...at,label:'Finished visit',screen:'Finished'}
    :review?{...at,label:'Review',screen:'Review'}
    :{...at,label:stepLabel(model,current),screen:model.status==='draft'?'Step':'Record',step:current.part?`${selectedKey}#${current.part}`:selectedKey,
      job:screenJobs(current).map(jobLabel).join(', ').slice(0,160),n:index+1,of:steps.length});
  useChrome(preparing?{kind:'task',title:'Prepare',subtitle:visitName,back:checkingKit?()=>withTransition(()=>setCheckingKit(false),'forward'):backToPlan}
    :model.status==='draft'&&review?{kind:'task',title:'Review',back:()=>withTransition(showStep,'back')}
    // One name and one count for the whole visit, and the car's state under the name (UI council, Theo 1).
    :(model.status==='draft'||editing&&!review)&&!done?{kind:'focus',title:hoodStop||visit?visitName:jobLabel(current.procedure),
      subtitle:editing?(visit?`Editing job ${jobNumber} of ${model.tasks.length}`:'Editing service'):carStateText(model.vehicleId,current.state)||undefined,
      progress:(index+1)/steps.length,counter:`${index+1} of ${steps.length}`,
      openSteps:()=>setOutline(true),stepsOpen:outline}
    :done?{kind:'task',title:visitName,subtitle:recordMeta(model),back:close}
    :{kind:'task',title:editing?'Edit service record':'Service record',subtitle:profiles[model.vehicleId].short,
      back:editing?()=>withTransition(showStep,'back'):close});
  if(preparing)return <TicksContext.Provider value={ticks}><Stack gap={1}>
    <ChromeActions>{quitButton}</ChromeActions>
    <PrepareView session={model} data={data} refresh={refresh} resuming={checkingKit} busy={!checkingKit&&(changePlan.isPending||status==='Saving…')}
      start={()=>{
        if(checkingKit){withTransition(()=>setCheckingKit(false),'forward');return;}
        withTransition(()=>{edit(work=>({...work,stage:'work',cursor:0}));void flush();},'forward',toTop);}}/>
    <Message error={changePlan.error??draft.error}/>
  </Stack></TicksContext.Provider>;
  if(done&&model.status==='finished')return <FinishedVisit fresh={justFinished} data={data} close={close} refresh={refresh} session={model} photos={photos} report={reports[0]}
    editRecord={()=>withTransition(startEditing)} openRecord={()=>withTransition(()=>setDone(false),'fade',toTop)}/>;
  const recordedTask=recorded&&!review?<RecordedTask key={current.procedure.id} model={model} data={data} current={current} mode={mode} viewOnly={viewOnly}
    editing={editing} photos={photos} flush={flush} refresh={refresh} edit={edit}
    heading={stepHeading} position={`Task ${model.tasks.findIndex(task=>task.procedure.id===current.procedure.id)+1} of ${model.tasks.length}`}/>:null;
  // Capture belongs to the visit, even if the owner moves on before the upload finishes.
  const photoCount=photos.filter(photo=>photo.kind==='photo').length;
  const serviceCamera=editing?<IconButton aria-label={`Service photos (${photoCount})`} onClick={()=>setGallery(true)}>
    <ImageOutlined/>{photoCount>0&&<Box component="span" sx={{ml:.5,fontSize:13}}>{photoCount}</Box>}
  </IconButton>:model.status==='draft'&&<StepCamera label="Take a service photo"
    count={photoCount} onFiles={files=>uploads.add(files,unassignedPhoto)}/>;
  // above: the screen's answer pinned over Next (inspection screens, audit 2026-12-14 item 5).
  const actionBar=(above?:ReactNode)=>{
    const title=model.status==='finished'?(index===steps.length-1?undefined:stepLabel(model,steps[index+1])):nextTitle;
    if(model.status==='draft'||editing)return <SlotBar joined>
      <UploadErrors uploads={uploads}/>
      {above&&<Box sx={{mt:-.75,mb:1.5}}>{above}</Box>}
      <Box sx={theme=>({display:'grid',gridTemplateColumns:'1fr clamp(68px,22%,88px) 1fr',borderRadius:'14px',overflow:'hidden',
        bgcolor:'primary.main',color:'#fff','--count-bg':'#fff','--count-text':'#1b4a80',...theme.applyStyles('dark',{bgcolor:'#204f86'}),
        '& > .MuiButton-root':{borderRadius:0,color:'inherit',minHeight:56,minWidth:0,lineHeight:1.2,px:1,gap:1.25,fontWeight:720},
        '& > .MuiButton-root:first-child':{fontWeight:510},
        '&& > .Mui-disabled':{opacity:.45,color:'inherit'},'& > .MuiIconButton-root':{width:'100%',height:'100%',borderRadius:0,border:0,color:'inherit',bgcolor:'transparent',
          '&::before,&::after':{content:'""',position:'absolute',height:28,width:'1px',bgcolor:'rgba(255,255,255,.28)'},'&::before':{left:0},'&::after':{right:0}}})}>
        <Button aria-label={index||editing?'Previous step':undefined} disabled={!index&&editing} onClick={back}><ArrowBack fontSize="small"/>{index||editing?'Back':'Prepare'}</Button>
        {serviceCamera}
        <Button aria-label={confirmation?.label??(!endsJob&&title?`Next: ${title}`:undefined)}
          onClick={()=>endsJob?advance(confirmation):withTransition(()=>advance(confirmation),'forward')} sx={{fontSize:confirmation?14:16}}>
          {confirmation?.label??(endsJob||!title?'Review':<>Next<ArrowForward fontSize="small"/></>)}
        </Button>
      </Box>
    </SlotBar>;
    return <SlotBar>{above&&<Box sx={{mt:-.75,mb:1.25}}>{above}</Box>}<Stack direction="row" alignItems="center" gap={1}>
      {/* Going back a step is always one tap (owner, 2026-12-12). */}
      <IconButton aria-label="Previous step" disabled={index===0} onClick={()=>withTransition(()=>goStep(index-1),'back')}
        sx={{width:44,height:48,flexShrink:0}}><ArrowBack/></IconButton>
      <Button variant="contained" size="large" aria-label={title?`Next: ${title}`:undefined} onClick={()=>withTransition(advance,'forward')}
        sx={{flex:1,minWidth:0,textAlign:'left',justifyContent:title?'flex-start':'center',py:1}}>
        {title?<Stack component="span" alignItems="start" minWidth={0} width="100%" sx={{lineHeight:1.2}}>
          <Box component="span" sx={{opacity:.86,fontSize:13}}>Next</Box>
          {/* One line: a smaller size for long step names, an ellipsis only past that (owner, 2026-12-12). */}
          <Box component="span" sx={{maxWidth:'100%',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',
            fontSize:title.length>30?13:title.length>18?14.5:undefined}}>{title}</Box>
        </Stack>:editing?'Review changes':'Review'}
      </Button>
    </Stack></SlotBar>;
  };
  const finishVisit=async()=>{
    setFinishing(true);
    const finished=await draft.finish();
    setFinishFailed(!finished);
    // The reason shows at the top of the review; Finish sits at the bottom of a long page (cleanup chunk 1).
    if(!finished)window.scrollTo({top:0,behavior:'smooth'});
    if(finished){await refresh();withTransition(()=>{setJustFinished(true);setDone(true);},'fade',toTop);}
    setFinishing(false);
  };
  // A shared final action can end two jobs. Each still needs its own outcome.
  const sharedEnd=atJobEnd?ending.find(job=>job.id!==reviewJob):undefined;
  const nextJob=atJobEnd?[
    ...steps.slice(index+1),...steps.slice(0,index)
  ].flatMap(screenJobs).find(item=>!ending.some(job=>job.id===item.id)&&!decisionFor(model.work,item.id)):undefined;
  // Returning within the same working phase can restore a deliberately paused screen.
  // Never jump back across a lift or lower when continuing through the plan.
  const paused=nextJob&&model.work.pausedSteps?.[nextJob.id];
  const returnTo=paused!==undefined&&steps[paused]&&paused<index&&screenJobs(steps[paused]).some(job=>job.id===nextJob?.id)&&
    !steps.slice(paused,index+1).some(row=>row.move==='lower'||row.move?.startsWith('raise')||row.phase!==current.phase)?paused:undefined;
  const onward=sharedEnd?{title:lowerFirst(jobLabel(sharedEnd)),go:()=>setReviewJob(sharedEnd.id)}
    :nextJob?{title:lowerFirst(jobLabel(nextJob)),go:()=>goStep(returnTo??(following>=0?following:resumeJob(steps,model.work,nextJob.id)))}:undefined;
  const onScreen=screenJobs(current);
  // The job name, screen count and inline Skip stay with the step.
  const guidedScreen=!recorded&&!spatial&&!tireCorner&&!cornerParts&&!component&&!hoodStop;
  // In a visit the step's job name leads; the bar carries the count (a single job's title is its name).
  const skipLabel=`Skip ${lowerFirst(jobLabel(current.procedure))}`;
  const jobRow=viewOnly?null:<Stack minHeight={44} direction="row" alignItems="center" gap={2} justifyContent="space-between">
    {visit?<JobNames key={selectedKey} names={[...onScreen].sort((x,y)=>Number(y.id===current.procedure.id)-Number(x.id===current.procedure.id)).map(jobLabel)}/>:<span/>}
    {/* Beside the one job it skips, "Skip" says enough; a shared screen names it where there's room, and the question that follows always does. */}
    {!editing&&<Button onClick={openSkip} aria-label={model.work.taskStates[current.procedure.id]==='deferred'?undefined:skipLabel} sx={{flex:'0 1 auto',maxWidth:'50%',minHeight:44,px:0,justifyContent:'flex-end',color:'text.secondary',textDecoration:'underline',textUnderlineOffset:'3px',fontSize:14,fontWeight:550,textAlign:'right',lineHeight:1.25}}>{model.work.taskStates[current.procedure.id]==='deferred'?'Edit deferral'
      :onScreen.length===1&&visit?'Skip':visit?<><Box component="span" sx={{display:{sm:'none'}}}>Skip</Box><Box component="span" sx={{display:{xs:'none',sm:'inline'}}}>{skipLabel}</Box></>:skipLabel}</Button>}
  </Stack>;
  // Save status speaks only when something is wrong; screen readers still hear "Saved".
  // Offline saves retry by themselves; the owner only hears about it when finishing needs the server.
  const offline=status.startsWith('Offline');
  const problem=status==='Save failed'||status==='Conflict'||status==='Can’t save on this device'||offline&&finishFailed;
  const focusTop=!viewOnly&&!review&&!tireCorner&&!spatial;
  return <TicksContext.Provider value={ticks}><TrackStepUploads.Provider value={setStepUploads}>
    {model.status==='draft'&&<ChromeActions>{quitButton}</ChromeActions>}
    {editing&&!review&&<ChromeActions><Button color="inherit" onClick={showReview} sx={{fontSize:15,fontWeight:560,px:1.5}}>Review changes</Button></ChromeActions>}
    {editing&&<Sheet name="visit-photos" open={gallery} close={()=>setGallery(false)} title="Service photos">
      {photoCount?<PhotoPanel row={model} existing={photos} ready={flush} refresh={refresh} library readOnly/>:<Typography>No photos saved.</Typography>}
    </Sheet>}
    <Stack gap={1.25} inert={savingEdit||quitting} sx={{maxWidth:!review||model.status==='draft'||editing?760:undefined,mx:'auto',pt:review||focusTop&&guidedScreen?0:hoodStop||cornerParts||viewOnly?2:1,...focusTop&&{fontFeatureSettings:'normal'}}}>
      {!editing&&<Box role="status" aria-live="polite" sx={problem?{color:'warning.main',fontSize:14,fontWeight:600,pt:1}:srOnly}>{status==='Pending'?'Saving…':status==='Conflict'?'Changed on another device':offline&&finishFailed?'Can’t finish offline. Your work is saved on this device.':status}</Box>}
      {model.status==='finished'&&(!editing||review)&&<Stack direction="row" gap={1} flexWrap="wrap">
        <Button onClick={()=>setOutline(true)} variant={editing&&review?'outlined':'text'}>{editing&&review?'Edit steps':review?'View steps':'Steps'}</Button>
        {!review&&<Button onClick={showReview}>{editing?'Review changes':'Review'}</Button>}
      </Stack>}
      {lockedStep&&!review&&<Typography variant="body2" color="text.secondary">Tire positions are fixed on a completed record.</Typography>}
      <StepSheet open={outline} model={model} steps={steps} currentIndex={index} close={()=>setOutline(false)}
        pick={index=>withTransition(()=>{setOutline(false);goStep(index,true);})} review={()=>withTransition(showReview)} editing={editing}/>
      {editing&&<Message error={reloadEdit.error??saveEdit.error}/>}
      <Message error={(!draft.conflict&&!status.startsWith('Offline')?draft.error:null)??makeReport.error}/>
      {draft.conflict?<Alert severity="warning"><Typography>Choose which version to keep.</Typography>
        <Button onClick={()=>void draft.reconcile(false)}>Use saved version</Button>{!model.work.inspectionSet&&!model.work.componentInstances&&<Button onClick={()=>void draft.reconcile(true)}>Keep my changes</Button>}</Alert>:
        status==='Save failed'||status==='Can’t save on this device'?<Button onClick={()=>void flush()}>Retry save</Button>:null}
      {!viewOnly&&(atJobEnd||review)&&
        <JobReview session={model} checks={reviewChecks} check={(key,value)=>setReviewChecks(previous=>({...previous,[key]:value}))} selected={reviewJob} select={id=>{setAtJobEnd(false);setReviewJob(id);}} edit={edit}
          next={onward} atJobEnd={atJobEnd} finishReview={showReview}
          resume={id=>withTransition(()=>goStep(resumeJob(steps,model.work,id),true,id),'back')}/>}
      {review?<>{!viewOnly?<>
        <ServiceReview uploads={uploads} session={model} data={data} photos={photos} pick={jump} edit={edit} flush={flush} refresh={refresh}
          resetOptions={allowedReset} toggleReset={(id,checked)=>edit(work=>{
            return {...work,resets:[...work.resets.filter(item=>item!==id),...(checked?[id]:[])]};
          })}/>
      {editing?<SlotBar><Stack direction="row" gap={1} justifyContent="space-between">
        <Button disabled={savingEdit} onClick={cancelEditing}>{staleEdit?'Reload saved record':'Discard changes'}</Button>
        <Button variant="contained" disabled={savingEdit||staleEdit||correction.work===draft.model.work} onClick={()=>saveEdit.mutate(correction)}>
          {saveEdit.isPending?'Saving…':'Save changes'}
        </Button>
      </Stack></SlotBar>:<SlotBar><UploadErrors uploads={uploads}/>
          {uploads.pending.some(item=>!item.error)&&<Typography role="status">Saving photos…</Typography>}
          <Stack direction="row" gap={1}>
            {!finishing&&serviceCamera}
            <Button fullWidth variant="contained" size="large" disabled={finishing||!unresolved&&(uploads.pending.length>0||model.work.odometer===null)}
              onClick={()=>{if(unresolved)setReviewJob(unresolved.id);else void finishVisit();}}>
              {unresolved?'Review job':'Finish'}</Button>
          </Stack>
        </SlotBar>}
      </>:<><Panel><Stack gap={2}>
        <Box><Typography component="h2" variant="h6">{model.work.code?`Maintenance Minder ${model.work.code}`:
          model.tasks.length===1||isCamryCoolantChange(model.vehicleId,model.tasks.map(task=>task.procedure.id))?visitName:'Service'}</Typography>
            <Typography color="text.secondary">{recordMeta(model)}</Typography>
          </Box>
          <RecordSummary session={model} entries={entries} open={openTask}/>
          {model.vehicleId==='crv'&&model.work.resets.length>0&&<Typography>Minder reset {model.work.resets.join(', ')}</Typography>}
          {model.work.wheelReport&&<Typography>Shop report {model.work.wheelReport}</Typography>}
          {model.work.tireMove&&<Box>
            <Typography variant="subtitle2">Tire positions</Typography>
            {corners.map(corner=><Typography key={corner} variant="body2">{cornerNames[corner]} to {cornerNames[model.work.tireMove!.destinations[corner]].toLowerCase()}</Typography>)}
            <Typography variant="body2" color="text.secondary">{model.work.tireMove.reference}</Typography>
          </Box>}
          {model.work.notes&&<Typography sx={{whiteSpace:'pre-wrap'}}>{model.work.notes}</Typography>}
          <Button onClick={startEditing} sx={{alignSelf:'start'}}>Edit service record</Button>
      </Stack></Panel>

      <Disclosure title="Service photos" count={photos.filter(photo=>photo.kind==='photo').length||undefined}>
        <ServicePhotos row={model} existing={photos} ready={flush} refresh={refresh}/>
      </Disclosure>
      <Panel><PhotoPanel row={model} existing={photos} ready={flush} refresh={refresh}/></Panel>
      </>}
      {viewOnly&&<Box ref={reportSection}><Disclosure open={reportOpen} toggle={setReportOpen} icon={<PictureAsPdfOutlined fontSize="small" aria-hidden/>} title="PDF report"><Stack gap={1.6}>
        <Stack direction={{xs:'column',sm:'row'}} flexWrap="wrap">
          <FormControlLabel label="Detailed results" control={<Checkbox checked={detailed} onChange={e=>setDetailed(e.target.checked)}/>}/>
          <FormControlLabel label="Include photos" control={<Checkbox checked={includePhotos} onChange={e=>setIncludePhotos(e.target.checked)}/>}/>
        </Stack>
        <Stack direction="row" gap={1} flexWrap="wrap"><Button variant="outlined" disabled={makeReport.isPending} onClick={()=>makeReport.mutate()}>Generate PDF</Button>
          <Button onClick={()=>setPreview(!preview)}>{preview?'Hide summary':'Printable summary'}</Button></Stack>
        {reports.slice(0,1).map(report=><Stack key={report.id} direction="row" gap={1} alignItems="center" flexWrap="wrap">
          <Typography fontWeight={700}>{shortDate(report.createdAt.slice(0,10))}</Typography>
          <Button href={`/api/report/${report.id}?download`}>Download PDF</Button><Button href={`/api/report/${report.id}`} target="_blank" rel="noreferrer">Open PDF</Button>
        </Stack>)}
      </Stack></Disclosure></Box>}
      {preview&&!editing&&<Panel><Stack className="print-preview" gap={1.2}><Typography variant="h5" component="h2">Service summary</Typography>
        <Typography>{profiles[model.vehicleId].name}, {recordMeta(model)}</Typography>
        {model.status==='draft'&&<Typography fontWeight={700}>In progress</Typography>}
        {model.tasks.filter(({procedure})=>procedure.action!=='inspect'||model.work.taskStates[procedure.id]==='deferred').map(({procedure})=><Box key={procedure.id}><Typography>{jobLabel(procedure)} / {model.work.jobDecisions?.[procedure.id]?decisionLabels[model.work.jobDecisions[procedure.id]]:workStatus[model.work.taskStates[procedure.id]??'pending']}</Typography>{model.work.reasons[procedure.id]&&<Typography variant="body2">{model.work.reasons[procedure.id]}</Typography>}
          {model.work.taskStates[procedure.id]==='done'&&taskValues(model,{procedure,reason:'',milestone:null})&&<Typography variant="body2">{taskValues(model,{procedure,reason:'',milestone:null})}</Typography>}</Box>)}
        {rotation&&route&&<Box>{corners.map(c=><Typography key={c} variant="body2">{cornerNames[c]} to {cornerNames[route[c]]} / {['On car','Removed','Moved','Installed','Torqued'][rotation.stages[c]]}</Typography>)}</Box>}
        {readings.map((row,i)=><Box key={i}><Typography fontWeight={700}>{[row.label,positionLabel(row.position),row.statusLabel??conditions[row.result.status].label].filter(Boolean).join(' / ')}</Typography><Typography variant="body2">{[...(detailed?row.readings:[]),row.result.notes,row.result.followUp].filter(Boolean).join(' / ')}</Typography></Box>)}
        {serviceNotes(model).map((note,i)=><Typography key={i}>{note}</Typography>)}
        {includePhotos&&photos.filter(photo=>photo.kind==='photo').map(photo=><Box component="figure" key={photo.id} sx={{m:0,breakInside:'avoid'}}><Box component="img" src={`/api/file/${photo.id}/medium`} alt={photo.notes||positionLabel(photo.position)} sx={{maxWidth:'100%',maxHeight:280}}/><figcaption>{[positionLabel(photo.position),photo.date,photo.notes].filter(Boolean).join(' / ')}</figcaption></Box>)}
        <Stack direction="row" sx={{'@media print':{display:'none'}}}><Button onClick={()=>window.print()}>Print summary</Button>
          <Button onClick={()=>setPreview(false)}>Close summary</Button></Stack>
      </Stack></Panel>}
      </>:<>
      {/* A wheel screen holds several jobs' checks; a row left unset stays not inspected, so it needs no Skip (round 4 frame A3). */}
      {!guidedScreen&&!cornerParts&&!hoodStop&&jobRow}
      {recordedTask??(spatial?<RotationWorkspace session={model} data={data}/>:
        tireCorner?<TireInspectionWorkspace key={tireCorner} session={model} data={data} corner={tireCorner} result={found} photos={photos}
          go={corner=>jump(steps.findIndex(s=>s.step.id===tireStep&&s.position===cornerNames[corner]))} readOnly={viewOnly} editing={editing}
          update={patch=>edit(work=>{
            const value=work.results[selectedKey]??emptyResult();
            const result={...value,...patch};
            result.status=tireCondition(model.vehicleId,result,tireTarget(model,tireCorner));
            if(editing)return correctObservation(model,work,current,result);
            const next={...work,results:{...work.results,[selectedKey]:result}};
            return value.done&&work.taskStates.tires!=='deferred'?recordStep(model,next,current,steps,work.cursor):next;
          })} flush={flush} refresh={refresh} actionBar={viewOnly?undefined:actionBar}/>:
        hoodStop?<HoodStop key={selectedKey} session={model} current={current} photos={photos} readOnly={viewOnly} editing={editing}
          flush={flush} refresh={refresh} actionBar={model.status==='finished'?undefined:actionBar}
          update={(item,patch)=>edit(work=>{
            const value=work.results[item.key]??emptyResult();
            if(editing)return correctObservation(model,work,{...item,position:current.position},{...value,...patch});
            const next={...work,results:{...work.results,[item.key]:{...value,...patch}}};
            return value.done&&work.taskStates[item.procedure.id]!=='deferred'?recordStep(model,next,current,steps,work.cursor):next;
          })}/>:
        cornerParts?<WheelCornerWorkspace key={selectedKey} session={model} current={current} parts={cornerParts} steps={steps} photos={photos}
          readOnly={viewOnly} editing={editing} go={jump} flush={flush} refresh={refresh} actionBar={viewOnly?undefined:actionBar}
          update={({row,component:part},patch)=>edit(work=>{
            const value=work.results[row.key]??emptyResult();
            const result={...value,...patch};
            result.status=wheelCondition(model.vehicleId,row.step,part,row.position,result);
            if(editing)return correctObservation(model,work,row,result);
            const next={...work,results:{...work.results,[row.key]:result}};
            return value.done&&work.taskStates[row.procedure.id]!=='deferred'?recordStep(model,next,current,steps,work.cursor):next;
          })}
          tire={current.tire&&cornerAt(current.position)?(()=>{
            const row=current.tire!,corner=cornerAt(current.position)!,value=model.work.results[row.key]??emptyResult();
            return {row,result:value,setup:data.setup,target:tireTarget(model,corner),
              update:(patch:Partial<Result>)=>edit(work=>{
                const before=work.results[row.key]??emptyResult();
                const result={...before,...patch};
                result.status=tireCondition(model.vehicleId,result,tireTarget(model,corner));
                if(editing)return correctObservation(model,work,row,result);
                const next={...work,results:{...work.results,[row.key]:result}};
                return before.done&&work.taskStates[row.procedure.id]!=='deferred'?recordStep(model,next,current,steps,work.cursor):next;
              })};
          })():undefined}/>:
        component?<WheelAreaWorkspace key={selectedKey} session={model} current={current} steps={steps} component={component}
          result={found} photos={photos} readOnly={viewOnly} editing={editing} go={jump}
          update={patch=>edit(work=>{
            const value=work.results[selectedKey]??emptyResult();
            const result={...value,...patch};
            result.status=wheelCondition(model.vehicleId,current.step,component,current.position,result);
            if(editing)return correctObservation(model,work,current,result);
            const next={...work,results:{...work.results,[selectedKey]:result}};
            return value.done&&work.taskStates[current.procedure.id]!=='deferred'?recordStep(model,next,current,steps,work.cursor):next;
          })} flush={flush} refresh={refresh}
          actionBar={viewOnly?undefined:actionBar}/>:
        <GuidedStep key={current.part?`${selectedKey}#${current.part}`:selectedKey} model={model} data={data} current={current} steps={steps} goStep={jump} found={found} viewOnly={viewOnly} editing={editing}
          photos={photos} flush={flush} refresh={refresh} heading={stepHeading} validationMessage={validationMessage} changeResult={changeResult}
          chooseCondition={chooseCondition}
          concerning={concerningReading} previous={previous&&previousResult?{date:previous.work.date,result:previousResult}:undefined}
          actionBar={viewOnly?undefined:actionBar} jobRow={jobRow}
          extra={guidedRotation?<RotationStep session={model} data={data} stepId={rotationStepId} from={rotationSteps} edit={edit} readOnly={viewOnly||model.status==='finished'}/>:!viewOnly?<ServiceStock session={model} data={data} edit={edit} task={current.procedure.id} step={current.step.id}/>:undefined}/>)}
      {(recorded||viewOnly||editing&&(spatial||hoodStop))&&actionBar()}
      </>}
    </Stack>
    <Sheet name="defer" open={defer} close={()=>setDefer(false)} title={`Skip ${lowerFirst(jobLabel(current.procedure))}?`}>
      <Stack gap={1.5} pt={.5}>
        <Typography variant="body2">The remaining steps will be removed from this visit. Any readings and notes you entered will be kept. This job will stay due.</Typography>
        <TextField label="Note" multiline value={skipNote} onChange={e=>setSkipNote(e.target.value)} slotProps={{htmlInput:{maxLength:1000}}}/>
      </Stack>
      <SheetActions><Button variant="contained" onClick={moveDeferred}>Skip {lowerFirst(jobLabel(current.procedure))}</Button></SheetActions>
    </Sheet>

  </TrackStepUploads.Provider></TicksContext.Provider>;
}

/** A step's label as the walkthrough shows it (drafts follow the current guide wording). */
function stepLabel(model:Session,row:ReturnType<typeof journeySteps>[number]){
  const label=runStepLabel(model,row);
  // A wheel screen's label already names its position ("Right front wheel").
  return row.position!=='Vehicle'&&!row.corner?`${label}, ${positionLabel(row.position)}`:label;
}
/** The step sheet (mockup frame 09): phases, done marks, free jumps, Tools and specs, Review. */
function StepSheet({open,model,steps,currentIndex,close,pick,review,editing}:{open:boolean;model:Session;steps:ReturnType<typeof journeySteps>;currentIndex:number;
  close:()=>void;pick:(index:number)=>void;review:()=>void;editing:boolean}){
  const [tools,setTools]=useState(false);
  const visitName=draftTitle(model,useNeeds(model.vehicleId).data?.minder);
  const current=steps[currentIndex];
  const saved=(index:number)=>screenSaved(steps,index,model.work);
  // On the current row's tint the icon's tile turns white, so it still shows.
  const jobIcon=(task:string,here:boolean)=><Box component="span" sx={here?{'& svg':{'--icon-tile':'var(--mui-palette-background-paper)'}}:undefined}><JobThumb vehicle={model.vehicleId} task={task} size={36}/></Box>;
  const row=(index:number,label:string,detail?:string)=>{
    const now=index===currentIndex;
    return <Box component="li" key={index}>
      <ButtonBase ref={now?(node:HTMLButtonElement|null)=>node?.scrollIntoView({block:'center'}):undefined} aria-current={now?'step':undefined} onClick={()=>pick(index)}
        sx={theme=>({width:'100%',minHeight:48,justifyContent:'flex-start',textAlign:'left',gap:1.75,fontSize:16,color:now?'text.primary':'text.secondary',fontWeight:now?700:400,
          ...now&&{mx:-2.5,px:2.5,width:'calc(100% + 40px)',...soft('primarySoft')(theme)}})}>
        <TickIcon state={saved(index)?'on':'off'} aria-label={saved(index)?'Saved':undefined} sx={{color:saved(index)||now?'primary.main':'text.secondary'}}/>
        {detail&&jobIcon(steps[index].procedure.id,now)}
        <Box component="span" sx={{display:'flex',flexDirection:'column',py:.5}}><span>{label}</span>
          {detail&&<Box component="span" sx={{fontSize:13,fontWeight:400}}>{detail}</Box>}</Box>
      </ButtonBase>
    </Box>;
  };
  const heading=(title:string)=><Typography component="h3" sx={{fontSize:13,fontWeight:650,color:'text.secondary',pt:'14px',pb:'4px'}}>{title}</Typography>;
  // A lift-once service (mockup r2 02): grouped by what the car is doing, one row per job in each group. A job with several
  // screens in a group says which; the row opens the job's first unsaved screen there.
  // An organized visit (work.plan): every screen in run order, in runs of the car's state, each named by its action with
  // its job beneath.
  const organized=steps.some(row=>row.finishes)||model.status==='finished'&&steps.some(row=>row.phase);
  const runs=organized?steps.reduce<{phase:RunPhase;indexes:number[]}[]>((all,row,index)=>{
    const phase=row.phase??'before';
    if(all.at(-1)?.phase===phase)all.at(-1)!.indexes.push(index);else all.push({phase,indexes:[index]});
    return all;
  },[]):[];
  const jobNames=(index:number)=>{
    const row=steps[index];
    const ids=[...new Set([row.procedure.id,...(row.covers??[]).map(item=>item.procedure.id)])];
    return model.tasks.filter(task=>ids.includes(task.procedure.id)).map(task=>jobLabel(task.procedure)).join(', ');
  };
  const phased=!organized&&steps.some(row=>row.phase);
  const byPhase=phased?(['before','raised','after'] as const).map(phase=>{
    const jobs:{id:string;indexes:number[]}[]=[];
    steps.forEach((row,index)=>{
      if(row.phase!==phase)return;
      const last=jobs.at(-1);
      if(last?.id===row.procedure.id)last.indexes.push(index);else jobs.push({id:row.procedure.id,indexes:[index]});
    });
    return {phase,jobs};
  }).filter(group=>group.jobs.length):[];
  const jobRow=({indexes}:{indexes:number[]})=>{
    const first=steps[indexes[0]];
    const progress=jobProgress(steps,indexes[0]);
    const here=indexes.includes(currentIndex);
    const open=here?currentIndex:indexes.find(index=>!saved(index))??indexes[0];
    const detail=indexes.length===progress.total?(here&&indexes.length>1?`Step ${jobProgress(steps,currentIndex).at} of ${progress.total}`:undefined)
      :here?`Step ${jobProgress(steps,currentIndex).at} of ${progress.total}`
      :indexes.length===1?runStepLabel(model,first)
      :`Steps ${progress.at} to ${progress.at+indexes.length-1} of ${progress.total}`;
    const done=indexes.every(saved);
    return <Box component="li" key={indexes[0]}>
      <ButtonBase ref={here?(node:HTMLButtonElement|null)=>node?.scrollIntoView({block:'center'}):undefined} aria-current={here?'step':undefined} onClick={()=>pick(open)}
        sx={theme=>({width:'100%',minHeight:48,justifyContent:'flex-start',textAlign:'left',gap:1.75,fontSize:16,color:here?'text.primary':'text.secondary',fontWeight:here?700:550,
          ...here&&{mx:-2.5,px:2.5,width:'calc(100% + 40px)',...soft('primarySoft')(theme)}})}>
        <TickIcon state={done&&!here?'on':'off'} aria-label={done&&!here?'Saved':undefined} sx={{color:done||here?'primary.main':'text.secondary'}}/>
        {jobIcon(first.procedure.id,here)}
        <Box component="span" sx={{display:'flex',flexDirection:'column',py:.5}}><span>{jobLabel(first.procedure)}</span>
          {detail&&<Box component="span" sx={{fontSize:13,fontWeight:400}}>{detail}</Box>}</Box>
      </ButtonBase>
    </Box>;
  };
  return <>
    <Sheet name="steps" open={open} close={close} title={model.status==='finished'?'Visit steps':visitName} actions={<>
      {/* Finish is the main action only once the run reaches its last screen (owner review 2026-12-12). */}
      <Button variant={currentIndex>=steps.length-1?'contained':'outlined'} onClick={review} sx={{flex:1}}>
        {editing?'Review changes':model.status==='finished'?'Review':'Review and finish'}
      </Button>
    </>}>
      {current&&<Button onClick={()=>setTools(true)} sx={{px:0}}>Tools and specs</Button>}
      {organized?runs.map(group=><Box key={group.indexes[0]}>
        {heading(phaseNames[group.phase])}
        <Box component="ol" sx={{m:0,p:0,listStyle:'none'}}>{group.indexes.map(index=>row(index,stepLabel(model,steps[index]),model.tasks.length>1?jobNames(index):undefined))}</Box>
      </Box>)
      :phased?byPhase.map(group=><Box key={group.phase}>
        {heading(phaseNames[group.phase])}
        <Box component="ol" sx={{m:0,p:0,listStyle:'none'}}>{group.jobs.map(jobRow)}</Box>
      </Box>):model.tasks.map(({procedure})=>{
        const entries=steps.flatMap((row,index)=>row.procedure.id===procedure.id?[{row,index}]:[]);
        const phases=guidePhases(model.vehicleId,procedure);
        const grouped=phases.map(phase=>({
          title:phase.title,entries:entries.filter(({row})=>phase.steps.some(step=>step.id===row.step.id)),
        })).filter(group=>group.entries.length);
        const remaining=entries.filter(entry=>!grouped.some(group=>group.entries.includes(entry)));
        const groups=remaining.length?[...grouped,{title:'',entries:remaining}]:grouped;
        return <Box key={procedure.id}>
          {model.tasks.length>1&&<Stack direction="row" alignItems="center" gap={1.5} sx={{pt:1.5}}>{jobIcon(procedure.id,false)}<Typography component="h3" sx={{fontSize:16,fontWeight:700}}>{jobLabel(procedure)}</Typography></Stack>}
          {groups.map(group=><Box key={group.title}>
            {group.title&&heading(group.title)}
            <Box component="ol" sx={{m:0,p:0,listStyle:'none'}}>
              {group.entries.map(({row:item,index})=>row(index,stepLabel(model,item)))}
            </Box>
          </Box>)}
        </Box>;
      })}
    </Sheet>
    <Sheet name="tools" open={tools} close={()=>setTools(false)} title="Tools and specs">
      {current&&<ProcedureDetails working item={current.procedure} vehicle={model.vehicleId}/>}
    </Sheet>
  </>;
}

/** The research steps, one tap away, for doing the job without the walkthrough. */
function ProcedureReference({item,vehicle}:{item:Procedure;vehicle:Session['vehicleId']}){
  return <Disclosure title="Steps and specs"><Stack gap={1.5}>
    <ProcedureSteps item={item} vehicle={vehicle}/>
    <ProcedureDetails working item={item} vehicle={vehicle}/>
  </Stack></Disclosure>;
}

/** What the last service used, which a record field can take in one tap (never filled in without the owner choosing it). */
function savedSuggestion(data:Overview,procedureId:string,fieldId:string){
  const parts:Record<string,SupplyKey>={oil:'oil-filter','oil-filter':'oil-filter','engine-filter':'engine-filter','air-check':'engine-filter','cabin-filter':'cabin-filter',plugs:'spark-plugs'};
  const fluids:Record<string,SupplyKey>={cvt:'cvt-fluid',diff:'diff-fluid','brake-fluid':'brake-fluid','engine-coolant':'engine-coolant',transaxle:'transaxle-fluid'};
  const key=fieldId==='oil-grade'?'engine-oil':fieldId==='filter-part'?parts[procedureId]:fieldId==='fluid'?fluids[procedureId]:undefined;
  const used=key&&lastUsed(data.sessions,data.vehicle.id,key);
  if(!key||!used)return null;
  return {name:supplyNames[key],value:used.item.name};
}

/** Research evidence fields for a recorded or shop task (procedure.record), saved in work.recordFields. Nothing is prefilled. */
function RecordFields({model,data,procedure,edit,viewOnly}:{model:Session;data:Overview;procedure:Procedure;edit:(update:(work:Work)=>Work)=>void;viewOnly:boolean}){
  const fields=procedure.record??[];
  const values=model.work.recordFields[procedure.id]??{};
  const primary=fields.filter((field,i)=>i<4||field.required);
  const rest=fields.filter(field=>!primary.includes(field));
  const [more,setMore]=useState(()=>rest.some(field=>Object.hasOwn(values,field.id)));
  const [typed,setTyped]=useState<Record<string,{value:number|null;error:string}>>({});
  if(!fields.length)return null;
  const store=(field:RecordField,value:Work['recordFields'][string][string]|undefined)=>edit(work=>{
    const own={...(work.recordFields[procedure.id]??{})};
    if(value===undefined)delete own[field.id];else own[field.id]=value;
    const {[procedure.id]:_old,...others}=work.recordFields;
    return {...work,recordFields:Object.keys(own).length?{...others,[procedure.id]:own}:others};
  });
  const input=(field:RecordField)=>{
    const value=values[field.id];
    if(field.kind==='yes-no')return <Box key={field.id} sx={{gridColumn:'1 / -1'}}>
      <Typography variant="body2" fontWeight={650} id={`${procedure.id}-${field.id}`}>{field.label}</Typography>
      <Box role="group" aria-labelledby={`${procedure.id}-${field.id}`} sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1,mt:.5,maxWidth:320}}>
        {([true,false] as const).map(choice=><Button key={String(choice)} disabled={viewOnly} aria-pressed={value===choice} variant={value===choice?'contained':'outlined'}
          sx={{minHeight:48,...(value!==choice&&{borderColor:'divider',color:'text.primary'})}} onClick={()=>store(field,value===choice?undefined:choice)}>{choice?'Yes':'No'}</Button>)}
      </Box>
    </Box>;
    if(field.kind==='number'){
      const local=typed[field.id];
      // Torque is entered in ft-lbs and kept in N·m, the manufacturer's unit (owner, 2026-12-08).
      const torque=field.unit==='N·m';
      const shown=(nm:number)=>Number(ftlb(nm));
      return <Box key={field.id} minWidth={0} sx={field.label.length>18?{gridColumn:{xs:'1 / -1',sm:'auto'}}:undefined}>
        <NumberField label={field.label} unit={torque?'ft-lbs':field.unit||undefined} decimal compact disabled={viewOnly}
          min={torque&&field.min!==undefined?shown(field.min):field.min} max={torque&&field.max!==undefined?shown(field.max):field.max}
          value={local?local.value:typeof value==='number'?torque?shown(value):value:null}
          set={next=>{
            const stored=next!==null&&torque?Math.round(next/0.737562*10)/10:next;
            const error=stored===null?'':recordValueError(field,stored)??'';
            setTyped(current=>({...current,[field.id]:{value:next,error}}));
            if(!error)store(field,stored===null?undefined:stored);
          }}/>
        {local?.error&&<Typography variant="caption" color="error.main">{local.error}</Typography>}
      </Box>;
    }
    const suggestion=savedSuggestion(data,procedure.id,field.id);
    return <Box key={field.id} sx={{gridColumn:'1 / -1'}}>
      <TextField fullWidth label={field.label} disabled={viewOnly} value={typeof value==='string'?value:''}
        onChange={event=>store(field,event.target.value.trim()?event.target.value:undefined)} slotProps={{htmlInput:{maxLength:200}}}/>
      {!viewOnly&&suggestion&&value!==suggestion.value&&<Button size="small" onClick={()=>store(field,suggestion.value)} sx={{minHeight:36,textTransform:'none'}}>Use {suggestion.value}</Button>}
    </Box>;
  };
  return <Box>
    <Typography component="h2" variant="subtitle1" fontWeight={750} mb={.75}>Details</Typography>
    <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1.25}}>
      {primary.map(input)}
      {more&&rest.map(input)}
    </Box>
    {rest.length>0&&<Button onClick={()=>setMore(!more)} aria-expanded={more} sx={{mt:.5,minHeight:48}}>{more?'Fewer details':`More details (${rest.length})`}</Button>}
  </Box>;
}

function RecordedTask({model,data,current,mode,viewOnly,editing,photos,flush,refresh,edit,heading,position}:{model:Session;data:Overview;current:ReturnType<typeof journeySteps>[number];
  mode:ReturnType<typeof modeOf>;viewOnly:boolean;editing:boolean;photos:Photo[];flush:()=>Promise<boolean>;refresh:()=>Promise<unknown>;edit:(update:(work:Work)=>Work)=>void;
  heading:React.RefObject<HTMLHeadingElement|null>;position:string}){
  const {procedure}=current;
  const state=model.work.taskStates[procedure.id];
  const step=procedure.steps[0];
  // Tire, wheel-area and rotation results carry positional identity; a recorded task keeps its note on the session instead.
  const storable=step.id!==tireStep&&!wheelPart(step.id)&&step.id!=='rotation-map';
  const found=model.work.results[current.key]??emptyResult();
  const shopOnly=model.tasks.every(task=>task.mode==='professional');
  const rotation=step.id==='rotation-map';
  // A job with a guide, done without it: the quick card (round 4 frame B4).
  const quick=mode==='record'&&!rotation&&quickSteps(model,procedure).length>0;
  const shopList=mode==='professional'&&!viewOnly?guidedTask(model.vehicleId,procedure.id)?.shop??[]:[];
  const setResult=(patch:Partial<Result>)=>edit(work=>({...work,results:{...work.results,[current.key]:{...(work.results[current.key]??emptyResult()),...patch}}}));
  const change=<K extends keyof Work>(key:K,value:Work[K])=>edit(work=>({...work,[key]:value}));
  // Every task at the shop: the shop is the session's. Mixed DIY + shop: the shop belongs to this task only.
  const setShop=(name:string)=>shopOnly?change('provider',name):edit(work=>{
    const {[procedure.id]:_old,...others}=work.taskProviders;
    return {...work,taskProviders:name?{...others,[procedure.id]:name}:others};
  });
  return <Stack gap={1.75} sx={{pt:1.5}} data-position={position}>
    <Typography component="h1" ref={heading} tabIndex={-1} sx={{fontSize:26,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.15,scrollMarginTop:90,outline:'none'}}>{jobLabel(procedure)}</Typography>
    {rotation?(model.status==='draft'&&<RotationWorkspace session={model} data={data} embedded/>):
      <>
        {shopList.length>0&&<Box>
          <Typography component="h2" variant="subtitle1" fontWeight={750}>At the shop</Typography>
          <Box component="ul" sx={{m:0,pl:2.5}}>{shopList.map(line=><Typography component="li" variant="body2" key={line} mb={.4}>{line}</Typography>)}</Box>
        </Box>}
        {quick?<QuickCard session={model} procedure={procedure} readOnly={viewOnly}/>:
          mode==='record'&&procedure.skill!=='Owner record'&&<ProcedureReference item={procedure} vehicle={model.vehicleId}/>}
        {mode==='professional'&&procedure.specs.length>0&&<Disclosure title="Reference images and specs"><Stack gap={1.5}>
          <ProcedureSteps item={procedure} vehicle={model.vehicleId}/>
          <ProcedureDetails working item={procedure} vehicle={model.vehicleId}/>
        </Stack></Disclosure>}
        {mode==='record'&&!quick&&<GuideManual vehicle={model.vehicleId} item={procedure}/>}
      </>}
    <Box role="group" aria-label="Result" sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1}}>
      {editing?(procedure.id==='rotate'?<Typography variant="body2">{workStatus[state??'pending']}</Typography>:
        <>{(['done','deferred'] as const).map(outcome=><Button key={outcome} aria-pressed={state===outcome} variant={state===outcome?'contained':'outlined'}
          onClick={()=>edit(work=>withTaskState(model,work,procedure.id,outcome))}>{workStatus[outcome]}</Button>)}</>):
        <Button disabled={viewOnly} aria-pressed={state==='done'} variant={state==='done'?'contained':'outlined'} color="success" sx={{minHeight:50}}
          onClick={()=>edit(work=>state==='done'?withTaskState(model,work,procedure.id,'pending'):decideJob(model,work,procedure.id,'done'))}>Work completed</Button>}
    </Box>
    {state==='deferred'&&model.work.reasons[procedure.id]&&<Typography variant="body2" color="text.secondary">{model.work.reasons[procedure.id]}</Typography>}
    {!rotation&&state!=='deferred'&&<RecordFields model={model} data={data} procedure={procedure} edit={edit} viewOnly={viewOnly}/>}
    {procedure.action==='inspect'&&storable&&state==='done'&&<Box>
      <Typography variant="subtitle2" mb={.5}>Condition <Typography component="span" variant="caption" color="text.secondary">optional</Typography></Typography>
      <Box role="group" aria-label="Condition" sx={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:1}}>
        {(['green','yellow','red'] as const).map(value=>{
          const selected=found.status===value;
          return <Button key={value} disabled={viewOnly} aria-pressed={selected} variant={selected?'contained':'outlined'} sx={{minHeight:48,lineHeight:1.2,px:1}}
            color={value==='green'?'success':value==='yellow'?'warning':'error'}
            onClick={()=>setResult({status:selected?'gray':value})}>{conditions[value].mark} {conditions[value].label}</Button>;
        })}
      </Box>
    </Box>}
    {mode==='professional'&&<Stack direction={{xs:'column',sm:'row'}} gap={1.5}>
      <TextField label="Shop" value={shopOnly?model.work.provider:model.work.taskProviders[procedure.id]??''} disabled={viewOnly} onChange={event=>setShop(event.target.value)} slotProps={{htmlInput:{maxLength:120}}} sx={{flex:1}}/>
      {shopOnly&&<TextField select label="Shop type" disabled={viewOnly} value={model.work.performedBy==='Dealership'?'Dealership':'Independent shop'}
        onChange={event=>change('performedBy',event.target.value as Work['performedBy'])} sx={{minWidth:170}}>
        <MenuItem value="Independent shop">Independent shop</MenuItem><MenuItem value="Dealership">Dealership</MenuItem>
      </TextField>}
    </Stack>}
    {mode!=='guided'&&(storable?<TextField label="Notes" multiline minRows={2} disabled={viewOnly} value={found.notes} onChange={event=>setResult({notes:event.target.value})} slotProps={{htmlInput:{maxLength:5000}}}/>:
      <TextField label="Notes" multiline minRows={2} disabled={viewOnly} value={model.work.notes} onChange={event=>change('notes',event.target.value)} slotProps={{htmlInput:{maxLength:10000}}}/>)}
    <PhotoPanel row={model} existing={photos} location={{task:procedure.id,step:servicePhotoStep,position:'Vehicle'}} readOnly={viewOnly||editing} ready={flush} refresh={refresh}/>
    {mode==='professional'&&<PhotoPanel row={model} existing={photos} readOnly={viewOnly||editing} ready={flush} refresh={refresh}/>}
  </Stack>;
}

/** The jobs a step belongs to, on one line so the step isn't pushed down: when they don't fit a phone, the first by name and the rest a tap away. */
function JobNames({names}:{names:string[]}){
  const [open,setOpen]=useState(false);
  const sx={fontSize:14,lineHeight:1.4,py:1.25,color:'success.main',fontWeight:650,flex:'1 1 50%',minWidth:0} as const;
  const all=names.join(' + ');
  // Up to 38 letters fit beside Skip on a 360 px phone.
  if(names.length<2||all.length<=38)return <Typography sx={sx}>{all}</Typography>;
  return <>
    <ButtonBase aria-expanded={open} aria-label={all} onClick={()=>setOpen(!open)} sx={{...sx,display:{xs:'block',sm:'none'},textAlign:'left',borderRadius:1,
      ...!open&&{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}}>{open?all:`${names[0]} + ${names.length-1} more`}</ButtonBase>
    <Typography sx={{...sx,display:{xs:'none',sm:'block'}}}>{all}</Typography>
  </>;
}
