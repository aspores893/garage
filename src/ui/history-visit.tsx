'use client';
import {UsedStock} from './service-stock';
// Service history: one timeline row per finished visit (imported, shop, DIY) and the visit view for records that
// carry no step results (imported visits, logged past work). Guided sessions keep the full session view.
import { useState,type ReactNode } from 'react';
import { useMutation,useQuery } from '@tanstack/react-query';
import { ChevronRight,DeleteOutline,EditNoteOutlined,EditOutlined,ExpandMore,ReceiptLongOutlined } from '@mui/icons-material';
import { Accordion,AccordionDetails,AccordionSummary,Box,Button,ButtonBase,IconButton,Stack,TextField,Typography } from '@mui/material';
import { localDate,profiles,resultKey,servicePhotoStep,type HistoryImport,type Photo,type Session,type Work } from '../domain/model';
import { workStatus } from '../domain/labels';
import { taskMode } from '../domain/execution';
import { recordedValues,serviceDetails } from '../server/report-rows';
import { type Details,type Overview,request } from './api';
import { Confirm,DelayedSpinner,Message,NumberField,Panel } from './common';
import { useChrome } from './task-page';
import {DashboardPhotos,RemoveVisit,VisitPdf} from './visit-actions';
import { PhotoGallery } from './photos';

// ---------------------------------------------------------------- wording
/** Completed work, as a line in the visit. */
const doneLabels:Record<string,string>={
  'oil-filter':'Oil and filter changed',oil:'Oil changed',rotate:'Tires rotated',
  'cabin-filter':'Cabin air filter replaced','engine-filter':'Engine air filter replaced',plugs:'Spark plugs replaced',
  'engine-coolant':'Engine coolant replaced','brake-fluid':'Brake fluid replaced','pads-replace':'Brake pads or rotors replaced',
  'pads-front':'Front brake pads and rotors replaced','pads-rear':'Rear brake pads and rotors replaced',
  'coolant-drain-fill':'Engine coolant replaced',
  'battery-replace':'12V battery replaced','hv-clean':'Hybrid battery intake filter cleaned',inverter:'Inverter coolant replaced',
  transaxle:'Hybrid transaxle fluid replaced',cvt:'CVT fluid replaced',diff:'Rear differential fluid replaced',
  chassis:'Chassis and body fasteners checked',additive:'Fuel additive added',reset:'Maintenance reminder reset',
};
/** The same work in a one-line summary. */
const summaryNouns:Record<string,string>={
  'oil-filter':'oil and filter',oil:'oil change',rotate:'tire rotation','cabin-filter':'cabin air filter',
  'engine-filter':'engine air filter',plugs:'spark plugs','engine-coolant':'coolant','coolant-drain-fill':'coolant','brake-fluid':'brake fluid',
  'pads-replace':'brake pads','pads-front':'front brakes','pads-rear':'rear brakes','battery-replace':'12V battery','hv-clean':'hybrid battery intake filter',inverter:'inverter coolant',
  transaxle:'transaxle fluid',cvt:'CVT fluid',diff:'rear differential fluid',chassis:'fastener check',additive:'fuel additive',
};
/** What an inspection looked at. */
const checkLabels:Record<string,string>={
  floor:'Floor mats',wipers:'Wipers and washers',lights:'Exterior lights',tires:'Tires and wheels',
  'brake-visual':'Brakes',brakes:'Brakes, measured',hoses:'Brake hoses and lines',steering:'Steering',suspension:'Suspension',
  ball:'Ball joints',cv:'Drive shaft boots',fluids:'Fluid levels','cool-inspect':'Cooling system',exhaust:'Exhaust system',
  fuel:'Fuel lines','fuel-toyota':'Fuel tank straps, vent hoses and cap',underbody:'Underbody','trans-leak':'Transaxle leaks',
  'cabin-check':'Cabin air filter','air-check':'Engine air filter',belt:'Drive belt',battery:'12V battery','hv-inspect':'Hybrid battery intake',
  'awd-check':'AWD driveline',valves:'Valve clearance','idle-check':'Idle speed',
};
const capitalize=(text:string)=>text&&text[0].toUpperCase()+text.slice(1);
/** Lower-case the first letter unless the word is an abbreviation (CVT, AWD). */
const lowerFirst=(text:string)=>/^[A-Z][a-z]/.test(text)?text[0].toLowerCase()+text.slice(1):text;
const normalize=(text:string)=>text.trim().replace(/\s+/g,' ').replace(/\.$/,'').toLowerCase();
const milestoneService=/^(\d{1,3}(?:,\d{3})+|\d+) mile service performed$/;
const checkedText=/^(.+?)\s+checked\.?$/i;
/** Visit-level descriptions that say an inspection happened (results never listed). */
const visitInspections:Record<string,string>={'maintenance inspection completed':'Maintenance inspection','pre-delivery inspection completed':'Pre-delivery inspection'};

