'use client';
import { useMemo,useState } from 'react';
import { QueryClient,QueryClientProvider,useQuery,useQueryClient } from '@tanstack/react-query';
import { Alert,AppBar,Box,Button,CircularProgress,IconButton,ListItemIcon,Menu,MenuItem,Paper,Stack,TextField,Toolbar,Typography,CssBaseline } from '@mui/material';
import { createTheme,ThemeProvider } from '@mui/material/styles';
import { AutoStoriesOutlined, BuildOutlined, DarkModeOutlined, GarageOutlined, History, Inventory2Outlined, MoreHoriz, SettingsOutlined, WbSunnyOutlined } from '@mui/icons-material';
import { profiles, type Session, type VehicleId,vehicleId } from '../domain/model';
import { request,type Overview } from './api';
import { Dashboard,type Intent,type Screen } from './dashboard';
import { Planner,LibraryView } from './planner';
import { SessionView } from './session';
import { HistoryView,Inventory,VehicleSettings } from './records';

const navigation=[
  {key:'Garage',icon:GarageOutlined},{key:'Service',icon:BuildOutlined},{key:'History',icon:History},{key:'Library',icon:AutoStoriesOutlined},
  {key:'Inventory',icon:Inventory2Outlined},{key:'Settings',icon:SettingsOutlined},
] as const;
function mark(){
  return <Stack direction="row" alignItems="center" gap={1.25}>
    <Box component="img" src="/icon.svg" alt="" width={39} height={39}/><Typography sx={{fontSize:17,fontWeight:850,letterSpacing:'-.028em',whiteSpace:'nowrap'}}>Homebase Garage</Typography>
  </Stack>;
}
function readSetting(key:string){try{return typeof window==='undefined'?null:localStorage.getItem(key);}catch{return null;}}
function remember(key:string,value:string){try{localStorage.setItem(key,value);}catch{/* Preferences apply to the current tab. */}}
export function Garage(){
  const [client]=useState(()=>new QueryClient({defaultOptions:{queries:{retry:false,staleTime:15000,refetchOnWindowFocus:false}}}));
  const [mode,setMode]=useState<'light'|'dark'|'system'>('system');
  const theme=useMemo(()=>createTheme({
    colorSchemes:{
      light:{palette:{primary:{main:'#136144',contrastText:'#fff'},secondary:{main:'#38555a'},background:{default:'#f3f6f3',paper:'#fff'},text:{primary:'#15241e',secondary:'#4c5e55'},divider:'#dbe4dd',warning:{main:'#875100'},error:{main:'#a32137'},success:{main:'#17623f'}}},
      dark:{palette:{primary:{main:'#95e6b5',contrastText:'#10291e'},secondary:{main:'#a7cdd0'},background:{default:'#101915',paper:'#18251e'},text:{primary:'#eaf3ed',secondary:'#b1c2b7'},divider:'#35483d',warning:{main:'#ffd086'},error:{main:'#ff9ea5'},success:{main:'#9be6b9'}}},
    },
    typography:{fontFamily:'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',h2:{fontSize:'clamp(2.05rem,4.6vw,3.1rem)',fontWeight:820,letterSpacing:'-.059em',lineHeight:1.04},h3:{fontWeight:820,letterSpacing:'-.05em',lineHeight:1.12},h5:{fontWeight:790,letterSpacing:'-.032em'},h6:{fontWeight:760,letterSpacing:'-.024em'},body2:{lineHeight:1.5},overline:{fontSize:11,fontWeight:820,letterSpacing:'.12em',lineHeight:1.7},button:{fontWeight:740,textTransform:'none'}},
    shape:{borderRadius:8},
    components:{MuiButton:{defaultProps:{disableElevation:true},styleOverrides:{root:{minHeight:46,borderRadius:8}}},MuiIconButton:{styleOverrides:{root:{minHeight:44,minWidth:44}}},MuiTextField:{defaultProps:{size:'small'}},MuiOutlinedInput:{styleOverrides:{root:{minHeight:46}}},MuiPaper:{styleOverrides:{root:{backgroundImage:'none'}}}},
  }),[]);
  return <ThemeProvider theme={theme} defaultMode="system" disableTransitionOnChange><CssBaseline/>
    <QueryClientProvider client={client}><App mode={mode} changeMode={setMode}/></QueryClientProvider>
  </ThemeProvider>;
}
import { useColorScheme } from '@mui/material/styles';
import { useEffect } from 'react';
function App({mode,changeMode}:{mode:'light'|'dark'|'system';changeMode:(mode:'light'|'dark'|'system')=>void}){
  const {setMode}=useColorScheme();
  const cache=useQueryClient();
  const [selected,setSelected]=useState<VehicleId>('camry');
  const [screen,setScreen]=useState<Screen>('Garage');
  const [intent,setIntent]=useState<Intent>('schedule');
  const [session,setSession]=useState<string|null>(null);
  const [menu,setMenu]=useState<HTMLElement|null>(null);
  const [storageReady,setStorageReady]=useState(false);
  useEffect(()=>{
    const previous=vehicleId.safeParse(readSetting('garage.vehicle'));
    const remembered=readSetting('garage.theme');
    // Browser preferences become available after the first render.
    if(previous.success)queueMicrotask(()=>setSelected(previous.data));
    if(remembered==='light'||remembered==='dark'||remembered==='system')queueMicrotask(()=>{changeMode(remembered);setMode(remembered);});
    queueMicrotask(()=>setStorageReady(true));
  },[changeMode,setMode]);
  const data=useQuery({queryKey:['overview',selected],queryFn:()=>request<Overview>('vehicle/'+selected),enabled:storageReady});
  const pick=(id:VehicleId)=>{setSelected(id);setSession(null);setIntent('schedule');remember('garage.vehicle',id);};
  const go=(next:Screen,action:Intent='schedule')=>{setIntent(action);window.scrollTo({top:0});setScreen(next);setSession(null);setMenu(null);};
  const open=(row:Session)=>{window.scrollTo({top:0});setScreen(row.status==='draft'?'Service':'History');setSession(row.id);};
  const refresh=()=>cache.invalidateQueries({queryKey:['overview',selected]});
  const toggle=()=>{const next=mode==='dark'?'light':'dark';changeMode(next);setMode(next);remember('garage.theme',next);};
  return <>
    <Box component="a" href="#main" sx={{position:'fixed',top:-100,left:10,zIndex:2000,p:2,bgcolor:'background.paper','&:focus':{top:8}}}>Skip to content</Box>
    <AppBar position="sticky" color="inherit" elevation={0} sx={{borderBottom:1,borderColor:'divider'}}>
      <Toolbar sx={{gap:1,minHeight:{xs:64,sm:72},px:{xs:2,md:3}}}>
        <Box sx={{display:{xs:'none',sm:'block'},mr:2}}>{mark()}</Box><Box component="img" src="/icon.svg" alt={screen==='Garage'&&!session?'':'Homebase Garage'} width={36} height={36} sx={{display:{sm:'none'}}}/>
        <Box sx={{ml:'auto',minWidth:122}}>
          {screen==='Garage'&&!session?<Typography sx={{display:{sm:'none'},fontWeight:800}}>Homebase Garage</Typography>:<TextField select fullWidth label="Vehicle" value={selected} onChange={event=>pick(vehicleId.parse(event.target.value))} sx={{'& .MuiOutlinedInput-root':{minHeight:44}}}>
            {Object.entries(profiles).map(([key,profile])=><MenuItem key={key} value={key}>{profile.short}</MenuItem>)}
          </TextField>}
        </Box>
        <IconButton aria-label="Toggle dark theme" onClick={toggle}>{mode==='dark'?<WbSunnyOutlined/>:<DarkModeOutlined/>}</IconButton>
        <IconButton aria-label="More options" onClick={event=>setMenu(event.currentTarget)}><MoreHoriz/></IconButton>
        <Menu anchorEl={menu} open={!!menu} onClose={()=>setMenu(null)}>
          {navigation.slice(4).map(({key,icon:Icon})=><MenuItem key={key} onClick={()=>go(key)}><ListItemIcon><Icon fontSize="small"/></ListItemIcon>{key}</MenuItem>)}
          <MenuItem onClick={()=>{setMode('system');changeMode('system');remember('garage.theme','system');setMenu(null);}}>Use system theme</MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
    <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:session?'minmax(0,1fr)':'216px minmax(0,1fr)'},minHeight:'calc(100dvh - 72px)'}}>
      <Box component="nav" aria-label="Main navigation" sx={{display:{xs:'none',md:session?'none':'block'},bgcolor:'background.paper',borderRight:1,borderColor:'divider',p:2,pt:3}}>
        <Stack gap={.75} position="sticky" top={96}>
          {navigation.map(({key,icon:Icon})=><Button key={key} aria-current={screen===key?'page':undefined} startIcon={<Icon/>} onClick={()=>go(key)}
            sx={{justifyContent:'flex-start',pl:1.5,color:screen===key?'primary.main':'text.secondary',bgcolor:screen===key?'action.selected':undefined}}>{key}</Button>)}
        </Stack>
      </Box>
      <Box id="main" component="main" sx={{width:'100%',maxWidth:1360,mx:'auto',p:{xs:2,sm:3.5,lg:4.5},pb:{xs:session?4:14,sm:session?5:14,md:5}}}>
        {data.isPending?<Stack alignItems="center" py={10}><CircularProgress aria-label="Loading garage"/></Stack>:data.error?<Alert severity="error" action={<Button onClick={()=>data.refetch()}>Retry</Button>}>{data.error.message}</Alert>:
          session?<SessionView key={session} id={session} data={data.data} close={()=>{setSession(null);void refresh();}} refresh={refresh}/>:
          screen==='Garage'?<Dashboard key={selected} refresh={refresh} data={data.data} go={go} open={open} pick={pick}/>:
          screen==='Service'?<Planner key={selected} intent={intent} data={data.data} open={open} refresh={refresh}/>:
          screen==='History'?<HistoryView initialHistorical={intent==='past'} initialFilter={intent==='issues'?'issue':'service'} key={selected} data={data.data} open={open} refresh={refresh}/>:
          screen==='Inventory'?<Inventory initialTab={intent==='shopping'?'shopping':'inventory'} key={selected} data={data.data} refresh={refresh}/>:
          screen==='Library'?<LibraryView showSpecs={intent==='specifications'} key={selected} id={selected}/>:
          <VehicleSettings key={selected} data={data.data} refresh={refresh}/>}
      </Box>
    </Box>
    {!session&&<Paper component="nav" aria-label="Mobile navigation" elevation={0} square sx={{zIndex:20,position:'fixed',bottom:0,left:0,right:0,display:{xs:'grid',md:'none'},gridTemplateColumns:'repeat(4,minmax(0,1fr))',borderTop:1,borderColor:'divider',pb:'env(safe-area-inset-bottom)',p:.6}}>
      {navigation.slice(0,4).map(({key,icon:Icon})=><Button key={key} onClick={()=>go(key)} aria-current={screen===key?'page':undefined} sx={{minHeight:55,minWidth:0,display:'flex',flexDirection:'column',lineHeight:1.1,gap:.55,fontSize:12,color:screen===key?'primary.main':'text.secondary',bgcolor:screen===key?'action.selected':undefined}}><Icon fontSize="small"/>{key}</Button>)}
    </Paper>}
  </>;
}
