'use client';
import {Link,Typography} from '@mui/material';
import {useQueryClient} from '@tanstack/react-query';
import type {VehicleId} from '../domain/model';
import type {InstalledSetup} from '../domain/rotation';

export function SetupHint({vehicle,setting}:{vehicle:VehicleId;setting:'pressure'|'direction'|'build'}){
  const cache=useQueryClient();
  const section=setting==='build'?'setup-oil':'setup-tires';
  const [message,action]={
    pressure:['Recommended tire pressures aren’t set.','Set them up'],
    direction:['Check for a rotation arrow on the tire sidewall.','Record it in Settings'],
    build:['Build month not set.','Add it to check the oil rating'],
  }[setting];
  // Keep the job (including unsaved corrections) mounted while Settings is open.
  const refreshOnReturn=()=>{
    window.addEventListener('focus',()=>void cache.invalidateQueries({queryKey:['overview',vehicle]}),{once:true});
  };
  return <Typography component="div" sx={{fontSize:14,lineHeight:1.5,color:'text.secondary',my:.5}}>
    {message}{' '}<Link href={`/?car=${vehicle}&view=settings&job=${section}`} target="_blank" rel="noopener noreferrer"
      onClick={refreshOnReturn} sx={{fontWeight:550,textUnderlineOffset:3}}>{action}</Link>.
  </Typography>;
}

export function MissingPressure({vehicle,setup}:{vehicle:VehicleId;setup?:InstalledSetup|null}){
  if(setup?.fit==='other')return <Typography variant="body2">Check the pressure for these tires.</Typography>;
  return <SetupHint vehicle={vehicle} setting="pressure"/>;
}