export type VisitItem={key:string;label:string;originals:string[];state?:string;visitLevel?:boolean;task?:string;notes?:string};
export type VisitItems={work:VisitItem[];checked:VisitItem[]};

/** The service items of a finished visit, in natural language. Imported visits keep the order of the original record. */
export function visitItems(row:Session):VisitItems{
  const work:VisitItem[]=[],checked:VisitItem[]=[];
  const provenance=row.work.provenance?.items??[];
  // A description can map to several tasks ("Steering/suspension checked"); each keeps that description's place.
  const reasons=new Map(row.tasks.map(task=>[task.procedure.id,task.reason.split('; ')]));
  const order=(id:string)=>{const at=provenance.findIndex(item=>item.task===id||reasons.get(id)?.includes(item.text));return at<0?provenance.length:at;};
  // Visit-level descriptions ("Vehicle serviced", "30,000 mile service performed") carry no task of their own, or a
  // placeholder task when the visit listed nothing else.
  const visitTexts=provenance.filter(item=>item.qualifier==='visit-level').map(item=>item.text);
  const placeholders=new Set(provenance.filter(item=>item.qualifier==='visit-level'&&item.task).map(item=>item.task));
  let general:string|undefined;
  for(const [index,text] of visitTexts.entries()){
    const key=normalize(text);
    const named=key.match(milestoneService);
    if(named)work.push({key:'visit-'+index,label:`${named[1]} mile service`,originals:[text],visitLevel:true});
    else if(visitInspections[key])checked.push({key:'visit-'+index,label:visitInspections[key],originals:[text],visitLevel:true});
    else general??=text;
  }
  const tasks=[...row.tasks].filter(task=>!placeholders.has(task.procedure.id)).sort((a,b)=>order(a.procedure.id)-order(b.procedure.id));
  for(const {procedure} of tasks){
    const id=procedure.id;
    const sources=provenance.filter(item=>item.task===id);
    const state=row.work.taskStates[id];
    const stepNotes=procedure.steps.flatMap(step=>step.positions.map(position=>row.work.results[resultKey(id,step.id,position)]?.notes)).filter(Boolean).join('\n');
    // Values entered on a record-only or shop entry ("Amount added: 3.2 L"), above the notes.
    const entered={...row.work,recordFields:row.work.recordFields??{}};
    const values=(state!=='done'?[]:procedure.action==='inspect'?recordedValues(procedure,entered):serviceDetails({...row,work:entered},procedure)).join('; ');
    const notes=[values,stepNotes].filter(Boolean).join('\n');
    const base={key:id,originals:sources.map(item=>item.text),task:id,notes,...state&&state!=='done'&&{state:workStatus[state]}};
    if(procedure.skill==='Owner record'){
      // Unmapped imported descriptions and owner-defined work keep their own wording.
      const match=procedure.title.match(checkedText);
      if(match)checked.push({...base,label:capitalize(match[1])});
      else work.push({...base,label:capitalize(procedure.title.replace(/\.$/,''))});
      continue;
    }
    if(procedure.action==='inspect'){
      checked.push({...base,label:checkLabels[id]??procedure.title});
      continue;
    }
    const replacedOrCleaned=sources.some(item=>item.qualifier==='replaced-or-cleaned');
    const fullCoolant=id==='engine-coolant'&&procedure.title==='Complete engine coolant replacement';
    const label=fullCoolant?procedure.title:doneLabels[id]??procedure.title;
    work.push({...base,label:replacedOrCleaned&&id==='cabin-filter'?'Cabin air filter replaced or cleaned':label});
  }
  // "Vehicle serviced" says nothing more than the visit itself; it is shown only when the record lists nothing else.
  if(general&&!work.length&&!checked.length)work.push({key:'visit-general',label:capitalize(normalize(general)),originals:[general],visitLevel:true});
  // Visit-level lines first, then work in record order.
  work.sort((a,b)=>Number(!!b.visitLevel)-Number(!!a.visitLevel));
  checked.sort((a,b)=>Number(!!b.visitLevel)-Number(!!a.visitLevel));
  return {work,checked};
}

