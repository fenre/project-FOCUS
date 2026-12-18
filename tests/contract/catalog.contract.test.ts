// Contract tests: hit the LIVE open catalog API and assert every field Project FOCUS reads.
// Nothing here is stored or committed. Run with: npm run test:contract
import { beforeAll, describe, expect, it } from 'vitest';
import { ENDPOINTS, SUPPORTED_API_VERSION } from '../../src/core/catalog/config';
import { fetchDetail, fetchJson } from '../../src/core/catalog/client';
import { buildIndex, type CatalogIndex } from '../../src/core/catalog/index';
import type { Manifest, SourcetypeIndexFile, ThinIndexFile } from '../../src/core/catalog/types';
import { recommend } from '../../src/core/recommend/engine';
import { PRODUCT_BY_ID } from '../../src/core/taxonomy/products';

let manifest: Manifest;
let thin: ThinIndexFile;
let st: SourcetypeIndexFile;
let index: CatalogIndex;

beforeAll(async () => {
  [manifest, thin, st] = await Promise.all([
    fetchJson<Manifest>(ENDPOINTS.manifest),
    fetchJson<ThinIndexFile>(ENDPOINTS.ucThin, { timeoutMs: 60_000 }),
    fetchJson<SourcetypeIndexFile>(ENDPOINTS.sourcetypeIndex),
  ]);
  index = buildIndex(thin, st);
}, 90_000);

describe('manifest', () => {
  it('has the fields we read', () => {
    expect(manifest.apiVersion).toBe(SUPPORTED_API_VERSION);
    expect(typeof manifest.catalogueVersion).toBe('string');
    expect(typeof manifest.generatedAt).toBe('string');
    expect(typeof manifest.status).toBe('string');
  });
});

describe('uc-thin.json', () => {
  it('has useCases with every field the recommender reads', () => {
    expect(thin.catalogueVersion).toBe(manifest.catalogueVersion);
    expect(thin.useCases.length).toBeGreaterThan(1000);
    for (const uc of thin.useCases.slice(0, 500)) {
      expect(typeof uc.id).toBe('string');
      expect(typeof uc.title).toBe('string');
      expect(['critical', 'high', 'medium', 'low']).toContain(uc.criticality);
      expect(['beginner', 'intermediate', 'advanced', 'expert']).toContain(uc.difficulty);
      expect(['crawl', 'walk', 'run', '']).toContain(uc.wave);
      expect(Array.isArray(uc.monitoringType)).toBe(true);
      expect(Array.isArray(uc.equipmentModels)).toBe(true);
      expect(Array.isArray(uc.prerequisiteUseCases)).toBe(true);
      expect(['observability', 'security', 'both']).toContain(uc.splunkPillar);
    }
  });

  it('still carries every Cisco model tag the taxonomy maps to', () => {
    const models = new Set<string>();
    for (const p of PRODUCT_BY_ID.values()) for (const m of p.models) models.add(m);
    for (const m of models) expect(index.ucsByModel.get(m)?.length ?? 0, m).toBeGreaterThan(0);
  });

  it('has no Cisco model tag that the taxonomy leaves unmapped', () => {
    const mapped = new Set<string>();
    for (const p of PRODUCT_BY_ID.values()) for (const m of p.models) mapped.add(m);
    const unmapped = [...index.ucsByModel.keys()].filter((m) => m.startsWith('cisco_') && !mapped.has(m));
    expect(unmapped).toEqual([]);
  });
});

describe('sourcetype-index.json', () => {
  it('maps sourcetypes to use case ids', () => {
    expect(Object.keys(st.sourcetypes).length).toBeGreaterThan(1000);
    expect(index.ucsBySourcetype.get('cisco:ise:syslog')?.length ?? 0).toBeGreaterThan(10);
  });
});

describe('detail record', () => {
  it('maps UC-5.4.8 abbreviated keys to the fields the plan screen shows', async () => {
    const d = await fetchDetail('5.4.8');
    expect(d.id).toBe('UC-5.4.8');
    expect(d.title.length).toBeGreaterThan(5);
    expect(d.spl).toMatch(/sourcetype/);
    expect(d.plainLanguage?.length ?? 0).toBeGreaterThan(10);
    expect(d.implementation?.length ?? 0).toBeGreaterThan(10);
  });
});

describe('demo scenario (ITERATION-01 definition of done #7)', () => {
  it('Meraki + ISE + Secure Firewall, Catch threats, New to Splunk: top three search the chosen products', () => {
    const products = ['meraki', 'ise', 'firewall'].map((id) => PRODUCT_BY_ID.get(id)!);
    const r = recommend(index, { products, goal: 'threats', maturity: 'new' });
    expect(r.top).toHaveLength(3);
    for (const rec of r.top) {
      const sts = index.sourcetypesByUc.get(rec.id) ?? [];
      expect(
        sts.some((s) => s.startsWith('pan:') || s.startsWith('fgt')),
        `${rec.id} ${sts.join(',')}`,
      ).toBe(false);
    }
    if (manifest.catalogueVersion === '9.0.0') {
      expect(r.top.map((x) => x.id)).toEqual(['5.8.15', '17.2.3', '5.4.8']);
    }
    console.log(
      `catalog ${manifest.catalogueVersion}: top ${r.top.map((x) => x.id).join(', ')}; next ${r.next.map((x) => x.id).join(', ')}; candidates ${r.candidateCount}`,
    );
  });
});
