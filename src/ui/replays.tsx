'use client';
// The replay of one opening of the app, with its steps, missed taps and messages to jump to (owner, 2026-12-24: "replays
// like mouseflow").
import 'rrweb/dist/style.css';
import {useEffect,useRef,useState} from 'react';
import type {Replayer} from 'rrweb';
import {useQuery} from '@tanstack/react-query';
import {ErrorOutline,Pause,PlayArrow} from '@mui/icons-material';
import {Box,ButtonBase,IconButton,Slider,Stack,Typography} from '@mui/material';
import type {Opening,Replay} from '../domain/usage';
import {request} from './api';
import {Message,Segmented} from './common';
import {Loading} from './loading';
import type {ReplayEvent} from './replay';
import {clock} from './step-clip';

export type Row=Replay&{opening:Opening|null};

const recordingOf=(run:string)=>({queryKey:['replay',run],queryFn:()=>request<ReplayEvent[]>('usage/replay/'+run),staleTime:Infinity,gcTime:60_000});
// The app's own fades would freeze halfway whenever the replay stands still.
const quiet={skipInactive:true,inactivePeriodThreshold:5000,mouseTail:false,showWarning:false,insertStyleRules:['*{scroll-behavior:auto!important;animation:none!important}']};

/** The screen as it was at one moment, filling its box. */
export function Still({run,at,scale}:{run:string;at:number;scale:number}){
  const {data}=useQuery(recordingOf(run)),screen=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=screen.current;
    if(!data||!root)return;
    let made:Replayer|undefined,gone=false;
    void import('rrweb').then(({Replayer})=>{
      if(gone)return;
      made=new Replayer(data,{...quiet,root});
      made.pause(Math.max(0,at-made.getMetaData().startTime));
    }).catch(()=>{});
    return ()=>{gone=true;made?.destroy();};
  },[data,at]);
  return <Box className="rr-block" ref={screen} sx={{position:'absolute',inset:0,transform:`scale(${scale})`,transformOrigin:'0 0','& iframe':{border:0,pointerEvents:'none'},'& .replayer-mouse':{display:'none'}}}/>;
}
/** Plays an opening of the app back, from a moment in it when one is given. */
export function Player({row,from}:{row:Row;from?:number}){
  const {data,error}=useQuery(recordingOf(row.run));
  const stage=useRef<HTMLDivElement>(null),screen=useRef<HTMLDivElement>(null),player=useRef<Replayer|null>(null);
  const [size,setSize]=useState({width:390,height:844}),[room,setRoom]=useState(320);
  const [length,setLength]=useState(0),[start,setStart]=useState(0),[time,setTime]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState<'1'|'2'|'4'>('1');
  const [broken,setBroken]=useState<unknown>(null);
  useEffect(()=>{
    const root=screen.current;
    if(!data||!root)return;
    let gone=false;
    void import('rrweb').then(({Replayer})=>{
      if(gone)return;
      const made=new Replayer(data,{...quiet,root});
      player.current=made;
      made.on('resize',value=>setSize(value as {width:number;height:number}));
      made.on('finish',()=>setPlaying(false));
      const {totalTime,startTime}=made.getMetaData();
      setLength(totalTime);setStart(startTime);
      const begin=from===undefined?0:Math.min(totalTime,Math.max(0,from-startTime));
      made.play(begin);setTime(begin);setPlaying(true);
    }).catch(setBroken);
    return ()=>{gone=true;player.current?.destroy();player.current=null;};
  },[data,from]);
  useEffect(()=>{
    if(!playing)return;
    const timer=setInterval(()=>{if(player.current)setTime(Math.max(0,player.current.getCurrentTime()));},200);
    return ()=>clearInterval(timer);
  },[playing]);
  useEffect(()=>{
    const element=stage.current;
    if(!element)return;
    const observer=new ResizeObserver(()=>setRoom(element.clientWidth));observer.observe(element);
    return ()=>observer.disconnect();
  },[]);
  // Opened from a step's page, which was scrolled to its button.
  useEffect(()=>{stage.current?.scrollIntoView({block:'end'});},[]);
  const go=(to:number)=>{setTime(to);if(playing)player.current?.play(to);else player.current?.pause(to);};
  const toggle=()=>{
    if(playing){player.current?.pause();setPlaying(false);return;}
    player.current?.play(time>=length-200?0:time);setPlaying(true);
  };
  const moments=(row.opening?.moments??[]).map(item=>({...item,at:Math.min(length,Math.max(0,item.at-start))}));
  const current=moments.findLastIndex(item=>item.at<=time+100);
  // A phone's screen beside its moments where there is room, above them on a phone; a wide window always above.
  const tall=size.height>size.width,scale=Math.min(room/size.width,460/size.height);
  return <Box sx={{display:'grid',gap:2,gridTemplateColumns:{xs:'minmax(0,1fr)',sm:tall?'230px minmax(0,1fr)':'minmax(0,1fr)'}}}>
    <Stack gap={1} sx={{minWidth:0}}>
      <Message error={error??broken}/>
      <Box ref={stage} sx={{height:size.height*scale,display:'flex',justifyContent:'center'}}>
        {/* rr-block: a replay is never recorded into the next one. */}
        <Box className="rr-block" sx={{width:size.width*scale,height:size.height*scale,overflow:'hidden',borderRadius:'12px',border:1,borderColor:'divider'}}>
          {!length&&!error&&!broken&&<Loading shape="list" label="Loading"/>}
          <Box ref={screen} sx={{transform:`scale(${scale})`,transformOrigin:'0 0',width:size.width,'& iframe':{border:0,pointerEvents:'none'}}}/>
        </Box>
      </Box>
      <Stack direction="row" alignItems="center" gap={1}>
        <IconButton aria-label={playing?'Pause':'Play'} disabled={!length} onClick={toggle}>{playing?<Pause/>:<PlayArrow/>}</IconButton>
        <Slider aria-label="Position" size="small" min={0} max={Math.max(1,length)} value={time} disabled={!length} onChange={(_event,value)=>go(value as number)}
          marks={moments.filter(item=>item.trouble).map(item=>({value:item.at}))} sx={{'& .MuiSlider-mark':{width:4,height:10,borderRadius:1,bgcolor:'error.main',opacity:1}}}/>
      </Stack>
      <Typography sx={{fontSize:14,color:'text.secondary',textAlign:'center',fontVariantNumeric:'tabular-nums'}}>{clock(time/1000)} of {clock(length/1000)}</Typography>
      <Segmented label="Speed" value={speed} options={[{value:'1',label:'1×'},{value:'2',label:'2×'},{value:'4',label:'4×'}]} set={value=>{if(value){setSpeed(value);player.current?.setConfig({speed:Number(value)});}}}/>
    </Stack>
    <Box sx={{minWidth:0,maxHeight:{sm:tall?600:undefined},overflowY:{sm:'auto'}}}>
      {moments.map((item,index)=><ButtonBase key={index} disabled={!length} aria-current={index===current||undefined} onClick={()=>go(item.at)}
        sx={{width:'100%',minHeight:48,px:1,py:.75,gap:1.25,justifyContent:'flex-start',alignItems:'baseline',textAlign:'left',borderRadius:'8px',bgcolor:index===current?'action.selected':undefined}}>
        <Typography component="span" sx={{fontSize:14,color:'text.secondary',fontVariantNumeric:'tabular-nums',minWidth:40}}>{clock(item.at/1000)}</Typography>
        <Typography component="span" sx={{flex:1,minWidth:0,fontWeight:item.trouble?400:600,overflowWrap:'anywhere'}}>{item.label}</Typography>
        {item.trouble&&<ErrorOutline fontSize="small" sx={{color:'error.main',alignSelf:'center'}}/>}
      </ButtonBase>)}
    </Box>
  </Box>;
}
