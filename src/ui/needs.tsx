'use client';
// Shared presentation of the needs evaluation (src/domain/needs.ts): Garage, Plan and Done all use these rows.
import {readDashboard} from './odometer';
import { importance,importanceLabels } from '../content/job-importance';
import { retiredTasks } from '../content/catalog';
import { useEffect,useState,type ReactNode } from 'react';
import { withTransition } from './motion';
import { sourceCitation,type ManualCitation } from '../content/manual-pages';
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query';
import { ChevronRight,ExpandMore,PhotoCameraOutlined } from '@mui/icons-material';
import { Alert,Box,Button,ButtonBase,Chip,Collapse,IconButton,Stack,TextField,Typography } from '@mui/material';
import type { NeedItem,NeedsResult } from '../domain/needs';
import { localDate,type OdometerReading,type VehicleId } from '../domain/model';
import { parseMinder } from '../domain/schedule';
import { ApiError,request,type Overview } from './api';
import { Message,ReadingField } from './common';
import { CaptureInput } from './photos';
import { Sheet,SheetActions } from './sheet';
import { soft } from './theme';

export const needsKey=(vid:VehicleId)=>['needs',vid];
/** Jobs the owner doesn't do (retired tasks: regional fuel additive, chassis fastener torque) never show as due or coming up. */
const selectors={} as Record<VehicleId,(data:NeedsResult)=>NeedsResult>;
const offered=(vid:VehicleId)=>selectors[vid]??=(data:NeedsResult)=>({...data,items:data.items.filter(item=>!retiredTasks[vid].includes(item.taskId))});
export function useNeeds(vid:VehicleId){
  return useQuery({queryKey:needsKey(vid),queryFn:()=>request<NeedsResult>(`vehicle/${vid}/needs`),staleTime:0,select:offered(vid)});
}
/** Refresh everything a recorded reading, deferral or service changes. */
export function useRefreshPlanning(vid:VehicleId){
  const cache=useQueryClient();
  return ()=>Promise.all([cache.invalidateQueries({queryKey:needsKey(vid)}),cache.invalidateQueries({queryKey:['overview',vid]}),cache.invalidateQueries({queryKey:['fleet']})]);
}

const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
/** "Dec 1", or "Jun 10, 2024" outside the current year. */
export function shortDate(iso:string){
  const [year,month,day]=iso.split('-').map(Number);
  return `${months[month-1]} ${day}${String(year)===localDate().slice(0,4)?'':', '+year}`;
}
export const miles=(value:number)=>value.toLocaleString('en-US')+' mi';
const lastDone=(item:NeedItem)=>item.lastPerformed&&(item.lastPerformed.odometer!==null?miles(item.lastPerformed.odometer):shortDate(item.lastPerformed.date));

/** One short reason per row. The full reasons stay available in the plan's detail. */
export function shortReason(item:NeedItem):string{
  if(item.category==='condition')return item.reasons[1]??'Open finding';
  if(item.category==='overdue')return item.lastPerformed?`Last done ${lastDone(item)}`:item.reasons[0];
  if(item.basis==='honda-minder'){
    const shown=/showed ([A-B]?[1-7]*)/.exec(item.reasons[0]??'')?.[1];
    return shown?`Minder ${shown}`:item.due.minderCode?`Minder ${item.due.minderCode}`:item.reasons[0];
  }
  if(item.basis==='owner-care'){
    if(item.lastPerformed)return `Last done ${lastDone(item)}`;
    return item.reasons[0]==='No record'?'':item.reasons[0];
  }
  if(item.category==='conditional'){
    // The first (most likely) condition, plus how many others also trigger it: "If dusty roads +4".
    const all=item.conditions?.length?item.conditions:item.condition?[item.condition]:[];
    return all.length?`If ${conditionLabel[all[0]]??'this applies'}${all.length>1?` +${all.length-1}`:''}`:item.reasons[0];
  }
  if(item.category==='upcoming'){
    if(item.due.miles!==null)return `At ${miles(item.due.miles)}`;
    if(item.due.date)return `By ${shortDate(item.due.date)}`;
    return item.reasons[0];
  }
  if(item.basis==='toyota-schedule'&&item.due.milestone)return `${item.due.milestone.toLocaleString('en-US')}-mile service`;
  return item.reasons[0]??'';
}
const conditionLabel:Record<string,string>={dust:'dusty roads',heavy:'heavy loads',cold:'short cold trips',idle:'extensive idling',otherOil:'other oil was used',
  soot:'urban soot',mountain:'mountain driving or towing',islands:'Hawaii or Puerto Rico'};

