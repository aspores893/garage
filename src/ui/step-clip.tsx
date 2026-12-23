'use client';
// A screen's video (docs/STEP-VIDEO-PLAN.md, mockup frames 07 and 14): "Watch step" on the lead photo plays the screen's
// clips back to back inline in the photo frame, with captions; the checklist stays visible below. Each clip is cut with
// the context before and after its verified parts; "Full video" opens the source video at the same moment
// (owner, 2026-12-14). No jumps, no snapping: the bar is the screen's footage, end to end, split into chapters, one per
// checklist line. As on YouTube, the time and the current chapter's name sit just above the bar; tapping the name opens the
// chapter list, and a tap on a chapter plays from there (docs/reviews/2026-12-14-clip-player/research.md).
import { useEffect,useMemo,useRef,useState,type ReactNode } from 'react';
import { appear } from './motion';
import { ChevronRight,Close,Fullscreen,FullscreenExit,ImageOutlined,OndemandVideoOutlined,Pause,PlayArrow,PlayArrowRounded } from '@mui/icons-material';
import { Box,ButtonBase,IconButton,Slider,Stack } from '@mui/material';
import { clipChapters,clipSources,labelAt,photoClipStart,sourceAt,type StepClip } from '../content/step-clips';

export const clock=(seconds:number)=>{const s=Math.max(0,Math.round(seconds));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;};
const offsets=(clips:StepClip[])=>clips.reduce<number[]>((list,clip,index)=>[...list,index?list[index-1]+clips[index-1].duration:0],[]);
const total=(clips:StepClip[])=>clips.reduce((sum,clip)=>sum+clip.duration,0);
/** A moment in the screen's footage (seconds from its start) as the clip and the time inside it. */
export const clipAt=(clips:StepClip[],at:number)=>{
  // A chapter starts exactly where a clip begins; summed durations can land a hair past it.
  const starts=offsets(clips),index=Math.max(0,starts.findLastIndex(begin=>begin<=at+.01));
  return {index,seconds:Math.max(0,at-(starts[index]??0))};
};

/** start/seconds: where this photo's moment is; the button gives the time left from there. */
export function WatchButton({clips,play,start=0,seconds=0}:{clips:StepClip[];play:()=>void;start?:number;seconds?:number}){
  const left=total(clips)-(offsets(clips)[start]??0)-seconds;
  return <ButtonBase onClick={play} sx={{gap:1,minHeight:48,pl:1.5,pr:2,borderRadius:24,bgcolor:'rgba(0,0,0,.66)',color:'#fff',fontSize:16,fontWeight:700,
    '&:hover':{bgcolor:'rgba(0,0,0,.8)'}}}>
    <PlayArrow aria-hidden/>Watch step<Box component="span" sx={{fontWeight:500,opacity:.85,fontVariantNumeric:'tabular-nums'}}>{clock(left)}</Box>
  </ButtonBase>;
}

type FullscreenVideo=HTMLVideoElement&{webkitEnterFullscreen?:()=>void};
/**
 * Where each screen's video was left (owner, 2026-12-14: "remember the place in video per step"), kept on the phone so a
 * reload or a closed tab doesn't lose it. Places older than 30 days are dropped, and at most 100 are kept.
 */
type Place={index:number;seconds:number};
const PLACES='garage:video-places';
const readPlaces=():Record<string,Place&{saved:number}>=>{try{return JSON.parse(localStorage.getItem(PLACES)??'{}');}catch{return {};}};
export function placeOf(key:string):Place|undefined{
  if(typeof window==='undefined')return undefined;
  const place=readPlaces()[key];
  return place&&Number.isInteger(place.index)&&Number.isFinite(place.seconds)?{index:place.index,seconds:place.seconds}:undefined;
}
function keepPlace(key:string,place:Place|null){
  try{
    const all=readPlaces(),now=Date.now();
    if(place)all[key]={...place,saved:now};else delete all[key];
    const kept=Object.entries(all).filter(([,row])=>row.saved>now-30*864e5).sort((a,b)=>b[1].saved-a[1].saved).slice(0,100);
    localStorage.setItem(PLACES,JSON.stringify(Object.fromEntries(kept)));
  }catch{/* Storage full or blocked: the place is only lost. */}
}
const HIDE_AFTER=3000;
const pill={px:1,borderRadius:1,color:'#fff',bgcolor:'rgba(0,0,0,.75)',fontSize:14} as const;

