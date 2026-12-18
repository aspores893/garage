// Round 4: three different directions for the whole app (docs/ui-mockups/ROUND-4.md). Same visual system as rounds 1–3.
//   source ~/.local/share/homebase-garage-tools/env.sh && node docs/ui-mockups/round4.mjs
// Output: docs/ui-mockups/renders-r4/ (gitignored: it embeds locally cached reference photos and video frames).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { here, pub, I, icon, chev, frame, seg, render } from './kit.mjs';

const X = Object.fromEntries(['ArrowDropDown', 'PhotoCameraOutlined', 'WarningAmberRounded', 'Build', 'ZoomOutMap', 'PictureAsPdfOutlined',
  'HandymanOutlined', 'ShoppingCartOutlined', 'FiberManualRecord', 'GraphicEqRounded', 'OndemandVideoOutlined', 'ImageOutlined', 'Fullscreen',
  'CheckCircleRounded', 'RadioButtonUncheckedRounded', 'KeyboardArrowDown', 'KeyboardArrowUp', 'EventSeatOutlined', 'DirectionsCarOutlined',
  'TireRepairOutlined', 'Add', 'MenuBookOutlined', 'ErrorOutlineRounded', 'PlaceOutlined', 'NotesOutlined', 'Search', 'MoreVert', 'ChevronRight',
  'OpenInNew', 'SpeedOutlined', 'FormatListNumbered'].map(n => [n, icon(n)]));
const g = p => pub('/guide/local-guided/' + p + '.webp');
const w = p => pub('/guide/local-wheel/' + p + '.webp');
const v = p => pub('/guide/local-video/' + p + '.webp');
const screens = [];

// Natural sizes of the cached images used here (scripts/guided-photo-cache.json).
const N = { pv1022: [1500, 1084], pr0265: [1024, 768], pv0102: [375, 278], pr0107: [1200, 800], pr0009: [643, 472], pr0078: [1400, 933],
  pr0192: [980, 653], pr0005: [594, 396], pv1051: [1500, 1084] };

// A crop of a cached image filling W x H; the part is spotlit (the rest dims, nothing drawn on the part). Numbered dots mark rows.
function place(id, W, H, crop = [0, 0, 1, 1]) {
  const [nw, nh] = N[id]; const [l, t, cw, ch] = crop;
  const s = Math.max(W / (cw * nw), H / (ch * nh));
  const ox = -l * nw * s + (W - cw * nw * s) / 2, oy = -t * nh * s + (H - ch * nh * s) / 2;
  return { s, ox, oy, nw, nh, pt: ([x, y]) => [ox + x * nw * s, oy + y * nh * s] };
}
function view({ id, src, W = 390, H = 250, crop, lit = [], r = 46, nums = [], zoom = true, radius = 0, dim = .6 }) {
  const p = place(id, W, H, crop);
  const holes = lit.map(pt => { const [x, y] = p.pt(pt); return `radial-gradient(circle ${r}px at ${x}px ${y}px, transparent 78%, #000 100%)`; });
  const numHtml = nums.map(([pt, n, on]) => { const [x, y] = p.pt(pt); return `<span class="num4 ${on ? 'on' : ''}" style="left:${x}px;top:${y}px">${n}</span>`; }).join('');
  return `<figure class="vw" style="width:${W}px;height:${H}px;border-radius:${radius}px">
    <img src="${src}" style="width:${p.nw * p.s}px;height:${p.nh * p.s}px;left:${p.ox}px;top:${p.oy}px">
    ${holes.length ? `<span class="dim3" style="background:rgb(0 0 0 / ${dim});-webkit-mask-image:${holes.join(',')}"></span>` : ''}${numHtml}
    ${zoom ? `<span class="zoom3">${X.ZoomOutMap(20)}</span>` : ''}</figure>`;
}
const thumb = (id, src, size, crop, lit, r = 18, radius = 10) => view({ id, src, W: size, H: size, crop, lit: lit ? [lit] : [], r, zoom: false, radius, dim: .55 });
const box = on => on ? I.CheckBox(26, 'box on') : I.CheckBoxOutlineBlank(26, 'box');
const vchip = (k, text) => ({ ok: `<span class="vchip ok">${I.Check(16)}${text || 'Acceptable'}</span>`, mon: `<span class="vchip mon">${X.WarningAmberRounded(16)}${text || 'Monitor'}</span>`,
  ns: `<span class="vchip ns">${I.Close(16)}${text || 'Needs service'}</span>` })[k];
// Three small verdict buttons: Acceptable, Monitor, Needs service. Unset means Not inspected.
const tri = on => `<span class="tri4">${[['ok', I.Check], ['mon', X.WarningAmberRounded], ['ns', I.Close]].map(([k, ic]) => `<i class="${k} ${on === k ? 'on' : ''}">${ic(20)}</i>`).join('')}</span>`;
const minder = (code, life) => `<span class="dash"><span class="dw">${X.Build(15)}${code}</span><span class="dl">${life}</span></span>`;
const camBtn = n => `<button class="btn round cam3" aria-label="Take photo">${X.PhotoCameraOutlined(26)}${n ? `<em>${n}</em>` : ''}</button>`;
const nextBtn = (label, small = 'Next') => `<button class="btn primary grow next3"><small>${small}</small><span>${label}</span></button>`;
// Back goes to the previous screen of the visit, as in the app; the camera and Next follow it.
const backBtn = () => `<button class="iconbtn back4" aria-label="Previous screen">${I.ArrowBack(24)}</button>`;
const runBar = (label, n, small) => `<div class="actionbar">${backBtn()}${camBtn(n)}${nextBtn(label, small)}</div>`;
const runTop = (title, sub, right = 'Cancel') => `<header class="top task run"><button class="ttlbtn"><span class="t">${title}${X.ArrowDropDown(24, 'muted')}</span><span class="s">${sub}</span></button><button class="cancel3">${right}</button></header>`;
const label = (text, extra = '') => `<div class="dir4 ${extra}">${text}</div>`;

