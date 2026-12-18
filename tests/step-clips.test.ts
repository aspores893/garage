import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

// Step video clips (docs/STEP-VIDEO-PLAN.md). The media is local-only; these checks run on the generated mapping.
type Segment = { step:string; source:string; start:number; end:number; covers:string; evidence:string; notes:string; video:string; at:number; lead:number };
type Range = { source:string; start:number; end:number; at:number };
/** step: the guided screen (or a parts list); steps: the researched sub-steps it shows. */
type Clip = { id:string; vehicle:string; task:string; step:string; steps:string[]; file:string; poster:string; captions:string; duration:number; segments:Segment[]; ranges:Range[] };
/** Reviewed moments, as `source@seconds`. */
const moment = (value:string) => ({ source:value.slice(0, value.lastIndexOf('@')), time:Number(value.slice(value.lastIndexOf('@') + 1)) });
// The only footage cut from inside a stretch (owner, 2026-12-14), as in scripts/integrate-step-clips.mjs.
const sponsors:Record<string,[number,number][]> = { 'camry-coolant-3':[[693.6,752.8]], 'camry-battery-replace':[[387,411]] };
const clips:Clip[] = JSON.parse(readFileSync(new URL('../src/content/step-clips.json', import.meta.url), 'utf8')).clips;
const tasks = JSON.parse(readFileSync(new URL('../src/content/guided-research.json', import.meta.url), 'utf8')).tasks;
type GuidedStep = { key:string; guide:{ from?:string[] } };
/** The screen a clip's researched step is on: the step itself or a combined screen that lists it (first one). */
const screenOf = (task:string, step:string) => (tasks[task].steps as GuidedStep[]).findIndex(s => s.key === step || !!s.guide.from?.includes(step));

// Generic footage for both cars outside the guided jobs (the tread depth gauge on the wheel screens).
const generic = (clip:Clip) => clip.vehicle === 'all';
const guided = clips.filter(clip => !generic(clip));

test('the generic clips are the tread gauge, for both cars', () => {
  assert.deepEqual(clips.filter(generic).map(clip => `${clip.task}/${clip.step}`), ['all:tires/tread']);
});

test('every clip belongs to a real guided step, once', () => {
  const seen = new Set<string>();
  for (const clip of guided) {
    const task = tasks[clip.task];
    assert.ok(task, clip.id);
    assert.equal(task.mode, 'guided', `${clip.id}: clips only go on guided tasks`);
    assert.ok(screenOf(clip.task, clip.step) >= 0, `${clip.id}: unknown step`);
    assert.equal(clip.vehicle, clip.task.split(':')[0]);
    const key = `${clip.task}/${clip.step}`;
    assert.ok(!seen.has(key), `${key}: one clip per screen`);
    if (!clip.step.endsWith('-parts')) for (const sub of clip.steps) assert.equal(screenOf(clip.task, sub), screenOf(clip.task, clip.step), `${clip.id}: ${sub} is on its screen`);
    assert.deepEqual([...new Set(clip.segments.map(s => s.step))].sort(), [...clip.steps].sort(), clip.id);
    seen.add(key);
    assert.equal(clip.id, `${clip.task.replace(':', '-')}-${clip.step}`);
    assert.equal(clip.file, `/guide/local-video/${clip.id}.webm`);
    assert.equal(clip.poster, `/guide/local-video/${clip.id}.webp`);
    assert.equal(clip.captions, `/guide/local-video/${clip.id}.vtt`);
  }
});

test('every clip holds at least 6 s of verified footage, its segments are valid and carry coverage and evidence', () => {
  for (const clip of clips) {
    assert.ok(clip.segments.length > 0, clip.id);
    let total = 0;
    for (const s of clip.segments) {
      assert.ok(s.start >= 0 && s.end > s.start, `${clip.id}: range`);
      assert.ok(!('audio' in s), `${clip.id}: nothing is muted`);
      assert.ok(s.covers.trim() && s.covers !== '-', `${clip.id}: coverage`);
      assert.ok(s.evidence.trim() && s.evidence !== '-', `${clip.id}: evidence`);
      assert.match(s.video, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}&t=\d+s$/, `${clip.id}: source link`);
      total += s.end - s.start;
    }
    assert.ok(total >= 6, `${clip.id}: ${total} s verified`);
    const length = clip.ranges.reduce((sum, r) => sum + r.end - r.start, 0);
    assert.ok(Math.abs(length - clip.duration) < 0.02, `${clip.id}: duration`);
  }
});

