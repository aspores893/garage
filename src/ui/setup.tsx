'use client';
import {useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import {Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,MenuItem,Stack,TextField,Typography} from '@mui/material';
import ExpandMore from '@mui/icons-material/ExpandMore';
import {applicableSupply,fitmentSources,fluidGrades,supplyNames,supplyType,type SupplyConfirmation,type SupplyKey} from '../domain/supplies';
import {blankSetup,equipmentNames,type InstalledSetup,type SettingsBundle} from '../domain/rotation';
import type {VehicleId} from '../domain/model';
import {request} from './api';
import {Message,NumberField} from './common';
type Props={id:VehicleId;data:SettingsBundle;refresh:()=>Promise<unknown>};
const grid={display:'grid',gap:1.5,gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'}};
export function TireSetup({id,data,refresh,compact=false}:{compact?:boolean}&Props){
  const [blank]=useState(blankSetup);
  const [edit,setEdit]=useState<{form:InstalledSetup;revision:number}>();
  const form=edit?.form??data.setup??blank;
  const revision=edit?.revision??data.setupRevision;
  const set=(update:(form:InstalledSetup)=>InstalledSetup)=>setEdit(current=>({form:update(current?.form??data.setup??blank),
    revision:current?.revision??data.setupRevision}));
  const [changeSet,setChangeSet]=useState(false);
  const save=useMutation({mutationFn:()=>request<{revision:number}>(`vehicle/${id}/setup`,'PUT',{revision,data:form}),
    onSuccess:async()=>{await refresh();setEdit(undefined);setChangeSet(false);}});
  const field=<K extends keyof InstalledSetup>(k:K,v:InstalledSetup[K])=>{set(f=>({...f,[k]:v}));save.reset();};
  const text=(k:keyof InstalledSetup,label:string)=><TextField label={label} value={form[k]??''} onChange={e=>field(k,e.target.value)} slotProps={{htmlInput:{maxLength:160}}}/>;
  return <Stack gap={1.6}>{!compact&&<Typography variant="h6">Tires and wheels</Typography>}
    <Typography variant="body2">Read the size and any rotation arrow from the tire sidewall.</Typography>
    <Box sx={grid}>{text('frontSize','Front tire size')}<Stack gap={.5}>{text('rearSize','Rear tire size')}
      {!!form.frontSize&&form.frontSize!==form.rearSize&&<Button onClick={()=>field('rearSize',form.frontSize)}>Rear matches front</Button>}</Stack>
      <TextField select label="Sidewall rotation mark" value={form.direction} onChange={e=>field('direction',e.target.value as InstalledSetup['direction'])}>
        <MenuItem value="unknown">Unchecked</MenuItem><MenuItem value="directional">Direction arrow present</MenuItem><MenuItem value="unmarked">Non-directional tires</MenuItem></TextField>
      <TextField select label="Wheels and fitment" value={form.fit} onChange={e=>field('fit',e.target.value as InstalledSetup['fit'])}>
        <MenuItem value="unknown">Unchecked</MenuItem><MenuItem value="original-interchangeable">Matching original wheels, interchangeable axles</MenuItem><MenuItem value="other">Staggered, aftermarket or incompatible</MenuItem></TextField>
    </Box>
    <Accordion disableGutters defaultExpanded={!compact}><AccordionSummary expandIcon={<ExpandMore/>}>Installation and cold pressures</AccordionSummary><AccordionDetails><Box sx={grid}>
      {text('tireModel','Tire brand and model')}<TextField type="date" label="Tire installation date" value={form.installedDate} onChange={e=>field('installedDate',e.target.value)} slotProps={{inputLabel:{shrink:true}}}/>
      <NumberField label="Installation odometer" unit="mi" value={form.installedMiles} set={v=>field('installedMiles',v)}/>
      <TextField select label="Cold pressure source" value={form.pressureSource??'door-placard'}
        onChange={e=>set(previous=>({...previous,pressureSource:e.target.value as InstalledSetup['pressureSource'],
          pressureReference:undefined,frontPsi:null,rearPsi:null}))}>
        <MenuItem value="door-placard">Driver’s door placard</MenuItem>
        <MenuItem value="fitment-spec">Approved specification for installed fitment</MenuItem>
      </TextField>
      {form.pressureSource==='fitment-spec'&&text('pressureReference','Approved pressure reference')}
      {form.fit==='other'&&form.pressureSource!=='fitment-spec'&&<Typography variant="body2" color="warning.main" sx={{gridColumn:'1 / -1'}}>Changed fitment needs an approved cold pressure before the guide uses a target.</Typography>}
      <NumberField label="Front cold pressure" unit="psi" value={form.frontPsi} set={v=>field('frontPsi',v)} max={100} decimal/>
      <NumberField label="Rear cold pressure" unit="psi" value={form.rearPsi} set={v=>field('rearPsi',v)} max={100} decimal/>
      
    </Box></AccordionDetails></Accordion>
    {!compact&&<Accordion disableGutters><AccordionSummary expandIcon={<ExpandMore/>}>Vehicle notes and preferences</AccordionSummary><AccordionDetails><Box sx={grid}>
      {text('oil','Preferred engine oil')}{text('oilFilter','Oil filter part number')}{text('battery','Installed 12 V battery and rating')}{text('fluids','Preferred fluids')}{text('preferences','Other preferences')}
    </Box></AccordionDetails></Accordion>}
    <Message error={save.error}/>{save.isSuccess&&<Alert severity="success">Vehicle setup saved.</Alert>}
    {changeSet&&<Alert severity="info">Previous rotations stay with the old set.</Alert>}
    <Stack direction="row" gap={1} flexWrap="wrap"><Button variant="contained" disabled={save.isPending} onClick={()=>save.mutate()}>Save vehicle setup</Button>
    {data.setup&&!changeSet&&!compact&&<Button onClick={()=>{set(f=>({...blankSetup(),oil:f.oil,oilFilter:f.oilFilter,battery:f.battery,fluids:f.fluids,preferences:f.preferences,verifiedSupplies:f.verifiedSupplies,frontPsi:f.pressureSource==='fitment-spec'?null:f.frontPsi,rearPsi:f.pressureSource==='fitment-spec'?null:f.rearPsi}));setChangeSet(true);}}>Add replacement tires</Button>}</Stack>
  </Stack>;
}
export function GarageEquipment({id,data,refresh}:Props){
  const [rows,setRows]=useState(data.equipment);
  const [revision,setRevision]=useState(data.equipmentRevision);
  const [next,setNext]=useState('');
  const save=useMutation({mutationFn:()=>request<{revision:number}>(`vehicle/${id}/equipment`,'PUT',{revision,data:rows}),
    onSuccess:async row=>{setRevision(row.revision);await refresh();}});
  return <Stack gap={1.4}><Typography component="h2" variant="h6">Garage equipment</Typography><Typography variant="body2" color="text.secondary">Shared by both vehicles.</Typography>
    {rows.map(item=>{
      function update(patch:Partial<typeof item>){
        save.reset();setRows(current=>current.map(row=>row.name===item.name?{...row,...patch}:row));
      }
      return <Stack key={item.name} gap={1.2} sx={{pt:1,borderTop:1,borderColor:'divider'}}>
        <Typography component="h3" variant="subtitle1">{item.name}</Typography>
        <Box sx={grid}>
          <NumberField label="Quantity" value={item.quantity} set={value=>update({quantity:value??0})} max={99}/>
          <TextField label="Model, size or rating" value={item.details} onChange={e=>update({details:e.target.value})}/>
          <TextField select label="Condition" value={item.condition??'unknown'} onChange={e=>update({condition:e.target.value as typeof item.condition})}>
            <MenuItem value="unknown">Unchecked</MenuItem><MenuItem value="ready">Ready to use</MenuItem>
            <MenuItem value="service-due">Needs service or calibration</MenuItem><MenuItem value="unavailable">Loaned out or unavailable</MenuItem>
          </TextField>
          {item.name==='Torque wrench'&&<>
            <NumberField label="Working range minimum" unit="N·m" value={item.torqueRange?.min??null} max={2000} decimal
              set={value=>update({torqueRange:value===null&&!item.torqueRange?.max?undefined:{min:value??0,max:item.torqueRange?.max??0}})}/>
            <NumberField label="Working range maximum" unit="N·m" value={item.torqueRange?.max??null} max={2000} decimal
              set={value=>update({torqueRange:value===null&&!item.torqueRange?.min?undefined:{min:item.torqueRange?.min??0,max:value??0}})}/>
            <TextField type="date" label="Calibration checked on" value={item.checkedOn??''}
              onChange={e=>update({checkedOn:e.target.value||undefined})} slotProps={{inputLabel:{shrink:true}}}/>
          </>}
        </Box>
        <Button sx={{alignSelf:'start'}} onClick={()=>{save.reset();setRows(rows.filter(row=>row!==item));}}>Remove {item.name.toLowerCase()}</Button>
      </Stack>;
    })}
    <Stack direction="row" gap={1}><TextField select label="Equipment to add" value={next} onChange={e=>setNext(e.target.value)} sx={{flex:1}}><MenuItem value="">Choose equipment</MenuItem>{equipmentNames.filter(n=>!rows.some(row=>row.name===n)).map(n=><MenuItem key={n} value={n}>{n}</MenuItem>)}</TextField>
      <Button disabled={!next} onClick={()=>{setRows([...rows,{name:next as typeof equipmentNames[number],quantity:1,details:''}]);setNext('');save.reset();}}>Add</Button></Stack>
    <Message error={save.error}/>{save.isSuccess&&<Alert severity="success">Equipment saved.</Alert>}
    <Button variant="outlined" disabled={save.isPending} onClick={()=>save.mutate()}>Save equipment</Button>
  </Stack>;
}

export function ServiceFitments({id,data,refresh,choices}:{choices?:SupplyKey[]}&Props){
  const available=(Object.keys(supplyNames) as SupplyKey[]).filter(key=>applicableSupply(id,key)&&(!choices||choices.includes(key)));
  const [selected,setSelected]=useState<SupplyKey|''>('');
  const current=available.find(key=>key===selected)??available[0];
  if(!current)return null;
  return <Stack gap={1.4}>
    <TextField select label="Service item" value={current} onChange={event=>setSelected(event.target.value as SupplyKey)}>
      {available.map(key=><MenuItem key={key} value={key}>{supplyNames[key]}</MenuItem>)}
    </TextField>
    <SaveFitment key={current} id={id} data={data} refresh={refresh} item={current}/>
  </Stack>;
}
function SaveFitment({id,data,refresh,item}:Props&{item:SupplyKey}){
  const saved=data.setup?.verifiedSupplies?.[item];
  const [edit,setEdit]=useState<SupplyConfirmation>();
  const value:SupplyConfirmation=edit??saved??{identifier:'',source:'vin-catalog',reference:''};
  const grades=fluidGrades(id,item);
  const save=useMutation({mutationFn:async(clear:boolean)=>{
    const setup=data.setup??blankSetup();
    const choices={...setup.verifiedSupplies};
    if(clear)delete choices[item];else choices[item]=value;
    return request(`vehicle/${id}/setup`,'PUT',{revision:data.setupRevision,data:{...setup,verifiedSupplies:choices}});
  },onSuccess:async()=>{await refresh();setEdit(undefined);}});
  const set=(patch:Partial<SupplyConfirmation>)=>{setEdit({...value,...patch});save.reset();};
  return <Stack gap={1.3}>
    <TextField label={supplyType(item)==='Part'?'Confirmed part number':'Product name'} value={value.identifier}
      onChange={event=>set({identifier:event.target.value})} slotProps={{htmlInput:{maxLength:100}}}/>
    {!!grades.length&&<TextField select label="Specification on product" value={value.grade??''} onChange={event=>set({grade:event.target.value})}>
      <MenuItem value="">Unconfirmed</MenuItem>
      {grades.map(grade=><MenuItem value={grade.id} key={grade.id}>{grade.label}</MenuItem>)}
    </TextField>}
    <TextField select label="Fitment source" value={value.source} onChange={event=>set({source:event.target.value as SupplyConfirmation['source']})}>
      {Object.entries(fitmentSources).map(([source,label])=><MenuItem key={source} value={source}>{label}</MenuItem>)}
    </TextField>
    <TextField label="Fitment reference" value={value.reference} onChange={event=>set({reference:event.target.value})}
      slotProps={{htmlInput:{maxLength:300}}}/>
    <Message error={save.error}/>
    {save.isSuccess&&<Typography variant="body2" role="status">{saved?'Fitment saved.':'Fitment cleared.'}</Typography>}
    <Stack direction="row" gap={1} flexWrap="wrap">
      <Button variant="contained" disabled={save.isPending||!edit||!value.identifier.trim()||!value.reference.trim()||!!grades.length&&!value.grade}
        onClick={()=>save.mutate(false)}>Save fitment</Button>
      {saved&&<Button disabled={save.isPending} onClick={()=>save.mutate(true)}>Clear fitment</Button>}
    </Stack>
  </Stack>;
}
