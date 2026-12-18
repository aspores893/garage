'use client';
import { useState } from 'react';
import { Box,ButtonBase,Collapse,MenuItem,Stack,TextField,Typography } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import { resultKey } from '../domain/model';
import { type Overview,formatMiles } from './api';

const positions=['Left front','Right front','Left rear','Right rear'];
const choices={
  tread:{title:'Center tire tread',unit:'/32 in',procedure:'tires',step:'tire',measurement:'center'},
  pad:{title:'Inboard brake pad',unit:'mm',procedure:'brakes',step:'pads',measurement:'inner'},
  volts:{title:'12V battery voltage',unit:'V',procedure:'battery',step:'battery',measurement:'volts'},
  odo:{title:'Odometer history',unit:'mi',procedure:'',step:'',measurement:''},
} as const;
export function Trends({data}:{data:Overview}){
  const [key,setKey]=useState<keyof typeof choices>('odo');
  const [position,setPosition]=useState(positions[0]);
  const [open,setOpen]=useState(false);
  const selection=choices[key];
  const finished=data.sessions.filter(record=>record.status==='finished');
  const chosenPosition=key==='volts'?'Vehicle':position;
  const recentReplacement=data.entries.filter(row=>row.kind==='replacement'&&row.component===selection.procedure&&row.position===chosenPosition).map(row=>row.date).sort().at(-1);
  const serviceRows=finished.flatMap(row=>{
    const value=key==='odo'?row.work.odometer:row.work.results[resultKey(selection.procedure,selection.step,chosenPosition)]?.readings[selection.measurement];
    if(value===null||value===undefined||recentReplacement&&row.work.date<recentReplacement)return [];
    return [{id:row.id,date:row.work.date,miles:row.work.odometer,value}];
  });
  const odometerRows=key==='odo'?data.entries.flatMap(row=>row.kind==='odometer'&&row.odometer!==null?[{id:row.id,date:row.date,miles:row.odometer,value:row.odometer}]:[]):[];
  const rows=[...serviceRows,...odometerRows].sort((a,b)=>a.date.localeCompare(b.date)).slice(-12);
  const max=Math.max(1,...rows.map(row=>row.value));
  return <Box sx={{borderTop:1,borderBottom:1,borderColor:'divider',mt:1}}>
    <ButtonBase aria-expanded={open} onClick={()=>setOpen(!open)} sx={{width:'100%',minHeight:52,justifyContent:'space-between',fontSize:17,fontWeight:600}}>
      <Box component="h2" sx={{m:0,font:'inherit'}}>Trends</Box><ExpandMore sx={{color:'text.secondary',transform:open?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
    </ButtonBase>
    <Collapse in={open} unmountOnExit><Stack gap={1.4} sx={{pb:2}}>
      <Stack direction={{xs:'column',sm:'row'}} gap={1.2}>
        <TextField select label="Measurement" value={key} onChange={e=>setKey(e.target.value as typeof key)} sx={{minWidth:220}}>
          {Object.entries(choices).map(([id,value])=><MenuItem key={id} value={id}>{value.title}</MenuItem>)}
        </TextField>
        {(key==='tread'||key==='pad')&&<TextField select label="Wheel position" value={position} onChange={e=>setPosition(e.target.value)} sx={{minWidth:170}}>
          {positions.map(item=><MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>}
      </Stack>
      {recentReplacement&&<Typography variant="body2" color="text.secondary">Replaced on {recentReplacement}.</Typography>}
      {!rows.length?<Typography variant="body2" color="text.secondary">No readings yet.</Typography>:
        <Stack gap={1.2} component="ul" sx={{p:0,m:0,listStyle:'none'}}>
          {rows.map(row=><Box key={row.id} component="li">
            <Stack direction="row" justifyContent="space-between" gap={1}><Typography variant="body2">{row.date}{key!=='odo'?' / '+formatMiles(row.miles):''}</Typography>
              <Typography variant="body2" fontWeight={750}>{`${row.value.toLocaleString('en-US')} ${selection.unit}`}</Typography>
            </Stack>
            <Box aria-hidden sx={{height:6,mt:.5,borderRadius:3,bgcolor:'action.hover'}}><Box sx={{height:6,width:`${100*row.value/max}%`,borderRadius:3,bgcolor:'primary.main'}}/></Box>
          </Box>)}
        </Stack>}
    </Stack></Collapse>
  </Box>;
}
