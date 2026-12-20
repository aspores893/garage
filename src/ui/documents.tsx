'use client';
import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, Button, ButtonBase, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { Add, EditOutlined, LinkOutlined, PictureAsPdfOutlined } from '@mui/icons-material';
import type { Entry } from '../domain/model';
import { documentTypeNames, documentTypes, productKey, type DocumentType, type ProductDocument } from '../domain/documents';
import { ApiError, request } from './api';
import { Confirm, Message } from './common';

/** Product documentation in a product's sheet (owner, 2026-12-20). Shown only when the product has documents, or in the
 * inventory form, where documents are added, edited, uploaded and removed. A linked PDF is copied to the garage when the
 * site allows it, so it opens offline; a page stays a link. */
export function useDocuments(){
  return useQuery({queryKey:['documents'],queryFn:()=>request<ProductDocument[]>('documents'),staleTime:60_000});
}

const host=(url:string)=>{try{return new URL(url).hostname.replace(/^www\./,'');}catch{return url;}};
const href=(doc:ProductDocument)=>doc.file?`/api/documents/${doc.id}/file`:doc.url;

export function ProductDocuments({row,editing=false}:{row:Entry;editing?:boolean}){
  const key=productKey(row);
  const documents=useDocuments();
  const [form,setForm]=useState<ProductDocument|null>(null);
  const list=(documents.data??[]).filter(doc=>doc.productKey===key);
  if(!editing&&!list.length)return null;
  const blank=():ProductDocument=>({id:crypto.randomUUID(),productKey:key,type:'manual',title:'',revision:0});
  return <Box component="section" aria-label="Documentation">
    <Typography component="h3" sx={{fontSize:14,fontWeight:650,color:'text.secondary',pt:1,pb:.5}}>Documentation</Typography>
    {list.map(doc=>form?.id===doc.id?<DocumentForm key={doc.id} doc={form} close={()=>setForm(null)}/>:
      <Stack key={doc.id} direction="row" alignItems="center" sx={{borderBottom:1,borderColor:'divider'}}>
        <ButtonBase component="a" href={href(doc)} target="_blank" rel="noreferrer"
          sx={{flex:1,minWidth:0,minHeight:52,gap:1.5,justifyContent:'start',textAlign:'left',py:1}}>
          {doc.file||doc.url?.toLowerCase().split('?')[0].endsWith('.pdf')?<PictureAsPdfOutlined sx={{color:'error.main'}}/>:<LinkOutlined sx={{color:'text.secondary'}}/>}
          <Box minWidth={0}>
            <Typography sx={{fontWeight:600,lineHeight:1.3}}>{doc.title||documentTypeNames[doc.type]}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{overflowWrap:'anywhere'}}>
              {[doc.title?documentTypeNames[doc.type]:undefined,doc.documentRevision,doc.file?'Saved PDF':doc.url&&host(doc.url)].filter(Boolean).join(', ')}
            </Typography>
          </Box>
        </ButtonBase>
        {editing&&<IconButton aria-label={`Edit ${doc.title||documentTypeNames[doc.type]}`} onClick={()=>setForm(doc)}><EditOutlined/></IconButton>}
      </Stack>)}
    {editing&&(form&&!list.some(doc=>doc.id===form.id)?<DocumentForm doc={form} close={()=>setForm(null)}/>:
      !form&&<Button startIcon={<Add/>} onClick={()=>setForm(blank())} sx={{px:0,mt:.5}}>Add document</Button>)}
    <Message error={documents.error}/>
  </Box>;
}

