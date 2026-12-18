import {Button,Typography} from '@mui/material';

/** A target is a reference until the owner confirms the gauge reading. Never overwrite a reading. */
export function PressureTarget({target,cold,after,readOnly,set,adjustable=false}:{
  target:number;cold?:number|null;after?:number;readOnly:boolean;adjustable?:boolean;
  set:(field:'psi'|'after',value:number)=>void;
}){
  const adjusting=cold!=null&&cold!==target&&adjustable;
  if(readOnly||after!=null||(cold!=null&&!adjusting))
    return <Typography variant="body2" sx={{lineHeight:"44px"}} fontWeight={650}>Target {target} psi</Typography>;
  return <Button sx={{minHeight:44,fontWeight:650,whiteSpace:'nowrap',textDecoration:'underline',textUnderlineOffset:3}}
    onClick={()=>set(adjusting?'after':'psi',target)}>
    {adjusting?'Adjusted to':'Cold at'} {target} psi
  </Button>;
}
