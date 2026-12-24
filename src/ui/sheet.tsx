'use client';
import { useEffect,useId,useRef,type ReactNode } from 'react';
import { Box,IconButton,Stack,SwipeableDrawer,Typography } from '@mui/material';
import { Close } from '@mui/icons-material';
import { Held } from './motion';
import { pushSheet,sheetOnTop } from './nav';
import { track } from './usage';

// Bottom sheet (UI overhaul §5): a grabber, a visible Close, about half the screen and taller when the content needs it.
// Opening pushes a history entry, so the phone's Back gesture closes the sheet; closing any other way pops that entry.
// Swipe-to-open and discovery are off because the iOS edge swipe is Back.
export function Sheet({open,close,title,name,actions,children,labelledBy,fit}:{open:boolean;close:()=>void;title?:ReactNode;
  /** As tall as the content (a video), not half the screen. */fit?:boolean;
  /** Shown in the URL as ?sheet=<name> while open. */name:string;actions?:ReactNode;children:ReactNode;labelledBy?:string}){
  const id=useId();
  const titleId=labelledBy??`${id}-title`;
  const closeRef=useRef(close);
  useEffect(()=>{closeRef.current=close;});
  useEffect(()=>{
    if(!open)return;
    pushSheet(name,id);track('sheet',name,{open:true});
    const pop=()=>{if(!sheetOnTop(id))closeRef.current();};
    window.addEventListener('popstate',pop);
    return ()=>{
      track('sheet',name,{open:false});
      window.removeEventListener('popstate',pop);
      // Closed by a button or a save: remove the entry this sheet pushed.
      if(sheetOnTop(id))window.history.back();
    };
  },[open,name,id]);
  return <SwipeableDrawer anchor="bottom" open={open} onClose={close} onOpen={()=>{}} disableDiscovery disableSwipeToOpen ModalProps={{keepMounted:false}}
    slotProps={{paper:{role:'dialog','aria-modal':true,'aria-labelledby':title?titleId:undefined,sx:{
      borderTopLeftRadius:28,borderTopRightRadius:28,maxHeight:'92svh',minHeight:fit?undefined:'min(50svh, 100%)',mx:'auto',width:'100%',maxWidth:640,'--group-bg':'transparent','--group-pad':'0px','--group-line':'var(--mui-palette-divider)',
      overscrollBehavior:'contain',pb:'env(safe-area-inset-bottom, 0px)',...!open&&{pointerEvents:'none'}}}}}>
    <Held open={open}>
    <Box aria-hidden sx={{width:36,height:4,borderRadius:2,bgcolor:'divider',mx:'auto',mt:'10px',mb:'6px',flex:'none'}}/>
    <Stack direction="row" alignItems="center" gap={1} sx={{pl:2.5,pr:1}}>
      {title&&<Typography id={titleId} component="h2" sx={{flex:1,fontSize:21,fontWeight:700,letterSpacing:'-.01em',lineHeight:1.25}}>{title}</Typography>}
      <IconButton aria-label="Close" onClick={close} sx={{ml:'auto'}}><Close/></IconButton>
    </Stack>
    <Box sx={{px:2.5,pb:2,overflowY:'auto',overscrollBehavior:'contain'}}>{children}</Box>
    {actions&&<Stack direction="row" gap={1.5} sx={{px:2.5,pb:2,pt:1.5,...actionRowSx}}>{actions}</Stack>}
    </Held>
  </SwipeableDrawer>;
}
/** The action row at the end of a sheet's content, for sheets whose actions live inside their form. */
export function SheetActions({children}:{children:ReactNode}){
  return <Stack direction="row" gap={1.5} sx={{pt:2,...actionRowSx}}>{children}</Stack>;
}
// A sheet's buttons share the row equally, at one height, each with a visible edge: a bare text button beside a filled
// one floats inset from the margin and reads as misaligned (owner, 2026-12-12).
const actionRowSx={
  '& > .MuiButton-root':{flex:'1 1 0',minWidth:0,minHeight:48,borderRadius:'24px',whiteSpace:'nowrap',mr:0},
  '& > .MuiButton-text, & > .MuiButton-outlined':{border:'1px solid',borderColor:'color-mix(in srgb, currentColor 40%, transparent)',px:2},
} as const;
