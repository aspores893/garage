const icons={video:'M2 4h20v14H2z M10 8l5 3-5 3z M9 21h6',photo:'M3 3h18v18H3z M4 18l6-7 4 5 3-3 4 5 M16 7h.1',warning:'M12 3L2 21h20z M12 10v4 M12 17h.1',tool:'M4 2l4 2v3l13 13-2 2L6 9H4L2 5z M14 7l4-4 3 3-4 4 M10 14l-7 7-1-2 7-7 M15 9l-2 2',box:'M2 4h20v5H2z M4 9v12h16V9 M10 13h4',back:'M20 12H4 M11 5l-7 7 7 7',camera:'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',note:'M4 20l1-5L17 3l4 4L9 19z M14 6l4 4',play:'M6 2L22 12 6 22Z',check:'M4 12l5 5L20 6'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const q=selector=>document.querySelector(selector);
const pane=q('.scroll'),dialog=q('dialog'),camera=q('.camera');
document.body.classList.toggle('dark',location.search.includes('dark')||(!location.search.includes('light')&&matchMedia('(prefers-color-scheme: dark)').matches));
document.body.dataset.corners=new URLSearchParams(location.search).get('corners')||'soft';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const jobs=plan.map(({name,screens},jobIndex)=>({
 name,screens,note:'',status:jobIndex===0?'In progress':'Not started',cursor:jobIndex===0?3:0,
 state:screens.map((screen,i)=>({
  verified:false,checked:screen.rows.map((_,j)=>jobIndex===0&&i===3&&j<2),open:new Set(),scroll:0,time:0,photo:null
 }))
}));
let job=jobs[0],{screens,state,cursor:current}=job;
const closed=j=>['Done','Skipped','Incomplete','Deferred'].includes(j.status);
const nextOpen=()=>jobs.slice(jobs.indexOf(job)+1).concat(jobs.slice(0,jobs.indexOf(job))).find(j=>!closed(j));
const jobLabel=()=>job.name.toLowerCase();
const captures=[];
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const count=(list,kind)=>list.length?list.length+' '+kind+(list.length===1?'':'s'):'';
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
q('.back').innerHTML=icon('back')+'Back';
camera.innerHTML=icon('camera');

function rowMarkup(row,i){
 const info=row.items?'<ol>'+row.items.map(x=>'<li>'+x.label+' '+(x.detail||'')+'</li>').join('')+'</ol>':row.detail||'';
 const spec=row.specs?.[0]?.split(': ')[1]?.split(/,| \(/)[0];
 const saved=state[current],open=saved.open.has(i);
 return `<div class="row"><div class="line">
  <button class="tick" role="checkbox" aria-checked="${saved.checked[i]}" aria-label="${row.label}" data-tick="${i}"><i>${icon('check')}</i></button>
  <button class="action" aria-expanded="${open}" aria-controls="detail-${i}" data-line="${i}"><span>${row.label}</span>${spec?'<b>'+spec+'</b>':''}${row.at==null?'':'<time>'+clock(Math.floor(row.at))+'</time>'}</button>
 </div><div id="detail-${i}" class="fold${open?' open':''}" aria-hidden="${!open}"><div><div class="detail">${row.stop?'<strong>'+row.stop+'</strong>':''}${info}</div></div></div></div>`;
}

function render(direction=0){
 const step=screens[current],saved=state[current];
 q('.jobs').innerHTML=job.name+arrow+'<small>'+(closed(job)?job.status:'Job '+(jobs.indexOf(job)+1)+' of '+jobs.length)+'</small>';
 q('.progress').innerHTML=screens.map((_,i)=>'<i class="'+(i>current?'future':i===current?'current':'')+'"></i>').join('');
 q('.back').disabled=current===0;
 q('.next').innerHTML=(current===screens.length-1?'Review':'Next')+icon('back');
 const kit=[count(step.tools,'tool'),count(step.parts,'part')].filter(Boolean).join(' and ');
 pane.innerHTML=`<div class="tabs">
  <button class="chosen" data-view="video">${icon('video')}Video</button>
  <button data-view="photos">${icon('photo')}Photos ${step.photos.length}</button>
 </div>
 <div class="hero">
  <video playsinline preload="none" poster="${step.poster}" src="${step.file}"><track kind="captions" src="${step.captions}" srclang="en" label="English"></video>
  <button class="play" aria-label="Play video">${icon('play')}</button><span class="length">${clock(Math.round(step.duration))}</span>
  <img hidden alt=""><div hidden class="gallery"><button data-move="-1" aria-label="Previous photo">‹</button><button data-move="1" aria-label="Next photo">›</button></div><div hidden class="caption"></div>
 </div>
 <div class="content">
  <div class="summary">Step ${current+1} of ${screens.length}${closed(job)?'<button data-reopen>Reopen '+jobLabel()+'</button>':'<button class="skip">Skip '+jobLabel()+'</button>'}</div>
  <h2>${step.title}</h2>
  ${step.stop?'<div class="warn">'+icon('warning')+step.stop+'</div>':''}
  <div class="kits"><button class="reference">${icon('tool')}${kit}${arrow}</button></div>
  <div>${step.rows.map(rowMarkup).join('')}</div>
 </div>`;
 if(saved.time)q('video').currentTime=saved.time;
 if(saved.photo!==null)showPhoto(saved.photo);
 pane.scrollTop=saved.scroll;
 if(direction&&!reduced.matches)pane.animate([{opacity:.55,transform:'translateX('+direction*10+'px)'},{opacity:1,transform:'none'}],{duration:160,easing:'ease-out'});
}
function go(to,target=job){
 const video=q('video');
 video.pause();
 state[current].time=video.currentTime;
 state[current].scroll=pane.scrollTop;
 job.cursor=current;
 const direction=target===job?Math.sign(to-current):Math.sign(jobs.indexOf(target)-jobs.indexOf(job));
 job=target;
 screens=job.screens;
 state=job.state;
 job.cursor=to;
 current=to;
 render(direction);
}
function showPhoto(index){
 const on=index!==null,photos=screens[current].photos;
 state[current].photo=index;
 const video=q('video');
 video.pause();video.hidden=on;video.controls=false;
 q('.play').hidden=q('.length').hidden=on;
 q('.hero img').hidden=q('.gallery').hidden=q('.caption').hidden=!on;
 if(on){
  const [url,title]=photos[index];
  q('.hero img').src=url;q('.hero img').alt=title;
  q('.caption').textContent=(index+1)+' / '+photos.length+'   '+title;
 }
 q('[data-view=photos]').classList.toggle('chosen',on);
 q('[data-view=video]').classList.toggle('chosen',!on);
}
function sheet(html){
 q('video').pause();
 dialog.firstElementChild.innerHTML=html;
 dialog.lastElementChild.hidden=!!dialog.querySelector('.review-head');
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function planRows(){
 return jobs.map((j,i)=>`<button class="entry job" data-job="${i}">${j.name}<span>${j.status}</span></button>`).join('');
}
function outline(){
 sheet('<strong>Service plan</strong>'+planRows()+
 '<h3>'+job.name+'</h3>'+
 screens.map((s,i)=>`<button class="entry" data-go="${i}" ${i===current?'aria-current="step"':''}>${i+1}. ${s.title}</button>`).join('')+
 (closed(job)?'':'<button class="entry" data-review>Review '+jobLabel()+'</button>')+
 '<button class="entry" data-summary>Review service</button>'+
 '<button class="entry" data-gallery>Service photos ('+captures.length+')</button>');
}
function review(fromSummary=false){
 if(closed(job)&&!fromSummary){summary();return;}
 const next=nextOpen();
 const destination=!next?'':(next.status==='Paused'?'Resume ':'Go to ')+next.name.toLowerCase();
 const checks=screens.map((screen,i)=>
  `<label><input type="checkbox" data-verify="${i}" ${state[i].verified?'checked':''}>${screen.title}</label>`
 ).join('');
 sheet(reviewHead('Review '+jobLabel())+
  '<fieldset class="verify" aria-label="Job steps">'+checks+'</fieldset>'+
  noteField+
  '<button class="complete" data-complete>Mark '+jobLabel()+' complete</button>'+
  (next?'<button class="later" data-later>'+destination+'</button>':'')+
  '<div class="exceptions"><button data-skip>Skip job</button><button data-defer>Defer</button><button data-incomplete>Incomplete</button></div>');
 bindNote();
}
const noteField='<textarea rows="1" maxlength="1000" placeholder="Note" aria-label="Job note"></textarea>';
function bindNote(){
 const input=dialog.querySelector('textarea');
 input.value=job.note;
 input.oninput=()=>{job.note=input.value;};
}
function reviewHead(title){
 return `<div class="review-head"><strong>${title}</strong>
  <button data-close aria-label="Close review"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>`;
}
function summary(){
 const ordered=jobs.slice().sort((a,b)=>Number(closed(a))-Number(closed(b)));
 sheet(reviewHead('Review service')+ordered.map(j=>
  `<button class="entry job" data-review-job="${jobs.indexOf(j)}">${j.name}<span>${closed(j)?j.status:'Review ›'}</span></button>`
 ).join('')+(jobs.every(closed)?'<button class="complete" data-finish>Finish service</button>':''));
 dialog.querySelectorAll('[data-review-job]').forEach((button,i)=>{
  if(!ordered[i].note.trim())return;
  const note=document.createElement('p');
  note.className='saved-note';
  note.textContent=ordered[i].note;
  button.after(note);
 });
}
function visit(target){
 if(target!==job&&job.status==='In progress')job.status='Paused';
 if(!closed(target))target.status='In progress';
 dialog.close();
 go(target.cursor,target);
}
function decide(status){
 job.status=status;
 const next=nextOpen();
 if(next)visit(next);
 else{
  go(current);
  summary();
 }
}
function onReviewBackdrop(event){
 if(event.target!==dialog||!dialog.querySelector('.review-head'))return false;
 const {left,right,top,bottom}=dialog.getBoundingClientRect();
 return event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom;
}
let pressedOutside=false;
dialog.addEventListener('pointerdown',event=>{pressedOutside=onReviewBackdrop(event);});
dialog.addEventListener('click',event=>{
 if(pressedOutside&&onReviewBackdrop(event))dialog.close();
 pressedOutside=false;
});
dialog.addEventListener('change',event=>{
 const input=event.target;
 if(input.matches('[data-verify]'))state[+input.dataset.verify].verified=input.checked;
});
document.addEventListener('click',async event=>{
 const b=event.target.closest('button');
 if(!b)return;
 const d=b.dataset,step=screens[current],saved=state[current],video=q('video');
 if(b===camera){
  video.pause();
  q('#capture').click();
 }else if(b.matches('.back'))go(current-1);
 else if(b.matches('.next')){
  if(current===screens.length-1)review();
  else go(current+1);
 }else if(b.matches('.quit')){
  sheet('<strong>Garage preview</strong><p>'+job.name+', step '+(current+1)+' of '+screens.length+'</p><p>Changes and photos clear when you reload.</p><button class="entry" data-close>Resume '+jobLabel()+'</button>');
 }else if(b.matches('.jobs'))outline();
 else if(b.matches('.skip')){
  sheet('<strong>Skip '+jobLabel()+'?</strong><p>This job will stay due. Your place and photos will be kept.</p>'+
   noteField+'<button class="complete" data-skip>Skip '+jobLabel()+'</button>');
  bindNote();
 }else if('skip' in d)decide('Skipped');
 else if('complete' in d)decide('Done');
 else if('later' in d){const next=nextOpen();if(next)visit(next);}
 else if('incomplete' in d)decide('Incomplete');
 else if('finish' in d){
  if(!jobs.every(closed)){summary();return;}
  sheet(reviewHead('Service finished')+'<p>Preview only. No service record was saved.</p>');
 }
 else if('defer' in d)decide('Deferred');
 else if('summary' in d)summary();
 else if('reviewJob' in d){
  const target=jobs[+d.reviewJob];
  visit(target);
  review(true);
 }
 else if('review' in d)review();
 else if('job' in d)visit(jobs[+d.job]);
 else if('reopen' in d){job.status='In progress';go(current);}
 else if('gallery' in d){
  sheet('<strong>Service photos</strong><p>Preview photos clear when you reload.</p>'+captures.map(url=>'<img alt="Preview capture" src="'+url+'">').join(''));
 }else if('go' in d){
  dialog.close();
  if(+d.go!==current)go(+d.go);
 }else if('close' in d)dialog.close();
 else if('tick' in d){
  const i=+d.tick;
  saved.checked[i]=!saved.checked[i];
  b.classList.toggle("just-checked",saved.checked[i]);
  b.setAttribute('aria-checked',String(saved.checked[i]));
 }else if('line' in d){
  const i=+d.line,open=!saved.open.has(i),fold=b.closest('.row').querySelector('.fold');
  if(open)saved.open.add(i);else saved.open.delete(i);
  b.setAttribute('aria-expanded',String(open));
  fold.classList.toggle('open',open);
  fold.setAttribute('aria-hidden',String(!open));
  if(open){
   if(saved.photo===null&&step.rows[i].at!==undefined)video.currentTime=step.rows[i].at;
   // Reveal only the space the fold has opened so far. Keep the tapped row in view.
   function reveal(){
    if(!fold.isConnected||!saved.open.has(i))return;
    const box=fold.getBoundingClientRect(),view=pane.getBoundingClientRect();
    const delta=Math.min(box.bottom-view.bottom+12,box.top-view.top-b.offsetHeight-8);
    if(delta>0)pane.scrollTop+=delta;
    if(fold.getAnimations().length)requestAnimationFrame(reveal);
   }
   requestAnimationFrame(reveal);
  }
 }else if(d.view)showPhoto(d.view==='photos'?saved.photo??0:null);
 else if(d.move)showPhoto((saved.photo+step.photos.length+Number(d.move))%step.photos.length);
 else if(b.matches('.play')){
  try{
   await video.play();
   video.controls=true;b.hidden=b.nextElementSibling.hidden=true;
  }catch{if(video.isConnected)sheet('The preview video is unavailable.')}
 }else if(b.matches('.reference')){
  sheet(['tools','parts'].filter(k=>step[k].length).map(k=>'<strong>'+(k==='tools'?'Tools':'Parts')+'</strong><ul>'+step[k].map(x=>'<li>'+x+'</li>').join('')+'</ul>').join(''));
 }
});
q('#capture').onchange=event=>{
 const file=event.target.files[0];
 if(!file)return;
 captures.push(URL.createObjectURL(file));
 camera.innerHTML=icon('camera')+'<span>'+captures.length+'</span>';
 camera.setAttribute('aria-label','Take a preview photo, '+captures.length+' captured');
 camera.classList.add('received');
 setTimeout(()=>camera.classList.remove('received'),360);
 event.target.value='';
};
render();
if(location.hash==='#review')review();
if(location.hash==='#service')summary();
if(location.hash==='#checklist')requestAnimationFrame(()=>pane.scrollTop=pane.scrollHeight);
