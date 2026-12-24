import type {Browser} from '@playwright/test';
import {NextRequest} from 'next/server';
import {GET,POST,PUT,PATCH,DELETE} from '../src/app/api/[[...path]]/route';

export const origin=process.env.GARAGE_TEST_ORIGIN??'http://127.0.0.1:8031';
const handlers={GET,POST,PUT,PATCH,DELETE} as const;
// Only fetch the UI from Garage. Every API call runs in the disposable database.
export async function serviceContext(browser:Browser,car:string,id:string,colorScheme:'light'|'dark'='light'){
  if(!new URL(process.env.DATABASE_URL!).pathname.endsWith('_test'))throw new Error('Use a disposable test database.');
  const context=await browser.newContext({ignoreHTTPSErrors:origin==='https://garage.home.arpa',viewport:{width:390,height:844},colorScheme,serviceWorkers:'block'});
  const own='/api/vehicle/'+car+'/sessions/'+id;
  await context.route('**/api/**',async route=>{
    const request=route.request(),url=new URL(request.url()),method=request.method() as keyof typeof handlers;
    const setup=method==='PUT'&&url.pathname==='/api/vehicle/'+car+'/setup'&&new URL(process.env.DATABASE_URL!).pathname==='/garage_setuplinks_test';
    const usage=method==='POST'&&url.pathname.startsWith('/api/usage')&&new URL(process.env.DATABASE_URL!).pathname==='/garage_usage_test';
    if(method!=='GET'&&!setup&&!usage&&!url.pathname.startsWith(own))return route.abort();
    const raw=method==='GET'?null:request.postDataBuffer();
    const body=raw?new Uint8Array(raw):undefined;
    const response=await handlers[method](new NextRequest(url,{method,body,headers:{'content-type':request.headers()['content-type']??'application/json'}}),
      {params:Promise.resolve({path:url.pathname.slice(5).split('/')})});
    await route.fulfill({status:response.status,contentType:response.headers.get('content-type')??'application/json',body:Buffer.from(await response.arrayBuffer())});
  });
  return context;
}