export type NeedGroups={doNow:NeedItem[];recommended:NeedItem[];upcoming:NeedItem[];conditional:NeedItem[];optional:NeedItem[]};
export function groupNeeds(items:NeedItem[]):NeedGroups{
  const rank={overdue:0,condition:1,due:2,unknown:3} as Record<string,number>;
  return {
    doNow:items.filter(item=>item.category in rank).sort((a,b)=>rank[a.category]-rank[b.category]),
    recommended:items.filter(item=>item.category==='optional'&&item.recommended),
    upcoming:items.filter(item=>item.category==='upcoming'),
    conditional:items.filter(item=>item.category==='conditional'),
    optional:items.filter(item=>item.category==='optional'&&!item.recommended),
  };
}

/** Status tags in words (never color alone): past due, due, recommended, deferred, open finding; then why the job matters. */
/** status adds Due and Recommended, for lists that aren't already grouped under those headings (the planner). */
export function NeedTags({item,status=false}:{item:NeedItem;status?:boolean}){
  const tag=importance(item.taskId);
  return <>
    {item.category==='overdue'&&<Chip size="small" color="error" variant="outlined" label="Overdue" sx={{height:22,fontWeight:700}}/>}
    {status&&(item.category==='due'||item.category==='unknown')&&<Chip size="small" color="warning" variant="outlined" label="Due" sx={{height:22,fontWeight:700}}/>}
    {status&&item.category==='optional'&&item.recommended&&<Chip size="small" color="success" variant="outlined" label="Recommended" sx={{height:22,fontWeight:700}}/>}
    {item.category==='condition'&&<Chip size="small" color="warning" variant="outlined" label="Finding" sx={{height:22,fontWeight:700}}/>}
    {item.deferral&&<Chip size="small" variant="outlined" label="Deferred" sx={{height:22,color:'text.secondary'}}/>}
    {tag&&<Chip size="small" label={importanceLabels[tag]} sx={{height:22,fontWeight:600,bgcolor:'action.selected'}}/>}
  </>;
}
/** Read-only row: title, tags and one short reason. Tapping it explains why it's listed. */
export function NeedLine({item,trailing}:{item:NeedItem;trailing?:ReactNode}){
  const [why,setWhy]=useState(false);
  const reason=shortReason(item);
  return <Stack direction="row" alignItems="center" gap={1} sx={{borderTop:1,borderColor:'divider'}}>
    <ButtonBase onClick={()=>setWhy(true)} aria-haspopup="dialog" sx={{flex:1,minWidth:0,py:1,minHeight:52,justifyContent:'start',textAlign:'left',gap:1,
      borderRadius:1,'&:hover':{bgcolor:'action.hover'},'&.Mui-focusVisible':{bgcolor:'action.focus'}}}>
      <Box flex={1} minWidth={0}>
        <Typography fontWeight={650} lineHeight={1.3}>{item.title}</Typography>
        <Stack component="span" direction="row" alignItems="center" gap={.75} flexWrap="wrap" mt={.25}>
          <NeedTags item={item}/>
          {reason&&<Typography component="span" variant="body2" color="text.secondary">{reason}</Typography>}
        </Stack>
      </Box>
      <ChevronRight fontSize="small" sx={{color:'text.secondary'}} aria-hidden/>
    </ButtonBase>
    {trailing}
    <WhyDialog item={why?item:null} close={()=>setWhy(false)}/>
  </Stack>;
}

