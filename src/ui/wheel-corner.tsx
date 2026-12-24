'use client';
// One wheel's brake, boot, hose and steering checks on one screen (owner, 2026-12-14, round 4 frame A3). With the wheels off
// for a rotation the tire leads the screen: tread (three boxes), cold pressure and the tire's condition. Each part is a row
// with three condition buttons; its name opens how to check it, its reference photo and a note. Each part keeps its own
// result, and a part left unset stays not inspected. The owner checks every part and measures the pads; nothing waits for a
// shop (owner, 2026-12-14). Two jobs that check the same part (the CR-V visual brake check and the brake measurement) share
// its row: the choice and note go to both, the pad readings to the job that measures.
import {useState,type ReactNode} from 'react';
import {Box,ButtonBase,Checkbox,Collapse,FormControlLabel,Link,Stack,TextField,Typography} from '@mui/material';
import {ExpandMore} from '@mui/icons-material';
import {conditions,emptyResult,type Photo,type Result,type Session} from '../domain/model';
import {positionLabel} from '../domain/labels';
import {cornerNames,corners,type Corner} from '../domain/rotation';
import {blankCoverage,cornerAt,tireSurfaces,type TireCoverage} from '../domain/tire-inspection';
import {padWearLimit,wheelInstance,wheelPart,wheelParts,wheelResearch,type WheelPart} from '../domain/wheel-area';
import type {WalkthroughStep} from '../domain/walkthrough';
import {maintenanceReferenceIds} from '../content/maintenance-references';
import {ChoiceChips,NotePhotos,NumberField,Reveal,usePhotoPanel} from './common';
import {PhotoPanel,usePhotoUploads} from './photos';
import {MaintenanceImages} from './maintenance-visuals';
import {Caution} from './step-aids';
import {CornerStrip,type CornerTone} from './wheel-map';
import {JobThumb} from './group';
import {HowToCheck} from './tire-inspection';
import {MarkRest,PressureRow,rowLine,TreadRow,Verdict,type Finding} from './tire-rows';

/** The corner's tire check when it shares the wheel screen. */
export type CornerTire={row:WalkthroughStep;result:Result;target:number|null;setup:import('./api').Overview['setup'];update:(patch:Partial<Result>)=>void};
export type CornerPart={row:WalkthroughStep;component:WheelPart};
type Props={session:Session;current:WalkthroughStep;parts:CornerPart[];steps:(WalkthroughStep&{corner?:WalkthroughStep[];tire?:WalkthroughStep})[];photos:Photo[];readOnly:boolean;editing?:boolean;
  go:(index:number)=>void;update:(part:CornerPart,patch:Partial<Result>)=>void;flush:()=>Promise<boolean>;refresh:()=>Promise<unknown>;
  actionBar?:()=>ReactNode;tire?:CornerTire};

