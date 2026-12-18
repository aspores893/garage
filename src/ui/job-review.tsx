'use client';
import {Box,Button,Checkbox,Dialog,DialogContent,DialogTitle,FormControlLabel,IconButton,Stack,TextField,Typography} from '@mui/material';
import {CheckBox,CheckBoxOutlineBlank,ChevronRight,Close} from '@mui/icons-material';
import type {Session,Work} from '../domain/model';
import {decideJob,decisionFor,decisionLabels,type JobDecision} from '../domain/job-decisions';
import {rotationComplete} from '../domain/rotation';
import {markableDone} from '../domain/walkthrough';
import {jobLabel,lowerFirst,modeOf} from './journey-steps';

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
  return <>
    {!atJobEnd&&ordered.map(({procedure:item})=>{
      const saved=session.status==='finished'?work.taskStates[item.id]:undefined;
      const choice=decisionFor(work,item.id)??(saved==='done'||saved==='skipped'||saved==='deferred'?saved:undefined);
      return <Box key={item.id}><Button color="inherit" fullWidth onClick={()=>select(item.id)}
        sx={{textAlign:'left',minHeight:54,borderBottom:1,borderColor:'divider',borderRadius:0,gap:1,px:0}}>
        <Box flex={1}><Typography fontWeight={650}>{jobLabel(item)}</Typography>
          {(work.jobNotes?.[item.id]||work.reasons[item.id])&&<Typography variant="body2" color="text.secondary" sx={{overflowWrap:'anywhere'}}>{work.jobNotes?.[item.id]||work.reasons[item.id]}</Typography>}
        </Box>
        <Typography color={choice?'text.secondary':'primary'}>{choice?decisionLabels[choice]:'Review'}</Typography>
        <ChevronRight fontSize="small"/>
      </Button>
      </Box>;
    })}
    <Dialog open={!!procedure} onClose={close} maxWidth={false} aria-labelledby="review-job-title"
      sx={{'& .MuiBackdrop-root':{bgcolor:'#0b101999'}}}
      slotProps={{paper:{sx:theme=>({m:0,width:'min(90%,390px)',maxHeight:'86dvh',borderRadius:'16px',fontFeatureSettings:'normal',
        boxShadow:'none',...theme.applyStyles('dark',{bgcolor:'#393b3d'})})}}}>
      {procedure&&<>
        <DialogTitle id="review-job-title" sx={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:1,fontSize:16,fontWeight:700,p:'10px 10px 0 22px'}}>
          Review {lowerFirst(jobLabel(procedure))}
          <IconButton aria-label="Close review" onClick={close}><Close/></IconButton>
        </DialogTitle>
        <DialogContent sx={{px:'22px',pb:'22px'}}>
          <Stack>
            {procedure.steps.filter(step=>step.guide).map(step=>{
              const key=procedure.id+'/'+step.id;
              return <FormControlLabel key={key} label={step.label} sx={{minHeight:48,m:0,py:1,gap:1.5,
                '& + .MuiFormControlLabel-root':{borderTop:1,borderColor:'divider'},'& .MuiFormControlLabel-label':{fontSize:15,lineHeight:1.35}}}
                control={<Checkbox icon={<CheckBoxOutlineBlank/>} checkedIcon={<CheckBox/>} sx={{p:0,minWidth:21,minHeight:21}} checked={!!checks[key]}
                onChange={event=>check(key,event.target.checked)}/>}/>;
            })}
            <TextField fullWidth size="small" multiline maxRows={4} placeholder="Note" sx={{mt:1.25,mb:1,'& .MuiOutlinedInput-root':{minHeight:42,bgcolor:'background.default',borderRadius:1}}}
              slotProps={{htmlInput:{maxLength:1000,'aria-label':'Job note'}}} value={work.jobNotes?.[procedure.id]??''}
              onChange={event=>{
                const value=event.target.value;
                edit(previous=>({...previous,jobNotes:{...previous.jobNotes,[procedure.id]:value}}));
              }}/>
            {!locked&&canComplete&&<Button variant="contained" sx={theme=>({mt:1,minHeight:48,borderRadius:'9px',color:'#fff',bgcolor:'#194c84',...theme.applyStyles('dark',{bgcolor:'#204f86'})})} onClick={()=>decide('done')}>Mark {lowerFirst(jobLabel(procedure))} complete</Button>}
            {next&&<Button onClick={next.go}>Go to {next.title}</Button>}
            {(!next||!canComplete)&&<Button variant={canComplete?'text':'contained'} sx={{minHeight:48}} onClick={()=>{close();resume(procedure.id);}}>{session.status==='finished'?'Edit steps':'Resume job'}</Button>}
            {!locked&&<Stack direction="row" justifyContent="space-between" sx={{borderTop:1,borderColor:'divider',mt:1,'& .MuiButton-root':{flex:1,fontSize:14,fontWeight:550,color:'text.secondary',px:0}}}>
              <Button color="inherit" onClick={()=>decide('skipped')}>Skip job</Button>
              <Button color="inherit" onClick={()=>decide('deferred')}>Defer</Button>
              <Button color="inherit" onClick={()=>decide('incomplete')}>Incomplete</Button>
            </Stack>}
          </Stack>
        </DialogContent>
      </>}
    </Dialog>
  </>;
}