// ------------------------------------------------------------------ why it's listed
/** Plain names for the manuals and policy a recommendation comes from (research/automotive/sources/sources.json). */
const sourceNames:Record<string,string>={
  'T-GUIDE':'Toyota Warranty & Maintenance Guide','T-OM':'Toyota Owner’s Manual','H-MM':'Honda Maintenance Minder','H-OM':'Honda Owner’s Manual',
  'care-policy':'Recommended routine check','owner-routine':'Your schedule',
};
/** One line per distinct detail: "Toyota Warranty & Maintenance Guide, p. 40". Sources sharing one locator are listed together. */
export function sourceLines(item:NeedItem){
  return sourceParts(item).map(({name,detail})=>[name,detail].filter(Boolean).join(', '));
}
/** Each source as a name and its locator: {name:'Toyota Warranty & Maintenance Guide',detail:'p. 40'}. */
export function sourceParts(item:NeedItem){
  const grouped=new Map<string,string[]>();
  const pages=new Map<string,ManualCitation>();
  for(const source of item.sources){
    const name=sourceNames[source.id]??(source.id.startsWith('T-')?'Toyota service information':source.id.startsWith('H-')?'Honda service information':'');
    const page=source.page!==undefined&&source.page!==''?`p. ${source.page}`:'';
    const detail=source.id==='care-policy'?'':[page,source.label&&source.label!==name?source.label:''].filter(Boolean).join(', ');
    if(!name&&!detail)continue;
    const citation=sourceCitation(source.id,source.page);
    if(citation&&!pages.has(detail))pages.set(detail,citation);
    const names=grouped.get(detail)??[];
    if(name&&!names.includes(name))names.push(name);
    grouped.set(detail,names);
  }
  return [...grouped].map(([detail,names])=>({name:names.join(' and '),detail,citation:pages.get(detail)}));
}
/** Only the cases the owner can fix get a line. */
const confidenceText:Partial<Record<NeedItem['confidence'],string>>={
  'time-basis-unknown':'Add the in-service date to see the time-based intervals.','odometer-unknown':'Add an odometer reading to see what’s due.',
};
/** Why an item is listed: its reasons, the last record, the source and how sure the app is. */
export function WhyDialog({item,close}:{item:NeedItem|null;close:()=>void}){
  return <Sheet name="why" open={!!item} close={close} title={item?.title} labelledBy="why-title">
    {item&&<WhyContent item={item}/>}
  </Sheet>;
}
function WhyContent({item}:{item:NeedItem}){
  // Skip the record line when a reason already names the last one ("Last documented …", "Last checked …").
  const last=item.reasons.some(reason=>/^last\b/i.test(reason))?null:item.lastPerformed;
  const sources=sourceLines(item);
  const label={overflowWrap:'anywhere'} as const;
  return <>
    <Stack gap={1.5}>
      <Box component="ul" sx={{m:0,pl:2.5}}>
        {item.reasons.filter(reason=>!/^no (record|reset)\b|can.t be placed on the schedule/i.test(reason)).map((reason,index)=><Typography component="li" key={index} sx={label}>
          {item.basis==='finding'&&index>0?reason:reason.replace(/\b\d{4}-\d{2}-\d{2}\b/g,shortDate)}
        </Typography>)}
        {item.deferral&&<Typography component="li" sx={label}>Deferred {shortDate(item.deferral.deferredOn)}. {item.deferral.reason}</Typography>}
      </Box>
      {last&&<Typography variant="body2" sx={label}>Last record: {[shortDate(last.date),last.odometer!==null?miles(last.odometer):'',last.provider].filter(Boolean).join(', ')}</Typography>}
      {sources.length>0&&<Box><Typography variant="overline" color="text.secondary" component="h3">Source</Typography>
        {sources.map(line=><Typography key={line} variant="body2" sx={label}>{line}</Typography>)}</Box>}
      {confidenceText[item.confidence]&&<Typography variant="body2" color="text.secondary">{confidenceText[item.confidence]}</Typography>}
    </Stack>
  </>;
}
/** A list that shows the first `limit` rows and a "N more" control for the rest. */
export function Limited<T>({rows,limit=6,render}:{rows:T[];limit?:number;render:(row:T)=>ReactNode}){
  const [all,setAll]=useState(false);
  const shown=all||rows.length<=limit+1?rows:rows.slice(0,limit);
  return <>
    {shown.map(render)}
    {shown.length<rows.length&&<Button onClick={()=>withTransition(()=>setAll(true),'swap')} sx={{alignSelf:'start',minHeight:48}}>{rows.length-shown.length} more</Button>}
  </>;
}
export function Section({title,count,children,action}:{title:string;count?:number;children:ReactNode;action?:ReactNode}){
  return <Box component="section">
    <Stack direction="row" alignItems="baseline" justifyContent="space-between" flexWrap="wrap" columnGap={1} mb={.5}>
      <Typography component="h2" variant="h6">{title}{count!==undefined&&<Typography component="span" color="text.secondary" fontWeight={500}> {count}</Typography>}</Typography>
      {action}
    </Stack>
    <Stack>{children}</Stack>
  </Box>;
}
/** The single collapsed row holding secondary groups. */
export function MoreRow({label='More',summary,children}:{label?:string;summary:string;children:ReactNode}){
  const [open,setOpen]=useState(false);
  return <Box>
    <Button fullWidth aria-expanded={open} onClick={()=>setOpen(!open)} endIcon={<ExpandMore sx={{transform:open?'rotate(180deg)':undefined,transition:'transform .2s'}}/>}
      sx={{justifyContent:'space-between',color:'text.primary',minHeight:52,px:0,borderTop:1,borderBottom:open?0:1,borderColor:'divider',borderRadius:0}}>
      <span>{label} <Typography component="span" variant="body2" color="text.secondary">{summary}</Typography></span>
    </Button>
    <Collapse in={open} unmountOnExit><Stack gap={2.5} pt={1} pb={2}>{children}</Stack></Collapse>
  </Box>;
}
export function moreSummary(groups:NeedGroups,withOptional=false){
  return [groups.upcoming.length&&`${groups.upcoming.length} coming up`,groups.conditional.length&&`${groups.conditional.length} conditional`,withOptional&&groups.optional.length&&`${groups.optional.length} optional`].filter(Boolean).join(', ');
}

