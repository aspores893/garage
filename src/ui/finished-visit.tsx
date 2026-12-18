import {UsedStock} from './service-stock';
import {serviceNotes} from '../domain/job-decisions';
import { CheckCircleOutline } from '@mui/icons-material';
import { Box,Button,Stack,Typography } from '@mui/material';
import { conditions,type Photo,type Session } from '../domain/model';
import { visitSummary } from '../server/report-rows';
import { FindingChip } from './common';
import { soft } from './theme';
import { miles,shortDate,shortReason,useNeeds } from './needs';
import { PhotoGallery } from './photos';
import {DashboardPhotos,RemoveVisit,VisitPdf} from './visit-actions';
import type {Overview} from './api';
import type {ReportItem} from '../domain/model';

const findingOrder=['green','yellow','red','gray'] as const;
const findingColor={green:'success.main',yellow:'warning.main',red:'error.main',gray:'text.secondary'} as const;
const heading={fontSize:16,fontWeight:700} as const;
const rule={borderTop:1,borderColor:'divider'} as const;

function VisitPhoto({photo,label}:{photo:Photo;label:string}){
  return <Box component="a" href={`/api/file/${photo.id}/full`} target="_blank" rel="noreferrer"
    aria-label={photo.notes||label} sx={{display:'block',flexShrink:0,borderRadius:1.25,overflow:'hidden',width:56,height:56,bgcolor:'action.hover'}}>
    <Box component="img" src={`/api/file/${photo.id}/thumb`} alt="" loading="lazy" sx={{display:'block',width:'100%',height:'100%',objectFit:'cover'}}/>
  </Box>;
}

