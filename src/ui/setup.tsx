'use client';
import {toNm,wrenchLimit} from '../domain/units';
import {useState} from 'react';
import {remember} from './storage';
import {useMutation} from '@tanstack/react-query';
import {Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,ButtonBase,MenuItem,Stack,TextField,ToggleButton,ToggleButtonGroup,Typography} from '@mui/material';
import ExpandMore from '@mui/icons-material/ExpandMore';
import {camryOilCertification} from '../domain/supplies';
import {blankSetup,equipmentNames,formatTireSize,setupGaps,type InstalledSetup,type SettingsBundle} from '../domain/rotation';
import type {VehicleId} from '../domain/model';
import {request} from './api';
import {Message,NumberField} from './common';
type Props={id:VehicleId;data:SettingsBundle;refresh:()=>Promise<unknown>};
const grid={display:'grid',gap:1.5,gridTemplateColumns:{xs:'1fr',sm:'1fr 1fr'}};
/** A one-tap choice; tapping the selected option again clears it back to unchecked. */
function Choice<T extends string>({label,value,options,set,disabled=false}:{label:string;value:T|null;options:[T,string][];set:(value:T|null)=>void;disabled?:boolean}){
  return <Stack gap={.5}>
    <Typography variant="body2" fontWeight={650}>{label}</Typography>
    <ToggleButtonGroup exclusive color="primary" value={value} onChange={(_,next:T|null)=>set(next)} aria-label={label} fullWidth disabled={disabled}>
      {options.map(([key,text])=><ToggleButton key={key} value={key} sx={{minHeight:48,textTransform:'none',fontSize:15,color:'text.primary',
        '&.Mui-selected,&.Mui-selected:hover':{bgcolor:'primary.main',color:'primary.contrastText'}}}>{text}</ToggleButton>)}
    </ToggleButtonGroup>
  </Stack>;
}
export function TireSetup({id,data,refresh,compact=false}:{compact?:boolean}&Props){
  const [blank]=useState(blankSetup);
  const [edit,setEdit]=useState<{form:InstalledSetup;revision:number}>();
  const form=edit?.form??data.setup??blank;
  const revision=edit?.revision??data.setupRevision;
  const set=(update:(form:InstalledSetup)=>InstalledSetup)=>setEdit(current=>({form:update(current?.form??data.setup??blank),
    revision:current?.revision??data.setupRevision}));
  const [changeSet,setChangeSet]=useState(false);
  // Owner decision 2026-12-03: always matching original wheels and OEM-size tires, so one size covers all four and the
  // fitment is never asked. The domain still refuses a pattern for any other stored fitment.
  const gaps=setupGaps(id,form);
  const save=useMutation({mutationFn:()=>request<{revision:number}>(`vehicle/${id}/setup`,'PUT',{revision,
    data:{...form,rearSize:form.frontSize,fit:'original-interchangeable',pressureSource:'door-placard',pressureReference:undefined}}),
    onSuccess:async saved=>{remember(`garage.setup.${id}`,String(saved.revision));await refresh();setEdit(undefined);setChangeSet(false);}});
  const field=<K extends keyof InstalledSetup>(k:K,v:InstalledSetup[K])=>{set(f=>({...f,[k]:v}));save.reset();};
  const text=(k:keyof InstalledSetup,label:string)=><TextField label={label} value={form[k]??''} onChange={e=>field(k,e.target.value)} slotProps={{htmlInput:{maxLength:160}}}/>;
  return <Stack gap={1.6}>{!compact&&<Typography component="h2" variant="h6">Tires and wheels</Typography>}
    <Box sx={{...grid,gridTemplateColumns:'repeat(2,minmax(0,1fr))'}}>
      <Typography variant="body2" color="text.secondary" sx={{gridColumn:'1 / -1'}}>Use the cold pressures on the driver’s door placard.</Typography>
      <NumberField label="Front cold pressure" compact unit="psi" value={form.frontPsi} set={v=>field('frontPsi',v)} max={100} decimal/>
      <NumberField label="Rear cold pressure" compact unit="psi" value={form.rearPsi} set={v=>field('rearPsi',v)} max={100} decimal/>
    </Box>
    <TextField label="Tire size" value={form.frontSize} placeholder="###/##R##"
      onChange={e=>{const v=e.target.value;set(f=>({...f,frontSize:v,rearSize:v}));save.reset();}}
      onBlur={()=>set(f=>({...f,frontSize:formatTireSize(f.frontSize),rearSize:formatTireSize(f.frontSize)}))}
      slotProps={{htmlInput:{maxLength:160,autoCapitalize:'characters',spellCheck:false}}} helperText="Use the size on the tire sidewall."/>
    <Choice label="Rotation arrow on the sidewall" value={form.direction==='unknown'?null:form.direction}
      options={[['directional','Arrow'],['unmarked','No arrow']]} set={v=>field('direction',v??'unknown')}/>
    {gaps.length>0&&<Typography variant="body2" color="text.secondary">The rotation pattern depends on the {gaps.join(' and ')}.</Typography>}
    <Accordion disableGutters defaultExpanded={!compact}><AccordionSummary expandIcon={<ExpandMore/>}>Tire details</AccordionSummary><AccordionDetails><Box sx={grid}>
      {text('tireModel','Tire brand and model')}<TextField type="date" label="Tire installation date" value={form.installedDate} onChange={e=>field('installedDate',e.target.value)} slotProps={{inputLabel:{shrink:true}}}/>
      <NumberField label="Installation odometer" unit="mi" value={form.installedMiles} set={v=>field('installedMiles',v)}/>
    </Box></AccordionDetails></Accordion>
    {!compact&&<Accordion disableGutters><AccordionSummary expandIcon={<ExpandMore/>}>Parts and fluid preferences</AccordionSummary><AccordionDetails><Box sx={grid}>
      {text('oil','Preferred engine oil')}{text('oilFilter','Oil filter part number')}{text('battery','12 V battery and rating')}{text('fluids','Preferred fluids')}{text('preferences','Other preferences')}
    </Box></AccordionDetails></Accordion>}
    <Message error={save.error}/>{save.isSuccess&&<Alert severity="success">Saved.</Alert>}
    {changeSet&&<Alert severity="info">Previous rotations stay with the old set.</Alert>}
    <Stack direction="row" gap={1} flexWrap="wrap"><Button variant="contained" disabled={save.isPending} onClick={()=>save.mutate()}>Save vehicle setup</Button>
    {data.setup&&!changeSet&&!compact&&<Button onClick={()=>{set(f=>({...blankSetup(),oil:f.oil,oilFilter:f.oilFilter,battery:f.battery,fluids:f.fluids,preferences:f.preferences,verifiedSupplies:f.verifiedSupplies,frontPsi:f.frontPsi,rearPsi:f.rearPsi}));setChangeSet(true);}}>Add replacement tires</Button>}</Stack>
  </Stack>;
}
export function GarageEquipment({id,data,refresh}:Props){
  const [rows,setRows]=useState(data.equipment);
  const [revision,setRevision]=useState(data.equipmentRevision);
  const [next,setNext]=useState('');
  const [open,setOpen]=useState<string|null>(null);
  const conditionNames={unknown:'Unchecked',ready:'Ready to use','service-due':'Needs service or calibration',unavailable:'Loaned out or unavailable'} as const;
  const save=useMutation({mutationFn:()=>request<{revision:number}>(`vehicle/${id}/equipment`,'PUT',{revision,data:rows}),
    onSuccess:async row=>{setRevision(row.revision);await refresh();}});
  return <Stack gap={1.4}>
    {rows.map(item=>{
      function update(patch:Partial<typeof item>){
        save.reset();setRows(current=>current.map(row=>row.name===item.name?{...row,...patch}:row));
      }
      const expanded=open===item.name;
      return <Stack key={item.name} gap={1.2} sx={{borderTop:1,borderColor:'divider',pb:expanded?1.5:0}}>
        <ButtonBase aria-expanded={expanded} onClick={()=>setOpen(expanded?null:item.name)} sx={{minHeight:56,justifyContent:'flex-start',textAlign:'left',gap:1}}>
          <Box sx={{flex:1,minWidth:0}}>
            <Typography component="h3" sx={{fontWeight:600}}>{item.name}</Typography>
            <Typography sx={{fontSize:14,color:'text.secondary'}}>{[item.quantity!==1?`${item.quantity}×`:'',item.details,conditionNames[item.condition??'unknown']].filter(Boolean).join(', ')}</Typography>
          </Box>
          <ExpandMore sx={{color:'text.secondary',transform:expanded?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
        </ButtonBase>
        {expanded&&<><Box sx={grid}>
          <NumberField label="Quantity" value={item.quantity} set={value=>update({quantity:value??0})} max={99}/>
          <TextField label="Model, size or rating" value={item.details} onChange={e=>update({details:e.target.value})}/>
          <TextField select label="Condition" value={item.condition??'unknown'} onChange={e=>update({condition:e.target.value as typeof item.condition})}>
            <MenuItem value="unknown">Unchecked</MenuItem><MenuItem value="ready">Ready to use</MenuItem>
            <MenuItem value="service-due">Needs service or calibration</MenuItem><MenuItem value="unavailable">Loaned out or unavailable</MenuItem>
          </TextField>
          {item.name==='Torque wrench'&&<>
            <NumberField label="Minimum torque" unit="ft-lbs" value={wrenchLimit(item.torqueRange?.min)} max={wrenchLimit(2000)!} decimal
              set={value=>update({torqueRange:value===null&&!item.torqueRange?.max?undefined:{min:toNm(value??0),max:item.torqueRange?.max??0}})}/>
            <NumberField label="Maximum torque" unit="ft-lbs" value={wrenchLimit(item.torqueRange?.max)} max={wrenchLimit(2000)!} decimal
              set={value=>update({torqueRange:value===null&&!item.torqueRange?.min?undefined:{min:item.torqueRange?.min??0,max:toNm(value??0)}})}/>
            <TextField type="date" label="Calibration checked on" value={item.checkedOn??''}
              onChange={e=>update({checkedOn:e.target.value||undefined})} slotProps={{inputLabel:{shrink:true}}}/>
          </>}
        </Box>
        <Button sx={{alignSelf:'start'}} onClick={()=>{save.reset();setRows(rows.filter(row=>row!==item));}}>Remove {item.name.toLowerCase()}</Button></>}
      </Stack>;
    })}
    <Stack direction="row" gap={1}><TextField select label="Equipment to add" value={next} onChange={e=>setNext(e.target.value)} sx={{flex:1}}><MenuItem value="">Choose equipment</MenuItem>{equipmentNames.filter(n=>!rows.some(row=>row.name===n)).map(n=><MenuItem key={n} value={n}>{n}</MenuItem>)}</TextField>
      <Button disabled={!next} onClick={()=>{setRows([...rows,{name:next as typeof equipmentNames[number],quantity:1,details:''}]);setNext('');save.reset();}}>Add</Button></Stack>
    <Message error={save.error}/>{save.isSuccess&&<Alert severity="success">Saved.</Alert>}
    <Button variant="outlined" disabled={save.isPending} onClick={()=>save.mutate()}>Save equipment</Button>
  </Stack>;
}

/** The Camry's oil certification follows its build month (research T-OIL-SPEC-1). */
export function BuildMonth({data,refresh}:Omit<Props,'id'>){
  return <BuildMonthField key={data.setupRevision} data={data} refresh={refresh}/>;
}
function BuildMonthField({data,refresh}:Omit<Props,'id'>){
  const saved=data.setup?.buildMonth??'';
  const [month,setMonth]=useState(saved);
  const save=useMutation({mutationFn:()=>request<{revision:number}>('vehicle/camry/setup','PUT',{revision:data.setupRevision,data:{...(data.setup??blankSetup()),buildMonth:month}}),
    onSuccess:saved=>{remember('garage.setup.camry',String(saved.revision));return refresh();}});
  const certification=camryOilCertification(saved);
  return <Stack gap={.75}>
    <Stack direction="row" gap={1} alignItems="start">
      <TextField type="month" label="Build month" value={month} onChange={event=>{setMonth(event.target.value);save.reset();}} sx={{flex:1}}
        helperText="It’s on the label in the driver’s door opening." slotProps={{inputLabel:{shrink:true}}}/>
      <Button disabled={save.isPending||month===saved} onClick={()=>save.mutate()} sx={{minHeight:56}}>Save</Button>
    </Stack>
    <Typography variant="body2">Oil certification: {certification.label}</Typography>
    <Message error={save.error}/>
  </Stack>;
}