// ====================================================================================== A. Walkaround
// The visit is a route around the car. Each stop holds every check and job done standing there, on one screen.
const stop = (n, img, title, sub, state = '') => `<div class="stop4 ${state}"><span class="sn">${state === 'done' ? I.Check(18) : n}</span>${img}<span class="st"><b>${title}</b><small>${sub}</small></span>${chev()}</div>`;
screens.push(['A1-route-home', frame('A1-route-home', { body: `
  ${label('A Walkaround')}
  <header class="top primary"><h1>Garage</h1><div class="right"><button class="chipbtn4">${I.Add(20)}Log work</button><button class="iconbtn">${I.MoreVert(24)}</button></div></header>
  <main class="scroll pad tabbed">
    ${seg([['Camry', 'Due in 1,980 mi'], ['CR-V', 'Minder B1', 'warn']], 'CR-V')}
    <div class="readline r3"><span>${I.SpeedOutlined(22, 'muted')}<span><b>53,412 mi</b>, Dec 8</span></span>${minder('B1', '15%')}${chev()}</div>
    <h2 class="h4">Minder B1, 5 stops</h2>
    <div class="route4">
      ${stop(1, thumb('pv0102', g('pv0102'), 52, [0.1, 0.05, 0.8, 0.9], null), 'Driver’s seat', 'Minder reading, lights, wipers')}
      ${stop(2, thumb('pr0265', g('pr0265'), 52, [0.4, 0, 0.6, 0.7], [0.71, 0.27]), 'Under the hood', 'Fluid levels, battery')}
      ${stop(3, thumb('pv1022', g('pv1022'), 52, [0.15, 0.05, 0.55, 0.7], [0.38, 0.32]), 'Front on stands', 'Oil and filter')}
      ${stop(4, thumb('pr0078', g('pr0078'), 52, [0.2, 0, 0.6, 0.9], null), 'Each wheel, all four up', 'Rotate tires, brakes, boots')}
      ${stop(5, thumb('pr0107', g('pr0107'), 52, [0.55, 0.35, 0.3, 0.45], null), 'Under the car', 'Hoses, exhaust, fuel lines')}
    </div>
    <div class="need4">${X.ShoppingCartOutlined(22)}<span><b>Buy 2 parts first</b><small>Oil filter, drain bolt washer</small></span>${chev()}</div>
    <button class="btn primary">Start at the driver’s seat</button>
  </main>
  <nav class="tabbar">${[['Garage', I.GarageOutlined], ['History', I.History], ['Library', I.AutoStoriesOutlined]].map(([n, ic]) => `<div class="tab ${n === 'Garage' ? 'on' : ''}"><span class="pill">${ic(24)}</span><span>${n}</span></div>`).join('')}</nav>` })]);

const zrow = (n, title, sub, ctl, on = false) => `<div class="zrow4 ${on ? 'on' : ''}"><span class="zn">${n}</span><span class="zt"><b>${title}</b><small>${sub}</small></span>${ctl}</div>`;
screens.push(['A2-stop-hood', frame('A2-stop-hood', { body: `
  ${label('A Walkaround')}
  ${runTop('Under the hood', 'Stop 2 of 5, car on the ground')}
  <div class="stops4">${[2, 2, 0, 0, 0].map(s => `<i class="${s === 2 ? 'd' : ''}"></i>`).join('').replace('<i class=""></i>', '<i class="n"></i>')}</div>
  <main class="scroll actioned">
    ${view({ id: 'pr0265', src: g('pr0265'), H: 230, crop: [0, 0, 1, 0.85], lit: [[0.11, 0.57]], r: 44, nums: [[[0.11, 0.57], 1, true], [[0.71, 0.27], 2]] })}
    <div class="pad">
      <p class="cw top">${X.WarningAmberRounded(18)}<span>Open the coolant cap only with the engine cold.</span></p>
      ${zrow(1, 'Engine coolant', 'See-through tank, between MAX and MIN', tri('ok'), true)}
      ${zrow(2, 'Brake fluid', 'Black cap, between MIN and MAX', tri(''))}
      ${zrow(3, 'Washer fluid', 'Blue cap', `<span class="tog4"><i>Full</i><i>Topped up</i></span>`)}
      ${zrow(4, 'Battery', 'Terminals and case', tri(''))}
      <button class="btn text left">Mark the rest Acceptable</button>
    </div>
  </main>
  ${runBar('Front on stands', 0, 'Next stop')}` })]);

