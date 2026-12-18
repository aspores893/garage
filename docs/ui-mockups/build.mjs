// Renders the UI overhaul mockups (docs/UI-OVERHAUL-PLAN.md) to PNG.
//   source ~/.local/share/homebase-garage-tools/env.sh && node docs/ui-mockups/build.mjs
// Output goes to docs/ui-mockups/renders/ (gitignored): the frames embed locally cached reference photos, which are
// never committed. Text comes from the current research content and dev data; numbers marked in README.md are placeholders.
import { join } from 'node:path';
import { here, pub, manualPage, render, I, actionbar, caution, check, chev, dots, frame, photo, planRow, primaryBtn, reading, seg, sheet, tabbar, topPrimary, topTask } from './kit.mjs';

// ------------------------------------------------------------------ screens
const camrySeg = sel => seg([['Camry', sel === 'progress' ? 'In progress' : 'Due'], ['CR-V', 'Needs reading']], 'Camry');
const screens = [];

screens.push(['01-home-camry', frame('01-home-camry', { body: `
  ${topPrimary(`<span class="appicon">${I.Garage(20)}</span>Garage`, `<button class="iconbtn">${I.MoreVert(24)}</button>`)}
  <main class="scroll pad tabbed">
    ${camrySeg()}
    <div class="readline">${I.SpeedOutlined(22, 'muted')}<span><b>80,000 mi</b>, Dec 3</span>${chev()}</div>
    <h2 class="bundle">80,000-mile service</h2>
    <div class="areas">
      <div class="area"><div class="al">Under the hood</div><div class="an">Check fluid levels, replace engine air filter <i>+3</i></div></div>
      <div class="area"><div class="al">Cabin</div><div class="an">Wipers and washers, cabin air filter <i>+3</i></div></div>
      <div class="area"><div class="al">Wheels and brakes</div><div class="an">Rotate tires, inspect pads and discs <i>+2</i></div></div>
      <div class="area"><div class="al">Underbody</div><div class="an">Transaxle leaks, axle CV boots <i>+6</i></div></div>
    </div>
    ${primaryBtn('Plan 80,000-mile service')}
    <button class="btn text">Log work</button>
    <div class="linkrow"><span><b>Coming up</b><small>Oil change at 85,000 mi</small></span>${chev()}</div>
  </main>
  ${tabbar('Garage')}` })]);

screens.push(['02-home-crv-reading', frame('02-home-crv-reading', { body: `
  ${topPrimary(`<span class="appicon">${I.Garage(20)}</span>Garage`, `<button class="iconbtn">${I.MoreVert(24)}</button>`)}
  <main class="scroll pad tabbed">
    ${seg([['Camry', 'Due'], ['CR-V', 'Needs reading']], 'CR-V')}
    <div class="readline">${I.SpeedOutlined(22, 'muted')}<span><b>51,000 mi</b>, Dec 3</span>${chev()}</div>
    ${primaryBtn('Update odometer and Minder')}
    <h2 class="bundle">Due</h2>
    <div class="areas">
      <div class="area"><div class="al">Under the hood</div><div class="an">Engine oil, radiator coolant <i>+2</i></div></div>
      <div class="area"><div class="al">Cabin</div><div class="an">Exterior lights, wipers</div></div>
      <div class="area"><div class="al">Wheels and brakes</div><div class="an">Tire pressure and tread, brake fluid</div></div>
    </div>
    <button class="btn outline">Plan</button>
  </main>
  ${tabbar('Garage')}` })]);

screens.push(['03-home-resume-dark', frame('03-home-resume-dark', { dark: true, body: `
  ${topPrimary(`<span class="appicon">${I.Garage(20)}</span>Garage`, `<button class="iconbtn">${I.MoreVert(24)}</button>`)}
  <main class="scroll pad tabbed">
    ${seg([['Camry', 'In progress', 'accent'], ['CR-V', 'Needs reading']], 'Camry')}
    <div class="readline">${I.SpeedOutlined(22, 'muted')}<span><b>80,000 mi</b>, Dec 3</span>${chev()}</div>
    <section class="resume">
      <div class="rk">Oil change <span>Step 6 of 16</span></div>
      <div class="bar"><i style="width:37.5%"></i></div>
      <div class="rdone">${I.CheckCircle(18)}Find the engine oil drain plug</div>
      <div class="rnext">Next: Drain the oil</div>
      <div class="rtime">Paused 25 min ago</div>
    </section>
    ${primaryBtn('Resume oil change')}
    <button class="btn text">Log work</button>
    <div class="linkrow"><span><b>Also due</b><small>80,000-mile service</small></span>${chev()}</div>
  </main>
  ${tabbar('Garage')}` })]);

