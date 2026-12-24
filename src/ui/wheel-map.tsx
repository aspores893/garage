'use client';
import { useId } from 'react';
import { Box, Button, ButtonBase, Typography } from '@mui/material';
import { Check } from '@mui/icons-material';
import { alpha } from '@mui/material/styles';
import type { VehicleId } from '../domain/model';
import { cornerNames, corners, type Corner } from '../domain/rotation';
import { CarTop } from './car-top';
import {soft} from './theme';

type Props={
  vehicle:VehicleId; active?:Corner; onPick?:(c:Corner)=>void;
  statuses?:Partial<Record<Corner,string>>; route?:Record<Corner,Corner>|null; movement?:Corner;disabledCorners?:Corner[];
  /** Corners marked done by tapping them (wheel off): shown filled with a tick; tapping again undoes (UI council, Theo 5). */
  done?:Corner[];
};
const points:Record<Corner,readonly [number,number]>={LF:[49,67],RF:[271,67],LR:[49,164],RR:[271,164]};

export function WheelMap({vehicle,active,onPick,statuses,route,movement,disabledCorners,done}:Props){
  const marker=useId();
  const routes=route?(movement?[movement]:corners):[];
  const mapDescription=routes.map(from=>`${cornerNames[from]} to ${cornerNames[route![from]].toLowerCase()}`).join(', ');
  return <Box role="group" aria-label={routes.length?'Rotation pattern':'Wheel positions'} aria-description={mapDescription||undefined}
    sx={theme=>({position:'relative',aspectRatio:'320 / 205',mx:'auto',width:'100%',maxWidth:466,
    borderRadius:3,overflow:'hidden',bgcolor:alpha(theme.palette.primary.main,.055),
    backgroundImage:`radial-gradient(${alpha(theme.palette.primary.main,.18)} 1px, transparent 1px)`,backgroundSize:'13px 13px'})}>
    <Typography variant="caption" aria-hidden sx={{position:'absolute',top:5,left:'50%',transform:'translateX(-50%)',fontWeight:800,letterSpacing:1.7,color:'text.secondary'}}>FRONT</Typography>
    <Box component="svg" viewBox="0 0 320 205" aria-hidden sx={{width:'100%',height:'100%',color:'primary.main'}}>
      <defs><marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>
      <g transform="translate(117 20) scale(.86)"><CarTop vehicle={vehicle} wheels={Object.fromEntries([...done??[],...active?[active]:[]].map(corner=>[corner,'currentColor']))}/></g>
      {routes.map(from=>{
        const to=route![from], [x1,y1]=points[from], [x2,y2]=points[to];
        const downward=y2>y1, start=y1+(downward?23:-23), end=y2+(downward?-24:24);
        const bend=x1===x2?(downward?20:-20)*(x1<160?1:-1):0;
        return <path key={from} d={`M ${x1} ${start} Q ${(x1+x2)/2+bend} ${(start+end)/2} ${x2} ${end}`}
          fill="none" stroke="currentColor" strokeWidth={movement?3.5:2.4} opacity={movement?1:.75} markerEnd={`url(#${marker})`}/>;
      })}
    </Box>
    {corners.map(c=>{
      const [x,y]=points[c], status=statuses?.[c];
      const position={position:'absolute' as const,left:x/3.2+'%',top:y/2.05+'%',transform:'translate(-50%, -50%)',width:{xs:84,sm:105},height:48,
        display:'flex',flexDirection:'column' as const,justifyContent:'center',gap:.25,px:.25,lineHeight:1.12,whiteSpace:'nowrap' as const,fontWeight:750,textAlign:'center' as const};
      const ticked=done?.includes(c), on=c===active||!!ticked;
      const label=<>{ticked&&<Check aria-hidden sx={{fontSize:16,mx:'auto',mb:'-2px'}}/>}<span>{cornerNames[c]}</span>{status&&<Typography component="span" sx={{fontSize:10,lineHeight:1,fontWeight:650,whiteSpace:'normal'}}>{status}</Typography>}</>;
      return onPick?<Button key={c} disabled={disabledCorners?.includes(c)} onClick={()=>onPick(c)} aria-label={cornerNames[c]+(status?', '+status:'')} aria-pressed={done?!!ticked:c===active}
        variant={on?'contained':'outlined'} sx={{...position,gap:0,bgcolor:on?'primary.main':'background.paper',borderColor:'primary.main',fontSize:13}}>
        {label}
      </Button>:<Box key={c} sx={{...position,backgroundColor:'background.paper',border:1,borderColor:'divider',borderRadius:1.5,fontSize:13}}>{label}</Box>;
    })}
  </Box>;
}

