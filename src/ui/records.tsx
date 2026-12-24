'use client';
import {jobLabel} from '../domain/job-names';
import { ProductDocuments } from './documents';
import { useState,useEffect,useRef,type ReactNode } from 'react';
import { appear,toTop,withTransition } from './motion';
import {carOptions,genericTypes,StockList,stockCar,typeOptions,typeValue,type StockCar,type StockTypeValue} from './stock';
import {ImportOrder} from './stock-order';
import { useMutation,useQuery } from '@tanstack/react-query';
import { Add,Close,CloudDownloadOutlined,DeleteOutline,EditOutlined,ExpandMore,History,PlaylistAddCheck,Search,SearchOff,ShoppingCartOutlined } from '@mui/icons-material';
import { Alert,Box,Button,ButtonBase,Collapse,Divider,FormControlLabel,Checkbox,IconButton,InputAdornment,MenuItem,Stack,TextField,Typography } from '@mui/material';
import {wheelPart,wheelParts,wheelPartPositions,wheelResearch,type WheelPart} from '../domain/wheel-area';
import {supplyNames,supplyType,type SupplyKey} from '../domain/supplies';
import {shortDate} from './needs';
import {canShareStock} from '../domain/rockauto';
import {lastUsed} from '../domain/stock';
import {positionLabel} from '../domain/labels';
import { catalog } from '../content/catalog';
import { serviceIntervals } from '../domain/needs';
import { flagNames,localDate,profiles,entry,type Entry,type EntryKind,type Flag,type Session,type Vehicle } from '../domain/model';
import { formatMiles,request,type Overview } from './api';
import { CarChip } from './dashboard';
import { chipFade,Confirm,Empty,Message,NumberField,Panel,Segmented } from './common';
import { useColorScheme } from '@mui/material/styles';
import { Group,rowLine,SectionHead } from './group';
import { ChromeActions,useChrome } from './task-page';
import { Sheet } from './sheet';
import {TirePhotoHistory,WheelComponentHistory} from './photos';
import {VisitGallery} from './visit-gallery';
import {DashboardPhotos,RemovedVisits} from './visit-actions';
import { AdministrativeHistory,HistoryVisit,opensAsVisit,VisitTimeline,visitSummary } from './history-visit';
import { LogWorkSheet } from './planner';
import { Trends } from './trends';
import { TireWear } from './tire-wear';
import {TireSetup,BuildMonth} from './setup';
import {ToolInventory} from './tool-list';
import {soft} from './theme';

const kinds={
  issue:{title:'Finding',states:['Open','Monitor','Scheduled','Resolved']},
  diagnostic:{title:'Diagnostic code',states:['Pending','Stored','Permanent','Resolved']},
  replacement:{title:'Component replacement',states:['Replaced']},
  inventory:{title:'Inventory item',states:['Tool','Part','Fluid','Consumable']},
  expense:{title:'Expense',states:['Actual','Estimate','Shop quote']},
  odometer:{title:'Odometer reading',states:['Observed']},
  shopping:{title:'Shopping list item',states:['Needed','Ordered','Received']},
  minder:{title:'Maintenance Minder code',states:['Observed']},
} satisfies Record<EntryKind,{title:string;states:string[]}>;

