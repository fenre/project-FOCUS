// The fabric map (D-018 to D-029): threads, one bundled hop, side panel, paging, chooser, keys, links to the plan.

import { timeToSelector } from '../harness.mjs';

export const BUDGET = { mapMs: 400 };

export default async function map({ browser, planUrl, assert, shot, openPage }) {
  const { page, errors, ctx } = await openPage(browser);
  await page.goto(planUrl);
  await page.locator('.phase .step').first().waitFor({ timeout: 60_000 });

  // The fabric: three threads, one bundled hop, side panel
  const mapTime = await timeToSelector(page, '.fabric .brick--uc');
  await page.getByRole('tab', { name: 'Map' }).click();
  await page.locator('.fabric').waitFor();
  const mapMs = Math.round(await mapTime());
  assert(mapMs < BUDGET.mapMs, `map in the page ${mapMs} ms after click (budget ${BUDGET.mapMs})`);
  const ucBricks = await page.locator('.brick--uc').count();
  assert(ucBricks >= 3 && ucBricks <= 12, `map fills the screen with ${ucBricks} use case threads (3–12)`);
  const gapBricks = await page.locator('.brick--gap').count();
  assert(gapBricks >= 3, `gap bricks shown for data the catalog lacks (${gapBricks})`);
  await shot(page, 'iter-02-map-simple');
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
  await shot(page, 'iter-02-map-focus');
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
  await shot(page, 'iter-04-simple');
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
  await shot(page, 'iter-04-chooser');
  await page.getByRole('button', { name: /^Show all \d+, best first/ }).click();
  await page.locator('.crumbs__here').waitFor();
  assert((await page.locator('.facet').count()) >= 3, 'Detailed shows the facet strip while paging');
  await shot(page, 'iter-04-paging');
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
  await shot(page, 'iter-02-map-detailed');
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
  assert(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
  return `map ${mapMs} ms`;
}
