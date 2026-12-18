import { describe, expect, it } from 'vitest';
import {
  buildFabric,
  litNodes,
  MAX_THREADS,
  threadsThatFit,
  type ThreadInput,
} from '../../src/core/map/fabric';
import { neighbors } from '../../src/core/map/neighbors';
import { PRODUCT_BY_ID } from '../../src/core/taxonomy/products';
import { FW, makeIndex, uc } from './fixtures';

const t = (
  ucId: string,
  productId: string,
  sourcetype: string,
  over: Partial<ThreadInput> = {},
): ThreadInput => ({
  ucId,
  ucTitle: `Synthetic ${ucId}`,
  productId,
  productLabel: `Product ${productId}`,
  feed: { sourcetype, count: 5 },
  cimModels: [],
  ...over,
});

describe('buildFabric', () => {
  it('draws one thread per use case and never more than the ceiling', () => {
    const many = Array.from({ length: MAX_THREADS + 5 }, (_, i) =>
      t(`1.1.${i + 1}`, `p${i % 3}`, `s${i % 4}`),
    );
    const f = buildFabric(many, { depth: 'simple', showGaps: true });
    expect(f.nodes.filter((n) => n.kind === 'uc')).toHaveLength(MAX_THREADS);
    expect(f.columns.map((c) => c.id)).toEqual(['product', 'st', 'uc', 'outcome']);
  });

  it('merges a brick used by two threads and marks it shared', () => {
    const f = buildFabric(
      [t('1.1.1', 'a', 'shared:st'), t('1.1.2', 'b', 'shared:st'), t('1.1.3', 'c', 'other')],
      {
        depth: 'simple',
        showGaps: true,
      },
    );
    const st = f.nodes.find((n) => n.id === 'st:shared:st')!;
    expect(st.shared).toBe(true);
    expect(st.threads).toEqual([0, 1]);
    expect(f.nodes.filter((n) => n.kind === 'st')).toHaveLength(2);
  });

  it('never overlaps two bricks in the same column', () => {
    const f = buildFabric([t('1.1.1', 'a', 'x'), t('1.1.2', 'b', 'y'), t('1.1.3', 'a', 'z')], {
      depth: 'detailed',
      showGaps: true,
    });
    for (const col of f.columns) {
      const ys = f.nodes
        .filter((n) => n.col === col.id)
        .map((n) => n.y)
        .sort((p, q) => p - q);
      for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeGreaterThanOrEqual(f.nodeH);
    }
  });

  it('shows at most one bundle and hides gaps on request', () => {
    const f = buildFabric([t('1.1.1', 'a', 's1')], {
      depth: 'detailed',
      showGaps: false,
      bundle: { from: 'st:s1', count: 79 },
    });
    expect(f.nodes.filter((n) => n.kind === 'bundle')).toHaveLength(1);
    expect(f.nodes.some((n) => n.gap)).toBe(false);
    expect(f.edges.filter((e) => e.bundle)).toHaveLength(1);
  });

  it('lights only the threads through the focused brick', () => {
    const f = buildFabric([t('1.1.1', 'a', 's1'), t('1.1.2', 'b', 's2')], {
      depth: 'simple',
      showGaps: true,
    });
    const lit = litNodes(f, 'st:s2')!;
    expect(lit.has('uc:1.1.2')).toBe(true);
    expect(lit.has('uc:1.1.1')).toBe(false);
  });
});

describe('neighbors', () => {
  const index = makeIndex(
    [
      uc('7.1.1', { equipmentModels: ['cisco_asa'], criticality: 'low' }),
      uc('7.1.2', { equipmentModels: ['cisco_asa'], criticality: 'critical' }),
      uc('7.1.3', { equipmentModels: ['cisco_asa'], criticality: 'critical', wave: 'walk' }),
      uc('25.1.1', { equipmentModels: ['cisco_asa'] }),
    ],
    { 'cisco:asa': ['7.1.1', '7.1.2', '7.1.3', '25.1.1'] },
  );
  it('counts what runs on a sourcetype and lists the best ones not already in the plan', () => {
    const r = neighbors(index, { kind: 'sourcetype', sourcetype: 'cisco:asa' }, PRODUCT_BY_ID, ['7.1.2']);
    expect(r.total).toBe(3);
    expect(r.top.map((x) => x.id)).toEqual(['7.1.3', '7.1.1']);
  });
  it('counts a product through the same candidates as the recommender', () => {
    const r = neighbors(index, { kind: 'product', productId: 'fw' }, new Map([['fw', FW]]));
    expect(r.total).toBe(3);
  });
});

