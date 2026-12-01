import './print.css';
import type { Metadata } from 'next';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import type { ReactNode } from 'react';

export const metadata:Metadata={title:'Homebase Garage',description:'Your workshop records, service schedules, and inspections.',icons:'/icon.svg'};
export default function Layout({children}:{children:ReactNode}){
  return <html lang="en"><body style={{margin:0}}><AppRouterCacheProvider>{children}</AppRouterCacheProvider></body></html>;
}