screens.push(['A3-stop-wheel', frame('A3-stop-wheel', { body: `
  ${label('A Walkaround')}
  ${runTop('Left front wheel', 'Stop 4 of 5, wheel off')}
  <div class="stops4"><i class="d"></i><i class="d"></i><i class="d"></i><i class="n"></i><i></i></div>
  <main class="scroll actioned pad">
    <div class="corners4"><span class="on">LF</span><span>RF</span><span>LR</span><span>RR</span></div>
    <div class="wrow4"><span class="wt"><b>Tread</b><small>/32 in, inner to outer, replace at 2</small></span><span class="tread4"><i>6</i><i>6</i><i class="f">5</i></span></div>
    <div class="wrow4"><span class="wt"><b>Brake pad lining</b><small>Through the caliper opening, 11 mm new, limit 1.6</small></span><span class="mm4">7<small>mm</small></span></div>
    <div class="wrow4"><span class="wt"><b>Rotor</b><small>No deep grooves or cracks</small></span>${tri('ok')}</div>
    <div class="wrow4"><span class="wt"><b>Caliper</b><small>No leaks, slides move</small></span>${tri('')}</div>
    <div class="wrow4"><span class="wt"><b>CV boots</b><small>Not split, no grease outside</small></span>${tri('')}</div>
    <div class="wrow4"><span class="wt"><b>Brake hose</b><small>No cracks or rubbing</small></span>${tri('mon')}</div>
    <div class="wrow4"><span class="wt"><b>Tie rod and ball joint</b><small>Boots whole, no play</small></span>${tri('')}</div>
    <button class="btn text left">Mark the rest Acceptable</button>
  </main>
  ${runBar('Right front', 1, 'Next wheel')}` })]);

const rstop = (title, sub, k) => `<div class="rs4">${X.CheckCircleRounded(24, 'okc')}<span><b>${title}</b><small>${sub}</small></span>${k ? vchip(k) : ''}</div>`;
screens.push(['A4-route-finish', frame('A4-route-finish', { body: `
  ${label('A Walkaround')}
  ${runTop('Minder B1', 'All 5 stops done')}
  <main class="scroll actioned pad">
    <h2 class="h4">Needs a look</h2>
    <div class="flag4">${thumb('pr0107', g('pr0107'), 56, [0.55, 0.35, 0.3, 0.45], null, 16, 12)}<span><b>Brake hose, left front</b><small>Rubbing near the bracket</small></span>${vchip('mon')}</div>
    <h2 class="h4">Stops</h2>
    ${rstop('Driver’s seat', 'Minder B1 at 15%, lights and wipers fine')}
    ${rstop('Under the hood', 'Fluids and battery Acceptable')}
    ${rstop('Front on stands', 'Oil and filter, 3.7 US qt 0W-20')}
    ${rstop('Each wheel', 'Rotated, lug nuts 80 ft-lbs (108 N·m)')}
    ${rstop('Under the car', 'Hoses, exhaust and fuel lines Acceptable')}
    <div class="odo4">${I.SpeedOutlined(22, 'muted')}<span>53,412 mi, Dec 8</span>${I.EditNoteOutlined(22, 'muted')}</div>
  </main>
  <div class="actionbar">${backBtn()}<button class="btn primary grow">Finish and reset Minder B1</button></div>` })]);

// ====================================================================================== B. Watch-along
// The checklist and the video are the same list: each line is a chapter. Tapping a line plays from it; the line playing is lit.
const vidTop = ({ poster, playing = false, at = '0:00', total = '1:37', parts = [8, 24, 65], filled = 0, chapter = '', caption = '' }) => `
  <figure class="vid4"><img src="${poster}">${caption ? `<span class="cap4">${caption}</span>` : ''}
    ${playing ? '' : `<span class="bigplay">${I.PlayArrowRounded(44)}</span>`}
    <div class="vctl"><div class="vrow"><span class="vt">${at} / ${total}</span><span class="vch">${chapter}${I.ChevronRight(18)}</span><span class="grow"></span>${X.Fullscreen(24)}</div>
      <div class="vbar">${parts.map((p, i) => `<i style="flex:${p}"><b style="width:${i < filled ? 100 : i === filled ? (playing ? 45 : 0) : 0}%"></b></i>`).join('')}</div></div></figure>`;
const chap = ({ t, title, done = false, now = false, items = [], spec = '' }) => `<div class="chap4 ${done ? 'done' : ''} ${now ? 'now' : ''}">
  ${box(done)}<div class="cb"><div class="ch"><span>${title}</span>${spec}<em>${now ? X.GraphicEqRounded(18) : ''}${t}</em></div>
  ${items.length ? `<ol>${items.map(([a, b]) => `<li><span>${a}</span>${b ? `<small>${b}</small>` : ''}</li>`).join('')}</ol>` : ''}</div></div>`;
const kit4 = `<div class="kit4"><span>${X.HandymanOutlined(18)}3 tools</span><span>${X.ErrorOutlineRounded(18)}Signs of trouble</span></div>`;
const drainItems = [['Loosen the drain bolt with a six-point socket and unscrew it a few turns.'], ['Unscrew the last turns by hand. Pull your hand away fast as the oil comes out.'],
  ['Let the oil drain until it only drips, then wipe the drain bolt and the hole clean.']];
screens.push(['B1-step-video', frame('B1-step-video', { body: `
  ${label('B Watch-along')}
  ${runTop('Minder B1', 'Car on stands, front')}
  <main class="scroll actioned">
    ${vidTop({ poster: v('crv-oil-filter-drain-oil'), chapter: 'Set the drain pan' })}
    <div class="pad">
      <div class="jl4">Oil and filter <span>2 of 5</span></div>
      <h1 class="st4">Drain the oil</h1>
      ${kit4}
      ${chap({ t: '0:00', title: 'Set the drain pan' })}
      ${chap({ t: '0:08', title: 'Take off the filler cap' })}
      ${chap({ t: '0:32', title: 'Remove the bolt and let it drain' })}
    </div>
  </main>
  ${runBar('Change the filter', 0)}` })]);

