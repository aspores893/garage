'use client';
import { Alert,Box,Button,ButtonBase,Chip,Collapse,Dialog,DialogActions,DialogContent,DialogTitle,IconButton,InputAdornment,InputBase,Menu,MenuItem,Paper,Stack,TextField,ToggleButton,ToggleButtonGroup,Typography } from '@mui/material';
import { Check, CheckCircleOutline, ChevronRight, Close, ConstructionOutlined, EditNoteOutlined, ErrorOutline, ExpandMore, MoreVert, PhotoCameraOutlined, RemoveCircleOutline, ReportProblemOutlined, WarningAmberRounded } from '@mui/icons-material';
import { torqueText } from '../domain/units';
import {ZodError} from 'zod';
import {inputError} from '../domain/input-errors';
import {useId,useRef,useState,type ReactNode,type Ref} from 'react';
import { Held,smoothScroll } from './motion';
import { soft,type } from './theme';
import { conditions,type Condition } from '../domain/model';

/** A page's one action, right-aligned under the top bar (the bar carries the title). */
export function PageAction({action}:{action?:ReactNode}){
  return action?<Stack direction="row" justifyContent="flex-end" mb={1.5}>{action}</Stack>:null;
}
export function Panel({children,padding=3}:{children:ReactNode;padding?:number}){
  return <Paper variant="outlined" sx={{p:{xs:Math.min(padding,2.25),sm:padding},minWidth:0}}>{children}</Paper>;
}
/** The one disclosure control (UI council M8): a chevron row that opens in place. `small` is for one short, low-priority
 * line at the end of a page (Removed services). */
/**
 * The app's one disclosure control (UI council M8): a chevron row that opens in place. `small` is the quiet variant for
 * one short, low-priority line ("Removed services"). Pass open/toggle to control it from outside.
 */
