'use client';
import { useState,type ReactNode } from 'react';
import { Box } from '@mui/material';
import type { Entry } from '../domain/model';
import logos from '../content/brand-logos.json';

/** Brand logos beside product names (owner, 2026-12-20: "the logo next to the name of the item, keep the product photo").
 * The files are cached privately in public/guide/local-guided/logos/ (gitignored); a brand without one, or a file that
 * fails to load, shows its name. */
/** backing: a light pill behind the logo in the dark theme ("light"), or a dark one in the light theme ("dark"); dark: a
 * separate file for the dark theme. */
type Logo={file:string;dark?:string;backing?:'light'|'dark'};
const byBrand=logos as Record<string,Logo>;
const keyOf=(brand:string)=>brand.trim().toLowerCase();

export function BrandLogo({brand}:{brand:string}){
  const logo=byBrand[keyOf(brand)];
  const [failed,setFailed]=useState(false);
  if(!logo||failed)return <>{brand}</>;
  // The theme switches by CSS (colour schemes), so light and dark differ in styles, not in the rendered element.
  const pill={borderRadius:.5,px:.5,py:.25,boxSizing:'content-box'} as const;
  const img=(file:string,show:'light'|'dark'|'both')=><Box component="img" key={file} src={'/guide/local-guided/logos/'+file} alt={brand} onError={()=>setFailed(true)}
    sx={theme=>({height:16,width:'auto',maxWidth:96,verticalAlign:'-3px',objectFit:'contain',
      ...show==='dark'&&{display:'none'},
      ...logo.backing==='dark'&&{...pill,bgcolor:'#1d1d1f'},
      ...theme.applyStyles('dark',{
        ...show==='light'&&{display:'none'},...show==='dark'&&{display:'inline'},
        ...logo.backing==='light'&&{...pill,bgcolor:'#fff'},
        ...logo.backing==='dark'&&{bgcolor:'transparent',px:0,py:0},
      })})}/>;
  return logo.dark?<>{img(logo.file,'light')}{img(logo.dark,'dark')}</>:img(logo.file,'both');
}

/** "[logo] 3/8 in drive torque wrench": the brand as its logo, then the rest of the name. */
export function BrandName({brand,rest}:{brand?:string;rest?:string}){
  if(!brand)return <>{rest}</>;
  return <><BrandLogo brand={brand}/>{rest?' '+rest:''}</>;
}
export const brandOf=(row:Entry)=>row.product?.maker||row.purchase?.brand||'';
/** The rest of a product's name once its brand sits on the row's title (owner, 2026-12-20: "KOBALT flashlight"). */
export const productRest=(row:Entry)=>row.product?row.title:row.sku||(row.purchase?.brand?'':row.title);
export const modelRest=(row:Entry)=>row.product?row.product.model??'':row.sku;
/** A row's title led by a brand's logo (or its name when there is no logo). */
export function BrandTitle({brand,children}:{brand?:string;children:ReactNode}){
  return brand?<><BrandLogo brand={brand}/>{' '}{children}</>:<>{children}</>;
}
/** The product's name with its brand logo: maker and title, or the order's brand and SKU. */
export function ProductName({row}:{row:Entry}){
  return row.product?<BrandName brand={brandOf(row)} rest={row.title}/>:brandOf(row)||row.sku?<BrandName brand={brandOf(row)} rest={row.sku}/>:<>{row.title}</>;
}
/** Maker and model, or the order's brand and SKU, with the brand logo. */
export function ProductLine({row}:{row:Entry}){
  return <BrandName brand={brandOf(row)} rest={row.product?row.product.model:row.sku}/>;
}