screens.push(['B2-step-playing', frame('B2-step-playing', { body: `
  ${label('B Watch-along')}
  ${runTop('Minder B1', 'Car on stands, front')}
  <main class="scroll actioned">
    ${vidTop({ poster: v('crv-oil-filter-drain-oil'), playing: true, at: '0:41', chapter: 'Remove the bolt and let it drain', filled: 2, caption: 'Last couple of turns by hand' })}
    <div class="pad">
      <div class="jl4">Oil and filter <span>2 of 5</span></div>
      <h1 class="st4">Drain the oil</h1>
      <p class="cw tight">${X.WarningAmberRounded(18)}<span>If you can’t find the square-hole drain bolt, don’t loosen anything.</span></p>
      ${chap({ t: '0:00', title: 'Set the drain pan', done: true })}
      ${chap({ t: '0:08', title: 'Take off the filler cap', done: true })}
      ${chap({ t: '0:32', title: 'Remove the bolt and let it drain', now: true, items: drainItems })}
    </div>
  </main>
  ${runBar('Change the filter', 2)}` })]);

screens.push(['B3-step-photo', frame('B3-step-photo', { body: `
  ${label('B Watch-along')}
  ${runTop('Minder B1', 'Car on stands, front')}
  <main class="scroll actioned">
    <div class="mswitch"><span>${X.OndemandVideoOutlined(18)}Video</span><span class="on">${X.ImageOutlined(18)}Photos 3</span></div>
    ${view({ id: 'pv1022', src: g('pv1022'), H: 218, crop: [0.05, 0.02, 0.75, 0.62], lit: [[0.38, 0.32]], r: 46 })}
    <div class="pad">
      <p class="pc4">Drain bolt: silver, square hole, by the woven exhaust section</p>
      <div class="jl4">Oil and filter <span>3 of 5</span></div>
      <h1 class="st4">Change the filter, refit the bolt</h1>
      ${chap({ t: '0:00', title: 'Remove the old filter', done: true })}
      ${chap({ t: '0:21', title: 'Fit the new filter', spec: `<b class="spec3">3/4 turn<small>or 12 N·m</small></b>`, done: true })}
      ${chap({ t: '0:44', title: 'Refit the drain bolt with a new washer', spec: `<b class="spec3">30 ft-lbs<small>40 N·m</small></b>`, now: false, items: [['Put a new washer on the drain bolt and thread it in by hand.', 'If the bolt gets hard to turn early, back it out and start again.']] })}
    </div>
  </main>
  ${runBar('Refill and check for leaks', 3)}` })]);

const qline = (title, spec = '', done = false) => `<div class="ql4 ${done ? 'done' : ''}">${box(done)}<span>${title}</span>${spec}</div>`;
screens.push(['B4-quick-card', frame('B4-quick-card', { body: `
  ${label('B Watch-along, quick card')}
  ${runTop('Oil and filter', 'Quick card, no walkthrough')}
  <main class="scroll actioned pad">
    <div class="nums4">
      <div><small>Oil</small><b>3.7<em>US qt</em></b><span>0W-20, with filter</span></div>
      <div><small>Drain bolt</small><b>30<em>ft-lbs</em></b><span>40 N·m, new washer</span></div>
      <div><small>Filter</small><b>3/4<em>turn</em></b><span>or 12 N·m</span></div>
    </div>
    ${qline('Raise the front onto stands', '', true)}
    ${qline('Open the under cover lid', '', true)}
    ${qline('Drain the oil')}
    ${qline('Change the filter, refit the bolt')}
    ${qline('Refill and check for leaks')}
    ${qline('Lower, read the dipstick')}
    <p class="hint4">${X.OndemandVideoOutlined(18)}Tap a line for its video and photos</p>
  </main>
  <div class="actionbar">${backBtn()}${camBtn(0)}<button class="btn primary grow">Done</button></div>` })]);

// ====================================================================================== C. One page
// Home is one feed per car: what to do now, what's coming, what was done. A visit is one long page, like an article,
// with the current section open and finished ones folded to a line. No tab bar; search covers the library.
const tl = (date, title, sub, img = '', k = '') => `<div class="tl4"><span class="td">${date}</span><span class="tdot"></span><span class="tb"><b>${title}</b><small>${sub}</small></span>${k ? vchip(k) : ''}${img}</div>`;
screens.push(['C1-feed-home', frame('C1-feed-home', { body: `
  ${label('C One page')}
  <header class="top primary"><h1><span class="carsw">CR-V${X.KeyboardArrowDown(22)}</span></h1><div class="right"><button class="iconbtn">${X.Search(24)}</button><button class="iconbtn">${I.MoreVert(24)}</button></div></header>
  <main class="scroll pad">
    <div class="now4">
      <div class="nh">${minder('B1', '15%')}<span>53,412 mi, Dec 8</span></div>
      <b>Oil and filter, rotate tires, inspections</b>
      <div class="ntiles">${thumb('pv1022', g('pv1022'), 64, [0.15, 0.05, 0.55, 0.7], [0.38, 0.32], 14, 12)}${thumb('pr0005', w('pr0005'), 64, [0.15, 0, 0.7, 1], null, 14, 12)}${thumb('pr0078', g('pr0078'), 64, [0.2, 0, 0.6, 0.9], null, 14, 12)}${thumb('pr0265', g('pr0265'), 64, [0.45, 0, 0.5, 0.6], [0.71, 0.27], 14, 12)}</div>
      <button class="btn primary">Start Minder B1</button>
    </div>
    <h2 class="h4">Coming up</h2>
    <div class="up4"><span>Engine air filter</span><small>at 60,000 mi</small></div>
    <div class="up4"><span>Coolant</span><small>Minder 5 when it shows</small></div>
    <h2 class="h4">Done</h2>
    <div class="tlwrap">
      ${tl('Dec 3', 'Air filters', 'Engine and cabin, 53,180 mi')}
      ${tl('Nov 8', 'Rotation and inspection', '50,310 mi, brake hose right rear', '', 'mon')}
    </div>
  </main>
  <button class="fab">${X.Add(24)}Log work</button>` })]);

