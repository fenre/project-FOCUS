// Guided start → plan: the first-visit path, its timings and budgets, and how the catalog loads.

import { timeToSelector } from '../harness.mjs';

/** Budgets (iteration 08). Generous for CI runners; the measured values are printed every run. */
export const BUDGET = { shellMs: 2000, planMs: 400 };

export default async function start({ browser, appUrl, assert, shot, openPage }) {
  const { page, requests, errors, ctx } = await openPage(browser);
  const t0 = Date.now();
  await page.goto(appUrl);
  await page.getByRole('heading', { name: 'Get a monitoring plan for your network' }).waitFor();
  const shellMs = Date.now() - t0;
  assert(shellMs < BUDGET.shellMs, `shell visible in ${shellMs} ms (budget ${BUDGET.shellMs})`);

  await page.getByText(/Catalog \d+\.\d+/).waitFor({ timeout: 60_000 });
  await page.locator('.tile__count:not(.tile__count--pending)').first().waitFor({ timeout: 60_000 });
  const readyMs = Date.now() - t0;
  console.log(`  ..  catalog ready in the UI after ${readyMs} ms`);

  await page.getByRole('button', { name: /^Meraki/ }).click();
  await page.getByRole('tab', { name: /^Security/ }).click();
  await page.getByRole('button', { name: /^Identity Services Engine/ }).click();
  await page.getByRole('button', { name: /^Secure Firewall/ }).click();
  await page.getByRole('button', { name: /worried about security/ }).click();
  await page.getByRole('button', { name: /^Little or none/ }).click();
  const cta = page.getByRole('button', { name: /Make my plan/ });
  assert(await cta.isEnabled(), 'CTA enabled after picking products and a goal');
  await shot(page, 'iter-01-guided-start');

  const planTime = await timeToSelector(page, '.phase .step');
  await cta.click();
  await page.locator('.phase .step').first().waitFor({ timeout: 30_000 });
  const planMs = Math.round(await planTime());
  assert(planMs < BUDGET.planMs, `plan in the page ${planMs} ms after click (budget ${BUDGET.planMs})`);
  assert(
    (await page.getByRole('tab', { name: 'Plan' }).getAttribute('aria-selected')) === 'true',
    'results open on the plan (D-031)',
  );
  assert(
    /\/plan\?p=meraki,ise,firewall&g=threats&m=new&v=\d+\.\d+\.\d+$/.test(page.url()),
    `a plan made here has a link with the catalog version (${page.url().replace(appUrl, '/')})`,
  );

  // Network: each big catalog file fetched once, by the Worker
  const count = (frag) => requests.filter((u) => u.includes(frag)).length;
  assert(count('uc-thin.json') === 1, 'uc-thin.json fetched exactly once');
  assert(count('sourcetype-index.json') === 1, 'sourcetype-index.json fetched exactly once');
  assert(count('manifest.json') === 1, 'manifest.json fetched exactly once');
  const mainThreadThin = await page.evaluate(
    () => performance.getEntriesByType('resource').filter((e) => e.name.includes('uc-thin.json')).length,
  );
  assert(mainThreadThin === 0, 'uc-thin.json was not fetched on the main thread (fetched by the Worker)');
  const heapMb = await page.evaluate(() =>
    performance.memory ? performance.memory.usedJSHeapSize / 1048576 : -1,
  );
  if (heapMb > 0)
    assert(heapMb < 60, `main-thread JS heap ${heapMb.toFixed(1)} MB (uc-thin not parsed here)`);

  // Narrow screens
  await page.setViewportSize({ width: 390, height: 844 });
  for (const where of ['plan', 'start']) {
    if (where === 'start') await page.goto(appUrl);
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert(!overflow, `no horizontal scroll at phone width (${where})`);
  }

  assert(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
  return `shell ${shellMs} ms, catalog ${readyMs} ms, plan ${planMs} ms`;
}
