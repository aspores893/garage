'use client';
// The rows the tire check and the wheel screen share: tread in three boxes, cold pressure, and a part with its three
// condition buttons. One layout for the same reading wherever the owner takes it.
import {useState,type ReactNode} from 'react';
import {Box,Button,ButtonBase,InputBase,Stack,Typography} from '@mui/material';
import {Check,Close,OndemandVideoOutlined,WarningAmberRounded} from '@mui/icons-material';
import {conditions,type Result,type VehicleId} from '../domain/model';
import {treadZones} from '../domain/tire-inspection';
import {wheelGuide} from '../content/wheels';
import {treadClips} from '../content/step-clips';
import type {Overview} from './api';
import {PressureTarget} from './pressure-target';
import {MissingPressure} from './setup-hint';
import {Sheet} from './sheet';
import {Caution} from './step-aids';
import {VideoStage} from './step-clip';
import {soft} from './theme';

export type Finding='clear'|'monitor'|'stop';
const choices:{value:Finding;label:string;icon:ReactNode;tone:'primary'|'warning'|'error';fill:'primarySoft'|'warnSoft'|'errorSoft'}[]=[
  {value:'clear',label:conditions.green.label,icon:<Check/>,tone:'primary',fill:'primarySoft'},
  {value:'monitor',label:conditions.yellow.label,icon:<WarningAmberRounded/>,tone:'warning',fill:'warnSoft'},
  {value:'stop',label:'Needs service',icon:<Close/>,tone:'error',fill:'errorSoft'},
];
/** Acceptable, Monitor, Needs service as three icon buttons; tapping the chosen one again clears it (not inspected). */
export function Verdict({part,value,set,readOnly}:{part:string;value:Finding|'unseen';set:(value:Finding|'unseen')=>void;readOnly:boolean}){
  return <Stack direction="row" gap={.75} role="group" aria-label={`${part} condition`} sx={{flex:'none'}}>
    {choices.map(choice=>{const on=value===choice.value;return <ButtonBase key={choice.value} aria-label={choice.label} aria-pressed={on} disabled={readOnly&&!on}
      onClick={()=>!readOnly&&set(on?'unseen':choice.value)}
      sx={theme=>({width:44,height:44,borderRadius:'10px',border:1,color:'text.secondary',bgcolor:'background.paper',...soft('fieldLine','borderColor')(theme),
        ...on&&{borderColor:`${choice.tone}.main`,color:`${choice.tone}.main`,...soft(choice.fill)(theme)}})}>{choice.icon}</ButtonBase>;})}
  </Stack>;
}

/** A reading as one bold box (tread depth, pressure), sized for a row. */
function ReadingBox({label,value,set,max,readOnly,width=56,decimal}:{label:string;value:number|undefined;set:(value:number|null)=>void;max:number;readOnly:boolean;width?:number;decimal?:boolean}){
  return <InputBase type="number" value={value??''} disabled={readOnly} onChange={event=>set(event.target.value===''?null:Math.min(max,Math.max(0,Number(event.target.value))))}
    inputProps={{'aria-label':label,min:0,max,step:decimal?'any':1,inputMode:decimal?'decimal':'numeric',enterKeyHint:'done'}}
    sx={theme=>({width,height:48,flex:'none',borderRadius:'10px',border:1,...soft('fieldLine','borderColor')(theme),bgcolor:'background.paper',
      '& input':{textAlign:'center',fontSize:20,fontWeight:750,p:0,fontVariantNumeric:'tabular-nums','&::-webkit-inner-spin-button':{display:'none'}},
      '&.Mui-focused':{borderColor:'primary.main',borderWidth:2}})}/>;
}

/** The tread depth gauge video (generic footage, both cars): open() shows it in a sheet. Hidden if the video won't play. */
export function useTreadVideo(){
  const [open,setOpen]=useState(false);
  const [failed,setFailed]=useState(false);
  return {available:treadClips.length>0&&!failed,
    button:<Button startIcon={<OndemandVideoOutlined/>} onClick={()=>setOpen(true)} sx={{minHeight:40,px:1,fontSize:14,fontWeight:650,flex:'none'}}>Watch</Button>,
    sheet:<Sheet name="tread-video" fit open={open} close={()=>setOpen(false)} title="Measure tread depth">
      <VideoStage clips={treadClips} lines={[]} onChapter={()=>{}} failed={()=>{setOpen(false);setFailed(true);}}/>
    </Sheet>};
}

