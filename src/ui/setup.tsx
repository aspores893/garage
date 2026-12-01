'use client';
import {useState} from 'react';
import {useMutation} from '@tanstack/react-query';
import {Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,MenuItem,Stack,TextField,Typography} from '@mui/material';
import ExpandMore from '@mui/icons-material/ExpandMore';
import {blankSetup,equipmentNames,type InstalledSetup,type SettingsBundle} from '../domain/rotation';
import type {VehicleId} from '../domain/model';
import {request} from './api';
import {Message,NumberField} from './common';
type Props={id:VehicleId;data:SettingsBundle;refresh:()=>Promise<unknown>};
const grid={display:'grid',gap:1.5,gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'}};
export function TireSetup({id,data,refresh,compact=false}:{compact?:boolean}&Props){
  const [form,set]=useState(()=>data.setup??blankSetup());
  const [revision,setRevision]=useState(data.setupRevision);
  const [changeSet,setChangeSet]=useState(false);
  const save=useMutation({mutationFn:()=>request<{revision:number}>(`vehicle/${id}/setup`,'PUT',{revision,data:form}),
    onSuccess:async row=>{setRevision(row.revision);setChangeSet(false);await refresh();}});
  const field=<K extends keyof InstalledSetup>(k:K,v:InstalledSetup[K])=>{set(f=>({...f,[k]:v}));save.reset();};
  const text=(k:keyof InstalledSetup,label:string)=><TextField label={label} value={form[k]??''} onChange={e=>field(k,e.target.value)} slotProps={{htmlInput:{maxLength:160}}}/>;
  return <Stack gap={1.6}><Typography variant="h6">Tires and wheels</Typography>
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
      <Typography variant="body2" sx={{gridColumn:'1 / -1'}}>Use the cold pressures on the driver’s door label.</Typography>
      <NumberField label="Front placard pressure" unit="psi" value={form.frontPsi} set={v=>field('frontPsi',v)} max={100}/>
      <NumberField label="Rear placard pressure" unit="psi" value={form.rearPsi} set={v=>field('rearPsi',v)} max={100}/>
      
    </Box></AccordionDetails></Accordion>
    {!compact&&<Accordion disableGutters><AccordionSummary expandIcon={<ExpandMore/>}>Oil, filters and other preferences</AccordionSummary><AccordionDetails><Box sx={grid}>
      {text('oil','Preferred engine oil')}{text('oilFilter','Oil filter part number')}{text('battery','Installed 12 V battery and rating')}{text('fluids','Preferred fluids')}{text('preferences','Other preferences')}
    </Box></AccordionDetails></Accordion>}
    <Message error={save.error}/>{save.isSuccess&&<Alert severity="success">Vehicle setup saved.</Alert>}
    {changeSet&&<Alert severity="info">Enter the new tire sizes. Previous rotations stay with the old set.</Alert>}
    <Stack direction="row" gap={1} flexWrap="wrap"><Button variant="contained" disabled={save.isPending} onClick={()=>save.mutate()}>Save vehicle setup</Button>
    {data.setup&&!changeSet&&!compact&&<Button onClick={()=>{set(f=>({...blankSetup(),oil:f.oil,oilFilter:f.oilFilter,battery:f.battery,fluids:f.fluids,preferences:f.preferences,frontPsi:f.frontPsi,rearPsi:f.rearPsi}));setChangeSet(true);}}>Add replacement tires</Button>}</Stack>
  </Stack>;
}
export function GarageEquipment({id,data,refresh}:Props){
  const [rows,setRows]=useState(data.equipment);
  const [revision,setRevision]=useState(data.equipmentRevision);
  const [next,setNext]=useState('');
  const save=useMutation({mutationFn:()=>request<{revision:number}>(`vehicle/${id}/equipment`,'PUT',{revision,data:rows}),
    onSuccess:async row=>{setRevision(row.revision);await refresh();}});
  return <Stack gap={1.4}><Typography component="h2" variant="h6">Garage equipment</Typography><Typography variant="body2" color="text.secondary">Shared by both vehicles.</Typography>
    {rows.map(item=><Box key={item.name} sx={{...grid,alignItems:'center'}}><NumberField label={item.name} value={item.quantity} set={v=>{save.reset();setRows(rows.map(row=>row===item?{...row,quantity:v??0}:row));}} max={99}/>
      <TextField label={item.name+' model or rating'} value={item.details} onChange={e=>{save.reset();setRows(rows.map(row=>row===item?{...row,details:e.target.value}:row));}}/>
      <Button onClick={()=>{save.reset();setRows(rows.filter(row=>row!==item));}}>Remove {item.name.toLowerCase()}</Button></Box>)}
    <Stack direction="row" gap={1}><TextField select label="Equipment to add" value={next} onChange={e=>setNext(e.target.value)} sx={{flex:1}}><MenuItem value="">Choose equipment</MenuItem>{equipmentNames.filter(n=>!rows.some(row=>row.name===n)).map(n=><MenuItem key={n} value={n}>{n}</MenuItem>)}</TextField>
      <Button disabled={!next} onClick={()=>{setRows([...rows,{name:next as typeof equipmentNames[number],quantity:1,details:''}]);setNext('');save.reset();}}>Add</Button></Stack>
    <Message error={save.error}/>{save.isSuccess&&<Alert severity="success">Equipment saved.</Alert>}
    <Button variant="outlined" disabled={save.isPending} onClick={()=>save.mutate()}>Save equipment</Button>
  </Stack>;
}