/** Light, dark or the device setting; kept on this device. */
function Appearance(){
  const {mode,setMode}=useColorScheme();
  const choices=[{value:'light',label:'Light'},{value:'dark',label:'Dark'},{value:'system',label:'System'}] as const;
  return <Box>
    <SectionHead first>Appearance</SectionHead>
    <Segmented label="Appearance" value={mode??null} options={choices} set={value=>{if(value)withTransition(()=>setMode(value),'swap');}}/>
  </Box>;
}
export function VehicleSettings({data,refresh,section}:{section?:string;data:Overview;refresh:()=>Promise<unknown>}){
  const [car,setCar]=useState(data.vehicle);
  const [feedback,setFeedback]=useState(false);
  const field=<K extends keyof Vehicle>(key:K,value:Vehicle[K])=>{setCar(previous=>({...previous,[key]:value}));setFeedback(false);};
  // Intervals are saved in their own section; keep the saved ones here.
  const save=useMutation({mutationFn:()=>request<Vehicle>('vehicle/'+car.id,'PUT',{...car,intervals:data.vehicle.intervals}),onSuccess:async()=>{setFeedback(true);await refresh();}});
  const applicable:Flag[]=car.id==='camry'?['dust','heavy','cold','idle','otherOil']:['dust','soot','mountain'];
  // Two groups (UI council M7): this car's settings, then the ones for both cars, Appearance last.
  return <>
    <Stack gap={1}>
      <Group title={profiles[car.id].short} first>
      <SettingsSection title="Odometer and identification" detail={[car.odometer!==null?formatMiles(car.odometer):'',car.trim].filter(Boolean).join(', ')}>
      <Stack gap={2} component="form" onSubmit={e=>{e.preventDefault();save.mutate();}}>
        <Message error={save.error}/>{feedback&&<Alert severity="success">Vehicle settings saved.</Alert>}
        {car.odometer===null&&<Typography color="text.secondary">Estimated mileage: {profiles[car.id].approximate.toLocaleString('en-US')} mi.</Typography>}
        <Box sx={{display:'grid',gap:1.5,gridTemplateColumns:{xs:'minmax(0,1fr)',md:'repeat(3,minmax(0,1fr))'}}}>
          <NumberField label="Current odometer" unit="mi" value={car.odometer} set={value=>setCar(previous=>({...previous,odometer:value,asOf:value===null?null:previous.asOf??localDate()}))}/>
          <TextField label="Reading date" type="date" value={car.asOf??''} onChange={e=>field('asOf',e.target.value||null)} slotProps={{inputLabel:{shrink:true}}}/>
          <TextField label="In-service date (optional)" type="date" value={car.inService??''} onChange={e=>field('inService',e.target.value||null)} slotProps={{inputLabel:{shrink:true}}}/>
        </Box>
        <Stack direction={{xs:'column',sm:'row'}} gap={1.5}><TextField label="VIN (optional)" value={car.vin} onChange={e=>field('vin',e.target.value.toUpperCase())} slotProps={{htmlInput:{maxLength:17}}}/>
          <TextField label="Trim (optional)" value={car.trim} onChange={e=>field('trim',e.target.value)} slotProps={{htmlInput:{maxLength:80}}}/>
          <TextField label="License plate (optional)" value={car.plate??''} onChange={e=>field('plate',e.target.value.toUpperCase()||undefined)} slotProps={{htmlInput:{maxLength:12}}}/></Stack>
        <Divider/><Typography component="h2" variant="h6">Driving conditions</Typography>
        <Stack>{applicable.map(key=><FormControlLabel key={key} label={flagNames[key]} control={<Checkbox checked={car.flags.includes(key)} onChange={e=>field('flags',e.target.checked?[...car.flags,key]:car.flags.filter(flag=>flag!==key))}/>}/>)}</Stack>
        <Button variant="contained" type="submit" disabled={save.isPending} sx={{alignSelf:'start'}}>Save vehicle</Button>
      </Stack></SettingsSection>
      <SettingsSection title="Service intervals" detail={`Oil every ${formatMiles(serviceIntervals(data.vehicle)[0].miles)}`}>
        <ServiceIntervals data={data} refresh={refresh}/></SettingsSection>
      <SettingsSection linked={section==='setup-tires'} title="Tires and wheels" detail={data.setup?.frontSize}><TireSetup id={car.id} data={data} refresh={refresh} compact/></SettingsSection>
      {car.id==='camry'&&<SettingsSection linked={section==='setup-oil'} title="Build month" detail={data.setup?.buildMonth}><BuildMonth data={data} refresh={refresh}/></SettingsSection>}
      </Group>
      <Group title="Both cars">
      <SettingsSection title="Export" detail="JSON backup and CSV files">
        <Stack gap={1.4}><Typography color="text.secondary" variant="body2">The JSON file has both cars. Photos and PDFs are in the media folder, so back that up too.</Typography>
        <Stack direction="row" gap={1} flexWrap="wrap"><Button href="/api/export" startIcon={<CloudDownloadOutlined/>}>Download JSON</Button>
          <Button href={`/api/vehicle/${car.id}/csv/history`}>Service CSV</Button><Button href={`/api/vehicle/${car.id}/csv/measurements`}>Measurements CSV</Button>
          <Button href={`/api/vehicle/${car.id}/csv/inventory`}>Inventory CSV</Button></Stack>
      </Stack></SettingsSection>
      </Group>
      <Box sx={{mt:3}}><Appearance/></Box>
    </Stack>
  </>;
}
/** The owner's mileage intervals (owner, 2026-12-12). A blank or default value follows the default schedule. */
function ServiceIntervals({data,refresh}:{data:Overview;refresh:()=>Promise<unknown>}){
  const rows=serviceIntervals(data.vehicle);
  const [miles,setMiles]=useState<Record<string,number|null>>(()=>Object.fromEntries(rows.map(row=>[row.id,row.miles])));
  const [saved,setSaved]=useState(false);
  const save=useMutation({mutationFn:()=>{
    const intervals=Object.fromEntries(rows.flatMap(row=>{const value=miles[row.id];return value!==null&&value!==row.standard?[[row.id,value]]:[];}));
    return request<Vehicle>('vehicle/'+data.vehicle.id,'PUT',{...data.vehicle,intervals});
  },onSuccess:async()=>{setSaved(true);await refresh();}});
  return <Stack gap={2} component="form" onSubmit={e=>{e.preventDefault();save.mutate();}}>
    <Message error={save.error}/>{saved&&<Alert severity="success">Intervals saved.</Alert>}
    {rows.map(row=><NumberField key={row.id} label={row.title} unit="mi" min={500} max={200_000} value={miles[row.id]}
      helperText={miles[row.id]!==row.standard?`Default ${formatMiles(row.standard)}`:undefined}
      set={value=>{setMiles(current=>({...current,[row.id]:value}));setSaved(false);}}/>)}
    <Button variant="contained" type="submit" disabled={save.isPending} sx={{alignSelf:'start'}}>Save intervals</Button>
  </Stack>;
}
/** One settings group as a row that opens in place (UI overhaul §4.10): the page stays a short list. */
function SettingsSection({title,detail,children,linked=false}:{linked?:boolean;title:string;detail?:string;children:ReactNode}){
  const [open,setOpen]=useState(linked);
  const section=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!linked)return;
    const frame=requestAnimationFrame(()=>section.current?.scrollIntoView({block:'start'}));
    return ()=>cancelAnimationFrame(frame);
  },[linked]);
  return <Box ref={section} sx={{scrollMarginTop:72,...rowLine()}}>
    <ButtonBase aria-expanded={open} onClick={()=>setOpen(!open)} sx={{width:'100%',minHeight:68,gap:1,px:2,justifyContent:'flex-start',textAlign:'left',py:1}}>
      <Box sx={{flex:1,minWidth:0}}>
        <Typography component="h3" sx={{fontSize:17,fontWeight:600}}>{title}</Typography>
        {detail&&<Typography sx={{fontSize:14,color:'text.secondary'}}>{detail}</Typography>}
      </Box>
      <ExpandMore sx={{color:'text.secondary',transform:open?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
    </ButtonBase>
    <Collapse in={open} unmountOnExit><Box sx={{px:2,pt:.5,pb:2.5}}>{children}</Box></Collapse>
  </Box>;
}
function fresh(kind:EntryKind,vid:Vehicle['id']):Entry{
  return {id:crypto.randomUUID(),vehicleId:vid,kind,title:'',date:localDate(),odometer:null,notes:'',state:kinds[kind].states[0],component:'',position:'',quantity:null,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0,linkedSessionId:'',resolvedOn:''};
}
function EntryForm({record,cancel,done,sessions=[],resolving=false,heading}:{record:Entry;resolving?:boolean;cancel:()=>void;done:()=>Promise<void>;sessions?:Session[];
  /** Inventory and shopping: "Add part" for a new item; an existing item is headed by its name. */heading?:string}){
  const [input,set]=useState(record);
  const [car,setCar]=useState<StockCar>(()=>stockCar(record));
  const [repair,setRepair]=useState('');
  const field=<K extends keyof Entry>(key:K,value:Entry[K])=>set(row=>({...row,[key]:value}));
  const save=useMutation({mutationFn:async()=>{
    let row=resolving&&repair.trim()?{...input,notes:[input.notes,'Repair: '+repair.trim()].filter(Boolean).join('\n')}:input;
    // A saved item changes car through the move route; a new one is saved under its car.
    if(row.kind==='shopping'&&heading&&car!=='shared'&&car!=='unassigned')row={...row,vehicleId:car};
    if(row.kind==='inventory'&&car!==stockCar(record)){
      if(heading)row={...row,vehicleId:car==='shared'||car==='unassigned'?row.vehicleId:car,shared:car==='shared'?true:undefined};
      else {
        const moved=await request<Entry>(`vehicle/${record.vehicleId}/entries/${record.id}/assign`,'POST',{revision:record.revision,to:car});
        row={...row,vehicleId:moved.vehicleId,revision:moved.revision,shared:moved.shared,purchase:moved.purchase};
      }
    }
    return request(`vehicle/${row.vehicleId}/entries`,'PUT',entry.parse(row));
  },onSuccess:done});
  const item=kinds[record.kind];
  const component=catalog[record.vehicleId][input.component];
  const part=wheelPart(input.component);
  const replacementSaved=input.kind==='replacement'&&!!record.component;
  const positions=replacementSaved?[record.position]:part?wheelPartPositions(record.vehicleId,part):
    [...new Set(component?.steps.flatMap(step=>step.positions)??[])];
  const fixedParts=(Object.keys(wheelParts) as WheelPart[]).filter(part=>wheelResearch(record.vehicleId,part));
  const stock=input.kind==='inventory'||input.kind==='shopping';
  const chooseType=(value:StockTypeValue)=>set(previous=>{
    if(previous.kind==='shopping')return {...previous,stockFitment:value in genericTypes?undefined:{key:value as SupplyKey}};
    const state=value in genericTypes?value:supplyType(value as SupplyKey);
    const unit=previous.purchase?previous.unit:state==='Part'||state==='Tool'?'each':state==='Fluid'&&(!previous.unit||previous.unit==='each')?'qt':previous.unit;
    if(car==='shared'&&!canShareStock(state))setCar(previous.vehicleId);
    return {...previous,state,unit,stockFitment:value in genericTypes?undefined:{key:value as SupplyKey}};
  });
  return <Panel><Stack gap={1.6} component="form" onSubmit={e=>{e.preventDefault();save.mutate();}}>
    <Typography component="h2" variant="h5">{resolving?record.title:stock?heading??record.title:item.title}</Typography><Message error={save.error}/>
    {!resolving&&<>
    <Stack direction={{xs:'column',sm:'row'}} gap={1.3}>
      <TextField required label={input.kind==='diagnostic'?'Diagnostic trouble code':input.kind==='minder'?'Dashboard code':stock?'Name':input.kind==='expense'?'Expense name':input.kind==='issue'?'Finding':'Title'} value={input.title} onChange={e=>field('title',e.target.value)} sx={{flex:1}} slotProps={{htmlInput:{maxLength:160}}}/>
      {input.kind!=='inventory'&&<TextField select label="Status" value={input.state} onChange={e=>field('state',e.target.value)} sx={{minWidth:140}}>
        {item.states.map(state=><MenuItem value={state} key={state}>{state}</MenuItem>)}
      </TextField>}
    </Stack>
    {!stock&&<Stack direction={{xs:'column',sm:'row'}} gap={1.3}>
      <TextField required type="date" label="Date" disabled={replacementSaved} value={input.date} slotProps={{inputLabel:{shrink:true}}} onChange={e=>field('date',e.target.value)}/>
      {input.kind==='minder'?<NumberField label="Observed oil life" unit="%" max={100} value={input.quantity} set={value=>field('quantity',value)}/>:null}
      <NumberField label="Odometer" unit="mi" value={input.odometer} set={value=>field('odometer',value)}/>
    </Stack>}
    {(input.kind==='replacement'||input.kind==='issue')&&<Stack direction={{xs:'column',sm:'row'}} gap={1.3}>
      <TextField select label="Component" disabled={replacementSaved} required={input.kind==='replacement'} value={input.component} onChange={e=>set(previous=>({...previous,component:e.target.value,position:''}))} sx={{flex:1}}>
        <MenuItem value="">Choose a component</MenuItem>
        {fixedParts.map(part=><MenuItem key={part} value={'area-'+part}>{wheelParts[part].label}</MenuItem>)}
        {Object.values(catalog[input.vehicleId]).filter(p=>p.action==='inspect'&&(p.id===record.component||!p.steps.some(step=>wheelPart(step.id)))).map(p=><MenuItem value={p.id} key={p.id}>{p.title}</MenuItem>)}
      </TextField>
      {positions.length>0&&<TextField select label="Position" disabled={replacementSaved} required={input.kind==='replacement'} value={input.position} onChange={e=>field('position',e.target.value)} sx={{flex:1}}>
        <MenuItem value="">Choose a position</MenuItem>{positions.map(position=><MenuItem value={position} key={position}>{position}</MenuItem>)}
      </TextField>}
    </Stack>}
    </>}
    {input.kind==='issue'&&input.state==='Resolved'&&<Stack direction={{xs:'column',sm:'row'}} gap={1.3}>
      <TextField type="date" label="Date resolved" value={input.resolvedOn||localDate()} onChange={e=>field('resolvedOn',e.target.value)} slotProps={{inputLabel:{shrink:true}}}/>
      <TextField select label="Service that fixed it (optional)" value={input.resolutionSessionId??''} onChange={e=>field('resolutionSessionId',e.target.value||undefined)} sx={{flex:1}}>
        <MenuItem value="">No service selected</MenuItem>{sessions.filter(row=>row.status==='finished').map(row=><MenuItem key={row.id} value={row.id}>{row.work.date} / {row.tasks.map(task=>jobLabel(task.procedure)).join(', ')}</MenuItem>)}
      </TextField>
    </Stack>}
    {stock&&<>
      <Stack direction={{xs:'column',sm:'row'}} gap={1.3}>
        <TextField select fullWidth label="Type" value={input.kind==='shopping'?input.stockFitment?.key??'Part':typeValue(input)}
          onChange={event=>chooseType(event.target.value as StockTypeValue)}>{typeOptions(car,input)}</TextField>
        <TextField select fullWidth label="Car" value={car} disabled={input.kind==='shopping'&&!heading}
          onChange={event=>setCar(event.target.value as StockCar)}>{carOptions(input.kind==='shopping'?'Part':input.state,car)}</TextField>
      </Stack>
      <Stack direction="row" gap={1.3}><NumberField label="Quantity" decimal value={input.quantity} set={value=>field('quantity',value)} max={1e7}/>
        <TextField disabled={!!input.purchase} label="Unit" value={input.unit} onChange={e=>field('unit',e.target.value)} sx={{maxWidth:160}}/></Stack>
      {input.kind==='inventory'&&<Stack direction="row" gap={1.3}>
        <TextField label="Maker" value={input.product?.maker??input.purchase?.brand??''} disabled={!!input.purchase} sx={{flex:1}}
          onChange={e=>set(previous=>({...previous,product:{...previous.product,maker:e.target.value}}))}/>
        <TextField label="Model" value={input.product?.model??''} sx={{flex:1}}
          onChange={e=>set(previous=>({...previous,product:{...previous.product,maker:previous.product?.maker??'',model:e.target.value||undefined}}))}/>
      </Stack>}
      <TextField label="Part number" value={input.sku} onChange={e=>field('sku',e.target.value)}/>
      {input.state==='Fluid'&&!input.purchase&&<NumberField label="Container size" decimal value={input.capacity??null} set={value=>field('capacity',value??undefined)} unit={input.unit}/>}
      <TextField label="Product link" type="url" value={input.link} onChange={e=>field('link',e.target.value)}/>
      {input.kind==='inventory'&&record.revision>0&&<ProductDocuments row={record} editing/>}
    </>}
    {resolving?<TextField label="Repair note (optional)" value={repair} onChange={e=>setRepair(e.target.value)} multiline minRows={2} slotProps={{htmlInput:{maxLength:Math.max(0,5990-input.notes.length)}}}/>:<TextField label={input.kind==='diagnostic'?'Scan tool, freeze frame and observations':'Notes'} value={input.notes} onChange={e=>field('notes',e.target.value)} multiline minRows={2}/>}
    <Stack direction="row" gap={1}><Button type="submit" variant="contained" disabled={save.isPending}>{input.kind==='issue'&&input.state==='Resolved'?'Save resolution':'Save'}</Button><Button onClick={cancel}>Cancel</Button></Stack>
  </Stack></Panel>;
}
function EntryList({data,records,refresh,edit,open,sessions=data.sessions}:{data:Overview;records:Entry[];refresh:()=>Promise<unknown>;edit:(record:Entry,resolve?:boolean)=>void;open?:(session:Session)=>void;
  /** Both cars' services, for each shopping item's last used. */sessions?:Session[]}){
  const [page,setPage]=useState(0);
  const pageSize=records[0]?.kind==='shopping'?records.length:10;
  const [receiving,setReceiving]=useState<Entry|null>(null);
  const [receiveType,setReceiveType]=useState<'Tool'|'Part'|'Fluid'|'Consumable'>('Part');
  const [receiveOperation,setReceiveOperation]=useState<string|null>(null);
  const [remove,setRemove]=useState<Entry|null>(null);
  const deletion=useMutation({mutationFn:(record:Entry)=>request(`vehicle/${record.vehicleId}/entries/${record.id}`,'DELETE'),onSuccess:async()=>{setRemove(null);await refresh();}});
  const receive=useMutation({mutationFn:({row,state,operation}:{row:Entry;state:typeof receiveType;operation:string})=>request(`vehicle/${row.vehicleId}/entries/${row.id}/receive`,'POST',{id:operation,state}),onSuccess:async()=>{setReceiving(null);setReceiveOperation(null);await refresh();}});
  // A typed item goes straight into Parts; an untyped one asks for its type first.
  const bought=(row:Entry)=>{
    receive.reset();
    const operation=crypto.randomUUID();
    setReceiveOperation(operation);
    if(row.stockFitment)receive.mutate({row,state:supplyType(row.stockFitment.key),operation});
    else {setReceiving(row);setReceiveType('Part');}
  };
  return <Stack gap={1.1}>
    <Message error={deletion.error??receive.error}/>
    {[...records].sort((a,b)=>b.date.localeCompare(a.date)).slice(page*pageSize,(page+1)*pageSize).map(row=><Panel key={row.id} padding={2}><Stack gap={.7}>
      <Stack direction="row" alignItems="center" gap={1}>
        <Box flex={1} minWidth={0}><Typography fontWeight={760} sx={{overflowWrap:'anywhere'}}>{row.title}</Typography>
          {row.kind==='shopping'?<Typography variant="body2" color="text.secondary">{[row.stockFitment?supplyNames[row.stockFitment.key]:undefined,
            row.quantity!==null?(row.unit==='each'?'×'+row.quantity:row.quantity+' '+row.unit):undefined,profiles[row.vehicleId].short,row.state==='Ordered'?'Ordered':undefined].filter(Boolean).join(', ')}</Typography>:
          <Typography variant="body2" color="text.secondary">{row.state} / {row.date}{row.odometer!==null?' / '+formatMiles(row.odometer):''}{row.quantity!==null?` / ${row.quantity} ${row.kind==='minder'?'% oil life':row.unit}`:''}</Typography>}</Box>
        <IconButton aria-label={'Edit '+row.title} onClick={()=>edit(row)}><EditOutlined/></IconButton>
        {row.kind!=='replacement'&&<IconButton aria-label={'Remove '+row.title} onClick={()=>setRemove(row)}><DeleteOutline/></IconButton>}
      </Stack>
      {positionLabel(row.position)&&!row.title.toLowerCase().endsWith(positionLabel(row.position).toLowerCase())&&!row.title.endsWith('/ '+row.position)&&<Typography variant="body2">{positionLabel(row.position)}</Typography>}{!row.purchase&&row.sku&&<Typography variant="body2">Part number {row.sku}</Typography>}
      {row.kind==='issue'&&row.linkedSessionId&&data.sessions.some(session=>session.id===row.linkedSessionId&&session.work.date!==row.date)&&<Typography variant="body2">Found during service on {data.sessions.find(session=>session.id===row.linkedSessionId)?.work.date}</Typography>}
      {row.kind==='issue'&&row.resolutionSessionId&&<Typography variant="body2">Resolved by service on {data.sessions.find(session=>session.id===row.resolutionSessionId)?.work.date??row.resolvedOn}</Typography>}
      {row.kind==='shopping'&&row.stockFitment&&(used=>used&&<Typography variant="body2">Last used: {used.item.name}, {shortDate(used.date)}</Typography>)(lastUsed(sessions,row.vehicleId,row.stockFitment.key))}
      {row.notes&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.notes}</Typography>}
      {row.kind==='issue'&&open&&data.sessions.some(session=>session.id===row.linkedSessionId)&&<Button sx={{alignSelf:'start'}}
        onClick={()=>{const item=data.sessions.find(session=>session.id===row.linkedSessionId);if(item)open(item);}}>Open inspection and photos</Button>}
      {row.kind==='issue'&&row.state!=='Resolved'&&<Button sx={{alignSelf:'start'}} onClick={()=>edit({...row,state:'Resolved',resolvedOn:localDate()},true)}>Resolve finding</Button>}
      {row.kind==='shopping'&&row.state!=='Received'&&<><Button sx={{alignSelf:'start'}} disabled={receive.isPending} onClick={()=>bought(row)}>Bought</Button>
        {receiving?.id===row.id&&<Stack direction={{xs:'column',sm:'row'}} gap={1} alignItems={{sm:'center'}}><TextField select label="Type" value={receiveType} onChange={e=>setReceiveType(e.target.value as typeof receiveType)} sx={{minWidth:160}}>
          {(['Part','Fluid','Consumable','Tool'] as const).map(type=><MenuItem value={type} key={type}>{genericTypes[type]}</MenuItem>)}</TextField>
          <Button variant="contained" disabled={receive.isPending||!receiveOperation} onClick={()=>receiveOperation&&receive.mutate({row,state:receiveType,operation:receiveOperation})}>Save</Button><Button onClick={()=>setReceiving(null)}>Cancel</Button></Stack>}
      </>}
    </Stack></Panel>)}
    {records.length>pageSize&&<Stack direction="row" justifyContent="space-between" alignItems="center"><Button disabled={page===0} onClick={()=>setPage(value=>Math.max(0,value-1))}>Newer</Button><Typography variant="body2" color="text.secondary">{page*pageSize+1}–{Math.min(records.length,(page+1)*pageSize)} of {records.length}</Typography><Button disabled={(page+1)*pageSize>=records.length} onClick={()=>setPage(value=>value+1)}>Older</Button></Stack>}
    <Confirm open={!!remove} title={remove?.kind==='shopping'?'Remove '+remove.title+'?':'Delete this record?'} text={remove?remove.kind==='shopping'?'This item will be removed from the shopping list. This cannot be undone.':`“${remove.title}” will be deleted. This cannot be undone.`:''}
      action={remove?.kind==='shopping'?'Remove':'Delete'} dismiss={remove?.kind==='shopping'?'Keep':'Cancel'} close={()=>setRemove(null)} confirm={()=>remove&&deletion.mutate(remove)} busy={deletion.isPending}/>
  </Stack>;
}
export function Inventory({data,refresh,pick,initialTab='inventory'}:{data:Overview;refresh:()=>Promise<unknown>;pick:(id:Vehicle['id'])=>void;initialTab?:'inventory'|'shopping'|'expense'}){
  const [imported,setImported]=useState('');
  const updateStock=refresh;
  const [current,setCurrent]=useState<Entry|null>(null);
  const [adding,setAdding]=useState(false);
  const closeEditor=()=>withTransition(()=>{setCurrent(null);setAdding(false);});
  const edit=(row:Entry,add=false)=>withTransition(()=>{setAdding(add);setCurrent(row);},'fade',toTop);
  useChrome(current?{kind:'task',title:'Inventory',back:closeEditor}:null);
  const [tab,setTab]=useState<'inventory'|'shopping'|'tools'>(initialTab==='expense'?'inventory':initialTab);
  const [car,choose]=useState<Vehicle['id']|'both'>(data.vehicle.id);
  const other=data.vehicle.id==='crv'?'camry':'crv';
  const second=useQuery({queryKey:['overview',other],queryFn:()=>request<Overview>('vehicle/'+other),enabled:car!==data.vehicle.id});
  const active=car===other?second.data:data;
  const rows=car==='both'?[...new Map([...data.entries,...second.data?.entries??[]].map(row=>[row.id,row])).values()]:active?.entries??[];
  const records=rows.filter(row=>tab==='shopping'?row.kind==='shopping':row.kind==='inventory'&&(row.state==='Tool')===(tab==='tools'));
  const addLabel=tab==='tools'?'Add tool':tab==='inventory'?'Add part':'Add item';
  return <>
    <Stack gap={2} sx={{pb:2}}>
      {!current&&tab==='inventory'&&imported&&<Alert severity="success" onClose={()=>setImported('')}>{imported}</Alert>}
      {!current&&<>
        {/* The car switch sits in the bar (UI council M7): another car switches the app, "Both cars" filters here. */}
        <ChromeActions><CarChip car={car} both pick={id=>id==='both'||id===data.vehicle.id?withTransition(()=>choose(id),'swap'):pick(id)}/>
          <IconButton aria-label={addLabel} color="primary" disabled={!active} onClick={()=>edit({...fresh(tab==='shopping'?'shopping':'inventory',active!.vehicle.id),
            ...tab!=='shopping'&&{state:tab==='tools'?'Tool':'Part',quantity:1,unit:'each'}},true)}><Add/></IconButton></ChromeActions>
        <Box sx={{mt:-.75}}><Segmented label="Show" value={tab} options={[{value:'inventory',label:'Parts'},{value:'tools',label:'Tools'},{value:'shopping',label:'Shopping list'}]} set={value=>{if(value)withTransition(()=>setTab(value),'swap');}}/></Box>
        {car!==data.vehicle.id&&<Message error={second.error}/>}
      </>}
      {current&&<EntryForm key={current.id} record={current} heading={adding?addLabel:undefined} sessions={data.sessions} cancel={closeEditor} done={async()=>{await updateStock();closeEditor();}}/>}
      {!current&&active&&(tab==='shopping'?(records.length?<EntryList key={tab+car} data={active} sessions={[...data.sessions,...second.data?.sessions??[]]} records={records} edit={edit} refresh={updateStock}/>:<Empty icon={<ShoppingCartOutlined/>} title="Nothing to buy"/>):
        tab==='tools'?<ToolInventory key={car} data={data} stock={records} both={car==='both'} refresh={updateStock} edit={edit}/>:
        <StockList key={tab+car} rows={records} action={<ImportOrder complete={setImported}/>} data={data} other={second.data} both={car==='both'} edit={edit} refresh={updateStock} empty="No parts"/>)}
    </Stack>
  </>;
}
export function HistoryView({data,open,refresh,initialFilter='service',initialHistorical=false,focusWear=false,visit,openVisit:show,closeVisit,editVisit}:{initialHistorical?:boolean;/** Home's Tire wear section opens on the card here. */focusWear?:boolean;data:Overview;open:(row:Session)=>void;refresh:()=>Promise<unknown>;initialFilter?:string;
  visit:string|null;openVisit:(id:string)=>void;closeVisit:()=>void;editVisit:(id:string)=>void}){
  const [historical,setHistorical]=useState(initialHistorical);
  const [record,setRecord]=useState<Entry|null>(null);
  const [resolving,setResolving]=useState(false);
  const [filter,setFilter]=useState(initialFilter);
  const [query,setQuery]=useState('');
  const [shown,setShown]=useState(40);
  const [searching,setSearching]=useState(false);
  const [moreOpen,setMoreOpen]=useState(false);
  const car=profiles[data.vehicle.id].short;
  useChrome(record?{kind:'task',title:resolving?'Resolve finding':kinds[record.kind].title,subtitle:car,back:()=>withTransition(()=>setRecord(null))}:null);
  const openVisit=(row:Session)=>{if(opensAsVisit(row))show(row.id);else open(row);};
  // A record saved from Log work opens here, in the same visit view as imported visits.
  if(visit)return <HistoryVisit data={data} id={visit} close={closeVisit} refresh={refresh} editRecord={()=>editVisit(visit)}/>;
  const search=query.trim().toLowerCase();
  const matches=(...text:(string|null|undefined)[])=>!search||text.join(' ').toLowerCase().includes(search);
  const sessions=data.sessions.filter(row=>row.status==='finished'&&matches(row.work.date,row.work.code,row.work.notes,row.work.performedBy,row.work.provider,...Object.values(row.work.taskProviders??{}),
    visitSummary(row),...row.tasks.flatMap(task=>[jobLabel(task.procedure),task.procedure.title]),...(row.work.provenance?.items.map(item=>item.text)??[])))
    .sort((a,b)=>b.work.date.localeCompare(a.work.date)||b.updatedAt.localeCompare(a.updatedAt));
  const administrative=data.imports.filter(row=>row.kind==='administrative'&&matches(row.eventDate,row.provider,...row.descriptions))
    .sort((a,b)=>b.eventDate.localeCompare(a.eventDate));
  const records=data.entries.filter(row=>row.kind===filter&&[row.title,row.notes,row.date,row.state,row.position].join(' ').toLowerCase().includes(search));
  const main=[['service','Visits'],['photos','Photos'],['issue','Findings'],['tire-photos','Tire photos'],['wheel-components','Wheel parts']] as const;
  const more:(readonly [EntryKind,string])[]=[['diagnostic','Diagnostics'],['replacement','Replacements'],['odometer','Odometer'],...(data.vehicle.id==='crv'?[['minder','Minder'] as const]:[])];
  const moreChosen=more.find(([key])=>key===filter);
  const pick=(key:string)=>withTransition(()=>{setFilter(key);setRecord(null);setQuery('');setShown(40);setMoreOpen(false);},'swap');
  const closeRecord=()=>withTransition(()=>setRecord(null));
  // Nothing logged yet: History opens on one action, logging past service (UI council M3); no competing button.
  const blank=filter==='service'&&!query&&!sessions.length&&!administrative.length;
  const fab=blank||filter==='photos'||filter==='tire-photos'||filter==='wheel-components'?null:filter==='service'?'Log work':'Add '+kinds[filter as EntryKind].title.toLowerCase();
  const visitDays=new Set(data.sessions.filter(row=>row.status==='finished').map(row=>row.work.date));
  const chip=(key:string,label:string,on:boolean,onClick:()=>void,icon?:ReactNode)=><ButtonBase key={key} aria-pressed={on} onClick={onClick}
    sx={theme=>({height:40,px:2,borderRadius:'20px',flex:'none',fontSize:15,fontWeight:on?650:550,border:1,gap:.5,
      borderColor:on?'transparent':'divider',...(on?soft('primarySoft')(theme):{bgcolor:'background.paper'}),color:'text.primary'})}>{label}{icon}</ButtonBase>;
  return <>
    <ChromeActions><IconButton aria-label="Search history" aria-pressed={searching} onClick={()=>{if(searching)setQuery('');setSearching(!searching);}}>{searching?<Close/>:<Search/>}</IconButton>
      {!record&&fab&&<IconButton aria-label={fab} color="primary" onClick={()=>{setResolving(false);if(filter==='service')setHistorical(true);else withTransition(()=>setRecord(fresh(filter as EntryKind,data.vehicle.id)),'fade',toTop);}}><Add/></IconButton>}</ChromeActions>
    <Stack gap={2} sx={{pb:2}}>
      {!record&&<Stack direction="row" gap={1} role="group" aria-label="Show" sx={{overflowX:'auto',mx:{xs:-2,sm:0},px:{xs:2,sm:0},scrollbarWidth:'none',...chipFade}}>
        {main.map(([key,label])=>chip(key,label,filter===key,()=>pick(key)))}
        {chip('more',moreChosen?.[1]??'More',!!moreChosen,()=>setMoreOpen(true),<ExpandMore sx={{fontSize:18}}/>)}
      </Stack>}
      {!record&&searching&&<TextField sx={appear} autoFocus label="Search history" value={query} onChange={e=>{setQuery(e.target.value);setShown(40);}}
        slotProps={{input:{startAdornment:<InputAdornment position="start"><Search/></InputAdornment>}}}/>}
      {record&&<EntryForm resolving={resolving} record={record} sessions={data.sessions} key={record.id} cancel={closeRecord} done={async()=>{await refresh();closeRecord();}}/>}
      {!record&&(filter==='photos'?<VisitGallery data={data} query={query} clear={()=>setQuery('')} open={row=>row.status==='draft'?open(row):openVisit(row)}/>:filter==='tire-photos'?<TirePhotoHistory sessions={data.sessions} refresh={refresh} open={open}/>:filter==='wheel-components'?<WheelComponentHistory sessions={data.sessions} refresh={refresh} open={open}/>:filter==='service'?<>
        {blank?<Empty icon={<History/>} title="Add your past service" description="Past oil changes, filters and fluids update what’s due."
          action={<Button variant="contained" size="large" onClick={()=>setHistorical(true)} sx={{px:4}}>Log past visit</Button>}/>:
          sessions.length?<VisitTimeline rows={sessions.slice(0,shown)} onOpen={openVisit}/>:!administrative.length&&<Empty icon={<SearchOff/>} title="No matches" action={<Button onClick={()=>setQuery('')}>Clear search</Button>}/>}
        {sessions.length>shown&&<Button onClick={()=>withTransition(()=>setShown(value=>value+40),'swap')} sx={{alignSelf:'center'}}>Show older visits</Button>}
        <AdministrativeHistory key={search?'search':'all'} rows={administrative} defaultExpanded={!!search}/>
        {/* Dashboard photos show on the visit of their date (UI council M8); here only those no visit holds. */}
        {!search&&<DashboardPhotos data={data} skip={visitDays}/>}
      </>:
      records.length?<EntryList key={filter+'-'+query} data={data} open={open} records={records} edit={(row,resolve=false)=>withTransition(()=>{setResolving(resolve);setRecord(row);},'fade',toTop)} refresh={refresh}/>:<Empty icon={query?<SearchOff/>:<PlaylistAddCheck/>} title={query?'No matches':filter==='issue'?'No findings yet':`No ${kinds[filter as EntryKind].title.toLowerCase()} entries yet`} action={query&&<Button onClick={()=>setQuery('')}>Clear search</Button>}/>)}
      {!record&&!search&&filter==='service'&&(sessions.length>0||!!data.setup)&&<Box sx={{mt:-2}}><TireWear data={data} refresh={refresh} focus={focusWear}/></Box>}
      {!record&&!search&&(filter==='service'?sessions.length>0:filter==='odometer'&&data.entries.some(row=>row.kind==='odometer'))&&<Trends data={data}/>}
      {!record&&filter==='service'&&!search&&<RemovedVisits data={data} refresh={refresh}/>}
    </Stack>
    <LogWorkSheet open={historical} close={()=>setHistorical(false)} data={data} refresh={refresh} saved={openVisit}/>
    <Sheet name="history-more" open={moreOpen} close={()=>setMoreOpen(false)} title="Show">
      <Stack>{more.map(([key,label])=><ButtonBase key={key} onClick={()=>pick(key)} aria-pressed={filter===key}
        sx={{minHeight:52,justifyContent:'flex-start',fontSize:17,fontWeight:filter===key?700:500,borderBottom:1,borderColor:'divider'}}>{label}</ButtonBase>)}</Stack>
    </Sheet>
  </>;
}
