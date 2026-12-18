// Draft searches for the chosen product (D-043): shown when the catalog has one, labelled honestly, with the
// catalog's default search in full beside it. Nothing is left out or ranked down because of its vendor.

const JARGON = ['sourcetype', 'CIM', 'SPL', 'tstats', 'crawl', 'index=', 'datamodel'];

async function planSteps(page, url) {
  await page.goto(url);
  await page.locator('.phase .step').first().waitFor({ timeout: 60_000 });
  await page.waitForFunction(
    () => [...document.querySelectorAll('article.step')].every((s) => s.dataset.search),
    null,
    { timeout: 60_000 },
  );
  return page.evaluate(() =>
    [...document.querySelectorAll('article.step')].map((s) => {
      const pre = (k) => s.querySelector(`.forteam pre[data-search="${k}"]`);
      return {
        id: s.dataset.uc,
        kind: s.dataset.search,
        draft: !!s.querySelector('.step__facts .readiness--draft'),
        gap: !!s.querySelector('.step__facts .readiness--gap'),
        variantSpl: pre('variant')?.textContent ?? null,
        defaultSpl: pre('default')?.textContent ?? null,
        defaultOpen: pre('default')?.closest('details') === s.querySelector('.forteam'),
        need: [...s.querySelectorAll('.step__facts dt')].find((dt) => dt.textContent === 'You need')
          ?.nextElementSibling?.textContent,
        otherAddons: [...s.querySelectorAll('.forteam .addon[data-other] a')].map((a) => a.textContent),
      };
    }),
  );
}

const mislabelled = (steps) =>
  steps
    .filter((s) =>
      s.kind === 'variant'
        ? !s.draft || s.gap || !s.variantSpl || (s.defaultSpl !== null && !s.defaultOpen)
        : s.kind === 'none'
          ? !s.gap || s.draft || s.variantSpl !== null || (s.defaultSpl !== null && !s.defaultOpen)
          : s.draft || s.gap || s.variantSpl !== null,
    )
    .map((s) => s.id);

export default async function variant({ browser, appUrl, assert, openPage }) {
  const { page, errors, ctx } = await openPage(browser);
  let drafts = 0;
  for (const goal of ['run', 'threats', 'audit']) {
    const steps = await planSteps(page, `${appUrl}plan?p=firewall&g=${goal}&m=new`);
    const wrong = mislabelled(steps);
    assert(
      wrong.length === 0,
      `${goal}: draft and "Not written yet" labels match the search shown${wrong.length ? ': ' + wrong.join(', ') : ''}`,
    );
    drafts += steps.filter((s) => s.kind === 'variant').length;

    if (goal === 'audit') {
      const s = steps.find((x) => x.id === '5.2.2');
      assert(!!s, 'UC-5.2.2 stays in the Secure Firewall audit plan (no vendor-based exclusion)');
      assert(
        s?.kind === 'variant' && /cisco:ftd/.test(s.variantSpl ?? ''),
        'UC-5.2.2 shows the Secure Firewall draft',
      );
      assert(
        /pan:config/.test(s?.defaultSpl ?? '') && !!s?.defaultOpen,
        "UC-5.2.2 shows the catalog's default search too",
      );
      assert(
        /Splunk Add-on for Cisco ASA/.test(s?.need ?? '') &&
          /Palo Alto Networks Add-on for Splunk \(made for other equipment\)/.test(s?.need ?? '') &&
          s?.otherAddons.includes('Palo Alto Networks Add-on for Splunk'),
        'UC-5.2.2 "You need" lists both add-ons; the Palo Alto one is labelled for other equipment, not hidden',
      );
      const text = await page.evaluate(() => {
        const root = document.querySelector('.advice').cloneNode(true);
        root.querySelectorAll('.forteam, .step__title').forEach((e) => e.remove());
        return root.innerText;
      });
      const jargon = JARGON.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(text));
      assert(
        jargon.length === 0,
        `no jargon outside "For your Splunk team"${jargon.length ? ': ' + jargon.join(', ') : ''}`,
      );

      await page.getByRole('tab', { name: 'Details' }).click();
      const card = page.locator('.reccard', { hasText: 'UC-5.2.2' });
      if (await card.count()) await card.first().click();
      else await page.locator('.upnext__row[data-uc="5.2.2"]').click();
      const det = page.locator('article.detail[data-uc="5.2.2"]');
      await det.locator('.splblock[data-search="variant"]').waitFor({ timeout: 30_000 });
      assert(
        /Draft/.test(await det.locator('.splblock[data-search="variant"] .splblock__title').innerText()),
        'Details: the draft search is labelled Draft',
      );
      assert(
        await det.locator('.splblock[data-search="default"] pre.spl').isVisible(),
        "Details: the catalog's default search is shown, not folded away",
      );
      await det
        .locator('.datatable', { hasText: 'Splunk Add-on for Cisco ASA' })
        .waitFor({ timeout: 30_000 });
      assert(true, "Details: the draft's add-on is named from the catalog's Splunkbase index");
    }
  }
  assert(drafts > 0, `draft searches shown across the three goals (${drafts} steps)`);

  const nexus = await planSteps(page, `${appUrl}plan?p=nexus&g=audit&m=mature`);
  const arista = nexus.find((s) => s.id === '18.3.5');
  assert(
    arista?.kind === 'none' && mislabelled([arista]).length === 0,
    'UC-18.3.5 (Arista-only search) stays in the Nexus plan, labelled "Not written yet", with its search shown',
  );
  assert(
    /\(made for other equipment\)/.test(arista?.need ?? '') && (arista?.otherAddons.length ?? 0) > 0,
    "UC-18.3.5's add-on is listed and labelled for other equipment",
  );
  assert(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
  return `${drafts} draft steps`;
}
