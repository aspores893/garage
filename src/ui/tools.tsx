'use client';
import { BrandTitle } from './brand';
// Tools and parts as a list the owner can scan, each tool with the owner's own photo (owner, 2026-12-12): tap a tool
// to see it large and to add or replace its photo. One photo per tool name, shared by both cars and every job.
import { useRef,useState,type ReactNode } from 'react';
import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query';
import { ChevronRight,Inventory2Outlined,PhotoCameraOutlined } from '@mui/icons-material';
import { Box,Button,ButtonBase,Stack,Typography } from '@mui/material';
import { toolKey,type ToolPhoto } from '../domain/model';
import { request } from './api';
import { Message } from './common';
import { Sheet,SheetActions } from './sheet';
import { soft } from './theme';
import { rowLine } from './group';
import { ToolIcon } from './tool-icons';

export function useToolPhotos(){
  const query=useQuery({queryKey:['tool-photos'],queryFn:()=>request<ToolPhoto[]>('tools/photos'),staleTime:60_000});
  const byTool=new Map((query.data??[]).map(photo=>[toolKey(photo.tool),photo]));
  return (name:string)=>byTool.get(toolKey(name));
}

/** A 48 px square: the owner's photo of the tool, else its product's photo, else its drawing. Without a tool name it's a part. */
export function ToolThumb({name,photo,stockPhoto}:{name?:string;photo?:ToolPhoto;stockPhoto?:string}){
  return <Box sx={theme=>({width:48,height:48,flex:'none',borderRadius:'11px',overflow:'hidden',display:'grid',placeItems:'center',
    color:'text.secondary',...soft('primarySoft')(theme)})}>
    {photo?<Box component="img" src={`/api/file/${photo.id}/thumb`} alt="" sx={{width:'100%',height:'100%',objectFit:'cover'}}/>:
      stockPhoto?<Box component="img" src={stockPhoto} alt="" sx={{width:48,height:48,p:"3px",bgcolor:"white",objectFit:"contain"}}/>:name?<Box sx={{width:48}}><ToolIcon name={name}/></Box>:<Inventory2Outlined sx={{fontSize:22}}/>}
  </Box>;
}

const rowSx={display:'flex',alignItems:'center',gap:1.5,width:'100%',minHeight:64,py:1,px:'var(--row-inset,16px)',textAlign:'left',justifyContent:'flex-start',
  ...rowLine('calc(var(--row-inset,16px) + 60px)')} as const;
const headSx={fontSize:14,fontWeight:650,color:'text.secondary',pt:'14px',pb:'4px',px:{xs:2,sm:0}} as const;

/** One tappable tool row. `trailing` replaces the chevron (Prepare's "Have it"); `extra` sits under the photo in its sheet
 * (the garage equipment details), and `open` replaces the sheet (an inventory item's own sheet). */
export function ToolRow({name,label=name,brand,detail,trailing,stockPhoto,extra,open:openOwn,products=false}:{name:string;label?:string;brand?:string;stockPhoto?:string;detail?:ReactNode;trailing?:ReactNode;
  extra?:(close:()=>void)=>ReactNode;open?:()=>void;products?:boolean}){
  const photoOf=useToolPhotos();
  const [open,setOpen]=useState(false);
  const photo=photoOf(name);
  return <>
    <Box sx={{...rowSx,pr:trailing?'var(--row-end,8px)':'var(--row-inset,16px)'}}>
      <ButtonBase onClick={()=>openOwn?openOwn():setOpen(true)} aria-label={extra||openOwn?label:`${label}, ${photo?'see your photo':stockPhoto?'see photo':'add a photo'}`}
        sx={{display:'flex',alignItems:'center',gap:1.5,flex:1,minWidth:0,minHeight:48,justifyContent:'flex-start',textAlign:'left',borderRadius:1}}>
        <ToolThumb name={name} photo={photo} stockPhoto={stockPhoto}/>
        <Box flex={1} minWidth={0}>
          <Typography sx={{fontSize:16,fontWeight:600,lineHeight:1.3}}><BrandTitle brand={brand}>{label}</BrandTitle></Typography>
          {detail&&<Typography sx={{fontSize:14,color:'text.secondary'}}>{detail}</Typography>}
        </Box>
        {!trailing&&<ChevronRight sx={{color:'text.secondary',fontSize:20}}/>}
      </ButtonBase>
      {trailing}
    </Box>
    {!openOwn&&<ToolSheet name={name} stockPhoto={stockPhoto} photo={photo} products={products} open={open} close={()=>setOpen(false)}>{extra?.(()=>setOpen(false))}</ToolSheet>}
  </>;
}