/** One-line summary such as "Oil and filter, tire rotation, inspection": scheduled work first, then checks, then
 * named milestones and the shop's own wording, capped at three parts so the line never needs clamping. */
export function visitSummary(row:Session){
  const {work,checked}=visitItems(row);
  const scheduled:string[]=[],other:string[]=[];
  if(row.work.code)scheduled.push(`Minder ${row.work.code}`);
  for(const item of work){
    if(item.task==='reset'||item.state)continue;
    if(item.task==='engine-coolant'&&item.label==='Complete engine coolant replacement')scheduled.push('complete engine coolant replacement');
    else if(item.task&&summaryNouns[item.task])scheduled.push(summaryNouns[item.task]);
    else other.push(lowerFirst(item.label));
  }
  const inspected=checked.filter(item=>!item.state);
  if(inspected.length===1&&!scheduled.length&&!other.length)return inspected[0].visitLevel?inspected[0].label:`${inspected[0].label} checked`;
  const parts=[...new Set([...scheduled,...inspected.length?['inspection']:[],...other])];
  if(!parts.length)return work[0]?.label??checked[0]?.label??'Service';
  const shown=parts.length>3?parts.slice(0,3):parts;
  return capitalize(shown.join(', '))+(parts.length>shown.length?` + ${parts.length-shown.length} more`:'');
}

