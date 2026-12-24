'use client';
// Usage (owner, 2026-12-24: "give it its own page"): the screens and steps with the most signs of trouble first, each with a
// picture of where the taps landed, the replays, and recording on or off for this device.
import {useMemo,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {ChevronRight,ErrorOutline,PlayArrow,TouchAppOutlined} from '@mui/icons-material';
import {Box,Button,ButtonBase,Stack,Typography} from '@mui/material';
import {localDate,profiles,vehicleId} from '../domain/model';
import {missText,opening,spotFacts,usageSpots,type Replay,type UsageEvent,type UsageSpot} from '../domain/usage';
import {request} from './api';
import {Empty,Message,Segmented} from './common';
import {Group,rowLine,SectionHead} from './group';
import {Loading} from './loading';
import {withTransition} from './motion';
import {shortDate} from './needs';
import {Player,Still,type Row} from './replays';
import {Sheet,SheetActions} from './sheet';
import {clock} from './step-clip';
import {setUsage,usageOn} from './usage';

const carOf=(id?:string)=>{const car=vehicleId.safeParse(id).data;return car&&profiles[car].short;};
const joined=(parts:unknown[])=>parts.filter(Boolean).join(', ');
const nameOf=({opening:row}:Row)=>row?joined([carOf(row.car),row.title]):'App opened';
function detailOf({from,to,opening:row}:Row){
  const start=new Date(from),missed=row?.moments.filter(item=>item.trouble&&item.label.startsWith('Tap ')).length??0;
  return joined([`${shortDate(localDate(start))} at ${start.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}`,clock((Date.parse(to)-Date.parse(from))/1000),row?.detail.toLowerCase(),missed&&`${missed} missed ${missed===1?'tap':'taps'}`]);
}
const missedAt=(spot:UsageSpot)=>spot.misses.reduce((sum,row)=>sum+row.count,0);
const spotDetail=(spot:UsageSpot)=>joined([carOf(spot.car),spot.of&&`step ${spot.step} of ${spot.of}`,`${spot.taps+missedAt(spot)} ${spot.taps+missedAt(spot)===1?'tap':'taps'}`,missedAt(spot)&&`${missedAt(spot)} missed`]);
const SHOWN=6;
type View={spot:UsageSpot}|{replay:Row;from?:number};

export function UsagePage(){
  const [on,setOn]=useState(usageOn);
  const [view,setView]=useState<View|null>(null);
  const {data,error,isPending}=useQuery({queryKey:['usage'],queryFn:()=>request<{events:UsageEvent[];replays:Replay[]}>('usage'),refetchOnMount:'always'});
  const [spots,replays]=useMemo(()=>{
    const events=data?.events??[],runs=Map.groupBy(events,event=>event.run);
    return [usageSpots(events).filter(spot=>spot.points.length||spot.signs).sort((a,b)=>b.signs-a.signs||b.points.length-a.points.length),
      (data?.replays??[]).filter(row=>Date.parse(row.to)-Date.parse(row.from)>3000).map((row):Row=>({...row,opening:opening(runs.get(row.run)??[])})).sort((a,b)=>b.from.localeCompare(a.from))];
  },[data]);
  /** The latest replay that shows this step, from the moment it was opened. */
  const replayOf=(spot:UsageSpot)=>{
    for(const {run,at} of [...spot.runs].reverse()){const replay=replays.find(row=>row.run===run);if(replay)return {replay,from:at};}
  };
  const seen=view&&'spot' in view?replayOf(view.spot):undefined;
  if(isPending)return <Loading shape="list" label="Loading"/>;
  return <Box>
    <Message error={error}/>
    {!spots.length&&!replays.length&&!error&&<Empty icon={<TouchAppOutlined/>} title="Nothing recorded yet"/>}
    <Rows first title="Screens and steps" rows={spots.map(spot=>({key:spot.key,name:spot.label,detail:spotDetail(spot),trouble:spot.signs>0,open:()=>setView({spot})}))}/>
    <Rows first={!spots.length} title="Replays" rows={replays.map(replay=>({key:replay.run,name:nameOf(replay),detail:detailOf(replay),trouble:false,open:()=>setView({replay})}))}/>
    <SectionHead>Recording</SectionHead>
    <Segmented label="Recording" value={on?'on':'off'} options={[{value:'on',label:'On'},{value:'off',label:'Off'}]} set={value=>{if(value){setUsage(value==='on');setOn(value==='on');}}}/>
    <Typography sx={{fontSize:14,color:'text.secondary',mt:1,px:.5}}>Screens, taps, typing and videos are saved on this server.</Typography>
    <Sheet name="usage" open={!!view} close={()=>setView(null)} title={view?'spot' in view?view.spot.label:nameOf(view.replay):undefined}>
      {view&&('spot' in view?<Stack gap={1.5}>
        <Typography color="text.secondary">{spotDetail(view.spot)}</Typography>
        {spotFacts(view.spot).map(fact=><Typography key={fact}>{fact}</Typography>)}
        <TapMaps points={view.spot.points} recorded={new Map(replays.map(row=>[row.run,Date.parse(row.to)]))}/>
        {seen&&<SheetActions><Button variant="contained" startIcon={<PlayArrow/>} onClick={()=>withTransition(()=>setView(seen),'swap')}>Watch replay</Button></SheetActions>}
      </Stack>:<Player key={view.replay.run} row={view.replay} from={view.from}/>)}
    </Sheet>
  </Box>;
}
function Rows({title,rows,first}:{title:string;first?:boolean;rows:{key:string;name:string;detail:string;trouble:boolean;open:()=>void}[]}){
  const [all,setAll]=useState(false);
  if(!rows.length)return null;
  return <Group title={title} first={first}>
    {rows.slice(0,all?undefined:SHOWN).map(row=><ButtonBase key={row.key} onClick={row.open} sx={{width:'100%',minHeight:64,px:2,py:1,gap:1,justifyContent:'flex-start',textAlign:'left',...rowLine()}}>
      <Box sx={{flex:1,minWidth:0}}><Typography sx={{fontWeight:600,lineHeight:1.3}}>{row.name}</Typography>
        <Typography sx={{fontSize:14,color:'text.secondary'}}>{row.detail}</Typography></Box>
      {row.trouble&&<ErrorOutline titleAccess="Signs of trouble" fontSize="small" sx={{color:'error.main'}}/>}
      <ChevronRight sx={{color:'text.secondary',mr:-.75}}/>
    </ButtonBase>)}
    {!all&&rows.length>SHOWN&&<Button onClick={()=>withTransition(()=>setAll(true),'swap')} sx={{px:2,minHeight:48}}>{rows.length-SHOWN} more</Button>}
  </Group>;
}

/** Where the taps landed: on the screen itself, and once more for a pop-up that was open over it. */
function TapMaps({points,recorded}:{points:UsageEvent[];/** Each replay's end. */recorded:Map<string,number>}){
  // A phone and a desktop window are different screens: the one used most is drawn.
  const [,used]=[...Map.groupBy(points,point=>Number(point.data.vw))].sort((a,b)=>b[1].length-a[1].length)[0]??[0,[]];
  const layers=[...Map.groupBy(used,point=>String(point.data.sheet??''))].sort(([a],[b])=>Number(!!a)-Number(!!b));
  if(!layers.length)return null;
  return <Stack gap={2}>
    {layers.map(([sheet,taps])=><Box key={sheet}>{sheet&&<Typography sx={{fontWeight:600,mb:1}}>With a pop-up open</Typography>}<TapMap taps={taps} recorded={recorded}/></Box>)}
    <Stack direction="row" gap={2.5} justifyContent="center">{([['primary.main','Worked'],['error.main','Did nothing']] as const).map(([color,text])=><Stack key={text} direction="row" alignItems="center" gap={.75}>
      <Box sx={{width:12,height:12,borderRadius:'50%',bgcolor:color,opacity:.75}}/><Typography sx={{fontSize:14}}>{text}</Typography></Stack>)}</Stack>
  </Stack>;
}
const TALL=460;
/** Over the screen as it was at one of the taps; without a replay, over the outlines of the buttons. */
function TapMap({taps,recorded}:{taps:UsageEvent[];recorded:Map<string,number>}){
  const of=(tap:UsageEvent,name:string)=>Number(tap.data[name]);
  const shown=taps.findLast(tap=>Date.parse(tap.at)<=(recorded.get(tap.run)??0)),base=shown??taps[0],width=of(base,'vw'),height=of(base,'vh'),scale=Math.min(TALL/height,310/width);
  // The page may have been scrolled elsewhere for another tap; the bars stay where they are.
  const down=(tap:UsageEvent)=>tap.data.pin?0:of(tap,'sy')-of(base,'sy');
  const boxes=new Map(taps.filter(tap=>tap.data.bw).map(tap=>[['bx','by','bw','bh'].map(name=>tap.data[name]).join(),tap]));
  const misses=taps.filter(tap=>tap.kind==='miss'&&missText(tap)),hits=taps.filter(tap=>tap.kind==='tap');
  const dot=(tap:UsageEvent,color:string)=><circle key={tap.run+tap.seq} cx={of(tap,'x')} cy={of(tap,'y')+down(tap)} r={width/32} fill={`var(--mui-palette-${color}-main)`} opacity={.6} stroke="#fff" strokeWidth={1.5}/>;
  return <Box sx={{position:'relative',width:width*scale,height:height*scale,mx:'auto',border:1,borderColor:'divider',borderRadius:'12px',overflow:'hidden',bgcolor:'background.default'}}>
    {shown&&<Still run={shown.run} at={Date.parse(shown.at)-50} scale={scale}/>}
    <Box component="svg" role="img" aria-label={`${hits.length} ${hits.length===1?'tap':'taps'} worked, ${misses.length} did nothing`} viewBox={`0 0 ${width} ${height}`} sx={{position:'absolute',inset:0,width:'100%',height:'100%'}}>
      {!shown&&[...boxes].map(([id,tap])=><g key={id}>
        <rect x={of(tap,'bx')} y={of(tap,'by')+down(tap)} width={of(tap,'bw')} height={of(tap,'bh')} rx={8} fill="var(--mui-palette-background-paper)" stroke="var(--mui-palette-divider)" strokeWidth={1.5}/>
        <text x={of(tap,'bx')+8} y={of(tap,'by')+down(tap)+17} style={{fontSize:13,fill:'var(--mui-palette-text-secondary)',fontFamily:'inherit'}}>{tap.label.slice(0,Math.max(2,Math.floor((of(tap,'bw')-8)/7.5)))}</text>
      </g>)}
      {hits.map(tap=>dot(tap,'primary'))}
      {misses.map(tap=>dot(tap,'error'))}
    </Box>
  </Box>;
}
