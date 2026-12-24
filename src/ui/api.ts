import {track} from './usage';
import type { Deferral,Entry,HistoryImport,MinderObservation,OdometerReading,Photo,ReadingPhoto,ReportItem,Session,Vehicle } from '../domain/model';
export type Overview={vehicle:Vehicle;sessions:Session[];entries:Entry[];wheelDemo?:boolean;
  /** Latest 20 effective odometer readings, newest first. */
  readings:OdometerReading[];
  /** All dashboard photos, newest first. */
  readingPhotos:(ReadingPhoto&{miles?:number})[];
  removedServices?:{id:string;revision:number;date:string;title:string}[];
  /** Latest Honda Maintenance Minder observation (always null for the Camry). */
  minder:MinderObservation|null;
  /** Open deferrals. */
  deferrals:Deferral[];
  /** Imported history provenance rows, newest first. */
  imports:HistoryImport[];
}&import('../domain/rotation').SettingsBundle;
export type Details={session:Session;photos:Photo[];reports:ReportItem[]};
export class ApiError extends Error{
  constructor(message:string,readonly status:number,readonly details:Record<string,unknown>={}){super(message);}
}
const failed=(error:ApiError,method:string,path:string)=>{
  track('error',error.message,{status:error.status,request:`${method} ${path.split('?')[0].replace(/[0-9a-f-]{36}/g,'id')}`});return error;
};
// A change still in its Undo window (Job canceled, Photo removed) is committed before any other save, so the server
// never sees the next change first (cleanup chunk 1: a check-in right after Cancel job brought the job back).
let beforeWrite:(()=>Promise<void>)|null=null;
export function setBeforeWrite(flush:(()=>Promise<void>)|null){beforeWrite=flush;}
export async function request<T>(path:string,method='GET',input?:unknown):Promise<T>{
  if(method!=='GET'&&beforeWrite)await beforeWrite();
  let response:Response;
  try{
    response=await fetch('/api/'+path,{method,headers:input instanceof FormData || input===undefined?undefined:{'Content-Type':'application/json'},body:input instanceof FormData?input:input===undefined?undefined:JSON.stringify(input)});
  } catch {throw failed(new ApiError('Connection lost. Check your network and try again.',0),method,path);}
  let data;
  try{data=await response.json();}catch{throw failed(new ApiError('The garage could not respond. Try again.',response.status),method,path);}
  if(!response.ok)throw failed(new ApiError(data.error??'This action could not be completed. Try again.',response.status,data&&typeof data==='object'?data:{}),method,path);
  return data as T;
}
export const formatMiles=(miles:number|null)=>miles===null?'Mileage unknown':`${miles.toLocaleString('en-US')} mi`;
export const usd=(cents:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