/** The session's shop: its provider, else the shops named per task in a mixed session ("DIY + Shop A"), else ''. */
export function sessionProvider(row:Pick<Session,'work'|'tasks'>){
  if(row.work.provider)return row.work.provider;
  const shops=[...new Set(Object.values(row.work.taskProviders??{}).map(name=>name.trim()).filter(Boolean))];
  if(!shops.length)return '';
  return (row.tasks.some(task=>taskMode(task)!=='professional')?'DIY + ':'')+shops.join(', ');
}
/** Who did the work: the shop when named, otherwise how it was performed. */
export function visitProvider(row:Session){
  const named=sessionProvider(row);
  if(named)return named;
  const mixed=row.tasks.some(task=>taskMode(task)==='professional')&&row.tasks.some(task=>taskMode(task)!=='professional');
  return mixed?'DIY + shop':row.work.performedBy;
}
export const visitMiles=(miles:number|null)=>miles===null?'Mileage not recorded':`${miles.toLocaleString('en-US')} mi`;
const formatDate=(date:string,month:'short'|'long',year=true)=>new Intl.DateTimeFormat('en-US',{month,day:'numeric',...year&&{year:'numeric'},timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
export const longDate=(date:string)=>formatDate(date,'long');
export const shortDate=(date:string,year=true)=>formatDate(date,'short',year);

/** A record with step results (a guided walkthrough) opens in the full session view; everything else opens here. */
export function opensAsVisit(row:Session){
  return !Object.values(row.work.taskEvidence).includes('guided')&&!Object.values(row.work.results).some(result=>result.done);
}
/** The history source by its file ID ("carfax-2026-12"); anything else (including synthetic fixtures) stays generic. */
const sourceName=(sourceId:string|undefined)=>/carfax/i.test(sourceId??'')?'CARFAX':'your history report';
/** Import notes without the internal list of additional task IDs ("Also suspension."). */
const readerNote=(note:string|undefined)=>/^Visit-level/.test(note??'')?'':note?.replace(/\s*Also [\w\s,-]+\.$/,'').trim();
/** The source's own date, provider and mileage, when a correction changed them. */
function listedAs(row:Session,imported:HistoryImport|undefined){
  if(!imported)return '';
  const changed=imported.eventDate!==row.work.date||imported.provider!==row.work.provider||imported.miles!==row.work.odometer;
  return changed?`. Listed there as ${shortDate(imported.eventDate)}, ${imported.provider}, ${visitMiles(imported.miles)}.`:'';
}

// ---------------------------------------------------------------- timeline
export function VisitRow({row,onOpen}:{row:Session;onOpen:()=>void}){
  const muted={variant:'body2',color:'text.secondary',component:'span'} as const;
  return <Box component="li" sx={{borderBottom:1,borderColor:'divider'}}><ButtonBase onClick={onOpen} sx={{
    width:'100%',textAlign:'left',px:{xs:0,sm:1},py:1.25,minHeight:64,
    display:'grid',alignItems:'center',columnGap:{xs:1.25,sm:2},rowGap:.25,
    gridTemplateColumns:{xs:'52px minmax(0,1fr) 20px',md:'64px minmax(0,1fr) minmax(0,240px) 150px 20px'},
    gridTemplateAreas:{xs:'"date summary chev" "date meta chev"',md:'"date summary provider miles chev"'},
    '&:hover':{bgcolor:'action.hover'},'&.Mui-focusVisible':{bgcolor:'action.focus'},
  }}>
    <Typography {...muted} sx={{gridArea:'date',alignSelf:{xs:'start',md:'center'},pt:{xs:.15,md:0},whiteSpace:'nowrap'}}>{shortDate(row.work.date,false)}</Typography>
    <Typography component="span" fontWeight={720} sx={{gridArea:'summary',overflowWrap:'anywhere'}}>{visitSummary(row)}</Typography>
    <Typography {...muted} sx={{gridArea:'meta',display:{md:'none'},overflowWrap:'anywhere',minWidth:0}}>{visitProvider(row)}, {visitMiles(row.work.odometer)}</Typography>
    <Typography {...muted} sx={{gridArea:'provider',display:{xs:'none',md:'block'},overflowWrap:'anywhere',minWidth:0}}>{visitProvider(row)}</Typography>
    <Typography {...muted} sx={{gridArea:'miles',display:{xs:'none',md:'block'},textAlign:'right',whiteSpace:'nowrap'}}>{visitMiles(row.work.odometer)}</Typography>
    <ChevronRight fontSize="small" sx={{gridArea:'chev',color:'text.secondary'}} aria-hidden/>
  </ButtonBase></Box>;
}

/** Finished visits grouped by year, newest first. */
export function VisitTimeline({rows,onOpen}:{rows:Session[];onOpen:(row:Session)=>void}){
  const years=new Map<string,Session[]>();
  for(const row of rows)years.set(row.work.date.slice(0,4),[...(years.get(row.work.date.slice(0,4))??[]),row]);
  return <Box>
    {[...years].map(([year,items])=><Box key={year} component="section" aria-label={year}>
      <Typography component="h2" sx={{fontSize:14,fontWeight:650,color:'text.secondary',pt:1,pb:.25}}>{year}</Typography>
      <Box component="ul" sx={{m:0,p:0,listStyle:'none'}}>{items.map(row=><VisitRow key={row.id} row={row} onOpen={()=>onOpen(row)}/>)}</Box>
    </Box>)}
  </Box>;
}

/** Title and registration events. They never affect maintenance and stay out of the service timeline. */
export function AdministrativeHistory({rows,defaultExpanded=false}:{rows:HistoryImport[];defaultExpanded?:boolean}){
  if(!rows.length)return null;
  return <Accordion disableGutters variant="outlined" defaultExpanded={defaultExpanded} slotProps={{transition:{unmountOnExit:true}}}>
    <AccordionSummary expandIcon={<ExpandMore/>}><Typography fontWeight={700}>Title and registration</Typography>
      <Typography color="text.secondary" ml={1}>{rows.length}</Typography></AccordionSummary>
    <AccordionDetails sx={{pt:0}}>
      <Box component="ul" sx={{m:0,p:0,listStyle:'none'}}>{rows.map(row=><Box component="li" key={row.importKey} sx={{py:1,borderTop:1,borderColor:'divider',display:'grid',gridTemplateColumns:'96px minmax(0,1fr)',columnGap:1.5}}>
        <Typography variant="body2" color="text.secondary">{shortDate(row.eventDate)}</Typography>
        <Box minWidth={0}><Typography variant="body2">{row.descriptions.join(', ')}</Typography>
          <Typography variant="caption" color="text.secondary">{row.provider}</Typography></Box>
      </Box>)}</Box>
      <Typography variant="caption" color="text.secondary">From {sourceName(rows[0]?.sourceId)}</Typography>
    </AccordionDetails>
  </Accordion>;
}

// ---------------------------------------------------------------- visit view
type Open='note'|'correct'|null;
export function HistoryVisit({data,id,close,refresh,editRecord}:{data:Overview;id:string;close:()=>void;refresh:()=>Promise<unknown>;editRecord:()=>void}){
  const details=useQuery({queryKey:['session',id],queryFn:()=>request<Details>(`vehicle/${data.vehicle.id}/sessions/${id}`)});
  if(details.isPending)return <DelayedSpinner label="Loading visit"/>;
  if(details.error)return <Message error={details.error}/>;
  return <Visit data={data} refresh={refresh} key={details.data.session.revision} details={details.data} close={close} editRecord={editRecord} imported={data.imports.find(row=>row.sessionId===id)}
    reload={async()=>{await details.refetch();await refresh();}}/>;
}

const imageTypes='image/jpeg,image/png,image/webp,image/heic,image/heif';
const isPdf=(file:File)=>file.type==='application/pdf'||/\.pdf$/i.test(file.name);
/** Upload one file to the visit: a PDF as a document, an image as a service photo of one of the visit's tasks. */
function send(row:Session,file:File,fields:{kind:'photo'|'document';task?:string;notes?:string}){
  const form=new FormData();
  const photo=fields.kind==='photo';
  const input={id:crypto.randomUUID(),kind:fields.kind,task:photo?fields.task??'':'',step:photo?servicePhotoStep:'',position:photo?'Vehicle':'',
    notes:fields.notes??'',moment:'after'};
  for(const [name,value] of Object.entries(input))form.set(name,value);
  form.set('file',file);
  return request<Photo>(`vehicle/${row.vehicleId}/sessions/${row.id}/media`,'POST',form);
}
/** A button that opens the file picker directly. */
function Picker({label,icon,accept,multiple,disabled,active,pick}:{label:string;icon:ReactNode;accept:string;multiple?:boolean;disabled?:boolean;active?:boolean;pick:(files:File[])=>void}){
  return <Button component="label" role="presentation" tabIndex={-1} variant={active?'contained':'outlined'} disabled={disabled} startIcon={icon}
    sx={{minHeight:48,'&:has(input:focus-visible)':{outline:'2px solid',outlineColor:'primary.main',outlineOffset:2}}}>
    {label}
    <Box component="input" aria-label={label} type="file" accept={accept} multiple={multiple} disabled={disabled}
      sx={{clip:'rect(0 0 0 0)',clipPath:'inset(50%)',height:1,width:1,overflow:'hidden',position:'absolute',whiteSpace:'nowrap'}}
      onChange={event=>{const files=[...event.target.files??[]];event.target.value='';if(files.length)pick(files);}}/>
  </Button>;
}

function Visit({data,refresh,details,close,imported,reload,editRecord}:{data:Overview;refresh:()=>Promise<unknown>;details:Details;close:()=>void;imported?:HistoryImport;reload:()=>Promise<unknown>;editRecord:()=>void}){
  const {session:row,photos}=details;
  useChrome({kind:'task',title:longDate(row.work.date),subtitle:profiles[row.vehicleId].short,back:close});
  const [open,setOpen]=useState<Open>(null);
  const [notes,setNotes]=useState(row.work.notes);
  const [removal,setRemoval]=useState<Photo|null>(null);
  const items=visitItems(row);
  const {work:done,checked}=items;
  // What a photo or photographed receipt is filed under: the visit's own items, never a catalog title.
  const subjects=[...done,...checked].filter(item=>item.task);
  const fallback=subjects[0]?.task??row.tasks[0]?.procedure.id;
  const save=useMutation({mutationFn:(next:Work)=>request<Session>(`vehicle/${row.vehicleId}/sessions/${row.id}`,'PUT',{revision:row.revision,work:next,correct:true}),
    onSuccess:async()=>{setOpen(null);await reload();}});
  const receipt=useMutation({mutationFn:(file:File)=>isPdf(file)?send(row,file,{kind:'document'}):
    fallback?send(row,file,{kind:'photo',task:fallback,notes:'Receipt'}):Promise.reject(new Error('Choose a PDF receipt.')),onSuccess:reload});
  const discard=useMutation({mutationFn:(id:string)=>request(`vehicle/${row.vehicleId}/sessions/${row.id}/media/${id}`,'DELETE'),
    onSuccess:async()=>{setRemoval(null);await reload();}});
  const toggle=(next:Open)=>{save.reset();setOpen(open===next?null:next);};
  const documents=photos.filter(photo=>photo.kind==='document');
  const provenance=row.work.provenance;
  return <Stack gap={2} sx={{maxWidth:760,mx:'auto',width:'100%'}}>
    <VisitPdf session={row} report={details.reports[0]} refresh={reload}/>
    {!provenance&&row.tasks.length>0&&<Button variant="outlined" onClick={editRecord} sx={{alignSelf:'start'}}>Edit service record</Button>}
    <Stack direction="row" flexWrap="wrap" columnGap={2}>
      <Typography color="text.secondary">{visitProvider(row)}</Typography>
      <Typography color="text.secondary">{visitMiles(row.work.odometer)}</Typography>
    </Stack>
    <Panel padding={0}>
      {!!done.length&&<Box component="section" aria-labelledby="visit-work">
        <Typography id="visit-work" component="h2" variant="overline" color="text.secondary" sx={{display:'block',px:2,pt:1.25}}>Work done</Typography>
        <ItemList items={done}/>
      </Box>}
      {!!checked.length&&<Box component="section" aria-labelledby="visit-checked">
        <Stack direction="row" alignItems="baseline" justifyContent="space-between" gap={1} sx={{px:2,pt:1.25,borderTop:done.length?1:0,borderColor:'divider'}}>
          <Typography id="visit-checked" component="h2" variant="overline" color="text.secondary">Checked</Typography>
          <Typography variant="caption" color="text.secondary">Results not recorded</Typography>
        </Stack>
        <ItemList items={checked}/>
      </Box>}
    </Panel>
    {row.work.notes&&open!=='note'&&<Box><Typography variant="overline" color="text.secondary">Notes</Typography>
      <Typography sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.work.notes}</Typography></Box>}
    <UsedStock session={row}/>
    <DashboardPhotos data={data} session={row}/>
    <PhotoGallery row={row} existing={photos} ready={async()=>true} refresh={reload}/>
    {!!documents.length&&<Stack>{documents.map(item=><Stack key={item.id} direction="row" alignItems="center" gap={.5}>
      <Button href={`/api/file/${item.id}/pdf`} startIcon={<ReceiptLongOutlined/>} sx={{overflowWrap:'anywhere',textAlign:'left',justifyContent:'start',flex:1,minWidth:0}}>{item.notes||item.name}</Button>
      <IconButton aria-label={'Remove '+item.name} onClick={()=>setRemoval(item)}><DeleteOutline/></IconButton>
    </Stack>)}</Stack>}
    <Message error={receipt.error??discard.error}/>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'repeat(2,minmax(0,1fr))',sm:'repeat(3,max-content)'},gap:1}}>
      {(provenance||!row.tasks.length)&&<Button variant={open==='note'?'contained':'outlined'} aria-expanded={open==='note'} startIcon={<EditNoteOutlined/>} onClick={()=>{setNotes(row.work.notes);toggle('note');}}>{row.work.notes?'Edit note':'Add note'}</Button>}
      <Picker label={receipt.isPending?'Attaching…':'Attach receipt'} icon={<ReceiptLongOutlined/>} accept={'application/pdf,'+imageTypes} disabled={receipt.isPending}
        pick={([file])=>{receipt.reset();receipt.mutate(file);}}/>
      {(provenance||!row.tasks.length)&&<Button variant={open==='correct'?'contained':'outlined'} aria-expanded={open==='correct'} startIcon={<EditOutlined/>} onClick={()=>toggle('correct')}>Correct details</Button>}
    </Box>
    {open==='note'&&<Stack gap={1} component="form" onSubmit={event=>{event.preventDefault();save.mutate({...row.work,notes});}}>
      <Message error={save.error}/>
      <TextField autoFocus multiline minRows={3} label="Note" value={notes} onChange={event=>setNotes(event.target.value)} slotProps={{htmlInput:{maxLength:10000}}}/>
      <Stack direction="row" gap={1}><Button type="submit" variant="contained" disabled={save.isPending||notes===row.work.notes}>Save note</Button><Button onClick={()=>setOpen(null)}>Cancel</Button></Stack>
    </Stack>}
    {open==='correct'&&<Correction row={row} save={work=>save.mutate(work)} error={save.error} busy={save.isPending} cancel={()=>setOpen(null)}/>}
    {provenance&&<Box component="details" sx={{'& summary':{cursor:'pointer',py:1,color:'text.secondary',minHeight:48,display:'flex',alignItems:'center',gap:.5,listStyle:'none',width:'fit-content'},
      '& summary::-webkit-details-marker':{display:'none'},'&[open] summary svg':{transform:'rotate(180deg)'}}}>
      <summary>Original record<ExpandMore fontSize="small" aria-hidden/></summary>
      <Stack gap={1} pb={1}>
        <Typography variant="body2" color="text.secondary">From {sourceName(provenance.sourceId)}{listedAs(row,imported)}</Typography>
        <Box component="ul" sx={{m:0,pl:2.5}}>{provenance.items.map((item,index)=><Box component="li" key={index} sx={{mb:.5}}>
          <Typography variant="body2">{item.text}</Typography>
          {readerNote(item.note)&&<Typography variant="caption" color="text.secondary" display="block">{readerNote(item.note)}</Typography>}
        </Box>)}</Box>
      </Stack>
    </Box>}
    <RemoveVisit session={row} close={()=>{close();void refresh();}}/>
    <Confirm open={!!removal} title="Delete this receipt?" text="This receipt will be deleted from the service record. This cannot be undone." action="Delete" close={()=>setRemoval(null)}
      confirm={()=>removal&&discard.mutate(removal.id)} busy={discard.isPending}/>
  </Stack>;
}

