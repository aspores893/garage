import './print.css';
import type { Metadata,Viewport } from 'next';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';

// Inter (SIL Open Font License), served locally: the UI overhaul mockups' type.
const inter=localFont({src:'./fonts/InterVariable.ttf',variable:'--font-inter',display:'swap',weight:'100 900'});

export const metadata:Metadata={title:'Homebase Garage',description:'Vehicle maintenance schedules, procedures and service records.',icons:{icon:'/icon.svg?v=2',apple:{url:'/apple-touch-icon.png?v=2',sizes:'180x180',type:'image/png'}}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',
  themeColor:[{media:'(prefers-color-scheme: light)',color:'#f3f6f3'},{media:'(prefers-color-scheme: dark)',color:'#101915'}]};
export default function Layout({children}:{children:ReactNode}){
  return <html lang="en" className={inter.variable} suppressHydrationWarning><body style={{margin:0,fontFeatureSettings:"'cv11', 'ss01'",WebkitFontSmoothing:'antialiased'}}>
    <InitColorSchemeScript attribute="class" modeStorageKey="garage.theme"/>
    <AppRouterCacheProvider>{children}</AppRouterCacheProvider></body></html>;
}
