'use client';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Add,ArrowForward,CloudDownloadOutlined,DeleteOutline,EditOutlined } from '@mui/icons-material';
import { Alert,Box,Button,Chip,Divider,FormControlLabel,Checkbox,IconButton,MenuItem,Stack,TextField,Typography } from '@mui/material';
import {wheelPart,wheelParts,wheelPartPositions,wheelResearch,type WheelPart} from '../domain/wheel-area';
import {applicableSupply,fluidGrades,supplyNames,supplyType,type SupplyKey} from '../domain/supplies';
import {positionLabel} from '../domain/labels';
import { catalog } from '../content/catalog';
import { flagNames,localDate,profiles,entry,type Entry,type EntryKind,type Flag,type Session,type Vehicle } from '../domain/model';
import { formatMiles,request,type Overview,usd } from './api';
import { Confirm,Empty,Message,NumberField,PageTitle,Panel } from './common';
import {TirePhotoHistory,WheelComponentHistory} from './photos';
import { Planner } from './planner';
import { Trends } from './trends';
import {TireSetup,GarageEquipment,ServiceFitments} from './setup';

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

export function VehicleSettings({data,refresh}:{data:Overview;refresh:()=>Promise<unknown>}){
  const [car,setCar]=useState(data.vehicle);
  const [feedback,setFeedback]=useState(false);
  const field=<K extends keyof Vehicle>(key:K,value:Vehicle[K])=>{setCar(previous=>({...previous,[key]:value}));setFeedback(false);};
  const save=useMutation({mutationFn:()=>request<Vehicle>('vehicle/'+car.id,'PUT',car),onSuccess:async()=>{setFeedback(true);await refresh();}});
  const applicable:Flag[]=car.id==='camry'?['dust','heavy','cold','idle','otherOil','islands']:['dust','soot','mountain'];
  return <>
    <PageTitle title="Vehicle settings"/>
    <Stack gap={2.5}>
      <Panel><Stack gap={2} component="form" onSubmit={e=>{e.preventDefault();save.mutate();}}>
        <Typography component="h2" variant="h5">Mileage and identification</Typography>
        <Message error={save.error}/>{feedback&&<Alert severity="success">Vehicle details saved.</Alert>}
        {car.odometer===null&&<Typography color="text.secondary">Estimated mileage: {profiles[car.id].approximate.toLocaleString('en-US')} mi. Confirm it from the odometer.</Typography>}
        <Stack direction={{xs:'column',sm:'row'}} gap={1.5}>
          <NumberField label="Current odometer" unit="mi" value={car.odometer} set={value=>setCar(previous=>({...previous,odometer:value,asOf:value===null?null:previous.asOf??localDate()}))}/>
          <TextField label="Reading date" type="date" value={car.asOf??''} onChange={e=>field('asOf',e.target.value||null)} slotProps={{inputLabel:{shrink:true}}}/>
          <TextField label="In-service date (optional)" type="date" value={car.inService??''} onChange={e=>field('inService',e.target.value||null)} slotProps={{inputLabel:{shrink:true}}}/>
        </Stack>
        <Stack direction={{xs:'column',sm:'row'}} gap={1.5}><TextField label="VIN (optional)" value={car.vin} onChange={e=>field('vin',e.target.value.toUpperCase())} slotProps={{htmlInput:{maxLength:17}}}/>
          <TextField label="Trim (optional)" value={car.trim} onChange={e=>field('trim',e.target.value)} slotProps={{htmlInput:{maxLength:80}}}/></Stack>
        <Divider/><Typography component="h2" variant="h6">Driving conditions that affect service</Typography>
        <Stack>{applicable.map(key=><FormControlLabel key={key} label={flagNames[key]} control={<Checkbox checked={car.flags.includes(key)} onChange={e=>field('flags',e.target.checked?[...car.flags,key]:car.flags.filter(flag=>flag!==key))}/>}/>)}</Stack>
        <Button variant="contained" type="submit" disabled={save.isPending} sx={{alignSelf:'start'}}>Save vehicle</Button>
      </Stack></Panel>
      <Panel><TireSetup id={car.id} data={data} refresh={refresh}/></Panel>
      <Panel><Stack gap={1.4}><Typography component="h2" variant="h6">Service parts and fluids</Typography>
        <ServiceFitments id={car.id} data={data} refresh={refresh}/></Stack></Panel>
      <Panel><GarageEquipment id={car.id} data={data} refresh={refresh}/></Panel>
      <Panel><Stack gap={1.4}><Typography component="h2" variant="h5">Export records</Typography>
        <Typography color="text.secondary" variant="body2">The JSON file covers both vehicles. Include the media folder in your backup to keep photos and PDFs.</Typography>
        <Stack direction="row" gap={1} flexWrap="wrap"><Button href="/api/export" startIcon={<CloudDownloadOutlined/>}>Download JSON</Button>
          <Button href={`/api/vehicle/${car.id}/csv/history`}>Service CSV</Button><Button href={`/api/vehicle/${car.id}/csv/measurements`}>Measurements CSV</Button>
          <Button href={`/api/vehicle/${car.id}/csv/inventory`}>Inventory CSV</Button><Button href={`/api/vehicle/${car.id}/csv/expense`}>Expense CSV</Button></Stack>
      </Stack></Panel>
    </Stack>
  </>;
}
function fresh(kind:EntryKind,vid:Vehicle['id']):Entry{
  return {id:crypto.randomUUID(),vehicleId:vid,kind,title:'',date:localDate(),odometer:null,notes:'',state:kinds[kind].states[0],component:'',position:'',quantity:null,unit:'',cents:null,sku:'',vendor:'',link:'',revision:0,linkedSessionId:'',resolvedOn:''};
}
function EntryForm({record,cancel,done,sessions=[],resolving=false}:{record:Entry;resolving?:boolean;cancel:()=>void;done:()=>Promise<void>;sessions?:Session[]}){
  const [input,set]=useState(record);
  const [repair,setRepair]=useState('');
  const field=<K extends keyof Entry>(key:K,value:Entry[K])=>set(row=>({...row,[key]:value}));
  const save=useMutation({mutationFn:()=>request(`vehicle/${record.vehicleId}/entries`,'PUT',entry.parse(resolving&&repair.trim()?{...input,notes:[input.notes,'Repair: '+repair.trim()].filter(Boolean).join('\n')}:input)),onSuccess:done});
  const item=kinds[record.kind];
  const component=catalog[record.vehicleId][input.component];
  const part=wheelPart(input.component);
  const replacementSaved=input.kind==='replacement'&&!!record.component;
  const positions=replacementSaved?[record.position]:part?wheelPartPositions(record.vehicleId,part):
    [...new Set(component?.steps.flatMap(step=>step.positions)??[])];
  const fixedParts=(Object.keys(wheelParts) as WheelPart[]).filter(part=>wheelResearch(record.vehicleId,part));
  const stock=input.kind==='inventory'||input.kind==='shopping';
  const canMatch=input.kind==='shopping'||input.kind==='inventory'&&['Part','Fluid'].includes(input.state);
  const matching=(Object.keys(supplyNames) as SupplyKey[]).filter(key=>applicableSupply(input.vehicleId,key)&&
    (input.kind==='shopping'||supplyType(key)===input.state));
  const matchGrades=input.stockFitment?fluidGrades(input.vehicleId,input.stockFitment.key):[];
  return <Panel><Stack gap={1.6} component="form" onSubmit={e=>{e.preventDefault();save.mutate();}}>
    <Typography component="h2" variant="h5">{resolving?record.title:item.title}</Typography><Message error={save.error}/>
    {!resolving&&<>
    <Stack direction={{xs:'column',sm:'row'}} gap={1.3}>
      <TextField required label={input.kind==='diagnostic'?'Diagnostic trouble code':input.kind==='minder'?'Dashboard code':stock?'Item name':input.kind==='expense'?'Expense name':input.kind==='issue'?'Finding':'Title'} value={input.title} onChange={e=>field('title',e.target.value)} sx={{flex:1}} slotProps={{htmlInput:{maxLength:160}}}/>
      <TextField select label={input.kind==='inventory'?'Type':'Status'} value={input.state} onChange={e=>set(previous=>({...previous,state:e.target.value,stockFitment:previous.kind==='inventory'?undefined:previous.stockFitment}))} sx={{minWidth:140}}>
        {item.states.map(state=><MenuItem value={state} key={state}>{state}</MenuItem>)}
      </TextField>
    </Stack>
    <Stack direction={{xs:'column',sm:'row'}} gap={1.3}>
      <TextField required type="date" label="Date" disabled={replacementSaved} value={input.date} slotProps={{inputLabel:{shrink:true}}} onChange={e=>field('date',e.target.value)}/>
      {input.kind==='minder'?<NumberField label="Observed oil life" unit="%" max={100} value={input.quantity} set={value=>field('quantity',value)}/>:null}
      {!stock&&<NumberField label="Odometer" unit="mi" value={input.odometer} set={value=>field('odometer',value)}/>}
      {['expense','inventory','shopping'].includes(input.kind)&&<NumberField label="Amount" unit="USD" decimal max={1e6} value={input.cents===null?null:input.cents/100} set={value=>field('cents',value===null?null:Math.round(value*100))}/>}
    </Stack>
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
        <MenuItem value="">No service selected</MenuItem>{sessions.filter(row=>row.status==='finished').map(row=><MenuItem key={row.id} value={row.id}>{row.work.date} / {row.tasks.map(task=>task.procedure.title).join(', ')}</MenuItem>)}
      </TextField>
    </Stack>}
    {stock&&<>
      {canMatch&&<Stack direction={{xs:'column',sm:'row'}} gap={1.3}>
        <TextField select fullWidth label="Stock for" value={input.stockFitment?.key??''} onChange={event=>{
          const key=event.target.value as SupplyKey|'';
          set(previous=>({...previous,stockFitment:key?{key}:undefined,unit:key?(supplyType(key)==='Part'?'each':previous.unit||'qt'):previous.unit}));
        }}>
          <MenuItem value="">Unassigned</MenuItem>
          {matching.map(key=><MenuItem key={key} value={key}>{supplyNames[key]}</MenuItem>)}
        </TextField>
        {!!matchGrades.length&&<TextField select fullWidth label="Specification on product" value={input.stockFitment?.grade??''}
          onChange={event=>field('stockFitment',{key:input.stockFitment!.key,grade:event.target.value})}>
          <MenuItem value="">Unconfirmed</MenuItem>
          {matchGrades.map(grade=><MenuItem key={grade.id} value={grade.id}>{grade.label}</MenuItem>)}
        </TextField>}
      </Stack>}
      <Stack direction={{xs:'column',sm:'row'}} gap={1.3}><NumberField label="Quantity" decimal value={input.quantity} set={value=>field('quantity',value)} max={1e7}/>
        <TextField label="Units" value={input.unit} onChange={e=>field('unit',e.target.value)}/><TextField label="SKU or part number" value={input.sku} onChange={e=>field('sku',e.target.value)}/></Stack>
      <Stack direction={{xs:'column',sm:'row'}} gap={1.3}><TextField label="Vendor" value={input.vendor} onChange={e=>field('vendor',e.target.value)}/><TextField label="Product URL" type="url" value={input.link} onChange={e=>field('link',e.target.value)} sx={{flex:1}}/></Stack>
    </>}
    {resolving?<TextField label="Repair note (optional)" value={repair} onChange={e=>setRepair(e.target.value)} multiline minRows={2} slotProps={{htmlInput:{maxLength:Math.max(0,5990-input.notes.length)}}}/>:<TextField label={input.kind==='diagnostic'?'Scan tool, freeze frame and observations':'Notes'} value={input.notes} onChange={e=>field('notes',e.target.value)} multiline minRows={2}/>}
    <Stack direction="row" gap={1}><Button type="submit" variant="contained" disabled={save.isPending}>{input.kind==='issue'&&input.state==='Resolved'?'Save resolution':'Save'}</Button><Button onClick={cancel}>Cancel</Button></Stack>
  </Stack></Panel>;
}
function EntryList({data,records,refresh,edit,open}:{data:Overview;records:Entry[];refresh:()=>Promise<unknown>;edit:(record:Entry,resolve?:boolean)=>void;open?:(session:Session)=>void}){
  const [page,setPage]=useState(0);
  const pageSize=10;
  const [selected,setSelected]=useState<Entry|null>(null);
  const [quantity,setQuantity]=useState<number|null>(null);
  const [operation,setOperation]=useState<string|null>(null);
  const [receiving,setReceiving]=useState<Entry|null>(null);
  const [receiveType,setReceiveType]=useState<'Tool'|'Part'|'Fluid'|'Consumable'>('Part');
  const [receiveOperation,setReceiveOperation]=useState<string|null>(null);
  const [remove,setRemove]=useState<Entry|null>(null);
  const deletion=useMutation({mutationFn:(record:Entry)=>request(`vehicle/${record.vehicleId}/entries/${record.id}`,'DELETE'),onSuccess:async()=>{setRemove(null);await refresh();}});
  const consume=useMutation({mutationFn:()=>request(`vehicle/${data.vehicle.id}/stock`,'POST',{id:operation,inventory:selected?.id,amount:quantity}),onSuccess:async()=>{setSelected(null);await refresh();}});
  const receive=useMutation({mutationFn:()=>request(`vehicle/${data.vehicle.id}/entries/${receiving?.id}/receive`,'POST',{id:receiveOperation,state:receiveType}),onSuccess:async()=>{setReceiving(null);setReceiveOperation(null);await refresh();}});
  return <Stack gap={1.1}>
    <Message error={deletion.error??consume.error??receive.error}/>
    {[...records].sort((a,b)=>b.date.localeCompare(a.date)).slice(page*pageSize,(page+1)*pageSize).map(row=><Panel key={row.id} padding={2}><Stack gap={.7}>
      <Stack direction="row" alignItems="center" gap={1}>
        <Box flex={1} minWidth={0}><Typography fontWeight={760} sx={{overflowWrap:'anywhere'}}>{row.title}</Typography>
          <Typography variant="body2" color="text.secondary">{row.state} / {row.date}{row.odometer!==null?' / '+formatMiles(row.odometer):''}{row.quantity!==null?` / ${row.quantity} ${row.kind==='minder'?'% oil life':row.unit}`:''}{row.cents!==null?' / '+usd(row.cents):''}</Typography></Box>
        <IconButton aria-label={'Edit '+row.title} onClick={()=>edit(row)}><EditOutlined/></IconButton>
        {row.kind!=='replacement'&&<IconButton aria-label={'Remove '+row.title} onClick={()=>setRemove(row)}><DeleteOutline/></IconButton>}
      </Stack>
      {positionLabel(row.position)&&!row.title.toLowerCase().endsWith(positionLabel(row.position).toLowerCase())&&!row.title.endsWith('/ '+row.position)&&<Typography variant="body2">{positionLabel(row.position)}</Typography>}{row.sku&&<Typography variant="body2">Part number {row.sku}</Typography>}
      {row.kind==='issue'&&row.linkedSessionId&&data.sessions.some(session=>session.id===row.linkedSessionId&&session.work.date!==row.date)&&<Typography variant="body2">Found during service on {data.sessions.find(session=>session.id===row.linkedSessionId)?.work.date}</Typography>}
      {row.kind==='issue'&&row.resolutionSessionId&&<Typography variant="body2">Resolved by service on {data.sessions.find(session=>session.id===row.resolutionSessionId)?.work.date??row.resolvedOn}</Typography>}
      {row.notes&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{row.notes}</Typography>}
      {row.kind==='issue'&&open&&data.sessions.some(session=>session.id===row.linkedSessionId)&&<Button sx={{alignSelf:'start'}}
        onClick={()=>{const item=data.sessions.find(session=>session.id===row.linkedSessionId);if(item)open(item);}}>Open inspection and photos</Button>}
      {row.kind==='issue'&&row.state!=='Resolved'&&<Button sx={{alignSelf:'start'}} onClick={()=>edit({...row,state:'Resolved',resolvedOn:localDate()},true)}>Resolve finding</Button>}
      {row.kind==='shopping'&&row.state!=='Received'&&<><Button sx={{alignSelf:'start'}} onClick={()=>{setReceiving(row);setReceiveType(row.stockFitment?supplyType(row.stockFitment.key):'Part');setReceiveOperation(crypto.randomUUID());receive.reset();}}>Receive purchase</Button>
        {receiving?.id===row.id&&<Stack direction={{xs:'column',sm:'row'}} gap={1} alignItems={{sm:'center'}}><TextField select label="Inventory type" value={receiveType} onChange={e=>setReceiveType(e.target.value as typeof receiveType)} sx={{minWidth:160}}>
          {['Tool','Part','Fluid','Consumable'].map(type=><MenuItem value={type} key={type}>{type}</MenuItem>)}</TextField>
          <Button variant="contained" disabled={receive.isPending} onClick={()=>receive.mutate()}>Confirm receipt</Button><Button onClick={()=>setReceiving(null)}>Cancel</Button></Stack>}
      </>}
      {row.kind==='inventory'&&row.state!=='Tool'&&(row.quantity??0)>0&&<><Button sx={{alignSelf:'start'}} onClick={()=>{setSelected(row);setQuantity(null);setOperation(crypto.randomUUID());consume.reset();}}>Use stock</Button>
        {selected?.id===row.id&&<Stack direction={{xs:'column',sm:'row'}} gap={1}><NumberField label="Quantity used" unit={row.unit} decimal value={quantity} set={setQuantity} max={row.quantity??0}/>
          <Button variant="contained" disabled={!quantity||consume.isPending} onClick={()=>consume.mutate()}>Confirm use</Button><Button onClick={()=>setSelected(null)}>Cancel</Button></Stack>}
      </>}
    </Stack></Panel>)}
    {records.length>pageSize&&<Stack direction="row" justifyContent="space-between" alignItems="center"><Button disabled={page===0} onClick={()=>setPage(value=>Math.max(0,value-1))}>Newer</Button><Typography variant="body2" color="text.secondary">{page*pageSize+1}–{Math.min(records.length,(page+1)*pageSize)} of {records.length}</Typography><Button disabled={(page+1)*pageSize>=records.length} onClick={()=>setPage(value=>value+1)}>Older</Button></Stack>}
    <Confirm open={!!remove} title="Remove this record?" text={remove?.title??''} close={()=>setRemove(null)} confirm={()=>remove&&deletion.mutate(remove)} busy={deletion.isPending}/>
  </Stack>;
}
export function Inventory({data,refresh,initialTab='inventory'}:{data:Overview;refresh:()=>Promise<unknown>;initialTab?:'inventory'|'shopping'|'expense'}){
  const [current,setCurrent]=useState<Entry|null>(null);
  const [tab,setTab]=useState<EntryKind>(initialTab);
  const records=data.entries.filter(row=>row.kind===tab);
  const actual=data.entries.filter(row=>row.kind==='expense'&&row.state==='Actual').reduce((sum,row)=>sum+(row.cents??0),0);
  const quote=data.entries.filter(row=>row.kind==='expense'&&row.state==='Shop quote').reduce((sum,row)=>sum+(row.cents??0),0);
  return <>
    <PageTitle title="Inventory and costs"
      action={!current&&<Button variant="contained" startIcon={<Add/>} onClick={()=>setCurrent(fresh(tab,data.vehicle.id))}>Add {tab==='inventory'?'inventory item':tab==='shopping'?'shopping item':'expense'}</Button>}/>
    <Stack gap={2.2}>
      <Stack direction="row" flexWrap="wrap" gap={.7}>{[['inventory','Stock'],['shopping','Shopping'],['expense','Expenses']].map(([id,label])=><Button key={id} aria-pressed={tab===id} variant={tab===id?'contained':'outlined'} onClick={()=>{setTab(id as EntryKind);setCurrent(null);}}>{label}</Button>)}</Stack>
      {tab==='expense'&&(actual>0||quote>0)&&<Panel padding={2}><Stack direction={{xs:'column',sm:'row'}} gap={2} justifyContent="space-between"><Box><Typography variant="overline" color="text.secondary">Spent</Typography><Typography variant="h6">{usd(actual)}</Typography></Box><Box><Typography variant="overline" color="text.secondary">Shop quotes</Typography><Typography variant="h6">{usd(quote)}</Typography></Box>{quote>0&&actual>0&&<Box><Typography variant="overline" color="text.secondary">Estimated savings</Typography><Typography variant="h6" color={quote-actual>=0?'success.main':'warning.main'}>{usd(quote-actual)}</Typography></Box>}</Stack></Panel>}
      {current&&<EntryForm key={current.id} record={current} sessions={data.sessions} cancel={()=>setCurrent(null)} done={async()=>{await refresh();setCurrent(null);}}/>}
      {!current&&(records.length?<EntryList key={tab} data={data} records={records} edit={setCurrent} refresh={refresh}/>:<Empty title={tab==='inventory'?'No stock on hand':tab==='shopping'?'Shopping list is empty':'No expenses yet'}/>)}
    </Stack>
  </>;
}
export function HistoryView({data,open,refresh,initialFilter='service',initialHistorical=false}:{initialHistorical?:boolean;data:Overview;open:(row:Session)=>void;refresh:()=>Promise<unknown>;initialFilter?:string}){
  const [historical,setHistorical]=useState(initialHistorical);
  const [record,setRecord]=useState<Entry|null>(null);
  const [resolving,setResolving]=useState(false);
  const [filter,setFilter]=useState(initialFilter);
  const [query,setQuery]=useState('');
  const [page,setPage]=useState(0);
  const pageSize=10;
  if(historical)return <Planner data={data} open={open} refresh={refresh} historical cancel={()=>setHistorical(false)}/>;
  const search=query.trim().toLowerCase();
  const sessions=data.sessions.filter(row=>row.status==='finished' && [row.work.date,row.work.code,row.work.notes,row.work.performedBy,...row.tasks.map(task=>task.procedure.title)].join(' ').toLowerCase().includes(search)).sort((a,b)=>b.work.date.localeCompare(a.work.date));
  const records=data.entries.filter(row=>row.kind===filter&&[row.title,row.notes,row.date,row.state,row.position].join(' ').toLowerCase().includes(search));
  return <>
    <PageTitle title={resolving&&record?'Resolve finding':'Service history'}
      action={!record&&filter!=='tire-photos'&&filter!=='wheel-components'&&<Button variant="contained" startIcon={<Add/>} onClick={()=>{setResolving(false);if(filter==='service')setHistorical(true);else setRecord(fresh(filter as EntryKind,data.vehicle.id));}}>{filter==='service'?'Log past work':'Add '+kinds[filter as EntryKind].title.toLowerCase()}</Button>}/>
    <Stack gap={2.2}>
      {!record&&<Stack direction={{xs:'column',sm:'row'}} gap={1.25}>
        {(query||(filter==='service'?data.sessions.some(row=>row.status==='finished'):data.entries.some(row=>row.kind===filter)))&&<TextField label="Search history" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} sx={{flex:1}}/>}
        <TextField select label="Record type" value={filter} onChange={e=>{setFilter(e.target.value);setRecord(null);setQuery('');setPage(0);}} sx={{minWidth:190}}>
          {[['service','Maintenance'],['tire-photos','Tire photos'],['wheel-components','Wheel component history'],['issue','Findings'],['diagnostic','Diagnostics'],['replacement','Replacements'],['odometer','Odometer'],...(data.vehicle.id==='crv'?[['minder','Maintenance Minder']]:[])].map(([key,title])=><MenuItem key={key} value={key}>{title}</MenuItem>)}
        </TextField>
      </Stack>}
      {record&&<EntryForm resolving={resolving} record={record} sessions={data.sessions} key={record.id} cancel={()=>setRecord(null)} done={async()=>{await refresh();setRecord(null);}}/>}
      {!record&&(data.sessions.some(row=>row.status==='finished')||data.entries.some(row=>row.kind==='odometer'))&&(filter==='service'||filter==='odometer')&&<Trends data={data}/>}
      {!record&&(filter==='tire-photos'?<Panel><TirePhotoHistory sessions={data.sessions} refresh={refresh} open={open}/></Panel>:filter==='wheel-components'?<Panel><WheelComponentHistory sessions={data.sessions} refresh={refresh} open={open}/></Panel>:filter==='service'?(sessions.length?<Stack gap={1}>
        {sessions.slice(page*pageSize,(page+1)*pageSize).map(row=><Panel key={row.id} padding={2}><Stack direction="row" gap={1.3} alignItems="center">
          <Box flex={1} minWidth={0}><Typography fontWeight={780}>{row.work.code?`${row.work.code} service`:row.tasks.length===1?row.tasks[0].procedure.title:'Maintenance session'}</Typography>
            <Typography variant="body2" color="text.secondary">{row.work.date} / {formatMiles(row.work.odometer)} / {row.work.performedBy}</Typography>
          </Box>
          <Chip size="small" label={`${row.tasks.length} task${row.tasks.length===1?'':'s'}`} variant="outlined" sx={{display:{xs:'none',sm:'inline-flex'}}}/>
          <IconButton aria-label={'Open session from '+row.work.date} onClick={()=>open(row)}><ArrowForward/></IconButton>
        </Stack></Panel>)}
        {sessions.length>pageSize&&<Stack direction="row" justifyContent="space-between" alignItems="center"><Button disabled={page===0} onClick={()=>setPage(value=>Math.max(0,value-1))}>Newer</Button><Typography variant="body2" color="text.secondary">{page*pageSize+1}–{Math.min(sessions.length,(page+1)*pageSize)} of {sessions.length}</Typography><Button disabled={(page+1)*pageSize>=sessions.length} onClick={()=>setPage(value=>value+1)}>Older</Button></Stack>}
      </Stack>:<Empty title={query?'No matches':'No service history yet'} action={query&&<Button onClick={()=>setQuery('')}>Clear search</Button>}/>):
      records.length?<EntryList key={filter+'-'+query} data={data} open={open} records={records} edit={(row,resolve=false)=>{setResolving(resolve);setRecord(row);window.scrollTo({top:0});}} refresh={refresh}/>:<Empty title={query?'No matches':filter==='issue'?'No findings yet':`No ${kinds[filter as EntryKind].title.toLowerCase()} entries yet`} action={query&&<Button onClick={()=>setQuery('')}>Clear search</Button>}/>)}
    </Stack>
  </>;
}
