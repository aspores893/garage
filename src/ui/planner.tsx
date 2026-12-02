'use client';
import { Fragment,useMemo,useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Add,ArrowForward,OpenInNew,PrintOutlined,ShoppingCartOutlined } from '@mui/icons-material';
import { Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,Checkbox,Chip,MenuItem,Paper,Stack,TextField,Typography } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import { catalog,customProcedure,multipoint } from '../content/catalog';
import { sources } from '../content/sources';
import photoCredits from '../content/photo-credits.json';
import { fieldGuide } from '../content/field-guide';
import {ServiceFitments} from './setup';
import {supplyKey} from '../domain/supplies';
import { preparation,phase } from '../domain/preparation';
import { localDate,profiles,type Procedure,type Session,type TaskSnapshot,type VehicleId,work } from '../domain/model';
import { resumeStep } from '../domain/walkthrough';
import { arrange,parseMinder,planHonda,planToyota,scheduledToyotaPages,toyotaMilestone } from '../domain/schedule';
import { type Overview,request } from './api';
import { Empty,Message,NumberField,PageTitle,Panel } from './common';
import {cornerNames,corners,documentedTireMove,type Corner} from '../domain/rotation';
import type { Intent } from './dashboard';

export function GuideVisuals({vehicle,item,compact=false,scope='all'}:{vehicle:VehicleId;item:Procedure;compact?:boolean;scope?:'all'|'figure'|'photos'}){
  const guide=fieldGuide(vehicle,item);
  const photos=guide.photos.map(([id,caption])=>({caption,credit:photoCredits.find(row=>row.id===id)})).filter(row=>row.credit);
  const showFigure=scope!=='photos'&&!!guide.figure;
  const showPhotos=scope!=='figure'&&photos.length>0;
  if(!showFigure&&!showPhotos&&!(scope==='all'&&guide.url))return null;
  const vehicleFigure=['crv-bay','camry-bay','rear-intake','battery-trunk'].includes(guide.figure??'');
  return <Stack gap={1}>
    {showFigure&&<Box component="figure" sx={{m:0}}>
      <Box component="img" src={`/guide/${guide.figure}.svg`} alt={guide.figure==='tread'?'Measure the inner, center and outer main grooves with a tread gauge.':guide.figure==='pad'?'Measure pad lining separately from the backing plate.':guide.figure==='boot'?'Rubber folds and clamps at each end of the CV boot.':`${vehicleFigure?profiles[vehicle].short+' ':''}${item.title}. ${vehicleFigure?'Component location':'Component diagram'}.`} sx={{display:'block',width:'100%',maxHeight:compact?182:265,objectFit:'contain',bgcolor:'#edf4f2',borderRadius:1}}/>
      <Typography component="figcaption" variant="caption" color="text.secondary" mt={.35}>{vehicleFigure?'Original vehicle diagram':'Original component diagram'}</Typography>
    </Box>}
    {showPhotos&&<Box>
      <Typography variant="body2" fontWeight={700}>Reference photos <Typography component="span" variant="caption" color="text.secondary">from other vehicles</Typography></Typography>
      <Box sx={{display:'grid',gridTemplateColumns:photos.length===1?'1fr':'repeat(2,minmax(0,1fr))',gap:1,mt:.5}}>
        {photos.map(({caption,credit})=><Box component="figure" key={credit!.id} sx={{minWidth:0,m:0}}>
          <Box component="img" src={`/guide/${credit!.id}.webp`} alt="" loading="lazy" sx={{display:'block',width:'100%',height:compact?112:150,objectFit:'contain',bgcolor:'action.hover',borderRadius:1}}/>
          <Typography component="figcaption" variant="caption" display="block" mt={.4}>{caption}</Typography>
        </Box>)}
      </Box>
      <Box component="details" sx={{mt:.5,fontSize:13,'& summary':{cursor:'pointer',py:1,color:'text.secondary'}}}><summary>Photo credits</summary>
        {photos.map(({credit})=><Typography key={credit!.id} component="p" variant="caption" mb={1}><a href={credit!.source} target="_blank" rel="noreferrer">{credit!.title}</a> by {credit!.author}. {credit!.licenseUrl?<a href={credit!.licenseUrl} target="_blank" rel="noreferrer">{credit!.license}</a>:credit!.license}. {credit!.changes}.</Typography>)}
      </Box>
    </Box>}
    {scope==='all'&&guide.url&&<Button href={guide.url} target="_blank" rel="noreferrer" size="small" endIcon={<OpenInNew/>} sx={{alignSelf:'start'}}>Owner’s manual, p. {guide.page}</Button>}
  </Stack>;
}
export function ProcedureDetails({item,vehicle,working=false,includeSpecs=true}:{item:Procedure;vehicle:VehicleId;working?:boolean;includeSpecs?:boolean}){
  const guide=fieldGuide(vehicle,item);
  const description=item.description!==item.title&&!item.steps.some(step=>step.instruction===item.description);
  return <Stack gap={1.4}>
    {!working&&<>
      {guide.cues?<Typography>{guide.cues[0]}</Typography>:description&&<Typography>{item.description}</Typography>}
      <GuideVisuals vehicle={vehicle} item={item}/>
      {guide.cues&&<Box><Typography variant="body2"><strong>Normal </strong>{guide.cues[1]}</Typography><Typography variant="body2" mt={.5}><strong>Watch for </strong>{guide.cues[2]}</Typography></Box>}
    </>}
    {item.skill==='Factory procedure needed'&&<Typography variant="body2" color="warning.main">Confirm the factory procedure for your vehicle before starting.</Typography>}
    {!!item.prep.length&&<Box><Typography fontWeight={750}>Before you start</Typography>{item.prep.map(text=><Typography variant="body2" key={text}>{text}</Typography>)}</Box>}
    {!!item.tools.length&&<Typography variant="body2"><strong>Tools </strong>{item.tools.join(', ')}</Typography>}
    {!!item.supplies.length&&<Typography variant="body2"><strong>Supplies </strong>{item.supplies.join(', ')}</Typography>}
    {!working&&<Box component="ol" sx={{m:0,pl:2.5}}>{item.steps.map(step=><Box key={step.id} component="li" mb={.75}><Typography variant="body2" fontWeight={700}>{step.label}</Typography><Typography variant="body2">{step.instruction}</Typography></Box>)}</Box>}
    {includeSpecs&&item.specs.map(spec=><Box key={spec.text}><Typography variant="body2">{spec.text}</Typography><Typography component="a" href={sources[spec.source].url} target="_blank" rel="noreferrer" color="primary.main" variant="caption">{spec.section}</Typography></Box>)}
    <Typography variant="body2"><strong>When to stop </strong>{item.stop}</Typography>
    {item.final!=='Record what you observed, any inaccessible areas, and the follow-up you plan.'&&<Typography variant="body2"><strong>Final check </strong>{item.final}</Typography>}
    {item.disposal!=='No consumables expected.'&&<Typography variant="body2"><strong>Disposal </strong>{item.disposal}</Typography>}
    {!!item.sources.length&&<Box component="details" sx={{'& summary':{py:1,cursor:'pointer'}}}><summary>Service references</summary>{item.sources.map(key=><Typography key={key} component="a" display="block" href={sources[key].url} target="_blank" rel="noreferrer" color="primary.main" variant="body2">{sources[key].title}</Typography>)}</Box>}
  </Stack>;
}
const draftTasks=(ids:string[],vehicle:VehicleId,reason:string,milestone:number|null=null)=>ids.map(id=>({procedure:catalog[vehicle][id],reason,milestone}));
const minderMeaning:Record<string,string>={A:'engine oil',B:'Oil and filter change, plus inspections','1':'Tire rotation','2':'air filters and drive belt','3':'CVT fluid','4':'spark plugs and valve clearance','5':'engine coolant','6':'AWD rear differential fluid','7':'Brake fluid'};
type PlannedTask=TaskSnapshot & {status?:string;date?:string|null};
export function Planner({data,open,refresh,historical=false,cancel,intent='schedule'}:{data:Overview;open:(session:Session)=>void;refresh:()=>Promise<unknown>;historical?:boolean;cancel?:()=>void;intent?:Intent}){
  const {vehicle,sessions,entries}=data;
  const [code,setCode]=useState('');
  const [oil,setOil]=useState<number|null>(null);
  const [date,setDate]=useState(localDate());
  const [miles,setMiles]=useState<number|null>(historical?null:vehicle.odometer);
  const [performedBy,setPerformedBy]=useState<'DIY'|'Dealership'|'Independent shop'|'Other'>('DIY');
  const [taskId,setTaskId]=useState('');
  const [custom,setCustom]=useState('');
  const currentMilestone=Math.max(5000,Math.floor((vehicle.odometer??profiles.camry.approximate)/5000)*5000);
  const wheelArea=intent==='wheel-area'&&!historical;
  const quick=intent==='oil'||intent==='rotate'||wheelArea;
  const [shopReport,setShopReport]=useState(false);
  const [reportReference,setReportReference]=useState('');
  const [documentMoves,setDocumentMoves]=useState(false);
  const [destinations,setDestinations]=useState<Partial<Record<Corner,Corner>>>({});
  const [moveReference,setMoveReference]=useState('');
  const initialSource=intent==='inspection'?'inspection':intent==='milestone'?'milestone':'recommended';
  const initialTasks=()=>{
    if(wheelArea)return arrange(draftTasks(['tires','brake-visual'],vehicle.id,'Wheel-area inspection'));
    if(intent==='inspection')return arrange(draftTasks(multipoint(vehicle.id),vehicle.id,'Owner multipoint inspection'));
    if(intent==='oil')return arrange(draftTasks(['oil-filter'],vehicle.id,'Routine oil and filter service'));
    if(intent==='rotate')return draftTasks(['rotate'],vehicle.id,'Owner selected tire rotation');
    if(intent==='milestone'&&vehicle.id==='camry'){
      const row=toyotaMilestone(currentMilestone,vehicle.flags);
      return arrange(draftTasks(row.tasks,'camry',`Toyota ${currentMilestone.toLocaleString('en-US')} mi / ${row.months} months`,currentMilestone));
    }
    return null;
  };
  const [choice,setChoice]=useState<PlannedTask[]|null>(initialTasks);
  const [error,setError]=useState<unknown>();
  const [startId]=useState(()=>crypto.randomUUID());
  const [source,setSource]=useState<'recommended'|'inspection'|'milestone'>(initialSource);
  const [milestone,setMilestone]=useState(currentMilestone);
  const recentMinder=entries.filter(row=>row.kind==='minder').sort((a,b)=>b.date.localeCompare(a.date))[0];
  const validCode=(()=>{try{parseMinder(code);return code;}catch{return '';}})();
  const plan=historical?[]:vehicle.id==='camry'?planToyota(vehicle,sessions,date):planHonda(vehicle,sessions,date,validCode);
  const parsedMinder=validCode?parseMinder(validCode):[];
  const deferred=[...new Map(sessions.flatMap(row=>row.tasks.filter(task=>row.work.taskStates[task.procedure.id]==='deferred').map(task=>[task.procedure.id,task.procedure.title] as const))).values()];
  const selected=useMemo(()=>choice??[],[choice]);
  const canDocument=historical&&selected.some(row=>row.procedure.id==='rotate');
  const tireMove=canDocument&&documentMoves?documentedTireMove.safeParse({destinations,reference:moveReference}):null;
  const create=useMutation({mutationFn:async()=>{
    const record=work.parse({date,odometer:miles,performedBy:shopReport&&performedBy!=='Dealership'?'Independent shop':performedBy,
      code:code.trim(),oilLife:oil,...(shopReport&&{wheelAccess:'shop-report',wheelReport:reportReference}),
      ...(tireMove?.success&&{tireMove:tireMove.data})});
    return request<Session>(`vehicle/${vehicle.id}/sessions`,'POST',{id:startId,historical,work:record,
      tasks:selected.map(({procedure,reason,milestone})=>({id:procedure.id,title:procedure.title,reason,milestone}))});
  },onSuccess:row=>{void refresh();open(row);}});
  const materials=useMemo(()=>shopReport?[]:preparation(vehicle.id,selected,entries,data.equipment,data.setup),
    [vehicle.id,selected,entries,data.equipment,data.setup,shopReport]);
  const groups=useMemo(()=>selected.reduce((map,row)=>{
    const key=phase(row.procedure);map.set(key,[...(map.get(key)??[]),row]);return map;
  },new Map<string,PlannedTask[]>()),[selected]);
  const estimatedTasks=selected.filter(row=>row.procedure.minutes).length;
  const time=selected.reduce((sum,{procedure})=>procedure.minutes?[sum[0]+procedure.minutes[0],sum[1]+procedure.minutes[1]]:sum,[0,0]);
  const fitmentChoices=materials.flatMap(item=>{
    const key=supplyKey.safeParse(item.key);
    return key.success&&(item.kind==='part'||item.kind==='fluid'&&!!item.stockFitment)?[key.data]:[];
  });
  const [fitmentOpen,setFitmentOpen]=useState(false);
  const missing=materials.some(item=>item.toBuy>0);
  const shop=useMutation({mutationFn:()=>request<{added:number}>(`vehicle/${vehicle.id}/preparation-shopping`,'POST',
    {tasks:selected.map(row=>row.procedure.id).filter(id=>!!catalog[vehicle.id][id])}),onSuccess:refresh});
  const mutate=(row:PlannedTask)=>setChoice(previous=>previous?.some(item=>item.procedure.id===row.procedure.id)?previous.filter(item=>item.procedure.id!==row.procedure.id):arrange([...(previous??[]),row]));
  const selectInterval=(miles:number)=>{
    setSource('milestone');setMilestone(miles);
    const row=toyotaMilestone(miles,vehicle.flags);
    setChoice(arrange(draftTasks(row.tasks,'camry',`Toyota ${miles.toLocaleString('en-US')} mi / ${row.months} months`,miles)));
  };
  const selectRecommended=()=>{
    try {
      setError(null);
      if(source==='inspection')setChoice(arrange(draftTasks(multipoint(vehicle.id),vehicle.id,'Owner multipoint inspection')));
      else if(source==='milestone')selectInterval(milestone);
      else if(vehicle.id==='crv'&&code.trim()){
        parseMinder(code);
        setChoice(arrange(planHonda(vehicle,sessions,date,code).filter(item=>item.status==='Observed'||item.status==='Due'||item.status==='Overdue')));
      }else setChoice(arrange(plan.filter(item=>item.status==='Due'||item.status==='Overdue'||item.status==='History needed')));
    }catch(error){setError(error);}
  };
  const setMinder=(value:string)=>{
    setCode(value.toUpperCase());setError(null);
    if(!value.trim()){setChoice(null);return;}
    try{parseMinder(value);setChoice(arrange(planHonda(vehicle,sessions,date,value).filter(item=>['Observed','Due','Overdue'].includes(item.status))));}
    catch{setChoice(null);}
  };
  return <>
    <PageTitle title={historical?'Log past work':intent==='oil'?'Oil change':intent==='rotate'?'Tire rotation':wheelArea?'Inspect wheel area':'Plan service'}
      action={cancel&&<Button onClick={cancel}>Back to history</Button>}/>
    <Stack gap={2.5}>
      {!historical&&!quick&&sessions.filter(row=>row.status==='draft').map(row=>{
        const step=resumeStep(row);
        return <Alert key={row.id} severity="info" action={<Button onClick={()=>open(row)}>Resume</Button>}>
          <Typography fontWeight={750}>{step?.procedure.title??'Draft service'}</Typography>
          <Typography variant="body2">{step?.position!=='Vehicle'&&step?.position?step.position+' / ':''}{row.work.date}</Typography>
        </Alert>;
      })}
      <Message error={error??create.error}/>
      {wheelArea&&<Stack gap={1.5}>
        <Stack direction="row" gap={1} role="group" aria-label="Wheel inspection access">
          <Button aria-pressed={!shopReport} variant={!shopReport?'contained':'outlined'} onClick={()=>{
            if(shopReport)setChoice(current=>arrange((current??[]).map(task=>task.procedure.id==='brakes'?draftTasks(['brake-visual'],vehicle.id,'Wheel-area inspection')[0]:task)));
            setShopReport(false);
          }}>Grounded check</Button>
          <Button aria-pressed={shopReport} variant={shopReport?'contained':'outlined'} onClick={()=>{
            if(!shopReport)setChoice(current=>arrange((current??[]).map(task=>task.procedure.id==='brake-visual'?draftTasks(['brakes'],vehicle.id,'Documented shop measurements')[0]:task)));
            setShopReport(true);
          }}>Shop report</Button>
        </Stack>
        {shopReport&&<Stack gap={1.25}>
          <TextField label="Shop or report reference" required value={reportReference} onChange={e=>setReportReference(e.target.value)}
            slotProps={{htmlInput:{maxLength:500}}}/>
          <Stack direction={{xs:'column',sm:'row'}} gap={1.25}>
            <TextField label="Inspection date" type="date" value={date} onChange={e=>setDate(e.target.value)} slotProps={{inputLabel:{shrink:true}}}/>
            <NumberField label="Inspection odometer" unit="mi" value={miles} set={setMiles}/>
            <TextField select label="Performed by" value={performedBy==='Dealership'?'Dealership':'Independent shop'}
              onChange={e=>setPerformedBy(e.target.value as 'Dealership'|'Independent shop')}>
              <MenuItem value="Independent shop">Independent shop</MenuItem><MenuItem value="Dealership">Dealership</MenuItem>
            </TextField>
          </Stack>
        </Stack>}
      </Stack>}
      {(!quick||historical)&&<Panel><Stack gap={2}>
        {!historical&&!quick&&<Stack direction="row" flexWrap="wrap" gap={1} role="group" aria-label="Planning method">
          <Button aria-pressed={source==='recommended'} variant={source==='recommended'?'contained':'outlined'} onClick={()=>{setSource('recommended');setChoice(null);}}>
            {vehicle.id==='camry'?'Scheduled service':'Maintenance Minder'}
          </Button>
          <Button aria-pressed={source==='inspection'} variant={source==='inspection'?'contained':'outlined'} onClick={()=>{setSource('inspection');setChoice(arrange(draftTasks(multipoint(vehicle.id),vehicle.id,'Owner multipoint inspection')));setCode('');}}>
            Inspection
          </Button>
          {vehicle.id==='camry'&&<Button aria-pressed={source==='milestone'} variant={source==='milestone'?'contained':'outlined'} onClick={()=>selectInterval(milestone)}>By mileage</Button>}
        </Stack>}
        {source==='milestone'&&<TextField select label="Service interval" value={milestone} onChange={e=>selectInterval(Number(e.target.value))}>
          {[...scheduledToyotaPages.map(item=>item.miles),...[125000,130000,135000,140000,145000,150000,155000,160000,200000,250000,300000]].map(miles=><MenuItem key={miles} value={miles}>{miles.toLocaleString('en-US')} mi</MenuItem>)}
        </TextField>}
        {vehicle.id==='crv'&&!quick&&(historical||source==='recommended')&&<Stack direction={{xs:'column',sm:'row'}} gap={1.5}>
          <TextField autoFocus={intent==='schedule'} label="Dashboard code" value={code} placeholder="B167" onChange={e=>setMinder(e.target.value)} onKeyDown={e=>{if(!historical&&e.key==='Enter')selectRecommended();}} error={!!code.trim()&&!validCode} helperText={code.trim()&&!validCode?'Use the letters and numbers beside the wrench, such as B167.':recentMinder?`Last code: ${recentMinder.title} on ${recentMinder.date}`:undefined}/>
        </Stack>}
        {!historical&&parsedMinder.length>0&&<Box component="dl" aria-label="Code meanings" sx={{display:'grid',gridTemplateColumns:'2ch 1fr',columnGap:1.4,rowGap:.4,m:0,pl:1.5,borderLeft:2,borderColor:'primary.main'}}>
          {parsedMinder.map(key=><Fragment key={key}><Box component="dt" fontWeight={800}>{key}</Box><Box component="dd" m={0}>{minderMeaning[key]}</Box></Fragment>)}
        </Box>}
        <Stack direction={historical||source==='milestone'?{xs:'column',sm:'row'}:'row'} gap={1.2}>
          {vehicle.id==='crv'&&!quick&&(historical||source==='recommended')&&<NumberField label="Oil life" value={oil} set={setOil} unit="%" max={100}/>}
          {(historical||source==='milestone')&&<TextField label="Service date" type="date" value={date} onChange={e=>setDate(e.target.value)} slotProps={{inputLabel:{shrink:true}}}/>}
          <NumberField label="Odometer" value={miles} set={setMiles} unit="mi"/>
          {historical&&<TextField select label="Performed by" value={performedBy} onChange={e=>setPerformedBy(e.target.value as typeof performedBy)} sx={{minWidth:170}}>
            {['DIY','Dealership','Independent shop','Other'].map(name=><MenuItem key={name} value={name}>{name}</MenuItem>)}
          </TextField>}
        </Stack>
        {!historical&&!quick&&source==='recommended'&&!validCode&&!code.trim()&&choice===null&&<Box><Button variant="outlined" onClick={selectRecommended}>Review scheduled work</Button></Box>}
        {source==='milestone'&&<Typography variant="body2" color="text.secondary">{toyotaMilestone(milestone,vehicle.flags).months} months if reached before this mileage.{!toyotaMilestone(milestone,vehicle.flags).page?' Projected beyond Toyota’s printed schedule.':''}</Typography>}
      </Stack></Panel>}
      <Panel><Stack gap={1.35}>
        {selected.length>0&&<Stack direction="row" justifyContent="space-between" gap={1} alignItems="baseline"><Typography component="h2" variant="h5">Planned work</Typography>{time[1]>0&&<Typography variant="body2" color="text.secondary">{time[0]}–{time[1]} min{estimatedTasks<selected.length?' for '+estimatedTasks+' timed tasks':''}</Typography>}</Stack>}
        {[...groups.entries()].map(([name,rows],groupIndex)=><Box key={name} sx={{borderTop:groupIndex?1:0,borderColor:'divider',pt:groupIndex?1.5:0}}>
          {groups.size>1&&<Typography component="h3" variant="subtitle2" color="text.secondary">{name}</Typography>}
          {rows.map(item=><Stack key={item.procedure.id} direction="row" alignItems="center" gap={1.3} py={.55}>
            <Box flex={1} minWidth={0}><Typography fontWeight={680}>{item.procedure.title}</Typography>
              {item.status&&item.status!=='Observed'&&<Typography variant="caption" color="text.secondary">{item.status}. {item.reason}</Typography>}</Box>
            <Checkbox checked onChange={()=>mutate(item)} slotProps={{input:{'aria-label':'Include '+item.procedure.title}}}/>
          </Stack>)}
        </Box>)}
        {wheelArea&&<Stack direction="row" gap={.5} flexWrap="wrap">
          {['hoses','cv',...(vehicle.id==='crv'?['suspension']:['ball','steering'])].map(task=>{
            const included=selected.some(row=>row.procedure.id===task);
            const labels:Record<string,string>={hoses:'Brake hoses and lines',cv:'CV boots',suspension:'Suspension',ball:'Ball joints',steering:'Steering linkage'};
            return <Button key={task} aria-pressed={included} variant={included?'contained':'outlined'} onClick={()=>mutate(draftTasks([task],vehicle.id,'Wheel-area inspection')[0])}>
              {labels[task]}
            </Button>;
          })}
        </Stack>}
        {canDocument&&<Accordion disableGutters elevation={0}>
          <AccordionSummary expandIcon={<ExpandMore/>}>Documented tire positions</AccordionSummary>
          <AccordionDetails><Stack gap={1.25}>
            <Button variant={documentMoves?'contained':'outlined'} aria-pressed={documentMoves} sx={{alignSelf:'start'}} onClick={()=>setDocumentMoves(!documentMoves)}>Record known moves</Button>
            {documentMoves&&<>
              <Typography variant="body2" color="text.secondary">Use the actual positions from the rotation record. A rotation with unknown positions starts a new tire history.</Typography>
              {corners.map(corner=><TextField key={corner} select label={`Tire from ${cornerNames[corner].toLowerCase()}`}
                value={destinations[corner]??''} onChange={event=>setDestinations({...destinations,[corner]:event.target.value as Corner})}>
                <MenuItem value="">Installed corner</MenuItem>
                {corners.map(at=><MenuItem key={at} value={at} disabled={corners.some(other=>other!==corner&&destinations[other]===at)}>{cornerNames[at]}</MenuItem>)}
              </TextField>)}
              <TextField label="Source of actual positions" required value={moveReference} onChange={event=>setMoveReference(event.target.value)}
                slotProps={{htmlInput:{maxLength:500}}}/>
            </>}
          </Stack></AccordionDetails>
        </Accordion>}
        {intent==='rotate'&&!selected.some(row=>row.procedure.id==='tires')&&<Button sx={{alignSelf:'start',minHeight:44}}
          onClick={()=>mutate(draftTasks(['tires'],vehicle.id,'Grounded tire check before rotation')[0])}>Add grounded tire inspection</Button>}
        <Accordion disableGutters elevation={0} defaultExpanded={historical}><AccordionSummary expandIcon={<ExpandMore/>}>Add other work</AccordionSummary><AccordionDetails><Stack gap={1.5}>
        <Stack direction={{xs:'column',sm:'row'}} gap={1.5}>
          <TextField select label="Maintenance task" value={taskId} onChange={e=>setTaskId(e.target.value)} sx={{flex:1}}>
            <MenuItem value="">Choose a task</MenuItem>{Object.values(catalog[vehicle.id]).map(item=><MenuItem key={item.id} value={item.id}>{item.title}</MenuItem>)}
          </TextField>
          <Button startIcon={<Add/>} disabled={!taskId||selected.some(item=>item.procedure.id===taskId)} onClick={()=>{mutate(draftTasks([taskId],vehicle.id,'Manually selected')[0]);setTaskId('');}}>Add task</Button>
        </Stack>
        <Stack direction={{xs:'column',sm:'row'}} gap={1.5}>
          <TextField label="Custom task name" value={custom} onChange={event=>setCustom(event.target.value)} sx={{flex:1}}/>
          <Button startIcon={<Add/>} disabled={!custom.trim()} onClick={()=>{mutate({procedure:customProcedure('custom-'+crypto.randomUUID(),custom.trim().slice(0,160)),reason:'Owner-defined',milestone:null});setCustom('');}}>Add custom task</Button>
        </Stack>
        </Stack></AccordionDetails></Accordion>
      </Stack></Panel>
      {!historical&&!!materials.length&&<Accordion variant="outlined" disableGutters defaultExpanded={quick&&!wheelArea}>
        <AccordionSummary expandIcon={<ExpandMore/>}>Tools and parts</AccordionSummary><AccordionDetails><Stack gap={1.4}>
        <Stack direction="row" gap={1} flexWrap="wrap"><Button startIcon={<PrintOutlined/>} onClick={()=>window.print()}>Print list</Button>
          {missing&&<Button startIcon={<ShoppingCartOutlined/>} disabled={shop.isPending} onClick={()=>shop.mutate()}>Add shortages to shopping list</Button>}
          {!!fitmentChoices.length&&<Button aria-expanded={fitmentOpen} onClick={()=>setFitmentOpen(!fitmentOpen)}>
            {fitmentOpen?'Close fitment':'Service fitment'}
          </Button>}
        </Stack>
        {fitmentOpen&&!!fitmentChoices.length&&<ServiceFitments id={vehicle.id} data={data} refresh={refresh} choices={fitmentChoices}/>}
        <Message error={shop.error}/>{shop.isSuccess&&<Typography role="status" variant="body2">
          {shop.data.added?`Added ${shop.data.added} ${shop.data.added===1?'item':'items'}.`:'Shopping list is current.'}
        </Typography>}
        {materials.map(item=><Stack direction="row" key={item.key} alignItems="start" gap={1} justifyContent="space-between">
          <Box minWidth={0}><Typography fontWeight={700}>{item.title}{item.sku?' / '+item.sku:''}</Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              {[item.kind!=='tool'&&item.quantity!==null?`${item.quantity} ${item.unit} planned`:'',
                item.kind!=='tool'&&item.available>0?`${item.available} ${item.unit} on hand`:'',
                item.pending>0?`${item.pending} ${item.unit} on shopping list`:'',
                item.torqueNm!==undefined?`Drain fastener ${item.torqueNm} N·m`:''].filter(Boolean).join(' / ')}
            </Typography>
            {item.detail&&<Typography variant="caption" color="text.secondary">{item.detail}</Typography>}
          </Box>
          <Chip size="small" color={item.status==='Ready'?'success':'default'} label={item.status} variant="outlined"/>
        </Stack>)}
      </Stack></AccordionDetails></Accordion>}
      {!historical&&!quick&&source==='recommended'&&(plan.length>0||deferred.length>0)&&<Accordion variant="outlined" disableGutters>
        <AccordionSummary expandIcon={<ExpandMore/>}><Typography fontWeight={750}>Schedule and service history</Typography></AccordionSummary>
        <AccordionDetails><Stack gap={1.5}>
          {deferred.length>0&&<Typography variant="body2">Previously deferred: {deferred.join(', ')}</Typography>}
          {plan.map(item=><Stack key={item.procedure.id} direction="row" alignItems="center" gap={1}><Checkbox checked={selected.some(row=>row.procedure.id===item.procedure.id)} onChange={()=>mutate(item)} slotProps={{input:{'aria-label':item.procedure.title}}}/>
            <Box><Typography fontWeight={700}>{item.procedure.title}</Typography><Typography variant="body2" color="text.secondary">{item.status==='Observed'?item.reason.replace('Observed Honda code ','Minder code ').split(' / ')[0]:item.status+' / '+item.reason}{item.date?' / '+item.date:''}</Typography></Box></Stack>)}
        </Stack></AccordionDetails>
      </Accordion>}
      {selected.length>0&&<Paper variant="outlined" sx={{position:'sticky',bottom:{xs:'calc(68px + env(safe-area-inset-bottom, 0px))',md:12},zIndex:10,p:1.2}}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1.3}>
          <Typography variant="body2" fontWeight={750}>{selected.length} {selected.length===1?'task':'tasks'} selected</Typography>
          <Button variant="contained" endIcon={<ArrowForward/>} disabled={create.isPending||!date||!!code.trim()&&!validCode||shopReport&&!reportReference.trim()||tireMove!==null&&!tireMove.success} onClick={()=>create.mutate()}>{historical?'Log past work':'Start session'}</Button>
        </Stack>
      </Paper>}
    </Stack>
  </>;
}
export function LibraryView({id,showSpecs=false}:{id:VehicleId;showSpecs?:boolean}){
  const [query,setQuery]=useState('');
  const [scope,setScope]=useState('All categories');
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const procedures=Object.values(catalog[id]).filter(item=>{
    const text=[item.title,item.description,item.action,...item.specs.map(spec=>spec.text)].join(' ').toLowerCase();
    return (scope==='All categories'||scope===item.category)&&(!showSpecs||item.specs.length>0)&&terms.every(term=>text.includes(term));
  });
  return <>
    <PageTitle title={showSpecs?'Specifications':'Service library'}/>
    <Stack direction={{xs:'column',sm:'row'}} gap={1.5} mb={2}>
      <TextField label={showSpecs?'Search specifications':'Search procedures'} value={query} onChange={e=>setQuery(e.target.value)} sx={{flex:1}}/>
      <TextField select label="Category" value={scope} onChange={e=>setScope(e.target.value)} sx={{minWidth:170}}>
        {['All categories','Cabin','Under hood','Wheels','Underbody','Finalize'].map(item=><MenuItem value={item} key={item}>{item==='Finalize'?'Final checks':item}</MenuItem>)}
      </TextField>
    </Stack>
    {!procedures.length&&<Empty title="No matches" action={<Button onClick={()=>{setQuery('');setScope('All categories');}}>Clear filters</Button>}/>}
    {procedures.map(item=>showSpecs?<Box component="section" key={item.id} sx={{py:1.5,borderTop:1,borderColor:'divider'}}>
      <Typography component="h2" variant="h6">{item.title}</Typography>
      <Box component="ul" sx={{pl:2.3,my:.8}}>{item.specs.map(spec=><li key={spec.text}><Typography variant="body2">{spec.text}</Typography></li>)}</Box>
      {[...new Set(item.specs.map(spec=>spec.source))].map(source=><Typography component="a" variant="caption" color="primary.main" display="block" mb={1} key={source} href={sources[source].url} target="_blank" rel="noreferrer">{sources[source].title}</Typography>)}
      <Accordion variant="outlined" disableGutters><AccordionSummary aria-label={`Service instructions for ${item.title}`} expandIcon={<ExpandMore/>}>Service instructions</AccordionSummary>
        <AccordionDetails><ProcedureDetails item={item} vehicle={id} includeSpecs={false}/></AccordionDetails>
      </Accordion>
    </Box>:<Accordion key={item.id} disableGutters variant="outlined" sx={{mb:1,'&::before':{display:'none'}}}>
      <AccordionSummary expandIcon={<ExpandMore/>}><Box><Typography fontWeight={750}>{item.title}</Typography>
        <Typography variant="caption" color="text.secondary">{item.skill}{item.minutes?` / ${item.minutes.join('–')} min`:''}</Typography>
      </Box></AccordionSummary><AccordionDetails><ProcedureDetails item={item} vehicle={id}/></AccordionDetails>
    </Accordion>)}
    <Box component="details" mt={2} sx={{'& summary':{py:1,cursor:'pointer',fontWeight:700}}}><summary>Manuals and service information</summary>
      {Object.values(sources).filter(item=>id==='camry'?!/Honda/.test(item.publisher):/Honda/.test(item.publisher)).map(item=><Typography key={item.url} display="block" component="a" href={item.url} target="_blank" rel="noreferrer" color="primary.main" variant="body2" my={1}>{item.title}</Typography>)}
    </Box>
  </>;
}