export function Disclosure({title,count,small=false,defaultOpen=false,open:shown,toggle,icon,children}:{title:ReactNode;count?:number;small?:boolean;defaultOpen?:boolean;
  open?:boolean;toggle?:(open:boolean)=>void;icon?:ReactNode;children:ReactNode}){
  const [own,setOwn]=useState(defaultOpen);
  const open=shown??own;
  const id=useId();
  return <Box sx={small?undefined:{bgcolor:'var(--group-bg, var(--mui-palette-background-paper))',borderRadius:'calc(var(--group-pad, 16px) * 1.25)',px:'var(--group-pad, 16px)',
    borderTop:'1px solid var(--group-line, transparent)',borderBottom:'1px solid var(--group-line, transparent)'}}>
    <ButtonBase aria-expanded={open} aria-controls={id} onClick={()=>{setOwn(!open);toggle?.(!open);}}
      sx={{width:'100%',minHeight:small?44:56,gap:1,justifyContent:'flex-start',textAlign:'left',color:small?'text.secondary':'text.primary'}}>
      {small&&<ChevronRight aria-hidden sx={{fontSize:20,transform:open?'rotate(90deg)':undefined,transition:'transform .15s'}}/>}
      {icon}
      <Typography component="span" sx={{flex:small?undefined:1,fontSize:small?15:16,fontWeight:small?500:650}}>{title}</Typography>
      {count!==undefined&&<Typography component="span" color="text.secondary" sx={{fontSize:small?15:16}}>{count}</Typography>}
      {!small&&<ExpandMore aria-hidden sx={{color:'text.secondary',transform:open?'rotate(180deg)':undefined,transition:'transform .2s'}}/>}
    </ButtonBase>
    <Collapse in={open} unmountOnExit><Box id={id} sx={{pb:small?1:1.5}}>{children}</Box></Collapse>
  </Box>;
}
/** A page or list with nothing in it: its icon, one line and at most one action, centred in the space it leaves. */
export function Empty({title,description,icon,action}:{title:string;description?:string;icon?:ReactNode;action?:ReactNode}){
  return <Stack alignItems="center" textAlign="center" sx={{minHeight:'min(52svh,420px)',justifyContent:'center',px:3,py:4}}>
    {icon&&<Box aria-hidden sx={{display:'grid',placeItems:'center',width:72,height:72,borderRadius:'50%',bgcolor:'action.hover',color:'text.secondary',mb:2,'& svg':{fontSize:34}}}>{icon}</Box>}
    <Typography component="h2" sx={{fontSize:20,fontWeight:700,letterSpacing:'-.01em',lineHeight:1.25}}>{title}</Typography>
    {description&&<Typography color="text.secondary" mt={.5} sx={{maxWidth:300}}>{description}</Typography>}
    {action&&<Box mt={2}>{action}</Box>}
  </Stack>;
}
const icons={green:CheckCircleOutline,yellow:ReportProblemOutlined,red:ErrorOutline,gray:RemoveCircleOutline,na:RemoveCircleOutline};
const palette={green:'success',yellow:'warning',red:'error',gray:'default',na:'default'} as const;
export function ConditionChip({status}:{status:Condition}){
  const Icon=icons[status];
  return <Chip label={conditions[status].label} size="small" icon={<Icon/>} color={palette[status]} variant="outlined"/>;
}
/** A finding's state as a soft pill at the end of a row (mockup r3 10, 11): Monitor or Needs service. */
export function FindingChip({status}:{status:'yellow'|'red'}){
  const Icon=status==='red'?ErrorOutline:WarningAmberRounded;
  return <Box component="span" sx={theme=>({display:'inline-flex',alignItems:'center',gap:.5,flexShrink:0,px:1,py:.4,borderRadius:'8px',fontSize:14,fontWeight:650,whiteSpace:'nowrap',
    color:status==='red'?'error.main':'warning.main',...soft(status==='red'?'errorSoft':'warnSoft')(theme)})}>
    <Icon aria-hidden sx={{fontSize:17}}/>{conditions[status].label}
  </Box>;
}
export function Message({error}:{error:unknown}){
  if(!error)return null;
  return <Alert severity="error">{error instanceof ZodError?inputError(error):error instanceof Error?error.message:String(error)}</Alert>;
}
export function NumberField({label,value,set,unit,min=0,max=2_000_000,decimal=false,compact=false,disabled=false,enterKeyHint='done',helperText,autoFocus}:{label:string;value:number|null;set:(value:number|null)=>void;unit?:string;min?:number;max?:number;decimal?:boolean;compact?:boolean;disabled?:boolean;enterKeyHint?:'done'|'next';helperText?:string;autoFocus?:boolean}){
  const accessibleLabel=unit?`${label} (${unit})`:label;
  return <TextField label={compact?label:accessibleLabel} disabled={disabled} helperText={helperText} autoFocus={autoFocus} type="number" value={value??''} onChange={event=>{
    const value=event.target.value;
    set(value===''?null:Number(value));
  }} slotProps={{htmlInput:{min,max,step:decimal?'any':1,inputMode:decimal?'decimal':'numeric',enterKeyHint,'aria-label':compact?accessibleLabel:undefined},
    inputLabel:compact?{shrink:true}:undefined,
    input:compact&&unit?{endAdornment:<InputAdornment position="end">{unit}</InputAdornment>}:undefined}}
    sx={compact?{'& .MuiOutlinedInput-root':{minHeight:52}}:undefined}/>;
}
export function Confirm({open,title,text,close,confirm,busy,action='Remove',dismiss='Cancel',error}:{open:boolean;title:string;text?:string;close:()=>void;confirm:()=>void;busy?:boolean;action?:string;dismiss?:string;error?:unknown}){
  const id=useId();
  return <Dialog open={open} onClose={close} aria-labelledby={`${id}-title`} aria-describedby={text?`${id}-description`:undefined}
    slotProps={{paper:{sx:open?undefined:{pointerEvents:'none'}}}}><Held open={open}>
    <DialogTitle id={`${id}-title`}>{title}</DialogTitle>
    {(text||!!error)&&<DialogContent><Stack gap={1.5}>
      {text&&<Typography id={`${id}-description`}>{text}</Typography>}
      <Message error={error}/>
    </Stack></DialogContent>}
    <DialogActions><Button onClick={close}>{dismiss}</Button><Button onClick={confirm} color="error" disabled={busy}>{action}</Button></DialogActions></Held>
  </Dialog>;
}
export function TaskIcon({category}:{category:string}){
  return <Box sx={{width:42,height:42,borderRadius:2,bgcolor:'action.hover',display:'grid',placeItems:'center',flexShrink:0}}><ConstructionOutlined color="primary" fontSize="small" titleAccess={category}/></Box>;
}