screens.push(['04-plan', frame('04-plan', { body: `
  ${topTask({ title: 'Plan', right: `<button class="iconbtn">${I.Search(24)}</button>` })}
  <main class="scroll actioned">
    <div class="chips pad"><span class="chip">Oil change</span><span class="chip">Rotate tires</span><span class="chip">Inspect wheel area</span><span class="chip">Coolant change</span></div>
    <h2 class="bundle pad">80,000-mile service</h2>
    <div class="sub pad">Under the hood</div>
    ${planRow('Check fluid levels')}${planRow('Replace engine air filter')}${planRow('Replace engine coolant')}${planRow('Inspect cooling system condition')}${planRow('Inspect and test the 12 V battery')}
    <div class="sub pad">Wheels and brakes</div>
    ${planRow('Rotate tires')}${planRow('Visually inspect pads and discs')}${planRow('Inspect and measure brakes')}
    <div class="sub pad">Underbody</div>
    ${planRow('Inspect hybrid transaxle for leaks')}${planRow('Inspect axle CV boots')}
  </main>
  ${actionbar(primaryBtn('Prepare 22 tasks'))}` })]);

screens.push(['05-task-sheet', frame('05-task-sheet', { body: `
  ${topTask({ title: 'Plan', right: `<button class="iconbtn">${I.Search(24)}</button>` })}
  <main class="scroll actioned">
    <div class="sub pad">Underbody</div>
    ${planRow('Inspect hybrid transaxle for leaks')}${planRow('Inspect axle CV boots')}${planRow('Inspect ball joints and dust covers')}${planRow('Inspect brake hoses and lines')}
  </main>
  ${actionbar(primaryBtn('Prepare 22 tasks'))}
  ${sheet(`<div class="sh-head"><h3>Inspect axle CV boots</h3><button class="iconbtn">${I.Close(24)}</button></div>
    <div class="sh-status">Due</div>
    <p class="sh-p">Toyota schedule at 75,000 mi or 90 months, whichever comes first.</p>
    <div class="srcrow"><span class="pthumb"><img src="${manualPage}"></span><span><b>Maintenance Guide</b><small>p. 49</small></span>${chev()}</div>
    <div class="toggle"><span class="on">With the guide</span><span>Without the guide</span></div>
    <div class="linkrow"><span><b>How it’s done</b></span>${chev()}</div>
    <div class="linkrow"><span><b>Defer</b></span>${chev()}</div>`, 520)}` })]);

screens.push(['06-prepare', frame('06-prepare', { body: `
  ${topTask({ title: 'Prepare', right: `<button class="iconbtn">${I.MoreVert(24)}</button>` })}
  <main class="scroll actioned">
    <div class="sub pad">Lifting</div>
    <div class="mrow"><span class="mt">Floor jack</span><span class="have on">${I.Check(18)}Have it</span></div>
    <div class="mrow"><span class="mt">Jack stands</span><span class="have on">${I.Check(18)}Have it</span></div>
    <div class="mrow"><span class="mt">Wheel chocks</span><span class="have">Have it</span></div>
    <div class="sub pad">Tools</div>
    <div class="mrow"><span class="mt">Six-point drain plug socket</span><span class="have on">${I.Check(18)}Have it</span></div>
    <div class="mrow"><span class="mt">Torque wrench</span><span class="have on">${I.Check(18)}Have it</span></div>
    <div class="mrow"><span class="mt">Filter wrench</span><span class="have">Have it</span></div>
    <div class="sub pad">Parts and fluids</div>
    <div class="mrow"><span class="mt">SAE 0W-16 engine oil<small>4.8 US qt with filter</small></span><span class="stock ok">Have 5 qt</span></div>
    <div class="mrow"><span class="mt">Oil filter matched to your car</span><span class="stock need">Need 1</span></div>
    <div class="mrow"><span class="mt">New drain plug washer</span><span class="stock need">Need 1</span></div>
  </main>
  ${actionbar(primaryBtn('Start oil change'))}` })]);