test('clips follow the guide order within each task', () => {
  const byTask = new Map<string, string[]>();
  // A parts clip shows what to buy; it belongs with Prepare, not with a step in the work order.
  for (const clip of guided.filter(clip => !clip.step.endsWith('-parts'))) byTask.set(clip.task, [...(byTask.get(clip.task) ?? []), clip.step]);
  for (const [task, steps] of byTask) {
    const positions = steps.map(step => screenOf(task, step));
    assert.deepEqual(positions, [...positions].sort((a, b) => a - b), task);
  }
});

test('Toyota coolant playlists lead with Meegs304’s 2021 Camry Hybrid and label the other cars (owner, 2026-12-14)', () => {
  const labels:Record<string,string|undefined>={'camry-coolant-1':'2018–24 Camry 2.5 L, gas','camry-coolant-2':undefined,'camry-coolant-3':'The Car Care Nut, 2010 Prius','camry-coolant-4':undefined,'camry-jack-points':undefined,'generic-lowering':'Revive My Ride, another car'};
  for (const task of ['camry:engine-coolant', 'camry:inverter']) {
    const playlist = clips.filter(clip => clip.task === task);
    const seconds:Record<string,number>={};
    for (const clip of playlist) {
      for (const segment of clip.segments) seconds[segment.source]=(seconds[segment.source]??0)+segment.end-segment.start;
      for (const range of clip.ranges as {source:string;label?:string}[]) assert.equal(range.label,labels[range.source],`${clip.id}: ${range.source}`);
    }
    const lead=Object.entries(seconds).filter(([source])=>source!=='camry-jack-points'&&source!=='generic-lowering').sort((x,y)=>y[1]-x[1])[0][0];
    assert.ok(seconds['camry-coolant-2']>0,task);
    if(task==='camry:engine-coolant')assert.equal(lead,'camry-coolant-2',task);
  }
});

test('reviewed stops lie inside the cut and checklist cues belong to a sub-step the clip shows', () => {
  const cues:Record<string,Record<string,string>>=JSON.parse(readFileSync(new URL('../src/content/step-clip-cues.json',import.meta.url),'utf8'));
  for(const [id,starts] of Object.entries(cues)){
    const clip=clips.find(row=>row.id===id);
    assert.ok(clip,id);
    for(const [key,value] of Object.entries(starts)){
      const {source,time}=moment(value);
      assert.ok(clip.ranges.some(r=>r.source===source&&r.start-.01<=time&&time<=r.end+.01),`${id} / ${key}: ${value} is in the clip`);
      if(key.startsWith('line:')){
        const lines=tasks[clip.task].steps.flatMap((step:{guide:{checklist?:{label:string;from?:string[]}[]}})=>step.guide.checklist??[]);
        assert.ok(lines.some((line:{label:string;from?:string[]})=>line.label===key.slice(5)&&line.from?.some(sub=>clip.steps.includes(sub))),key);
      }
    }
  }
});

test('shared inverter photo follows the selected action; a step without footage starts at the beginning',async()=>{
  const {photoClipStart,sourceAt,stepClips}=await import('../src/content/step-clips');
  const list=stepClips('camry','inverter','bleed');
  const photo='provided-camry-own-inverter-cap#part';
  const cues:Record<string,Record<string,string>>=JSON.parse(readFileSync(new URL('../src/content/step-clip-cues.json',import.meta.url),'utf8'));
  const near=(a:{source:string;time:number},b:{source:string;time:number})=>{assert.equal(a.source,b.source);assert.ok(Math.abs(a.time-b.time)<0.02,`${a.time} vs ${b.time}`);};
  const first=photoClipStart(list,[photo],['finish-bleed'],false);
  near(sourceAt(list[first.index],first.seconds),moment(cues[list[first.index].id][photo]));
  const line=photoClipStart(list,['line:Check the swirl and close the cap',photo],['finish-bleed'],true);
  near(sourceAt(list[line.index],line.seconds),moment(cues[list[line.index].id]['line:Check the swirl and close the cap']));
  assert.deepEqual(photoClipStart(list,[photo],['pressure-test'],true),{index:0,seconds:0});
});

