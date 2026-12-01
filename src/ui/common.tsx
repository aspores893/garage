'use client';
import { Alert,Box,Button,Chip,Dialog,DialogActions,DialogContent,DialogTitle,InputAdornment,Paper,Stack,TextField,Typography } from '@mui/material';
import { CheckCircleOutline, ConstructionOutlined, ErrorOutline, RemoveCircleOutline, ReportProblemOutlined } from '@mui/icons-material';
import {ZodError} from 'zod';
import {inputError} from '../domain/input-errors';
import type { ReactNode } from 'react';
import { conditions,type Condition } from '../domain/model';

export function PageTitle({title,action}:{title:string;action?:ReactNode}){
  return <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} mb={2}>
    <Typography component="h1" variant="h2">{title}</Typography>{action}
  </Stack>;
}
export function Panel({children,padding=3}:{children:ReactNode;padding?:number}){
  return <Paper variant="outlined" sx={{p:{xs:Math.min(padding,2.25),sm:padding},minWidth:0}}>{children}</Paper>;
}
export function Empty({title,description,action}:{title:string;description?:string;action?:ReactNode}){
  return <Box sx={{py:2,borderTop:1,borderColor:'divider'}}>
    <Typography component="h2" variant="h6">{title}</Typography>
    {description&&<Typography color="text.secondary" variant="body2" mt={.5}>{description}</Typography>}{action}
  </Box>;
}
const icons={green:CheckCircleOutline,yellow:ReportProblemOutlined,red:ErrorOutline,gray:RemoveCircleOutline,na:RemoveCircleOutline};
const palette={green:'success',yellow:'warning',red:'error',gray:'default',na:'default'} as const;
export function ConditionChip({status}:{status:Condition}){
  const Icon=icons[status];
  return <Chip label={conditions[status].label} size="small" icon={<Icon/>} color={palette[status]} variant="outlined"/>;
}
export function Message({error}:{error:unknown}){
  if(!error)return null;
  return <Alert severity="error">{error instanceof ZodError?inputError(error):error instanceof Error?error.message:String(error)}</Alert>;
}
export function NumberField({label,value,set,unit,min=0,max=2_000_000,decimal=false,compact=false,disabled=false}:{label:string;value:number|null;set:(value:number|null)=>void;unit?:string;min?:number;max?:number;decimal?:boolean;compact?:boolean;disabled?:boolean}){
  const accessibleLabel=unit?`${label} (${unit})`:label;
  return <TextField label={compact?label:accessibleLabel} disabled={disabled} type="number" value={value??''} onChange={event=>{
    const value=event.target.value;
    set(value===''?null:Number(value));
  }} slotProps={{htmlInput:{min,max,step:decimal?'any':1,inputMode:decimal?'decimal':'numeric','aria-label':compact?accessibleLabel:undefined},
    inputLabel:compact?{shrink:true}:undefined,
    input:compact&&unit?{endAdornment:<InputAdornment position="end">{unit}</InputAdornment>}:undefined}}
    sx={compact?{'& .MuiOutlinedInput-root':{minHeight:52}}:undefined}/>;
}
export function Confirm({open,title,text,close,confirm,busy}:{open:boolean;title:string;text:string;close:()=>void;confirm:()=>void;busy?:boolean}){
  return <Dialog open={open} onClose={close} aria-labelledby="confirm-title">
    <DialogTitle id="confirm-title">{title}</DialogTitle><DialogContent><Typography>{text}</Typography></DialogContent>
    <DialogActions><Button onClick={close}>Cancel</Button><Button onClick={confirm} color="error" disabled={busy}>Remove</Button></DialogActions>
  </Dialog>;
}
export function TaskIcon({category}:{category:string}){
  return <Box sx={{width:42,height:42,borderRadius:2,bgcolor:'action.hover',display:'grid',placeItems:'center',flexShrink:0}}><ConstructionOutlined color="primary" fontSize="small" titleAccess={category}/></Box>;
}
