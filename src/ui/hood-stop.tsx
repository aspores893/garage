'use client';
// The under-the-hood stop (owner, 2026-12-14, round 4 frame A2): every hood check of the visit on one screen. One engine
// bay photo with numbered marks leads; each check is a row with the same number and three condition buttons, and its name
// opens how to check it, its photos and a note. Washer fluid is topped up at every visit, so its row is a tick. Each check
// keeps its own result; a row left unset is saved as not inspected, never as passed.
import {useRef,useState,type ReactNode} from 'react';
import {Box,ButtonBase,Collapse,Stack,TextField,Typography,Button} from '@mui/material';
import {Check} from '@mui/icons-material';
import {emptyResult,type Photo,type Result,type Session} from '../domain/model';
import type {Covered} from '../domain/run-order';
import {hoodBay,hoodChecks,washerCap} from '../content/hood-checks';
import type {JourneyRow} from './journey-steps';
import {BayPhoto,StepViews,viewRefs} from './photo-view';
import {PhotoPanel,usePhotoUploads} from './photos';
import {Caution} from './step-aids';
import {soft} from './theme';
import {Verdict,type Finding} from './wheel-corner';

type Line={label:string;detail?:string;views?:string[];stop?:string;from?:string[]};
const toFinding:Record<Result['status'],Finding|'unseen'>={green:'clear',yellow:'monitor',red:'stop',gray:'unseen',na:'unseen'};
const toStatus:Record<Finding|'unseen',Result['status']>={clear:'green',monitor:'yellow',stop:'red',unseen:'gray'};
const washerLine=(line:Line)=>!!line.from?.includes('washer-fluid')||/washer/i.test(line.label);

type Props={session:Session;current:JourneyRow;photos:Photo[];readOnly:boolean;editing?:boolean;
  update:(item:Covered,patch:Partial<Result>)=>void;flush:()=>Promise<boolean>;refresh:()=>Promise<unknown>;actionBar?:()=>ReactNode};