export function FinishedVisit({data,close,session,photos,report,openRecord,editRecord,refresh}:{refresh:()=>Promise<unknown>;session:Session;photos:Photo[];data:Overview;close:()=>void;report?:ReportItem;openRecord:()=>void;editRecord:()=>void}){
  const visit=visitSummary(session,photos);
  const notes=serviceNotes(session);
  // What this visit set the next due point for (round 4 frame C4): the jobs whose last service is this one.
  const needs=useNeeds(session.vehicleId);
  const next=(needs.data?.items??[]).filter(item=>item.lastPerformed?.sessionId===session.id&&item.category!=='condition'&&(item.due.miles!==null||item.due.date!==null))
    .sort((a,b)=>(a.due.miles??Infinity)-(b.due.miles??Infinity));
  return <Stack gap={2.5} sx={{maxWidth:760,mx:'auto',width:'100%'}}>
    <VisitPdf report={report} session={session} refresh={refresh}/>
    <Button variant="outlined" onClick={editRecord} sx={{alignSelf:'start'}}>Edit service record</Button>
    <UsedStock session={session}/>
    <DashboardPhotos data={data} session={session}/>
    <PhotoGallery row={session} existing={photos} ready={async()=>true} refresh={refresh}/>
    {(visit.notApplicable>0||findingOrder.some(tone=>visit.counts[tone]>0))&&<Box component="ul" aria-label="Inspection results"
      sx={{display:'flex',flexWrap:'wrap',gap:.75,m:0,p:0,listStyle:'none'}}>
      {findingOrder.filter(tone=>visit.counts[tone]>0).map(tone=><Box component="li" key={tone}
        sx={theme=>({px:1,py:.6,borderRadius:1.25,fontSize:14,fontWeight:650,
          color:findingColor[tone],bgcolor:'action.hover',...(tone!=='gray'?soft(tone==='green'?'primarySoft':tone==='yellow'?'warnSoft':'errorSoft')(theme):{})})}>
        {visit.counts[tone]} {conditions[tone].label}
      </Box>)}
      {visit.notApplicable>0&&<Typography component="li" variant="body2" color="text.secondary" sx={{px:1,py:.6}}>{visit.notApplicable} Not applicable</Typography>}
    </Box>}
    {visit.findings.length>0&&<Box component="section" aria-label="Findings">
      <Typography component="h2" sx={{...heading,mb:.75}}>Findings</Typography>
      {visit.findings.map((finding,i)=><Stack direction="row" key={i} gap={1.25} sx={{...rule,py:1.25}}>
        {finding.photos[0]&&<VisitPhoto photo={finding.photos[0]} label={`Photo 1, ${finding.title}`}/>}
        <Stack gap={.75} flex={1} minWidth={0}>
          <Stack direction="row" flexWrap="wrap" alignItems="start" justifyContent="space-between" gap={.75}>
            <Typography fontWeight={650}>{finding.title}</Typography>
            <FindingChip status={finding.tone}/>
          </Stack>
          {finding.note&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{finding.note}</Typography>}
          {!finding.note&&finding.readings.length>0&&<Typography variant="body2" color="text.secondary">{finding.readings.join(', ')}</Typography>}
          {finding.next&&<Typography variant="body2" fontWeight={650} sx={{whiteSpace:'pre-wrap'}}>{finding.next}</Typography>}
          {finding.photos.length>1&&<Stack direction="row" flexWrap="wrap" gap={.75}>
            {finding.photos.slice(1).map((photo,j)=><VisitPhoto key={photo.id} photo={photo} label={`Photo ${j+2}, ${finding.title}`}/>)}
          </Stack>}
        </Stack>
      </Stack>)}
    </Box>}
    {visit.corners.length>0&&<Box component="section" aria-label="Tires and brakes">
      <Typography component="h2" sx={{...heading,mb:.75}}>Tires and brakes</Typography>
      {visit.corners.some(corner=>corner.tread&&corner.tread!=='Not measured')&&
        <Typography variant="body2" color="text.secondary" sx={{mb:1}}>Tread is listed inner, center, outer.</Typography>}
      <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1}}>
        {visit.corners.map(corner=><Stack key={corner.position} gap={.5}
          sx={{p:1.25,borderRadius:1.5,borderLeft:3,borderColor:findingColor[corner.tone],bgcolor:'background.paper'}}>
          <Typography component="h3" fontWeight={700}>{corner.position}</Typography>
          <Typography variant="body2" color={findingColor[corner.tone]} fontWeight={650}>
            {conditions[corner.status].label}
          </Typography>
          {[['Tread',corner.tread],['Pressure',corner.pressure],['Pad lining',corner.pad]].map(([label,value])=>value&&
            <Stack key={label} component="div" direction="row" justifyContent="space-between" flexWrap="wrap" columnGap={.5}>
              <Typography variant="body2" color="text.secondary">{label}</Typography>
              <Typography variant="body2" fontWeight={650}>{value}</Typography>
            </Stack>)}
          {corner.padTone==='red'&&<Typography variant="body2" color="error.main">Replace brake pads</Typography>}
          {corner.padTone==='yellow'&&<Typography variant="body2" color="warning.main">Plan to replace pads</Typography>}
          {corner.extra.map(({label,value,tone},i)=><Typography key={i} color={findingColor[tone]} variant="body2">{label}, {value}</Typography>)}
        </Stack>)}
      </Box>
    </Box>}
    {visit.checks.length>0&&<Box component="details">
      <Typography component="summary" sx={{...heading,minHeight:48,py:1.25,cursor:'pointer'}}>Inspection details</Typography>
      {visit.checks.map(({title,detail,status},i)=><Box key={i} sx={{...rule,py:1}}>
        <Typography fontWeight={650}>{title}</Typography>
        {status&&<Typography variant="body2" color={status==='na'?'text.secondary':findingColor[status]}>
          {conditions[status].label}
        </Typography>}
        {detail&&<Typography variant="body2" color="text.secondary">{detail}</Typography>}
      </Box>)}
    </Box>}
    {visit.done.length>0&&<Box component="section" aria-label="Done">
      <Typography component="h2" sx={{...heading,mb:.75}}>Done</Typography>
      {visit.done.map(({id,title,details})=><Stack key={id} direction="row" alignItems="start" gap={1.25} sx={{...rule,py:1.1}}>
        <CheckCircleOutline aria-hidden sx={{color:'success.main',fontSize:21,mt:.15}}/>
        <Box><Typography fontWeight={650}>{title}</Typography>
          {details.map((text,i)=><Typography key={i} variant="body2" color="text.secondary">{text}</Typography>)}
        </Box>
      </Stack>)}
    </Box>}
    {visit.deferred.length>0&&<Box component="section" aria-label="Still due">
      <Typography component="h2" sx={{...heading,mb:.75}}>Still due</Typography>
      {visit.deferred.map(({id,title,detail,status})=><Box key={id} sx={{...rule,py:1.1}}>
        <Typography fontWeight={650}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">{status}</Typography>
        {detail&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{detail}</Typography>}
      </Box>)}
    </Box>}
    {visit.other.length>0&&<Box>
      <Typography component="h2" sx={{...heading,mb:.75}}>Other observations</Typography>
      {visit.other.map(({title,note,next},i)=><Box key={i} sx={{...rule,py:1}}>
        <Typography fontWeight={650}>{title}</Typography>
        {note&&<Typography variant="body2" sx={{whiteSpace:'pre-wrap'}}>{note}</Typography>}
        {next&&<Typography variant="body2" fontWeight={650} sx={{whiteSpace:'pre-wrap'}}>{next}</Typography>}
      </Box>)}
    </Box>}
    {notes.length>0&&<Box>
      <Typography component="h2" sx={heading}>Notes</Typography>
      <Typography sx={{whiteSpace:'pre-wrap'}}>{notes.join('\n')}</Typography>
    </Box>}
    {next.length>0&&<Box component="section" aria-label="Next due">
      <Typography component="h2" sx={{...heading,mb:.75}}>Next due</Typography>
      {next.map(item=><Stack key={item.requirementKey} direction="row" alignItems="baseline" gap={2} sx={{...rule,py:1.1}}>
        <Typography fontWeight={650} sx={{flex:1,minWidth:0}}>{item.title}</Typography>
        <Typography color="text.secondary" sx={{textAlign:'right'}}>{item.due.miles!==null?`at ${miles(item.due.miles)}`:item.due.date?`by ${shortDate(item.due.date)}`:shortReason(item)}</Typography>
      </Stack>)}
    </Box>}
    <Button onClick={openRecord} sx={{alignSelf:'start'}}>View service record</Button>
    <RemoveVisit session={session} close={close}/>
  </Stack>;
}