test('clips keep the context around their verified parts, and every part sits inside its clip (owner, 2026-12-14)',()=>{
  for(const clip of clips){
    for(const s of clip.segments){
      // The range that holds the part at its position in the clip (a clip may show one stretch twice).
      const range=clip.ranges.find(r=>r.source===s.source&&r.start<=s.start+0.01&&r.end>=s.end-0.01&&Math.abs(r.at+(s.start-r.start)-s.at)<0.02);
      assert.ok(range,`${clip.id}: ${s.source}@${s.start} sits in its range`);
    }
    const first=clip.segments[0];
    assert.ok(first.at>0||first.start<1,`${clip.id}: some lead-in before the first part`);
    assert.ok(clip.ranges.every(r=>r.end-r.start>0),clip.id);
    for(const s of clip.segments)assert.ok(s.lead<=s.at,`${clip.id}: ${s.source}@${s.start} lead-in`);
  }
});

test('a screen plays each video unbroken, jumping only past a sponsor or footage of another step (owner, 2026-12-14)',()=>{
  // "do not cut anything out of the inside of the clip or cut out video between the start and end of the clips. except
  // for sponsored segments"; "a simple chapter/jump point" where the video moves to another step.
  for(const clip of clips){
    for(const source of new Set(clip.ranges.map(r=>r.source))){
      const stretch=clip.ranges.filter(r=>r.source===source).sort((a,b)=>a.start-b.start);
      // One source plays as one block on the screen.
      const at=clip.ranges.map((r,i)=>r.source===source?i:-1).filter(i=>i>=0);
      assert.equal(at.at(-1)!-at[0],at.length-1,`${clip.id}: ${source} plays as one block`);
      stretch.slice(1).forEach((range,i)=>{
        const before=stretch[i];
        const sponsor=(sponsors[source]??[]).some(([a,b])=>a<=range.start&&b>=before.end);
        const other=clips.some(row=>row.segments.some(s=>s.source===source&&s.start<range.start&&s.end>before.end-.01&&
          !clip.segments.some(own=>own.source===s.source&&own.start===s.start&&own.end===s.end)&&!s.step.endsWith('-parts')));
        assert.ok(sponsor||other,`${clip.id}: ${source} ${before.end}→${range.start} skips footage of no other step`);
      });
    }
  }
});

test('Camry brake fluid substeps start at the matching Car Care Nut segment',()=>{
  const cues=JSON.parse(readFileSync(new URL('../src/content/step-clip-cues.json',import.meta.url),'utf8'));
  for(const step of tasks['camry:brake-fluid'].steps){
    const clip=clips.find(row=>row.task==='camry:brake-fluid'&&row.step===step.key);
    assert.ok(clip,step.key);
    assert.equal(clip.segments.length,step.guide.checklist.length);
    for(const [i,segment] of clip.segments.entries()){
      assert.equal(new URL(segment.video).searchParams.get('v'),'jpiXOBRkZs4');
      assert.equal(segment.covers,step.guide.checklist[i].label);
      assert.equal(cues[clip.id]['line:'+segment.covers],`${segment.source}@${segment.start}`);
    }
  }
});

test('CR-V brake fluid cues point to Spencer’s Garage and leave the off-camera checks as text',()=>{
  const cues=JSON.parse(readFileSync(new URL('../src/content/step-clip-cues.json',import.meta.url),'utf8'));
  const task=tasks['crv:brake-fluid'];
  assert.equal(task.mode,'guided');
  // The generic lowering clip (Revive My Ride) closes the job; the rest is Spencer’s Garage.
  const playlist=clips.filter(row=>row.task==='crv:brake-fluid'&&row.step!=='lower-car');
  assert.deepEqual(playlist.map(clip=>clip.step),['brake-reservoir','brake-connect','brake-bleed','brake-close-bleeder','brake-final-check']);
  for(const clip of playlist){
    const step=task.steps.find((row:{key:string})=>row.key===clip.step);
    const filmed=step.guide.checklist.filter((line:{from?:string[]})=>line.from?.includes(clip.step));
    // In the video's order (one unbroken stretch), which can differ from the checklist's.
    assert.deepEqual(clip.segments.map(segment=>segment.covers).sort(),filmed.map((line:{label:string})=>line.label).sort());
    for(const segment of clip.segments){
      assert.equal(new URL(segment.video).searchParams.get('v'),'qwxg1R-ndww');
      assert.equal(cues[clip.id]['line:'+segment.covers],`${segment.source}@${segment.start}`);
    }
  }
  const final=task.steps.find((step:{key:string})=>step.key==='brake-final-check');
  assert.ok(final.guide.checklist.some((line:{label:string;from?:string[]})=>line.label==='Check the pedal and look for leaks'&&!line.from?.length));
});

