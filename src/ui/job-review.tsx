'use client';
import {jobLabel,lowerFirst} from '../domain/job-names';
import {useState} from 'react';
import { Held } from './motion';
import {Box,Button,Checkbox,Dialog,DialogContent,DialogTitle,FormControlLabel,IconButton,Stack,TextField,Typography} from '@mui/material';
import {ChevronRight,Close} from '@mui/icons-material';
import type {Session,Work} from '../domain/model';
import {decideJob,decisionFor,decisionLabels,keepRestDue,undoRestDue,unfinishedJobs,type JobDecision} from '../domain/job-decisions';
import {rotationComplete} from '../domain/rotation';
import {markableDone} from '../domain/walkthrough';
import {modeOf} from './journey-steps';
import {cardSx,JobThumb,rowLine,SectionHead} from './group';
import {TickIcon} from './tick';

type Props={
  atJobEnd:boolean;finishReview:()=>void;
  next?:{title:string;go:()=>void};
  checks:Record<string,boolean>;check:(key:string,value:boolean)=>void;
  session:Session;selected:string|null;select:(id:string|null)=>void;
  edit:(update:(work:Work)=>Work)=>void;resume:(id:string)=>void;
};

export function JobReview({session,checks,check,selected,select,edit,resume,next,atJobEnd,finishReview}:Props){
  const {tasks,work}=session;
  const ordered=tasks.slice().sort((a,b)=>Number(!!decisionFor(work,a.procedure.id))-Number(!!decisionFor(work,b.procedure.id)));
  const procedure=tasks.find(task=>task.procedure.id===selected)?.procedure;
  const locked=session.status==='finished'&&procedure?.id==='rotate';
  const close=()=>select(null);
  const decide=(choice:JobDecision)=>{
    if(!procedure)return;
    edit(previous=>decideJob(session,previous,procedure.id,choice,choice==='skipped'?previous.reasons[procedure.id]:''));
    if(next)next.go();else {close();if(atJobEnd)finishReview();}
  };
  // Only offer a shortcut where the server can file the job without inventing observations.
  const canComplete=procedure&&(procedure.id==='rotate'&&modeOf(session,'rotate')==='guided'
    ?work.rotation&&rotationComplete(work.rotation):work.taskStates[procedure.id]==='done'||
    procedure.id!=='rotate'&&(modeOf(session,procedure.id)!=='guided'||markableDone(procedure)&&procedure.action!=='inspect'));
  // One tap for the jobs left undone, with Undo in its place (owner, 2026-12-22).
  const rest=unfinishedJobs(session);
  const [kept,setKept]=useState<{ids:string[];before:Work}|null>(null);
  const restAction=kept?<Button onClick={()=>{edit(previous=>undoRestDue(previous,kept.before,kept.ids));setKept(null);}}>Undo</Button>
    :rest.length>1?<Button onClick={()=>{setKept({ids:rest,before:work});edit(previous=>keepRestDue(session,previous));}}>Keep the rest due</Button>:undefined;
  const open=ordered.filter(({procedure:item})=>!decisionFor(work,item.id)).length;
  return <>
    {!atJobEnd&&session.status==='draft'&&<SectionHead first action={restAction}>{open?`${open} to review`:'All jobs reviewed'}</SectionHead>}
    {!atJobEnd&&<Box sx={cardSx}>{ordered.map(({procedure:item})=>{
      const saved=session.status==='finished'?work.taskStates[item.id]:undefined;
      const choice=decisionFor(work,item.id)??(saved==='done'||saved==='skipped'||saved==='deferred'?saved:undefined);
      return <Box key={item.id} sx={rowLine(104)}><Button color="inherit" fullWidth onClick={()=>select(item.id)} aria-label={`${jobLabel(item)}, ${choice?decisionLabels[choice]:'Review'}`}
        sx={{textAlign:'left',minHeight:60,borderRadius:0,gap:1.5,px:2,py:1}}>
        <TickIcon state={choice==='done'?'on':'off'} sx={{fontSize:28,color:choice==='done'?'primary.main':'text.secondary'}}/>
        <JobThumb vehicle={session.vehicleId} task={item.id} size={36}/>
        <Box flex={1} minWidth={0}><Typography fontWeight={600} lineHeight={1.3}>{jobLabel(item)}</Typography>
          {(work.jobNotes?.[item.id]||work.reasons[item.id])&&<Typography variant="body2" color="text.secondary" sx={{overflowWrap:'anywhere'}}>{work.jobNotes?.[item.id]||work.reasons[item.id]}</Typography>}
        </Box>
        {choice&&<Typography sx={{fontSize:14,fontWeight:600,color:choice==='done'?'text.secondary':'warning.main'}}>{decisionLabels[choice]}</Typography>}
        <ChevronRight sx={{color:'text.secondary',mr:-.75}}/>
      </Button>
      </Box>;
    })}</Box>}
    <Dialog open={!!procedure} onClose={close} maxWidth={false} aria-labelledby="review-job-title"
      sx={{'& .MuiBackdrop-root':{bgcolor:'#0b101999'}}}
      slotProps={{paper:{sx:theme=>({m:0,width:'min(90%,390px)',maxHeight:'86dvh',borderRadius:'16px',fontFeatureSettings:'normal',
        boxShadow:'none',...theme.applyStyles('dark',{bgcolor:'#393b3d'})})}}}>
      <Held open={!!procedure}>{procedure&&<>
        <DialogTitle id="review-job-title" sx={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:1,fontSize:16,fontWeight:700,p:'10px 10px 0 22px'}}>
          Review {lowerFirst(jobLabel(procedure))}
          <IconButton aria-label="Close review" onClick={close}><Close/></IconButton>
        </DialogTitle>
        <DialogContent sx={{px:'22px',pb:'22px'}}>
          <Stack>
            {procedure.steps.filter(step=>step.guide).map(step=>{
              const key=procedure.id+'/'+step.id;
              return <FormControlLabel key={key} label={step.label} sx={{minHeight:44,m:0,py:.75,gap:1.5,
                '& + .MuiFormControlLabel-root':{borderTop:1,borderColor:'divider'},'& .MuiFormControlLabel-label':{fontSize:15,lineHeight:1.35}}}
                control={<Checkbox sx={{p:0,minWidth:28,minHeight:28}} checked={!!checks[key]}
                onChange={event=>check(key,event.target.checked)}/>}/>;
            })}
            <TextField fullWidth size="small" multiline maxRows={4} placeholder="Note" sx={{mt:1.25,mb:1,'& .MuiOutlinedInput-root':{minHeight:42,borderRadius:'11px'}}}
              slotProps={{htmlInput:{maxLength:1000,'aria-label':'Job note'}}} value={work.jobNotes?.[procedure.id]??''}
              onChange={event=>{
                const value=event.target.value;
                edit(previous=>({...previous,jobNotes:{...previous.jobNotes,[procedure.id]:value}}));
              }}/>
            {!locked&&canComplete&&<Button variant="contained" sx={theme=>({mt:1,minHeight:48,lineHeight:1.3,borderRadius:'14px',color:'#fff',bgcolor:'primary.main',...theme.applyStyles('dark',{bgcolor:'#204f86'})})} onClick={()=>decide('done')}>Mark {lowerFirst(jobLabel(procedure))} complete</Button>}
            {next&&<Button onClick={next.go}>Go to {next.title}</Button>}
            {(!next||!canComplete)&&<Button variant={canComplete?'text':'contained'} sx={{minHeight:48}} onClick={()=>{close();resume(procedure.id);}}>{session.status==='finished'?'Edit steps':'Resume job'}</Button>}
            {!locked&&<Stack direction="row" justifyContent="space-between" sx={{borderTop:1,borderColor:'divider',mt:1,'& .MuiButton-root':{flex:1,fontSize:14,fontWeight:550,color:'text.secondary',px:0}}}>
              <Button color="inherit" onClick={()=>decide('skipped')}>Skip job</Button>
              <Button color="inherit" onClick={()=>decide('deferred')}>Defer</Button>
              <Button color="inherit" onClick={()=>decide('incomplete')}>Incomplete</Button>
            </Stack>}
          </Stack>
        </DialogContent>
      </>}</Held>
    </Dialog>
  </>;
}
