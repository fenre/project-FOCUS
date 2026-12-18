// Which search a plan step shows for the customer's product, and how it is labelled (D-043). Labels only: the
// choice never removes or ranks down a step.

import type { Product } from '../taxonomy/products';
import { vendorOfSourcetype } from '../taxonomy/vendors';
import type { SplVariant, UseCaseDetail } from './detail';

export type SearchChoice =
  | { kind: 'variant'; variant: SplVariant }
  /** No draft for this product, and the catalog's search reads only other vendors' data. */
  | { kind: 'none' }
  | { kind: 'default' };

/** Sourcetypes a search filters on (`sourcetype=x`, `sourcetype IN (x, y)`), lower-cased, trailing wildcards dropped. */
export function splSourcetypes(spl: string): string[] {
  const out: string[] = [];
  for (const m of spl.matchAll(/sourcetype\s*=\s*"?([^"\s)|,]+)/gi)) out.push(m[1]!);
  for (const m of spl.matchAll(/sourcetype\s+IN\s*\(([^)]*)\)/gi))
    out.push(...m[1]!.split(',').map((x) => x.trim().replace(/"/g, '')));
  return out.map((s) => s.toLowerCase().replace(/\*+$/, '')).filter(Boolean);
}

/** True when the search names vendor data and none of it is the product's vendor's. Generic data names no vendor. */
export function readsOnlyOtherVendors(spl: string, product: Product): boolean {
  const owners = splSourcetypes(spl)
    .map((s) => vendorOfSourcetype(s, [product]))
    .filter((v): v is string => !!v);
  return owners.length > 0 && !owners.includes(product.vendor);
}

/** The first draft, in catalog order, whose model is one of the product's; else the catalog's search, labelled. */
export function chooseSearch(det: UseCaseDetail, product: Product): SearchChoice {
  const variant = det.variants.find((v) => product.models.includes(v.model));
  if (variant) return { kind: 'variant', variant };
  return readsOnlyOtherVendors(det.spl ?? '', product) ? { kind: 'none' } : { kind: 'default' };
}
