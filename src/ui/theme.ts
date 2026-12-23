import { createElement } from 'react';
import { createTheme,type Theme } from '@mui/material/styles';
import { TickIcon } from './tick';

// Type and touch tokens (UI overhaul §5). Every control is at least 48 px; the main action of a page is 56 px.
export const type={
  body:{fontSize:16,lineHeight:1.5},
  focusBody:{fontSize:17,lineHeight:1.5},
  stepTitle:{fontSize:24,fontWeight:650,lineHeight:1.2,letterSpacing:'-.015em'},
  pageTitle:{fontSize:22,fontWeight:700,lineHeight:1.2,letterSpacing:'-.015em'},
  label:{fontSize:13,fontWeight:650,lineHeight:1.5,letterSpacing:'.01em'},
  reading:{fontSize:28,fontWeight:700,lineHeight:1.1,fontVariantNumeric:'tabular-nums'},
} as const;
export const touch={control:48,primary:56} as const;
/** Text for screen readers only. */
export const srOnly={position:'absolute',width:'1px',height:'1px',overflow:'hidden',clip:'rect(0 0 0 0)',whiteSpace:'nowrap'} as const;
/** Focus mode (an active session) reads at 17 px. */
export const focusSx={fontSize:type.focusBody.fontSize,'& .MuiTypography-body1,& .MuiTypography-body2':type.focusBody} as const;

/** Mockup tones the MUI palette has no slot for (docs/ui-mockups/mockups.css): soft fills and the field outline. */
const tones={
  primarySoft:{light:'#e3eefb',dark:'#243d59'},
  warnSoft:{light:'#fbecd2',dark:'#3a2f1a'},
  errorSoft:{light:'#f9e0e3',dark:'#3d1f25'},
  fieldLine:{light:'#bfc4ca',dark:'#585e67'},
} as const;
/** sx for a mockup tone: soft('primarySoft') fills the background; soft('fieldLine','borderColor') sets a border. */
export const soft=(tone:keyof typeof tones,property='backgroundColor')=>(theme:Theme)=>
  ({[property]:tones[tone].light,...theme.applyStyles('dark',{[property]:tones[tone].dark})});

export function buildTheme(){
  return createTheme({
    cssVariables:{colorSchemeSelector:'class'},
    colorSchemes:{
      light:{palette:{primary:{main:'#205998',contrastText:'#fff'},secondary:{main:'#455970'},background:{default:'#f2f2f0',paper:'#fff'},text:{primary:'#242526',secondary:'#5c5e60'},divider:'#dedfe1',warning:{main:'#875100'},error:{main:'#a32137'},success:{main:'#17623f'}}},
      dark:{palette:{primary:{main:'#93c5ff',contrastText:'#102840'},secondary:{main:'#b8cde4'},background:{default:'#151617',paper:'#242628'},text:{primary:'#f5f5f3',secondary:'#c3c4c5'},divider:'#47494c',warning:{main:'#ffd086'},error:{main:'#ff9ea5'},success:{main:'#9be6b9'}}},
    },
    typography:{
      fontFamily:'var(--font-inter), system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      body1:type.body,body2:type.body,
      h2:type.pageTitle,
      h3:{fontWeight:760,letterSpacing:'-.025em',lineHeight:1.15},
      h4:type.stepTitle,
      h5:{fontWeight:720,letterSpacing:'-.015em'},
      h6:{fontWeight:700,letterSpacing:'-.01em'},
      overline:{...type.label,textTransform:'none'},
      button:{fontWeight:700,textTransform:'none',fontSize:16},
    },
    shape:{borderRadius:8},
    components:{
      MuiButton:{defaultProps:{disableElevation:true},styleOverrides:{root:{minHeight:touch.control,borderRadius:14,fontWeight:650,
        // A press answers under the finger.
        transition:'background-color .15s, border-color .15s, color .15s, transform 160ms cubic-bezier(.23,1,.32,1)','&:active':{transform:'scale(.98)'}},sizeSmall:{minHeight:touch.control},sizeLarge:{minHeight:touch.primary,fontSize:17}}},
      MuiIconButton:{styleOverrides:{root:{minHeight:touch.control,minWidth:touch.control}}},
      MuiToggleButton:{styleOverrides:{root:{'&:not(.Mui-selected)':{backgroundColor:'var(--mui-palette-background-paper)'},minHeight:touch.control,textTransform:'none',transition:'background-color .15s, color .15s'}}},
      MuiTab:{styleOverrides:{root:{minHeight:touch.control,textTransform:'none'}}},
      MuiMenuItem:{styleOverrides:{root:{minHeight:touch.control}}},
      // Round tick boxes, a little larger than MUI's 24 px.
      MuiCheckbox:{defaultProps:{icon:createElement(TickIcon),checkedIcon:createElement(TickIcon,{state:'on'}),indeterminateIcon:createElement(TickIcon,{state:'some'})},styleOverrides:{root:{padding:10,minWidth:touch.control,minHeight:touch.control,'& .MuiSvgIcon-root':{fontSize:28}}}},
      MuiRadio:{styleOverrides:{root:{padding:12,minWidth:touch.control,minHeight:touch.control}}},
      MuiTextField:{defaultProps:{size:'medium'}},
      MuiOutlinedInput:{styleOverrides:{root:{minHeight:touch.control,backgroundColor:'var(--mui-palette-background-paper)'}}},
      MuiPaper:{styleOverrides:{root:{backgroundImage:'none'}}},
      // Bare ButtonBase rows and pills take the page's type (browsers give <button> their own font).
      MuiButtonBase:{styleOverrides:{root:{fontFamily:'inherit',transition:'background-color .15s, border-color .15s, color .15s'}}},
      MuiDrawer:{styleOverrides:{paper:{overscrollBehavior:'contain'}}},
      MuiDialog:{styleOverrides:{paper:{overscrollBehavior:'contain','--group-bg':'transparent','--group-pad':'0px','--group-line':'var(--mui-palette-divider)'}}},
    },
  });
}