const stepTop = (job, n, of) => `${topTask({ lead: 'close', title: job, right: `<span class="ctr">${n} of ${of}</span><button class="iconbtn">${I.FormatListBulleted(24)}</button>` })}
  <div class="progress"><i style="width:${n / of * 100}%"></i></div>`;
const stepBar = next => actionbar(`<button class="btn round">${I.ArrowBack(24)}</button>${primaryBtn(next, 'grow')}`);

screens.push(['07-step-drain', frame('07-step-drain', { body: `
  ${stepTop('Oil change', 6, 16)}
  <main class="scroll actioned focus">
    ${photo({ src: pub('/guide/local-guided/pv1002.webp'), ratio: '1500/1016', ring: [.47, .63], clip: '1:05' })}
    ${dots(5, 0)}
    <div class="pad">
      <h1 class="steptitle">Drain the oil</h1>
      ${caution('Stop if the threads are damaged or it’s the wrong plug.')}
      <div class="checks">${check('Set the drain pan', true)}${check('Take off the filler cap', true)}${check('Break the plug loose')}${check('Last turns by hand')}${check('Let it drain')}</div>
      <p class="tools">${I.BuildOutlined(18)}Drain pan, six-point drain plug socket, gloves</p>
      <div class="stepacts"><button class="btn chipbtn">${I.EditNoteOutlined(20)}Note</button><button class="btn chipbtn">${I.PhotoCameraOutlined(20)}Photos</button><span class="grow"></span><button class="btn text small">Defer task</button></div>
    </div>
  </main>
  ${stepBar('Next: Torque the drain plug')}` })]);

screens.push(['08-step-refill-dark', frame('08-step-refill-dark', { dark: true, body: `
  ${stepTop('Oil change', 11, 16)}
  <main class="scroll actioned focus">
    ${photo({ src: pub('/guide/local-guided/pv1009.webp'), ratio: '1500/1084', ring: [.47, .68] })}
    ${dots(2, 0)}
    <div class="pad">
      <h1 class="steptitle">Refill with 0W-16</h1>
      <div class="readings">${reading('With filter', '4.8', ' US qt', '4.5 L')}${reading('Without filter', '4.4', ' US qt', '4.2 L')}</div>
      <p class="specline">Dry fill: 5.7 US qt, not a refill amount</p>
      <div class="checks">${check('Pour in 0W-16')}${check('Don’t overfill')}${check('Put the filler cap on', false, false)}</div>
    </div>
  </main>
  ${stepBar('Next: Run the leak check')}` })]);

const stepItem = (label, state) => `<div class="sitem ${state}">${state === 'done' ? I.CheckCircle(22) : state === 'now' ? I.RadioButtonUnchecked(22) : I.RadioButtonUnchecked(22)}<span>${label}</span></div>`;
screens.push(['09-step-list', frame('09-step-list', { body: `
  ${stepTop('Oil change', 6, 16)}
  <main class="scroll actioned focus">
    ${photo({ src: pub('/guide/local-guided/pv1002.webp'), ratio: '1500/1016', ring: [.47, .63], count: '1 / 5' })}
    <div class="pad"><h1 class="steptitle">Drain the oil</h1></div>
  </main>
  ${stepBar('Next: Torque the drain plug')}
  ${sheet(`<div class="sh-head"><h3>Oil change</h3><button class="iconbtn">${I.Close(24)}</button></div>
    <div class="slist">
      <div class="sphase">Prepare and get access</div>
      ${stepItem('Get the oil, filter and washer', 'done')}${stepItem('Warm up and switch fully off', 'done')}${stepItem('Raise and support the front', 'done')}${stepItem('Remove the center under cover', 'done')}${stepItem('Find the engine oil drain plug', 'done')}
      <div class="sphase">Drain and replace</div>
      ${stepItem('Drain the oil', 'now')}${stepItem('Torque the drain plug', '')}${stepItem('Remove the oil filter', '')}${stepItem('Check the old gasket came off', '')}${stepItem('Fit the new filter', '')}
      <div class="sphase">Refill and finish</div>
      ${stepItem('Refill with 0W-16', '')}${stepItem('Run the leak check', '')}
    </div>
    <div class="sh-foot"><button class="btn text">Tools and specs</button><button class="btn outline">Review</button></div>`, 700)}` })]);