function DocumentForm({doc,close}:{doc:ProductDocument;close:()=>void}){
  const client=useQueryClient();
  const [input,setInput]=useState(doc);
  const [file,setFile]=useState<File|null>(null);
  const [removing,setRemoving]=useState(false);
  const [notice,setNotice]=useState('');
  const picker=useRef<HTMLInputElement>(null);
  const isNew=doc.revision===0;
  const update=(patch:Partial<ProductDocument>)=>setInput(current=>({...current,...patch}));
  const refresh=()=>client.invalidateQueries({queryKey:['documents']});
  const save=useMutation({mutationFn:async()=>{
    const saved=await request<ProductDocument>('documents','PUT',{id:input.id,productKey:input.productKey,type:input.type,title:input.title,
      url:input.url?.trim()||undefined,documentRevision:input.documentRevision?.trim()||undefined,upc:input.upc?.trim()||undefined,revision:input.revision});
    if(file){const form=new FormData();form.set('file',file);await request(`documents/${saved.id}/file`,'POST',form);return '';}
    // Keep a copy of a linked PDF. A page, or a site that refuses, stays a link.
    if(saved.url&&saved.url!==doc.url)try{await request(`documents/${saved.id}/cache`,'POST');}catch(error){
      if(!(error instanceof ApiError)||error.status!==415)return 'Saved as a link. The PDF couldn’t be downloaded.';
    }
    return '';
  },onSuccess:async message=>{await refresh();if(message)setNotice(message);else close();}});
  const remove=useMutation({mutationFn:()=>request(`documents/${doc.id}`,'DELETE'),onSuccess:async()=>{await refresh();close();}});
  if(notice)return <Stack gap={1} sx={{py:1}}><Typography variant="body2">{notice}</Typography><Button onClick={close} sx={{alignSelf:'start',px:0}}>Done</Button></Stack>;
  return <Stack gap={1.5} sx={{py:1.5,borderBottom:1,borderColor:'divider'}}>
    <TextField select label="Type" value={input.type} onChange={event=>update({type:event.target.value as DocumentType})}>
      {documentTypes.map(type=><MenuItem key={type} value={type}>{documentTypeNames[type]}</MenuItem>)}
    </TextField>
    <TextField label="Title (optional)" value={input.title} onChange={event=>update({title:event.target.value})} slotProps={{htmlInput:{maxLength:160}}}/>
    <TextField label="Link" type="url" value={input.url??''} onChange={event=>update({url:event.target.value})} placeholder="https://"/>
    <Stack direction="row" alignItems="center" gap={1}>
      <input ref={picker} type="file" accept="application/pdf" hidden onChange={event=>{setFile(event.target.files?.[0]??null);event.target.value='';}}/>
      <Button startIcon={<PictureAsPdfOutlined/>} onClick={()=>picker.current?.click()} sx={{px:0}}>{file?'Change PDF':doc.file?'Replace PDF':'Upload PDF'}</Button>
      {file&&<Typography variant="body2" sx={{overflowWrap:'anywhere'}}>{file.name}</Typography>}
    </Stack>
    <Stack direction="row" gap={1.5}>
      <TextField label="Revision (optional)" value={input.documentRevision??''} onChange={event=>update({documentRevision:event.target.value})} sx={{flex:1}} slotProps={{htmlInput:{maxLength:40}}}/>
      <TextField label="UPC (optional)" value={input.upc??''} onChange={event=>update({upc:event.target.value.replace(/\D/g,'')})} sx={{flex:1}} slotProps={{htmlInput:{inputMode:'numeric',maxLength:14}}}/>
    </Stack>
    <Message error={save.error}/>
    <Stack direction="row" gap={1}>
      <Button variant="contained" disabled={save.isPending||!input.url?.trim()&&!file&&!doc.file} onClick={()=>save.mutate()}>{save.isPending?'Saving…':'Save document'}</Button>
      <Button onClick={close}>Cancel</Button>
      {!isNew&&<Button color="error" sx={{ml:'auto'}} onClick={()=>setRemoving(true)}>Remove</Button>}
    </Stack>
    <Confirm open={removing} close={()=>setRemoving(false)} title="Remove this document?"
      text={doc.file?'The document and its saved PDF will be removed from this product. This cannot be undone.':'The document will be removed from this product. This cannot be undone.'}
      action="Remove document" dismiss="Keep" busy={remove.isPending} error={remove.error} confirm={()=>remove.mutate()}/>
  </Stack>;
}
