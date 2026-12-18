// The search a step shows for the customer's product (D-043), shared by the plan cards, Details, the map and the CSV.

import type { UseCaseDetail } from '../../core/catalog/detail';
import { chooseSearch, type SearchChoice } from '../../core/catalog/variant';
import { PRODUCT_BY_ID } from '../../core/taxonomy/products';
import { appNames, productLabel } from '../../state/store';

export type { SearchChoice };

export function searchFor(productId: string, det?: UseCaseDetail): SearchChoice | undefined {
  const product = PRODUCT_BY_ID.get(productId);
  return det && product ? chooseSearch(det, product) : undefined;
}

/** The add-on for the search shown: the draft's Splunkbase app (named from the catalog's index), else the catalog's. */
export function addonFor(
  choice: SearchChoice | undefined,
  det?: UseCaseDetail,
): { id?: number; name?: string; url?: string } | undefined {
  if (choice?.kind !== 'variant') return det?.primaryAddon;
  const id = choice.variant.splunkbaseAppId;
  if (!id) return undefined;
  return { id, name: appNames.value[id], url: `https://splunkbase.splunk.com/app/${id}` };
}

/** Customer words for the search's state; empty when the catalog's own search is shown. */
export function searchNote(choice: SearchChoice | undefined, productId: string): string {
  if (choice?.kind === 'variant')
    return `First draft: written for your ${productLabel(productId)}, a specialist hasn't checked it yet`;
  if (choice?.kind === 'none') return 'Not written yet: the catalog has this check only for other equipment';
  return '';
}
