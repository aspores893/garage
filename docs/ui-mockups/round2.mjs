// Round 2 design exploration (docs/ui-mockups/ROUND-2.md). Same visual system as build.mjs.
//   source ~/.local/share/homebase-garage-tools/env.sh && node docs/ui-mockups/round2.mjs
// Output: docs/ui-mockups/renders-r2/ (gitignored, embeds locally cached reference photos).
import { join } from 'node:path';
import { here, pub, render, I, icon, actionbar, caution, chev, dots, frame, photo, primaryBtn, seg, sheet, tabbar, topPrimary, topTask } from './kit.mjs';

const X = Object.fromEntries(['MoreVert', 'FlipOutlined', 'CompareOutlined', 'LayersOutlined', 'FlashOff', 'Cameraswitch', 'GridViewOutlined', 'NotesOutlined',
  'TuneOutlined', 'ArrowUpward', 'ArrowDownward', 'SwapVert', 'UnfoldMore', 'ExpandLess', 'DirectionsCarOutlined', 'PictureAsPdfOutlined', 'EditOutlined'].map(n => [n, icon(n)]));
const screens = [];
const g = p => pub('/guide/local-guided/' + p + '.webp');
const w = p => pub('/guide/local-wheel/' + p + '.webp');
const seg2 = (opts, on, cls = '') => `<div class="toggle ${cls}">${opts.map(o => `<span class="${o === on ? 'on' : ''}">${o}</span>`).join('')}</div>`;
// A crop centered on (cx, cy) of an image with the given aspect, zoomed so the box shows 1/zoom of the image width, with the part spotlit.
const crop = (src, aspect, cx, cy, zoom, size = 84, spot = true, h = size) => {
  const iw = size * zoom, ih = iw / aspect;
  return `<span class="crop" style="width:${size}px;height:${h}px"><img src="${src}" style="width:${iw}px;height:${ih}px;left:${size / 2 - cx * iw}px;top:${h / 2 - cy * ih}px">${spot ? '<i class="spotlit"></i>' : ''}</span>`;
};
// Spotlight holes over a full-width image: everything outside the holes dims; nothing is drawn on the part.
const holes = list => `<span class="dim" style="-webkit-mask-image:${list.map(([x, y, r]) => `radial-gradient(circle at ${x * 100}% ${y * 100}%, transparent ${r}px, #000 ${r + 3}px)`).join(',')}"></span>`;
const fld = (label, value, last, focused = false, unit = '') => `<div class="fld"><div class="box ${focused ? 'focus' : ''}"><label>${label}</label><span>${value}${value && unit ? `<em>${unit}</em>` : ''}</span></div>${last ? `<small>${last}</small>` : ''}</div>`;

// ---------------------------------------------------------------- 01 Odometer and Minder sheet (CR-V)
// The Minder is read off the dash as a letter plus sub-codes. Tapping chips is faster than typing "B12", and each chip says what it means.
const code = (k, label, on) => `<div class="mcode ${on ? 'on' : ''}"><b>${k}</b><span>${label}</span></div>`;
screens.push(['01-reading-sheet', frame('01-reading-sheet', { body: `
  ${topPrimary(`<span class="appicon">${I.Garage(20)}</span>Garage`, `<button class="iconbtn">${I.MoreVert(24)}</button>`)}
  <main class="scroll pad tabbed">${seg([['Camry', 'In progress', 'accent'], ['CR-V', 'Needs reading']], 'CR-V')}</main>
  ${tabbar('Garage')}
  ${sheet(`<div class="sh-head"><h3>Odometer and Minder</h3><button class="iconbtn">${I.Close(24)}</button></div>
    <div class="fields two r2gap">${fld('Odometer', '53,412', 'Last 51,000 mi, Dec 3')}${fld('Oil life', '15', '', false, '%')}</div>
    <div class="flabel">Minder code <span>beside the wrench</span><b class="mcodeval">B1</b></div>
    <div class="mletters">${code('A', 'Oil', false)}${code('B', 'Oil, filter and inspections', true)}</div>
    <div class="mgrid">${code('1', 'Rotate tires', true)}${code('2', 'Air filters, belt', false)}${code('3', 'CVT fluid', false)}${code('4', 'Plugs, valves', false)}${code('5', 'Coolant', false)}${code('6', 'Rear diff fluid', false)}${code('7', 'Brake fluid', false)}</div>
    <div class="stepacts"><button class="btn chipbtn">${I.PhotoCameraOutlined(20)}Photo of the display</button></div>
    <div class="sh-foot"><button class="btn primary">Save</button></div>`, 690)}` })]);

// ---------------------------------------------------------------- 02 Run order: the steps sheet for a whole service
// The car's state belongs to each step, not each task: rotation starts on the ground, swaps raised and torques lowered.
// The run is ordered so the car goes up once and comes down once. Tap a job to jump to it or defer it.
const rjob = (title, steps, state = '') => `<div class="rjob ${state}">${state === 'done' ? I.CheckCircle(22) : I.RadioButtonUnchecked(22)}<span><b>${title}</b>${steps ? `<small>${steps}</small>` : ''}</span></div>`;
screens.push(['02-run-order', frame('02-run-order', { body: `
  ${topTask({ lead: 'close', title: '80,000-mile service', sub: 'Raised', right: `<button class="iconbtn">${I.FormatListBulleted(24)}</button>` })}
  <div class="progress"><i style="width:38%"></i></div>
  <main class="scroll actioned focus"></main>
  ${sheet(`<div class="sh-head"><h3>80,000-mile service</h3><button class="iconbtn">${I.Close(24)}</button></div>
    <div class="slist">
      <div class="sphase">On the ground</div>
      ${rjob('Check wipers and washers', '', 'done')}${rjob('Replace cabin air filter', '', 'done')}${rjob('Clean hybrid battery intake filter', '', 'done')}${rjob('Check fluid levels', 'Engine cold', 'done')}${rjob('Rotate tires', 'Loosen the nuts', 'done')}
      <div class="sphase">Raised</div>
      ${rjob('Rotate tires', 'Step 3 of 6', 'now')}${rjob('Visually inspect pads and discs', '')}${rjob('Inspect brake hoses and lines', '')}${rjob('Inspect axle CV boots', '')}
      <div class="smore2">Transaxle, exhaust, fuel lines <i>+4</i></div>
      <div class="sphase">Lowered</div>
      ${rjob('Rotate tires', 'Torque and pressures')}${rjob('Check fluid levels', 'Engine oil, warm')}${rjob('Reset the maintenance reminder', '')}
    </div>
    <div class="sh-foot"><button class="btn text">Tools and specs</button><button class="btn outline">Review</button></div>`, 760)}` })]);

// ---------------------------------------------------------------- 03 A service run, at the raise
// The header names the service, the strip shows the state of the car, the small label names the job. Progress is per job.
screens.push(['03-run-raise', frame('03-run-raise', { body: `
  ${topTask({ lead: 'close', title: '80,000-mile service', sub: 'Raised', right: `<button class="iconbtn">${I.FormatListBulleted(24)}</button>` })}
  <div class="progress"><i style="width:34%"></i></div>
  <main class="scroll actioned focus">
    <figure class="photo" style="aspect-ratio:688/560"><img src="${g('pr0069')}">${holes([[0.22, 0.265, 22], [0.753, 0.243, 22], [0.385, 0.127, 16], [0.385, 0.404, 16], [0.621, 0.127, 16], [0.621, 0.404, 16]])}
      <span class="count">1 / 3</span><button class="cam">${I.PhotoCameraOutlined(24)}</button></figure>
    ${dots(3, 0)}
    <div class="pad">
      <div class="joblabel">Rotate tires <span>3 of 6</span></div>
      <h1 class="steptitle">Raise onto four stands</h1>
      <div class="checks">
        <div class="check done">${I.CheckBox(26, 'box on')}<span>Chock the end that stays down</span>${I.ExpandMore(22, 'muted')}</div>
        <div class="check">${I.CheckBoxOutlineBlank(26, 'box')}<span>Jack at the central points</span>${I.ExpandMore(22, 'muted')}</div>
        <div class="check">${I.CheckBoxOutlineBlank(26, 'box')}<span>Set four stands</span>${I.ExpandMore(22, 'muted')}</div>
        <div class="check">${I.CheckBoxOutlineBlank(26, 'box')}<span>Lower onto the stands</span>${I.ExpandMore(22, 'muted')}</div>
      </div>
    </div>
  </main>
  ${actionbar(`<button class="btn round">${I.ArrowBack(24)}</button>${primaryBtn('Next: Remove the wheels', 'grow')}`)}` })]);

// ---------------------------------------------------------------- 04 One screen for a zone of quick checks (dark)
// Each look gets its own image: Toyota's figure for each coolant reservoir, the owner's engine bay for the brake fluid.
// Results use the guided-step vocabulary (OK / Watch / Repair). Unanswered rows are recorded as not inspected.
const zrow = (thumb, title, normal, state) => `<div class="zrow">${thumb}
  <span class="zt"><span class="zh"><b>${title}</b>${chev()}</span><small>${normal}</small>${seg2(['OK', 'Watch', 'Repair'], state, 'zseg')}</span></div>`;
screens.push(['04-zone-checks-dark', frame('04-zone-checks-dark', { dark: true, body: `
  ${topTask({ lead: 'close', title: '80,000-mile service', sub: 'On the ground', right: `<button class="iconbtn">${I.FormatListBulleted(24)}</button>` })}
  <div class="progress"><i style="width:14%"></i></div>
  <main class="scroll actioned focus pad">
    <div class="joblabel">Check fluid levels <span>1 of 2</span></div>
    <h1 class="steptitle">Read the reservoirs</h1>
    ${caution('Never open a coolant cap while it’s hot.')}
    ${zrow(crop(g('pr0262'), 960 / 1484, 0.72, 0.243, 2.5, 104, false, 72), 'Engine coolant', 'Between F and L', 'OK')}
    ${zrow(crop(g('pr0262'), 960 / 1484, 0.72, 0.521, 2.5, 104, false, 72), 'Inverter coolant', 'Between FULL and LOW', 'OK')}
    ${zrow(crop(g('pv1308'), 1500 / 1125, 0.735, 0.37, 3.2, 104, true, 72), 'Brake fluid', 'Between MIN and MAX, cap closed', '')}
  </main>
  ${actionbar(`<button class="btn round">${I.ArrowBack(24)}</button>${primaryBtn('Next: Washer fluid', 'grow')}`)}` })]);

// ---------------------------------------------------------------- 05 Review that names what is left, and still finishes
// Finish is always the filled button. Unvisited corners are saved as not inspected and stay due.
screens.push(['05-review-open', frame('05-review-open', { body: `
  ${topTask({ title: 'Review', right: `<button class="iconbtn">${I.MoreVert(24)}</button>` })}
  <main class="scroll actioned">
    <div class="leftrow pad"><span><b>Inspect tires</b><small>Left front, left rear, right rear</small></span><button class="btn outline small">Continue</button></div>
    <div class="collapse pad"><b>Done</b><span>7</span>${I.ExpandMore(22, 'muted')}</div>
    <div class="readline pad"><span><b>51,800 mi</b>, Dec 4</span>${X.EditOutlined(20, 'muted')}</div>
    <div class="pad"><button class="btn text small left">${I.Add(20)}Notes</button></div>
    <div class="photostrip pad"><div class="flabel">Photos <span>3</span></div>
      <div class="pgrid"><img src="${w('pr0005')}"><img src="${w('pr0009')}"><img src="${g('pr0265')}"><span class="addph">${I.PhotoCameraOutlined(24)}</span></div></div>
  </main>
  ${actionbar(primaryBtn('Finish'))}` })]);

// ---------------------------------------------------------------- 06 A finished visit: what was done, what to watch, the photos
screens.push(['06-visit', frame('06-visit', { body: `
  ${topTask({ title: 'Tires and wheels', sub: 'Dec 6, 80,020 mi, DIY', right: `<button class="iconbtn">${I.MoreVert(24)}</button>` })}
  <main class="scroll">
    <div class="sub pad">Needs attention</div>
    <div class="finding pad"><img src="${w('pr0005')}"><span><b>Right front tire</b><small>Outer tread 3/32 in, inner 6/32 in</small></span>${chev()}</div>
    <div class="sub pad">Done</div>
    <div class="donerow pad">${I.CheckCircle(22)}<span><b>Inspect tires and wheels</b><small>4 corners, lowest tread 3/32 in</small></span>${chev()}</div>
    <div class="donerow pad">${I.CheckCircle(22)}<span><b>Rotate tires</b><small>Front to rear, same side</small></span>${chev()}</div>
    <div class="donerow pad">${I.CheckCircle(22)}<span><b>Set cold pressures</b><small>35 psi all four</small></span>${chev()}</div>
    <div class="photostrip pad"><div class="flabel">Photos <span>5</span></div>
      <div class="pgrid"><img src="${w('pr0005')}"><img src="${w('pr0009')}"><img src="${w('pr0001')}"><img src="${w('pr0006')}"></div></div>
    <div class="notes pad">${X.NotesOutlined(20, 'muted')}<span>Outer edge of the right front is feathered. Check alignment at the next rotation.</span></div>
  </main>` })]);

// ---------------------------------------------------------------- 07 One tire over time (research: tap-to-toggle compare, ProgressCam / ReShoot)
// Photos follow the tire, not the corner: after a same-side rotation the June right-rear tire is the December right front.
// Two buttons swap the photo in place (one thumb, no dragging); the caption gives the gap.
screens.push(['07-tire-history', frame('07-tire-history', { dark: true, body: `
  ${topTask({ lead: 'close', title: 'Right front tire', sub: 'Right rear until Dec 6' })}
  <main class="scroll">
    <div class="cmp"><img src="${w('pr0005')}"><span class="cmpl l">Dec 6, right front</span></div>
    <div class="pad">${seg2(['Jun 14', 'Dec 6'], 'Dec 6', 'cmpseg')}</div>
    <div class="cmprow pad"><div><small>Jun 14</small><b>6<em>/32</em></b></div><span class="gap">6 months, 5,920 mi</span><div class="warnv"><small>Dec 6</small><b>3<em>/32</em></b></div></div>
    <div class="sub pad">This tire</div>
    <div class="timeline pad">
      <div class="tl on"><img src="${w('pr0005')}"><small>Dec 6</small></div><div class="tl on"><img src="${w('pr0001')}"><small>Jun 14</small></div>
      <div class="tl"><img src="${w('pr0009')}"><small>Dec 2025</small></div>
    </div>
  </main>` })]);

// ---------------------------------------------------------------- 09 Library: one grouping, real photos only
const lrow = (thumb, title, tag = '') => `<div class="lrow">${thumb}<span class="lt">${title}</span>${tag ? `<span class="tag warn">${tag}</span>` : ''}${chev()}</div>`;
const lph = (src, aspect, cx = .5, cy = .5, zoom = 1.4) => crop(src, aspect, cx, cy, zoom, 56, false);
screens.push(['09-library', frame('09-library', { body: `
  ${topPrimary('Library', `<span class="carchip">Camry${I.ExpandMore(18)}</span><button class="iconbtn">${I.Search(24)}</button>`)}
  <main class="scroll tabbed">
    <div class="sub pad">Cabin</div>
    ${lrow(lph(g('pr0050'), 800 / 600), 'Replace cabin air filter', 'Due')}${lrow(lph(g('pv0202'), 960 / 1484, .72, .44, 2.6), 'Check wipers and washers', 'Due')}
    <div class="sub pad">Under the hood</div>
    ${lrow(lph(g('pv1308'), 1500 / 1125, .5, .5, 1.2), 'Check fluid levels', 'Due')}${lrow(lph(g('pv1009'), 1500 / 1084), 'Change oil and filter')}${lrow(lph(g('pr0404'), 640 / 480), 'Replace engine air filter')}
    <div class="sub pad">Wheels and brakes</div>
    ${lrow(lph(w('pr0005'), 594 / 396), 'Inspect tires and wheels')}${lrow(lph(w('pr0012'), 1), 'Rotate tires', 'Due')}
  </main>
  ${tabbar('Library')}` })]);

// ---------------------------------------------------------------- 10 Log work in three taps
// Checklist rows, not chips: a big service has 22 due items. The first five show; the rest are one tap away.
const lrowc = (label, on) => `<div class="lcheck">${on ? I.CheckBox(26, 'box on') : I.CheckBoxOutlineBlank(26, 'box')}<span>${label}</span></div>`;
screens.push(['10-quick-log', frame('10-quick-log', { body: `
  ${topPrimary(`<span class="appicon">${I.Garage(20)}</span>Garage`, `<button class="iconbtn">${I.MoreVert(24)}</button>`)}
  <main class="scroll pad tabbed">${seg([['Camry', 'Due'], ['CR-V', 'Needs reading']], 'Camry')}</main>
  ${tabbar('Garage')}
  ${sheet(`<div class="sh-head"><h3>Log work</h3><button class="iconbtn">${I.Close(24)}</button></div>
    ${lrowc('Rotate tires', true)}${lrowc('Replace cabin air filter', true)}${lrowc('Check wipers and washers', false)}${lrowc('Check fluid levels', false)}
    <div class="lcheck more">${I.Search(22)}<span>Other work</span><i>+18 due</i></div>
    <div class="fields two r2gap">${fld('Date', 'Today', '')}${fld('Odometer', '', 'Last 80,020 mi, Dec 6', true)}</div>
    ${seg2(['Me', 'Shop'], 'Me')}
    <div class="stepacts"><button class="btn chipbtn">${I.PhotoCameraOutlined(20)}Photo</button><button class="btn chipbtn">${I.EditNoteOutlined(20)}Note</button></div>
    <div class="sh-foot"><button class="btn primary">Save 2 tasks</button></div>`, 720)}` })]);

// ---------------------------------------------------------------- 11 A wait becomes a timer that follows you (research: Paprika, Crouton; quick-lube shops work during the drain)
// Toyota: switch fully off and wait more than 5 minutes before reading the dipstick. The pill stays in the top bar on every screen.
screens.push(['11-timer-wait', frame('11-timer-wait', { body: `
  ${topTask({ lead: 'close', title: 'Oil change', right: `<span class="tpill">${I.TimerOutlined(18)}3:48</span><button class="iconbtn">${I.FormatListBulleted(24)}</button>` })}
  <div class="progress"><i style="width:92%"></i></div>
  <main class="scroll actioned focus">
    ${photo({ src: g('pv1308'), ratio: '1500/1125', count: '1 / 2' })}
    <div class="pad">
      <div class="joblabel">Oil change <span>6 of 6</span></div>
      <h1 class="steptitle">Close up and check the level</h1>
      <div class="checks">
        <div class="check done">${I.CheckBox(26, 'box on')}<span>Refit the under cover, tools out</span>${I.ExpandMore(22, 'muted')}</div>
        <div class="check done">${I.CheckBox(26, 'box on')}<span>Lower the car</span>${I.ExpandMore(22, 'muted')}</div>
        <div class="check wait">${I.TimerOutlined(26)}<span>Read the dipstick<small>Wait more than 5 min, switched off</small></span><b>3:48</b></div>
      </div>
      <div class="sub">While you wait</div>
      <div class="wrow"><span>Check wipers and washers</span>${chev()}</div>
      <div class="wrow"><span>Check exterior lights</span>${chev()}</div>
    </div>
  </main>
  ${actionbar(`<button class="btn round">${I.ArrowBack(24)}</button>${primaryBtn('Review', 'grow')}`)}` })]);

// ---------------------------------------------------------------- 12 Home: what needs attention, then the one action (research: Apple Home status strip)
// Up to two cards: an open finding and the last reading. With nothing to watch, only the reading shows.
screens.push(['12-home-attention', frame('12-home-attention', { body: `
  ${topPrimary(`<span class="appicon">${I.Garage(20)}</span>Garage`, `<button class="iconbtn">${I.MoreVert(24)}</button>`)}
  <main class="scroll pad tabbed">
    ${seg([['Camry', 'Due'], ['CR-V', 'Needs reading']], 'Camry')}
    <div class="attn">
      <div class="acard warn">${crop(w('pr0005'), 594 / 396, 0.5, 0.5, 1.2, 44, false)}<span><b>Right front tire</b><small>Watch, 3/32 in</small></span></div>
      <div class="acard">${I.SpeedOutlined(24, 'muted')}<span><b>80,020 mi</b><small>Dec 6</small></span></div>
    </div>
    <h2 class="bundle">80,000-mile service</h2>
    <div class="areas">
      <div class="area"><div class="al">Under the hood</div><div class="an">Check fluid levels, replace engine coolant <i>+2</i></div></div>
      <div class="area"><div class="al">Cabin</div><div class="an">Wipers and washers, cabin air filter <i>+3</i></div></div>
      <div class="area"><div class="al">Wheels and brakes</div><div class="an">Rotate tires, inspect pads and discs <i>+2</i></div></div>
      <div class="area"><div class="al">Underbody</div><div class="an">Transaxle leaks, axle CV boots <i>+6</i></div></div>
    </div>
    ${primaryBtn('Plan 80,000-mile service')}
    <button class="btn text">Log work</button>
  </main>
  ${tabbar('Garage')}` })]);

const extraCss = `
.r2gap { margin-top: 10px; }
.r2top { margin-top: 8px; }
.fld .box span em { font-style: normal; font-size: 16px; font-weight: 650; color: var(--text2); margin-left: 2px; }
.mletters { display: grid; grid-template-columns: 1fr 2.2fr; gap: 8px; margin-top: 8px; }
.mgrid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 8px; }
.mcode { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 6px 12px; border-radius: 12px; border: 1px solid var(--fieldline); background: var(--field); }
.mcode b { font-size: 20px; font-weight: 800; width: 16px; text-align: center; color: var(--text2); }
.mcode span { font-size: 14px; line-height: 1.25; }
.mcode.on { background: var(--primary-soft); border: 2px solid var(--primary); padding: 5px 11px; }
.mcode.on b { color: var(--primary); }
.mresult { display: flex; align-items: baseline; gap: 10px; margin-top: 14px; font-size: 15px; color: var(--text2); }
.mresult b { font-size: 22px; font-weight: 800; color: var(--text); }
.planmeta { font-size: 15px; color: var(--text2); }
.states { margin-top: 12px; border-top: 1px solid var(--divider); }
.shead { display: flex; align-items: center; gap: 12px; min-height: 68px; padding: 0 12px 0 16px; border-bottom: 1px solid var(--divider); }
.shead .snum { width: 28px; height: 28px; border-radius: 14px; display: grid; place-items: center; font-size: 14px; font-weight: 750; background: var(--divider); }
.shead.open .snum { background: var(--primary); color: var(--on-primary); }
.shead .st { flex: 1; display: flex; flex-direction: column; }
.shead .st b { font-size: 17px; font-weight: 700; }
.shead .st small { font-size: 14px; color: var(--text2); }
.shead .scount { font-size: 15px; color: var(--text2); font-variant-numeric: tabular-nums; }
.sbody .prow { padding-left: 56px; }
.smore { padding-left: 96px; min-height: 48px; display: flex; align-items: center; font-size: 15px; color: var(--text2); border-bottom: 1px solid var(--divider); }
.smore i { font-style: normal; margin-left: 6px; }
.transition { display: flex; align-items: center; gap: 8px; height: 40px; font-size: 14px; font-weight: 650; color: var(--text2); padding-left: 56px; border-bottom: 1px solid var(--divider); }
.phases { display: flex; gap: 6px; padding-top: 2px; padding-bottom: 8px; flex: none; }
.phases span { flex: 1; height: 30px; border-radius: 8px; display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 13px; font-weight: 650; color: var(--text2); background: var(--divider); }
.phases span.done { background: var(--primary-soft); color: var(--primary); }
.phases span.now { background: var(--primary); color: var(--on-primary); }
.joblabel { font-size: 14px; font-weight: 700; color: var(--primary); margin-top: 14px; display: flex; gap: 8px; }
.joblabel span { color: var(--text2); font-weight: 600; font-variant-numeric: tabular-nums; }
.joblabel + .steptitle { margin-top: 2px; }
.spot { position: absolute; width: 64px; height: 64px; margin: -32px 0 0 -32px; border-radius: 50%; box-shadow: 0 0 0 999px rgb(0 0 0 / .45); }
.spot + .spot { box-shadow: none; }
.alsohere { margin-top: 14px; padding: 12px 0; border-top: 1px solid var(--divider); display: flex; flex-direction: column; }
.alsohere b { font-size: 14px; font-weight: 650; color: var(--text2); }
.alsohere span { font-size: 15px; }
.zrow { display: flex; gap: 14px; padding: 12px 0; border-bottom: 1px solid var(--divider); }
.crop { position: relative; display: block; overflow: hidden; border-radius: 12px; flex: none; background: #000; }
.crop img { position: absolute; max-width: none; }
.spotlit { position: absolute; inset: 0; background: radial-gradient(circle at 50% 50%, transparent 20px, rgb(0 0 0 / .68) 23px); }
.dim { position: absolute; inset: 0; background: rgb(0 0 0 / .58); -webkit-mask-composite: source-in; mask-composite: intersect; }
.zthumb { position: relative; width: 84px; height: 84px; border-radius: 12px; overflow: hidden; flex: none; background: #000; }
.zthumb img { width: 100%; height: 100%; object-fit: cover; transform: scale(2.4); }
.zthumb i { position: absolute; inset: 0; box-shadow: inset 0 0 0 18px rgb(0 0 0 / .5); border-radius: 12px; }
.zt { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.zt b { font-size: 16px; font-weight: 650; }
.zt small { font-size: 14px; color: var(--text2); }
.toggle.zseg { margin-top: 8px; border-radius: 10px; }
.toggle.zseg span { height: 44px; font-size: 14px; }
.leftrow { display: flex; align-items: center; gap: 12px; min-height: 72px; border-bottom: 1px solid var(--divider); background: var(--warn-soft); margin-top: 12px; }
.leftrow span { flex: 1; display: flex; flex-direction: column; }
.leftrow b { font-weight: 650; }
.leftrow small { font-size: 14px; color: var(--warn); font-weight: 550; }
.btn.outline.small { width: auto; padding: 0 16px; margin: 0; height: 44px; }
.btn.outline.grow2 { flex: 1; height: 56px; margin: 0; }
.photostrip { margin-top: 4px; }
.pgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 8px; }
.pgrid img, .addph { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 10px; }
.addph { display: grid; place-items: center; border: 1.5px dashed var(--fieldline); color: var(--text2); }
.hero { position: relative; height: 260px; background: #000; }
.hero img { width: 100%; height: 100%; object-fit: cover; }
.htag { position: absolute; left: 12px; top: 12px; padding: 4px 10px; border-radius: 10px; background: rgb(0 0 0 / .62); color: #ffd086; font-size: 13px; font-weight: 650; }
.thumbs { display: flex; gap: 6px; padding-top: 8px; }
.thumbs img { width: 56px; height: 56px; object-fit: cover; border-radius: 8px; opacity: .75; }
.thumbs img.on { opacity: 1; outline: 2px solid var(--primary); outline-offset: 1px; }
.sub .unit { font-weight: 500; }
.finding span { flex: 1; }
.treadmap { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding-top: 4px; }
.treadmap div { display: flex; flex-direction: column; padding: 8px 10px; border-radius: 12px; background: var(--paper); border: 1px solid var(--divider); }
.treadmap b { font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; }
.treadmap small { font-size: 12.5px; color: var(--text2); }
.treadmap .warn { background: var(--warn-soft); border-color: transparent; }
.treadmap .warn b { color: var(--warn); }
.notes { display: flex; gap: 10px; padding-top: 16px; font-size: 15px; }
.cmp { position: relative; height: 380px; background: #000; overflow: hidden; }
.cmp > img, .cmpb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.cmpb { position: absolute; inset: 0; }
.cmpline { position: absolute; top: 0; bottom: 0; width: 3px; margin-left: -1.5px; background: #fff; }
.cmpline i { position: absolute; top: 50%; left: 50%; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 22px; background: #fff; color: #111; display: grid; place-items: center; transform: rotate(90deg); }
.cmpl { position: absolute; top: 12px; padding: 4px 10px; border-radius: 10px; background: rgb(0 0 0 / .62); color: #fff; font-size: 13px; font-weight: 650; }
.cmpl.l { left: 12px; } .cmpl.r { right: 12px; }
.cmprow { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 14px; }
.cmprow div { display: flex; flex-direction: column; }
.cmprow small { font-size: 13px; color: var(--text2); }
.cmprow b { font-size: 32px; font-weight: 800; font-variant-numeric: tabular-nums; }
.cmprow b em { font-style: normal; font-size: 16px; font-weight: 650; color: var(--text2); }
.cmprow .warnv b { color: var(--warn); }
.cmprow .warnv { align-items: flex-end; }
.timeline { display: flex; gap: 10px; padding-top: 6px; }
.tl { display: flex; flex-direction: column; gap: 4px; align-items: center; font-size: 12.5px; color: var(--text2); }
.tl img { width: 78px; height: 78px; border-radius: 10px; object-fit: cover; }
.tl.on img { outline: 2px solid var(--primary); outline-offset: 1px; }
.tl.on small { color: var(--text); font-weight: 650; }
.camera { position: relative; flex: 1; background: #000; overflow: hidden; margin-top: -47px; }
.camera img.live, .camera img.ghost { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.camera img.ghost { opacity: .38; transform: translate(14px, -10px) rotate(1.5deg) scale(1.04); mix-blend-mode: screen; }
.camtop { position: absolute; top: 52px; left: 8px; right: 8px; display: flex; justify-content: space-between; align-items: center; color: #fff; }
.camchip { display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px 0 10px; border-radius: 18px; background: rgb(0 0 0 / .62); font-size: 14px; font-weight: 650; }
.camwhere { position: absolute; left: 0; right: 0; bottom: 176px; text-align: center; color: #fff; font-size: 15px; font-weight: 600; text-shadow: 0 1px 3px #000; }
.cambar { position: absolute; left: 0; right: 0; bottom: 0; height: 160px; padding: 0 32px 40px; display: flex; align-items: center; justify-content: space-between; background: rgb(0 0 0 / .55); }
.shutter { width: 78px; height: 78px; border-radius: 39px; border: 4px solid #fff; display: grid; place-items: center; }
.shutter i { width: 62px; height: 62px; border-radius: 31px; background: #fff; }
.lastthumb { width: 52px; height: 52px; border-radius: 10px; overflow: hidden; border: 2px solid #fff; }
.lastthumb img { width: 100%; height: 100%; object-fit: cover; }
.lastthumb.empty { border: 0; }
.search { margin-top: 4px; }
.search span { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 14px; border-radius: 24px; background: var(--paper); border: 1px solid var(--divider); color: var(--text2); font-size: 16px; }
.lrow { display: flex; align-items: center; gap: 14px; min-height: 72px; padding: 0 12px 0 16px; border-bottom: 1px solid var(--divider); }
.lthumb { width: 56px; height: 56px; border-radius: 10px; overflow: hidden; flex: none; background: #000; }
.lthumb img { width: 100%; height: 100%; object-fit: cover; }
.lt { flex: 1; font-size: 16px; font-weight: 600; }
.wrapchips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.wrapchips .chip { gap: 6px; }
.wrapchips .chip.on .ic { color: var(--primary); }
.ghostchip { color: var(--text2); border-style: dashed; }
.sheet > * { flex: none; }
.sheet > .toggle { margin-top: 16px; }
.mcodeval { margin-left: auto; font-size: 20px; font-weight: 800; color: var(--primary); }
.rjob { display: flex; align-items: center; gap: 14px; min-height: 48px; color: var(--text2); }
.rjob span { display: flex; flex-direction: column; }
.rjob b { font-weight: 550; font-size: 16px; }
.rjob small { font-size: 13px; }
.rjob.done .ic { color: var(--primary); }
.rjob.now { color: var(--text); background: var(--primary-soft); margin: 0 -20px; padding: 0 20px; }
.rjob.now b { font-weight: 700; }
.rjob.now .ic { color: var(--primary); }
.smore2 { min-height: 40px; display: flex; align-items: center; padding-left: 36px; font-size: 15px; color: var(--text2); }
.smore2 i { font-style: normal; margin-left: 6px; }
.zh { display: flex; align-items: center; justify-content: space-between; }
.donerow { display: flex; align-items: center; gap: 14px; min-height: 64px; border-bottom: 1px solid var(--divider); }
.donerow > .ic:first-child { color: var(--primary); }
.donerow span { flex: 1; display: flex; flex-direction: column; }
.donerow b { font-weight: 600; }
.donerow small { font-size: 14px; color: var(--text2); }
.toggle.cmpseg { margin-top: 12px; }
.gap { font-size: 13px; color: var(--text2); font-weight: 600; }
.lcheck { display: flex; align-items: center; gap: 14px; min-height: 50px; border-bottom: 1px solid var(--divider); font-size: 16px; }
.lcheck span { flex: 1; }
.lcheck.more { color: var(--primary); font-weight: 650; }
.lcheck.more i { font-style: normal; font-weight: 550; font-size: 14px; color: var(--text2); }
.tpill { display: flex; align-items: center; gap: 4px; height: 34px; padding: 0 12px 0 8px; border-radius: 17px; background: var(--primary); color: var(--on-primary); font-weight: 750; font-size: 15px; font-variant-numeric: tabular-nums; }
.check.wait { color: var(--primary); }
.check.wait span { display: flex; flex-direction: column; color: var(--text); font-weight: 650; }
.check.wait small { font-size: 14px; font-weight: 500; color: var(--text2); }
.check.wait b { font-size: 20px; font-weight: 800; font-variant-numeric: tabular-nums; }
.wrow { display: flex; align-items: center; gap: 14px; min-height: 60px; border-bottom: 1px solid var(--divider); }
.wrow span:not(.crop) { flex: 1; font-weight: 600; }
.wrow .crop { border-radius: 8px; }
.attn { display: grid; grid-template-columns: 1.4fr 1fr; gap: 8px; margin-top: 12px; }
.acard { display: flex; align-items: center; gap: 10px; min-height: 64px; padding: 8px 12px 8px 10px; border-radius: 14px; background: var(--paper); border: 1px solid var(--divider); }
.acard .crop { border-radius: 8px; }
.acard span:not(.crop) { display: flex; flex-direction: column; }
.acard b { font-size: 15px; font-weight: 650; }
.acard small { font-size: 13px; color: var(--text2); }
.acard.warn { background: var(--warn-soft); border-color: transparent; }
.acard.warn small { color: var(--warn); font-weight: 650; }
`;

await render(screens, { outDir: join(here, 'renders-r2'), html: 'round2.html', extraCss });
