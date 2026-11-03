// Details: the three cards, "Also relevant", SPL from the catalog, copy, no competing vendors.

export default async function details({ browser, planUrl, assert, shot, openPage }) {
  const { page, errors, ctx } = await openPage(browser);
  await page.goto(planUrl);
  await page.locator('.phase .step').first().waitFor({ timeout: 60_000 });
  await page.getByRole('tab', { name: 'Details' }).click();
  await page.locator('.reccard').first().waitFor();

  const ids = await page.locator('.reccard__id').allTextContents();
  assert(ids.length === 3, `three recommendations shown (${ids.join(', ')})`);
  await page.locator('.datatable').waitFor({ timeout: 30_000 });
  assert(
    (await page.locator('.datatable').innerText()).includes('Sourcetype'),
    '"Data you need" shows the sourcetype',
  );
  const rows = await page.locator('.upnext__row').count();
  assert(rows >= 3 && rows <= 13, `"Also relevant" lists ranks 4+ (${rows} rows)`);
  const row4 = await page.locator('.upnext__row').first().getAttribute('data-uc');
  await page.locator('.upnext__row').first().click();
  await page.locator(`article.detail[data-uc="${row4}"]`).waitFor();
  assert(true, `clicking #4 opens its detail (UC-${row4})`);
  await shot(page, 'iter-03-list');

  await page.locator('.reccard').first().click();
  await page.locator('pre.spl').waitFor({ timeout: 30_000 });
  const spl = await page.locator('pre.spl').innerText();
  assert(/sourcetype/i.test(spl), 'first detail shows SPL from the catalog');
  await page.getByRole('button', { name: /^Copy$/ }).click();
  await page.getByRole('button', { name: /^Copied$/ }).waitFor({ timeout: 3000 });
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  assert(clip.trim() === spl.trim(), 'copy puts the SPL on the clipboard');
  for (let i = 0; i < 3; i++) {
    await page.locator('.reccard').nth(i).click();
    await page.locator('pre.spl').waitFor();
    const s = await page.locator('pre.spl').innerText();
    assert(!/sourcetype="?(pan:|fgt)/.test(s), `recommendation ${i + 1} SPL has no pan:/fgt sourcetype`);
  }
  await page.locator('.reccard').first().click();
  await page.locator('details.fold').first().locator('summary').click();
  await page.waitForTimeout(400);
  await shot(page, 'iter-01-plan');
  assert(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
  return ids.join(', ');
}