export function WheelCornerWorkspace({session,current,parts,steps,photos,readOnly,editing,go,update,flush,refresh,actionBar,tire}:Props){
  const position=current.position,at=cornerAt(position);
  const [open,setOpenRow]=useState<string|null>(null);
  const setOpen=(key:string|null)=>{setOpenRow(key);setAbout(null);};
  const {showPhotos,photoPanel,photosShown,togglePhotos}=usePhotoPanel();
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
  // Note and Photos cover the whole wheel; the chips pick the part they belong to. It follows the open row until one is picked.
  const about=[
    ...tire?[{key:tire.row.key,label:'Tire',notes:tire.result.notes,setNotes:(notes:string)=>tire.update({notes}),
      location:{task:tire.row.procedure.id,step:tire.row.step.id,position,instance:session.work.inspectionSet?.tires[at!]}}]:[],
    ...rows.map(group=>({key:group[0].row.key,label:wheelParts[group[0].component].label,notes:result(group[0]).notes,
      setNotes:(notes:string)=>group.forEach(part=>update(part,{notes})),
      location:{task:group[0].row.procedure.id,step:group[0].row.step.id,position,instance:wheelInstance(session,group[0].component,position)}})),
  ].map(part=>({...part,photos:photos.filter(photo=>photo.kind==='photo'&&photo.task===part.location.task&&photo.step===part.location.step&&photo.position===position).length}));
  const noted=about.find(part=>part.notes);
  const [showNotes,setShowNotes]=useState(!!noted);
  const [picked,setAbout]=useState<string|null>(noted?.key??null);
  const chosen=about.find(part=>part.key===picked)??about.find(part=>part.key===open)??about[0];
  const tireOpen=!!tire&&open===tire.row.key;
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
  return <Stack sx={{maxWidth:760,mx:'auto',width:'100%'}}>
    {at&&<CornerStrip vehicle={session.vehicleId} active={at} onPick={readOnly?undefined:corner=>{const next=screenAt(corner);if(next>=0)go(next);}} states={states} disabledCorners={disabledCorners}/>}
    <Typography component="h1" sx={{fontSize:26,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.15,mt:2}}>{positionLabel(position)} wheel</Typography>
    <Box component="ul" sx={{listStyle:'none',m:0,p:0,mt:1}}>
      {tire&&<TireRows tire={tire} session={session} readOnly={readOnly} open={tireOpen} toggle={()=>setOpen(tireOpen?null:tire.row.key)}
        verdict={tireVerdict} how={()=>setHowOpen(true)} noteBelow={showNotes&&chosen.key===tire.row.key}/>}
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
        return <Box component="li" key={row.key} sx={rowLine}>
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
              {!(showNotes&&chosen.key===row.key)&&<TextField label="Note" value={result(lead).notes} disabled={readOnly} onChange={event=>all(()=>({notes:event.target.value}))}
                multiline minRows={1} slotProps={{htmlInput:{maxLength:5000}}}/>}
            </Stack>
          </Collapse>
        </Box>;
      })}
    </Box>
    {!readOnly&&!editing&&restUnset&&<MarkRest onClick={markRest}/>}
    {tire&&at&&<HowToCheck session={session} corner={at} instance={session.work.inspectionSet?.tires[at]} open={howOpen} close={()=>setHowOpen(false)}/>}
    <Box mt={2}><NotePhotos noted={!!noted} notesOpen={showNotes} toggleNotes={()=>setShowNotes(!showNotes)}
      photos={about.reduce((sum,part)=>sum+part.photos,0)} photosOpen={showPhotos} togglePhotos={togglePhotos}/></Box>
    {about.length>1&&<Reveal open={showNotes||showPhotos}><ChoiceChips label="Part" value={chosen.key} set={key=>key&&setAbout(key)}
      options={about.map(part=>({value:part.key,label:part.photos?`${part.label} ${part.photos}`:part.label}))}/></Reveal>}
    <Reveal open={showNotes}><TextField fullWidth label={`${chosen.label} note`} multiline minRows={2} value={chosen.notes} disabled={readOnly}
      onChange={event=>chosen.setNotes(event.target.value)} slotProps={{htmlInput:{maxLength:5000}}}/></Reveal>
    <Reveal open={showPhotos} panel={photoPanel} entered={photosShown}><PhotoPanel key={chosen.key} row={session} existing={photos} readOnly={readOnly||editing} ready={flush} refresh={refresh}
      location={chosen.location} uploads={uploads}/></Reveal>
    {actionBar?.()}
  </Stack>;
}

/** The tire at this wheel: tread in three boxes, cold pressure and the tire's own condition row. */
function TireRows({tire,session,readOnly,open,toggle,verdict,how,noteBelow}:{tire:CornerTire;session:Session;readOnly:boolean;open:boolean;toggle:()=>void;
  verdict:Finding|'unseen';how:()=>void;/** The Note button's field already shows this note. */noteBelow:boolean}){
  const {result,target,update}=tire;
  const coverage=result.tireCoverage??blankCoverage;
  const serious=Object.values(coverage).includes('stop')||(result.readings.after??result.readings.psi)===0;
  return <>
    <TreadRow vehicle={session.vehicleId} result={result} readOnly={readOnly} update={update}/>
    <PressureRow vehicle={session.vehicleId} result={result} readOnly={readOnly} update={update} target={target} setup={tire.setup} open={session.status==='draft'}/>
    <Box component="li" sx={rowLine}>
      <Stack direction="row" alignItems="center" gap={1}>
        <ButtonBase aria-expanded={open} onClick={toggle} sx={{flex:1,minWidth:0,minHeight:48,justifyContent:'flex-start',textAlign:'left',gap:1.25,borderRadius:1}}>
          <JobThumb vehicle={session.vehicleId} part="tire" size={52}/>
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
          {!noteBelow&&<TextField label="Note" value={result.notes} disabled={readOnly} onChange={event=>update({notes:event.target.value})}
            multiline minRows={1} slotProps={{htmlInput:{maxLength:5000}}}/>}
        </Stack>
      </Collapse>
    </Box>
  </>;
}
