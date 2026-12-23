'use client';
// In-step aids for guided work: a tickable checklist of the step's actions and a countdown for researched waits.
// Both are kept on this device only (localStorage). A ticked item is never recorded as a result and never blocks
// moving on; the step itself is still saved with Save and next.
import { createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,useSyncExternalStore,type CSSProperties,type ReactNode } from 'react';
import { ExpandMore,TimerOutlined,WarningAmberRounded } from '@mui/icons-material';
import { Box,Button,ButtonBase,Collapse,Stack,Typography,useMediaQuery } from '@mui/material';
import { srOnly } from './theme';
import { TickIcon } from './tick';
import { specReading } from './common';
import { sentences } from '../domain/sentences';
import { useWakeLock } from './wake-lock';

// Ticks, open lines and timers live in localStorage, read through useSyncExternalStore so the server render and the
// first client render agree. `memory` stands in when the browser refuses storage (private mode).
const memory=new Map<string,string>(),listeners=new Set<()=>void>();
function subscribe(listener:()=>void){
  listeners.add(listener);window.addEventListener('storage',listener);
  return ()=>{listeners.delete(listener);window.removeEventListener('storage',listener);};
}
function raw(key:string){
  try{return window.localStorage.getItem(key);}catch{return memory.get(key)??null;}
}
function write(key:string,value:unknown){
  if(value===null)memory.delete(key);else memory.set(key,JSON.stringify(value));
  try{if(value===null)window.localStorage.removeItem(key);else window.localStorage.setItem(key,JSON.stringify(value));}catch{/* private mode */}
  listeners.forEach(listener=>listener());
}
function useStored<T>(key:string,fallback:T):[T,(value:T|null)=>void]{
  const text=useSyncExternalStore(subscribe,()=>raw(key),()=>null);
  const value=useMemo(()=>{
    if(text===null)return fallback;
    try{return JSON.parse(text) as T;}catch{return fallback;}
  },[text,fallback]);
  return [value,useCallback((next:T|null)=>write(key,next),[key])];
}
const none:boolean[]=[];

/** The visit's saved ticks (work.ticks). Without it (a guide opened outside a visit) ticks stay on this device. */
export type Ticks={get:(key:string)=>(number|string)[]|undefined;set:(key:string,value:(number|string)[]|null)=>void};
export const TicksContext=createContext<Ticks|null>(null);

export type ChecklistItem=string|{label:string;detail?:string;items?:{label:string;detail?:string}[];views?:string[];stop?:string;from?:string[];specs?:string[]};

/** A stop condition as one caution line (mockup frame 07), not a banner. */
export function Caution({text}:{text:string}){
  return <Stack direction="row" gap={1} alignItems="start" sx={theme=>({color:'#884312',...theme.applyStyles('dark',{color:'#ffc284'})})}>
    <WarningAmberRounded sx={{fontSize:19}} aria-hidden/>
    <Typography sx={{fontSize:14,fontWeight:540,lineHeight:1.4}}><Box component="span" sx={srOnly}>Stop: </Box>{text}</Typography>
  </Stack>;
}

const box=(ticked:boolean)=><TickIcon aria-hidden state={ticked?'on':'off'} sx={{flex:'0 0 auto',fontSize:32,color:'var(--tone)'}}/>;
const tones=[['#ae4352','#ff98a2'],['#b15a24','#ffae7c'],['#886b12','#eed074'],['#257359','#86d6b5'],
  ['#286ab1','#80bcff'],['#5756ae','#aca9ff'],['#88499d','#d5a0ee']];

/** A combined line's own actions, numbered in order as plain sentences; the method follows in secondary text (owner, 2026-12-14). */
function LineItems({items}:{items:{label:string;detail?:string}[]}){
  return <Box component="ol" sx={{m:0,pl:'62px',pr:1,pb:1.25,display:'grid',gap:.9,'& > li::marker':{color:'text.secondary'}}}>
    {items.map((item,index)=><Box component="li" key={index+item.label} sx={{pl:.5}}>
      <Typography sx={{lineHeight:1.4}}>{item.label}</Typography>
      {item.detail&&<Typography color="text.secondary" sx={{lineHeight:1.45}}>{item.detail}</Typography>}
    </Box>)}
  </Box>;
}