/** A large tabular value: a spec, target or timer. last is the previous reading, shown beneath. */
export function Reading({label,value,unit,last}:{label:string;value:ReactNode;unit?:string;last?:ReactNode}){
  return <Box>
    <Typography component="div" color="text.secondary" sx={type.label}>{label}</Typography>
    <Typography component="div" sx={type.reading}>{value}{unit&&<Box component="span" sx={{fontSize:16,fontWeight:600,ml:.5}}>{unit}</Box>}</Typography>
    {last!=null&&<Typography component="div" variant="body2" color="text.secondary">{last}</Typography>}
  </Box>;
}

/** Two to four exclusive choices as large chips, with no initial value. */
export function ChoiceChips<T extends string>({label,value,options,set,disabled}:{label:string;value:T|null;options:readonly {value:T;label:ReactNode}[];set:(value:T|null)=>void;disabled?:boolean}){
  return <ToggleButtonGroup exclusive aria-label={label} value={value} disabled={disabled} onChange={(_event,next:T|null)=>set(next)}
    sx={{flexWrap:'wrap',gap:1,'& .MuiToggleButtonGroup-grouped':{minHeight:48,minWidth:48,px:{xs:1.25,sm:2},borderRadius:'24px !important',border:1,borderColor:'divider',m:0}}}>
    {options.map(option=><ToggleButton key={option.value} value={option.value}>{option.label}</ToggleButton>)}
  </ToggleButtonGroup>;
}

/**
 * A joined three- or four-way choice (mockup frame 10 condition rows), with no initial value. Tapping the chosen
 * segment again clears it.
 */
type SegmentTone='primary'|'warning'|'error'|'neutral';
const segmentFill:Record<Exclude<SegmentTone,'neutral'>,'primarySoft'|'warnSoft'|'errorSoft'>={primary:'primarySoft',warning:'warnSoft',error:'errorSoft'};
export function Segmented<T extends string>({label,value,options,set,disabled,fit}:{label:string;value:T|null;
  /** With an icon, the icon sits over a one-line label and the chosen segment takes its tone (mockup r3 .vd3). */
  options:readonly {value:T;label:ReactNode;icon?:ReactNode;tone?:SegmentTone}[];
  set:(value:T|null)=>void;disabled?:boolean;
  /** Segments as wide as their words (long labels wrap between words, never inside one). */fit?:boolean}){
  const iconic=options.some(option=>option.icon);
  return <ToggleButtonGroup exclusive fullWidth aria-label={label} value={value} disabled={disabled} onChange={(_event,next:T|null)=>set(next)}
    sx={theme=>({mt:.75,borderRadius:'12px','& .MuiToggleButtonGroup-grouped':{minHeight:iconic?62:48,minWidth:0,flex:fit&&!iconic?'1 1 auto':1,px:fit?.75:{xs:.5,sm:1.25},
      textAlign:'center',overflowWrap:fit?'normal':'anywhere',fontSize:{xs:14,sm:15},lineHeight:1.25,fontWeight:600,textTransform:'none',
      color:'text.secondary',...soft('fieldLine','borderColor')(theme),
      '&.Mui-selected,&.Mui-selected:hover':{...soft('primarySoft')(theme),color:'text.primary',fontWeight:700}},
      '& .MuiToggleButtonGroup-firstButton':{borderRadius:'12px 0 0 12px'},'& .MuiToggleButtonGroup-lastButton':{borderRadius:'0 12px 12px 0'}})}>
    {options.map(option=>{
      const tone=option.tone;
      return <ToggleButton key={option.value} value={option.value} sx={theme=>({
        ...iconic&&{flexDirection:'column',justifyContent:'flex-start',gap:.5,py:1,px:.25,fontSize:{xs:options.length>3?'min(12.5px,3.15vw)':'min(13px,3.45vw)',sm:14.5},letterSpacing:{xs:'-.1px',sm:0},lineHeight:1.2,overflowWrap:'normal','& svg':{fontSize:20,opacity:.7,flex:'none'}},
        ...tone&&{'&&.Mui-selected,&&.Mui-selected:hover':{fontWeight:750,'& svg':{opacity:1},
          ...tone==='neutral'?{bgcolor:'action.selected',color:'text.primary'}:{color:`${tone}.main`,...soft(segmentFill[tone])(theme)}}}})}>
        {option.icon}{option.label}
      </ToggleButton>;})}
  </ToggleButtonGroup>;
}