const sec = (n, title, state, sub = '') => `<div class="sec4 ${state}"><span class="sb">${state === 'done' ? I.Check(18) : n}</span><span class="stt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span>${state === 'open' ? X.KeyboardArrowUp(22, 'muted') : X.KeyboardArrowDown(22, 'muted')}</div>`;
screens.push(['C2-visit-page', frame('C2-visit-page', { body: `
  ${label('C One page')}
  <header class="top task"><button class="iconbtn">${I.ArrowBack(24)}</button><div class="ttl"><div class="t">Minder B1</div><div class="s">Car on stands, front</div></div><div class="right"><button class="iconbtn">${X.FormatListNumbered(24)}</button></div></header>
  <div class="rail4"><i class="d" style="flex:2"></i><i class="n" style="flex:5"></i><i style="flex:4"></i><i style="flex:3"></i></div>
  <main class="scroll pad">
    ${sec(1, 'Raise the front', 'done', 'On stands at 9:42')}
    ${sec(2, 'Open the service cover', 'done')}
    ${sec(3, 'Drain the oil', 'open')}
    <div class="body4">
      <div class="inl4">${view({ id: 'pv1022', src: g('pv1022'), W: 358, H: 168, crop: [0.05, 0.02, 0.75, 0.62], lit: [[0.38, 0.32]], r: 40, radius: 14 })}<span class="wb">${I.PlayArrowRounded(20)}Watch 1:37</span></div>
      <ol class="ol4">
        <li class="done">Put the pan a little to the side the drain bolt faces.</li>
        <li class="done">Take off the filler cap once the oil is flowing.</li>
        <li>Loosen the drain bolt with a six-point socket and unscrew it a few turns.</li>
        <li>Unscrew the last turns by hand. Pull your hand away fast as the oil comes out.</li>
        <li>Let the oil drain until it only drips, then wipe the bolt and the hole clean.</li>
      </ol>
    </div>
    ${sec(4, 'Change the filter, refit the bolt', 'later', '30 ft-lbs (40 N·m), new washer')}
    ${sec(5, 'Refill and check for leaks', 'later', '3.7 US qt 0W-20')}
  </main>
  <div class="dock4">${camBtn(1)}<button class="btn outline grow">Note</button></div>` })]);

screens.push(['C3-visit-wheels', frame('C3-visit-wheels', { body: `
  ${label('C One page')}
  <header class="top task"><button class="iconbtn">${I.ArrowBack(24)}</button><div class="ttl"><div class="t">Minder B1</div><div class="s">All four wheels off</div></div><div class="right"><button class="iconbtn">${X.FormatListNumbered(24)}</button></div></header>
  <div class="rail4"><i class="d" style="flex:2"></i><i class="d" style="flex:5"></i><i class="n" style="flex:4"></i><i style="flex:3"></i></div>
  <main class="scroll pad">
    ${sec(6, 'Check each wheel', 'open', 'Tread /32 in, pad mm')}
    <table class="grid4"><thead><tr><th></th><th>LF</th><th>RF</th><th>LR</th><th>RR</th></tr></thead><tbody>
      <tr><th>Tread</th><td>6 6 5</td><td>6 6 6</td><td class="e">–</td><td class="e">–</td></tr>
      <tr><th>Pad</th><td>7</td><td>7</td><td class="e">–</td><td class="e">–</td></tr>
      <tr><th>Rotor</th><td>${I.Check(18)}</td><td>${I.Check(18)}</td><td class="e">–</td><td class="e">–</td></tr>
      <tr><th>Hose</th><td class="m">${X.WarningAmberRounded(18)}</td><td>${I.Check(18)}</td><td class="e">–</td><td class="e">–</td></tr>
      <tr><th>Boots</th><td>${I.Check(18)}</td><td>${I.Check(18)}</td><td class="e">n/a</td><td class="e">n/a</td></tr>
    </tbody></table>
    <div class="flag4 slim">${thumb('pr0107', g('pr0107'), 48, [0.55, 0.35, 0.3, 0.45], null, 14, 10)}<span><b>Brake hose, left front</b><small>Rubbing near the bracket</small></span>${vchip('mon')}</div>
    <button class="btn tonal">Left rear</button>
    ${sec(7, 'Rotate the tires', 'later', 'Front to rear, same side')}
    ${sec(8, 'Lower and torque', 'later', '80 ft-lbs (108 N·m)')}
  </main>
  <div class="dock4">${camBtn(4)}<button class="btn outline grow">Note</button></div>` })]);

screens.push(['C4-visit-report', frame('C4-visit-report', { body: `
  ${label('C One page')}
  <header class="top task"><button class="iconbtn">${I.ArrowBack(24)}</button><div class="ttl"><div class="t">Minder B1, Dec 8</div><div class="s">53,412 mi, done by you</div></div><div class="right"><button class="iconbtn">${X.PictureAsPdfOutlined(24)}</button></div></header>
  <main class="scroll pad">
    <div class="sum4"><span class="ok">${I.Check(16)}14 Acceptable</span><span class="mon">${X.WarningAmberRounded(16)}1 Monitor</span></div>
    <div class="flag4">${thumb('pr0107', g('pr0107'), 56, [0.55, 0.35, 0.3, 0.45], null, 16, 12)}<span><b>Brake hose, left front</b><small>Rubbing near the bracket</small></span>${vchip('mon')}</div>
    <h2 class="h4">Done</h2>
    <div class="dl4"><b>Oil and filter</b><span>0W-20, 3.7 US qt, drain bolt 30 ft-lbs</span></div>
    <div class="dl4"><b>Tires rotated</b><span>Tread 6 to 5 /32 in, lug nuts 80 ft-lbs</span></div>
    <div class="dl4"><b>Brakes</b><span>Pads 7 mm front, 6 mm rear</span></div>
    <div class="dl4"><b>Fluids and battery</b><span>All Acceptable</span></div>
    <h2 class="h4">Photos 6</h2>
    <div class="ph4">${thumb('pv1022', g('pv1022'), 80, [0.15, 0.05, 0.55, 0.7], null, 14, 10)}${thumb('pr0107', g('pr0107'), 80, [0.55, 0.35, 0.3, 0.45], null, 14, 10)}${thumb('pr0009', w('pr0009'), 80, [0.2, 0.05, 0.6, 0.8], null, 14, 10)}${thumb('pr0078', g('pr0078'), 80, [0.2, 0, 0.6, 0.9], null, 14, 10)}</div>
    <h2 class="h4">Next due</h2>
    <div class="up4"><span>Oil and filter</span><small>at 56,412 mi</small></div>
  </main>` })]);

