import type { Entry,Photo,ReportItem,Session,Vehicle } from '../domain/model';
export type Overview={vehicle:Vehicle;sessions:Session[];entries:Entry[];wheelDemo?:boolean}&import('../domain/rotation').SettingsBundle;
export type Details={session:Session;photos:Photo[];reports:ReportItem[]};
export class ApiError extends Error{
  constructor(message:string,readonly status:number){super(message);}
}
export async function request<T>(path:string,method='GET',input?:unknown):Promise<T>{
  let response:Response;
  try{
    response=await fetch('/api/'+path,{method,headers:input instanceof FormData || input===undefined?undefined:{'Content-Type':'application/json'},body:input instanceof FormData?input:input===undefined?undefined:JSON.stringify(input)});
  } catch {throw new ApiError('Connection interrupted. Check the network and retry.',0);}
  let data;
  try{data=await response.json();}catch{throw new ApiError('Homebase Garage could not read the response. Try again.',response.status);}
  if(!response.ok)throw new ApiError(data.error??'Request failed.',response.status);
  return data as T;
}
export const formatMiles=(miles:number|null)=>miles===null?'Mileage unknown':`${miles.toLocaleString('en-US')} mi`;
export const usd=(cents:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
