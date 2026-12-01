/* This walkthrough writes synthetic sessions, findings, purchases and photos.
 * Run it against an empty disposable instance. See docs/CONTENT-DESIGN.md. */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const phase = process.argv[2] ?? 'after';
if (!['before', 'after'].includes(phase))
  throw Error('Choose before or after.');
if (!process.env.GARAGE_TEST_URL)
  throw Error('Set GARAGE_TEST_URL to the disposable instance.');
const dir = path.resolve(
  process.env.GARAGE_REVIEW_DIR ?? 'evidence/content-review',
  phase,
);
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.GARAGE_CHROMIUM,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    baseURL: process.env.GARAGE_TEST_URL,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(6500);
  const button = (name) =>
    page.getByRole('button', { name, exact: typeof name === 'string' });
  const menu = async (name) => {
    await button('More options').click();
    await page.getByRole('menuitem', { name, exact: true }).click();
  };
  const gotoGarage = async () => {
    await page.goto('/');
    await page.getByRole('heading', { name: 'Garage', exact: true }).waitFor();
  };
  const output = {};
  async function screen(id, capture = false) {
    await page.locator('main h1').waitFor();
    // MUI can finish its CSS transition before its collapsed body is exposed to readers.
    await page.waitForFunction(() =>
      [
        ...document.querySelectorAll('main .MuiAccordion-root.Mui-expanded'),
      ].every((section) => {
        const body = section.querySelector(':scope > .MuiCollapse-root');
        return !body || body.classList.contains('MuiCollapse-entered');
      }),
    );
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo(0, 0);
      await Promise.allSettled(
        document
          .getAnimations()
          .filter((a) => a.effect?.getTiming().iterations !== Infinity)
          .map((a) => a.finished),
      );
    });
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
    const metrics = await page
      .locator('main')
      .evaluate((main) => ({
        text: main.innerText,
        headings: [...main.querySelectorAll('h1,h2,h3,h4')]
          .filter((el) => el.offsetHeight)
          .map((el) => el.innerText),
        height: Math.round(main.getBoundingClientRect().height),
        width: document.documentElement.scrollWidth,
      }));
    metrics.visible = await page.locator('main').evaluate((main) => {
      const tree = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      const phrases = [];
      while (tree.nextNode()) {
        const node = tree.currentNode,
          el = node.parentElement;
        if (
          !node.textContent.trim() ||
          !el ||
          el.closest(
            'legend,script,style,[hidden],.MuiCollapse-hidden,[aria-hidden="true"]:not(svg)',
          )
        )
          continue;
        const rect = el.getBoundingClientRect(),
          style = getComputedStyle(el);
        if (
          rect.width < 2 ||
          rect.height < 2 ||
          !el.checkVisibility({
            checkOpacity: true,
            checkVisibilityCSS: true,
          }) ||
          style.clipPath === 'inset(50%)'
        )
          continue;
        phrases.push(node.textContent.trim());
      }
      return phrases.join(' ');
    });
    metrics.visibleWords = metrics.visible
      .split(/\s+/)
      .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    metrics.words = metrics.text
      .split(/\s+/)
      .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    output[id] = metrics;
    fs.writeFileSync(
      path.join(dir, 'screens.json'),
      JSON.stringify(output, null, 2),
    );
    if (capture)
      await page.screenshot({
        path: path.join(dir, id + '.png'),
        animations: 'disabled',
      });
  }
  await gotoGarage();
  await screen('garage-first', true);
  await button('Oil change').click();
  await screen('oil-plan', true);
  await page.getByLabel('Odometer (mi)', { exact: true }).fill('80000');
  await button('Start session').click();
  await button('Review session').waitFor();
  await screen('oil-first', true);
  await gotoGarage();
  await button('Fluid specifications').click();
  await page
    .getByLabel(/Search procedures|Search the library|Search specifications/)
    .fill('0W');
  await screen('spec-search', true);
  await button(/Replace engine oil and filter/)
    .last()
    .click();
  await page
    .locator('main .MuiAccordion-root.Mui-expanded .MuiCollapse-entered')
    .first()
    .waitFor();
  await screen('procedure-open', true);
  await button('Garage').click();
  await button('History').click();
  await screen('history-first', true);
  await button('Log past work').click();
  await screen('past-work');
  await menu('Settings');
  await screen('settings', true);
  await menu('Inventory');
  await screen('stock-empty');
  await button('Shopping').click();
  await screen('shopping-empty');
  await button(/Add shopping item|Add item/)
    .first()
    .click();
  await screen('add-shopping');
  await button('Garage').click();
  await button(/^CR-V/).first().click();
  await page.getByRole('button', { name: /^CR-V/, pressed: true }).waitFor();
  await screen('honda-home');
  await button('Service').click();
  await page
    .getByLabel(/Observed code|Minder code|Dashboard code/)
    .fill('B167');
  await screen('minder-plan', true);
  await button('Garage').click();
  await button('Rotate tires').click();
  await page.getByLabel('Odometer (mi)', { exact: true }).fill('60300');
  await button('Start session').click();
  await page
    .getByRole('textbox', { name: 'Front tire size', exact: true })
    .waitFor();
  await screen('rotation-setup');
  const raw = async (method, p, body) => {
    const res = await page.request[method](p, { data: body });
    if (!res.ok()) throw Error(res.status() + ' ' + (await res.text()));
    return res.json();
  };
  const root = '/api/vehicle/crv';
  const { setupRevision, equipmentRevision } = await raw('get', root);
  await raw('put', root + '/setup', {
    revision: setupRevision,
    data: {
      setId: crypto.randomUUID(),
      frontSize: '235/60R18',
      rearSize: '235/60R18',
      tireModel: 'Touring all-season',
      direction: 'unmarked',
      fit: 'original-interchangeable',
      installedDate: '',
      installedMiles: null,
      frontPsi: 33,
      rearPsi: 30,
      oil: '',
      oilFilter: '',
      battery: '',
      fluids: '',
      preferences: '',
    },
  });
  await raw('put', root + '/equipment', {
    revision: equipmentRevision,
    data: [
      ['Floor jack', 1],
      ['Jack stands', 4],
      ['Wheel chocks', 2],
      ['Torque wrench', 1],
      ['Wheel nut socket', 1],
    ].map(([name, quantity]) => ({ name, quantity, details: '' })),
  });
  await gotoGarage();
  await button('Resume session').click();
  const support = button(
    /Confirm safe support and begin|Confirm safe support|Vehicle is safely supported/,
  );
  await support.waitFor();
  await screen('rotation-ready', true);
  await support.click();
  await button(/Confirm removal|Mark as removed/).click();
  await button(/Confirm moved to left rear|Mark as moved/).waitFor();
  await screen('rotation-move', true);
  await button('Review session').click();
  await screen('session-review', true);
  await button('Generate PDF').click();
  await page.getByRole('link', { name: 'Download PDF', exact: true }).waitFor();
  await button(/^(Print preview|Printable summary)$/)
    .first()
    .click();
  await screen('report-preview', true);
  await gotoGarage();
  await screen('garage-resume');
  await button(/^Camry/)
    .first()
    .click();
  const camry = '/api/vehicle/camry';
  const make = async (id, reason) =>
    raw('post', camry + '/sessions', {
      id: crypto.randomUUID(),
      historical: false,
      tasks: [{ id, reason, milestone: null }],
      work: { date: '2026-11-30', odometer: 80000, performedBy: 'DIY' },
    });
  await make('tires', 'Tire inspection');
  await gotoGarage();
  await button('Resume session').click();
  await page.getByLabel('Inner tread (/32 in)').waitFor();
  await screen('tires-first', true);
  for (const [field, value] of [
    ['Inner tread (/32 in)', '7'],
    ['Center tread (/32 in)', '7'],
    ['Outer tread (/32 in)', '7'],
    ['Cold pressure (psi)', '34'],
  ])
    await page.getByLabel(field).fill(value);
  await screen('tires-measured', true);
  await button(/Acceptable/).click();
  await page.getByLabel('Inner tread (/32 in)').waitFor();
  await screen('tires-repeat', true);
  await button('Photos').first().click();
  await screen('inspection-photos');
  await gotoGarage();
  await make('cv', 'CV boot inspection');
  await gotoGarage();
  await button('Resume session').click();
  await button(/Monitor/).click();
  await screen('inspection-finding', true);
  await button(/Create linked finding|Add finding|Save finding/).click();
  await gotoGarage();
  await button('Open findings').click();
  await screen('findings-list');
  await button('Resolve finding').click();
  await screen('resolve-finding', true);
  await gotoGarage();
  await make('brakes', 'Brake inspection');
  await gotoGarage();
  await button('Resume session').click();
  await page
    .getByLabel(/Inboard|Inner pad/i)
    .first()
    .waitFor();
  await screen('brakes-first', true);
  await page.setViewportSize({ width: 1240, height: 900 });
  await screen('brakes-desktop', true);
  await gotoGarage();
  await button(/^CR-V/).first().click();
  await button('Resume session').click();
  await button(/Confirm moved to left rear|Mark as moved/).waitFor();
  await screen('rotation-desktop', true);
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoGarage();
  await button(/^Camry/)
    .first()
    .click();
  await button('Service').click();
  await button(/By mileage|Choose milestone/).click();
  if (await button('Generate checklist').isVisible())
    await button('Generate checklist').click();
  await button(/Prepare tools and parts|Tools and parts/).click();
  await screen('toyota-preparation', true);
  await button(/Add .*shopping/).click();
  await gotoGarage();
  await button('Shopping list').click();
  await page
    .getByRole('button', { name: /Receive purchase|Receive into inventory/ })
    .first()
    .click();
  await screen('receive-purchase');
  await button('Confirm receipt').click();
  await button('Stock').click();
  await screen('stock-received');
  await button('Expenses').click();
  await screen('expenses');
  await button('Add expense').click();
  await screen('expense-form');
  await gotoGarage();
  await button(/^CR-V/).first().click();
  await button('Service').click();
  await page.getByLabel(/Dashboard code|Observed code/).fill('B16X');
  await screen('invalid-code');
  await gotoGarage();
  await button(/^Camry/)
    .first()
    .click();
  const cvPath = camry + '/sessions';
  for (const [date, miles, name] of [
    ['2026-09-15', 78000, 'September.png'],
    ['2026-11-30', 80000, 'November.png'],
  ]) {
    const photoBytes = await sharp({
      create: {
        width: 90,
        height: 70,
        channels: 3,
        background: name.startsWith('Sep') ? '#53655f' : '#687887',
      },
    })
      .png()
      .toBuffer();
    const id = crypto.randomUUID();
    await raw('post', cvPath, {
      id,
      historical: false,
      tasks: [{ id: 'cv', reason: 'CV inspection', milestone: null }],
      work: { date, odometer: miles, performedBy: 'DIY' },
    });
    const response = await page.request.post(cvPath + '/' + id + '/media', {
      multipart: {
        id: crypto.randomUUID(),
        task: 'cv',
        step: 'boot',
        position: 'LF outer',
        kind: 'photo',
        notes: 'Outer boot',
        file: { name, mimeType: 'image/png', buffer: photoBytes },
      },
    });
    if (!response.ok()) throw Error(await response.text());
  }
  await gotoGarage();
  await button('Resume session').click();
  await button(/^Photos/)
    .first()
    .click();
  await page.locator('img[src$="/thumb"]').nth(1).waitFor();
  await screen('photo-comparison', true);
  await page
    .getByRole('button', { name: /Zoom photo from/ })
    .first()
    .click();
  await button('Zoom in').click();
  await button('Close').click();
  console.log(Object.keys(output).length + ' rendered screens in ' + dir);
} finally {
  await browser.close();
}