/**
 * Plays the screen's clips in order in one video element, from start/seconds (the moment the photo on screen shows).
 * As on YouTube (owner, 2026-12-14): a tap on the video shows the controls, which hide again after a few seconds of playback;
 * play and pause sit in the middle. No Close: the video stays where it is on the screen.
 */
export function ClipPlayer({clips,failed,swipe,start=0,seconds=0,lines=[],jump,onChapter,onMoving,autoplay=true,active=true,remember}:{clips:StepClip[];
  failed:()=>void;start?:number;seconds?:number;
  /** Start playing on open (false: open paused where it was left). */autoplay?:boolean;
  /** false while Photos is shown: the video pauses, and plays on again when it comes back if it was playing. */active?:boolean;
  /** Where to keep the place when the player closes (the screen's key). */remember?:string;
  /** The chapter on screen while the player is open (null when it closes or plays the full video): its line is lit. */onChapter?:(title:string|null)=>void;
  /** Playing or paused, for the moving mark on the lit line. */onMoving?:(moving:boolean)=>void;
  /** The screen's checklist lines: the chapters. */lines?:readonly {label:string;from?:readonly string[]}[];
  /** A checklist line tapped while the video is open: go to its chapter without stopping (owner, 2026-12-14). */jump?:{label?:string;at:number};
  /** A sideways swipe on the video: close it and move the photo carousel (1 next, -1 previous). */swipe?:(direction:1|-1)=>void}){
  const root=useRef<HTMLDivElement>(null);
  const video=useRef<HTMLVideoElement>(null);
  const track=useRef<HTMLTrackElement>(null);
  const [index,setIndex]=useState(Math.min(start,clips.length-1));
  const [time,setTime]=useState(seconds);
  /** While dragging the bar, the position shown; the video seeks once on release. */
  const [drag,setDrag]=useState<number|null>(null);
  const [playing,setPlaying]=useState(autoplay);
  // Playback starts with the controls hidden so the captions show; opened paused, they're up.
  const [shown,setShown]=useState(!autoplay);
  const [poke,setPoke]=useState(0);
  /** "Full video": the source video playing instead of the clips, and the clip moment to go back to. */
  const [full,setFull]=useState<{source:string;back:{index:number;time:number}}|null>(null);
  const [big,setBig]=useState(false);
  // The chapter list, open for the line tap current when it opened: a new line tap closes it.
  const [outlineFor,setOutlineFor]=useState<number|undefined|false>(false);
  const outline=outlineFor!==false&&outlineFor===jump?.at;
  const setOutline=(open:boolean)=>setOutlineFor(open?jump?.at:false);
  const want=useRef(autoplay);
  const resume=useRef(false);
  const last=useRef<{index:number;time:number;full:typeof full}>({index:start,time:seconds,full:null});
  const savedAt=useRef(0);
  const seekTo=useRef<number|null>(seconds);
  const touch=useRef<{x:number;y:number}|null>(null);
  const clip=clips[Math.min(index,clips.length-1)];
  const source=full?clipSources[full.source]:undefined;
  const file=source?.file??clip?.file,captions=source?.captions??clip?.captions;
  const starts=useMemo(()=>offsets(clips),[clips]);
  const chapters=useMemo(()=>clipChapters(clips,lines),[clips,lines]);
  const length=source?source.duration:total(clips);
  const position=source?time:(starts[index]??0)+time;
  useEffect(()=>{if(!file)failed();},[file,failed]);
  // One element for every file: Safari keeps the first file when only a <source> child changes, and reusing it keeps the
  // tap's permission to play sound.
  useEffect(()=>{
    const element=video.current;
    if(!element||!file)return;
    element.src=file;
    element.load();
    if(want.current)element.play().catch((error:unknown)=>{if((error as Error).name==='AbortError')return;want.current=false;setPlaying(false);});
  },[file]);
  // The browser's own captions, always on (owner, 2026-12-14: "just always use built in subtitles").
  useEffect(()=>{
    const text=track.current?.track;
    if(text)text.mode='showing';
  },[captions,big]);
  useEffect(()=>{
    const element=video.current,box=root.current;
    const change=()=>setBig(!!box&&document.fullscreenElement===box);
    const native=()=>setBig(true),back=()=>setBig(false);
    document.addEventListener('fullscreenchange',change);
    element?.addEventListener('webkitbeginfullscreen',native);
    element?.addEventListener('webkitendfullscreen',back);
    return ()=>{
      document.removeEventListener('fullscreenchange',change);
      element?.removeEventListener('webkitbeginfullscreen',native);
      element?.removeEventListener('webkitendfullscreen',back);
      if(box&&document.fullscreenElement===box)void document.exitFullscreen().catch(()=>{});
    };
  },[]);
  useEffect(()=>{last.current={index,time,full};});
  // The place is saved every few seconds of playback, on pause, when the page is put away and when the player closes.
  useEffect(()=>{
    if(!remember)return;
    const save=()=>{const at=last.current;keepPlace(remember,at.full?{index:at.full.back.index,seconds:at.full.back.time}:{index:at.index,seconds:at.time});};
    const away=()=>{if(document.visibilityState==='hidden')save();};
    document.addEventListener('visibilitychange',away);
    window.addEventListener('pagehide',save);
    return ()=>{document.removeEventListener('visibilitychange',away);window.removeEventListener('pagehide',save);save();};
  },[remember]);
  const saveSoon=(at:number,force=false)=>{
    if(!remember||full||(!force&&Math.abs(at-savedAt.current)<3))return;
    savedAt.current=at;keepPlace(remember,{index,seconds:at});
  };
  // Photos shown: pause, and remember whether to play on when the video comes back.
  useEffect(()=>{
    const element=video.current;
    if(!element)return;
    if(!active){resume.current=!element.paused;want.current=false;element.pause();return;}
    if(resume.current){resume.current=false;want.current=true;void element.play().catch(()=>{want.current=false;});}
  },[active]);
  // The controls hide a few seconds into playback, unless the bar is being dragged or the chapter list is open.
  useEffect(()=>{
    if(!shown||!playing||drag!==null||outline)return;
    const timer=setTimeout(()=>setShown(false),HIDE_AFTER);
    return ()=>clearTimeout(timer);
  },[shown,playing,drag,outline,poke]);
  const goRef=useRef<(at:number)=>void>(()=>{});
  const playRef=useRef<()=>void>(()=>{});
  // Only taps made while this player is open: a jump left over from an earlier viewing doesn't move a new one.
  const opened=useRef(jump?.at);
  useEffect(()=>{
    if(!jump?.label||jump.at===opened.current)return;
    const chapter=chapters.find(row=>row.title===jump.label);
    // A tapped line plays from its chapter (round 4 frame B2), whether the video was playing or paused.
    if(chapter){goRef.current(chapter.at);playRef.current();}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[jump?.at]);
  // The chapter being shown, for the checklist (computed again below for the controls).
  const shownChapter=source||!chapters.length?null:chapters[Math.max(0,chapters.findLastIndex(row=>row.at<=(drag??position)+.05))]?.title??null;
  useEffect(()=>{onChapter?.(shownChapter);},[shownChapter,onChapter]);
  useEffect(()=>()=>onChapter?.(null),[onChapter]);
  const moving=playing&&active&&!full;
  useEffect(()=>{onMoving?.(moving);return ()=>onMoving?.(false);},[moving,onMoving]);
  const play=()=>{want.current=true;setPlaying(true);void video.current?.play().catch(()=>{});};
  const wake=()=>{setShown(true);setPoke(count=>count+1);};
  const toggle=()=>{
    const element=video.current;
    if(!element)return;
    if(element.paused){if(element.ended&&!full){go(0);}play();}else{want.current=false;element.pause();setPlaying(false);}
  };
  /** Show clip `to` from `at` seconds: the same file seeks, another file loads and then seeks. */
  const show=(to:number,at:number)=>{
    setTime(at);
    if(to===index&&video.current){video.current.currentTime=at;return;}
    seekTo.current=at;setIndex(to);
  };
  const go=(at:number)=>{
    if(source){setTime(at);if(video.current)video.current.currentTime=at;return;}
    const to=Math.max(0,starts.findLastIndex(begin=>begin<=at+.01));
    show(to,Math.max(0,at-starts[to]));
  };
  useEffect(()=>{playRef.current=play;goRef.current=go;});
  const openFull=()=>{
    const element=video.current,now=element?.currentTime??time;
    const at=sourceAt(clip,now);
    if(!clipSources[at.source])return;
    seekTo.current=at.time;setTime(at.time);setFull({source:at.source,back:{index,time:now}});
  };
  const closeFull=()=>{
    if(!full)return;
    seekTo.current=full.back.time;setTime(full.back.time);setIndex(full.back.index);setFull(null);
  };
  const fullscreen=()=>{
    const box=root.current,element=video.current as FullscreenVideo|null;
    if(document.fullscreenElement){void document.exitFullscreen().catch(()=>{});return;}
    if(box?.requestFullscreen){
      void box.requestFullscreen().then(()=>(screen.orientation as ScreenOrientation&{lock?:(to:string)=>Promise<void>}).lock?.('landscape')).catch(()=>{});
    }else element?.webkitEnterFullscreen?.();
  };
  if(!clip)return null;
  const large=big&&!!document.fullscreenElement;
  const now=drag??position;
  const label=source?'Full video':labelAt(clip,time);
  const chapter=source||!chapters.length?-1:Math.max(0,chapters.findLastIndex(row=>row.at<=now+.05));
  const many=chapter>=0&&chapters.length>1;
  const segments=many?chapters.map((row,at)=>({from:row.at,to:chapters[at+1]?.at??length})):[{from:0,to:length}];
  return <Box ref={root} sx={{position:'absolute',inset:0,zIndex:2,bgcolor:'#000',display:'flex',alignItems:'center',justifyContent:'center'}}
    onTouchStart={event=>{
      const target=event.target as HTMLElement,point=event.touches[0];
      touch.current=target.closest('[data-clip-controls]')||!point?null:{x:point.clientX,y:point.clientY};
    }}
    onTouchEnd={event=>{
      const begin=touch.current,point=event.changedTouches[0];
      touch.current=null;
      if(!begin||!point||!swipe||large)return;
      const dx=point.clientX-begin.x,dy=point.clientY-begin.y;
      if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy)){event.preventDefault();swipe(dx<0?1:-1);}
    }}>
    <Box component="video" ref={video} playsInline preload="metadata" poster={source||seconds>0?undefined:clip.poster}
      onClick={()=>{if(shown)setShown(false);else wake();}}
      onLoadedMetadata={()=>{const element=video.current;if(element&&seekTo.current!==null){element.currentTime=seekTo.current;seekTo.current=null;}}}
      onTimeUpdate={()=>{const element=video.current;if(element&&drag===null){setTime(element.currentTime);saveSoon(element.currentTime);}}}
      onPlay={()=>{want.current=true;setPlaying(true);}} onPause={()=>{const element=video.current;if(!element?.ended)setPlaying(false);if(element?.isConnected&&!element.ended)saveSoon(element.currentTime,true);}}
      onEnded={()=>{
        // The next clip of the screen follows on; after the last one (or the full video) the player stops.
        if(!source&&index<clips.length-1){seekTo.current=0;setTime(0);setIndex(index+1);return;}
        // Watched to the end: next time the video starts over.
        want.current=false;setPlaying(false);setShown(true);if(remember&&!source)keepPlace(remember,null);
      }}
      onError={()=>{if(source)closeFull();else failed();}}
      sx={{width:'100%',height:'100%',objectFit:'contain',display:'block'}}>
      {captions&&<track key={captions} ref={track} kind="captions" src={captions} srcLang="en" label="English" default/>}
    </Box>
    {!outline&&shown&&<Box sx={{position:'absolute',top:8,left:8,right:8,display:'flex',gap:.75,flexWrap:'wrap',alignItems:'flex-start',pointerEvents:'none'}}>
      {label&&<Box sx={pill}>{label}</Box>}
    </Box>}
    {outline&&many&&<Box data-clip-controls role="dialog" aria-label="Chapters" sx={{position:'absolute',inset:0,zIndex:3,bgcolor:'#111',color:'#fff',
      display:'flex',flexDirection:'column'}}>
      <Box sx={{display:'flex',alignItems:'center',pl:2,pr:.5,minHeight:48,fontWeight:700}}>
        <Box sx={{flex:1}}>Chapters</Box>
        <IconButton aria-label="Close chapters" onClick={()=>setOutline(false)} sx={{color:'#fff'}}><Close/></IconButton>
      </Box>
      <Box component="ol" sx={{m:0,p:0,listStyle:'none',overflowY:'auto',flex:1}}>
        {chapters.map((row,at)=><Box component="li" key={row.title+row.at}>
          <ButtonBase onClick={()=>{setOutline(false);go(row.at);if(video.current?.paused)play();}} aria-current={at===chapter?'true':undefined}
            sx={{width:'100%',justifyContent:'flex-start',gap:1.5,px:2,minHeight:48,textAlign:'left',fontSize:15,
              fontWeight:at===chapter?700:500,bgcolor:at===chapter?'rgba(255,255,255,.14)':'transparent'}}>
            <Box component="span" sx={{width:40,flex:'none',opacity:.75,fontVariantNumeric:'tabular-nums'}}>{clock(row.at)}</Box>{row.title}
          </ButtonBase>
        </Box>)}
      </Box>
    </Box>}
    {!outline&&<IconButton data-clip-controls aria-label={playing?'Pause':'Play'} onClick={()=>{toggle();wake();}}
      sx={{position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:56,height:56,color:'#fff',bgcolor:'rgba(0,0,0,.5)',
        '&:hover':{bgcolor:'rgba(0,0,0,.65)'},opacity:shown?1:0,pointerEvents:shown?'auto':'none',transition:'opacity .2s'}}>
      {playing?<Pause sx={{fontSize:36}}/>:<PlayArrow sx={{fontSize:36}}/>}</IconButton>}
    <Box data-clip-controls onPointerDown={wake} sx={{position:'absolute',left:0,right:0,bottom:0,px:.25,pt:3,pb:large?2:0,
      background:'linear-gradient(transparent, rgba(0,0,0,.72))',color:'#fff',opacity:shown?1:0,pointerEvents:shown?'auto':'none',transition:'opacity .2s'}}>
      <Box sx={{display:'flex',alignItems:'center',minHeight:32,px:1.25,gap:1.25,fontSize:14,fontWeight:650}}>
        <Box component="span" sx={{whiteSpace:'nowrap',fontVariantNumeric:'tabular-nums',opacity:.9}}>{clock(now)} / {clock(length)}</Box>
        {chapter>=0&&(many
          ?<ButtonBase onClick={()=>setOutline(true)} aria-label={`Chapters, now ${chapters[chapter].title}`}
            sx={{minHeight:32,minWidth:0,font:'inherit',color:'inherit',borderRadius:1,textAlign:'left'}}>
            <Box component="span" sx={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{chapters[chapter].title}</Box>
            <ChevronRight aria-hidden sx={{fontSize:20,flex:'none'}}/></ButtonBase>
          :<Box component="span" sx={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{chapters[chapter].title}</Box>)}
      </Box>
      <Box sx={{display:'flex',alignItems:'center',pl:.5}}>
      <Box sx={{position:'relative',flex:1,mx:1,display:'flex',alignItems:'center'}}>
        {/* The bar in pieces, one per chapter with a gap between, as on YouTube; the piece being scrubbed grows. */}
        <Box aria-hidden sx={{position:'absolute',left:0,right:0,top:'50%',transform:'translateY(-50%)',display:'flex',alignItems:'center',gap:'3px',pointerEvents:'none'}}>
          {segments.map((piece,at)=>{
            const fill=Math.min(1,Math.max(0,(now-piece.from)/((piece.to-piece.from)||1)));
            return <Box key={at} sx={{flex:`${Math.max(piece.to-piece.from,.1)} 1 0`,height:drag!==null&&at===Math.max(chapter,0)?6:3,borderRadius:2,overflow:'hidden',
              bgcolor:'rgba(255,255,255,.35)',transition:'height .1s'}}><Box sx={{width:`${fill*100}%`,height:'100%',bgcolor:'#fff'}}/></Box>;
          })}
        </Box>
        <Slider aria-label="Position" size="small" min={0} max={length||1} step={.1} value={Math.min(length,drag??position)}
          onChange={(_,value)=>setDrag(value as number)} onChangeCommitted={(_,value)=>{setDrag(null);go(value as number);}} getAriaValueText={value=>clock(value)}
          sx={{color:'#fff','& .MuiSlider-rail, & .MuiSlider-track':{opacity:0}}}/>
      </Box>
      <ButtonBase onClick={source?closeFull:openFull} sx={{px:1,minHeight:48,fontSize:14,fontWeight:700,whiteSpace:'nowrap',borderRadius:1}}>{source?'Back to step':'Full video'}</ButtonBase>
      <IconButton aria-label={large?'Exit full screen':'Full screen'} onClick={fullscreen} sx={{color:'#fff'}}>{large?<FullscreenExit/>:<Fullscreen/>}</IconButton>
      </Box>
    </Box>
  </Box>;
}

/** A screen with clips but no reference photo: the clip's poster holds Watch step and the camera. */
export function ClipFrame({clips,overlay,line,lines}:{clips:StepClip[];overlay?:ReactNode;line?:{label?:string;from?:string[];at?:number};lines?:readonly {label:string;from?:readonly string[]}[]}){
  const [watching,setWatching]=useState(false);
  const [failed,setFailed]=useState(false);
  // A line tapped while the video plays moves it to that line's chapter; closed, the Watch button starts there.
  const [seen,setSeen]=useState(line?.at);
  const [jump,setJump]=useState<{label?:string;at:number}>();
  if(line?.at!==undefined&&line.at!==seen){setSeen(line.at);if(watching)setJump({label:line.label,at:line.at});}
  const {index,seconds}=photoClipStart(clips,line?.label?['line:'+line.label]:[],line?.from??[],!!line);
  if(failed||!clips.length)return overlay?<Box sx={{display:'flex',justifyContent:'flex-end'}}>{overlay}</Box>:null;
  return <Box sx={{position:'relative',aspectRatio:'16 / 9',maxHeight:'min(45svh, 420px)',mx:{xs:-2,sm:0},borderRadius:{xs:0,sm:1.5},overflow:'hidden',bgcolor:'#000'}}>
    <Box component="img" alt="" src={clips[index]?.poster} sx={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',pointerEvents:'none'}}/>
    <Box sx={{position:'absolute',bottom:12,left:12}}><WatchButton clips={clips} start={index} seconds={seconds} play={()=>setWatching(true)}/></Box>
    {overlay&&<Box sx={{position:'absolute',bottom:12,right:12}}>{overlay}</Box>}
    {watching&&<ClipPlayer clips={clips} lines={lines} jump={jump} start={index} seconds={seconds} failed={()=>{setWatching(false);setFailed(true);}}/>}
  </Box>;
}

/**
 * The screen's video as the lead media (round 4 frames B1 and B2): its first frame with a play button, then the player in
 * place. A checklist line tapped (request) plays from that line's chapter; the chapter playing is reported for the list.
 * The frame is 16:9 unless a ratio is given.
 */
/** Video or photos for a step, above the media so it never covers the picture (owner, 2026-12-14). */
export function MediaSwitch({value,set,photos}:{value:'video'|'photos';set:(value:'video'|'photos')=>void;photos:number}){
  return <Stack direction="row" role="group" aria-label="Show" sx={theme=>({alignSelf:'stretch',p:.375,borderRadius:'12px',bgcolor:'#e7e7e5',...theme.applyStyles('dark',{bgcolor:'#2b2c2e'})})}>
    {([['video','Video',<OndemandVideoOutlined key="v" sx={{fontSize:20}}/>],['photos',`Photos ${photos}`,<ImageOutlined key="p" sx={{fontSize:20}}/>]] as const).map(([key,label,icon])=>
      <ButtonBase key={key} aria-pressed={value===key} onClick={()=>set(key)}
        sx={theme=>({flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:1,minHeight:40,px:1,borderRadius:'9px',fontSize:15,fontWeight:600,
          color:value===key?'primary.main':'text.secondary',...value===key&&{bgcolor:'#fff',boxShadow:'0 1px 3px #1111',...theme.applyStyles('dark',{bgcolor:'#393b3d'})}})}>{icon}{label}</ButtonBase>)}
  </Stack>;
}

export function VideoStage({clips,lines,ratio,request,onChapter,onMoving,onOpen,failed,hidden=false}:{clips:StepClip[];lines:readonly {label:string;from?:readonly string[]}[];
  ratio?:number;request?:{label?:string;at:number};onChapter:(title:string|null)=>void;onMoving?:(moving:boolean)=>void;
  /** The player opened or closed. */onOpen?:(open:boolean)=>void;failed:()=>void;
  /** Photos shown instead: the player stays, paused, and plays on when it comes back (owner, 2026-12-14). */hidden?:boolean}){
  const key=clips.map(clip=>clip.id).join('|');
  // A screen opened again starts where its video was left, paused (also after a reload).
  const [open,setOpen]=useState<{index:number;seconds:number;resumed?:boolean}|null>(()=>{
    const at=placeOf(key);
    return at&&at.index<clips.length&&at.seconds<clips[at.index].duration-.5&&(at.index>0||at.seconds>.5)?{...at,resumed:true}:null;
  });
  const isOpen=!!open;
  useEffect(()=>{onOpen?.(isOpen);},[isOpen,onOpen]);
  const [seen,setSeen]=useState(request?.at);
  const [jump,setJump]=useState<{label?:string;at:number}>();
  const chapters=useMemo(()=>clipChapters(clips,lines),[clips,lines]);
  if(request&&request.at!==seen){
    setSeen(request.at);
    // A line tapped while Photos is shown moves the photos, not the hidden video.
    const chapter=hidden?undefined:chapters.find(row=>row.title===request.label);
    if(chapter){if(open)setJump({label:request.label,at:request.at});else setOpen(clipAt(clips,chapter.at));}
  }
  return <Box sx={{position:'relative',width:'100%',aspectRatio:String(ratio??16/9),maxHeight:'min(45svh, 420px)',bgcolor:'#000',overflow:'hidden',display:hidden?'none':'block',...appear}}>
    <Box component="img" alt="" src={clips[0]?.poster} sx={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',pointerEvents:'none'}}/>
    <ButtonBase aria-label="Play video" onClick={()=>setOpen({index:0,seconds:0})} sx={{position:'absolute',inset:0,color:'#fff'}}>
      <Box sx={{width:66,height:66,borderRadius:'50%',bgcolor:'rgba(0,0,0,.6)',display:'grid',placeItems:'center'}}><PlayArrowRounded sx={{fontSize:48}}/></Box>
      <Box component="span" sx={{position:'absolute',left:12,bottom:10,fontSize:14,fontWeight:650,fontVariantNumeric:'tabular-nums',textShadow:'0 1px 3px rgba(0,0,0,.9)'}}>{clock(total(clips))}</Box>
    </ButtonBase>
    {open&&<ClipPlayer clips={clips} lines={lines} jump={jump} start={open.index} seconds={open.seconds} onChapter={onChapter} onMoving={onMoving}
      autoplay={!open.resumed} active={!hidden} remember={key} failed={()=>{setOpen(null);failed();}}/>}
  </Box>;
}
