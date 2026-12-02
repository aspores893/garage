'use client';
import { useRef,useState } from 'react';
import { useMutation,useQuery } from '@tanstack/react-query';
import { ArrowBack,ArrowForward,CheckCircleOutline,ExpandMore,FlagOutlined,PictureAsPdfOutlined } from '@mui/icons-material';
import { Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,Checkbox,CircularProgress,Dialog,DialogActions,DialogContent,DialogTitle,Divider,FormControlLabel,MenuItem,Paper,Stack,TextField,Typography } from '@mui/material';
import { conditions,emptyResult,entry,profiles,type Condition,type Entry,type Photo,type ReportItem,type Result,type Session,type Work } from '../domain/model';
import {sources} from '../content/sources';
import { fieldGuide } from '../content/field-guide';
import { resettable } from '../domain/schedule';
import { recordStep,walkthroughSteps,withTaskState } from '../domain/walkthrough';
import { type Details,type Overview,formatMiles,request } from './api';
import { Confirm,Message,NumberField,PageTitle,Panel } from './common';
import { useDraft } from './draft';
import { PhotoPanel,ServicePhotos } from './photos';
import { GuideVisuals,ProcedureDetails } from './planner';
import { reportRows } from '../server/report-rows';
import {RotationWorkspace} from './rotation';
import {TireInspectionWorkspace} from './tire-inspection';
import {WheelAreaWorkspace} from './wheel-area';
import {wheelCondition,wheelInstance,wheelPart} from '../domain/wheel-area';
import {applicablePressures,cornerAt,tireCondition,tireInstance,tireStep,tireTarget} from '../domain/tire-inspection';
import {positionLabel,workStatus} from '../domain/labels';
import {corners,cornerNames,pattern} from '../domain/rotation';

