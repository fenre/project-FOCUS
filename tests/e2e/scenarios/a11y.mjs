// Accessibility (iteration 08): axe-core on every screen, WCAG 2.1 A and AA.
// Fails on serious and critical violations; lists the rest so they stay visible.

import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

async function audit(page, where, assert) {
  await page.addScriptTag({ content: AXE });
  const { violations } = await page.evaluate(() =>
    window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }),
  );
  const fmt = (v) => `${v.id} (${v.impact}, ${v.nodes.length}x: ${v.nodes[0]?.target.join(' ')})`;
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  for (const v of violations.filter((x) => !bad.includes(x))) console.log(`  ..  ${where}: ${fmt(v)}`);
  assert(
    bad.length === 0,
    `${where}: no serious or critical WCAG AA issues${bad.length ? ': ' + bad.map(fmt).join('; ') : ''}`,
  );
  return violations.length;
}

export default async function a11y({ browser, appUrl, planUrl, assert, openPage }) {
  const { page, ctx } = await openPage(browser);
  let minor = 0;
  await page.goto(appUrl);
  await page.locator('.tile__count:not(.tile__count--pending)').first().waitFor({ timeout: 60_000 });
  minor += await audit(page, 'start', assert);

  await page.goto(planUrl);
  await page.locator('.phase .step .step__what:not(:has(.skeleton))').first().waitFor({ timeout: 60_000 });
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
  minor += await audit(page, 'plan', assert);

  await page.getByRole('tab', { name: 'Details' }).click();
  await page.locator('pre.spl').waitFor({ timeout: 30_000 });
  minor += await audit(page, 'details', assert);

  await page.getByRole('tab', { name: 'Map' }).click();
  await page.locator('.fabric .brick--uc').first().waitFor();
  minor += await audit(page, 'map (Simple)', assert);
  await page.getByRole('button', { name: 'Detailed' }).click();
  await page.locator('.brick--product').first().click();
  minor += await audit(page, 'map (Detailed, selected)', assert);
  await ctx.close();
  return `${minor} minor or moderate issue types listed`;
}
