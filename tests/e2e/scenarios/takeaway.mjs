// Taking the plan away (D-034, D-035): link, done per step, CSV out, edit, CSV back in.

import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export default async function takeaway({ browser, appUrl, planUrl, assert, shot, openPage }) {
  const { page, errors, ctx } = await openPage(browser);
  await page.goto(planUrl);
  const p1 = page.locator('.phase').first();
  await p1.locator('.step').first().waitFor({ timeout: 60_000 });

  await page.getByRole('button', { name: 'Copy link to this plan' }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  assert(link === page.url(), 'Copy link puts the plan link on the clipboard');
  const ids = await p1.locator('.step').evaluateAll((els) => els.map((e) => e.dataset.uc));
  await p1.locator('.step').first().getByLabel('Done').check();
  assert(
    /^1 of \d+ done/.test(await p1.locator('.phase__count').innerText()),
    'phase header counts done steps',
  );

  // Same browser, new tab: same plan, progress kept
  const page2 = await ctx.newPage();
  await page2.goto(link);
  const q1 = page2.locator('.phase').first();
  await q1.locator('.step').first().waitFor({ timeout: 60_000 });
  const ids2 = await q1.locator('.step').evaluateAll((els) => els.map((e) => e.dataset.uc));
  assert(ids2.join() === ids.join(), 'opening the link restores the same plan');
  assert(
    await q1.locator('.step').first().getByLabel('Done').isChecked(),
    'a step marked done stays done when the plan is opened again',
  );
  await shot(page2, 'iter-07-plan');

  // CSV out
  const [dl] = await Promise.all([
    page2.waitForEvent('download'),
    page2.getByRole('button', { name: 'Download CSV' }).click(),
  ]);
  const lines = readFileSync(await dl.path(), 'utf8')
    .replace(/^\uFEFF/, '')
    .split('\r\n');
  assert(/^uc_id,phase,step,title,status,/.test(lines[0]), 'CSV uses UCL column names');
  const total = Number((await page2.locator('.advice__intro strong').innerText()).match(/^(\d+) steps/)[1]);
  assert(lines.length - 1 === total, `CSV has one row per step (${lines.length - 1} of ${total})`);
  assert(
    lines[1].startsWith(`UC-${ids[0]},`) && lines[1].includes(',implemented,'),
    'CSV carries the done step as "implemented"',
  );

  // Edit like a customer would, then import on the start screen of a new browser (nothing remembered)
  const edited = lines
    .map((l, i) => (i === 2 ? l.replace(',not_started,', ',implemented,') : l))
    .join('\r\n');
  const file = join(mkdtempSync(join(tmpdir(), 'focus-')), 'plan-edited.csv');
  writeFileSync(file, edited);
  await ctx.close();
  const fresh = await openPage(browser);
  const p3 = fresh.page;
  await p3.goto(appUrl);
  await p3.getByLabel('Plan file (CSV)').setInputFiles(file);
  const s3 = p3.locator('.phase').first().locator('.step');
  await s3.first().waitFor({ timeout: 60_000 });
  assert(/\/plan\?p=/.test(p3.url()), 'importing a plan file on the start screen opens its plan');
  assert(
    (await s3.nth(0).getByLabel('Done').isChecked()) && (await s3.nth(1).getByLabel('Done').isChecked()),
    'steps marked implemented in the file are done after import, in a browser that never saw the plan',
  );
  assert(
    /Imported plan-edited\.csv: 2 steps marked done/.test(await p3.locator('.banner').first().innerText()),
    'import says what it did',
  );
  await shot(p3, 'iter-07-import', false);
  const all = [...errors, ...fresh.errors];
  assert(all.length === 0, `no console errors${all.length ? ': ' + all.join(' | ') : ''}`);
  await fresh.ctx.close();
}