/** A spec that shows on its line: a number with a unit. Text specs and reference amounts stay with the screen's readings. */
export function lineSpec(text:string){
  const reading=specReading(text);
  return reading&&!/^not\b|reference/i.test(reading.note)&&!/reference/i.test(reading.label)?reading:null;
}
function LineSpecs({specs,label}:{specs:string[];label:string}){
  const shown=specs.flatMap(text=>{const reading=lineSpec(text);return reading?[{text,reading}]:[];});
  if(!shown.length)return null;
  return <Stack gap={.5} sx={{flex:'none',alignItems:'flex-end',textAlign:'right',maxWidth:132,mr:'8px'}}>
    {shown.map(({text,reading})=><Box key={text}>
      <Typography component="span" sx={theme=>({
        display:'inline-block',px:'6px',py:'4px',borderRadius:'3px',bgcolor:'#dce9f8',color:'#143f70',
        ...theme.applyStyles('dark',{bgcolor:'#28476a',color:'#e3f0ff'}),
        fontSize:15,fontWeight:700,letterSpacing:'-.3px',lineHeight:1.15,whiteSpace:'nowrap',fontVariantNumeric:'tabular-nums',
        '@media(max-width:380px)':{fontSize:13,px:'5px'},
      })}>{reading.number} {reading.unit}</Typography>
      {reading.note&&!label.toLowerCase().includes(reading.note.toLowerCase())&&<Typography component="div" sx={{fontSize:13,color:'text.secondary',lineHeight:1.25}}>{reading.note}</Typography>}
    </Box>)}
  </Stack>;
}

/** Sound bars on the line whose chapter is showing: they move while the video plays and rest while it's paused. */
function PlayingBars({moving}:{moving:boolean}){
  return <Box component="svg" role="img" aria-label={moving?'Playing':'Paused'} viewBox="0 0 18 18" sx={{width:18,height:18,flex:'none',fill:'currentColor',
    '& rect':{transformOrigin:'9px 9px',transform:'scaleY(var(--rest))'},
    '@keyframes playing-bar':{'0%,100%':{transform:'scaleY(.25)'},'50%':{transform:'scaleY(1)'}},
    ...moving&&{'@media (prefers-reduced-motion: no-preference)':{'& rect':{animation:'playing-bar var(--beat) ease-in-out var(--from) infinite'}}}}}>
    {[[.35,.9,-.2],[.7,.7,-.5],[1,1.05,-.35],[.6,.8,-.1],[.35,.95,-.6]].map(([rest,beat,from],index)=><rect key={index} x={1+index*3.4} y={2} width={2.2} height={14} rx={1.1}
      style={{'--rest':rest,'--beat':beat+'s','--from':from+'s'} as CSSProperties}/>)}
  </Box>;
}

