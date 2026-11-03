// "What else connects to this brick?" Pure queries over the catalog index, used by the map's one bundled hop.
// The map never draws these as edges: it shows a count and the top few (design/FABRIC.md).

import type { CatalogIndex } from '../catalog/index';
import type { Criticality, Difficulty, ThinUseCase, Wave } from '../catalog/types';
import { candidatesForProduct, compareIds } from '../recommend/engine';
import { EXCLUDED_CATEGORY_PREFIXES } from '../recommend/weights';
import type { Product } from '../taxonomy/products';

export type NeighborQuery =
  | { kind: 'product'; productId: string }
  | { kind: 'sourcetype'; sourcetype: string }
  | { kind: 'addon'; splunkbaseId?: number; name?: string };

export interface NeighborItem {
  id: string;
  title: string;
  criticality: Criticality;
  wave: Wave;
  difficulty: Difficulty;
  /** The Cisco product this use case belongs to, preferring the user's selection. */
  productId?: string;
  /** The feed to draw it through: the queried sourcetype, or the busiest one for its product. */
  feed?: { sourcetype: string; count: number };
  cimModels: string[];
  monitoringType: string[];
}

export interface NeighborResult {
  /** Use cases in the catalog that run through this brick, including the ones in the user's plan. */
  total: number;
  /** The best few that are not already in the plan: critical first, then crawl first, then id. */
  top: NeighborItem[];
}

const CRIT_ORDER: Record<Criticality, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const WAVE_ORDER: Record<string, number> = { crawl: 0, walk: 1, run: 2, '': 3 };

function eligible(uc: ThinUseCase | undefined): uc is ThinUseCase {
  return !!uc && !!uc.wave && !EXCLUDED_CATEGORY_PREFIXES.some((p) => uc.id.startsWith(p));
}

export function neighbors(
  index: CatalogIndex,
  q: NeighborQuery,
  products: ReadonlyMap<string, Product>,
  exclude: string[] = [],
  limit = 3,
  preferProducts: string[] = [],
): NeighborResult {
  let ids: string[] = [];
  if (q.kind === 'product') {
    const prod = products.get(q.productId);
    ids = prod ? candidatesForProduct(index, prod).included : [];
  } else if (q.kind === 'sourcetype') {
    ids = (index.ucsBySourcetype.get(q.sourcetype.toLowerCase()) ?? []).filter((id) =>
      eligible(index.byId.get(id)),
    );
  } else {
    const name = q.name?.toLowerCase();
    for (const uc of index.byId.values()) {
      if (!eligible(uc)) continue;
      const bySb = q.splunkbaseId !== undefined && uc.sb?.some((s) => s.id === q.splunkbaseId);
      const byName = !!name && uc.app?.some((a) => a.toLowerCase().includes(name));
      if (bySb || byName) ids.push(uc.id);
    }
  }
  const skip = new Set(exclude);
  const items = ids
    .map((id) => index.byId.get(id))
    .filter(eligible)
    .filter((uc) => !skip.has(uc.id))
    .sort(
      (a, b) =>
        CRIT_ORDER[a.criticality] - CRIT_ORDER[b.criticality] ||
        (WAVE_ORDER[a.wave] ?? 3) - (WAVE_ORDER[b.wave] ?? 3) ||
        compareIds(a.id, b.id),
    );
  const prefer = [...preferProducts, ...products.keys()];
  const productFor = (uc: ThinUseCase): Product | undefined => {
    if (q.kind === 'product') return products.get(q.productId);
    for (const pid of prefer) {
      const p = products.get(pid);
      if (p && p.models.some((m) => uc.equipmentModels.includes(m))) return p;
    }
    return undefined;
  };
  const feedFor = (uc: ThinUseCase, prod?: Product) => {
    const count = (st: string) => index.ucsBySourcetype.get(st.toLowerCase())?.length ?? 0;
    if (q.kind === 'sourcetype') return { sourcetype: q.sourcetype, count: count(q.sourcetype) };
    const sts = index.sourcetypesByUc.get(uc.id) ?? [];
    const own = prod
      ? sts.filter((st) => prod.sourcetypePrefixes.some((pre) => st.toLowerCase().startsWith(pre)))
      : [];
    const pick = (own.length ? own : sts)
      .slice()
      .sort((a, b) => count(b) - count(a) || a.localeCompare(b))[0];
    return pick ? { sourcetype: pick, count: count(pick) } : undefined;
  };
  return {
    total: ids.length,
    top: items.slice(0, limit).map((uc) => {
      const prod = productFor(uc);
      return {
        id: uc.id,
        title: uc.title,
        criticality: uc.criticality,
        wave: uc.wave,
        difficulty: uc.difficulty,
        productId: prod?.id,
        feed: feedFor(uc, prod),
        cimModels: uc.cimModels ?? [],
        monitoringType: uc.monitoringType ?? [],
      };
    }),
  };
}
