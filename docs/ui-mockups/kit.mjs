// Shared building blocks for the mockup frames (build.mjs: round 1, round2.mjs: round 2).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const here = dirname(fileURLToPath(import.meta.url));
export const root = resolve(here, '../..');
export const pub = p => 'file://' + join(root, 'public', p);
export const manualPage = 'file://' + join(here, '.cache/tguide-p49.png');
export const font = 'file://' + join(here, '.cache/InterVariable.ttf');

// ------------------------------------------------------------------ icons (Material, from the installed package)
export function icon(name) {
  const file = join(root, 'node_modules/@mui/icons-material/esm', name + '.js');
  const paths = [...readFileSync(file, 'utf8').matchAll(/d: "([^"]+)"/g)].map(m => m[1]);
  return (size = 24, cls = '') => `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths.map(d => `<path d="${d}"/>`).join('')}</svg>`;
}
export const I = Object.fromEntries(['Close', 'ArrowBack', 'ChevronRight', 'ExpandMore', 'MoreVert', 'Search', 'Check', 'Add', 'PhotoCameraOutlined',
  'FormatListBulleted', 'GarageOutlined', 'History', 'AutoStoriesOutlined', 'EditNoteOutlined', 'WarningAmberRounded', 'SpeedOutlined',
  'BuildOutlined', 'CheckCircle', 'RadioButtonUnchecked', 'TimerOutlined', 'ZoomIn', 'Undo', 'CheckBox', 'CheckBoxOutlineBlank', 'Garage', 'OpenInNew', 'ChevronLeft', 'PlayArrowRounded', 'PauseRounded', 'ClosedCaptionOutlined'].map(n => [n, icon(n)]));

// ------------------------------------------------------------------ building blocks
export const status = () => `<div class="status"><span>9:41</span><span class="sys"><i class="sig"></i><i class="bat"></i></span></div>`;
export const home = () => `<div class="homebar"></div>`;
export const tabbar = active => `<nav class="tabbar">${[['Garage', I.GarageOutlined], ['History', I.History], ['Library', I.AutoStoriesOutlined]]
  .map(([name, ic]) => `<div class="tab ${name === active ? 'on' : ''}"><span class="pill">${ic(24)}</span><span>${name}</span></div>`).join('')}</nav>`;
export const topPrimary = (title, right = '') => `<header class="top primary"><h1>${title}</h1><div class="right">${right}</div></header>`;
export const topTask = ({ lead = 'back', title, sub = '', right = '' }) => `<header class="top task">
  <button class="iconbtn">${lead === 'back' ? I.ArrowBack(24) : I.Close(24)}</button>
  <div class="ttl"><div class="t">${title}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div><div class="right">${right}</div></header>`;
export const actionbar = inner => `<div class="actionbar">${inner}</div>`;
export const primaryBtn = (label, extra = '') => `<button class="btn primary ${extra}">${label}</button>`;
export const seg = (cars, selected) => `<div class="seg">${cars.map(([name, state, tone = '']) =>
  `<div class="segbtn ${name === selected ? 'on' : ''}"><b>${name}</b><span class="${tone}">${state}</span></div>`).join('')}</div>`;
export const chev = () => I.ChevronRight(20, 'muted');
export function photo({ src, ratio, ring, marks = [], count, clip, camera = true, radius = 0, height }) {
  const ringHtml = ring ? `<span class="ring" style="left:${ring[0] * 100}%;top:${ring[1] * 100}%"></span>` : '';
  const markHtml = marks.map(([x, y, n]) => `<span class="mark" style="left:${x * 100}%;top:${y * 100}%"><em>${n}</em></span>`).join('');
  return `<figure class="photo" style="aspect-ratio:${ratio};border-radius:${radius}px;${height ? `height:${height}px;aspect-ratio:auto;` : ''}">
    <img src="${src}">${ringHtml}${markHtml}
    ${clip ? `<button class="clip">${I.PlayArrowRounded(22)}Watch step<small>${clip}</small></button>` : count ? `<span class="count">${count}</span>` : ''}
    ${camera ? `<button class="cam">${I.PhotoCameraOutlined(24)}</button>` : ''}
  </figure>`;
}
export const dots = (n, at) => `<div class="dots">${Array.from({ length: n }, (_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('')}</div>`;
export const check = (label, done = false, detail = true) => `<div class="check ${done ? 'done' : ''}">
  ${done ? I.CheckBox(26, 'box on') : I.CheckBoxOutlineBlank(26, 'box')}<span>${label}</span>${detail ? I.ExpandMore(22, 'muted') : ''}</div>`;
export const caution = text => `<p class="caution">${I.WarningAmberRounded(20)}<span>${text}</span></p>`;
export const reading = (label, value, unit = '', note = '') => `<div class="reading"><div class="rl">${label}</div><div class="rv">${value}<small>${unit}</small></div>${note ? `<div class="rn">${note}</div>` : ''}</div>`;
export const planRow = (title, label = '', on = true) => `<div class="prow">${on ? I.CheckBox(26, 'box on') : I.CheckBoxOutlineBlank(26, 'box')}
  <span class="pt">${title}</span>${label ? `<span class="tag ${label === 'Past due' ? 'warn' : ''}">${label}</span>` : ''}${chev()}</div>`;
export const sheet = (inner, height) => `<div class="scrim"></div><section class="sheet" style="height:${height}px"><div class="grab"></div>${inner}</section>`;

export function frame(id, { dark = false, body }) {
  return `<div class="phone ${dark ? 'dark' : ''}" id="${id}">${status()}${body}${home()}</div>`;
}


// ------------------------------------------------------------------ render
export async function render(screens, { outDir, html: htmlName, extraCss = '' }) {
  mkdirSync(outDir, { recursive: true });
  const css = readFileSync(join(here, 'mockups.css'), 'utf8').replace('__FONT__', font) + extraCss;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${screens.map(([, h]) => h).join('\n')}</body></html>`;
  writeFileSync(join(here, '.cache', htmlName), html);
  const { chromium } = await import(join(root, 'node_modules/.pnpm/playwright-core@1.58.2/node_modules/playwright-core/index.mjs'));
  const browser = await chromium.launch({ executablePath: process.env.GARAGE_CHROMIUM, args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 2 });
  await page.goto('file://' + join(here, '.cache', htmlName));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  for (const [id] of screens) await page.locator(`[id="${id}"]`).screenshot({ path: join(outDir, id + '.png') });
  await page.setViewportSize({ width: 390 * 4 + 32 * 5, height: 1000 });
  await page.addStyleTag({ content: 'body{display:grid;grid-template-columns:repeat(4,390px);gap:32px;padding:32px;background:#d9dfda}' });
  await page.screenshot({ path: join(outDir, '00-overview.png'), fullPage: true, scale: 'css' });
  await browser.close();
  console.log('rendered', screens.length, 'frames to', outDir);
}
