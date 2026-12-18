'use client';
// Quick reference (owner, 2026-12-08): the torque values and fluids for routine work on one card per car. Values come from
// the research specifications through scripts/integrate-quick-reference.mjs; tire pressures are the owner's saved placard.
import { Box,Stack,Typography } from '@mui/material';
import reference from '../content/quick-reference.json';
import type { VehicleId } from '../domain/model';
import type { InstalledSetup } from '../domain/rotation';
import { applicablePressures } from '../domain/tire-inspection';
import {MissingPressure} from './setup-hint';
import { Sheet } from './sheet';
import { ftlb,unit } from '../domain/units';

type Row={label:string;value:string;unit:string;note:string};
const unitText=(unit:string)=>unit==='US qt'?'qt':unit;

function Line({label,note,value}:{label:string;note?:string;value:string}){
  return <Stack direction="row" alignItems="center" gap={2} sx={{py:1.25,borderBottom:1,borderColor:'divider',minHeight:56}}>
    <Box sx={{flex:1,minWidth:0}}>
      <Typography sx={{fontSize:16,lineHeight:1.3}}>{label}</Typography>
      {note&&<Typography sx={{fontSize:13.5,color:'text.secondary',lineHeight:1.35}}>{note}</Typography>}
    </Box>
    <Box sx={{textAlign:'right',flex:'none',maxWidth:'55%'}}>
      <Typography sx={{fontSize:19,fontWeight:750,fontVariantNumeric:'tabular-nums',lineHeight:1.25}}>{value}</Typography>
    </Box>
  </Stack>;
}
const heading=(text:string)=><Typography component="h3" sx={{fontSize:13,fontWeight:650,color:'text.secondary',pt:2,pb:.25}}>{text}</Typography>;

export function QuickReference({vehicle,setup}:{vehicle:VehicleId;setup?:InstalledSetup|null}){
  const card=reference[vehicle] as {torque:Row[];fluids:Row[]};
  const pressure=setup?applicablePressures(setup):null;
  const psi=pressure&&pressure.frontPsi!==null&&pressure.rearPsi!==null?pressure.frontPsi===pressure.rearPsi?`${pressure.frontPsi} psi`
    :`${pressure.frontPsi} / ${pressure.rearPsi} psi`:null;
  return <Box>
    {heading('Torque')}
    {card.torque.map(row=><Line key={row.label} label={row.label} note={row.note} value={`${ftlb(Number(row.value))}${unit}`}/>)}
    {heading('Fluids and parts')}
    {card.fluids.map(row=><Line key={row.label} label={row.label} note={row.note} value={[row.value,unitText(row.unit)].filter(Boolean).join(' ')}/>)}
    {heading('Tires')}
    {psi?<Line label="Cold pressure" note={pressure!.frontPsi===pressure!.rearPsi?'Placard':'Placard, front / rear'} value={psi}/>:<>
      {pressure?.frontPsi!=null&&<Line label="Front cold pressure" value={`${pressure.frontPsi} psi`}/>}
      {pressure?.rearPsi!=null&&<Line label="Rear cold pressure" value={`${pressure.rearPsi} psi`}/>}
      <MissingPressure vehicle={vehicle} setup={setup}/>
    </>}
  </Box>;
}
export function QuickReferenceSheet({open,close,vehicle,setup}:{open:boolean;close:()=>void;vehicle:VehicleId;setup?:InstalledSetup|null}){
  return <Sheet name="quick-reference" open={open} close={close} title="Quick reference">
    {open&&<QuickReference vehicle={vehicle} setup={setup}/>}
  </Sheet>;
}
