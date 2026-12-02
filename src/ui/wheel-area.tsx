'use client';
import {Accordion,AccordionDetails,AccordionSummary,Alert,Box,Button,Checkbox,FormControlLabel,Link,MenuItem,Stack,TextField,Typography} from '@mui/material';
import {ArrowForward,ExpandMore} from '@mui/icons-material';
import type {Photo,Result,Session} from '../domain/model';
import {conditions} from '../domain/model';
import {cornerNames,corners,type Corner} from '../domain/rotation';
import {cornerAt,tireStep} from '../domain/tire-inspection';
import {groundedPrep,incompleteWheelObservation,padWearLimit,shopAccess,wheelInstance,wheelPart,wheelParts,wheelResearch,type WheelPart} from '../domain/wheel-area';
import type {WalkthroughStep} from '../domain/walkthrough';
import photoCredits from '../content/photo-credits.json';
import {Message,NumberField} from './common';
import {PhotoPanel} from './photos';
import {WheelMap} from './wheel-map';

const examples:Partial<Record<WheelPart,readonly [string,string][]>>={
  rotor:[['rotor-scored','Circumferential scoring'],['rotor-damage','Severe material loss']],
  'cv-outer':[['cv-split','Cracked rubber fold']],
  'cv-inner':[['cv-split','Cracked rubber fold']],
};
const observationLabel={unseen:'Not inspected',clear:'Looks clear',monitor:'Needs attention',stop:'Serious damage'};
type Props={
  session:Session;current:WalkthroughStep;steps:WalkthroughStep[];component:WheelPart;result:Result;photos:Photo[];
  readOnly:boolean;last:boolean;go:(index:number)=>void;update:(value:Partial<Result>)=>void;save:()=>void;
  flush:()=>Promise<boolean>;refresh:()=>Promise<unknown>;finding?:()=>void;findingPending:boolean;findingError:unknown;
};
export function WheelAreaWorkspace({session,current,steps,component,result,photos,readOnly,last,go,update,save,flush,refresh,finding,findingPending,findingError}:Props){
  const {step,position}=current;
  const part=wheelParts[component],source=wheelResearch(session.vehicleId,component);
  const at=cornerAt(position),reported=session.work.wheelAccess==='shop-report';
  const instance=wheelInstance(session,component,position);
  const scoped=steps.filter(row=>row.step.id===tireStep||!!wheelPart(row.step.id));
  const target=(corner:Corner)=>{
    const name=cornerNames[corner];
    const equivalent=steps.findIndex(row=>row.step.id===step.id&&row.position===name);
    return equivalent>=0?equivalent:steps.findIndex(row=>scoped.includes(row)&&row.position===name);
  };
  const statuses=Object.fromEntries(corners.map(corner=>{
    const checks=scoped.filter(row=>row.position===cornerNames[corner]);
    const saved=checks.filter(row=>session.work.results[row.key]?.done).length;
    return [corner,saved?`${saved} of ${checks.length}`:''];
  }));
  const ready=Object.values(result.wheelCoverage??{}).some(value=>value!=='unseen')||Object.keys(result.readings).length>0;
  const action=last?'Save and review':ready||result.notes?'Save and next':'Save uninspected';
  const references=examples[component]?.map(([id,label])=>{
    const credit=photoCredits.find(item=>item.id===id)!;
    return <Box component="figure" key={id} sx={{m:0,minWidth:0}}>
      <Box component="img" src={`/guide/${id}.webp`} alt={label} loading="lazy"
        sx={{width:'100%',height:{xs:112,sm:158},objectFit:'contain',display:'block',borderRadius:1,bgcolor:'action.hover'}}/>
      <Typography component="figcaption" variant="caption">{label}. Example from another vehicle. <Link href={credit.source} target="_blank" rel="noreferrer">{credit.author}</Link> {credit.licenseUrl&&<Link href={credit.licenseUrl} target="_blank" rel="noreferrer">{credit.license}</Link>}</Typography>
    </Box>;
  });
  const limit=reported&&component==='pads'&&step.measures.length>0?padWearLimit(session.vehicleId,position):undefined;
  const atWearLimit=limit!==undefined&&result.originalBrakeFit&&['inner','outer'].some(key=>result.readings[key]!==undefined&&result.readings[key]<=limit);
  const stop=part.stop??source?.stop;
  return <Stack gap={1.6}>
    <Box>
      <Typography component="h1" variant="h4" sx={{fontSize:{xs:'1.68rem',sm:'2rem'}}}>{reported?'Record shop inspection':'Inspect wheel area'}</Typography>
      <Typography variant="body2" color="text.secondary" mt={.5}>{reported?session.work.wheelReport:groundedPrep}</Typography>
    </Box>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:at?'minmax(240px,1fr) minmax(320px,1.2fr)':'minmax(0,1fr)'},alignItems:'start',gap:1.5}}>
      {at&&<Box sx={{width:'100%',maxWidth:{xs:326,sm:466},mx:'auto'}}><WheelMap vehicle={session.vehicleId} active={at}
        onPick={corner=>{const next=target(corner);if(next>=0)go(next);}} disabledCorners={corners.filter(c=>target(c)<0)} statuses={statuses}/></Box>}
      <Box sx={{p:{xs:1.6,sm:2.25},bgcolor:'background.paper',borderRadius:3,border:1,borderColor:'divider'}}>
        <Stack gap={1.4}>
          <Box>
            {at&&<Typography variant="caption" color="text.secondary">{position}</Typography>}
            <Typography component="h2" variant="h6">{step.label}</Typography>
            <Typography variant="body2" fontWeight={750}>{step.location}</Typography>
          </Box>
          <Typography variant="body2">{reported?shopAccess:step.instruction}</Typography>
          {result.status==='red'?<Alert severity="error">
            {atWearLimit&&<Typography variant="body2" fontWeight={750}>Pad lining is at or below the service limit. Have the brakes evaluated before driving.</Typography>}
            {stop??'Arrange qualified evaluation.'}
          </Alert>:null}
          {part.surfaces.map(surface=><TextField select key={surface.id} label={surface.label}
            disabled={readOnly||surface.shop&&!reported} value={result.wheelCoverage?.[surface.id]??'unseen'}
            helperText={surface.shop&&!reported?'Shop inspection':undefined}
            onChange={event=>update({wheelCoverage:{...result.wheelCoverage,[surface.id]:event.target.value as keyof typeof observationLabel}})}>
            {Object.entries(observationLabel).map(([value,label])=><MenuItem key={value} value={value}>{label}</MenuItem>)}
          </TextField>)}
          {reported&&step.measures.map(metric=><NumberField key={metric.id} label={metric.label} unit={metric.unit} min={metric.min} max={metric.max}
            decimal disabled={readOnly} value={result.readings[metric.id]??null} set={reading=>{
              const readings={...result.readings};
              if(reading===null)delete readings[metric.id];else readings[metric.id]=reading;
              update({readings});
            }}/>)}
          {limit!==undefined&&<>
            <FormControlLabel control={<Checkbox checked={result.originalBrakeFit??false} disabled={readOnly}
              onChange={event=>update({originalBrakeFit:event.target.checked})}/>} label="Original-equipment brake fitment confirmed"/>
            {result.originalBrakeFit&&<Typography variant="body2">Friction lining service limit {limit} mm.</Typography>}
          </>}
          {reported&&component==='rotor'&&step.measures.length>0&&<Typography variant="body2">Use the limit for the installed rotor from the shop report.</Typography>}
          {result.status==='yellow'&&<Typography fontWeight={750} color="warning.main">{conditions.yellow.label}</Typography>}
          {result.status!=='red'&&stop&&<Box component="details" sx={{'& summary':{cursor:'pointer',py:.8,color:'text.secondary'}}}>
            <summary>When to stop</summary><Typography variant="body2">{stop}</Typography>
          </Box>}
          <TextField label="Notes" value={result.notes} disabled={readOnly} onChange={event=>update({notes:event.target.value})}
            multiline minRows={1} slotProps={{htmlInput:{maxLength:5000}}}/>
          {!readOnly&&finding&&<Button variant="outlined" onClick={finding} disabled={findingPending} sx={{alignSelf:'start'}}>Save finding</Button>}
          <Message error={findingError}/>
          <Accordion disableGutters variant="outlined" slotProps={{transition:{unmountOnExit:true}}}>
            <AccordionSummary expandIcon={<ExpandMore/>}>{references?'Photos and condition examples':'Component photos'}</AccordionSummary>
            <AccordionDetails>
              <PhotoPanel key={current.key} row={session} existing={photos} readOnly={readOnly} ready={flush} refresh={refresh}
                reference={references&&<Stack gap={1}>{references}</Stack>}
                location={{task:current.procedure.id,step:step.id,position,instance}}/>
            </AccordionDetails>
          </Accordion>
          {source&&<Link href={source.manual.url} target="_blank" rel="noreferrer" sx={{alignSelf:'start'}} variant="body2">Owner’s manual</Link>}
        </Stack>
      </Box>
    </Box>
    {!readOnly&&<Stack direction="row" gap={1} alignItems="center" justifyContent="space-between" sx={{position:'sticky',bottom:0,zIndex:5,
      borderTop:1,borderColor:'divider',bgcolor:'background.default',pt:1,pb:'max(8px,env(safe-area-inset-bottom))'}}>
      <Typography variant="caption" color="text.secondary">{ready&&incompleteWheelObservation(step,component,result)?'Missing checks stay uninspected.':''}</Typography>
      <Button variant="contained" endIcon={<ArrowForward/>} onClick={save}>{action}</Button>
    </Stack>}
  </Stack>;
}
