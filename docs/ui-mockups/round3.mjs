// Round 3 design pass (docs/ui-mockups/ROUND-3.md). Same visual system as build.mjs and round2.mjs.
//   source ~/.local/share/homebase-garage-tools/env.sh && node docs/ui-mockups/round3.mjs
// Output: docs/ui-mockups/renders-r3/ (gitignored, embeds locally cached reference photos and owner-app screenshots).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { here, root, pub, font, I, icon, chev, frame, seg, sheet, tabbar, topPrimary, topTask } from './kit.mjs';

const X = Object.fromEntries(['KeyboardArrowDown', 'ArrowDropDown', 'IosShare', 'PhotoCameraOutlined', 'EditNoteOutlined', 'CheckCircle', 'HighlightOff',
  'WarningAmberRounded', 'Build', 'CalendarMonthOutlined', 'NotesOutlined', 'CompareOutlined', 'ShoppingCartOutlined', 'HandymanOutlined', 'Add',
  'MoreVert', 'FiberManualRecord', 'ZoomOutMap', 'PictureAsPdfOutlined', 'SpeedOutlined', 'EditOutlined'].map(n => [n, icon(n)]));
const g = p => pub('/guide/local-guided/' + p + '.webp');
const w = p => pub('/guide/local-wheel/' + p + '.webp');
const c = p => pub('/guide/' + p + '.webp');
const screens = [];

// Natural sizes of the cached images used here (scripts/guided-photo-cache.json).
const N = {
  pv1022: [1500, 1084], pv0001: [1400, 788], pv1026: [1500, 1084], pv1051: [1500, 1084], pv1054: [1500, 1084], pv1055: [1500, 1084],
  pv1044: [1500, 1084], pr0265: [1024, 768], pv0102: [375, 278], pr0107: [1200, 800], pr0111: [640, 480], pr0009: [643, 472],
  pr0078: [1400, 933], pr0192: [980, 653], pr0005: [594, 396], pr0001: [216, 186], pr0006: [720, 405], pv0111: [844, 455],
  pr0132: [1024, 768], pv1029: [1500, 1084], pv1027: [1500, 1084], pv1021: [1500, 1084], pr0015: [609, 455], pv1087: [1500, 1033],
};

