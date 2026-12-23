'use client';
import { useEffect,useMemo,useState,type ReactNode } from 'react';
import { Held,withTransition } from './motion';
import { useMutation } from '@tanstack/react-query';
import { Add,ChevronRight,Close,EditNoteOutlined,OpenInNew,PhotoCameraOutlined,Search,SearchOff } from '@mui/icons-material';
import { Autocomplete,Box,Button,ButtonBase,Dialog,DialogActions,DialogContent,DialogTitle,IconButton,InputAdornment,MenuItem,Stack,TextField,Typography,useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { catalog,customProcedure,pickable } from '../content/catalog';
import { sources } from '../content/sources';
import { owner,rendered } from '../content/manual-pages';
import { SourceRow } from './manual-page';
import { fieldGuide } from '../content/field-guide';
import { localDate,servicePhotoStep,type Photo,type Procedure,type Session,type VehicleId,work } from '../domain/model';
import { type Overview,request } from './api';
import { TickIcon } from './tick';
import { cardSx,Group,JobThumb,rowLine,thumbInset } from './group';
import { chipFade,DateBox,Disclosure,Empty,LinkRow,Message,ReadingField } from './common';
import { CaptureInput } from './photos';
import { Sheet,SheetActions } from './sheet';
import { soft } from './theme';
import { cornerNames,corners,documentedTireMove,type Corner,type InstalledSetup } from '../domain/rotation';
import { QuickReferenceSheet } from './quick-reference';
import { groupNeeds,shortDate,useNeeds,useRefreshPlanning } from './needs';
import { ProcedureSteps } from './maintenance-visuals';

/** Owner-facing wording of a procedure's skill level: shop work is a suggestion, never a requirement. */
export function GuideManual({vehicle,item}:{vehicle:VehicleId;item:Procedure}){
  const guide=fieldGuide(vehicle,item);
  const citation=guide.page?{doc:owner(vehicle),page:guide.page}:null;
  if(citation&&rendered(citation))return <SourceRow citation={citation}/>;
  return guide.url?<Button href={guide.url} target="_blank" rel="noreferrer" size="small" endIcon={<OpenInNew/>} sx={{alignSelf:'start'}}>Owner’s manual, p. {guide.page}</Button>:null;
}
export function ProcedureDetails({item,vehicle,working=false,includeSpecs=true}:{item:Procedure;vehicle:VehicleId;working?:boolean;includeSpecs?:boolean}){
  const guide=fieldGuide(vehicle,item);
  const description=item.description!==item.title&&!item.steps.some(step=>step.instruction===item.description);
  const stepConditions=item.steps.some(step=>step.guide?.normal||step.guide?.trouble);
  const prep=<Stack gap={.5}>
    {!!item.prep.length&&<Stack gap={.45}>{item.prep.map(text=><Typography variant="body2" key={text}>{text}</Typography>)}</Stack>}
    {!!item.tools.length&&<Typography variant="body2"><strong>Tools </strong>{item.tools.join(', ')}</Typography>}
    {!!item.supplies.length&&<Typography variant="body2"><strong>Supplies </strong>{item.supplies.join(', ')}</Typography>}
  </Stack>;
  const hasPrep=item.prep.length+item.tools.length+item.supplies.length>0;
  return <Stack gap={1.4}>
    {!working&&description&&!guide.cues&&<Typography>{item.description}</Typography>}
    {hasPrep&&(working?prep:<Disclosure title="Before you start">{prep}</Disclosure>)}
    {!working&&<ProcedureSteps item={item} vehicle={vehicle}/>}
    {!working&&guide.cues&&!stepConditions&&<Box>
      <Typography variant="body2">{guide.cues[0]}</Typography>
      <Typography variant="body2" mt={.5}><strong>Normal </strong>{guide.cues[1]}</Typography>
      <Typography variant="body2" mt={.5}><strong>Watch for </strong>{guide.cues[2]}</Typography>
    </Box>}
    {!working&&<GuideManual vehicle={vehicle} item={item}/>}
    {includeSpecs&&item.specs.map(spec=><Box key={spec.text}><Typography variant="body2">{spec.text}</Typography><Typography component="a" href={sources[spec.source].url} target="_blank" rel="noreferrer" color="primary.main" sx={{fontSize:14}}>{/^[TH]-[A-Z]/.test(spec.section)?sources[spec.source].title:spec.section}</Typography></Box>)}
    <Typography variant="body2"><strong>When to stop </strong>{item.stop}</Typography>
    {item.final!=='Record what you observed, any inaccessible areas, and the follow-up you plan.'&&<Typography variant="body2"><strong>Final check </strong>{item.final}</Typography>}
    {item.disposal!=='No consumables expected.'&&<Typography variant="body2"><strong>Disposal </strong>{item.disposal}</Typography>}
    {!!item.sources.length&&<Disclosure title="Manuals" count={item.sources.length}>{item.sources.map(key=><Typography key={key} component="a" display="block" href={sources[key].url} target="_blank" rel="noreferrer" color="primary.main" variant="body2">{sources[key].title}</Typography>)}</Disclosure>}
  </Stack>;
}
/** Search the vehicle's task catalog; Enter on text with no match adds it as the owner's own task. */
export function TaskSearch({vid,label,pick}:{vid:VehicleId;label:string;pick:(procedure:Procedure)=>void}){
  const [input,setInput]=useState('');
  const options=useMemo(()=>pickable(vid).sort((a,b)=>a.title.localeCompare(b.title)),[vid]);
  const own=input.trim().slice(0,160);
  const commit=(choice:Procedure|string|null)=>{
    if(!choice)return;
    if(typeof choice==='string'){if(own)pick(customProcedure('custom-'+crypto.randomUUID(),own));}
    else pick(choice);
    setInput('');
  };
  const matches=(option:Procedure,text:string)=>{
    const terms=text.toLowerCase().split(/\s+/).filter(Boolean);
    return terms.every(term=>(option.title+' '+option.description).toLowerCase().includes(term));
  };
  return <Box>
    <Autocomplete freeSolo options={options} value={null} inputValue={input} onInputChange={(_,text,reason)=>{if(reason!=='reset')setInput(text);}} blurOnSelect
      getOptionLabel={option=>typeof option==='string'?option:option.title} onChange={(_,choice)=>commit(choice)}
      filterOptions={(list,state)=>list.filter(option=>matches(option,state.inputValue))}
      renderInput={params=><TextField {...params} label={label} placeholder="Spark plugs, wiper blades…"/>}/>
    {own&&!options.some(option=>matches(option,own))&&<Button size="small" onClick={()=>commit(own)} sx={{mt:.5}}>Add “{own}” as your own job</Button>}
  </Box>;
}
/** Log work (mockup r2 10), a sheet over Home or History. */
export function LogWorkSheet({open,close,data,refresh,saved}:{open:boolean;close:()=>void;data:Overview;refresh:()=>Promise<unknown>;
  /** After saving: open the new record (History), or nothing (Home). */saved?:(row:Session)=>void}){
  return <Sheet name="log-work" open={open} close={close} title="Log work">
    {open&&<LogWork data={data} refresh={refresh} done={row=>{close();saved?.(row);}}/>}
  </Sheet>;
}
const services=['replace','service','clean'];
/**
 * Work that is already done (DIY or shop): one finished record, no walkthrough. Every checked task counts as performed;
 * inspection results stay "not documented" (the record never establishes a condition).
 */
function LogWork({data,refresh,done}:{data:Overview;refresh:()=>Promise<unknown>;done:(row:Session)=>void}){
  const {vehicle}=data,vid=vehicle.id;
  const needs=useNeeds(vid);
  const refreshPlanning=useRefreshPlanning(vid);
  const [date,setDate]=useState(localDate());
  const [miles,setMiles]=useState<number|null>(null);
  const [notes,setNotes]=useState('');
  const [noting,setNoting]=useState(false);
  const [tasks,setTasks]=useState<Procedure[]>([]);
  const [more,setMore]=useState(false);
  const [photos,setPhotos]=useState<{id:string;file:File;url:string}[]>([]);
  const [documentMoves,setDocumentMoves]=useState(false);
  const [destinations,setDestinations]=useState<Partial<Record<Corner,Corner>>>({});
  const [moveReference,setMoveReference]=useState('');
  const [id]=useState(()=>crypto.randomUUID());
  const [created,setCreated]=useState<Session|null>(null);
  useEffect(()=>()=>{for(const photo of photos)URL.revokeObjectURL(photo.url);},[photos]);
  const last=data.readings[0];
  // What is due now, services first: the first four as rows, the rest one tap away with search.
  const due=useMemo(()=>{
    const ids=[...new Set(groupNeeds(needs.data?.items??[]).doNow.flatMap(item=>item.taskId?[item.taskId]:[]))];
    const rows=ids.map(task=>catalog[vid][task]).filter((item):item is Procedure=>!!item);
    return [...rows.filter(item=>services.includes(item.action)),...rows.filter(item=>!services.includes(item.action))];
  },[needs.data,vid]);
  const has=(task:string)=>tasks.some(item=>item.id===task);
  const toggle=(item:Procedure)=>setTasks(current=>current.some(row=>row.id===item.id)?current.filter(row=>row.id!==item.id):[...current,item]);
  const shown=more?due:due.slice(0,4);
  const picked=tasks.filter(item=>!shown.includes(item));
  const tireMove=has('rotate')&&documentMoves?documentedTireMove.safeParse({destinations,reference:moveReference}):null;
  const create=useMutation({mutationFn:async()=>{
    const row=created??await request<Session>(`vehicle/${vid}/sessions`,'POST',{id,historical:true,
      work:work.parse({date,odometer:miles,performedBy:'DIY',provider:'',notes:notes.trim(),cents:null,...(tireMove?.success&&{tireMove:tireMove.data})}),
      tasks:tasks.map(item=>({id:item.id,...(item.id.startsWith('custom-')&&{title:item.title}),reason:'Owner record',milestone:null}))});
    setCreated(row);
    // Photos go on the record's first task (any can hold a service photo); a retry sends only what is left.
    for(const photo of photos){
      const form=new FormData();
      for(const [name,value] of Object.entries({id:photo.id,kind:'photo',task:row.tasks[0].procedure.id,step:servicePhotoStep,position:'Vehicle',notes:'',moment:'progress'}))form.set(name,value);
      form.set('file',photo.file);
      await request<Photo>(`vehicle/${vid}/sessions/${row.id}/media`,'POST',form);
      setPhotos(list=>list.filter(item=>item.id!==photo.id));
    }
    return row;
  },onSuccess:async row=>{await Promise.all([refresh(),refreshPlanning()]);done(row);}});
  const check=(item:Procedure)=><ButtonBase key={item.id} role="checkbox" aria-checked={has(item.id)} onClick={()=>toggle(item)}
    sx={{width:'100%',minHeight:56,justifyContent:'flex-start',gap:1.5,textAlign:'left',borderBottom:1,borderColor:'divider',fontSize:17}}>
    <TickIcon state={has(item.id)?'on':'off'} sx={{color:has(item.id)?'primary.main':'text.secondary',fontSize:30}}/>
    <JobThumb vehicle={vid} task={item.id} size={36}/>
    <span>{item.title}</span>
  </ButtonBase>;
  const chip=(icon:ReactNode,label:string,extra?:ReactNode,onClick?:()=>void)=><ButtonBase component={onClick?'button':'label'} onClick={onClick}
    {...!onClick&&{role:'presentation',tabIndex:-1}} aria-pressed={onClick?noting:undefined}
    sx={theme=>({minHeight:44,gap:1,pl:1.5,pr:1.75,borderRadius:'22px',border:1,...soft('fieldLine','borderColor')(theme),bgcolor:'background.paper',fontSize:15,lineHeight:1.5,fontWeight:600,
      '&:has(input:focus-visible)':{outline:'2px solid',outlineColor:'primary.main'}})}>{icon}{label}{extra}</ButtonBase>;
  return <>
    <Stack>
      {shown.map(check)}
      {picked.map(check)}
      {!more&&<ButtonBase onClick={()=>withTransition(()=>setMore(true),'swap')} sx={{width:'100%',minHeight:52,justifyContent:'flex-start',gap:2,borderBottom:1,borderColor:'divider',color:'primary.main',fontSize:17,fontWeight:650}}>
        <Search sx={{fontSize:30}}/><span>Other work</span>
        {due.length>4&&<Box component="span" sx={{ml:'auto',fontSize:15,fontWeight:600,color:'text.secondary'}}>+{due.length-4} due</Box>}
      </ButtonBase>}
      {more&&<Box sx={{pt:1.5}}><TaskSearch vid={vid} label="Find other work" pick={item=>{if(!has(item.id))setTasks(current=>[...current,item]);}}/></Box>}
    </Stack>
    <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1.25,mt:2}}>
      <DateBox value={date} display={date===localDate()?'Today':shortDate(date)} set={setDate} max={localDate()}/>
      <ReadingField label="Odometer" unit="mi" decimal={false} grouped value={miles} set={setMiles}
        last={last?`Last ${last.miles.toLocaleString('en-US')} mi, ${shortDate(last.observedOn)}`:undefined}/>
    </Box>
    <Stack direction="row" gap={1} flexWrap="wrap" sx={{mt:1.5}}>
      {chip(<PhotoCameraOutlined sx={{fontSize:20}}/>,'Photo',<CaptureInput label="Photo" multiple onFiles={files=>setPhotos(list=>[...list,...files.map(file=>({id:crypto.randomUUID(),file,url:URL.createObjectURL(file)}))])}/>)}
      {chip(<EditNoteOutlined sx={{fontSize:20}}/>,'Note',undefined,()=>setNoting(!noting))}
    </Stack>
    {photos.length>0&&<Stack direction="row" gap={1} flexWrap="wrap" sx={{mt:1.25}}>
      {photos.map(photo=><Box key={photo.id} sx={{position:'relative'}}>
        <Box component="img" src={photo.url} alt="" sx={{width:64,height:64,borderRadius:'10px',objectFit:'cover',display:'block'}}/>
        <IconButton aria-label="Remove photo" onClick={()=>setPhotos(list=>list.filter(item=>item.id!==photo.id))}
          sx={{position:'absolute',top:-10,right:-10,width:28,height:28,bgcolor:'background.paper',boxShadow:1,'&:hover':{bgcolor:'background.paper'}}}><Close sx={{fontSize:16}}/></IconButton>
      </Box>)}
    </Stack>}
    {(noting||notes)&&<TextField label="Note" multiline minRows={2} autoFocus={noting&&!notes} value={notes} onChange={event=>setNotes(event.target.value)}
      slotProps={{htmlInput:{maxLength:10000}}} sx={{mt:1.5}} fullWidth/>}
    {has('rotate')&&<Box sx={{mt:1.5}}><Disclosure title="Tire positions"><Stack gap={1.25}>
        <Button variant={documentMoves?'contained':'outlined'} aria-pressed={documentMoves} sx={{alignSelf:'start'}} onClick={()=>setDocumentMoves(!documentMoves)}>Enter tire moves</Button>
        {documentMoves&&<>
          <Typography variant="body2" color="text.secondary">Enter where each tire went, from the receipt or your notes. Without them, the tires start a new history.</Typography>
          {corners.map(corner=><TextField key={corner} select label={`Tire from ${cornerNames[corner].toLowerCase()}`}
            value={destinations[corner]??''} onChange={event=>setDestinations({...destinations,[corner]:event.target.value as Corner})}>
            <MenuItem value="">Choose a position</MenuItem>
            {corners.map(at=><MenuItem key={at} value={at} disabled={corners.some(other=>other!==corner&&destinations[other]===at)}>{cornerNames[at]}</MenuItem>)}
          </TextField>)}
          <TextField label="Source (receipt or notes)" required value={moveReference} onChange={event=>setMoveReference(event.target.value)} slotProps={{htmlInput:{maxLength:500}}}/>
        </>}
      </Stack></Disclosure></Box>}
    <Message error={create.error}/>
    <SheetActions><Button variant="contained" size="large" sx={{flex:1}} disabled={!tasks.length||!date||create.isPending||tireMove!==null&&!tireMove.success} onClick={()=>create.mutate()}>
      {tasks.length?`Save ${tasks.length} ${tasks.length===1?'job':'jobs'}`:'Save'}
    </Button></SheetActions>
  </>;
}
/** A procedure as a full-screen guide on phones (UI overhaul §4.9), with an optional action such as Add to visit. */
export function GuideDialog({vehicle,item,close,action}:{vehicle:VehicleId;item:Procedure|null;close:()=>void;action?:{label:string;run:(item:Procedure)=>void}}){
  const theme=useTheme();
  const phone=useMediaQuery(theme.breakpoints.down('sm'));
  return <Dialog open={!!item} onClose={close} fullScreen={phone} fullWidth maxWidth="sm" scroll="paper" aria-labelledby="guide-title">
    <Held open={!!item}>{item&&<><DialogTitle id="guide-title">{item.title}</DialogTitle>
      <DialogContent dividers sx={{pt:1,'& > .MuiStack-root > .MuiBox-root:first-of-type':{borderTop:0}}}><ProcedureDetails item={item} vehicle={vehicle}/></DialogContent>
      <DialogActions sx={{px:3,py:1.25}}><Button onClick={close}>Close</Button>
        {action&&<Button variant="contained" startIcon={<Add/>} onClick={()=>{action.run(item);close();}}>{action.label}</Button>}</DialogActions></>}</Held>
  </Dialog>;
}
// The Plan's area names and order (UI council M5/M6).
const libraryChips=[['all','All'],['Under hood','Under the hood'],['Wheels','Wheels and brakes'],['Underbody','Underbody'],['Cabin','Cabin'],['Finalize','Finish'],['specs','Specifications']] as const;
const areaLabel=Object.fromEntries(libraryChips) as Record<string,string>;
const chipRank=(category:string)=>{const index=libraryChips.findIndex(([key])=>key===category);return index<0?libraryChips.length:index;};
/** The CR-V's non-guided "Replace engine coolant" twin: hidden from the list only; records that use it still read. */
const libraryHidden:Record<VehicleId,string[]>={camry:[],crv:['engine-coolant']};
/** Within an area: the frequent jobs (oil change, tire rotation), then other service work, then inspections and checks. */
const routineRank=(item:Procedure)=>['oil-filter','rotate'].includes(item.id)?0:item.action==='inspect'?2:1;
export function LibraryView({id,showSpecs=false,add,setup}:{id:VehicleId;showSpecs?:boolean;add?:(taskId:string)=>void;setup?:InstalledSetup|null}){
  const [quick,setQuick]=useState(false);
  const [query,setQuery]=useState('');
  const [scope,setScope]=useState<string>(showSpecs?'specs':'all');
  const [guide,setGuide]=useState<Procedure|null>(null);
  const specs=scope==='specs';
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const procedures=pickable(id).filter(item=>{
    const text=[item.title,item.description,item.action,...item.specs.map(spec=>spec.text)].join(' ').toLowerCase();
    return !libraryHidden[id].includes(item.id)&&(scope==='all'||specs||scope===item.category)&&(!specs||item.specs.length>0)&&terms.every(term=>text.includes(term));
  }).sort((a,b)=>chipRank(a.category)-chipRank(b.category)||routineRank(a)-routineRank(b)||a.title.localeCompare(b.title));
  const grouped=scope==='all';
  return <>
    <LinkRow first title="Quick reference" detail="Torque, fluids and tire pressure" onClick={()=>setQuick(true)}/>
    <QuickReferenceSheet open={quick} close={()=>setQuick(false)} vehicle={id} setup={setup}/>
    <Box sx={{height:12}}/>
    <TextField placeholder={specs?'Search specifications':'Search guides'} value={query} onChange={e=>setQuery(e.target.value)} fullWidth
      slotProps={{htmlInput:{'aria-label':specs?'Search specifications':'Search guides',enterKeyHint:'search'},input:{startAdornment:<InputAdornment position="start"><Search/></InputAdornment>}}}/>
    <Stack direction="row" gap={1} role="group" aria-label="Category" sx={{overflowX:'auto',mx:{xs:-2,sm:0},px:{xs:2,sm:0},pt:1.5,pb:2,flexWrap:{sm:'wrap'},scrollbarWidth:'none',...chipFade}}>
      {libraryChips.map(([key,label])=>{const on=scope===key;return <ButtonBase key={key} aria-pressed={on} onClick={()=>withTransition(()=>setScope(key),'swap')}
        sx={theme=>({height:40,px:2,borderRadius:'20px',flex:'none',fontSize:15,fontWeight:on?650:550,border:1,
          borderColor:on?'transparent':'divider',...(on?soft('primarySoft')(theme):{bgcolor:'background.paper'}),color:'text.primary'})}>{label}</ButtonBase>;})}
    </Stack>
    {!procedures.length&&<Empty icon={<SearchOff/>} title="No matches" action={<Button onClick={()=>{setQuery('');setScope('all');}}>Clear filters</Button>}/>}
    {specs?procedures.map(item=><Box component="section" key={item.id} sx={{...cardSx,px:2,py:1.5,mt:1.5}}>
      <Typography component="h2" sx={{fontSize:17,fontWeight:650}}>{item.title}</Typography>
      <Box component="ul" sx={{pl:2.3,my:.8}}>{item.specs.map(spec=><li key={spec.text}><Typography variant="body2">{spec.text}</Typography></li>)}</Box>
      <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
        {[...new Set(item.specs.map(spec=>spec.source))].map(source=><Typography component="a" variant="caption" color="primary.main" key={source} href={sources[source].url} target="_blank" rel="noreferrer">{sources[source].title}</Typography>)}
        <Button size="small" onClick={()=>setGuide(item)} sx={{ml:'auto'}}>Guide</Button>
      </Stack>
    </Box>):[...new Set(procedures.map(item=>grouped?item.category:''))].map((category,index)=><Group key={category} first={!index} title={category&&(areaLabel[category]??category)}>
      {/* The picture and the title alone: skill level and minutes repeated on every row were noise (audit 2026-12-14). */}
      {procedures.filter(item=>!category||item.category===category).map(item=><ButtonBase key={item.id} onClick={()=>setGuide(item)}
        sx={{...rowLine(thumbInset),width:'100%',minHeight:68,justifyContent:'flex-start',textAlign:'left',gap:1.5,py:1,px:2}}>
        <JobThumb vehicle={id} task={item.id}/>
        <Typography sx={{flex:1,minWidth:0,fontWeight:600,lineHeight:1.3}}>{item.title}</Typography>
        <ChevronRight sx={{color:'text.secondary',mr:-.75}}/>
      </ButtonBase>)}
    </Group>)}
    <Box mt={2}><Disclosure title="Manuals and service information">
      {Object.values(sources).filter(item=>id==='camry'?!/Honda/.test(item.publisher):/Honda/.test(item.publisher)).map(item=><Typography key={item.url} component="a" href={item.url} target="_blank" rel="noreferrer" color="primary.main" variant="body2" sx={{display:'flex',alignItems:'center',minHeight:48}}>{item.title}</Typography>)}
    </Disclosure></Box>
    <GuideDialog vehicle={id} item={guide} close={()=>setGuide(null)} action={add?{label:'Add to visit',run:item=>add(item.id)}:undefined}/>
  </>;
}
