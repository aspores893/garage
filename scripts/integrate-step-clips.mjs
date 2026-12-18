// Step video clips (docs/STEP-VIDEO-PLAN.md): builds src/content/step-clips.json from the verified segment lists in
// gitignored local-videos/step-clips/<job>/verified-index.tsv, and with --cut renders each step's clip into gitignored
// public/guide/local-video/: one clip per guided screen, holding each source video's footage for that screen as one unbroken
// stretch (widen below), re-encoded to WebM
// (VP9/Opus, 1280x720) with a WebP poster frame and WebVTT captions taken from the source videos' word-timed YouTube captions
// (mute segments get none). --sources links the full source videos for the player's "Full video".
// Every step key must exist in src/content/guided-research.json, segments must fall inside their source video, and each
// sub-step must hold at least 6 s of verified footage and carry its coverage and evidence. The owner's videos and the clips are never committed.
// Usage: node scripts/integrate-step-clips.mjs [--cut] [--check] [--force] [job...]
import {readFileSync,writeFileSync,existsSync,mkdirSync,renameSync,rmSync,linkSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {homedir} from 'node:os';
import assert from 'node:assert/strict';

const root=new URL('../',import.meta.url).pathname;
const videos=root+'local-videos/';
// Overrides for testing: STEP_CLIPS_INDEX (index folder), STEP_CLIPS_OUT (media folder), STEP_CLIPS_JSON (target file).
const indexDir=process.env.STEP_CLIPS_INDEX??videos+'step-clips/';
const out=process.env.STEP_CLIPS_OUT??root+'public/guide/local-video/';
const tools=homedir()+'/.local/share/homebase-garage-tools/ffmpeg/';
const args=process.argv.slice(2);
const cut=args.includes('--cut'),check=args.includes('--check'),force=args.includes('--force'),sourcesOnly=args.includes('--sources');
const only=args.filter(a=>!a.startsWith('--'));
const ENCODER='vp9-crf33-rt6-720p-opus64-v3';

const JOBS={
  'camry-oil':'camry:oil-filter',
  'camry-transaxle':'camry:transaxle',
  'camry-engine-coolant':'camry:engine-coolant',
  'camry-inverter':'camry:inverter',
  'camry-brake-fluid':'camry:brake-fluid',
  'crv-oil':'crv:oil-filter',
  'crv-cvt':'crv:cvt',
  'crv-differential':'crv:diff',
  'crv-coolant':'crv:coolant-drain-fill',
  'crv-brake-bleed':'crv:brake-fluid',
  'camry-rotate':'camry:rotate',
  'crv-rotate':'crv:rotate',
  // Found and vetted for the owner (2026-12-12, docs/video-research/).
  'crv-plugs':'crv:plugs',
  'crv-engine-filter':'crv:engine-filter',
  'crv-cabin-filter':'crv:cabin-filter',
  'crv-battery':'crv:battery-replace',
  'camry-plugs':'camry:plugs',
  'camry-hv-clean':'camry:hv-clean',
  'camry-engine-filter':'camry:engine-filter',
  'camry-cabin-filter':'camry:cabin-filter',
  'camry-battery':'camry:battery-replace',
  // Generic footage for both cars (owner, 2026-12-14: "can be generic"); played on the wheel screen's Tread row.
  'tires-tread':'all:tires',
};
// Jobs outside the guided tasks: the steps their clips may show.
// poster: the source second for the poster frame, clear of the centered play button.
const GENERIC={'all:tires':{steps:['tread'],sourceLabel:'Driver’s Therapy, tread depth gauge',poster:81}};
// The owner's list (docs/STEP-VIDEO-PLAN.md, "Video sources").
const SOURCES={
  'camry-oil-1':'sfUQf7rbpRE','camry-oil-2':'bnRAW2Z50Ko','camry-transmission-1':'glVev7l9uLM',
  'camry-transmission-2':'I1fP-RKsqG0','camry-coolant-1':'Ic89MAh_2Zg','camry-coolant-2':'aM0BFEWugfA',
  'camry-coolant-3':'_lWLMJ_4G24','camry-brake-fluid':'jpiXOBRkZs4','crv-oil-1':'PK44uWkVS_w','crv-oil-2':'dMOwKtw0I34',
  'crv-transmission-1':'vBqMrVXTemw','crv-transmission-2':'yDUzuMUnHO4','crv-differential':'d3pFgIFtBos',
  'crv-coolant-1':'vsCCKxbfYKM','crv-coolant-2':'Mk7hH-tD6IY','crv-brake-bleed':'qwxg1R-ndww',
  // Every lifting step uses the owner's jack-and-stands video for that car (owner, 2026-12-08).
  'camry-jack-points':'j8tzZTviVnU','crv-jack-points':'BsP7V8WLkTA',
  // Found and vetted for the owner (2026-12-12, docs/video-research/crv.md).
  'crv-spark-plugs':'OU_XfBSXH_k','crv-engine-filter':'rgF72g6PH-Q','crv-cabin-filter':'rgF72g6PH-Q','crv-tire-rotation':'_J1cDAlGMqg','crv-battery':'1oENWhvo82A','camry-spark-plugs':'DPx_kY5T4kU','camry-hv-filter':'0GpbRdiI65A','camry-engine-air-filter':'QglEq_hIa6I','camry-cabin-air-filter':'Gvg_NQSAN6o','camry-battery-replace':'RgvZQedgpdY',
  'camry-tire-rotation':'YuolOpCpjZ4','camry-oil-rotation-wiseman':'VV11vTfXPnY',
  // Found and vetted for the owner (2026-12-14, docs/STEP-VIDEO-PLAN.md).
  'tread-depth-gauge':'Xlg_tTqFVEA',
  // OnlySmithStuff, 2021 Camry Hybrid coolant (2026-12-14, docs/video-research/camry-coolant-onlysmithstuff.md).
  'camry-coolant-4':'dZ1eESMPQ5M',
  // Generic lowering off stands (owner, 2026-12-14: "can be generic"; docs/video-research/brakes.md section 6).
  'generic-lowering':'fLMSeSBiTNg',
};
const BRAKE_VIDEO_LABELS={
  'camry-brake-fluid':'The Car Care Nut, 2013 Corolla',
  'crv-brake-bleed':'Spencer’s Garage, 2017 CR-V',
};

// Footage borrowed from the other car is labeled with its car (owner, 2026-12-14: the Camry video has no torque footage).
const OTHER_CAR_LABELS={'crv-tire-rotation':'RickMakes, 2018 CR-V'};
// Coolant clips mix videos (owner, 2026-12-14): the owner's car (Meegs304 and OnlySmithStuff, 2021 Camry Hybrid) unlabeled,
// the gas Camry and The Car Care Nut's Prius labeled while their part plays.
// Sponsor segments, in source seconds: the only footage ever cut from inside a stretch (owner, 2026-12-14: "do not cut
// anything out of the inside of the clip … except for sponsored segments"). Checked against the word-timed captions.
const SPONSORS={
  'camry-coolant-3':[[693.6,752.8]], // "before we continue with this video" … emanualonline discount code … "having said that"
  'camry-battery-replace':[[387,411]], // "hey guys real quick" … like and subscribe, LED promo code … "back to the video"
};
const RANGE_LABELS={'camry-coolant-1':'2018–24 Camry 2.5 L, gas','camry-coolant-3':'The Car Care Nut, 2010 Prius','generic-lowering':'Revive My Ride, another car'};

const tasks=JSON.parse(readFileSync(root+'src/content/guided-research.json','utf8')).tasks;
const probe=(file,entries)=>execFileSync(tools+'ffprobe',['-v','error','-show_entries',entries,'-of','csv=p=0',file],{encoding:'utf8'}).trim();
const durations={};
const sourceDuration=stem=>durations[stem]??=Number(probe(videos+(existsSync(videos+stem+'.webm')?stem+'.webm':stem+'.720p.mp4'),'format=duration'));
// Cut from the 720p download where YouTube had no 720p WebM; the timeline is the same as the WebM's.
const cutSource=stem=>existsSync(videos+stem+'.720p.mp4')?videos+stem+'.720p.mp4':videos+stem+'.webm';

// ---- verified segment lists
function readIndex(job){
  const file=BRAKE_VIDEO_LABELS[job]&&!process.env.STEP_CLIPS_INDEX?root+`research/automotive/implementation/${job}-clips.tsv`:indexDir+`${job}/verified-index.tsv`;
  if(!existsSync(file))return null;
  const [head,...lines]=readFileSync(file,'utf8').replace(/\r/g,'').split('\n').filter(l=>l.trim());
  const keys=head.split('\t');
  assert.deepEqual(keys,['step','seq','source','start','end','audio','covers','evidence','notes'],job+': header');
  return lines.map(line=>{
    const cells=line.split('\t');
    assert.equal(cells.length,keys.length,`${job}: ${line}`);
    return Object.fromEntries(keys.map((k,i)=>[k,cells[i].trim()]));
  });
}

// Every job's verified footage and the screen it plays on: a stretch never runs through footage verified for another step.
const footage=[];
function groupJob(job){
  const taskId=JOBS[job],generic=GENERIC[taskId],task=generic?{steps:generic.steps.map(key=>({key,guide:{}}))}:tasks[taskId];
  assert(task,job+': unknown task '+taskId);
  const rows=readIndex(job)??[];
  const order=[...new Set(task.steps.flatMap(s=>[...(s.guide.from??[]),s.key]))];
  const byStep=new Map();
  for(const row of rows){
    if(BRAKE_VIDEO_LABELS[job]&&row.source!=='generic-lowering')assert.equal(row.source,job);
    assert(order.includes(row.step),`${job}: unknown step ${row.step}`);
    assert(SOURCES[row.source],`${job}: unknown source ${row.source}`);
    // Never muted (owner, 2026-12-14: "Don't silence stuff").
    assert.equal(row.audio,'original',`${job}: ${row.step} ${row.seq} must keep its sound`);
    const start=Number(row.start),end=Number(row.end);
    assert(Number.isFinite(start)&&Number.isFinite(end)&&0<=start&&start<end,`${job}: range ${row.step} ${row.seq}`);
    assert(end<=sourceDuration(row.source)+0.05,`${job}: ${row.step} ${row.seq} ends after ${row.source}`);
    assert(row.covers&&row.covers!=='-',`${job}: ${row.step} ${row.seq} has no coverage`);
    assert(row.evidence&&row.evidence!=='-',`${job}: ${row.step} ${row.seq} has no evidence`);
    if(!byStep.has(row.step))byStep.set(row.step,[]);
    byStep.get(row.step).push({seq:Number(row.seq),source:row.source,start,end,audio:row.audio,
      covers:row.covers,evidence:row.evidence,notes:row.notes==='-'?'':row.notes});
  }
  const vehicle=taskId.split(':')[0];
  // One clip per guided screen (owner, 2026-12-14: a chapter where the video moves on, not a cut): the screen's sub-steps
  // share it. A parts list stays its own clip; it belongs with Prepare.
  const screens=task.steps.map(s=>({key:s.key,from:s.guide.from??[]}));
  const screenOf=sub=>sub.endsWith('-parts')?sub:(screens.find(row=>row.key===sub)??screens.find(row=>row.from.includes(sub)))?.key;
  const groups=new Map();
  for(const [step,segments] of [...byStep].sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0]))){
    segments.sort((a,b)=>a.seq-b.seq);
    segments.forEach((s,i)=>assert.equal(s.seq,i+1,`${job}: ${step} seq must run 1..n`));
    const key=screenOf(step);
    assert(key,`${job}: ${step} is on no screen`);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(...segments.map(s=>({...s,step})));
  }
  for(const [screen,segments] of groups){
    const verified=Math.round(segments.reduce((sum,s)=>sum+s.end-s.start,0)*100)/100;
    assert(verified>=6,`${job}: ${screen} totals ${verified} s of verified footage (at least 6 s)`);
  }
  for(const [screen,segments] of groups)for(const s of segments)footage.push({job,screen,step:s.step,source:s.source,start:s.start,end:s.end});
  return {taskId,generic,vehicle,groups};
}
function buildClips(job,grouped){
  const {taskId,generic,vehicle,groups}=grouped;
  return [...groups].map(([step,segments])=>{
    const id=`${taskId.replace(':','-')}-${step}`;
    const ranges=widen(segments,job,step);
    segments.sort((a,b)=>a.at-b.at);
    const duration=Math.round(ranges.reduce((sum,r)=>sum+r.end-r.start,0)*100)/100;
    const borrowed=segments.map(s=>s.source).find(source=>!source.startsWith(vehicle+'-')&&OTHER_CAR_LABELS[source]);
    return {id,vehicle,task:taskId,step,steps:[...new Set(segments.map(s=>s.step))],...(generic?{sourceLabel:generic.sourceLabel}:{}),...(borrowed?{sourceLabel:OTHER_CAR_LABELS[borrowed]}:{}),...(BRAKE_VIDEO_LABELS[job]?{sourceLabel:BRAKE_VIDEO_LABELS[job]}:{}),file:`/guide/local-video/${id}.webm`,poster:`/guide/local-video/${id}.webp`,captions:`/guide/local-video/${id}.vtt`,duration,
      ranges,segments:segments.map(({seq,audio,...s})=>({...s,video:`https://www.youtube.com/watch?v=${SOURCES[s.source]}&t=${Math.floor(s.start)}s`}))};
  });
}