describe('outcome bricks', () => {
  it('fills the outcome column from the catalog and marks AI drafts', () => {
    const f = buildFabric(
      [
        t('1.1.1', 'a', 's1', { outcome: { statement: 'Synthetic outcome.', draft: true } }),
        t('1.1.2', 'b', 's2'),
      ],
      { depth: 'simple', showGaps: true },
    );
    const oc = f.nodes.find((n) => n.id === 'outcome:1.1.1')!;
    expect(oc.gap).toBe(false);
    expect(oc.draft).toBe(true);
    expect(f.nodes.find((n) => n.id === 'outcome:gap:1')!.gap).toBe(true);
  });
});

describe('threadsThatFit', () => {
  it('fills the room it gets, within 3 and the ceiling', () => {
    expect(threadsThatFit(0, 'simple')).toBe(3);
    expect(threadsThatFit(70 + 78 * 7, 'simple')).toBe(7);
    expect(threadsThatFit(10_000, 'simple')).toBe(MAX_THREADS);
    expect(threadsThatFit(10_000, 'detailed')).toBe(8);
  });
});

describe('layoutOrder', () => {
  it('groups by product then feed, groups ordered by their best member', async () => {
    const { layoutOrder } = await import('../../src/core/map/fabric');
    const r = (id: string, productId: string, st: string) => ({ id, productId, feed: { sourcetype: st } });
    const out = layoutOrder([r('1', 'a', 'x'), r('2', 'b', 'y'), r('3', 'a', 'z'), r('4', 'a', 'x')]);
    expect(out.map((x) => x.id)).toEqual(['1', '4', '3', '2']);
  });
});

describe('pageOf (D-027)', () => {
  it('pages through the bundle and clamps the page', async () => {
    const { pageOf } = await import('../../src/core/map/paging');
    expect(pageOf(32, 32, 7, 0)).toEqual({ start: 0, end: 7, remaining: 25, remainingTotal: 25, pages: 5 });
    expect(pageOf(32, 32, 7, 4)).toEqual({ start: 28, end: 32, remaining: 0, remainingTotal: 0, pages: 5 });
    expect(pageOf(32, 32, 7, 99).start).toBe(28);
    expect(pageOf(10, 140, 7, 1)).toMatchObject({ end: 10, remaining: 0, remainingTotal: 130 });
  });
});

describe('facets (iteration 04)', () => {
  const it_ = (id: string, criticality: string, wave: string, types: string[]) =>
    ({
      id,
      title: id,
      criticality,
      wave,
      difficulty: 'beginner',
      cimModels: [],
      monitoringType: types,
    }) as never;
  const items = [
    it_('a', 'critical', 'crawl', ['Security']),
    it_('b', 'critical', 'walk', ['Availability']),
    it_('c', 'high', 'crawl', ['Security', 'Audit']),
    it_('d', 'low', 'run', ['Performance']),
  ];
  it('counts each group against the other groups’ filters', async () => {
    const { facetCounts } = await import('../../src/core/map/facets');
    const f = facetCounts(items, { wave: 'crawl' });
    expect(f.criticality).toEqual([
      { value: 'critical', count: 1 },
      { value: 'high', count: 1 },
    ]);
    expect(f.wave.map((v) => v.value)).toEqual(['crawl', 'walk', 'run']);
    expect(f.type[0]).toEqual({ value: 'Security', count: 2 });
  });
  it('filters by every chosen group and knows when to offer the chooser', async () => {
    const { applyFacets, needsChooser } = await import('../../src/core/map/facets');
    expect(
      applyFacets(items, { criticality: 'critical', type: 'Security' }).map((x: { id: string }) => x.id),
    ).toEqual(['a']);
    expect(needsChooser(143, 6)).toBe(true);
    expect(needsChooser(12, 6)).toBe(false);
  });
});