export function SessionView({id,data,close,refresh}:{id:string;data:Overview;close:()=>void;refresh:()=>Promise<unknown>}){
  const saved=useQuery({queryKey:['session',id],queryFn:()=>request<Details>(`vehicle/${data.vehicle.id}/sessions/${id}`)});
  if(saved.isPending)return <CircularProgress aria-label="Loading service session"/>;
  if(saved.error)return <Stack gap={2}><Message error={saved.error}/><Button onClick={close}>Back</Button></Stack>;
  return <Workspace key={id} data={data} initial={saved.data.session} history={data.sessions} entries={data.entries} photos={saved.data.photos} reports={saved.data.reports} close={close} refresh={async()=>{await saved.refetch();await refresh();}}/>;
}
function readingAdvice(vehicle:Session['vehicleId'],task:string,readings:Result['readings']){
  const lines:string[]=[];
  if(task==='tires'){
    const depths=['inner','center','outer'].flatMap(key=>readings[key]===undefined?[]:[readings[key]]);
    if(depths.length)lines.push(Math.min(...depths)<=2?'At least one groove is at or below the 2/32 in replacement threshold.':'Tread readings are above 2/32 in. Check for uneven wear and sidewall damage.');
  }
  if(task==='brakes'){
    const pads=[readings.inner,readings.outer].filter(n=>n!==undefined);
    if(vehicle==='camry'&&pads.length)lines.push(Math.min(...pads)<=1?'A pad is at or below Toyota’s 1.0 mm wear limit.':'Measured lining is above Toyota’s 1.0 mm wear limit.');
    if(readings.rotor!==undefined)lines.push('Compare rotor thickness with the minimum stamped on the rotor or listed in the factory manual.');
  }
  if(task==='battery'&&readings.cca!==undefined)lines.push('Compare measured CCA with the rating on the battery and the tester’s verdict.');
  if(task==='battery'&&vehicle==='camry'&&readings.volts!==undefined)lines.push(`${readings.volts<12?'Below':'At or above'} Toyota’s 12.0 V reference. This comparison requires Toyota’s open-voltage test conditions.`);
  return lines;
}
function WheelMap({session,current,procedureId,goStep,steps}:{session:Session;current:string;procedureId:string;goStep:(n:number)=>void;steps:ReturnType<typeof walkthroughSteps>}){
  const positions=['Left front','Right front','Left rear','Right rear'];
  if(!positions.includes(current))return null;
  return <Box aria-label="Vehicle wheel positions" sx={{display:'grid',gridTemplateColumns:'1fr 74px 1fr',gap:.7,alignItems:'center',maxWidth:360,mx:'auto'}}>
    {positions.map((position,i)=>{
      const target=steps.findIndex(step=>step.procedure.id===procedureId&&step.position===position);
      const saved=target>=0&&session.work.results[steps[target].key]?.done;
      return <Button key={position} size="small" variant={current===position?'contained':'outlined'} color={saved?'success':'primary'} aria-pressed={current===position} onClick={()=>target>=0&&goStep(target)} sx={{gridColumn:i%2===0?1:3,gridRow:i<2?1:3,minHeight:42}}>{position}{saved?' ✓':''}</Button>;
    })}
    <Box aria-hidden sx={{gridColumn:2,gridRow:'1 / 4',height:112,border:'2px solid',borderColor:'divider',borderRadius:'34% 34% 25% 25%',position:'relative','&::before':{content:'"FRONT"',position:'absolute',top:6,width:'100%',textAlign:'center',fontSize:9,color:'text.secondary'}}}/>
  </Box>;
}
function Workspace({initial,data,history,entries,photos,reports,close,refresh}:{initial:Session;data:Overview;history:Session[];entries:Entry[];photos:Photo[];reports:ReportItem[];close:()=>void;refresh:()=>Promise<unknown>}){
  const draft=useDraft(initial);
  const {model,edit,status,flush}=draft;
  const [removing,setRemoving]=useState(false);
  const [includePhotos,setIncludePhotos]=useState(false);
  const [includeCosts,setIncludeCosts]=useState(true);
  const [detailed,setDetailed]=useState(true);
  const [preview,setPreview]=useState(false);
  const [reportId,setReportId]=useState(()=>crypto.randomUUID());
  const [review,setReview]=useState(model.status==='finished');
  const [editing,setEditing]=useState(false);
  const [finishing,setFinishing]=useState(false);
  const [outline,setOutline]=useState(false);
  const [wake,setWake]=useState<WakeLockSentinel|null>(null);
  const [wakeError,setWakeError]=useState('');
  const [showNotes,setShowNotes]=useState(false);
  const [showPhotos,setShowPhotos]=useState(false);
  const [showReference,setShowReference]=useState(false);
  const [defer,setDefer]=useState(false);
  const [reason,setReason]=useState('');
  const [validationMessage,setValidationMessage]=useState('');
  const [findingCreated,setFindingCreated]=useState(false);
  const stepHeading=useRef<HTMLHeadingElement>(null);
  const steps=walkthroughSteps(model);
  const [readCursor,setReadCursor]=useState<number|null>(null);
  const index=Math.min(model.status==='finished'&&!editing?(readCursor??model.work.cursor):model.work.cursor,steps.length-1);
  const current=steps[index];
  const selectedKey=current.key;
  const spatial=current.step.id==='rotation-map';
  const tireCorner=current.step.id===tireStep?cornerAt(current.position):undefined;
  const component=wheelPart(current.step.id);
  const findingComponent=component?current.step.id:current.procedure.id;
  const following=steps.findIndex((item,i)=>i>index&&model.work.taskStates[item.procedure.id]!=='deferred');
  const destination=following<0?index:following;
  const found=model.work.results[selectedKey]??emptyResult();
  const consumables=data.setup?.verifiedSupplies;
  const oilSelection=consumables?.['engine-oil']?.identifier;
  const filterSelection=consumables?.['oil-filter']?.identifier;
  const legacyPressure=data.setup?applicablePressures(data.setup):null;
  const storedPressure=(current.position.toLowerCase().includes('front')?legacyPressure?.frontPsi:legacyPressure?.rearPsi)??null;
  const guide=fieldGuide(model.vehicleId,current.procedure);
  const resolved=model.tasks.filter(({procedure})=>['done','skipped','deferred'].includes(model.work.taskStates[procedure.id])).length;
  const change=<K extends keyof Work>(key:K,value:Work[K])=>edit(work=>({...work,[key]:value}));
  const changeResult=(fn:(value:Result)=>Result)=>edit(work=>({...work,results:{...work.results,[selectedKey]:fn(work.results[selectedKey]??emptyResult())}}));
  const viewOnly=model.status==='finished'&&!editing;
  const isInspection=current.procedure.action==='inspect';
  const state=model.work.taskStates[current.procedure.id];
  const conditionSelected=Object.hasOwn(model.work.results,selectedKey) && (found.status!=='gray'||found.done);
  const hasWheelMap=['Left front','Right front','Left rear','Right rear'].includes(current.position);
  const requiredMeasurementsComplete=current.step.measures.filter(metric=>metric.required).every(metric=>Object.hasOwn(found.readings,metric.id));
  const instance=component?wheelInstance(model,component,current.position):tireCorner?tireInstance(model,current.position):undefined;
  const existingFinding=entries.some(row=>{
    if(row.kind!=='issue'||row.state==='Resolved'||row.component!==findingComponent)return false;
    if(!instance)return row.position===current.position;
    const observed=row.linkedSessionId===model.id?model:history.find(item=>item.id===row.linkedSessionId);
    if(!observed)return false;
    return instance===(component?wheelInstance(observed,component,row.position):tireInstance(observed,row.position));
  });
  const repeatedPosition=steps.slice(0,index).some(row=>row.procedure.id===current.procedure.id&&row.step.id===current.step.id);
  const concerningReading=current.step.measures.some(metric=>{
    const value=found.readings[metric.id];
    return value!==undefined&&((current.procedure.id==='tires'&&['inner','center','outer'].includes(metric.id)&&value<=2)||
      (model.vehicleId==='camry'&&current.procedure.id==='brakes'&&['inner','outer'].includes(metric.id)&&value<=1));
  });
  const previous=[...history].filter(row=>row.id!==model.id&&row.status==='finished'&&row.work.date<=model.work.date&&row.work.results[selectedKey]?.done)
    .sort((a,b)=>b.work.date.localeCompare(a.work.date))[0];
  const previousResult=previous?.work.results[selectedKey];
  const createFinding=useMutation({mutationFn:async()=>{
    if(!await flush())throw new Error('Save this inspection before adding a finding.');
    const row=entry.parse({id:crypto.randomUUID(),vehicleId:model.vehicleId,kind:'issue',title:[component?current.step.label:current.procedure.id==='cv'?'CV boot':current.procedure.id==='tires'?'Tire':current.procedure.id==='brakes'?'Brake inspection':current.step.label,positionLabel(current.position)].filter(Boolean).join(' — '),date:model.work.date,
      odometer:model.work.odometer,notes:[found.notes,found.followUp].filter(Boolean).join('\n'),state:found.status==='red'?'Open':'Monitor',component:findingComponent,
      position:current.position,quantity:null,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0,linkedSessionId:model.id,resolvedOn:''});
    return request(`vehicle/${model.vehicleId}/entries`,'PUT',row);
  },onSuccess:async()=>{setFindingCreated(true);await refresh();}});
  function showStep(){
    setValidationMessage('');setFindingCreated(false);setShowNotes(false);setShowPhotos(false);setShowReference(false);setReview(false);
    window.scrollTo({top:0});
    requestAnimationFrame(()=>stepHeading.current?.focus({preventScroll:true}));
  }
  function showReview(){
    setReview(true);setOutline(false);window.scrollTo({top:0});
  }
  function goStep(to:number){
    const cursor=Math.max(0,Math.min(steps.length-1,to));
    if(viewOnly)setReadCursor(cursor);
    else if(cursor!==index)edit(work=>({...work,cursor,tirePhase:undefined}));
    showStep();
  }
  function advance(){
    if(viewOnly){
      if(index===steps.length-1)showReview();else goStep(index+1);
      return;
    }
    if(spatial)return;
    if(tireCorner||component){
      edit(work=>{
        const value=work.results[selectedKey]??emptyResult();
        const status=component?wheelCondition(model.vehicleId,current.step,component,current.position,value):tireCondition(model.vehicleId,value,tireTarget(model,tireCorner!));
        const result={...value,status};
        return recordStep(model,{...work,tirePhase:undefined,results:{...work.results,[selectedKey]:result}},current,steps,destination);
      });
      if(following<0)showReview();else showStep();
      return;
    }
    if(isInspection && !conditionSelected){
      setValidationMessage('Choose a condition. If you couldn’t check this part, choose Not inspected.');return;
    }
    const missing=current.step.measures.filter(metric=>metric.required&&!Object.hasOwn(found.readings,metric.id));
    if(isInspection&&!['gray','na'].includes(found.status)&&missing.length){
      setValidationMessage(`Enter ${missing.map(metric=>metric.label.toLowerCase()).join(', ')} or choose Not inspected.`);return;
    }
    edit(work=>recordStep(model,work,current,steps,destination));
    if(following<0)showReview();else showStep();
  }
  function chooseCondition(value:Condition){
    setValidationMessage('');
    const quickAdvance=value==='green'&&requiredMeasurementsComplete&&!concerningReading&&!viewOnly;
    edit(work=>{
      const old=work.results[selectedKey]??emptyResult();
      const next={...work,results:{...work.results,[selectedKey]:{...old,status:value,done:value==='gray'||old.done}}};
      if(quickAdvance)return recordStep(model,next,current,steps,destination);
      const task=work.taskStates[current.procedure.id];
      return old.done&&(task==='done'||task==='skipped')?recordStep(model,next,current,steps,work.cursor):next;
    });
    if(quickAdvance){
      if(following<0)showReview();else showStep();
    }
  }
  function moveDeferred(){
    const next=steps.findIndex((step,position)=>position>index && step.procedure.id!==current.procedure.id&&model.work.taskStates[step.procedure.id]!=='deferred');
    edit(work=>withTaskState(model,{...work,cursor:next<0?index:next,
      reasons:{...work.reasons,[current.procedure.id]:reason.trim()}},current.procedure.id,'deferred'));
    setDefer(false);setReason('');
    if(next<0)showReview();else showStep();
  }
  const makeReport=useMutation({mutationFn:async()=>{
    if(!await flush())throw new Error('Save your changes before creating the PDF.');
    return request<{id:string;revision:number}>(draft.path+'/report','POST',{id:reportId,photos:includePhotos,costs:includeCosts,detailed});
  },onSuccess:async()=>{setReportId(crypto.randomUUID());await refresh();}});
  const remove=useMutation({mutationFn:()=>request(draft.path,'DELETE'),onSuccess:()=>{void refresh();close();}});
  const allowedReset=model.vehicleId==='crv'?resettable(model.work.code,model.work.taskStates):model.work.taskStates.reset==='done'?['scheduled']:[];
  const readings=reportRows(model);
  const rotation=model.work.rotation;
  const route=rotation&&pattern(model.vehicleId,rotation.plan.setup);
  return <>
    {review&&<PageTitle title={viewOnly?'Service record':'Session review'}/>}
    <Stack gap={1.25} sx={{maxWidth:!review&&spatial?640:!review&&(tireCorner||component)?850:undefined,mx:'auto'}}>
      <Box>
        <Stack direction="row" alignItems="center" flexWrap="wrap" columnGap={.4}>
          {(model.tasks.length>1||review)&&<Button aria-expanded={outline} onClick={()=>setOutline(!outline)}>Task list{model.tasks.length>1?` (${resolved}/${model.tasks.length})`:''}</Button>}
          <Button onClick={()=>review?showStep():showReview()}>{review?'View steps':'Review session'}</Button>
          <Button onClick={async()=>{
            if(wake)await wake.release();
            const saved=await flush();
            if(saved||status.startsWith('Offline'))close();
          }}>{viewOnly?'Back to history':'Pause'}</Button>
          <Typography role="status" aria-live="polite" variant="caption" color="text.secondary" sx={{ml:'auto'}}>{status==='Pending'?'Saving…':status==='Conflict'?'Changed elsewhere':status}</Typography>
        </Stack>
        {outline&&<Stack>{model.tasks.map(({procedure})=><Button key={procedure.id} sx={{justifyContent:'space-between',gap:1,textAlign:'left'}} onClick={()=>{goStep(steps.findIndex(item=>item.procedure.id===procedure.id));setOutline(false);}}>
          {procedure.title}<Typography variant="caption" color="text.secondary">{workStatus[model.work.taskStates[procedure.id]??'pending']}</Typography>
        </Button>)}</Stack>}
      </Box>
      <Message error={(!draft.conflict&&!status.startsWith('Offline')?draft.error:null)??remove.error??makeReport.error}/>
      {draft.conflict?<Alert severity="warning"><Typography>This session was edited in another tab. Which edits do you want to keep?</Typography>
        <Button onClick={()=>void draft.reconcile(false)}>Use the other edits</Button>{!model.work.inspectionSet&&!model.work.componentInstances&&<Button onClick={()=>void draft.reconcile(true)}>Keep my edits</Button>}</Alert>:
        status==='Save failed'||status.startsWith('Offline')||status==='Device storage unavailable'?<Button onClick={()=>void flush()}>Retry save</Button>:null}
      {review?<><Panel><Stack gap={2}>
        {model.status==='draft'&&resolved!==model.tasks.length&&<Alert severity="info" action={<Button onClick={()=>{
          const next=steps.findIndex(item=>!model.work.taskStates[item.procedure.id]||model.work.taskStates[item.procedure.id]==='pending');
          if(next>=0)goStep(next);
        }}>Continue</Button>}>{model.tasks.length-resolved} {model.tasks.length-resolved===1?'task':'tasks'} remaining</Alert>}
        {viewOnly?<><Typography component="h2" variant="h6">{model.work.code?`Maintenance Minder ${model.work.code}`:model.tasks.length===1?model.tasks[0].procedure.title:'Completed service'}</Typography>
          <Typography>{[model.work.date,formatMiles(model.work.odometer),model.work.performedBy].join(' / ')}</Typography>
          {model.work.cents!==null&&<Typography>Service cost ${(model.work.cents/100).toFixed(2)}</Typography>}
          {model.work.wheelReport&&<Typography>Shop report {model.work.wheelReport}</Typography>}
          {model.work.tireMove&&<Box>
            <Typography variant="subtitle2">Documented tire positions</Typography>
            {corners.map(corner=><Typography key={corner} variant="body2">{cornerNames[corner]} to {cornerNames[model.work.tireMove!.destinations[corner]].toLowerCase()}</Typography>)}
            <Typography variant="body2" color="text.secondary">{model.work.tireMove.reference}</Typography>
          </Box>}
          {model.work.notes&&<Typography sx={{whiteSpace:'pre-wrap'}}>{model.work.notes}</Typography>}
          <Button onClick={()=>setEditing(true)} sx={{alignSelf:'start'}}>Correct record</Button>
        </>:<>
          {editing&&<Alert severity="info">Generate a new PDF to include these corrections.</Alert>}
          <Stack direction={{xs:'column',sm:'row'}} gap={1.5}>
            <TextField label="Service date" type="date" disabled={model.status==='finished'&&!!(model.work.componentInstances||model.work.rotationLoggedAt)} value={model.work.date} onChange={e=>change('date',e.target.value)} slotProps={{inputLabel:{shrink:true}}}/>
            <NumberField label="Odometer" unit="mi" value={model.work.odometer} set={value=>change('odometer',value)}/>
            <TextField select label="Performed by" disabled={model.work.wheelAccess==='shop-report'} value={model.work.performedBy} onChange={e=>change('performedBy',e.target.value as Work['performedBy'])} sx={{minWidth:145}}>
              {['DIY','Dealership','Independent shop','Other'].map(name=><MenuItem value={name} key={name}>{name}</MenuItem>)}
            </TextField>
            <NumberField label="Actual cost" unit="USD" decimal max={1000000} value={model.work.cents===null?null:model.work.cents/100} set={value=>change('cents',value===null?null:Math.round(value*100))}/>
          </Stack>
          {resolved===model.tasks.length&&model.work.odometer===null&&<Typography variant="body2" color="text.secondary">Enter the odometer reading to finish this session.</Typography>}
          <TextField label="Session notes" multiline minRows={2} value={model.work.notes} onChange={e=>change('notes',e.target.value)} slotProps={{htmlInput:{maxLength:10000}}}/>
        </>}
        {!!allowedReset.length&&<Box><Typography fontWeight={750}>Dashboard reset</Typography>{allowedReset.map(reset=><FormControlLabel key={reset} label={reset==='scheduled'?'Maintenance reminder reset':`Reset code ${reset}`} control={<Checkbox disabled={viewOnly} checked={model.work.resets.includes(reset)} onChange={e=>change('resets',e.target.checked?[...model.work.resets,reset]:model.work.resets.filter(item=>item!==reset))}/>}/>)}</Box>}
        {model.status==='draft'&&<Stack direction="row" flexWrap="wrap" gap={1}>
          <Button variant="contained" disabled={finishing||resolved!==model.tasks.length||model.work.odometer===null} onClick={async()=>{setFinishing(true);if(await draft.finish()){await refresh();if(wake)await wake.release();}setFinishing(false);}}>Finish session</Button>
          <Button color="error" onClick={()=>setRemoving(true)}>Remove draft</Button>
        </Stack>}
        {editing&&<Button variant="contained" onClick={async()=>{if(await flush()){setEditing(false);await refresh();}}}>Save corrections</Button>}
      </Stack></Panel>
      {!viewOnly&&<Box><Button onClick={async()=>{
        setWakeError('');
        try{if(wake){await wake.release();setWake(null);}else{const lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>setWake(null),{once:true});setWake(lock);}}
        catch{setWakeError('Screen wake lock is unavailable. Check the display timeout in your device settings.');}
      }}>{wake?'Allow screen sleep':'Keep screen awake'}</Button>{wakeError&&<Typography variant="body2">{wakeError}</Typography>}</Box>}
      <Accordion disableGutters variant="outlined" slotProps={{transition:{unmountOnExit:true}}}>
        <AccordionSummary expandIcon={<ExpandMore/>}>Service photos{photos.some(photo=>photo.kind==='photo')?` (${photos.filter(photo=>photo.kind==='photo').length})`:''}</AccordionSummary>
        <AccordionDetails><ServicePhotos row={model} existing={photos} ready={flush} refresh={refresh}/></AccordionDetails>
      </Accordion>
      <Panel><PhotoPanel row={model} existing={photos} ready={flush} refresh={refresh}/></Panel>
      <Panel><Stack gap={1.6}>
        <Typography component="h2" variant="h5">Inspection report</Typography>
        <Stack direction={{xs:'column',sm:'row'}} flexWrap="wrap">
          <FormControlLabel label="Detailed results" control={<Checkbox checked={detailed} onChange={e=>setDetailed(e.target.checked)}/>}/>
          <FormControlLabel label="Include costs" control={<Checkbox checked={includeCosts} onChange={e=>setIncludeCosts(e.target.checked)}/>}/>
          <FormControlLabel label="Include photos" control={<Checkbox checked={includePhotos} onChange={e=>setIncludePhotos(e.target.checked)}/>}/>
        </Stack>
        <Stack direction="row" gap={1} flexWrap="wrap"><Button variant="contained" startIcon={<PictureAsPdfOutlined/>} disabled={makeReport.isPending} onClick={()=>makeReport.mutate()}>Generate PDF</Button>
          <Button onClick={()=>setPreview(!preview)}>{preview?'Hide summary':'Printable summary'}</Button></Stack>
        {reports.map(report=><Stack key={report.id} direction="row" gap={1} alignItems="center" flexWrap="wrap">
          <Typography fontWeight={700}>Revision {report.revision} / {report.createdAt.slice(0,10)}</Typography>
          <Button href={`/api/report/${report.id}?download`}>Download PDF</Button><Button href={`/api/report/${report.id}`} target="_blank" rel="noreferrer">Open PDF</Button>
        </Stack>)}
      </Stack></Panel>
      {preview&&<Panel><Stack className="print-preview" gap={1.2}><Typography variant="h5" component="h2">Service summary</Typography>
        <Typography>{profiles[model.vehicleId].name} / {model.work.date} / {formatMiles(model.work.odometer)} / {model.work.performedBy}</Typography>
        {model.status==='draft'&&<Typography fontWeight={700}>In progress</Typography>}
        {model.tasks.filter(({procedure})=>procedure.action!=='inspect'||model.work.taskStates[procedure.id]==='deferred').map(({procedure})=><Box key={procedure.id}><Typography>{procedure.title} / {workStatus[model.work.taskStates[procedure.id]??'pending']}</Typography>{model.work.reasons[procedure.id]&&<Typography variant="body2">{model.work.reasons[procedure.id]}</Typography>}</Box>)}
        {rotation&&route&&<Box>{corners.map(c=><Typography key={c} variant="body2">{cornerNames[c]} to {cornerNames[route[c]]} / {['On car','Removed','Moved','Installed','Torqued'][rotation.stages[c]]}</Typography>)}</Box>}
        {readings.map((row,i)=><Box key={i}><Typography fontWeight={700}>{[row.label,positionLabel(row.position),conditions[row.result.status].label].filter(Boolean).join(' / ')}</Typography><Typography variant="body2">{[...(detailed?row.readings:[]),row.result.notes,row.result.followUp].filter(Boolean).join(' / ')}</Typography></Box>)}
        {includeCosts&&model.work.cents!==null&&<Typography>Service cost: ${(model.work.cents/100).toFixed(2)}</Typography>}
        {model.work.notes&&<Typography>{model.work.notes}</Typography>}
        {includePhotos&&photos.filter(photo=>photo.kind==='photo').map(photo=><Box component="figure" key={photo.id} sx={{m:0,breakInside:'avoid'}}><Box component="img" src={`/api/file/${photo.id}/medium`} alt={photo.notes||positionLabel(photo.position)} sx={{maxWidth:'100%',maxHeight:280}}/><figcaption>{[positionLabel(photo.position),photo.date,photo.notes].filter(Boolean).join(' / ')}</figcaption></Box>)}
        <Button sx={{alignSelf:'start','@media print':{display:'none'}}} onClick={()=>window.print()}>Print summary</Button>
      </Stack></Panel>}
      </>:<>
      {spatial?<RotationWorkspace session={model} data={data} refresh={refresh} defer={()=>setDefer(true)}/>:
        tireCorner?<><TireInspectionWorkspace key={tireCorner} session={model} data={data} corner={tireCorner} result={found} photos={photos}
          savePlacard={async values=>{await draft.savePlacard(data.setupRevision,values);await refresh();}}
          phase={model.work.tirePhase??'tread'} setPhase={phase=>change('tirePhase',phase)}
          finding={!existingFinding&&!findingCreated&&['yellow','red'].includes(found.status)?()=>createFinding.mutate():undefined} findingPending={createFinding.isPending} findingError={createFinding.error}
          go={corner=>goStep(steps.findIndex(s=>s.step.id===tireStep&&s.position===cornerNames[corner]))} readOnly={model.status==='finished'}
          update={patch=>edit(work=>{
            const value=work.results[selectedKey]??emptyResult();
            const result={...value,...patch};
            result.status=tireCondition(model.vehicleId,result,tireTarget(model,tireCorner));
            const next={...work,results:{...work.results,[selectedKey]:result}};
            return value.done&&work.taskStates.tires!=='deferred'?recordStep(model,next,current,steps,work.cursor):next;
          })} save={advance} isLast={following<0} nextAtSameCorner={following>=0&&steps[following].position===current.position} flush={flush} refresh={refresh}/>
          {model.status==='draft'&&<Button sx={{alignSelf:'center',minHeight:44}} onClick={()=>setDefer(true)}>Defer tire inspection</Button>}</>:
        component?<><WheelAreaWorkspace key={selectedKey} session={model} current={current} steps={steps} component={component}
          result={found} photos={photos} readOnly={model.status==='finished'} last={following<0} go={goStep}
          update={patch=>edit(work=>{
            const value=work.results[selectedKey]??emptyResult();
            const result={...value,...patch};
            result.status=wheelCondition(model.vehicleId,current.step,component,current.position,result);
            const next={...work,results:{...work.results,[selectedKey]:result}};
            return value.done&&work.taskStates[current.procedure.id]!=='deferred'?recordStep(model,next,current,steps,work.cursor):next;
          })} save={advance} flush={flush} refresh={refresh}
          finding={!existingFinding&&!findingCreated&&['yellow','red'].includes(found.status)?()=>createFinding.mutate():undefined}
          findingPending={createFinding.isPending} findingError={createFinding.error}/>
          {model.status==='draft'&&<Button sx={{alignSelf:'center'}} onClick={()=>setDefer(true)}>Defer {current.procedure.title.toLowerCase()}</Button>}</>:
        <Panel><Stack gap={1.4}>
        <Box>
          {(model.tasks.length>1||current.procedure.steps.length>1)&&<Typography variant="caption" color="text.secondary">{current.procedure.title}{steps.length>1?` / Step ${index+1} of ${steps.length}`:''}</Typography>}
          <Typography component="h1" ref={stepHeading} tabIndex={-1} variant="h4" sx={{scrollMarginTop:90,fontSize:{xs:'1.55rem',sm:'2rem'}}}>{current.step.label}</Typography>
          {!hasWheelMap&&current.step.location!=='Owner-defined'&&<Typography variant="body2" color="text.secondary" mt={.6}>{[positionLabel(current.position),(!repeatedPosition&&(!current.position.endsWith('outer')&&!current.position.endsWith('inner')))&&current.step.location].filter(Boolean).join(' — ')}</Typography>}
        </Box>
        <WheelMap session={model} current={current.position} procedureId={current.procedure.id} goStep={goStep} steps={steps}/>
        {(!repeatedPosition||showReference)&&<Typography>{current.step.instruction}</Typography>}
        {current.step.id==='prepare'&&['oil','oil-filter'].includes(current.procedure.id)&&<Stack direction="row" flexWrap="wrap" gap={1}>
          <Button href={model.vehicleId==='camry'?sources.F.url:guide.url??sources.H.url} target="_blank" rel="noreferrer">Oil change procedure</Button>
          <Button href={model.vehicleId==='camry'?sources.L.url:sources.HT.url} target="_blank" rel="noreferrer">Lift and support points</Button>
        </Stack>}
        {data.setup&&<>{current.procedure.id==='tires'&&<Typography variant="body2" fontWeight={700}>{storedPressure===null?'Check the applicable cold pressure for the fitted tires':`Cold pressure target ${storedPressure} psi`}</Typography>}
          {['oil','oil-filter'].includes(current.procedure.id)&&current.step.id==='prepare'&&(oilSelection||filterSelection)&&
            <Typography variant="body2">Saved for this vehicle {[
              oilSelection,current.procedure.id==='oil-filter'?filterSelection:undefined,
            ].filter(Boolean).join(' / ')}</Typography>}
          {current.procedure.id==='battery'&&(consumables?.['battery-12v']||data.setup.battery)&&<Typography variant="body2">
            {consumables?.['battery-12v']?`Verified battery fitment ${consumables['battery-12v'].identifier}`:`Battery label on file ${data.setup.battery}`}
          </Typography>}</>}
        {repeatedPosition&&!showReference?<Button onClick={()=>setShowReference(true)} sx={{alignSelf:'start'}}>Inspection guide</Button>:
          (!['oil','oil-filter'].includes(current.procedure.id)||current.step.id==='fill'||model.vehicleId==='crv'&&current.step.id==='prepare')&&<GuideVisuals vehicle={model.vehicleId} item={current.procedure} compact scope={guide.figure?'figure':'all'}/>}
        {guide.cues&&isInspection&&(!repeatedPosition||showReference)&&<Box sx={{borderLeft:2,borderColor:'divider',pl:1.25}}>
          <Typography variant="caption" display="block" fontWeight={750} color="success.main">Normal appearance</Typography><Typography variant="body2">{guide.cues[1]}</Typography>
          <Typography variant="caption" display="block" fontWeight={750} color="error.main" mt={.5}>Signs of trouble</Typography><Typography variant="body2">{guide.cues[2]}</Typography>
        </Box>}
        {isInspection&&current.procedure.specs.length>0&&!['tires','brakes'].includes(current.procedure.id)&&<Stack gap={.35}>{current.procedure.specs.map(spec=><Typography variant="body2" fontWeight={700} key={spec.text}>{spec.text}</Typography>)}</Stack>}
        {isInspection&&<>

          {previousResult&&<Typography variant="body2" color="text.secondary">Last inspection ({previous!.work.date}): {conditions[previousResult.status].label}</Typography>}
          {validationMessage&&<Alert severity="warning">{validationMessage}</Alert>}
        </>}
        {current.step.measures.length>0&&<Box>
          <Typography component="h2" variant="h6">Measurements</Typography>
          {current.procedure.id==='brakes'&&model.vehicleId==='camry'&&found.readings.inner===undefined&&found.readings.outer===undefined&&<Typography variant="body2">Toyota pad wear limit: 1.0 mm of friction material.</Typography>}
          {current.procedure.id==='tires'&&repeatedPosition&&found.readings.inner===undefined&&<Typography variant="body2">Replacement threshold: 2/32 in.</Typography>}
        </Box>}
        {!!current.step.measures.length&&<Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,minmax(0,1fr))',lg:'repeat(3,minmax(0,1fr))'},gap:1.3}}>
          {current.step.measures.map(metric=><Stack key={metric.id} gap={.45}>{viewOnly?<TextField label={metric.label+' ('+metric.unit+')'} value={found.readings[metric.id]??''} disabled/>:<NumberField label={metric.id==='after'?'After adjustment':metric.label} unit={metric.unit} min={metric.min} max={metric.max} decimal compact value={found.readings[metric.id]??null}
            set={reading=>changeResult(value=>{const readings={...value.readings};if(reading===null)delete readings[metric.id];else readings[metric.id]=reading;return {...value,readings};})}/>} 

            {previousResult?.readings[metric.id]!==undefined&&<Typography variant="caption" color="text.secondary">Last {previousResult.readings[metric.id]} {metric.unit}{found.readings[metric.id]!==undefined?` / change ${(found.readings[metric.id]-previousResult.readings[metric.id]).toFixed(1)}`:''}</Typography>}
          </Stack>)}
        </Box>}
        {!viewOnly&&current.procedure.id==='tires'&&found.readings.inner!==undefined&&<Button variant="outlined" size="small" onClick={()=>changeResult(value=>({...value,readings:{...value.readings,center:value.readings.inner,outer:value.readings.inner}}))} sx={{alignSelf:'start'}}>Same across this tire</Button>}
        {readingAdvice(model.vehicleId,current.procedure.id,found.readings).map(line=><Typography key={line} variant="body2">{line}</Typography>)}
        {isInspection&&<Box role="group" aria-label="Condition" sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1}}>
          {Object.entries(conditions).map(([value,display])=>{
            const selected=found.status===value&&(value!=='gray'||found.done);
            return <Button key={value} disabled={viewOnly} aria-pressed={selected}
              color={value==='green'?'success':value==='yellow'?'warning':value==='red'?'error':'inherit'}
              variant={selected?'contained':'outlined'} sx={{minHeight:50,lineHeight:1.2}}
              onClick={()=>chooseCondition(value as Condition)}>
              {display.mark} {display.label}{value==='green'&&requiredMeasurementsComplete&&!concerningReading?(index===steps.length-1?' & review':' & next'):''}
            </Button>;
          })}
        </Box>}
        {concerningReading&&found.status==='green'&&<Alert severity="warning">A measurement is at the wear limit. Recheck the reading and your condition choice.</Alert>}

        {isInspection&&['yellow','red'].includes(found.status)&&<Alert severity={found.status==='red'?'error':'warning'} icon={<FlagOutlined/>}>
          <Stack gap={.8}>
            {!viewOnly&&!existingFinding&&!findingCreated&&<TextField label={found.status==='red'?'Repair needed':'What to watch'} value={found.followUp} onChange={e=>changeResult(row=>({...row,followUp:e.target.value}))} slotProps={{htmlInput:{maxLength:500}}}/>}
            {existingFinding||findingCreated?<Typography variant="body2">Open finding on file.</Typography>:<Button variant="outlined" size="small" disabled={createFinding.isPending} onClick={()=>createFinding.mutate()} sx={{alignSelf:'start'}}>Save finding</Button>}
            <Message error={createFinding.error}/>
          </Stack>
        </Alert>}
        {(!repeatedPosition||showReference)&&guide.figure&&guide.photos.length>0&&<GuideVisuals vehicle={model.vehicleId} item={current.procedure} compact scope="photos"/>}
        <Divider/>
        <Stack direction="row" gap={.6} flexWrap="wrap">
          <Button aria-expanded={showNotes} onClick={()=>setShowNotes(!showNotes)}>{found.notes||found.followUp?'Notes':'Add note'}</Button>
          <Button aria-expanded={showPhotos} onClick={()=>setShowPhotos(!showPhotos)}>Photos{photos.some(p=>p.task===current.procedure.id&&p.step===current.step.id&&p.position===current.position)?' added':''}</Button>
          {!viewOnly&&<Button onClick={()=>{setReason(model.work.reasons[current.procedure.id]??'');setDefer(true);}}>
            {state==='deferred'?'Edit deferral':'Defer task'}
          </Button>}
        </Stack>
        {showNotes&&<>
          <TextField multiline minRows={2} label="Step notes" disabled={viewOnly} value={found.notes} onChange={e=>changeResult(value=>({...value,notes:e.target.value}))} slotProps={{htmlInput:{maxLength:5000}}}/>
          {isInspection&&(!['yellow','red'].includes(found.status)||existingFinding||findingCreated||viewOnly)&&<TextField label="Follow-up action" disabled={viewOnly} value={found.followUp} onChange={e=>changeResult(value=>({...value,followUp:e.target.value}))} slotProps={{htmlInput:{maxLength:500}}}/>}
        </>}
        {showPhotos&&<PhotoPanel key={selectedKey} row={model} existing={photos} location={{task:current.procedure.id,step:current.step.id,position:current.position}} ready={flush} refresh={refresh}/>}
        <Accordion disableGutters variant="outlined" key={current.procedure.id}><AccordionSummary expandIcon={<ExpandMore/>}>Tools and service instructions</AccordionSummary>
          <AccordionDetails><ProcedureDetails working item={current.procedure} vehicle={model.vehicleId}/></AccordionDetails>
        </Accordion>
      </Stack></Panel>}
      {(!spatial&&!tireCorner&&!component||viewOnly)&&<Paper variant="outlined" sx={{position:'sticky',bottom:'env(safe-area-inset-bottom, 0px)',p:1,zIndex:10}}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
          <Button startIcon={<ArrowBack/>} disabled={index===0} onClick={()=>goStep(index-1)} sx={{minHeight:50,visibility:index===0?'hidden':undefined}}>Previous</Button>
          <Button variant="contained" endIcon={(viewOnly?index===steps.length-1:following<0)?<CheckCircleOutline/>:<ArrowForward/>} onClick={advance} sx={{minHeight:50}}>
            {viewOnly?(index===steps.length-1?'Review session':'Next step'):following<0?'Save and review':'Save and next'}
          </Button>
        </Stack>
      </Paper>}
      </>}
    </Stack>
    <Dialog open={defer} onClose={()=>setDefer(false)} fullWidth maxWidth="xs">
      <DialogTitle>Defer {current.procedure.title.toLowerCase()}?</DialogTitle>
      <DialogContent><Stack gap={1.5} pt={.5}><Typography variant="body2">Your readings and notes will stay with this session.</Typography>
        <TextField label="Reason (optional)" value={reason} onChange={e=>setReason(e.target.value)} slotProps={{htmlInput:{maxLength:500}}}/>
      </Stack></DialogContent>
      <DialogActions><Button onClick={()=>setDefer(false)}>Cancel</Button><Button variant="contained" onClick={moveDeferred}>Defer task</Button></DialogActions>
    </Dialog>
    <Confirm open={removing} title="Remove this draft?" text="Draft results and notes will be removed. Remove any attached files first. A draft with a saved report cannot be removed."
      close={()=>setRemoving(false)} confirm={()=>remove.mutate()} busy={remove.isPending}/>
  </>;
}