// ---- context (owner, 2026-12-14: "the clips were cut poorly which lost a lot of context before and after")
// Each verified segment gets the lead-in before it and the end of what is being said after it: from the beginning of an
// utterance 2-8 s before the verified start (3 s without narration) to where the speaker pauses, 2-6 s after the verified end.
// Then each source video plays as one unbroken stretch from its first lead-in to its last tail, whatever lies between
// (owner, 2026-12-14: "do not cut anything out of the inside of the clip or cut out video between the start and end of the
// clips. except for sponsored segments"). It jumps only past a sponsor, or past footage verified for a step that isn't on
// this screen (another screen of the job, or another job): there a chapter makes sense, not a cut (owner, 2026-12-14).
// Sources play in the order they first appear, each in its own time order.
// ranges: what the clip file holds; segment.at: where each verified segment starts in the clip; segment.lead: where its
// lead-in starts (its chapter).
const PAUSE=0.9,LEAD_MIN=2,LEAD_MAX=8,LEAD_SILENT=3,TAIL_MIN=2,TAIL_MAX=6;
const round=x=>Math.round(x*100)/100;
function widen(segments,job,screen){
  const padded=segments.map(s=>{
    const list=words(s.source),length=sourceDuration(s.source);
    // An utterance starts at a word after a pause; it ends at a word followed by a pause.
    const starts=list.filter((x,i)=>i===0||x.t-list[i-1].t>=PAUSE).map(x=>x.t);
    const lead=starts.filter(t=>t<=s.start-LEAD_MIN&&t>=s.start-LEAD_MAX).at(-1);
    const from=lead??(list.some(x=>x.t>=s.start-LEAD_MAX&&x.t<=s.start)?s.start-LEAD_MIN:s.start-LEAD_SILENT);
    const ends=list.filter((x,i)=>i===list.length-1||list[i+1].t-x.t>=PAUSE).map(x=>x.t+0.6);
    const talking=list.some(x=>x.t>=s.end-1&&x.t<=s.end+0.5);
    const to=talking?Math.min(s.end+TAIL_MAX,Math.max(s.end+TAIL_MIN,ends.find(t=>t>=s.end)??s.end+TAIL_MIN)):s.end+TAIL_MIN;
    // [exact], [exact-start] or [exact-end] in the notes: no context on that side (it would run into a sponsor).
    const exactStart=/\[exact(-start)?\]/.test(s.notes),exactEnd=/\[exact(-end)?\]/.test(s.notes);
    return {from:exactStart?s.start:Math.max(0,from),to:exactEnd?s.end:Math.min(length,to)};
  });
  const ranges=[];let clipTime=0;
  for(const source of new Set(segments.map(s=>s.source))){
    const mine=segments.map((s,i)=>({s,p:padded[i]})).filter(x=>x.s.source===source).sort((a,b)=>a.s.start-b.s.start);
    const own=x=>mine.some(m=>m.s.start===x.start&&m.s.end===x.end);
    const foreign=footage.filter(x=>x.source===source&&!(x.job===job&&x.screen===screen)&&!x.step.endsWith('-parts')&&!own(x));
    const stretches=[];
    for(const {s,p} of mine){
      const last=stretches.at(-1);
      if(last&&!foreign.some(x=>x.start<s.start&&x.end>last.verified)){last.to=Math.max(last.to,p.to);last.verified=Math.max(last.verified,s.end);continue;}
      if(last)last.to=Math.min(last.to,Math.max(last.verified,p.from));
      stretches.push({from:last?Math.max(p.from,last.to):p.from,to:p.to,verified:s.end});
    }
    const pieces=[];
    for(const {from,to} of stretches){
      let at=from;
      for(const [a,b] of (SPONSORS[source]??[]).filter(([a,b])=>b>from&&a<to).sort((x,y)=>x[0]-y[0])){
        for(const {s} of mine)assert(s.end<=a||s.start>=b,`${source}: ${s.step} ${s.start}-${s.end} overlaps the sponsor at ${a}-${b}`);
        if(a-at>=0.5)pieces.push([at,a]);
        at=Math.max(at,b);
      }
      if(to-at>=0.5)pieces.push([at,to]);
    }
    for(const [a,b] of pieces){
      ranges.push({source,start:round(a),end:round(b),at:round(clipTime),...(RANGE_LABELS[source]&&{label:RANGE_LABELS[source]})});
      clipTime+=round(b)-round(a);
    }
  }
  segments.forEach((s,i)=>{
    const range=ranges.find(r=>r.source===s.source&&s.start>=r.start-0.01&&s.start<r.end);
    assert(range,`${s.source} ${s.start}: no stretch`);
    s.at=round(range.at+s.start-range.start);
    s.lead=round(range.at+Math.max(padded[i].from,range.start)-range.start);
  });
  return ranges;
}