/** `slot` puts extra content (a countdown) under one line's detail, so it shows where that line is read. */
export function StepChecklist({items,storageKey,onShow,slot,times,playing,moving=false,follow=-1}:{items:ChecklistItem[];storageKey:string;onShow?:(index:number)=>void;slot?:{index:number;node:ReactNode};
  /** Each line's chapter time ("0:32"), when the screen has a video. */times?:(string|undefined)[];
  /** The line whose chapter is on screen in the video. */playing?:number;/** The video is playing, not paused. */moving?:boolean;
  /** The line the open video has reached: it opens by itself and closes when the video moves on (owner, 2026-12-23). */follow?:number}){
  const visit=useContext(TicksContext);
  const [local,saveLocal]=useStored<boolean[]>(storageKey,none);
  // Ticks saved with the visit win; ticks made on this device before they were saved with it still show.
  const saved=visit?.get(storageKey);
  const done=useMemo(()=>saved?items.map((_,index)=>saved.includes(index)):local,[saved,local,items]);
  const saveDone=(next:boolean[]|null)=>{
    if(!visit)return saveLocal(next);
    visit.set(storageKey,next?next.flatMap((on,index)=>on?[index]:[]):null);
    if(local.length)saveLocal(null);
  };
  // A line that says where the part is opens by itself: the where is in its detail (owner, 2026-12-12: steps assumed
  // you know where to look).
  const where=items.flatMap((item,index)=>typeof item!=='string'&&(item.detail||item.items?.length)&&/^(Find|Locate|Identify)\b/.test(item.label)?[index]:[]);
  const whereKey=where.join(',');
  const opened=useMemo(()=>whereKey?whereKey.split(',').map(Number):[],[whereKey]);
  const [open,saveOpen]=useStored<number[]>(storageKey+':open',opened);
  // Closing the line the video opened keeps it closed until the video reaches another line.
  const [reached,setReached]=useState(follow);
  const [dismissed,setDismissed]=useState(false);
  if(reached!==follow){setReached(follow);setDismissed(false);}
  const reduced=useMediaQuery('(prefers-reduced-motion: reduce)');
  const toggle=(index:number)=>{
    const next=items.map((_,i)=>i===index?!done[i]:!!done[i]);
    saveDone(next.some(Boolean)?next:null);
  };
  const rows=items.map(item=>typeof item==='string'?{label:item}:item);
  return <Box component="ul" sx={{m:0,p:0,listStyle:'none',display:'grid',gap:.5}}>
    {rows.map((row,index)=>{
      const {label,detail}=row,lines='items' in row?row.items:undefined,stop='stop' in row?row.stop:undefined,specs='specs' in row?row.specs??[]:[];
      const ticked=!!done[index],expanded=open.includes(index)||follow===index&&!dismissed,id=`${storageKey}:${index}`;
      const expandable=!!(detail||lines?.length||stop||slot?.index===index);
      const now=playing===index,time=times?.[index];
      const [light,dark]=tones[index%tones.length];
      return <Box component="li" key={label} sx={theme=>({'--tone':light,'--mix':'8%',...theme.applyStyles('dark',{'--tone':dark,'--mix':'11%'}),
        bgcolor:'color-mix(in srgb, var(--tone) var(--mix), transparent)',pr:'9px',borderRadius:'9px',scrollMarginBottom:96})}>
        <Box sx={{display:'flex',alignItems:'stretch'}}>
          <ButtonBase role="checkbox" aria-checked={ticked} aria-label={label} onClick={()=>toggle(index)}
            sx={{flex:'0 0 auto',minWidth:44,minHeight:51}}>{box(ticked)}</ButtonBase>
          <ButtonBase aria-label={label} aria-expanded={expandable?expanded:undefined} aria-controls={expandable?id:undefined} onClick={()=>{
            if(expandable){
              saveOpen(expanded?open.filter(i=>i!==index):[...open,index]);
              if(follow===index)setDismissed(expanded);
            }
            if(!expanded||!expandable)onShow?.(index);
          }}
            sx={{flex:1,minWidth:0,minHeight:51,justifyContent:'space-between',alignItems:'center',textAlign:'left',gap:1,py:'7px',flexWrap:'wrap','& > .MuiTypography-root':{flex:'1 1 105px'}}}>
            <Typography sx={{color:ticked?'text.secondary':'text.primary',transition:'color .15s',fontWeight:480,lineHeight:1.26,letterSpacing:'-.2px',fontSize:16,'@media(max-width:380px)':{fontSize:14},minWidth:0}}>{label}</Typography>
            <Stack direction="row" alignItems="center" gap={1} sx={{flex:'none'}}>
              <LineSpecs specs={specs} label={label}/>
              {time?<Box component="span" sx={{display:'flex',alignItems:'center',gap:.5,fontSize:13,'@media(max-width:380px)':{fontSize:12},fontWeight:550,fontVariantNumeric:'tabular-nums',
                color:now?'primary.main':'text.secondary'}}>{now&&<PlayingBars moving={moving}/>}{time}</Box>
                :expandable&&<ExpandMore aria-hidden sx={{color:'text.secondary',transform:expanded?'rotate(180deg)':'none',transition:'transform .15s'}}/>}
            </Stack>
          </ButtonBase>
        </Box>
        {expandable&&<Collapse in={expanded} id={id} timeout={reduced?0:210} unmountOnExit>
          {stop&&<Box sx={{pl:'44px',pr:1,pb:1}}><Caution text={stop}/></Box>}
          {lines?.length?<LineItems items={lines}/>
            // A line's method of several sentences reads as numbered substeps, like a line's own actions (owner,
            // 2026-12-21: "most substeps should be numbered, not big paragraphs").
            :detail&&(sentences(detail).length>1?<LineItems items={sentences(detail).map(label=>({label}))}/>
              :<Typography color="text.secondary" sx={{pl:'44px',pr:1,pb:1.25,lineHeight:1.45}}>{detail}</Typography>)}
          {slot?.index===index&&<Box sx={{pl:'44px',pb:1.25}}>{slot.node}</Box>}
        </Collapse>}
      </Box>;
    })}
  </Box>;
}