const surfaceFinding={clear:'green',monitor:'yellow',stop:'red',unseen:'gray'} as const;
const surfaceLook={clear:[<Check key="i"/>,'primary'],monitor:[<WarningAmberRounded key="i"/>,'warning'],stop:[<Close key="i"/>,'error']} as const;
const surfaceOptions=(['clear','monitor','stop'] as const).map(value=>({value,label:conditions[surfaceFinding[value]].label,icon:surfaceLook[value][0],tone:surfaceLook[value][1]}));
export function SurfaceFinding({label,value,set,readOnly}:{label:string;value:keyof typeof surfaceFinding;
  set:(value:keyof typeof surfaceFinding)=>void;readOnly:boolean}){
  return readOnly
    ? <Box sx={{mt:.75}}><ConditionChip status={surfaceFinding[value]}/></Box>
    : <Segmented label={label} value={value==='unseen'?null:value} options={surfaceOptions} set={next=>set(next??'unseen')}/>;
}

/**
 * A labelled number box with a large value and the last reading beneath (mockup frame 10). grouped shows whole numbers with
 * thousands separators (an odometer: 53,412); suffix sits after the value (15 %).
 */
export function ReadingField({label,unit,value,set,last,disabled,max=2_000_000,decimal=true,grouped=false,suffix,autoFocus}:{label:string;unit?:string;value:number|null;
  set:(value:number|null)=>void;last?:ReactNode;disabled?:boolean;max?:number;decimal?:boolean;grouped?:boolean;suffix?:string;autoFocus?:boolean}){
  const id=useId();
  const shown=grouped?(value===null?'':value.toLocaleString('en-US')):value??'';
  const change=(text:string)=>{
    if(!grouped){set(text===''?null:Number(text));return;}
    const digits=text.replace(/\D/g,'');
    set(digits===''?null:Math.min(Number(digits),max));
  };
  return <Box minWidth={0}>
    <Box component="label" htmlFor={id} sx={theme=>({height:64,display:'flex',flexDirection:'column',justifyContent:'center',px:1.5,borderRadius:'12px',
      border:1,...soft('fieldLine','borderColor')(theme),bgcolor:'background.paper',cursor:'text',opacity:disabled?.6:1,
      '&:focus-within':{borderWidth:2,borderColor:'primary.main',px:'11px'}})}>
      <Typography component="span" sx={{fontSize:12.5,fontWeight:550,color:'text.secondary',lineHeight:1.3}}>{label}</Typography>
      <InputBase id={id} type={grouped?'text':'number'} value={shown} disabled={disabled} autoFocus={autoFocus} onChange={event=>change(event.target.value)}
        endAdornment={suffix&&value!==null?<Box component="span" sx={{fontSize:16,fontWeight:650,color:'text.secondary',ml:.25,flex:'none'}}>{suffix}</Box>:undefined}
        inputProps={{min:0,max,step:decimal?'any':1,inputMode:decimal?'decimal':'numeric',enterKeyHint:'next','aria-label':unit?`${label} (${unit})`:label,
          ...grouped&&{pattern:'[0-9,]*',autoComplete:'off'}}}
        sx={{fontSize:24,fontWeight:750,fontVariantNumeric:'tabular-nums','& input':{p:0,height:30,MozAppearance:'textfield'},
          ...suffix&&value!==null&&{'& input':{p:0,height:30,MozAppearance:'textfield',width:`calc(${String(value).length}ch + 2px)`,flex:'none'}},
          '& input::-webkit-outer-spin-button,& input::-webkit-inner-spin-button':{WebkitAppearance:'none',m:0}}}/>
    </Box>
    {last!=null&&<Typography sx={{fontSize:12.5,color:'text.secondary',mt:.5,pl:.25}}>{last}</Typography>}
  </Box>;
}

