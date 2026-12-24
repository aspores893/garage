'use client';
import { useEffect,useMemo,useState,type ReactNode } from 'react';
import { QueryClient,QueryClientProvider,useQuery,useQueryClient } from '@tanstack/react-query';
import { Alert,Box,Button,ButtonBase,IconButton,ListItemIcon,Menu,MenuItem,Stack,Typography,CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { ArrowBack,KeyboardArrowDown,AutoStoriesOutlined,Close,GarageOutlined,History,Inventory2Outlined,MoreVert,SettingsOutlined,TouchAppOutlined } from '@mui/icons-material';
import { profiles,type Session,type VehicleId,vehicleId } from '../domain/model';
import { ApiError,request,type Overview } from './api';
import { Loading } from './loading';
import { CarChip,CarOption,CarTitle,Dashboard,type Intent,type Screen } from './dashboard';
import { PlanView,type Seed } from './journey';
import { draftTitle } from './journey-steps';
import { needsKey } from './needs';
import { useNav } from './nav';
import { LibraryView } from './planner';
import { appear,installImageFade } from './motion';
import { installProbe } from './probe';
import { HistoryView,Inventory,VehicleSettings } from './records';
import { SessionView } from './session';
import { SnackbarHost } from './snackbar';
import { readSetting,remember } from './storage';
import { BottomSlot,ChromeActionsSlot,ChromeHost,type Chrome } from './task-page';
import { buildTheme,type } from './theme';
import { installUsage,usePlace } from './usage';
import { UsagePage } from './usage-page';

// No tab bar on a phone (round 4 frame C1): home is the feed, search opens the guides, the menu has the rest.
// The desktop rail keeps every page.
const tabs=[{key:'Garage',icon:GarageOutlined},{key:'History',icon:History},{key:'Library',icon:AutoStoriesOutlined}] as const;
const overflow=[{key:'History',icon:History},{key:'Inventory',icon:Inventory2Outlined},{key:'Usage',icon:TouchAppOutlined},{key:'Settings',icon:SettingsOutlined}] as const;
const rail=[...tabs,...overflow.filter(row=>row.key!=='History')];

const retryable=(count:number,error:unknown)=>count<2&&!(error instanceof ApiError&&error.status>=400&&error.status<500);
export function Garage(){
  const [client]=useState(()=>new QueryClient({defaultOptions:{queries:{retry:retryable,staleTime:15000,refetchOnWindowFocus:false},mutations:{retry:false}}}));
  const theme=useMemo(()=>buildTheme(),[]);
  return <ThemeProvider theme={theme} modeStorageKey="garage.theme" defaultMode="system" disableTransitionOnChange><CssBaseline/>
    <QueryClientProvider client={client}><App/></QueryClientProvider>
  </ThemeProvider>;
}
const rememberedCar=()=>vehicleId.safeParse(readSetting('garage.vehicle')).data??null;

function App(){
  const cache=useQueryClient();
  const {nav,ready,navigate,leave}=useNav(rememberedCar);
  const {car:selected,screen,session,visit,job:intent,seed}=nav;
  useEffect(()=>installProbe(),[]);
  useEffect(()=>installUsage(),[]);
  useEffect(()=>installImageFade(),[]);
  useEffect(()=>{if(ready)remember('garage.vehicle',selected);},[ready,selected]);
  useEffect(()=>{
    const changed=(event:StorageEvent)=>{
      if(event.key===`garage.setup.${selected}`)void cache.invalidateQueries({queryKey:['overview',selected]});
    };
    window.addEventListener('storage',changed);
    return ()=>window.removeEventListener('storage',changed);
  },[selected,cache]);
  // Two cars only: load both so switching is instant.
  useEffect(()=>{
    if(!ready)return;
    for(const id of vehicleId.options){
      void cache.prefetchQuery({queryKey:['overview',id],queryFn:()=>request<Overview>('vehicle/'+id)});
      void cache.prefetchQuery({queryKey:needsKey(id),queryFn:()=>request('vehicle/'+id+'/needs')});
    }
  },[ready,cache]);
  const data=useQuery({queryKey:['overview',selected],queryFn:()=>request<Overview>('vehicle/'+selected),enabled:ready});
  const pick=(id:VehicleId)=>navigate({car:id,session:null,visit:null,job:'schedule'},{replace:true});
  const go=(next:Screen,action:Intent='schedule')=>{
    // Choosing the current place again returns it to its start without adding a Back step.
    const same=next===screen&&action===intent&&!session&&!visit&&!seed;
    navigate({screen:next,job:action,seed:null,session:null,visit:null,stamp:nav.stamp+1},{replace:same,top:true});
  };
  const home={screen:'Garage' as Screen,job:'schedule' as Intent,seed:null,session:null,visit:null};
  const replan=(value:Seed)=>{navigate({seed:{value,version:(seed?.version??0)+1},job:'schedule',screen:'Service',session:null,visit:null},{top:true});};
  // A session opened from the plan replaces it: the plan is spent once the draft exists, so Back and Pause land on Garage.
  const open=(row:Session)=>{navigate({screen:row.status==='draft'?'Service':'History',session:row.id,visit:null},{replace:screen==='Service'&&!session,top:true});};
  const refresh=()=>Promise.all([cache.invalidateQueries({queryKey:['overview']}),cache.invalidateQueries({queryKey:needsKey(selected)}),cache.invalidateQueries({queryKey:['fleet']})]);
  const closeSession=()=>{leave(intent==='edit-record'?{session:null,visit:session,job:'schedule'}:{session:null});void refresh();};
  // A session or visit that no longer exists (discarded elsewhere, or an old link) drops out of the URL.
  const missing=!!data.data&&(!!session&&!data.data.sessions.some(item=>item.id===session)||!!visit&&!data.data.sessions.some(item=>item.id===visit));
  useEffect(()=>{if(missing)navigate({session:null,visit:null},{replace:true});},[missing,navigate]);
  const car=profiles[selected].short;
  // A visit names its own steps (session.tsx).
  usePlace('page',!ready||session?null:{label:visit?'Visit record':screen==='Garage'?'Home':screen==='Service'?'Plan':screen,car:selected,screen:visit?'Visit record':screen});

  // The route's default chrome. Sessions and history pages refine it with useChrome.
  const row=session?data.data?.sessions.find(item=>item.id===session):undefined;
  const fallback:Chrome=session?row?.status==='draft'&&row.work.stage==='work'?{kind:'focus',title:draftTitle(row),lead:'close',back:closeSession}
      :{kind:'task',title:row?row.status==='draft'?draftTitle(row):'Service record':'',subtitle:car,back:closeSession}
    :visit?{kind:'task',title:'Visit',subtitle:car,back:()=>leave({visit:null})}
    :screen==='Service'?{kind:'task',title:'Plan',back:()=>leave(home)}
    :screen==='Inventory'||screen==='Settings'||screen==='History'||screen==='Usage'?{kind:'task',title:screen,carSwitch:screen==='History'||screen==='Settings',back:()=>leave(home)}
    :screen==='Library'?{kind:'task',title:'Library',back:()=>leave(home)}
    :{kind:'primary',title:screen};

  const page=!ready||data.isPending?<Loading shape={session?'step':screen==='Garage'?'home':'list'} label="Loading"/>:data.error?<Alert severity="error" action={<Button onClick={()=>data.refetch()}>Retry</Button>}>{data.error.message}</Alert>:
    session?<SessionView key={session} id={session} data={data.data} close={closeSession} editOnOpen={intent==='edit-record'} home={()=>{go('Garage');void refresh();}} replan={replan} refresh={refresh}/>:
    screen==='Garage'?<Dashboard key={selected} refresh={refresh} data={data.data} go={go} open={open} openVisit={id=>{navigate({screen:'History',visit:id,session:null},{top:true});}}/>:
    screen==='Service'?<PlanView key={`${selected}-${intent}-${seed?.version??0}`} intent={intent} seed={seed?.value} data={data.data} open={open} go={go}
      choose={job=>navigate({job,seed:null,stamp:nav.stamp+1},{replace:true})}/>:
    screen==='History'?<HistoryView focusWear={intent==='tire-wear'} initialHistorical={intent==='past'} initialFilter={intent==='issues'?'issue':'service'} key={`${selected}-${nav.stamp}`} data={data.data} open={open} refresh={refresh}
      visit={visit} openVisit={id=>navigate({visit:id},{top:true})} closeVisit={()=>leave({visit:null})}
      editVisit={id=>{navigate({session:id,visit:null,job:'edit-record'},{top:true});}}/>:
    screen==='Inventory'?<Inventory pick={pick} initialTab={intent==='shopping'?'shopping':'inventory'} key={selected} data={data.data} refresh={refresh}/>:
    screen==='Usage'?<UsagePage/>:
    screen==='Library'?<LibraryView showSpecs={intent==='specifications'} key={selected} id={selected} setup={data.data.setup} add={taskId=>replan({tasks:[{id:taskId}],keepDefaults:true})}/>:
    <VehicleSettings key={selected+intent} section={intent} data={data.data} refresh={refresh}/>;

  // The page fades in over its loading outline; after that, screens change through withTransition.
  const loaded=ready&&!data.isPending;
  return <SnackbarHost><ChromeHost fallback={fallback} page={loaded?<Box sx={appear}>{page}</Box>:page} render={(chrome,content)=><BottomSlot fallback={null} rail={chrome.kind!=='focus'}>
    <Box component="a" href="#main" sx={{position:'fixed',top:-100,left:10,zIndex:2000,p:2,bgcolor:'background.paper','&:focus':{top:8}}}>Skip to content</Box>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:chrome.kind==='focus'?'minmax(0,1fr)':'216px minmax(0,1fr)'},minHeight:'100dvh'}}>
      {chrome.kind!=='focus'&&<Box component="nav" aria-label="Main navigation" sx={{display:{xs:'none',md:'block'},bgcolor:'background.paper',borderRight:1,borderColor:'divider',p:2}}>
        <Stack gap={.75} position="sticky" top={16}>
          <Stack direction="row" alignItems="center" gap={1} sx={{px:.5,pb:2}}>
            <Box component="img" src="/icon.svg?v=2" alt="" width={32} height={32}/><Typography sx={{fontSize:15,fontWeight:750,letterSpacing:'-.01em',whiteSpace:'nowrap'}}>Homebase Garage</Typography>
          </Stack>
          {rail.map(({key,icon:Icon})=><Button key={key} aria-current={screen===key&&!session?'page':undefined} startIcon={<Icon/>} onClick={()=>go(key)}
            sx={{justifyContent:'flex-start',pl:1.5,color:screen===key?'primary.main':'text.secondary',bgcolor:screen===key&&!session?'action.selected':undefined}}>{key}</Button>)}
        </Stack>
      </Box>}
      <Box sx={{minWidth:0}}>
        {chrome.kind==='primary'&&<PrimaryBar title={chrome.title??screen} car={selected} pick={pick} go={go}/>}
        {(chrome.kind==='task'||chrome.kind==='focus'&&chrome.title)&&<TaskBar chrome={chrome} car={chrome.carSwitch?<CarChip car={selected} pick={id=>{if(id!=='both')pick(id);}}/>:null}/>}
        <Box id="main" component="main" sx={{...columnSx,px:{xs:2,sm:3.5,lg:4.5},pt:chrome.kind==='focus'?0:{xs:1.5,sm:3},
          pb:{xs:`calc(var(--garage-slot, 0px) + ${chrome.kind==='focus'?24:32}px)`,md:'calc(var(--garage-slot, 0px) + 40px)'}}}>{content}</Box>
      </Box>
    </Box>
  </BottomSlot>}/></SnackbarHost>;
}