export function PartRow({name}:{name:string}){
  return <Box sx={rowSx}><ToolThumb/><Typography sx={{fontSize:16,fontWeight:600,lineHeight:1.3}}>{name}</Typography></Box>;
}

/** A step's tools and parts, each on its own row under its heading. */
export function StepKit({tools,parts}:{tools:string[];parts:string[]}){
  if(!tools.length&&!parts.length)return null;
  return <Box sx={{mx:{xs:-2,sm:0}}}>
    {tools.length>0&&<Box component="section" aria-label="Tools">
      <Typography component="h2" sx={headSx}>Tools</Typography>
      {tools.map(name=><ToolRow key={name} name={name}/>)}
    </Box>}
    {parts.length>0&&<Box component="section" aria-label="Parts">
      <Typography component="h2" sx={headSx}>Parts</Typography>
      {parts.map(name=><PartRow key={name} name={name}/>)}
    </Box>}
  </Box>;
}

/** The tool large, with Add, Replace and Remove for the owner's photo. */
/** `products`: the tool's own products list their photos in `children`, so an empty tool photo shows nothing. */
function ToolSheet({name,photo,open,close,stockPhoto,products,children}:{name:string;stockPhoto?:string;photo?:ToolPhoto;products?:boolean;open:boolean;close:()=>void;children?:ReactNode}){
  const client=useQueryClient();
  const input=useRef<HTMLInputElement>(null);
  const refresh=()=>client.invalidateQueries({queryKey:['tool-photos']});
  const upload=useMutation({mutationFn:(file:File)=>{
    const form=new FormData();
    form.set('id',crypto.randomUUID());form.set('tool',name);form.set('file',file);
    return request<ToolPhoto>('tools/photos','POST',form);
  },onSuccess:refresh});
  const remove=useMutation({mutationFn:(id:string)=>request(`tools/photos/${id}`,'DELETE'),onSuccess:refresh});
  const busy=upload.isPending||remove.isPending;
  return <Sheet open={open} close={close} name="tool" title={name}
    actions={products&&!photo?undefined:<SheetActions>
      {photo&&<Button color="inherit" disabled={busy} onClick={()=>remove.mutate(photo.id)}>Remove photo</Button>}
      <Button variant={photo?'outlined':'contained'} startIcon={<PhotoCameraOutlined/>} disabled={busy} onClick={()=>input.current?.click()}>
        {photo?'Replace photo':'Add photo'}
      </Button>
    </SheetActions>}>
    <input ref={input} type="file" accept="image/*" hidden onChange={event=>{
      const file=event.target.files?.[0];event.target.value='';
      if(file)upload.mutate(file);
    }}/>
    {photo?<Box component="img" src={`/api/file/${photo.id}/medium`} alt={`Your ${name.toLowerCase()}`}
      sx={{display:'block',width:'100%',maxHeight:'60vh',objectFit:'contain',borderRadius:2,bgcolor:'action.hover'}}/>:
      stockPhoto?<Box component="img" src={stockPhoto} alt={name} sx={{display:'block',width:'100%',maxHeight:'55vh',objectFit:'contain',borderRadius:2,bgcolor:'white'}}/>:
      products?null:<Stack alignItems="center" justifyContent="center"  gap={1} sx={theme=>({height:180,borderRadius:2,color:'text.secondary',...soft('primarySoft')(theme)})}>
        <Box aria-hidden sx={{width:104}}><ToolIcon name={name}/></Box>
        <Typography>No photo yet</Typography>
      </Stack>}
    <Stack direction="row" alignItems="center" gap={1} sx={{mt:1}}>
      {busy&&<Typography role="status" variant="body2" color="text.secondary">{upload.isPending?'Saving photo…':'Removing…'}</Typography>}
    </Stack>
    <Message error={upload.error??remove.error}/>
    {children}
  </Sheet>;
}