// ---------------------------------------------------------------- CSS: round 3's additions, then round 4's
const r3css = readFileSync(join(here, 'round3.mjs'), 'utf8').match(/const extraCss = `([\s\S]*?)`;/)[1];
const css4 = `
.dir4 { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); z-index: 40; font-size: 11px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; color: #fff; background: #6b3fa0; padding: 2px 8px; border-radius: 6px; }
.h4 { font-size: 15px; font-weight: 750; color: var(--text2); margin: 20px 0 6px; }
.route4 { border-radius: 16px; background: var(--paper); overflow: hidden; }
.stop4 { display: flex; align-items: center; gap: 12px; padding: 10px 10px 10px 12px; border-bottom: 1px solid var(--divider); }
.stop4:last-child { border-bottom: 0; }
.stop4 .sn { width: 26px; height: 26px; border-radius: 13px; background: var(--primary); color: var(--on-primary); display: grid; place-items: center; font-weight: 800; font-size: 14px; flex: none; }
.stop4 .st, .need4 > span, .flag4 > span:not(.vw), .rs4 > span { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.stop4 b, .need4 b { font-weight: 650; } .stop4 small, .need4 small, .flag4 small, .rs4 small { font-size: 14px; color: var(--text2); }
.need4 { display: flex; align-items: center; gap: 12px; padding: 12px 8px 12px 14px; margin: 12px 0 14px; border-radius: 16px; background: var(--warn-soft); color: var(--text); }
.need4 > .ic:first-child { color: var(--warn); }
.btn.text { color: var(--primary); font-weight: 650; height: 48px; width: 100%; }
.btn.text.left { width: auto; padding: 0; justify-content: flex-start; }
.stops4 { display: flex; gap: 4px; height: 4px; flex: none; } .stops4 i { flex: 1; background: var(--divider); } .stops4 i.d { background: var(--primary); }
.stops4 i.n { background: linear-gradient(90deg, var(--primary) 0 50%, var(--divider) 50%); }
.num4 { position: absolute; width: 28px; height: 28px; margin: -14px 0 0 -14px; border-radius: 14px; background: rgb(0 0 0 / .65); color: #fff; border: 2px solid #fff; display: grid; place-items: center; font-weight: 800; font-size: 14px; }
.num4.on { background: var(--primary); }
.zrow4 { display: flex; align-items: center; gap: 12px; min-height: 64px; border-bottom: 1px solid var(--divider); }
.zrow4 .zn { width: 26px; height: 26px; border-radius: 13px; border: 2px solid var(--text2); display: grid; place-items: center; font-size: 13px; font-weight: 800; color: var(--text2); flex: none; }
.zrow4.on .zn { background: var(--primary); border-color: var(--primary); color: var(--on-primary); }
.zrow4 .zt, .wrow4 .wt { flex: 1; display: flex; flex-direction: column; min-width: 0; } .zrow4 b, .wrow4 b { font-weight: 650; } .zrow4 small, .wrow4 small { font-size: 13.5px; color: var(--text2); line-height: 1.3; }
.tri4 { display: flex; gap: 4px; flex: none; } .tri4 i { width: 42px; height: 40px; border-radius: 10px; border: 1px solid var(--fieldline); display: grid; place-items: center; color: var(--text2); background: var(--paper); }
.tri4 i.ok.on { background: var(--ok-soft); color: var(--primary); border-color: var(--primary); } .tri4 i.mon.on { background: var(--warn-soft); color: var(--warn); border-color: var(--warn); } .tri4 i.ns.on { background: var(--error-soft); color: var(--error); border-color: var(--error); }
.tog4 { display: flex; border: 1px solid var(--fieldline); border-radius: 10px; overflow: hidden; } .tog4 i { font-style: normal; font-size: 14px; font-weight: 600; padding: 9px 10px; background: var(--paper); } .tog4 i + i { border-left: 1px solid var(--fieldline); }
.corners4 { display: flex; gap: 6px; margin: 10px 0 4px; } .corners4 span { flex: 1; height: 40px; border-radius: 10px; border: 1px solid var(--fieldline); display: grid; place-items: center; font-weight: 700; color: var(--text2); background: var(--paper); }
.corners4 span.on { background: var(--primary-soft); color: var(--primary); border: 2px solid var(--primary); }
.wrow4 { display: flex; align-items: center; gap: 10px; min-height: 60px; border-bottom: 1px solid var(--divider); }
.tread4 { display: flex; gap: 4px; } .tread4 i, .mm4 { width: 42px; height: 44px; border-radius: 10px; border: 1px solid var(--fieldline); background: var(--field); display: grid; place-items: center; font-style: normal; font-weight: 750; font-size: 18px; font-variant-numeric: tabular-nums; }
.tread4 i.f { border: 2px solid var(--primary); } .mm4 { width: 68px; display: flex; gap: 3px; align-items: baseline; justify-content: center; padding-top: 10px; } .mm4 small { font-size: 13px; color: var(--text2); font-weight: 600; }
.flag4 { display: flex; align-items: center; gap: 12px; padding: 10px; border-radius: 16px; background: var(--warn-soft); } .flag4 b { font-weight: 650; } .flag4.slim { margin: 10px 0; padding: 8px; }
.rs4 { display: flex; align-items: center; gap: 12px; min-height: 58px; border-bottom: 1px solid var(--divider); } .rs4 .okc { color: var(--primary); } .rs4 b { font-weight: 650; }
.odo4 { display: flex; align-items: center; gap: 10px; min-height: 54px; } .odo4 span { flex: 1; }
.vid4 { position: relative; margin: 0; width: 390px; height: 219px; background: #000; overflow: hidden; flex: none; }
.vid4 img { width: 100%; height: 100%; object-fit: cover; opacity: .92; }
.bigplay { position: absolute; left: 50%; top: 42%; width: 68px; height: 68px; margin: -34px 0 0 -34px; border-radius: 34px; background: rgb(0 0 0 / .55); color: #fff; display: grid; place-items: center; }
.vctl { position: absolute; left: 0; right: 0; bottom: 0; padding: 26px 12px 10px; background: linear-gradient(transparent, rgb(0 0 0 / .75)); color: #fff; }
.vrow { display: flex; align-items: center; gap: 10px; font-size: 13.5px; font-weight: 650; } .vt { font-variant-numeric: tabular-nums; opacity: .9; }
.vch { display: flex; align-items: center; gap: 0; max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vbar { display: flex; gap: 3px; margin-top: 8px; } .vbar i { height: 4px; background: rgb(255 255 255 / .35); display: block; } .vbar b { display: block; height: 100%; background: #fff; }
.cap4 { position: absolute; left: 50%; bottom: 66px; transform: translateX(-50%); background: rgb(0 0 0 / .72); color: #fff; padding: 3px 10px; border-radius: 6px; font-size: 15px; font-weight: 600; white-space: nowrap; }
.jl4 { font-size: 14px; font-weight: 700; color: var(--primary); margin-top: 12px; } .jl4 span { color: var(--text2); font-weight: 600; margin-left: 6px; }
.st4 { font-size: 24px; font-weight: 750; letter-spacing: -.01em; margin: 2px 0 8px; line-height: 1.15; }
.kit4 { display: flex; gap: 8px; margin-bottom: 6px; } .kit4 span { display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 17px; border: 1px solid var(--divider); background: var(--paper); font-size: 14px; font-weight: 600; }
.chap4 { display: flex; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--divider); } .chap4:last-of-type { border-bottom: 0; }
.chap4 .cb { flex: 1; min-width: 0; } .chap4 .ch { display: flex; align-items: center; gap: 10px; font-size: 17px; min-height: 26px; } .chap4 .ch span { flex: 1; line-height: 1.25; }
.chap4 .ch em { font-style: normal; font-size: 13.5px; font-weight: 650; color: var(--text2); font-variant-numeric: tabular-nums; display: flex; align-items: center; gap: 4px; }
.chap4.done .ch span { color: var(--text2); } .chap4.now { margin: 0 -16px; padding: 12px 16px; background: var(--primary-soft); border-bottom: 0; }
.chap4.now .ch span { font-weight: 700; } .chap4.now .ch em { color: var(--primary); }
.chap4 ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 7px; font-size: 16px; } .chap4 ol li::marker { color: var(--text2); } .chap4 ol small { display: block; color: var(--text2); font-size: 15px; }
.mswitch { display: flex; gap: 0; position: absolute; z-index: 5; top: 115px; left: 12px; border-radius: 18px; overflow: hidden; background: rgb(0 0 0 / .6); }
.mswitch span { display: flex; align-items: center; gap: 6px; color: #fff; font-size: 13.5px; font-weight: 650; padding: 7px 12px; } .mswitch span.on { background: #fff; color: #111; border-radius: 18px; }
.pc4 { font-size: 14px; font-weight: 600; color: var(--text2); margin-top: 8px; }
.nums4 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 12px 0 12px; } .nums4 div { padding: 10px; border-radius: 14px; background: var(--paper); display: flex; flex-direction: column; }
.nums4 small { font-size: 13px; color: var(--text2); font-weight: 650; } .nums4 b { font-size: 28px; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.1; } .nums4 b em { font-style: normal; font-size: 13px; font-weight: 650; margin-left: 3px; }
.nums4 span { font-size: 12.5px; color: var(--text2); line-height: 1.25; margin-top: 2px; }
.ql4 { display: flex; align-items: center; gap: 14px; min-height: 56px; border-bottom: 1px solid var(--divider); font-size: 17px; } .ql4 span { flex: 1; } .ql4.done span { color: var(--text2); }
.hint4 { display: flex; align-items: center; gap: 8px; font-size: 14px; color: var(--text2); margin-top: 12px; }
.carsw { display: flex; align-items: center; gap: 2px; font-size: 24px; }
.now4 { margin-top: 6px; padding: 16px; border-radius: 20px; background: var(--paper); display: flex; flex-direction: column; gap: 10px; } .now4 .nh { display: flex; align-items: center; gap: 10px; color: var(--text2); font-size: 15px; }
.now4 > b { font-size: 20px; font-weight: 750; line-height: 1.2; } .ntiles { display: flex; gap: 8px; } .now4 .btn { margin: 4px 0 0; }
.up4 { display: flex; align-items: baseline; gap: 10px; min-height: 46px; border-bottom: 1px solid var(--divider); align-items: center; } .up4 span { flex: 1; font-weight: 600; } .up4 small { color: var(--text2); font-size: 14px; }
.tlwrap { position: relative; } .tlwrap::before { content: ''; position: absolute; left: 61px; top: 8px; bottom: 8px; width: 2px; background: var(--divider); }
.tl4 { display: flex; align-items: center; gap: 12px; min-height: 62px; } .tl4 .td { width: 46px; font-size: 14px; color: var(--text2); font-weight: 600; } .tl4 .tdot { width: 10px; height: 10px; border-radius: 5px; background: var(--primary); z-index: 1; flex: none; }
.tl4 .tb { flex: 1; display: flex; flex-direction: column; min-width: 0; } .tl4 b { font-weight: 650; } .tl4 small { font-size: 13.5px; color: var(--text2); }
.rail4 { display: flex; gap: 3px; height: 4px; flex: none; } .rail4 i { background: var(--divider); } .rail4 i.d { background: var(--primary); } .rail4 i.n { background: linear-gradient(90deg, var(--primary) 0 40%, var(--divider) 40%); }
.sec4 { display: flex; align-items: center; gap: 12px; min-height: 56px; border-bottom: 1px solid var(--divider); } .sec4 .sb { width: 28px; height: 28px; border-radius: 14px; display: grid; place-items: center; font-weight: 800; font-size: 14px; flex: none; border: 2px solid var(--fieldline); color: var(--text2); }
.sec4.done .sb { background: var(--primary); border-color: var(--primary); color: var(--on-primary); } .sec4.done b { color: var(--text2); font-weight: 600; } .sec4.open .sb { border-color: var(--primary); color: var(--primary); }
.sec4 .stt { flex: 1; display: flex; flex-direction: column; } .sec4 b { font-weight: 700; font-size: 17px; } .sec4.open b { font-size: 20px; } .sec4 small { font-size: 13.5px; color: var(--text2); }
.sec4.open { border-bottom: 0; }
.body4 { padding: 0 0 8px 40px; border-bottom: 1px solid var(--divider); } .inl4 { position: relative; margin-left: -40px; } .inl4 .wb { position: absolute; left: 10px; bottom: 10px; display: flex; align-items: center; gap: 4px; background: rgb(0 0 0 / .65); color: #fff; padding: 6px 12px 6px 8px; border-radius: 18px; font-size: 14px; font-weight: 650; }
.ol4 { margin: 12px 0 4px; padding-left: 18px; display: grid; gap: 9px; font-size: 16.5px; line-height: 1.38; } .ol4 li::marker { color: var(--text2); font-weight: 700; } .ol4 li.done { color: var(--text2); text-decoration: line-through; text-decoration-color: var(--fieldline); }
.dock4 { position: absolute; left: 0; right: 0; bottom: 0; padding: 10px 16px 34px; display: flex; gap: 10px; background: var(--paper); border-top: 1px solid var(--divider); z-index: 10; }
.dock4 .btn { margin: 0; height: 56px; }
.grid4 { width: 100%; border-collapse: collapse; margin: 6px 0 4px; font-variant-numeric: tabular-nums; } .grid4 th, .grid4 td { height: 46px; text-align: center; border-bottom: 1px solid var(--divider); font-size: 15px; }
.grid4 thead th { font-size: 13px; color: var(--text2); font-weight: 750; height: 32px; } .grid4 tbody th { text-align: left; font-weight: 650; width: 70px; }
.grid4 td { font-weight: 650; } .grid4 td .ic { margin: 0 auto; color: var(--primary); } .grid4 td.m .ic { color: var(--warn); } .grid4 td.e { color: var(--text2); font-weight: 500; }
.btn.tonal { background: var(--primary-soft); color: var(--primary); font-weight: 700; height: 48px; border-radius: 24px; width: 100%; margin: 6px 0 8px; }
.sum4 { display: flex; gap: 8px; margin: 10px 0 12px; } .sum4 span { display: flex; align-items: center; gap: 4px; height: 32px; padding: 0 12px; border-radius: 16px; font-weight: 700; font-size: 14px; }
.sum4 .ok { background: var(--ok-soft); color: var(--primary); } .sum4 .mon { background: var(--warn-soft); color: var(--warn); }
.dl4 { display: flex; flex-direction: column; padding: 9px 0; border-bottom: 1px solid var(--divider); } .dl4 b { font-weight: 650; } .dl4 span { font-size: 14px; color: var(--text2); }
.ph4 { display: flex; gap: 6px; }
.vchip { flex: none; white-space: nowrap; }
.back4 { flex: none; width: 44px; margin-left: -6px; }
.kit4 span { white-space: nowrap; }
.cw.tight { margin: -2px 0 4px; }
.stop4 { padding-top: 7px; padding-bottom: 7px; } .stop4 .vw { width: 46px !important; height: 46px !important; }
.need4 { margin: 10px 0 12px; }
.chipbtn4 { display: flex; align-items: center; gap: 4px; height: 36px; padding: 0 12px 0 8px; border-radius: 18px; background: var(--primary-soft); color: var(--primary); font-weight: 700; font-size: 14.5px; }
#C1-feed-home .fab { bottom: 40px; }
.vrow > .ic:last-child { display: none; }
`;
await render(screens, { outDir: join(here, 'renders-r4'), html: 'round4.html', extraCss: r3css + css4 });
writeFileSync(join(here, 'renders-r4', '.gitignore'), '*\n');