// Phones show the browser's own captions: their bottom edge sits above the player's control bar.
// No cue position: Chrome drops a 'line:N%,end' setting, and the app draws captions itself except in the iPhone's player.
const ABOVE_CONTROLS='';
// ---- captions: YouTube rolling captions repeat the previous cue's new line; keep only new lines, word-timed
const sec=v=>v.split(':').map(Number).reduce((a,x)=>a*60+x,0);
const wordCache={};
function words(stem){
  if(wordCache[stem])return wordCache[stem];
  let file=videos+stem+'.en-orig.vtt';
  if(!existsSync(file))file=videos+stem+'.en.vtt';
  const result=[];let lastNew=null;
  for(const block of readFileSync(file,'utf8').replace(/^\uFEFF/,'').split('\n\n')){
    const lines=block.replace(/^\n+/,'').split('\n');
    if(!lines[0]?.includes('-->'))continue;
    const cueStart=sec(lines[0].split(' --> ')[0].trim());
    for(const line of lines.slice(1)){
      const plain=line.replace(/<[^>]+>/g,'').trim();
      if(!plain||plain===lastNew)continue;
      lastNew=plain;
      let t=cueStart;
      for(const piece of line.split(/(<(?:\d\d:)?\d\d:\d\d\.\d\d\d>)/)){
        if(/^<(?:\d\d:)?\d\d:\d\d\.\d\d\d>$/.test(piece)){t=sec(piece.slice(1,-1));continue;}
        for(let w of piece.replace(/<\/?c[^>]*>/g,'').split(/\s+/)){
          w=w.replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&').replace(/&nbsp;/g,'').trim();
          if(!w||w==='>>'||w.startsWith('[')||w.endsWith(']'))continue;
          if(/^(um+|uh+|hmm+|foreign)[,.]?$/i.test(w))continue;
          result.push({t,w});
        }
      }
    }
  }
  return wordCache[stem]=result;
}
const stamp=s=>{const ms=Math.max(0,Math.round(s*1000));const h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,x=(ms/1000)%60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${x.toFixed(3).padStart(6,'0')}`;};
function captions(clip){
  const cues=[];let offset=0;
  for(const s of clip.ranges){
    const length=s.end-s.start;
    {
      const list=words(s.source).filter(x=>x.t>=s.start&&x.t<s.end-0.15).map(x=>({t:offset+x.t-s.start,w:x.w}));
      let cue=null;
      list.forEach((x,i)=>{
        const text=cue?cue.text+' '+x.w:x.w;
        const prev=list[i-1];
        if(!cue||x.t-prev.t>0.9||text.length>74||(/[.?!]$/.test(prev.w)&&cue.text.length>=15)){
          if(cue)cues.push(cue);
          cue={start:x.t,last:x.t,text:x.w,limit:offset+length};
        }else{cue.text=text;cue.last=x.t;}
      });
      if(cue)cues.push(cue);
    }
    offset+=length;
  }
  cues.forEach((c,i)=>{
    const next=cues[i+1]?.start??c.limit;
    c.end=Math.min(next,c.limit,Math.max(c.last+0.7,c.start+0.9));
  });
  if(clip.task==='camry:brake-fluid'){
    for(const cue of cues){
      cue.text=cue.text.replace('a bleeder eye open','a bleeder open').replace('says two pump','says “to pump”');
    }
  }
  // Auto-captions write 1/32 as "132nd" and 6/32 as "632".
  if(clip.task==='all:tires'){
    for(const cue of cues)cue.text=cue.text.replace(/\b132nd\b/g,'1/32').replace(/\b([2-9])32\b/g,'$1/32');
  }
  // Two balanced lines when a cue is longer than one 42-character line.
  const lines=text=>{
    if(text.length<=42)return text;
    const spaces=[...text.matchAll(/ /g)].map(m=>m.index);
    const cut=spaces.reduce((best,i)=>Math.abs(i-text.length/2)<Math.abs(best-text.length/2)?i:best,spaces[0]);
    return text.slice(0,cut)+'\n'+text.slice(cut+1);
  };
  return 'WEBVTT\n\n'+cues.filter(c=>c.end-c.start>=0.3).map(c=>`${stamp(c.start)} --> ${stamp(c.end)}${ABOVE_CONTROLS}\n${lines(c.text)}\n`).join('\n');
}

// ---- full source videos with jump points (owner, 2026-12-12: "snap points in the videos rather than cutting clips out")
// The player plays the whole source video from each step's segments, so the owner keeps the context before and after.
// Nothing is muted (owner, 2026-12-12): the step on screen gives the manufacturer's numbers.
const sourceFile=stem=>existsSync(videos+stem+'.720p.mp4')?stem+'.720p.mp4':stem+'.webm';
function fullCues(stem){
  const list=words(stem),cues=[];let cue=null;
  list.forEach((x,i)=>{
    const text=cue?cue.text+' '+x.w:x.w,prev=list[i-1];
    if(!cue||x.t-prev.t>0.9||text.length>74||(/[.?!]$/.test(prev.w)&&cue.text.length>=15)){if(cue)cues.push(cue);cue={start:x.t,last:x.t,text:x.w};}
    else{cue.text=text;cue.last=x.t;}
  });
  if(cue)cues.push(cue);
  cues.forEach((c,i)=>{c.end=Math.min(cues[i+1]?.start??c.last+2,Math.max(c.last+0.7,c.start+0.9));});
  return cues;
}
function sourceEntries(clips){
  const stems=[...new Set(clips.flatMap(c=>c.segments.map(s=>s.source)))].sort();
  return Object.fromEntries(stems.map(stem=>[stem,{file:`/guide/local-video/source/${sourceFile(stem)}`,
    captions:`/guide/local-video/source/${stem}.vtt`,duration:Math.round(sourceDuration(stem)*100)/100}]));
}
function writeSource(stem){
  const dir=out+'source/';
  mkdirSync(dir,{recursive:true});
  const from=videos+sourceFile(stem),to=dir+sourceFile(stem);
  // A hard link: the served copy takes no extra space.
  if(!existsSync(to)||statSync(to).ino!==statSync(from).ino){if(existsSync(to))rmSync(to);linkSync(from,to);}
  const lines=text=>{
    if(text.length<=42)return text;
    const spaces=[...text.matchAll(/ /g)].map(m=>m.index);
    const cutAt=spaces.reduce((best,i)=>Math.abs(i-text.length/2)<Math.abs(best-text.length/2)?i:best,spaces[0]);
    return text.slice(0,cutAt)+'\n'+text.slice(cutAt+1);
  };
  const cues=fullCues(stem).filter(c=>c.end-c.start>=0.3);
  writeFileSync(dir+stem+'.vtt','WEBVTT\n\n'+cues.map(c=>`${stamp(c.start)} --> ${stamp(c.end)}${ABOVE_CONTROLS}\n${lines(c.text)}\n`).join('\n'));
}

// ---- render: VP9/Opus WebM (owner, 2026-12-14: small files, fast realtime encode; iPhones need iOS 17.4), plus a WebP poster
/** The poster's moment in the clip: a chosen source second, else a second into the first verified segment. */
function posterAt(clip){
  const second=GENERIC[clip.task]?.poster;
  const range=second===undefined?null:clip.ranges.find(r=>r.start<=second&&second<r.end);
  return range?range.at+second-range.start:clip.segments[0].at+1;
}
function render(clip){
  const signature=createHash('sha256').update(JSON.stringify([ENCODER,clip.ranges.map(s=>[s.source,s.start,s.end,'original',
    existsSync(videos+s.source+'.720p.mp4')]),clip.segments[0].at,...(GENERIC[clip.task]?[posterAt(clip)]:[])])).digest('hex').slice(0,16);
  const webm=out+clip.id+'.webm',sig=out+clip.id+'.sig',poster=out+clip.id+'.webp';
  writeFileSync(out+clip.id+'.vtt',captions(clip));
  if(!force&&existsSync(webm)&&existsSync(poster)&&existsSync(sig)&&readFileSync(sig,'utf8')===signature)return false;
  const inputs=[],filters=[],pairs=[];
  clip.ranges.forEach((s,i)=>{
    const length=(s.end-s.start).toFixed(3);
    inputs.push('-ss',String(s.start),'-t',length,'-i',cutSource(s.source));
    const v=inputs.filter(x=>x==='-i').length-1;
    filters.push(`[${v}:v:0]trim=0:${length},setpts=PTS-STARTPTS,fps=30,scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p[v${i}]`);
    filters.push(`[${v}:a:0]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${length},asetpts=PTS-STARTPTS[a${i}]`);
    pairs.push(`[v${i}][a${i}]`);
  });
  filters.push(`${pairs.join('')}concat=n=${clip.ranges.length}:v=1:a=1[v][a]`);
  const stage=out+clip.id+'.staged.webm';
  execFileSync(tools+'ffmpeg',['-v','error','-nostdin',...inputs,'-filter_complex',filters.join(';'),'-map','[v]','-map','[a]',
    '-c:v','libvpx-vp9','-crf','33','-b:v','0','-deadline','realtime','-cpu-used','6','-row-mt','1','-threads','3',
    '-c:a','libopus','-b:a','64k','-y',stage],{stdio:['ignore','inherit','inherit']});
  const actual=Number(probe(stage,'format=duration'));
  assert(Math.abs(actual-clip.duration)<0.15+0.04*clip.ranges.length,`${clip.id}: rendered ${actual} s, expected ${clip.duration} s`);
  // The poster is the first verified moment, a second in, unless the job names one.
  execFileSync(tools+'ffmpeg',['-v','error','-nostdin','-ss',String(Math.min(actual-0.1,posterAt(clip))),'-i',stage,
    '-frames:v','1','-vf','scale=960:-2','-c:v','libwebp','-quality','72','-y',poster]);
  renameSync(stage,webm);
  writeFileSync(sig,signature);
  return true;
}

// ---- main
const jobs=only.length?only:Object.keys(JOBS);
for(const j of jobs)assert(JOBS[j],'unknown job '+j);
const target=process.env.STEP_CLIPS_JSON??root+'src/content/step-clips.json';
const previous=existsSync(target)?JSON.parse(readFileSync(target,'utf8')).clips:[];
const grouped=Object.fromEntries(Object.keys(JOBS).map(job=>[job,groupJob(job)]));
const built=Object.keys(JOBS).flatMap(job=>jobs.includes(job)?buildClips(job,grouped[job]):previous.filter(c=>c.task===JOBS[job]));
const sources=sourceEntries(built);
const document=JSON.stringify({note:'Generated by scripts/integrate-step-clips.mjs from the verified segment lists in local-videos/step-clips. Do not edit by hand. Media lives in gitignored public/guide/local-video/.',sources,clips:built},null,1)+'\n';
if(check){
  assert.equal(readFileSync(target,'utf8'),document,'src/content/step-clips.json is out of date');
  console.log(`step-clips.json up to date: ${built.length} clips`);
}else{
  writeFileSync(target,document);
  console.log(`wrote ${target.replace(root,'')}: ${built.length} clips`);
}
if(cut||sourcesOnly){
  for(const stem of Object.keys(sources))writeSource(stem);
  console.log(`linked ${Object.keys(sources).length} source videos with captions`);
}
if(cut){
  mkdirSync(out,{recursive:true});
  for(const clip of built.filter(c=>jobs.includes(Object.keys(JOBS).find(j=>JOBS[j]===c.task)))){
    const made=render(clip);
    console.log(`${made?'cut ':'kept'} ${clip.id} ${clip.duration}s ${clip.segments.length} segment(s)`);
  }
  // Only this run's leftovers: another run (the other car's jobs) may be encoding beside it.
  const mine=new Set(built.filter(c=>jobs.includes(Object.keys(JOBS).find(j=>JOBS[j]===c.task))).map(c=>c.id));
  for(const stale of execFileSync('ls',[out],{encoding:'utf8'}).split('\n').filter(f=>f.includes('.staged.')&&mine.has(f.split('.staged.')[0])))rmSync(out+stale);
}
