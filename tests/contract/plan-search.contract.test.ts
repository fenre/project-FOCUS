// Labelling guard (D-043), against the LIVE catalog, run before e2e. No step is ever left out or ranked down
// because of whose data its search reads. When a step's search reads none of its product's vendor's data, the
// step shows the matching draft if the catalog has one, and otherwise carries "Not written yet". Every add-on is
// listed, whatever its vendor; one named for another vendor is labelled "for other equipment" (updates D-032).
// Reads the live SPL, never the sourcetype index (DATA-FIXES #7). Nothing is stored or committed.
import { beforeAll, describe, expect, it } from 'vitest';
import { fetchDetail, fetchSourcetypeIndex, fetchThinIndex } from '../../src/core/catalog/client';
import { buildIndex, type CatalogIndex } from '../../src/core/catalog/index';
import { addonsNeeded, chooseSearch, readsOnlyOtherVendors } from '../../src/core/catalog/variant';
import { vendorOfName } from '../../src/core/taxonomy/vendors';
import { advise } from '../../src/core/advise/advise';
import { candidatesForProduct, recommend, type Goal, type Maturity } from '../../src/core/recommend/engine';
import { PRODUCTS } from '../../src/core/taxonomy/products';

const GOALS: Goal[] = ['run', 'threats', 'audit'];
const MATURITIES: Maturity[] = ['new', 'some', 'mature'];
const WITH_TAGS = PRODUCTS.filter((p) => p.models.length);

let index: CatalogIndex;

beforeAll(async () => {
  const [thin, st] = await Promise.all([fetchThinIndex(), fetchSourcetypeIndex()]);
  index = buildIndex(thin, st);
}, 90_000);

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]!);
      }
    }),
  );
  return out;
}

describe('plan searches are labelled, never hidden (D-043)', () => {
  it('every tagged, eligible use case is a candidate, whatever data its search reads', () => {
    for (const p of WITH_TAGS) {
      const r = recommend(index, { products: [p], goal: 'run', maturity: 'new' });
      expect(r.candidateCount, p.id).toBe(candidatesForProduct(index, p).length);
    }
  });

  it('every product, goal and maturity: other-vendor searches and add-ons are labelled, never hidden', async () => {
    const stepsFor = new Map<string, Set<string>>();
    for (const p of WITH_TAGS)
      for (const goal of GOALS)
        for (const maturity of MATURITIES)
          for (const phase of advise(index, { products: [p], goal, maturity }).phases)
            for (const s of phase.steps) stepsFor.set(s.id, (stepsFor.get(s.id) ?? new Set()).add(p.id));
    const ids = [...stepsFor.keys()];
    const dets = await pool(ids, 12, (id) => fetchDetail(id));
    const wrong: string[] = [];
    const drafts: string[] = [];
    const notWritten: string[] = [];
    const otherAddons = new Set<string>();
    ids.forEach((id, i) => {
      const det = dets[i]!;
      for (const pid of stepsFor.get(id)!) {
        const p = WITH_TAGS.find((x) => x.id === pid)!;
        const c = chooseSearch(det, p);
        const draft = det.variants.find((v) => p.models.includes(v.model));
        if (draft && (c.kind !== 'variant' || c.variant !== draft))
          wrong.push(`${pid} UC-${id}: draft not shown`);
        if (!draft && readsOnlyOtherVendors(det.spl ?? '', p) && c.kind !== 'none')
          wrong.push(`${pid} UC-${id}: other vendor's search without "Not written yet"`);
        const addons = addonsNeeded(det, p, c);
        const ta = det.primaryAddon;
        if (ta?.name && !addons.some((a) => a.name === ta.name)) wrong.push(`${pid} UC-${id}: add-on hidden`);
        for (const a of addons) {
          const v = a.name ? vendorOfName(a.name) : undefined;
          if (v && v !== p.vendor && !a.otherEquipment) wrong.push(`${pid} UC-${id}: ${a.name} not labelled`);
          if (a.otherEquipment) otherAddons.add(`${pid} ${id}`);
        }
        if (c.kind === 'variant') drafts.push(`${pid} ${id}`);
        if (c.kind === 'none') notWritten.push(`${pid} ${id}`);
      }
    });
    console.log(
      `${ids.length} plan use cases checked. Draft shown: ${drafts.join(', ') || 'none'}. Not written yet: ${notWritten.join(', ') || 'none'}. Steps with an add-on for other equipment: ${otherAddons.size}.`,
    );
    expect(wrong).toEqual([]);
    expect(drafts.length).toBeGreaterThan(0);
  }, 300_000);
});