/** A date box styled like ReadingField: the value in words ("Today", "Dec 6") over a native date input that opens on tap. */
export function DateBox({label='Date',value,display,set,max}:{label?:string;value:string;display:string;set:(value:string)=>void;max?:string}){
  const id=useId();
  return <Box component="label" htmlFor={id} sx={theme=>({position:'relative',height:64,px:1.5,display:'flex',flexDirection:'column',
    justifyContent:'center',border:1,borderRadius:'12px',bgcolor:'background.paper',...soft('fieldLine','borderColor')(theme),
    '&:focus-within':{outline:'2px solid',outlineColor:'primary.main',outlineOffset:-2},
    '& input':{position:'absolute',inset:0,width:'100%',minWidth:0,opacity:0,cursor:'pointer'},
    '& input:focus':{inset:'auto 0 5px',boxSizing:'border-box',height:32,px:1,opacity:1,color:'text.primary',bgcolor:'background.paper',
      border:0,outline:0,font:'inherit',colorScheme:'light',...theme.applyStyles('dark',{colorScheme:'dark'})}})}>
    <Typography component="span" sx={{fontSize:12.5,fontWeight:550,color:'text.secondary'}}>{label}</Typography>
    <Typography component="span" aria-hidden sx={{fontSize:24,fontWeight:750,lineHeight:'30px'}}>{display}</Typography>
    <input id={id} type="date" aria-label={label} value={value} max={max} onChange={event=>{if(event.target.value)set(event.target.value);}}/>
  </Box>;
}

/** A field group heading: "Tread depth /32 in", with an optional action at the right. */
export function FieldLabel({children,unit,action}:{children:ReactNode;unit?:string;action?:ReactNode}){
  return <Stack direction="row" alignItems="baseline" gap={.75} sx={{mt:2}}>
    <Typography component="h2" sx={{fontSize:15,fontWeight:650}}>{children}</Typography>
    {unit&&<Typography component="span" sx={{fontSize:14,color:'text.secondary'}}>{unit}</Typography>}
    {action&&<Box sx={{ml:'auto'}}>{action}</Box>}
  </Stack>;
}

/** A small round button in a step (mockup .chipbtn). */
export const pillSx={minHeight:44,pl:1.75,pr:2,borderRadius:'22px',border:1,borderColor:'divider',bgcolor:'background.paper',color:'text.primary',fontSize:15,fontWeight:600,
  '& .MuiButton-startIcon':{ml:0,mr:1}} as const;