test('every lifting step plays the owner’s jack-and-stands video for that car (owner, 2026-12-08)', () => {
  const lifts:[string,string][] = [['camry:oil-filter','raise-support'],['camry:engine-coolant','raise-support'],['camry:inverter','raise-support'],
    ['camry:transaxle','raise-support-all'],['camry:rotate','raise-support-all'],['crv:oil-filter','raise-support'],['crv:diff','diff-lift'],
    ['crv:rotate','raise-support-all'],['crv:cvt','open-undercover']];
  for (const [task, step] of lifts) {
    const clip = clips.find(row => row.task === task && row.step === step);
    assert(clip, `${task} ${step} has a clip`);
    const source = task.startsWith('camry') ? 'camry-jack-points' : 'crv-jack-points';
    assert(clip.segments.some(segment => segment.source === source), `${task} ${step} shows ${source}`);
    assert(!clip.segments.some(segment => /ramps/i.test(segment.covers)), `${task} ${step} shows no ramps`);
  }
});

test('the one raise of a visit plays each piece of lifting footage once', async () => {
  const { stepClips, distinctFootage } = await import('../src/content/step-clips');
  const front = [...stepClips('camry','oil-filter','raise-support'), ...stepClips('camry','engine-coolant','raise-support')];
  const lifts = (list:{id:string}[]) => list.map(clip => clip.id).filter(id => /raise-support/.test(id));
  // The coolant job's raise screen also removes the under cover, so its clip holds the oil job's lift and more.
  assert.deepEqual(lifts(distinctFootage(front)), ['camry-engine-coolant-raise-support'], 'the same front lift in two jobs plays once');
  const withRotation = [...front, ...stepClips('camry','rotate','raise-support-all')];
  assert.ok(lifts(distinctFootage(withRotation)).includes('camry-rotate-raise-support-all'), 'the four-corner lift plays');
});

test('every clip source is a full video the player can open, and nothing is muted', async () => {
  // Owner: "Full video" opens the source (2026-12-14); "dont mute" (2026-12-12).
  const {clipSources}=await import('../src/content/step-clips');
  const data=(await import('../src/content/step-clips.json')).default as {clips:{segments:{source:string;end:number}[]}[]};
  for(const clip of data.clips)for(const segment of clip.segments){
    const source=clipSources[segment.source];
    assert.ok(source,`${segment.source} has a full video`);
    assert.ok(segment.end<=source.duration+0.05,`${segment.source} ends after ${segment.end}`);
    assert.ok(!('mute' in source),'no mute ranges');
  }
});

test('a screen video has one chapter per checklist line, in playback order (owner, 2026-12-14: "chapters?")', async () => {
  const { stepClips, clipChapters } = await import('../src/content/step-clips');
  const { guidedTask } = await import('../src/content/guided');
  let screens = 0;
  for (const vehicle of ['camry', 'crv'] as const) for (const task of ['oil-filter', 'rotate', 'cvt', 'transaxle', 'engine-coolant', 'diff', 'coolant-drain-fill']) {
    for (const step of guidedTask(vehicle, task)?.steps ?? []) {
      const clips = stepClips(vehicle, task, step.key);
      if (!clips.length) continue;
      const lines = ((step.guide as {checklist?:unknown[]}).checklist ?? []).flatMap(line => typeof line === 'object' && line && 'from' in line ? [line as {label:string;from:string[]}] : []);
      const chapters = clipChapters(clips, lines);
      const length = clips.reduce((sum, clip) => sum + clip.duration, 0);
      assert.ok(chapters.length >= 1, `${vehicle} ${task} ${step.key} has chapters`);
      assert.equal(chapters[0].at, 0, 'the first chapter starts the video');
      chapters.forEach((row, index) => {
        assert.ok(lines.some(line => line.label === row.title), `${row.title} is a line of the screen`);
        assert.ok(row.at < length, `${row.title} starts inside the video`);
        if (index) assert.ok(row.at - chapters[index - 1].at >= 2, `${row.title} comes after ${chapters[index - 1].title}`);
      });
      screens++;
    }
  }
  assert.ok(screens > 20, `checked ${screens} screens`);
  const drain = clipChapters(stepClips('camry', 'oil-filter', 'drain-oil'), [{label:'Put the drain pan under the drain plug',from:['drain-oil']},{label:'Remove the oil filler cap',from:['drain-oil']},{label:'Remove the drain plug',from:['drain-oil']}]);
  // Chapters follow the video: the presenter takes off the filler cap (1:01) before setting the pan (1:51).
  assert.deepEqual(drain.map(row => row.title), ['Remove the oil filler cap', 'Put the drain pan under the drain plug', 'Remove the drain plug']);
});
