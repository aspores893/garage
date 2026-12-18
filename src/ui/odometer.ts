// Keep the dashboard on the device. Load the model only after capture.
type Reader={setParameters:(params:Record<string,string>)=>Promise<void>;recognize:(image:HTMLCanvasElement)=>Promise<{data:{text:string}}>;terminate:()=>Promise<void>};
type Library={createWorker:(lang:string,engine:number,options:object)=>Promise<Reader>};
let loader:Promise<Library>|undefined;
function library(){
  return loader??=new Promise<Library>((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='/ocr/tesseract.min.js';
    script.onload=()=>resolve((window as unknown as Window&{Tesseract:Library}).Tesseract);
    script.onerror=()=>{loader=undefined;reject(Error('Reader unavailable'));};
    document.head.append(script);
  });
}
export function mileageFromText(text:string,last:number|null){
  const values=new Set<number>();
  for(const line of text.split('\n')){
    if(/trip|range|distance|remaining|\bkm|rpm|mph/i.test(line))continue;
    for(const match of line.matchAll(/(?<![\d.,])\d{1,3}(?:,\d{3}){1,2}(?![\d.,])|(?<![\d.,])\d{4,7}(?![\d.,])/g)){
      const miles=Number(match[0].replaceAll(',',''));
      if(miles>2000000||miles===0)continue;
      if(last!==null&&(miles<last||miles-last>15000))continue;
      if(last===null&&!/\bodo(?:meter)?\b|mi(?:les)?\b/i.test(line))continue;
      values.add(miles);
    }
  }
  return values.size===1?[...values][0]:null;
}
export async function readDashboard(url:string,last:number|null,signal:AbortSignal){
  const photo=new Image();
  photo.src=url;
  await photo.decode();
  const engine=await library();
  signal.throwIfAborted();
  const reader=await engine.createWorker('eng',1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr/tesseract-core-lstm.wasm.js',langPath:'/ocr',workerBlobURL:false,errorHandler:()=>{}});
  const stop=()=>{void reader.terminate();};
  signal.addEventListener('abort',stop);
  try{
    signal.throwIfAborted();
    await reader.setParameters({tessedit_pageseg_mode:'11'});
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d')!;
    for(const crop of [false,true]){
      const w=photo.naturalWidth,h=photo.naturalHeight;
      canvas.width=Math.min(1800,w*2);
      canvas.height=Math.round(canvas.width*h/w);
      ctx.filter=crop?'grayscale(1) invert(1) contrast(1.6)':'grayscale(1)';
      if(crop)ctx.drawImage(photo,w*.15,h*.28,w*.7,h*.7,0,0,canvas.width,canvas.height);
      else ctx.drawImage(photo,0,0,canvas.width,canvas.height);
      const miles=mileageFromText((await reader.recognize(canvas)).data.text,last);
      if(miles!==null)return miles;
    }
    return null;
  }finally{signal.removeEventListener('abort',stop);stop();}
}
