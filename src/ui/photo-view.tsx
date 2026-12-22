'use client';
// The step's reference images in procedural order. Interactive views mark the parts to identify. Swipe or use the
// arrows to navigate and tap an image for full-screen zoom.
import { useEffect,useId,useRef,useState,type ReactNode } from 'react';
import { ChevronLeft,ChevronRight,Close,ZoomIn,ZoomOut } from '@mui/icons-material';
import { Box,ButtonBase,Dialog,IconButton,Stack,Typography } from '@mui/material';
import views from '../content/photo-views.json';
import providedViews from '../content/provided-guide-views.json';
import markOutlines from '../content/mark-outlines.json';
import assets from '../content/guided-photo-assets.json';
import { applicability,type Asset } from './reference-photo';
import { soft,srOnly } from './theme';
import { photoClipStart,type StepClip } from '../content/step-clips';
import { ClipPlayer,WatchButton } from './step-clip';

type Mark={id:string;x:number;y:number;label:string};
type View={ref:string;crop:number[]|null;marks:Mark[];legend?:string[]};
type StepView={id:string;mark?:string};
const catalog={...views,...providedViews} as unknown as Record<string,View>;
const manifest=assets as Record<string,Asset>;
const outlines=markOutlines as unknown as Record<string,[number,number][]|undefined>;

/** Reference ids with a locally cached image (the rest are shown as links). */
export function cachedRefs(ids:string[]){
  return ids.filter(id=>!!manifest[id]?.path);
}

const ratioOf=(view:View)=>{
  const asset=manifest[view.ref];
  const [,,width,height]=view.crop??[0,0,1,1];
  return asset.width&&asset.height?(width*asset.width)/(height*asset.height):4/3;
};

/** The image ids shown by these views, so the step's other reference photos don't repeat them. */
export function viewRefs(list:StepView[]){
  return list.map(view=>catalog[view.id]?.ref).filter((ref):ref is string=>!!ref);
}

export function hasProvidedLead(list:StepView[]|undefined){
  const first=list?.[0]?.id;
  return first!==undefined&&Object.hasOwn(providedViews,first)&&manifest[catalog[first].ref]?.applicability!=='Manufacturer diagram';
}