const corner = (code, name, state, cls = '') => `<div class="corner ${cls}"><b>${name}</b><span>${state}</span></div>`;
const choice = (label, chosen) => `<div class="crow"><div class="cl">${label}</div><div class="toggle three">${['No damage', 'Watch', 'Serious'].map(o => `<span class="${o === chosen ? 'on' : ''}">${o}</span>`).join('')}</div></div>`;
const field = (label, value, last, focused = false) => `<div class="fld"><div class="box ${focused ? 'focus' : ''}"><label>${label}</label><span>${value}</span></div>${last ? `<small>Last ${last}</small>` : ''}</div>`;
screens.push(['10-tire-corner', frame('10-tire-corner', { body: `
  ${topTask({ lead: 'close', title: 'Inspect tires', right: `<span class="ctr">2 of 4</span><button class="iconbtn">${I.FormatListBulleted(24)}</button>` })}
  <div class="progress"><i style="width:50%"></i></div>
  <main class="scroll actioned focus">
    <div class="corners pad">${corner('LF', 'Left front', 'OK', 'ok')}<div class="car"><span>FRONT</span></div>${corner('RF', 'Right front', 'Now', 'now')}${corner('LR', 'Left rear', '—')}${corner('RR', 'Right rear', '—')}</div>
    <div class="pad">
      <div class="cornerhead"><h1 class="steptitle">Right front</h1><button class="iconbtn outlined">${I.PhotoCameraOutlined(24)}</button></div>
      <div class="flabel">Tread depth <span>/32 in</span></div>
      <div class="fields three">${field('Inner', '6', '7')}${field('Center', '7', '7')}${field('Outer', '', '6', true)}</div>
      <p class="hint">Replace at 2/32 in or less.</p>
      <div class="flabel">Pressure <span>psi</span><a>Add placard pressure</a></div>
      <div class="fields two">${field('Cold', '', '34')}${field('After adjusting', '', '')}</div>
      <div class="flabel">Condition</div>
      ${choice('Tread surface', 'No damage')}${choice('Outer sidewall', '')}${choice('Valve stem', '')}
      <div class="linkrow thumb"><img src="${pub('/guide/local-wheel/pr0009.webp')}"><span><b>How to check</b></span>${chev()}</div>
    </div>
  </main>
  ${stepBar('Next: Left rear')}` })]);

screens.push(['11-review', frame('11-review', { body: `
  ${topTask({ title: 'Review', right: `<button class="iconbtn">${I.MoreVert(24)}</button>` })}
  <main class="scroll actioned">
    <div class="corners small pad">${corner('LF', 'Left front', 'OK', 'ok')}<div class="car"><span>FRONT</span></div>${corner('RF', 'Right front', 'Watch', 'warn')}${corner('LR', 'Left rear', 'OK', 'ok')}${corner('RR', 'Right rear', 'Partial')}</div>
    <div class="sub pad">Needs attention</div>
    <div class="finding pad"><img src="${pub('/guide/local-wheel/pr0001.webp')}"><span><b>Right front tire</b><small>Outer tread 3/32 in, inner 6/32 in</small></span></div>
    <div class="collapse pad"><b>Not inspected</b><span>3</span>${I.ExpandMore(22, 'muted')}</div>
    <div class="collapse pad"><b>OK</b><span>11</span>${I.ExpandMore(22, 'muted')}</div>
    <div class="pad formgap">
      <div class="fields two">${field('Date', 'Dec 6', '')}${field('Odometer', '', '80,000 mi, Dec 3', true)}</div>
      <button class="btn text small left">${I.Add(20)}Notes</button>
    </div>
    <div class="collapse pad"><b>Photos</b><span>2</span>${I.ExpandMore(22, 'muted')}</div>
  </main>
  ${actionbar(primaryBtn('Finish'))}` })]);

