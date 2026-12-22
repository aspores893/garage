'use client';
import {MissingPressure} from './setup-hint';
import {PressureTarget} from './pressure-target';
// One wheel's brake, boot, hose and steering checks on one screen (owner, 2026-12-14, round 4 frame A3). With the wheels off
// for a rotation the tire leads the screen: tread (three boxes), cold pressure and the tire's condition. Each part is a row
// with three condition buttons; its name opens how to check it, its reference photo and a note. Each part keeps its own
// result, and a part left unset stays not inspected. The owner checks every part and measures the pads; nothing waits for a
// shop (owner, 2026-12-14). Two jobs that check the same part (the CR-V visual brake check and the brake measurement) share
// its row: the choice and note go to both, the pad readings to the job that measures.
import {useRef,useState,type ReactNode} from 'react';
import {Box,Button,ButtonBase,Checkbox,Collapse,FormControlLabel,InputBase,Link,Stack,TextField,Typography} from '@mui/material';
import {Check,Close,ExpandMore,WarningAmberRounded} from '@mui/icons-material';
import {conditions,emptyResult,type Photo,type Result,type Session} from '../domain/model';
import {positionLabel} from '../domain/labels';
import {cornerNames,corners,type Corner} from '../domain/rotation';
import {blankCoverage,cornerAt,tireSurfaces,treadZones,type TireCoverage} from '../domain/tire-inspection';
import {wheelGuide} from '../content/wheels';
import {padWearLimit,wheelInstance,wheelPart,wheelParts,wheelResearch,type WheelPart} from '../domain/wheel-area';
import type {WalkthroughStep} from '../domain/walkthrough';
import {maintenanceReferenceIds} from '../content/maintenance-references';
import {NumberField} from './common';
import {PhotoPanel,usePhotoUploads} from './photos';
import {MaintenanceImages} from './maintenance-visuals';
import {Caution} from './step-aids';
import {CornerStrip,type CornerTone} from './wheel-map';
import {soft} from './theme';
import {JobThumb} from './group';
import {HowToCheck,useTreadVideo} from './tire-inspection';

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

/** The corner's tire check when it shares the wheel screen. */
export type CornerTire={row:WalkthroughStep;result:Result;target:number|null;setup:import('./api').Overview['setup'];update:(patch:Partial<Result>)=>void};
export type CornerPart={row:WalkthroughStep;component:WheelPart};
type Props={session:Session;current:WalkthroughStep;parts:CornerPart[];steps:(WalkthroughStep&{corner?:WalkthroughStep[];tire?:WalkthroughStep})[];photos:Photo[];readOnly:boolean;editing?:boolean;
  go:(index:number)=>void;update:(part:CornerPart,patch:Partial<Result>)=>void;flush:()=>Promise<boolean>;refresh:()=>Promise<unknown>;
  actionBar?:()=>ReactNode;tire?:CornerTire};