/** Short text for the latest reading, e.g. "80,000 mi on Dec 1" or "… from CARFAX". */
export function readingText(result:NeedsResult|undefined,data:Overview){
  const reading=result?.odometer;
  if(!reading)return null;
  let source='';
  if(reading.source==='import'){
    const latest=data.readings.find(row=>row.miles===reading.miles&&row.observedOn===reading.observedOn&&row.source==='import');
    const origin=latest?.sessionId?data.imports.find(row=>row.sessionId===latest.sessionId):undefined;
    source=origin?.importKey.startsWith('carfax:')?' from CARFAX':' from past records';
  }
  return `${miles(reading.miles)} on ${shortDate(reading.observedOn)}${source}`;
}

export function checkInLabel(vid:VehicleId,hasReading:boolean){
  if(vid==='crv')return 'Update odometer and Minder';
  return hasReading?'Update odometer':'Add odometer reading';
}

export function minderReadingText(minder:NeedsResult['minder'],odometerDate?:string){
  if(!minder)return 'Minder not recorded';
  const code=minder.rawCode?`Minder ${minder.rawCode}`:null;
  const oilLife=minder.oilLifePct===null?null:`${code?'oil life':'Oil life'} ${minder.oilLifePct}%`;
  const reading=[code,oilLife].filter(Boolean).join(', ');
  // Every item done since the reading: nothing left to show.
  if(!reading)return '';
  return minder.observedOn===odometerDate?reading:`${reading} on ${shortDate(minder.observedOn)}`;
}