function chime(){
  try{
    const audio=new AudioContext();
    [0,0.35].forEach(offset=>{
      const tone=audio.createOscillator(),gain=audio.createGain();
      tone.frequency.value=880;gain.gain.setValueAtTime(0.0001,audio.currentTime+offset);
      gain.gain.exponentialRampToValueAtTime(0.3,audio.currentTime+offset+0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001,audio.currentTime+offset+0.3);
      tone.connect(gain).connect(audio.destination);tone.start(audio.currentTime+offset);tone.stop(audio.currentTime+offset+0.32);
    });
  }catch{/* no audio */}
}
const clock=(seconds:number)=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;

/** A countdown for a researched wait; it keeps running if the owner moves to another step. */
export function StepTimer({seconds,label,storageKey}:{seconds:number;label:string;storageKey:string}){
  const [end,saveEnd]=useStored<number|null>(storageKey,null);
  const [now,setNow]=useState(()=>Date.now());
  const wasRunning=useRef(false);
  useEffect(()=>{
    if(end===null)return;
    const tick=window.setInterval(()=>setNow(Date.now()),250);
    return ()=>window.clearInterval(tick);
  },[end]);
  const left=end===null?seconds:Math.max(0,Math.ceil((end-now)/1000));
  const running=end!==null&&left>0, finished=end!==null&&left===0;
  useWakeLock(running);
  useEffect(()=>{
    if(running)wasRunning.current=true;
    if(finished&&wasRunning.current){wasRunning.current=false;navigator.vibrate?.([250,120,250]);chime();}
  },[running,finished]);
  const start=()=>{const at=Date.now()+seconds*1000;saveEnd(at);setNow(Date.now());};
  const clear=()=>saveEnd(null);
  return <Stack direction="row" alignItems="center" gap={1.25} role="timer" aria-live={finished?'assertive':'off'}
    sx={{p:1.25,borderRadius:2,border:1,borderColor:finished?'success.main':'divider',bgcolor:finished?'success.main':'action.hover',
      color:finished?'success.contrastText':'text.primary',transition:'background-color .2s'}}>
    <TimerOutlined sx={{fontSize:30,opacity:.85}}/>
    <Box sx={{flex:1,minWidth:0}}>
      <Typography variant="body2" sx={{fontWeight:650}}>{finished?'Time’s up':label}</Typography>
      <Typography sx={{fontSize:28,fontWeight:800,lineHeight:1.1,fontVariantNumeric:'tabular-nums'}}>{clock(left)}</Typography>
    </Box>
    {end===null?<Button variant="contained" onClick={start} sx={{minHeight:48}}>Start</Button>
      :<Button variant={finished?'contained':'outlined'} color={finished?'inherit':'primary'} onClick={finished?clear:start}
        sx={{minHeight:48,...(finished&&{color:'success.main',bgcolor:'#fff','&:hover':{bgcolor:'#f1f1f1'}})}}>{finished?'Done':'Restart'}</Button>}
  </Stack>;
}