/** Note and Photos at the end of a step: one row, its edges on the edges of the lines above and the bar below (owner, 2026-12-23). */
export function NotePhotos({noted,notesOpen,toggleNotes,photos,photosOpen,togglePhotos}:{noted:boolean;notesOpen:boolean;toggleNotes:()=>void;
  photos:number;photosOpen:boolean;togglePhotos:()=>void}){
  return <Box sx={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:1,'& > .MuiButton-root':{...pillSx,minHeight:48,borderRadius:'12px'}}}>
    <Button aria-expanded={notesOpen} onClick={toggleNotes} startIcon={<EditNoteOutlined/>}>{noted?'Notes':'Note'}</Button>
    <Button aria-expanded={photosOpen} onClick={togglePhotos} startIcon={<PhotoCameraOutlined/>}>
      Photos{photos>0&&<Box component="span" sx={{ml:.75,color:'text.secondary',fontVariantNumeric:'tabular-nums'}}>{photos}</Box>}
    </Button>
  </Box>;
}

/** Notes or photos that unfold under their button. */
export function Reveal({open,panel,entered,children}:{open:boolean;panel?:Ref<HTMLDivElement>;entered?:()=>void;children:ReactNode}){
  return <Collapse ref={panel} in={open} timeout={200} unmountOnExit onEntered={entered}><Box sx={{pt:1.5}}>{children}</Box></Collapse>;
}
/** A step's photo panel: it unfolds, then comes into view. A photo taken while it's open brings it into view at once. */
export function usePhotoPanel(){
  const [showPhotos,setShowPhotos]=useState(false);
  const photoPanel=useRef<HTMLDivElement>(null);
  const photosShown=()=>photoPanel.current?.scrollIntoView({behavior:smoothScroll(),block:'center'});
  const openPhotos=()=>{if(showPhotos)photosShown();else setShowPhotos(true);};
  const togglePhotos=()=>setShowPhotos(!showPhotos);
  return {showPhotos,photoPanel,photosShown,openPhotos,togglePhotos};
}

/** A full-width row that opens something: optional thumbnail, title, detail and a chevron. */
export function LinkRow({title,detail,thumb,first,onClick}:{title:string;detail?:ReactNode;thumb?:string;/** Leads the page: the line goes below. */first?:boolean;onClick:()=>void}){
  return <ButtonBase onClick={onClick} sx={{width:'100%',minHeight:64,gap:1.5,justifyContent:'flex-start',textAlign:'left',...(first?{bgcolor:'background.paper',borderRadius:'20px',px:2}:{borderTop:1,borderColor:'divider',mt:2}),py:1}}>
    {thumb&&<Box component="img" src={thumb} alt="" sx={{width:56,height:56,borderRadius:'10px',objectFit:'cover',flex:'none'}}/>}
    <Box sx={{flex:1,minWidth:0}}>
      <Typography sx={{fontWeight:600,fontSize:16}}>{title}</Typography>
      {detail&&<Typography sx={{fontSize:14,color:'text.secondary'}}>{detail}</Typography>}
    </Box>
    <ChevronRight sx={{color:'text.secondary'}}/>
  </ButtonBase>;
}

/** A top-bar ⋮ menu. */
export function OverflowMenu({label,items}:{label:string;items:{label:string;action:()=>void}[]}){
  const [anchor,setAnchor]=useState<HTMLElement|null>(null);
  return <>
    <IconButton aria-label={label} aria-haspopup="menu" onClick={event=>setAnchor(event.currentTarget)}><MoreVert/></IconButton>
    <Menu anchorEl={anchor} open={!!anchor} onClose={()=>setAnchor(null)}>
      {items.map(item=><MenuItem key={item.label} onClick={()=>{setAnchor(null);item.action();}}>{item.label}</MenuItem>)}
    </Menu>
  </>;
}

