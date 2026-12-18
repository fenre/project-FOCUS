// Which search a plan step shows for the customer's product, and how it is labelled (D-043). Labels only: the
// choice never removes or ranks down a step.

import type { Product } from '../taxonomy/products';
import { vendorOfName, vendorOfSourcetype } from '../taxonomy/vendors';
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

export type NeededAddon = { id?: number; name?: string; url?: string; otherEquipment: boolean };

/**
 * Every add-on the step's searches need, none hidden (D-043, updates D-032): the draft's, then the catalog's.
 * One is for other equipment when its name names another vendor, or when it comes with a "Not written yet" search.
 */
export function addonsNeeded(
  det: UseCaseDetail,
  product: Product,
  choice: SearchChoice,
  nameOf: (id: number) => string | undefined = () => undefined,
): NeededAddon[] {
  const out: NeededAddon[] = [];
  const other = (name?: string) => {
    const v = name ? vendorOfName(name) : undefined;
    return !!v && v !== product.vendor;
  };
  if (choice.kind === 'variant' && choice.variant.splunkbaseAppId) {
    const id = choice.variant.splunkbaseAppId;
    const name = nameOf(id);
    out.push({ id, name, url: `https://splunkbase.splunk.com/app/${id}`, otherEquipment: other(name) });
  }
  const ta = det.primaryAddon;
  if (ta && (ta.id || ta.name) && !out.some((a) => (ta.id ? a.id === ta.id : a.name === ta.name)))
    out.push({ ...ta, otherEquipment: choice.kind === 'none' || other(ta.name) });
  return out;
}