export function WheelCornerWorkspace({session,current,parts,steps,photos,readOnly,editing,go,update,flush,refresh,actionBar,tire}:Props){
  const position=current.position,at=cornerAt(position);
  const [open,setOpen]=useState<string|null>(null);
  const [showPhotos,setShowPhotos]=useState(false);
  const photoPanel=useRef<HTMLDivElement>(null);
  const uploads=usePhotoUploads({row:session,ready:flush,refresh});
  const result=(part:CornerPart)=>session.work.results[part.row.key]??emptyResult();
  // One row per part, in visit order.
  const rows=parts.reduce<CornerPart[][]>((list,part)=>{
    const same=list.find(group=>group[0].component===part.component);
    if(same)same.push(part);else list.push([part]);
    return list;
  },[]);
  // The part's condition: every surface the same, else the worst one chosen (older checks saved surface by surface).
  const verdictOf=(part:CornerPart):Finding|'unseen'=>{
    const values=wheelParts[part.component].surfaces.map(surface=>result(part).wheelCoverage?.[surface.id]??'unseen');
    return values.every(value=>value===values[0])?values[0]:(['stop','monitor','clear'] as const).find(value=>values.includes(value))??'unseen';
  };
  // The photo panel shows the row that's open: the tire, a part, else the first row.
  const tireOpen=!!tire&&open===tire.row.key;
  const target=parts.find(part=>part.row.key===open)??parts[0];
  const location=tire&&(tireOpen||!parts.some(part=>part.row.key===open))?{task:tire.row.procedure.id,step:tire.row.step.id,position,instance:session.work.inspectionSet?.tires[at!]}
    :{task:target.row.procedure.id,step:target.row.step.id,position,instance:wheelInstance(session,target.component,position)};
  const targetPhotos=photos.filter(photo=>photo.kind==='photo'&&photo.task===location.task&&photo.step===location.step&&photo.position===position).length;
  const openPhotos=()=>{setShowPhotos(true);requestAnimationFrame(()=>photoPanel.current?.scrollIntoView({behavior:'smooth',block:'center'}));};
  // The corner strip: each wheel's worst saved result, or how many of its checks are saved.
  const atCorner=(corner:Corner)=>steps.flatMap(row=>row.corner?[...row.corner,...row.tire?[row.tire]:[]]:wheelPart(row.step.id)?[row]:[])
    .filter(row=>row.position===cornerNames[corner]);
  // Mark the rest Acceptable (owner, 2026-12-14): one tap sets every row still unset on this screen. Readings stay empty.
  const unsetParts=rows.filter(group=>verdictOf(group[0])==='unseen');
  const tireCoverage=tire?.result.tireCoverage??blankCoverage;
  const tireVerdict:Finding|'unseen'=(()=>{const values=Object.values(tireCoverage);return values.every(value=>value===values[0])?values[0]:(['stop','monitor','clear'] as const).find(value=>values.includes(value))??'unseen';})();
  const restUnset=unsetParts.length>0||!!tire&&tireVerdict==='unseen';
  const markRest=()=>{
    for(const group of unsetParts)group.forEach(part=>update(part,{wheelCoverage:Object.fromEntries(wheelParts[part.component].surfaces.map(surface=>[surface.id,'clear']))}));
    if(tire&&tireVerdict==='unseen')tire.update({tireCoverage:Object.fromEntries(Object.keys(tireSurfaces).map(key=>[key,'clear'])) as TireCoverage});
  };
  const [howOpen,setHowOpen]=useState(false);
  const states=Object.fromEntries(corners.map(corner=>{
    const rows=atCorner(corner),saved=rows.map(row=>session.work.results[row.key]).filter(row=>row?.done);
    const state:{text:string;tone:CornerTone}|undefined=!saved.length?undefined:saved.some(row=>row.status==='red')?{text:conditions.red.label,tone:'error'}
      :saved.some(row=>row.status==='yellow')?{text:conditions.yellow.label,tone:'warn'}:saved.length<rows.length?{text:`${saved.length} of ${rows.length}`,tone:'muted'}
      :saved.every(row=>row.status==='green')?{text:conditions.green.label,tone:'ok'}:{text:'Partial',tone:'muted'};
    return [corner,state];
  }));
  const screenAt=(corner:Corner)=>steps.findIndex(row=>row.corner&&row.position===cornerNames[corner]);
  const disabledCorners=corners.filter(corner=>screenAt(corner)<0);
  return <Stack sx={{maxWidth:640,mx:'auto',width:'100%'}}>
    {at&&<CornerStrip active={at} onPick={readOnly?undefined:corner=>{const next=screenAt(corner);if(next>=0)go(next);}} states={states} disabledCorners={disabledCorners}/>}
    <Typography component="h1" sx={{fontSize:26,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.15,mt:1.75}}>{positionLabel(position)} wheel</Typography>
    <Box component="ul" sx={{listStyle:'none',m:0,p:0,mt:1}}>
      {tire&&<TireRows tire={tire} session={session} readOnly={readOnly} open={tireOpen} toggle={()=>setOpen(tireOpen?null:tire.row.key)}
        verdict={tireVerdict} how={()=>setHowOpen(true)}/>}
      {rows.map(group=>{
        const lead=group[0],{row,component}=lead,info=wheelParts[component],expanded=open===row.key;
        const stop=info.stop??wheelResearch(session.vehicleId,component)?.stop;
        const images=expanded&&maintenanceReferenceIds(session.vehicleId,row.procedure.id,row.step.id,position).length>0;
        const all=(patch:(part:CornerPart)=>Partial<Result>)=>group.forEach(part=>update(part,patch(part)));
        // The job that measures this part (pad lining): its required readings.
        const measured=group.find(part=>part.row.step.measures.some(field=>field.required));
        const reading=measured&&result(measured);
        const limit=measured&&component==='pads'?padWearLimit(session.vehicleId,position):undefined;
        const atLimit=limit!==undefined&&reading?.originalBrakeFit&&['inner','outer'].some(id=>reading.readings[id]!==undefined&&reading.readings[id]<=limit);
        const red=group.some(part=>result(part).status==='red');
        return <Box component="li" key={row.key} sx={{borderBottom:1,borderColor:'divider',py:1}}>
          <Stack direction="row" alignItems="center" gap={1}>
            <ButtonBase aria-expanded={expanded} onClick={()=>setOpen(expanded?null:row.key)}
              sx={{flex:1,minWidth:0,minHeight:48,justifyContent:'flex-start',textAlign:'left',gap:1.25,borderRadius:1}}>
              <JobThumb vehicle={session.vehicleId} part={component} size={52}/>
              <Typography sx={{flex:1,minWidth:0,fontSize:16,fontWeight:650,lineHeight:1.25}}>{info.label}</Typography>
              <ExpandMore sx={{color:'text.secondary',flex:'none',fontSize:20,ml:-1,transform:expanded?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
            </ButtonBase>
            <Verdict part={info.label} readOnly={readOnly} value={verdictOf(lead)}
              set={next=>all(part=>({wheelCoverage:Object.fromEntries(wheelParts[part.component].surfaces.map(surface=>[surface.id,next]))}))}/>
          </Stack>
          {measured&&reading&&<Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1.25,mt:1}}>
            {measured.row.step.measures.filter(field=>field.required).map(field=><NumberField key={field.id} label={field.id==='inner'?'Inner pad':field.id==='outer'?'Outer pad':field.label} unit={field.unit} min={field.min} max={field.max}
              decimal disabled={readOnly} value={reading.readings[field.id]??null} set={value=>{
                const readings={...reading.readings};
                if(value===null)delete readings[field.id];else readings[field.id]=value;
                update(measured,{readings,...!Object.keys(readings).length&&{originalBrakeFit:undefined}});
              }}/>)}
          </Box>}
          {limit!==undefined&&reading&&Object.keys(reading.readings).length>0&&<>
            <FormControlLabel sx={{mt:.5}} control={<Checkbox checked={reading.originalBrakeFit??false} disabled={readOnly}
              onChange={event=>update(measured!,{originalBrakeFit:event.target.checked})}/>} label="The brakes are the original factory parts"/>
            {reading.originalBrakeFit&&<Typography variant="body2">Pad lining limit {limit} mm.</Typography>}
          </>}
          {red&&<Box mt={1}><Caution text={atLimit?'Pad lining at or below the service limit. Replace the pads before driving.':stop??'Fix this part before driving.'}/></Box>}
          <Collapse in={expanded} unmountOnExit>
            <Stack gap={1.25} sx={{pt:1,pb:.5}}>
              <Typography sx={{fontSize:15,color:'text.secondary'}}>{info.location}</Typography>
              <Typography sx={{fontSize:16,lineHeight:1.5}}>{row.step.instruction}</Typography>
              {images&&<MaintenanceImages key={row.key} vehicle={session.vehicleId} taskId={row.procedure.id} step={row.step} position={position} variant="step"/>}
              <TextField label="Note" value={result(lead).notes} disabled={readOnly} onChange={event=>all(()=>({notes:event.target.value}))}
                multiline minRows={1} slotProps={{htmlInput:{maxLength:5000}}}/>
            </Stack>
          </Collapse>
        </Box>;
      })}
    </Box>
    {!readOnly&&!editing&&restUnset&&<Button onClick={markRest} sx={{alignSelf:'start',mt:1,px:0,minHeight:48,fontSize:16,fontWeight:700}}>Mark the rest Acceptable</Button>}
    {tire&&at&&<HowToCheck session={session} corner={at} instance={session.work.inspectionSet?.tires[at]} open={howOpen} close={()=>setHowOpen(false)}/>}
    {(open||targetPhotos>0)&&<Button aria-expanded={showPhotos} onClick={()=>showPhotos?setShowPhotos(false):openPhotos()} sx={{alignSelf:'start'}}>
      Photos{targetPhotos>0?' ('+targetPhotos+')':''}
    </Button>}
    <Box ref={photoPanel} sx={{mt:1.25}}>{showPhotos&&<PhotoPanel key={target.row.key} row={session} existing={photos} readOnly={readOnly||editing} ready={flush} refresh={refresh}
      location={location} uploads={uploads}/>}</Box>
    {actionBar?.()}
  </Stack>;
}