function Frame({id,view,focus,active,choose,failed,onError,lazy=false,square=false,numbers}:{id:string;view:View;focus?:string;active?:string;choose?:(id:string)=>void;
  failed:boolean;onError:()=>void;lazy?:boolean;/** The guided step's lead image: square corners on a phone and unnumbered dots. */square?:boolean;
  /** The under-the-hood stop: each mark's row number, shown as a numbered badge at the mark. */numbers?:Record<string,number>}){
  const svgId=useId().replace(/[^a-zA-Z0-9]/g,'');
  const asset=manifest[view.ref];
  const [left,top,width,height]=view.crop??[0,0,1,1];
  const ratio=ratioOf(view);
  if(failed)return <Box sx={{minHeight:100,display:'grid',placeItems:'center',px:6,py:2,textAlign:'center',cursor:'default'}}>
    {asset.sourcePage
      ? <Typography component="a" href={asset.sourcePage} target="_blank" rel="noreferrer" onClick={event=>event.stopPropagation()} color="primary.main">Open source</Typography>
      : <Typography variant="body2" color="text.secondary">Photo unavailable.</Typography>}
  </Box>;
  // The part is spotlit, not circled: the rest of the image dims and nothing is drawn over the part (owner, 2026-12-07).
  // The lit area follows the part's traced outline, padded about 18 px with rounded corners (src/content/mark-outlines.json);
  // an untraced mark gets a circle. Other marks are small dots (numbered where a legend lists them); tapping one moves
  // the spotlight there and names it.
  const lit=view.marks.find(mark=>mark.id===(active??focus));
  const shape=lit?outlines[`${id}#${lit.id}`]:undefined;
  // User units keep the frame's aspect ratio, so the padding and the feather stay round.
  const wide=ratio*100;
  return <Box sx={{position:'relative',width:'100%',aspectRatio:String(ratio),overflow:'clip',borderRadius:square?{xs:0,sm:1.5}:1.5,bgcolor:'#fff'}}>
    <Box component="img" src={asset.path??''} alt={asset.title} draggable={false} onError={onError} loading={lazy?'lazy':undefined}
      sx={{position:'absolute',display:'block',maxWidth:'none',width:`${100/width}%`,left:`${-left/width*100}%`,top:`${-top/height*100}%`}}/>
    {lit&&<Box component="svg" aria-hidden viewBox={`0 0 ${wide} 100`} sx={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
      <defs>
        <filter id={`${svgId}f`} filterUnits="userSpaceOnUse" x="0" y="0" width={wide} height="100"><feGaussianBlur stdDeviation="1.6"/></filter>
        <mask id={`${svgId}m`} maskUnits="userSpaceOnUse" x="0" y="0" width={wide} height="100">
          <rect width={wide} height="100" fill="#fff"/>
          <g filter={`url(#${svgId}f)`}>
            {shape
              ? <polygon points={shape.map(([x,y])=>`${x*wide},${y*100}`).join(' ')} fill="#000" stroke="#000" strokeWidth="36" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
              : <circle cx={lit.x*wide} cy={lit.y*100} r={Math.max(9*ratio,12)} fill="#000"/>}
          </g>
        </mask>
      </defs>
      <rect width={wide} height="100" fill="rgba(0,0,0,.62)" mask={`url(#${svgId}m)`}/>
    </Box>}
    {numbers&&view.marks.map(mark=>{
      // The lit part stays clear: its badge sits just above it (below it near the top edge).
      const on=mark.id===lit?.id,above=mark.y>.25;
      return <ButtonBase key={mark.id} aria-label={`${numbers[mark.id]}: ${mark.label}`} aria-pressed={on}
        onClick={event=>{event.stopPropagation();choose?.(mark.id);}}
        sx={{position:'absolute',left:`${mark.x*100}%`,top:`${mark.y*100}%`,width:44,height:44,borderRadius:'50%',
          transform:on?`translate(-50%, ${above?'-170%':'70%'})`:'translate(-50%,-50%)',transition:'transform .2s'}}>
        <Box component="span" aria-hidden sx={{width:34,height:34,borderRadius:'50%',display:'grid',placeItems:'center',fontSize:16,fontWeight:800,color:'#fff',
          border:'2.5px solid #fff',bgcolor:on?'rgb(22,94,85)':'rgba(0,0,0,.6)',boxShadow:'0 1px 4px rgba(0,0,0,.4)'}}>{numbers[mark.id]}</Box>
      </ButtonBase>;
    })}
    {!numbers&&view.marks.map((mark,index)=>{
      const on=mark.id===lit?.id;
      return <ButtonBase key={mark.id} aria-label={mark.label} aria-pressed={mark.id===active}
        onClick={event=>{event.stopPropagation();choose?.(mark.id);}}
        sx={{position:'absolute',left:`${mark.x*100}%`,top:`${mark.y*100}%`,transform:'translate(-50%,-50%)',borderRadius:'50%',
          width:on?48:32,height:on?48:32}}>
        {!on&&<>
          <Box component="span" aria-hidden sx={{width:10,height:10,borderRadius:'50%',bgcolor:'#fff',boxShadow:'0 0 0 2px rgba(0,0,0,.65)'}}/>
          {!square&&<Box component="span" aria-hidden sx={{position:'absolute',...(mark.x>.85?{right:18}:{left:18}),...(mark.y<.12?{top:14}:{bottom:14}),
            minWidth:20,height:20,px:.4,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',
            fontSize:12,fontWeight:800,lineHeight:1,color:'#fff',bgcolor:'rgb(22,94,85)',border:'1.5px solid #fff'}}>{index+1}</Box>}
        </>}
      </ButtonBase>;
    })}
  </Box>;
}

/**
 * One engine bay photo for the under-the-hood stop (round 4 frame A2): only the marks of this visit's checks, each with
 * its row's number. The open row's part is spotlit; tapping a mark opens its row. Tap the photo for full screen.
 */
export function BayPhoto({id,numbers,active,choose}:{id:string;numbers:Record<string,number>;active?:string;choose:(mark:string)=>void}){
  const [failed,setFailed]=useState(false);
  const [zoom,setZoom]=useState(false);
  const base=catalog[id];
  if(!base||!manifest[base.ref]?.path)return null;
  const view={...base,marks:base.marks.filter(mark=>numbers[mark.id]!==undefined)};
  const frame=(big:boolean)=><Frame id={id} view={view} active={active} choose={choose} failed={failed} onError={()=>setFailed(true)} square={!big} numbers={numbers}/>;
  return <Box sx={{position:'relative',mx:{xs:-2,sm:0},overflow:'hidden',borderRadius:{xs:0,sm:1.5}}}>
    {!failed&&<Box component="img" aria-hidden alt="" src={manifest[base.ref].path} sx={{position:'absolute',inset:'-10%',width:'120%',height:'120%',objectFit:'cover',filter:'blur(22px) brightness(.72)'}}/>}
    <Box onClick={()=>!failed&&setZoom(true)} sx={{position:'relative',width:`min(100%, calc(min(45svh, 420px) * ${ratioOf(view)}))`,mx:'auto',cursor:'zoom-in'}}>{frame(false)}</Box>
    <Dialog fullScreen open={zoom} onClose={()=>setZoom(false)} slotProps={{paper:{sx:{bgcolor:'#111'}}}}>
      <IconButton aria-label="Close" onClick={()=>setZoom(false)} sx={{position:'fixed',top:8,right:8,zIndex:2,...touchControl,bgcolor:'rgba(255,255,255,.9)','&:hover':{bgcolor:'#fff'}}}><Close/></IconButton>
      <Box sx={{overflow:'auto',width:'100%',height:'100%',display:'flex',alignItems:'center',touchAction:'pan-x pan-y pinch-zoom'}}>
        <Box sx={{width:'100%',maxWidth:`min(100%, 1400px, calc((100vh - 80px) * ${ratioOf(view)}))`,m:'auto'}}>{frame(true)}</Box>
      </Box>
    </Dialog>
  </Box>;
}

/** key is unique per slide (the view id, plus its mark when one figure is shown twice with different parts lit); id is the view. */
type Slide={key:string;id:string;view:View;mark?:string};
/** The gallery's slides: each cached image, once per view of it. */
function slidesOf(list:StepView[],refs:string[]){
  return cachedRefs(refs).flatMap<Slide>(ref=>{
    const matching=list.filter(view=>catalog[view.id]?.ref===ref);
    const shared=(view:StepView)=>matching.filter(row=>row.id===view.id).length>1;
    return matching.length?matching.map(view=>({key:shared(view)&&view.mark?`${view.id}#${view.mark}`:view.id,id:view.id,view:catalog[view.id],mark:view.mark})):
      [{key:ref,id:ref,view:{ref,crop:null,marks:[]}}];
  });
}
/** The first photo's file, for a thumbnail (home feed, round 4 frame C1). */
export function leadPath(list:StepView[],refs:string[]){
  const slide=slidesOf(list,refs)[0];
  return slide?manifest[slide.view.ref]?.path??undefined:undefined;
}
/** The gallery's slide count and the width over height of its tallest slide (the height the gallery keeps). */
export function gallerySize(list:StepView[],refs:string[]){
  const slides=slidesOf(list,refs);
  return {count:slides.length,ratio:slides.length?Math.min(...slides.map(slide=>ratioOf(slide.view))):undefined};
}
const dark={bgcolor:'rgba(0,0,0,.6)',color:'#fff','&:hover':{bgcolor:'rgba(0,0,0,.78)'}} as const;
const touchControl={width:48,height:48};

/**
 * The step's images in one gallery. Swipe, the arrows or the dots move between them. The caption names the spotlit or tapped part,
 * or the figure's legend; tap an image for full screen with zoom.
 */
export function StepViews({list,refs,notes,variant,overlay,show,clips=[],lines=[],chapters,refSteps={}}:{list:StepView[];refs:string[];notes?:Record<string,string>;
  /** The screen's checklist lines, the video's chapters. */chapters?:readonly {label:string;from?:readonly string[]}[];
  /** The screen's video clips: Watch step on the lead photo plays them in the frame (docs/STEP-VIDEO-PLAN.md). */clips?:StepClip[];
  /** Checklist lines' photos and the sub-steps they show: Watch step on a photo starts that sub-step's clip. */lines?:{views:string[];from:string[]}[];
  /** A photo outside the lines (a comparison gallery or research photo): the sub-step it belongs to. */refSteps?:Record<string,string>;
  /** Bring this view to the front (a combined screen's checklist line). */show?:{view:string;at:number;label?:string;from?:string[]};
  /** Guided images span the phone width and use arrows and swipe without the dot row. */variant?:'step';
  /** An optional control at the lower corner, away from the spotlit part. */overlay?:ReactNode}){
  const step=variant==='step';
  const slides=slidesOf(list,refs);
  const [index,setIndex]=useState(0);
  const [chosen,setChosen]=useState<Record<string,string|undefined>>({});
  const [missing,setMissing]=useState<string[]>([]);
  const [zoom,setZoom]=useState(0);
  const [watching,setWatching]=useState(false);
  const [clipFailed,setClipFailed]=useState(false);
  const track=useRef<HTMLDivElement>(null);
  const scroller=useRef<HTMLDivElement>(null);
  const swipe=useRef<{x:number;y:number;dy:number}|null>(null);
  const current=slides.length?slides[Math.min(index,slides.length-1)]:undefined;
  // A checklist line asked for its photo: switch now, then move the track to it.
  // A line names a view as id or id#mark; a figure shown once is keyed by its id alone.
  const exact=show?slides.findIndex(slide=>slide.key===show.view):-1;
  const target=exact>=0||!show?exact:slides.findIndex(slide=>slide.id===show.view.split('#')[0]);
  const [lineSelected,setLineSelected]=useState(false);
  const [shown,setShown]=useState(show?.at);
  const [jump,setJump]=useState<{label?:string;at:number}>();
  // A line tapped while the video is open moves the video to that line's chapter; otherwise it shows the line's photo.
  if(show&&show.at!==shown){setShown(show.at);if(watching)setJump({label:show.label,at:show.at});else{setLineSelected(true);if(target>=0)setIndex(target);}}
  useEffect(()=>{
    const box=track.current;
    if(target>=0&&!watching)box?.scrollTo({left:target*box.clientWidth,behavior:'instant'});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[show?.at]);
  const active=current?chosen[current.key]??current.mark:undefined;
  const markMissing=(ref:string)=>setMissing(rows=>rows.includes(ref)?rows:[...rows,ref]);
  // Zoomed in, open on the marked part rather than the top-left corner.
  useEffect(()=>{
    const box=scroller.current,frame=box?.firstElementChild as HTMLElement|null;
    const mark=current?.view.marks.find(row=>row.id===active);
    if(!box||!frame||!mark||zoom<2)return;
    box.scrollTo({left:mark.x*frame.clientWidth-box.clientWidth/2,top:mark.y*frame.clientHeight-box.clientHeight/2});
  },[zoom,active,current]);
  if(!current)return null;
  const many=slides.length>1;
  const video=step&&clips.length>0&&!clipFailed;
  // The clip for the photo on screen: the first line that shows this photo (exactly, then by image), then that line's sub-step.
  const line=lines.find(row=>row.views.includes(current.key))??lines.find(row=>row.views.some(view=>view.split('#')[0]===current.id));
  const selected=lineSelected&&!!show&&(target<0||index===target);
  const steps=selected?show.from??[]:[...(line?.from??[])].reverse();
  if(!selected&&refSteps[current.view.ref])steps.push(refSteps[current.view.ref]);
  const photoKeys=selected&&target<0?[]:[...(active?[`${current.id}#${active}`]:[]),current.key,current.view.ref];
  const keys=selected&&show.label?['line:'+show.label,...photoKeys]:photoKeys;
  // The lead photo plays the screen's footage from the start; another photo or a tapped line starts at its moment.
  const {index:start,seconds}=index===0&&!selected?{index:0,seconds:0}:photoClipStart(clips,keys,steps,selected);
  const go=(to:number)=>{
    setLineSelected(false);
    const next=(to+slides.length)%slides.length;
    const box=track.current;
    // Arrow and dot navigation moves the image and caption together. A smooth scroll emits
    // intermediate positions that the swipe handler would otherwise treat as new selections.
    box?.scrollTo({left:next*box.clientWidth,behavior:'instant'});
    setIndex(next);
    // Moving the carousel stops a playing clip and shows the chosen image.
    setWatching(false);
  };
  const choose=(id:string)=>setChosen(value=>({...value,[current.key]:value[current.key]===id&&id!==current.mark?undefined:id}));
  const asset=manifest[current.view.ref];
  const currentMissing=missing.includes(current.view.ref);
  const photoHeight=step?'min(45svh, 420px)':'min(52vh, 440px)';
  // Every slide gets the tallest slide's height (owner, 2026-12-14): swiping never moves what's below the photos.
  const tallest=Math.min(...slides.map(slide=>ratioOf(slide.view)));
  const mark=current.view.marks.find(row=>row.id===active);
  // The full-screen view's caption.
  const note=notes?.[current.view.ref];
  const caption=mark?<Typography variant="body2" sx={{fontWeight:650}}>{mark.label}</Typography>
    :!current.view.marks.length&&!current.view.legend?.length?<Typography variant="body2">{asset.title}</Typography>:null;
  // On a touch screen the photo swipes and a tap opens it full screen: the arrows and zoom button would only cover it
  // (owner, 2026-12-12). A mouse keeps them.
  const mouseOnly={'@media (pointer: coarse)':{display:'none'}};
  const arrows=(top:string)=>many&&<>
    <IconButton aria-label="Previous image" onClick={event=>{event.stopPropagation();go(index-1);}}
      sx={{position:'absolute',left:6,top,transform:'translateY(-50%)',zIndex:3,...touchControl,...dark,...mouseOnly}}><ChevronLeft/></IconButton>
    <IconButton aria-label="Next image" onClick={event=>{event.stopPropagation();go(index+1);}}
      sx={{position:'absolute',right:6,top,transform:'translateY(-50%)',zIndex:3,...touchControl,...dark,...mouseOnly}}><ChevronRight/></IconButton>
  </>;
  const footer=(slide:Slide,live:boolean)=>{
    const shownAsset=manifest[slide.view.ref];
    if(missing.includes(slide.view.ref))return null;
    const on=live?active:chosen[slide.key]??slide.mark;
    const lit=slide.view.marks.find(row=>row.id===on);
    const slideNote=notes?.[slide.view.ref];
    const slideContext=applicability(shownAsset);
    return <>
      {lit?<Typography variant="body2" sx={{fontWeight:650,display:'flex',gap:.75,alignItems:'baseline'}}>{lit.label}</Typography>
        :!slide.view.marks.length&&!slide.view.legend?.length?<Typography variant="body2" color="text.secondary">{shownAsset.title}</Typography>:null}
      {slideNote&&<Typography variant="body2">{slideNote}</Typography>}
      {!slideNote&&slideContext!=='This model'&&(!step||slideContext==='2017 CR-V FWD example')&&
        <Typography variant="caption" color="text.secondary">{slideContext}</Typography>}
      {!step&&slide.view.marks.length>0&&!slide.mark&&<Box component="ol" sx={{m:0,pl:0,listStyle:'none',display:'flex',gap:.5,overflowX:'auto',scrollbarWidth:'none','&::-webkit-scrollbar':{display:'none'}}}>
        {slide.view.marks.map((row,number)=><Box component="li" key={row.id}>
          <ButtonBase onClick={()=>choose(row.id)} aria-pressed={row.id===on}
            sx={{px:1,py:.5,minHeight:36,whiteSpace:'nowrap',borderRadius:5,border:1,borderColor:'divider',bgcolor:row.id===on?'action.selected':'transparent',fontSize:13,fontWeight:500,gap:.6}}>
            <Box component="span" sx={{fontWeight:800,color:'primary.main'}}>{number+1}</Box>{row.label}
          </ButtonBase>
        </Box>)}
      </Box>}
      {slide.view.legend&&(!step||!lit)&&<Stack gap={.1}>{slide.view.legend.map(line=><Typography key={line} variant="body2">{line}</Typography>)}</Stack>}
    </>;
  };
  return <Stack gap={.75} role="group" aria-roledescription="carousel" aria-label="Reference images">
    <Box sx={{position:'relative',...step&&{mx:{xs:-2,sm:0}}}}>
      <Box ref={track} onScroll={event=>{const box=event.currentTarget;const at=Math.round(box.scrollLeft/box.clientWidth);if(at!==index&&at<slides.length){setLineSelected(false);setWatching(false);setIndex(at);}}}
        sx={{display:'flex',alignItems:'center',width:'100%',aspectRatio:String(tallest),maxHeight:photoHeight,
          overflowX:'auto',overflowY:'hidden',scrollSnapType:'x mandatory',overscrollBehaviorX:'contain',scrollbarWidth:'none',
          '&::-webkit-scrollbar':{display:'none'},borderRadius:step?{xs:0,sm:1.5}:1.5,bgcolor:step?'#000':'action.hover'}}>
        {slides.map((slide,position)=><Box key={slide.key} role="group" aria-roledescription="slide" aria-label={`${position+1} of ${slides.length}`}
          onClick={()=>{if(!missing.includes(slide.view.ref)){go(position);setZoom(1);}}}
          sx={{flex:'0 0 100%',height:'100%',position:'relative',overflow:'hidden',scrollSnapAlign:'center',scrollSnapStop:'always',display:'flex',justifyContent:'center',alignItems:'center',cursor:'zoom-in'}}>
          {/* A slide shorter than the frame sits on its own blurred copy, not on black bars. */}
          {step&&ratioOf(slide.view)>tallest+.02&&!missing.includes(slide.view.ref)&&<Box component="img" aria-hidden alt="" src={manifest[slide.view.ref].path} loading="lazy"
            sx={{position:'absolute',inset:'-10%',width:'120%',height:'120%',objectFit:'cover',filter:'blur(22px) brightness(.72)'}}/>}
          <Box sx={{position:'relative',width:`min(100%, calc(${photoHeight} * ${ratioOf(slide.view)}))`}}>
            <Frame id={slide.id} view={slide.view} focus={slide.mark} active={position===index?active:slide.mark} choose={position===index?choose:undefined}
              failed={missing.includes(slide.view.ref)} onError={()=>markMissing(slide.view.ref)} lazy={position!==index} square={step}/>
          </Box>
        </Box>)}
      </Box>
      {many&&<Box role="group" aria-label="Reference image position" aria-live="polite" aria-atomic
        sx={step?srOnly:{position:'absolute',top:8,left:8,px:1,py:.25,borderRadius:5,fontSize:13,fontWeight:750,...dark}}>{index+1} / {slides.length}</Box>}
      {arrows('50%')}
      {!currentMissing&&<IconButton aria-label={`Full screen: ${asset.title}`} onClick={()=>setZoom(1)}
        sx={{position:'absolute',right:step?8:6,...step?{top:8}:{bottom:6},...touchControl,...dark,...mouseOnly}}><ZoomIn fontSize="small"/></IconButton>}
      {/* The camera takes the lower corner away from the spotlit part; with a clip, Watch step holds the left corner. */}
      {overlay&&<Box sx={{position:'absolute',bottom:12,...mark&&mark.x>.55&&mark.y>.5&&!video?{left:12}:{right:12}}}>{overlay}</Box>}
      {video&&<Box sx={{position:'absolute',bottom:12,left:12}}><WatchButton clips={clips} start={start} seconds={seconds} play={()=>setWatching(true)}/></Box>}
      {video&&watching&&<ClipPlayer clips={clips} lines={chapters} jump={jump} start={start} seconds={seconds} failed={()=>{setWatching(false);setClipFailed(true);}} swipe={many?direction=>go(index+direction):undefined}/>}
    </Box>
    {many&&<Stack direction="row" justifyContent="center" flexWrap="wrap" gap={.25} sx={step?{mt:-.5,mb:-.5}:undefined}>
      {slides.map((slide,position)=><ButtonBase key={slide.key} aria-label={`Image ${position+1} of ${slides.length}`} aria-current={position===index}
        onClick={()=>go(position)} sx={{width:28,height:24,borderRadius:2}}>
        <Box sx={theme=>({width:position===index?18:6,height:6,borderRadius:3,bgcolor:position===index?'text.primary':undefined,transition:'width .2s',
          ...position!==index&&soft('fieldLine')(theme)})}/>
      </ButtonBase>)}
    </Stack>}
    {/* Each slide's caption, note and marks share one grid cell; only the current one shows, and the cell keeps the
        height of the longest so swiping doesn't move the screen below (owner, 2026-12-14). In a step the dots on
        the photo name the parts, so there's no button row; a tapped part's name replaces the legend (owner: the gap under
        the lower-the-car photo "looks dumb"). */}
    <Box sx={{display:'grid'}}>
      {slides.map((slide,position)=>{
        const live=position===index;
        return <Stack key={slide.key} gap={.75} aria-hidden={!live||undefined} inert={!live||undefined}
          sx={{gridArea:'1 / 1',minWidth:0,...!live&&{visibility:'hidden'}}}>{footer(slide,live)}</Stack>;
      })}
    </Box>
    <Dialog fullScreen open={zoom>0} onClose={()=>setZoom(0)} slotProps={{paper:{sx:{bgcolor:'#111'}}}}>
      <Stack direction="row" gap={.5} alignItems="center" sx={{position:'fixed',top:8,right:8,zIndex:2}}>
        {many&&<Box sx={{px:1,py:.25,mr:.5,borderRadius:5,fontSize:13,fontWeight:750,color:'#fff',bgcolor:'rgba(0,0,0,.6)'}}>{index+1} / {slides.length}</Box>}
        <IconButton aria-label="Zoom out" disabled={zoom<=1} onClick={()=>setZoom(zoom-1)} sx={{...touchControl,bgcolor:'rgba(255,255,255,.9)','&:hover':{bgcolor:'#fff'}}}><ZoomOut/></IconButton>
        <IconButton aria-label="Zoom in" disabled={zoom>=4} onClick={()=>setZoom(zoom+1)} sx={{...touchControl,bgcolor:'rgba(255,255,255,.9)','&:hover':{bgcolor:'#fff'}}}><ZoomIn/></IconButton>
        <IconButton aria-label="Close" onClick={()=>setZoom(0)} sx={{...touchControl,bgcolor:'rgba(255,255,255,.9)','&:hover':{bgcolor:'#fff'}}}><Close/></IconButton>
      </Stack>
      {/* At full view a swipe down closes the photo and a swipe sideways changes it, as in a phone's photo viewer. */}
      <Box ref={scroller} onTouchStart={event=>{swipe.current=zoom===1&&event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY,dy:0}:null;}}
        onTouchMove={event=>{const start=swipe.current;if(!start||event.touches.length!==1)return;
          const dy=event.touches[0].clientY-start.y,dx=event.touches[0].clientX-start.x;
          if(dy>0&&dy>Math.abs(dx)){start.dy=dy;event.currentTarget.style.transform=`translateY(${dy}px)`;event.currentTarget.style.opacity=String(Math.max(.4,1-dy/400));}}}
        onTouchEnd={event=>{const start=swipe.current;swipe.current=null;if(!start)return;
          const target=event.currentTarget;target.style.transform='';target.style.opacity='';
          const dx=(event.changedTouches[0]?.clientX??start.x)-start.x;
          if(start.dy>90)setZoom(0);else if(many&&Math.abs(dx)>60&&start.dy<30)go(index+(dx<0?1:-1));}}
        sx={{overflow:'auto',width:'100%',height:'100%',display:'flex',alignItems:zoom===1?'center':'flex-start',touchAction:zoom===1?'pinch-zoom':'pan-x pan-y pinch-zoom',transition:'opacity .15s'}}>
        <Box sx={{width:`${zoom*100}%`,maxWidth:zoom===1?`min(100%, 1400px, calc((100vh - 120px) * ${ratioOf(current.view)}))`:'none',m:zoom===1?'auto':0,flex:'0 0 auto'}}>
          <Frame key={current.key} id={current.id} view={current.view} focus={current.mark} active={active} choose={choose}
            failed={currentMissing} onError={()=>markMissing(current.view.ref)}/>
        </Box>
      </Box>
      {zoom===1&&many&&<Box sx={{position:'fixed',inset:0,pointerEvents:'none','& > *':{pointerEvents:'auto'}}}>
        <IconButton aria-label="Previous image" onClick={()=>go(index-1)} sx={{position:'absolute',left:6,top:'50%',transform:'translateY(-50%)',...touchControl,...dark}}><ChevronLeft/></IconButton>
        <IconButton aria-label="Next image" onClick={()=>go(index+1)} sx={{position:'absolute',right:6,top:'50%',transform:'translateY(-50%)',...touchControl,...dark}}><ChevronRight/></IconButton>
      </Box>}
      {(caption||note)&&<Box sx={{position:'fixed',left:0,right:0,bottom:0,px:2,py:1.25,bgcolor:'rgba(0,0,0,.85)',color:'#fff','& .MuiTypography-root':{color:'#fff'}}}>
        {caption}
        {note&&<Typography variant="caption">{note}</Typography>}
      </Box>}
    </Dialog>
  </Stack>;
}