export function HoodStop({session,current,photos,readOnly,editing,update,flush,refresh,actionBar}:Props){
  const car=session.vehicleId,bay=hoodBay[car];
  const [open,setOpen]=useState<string|null>(null);
  const [showPhotos,setShowPhotos]=useState(false);
  const photoPanel=useRef<HTMLDivElement>(null);
  const uploads=usePhotoUploads({row:session,ready:flush,refresh});
  const items:Covered[]=current.finishes?.length?current.finishes:[{procedure:current.procedure,step:current.step,key:current.key}];
  const lines=(current.step.guide?.checklist??[]).filter((line):line is Line=>typeof line!=='string');
  const keyOf=(index:number)=>current.lineKeys?.[index]??current.key;
  const linesOf=(key:string)=>lines.filter((line,index)=>keyOf(index)===key&&!washerLine(line));
  const washer=lines.filter(washerLine);
  const result=(item:Covered)=>session.work.results[item.key]??emptyResult();
  // Washer fluid sits after the check whose step tops it up (the brake fluid), as in the research.
  const washerAfter=lines.findIndex(washerLine);
  const washerKey=washerAfter>=0?keyOf(washerAfter):undefined;
  const order=items.flatMap(item=>item.key===washerKey?[item,'washer' as const]:[item]);
  if(washerAfter>=0&&!order.includes('washer'))order.push('washer');
  const numberOf=(entry:Covered|'washer')=>order.indexOf(entry)+1;
  const rows=items.map(item=>({item,number:numberOf(item),...hoodChecks[car][`${item.procedure.id}:${item.step.id}`]??{title:item.step.label,sub:''}}));
  const washerNumber=numberOf('washer');
  // The tick is saved on the check whose step tops up the washer fluid (the brake fluid check).
  const washerItem=items.find(item=>item.key===washerKey)??items[0];
  const washed=!!result(washerItem).toppedUp?.includes('washer');
  // Each mark shows the number of the first row it belongs to.
  const numbers:Record<string,number>={};
  for(const row of rows)if(row.mark&&numbers[row.mark]===undefined)numbers[row.mark]=row.number;
  const openRow=rows.find(row=>row.item.key===open);
  // The hot-coolant warning leads the screen whenever a coolant cap may be opened.
  const caution=items.map(item=>item.step.guide?.stop).find(text=>text&&/coolant cap/i.test(text));
  const unset=rows.filter(row=>toFinding[result(row.item).status]==='unseen');
  // The photo panel shows the row that's open, else the first check.
  const target=openRow?.item??items[0];
  const location={task:target.procedure.id,step:target.step.id,position:current.position};
  const targetPhotos=photos.filter(photo=>photo.kind==='photo'&&photo.task===location.task&&photo.step===location.step).length;
  const openPhotos=()=>{setShowPhotos(true);requestAnimationFrame(()=>photoPanel.current?.scrollIntoView({behavior:'smooth',block:'center'}));};
  const badge=(number:number,done:boolean)=><Box aria-hidden sx={theme=>({width:32,height:32,flex:'none',borderRadius:'50%',display:'grid',placeItems:'center',
    fontSize:15,fontWeight:800,border:2,borderColor:done?'primary.main':'text.secondary',color:done?'primary.contrastText':'text.secondary',
    ...done&&{bgcolor:'primary.main'},...!done&&soft('fieldLine','borderColor')(theme)})}>{number}</Box>;
  const details=(own:Line[],fallback:string)=><>
    {own.length?own.filter(line=>line.detail).map(line=><Typography key={line.label} sx={{fontSize:16,lineHeight:1.5}}>{line.detail}</Typography>)
      :<Typography sx={{fontSize:16,lineHeight:1.5}}>{fallback}</Typography>}
    {(()=>{
      const list=[...new Set(own.flatMap(line=>line.views??[]))].map(view=>{const [id,mark]=view.split('#');return {id,...mark&&{mark}};}).filter(view=>view.id!==bay);
      return list.length>0&&<StepViews list={list} refs={viewRefs(list)}/>;
    })()}
  </>;
  const expander=(key:string,title:string,sub:string,number:number,done:boolean)=>{
    const expanded=open===key;
    return <ButtonBase aria-expanded={expanded} onClick={()=>setOpen(expanded?null:key)}
      sx={{flex:1,minWidth:0,minHeight:48,justifyContent:'flex-start',textAlign:'left',gap:1.25,borderRadius:1}}>
      {badge(number,done)}
      <Box minWidth={0}>
        <Typography sx={{fontSize:16.5,fontWeight:650,lineHeight:1.25}}>{title}</Typography>
        {sub&&<Typography sx={{fontSize:13.5,color:'text.secondary',lineHeight:1.3}}>{sub}</Typography>}
      </Box>
    </ButtonBase>;
  };
  const checkRow=(row:typeof rows[number])=>{
    const value=result(row.item),own=linesOf(row.item.key),verdict=toFinding[value.status];
    const stop=own.map(line=>line.stop).find(Boolean)??(row.item.step.guide?.stop!==caution?row.item.step.guide?.stop:undefined);
    return <Box component="li" key={row.item.key} sx={{borderBottom:1,borderColor:'divider',py:1}}>
      <Stack direction="row" alignItems="center" gap={1}>
        {expander(row.item.key,row.title,row.sub,row.number,verdict!=='unseen')}
        <Verdict part={row.title} readOnly={readOnly} value={verdict} set={next=>update(row.item,{status:toStatus[next]})}/>
      </Stack>
      {value.status==='red'&&stop&&<Box mt={1}><Caution text={stop}/></Box>}
      <Collapse in={open===row.item.key} unmountOnExit>
        <Stack gap={1.25} sx={{pt:1,pb:.5}}>
          {details(own,row.item.step.instruction)}
          <TextField label="Note" value={value.notes} disabled={readOnly} onChange={event=>update(row.item,{notes:event.target.value})}
            multiline minRows={1} slotProps={{htmlInput:{maxLength:5000}}}/>
        </Stack>
      </Collapse>
    </Box>;
  };
  const washerRow=<Box component="li" key="washer" sx={{borderBottom:1,borderColor:'divider',py:1}}>
    <Stack direction="row" alignItems="center" gap={1}>
      {expander('washer','Washer fluid',washerCap[car],washerNumber,washed)}
      <ButtonBase aria-pressed={washed} disabled={readOnly} onClick={()=>update(washerItem,{toppedUp:washed?undefined:['washer']})}
        sx={theme=>({flex:'none',height:44,px:1.5,gap:.5,borderRadius:'10px',border:1,fontSize:15,fontWeight:650,color:'text.secondary',bgcolor:'background.paper',
          ...soft('fieldLine','borderColor')(theme),...washed&&{borderColor:'primary.main',color:'primary.main',...soft('primarySoft')(theme)}})}>
        {washed&&<Check fontSize="small"/>}Topped up
      </ButtonBase>
    </Stack>
    <Collapse in={open==='washer'} unmountOnExit>
      <Stack gap={1.25} sx={{pt:1,pb:.5}}>{details(washer,'')}</Stack>
    </Collapse>
  </Box>;
  return <Stack sx={{maxWidth:640,mx:'auto',width:'100%'}}>
    <Typography component="h1" sx={{fontSize:26,fontWeight:750,letterSpacing:'-.02em',lineHeight:1.15,mb:1.25}}>Under the hood</Typography>
    {Object.keys(numbers).length>0&&<BayPhoto id={bay} numbers={numbers} active={openRow?.mark}
      choose={mark=>{const row=rows.find(item=>item.mark===mark);if(row)setOpen(open===row.item.key?null:row.item.key);}}/>}
    {caution&&<Box mt={1.25}><Caution text={caution}/></Box>}
    <Box component="ul" sx={{listStyle:'none',m:0,p:0,mt:.5}}>
      {order.map(entry=>entry==='washer'?washerRow:checkRow(rows.find(row=>row.item===entry)!))}
    </Box>
    {!readOnly&&unset.length>0&&<Button onClick={()=>unset.forEach(row=>update(row.item,{status:'green'}))}
      sx={{alignSelf:'start',mt:1,px:0,minHeight:48,fontSize:16,fontWeight:700}}>Mark the rest Acceptable</Button>}
    {(open||targetPhotos>0)&&<Button aria-expanded={showPhotos} onClick={()=>showPhotos?setShowPhotos(false):openPhotos()} sx={{alignSelf:'start'}}>
      Photos{targetPhotos>0?' ('+targetPhotos+')':''}
    </Button>}
    <Box ref={photoPanel} sx={{mt:1.25}}>{showPhotos&&<PhotoPanel key={target.key} row={session} existing={photos} readOnly={readOnly||editing} ready={flush} refresh={refresh}
      location={location} uploads={uploads}/>}</Box>
    {actionBar?.()}
  </Stack>;
}