// One column for every page and job step: 760 px of content plus the page's side padding (owner, 2026-12-23).
const columnSx={width:'100%',maxWidth:{sm:816,lg:832},mx:'auto'} as const;
const barSx={position:'sticky',top:0,zIndex:15,bgcolor:'background.default',viewTransitionName:'garage-top'} as const;
/** Primary page bar: the title, a car chip where the page is per car, and the overflow menu (phone only; the rail has it on desktop). */
function PrimaryBar({title,car,pick,go}:{title:string;car:VehicleId;pick:(id:VehicleId)=>void;go:(screen:Screen)=>void}){
  const [menu,setMenu]=useState<HTMLElement|null>(null);
  const [cars,setCars]=useState<HTMLElement|null>(null);
  const home=title==='Garage';
  return <Stack direction="row" alignItems="center" gap={1} sx={{...barSx,...columnSx,minHeight:60,pl:{xs:2,sm:3.5,lg:4.5},pr:{xs:.5,sm:2.5,lg:3.5}}}>
    <Box sx={{flex:1,minWidth:0}}>{home?<CarTitle car={car} open={setCars}/>:<Typography component="h1" sx={{...type.pageTitle}} noWrap>{title}</Typography>}</Box>
    <Menu anchorEl={cars} open={!!cars} onClose={()=>setCars(null)}>
      {vehicleId.options.map(id=><MenuItem key={id} selected={id===car} onClick={()=>{setCars(null);pick(id);}} sx={{minWidth:200}}><CarOption vid={id}/></MenuItem>)}
    </Menu>
    <ChromeActionsSlot/>
    <IconButton aria-label="More options" onClick={event=>setMenu(event.currentTarget)} sx={{display:{md:'none'}}}><MoreVert/></IconButton>
    <Menu anchorEl={menu} open={!!menu} onClose={()=>setMenu(null)}>
      {overflow.map(({key,icon:Icon})=><MenuItem key={key} onClick={()=>{setMenu(null);go(key);}}><ListItemIcon><Icon fontSize="small"/></ListItemIcon>{key}</MenuItem>)}
    </Menu>
  </Stack>;
}
/** Task page bar: back, a short title and the car. */
function TaskBar({chrome,car}:{chrome:Chrome;car?:ReactNode}){
  // In focus mode the step owns the page's h1; the bar's job title is a plain label.
  const focus=chrome.kind==='focus';
  const phases=chrome.carPhases?.runs??(['before','raised','after'] as const);
  const activePhase=chrome.carPhases?chrome.carPhases.at:chrome.carPhase?phases.indexOf(chrome.carPhase):-1;
  return <Box sx={{...barSx,...focus&&{fontFeatureSettings:'normal'}}}>
    <Stack direction="row" alignItems="center" gap={.5} sx={{minHeight:focus?68:56,...columnSx,...focus?{px:.5,maxWidth:792}:{px:{xs:.5,sm:2.5,lg:3.5}}}}>
      {chrome.back&&<IconButton aria-label={chrome.lead==='close'?'Close':'Back'} onClick={chrome.back}>{chrome.lead==='close'?<Close/>:<ArrowBack/>}</IconButton>}
      {chrome.openSteps?<ButtonBase aria-label="Visit steps" aria-haspopup="dialog" aria-expanded={!!chrome.stepsOpen} onClick={chrome.openSteps}
        sx={{flex:1,minWidth:0,minHeight:64,px:1.5,py:1.25,alignItems:'start',flexDirection:'column',textAlign:'left'}}>
        <Stack direction="row" alignItems="center" width="100%">
          <Typography noWrap sx={{fontSize:16,fontWeight:630,lineHeight:1.25}}>{chrome.title}</Typography>
          <KeyboardArrowDown sx={{fontSize:17,ml:.25}}/>
        </Stack>
        {(chrome.subtitle||chrome.counter)&&<Typography sx={{fontSize:13,color:'text.secondary',lineHeight:1.3,mt:'5px',fontWeight:450,fontVariantNumeric:'tabular-nums'}}>{chrome.subtitle||chrome.counter}</Typography>}
      </ButtonBase>:<Box sx={{minWidth:0,flex:1,pl:chrome.back?0:1.5}}>
        <Typography component={focus?'div':'h1'} noWrap sx={{fontSize:16,fontWeight:630,lineHeight:1.25}}>{chrome.title}</Typography>
        {chrome.subtitle&&<Typography noWrap sx={{fontSize:13,color:'text.secondary',lineHeight:1.3,mt:focus?'5px':'3px',fontWeight:450}}>{chrome.subtitle}</Typography>}
      </Box>}
      {/* A visit's count sits under its actions (Save and quit), level with the car's state (UI council, Theo 1). With no
          state to show, the count takes that line under the title and the action is centered. */}
      {chrome.openSteps&&chrome.counter&&!chrome.subtitle?<ChromeActionsSlot/>:chrome.openSteps&&chrome.counter?<Stack alignItems="flex-end" sx={{flexShrink:0,alignSelf:'stretch',justifyContent:'center'}}>
        <ChromeActionsSlot/>
        <Typography sx={{fontSize:13,fontWeight:550,color:'text.secondary',fontVariantNumeric:'tabular-nums',pr:1.5,mt:'-10px'}}>{chrome.counter}</Typography>
      </Stack>:<>
        {chrome.counter&&<Typography sx={{fontSize:14,fontWeight:550,color:'text.secondary',fontVariantNumeric:'tabular-nums',flexShrink:0,pr:.25}}>{chrome.counter}</Typography>}
        {car}
        <ChromeActionsSlot/>
      </>}
    </Stack>
    {activePhase>=0&&phases.length>1&&<Stack aria-hidden direction="row" gap={.5} sx={{px:{xs:2,sm:4,lg:5},pb:.75}}>
      {phases.map((phase,index)=><Box key={index} sx={{height:3,flex:1,borderRadius:1,
        bgcolor:index<activePhase?'success.main':index===activePhase?'primary.main':'divider'}}/>)}
    </Stack>}
    {chrome.stepCount&&chrome.progress!==undefined?<Box sx={{maxWidth:792,mx:'auto',px:2,pb:'10px'}}>
      <Box role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={chrome.stepCount}
        aria-valuenow={Math.round(chrome.progress*chrome.stepCount)} sx={{display:'flex',gap:.5}}>
        {Array.from({length:chrome.stepCount},(_,i)=><Box key={i} sx={{height:3,borderRadius:1,flex:1,
          bgcolor:i<Math.round(chrome.progress!*chrome.stepCount!)?'primary.main':'divider'}}/>)}
      </Box>
    </Box>:chrome.progress!==undefined&&<Box role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(chrome.progress*100)}
      sx={{height:4,bgcolor:'divider'}}><Box sx={{height:'100%',transform:`scaleX(${chrome.progress})`,transformOrigin:'0 50%',transition:'transform 250ms cubic-bezier(.77,0,.175,1)',bgcolor:'primary.main'}}/></Box>}
  </Box>;
}
