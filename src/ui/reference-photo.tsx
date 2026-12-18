'use client';
// Reference photos for guided steps (src/content/guided-photo-assets.json). A cached or committed image shows with its
// creator link; a link-only reference, or a cached file missing from this install (the private cache is not in Git),
// shows its name and a source link instead. Each says whether it is this model, a compatible part or a generic example.
import { useState } from 'react';
import { Box,Link,Stack,Typography } from '@mui/material';
import assets from '../content/guided-photo-assets.json';

export type Asset=(typeof assets)[keyof typeof assets];
const manifest=assets as Record<string,Asset>;

/** Short owner-facing label for how a reference applies to this car. */
export function applicability(asset:Pick<Asset,'applicability'>){
  const value=asset.applicability;
  if(value.startsWith('Exact vehicle'))return 'This model';
  if(/diagram/i.test(value))return 'Manufacturer diagram';
  if(value.startsWith('Verified compatible'))return 'Same part';
  if(value.startsWith('Same-generation'))return 'Same generation';
  if(value==='2017 CR-V FWD example')return value;
  return 'Example';
}

function ReferenceTitle({asset}:{asset:Asset}){
  const href=asset.sourcePage??asset.directUrl;
  return href?<Link href={href} target="_blank" rel="noreferrer">{asset.title}</Link>:<>{asset.title}</>;
}

export function Credit({asset}:{asset:Asset}){
  return <Box component="details" sx={{fontSize:12,color:'text.secondary','& summary':{cursor:'pointer',py:.5,listStylePosition:'inside'}}}>
    <summary>{applicability(asset)}</summary>
    <Typography variant="caption" component="p" sx={{m:0}}>
      <ReferenceTitle asset={asset}/>{asset.creator?`, ${asset.creator}`:''}. {asset.rights}
    </Typography>
    {asset.limitations&&<Typography variant="caption" component="p" sx={{m:0,mt:.4}}>{asset.limitations}</Typography>}
  </Box>;
}

function Photo({asset,compact}:{asset:Asset;compact:boolean}){
  const [missing,setMissing]=useState(false);
  if(!asset.path||missing)return <Fallback asset={asset}/>;
  return <Box component="figure" sx={{m:0,minWidth:0}}>
    <Box component="img" src={asset.path} alt={asset.title} loading="lazy" onError={()=>setMissing(true)}
      sx={{display:'block',width:'100%',height:compact?{xs:120,sm:150}:220,objectFit:'contain',bgcolor:'action.hover',borderRadius:1.5}}/>
  </Box>;
}

function Fallback({asset}:{asset:Asset}){
  return <Typography variant="body2" sx={{minWidth:0}}>
    <ReferenceTitle asset={asset}/>
    <Typography component="span" variant="caption" color="text.secondary"> {applicability(asset).toLowerCase()}{asset.locator?`, ${asset.locator}`:''}</Typography>
  </Typography>;
}

/** The step's reference photos in research order: images first, then links to references that aren't stored here. */
export function ReferencePhotos({ids,compact=true,exclude=[]}:{ids:string[];compact?:boolean;exclude?:string[]}){
  const items=ids.filter(id=>!exclude.includes(id)).map(id=>manifest[id]).filter((asset):asset is Asset=>!!asset);
  if(!items.length)return null;
  const images=items.filter(asset=>asset.path);
  const links=items.filter(asset=>!asset.path);
  return <Stack gap={.75}>
    {images.length>0&&<Box sx={{display:'grid',gridTemplateColumns:images.length===1?'1fr':'repeat(2,minmax(0,1fr))',gap:1}}>
      {images.map(asset=><Photo key={asset.id} asset={asset} compact={compact}/>)}
    </Box>}
    {links.length>0&&<Box component="details" sx={{'& summary':{cursor:'pointer',py:.75,fontSize:14,color:'primary.main'}}}>
      <summary>{images.length?'More photos':'Reference photos'} ({links.length})</summary>
      <Stack gap={.6} pt={.25}>{links.map(asset=><Fallback key={asset.id} asset={asset}/>)}</Stack>
    </Box>}
  </Stack>;
}