// ---------------------------------------------------------------- interactive real-image view
// A crop of a cached image that fills a W x H box. The step's part is spotlit: everything else dims and nothing is drawn on the part.
// lit and dots are fractions of the full image (the marks in src/content/photo-views.json converted from crop space).
function place(id, W, H, crop = [0, 0, 1, 1]) {
  const [nw, nh] = N[id];
  const [l, t, cw, ch] = crop;
  const s = Math.max(W / (cw * nw), H / (ch * nh));
  const ox = -l * nw * s + (W - cw * nw * s) / 2, oy = -t * nh * s + (H - ch * nh * s) / 2;
  return { s, ox, oy, nw, nh, pt: ([x, y]) => [ox + x * nw * s, oy + y * nh * s] };
}
function view({ id, src, W = 390, H = 250, crop, lit = [], r = 46, dots = [], count, zoom = true, radius = 0, dim = .6 }) {
  const p = place(id, W, H, crop);
  const holes = lit.map(pt => { const [x, y] = p.pt(pt); return `radial-gradient(circle ${r}px at ${x}px ${y}px, transparent 78%, #000 100%)`; });
  const dotHtml = dots.map(pt => { const [x, y] = p.pt(pt); return `<span class="dot3" style="left:${x}px;top:${y}px"></span>`; }).join('');
  return `<figure class="vw" style="width:${W}px;height:${H}px;border-radius:${radius}px">
    <img src="${src}" style="width:${p.nw * p.s}px;height:${p.nh * p.s}px;left:${p.ox}px;top:${p.oy}px">
    ${holes.length ? `<span class="dim3" style="background:rgb(0 0 0 / ${dim});-webkit-mask-image:${holes.join(',')}"></span>` : ''}${dotHtml}
    ${count ? `<span class="count">${count}</span>` : ''}${zoom ? `<span class="zoom3">${X.ZoomOutMap(20)}</span>` : ''}</figure>`;
}
// A small square crop for rows and lists, with an optional spotlight.
const thumb = (id, src, size, crop, lit, r = 18, radius = 10) => view({ id, src, W: size, H: size, crop, lit: lit ? [lit] : [], r, zoom: false, radius, dim: .55 });
const caption = (text, n = 0, at = 0) => `<div class="vcap pad"><span>${text}</span>${n > 1 ? `<span class="pdots">${Array.from({ length: n }, (_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div>`;

// ---------------------------------------------------------------- shared pieces
// A running job's top bar: the title opens the service sheet (steps, numbers, Pause, Review and finish); Cancel sits top right.
const runTop = (title, state) => `<header class="top task run"><button class="ttlbtn" aria-label="Service steps"><span class="t">${title}${X.ArrowDropDown(24, 'muted')}</span><span class="s">${state}</span></button><button class="cancel3">Cancel</button></header>`;
// Progress by car state: on the ground, raised, lowered. Not interactive.
const stateline = (a, b, cc) => `<div class="stateline"><i><b style="width:${a}%"></b></i><i><b style="width:${b}%"></b></i><i><b style="width:${cc}%"></b></i></div>`;
const nextBtn = label => `<button class="btn primary grow next3"><small>Next</small><span>${label}</span></button>`;
const camBtn = n => `<button class="btn round cam3" aria-label="Take photo">${X.PhotoCameraOutlined(26)}${n ? `<em>${n}</em>` : ''}</button>`;
const runBar = (label, n) => `<div class="actionbar">${camBtn(n)}${nextBtn(label)}</div>`;
// The job this screen belongs to, its step, and Skip job (defers the whole job; it stays due).
const jobline = (job, step = '') => `<div class="joblabel3">${job}${step ? ` <span>${step}</span>` : ''}<button class="skip3">Skip job</button></div>`;
const box = on => on ? I.CheckBox(26, 'box on') : I.CheckBoxOutlineBlank(26, 'box');
const spec = (v, alt = '') => `<b class="spec3">${v}${alt ? `<small>${alt}</small>` : ''}</b>`;
// A line in a step. The chevron shows only when the line has more to show; the open line drives the photo's spotlight.
const crow = ({ label, done = false, open = false, detail = '', sp = '', warn = '', more = false }) => `<div class="crow3 ${done ? 'done' : ''} ${open ? 'open' : ''}">
  ${box(done)}<div class="cl"><div class="clh"><span>${label}</span>${sp}</div>${open && detail ? `<p class="cd">${detail}</p>` : ''}${warn ? `<p class="cw">${X.WarningAmberRounded(18)}<span>${warn}</span></p>` : ''}</div>${more ? (open ? I.ExpandMore(22, 'muted flip') : I.ExpandMore(22, 'muted')) : '<i class="nochev"></i>'}</div>`;
// The one finding vocabulary (docs/editorial/TERMINOLOGY.md), the same on screen and in the PDF. Unset means Not inspected.
const verdict = (on, compact = false) => `<div class="vd3 ${compact ? 'compact' : ''}">${[['ok', 'Acceptable', I.Check], ['mon', 'Monitor', X.WarningAmberRounded], ['ns', 'Needs service', I.Close]]
  .map(([k, l, ic]) => `<span class="${k} ${on === k ? 'on' : ''}">${ic(18)}${l}</span>`).join('')}</div>`;
const fld = (label, value, last = '', focused = false, unit = '') => `<div class="fld"><div class="box ${focused ? 'focus' : ''}"><label>${label}</label><span>${value}${value && unit ? `<em>${unit}</em>` : ''}</span></div>${last ? `<small>${last}</small>` : ''}</div>`;
// Pad lining as the PDF draws it: solid bands, the reading marked, the service limit ticked. Bands: over 6 mm, over 3 mm, 3 mm or less.
function wedge(value, standard, limit, small = false) {
  const pos = v => ((standard - v) / standard) * 100;
  return `<div class="wedge ${small ? 'small' : ''}"><div class="wbar"><i class="g" style="width:${pos(6)}%"></i><i class="a" style="width:${pos(3) - pos(6)}%"></i><i class="r" style="width:${100 - pos(3)}%"></i></div>
    ${value != null ? `<span class="wmark" style="left:${pos(value)}%"><b>${value} mm</b></span>` : ''}<span class="wlimit" style="left:${pos(limit)}%"></span>
    ${small ? '' : `<div class="wscale"><span>${standard} mm new</span><span>Limit ${limit} mm</span></div>`}</div>`;
}
const vchip = (k, text) => ({ ok: `<span class="vchip ok">${I.Check(16)}${text || 'Acceptable'}</span>`, mon: `<span class="vchip mon">${X.WarningAmberRounded(16)}${text || 'Monitor'}</span>`,
  ns: `<span class="vchip ns">${I.Close(16)}${text || 'Needs service'}</span>`, ni: `<span class="vchip ni">${X.FiberManualRecord(10)}${text || 'Not inspected'}</span>` })[k];
const minder = (code, life) => `<span class="dash"><span class="dw">${X.Build(15)}${code}</span><span class="dl">${life}</span></span>`;
const Edit = icon('EditOutlined');

// Synthetic sample timeline used across frames (labelled in ROUND-3.md):
//   CR-V  Nov 8 50,310 mi  DIY rotation and inspection: tire photos, brake hose right rear Monitor
//         Dec 3 53,180 mi  engine and cabin air filters
//         Dec 8 53,412 mi  Minder B1 shown, 15 % oil life; the B1 service in these frames
//   Camry Dec 6 80,020 mi  80,000-mile service started and paused on stands

// ================================================================= 01 Home, CR-V
// The car's own display is mirrored (wrench + code), the code's meaning replaces the text grid, five real photos name the jobs,
// one primary action. Open findings sit below the actions as a quiet row, not above them.
const jobTile = (id, src, crop, lit, label) => `<div class="jtile">${thumb(id, src, 64, crop, lit, 14, 12)}<span>${label}</span></div>`;
screens.push(['01-home-crv', frame('01-home-crv', { body: `
  ${topPrimary(`<span class="appicon">${I.Garage(20)}</span>Garage`, `<button class="iconbtn">${I.MoreVert(24)}</button>`)}
  <main class="scroll pad tabbed">
    ${seg([['Camry', 'In progress', 'accent'], ['CR-V', 'Due']], 'CR-V')}
    <div class="readline r3"><span>${I.SpeedOutlined(22, 'muted')}<span><b>53,412 mi</b>, Dec 8</span></span>${minder('B1', '15%')}${chev()}</div>
    <h2 class="bundle">Minder B1</h2>
    <p class="meaning">Oil and filter, inspections, rotate tires</p>
    <div class="jtiles">
      ${jobTile('pv1022', g('pv1022'), [0.1, 0, 0.6, 0.8], [0.38, 0.32], 'Change oil and filter')}
      ${jobTile('pr0005', w('pr0005'), [0.15, 0, 0.7, 1], null, 'Rotate tires')}
      ${jobTile('pr0078', g('pr0078'), [0.2, 0, 0.6, 0.9], null, 'Wheel-off checks')}
      ${jobTile('pr0107', g('pr0107'), [0.3, 0.1, 0.5, 0.8], null, 'Underbody checks')}
      ${jobTile('pr0265', g('pr0265'), [0.45, 0, 0.5, 0.6], [0.71, 0.27], 'Fluid levels')}
    </div>
    <button class="btn primary">Plan service</button>
    <button class="btn text">Log work</button>
    <div class="watch3">${thumb('pr0107', g('pr0107'), 44, [0.55, 0.35, 0.3, 0.45], null, 12, 8)}<span><b>Brake hose, right rear</b><small>Abrasion near the bracket, Nov 8</small></span>${vchip('mon')}</div>
  </main>
  ${tabbar('Garage')}` })]);

// ================================================================= 02 Home, Camry, paused while raised (dark)
// The resume card says what state the car was left in, shows the owner's photo from that step and names the next step.
screens.push(['02-home-paused-dark', frame('02-home-paused-dark', { dark: true, body: `
  ${topPrimary(`<span class="appicon">${I.Garage(20)}</span>Garage`, `<button class="iconbtn">${I.MoreVert(24)}</button>`)}
  <main class="scroll pad tabbed">
    ${seg([['Camry', 'In progress', 'accent'], ['CR-V', 'Due']], 'Camry')}
    <div class="readline r3"><span>${I.SpeedOutlined(22, 'muted')}<span><b>80,020 mi</b>, Dec 6</span></span>${chev()}</div>
    <section class="resume3">
      <div class="rtop">${thumb('pv1044', g('pv1044'), 76, [0.3, 0.25, 0.6, 0.65], [0.6, 0.59], 16, 12)}
        <span><b>80,000-mile service</b><small class="rstate">Car on four stands</small></span></div>
      <div class="stateline r"><i><b style="width:100%"></b></i><i><b style="width:20%"></b></i><i><b style="width:0"></b></i></div>
      <div class="rnext"><small>Next</small>Remove the wheels</div>
      <div class="rmeta">Paused Dec 6</div>
    </section>
    <button class="btn primary">Resume</button>
    <div class="linkrow"><span><b>Coming up</b><small>Oil change at 85,000 mi</small></span>${chev()}</div>
  </main>
  ${tabbar('Garage')}` })]);

// ================================================================= 03 Plan and prepare on one screen
// Inspections are grouped into the places the owner works (the data stays per item). What to buy, with the researched part
// number, sits under the jobs; tools collapse to one row.
const job = (id, src, crop, lit, title, sub, on = true) => `<div class="jrow">${box(on)}${thumb(id, src, 40, crop, lit, 12, 8)}<span><b>${title}</b><small>${sub}</small></span>${chev()}</div>`;
screens.push(['03-plan-prepare', frame('03-plan-prepare', { body: `
  ${topTask({ title: 'Minder B1 service', right: '<button class="cancel3">Cancel</button>' })}
  <main class="scroll actioned">
    ${job('pv1022', g('pv1022'), [0.15, 0.05, 0.5, 0.6], [0.38, 0.32], 'Change oil and filter', '0W-20, 3.7 US qt')}
    ${job('pr0005', w('pr0005'), [0.2, 0, 0.6, 1], null, 'Rotate tires', 'Minder 1')}
    ${job('pr0078', g('pr0078'), [0.25, 0, 0.5, 0.8], null, 'Wheel-off checks', 'Brakes, CV boots, steering, suspension')}
    ${job('pr0107', g('pr0107'), [0.3, 0.1, 0.5, 0.8], null, 'Underbody checks', 'Brake lines, exhaust, fuel lines, leaks')}
    ${job('pr0265', g('pr0265'), [0.45, 0, 0.5, 0.6], [0.71, 0.27], 'Fluid levels', 'Coolant, brake fluid, washer fluid')}
    <div class="pad"><button class="btn text small left">${X.Add(20)}Other work</button></div>
    <div class="sub pad tight">To buy</div>
    <div class="mrow"><span class="mt">Oil filter<small>Honda 15400-RTA-003</small></span><span class="stock need">Need 1</span>${chev()}</div>
    <div class="mrow"><span class="mt">Drain bolt washer<small>Honda 94109-14000</small></span><span class="stock need">Need 1</span>${chev()}</div>
    <div class="sub pad tight">In your garage</div>
    <div class="mrow"><span class="mt">SAE 0W-20 engine oil</span><span class="stock ok">5 qt</span>${chev()}</div>
    <div class="mrow"><span class="mt">Tools</span><span class="stock ok">You have all 11</span>${chev()}</div>
  </main>
  <div class="actionbar"><button class="btn primary">Start</button></div>` })]);

// ================================================================= 04 The service sheet (opens from the title)
// The numbers for the whole service on top, jobs grouped by what the car is doing (one raise, one lower), Pause and Review at the foot.
const sjob = (title, sub, state = '') => `<div class="sj ${state}">${state === 'done' ? I.CheckCircle(22) : I.RadioButtonUnchecked(22)}<span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span></div>`;
screens.push(['04-service-sheet', frame('04-service-sheet', { body: `
  ${runTop('Minder B1 service', 'Raised')}${stateline(100, 30, 0)}
  <main class="scroll actioned"></main>
  ${sheet(`<div class="sh-head"><h3>Minder B1 service</h3><button class="iconbtn">${I.Close(24)}</button></div>
    <div class="nums"><div><small>Engine oil</small><b>3.7<em>US qt</em></b><span>0W-20, with a new filter</span></div><div><small>Drain bolt</small><b>40<em>N·m</em></b><span>30 lb-ft, new washer</span></div><div><small>Lug nuts</small><b>108<em>N·m</em></b><span>80 lb-ft</span></div></div>
    <div class="sphase3">On the ground</div>
    ${sjob('Fluid levels', '', 'done')}${sjob('Raise onto four stands', 'Lug nuts loosened first', 'done')}
    <div class="sphase3 now">Raised</div>
    ${sjob('Change oil and filter', 'Drain the oil, 3 of 5', 'now')}${sjob('Wheel-off checks', 'Four corners')}${sjob('Rotate tires', 'Move the wheels')}${sjob('Underbody checks', '')}
    <div class="sphase3">Lowered</div>
    ${sjob('Torque the lug nuts, set pressures', '')}${sjob('Refill the oil, check the level', '')}${sjob('Reset the Minder', '')}
    <div class="sh-foot"><button class="btn text">Pause</button><button class="btn outline">Review and finish</button></div>`, 774)}` })]);

// ================================================================= 05 Guided step: drain the oil (CR-V)
// One real photo with the bolt spotlit; the caption names it. Each line holds its own number and its own warning.
// The camera is always one thumb away in the action bar; the owner's photos and note sit under the lines.
const drainRows = () => `
  ${crow({ label: 'Set the drain pan', done: true })}
  ${crow({ label: 'Take off the filler cap', done: true })}
  ${crow({ label: 'Remove the drain bolt', open: true, more: true, detail: 'Loosen the bolt with the socket, then unscrew it by hand. Let the oil drain.' })}
  ${crow({ label: 'Refit the bolt with a new washer', sp: spec('40 N·m', '30 lb-ft'), warn: 'If the drain bolt won’t start by hand, don’t force the bolt.' })}`;
screens.push(['05-step-drain', frame('05-step-drain', { body: `
  ${runTop('Minder B1 service', 'Raised')}${stateline(100, 30, 0)}
  <main class="scroll actioned focus">
    ${view({ id: 'pv1022', src: g('pv1022'), H: 172, crop: [0.05, 0.02, 0.75, 0.62], lit: [[0.38, 0.32]], r: 46 })}
    ${caption('Engine oil drain bolt', 3, 0)}
    <div class="pad">
      ${jobline('Change oil and filter', '3 of 5')}
      <h1 class="steptitle">Drain the oil</h1>
      <div class="crows">${drainRows()}</div>
      <div class="mine"><img src="${g('pv1025')}"><img src="${g('pv1024')}"><button class="btn chipbtn">${I.EditNoteOutlined(20)}Note</button></div>
    </div>
  </main>
  ${runBar('Refill and check for leaks', 2)}` })]);

// ================================================================= 06 Guided step: one raise for four jobs (CR-V, dark)
// The owner jacks the rear at the trailer hitch. The safety line sits on the line it belongs to.
screens.push(['06-step-raise-dark', frame('06-step-raise-dark', { dark: true, body: `
  ${runTop('Minder B1 service', 'On the ground')}${stateline(85, 0, 0)}
  <main class="scroll actioned focus">
    ${view({ id: 'pv1051', src: g('pv1051'), H: 230, crop: [0.1, 0.1, 0.8, 0.8], lit: [[0.55, 0.46]], r: 56, dim: .5 })}
    ${caption('Front lift bracket', 3, 0)}
    <div class="pad">
      <h1 class="steptitle">Raise onto four stands</h1>
      <div class="crows">
        ${crow({ label: 'Loosen the lug nuts on the ground', done: true })}
        ${crow({ label: 'Jack at the front bracket', open: true, more: true, detail: 'Center the jack head under the bracket with the hole, behind the front under cover.', warn: 'Never go under the car on the jack alone.' })}
        ${crow({ label: 'Set the front stands at the side points', more: true })}
        ${crow({ label: 'Jack at the hitch, set the rear stands', more: true })}
      </div>
    </div>
  </main>
  ${runBar('Change oil and filter', 0)}` })]);

// ================================================================= 07 Fluid levels: three looks, one screen
// A photo crop per row with the part spotlit, the normal state in a few words, one tap for the result. Nothing is preselected:
// an unanswered row is saved as not inspected. Washer fluid is a fill, not an inspection result.
const zrow3 = (t, title, normal, body, warn = '') => `<div class="zrow3"><div class="zhead">${t}<span class="zt"><b>${title}</b><small>${normal}</small></span>${chev()}</div>${warn ? `<p class="cw">${X.WarningAmberRounded(18)}<span>${warn}</span></p>` : ''}${body}</div>`;
screens.push(['07-fluid-levels', frame('07-fluid-levels', { body: `
  ${runTop('Minder B1 service', 'On the ground')}${stateline(20, 0, 0)}
  <main class="scroll actioned focus pad">
    ${jobline('Fluid levels')}
    <h1 class="steptitle">Read the reservoirs</h1>
    ${zrow3(thumb('pr0265', g('pr0265'), 68, [0, 0.35, 0.3, 0.4], [0.11, 0.57], 20), 'Engine coolant', 'Reserve tank, between MAX and MIN', verdict('', true), 'Open the coolant cap only with the engine cold. Hot coolant can spray out under pressure.')}
    ${zrow3(thumb('pr0265', g('pr0265'), 68, [0.56, 0.12, 0.3, 0.4], [0.71, 0.27], 20), 'Brake fluid', 'Black cap, between MIN and MAX', verdict('', true))}
    ${zrow3(thumb('pv0102', g('pv0102'), 68, [0.15, 0.1, 0.7, 0.9], null), 'Washer fluid', 'Blue cap', `<div class="toggle r3t two"><span>Full</span><span>Topped up</span></div>`)}
  </main>
  ${runBar('Raise onto four stands', 0)}` })]);

// ================================================================= 08 Wheel-off checks at one corner
// While the wheel is off: tread, pad lining and the boots on one screen. Readings start empty with the last value under them.
// Tread and pad results follow from the readings and the printed limits (tap to change); the boots need the owner's call.
screens.push(['08-wheel-corner', frame('08-wheel-corner', { body: `
  ${runTop('Minder B1 service', 'Raised')}${stateline(100, 55, 0)}
  <main class="scroll actioned focus pad">
    <div class="corners r3c"><div class="corner now"><b>Left front</b><span>Now</span></div><div class="car"><span>FRONT</span></div>
      <div class="corner"><b>Right front</b><span></span></div><div class="corner ok"><b>Left rear</b><span>Done</span></div><div class="corner"><b>Right rear</b><span></span></div></div>
    <div class="wsec">${thumb('pr0009', w('pr0009'), 52, [0.2, 0.05, 0.6, 0.8], null, 16, 10)}<span class="wh"><b>Tread depth</b><small>/32 in, replace at 2</small></span>${vchip('ok')}</div>
    <div class="fields three">${fld('Inner', '6', 'Last 7')}${fld('Center', '6', 'Last 7')}${fld('Outer', '5', 'Last 6', true)}</div>
    <div class="wsec">${thumb('pr0078', g('pr0078'), 52, [0.3, 0.05, 0.45, 0.7], null, 16, 10)}<span class="wh"><b>Brake pad lining</b><small>Through the opening in the caliper</small></span>${fld('', '7', '', false, 'mm')}</div>
    ${wedge(7, 11, 1.6)}
    <div class="wsec">${thumb('pr0192', g('pr0192'), 52, [0.35, 0.15, 0.45, 0.7], null, 16, 10)}<span class="wh"><b>CV boot, tie rod, suspension</b><small>Rubber boots not split or greasy, nothing loose</small></span></div>
    ${verdict('', true)}
  </main>
  ${runBar('Right front', 1)}` })]);

// ================================================================= 09 A finding: compare, photograph, note
// Monitor or Needs service opens this sheet. Two real examples frame the call; the last photo of this same hose sits next to the new one.
screens.push(['09-finding-sheet', frame('09-finding-sheet', { body: `
  ${runTop('Minder B1 service', 'Raised')}${stateline(100, 80, 0)}
  <main class="scroll actioned focus"></main>
  ${sheet(`<div class="sh-head"><h3>Brake hose, right rear</h3><button class="iconbtn">${I.Close(24)}</button></div>
    <div class="shsub">Underbody checks</div>
    ${verdict('mon')}
    <div class="ex2"><figure>${view({ id: 'pr0107', src: g('pr0107'), W: 169, H: 104, crop: [0.3, 0.05, 0.5, 0.9], zoom: false, radius: 12 })}<figcaption>${I.Check(16)}Acceptable example</figcaption></figure>
      <figure>${view({ id: 'pr0111', src: g('pr0111'), W: 169, H: 104, crop: [0.1, 0.2, 0.7, 0.6], zoom: false, radius: 12 })}<figcaption class="ns">${I.Close(16)}Needs service example</figcaption></figure></div>
    <div class="flabel">This hose</div>
    <div class="mine big"><figure class="dated">${thumb('pr0107', g('pr0107'), 84, [0.55, 0.35, 0.3, 0.45], null, 18, 12)}<small>Nov 8</small></figure><figure class="dated">${thumb('pr0107', g('pr0107'), 84, [0.6, 0.45, 0.25, 0.38], null, 18, 12)}<small>Today</small></figure><button class="btn addph3">${X.PhotoCameraOutlined(26)}<span>Take photo</span></button></div>
    <div class="notefld">${X.NotesOutlined(20, 'muted')}<span>Abrasion near the bracket<i></i></span></div>
    <div class="sh-foot"><button class="btn primary">Done</button></div>`, 660)}` })]);

// ================================================================= 10 Review: findings first, then what is left, then Finish
const frow = (t, title, sub, k) => `<div class="finding3 pad">${t}<span><b>${title}</b><small>${sub}</small></span>${vchip(k)}</div>`;
screens.push(['10-review', frame('10-review', { body: `
  ${topTask({ title: 'Review', right: '<button class="cancel3">Cancel</button>' })}
  <main class="scroll actioned">
    <div class="sub pad">Monitor</div>
    ${frow(thumb('pr0107', g('pr0107'), 52, [0.6, 0.45, 0.25, 0.38], null), 'Brake hose, right rear', 'Abrasion near the bracket', 'mon')}
    ${frow(thumb('pr0005', w('pr0005'), 52, [0.2, 0, 0.6, 1], null), 'Right front tire', 'Outer tread 3/32 in', 'mon')}
    <div class="sub pad">Left to do</div>
    <div class="left3 pad"><span><b>Underbody checks</b><small>Fuel lines, exhaust</small></span><button class="btn outline small">Continue</button></div>
    <p class="consq pad">If you finish now, these will be deferred and stay due.</p>
    <div class="collapse pad"><b>Done</b><span>6</span>${I.ExpandMore(22, 'muted')}</div>
    <div class="readline pad"><span><b>53,412 mi</b>, Dec 8</span>${Edit(20, 'muted')}</div>
    <div class="pad"><div class="flabel">Photos <span>7</span></div>
      <div class="pgrid"><img src="${g('pv1025')}"><img src="${g('pv1024')}"><img src="${g('pr0107')}"><span class="addph">${X.PhotoCameraOutlined(24)}</span></div>
      <button class="btn text small left">${X.Add(20)}Note</button></div>
  </main>
  <div class="actionbar"><button class="btn primary">Finish</button></div>` })]);

// ================================================================= 11 A finished visit reads like the PDF
// Same order, words and bands as the dealer-style PDF: counts, findings, tires and brakes by corner, what was done, what was deferred.
const ctile = (name, tread, pad, k) => `<div class="ct ${k}"><b>${name}</b><span>Tread <em>${tread}</em></span><span>Pad <em>${pad}</em></span></div>`;
screens.push(['11-visit', frame('11-visit', { body: `
  ${topTask({ title: 'Minder B1 service', sub: 'Dec 8, 53,412 mi, done by you' })}
  <main class="scroll">
    <div class="counts pad">${vchip('ok', '9 Acceptable')}${vchip('mon', '2 Monitor')}${vchip('ni', '2 Not inspected')}</div>
    ${frow(thumb('pr0107', g('pr0107'), 52, [0.6, 0.45, 0.25, 0.38], null), 'Brake hose, right rear', 'Abrasion near the bracket', 'mon')}
    ${frow(thumb('pr0005', w('pr0005'), 52, [0.2, 0, 0.6, 1], null), 'Right front tire', 'Outer tread 3/32 in', 'mon')}
    <div class="sub pad">Tires and brakes <span class="unit">tread inner, center, outer /32 in</span></div>
    <div class="ctiles pad">${ctile('Left front', '6 6 5', '7 mm', 'ok')}${ctile('Right front', '5 5 3', '7 mm', 'mon')}${ctile('Left rear', '7 7 7', '5 mm', 'ok')}${ctile('Right rear', '7 7 6', '5 mm', 'ok')}</div>
    <div class="sub pad">Done</div>
    <div class="donerow pad">${I.CheckCircle(22)}<span><b>Change oil and filter</b><small>0W-20, 3.7 US qt</small></span></div>
    <div class="donerow pad">${I.CheckCircle(22)}<span><b>Rotate tires</b><small>Lug nuts 108 N·m (80 lb-ft)</small></span></div>
    <div class="sub pad">Deferred</div>
    <div class="donerow pad def">${I.RadioButtonUnchecked(22)}<span><b>Fuel lines, exhaust</b><small>Not inspected, still due</small></span></div>
  </main>` })]);

// ================================================================= 12 History by part (dark)
// "Do the brakes need attention?" is one tap: each part's latest reading and finding, with what the band means in words.
const prow = (lead, title, right, sub = '', extra = '') => `<div class="prow3 pad">${lead}<span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}${extra}</span>${right}${chev()}</div>`;
screens.push(['12-history-parts-dark', frame('12-history-parts-dark', { dark: true, body: `
  ${topPrimary('History', `<span class="carchip">CR-V${I.ExpandMore(18)}</span><button class="iconbtn">${I.Search(24)}</button>`)}
  <main class="scroll tabbed">
    <div class="pad"><div class="toggle r3t"><span>Visits</span><span class="on">Parts</span></div></div>
    <div class="sub pad">Brakes</div>
    ${prow('', 'Front pads', '<span class="pv">7 mm</span>', 'Over 6 mm, Dec 8', wedge(7, 11, 1.6, true))}
    ${prow('', 'Rear pads', '<span class="pv">5 mm</span>', 'Over 3 mm, plan to replace, Dec 8', wedge(5, 10, 1.6, true))}
    ${prow(thumb('pr0107', g('pr0107'), 44, [0.6, 0.45, 0.25, 0.38], null, 12, 8), 'Brake hose, right rear', vchip('mon'), 'Abrasion near the bracket, Dec 8')}
    <div class="sub pad">Tires</div>
    ${prow(thumb('pr0005', w('pr0005'), 44, [0.2, 0, 0.6, 1], null, 12, 8), 'Right front tire', vchip('mon'), 'Outer tread 3/32 in, Dec 8')}
    ${prow('', 'Rotated', '<span class="pv">Dec 8</span>', '53,412 mi')}
    <div class="sub pad">Fluids and filters</div>
    ${prow('', 'Engine oil and filter', '<span class="pv">Dec 8</span>', '53,412 mi')}
  </main>
  ${tabbar('History')}` })]);

// ================================================================= 13 A past photo, ready to show someone
// Full-screen viewer. The strip holds the owner's photos of this tire plus the references that belong to it
// (tread gauge, sidewall); references for other parts (brake gauge, caliper) stay out. Owner, 2026-12-08.
// The tire switch flips between the four tires of that visit. Share sits in the top bar.
screens.push(['13-photo-viewer', frame('13-photo-viewer', { dark: true, body: `
  <header class="top task"><button class="iconbtn">${I.Close(24)}</button><div class="ttl"><div class="t">Left front tire</div><div class="s">Nov 8, 50,310 mi, at left front</div></div>
    <div class="right"><button class="iconbtn" aria-label="Share">${X.IosShare(24)}</button></div></header>
  <main class="scroll viewer3">
    <div class="vbig"><img src="${w('pr0005')}"><span class="count">1 / 4</span></div>
    <div class="pad vstrip"><img class="on" src="${w('pr0005')}"><img src="${w('pr0001')}"><img src="${w('pr0009')}"><img src="${w('pr0006')}"></div>
    <div class="pad"><div class="toggle r3t four dk"><span class="on">LF</span><span>RF</span><span>LR</span><span>RR</span></div></div>
    <div class="pad vinfo"><div class="vrow"><span>Tread, inner to outer</span><b>7 / 7 / 6<em>/32 in</em></b></div>
      <div class="vrow"><span>Finding</span>${vchip('ok')}</div>
      <p class="vnote">Outer edge slightly lower than the inner.</p></div>
    <div class="pad vbtns"><button class="btn chipbtn">${X.CompareOutlined(20)}Compare with Dec 8</button></div>
  </main>` })]);

// ================================================================= 14 Library: the numbers first, then the steps
// The most-searched facts for this job on this car, in one block. The steps preview is a filmstrip of the real step photos.
const film = (id, src, crop, n, t) => `<div class="fs">${view({ id, src, W: 112, H: 84, crop, zoom: false, radius: 12 })}<span><i>${n}</i>${t}</span></div>`;
screens.push(['14-library-guide', frame('14-library-guide', { body: `
  ${topTask({ title: '', right: `<button class="iconbtn">${I.MoreVert(24)}</button>` })}
  <main class="scroll actioned">
    ${view({ id: 'pv1022', src: g('pv1022'), H: 190, crop: [0.05, 0, 0.75, 0.7], lit: [[0.38, 0.32]], r: 50 })}
    <div class="pad"><h1 class="steptitle">Change oil and filter</h1><p class="meaning tight">Minder A or B <span class="tag warn">Due</span></p>
      <div class="numtable">
        <div><span>Oil</span><b>SAE 0W-20, API certified</b></div>
        <div><span>With a new filter</span><b>3.7 US qt</b></div>
        <div><span>Drain bolt</span><b>40 N·m (30 lb-ft), new washer</b></div>
        <div><span>Oil filter</span><b>12 N·m, or 3/4 turn after contact</b></div>
      </div>
      <div class="sub flush">Steps</div>
    </div>
    <div class="film pad">${film('pv1051', g('pv1051'), [0.3, 0.2, 0.5, 0.6], 1, 'Raise the front')}${film('pv1021', g('pv1021'), [0.2, 0, 0.6, 0.8], 2, 'Open the service cover')}${film('pv1022', g('pv1022'), [0.1, 0, 0.6, 0.8], 3, 'Drain the oil')}${film('pv1026', g('pv1026'), [0.25, 0.1, 0.55, 0.8], 4, 'Refill and check for leaks')}</div>
  </main>
  <div class="actionbar"><button class="btn outline grow2">Log as done</button><button class="btn primary grow">Start</button></div>` })]);

// ================================================================= 15 Log work: a shop oil change from last week
// The date is chips, not a picker. The odometer is optional; the hint gives the readings either side of that date.
const lc = (label, on) => `<div class="lcheck">${box(on)}<span>${label}</span></div>`;
screens.push(['15-log-work', frame('15-log-work', { body: `
  ${topPrimary(`<span class="appicon">${I.Garage(20)}</span>Garage`, `<button class="iconbtn">${I.MoreVert(24)}</button>`)}
  <main class="scroll pad tabbed">${seg([['Camry', 'In progress', 'accent'], ['CR-V', 'Due']], 'CR-V')}</main>
  ${tabbar('Garage')}
  ${sheet(`<div class="sh-head"><h3>Log work <span class="shcar">CR-V</span></h3><button class="iconbtn">${I.Close(24)}</button></div>
    ${lc('Change oil and filter', true)}${lc('Rotate tires', false)}
    <div class="lcheck more">${I.Search(22)}<span>Other work</span></div>
    <div class="flabel">Date</div>
    <div class="dchips"><span class="chip">Today</span><span class="chip">Yesterday</span><span class="chip on">${X.CalendarMonthOutlined(18)}Dec 1</span></div>
    <div class="fields one r3gap">${fld('Odometer, optional', '', 'Between 50,310 mi (Nov 8) and 53,180 mi (Dec 3)', true)}</div>
    <div class="toggle r3t"><span>Me</span><span class="on">Shop</span></div>
    <div class="stepacts"><button class="btn chipbtn">${X.PhotoCameraOutlined(20)}Photo</button><button class="btn chipbtn">${I.EditNoteOutlined(20)}Note</button></div>
    <div class="sh-foot"><button class="btn primary">Save oil change</button></div>`, 660)}` })]);

// ================================================================= 16 Tablet, landscape: the same step with the photo given room
const tablet = (id, { dark = false, body }) => `<div class="tablet ${dark ? 'dark' : ''}" id="${id}">${body}</div>`;
screens.push(['16-tablet-step', tablet('16-tablet-step', { body: `
  <div class="tl3">
    <div class="tleft">${view({ id: 'pv1022', src: g('pv1022'), W: 700, H: 720, crop: [0, 0, 0.88, 0.9], lit: [[0.38, 0.32]], r: 80, radius: 0 })}
      <div class="tcap">Engine oil drain bolt<span class="tthumbs"><img class="on" src="${g('pv1022')}"><img src="${g('pv0001')}"><img src="${g('pv1024')}"></span></div></div>
    <div class="tright">
      ${runTop('Minder B1 service', 'Raised')}${stateline(100, 30, 0)}
      <div class="tbody">
        ${jobline('Change oil and filter', '3 of 5')}
        <h1 class="steptitle">Drain the oil</h1>
        <div class="crows">${drainRows()}</div>
        <div class="mine"><img src="${g('pv1025')}"><img src="${g('pv1024')}"><button class="btn chipbtn">${I.EditNoteOutlined(20)}Note</button></div>
      </div>
      <div class="tbar">${camBtn(2)}${nextBtn('Refill and check for leaks')}</div>
    </div>
  </div>` })]);

// ---------------------------------------------------------------- round-3 CSS (extends mockups.css)
const extraCss = `
.phone { --error-soft: #fbe3e6; --ok-soft: #dcefe3; }
.phone.dark, .tablet.dark { --error-soft: #3d1d22; --ok-soft: #1f3b2c; }
.vw { position: relative; margin: 0; overflow: hidden; background: #000; flex: none; }
.vw img { position: absolute; max-width: none; }
.dim3 { position: absolute; inset: 0; -webkit-mask-composite: source-in; mask-composite: intersect; }
.dot3 { position: absolute; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 7px; border: 2.5px solid #fff; box-shadow: 0 0 0 1.5px rgb(0 0 0 / .7); }
.zoom3 { position: absolute; right: 10px; top: 10px; width: 40px; height: 40px; border-radius: 20px; background: rgb(0 0 0 / .55); color: #fff; display: grid; place-items: center; }
.vcap { display: flex; align-items: center; gap: 12px; min-height: 36px; font-size: 14px; color: var(--text2); font-weight: 550; }
.vcap > span:first-child { flex: 1; }
.pdots { display: flex; gap: 5px; }
.pdots i { width: 6px; height: 6px; border-radius: 3px; background: var(--fieldline); }
.pdots i.on { width: 16px; background: var(--text); }
.top.run .t { display: flex; align-items: center; gap: 0; }
.cancel3 { height: 48px; padding: 0 12px; font-size: 16px; font-weight: 650; color: var(--primary); }
.stateline { display: flex; gap: 4px; height: 4px; flex: none; padding: 0 0; }
.stateline i { flex: 1; background: var(--divider); display: block; }
.stateline i:nth-child(2) { flex: 2.2; }
.stateline b { display: block; height: 100%; background: var(--primary); }
.joblabel3 { font-size: 14px; font-weight: 700; color: var(--primary); margin-top: 6px; display: flex; gap: 8px; }
.joblabel3 span { color: var(--text2); font-weight: 600; font-variant-numeric: tabular-nums; }
.joblabel3 + .steptitle { margin-top: 2px; }
.crows { margin-top: 6px; }
.crow3 { display: flex; align-items: flex-start; gap: 14px; padding: 10px 0; border-bottom: 1px solid var(--divider); font-size: 17px; }
.crow3:last-child { border-bottom: 0; }
.crow3 > .ic { margin-top: 0; }
.crow3 .cl { flex: 1; min-width: 0; }
.crow3 .clh { display: flex; align-items: center; gap: 10px; min-height: 26px; }
.crow3 .clh span { flex: 1; line-height: 1.25; }
.crow3.done .clh span { color: var(--text2); }
.crow3.done { padding: 7px 0; }
.crow3.open .clh span { font-weight: 650; }
.crow3 .cd { font-size: 15px; color: var(--text2); margin-top: 4px; line-height: 1.4; }
.cw { display: flex; gap: 6px; align-items: flex-start; font-size: 14.5px; font-weight: 600; color: var(--warn); margin-top: 6px; line-height: 1.35; }
.cw .ic { margin-top: 1px; }
.cw.top { margin-top: 8px; margin-bottom: 4px; }
.spec3 { display: inline-flex; flex-direction: column; align-items: flex-end; font-size: 16px; font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1.1; color: var(--text); white-space: nowrap; }
.spec3 small { font-size: 12.5px; font-weight: 600; color: var(--text2); }
.mine { display: flex; gap: 8px; align-items: center; margin-top: 10px; }
.mine img { width: 52px; height: 52px; border-radius: 10px; object-fit: cover; }
.mine .chipbtn { margin-left: 4px; }
.mine.big img { width: 84px; height: 84px; }
.next3 { flex-direction: column; gap: 0; line-height: 1.15; align-items: flex-start; padding: 0 18px; }
.next3 small { font-size: 12.5px; font-weight: 600; opacity: .8; }
.next3 span { font-size: 16.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.cam3 { position: relative; display: grid; place-items: center; color: var(--text); background: var(--paper); }
.cam3 em { position: absolute; right: -4px; top: -4px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: var(--primary); color: var(--on-primary); font-style: normal; font-size: 12px; font-weight: 750; display: grid; place-items: center; }
.readline.r3 { gap: 10px; }
.readline.r3 > span { flex: 1; white-space: nowrap; }
.readline.r3 > span b { margin-left: 2px; }
.pgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 8px; }
.pgrid img, .addph { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 10px; }
.addph { display: grid; place-items: center; border: 1.5px dashed var(--fieldline); color: var(--text2); }
.lcheck { display: flex; align-items: center; gap: 14px; min-height: 50px; border-bottom: 1px solid var(--divider); font-size: 16px; }
.lcheck span { flex: 1; }
.lcheck.more { color: var(--primary); font-weight: 650; }
.donerow { display: flex; align-items: center; gap: 14px; border-bottom: 1px solid var(--divider); }
.donerow > .ic:first-child { color: var(--primary); }
.donerow span { flex: 1; display: flex; flex-direction: column; }
.donerow b { font-weight: 600; }
.donerow small { font-size: 14px; color: var(--text2); }
.btn.outline.small { width: auto; padding: 0 16px; margin: 0; height: 44px; flex: none; }
.btn.chipbtn { flex: none; }
.readline.r3 > span { display: flex; align-items: center; gap: 8px; color: var(--text2); }
.dash { display: inline-flex; align-items: center; gap: 8px; height: 30px; padding: 0 10px; border-radius: 8px; background: #121614; color: #f3f6f3; font-weight: 700; font-size: 14px; font-variant-numeric: tabular-nums; }
.dash .dw { display: flex; align-items: center; gap: 4px; color: #ffc65a; }
.attn3 { display: flex; align-items: center; gap: 12px; min-height: 72px; padding: 10px 8px 10px 10px; border-radius: 16px; background: var(--warn-soft); margin-top: 12px; }
.attn3 > span:not(.vw) { flex: 1; display: flex; flex-direction: column; }
.attn3 b { font-weight: 650; }
.attn3 small { font-size: 14px; color: var(--warn); font-weight: 600; }
.meaning { font-size: 16px; color: var(--text2); margin-top: 2px; }
.meaning.tight { display: flex; align-items: center; gap: 10px; }
.jtiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 16px; }
.jtile { display: flex; flex-direction: column; gap: 6px; font-size: 13.5px; font-weight: 600; line-height: 1.2; }
.jtile .vw { width: 80px !important; }
.resume3 { margin-top: 16px; padding: 16px; border-radius: 20px; background: var(--primary-soft); }
.resume3 .rtop { display: flex; gap: 14px; align-items: center; }
.resume3 .rtop > span:not(.vw) { display: flex; flex-direction: column; }
.resume3 .rtop b { font-size: 19px; font-weight: 750; }
.rstate { font-size: 15px; font-weight: 700; color: var(--warn); }
.rjobs { display: flex; gap: 4px; margin: 14px 0 12px; }
.rjobs i { flex: 1; height: 6px; border-radius: 3px; background: rgb(127 127 127 / .3); }
.rjobs i.d { background: var(--primary); }
.rjobs i.n { background: linear-gradient(90deg, var(--primary) 0 40%, rgb(127 127 127 / .3) 40%); }
.rnext { font-size: 18px; font-weight: 700; display: flex; flex-direction: column; }
.rnext small { font-size: 13px; font-weight: 650; color: var(--text2); }
.rmeta { font-size: 14px; color: var(--text2); margin-top: 4px; }
.jrow { display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 0 12px 0 16px; border-bottom: 1px solid var(--divider); }
.jrow > span:not(.vw) { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.jrow b { font-weight: 600; }
.jrow small { font-size: 13.5px; color: var(--text2); }
.mrow .ic { margin-right: -6px; }
.nums { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 10px; }
.nums div { display: flex; flex-direction: column; padding: 10px 12px; border-radius: 14px; background: var(--bg); }
.nums small { font-size: 12.5px; font-weight: 650; color: var(--text2); }
.nums b { font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -.02em; line-height: 1.2; }
.nums b em { font-style: normal; font-size: 13px; font-weight: 650; margin-left: 2px; letter-spacing: 0; }
.nums span { font-size: 12.5px; color: var(--text2); line-height: 1.25; }
.sphase3 { font-size: 13px; font-weight: 650; color: var(--text2); padding: 10px 0 0; }
.sphase3.now { color: var(--primary); }
.sj { display: flex; align-items: center; gap: 14px; min-height: 40px; color: var(--text2); }
.sj span { display: flex; flex-direction: column; }
.sj b { font-weight: 550; font-size: 16px; }
.sj small { font-size: 13px; }
.sj.done .ic { color: var(--primary); }
.sj.now { color: var(--text); background: var(--primary-soft); margin: 0 -20px; padding: 4px 20px; }
.sj.now b { font-weight: 700; }
.sj.now .ic { color: var(--primary); }
.vd3 { display: flex; border: 1px solid var(--fieldline); border-radius: 12px; overflow: hidden; margin-top: 12px; }
.vd3 span { flex: 1; height: 48px; display: flex; align-items: center; justify-content: center; gap: 5px; font-size: 14.5px; font-weight: 600; color: var(--text2); white-space: nowrap; }
.vd3 span + span { border-left: 1px solid var(--fieldline); }
.vd3 span .ic { opacity: .7; }
.vd3 span.ok.on { background: var(--ok-soft); color: var(--primary); font-weight: 750; }
.vd3 span.mon.on { background: var(--warn-soft); color: var(--warn); font-weight: 750; }
.vd3 span.ns.on { background: var(--error-soft); color: var(--error); font-weight: 750; }
.vd3 span.on .ic { opacity: 1; }
.vd3.compact { margin-top: 8px; }
.vd3.compact span { height: 44px; font-size: 13.5px; gap: 3px; }
.vd3.compact span .ic { width: 16px; height: 16px; }
.zrow3 { padding: 12px 0 14px; border-bottom: 1px solid var(--divider); }
.zhead { display: flex; gap: 14px; align-items: center; }
.zrow3:last-child { border-bottom: 0; }
.zrow3 .vw { border-radius: 12px; }
.zt { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.zt b { font-size: 16.5px; font-weight: 650; }
.zt small { font-size: 14px; color: var(--text2); }
.corners.r3c { grid-template-rows: 40px 40px; padding-top: 8px; }
.corners.r3c .corner { padding: 2px 12px; }
.corners.r3c .corner b { font-size: 13.5px; }
.corners.r3c .corner span { font-size: 12px; }
.wsec { display: flex; align-items: center; gap: 12px; margin-top: 14px; }
.wsec .vw { border-radius: 10px; }
.wsec .wh { flex: 1; display: flex; flex-direction: column; }
.wsec .wh b { font-size: 16.5px; font-weight: 700; }
.wsec .wh small { font-size: 13.5px; color: var(--text2); }
.wsec .fld { width: 104px; }
.wsec .fld .box { height: 52px; }
.fields.three { margin-top: 10px; }
.fields.one { grid-template-columns: 1fr; }
.fld .box span em { font-style: normal; font-size: 16px; font-weight: 650; color: var(--text2); margin-left: 3px; }
.wedge { position: relative; margin-top: 12px; padding-top: 22px; }
.wbar { display: flex; height: 14px; clip-path: polygon(0 0, 100% 72%, 100% 100%, 0 100%); }
.wbar i { display: block; height: 100%; }
.wbar .g { background: #1f8a4c; } .wbar .a { background: #e7a614; } .wbar .r { background: #d0343f; }
.wmark { position: absolute; top: 0; bottom: 14px; width: 2px; background: var(--text); margin-left: -1px; }
.wedge:not(.small) .wmark { bottom: 18px; }
.wmark b { position: absolute; top: -2px; left: 6px; font-size: 13px; font-weight: 750; white-space: nowrap; }
.wlimit { position: absolute; top: 22px; height: 14px; border-left: 2px dotted var(--text); }
.wscale { display: flex; justify-content: space-between; font-size: 12.5px; color: var(--text2); margin-top: 4px; }
.wedge.small { padding-top: 0; margin-top: 6px; width: 180px; }
.wedge.small .wbar { height: 9px; }
.wedge.small .wmark { top: -3px; bottom: -3px; }
.wedge.small .wmark b { display: none; }
.wedge.small .wlimit { top: 0; height: 9px; }
.ex2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 14px; }
.ex2 figure { margin: 0; display: flex; flex-direction: column; gap: 4px; }
.ex2 figcaption { display: flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 650; color: var(--primary); }
.ex2 figcaption.ns { color: var(--error); }
.addph3 { width: 84px; height: 84px; border-radius: 12px; border: 1.5px solid var(--primary); color: var(--primary); flex-direction: column; gap: 2px; font-size: 13px; font-weight: 650; }
.notefld { display: flex; gap: 10px; align-items: center; min-height: 52px; margin-top: 12px; padding: 0 14px; border: 2px solid var(--primary); border-radius: 12px; font-size: 16px; }
.notefld i { display: inline-block; width: 2px; height: 20px; background: var(--primary); vertical-align: -4px; margin-left: 1px; }
.finding3 { display: flex; gap: 14px; align-items: center; min-height: 76px; border-bottom: 1px solid var(--divider); }
.finding3 > span:not(.vw):not(.vchip) { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.finding3 b { font-weight: 650; }
.finding3 small { font-size: 14px; font-weight: 600; }
small.mon { color: var(--warn); }
.left3 { display: flex; align-items: center; gap: 12px; min-height: 68px; border-bottom: 1px solid var(--divider); }
.left3 span { flex: 1; display: flex; flex-direction: column; }
.left3 b { font-weight: 650; }
.left3 small { font-size: 14px; color: var(--text2); }
.consq { font-size: 14px; color: var(--text2); padding-top: 8px; padding-bottom: 4px; }
.vchip { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 10px 0 7px; border-radius: 8px; font-size: 13.5px; font-weight: 700; white-space: nowrap; }
.vchip.ok { background: var(--ok-soft); color: var(--primary); }
.vchip.mon { background: var(--warn-soft); color: var(--warn); }
.vchip.ns { background: var(--error-soft); color: var(--error); }
.counts { display: flex; gap: 8px; padding-top: 12px; padding-bottom: 4px; }
.ctiles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ct { display: flex; flex-direction: column; padding: 10px 12px; border-radius: 12px; background: var(--paper); border-left: 4px solid #1f8a4c; font-size: 13.5px; color: var(--text2); }
.ct.mon { border-left-color: #e7a614; }
.ct b { font-size: 15px; color: var(--text); font-weight: 650; }
.ct em { font-style: normal; color: var(--text); font-weight: 700; font-variant-numeric: tabular-nums; }
.donerow { min-height: 60px; }
.toggle.r3t { margin-top: 8px; }
.prow3 { display: flex; align-items: center; gap: 12px; min-height: 60px; border-bottom: 1px solid var(--divider); padding-right: 12px; }
.prow3 > span:first-child { flex: 1; display: flex; flex-direction: column; }
.prow3 b { font-weight: 600; }
.prow3 small { font-size: 13.5px; color: var(--text2); }
.prow3 .wedge.small { margin-bottom: 4px; }
.pv { font-size: 16px; font-weight: 750; font-variant-numeric: tabular-nums; }
.pv.mon { color: var(--warn); }
.viewer3 { background: #000; color: #f3f6f3; }
.vbig { height: 380px; background: #000; display: grid; place-items: center; }
.vbig img { width: 100%; height: 100%; object-fit: contain; }
.vinfo { padding-top: 12px; }
.vrow { display: flex; align-items: center; justify-content: space-between; min-height: 40px; font-size: 15px; color: #b1c2b7; }
.vrow b { font-size: 20px; font-weight: 800; color: #fff; font-variant-numeric: tabular-nums; }
.vrow b em { font-style: normal; font-size: 14px; font-weight: 600; color: #b1c2b7; margin-left: 4px; }
.vnote { font-size: 15px; margin-top: 4px; }
.vstrip { display: flex; gap: 6px; padding-top: 14px; padding-bottom: 12px; }
.vstrip img { width: 60px; height: 60px; border-radius: 8px; object-fit: cover; opacity: .7; }
.vstrip img.on { opacity: 1; outline: 2px solid #95e6b5; outline-offset: 1px; }
.phone.dark .viewer3 .chipbtn, .viewer3 .chipbtn { background: #18251e; border-color: #35483d; color: #eaf3ed; }
.numtable { margin-top: 12px; border-top: 1px solid var(--divider); }
.numtable div { display: flex; justify-content: space-between; gap: 16px; min-height: 44px; align-items: center; border-bottom: 1px solid var(--divider); font-size: 15px; }
.numtable span { color: var(--text2); flex: none; }
.numtable b { font-weight: 700; text-align: right; }
.sub.flush { padding-left: 0; }
.film { display: flex; gap: 10px; overflow: hidden; padding-top: 4px; }
.fs { display: flex; flex-direction: column; gap: 6px; width: 112px; flex: none; font-size: 13.5px; font-weight: 600; line-height: 1.25; }
.fs i { font-style: normal; color: var(--text2); margin-right: 4px; }
.btn.outline.grow2 { flex: 1; height: 56px; margin: 0; width: auto; }
.dchips { display: flex; gap: 8px; margin-top: 8px; }
.dchips .chip { height: 44px; gap: 6px; font-size: 15px; }
.dchips .chip.on .ic { color: var(--primary); }
.r3gap { margin-top: 12px; }
.sheet .flabel { margin-top: 14px; }
.sheet > .toggle { margin-top: 14px; }
.tablet { position: relative; width: 1180px; height: 820px; border-radius: 28px; overflow: hidden; background: var(--bg); color: var(--text); font-size: 16px; line-height: 1.4;
  box-shadow: 0 0 0 12px #1c1f1d, 0 12px 40px rgb(0 0 0 / .35);
  --primary: #136144; --on-primary: #fff; --primary-soft: #dcefe3; --bg: #f3f6f3; --paper: #fff; --text: #15241e; --text2: #4c5e55;
  --divider: #dbe4dd; --warn: #875100; --warn-soft: #fbecd2; --error: #a32137; --ring: #ffb300; --field: #fff; --fieldline: #b9c7bd; --error-soft: #fbe3e6; --ok-soft: #dcefe3; }
.tl3 { display: flex; height: 100%; }
.tleft { width: 700px; flex: none; background: #000; position: relative; display: flex; flex-direction: column; }
.tcap { flex: 1; display: flex; align-items: center; gap: 12px; padding: 0 16px; color: #d6e2da; font-size: 15px; font-weight: 550; background: #0d1210; }
.tthumbs { margin-left: auto; display: flex; gap: 6px; }
.tthumbs img { width: 56px; height: 44px; object-fit: cover; border-radius: 6px; opacity: .6; }
.tthumbs img.on { opacity: 1; outline: 2px solid #95e6b5; }
.tright { flex: 1; display: flex; flex-direction: column; position: relative; padding-top: 12px; }
.tbody { flex: 1; padding: 8px 24px; }
.tbar { display: flex; gap: 12px; padding: 12px 24px 20px; border-top: 1px solid var(--divider); background: var(--paper); }
.dark .dash, .phone.dark .dash { background: #000; }

.top.run { padding-left: 16px; }
.ttlbtn { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; text-align: left; min-height: 48px; justify-content: center; }
.ttlbtn .t { display: flex; align-items: center; font-size: 18px; font-weight: 650; line-height: 1.2; }
.ttlbtn .s { font-size: 13px; color: var(--text2); }
.skip3 { margin-left: auto; height: 32px; padding: 0 2px 0 12px; font-size: 14px; font-weight: 650; color: var(--primary); }
.joblabel3 { align-items: center; min-height: 32px; }
.nochev { width: 22px; flex: none; }
.ic.flip { transform: rotate(180deg); }
.watch3 { display: flex; align-items: center; gap: 12px; min-height: 64px; margin-top: 12px; border-top: 1px solid var(--divider); padding-top: 10px; }
.watch3 > span:not(.vw):not(.vchip) { flex: 1; display: flex; flex-direction: column; }
.watch3 b { font-weight: 600; font-size: 15.5px; }
.watch3 small { font-size: 13.5px; color: var(--text2); }
.jtiles { grid-template-columns: repeat(5, 1fr); gap: 6px; margin-top: 14px; }
.jtile { font-size: 12.5px; }
.jtile .vw { width: 64px !important; }
.stateline.r { margin: 14px 0 12px; height: 6px; }
.stateline.r i { border-radius: 3px; overflow: hidden; background: rgb(127 127 127 / .3); }
.rstate { color: var(--text) !important; font-weight: 650 !important; }
.dash .dl { color: #e8ede9; }
.sub.tight { padding-top: 12px; }
.toggle.two span, .toggle.four span { height: 44px; font-size: 14.5px; }
.zrow3 .cw { margin: 8px 0 0; }
.shsub { font-size: 14px; color: var(--text2); margin-top: -6px; }
.shcar { font-size: 15px; font-weight: 600; color: var(--text2); margin-left: 6px; }
.mine figure.dated { margin: 0; display: flex; flex-direction: column; gap: 2px; font-size: 12.5px; color: var(--text2); font-weight: 600; }
.mine.big { align-items: flex-start; }
.vchip.ni { background: var(--divider); color: var(--text2); }
.vchip.ni .ic { opacity: .7; }
.counts { flex-wrap: wrap; }
.finding3 .vchip { flex: none; }
.donerow.def > .ic:first-child { color: var(--text2); }
.sub .unit { font-weight: 500; font-size: 13px; margin-left: 4px; }
.prow3 > .vw { border-radius: 8px; }
.prow3 > span:not(.vw):not(.vchip):not(.pv) { flex: 1; display: flex; flex-direction: column; }
.toggle.dk { border-color: #4a5f52; }
.toggle.dk span { color: #b1c2b7; }
.toggle.dk span + span { border-left-color: #4a5f52; }
.toggle.dk span.on { background: #1f3b2c; color: #eaf3ed; }
.vbig { position: relative; height: 330px; }
.vbtns { display: flex; gap: 8px; padding-top: 6px; }
.tright .top.run { padding-right: 16px; }
`;

// ---------------------------------------------------------------- render (kit.render plus a tablet frame and a before/after sheet)
const outDir = join(here, 'renders-r3');
mkdirSync(outDir, { recursive: true });
const css = readFileSync(join(here, 'mockups.css'), 'utf8').replace('__FONT__', font) + extraCss;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${screens.map(([, h]) => h).join('\n')}</body></html>`;
writeFileSync(join(here, '.cache', 'round3.html'), html);
const { chromium } = await import(join(root, 'node_modules/.pnpm/playwright-core@1.58.2/node_modules/playwright-core/index.mjs'));
const browser = await chromium.launch({ executablePath: process.env.GARAGE_CHROMIUM, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 2 });
await page.goto('file://' + join(here, '.cache', 'round3.html'));
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
for (const [id] of screens) await page.locator(`[id="${id}"]`).screenshot({ path: join(outDir, id + '.png') });

// Overview: the phones in a 4-column grid, the tablet across the bottom.
await page.setViewportSize({ width: 390 * 4 + 32 * 5, height: 1000 });
await page.addStyleTag({ content: 'body{display:grid;grid-template-columns:repeat(4,390px);gap:32px;padding:32px;background:#d9dfda} .tablet{grid-column:1 / -1;transform:scale(.9);transform-origin:left top;margin-bottom:-82px}' });
await page.screenshot({ path: join(outDir, '00-overview.png'), fullPage: true, scale: 'css' });

// Before and after: the built app today (evidence/ui-progress/screens) next to the round-3 frame.
const ev = f => 'file://' + join(root, 'evidence/ui-progress/screens', f);
const rr = f => 'file://' + join(outDir, f + '.png');
const pairs = [
  ['Home', 'check-in-crv-home-390-light.png', '01-home-crv'], ['Paused service', 'crv-home-390-light.png', '02-home-paused-dark'],
  ['Plan and prepare', 'slice9b-p-task.png', '03-plan-prepare'], ['Steps sheet', 'run-order-sheet-390-light.png', '04-service-sheet'],
  ['Guided step', 'crv-oil-3-390-light.png', '05-step-drain'], ['Raise', 'run-order-raise-390-light.png', '06-step-raise-dark'],
  ['Quick checks', 'slice6-observation-390-light.png', '07-fluid-levels'], ['Tire and wheel', 'slice6-tire-390-light.png', '08-wheel-corner'],
  ['Review', 'finish-cancel-review-390-light.png', '10-review'], ['Finished', 'finish-cancel-done-390-light.png', '11-visit'],
  ['History', 'slice9-h-visits-light.png', '12-history-parts-dark'], ['Library', 'slice9-l-guide-light.png', '14-library-guide'],
  ['Log work', 'slice9-h-logwork-light.png', '15-log-work'],
];
const ba = `<!doctype html><html><head><meta charset="utf-8"><style>@font-face{font-family:Inter;src:url('${font}')}
body{margin:0;padding:24px;background:#d9dfda;font-family:Inter,sans-serif;display:grid;grid-template-columns:repeat(2,auto);gap:28px 48px}
.p{display:grid;grid-template-columns:300px 300px;gap:10px 12px;align-items:start}.p h2{grid-column:1/-1;margin:0;font-size:22px;color:#15241e}
.p img{width:300px;border-radius:18px;box-shadow:0 2px 10px rgb(0 0 0 / .25);display:block}.p small{display:block;font-size:14px;font-weight:650;color:#4c5e55;margin-bottom:4px}</style></head>
<body>${pairs.map(([t, b, a]) => `<div class="p"><h2>${t}</h2><div><small>Built today</small><img src="${ev(b)}"></div><div><small>Round 3</small><img src="${rr(a)}"></div></div>`).join('')}</body></html>`;
writeFileSync(join(here, '.cache', 'round3-ba.html'), ba);
const p2 = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 });
await p2.goto('file://' + join(here, '.cache', 'round3-ba.html'));
await p2.evaluate(() => document.fonts.ready);
await p2.waitForTimeout(600);
await p2.screenshot({ path: join(outDir, '00-before-after.png'), fullPage: true });
await browser.close();
console.log('rendered', screens.length, 'frames to', outDir);