/** "Drain plug: 30 ft-lbs, new washer" as a reading: label, value and the rest. Null for text specs. */
export function specReading(text:string){
  const match=/^([^:\d][^:]*?):?\s+(\d[\d.,–-]*\s*(?:ft[-\u2011]lbs|N·m|US qt|L|mm|qt|%|psi|minutes?)?)\s*(?:\(([^)]*)\))?[,.]?\s*(.*)$/.exec(torqueText(text));
  if(!match)return null;
  const [,label,value,converted,rest]=match;
  const [number,...unit]=value.trim().split(/\s+/);
  // A product name that ends in a number ("Brake Fluid DOT 3", "Coolant Type 2 premix") is a name, not a reading.
  if(!unit.length)return null;
  // A volume given only in liters reads in US quarts first, as the refill amounts do ("1.6 US qt", note "1.5 L").
  if(unit.join(' ')==='L'&&!converted&&/^\d+(\.\d+)?$/.test(number))
    return {label,number:String(Math.round(Number(number)/.946353*10)/10),unit:'US qt',note:[`${number} L`,rest].filter(Boolean).join(', ')};
  return {label,number,unit:unit.join(' '),note:[converted,rest].filter(Boolean).join(', ')};
}
/** One line of the spec table: the name on the left, the value on the right. A name-only spec fills the line; reference amounts stay quiet. */
function SpecRow({text,onClick}:{text:string;onClick?:()=>void}){
  const reading=specReading(text);
  const named=reading?null:/^([^:]{2,60}):\s+(.+)$/.exec(text);
  const reference=/reference|^not\b/i.test(reading?`${reading.label} ${reading.note}`:text);
  // A few words belong with the value ("internal hex", "new washer"); a sentence goes under the name.
  const long=!!reading&&reading.note.length>24;
  const small={fontSize:14,color:'text.secondary',lineHeight:1.35} as const;
  const value={fontSize:17,fontWeight:reference?500:700,color:reference?'text.secondary':'text.primary',lineHeight:1.3,fontVariantNumeric:'tabular-nums'} as const;
  const tap=onClick?{component:ButtonBase,onClick,'aria-haspopup':'dialog' as const}:{};
  return <Box {...tap} sx={{display:'flex',alignItems:'center',justifyContent:'space-between',textAlign:'left',gap:2,width:'100%',minHeight:48,px:'14px',py:1,
    '&:not(:last-child)':{borderBottom:1,borderColor:'divider'}}}>
    {reading||named?<>
      <Box minWidth={0}><Typography sx={{fontSize:15,fontWeight:500,color:'text.secondary',lineHeight:1.35}}>{reading?.label??named![1]}</Typography>
        {long&&<Typography sx={small}>{reading.note[0].toUpperCase()+reading.note.slice(1)}</Typography>}</Box>
      <Box sx={{textAlign:'right',flex:reading?'none':'0 1 auto',minWidth:0,maxWidth:'70%'}}><Typography sx={value}>{reading?[reading.number,reading.unit].filter(Boolean).join('\u00a0'):named![2]}</Typography>
        {!long&&reading?.note&&<Typography sx={small}>{reading.note}</Typography>}</Box>
    </>:<Typography sx={reference?small:value}>{text}</Typography>}
  </Box>;
}
/** A screen's specs as one table, as a service manual prints them (owner, 2026-12-23, replacing the tiles and loose lines). */
export function SpecReadings({specs,open}:{specs:string[];open?:(text:string)=>void}){
  return <Box role="group" aria-label="Specifications" sx={{borderRadius:'14px',border:1,borderColor:'divider',bgcolor:'background.paper',overflow:'hidden'}}>
    {specs.map(text=><SpecRow key={text} text={text} onClick={open&&(()=>open(text))}/>)}
  </Box>;
}

/** A horizontally scrolling chip row fades at the phone's right edge, so a cut-off chip reads as "scrolls" (UI council M5). */
export const chipFade={maskImage:{xs:'linear-gradient(to right,#000 calc(100% - 40px),transparent)',sm:'none'}} as const;
