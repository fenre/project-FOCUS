// Facets with counts for a bundle (iteration 04): "choose before you expand" (Linkurious) and a
// facet strip that filters while paging (Graphistry histograms, SSE). Pure; one value per group.

import type { NeighborItem } from './neighbors';

export type FacetGroup = 'criticality' | 'wave' | 'type';
export type FacetFilters = Partial<Record<FacetGroup, string>>;

export interface FacetValue {
  value: string;
  count: number;
}

const ORDER: Record<FacetGroup, string[]> = {
  criticality: ['critical', 'high', 'medium', 'low'],
  wave: ['crawl', 'walk', 'run'],
  type: [],
};

export const FACET_GROUPS: FacetGroup[] = ['criticality', 'wave', 'type'];

function valuesOf(item: NeighborItem, g: FacetGroup): string[] {
  if (g === 'criticality') return [item.criticality];
  if (g === 'wave') return item.wave ? [item.wave] : [];
  return item.monitoringType ?? [];
}

export function matches(item: NeighborItem, filters: FacetFilters): boolean {
  return FACET_GROUPS.every((g) => !filters[g] || valuesOf(item, g).includes(filters[g]!));
}

export function applyFacets(items: NeighborItem[], filters: FacetFilters): NeighborItem[] {
  return items.filter((it) => matches(it, filters));
}

/**
 * Counts per value, each group counted against the items that match the *other* groups' filters,
 * so a count always says what you get if you pick that value.
 */
export function facetCounts(
  items: NeighborItem[],
  filters: FacetFilters,
  maxPerGroup = 6,
): Record<FacetGroup, FacetValue[]> {
  const out = {} as Record<FacetGroup, FacetValue[]>;
  for (const g of FACET_GROUPS) {
    const others: FacetFilters = { ...filters, [g]: undefined };
    const counts = new Map<string, number>();
    for (const it of items) {
      if (!matches(it, others)) continue;
      for (const v of valuesOf(it, g)) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    const order = ORDER[g];
    out[g] = [...counts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) =>
        order.length
          ? order.indexOf(a.value) - order.indexOf(b.value)
          : b.count - a.count || a.value.localeCompare(b.value),
      )
      .slice(0, order.length ? undefined : maxPerGroup);
  }
  return out;
}

/** Big enough that paging blindly would be a chore: offer the chooser first. */
export function needsChooser(bundled: number, perPage: number): boolean {
  return bundled > perPage * 3;
}
