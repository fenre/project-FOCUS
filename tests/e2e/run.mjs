#!/usr/bin/env node
// End-to-end check against the LIVE catalog (ITERATION-01 definition of done #2, #3, #6, #7, #9).
// Usage: npm run build && npm run test:e2e   (or: node tests/e2e/run.mjs --dist dist-subpath --base /focus/)
// Writes screenshots to docs/iterations/screens/ when --screens is passed.

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const DIST = opt('--dist', 'dist');
const BASE = opt('--base', '/');
const PORT = Number(opt('--port', '4317'));
const SCREENS = args.includes('--screens');
const origin = `http://localhost:${PORT}`;
const appUrl = origin + BASE;

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
  console.log('  ok  ' + msg);
}

const server = spawn(
  'npx',
  ['vite', 'preview', '--outDir', DIST, '--base', BASE, '--port', String(PORT), '--strictPort'],
  {
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: true, // own process group, so the whole npx → vite tree can be stopped
  },
);
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview server did not start')), 20_000);
  server.stdout.on('data', (d) => {
    if (String(d).includes('localhost')) {
      clearTimeout(t);
      resolve();
    }
  });
});

const browser = await chromium.launch();
let failed = false;
try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await ctx.newPage();
  const catalogRequests = [];
  // Counted for the first tab only: the plan-link check pauses counting while its second tab loads its own catalog.
  let counting = true;
  ctx.on('request', (req) => {
    if (!counting) return;
    const u = req.url();
    if (u.includes('/api/v1/') || u.includes('/uc/UC-')) catalogRequests.push({ url: u });
  });
  const consoleErrors = [];
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  console.log(`\nE2E against ${appUrl}`);
  const t0 = Date.now();
  await page.goto(appUrl);
  await page.getByRole('heading', { name: 'Get a monitoring plan for your network' }).waitFor();
  const shellMs = Date.now() - t0;
  const countsVisibleEarly = await page.locator('.tile__count--pending').count();
  assert(countsVisibleEarly > 0 || shellMs < 5000, `shell rendered in ${shellMs} ms before catalog data`);

  await page.getByText(/Catalog \d+\.\d+/).waitFor({ timeout: 60_000 });
  await page.locator('.tile__count:not(.tile__count--pending)').first().waitFor({ timeout: 60_000 });
  const tReady = Date.now() - t0;
  console.log(`  ..  catalog ready in the UI after ${tReady} ms`);

  // Select Meraki (Networking), ISE and Secure Firewall (Security)
  await page.getByRole('button', { name: /^Meraki/ }).click();
  await page.getByRole('tab', { name: /^Security/ }).click();
  await page.getByRole('button', { name: /^Identity Services Engine/ }).click();
  await page.getByRole('button', { name: /^Secure Firewall/ }).click();
  await page.getByRole('button', { name: /worried about security/ }).click();
  await page.getByRole('button', { name: /^Little or none/ }).click();
  const cta = page.getByRole('button', { name: /Make my plan/ });
  assert(await cta.isEnabled(), 'CTA enabled after picking products and a goal');
  if (SCREENS) {
    mkdirSync('docs/iterations/screens', { recursive: true });
    await page.screenshot({ path: 'docs/iterations/screens/iter-01-guided-start.png', fullPage: true });
  }
  const tClick = Date.now();
  await cta.click();
  await page.locator('.phase').first().waitFor({ timeout: 30_000 });
  const resultsMs = Date.now() - tClick;
  console.log(`  ..  plan painted ${resultsMs} ms after click`);
  assert(
    (await page.getByRole('tab', { name: 'Plan' }).getAttribute('aria-selected')) === 'true',
    'results open on the plan (D-031)',
  );
  // The advisor: phases, foundations first, plain language
  const phases = await page.locator('.phase h2').allInnerTexts();
  assert(
    /^Phase 1 · Get visibility/.test(phases[0] ?? ''),
    `phase 1 is "Get visibility" (${phases.join(' | ')})`,
  );
  const p1 = page.locator('.phase').first();
  const p1Steps = await p1.locator('.step').count();
  assert(p1Steps >= 3, `phase 1 has ${p1Steps} steps`);
  const p1Products = await p1.locator('.step__facts').allInnerTexts();
  for (const prod of ['Meraki', 'Identity Services Engine', 'Secure Firewall']) {
    assert(
      p1Products.some((t) => t.includes(prod)),
      `phase 1 covers every product you named: ${prod}`,
    );
  }
  await page.locator('.step .step__what:not(:has(.skeleton))').first().waitFor({ timeout: 30_000 });
  assert((await page.locator('.effort').count()) > 0, 'every step says the effort in plain words');
  // Iteration 06: value on every step (placeholder until the catalog has it); later phases folded
  assert(
    (await p1.locator('.step__value').count()) === p1Steps,
    'every step says why it is worth it, for the business and for operations',
  );
  const folded = await page.locator('details.phase:not([open])').count();
  assert(folded === (await page.locator('details.phase').count()) - 1, `phases 2+ start folded (${folded})`);
  await page.locator('details.phase').nth(1).locator('summary.phase__head').click();
  assert(
    (await page.locator('details.phase').nth(1).getAttribute('open')) !== null,
    'clicking a folded phase opens it',
  );
  // No jargon outside "For your Splunk team"
  const customerText = await page.evaluate(() => {
    const root = document.querySelector('.advice').cloneNode(true);
    root.querySelectorAll('.forteam, .step__title').forEach((e) => e.remove());
    return root.innerText;
  });
  const jargon = ['sourcetype', 'CIM', 'SPL', 'tstats', 'crawl', 'index=', 'datamodel'].filter((w) =>
    new RegExp(`\\b${w}\\b`, 'i').test(customerText),
  );
  assert(
    jargon.length === 0,
    `no jargon in the customer view${jargon.length ? ': ' + jargon.join(', ') : ''}`,
  );
  assert(!/Palo Alto|Fortinet/i.test(customerText), 'no other-vendor add-on named in the customer view');
  if (SCREENS) await page.screenshot({ path: 'docs/iterations/screens/iter-05-plan.png', fullPage: true });
  // Iteration 07: the plan has a link, and progress is remembered in this browser
  assert(
    /\/plan\?p=meraki,ise,firewall&g=threats&m=new&v=\d+\.\d+\.\d+$/.test(page.url()),
    `the plan has a link (${page.url()})`,
  );
  await page.getByRole('button', { name: 'Copy link to this plan' }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  assert(link === page.url(), 'Copy link puts the plan link on the clipboard');
  const p1Ids = await p1.locator('.step').evaluateAll((els) => els.map((e) => e.dataset.uc));
  await p1.locator('.step').first().getByLabel('Done').check();
  assert(
    /^1 of \d+ done/.test(await p1.locator('.phase__count').innerText()),
    'phase header counts done steps',
  );
  counting = false;
  const page2 = await ctx.newPage();
  await page2.goto(link);
  await page2.locator('.phase .step').first().waitFor({ timeout: 60_000 });
  const p1Ids2 = await page2
    .locator('.phase')
    .first()
    .locator('.step')
    .evaluateAll((els) => els.map((e) => e.dataset.uc));
  assert(p1Ids2.join() === p1Ids.join(), 'opening the link restores the same plan');
  assert(
    await page2.locator('.phase').first().locator('.step').first().getByLabel('Done').isChecked(),
    'a step marked done stays done when the plan is opened again',
  );
  if (SCREENS) await page2.screenshot({ path: 'docs/iterations/screens/iter-07-plan.png', fullPage: true });
  // CSV out and back in (D-035): edit the file like a customer would, import it on the start screen
  const [dl] = await Promise.all([
    page2.waitForEvent('download'),
    page2.getByRole('button', { name: 'Download CSV' }).click(),
  ]);
  const csvPath = await dl.path();
  const csv = readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '');
  const lines = csv.split('\r\n');
  assert(/^uc_id,phase,step,title,status,/.test(lines[0]), 'CSV uses UCL column names');
  const total = Number((await page2.locator('.advice__intro strong').innerText()).match(/^(\d+) steps/)[1]);
  assert(lines.length - 1 === total, `CSV has one row per step (${lines.length - 1} of ${total})`);
  assert(
    lines[1].startsWith(`UC-${p1Ids[0]},`) && lines[1].includes(',implemented,'),
    'CSV carries the done step as "implemented"',
  );
  const edited = lines
    .map((l, i) => (i === 2 ? l.replace(',not_started,', ',implemented,') : l))
    .join('\r\n');
  const editedPath = join(mkdtempSync(join(tmpdir(), 'focus-')), 'plan-edited.csv');
  writeFileSync(editedPath, edited);
  await page2.close();
  const page3 = await ctx.newPage();
  await page3.goto(appUrl);
  await page3.getByLabel('Plan file (CSV)').setInputFiles(editedPath);
  await page3.locator('.phase .step').first().waitFor({ timeout: 60_000 });
  assert(/\/plan\?p=/.test(page3.url()), 'importing a plan file on the start screen opens its plan');
  const s3 = page3.locator('.phase').first().locator('.step');
  assert(
    (await s3.nth(0).getByLabel('Done').isChecked()) && (await s3.nth(1).getByLabel('Done').isChecked()),
    'steps marked implemented in the file are done after import',
  );
  assert(
    /Imported plan-edited\.csv: 2 steps marked done/.test(await page3.locator('.banner').first().innerText()),
    'import says what it did',
  );
  if (SCREENS) await page3.screenshot({ path: 'docs/iterations/screens/iter-07-import.png' });
  await page3.close();
  counting = true;
  // See why → map focused on that step
  const firstStep = await page.locator('.step').first().getAttribute('data-uc');
  await page.locator('.step').first().getByRole('button', { name: 'See why' }).click();
  await page.locator('.fabric').waitFor();
  assert(
    (await page.locator(`.brick[data-node="uc:${firstStep}"]`).getAttribute('aria-pressed')) === 'true',
    '"See why" opens the map on that step',
  );
  await page.locator(`.brick[data-node="uc:${firstStep}"]`).click();
  await page.getByRole('tab', { name: 'Details' }).click();
  await page.locator('.reccard').first().waitFor();

  const ids = await page.locator('.reccard__id').allTextContents();
  assert(ids.length === 3, `three recommendations shown (${ids.join(', ')})`);
  await page.locator('.datatable').waitFor({ timeout: 30_000 });
  assert(
    (await page.locator('.datatable').innerText()).includes('Sourcetype'),
    '"Data you need" shows the sourcetype',
  );
  const alsoRows = await page.locator('.upnext__row').count();
  assert(alsoRows >= 3 && alsoRows <= 13, `"Also relevant" lists ranks 4+ (${alsoRows} rows)`);
  const row4 = await page.locator('.upnext__row').first().getAttribute('data-uc');
  await page.locator('.upnext__row').first().click();
  await page.locator(`article.detail[data-uc="${row4}"]`).waitFor();
  assert(true, `clicking #4 opens its detail (UC-${row4})`);
  if (SCREENS) await page.screenshot({ path: 'docs/iterations/screens/iter-03-list.png', fullPage: true });
  await page.locator('.reccard').first().click();

  // Detail with SPL
  await page.locator('pre.spl').waitFor({ timeout: 30_000 });
  const spl = await page.locator('pre.spl').innerText();
  assert(/sourcetype/i.test(spl), 'first detail shows SPL from the catalog');
  assert(!/pan:|fgt/.test(spl), 'first recommendation SPL is not Palo Alto or Fortinet');
  await page.getByRole('button', { name: /^Copy$/ }).click();
  await page.getByRole('button', { name: /^Copied$/ }).waitFor({ timeout: 3000 });
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  assert(clip.trim() === spl.trim(), 'copy puts the SPL on the clipboard');

  // Check every top-3 SPL for competing vendors
  for (let i = 0; i < 3; i++) {
    await page.locator('.reccard').nth(i).click();
    await page.locator('pre.spl').waitFor();
    const s = await page.locator('pre.spl').innerText();
    assert(!/sourcetype="?(pan:|fgt)/.test(s), `recommendation ${i + 1} SPL has no pan:/fgt sourcetype`);
  }
  await page.locator('.reccard').first().click();
  await page.locator('details.fold').first().locator('summary').click();
  await page.waitForTimeout(400);
  if (SCREENS) await page.screenshot({ path: 'docs/iterations/screens/iter-01-plan.png', fullPage: true });

  // The fabric: three threads, one bundled hop, side panel
  await page.getByRole('tab', { name: 'Map' }).click();
  await page.locator('.fabric').waitFor();
  const ucBricks = await page.locator('.brick--uc').count();
  assert(ucBricks >= 3 && ucBricks <= 12, `map fills the screen with ${ucBricks} use case threads (3–12)`);
  const gapBricks = await page.locator('.brick--gap').count();
  assert(gapBricks >= 3, `gap bricks shown for data the catalog lacks (${gapBricks})`);
  if (SCREENS)
    await page.screenshot({ path: 'docs/iterations/screens/iter-02-map-simple.png', fullPage: true });
  await page.locator('.brick--st').first().click();
  await page.locator('.brick--bundle').waitFor({ timeout: 5000 });
  const bundles = await page.locator('.brick--bundle').count();
  assert(bundles === 1, 'selecting a feed adds exactly one bundled "+N more" brick');
  const bundleText = await page.locator('.brick--bundle .brick__label').innerText();
  assert(/^\+\d+ more/.test(bundleText), `bundle reads "${bundleText}"`);
  const panelStat = await page.locator('.mpanel__stat').innerText();
  assert(
    /\d+ use cases in the catalog run on it/.test(panelStat),
    `side panel: ${panelStat.replace(/\s+/g, ' ')}`,
  );
  const dimmed = await page.locator('.brick--dim').count();
  assert(dimmed > 0, 'bricks off the selected thread are dimmed');
  if (SCREENS)
    await page.screenshot({ path: 'docs/iterations/screens/iter-02-map-focus.png', fullPage: true });
  // Simple (D-029): "+N more" pages best first; "Narrow down" offers criticality only
  const norm = async () => (await page.locator('.crumbs__here').innerText()).replace(/\s+/g, ' ').trim();
  const srcId = await page.locator('.brick--focus').first().getAttribute('data-node');
  const planFirst = await page.locator('.brick--uc').first().getAttribute('data-node');
  await page.locator('.brick--bundle').click();
  await page.locator('.crumbs__here').waitFor();
  const where1 = await norm();
  assert(/^All: 1–\d+ of \d+/.test(where1), `Simple pages best first, no chooser: "${where1}"`);
  assert((await page.locator('.chooser').count()) === 0, 'Simple skips the chooser');
  assert((await page.locator('.facet').count()) === 0, 'Simple has no facet strip');
  assert((await page.locator('label.toggle').count()) === 0, 'Simple hides the data-gaps toggle');
  assert(
    (await page.locator(`.brick[data-node="${planFirst}"]`).count()) === 0,
    'your own threads are folded away',
  );
  assert(
    (await page.locator(`.brick[data-node="${srcId}"]`).getAttribute('aria-pressed')) === 'true',
    'the source brick stays selected while paging',
  );
  if (SCREENS) await page.screenshot({ path: 'docs/iterations/screens/iter-04-simple.png', fullPage: true });
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(
    (w) => document.querySelector('.crumbs__here')?.textContent?.replace(/\s+/g, ' ').trim() !== w,
    where1,
  );
  assert(!/: 1–/.test(await norm()), '→ goes to the next page');
  await page.getByRole('button', { name: 'Narrow down' }).click();
  await page.locator('.chooser').waitFor();
  assert(
    (await page.locator('.chooser__group').count()) === 1,
    '"Narrow down" in Simple offers criticality only',
  );
  const critRow = page.locator('.chooser__row').first();
  const critName = (await critRow.locator('.chooser__name').innerText()).trim();
  const nCrit = Number((await critRow.locator('.chooser__count').innerText()).trim());
  await critRow.click();
  await page.waitForFunction(
    (n) => (document.querySelector('.crumbs__here')?.textContent ?? '').trim().startsWith(n),
    critName,
  );
  assert(
    new RegExp(`of ${nCrit}$`).test(await norm()),
    `"${critName}" slices to ${nCrit} ("${await norm()}")`,
  );
  await page.keyboard.press('Escape');
  await page.locator('.fabric__explore').waitFor({ state: 'detached' });
  assert(
    (await page.locator(`.brick[data-node="${planFirst}"]`).count()) === 1,
    'Esc unfolds your own threads',
  );

  // Hover preview and keyboard depth
  await page.keyboard.press('Escape');
  await page.locator('.brick--uc').nth(1).hover();
  await page.locator('.fabric__plane--preview').waitFor();
  assert((await page.locator('.brick--dim').count()) > 0, 'hover previews a thread without selecting it');
  await page.mouse.move(5, 5);
  await page.keyboard.press('+');
  await page.waitForFunction(() => document.querySelectorAll('.fabric__col').length === 7);

  // Detailed (D-028): a large bundle opens the full chooser; facet strip while paging
  // A product is the biggest bundle (supernode): it should open the chooser.
  await page.locator('.brick--product').first().click();
  await page.locator('.brick--bundle').waitFor();
  await page.locator('.brick--bundle').click();
  await page.locator('.chooser').waitFor();
  assert((await page.locator('.chooser__group').count()) >= 2, 'Detailed opens the full chooser first');
  if (SCREENS) await page.screenshot({ path: 'docs/iterations/screens/iter-04-chooser.png', fullPage: true });
  await page.getByRole('button', { name: /^Show all \d+, best first/ }).click();
  await page.locator('.crumbs__here').waitFor();
  assert((await page.locator('.facet').count()) >= 3, 'Detailed shows the facet strip while paging');
  if (SCREENS) await page.screenshot({ path: 'docs/iterations/screens/iter-04-paging.png', fullPage: true });
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.locator('.fabric__explore').waitFor({ state: 'detached' });
  assert(true, 'Esc Esc steps back: all → chooser → your threads');
  await page.keyboard.press('Escape');
  await page.keyboard.press('-');
  await page.waitForFunction(() => document.querySelectorAll('.fabric__col').length === 4);
  assert(true, '+ / - switch between Detailed and Simple');
  await page.getByRole('button', { name: 'Detailed' }).click();
  const cols = await page.locator('.fabric__col').count();
  assert(cols === 7, 'detailed view has seven columns');
  const ucDetailed = await page.locator('.brick--uc').count();
  assert(ucDetailed >= 3 && ucDetailed <= 8, `detailed view draws ${ucDetailed} threads (3–8)`);
  if (SCREENS)
    await page.screenshot({ path: 'docs/iterations/screens/iter-02-map-detailed.png', fullPage: true });
  await page.keyboard.press('Escape');
  const lastUc = page.locator('.brick--uc').last();
  const lastId = (await lastUc.getAttribute('data-node')).replace('uc:', '');
  await lastUc.click();
  await page.getByRole('button', { name: 'Open details' }).click();
  await page.locator(`.step[data-uc="${lastId}"]`).waitFor();
  assert(
    (await page.getByRole('tab', { name: 'Plan' }).getAttribute('aria-selected')) === 'true',
    '"Open details" on the map goes back to that step in the plan',
  );
  await page.getByRole('tab', { name: 'Details' }).click();
  await page.locator('article.detail').waitFor();
  await page.getByRole('button', { name: 'See it on the map' }).click();
  await page.locator('.brick--focus').waitFor();
  assert(
    (await page.locator('.brick--focus.brick--uc').count()) === 1,
    '"See it on the map" opens the map with that thread selected',
  );
  await page.getByRole('tab', { name: 'Details' }).click();
  await page.getByRole('tab', { name: 'Map' }).click();
  await page.locator('.fabric').waitFor();
  await page.getByRole('tab', { name: 'Map' }).click();
  await page.locator('.fabric').waitFor();

  // Network: each big catalog file fetched once, from the Worker
  const count = (frag) => catalogRequests.filter((r) => r.url.includes(frag)).length;
  assert(count('uc-thin.json') === 1, 'uc-thin.json fetched exactly once');
  // Worker fetches do not show up in the main document's resource timing; main-thread fetches do.
  const mainThreadThin = await page.evaluate(
    () => performance.getEntriesByType('resource').filter((e) => e.name.includes('uc-thin.json')).length,
  );
  assert(mainThreadThin === 0, 'uc-thin.json was not fetched on the main thread (fetched by the Worker)');
  assert(count('sourcetype-index.json') === 1, 'sourcetype-index.json fetched exactly once');
  assert(count('manifest.json') === 1, 'manifest.json fetched exactly once');

  // Main thread never parsed the big file: the page's JS heap stays small
  const heapMb = await page.evaluate(() =>
    performance.memory ? performance.memory.usedJSHeapSize / 1048576 : -1,
  );
  if (heapMb > 0)
    assert(heapMb < 60, `main-thread JS heap ${heapMb.toFixed(1)} MB (uc-thin not parsed here)`);

  assert(
    consoleErrors.length === 0,
    `no console errors${consoleErrors.length ? ': ' + consoleErrors.join(' | ') : ''}`,
  );

  // Narrow screen sanity
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert(!overflow, 'no horizontal scroll at phone width');

  console.log(
    `\nRESULT ${ids.join(', ')} | shell ${shellMs} ms | catalog ready ${tReady} ms | results ${resultsMs} ms\n`,
  );
} catch (e) {
  failed = true;
  console.error(e);
} finally {
  await browser.close();
  try {
    process.kill(-server.pid, 'SIGTERM');
  } catch {
    server.kill();
  }
}
process.exit(failed ? 1 : 0);