/** One line of the list, ruled off from the next. */
export const rowLine={borderBottom:1,borderColor:'divider',py:1} as const;
export function RowTitle({children,sub}:{children:ReactNode;sub?:string}){
  return <Box sx={{flex:1,minWidth:0}}>
    <Typography component="div" sx={{fontSize:16,fontWeight:650,lineHeight:1.25}}>{children}</Typography>
    {sub&&<Typography sx={{fontSize:13.5,color:'text.secondary',lineHeight:1.3}}>{sub}</Typography>}
  </Box>;
}

type Readings={vehicle:VehicleId;result:Result;readOnly:boolean;update:(patch:Partial<Result>)=>void};
/** Saves one reading. An empty box removes it, and a cleared cold pressure takes the adjusted one with it. */
function saveReading({result,update}:Readings,name:string,value:number|null){
  const readings={...result.readings};
  if(value===null){delete readings[name];if(name==='psi')delete readings.after;}else readings[name]=value;
  update({readings});
}

export function TreadRow(props:Readings){
  const {vehicle,result,readOnly}=props,limit=wheelGuide(vehicle).treadLimit,video=useTreadVideo();
  const worn=treadZones.some(zone=>result.readings[zone]!==undefined&&result.readings[zone]<=limit);
  return <Box component="li" sx={rowLine}>
    <Stack direction="row" alignItems="flex-start" gap={.75}>
      <Box sx={{flex:1,minWidth:0,minHeight:48,display:'flex',alignItems:'center'}}>
        <RowTitle sub={`Replace at ${limit}/32 in`}><Stack direction="row" alignItems="center" flexWrap="wrap" sx={{columnGap:.25,my:-.75}}>Tread{video.available&&video.button}</Stack></RowTitle>
      </Box>
      {treadZones.map(zone=>{const name=zone[0].toUpperCase()+zone.slice(1);return <Stack key={zone} alignItems="center" gap={.25} sx={{flex:'none'}}>
        <ReadingBox label={`${name} tread, /32 in`} max={40} readOnly={readOnly} decimal value={result.readings[zone]} set={value=>saveReading(props,zone,value)}/>
        <Typography aria-hidden sx={{fontSize:12.5,lineHeight:1.3,color:'text.secondary'}}>{name}</Typography>
      </Stack>;})}
    </Stack>
    {worn&&<Box mt={1}><Caution text={`Tread at ${limit}/32 in or less. Replace the tire.`}/></Box>}
    {video.sheet}
  </Box>;
}

export function PressureRow({target,setup,open,note,...props}:Readings&{target:number|null;setup:Overview['setup'];
  /** The visit is still open, so a missing target can be set up. */open:boolean;note?:ReactNode}){
  const {vehicle,result,readOnly}=props;
  const showAfter=result.readings.after!=null||result.readings.psi!==undefined&&result.readings.psi!==target;
  return <Box component="li" sx={rowLine}>
    <Stack direction="row" alignItems="center" gap={.75}>
      <RowTitle sub="psi">Cold pressure</RowTitle>
      {target!==null&&<PressureTarget target={target} cold={result.readings.psi} after={result.readings.after} adjustable readOnly={readOnly} set={(field,value)=>saveReading(props,field,value)}/>}
      <ReadingBox label="Cold pressure, psi" max={100} width={72} readOnly={readOnly} decimal value={result.readings.psi} set={value=>saveReading(props,'psi',value)}/>
    </Stack>
    {target===null&&open&&<MissingPressure vehicle={vehicle} setup={setup}/>}
    {showAfter&&<Stack direction="row" alignItems="center" gap={.75} sx={{mt:1}}>
      <RowTitle sub="psi">After adjusting</RowTitle>
      <ReadingBox label="Pressure after adjusting, psi" max={100} width={72} readOnly={readOnly} decimal value={result.readings.after} set={value=>saveReading(props,'after',value)}/>
    </Stack>}
    {note}
  </Box>;
}

/** One tap for every row still unset. Readings stay empty. */
export function MarkRest({onClick}:{onClick:()=>void}){
  return <Button onClick={onClick} sx={{alignSelf:'start',mt:1,px:0,minHeight:48,fontSize:16,fontWeight:700}}>Mark the rest Acceptable</Button>;
}