const visit = (date, title, meta) => `<div class="visit"><span class="vd">${date}</span><span class="vt"><b>${title}</b><small>${meta}</small></span>${chev()}</div>`;
screens.push(['12-history', frame('12-history', { body: `
  ${topPrimary('History', `<span class="carchip">Camry${I.ExpandMore(18)}</span><button class="iconbtn">${I.Search(24)}</button>`)}
  <main class="scroll tabbed">
    <div class="chips pad"><span class="chip on">Visits</span><span class="chip">Findings</span><span class="chip">Tire photos</span><span class="chip">Wheel parts</span><span class="chip">More</span></div>
    <div class="year pad">2026</div>
    ${visit('Dec 3', 'Check driver’s floor mat', 'DIY, 80,000 mi')}
    ${visit('Dec 3', 'Check driver’s floor mat', 'DIY, 80,000 mi')}
    ${visit('Dec 2', 'Replace engine oil and filter', 'DIY, 80,000 mi')}
    <div class="collapse pad top"><b>Trends</b>${I.ExpandMore(22, 'muted')}</div>
  </main>
  <button class="fab">${I.Add(24)}Log work</button>
  ${tabbar('History')}` })]);



// Step clip playing inline: same frame as the photo, checklist stays visible below.
screens.push(['14-step-clip', frame('14-step-clip', { body: `
  ${stepTop('Oil change', 6, 16)}
  <main class="scroll actioned focus">
    <figure class="photo video" style="aspect-ratio:1500/1016">
      <img src="${pub('/guide/local-guided/pv1003.webp')}">
      <p class="cc">There’s a little gasket on there that’s stuck.</p>
      <div class="vctl"><button class="vbtn">${I.PauseRounded(28)}</button>
        <div class="vbar"><i style="width:57%"></i><b style="left:57%"></b></div>
        <span class="vtime">0:37 / 1:05</span><button class="vbtn sm">${I.Close(22)}</button></div>
    </figure>
    ${dots(5, 0)}
    <div class="pad">
      <h1 class="steptitle">Drain the oil</h1>
      ${caution('Stop if the threads are damaged or it’s the wrong plug.')}
      <div class="checks">${check('Set the drain pan', true)}${check('Take off the filler cap', true)}${check('Break the plug loose', true)}${check('Last turns by hand')}${check('Let it drain')}</div>
    </div>
  </main>
  ${stepBar('Next: Torque the drain plug')}` })]);

// Manual page viewer: opens at the cited page, zoomed to the item, with the cited line outlined.
// Page image 990 x 1530 (pdf.js, scale 2.5). Shown so the log box fits the width; "Drive shaft boots" at x 124-280, y 544-569.
{
  const W = 483, k = W / 990, dx = -47, dy = -40;
  const box = { l: 124 * k + dx, t: 544 * k + dy, w: 156 * k, h: 25 * k };
  screens.push(['13-manual-page', frame('13-manual-page', { body: `
  ${topTask({ lead: 'close', title: 'Maintenance Guide', right: `<button class="iconbtn">${I.OpenInNew(22)}</button>` })}
  <main class="scroll viewer">
    <div class="pagewrap"><img class="page" src="${manualPage}" style="width:${W}px;left:${dx}px;top:${dy}px">
      <span class="cite" style="left:${box.l}px;top:${box.t}px;width:${box.w}px;height:${box.h}px"></span></div>
  </main>
  ${actionbar(`<button class="btn round">${I.ChevronLeft(26)}</button><div class="pageno">p. 49</div><button class="btn round">${I.ChevronRight(26)}</button>`)}` })]);
}

await render(screens, { outDir: join(here, 'renders'), html: 'mockups.html' });
