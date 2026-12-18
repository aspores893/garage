'use client';
// Manual pages (UI overhaul §4.11, mockup frames 05 and 13): a source row with the page thumbnail, and a full-screen
// viewer that opens the cached page image. Pages are rendered locally by scripts/render-manual-pages.mjs; without them
// the row still opens the local PDF at the page.
import { useEffect,useId,useRef,useState } from 'react';
import { ChevronLeft,ChevronRight,Close,OpenInNew } from '@mui/icons-material';
import { Box,ButtonBase,Dialog,IconButton,Stack,Typography } from '@mui/material';
import { manualDocs,manualPageImage,manualPdf,rendered,type ManualCitation } from '../content/manual-pages';
import { pushSheet,sheetOnTop } from './nav';

export function SourceRow({citation,detail,first=true}:{citation:ManualCitation;detail?:string;first?:boolean}){
  const [open,setOpen]=useState(false);
  const [missing,setMissing]=useState(false);
  const name=manualDocs[citation.doc].name;
  return <>
    <ButtonBase onClick={()=>setOpen(true)} aria-label={`${name}, page ${citation.page}`}
      sx={{width:'100%',minHeight:76,gap:1.75,justifyContent:'flex-start',textAlign:'left',borderTop:first?1:0,borderBottom:1,borderColor:'divider'}}>
      <Box aria-hidden sx={{width:44,height:58,borderRadius:'4px',overflow:'hidden',border:1,borderColor:'divider',flex:'none',bgcolor:'#fff'}}>
        {!missing&&<Box component="img" src={manualPageImage(citation)} alt="" loading="lazy" onError={()=>setMissing(true)} sx={{width:'100%',display:'block'}}/>}
      </Box>
      <Box sx={{flex:1,minWidth:0}}>
        <Typography sx={{fontWeight:600}}>{name}</Typography>
        <Typography sx={{fontSize:14,color:'text.secondary'}}>p. {citation.page}{detail?`, ${detail}`:''}</Typography>
      </Box>
      <ChevronRight sx={{color:'text.secondary'}}/>
    </ButtonBase>
    <ManualViewer citation={open?citation:null} close={()=>setOpen(false)}/>
  </>;
}

/** Full-screen page viewer: ✕, the manual's name and its PDF; the page, double-tap to zoom; previous and next page. */
export function ManualViewer({citation,close}:{citation:ManualCitation|null;close:()=>void}){
  const id=useId();
  const open=!!citation;
  const closeRef=useRef(close);
  useEffect(()=>{closeRef.current=close;});
  useEffect(()=>{
    if(!open)return;
    pushSheet('manual',id);
    const pop=()=>{if(!sheetOnTop(id))closeRef.current();};
    window.addEventListener('popstate',pop);
    return ()=>{window.removeEventListener('popstate',pop);if(sheetOnTop(id))window.history.back();};
  },[open,id]);
  return <Dialog fullScreen open={open} onClose={close} aria-labelledby={`${id}-title`}>
    {citation&&<Pages key={citation.doc+citation.page} start={citation} titleId={`${id}-title`} close={close}/>}
  </Dialog>;
}

function Pages({start,titleId,close}:{start:ManualCitation;titleId:string;close:()=>void}){
  const [page,setPage]=useState(start.page);
  const [zoom,setZoom]=useState(1);
  const [missing,setMissing]=useState<number|null>(null);
  const doc=manualDocs[start.doc];
  const at={doc:start.doc,page};
  const go=(step:number)=>{setPage(page+step);setZoom(1);};
  const button={width:56,height:56,borderRadius:'14px',border:1,borderColor:'divider'} as const;
  return <Stack sx={{height:'100%'}}>
    <Stack direction="row" alignItems="center" gap={.5} sx={{minHeight:56,px:.5,pt:'env(safe-area-inset-top)',borderBottom:1,borderColor:'divider',bgcolor:'background.paper'}}>
      <IconButton aria-label="Close" onClick={close}><Close/></IconButton>
      <Typography id={titleId} component="h1" sx={{flex:1,fontSize:20,fontWeight:650}} noWrap>{doc.name}</Typography>
      <IconButton aria-label="Open the PDF" href={manualPdf(at)} target="_blank" rel="noreferrer"><OpenInNew/></IconButton>
    </Stack>
    <Box sx={{flex:1,overflow:'auto',bgcolor:'#2a2e2c',touchAction:'pan-x pan-y pinch-zoom'}}>
      {missing===page?<Stack sx={{p:3,color:'#fff',gap:1}}>
        <Typography>This page isn’t saved on this device.</Typography>
        <Typography component="a" href={manualPdf(at)} target="_blank" rel="noreferrer" sx={{color:'#9fd8b8'}}>Open the PDF at page {page}</Typography>
      </Stack>:<Box component="img" src={manualPageImage(at)} alt={`${doc.name}, page ${page}`} onError={()=>setMissing(page)}
        onDoubleClick={()=>setZoom(zoom===1?2:1)}
        sx={{display:'block',width:`${zoom*100}%`,maxWidth:'none',mx:zoom===1?'auto':0,bgcolor:'#fff',boxShadow:'0 2px 16px rgb(0 0 0 / .5)'}}/>}
    </Box>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{px:2,py:1.5,pb:'max(12px, env(safe-area-inset-bottom))',borderTop:1,borderColor:'divider',bgcolor:'background.paper'}}>
      <IconButton aria-label="Previous page" disabled={!rendered({...at,page:page-1})} onClick={()=>go(-1)} sx={button}><ChevronLeft/></IconButton>
      <Typography sx={{flex:1,textAlign:'center',fontSize:17,fontWeight:650,fontVariantNumeric:'tabular-nums'}}>p. {page}</Typography>
      <IconButton aria-label="Next page" disabled={!rendered({...at,page:page+1})} onClick={()=>go(1)} sx={button}><ChevronRight/></IconButton>
    </Stack>
  </Stack>;
}
