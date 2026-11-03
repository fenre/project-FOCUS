// The advisor's plan (D-031): phases, plain language, value, folding, See why.

export default async function plan({ browser, planUrl, assert, shot, openPage }) {
  const { page, errors, ctx } = await openPage(browser);
  await page.goto(planUrl);
  await page.locator('.phase .step').first().waitFor({ timeout: 60_000 });

  const phases = await page.locator('.phase h2').allInnerTexts();
  assert(
    /^Phase 1 · Get visibility/.test(phases[0] ?? ''),
    `phase 1 is "Get visibility" (${phases.join(' | ')})`,
  );
  const p1 = page.locator('.phase').first();
  const p1Steps = await p1.locator('.step').count();
  assert(p1Steps >= 3, `phase 1 has ${p1Steps} steps`);
  const facts = await p1.locator('.step__facts').allInnerTexts();
  for (const prod of ['Meraki', 'Identity Services Engine', 'Secure Firewall'])
    assert(
      facts.some((t) => t.includes(prod)),
      `phase 1 covers every product you named: ${prod}`,
    );
  await page.locator('.step .step__what:not(:has(.skeleton))').first().waitFor({ timeout: 30_000 });
  assert((await page.locator('.effort').count()) > 0, 'every step says the effort in plain words');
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

  // Customer language: catalog terms only inside "For your Splunk team" (D-031)
  const text = await page.evaluate(() => {
    const root = document.querySelector('.advice').cloneNode(true);
    root.querySelectorAll('.forteam, .step__title').forEach((e) => e.remove());
    return root.innerText;
  });
  const jargon = ['sourcetype', 'CIM', 'SPL', 'tstats', 'crawl', 'index=', 'datamodel'].filter((w) =>
    new RegExp(`\\b${w}\\b`, 'i').test(text),
  );
  assert(
    jargon.length === 0,
    `no jargon in the customer view${jargon.length ? ': ' + jargon.join(', ') : ''}`,
  );
  assert(!/Palo Alto|Fortinet/i.test(text), 'no other-vendor add-on named in the customer view');
  await shot(page, 'iter-05-plan');

  const first = await page.locator('.step').first().getAttribute('data-uc');
  await page.locator('.step').first().getByRole('button', { name: 'See why' }).click();
  await page.locator('.fabric').waitFor();
  assert(
    (await page.locator(`.brick[data-node="uc:${first}"]`).getAttribute('aria-pressed')) === 'true',
    '"See why" opens the map on that step',
  );
  assert(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}