function ItemList({items}:{items:VisitItem[]}){
  return <Box component="ul" sx={{m:0,p:0,listStyle:'none'}}>{items.map(item=><Box component="li" key={item.key} sx={{px:2,py:1.1,borderTop:1,borderColor:'divider',display:'flex',gap:1,alignItems:'baseline'}}>
    <Box sx={{flex:1,minWidth:0,overflowWrap:'anywhere'}}>
      <Typography>{item.label}</Typography>
      {item.notes&&<Typography variant="body2" color="text.secondary" sx={{whiteSpace:'pre-wrap',mt:.25}}>{item.notes}</Typography>}
    </Box>
    {item.state&&<Typography variant="body2" color="text.secondary">{item.state}</Typography>}
  </Box>)}</Box>;
}

function Correction({row,save,error,busy,cancel}:{row:Session;save:(work:Work)=>void;error:unknown;busy:boolean;cancel:()=>void}){
  const [date,setDate]=useState(row.work.date);
  const [miles,setMiles]=useState(row.work.odometer);
  // The server fixes the date of records that moved tires or identified wheel components.
  const dateFixed=!!(row.work.rotationLoggedAt||row.work.componentInstances);
  return <Panel padding={2}><Stack gap={1.5} component="form" onSubmit={event=>{event.preventDefault();
    save({...row.work,date,odometer:miles,cents:row.work.cents});}}>
    <Message error={error}/>
    <Stack direction={{xs:'column',sm:'row'}} gap={1.5}>
      <TextField required type="date" label="Date" value={date} disabled={dateFixed} onChange={event=>setDate(event.target.value)}
        helperText={dateFixed?(row.work.rotationLoggedAt?'The date can’t change because this visit includes a tire rotation.':'The date can’t change because this visit recorded wheel components.'):undefined}
        slotProps={{inputLabel:{shrink:true},htmlInput:{max:localDate()}}}/>
      <NumberField label="Odometer" unit="mi" value={miles} set={setMiles}/>
    </Stack>
    <Stack direction="row" gap={1}><Button type="submit" variant="contained" disabled={busy}>Save corrections</Button><Button onClick={cancel}>Cancel</Button></Stack>
  </Stack></Panel>;
}
