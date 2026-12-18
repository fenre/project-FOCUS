// The search a step shows for the customer's product (D-043), shared by the plan cards, Details, the map and the CSV.

import type { UseCaseDetail } from '../../core/catalog/detail';
import { addonsNeeded, chooseSearch, type NeededAddon, type SearchChoice } from '../../core/catalog/variant';
import { PRODUCT_BY_ID } from '../../core/taxonomy/products';
import { appNames, productLabel } from '../../state/store';

export type { NeededAddon, SearchChoice };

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

/** Every add-on the step needs, labelled when it is for other equipment (D-043, updates D-032). */
export function addonsFor(
  productId: string,
  choice: SearchChoice | undefined,
  det?: UseCaseDetail,
): NeededAddon[] {
  const product = PRODUCT_BY_ID.get(productId);
  if (!det || !product || !choice) return [];
  return addonsNeeded(det, product, choice, (id) => appNames.value[id]);
}

/** An add-on's name, or its Splunkbase number while the name is unknown. */
export const addonLabel = (a: NeededAddon): string => a.name ?? `Splunkbase app ${a.id}`;

/** Customer words for the search's state; empty when the catalog's own search is shown. */
export function searchNote(choice: SearchChoice | undefined, productId: string): string {
  if (choice?.kind === 'variant')
    return `First draft: written for your ${productLabel(productId)}, a specialist hasn't checked it yet`;
  if (choice?.kind === 'none') return 'Not written yet: the catalog has this check only for other equipment';
  return '';
}