const minderMeaning:Record<string,string>={A:'Oil change',B:'Oil and filter, plus inspections','1':'Tire rotation','2':'Air filters and drive belt','3':'CVT fluid',
  '4':'Spark plugs and valve clearance','5':'Engine coolant','6':'Rear differential fluid','7':'Brake fluid'};
export function MinderMeaning({code}:{code:string}){
  let parts:string[]=[];
  try{parts=parseMinder(code);}catch{return null;}
  return <Box component="dl" aria-label="Code meanings" sx={{display:'grid',gridTemplateColumns:'2ch 1fr',columnGap:1.4,rowGap:.3,m:0,pl:1.5,borderLeft:2,borderColor:'primary.main'}}>
    {parts.map(key=><Box key={key} sx={{display:'contents'}}><Box component="dt" fontWeight={800}>{key}</Box><Box component="dd" m={0}>{minderMeaning[key]}</Box></Box>)}
  </Box>;
}

/** The dash camera beside the odometer line on Home and Plan (owner, 2026-12-21): the photo opens the check-in with the
 * mileage read from it. The negative margin puts the icon, not its 48 px target, on the page's right edge. */
export function DisplayCamera({onPhoto}:{onPhoto:(file:File)=>void}){
  return <IconButton component="label" role="presentation" tabIndex={-1} sx={{flex:'none',width:48,height:48,mr:'-12px',color:'primary.main',position:'relative',
    '&:has(input:focus-visible)':{outline:'2px solid',outlineColor:'primary.main'}}}>
    <PhotoCameraOutlined/>
    <CaptureInput label="Take a photo of the display" onFiles={([file])=>{if(file)onPhoto(file);}}/>
  </IconButton>;
}
/** The check-in as Home and Plan open it: by hand (true) or from a photo of the display. */
export type CheckInStart=boolean|File;

/** Odometer (and Honda Minder) check-in (mockup r2 01). A conflicting reading can be confirmed as a correction. */
export function CheckInSheet({start,close,data,needs}:{start:CheckInStart;close:()=>void;data:Overview;needs?:NeedsResult}){
  const vid=data.vehicle.id;
  return <Sheet name="check-in" open={!!start} close={close} title={vid==='crv'?'Odometer and Minder':'Odometer'}>
    {start&&<CheckInForm first={start===true?undefined:start} vid={vid} close={close} data={data} needs={needs}/>}
  </Sheet>;
}
/** What each Minder item means, short enough for a chip. */
const minderChips:Record<string,string>={A:'Oil',B:'Oil, filter and inspections','1':'Tire rotation','2':'Air filters, belt','3':'CVT fluid',
  '4':'Plugs, valves','5':'Coolant','6':'Rear diff fluid','7':'Brake fluid'};
