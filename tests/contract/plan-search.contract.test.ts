// Guard (D-043): every plan step's shown search reads the chosen product's vendor, for every product, goal and
// maturity. Reads the live SPL, not the sourcetype index the rule uses. Nothing is stored or committed.
import { beforeAll, describe, expect, it } from 'vitest';
import { fetchDetail, fetchSourcetypeIndex, fetchThinIndex } from '../../src/core/catalog/client';
import { buildIndex, type CatalogIndex } from '../../src/core/catalog/index';
import { advise } from '../../src/core/advise/advise';
import {
  candidatesFor,
  candidatesForProduct,
  type Goal,
  type Maturity,
} from '../../src/core/recommend/engine';
import { PRODUCTS } from '../../src/core/taxonomy/products';
import { vendorOfSourcetype } from '../../src/core/taxonomy/vendors';

const GOALS: Goal[] = ['run', 'threats', 'audit'];
const MATURITIES: Maturity[] = ['new', 'some', 'mature'];

let index: CatalogIndex;

beforeAll(async () => {
  const [thin, st] = await Promise.all([fetchThinIndex(), fetchSourcetypeIndex()]);
  index = buildIndex(thin, st);
}, 90_000);

/** Sourcetypes a search filters on (`sourcetype=x`, `sourcetype IN (x, y)`), lower-cased, wildcards dropped. */
export function searchedSourcetypes(spl: string): string[] {
  const out: string[] = [];
  for (const m of spl.matchAll(/sourcetype\s*=\s*"?([^"\s)|,]+)/gi)) out.push(m[1]!);
  for (const m of spl.matchAll(/sourcetype\s+IN\s*\(([^)]*)\)/gi))
    out.push(...m[1]!.split(',').map((x) => x.trim().replace(/"/g, '')));
  return out.map((s) => s.toLowerCase().replace(/\*+$/, '')).filter(Boolean);
}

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

describe('plan searches match the chosen product (D-043)', () => {
  it('reads sourcetypes from SPL', () => {
    expect(searchedSourcetypes('index=fw sourcetype="pan:config" | stats count')).toEqual(['pan:config']);
    expect(searchedSourcetypes('sourcetype IN ("cisco:asa", fgt_traffic*)')).toEqual([
      'cisco:asa',
      'fgt_traffic',
    ]);
  });

  it('every product, goal and maturity', async () => {
    const stepsFor = new Map<string, Set<string>>();
    for (const product of PRODUCTS) {
      if (!product.models.length) continue;
      for (const goal of GOALS)
        for (const maturity of MATURITIES)
          for (const phase of advise(index, { products: [product], goal, maturity }).phases)
            for (const s of phase.steps) {
              const set = stepsFor.get(s.id) ?? new Set<string>();
              set.add(product.id);
              stepsFor.set(s.id, set);
            }
    }
    const ids = [...stepsFor.keys()];
    const spl = await pool(ids, 12, async (id) => (await fetchDetail(id)).spl ?? '');
    const wrong: string[] = [];
    ids.forEach((id, i) => {
      for (const pid of stepsFor.get(id)!) {
        const product = PRODUCTS.find((p) => p.id === pid)!;
        const owners = searchedSourcetypes(spl[i]!)
          .map((s) => vendorOfSourcetype(s, [product]))
          .filter((v): v is string => !!v);
        if (owners.length && !owners.includes(product.vendor))
          wrong.push(`${pid}: UC-${id} reads ${owners.join(', ')}`);
      }
    });
    const excluded = PRODUCTS.map((p) => {
      const kept = candidatesFor(index, [p]);
      const out = candidatesForProduct(index, p).filter((id) => !kept.has(id));
      return out.length ? `${p.id} ${out.length} (${out.join(', ')})` : '';
    }).filter(Boolean);
    console.log(`${ids.length} plan use cases checked. Left out by D-043: ${excluded.join('; ') || 'none'}`);
    expect(wrong).toEqual([]);
  }, 300_000);
});