export type CornerTone='ok'|'warn'|'error'|'muted';
/**
 * The phone corner strip (UI overhaul §4.6, mockup frame 10): four tappable corners around the car from above. Each shows the
 * corner's result once recorded, "—" while untouched, and the corner being worked on is highlighted.
 */
export function CornerStrip({vehicle,active,current='Now',onPick,states,disabledCorners}:{vehicle:VehicleId;active?:Corner;/** The chosen corner's words, when it isn't a step being worked on. */current?:string;onPick?:(corner:Corner)=>void;
  states:Partial<Record<Corner,{text:string;tone:CornerTone}>>;disabledCorners?:Corner[]}){
  const place:Record<Corner,{gridColumn:number;gridRow:number}>={LF:{gridColumn:1,gridRow:1},RF:{gridColumn:3,gridRow:1},LR:{gridColumn:1,gridRow:2},RR:{gridColumn:3,gridRow:2}};
  const color={ok:'primary.main',warn:'warning.main',error:'error.main',muted:'text.secondary'} as const;
  return <Box role="group" aria-label="Wheel positions" sx={{display:'grid',gridTemplateColumns:'1fr 64px 1fr',gridTemplateRows:'48px 48px',gap:'6px'}}>
    {/* The car itself: the wheel being worked on is lit, a finished wheel takes its result's color. */}
    <Box component="svg" aria-hidden viewBox="0 0 100 200" sx={{gridColumn:2,gridRow:'1 / 3',width:'100%',height:102,color:'primary.main'}}>
      <CarTop vehicle={vehicle} wheels={Object.fromEntries(corners.flatMap(corner=>{const state=states[corner];
        const tone=corner===active?'primary':state&&state.tone!=='muted'?{ok:'primary',warn:'warning',error:'error'}[state.tone]:null;
        return tone?[[corner,`var(--mui-palette-${tone}-main)`]]:[];}))}/>
    </Box>
    {corners.map(corner=>{
      const now=corner===active,state=states[corner];
      const text=now?current:state?.text??'—';
      return <ButtonBase key={corner} disabled={disabledCorners?.includes(corner)||!onPick} onClick={()=>onPick?.(corner)}
        aria-pressed={now} aria-label={`${cornerNames[corner]}, ${now?(current==='Now'?'current':current):state?.text??'not recorded'}`}
        sx={theme=>({...place[corner],borderRadius:'12px',px:1.5,flexDirection:'column',alignItems:'flex-start',justifyContent:'center',textAlign:'left',
          border:1,borderColor:now?'primary.main':'divider',...now&&{boxShadow:'inset 0 0 0 1px currentColor',color:'primary.main'},...(now?soft('primarySoft')(theme):{bgcolor:'background.paper'}),
          '&.Mui-disabled':{opacity:.45}})}>
        <Typography component="span" sx={{fontSize:14,fontWeight:650,lineHeight:1.25,color:'text.primary'}}>{cornerNames[corner]}</Typography>
        <Typography component="span" sx={{fontSize:12.5,lineHeight:1.25,fontWeight:now||state&&state.tone!=='muted'?700:400,
          color:now?'primary.main':state?color[state.tone]:'text.secondary'}}>{text}</Typography>
      </ButtonBase>;
    })}
  </Box>;
}