function MinderChip({item,on,toggle}:{item:string;on:boolean;toggle:()=>void}){
  return <ButtonBase role="checkbox" aria-checked={on} onClick={toggle}
    sx={theme=>({minHeight:48,justifyContent:'flex-start',gap:1.25,px:1.5,py:.75,borderRadius:'12px',textAlign:'left',border:1,...soft('fieldLine','borderColor')(theme),
      bgcolor:'background.paper',...on&&{borderWidth:2,px:'11px',py:'5px',borderColor:'primary.main',...soft('primarySoft')(theme)}})}>
    <Box component="span" sx={{fontSize:20,fontWeight:800,width:16,textAlign:'center',color:on?'primary.main':'text.secondary'}}>{item}</Box>
    <Box component="span" sx={{fontSize:14,lineHeight:1.25,color:'text.primary'}}>{minderChips[item]}</Box>
  </ButtonBase>;
}
function CheckInForm({first,vid,close,data,needs}:{first?:File;vid:VehicleId;close:()=>void;data:Overview;needs?:NeedsResult}){
  const refresh=useRefreshPlanning(vid);
  const [id]=useState(()=>crypto.randomUUID());
  // Starts empty: the owner reads the dash, not a guess. The last reading sits beneath for reference.
  const [odometer,setOdometer]=useState<number|null>(null);
  const lastMiles=needs?.odometer?.miles??data.vehicle.odometer;
  const [letter,setLetter]=useState<'A'|'B'|null>(null);
  const [items,setItems]=useState<string[]>([]);
  const [oil,setOil]=useState<number|null>(null);
  // Tapped, not typed: the code is the letter and items in the Minder's own order.
  const code=[letter??'',...[...items].sort()].join('');
  const toggle=(item:string)=>setItems(list=>list.includes(item)?list.filter(row=>row!==item):[...list,item]);
  // Optional photo of the display, saved with the reading. If only the photo fails, Save retries just the photo.
  const [photo,setPhoto]=useState<{id:string;file:File;url:string}|null>(()=>first?{id:crypto.randomUUID(),file:first,url:URL.createObjectURL(first)}:null);
  const [scan,setScan]=useState<'reading'|'check'|'manual'|'failed'>(first?'reading':'manual');
  useEffect(()=>{
    if(!photo||scan!=='reading')return;
    const controller=new AbortController();
    const timer=setTimeout(()=>{controller.abort();setScan('failed');},20000);
    readDashboard(photo.url,lastMiles,controller.signal).catch(()=>null).then(value=>{
      if(controller.signal.aborted)return;
      setOdometer(value);
      setScan(value===null?'failed':'check');
    });
    return ()=>{clearTimeout(timer);controller.abort();};
  },[photo,lastMiles,scan]);
  const [saved,setSaved]=useState<string|null>(null);
  const save=useMutation({mutationFn:async(correction:boolean)=>{
    const reading=saved??(await request<{reading:OdometerReading}>(`vehicle/${vid}/check-in`,'POST',{
      id,date:localDate(),miles:odometer,correction,...(vid==='crv'&&(code||oil!==null)&&{minder:{rawCode:code,oilLifePct:oil}}),
    })).reading.id;
    setSaved(reading);
    if(photo){
      const form=new FormData();
      form.set('id',photo.id);form.set('file',photo.file);
      await request(`vehicle/${vid}/check-in/${reading}/photo`,'POST',form);
    }
  },onSuccess:async()=>{await refresh();close();}});
  const conflict=save.error instanceof ApiError&&save.error.status===409?save.error.details.conflict as OdometerReading|undefined:undefined;
  const last=lastMiles!==null?`Last ${miles(lastMiles)}${needs?.odometer?`, ${shortDate(needs.odometer.observedOn)}`:''}`:undefined;
  return <>
    <Stack gap={1} pt={.5}>
      <ButtonBase component="label" role="presentation" tabIndex={-1} sx={theme=>({alignSelf:'start',mb:.5,minHeight:48,gap:1,pl:photo?.5:1.5,pr:1.75,borderRadius:'22px',border:1,...soft('fieldLine','borderColor')(theme),
        bgcolor:'background.paper',fontSize:15,fontWeight:600,'&:has(input:focus-visible)':{outline:'2px solid',outlineColor:'primary.main'}})}>
        {photo?<Box component="img" src={photo.url} alt="" sx={{width:36,height:36,borderRadius:'18px',objectFit:'cover'}}/>:<PhotoCameraOutlined sx={{fontSize:20}}/>}
        Photo of the display
        <CaptureInput label={photo?'Retake the photo of the display':'Photo of the display'} onFiles={([file])=>{if(file){
          if(!saved&&(odometer===null||scan==='check')){setOdometer(null);setScan('reading');}
          if(photo)URL.revokeObjectURL(photo.url);
          setPhoto({id:crypto.randomUUID(),file,url:URL.createObjectURL(file)});save.reset();
        }}}/>
      </ButtonBase>
      {scan!=='manual'&&<Typography role="status" variant="body2" color="text.secondary">{scan==='reading'?'Reading odometer…':scan==='check'?'Check the mileage before saving.':'Couldn’t read the odometer. Enter the mileage.'}</Typography>}
      <Box sx={{display:'grid',gridTemplateColumns:vid==='crv'?'1fr 1fr':'1fr',gap:1.25}}>
        <ReadingField label="Odometer" unit="mi" decimal={false} grouped value={odometer} set={value=>{setScan('manual');setOdometer(value);save.reset();}} last={last}/>
        {vid==='crv'&&<ReadingField label="Oil life" unit="%" suffix="%" decimal={false} max={100} value={oil} set={setOil}/>}
      </Box>
      {vid==='crv'&&<Box role="group" aria-label="Minder code">
        <Stack direction="row" alignItems="baseline" gap={.75} sx={{mt:1.5}}>
          <Typography component="h3" sx={{fontSize:15,fontWeight:650}}>Minder code</Typography>
          <Typography component="span" sx={{fontSize:14,color:'text.secondary'}}>beside the wrench</Typography>
          {code&&<Typography component="span" aria-live="polite" sx={{ml:'auto',fontSize:20,fontWeight:800,color:'primary.main'}}>{code}</Typography>}
        </Stack>
        <Box sx={{display:'grid',gridTemplateColumns:'1fr 2.2fr',gap:1,mt:1}}>
          {(['A','B'] as const).map(item=><MinderChip key={item} item={item} on={letter===item} toggle={()=>setLetter(letter===item?null:item)}/>)}
        </Box>
        <Box sx={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:1,mt:1}}>
          {['1','2','3','4','5','6','7'].map(item=><MinderChip key={item} item={item} on={items.includes(item)} toggle={()=>toggle(item)}/>)}
        </Box>
      </Box>}
      {conflict?<Alert severity="warning">
        Saved reading: {miles(conflict.miles)} on {shortDate(conflict.observedOn)}. Save correction to replace that reading.
      </Alert>:<Message error={save.error}/>}
    </Stack>
    <SheetActions>
      {conflict?<Button variant="contained" disabled={save.isPending} onClick={()=>save.mutate(true)} sx={{flex:1}}>Save correction</Button>:
        <Button variant="contained" disabled={odometer===null||save.isPending} onClick={()=>save.mutate(false)} sx={{flex:1}}>Save</Button>}
    </SheetActions>
  </>;
}

/** Small in-service date sheet for the "time basis unknown" blocker. */
export function InServiceSheet({open,close,data,hint}:{open:boolean;close:()=>void;data:Overview;hint:string|null}){
  const refresh=useRefreshPlanning(data.vehicle.id);
  const [value,setValue]=useState(data.vehicle.inService??'');
  const save=useMutation({mutationFn:()=>request(`vehicle/${data.vehicle.id}`,'PUT',{...data.vehicle,inService:value}),onSuccess:async()=>{await refresh();close();}});
  return <Sheet name="in-service" open={open} close={close} title="In-service date">
    <Stack gap={1.5} pt={1}>
      <Typography variant="body2" color="text.secondary">Toyota’s time intervals start on the date the car was first sold or put into service.</Typography>
      <TextField label="In-service date" type="date" value={value} onChange={event=>setValue(event.target.value)}
        slotProps={{inputLabel:{shrink:true},htmlInput:{max:localDate()}}} helperText={hint??undefined}/>
      <Message error={save.error}/>
    </Stack>
    <SheetActions><Button variant="contained" disabled={!value||save.isPending} onClick={()=>save.mutate()}>Save</Button></SheetActions>
  </Sheet>;
}