/** The tire at this wheel: tread in three boxes, cold pressure and the tire's own condition row. */
function TireRows({tire,session,readOnly,open,toggle,verdict,how}:{tire:CornerTire;session:Session;readOnly:boolean;open:boolean;toggle:()=>void;
  verdict:Finding|'unseen';how:()=>void}){
  const {result,target,update}=tire;
  const limit=wheelGuide(session.vehicleId).treadLimit;
  const reading=(name:string,value:number|null)=>{
    const readings={...result.readings};
    if(value===null){delete readings[name];if(name==='psi')delete readings.after;}else readings[name]=value;
    update({readings});
  };
  const coverage=result.tireCoverage??blankCoverage;
  const worn=treadZones.some(zone=>result.readings[zone]!==undefined&&result.readings[zone]<=limit);
  const serious=Object.values(coverage).includes('stop')||(result.readings.after??result.readings.psi)===0;
  const showAfter=result.readings.after!=null||result.readings.psi!==undefined&&result.readings.psi!==target;
  const line={borderBottom:1,borderColor:'divider',py:1} as const;
  const video=useTreadVideo();
  const title=(text:string,sub:string)=><Box sx={{flex:1,minWidth:0}}>
    <Typography sx={{fontSize:16.5,fontWeight:650,lineHeight:1.25}}>{text}</Typography>
    <Typography sx={{fontSize:13.5,color:'text.secondary',lineHeight:1.3}}>{sub}</Typography>
  </Box>;
  return <>
    <Box component="li" sx={line}><Stack direction="row" alignItems="center" gap={.75}>
      {video.available?<Box sx={{flex:1,minWidth:0}}>
        <Stack direction="row" alignItems="center" sx={{gap:.25,my:-.75}}>
          <Typography sx={{fontSize:16.5,fontWeight:650,lineHeight:1.25}}>Tread</Typography>{video.button}
        </Stack>
        <Typography sx={{fontSize:13.5,color:'text.secondary',lineHeight:1.3}}>{`/32 in, inner to outer, replace at ${limit}`}</Typography>
      </Box>:title('Tread',`/32 in, inner to outer, replace at ${limit}`)}
      {treadZones.map(zone=><ReadingBox key={zone} label={`${zone[0].toUpperCase()}${zone.slice(1)} tread, /32 in`} max={40} readOnly={readOnly}
        value={result.readings[zone]} set={value=>reading(zone,value)}/>)}
    </Stack>
    {worn&&<Box mt={1}><Caution text={`Tread at ${limit}/32 in or less. Replace the tire.`}/></Box>}
    {video.sheet}</Box>
    <Box component="li" sx={line}><Stack direction="row" alignItems="center" gap={.75}>
      {title('Cold pressure','')}
      {target!==null&&<PressureTarget target={target} cold={result.readings.psi} after={result.readings.after} adjustable readOnly={readOnly} set={reading}/>}
      <ReadingBox label="Cold pressure, psi" max={100} width={72} readOnly={readOnly} decimal value={result.readings.psi} set={value=>reading('psi',value)}/>
    </Stack>
    {target===null&&session.status==='draft'&&<MissingPressure vehicle={session.vehicleId} setup={tire.setup}/>}
    {showAfter&&<Stack direction="row" alignItems="center" gap={.75} sx={{mt:1}}>
      {title('After adjusting','')}
      <ReadingBox label="Pressure after adjusting, psi" max={100} width={72} readOnly={readOnly} decimal value={result.readings.after} set={value=>reading('after',value)}/>
    </Stack>}</Box>
    <Box component="li" sx={line}>
      <Stack direction="row" alignItems="center" gap={1}>
        <ButtonBase aria-expanded={open} onClick={toggle} sx={{flex:1,minWidth:0,minHeight:48,justifyContent:'flex-start',textAlign:'left',gap:1.25,borderRadius:1}}>
          <JobThumb vehicle={session.vehicleId} task="tires" size={52}/>
          <Typography sx={{flex:1,minWidth:0,fontSize:16,fontWeight:650,lineHeight:1.25}}>Tire</Typography>
          <ExpandMore sx={{color:'text.secondary',flex:'none',fontSize:20,ml:-1,transform:open?'rotate(180deg)':undefined,transition:'transform .2s'}}/>
        </ButtonBase>
        <Verdict part="Tire" readOnly={readOnly} value={verdict}
          set={next=>update({tireCoverage:Object.fromEntries(Object.keys(tireSurfaces).map(key=>[key,next])) as TireCoverage})}/>
      </Stack>
      {serious&&<Box mt={1}><Caution text="Don’t drive on a tire with a bulge, exposed cords, separated tread or no air."/></Box>}
      <Collapse in={open} unmountOnExit>
        <Stack gap={1.25} sx={{pt:1,pb:.5}}>
          <Typography sx={{fontSize:16,lineHeight:1.5}}>Look across the tread and both sidewalls for cuts, bulges, cords and uneven wear. Check the valve stem for cracks.</Typography>
          <Link component="button" onClick={how} sx={{alignSelf:'start',fontSize:16,fontWeight:650,minHeight:44}}>Wear and damage examples</Link>
          <TextField label="Note" value={result.notes} disabled={readOnly} onChange={event=>update({notes:event.target.value})}
            multiline minRows={1} slotProps={{htmlInput:{maxLength:5000}}}/>
        </Stack>
      </Collapse>
    </Box>
  </>;
}
