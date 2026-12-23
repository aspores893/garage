'use client';
// The Photos view in History (owner, 2026-12-23): every photo on the visit it was taken in, under its job. The grouping is
// src/domain/photo-gallery.ts; the visit's name opens the visit, a photo opens large with the ones before and after it.
import { useEffect,useId,useRef,useState } from 'react';
import { appear,Held,useArrival,withTransition } from './motion';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft,ChevronRight,Close,PhotoLibraryOutlined,PriorityHigh,SearchOff,SpeedOutlined } from '@mui/icons-material';
import { Box,Button,ButtonBase,Dialog,IconButton,Stack,Typography } from '@mui/material';
import { conditions,type Photo,type Session } from '../domain/model';
import { filterGallery,photoGallery,type GalleryGroup,type GalleryItem } from '../domain/photo-gallery';
import { request,type Overview } from './api';
import { Empty,Message } from './common';
import { cardSx,JobThumb } from './group';
import { Loading } from './loading';
import { visitMiles,visitSummary } from './history-visit';
import { draftTitle } from './journey-steps';
import { pushSheet,sheetOnTop } from './nav';
import { shortDate,useNeeds } from './needs';

const page=12;
const whenOf=(group:GalleryGroup)=>group.session?`${shortDate(group.date)}, ${group.session.status==='draft'?'in progress':visitMiles(group.session.work.odometer)}`:shortDate(group.date);
type Shown=GalleryItem&{job:string;when:string};

export function VisitGallery({data,query,clear,open}:{data:Overview;query:string;clear:()=>void;open:(row:Session)=>void}){
  const car=data.vehicle.id;
  const photos=useQuery({queryKey:['photos',car,'all'],queryFn:()=>request<Photo[]>(`vehicle/${car}/gallery`)});
  const minder=useNeeds(car).data?.minder;
  const titleOf=(group:GalleryGroup)=>!group.session?'Dashboard':group.session.status==='draft'?draftTitle(group.session,minder):visitSummary(group.session);
  const [count,setCount]=useState(page);
  const [large,setLarge]=useState<string|null>(null);
  const arrival=useArrival(photos.isPending);
  if(photos.isPending)return <Loading label="Loading photos"/>;
  if(photos.error)return <Message error={photos.error}/>;
  const groups=filterGallery(photoGallery(data.sessions,photos.data,data.readingPhotos??[]),query,group=>titleOf(group)+' '+whenOf(group));
  if(!groups.length)return query?<Empty icon={<SearchOff/>} title="No matches" action={<Button onClick={clear}>Clear search</Button>}/>
    :<Empty icon={<PhotoLibraryOutlined/>} title="No photos yet"/>;
  const shown=groups.slice(0,count);
  const all:Shown[]=shown.flatMap(group=>group.jobs.flatMap(job=>job.items.map(item=>({...item,job:job.title,when:whenOf(group)}))));
  return <Stack gap={2} sx={arrival}>
    {shown.map(group=>{
      const {session}=group,name=<>
        <Box flex={1} minWidth={0} sx={{overflowWrap:'anywhere'}}>
          <Typography component="h2" sx={{fontSize:17,fontWeight:700,lineHeight:1.3}}>{titleOf(group)}</Typography>
          <Typography sx={{fontSize:14,color:'text.secondary',mt:.25}}>{whenOf(group)}</Typography>
        </Box>
        {session&&<ChevronRight aria-hidden sx={{color:'text.secondary',mr:-.75}}/>}
      </>;
      const heading={width:'100%',minHeight:64,px:2,py:1.5,gap:1.5,justifyContent:'flex-start',textAlign:'left',display:'flex',alignItems:'center'} as const;
      return <Box component="section" key={group.key} aria-label={`${titleOf(group)}, ${whenOf(group)}`} sx={cardSx}>
        {session?<ButtonBase onClick={()=>open(session)} sx={heading}>{name}</ButtonBase>:<Box sx={heading}>{name}</Box>}
        <Stack gap={2.5} sx={{px:2,pb:2,pt:.5}}>
          {group.jobs.map(job=><Box key={job.key}>
            {session&&<Stack direction="row" alignItems="center" gap={1.25} mb={1.25}>
              {job.task?<JobThumb vehicle={car} task={job.task} size={32}/>:<Box aria-hidden sx={{width:32,height:32,borderRadius:'7px',display:'grid',placeItems:'center',bgcolor:'action.hover',color:'text.secondary'}}>
                {job.key==='dashboard'?<SpeedOutlined sx={{fontSize:19}}/>:<PhotoLibraryOutlined sx={{fontSize:19}}/>}</Box>}
              <Typography component="h3" sx={{fontSize:15,fontWeight:650}}>{job.title}</Typography>
            </Stack>}
            <Box component="ul" sx={{m:0,p:0,listStyle:'none',display:'grid',gridTemplateColumns:{xs:'repeat(3,minmax(0,1fr))',sm:'repeat(5,minmax(0,1fr))'},columnGap:1,rowGap:1.5}}>
              {job.items.map(item=><Box component="li" key={item.id}>
                <ButtonBase aria-label={`Open photo: ${[item.caption||job.title,item.finding&&conditions[item.finding].label].filter(Boolean).join(', ')}`} onClick={()=>setLarge(item.id)}
                  sx={{display:'block',width:'100%',textAlign:'left',borderRadius:'11px'}}>
                  <Box sx={{position:'relative',aspectRatio:'1',borderRadius:'11px',overflow:'hidden',bgcolor:'action.hover','&::after':{content:'""',position:'absolute',inset:0,borderRadius:'inherit',border:'1px solid',borderColor:'divider'}}}>
                    <Box component="img" loading="lazy" src={`/api/file/${item.id}/thumb`} alt="" sx={{display:'block',width:'100%',height:'100%',objectFit:'cover'}}/>
                    {item.finding&&<Box aria-hidden sx={{position:'absolute',right:6,bottom:6,width:22,height:22,borderRadius:'50%',display:'grid',placeItems:'center',color:'#fff',
                      bgcolor:item.finding==='red'?'#ac303c':'#a15805',border:'2px solid #fff'}}>{item.finding==='red'?<Close sx={{fontSize:14}}/>:<PriorityHigh sx={{fontSize:14}}/>}</Box>}
                  </Box>
                  {item.caption&&<Typography component="span" sx={{display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',mt:.75,fontSize:13,lineHeight:1.3,color:'text.secondary'}}>{item.caption}</Typography>}
                </ButtonBase>
              </Box>)}
            </Box>
          </Box>)}
        </Stack>
      </Box>;
    })}
    {groups.length>count&&<Button onClick={()=>withTransition(()=>setCount(count+page),'swap')} sx={{alignSelf:'center'}}>Show older photos</Button>}
    <LargePhoto photos={all} id={large} go={setLarge} close={()=>setLarge(null)}/>
  </Stack>;
}

/** One photo at full size: arrows or a sideways swipe change it, a swipe down or the phone's Back closes it. */
function LargePhoto({photos,id,go,close}:{photos:Shown[];id:string|null;go:(id:string)=>void;close:()=>void}){
  const sheet=useId();
  const index=photos.findIndex(photo=>photo.id===id),photo=photos[index],open=!!photo;
  const closeRef=useRef(close),from=useRef<{x:number;y:number}|null>(null);
  useEffect(()=>{closeRef.current=close;});
  useEffect(()=>{
    if(!open)return;
    pushSheet('photo',sheet);
    const pop=()=>{if(!sheetOnTop(sheet))closeRef.current();};
    window.addEventListener('popstate',pop);
    return ()=>{window.removeEventListener('popstate',pop);if(sheetOnTop(sheet))window.history.back();};
  },[open,sheet]);
  const move=(by:number)=>{const next=photos[index+by];if(next)go(next.id);};
  const arrow={position:'absolute',top:'50%',transform:'translateY(-50%)',width:48,height:48,color:'#fff',bgcolor:'rgba(0,0,0,.6)','&:hover':{bgcolor:'rgba(0,0,0,.78)'},'&.Mui-disabled':{display:'none'}} as const;
  return <Dialog fullScreen open={open} onClose={close} aria-label="Photo" slotProps={{paper:{sx:{bgcolor:'#111',color:'#fff'}}}}
    onKeyDown={event=>{if(event.key==='ArrowLeft')move(-1);if(event.key==='ArrowRight')move(1);}}>
    <Held open={open}>{photo&&<Stack sx={{height:'100%'}}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{minHeight:56,pl:2,pr:.5,pt:'env(safe-area-inset-top)'}}>
        <Typography sx={{fontSize:14,fontWeight:650,fontVariantNumeric:'tabular-nums'}}>{index+1} of {photos.length}</Typography>
        <IconButton aria-label="Close" color="inherit" onClick={close}><Close/></IconButton>
      </Stack>
      <Box sx={{position:'relative',flex:1,minHeight:0,touchAction:'pinch-zoom'}}
        onTouchStart={event=>{from.current=event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;}}
        onTouchEnd={event=>{const start=from.current;from.current=null;if(!start)return;
          const dx=event.changedTouches[0].clientX-start.x,dy=event.changedTouches[0].clientY-start.y;
          if(dy>90&&dy>Math.abs(dx))close();else if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy))move(dx<0?1:-1);}}>
        <Box component="img" key={photo.id} src={`/api/file/${photo.id}/full`} alt={photo.caption||photo.job} sx={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',...appear}}/>
        <IconButton aria-label="Previous photo" disabled={index===0} onClick={()=>move(-1)} sx={{...arrow,left:8}}><ChevronLeft/></IconButton>
        <IconButton aria-label="Next photo" disabled={index===photos.length-1} onClick={()=>move(1)} sx={{...arrow,right:8}}><ChevronRight/></IconButton>
      </Box>
      <Box sx={{px:2,pt:1.5,pb:'max(16px, env(safe-area-inset-bottom))',overflowWrap:'anywhere'}}>
        <Typography sx={{fontSize:16,fontWeight:650,lineHeight:1.35}}>{photo.caption||photo.job}</Typography>
        <Typography sx={{fontSize:14,color:'#c9ccd1',mt:.25}}>{[photo.caption&&photo.job,photo.when].filter(Boolean).join(', ')}</Typography>
        {photo.finding&&<Typography sx={{fontSize:14,fontWeight:650,mt:.5,color:photo.finding==='red'?'#ff98a2':'#ffc284'}}>{conditions[photo.finding].label}</Typography>}
        {photo.notes&&photo.notes!==photo.caption&&<Typography sx={{fontSize:15,mt:.75}}>{photo.notes}</Typography>}
      </Box>
    </Stack>}</Held>
  </Dialog>;
}
