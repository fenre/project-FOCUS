// Customer-language text for a step, shared by the plan cards and the CSV export, so both say the same thing.

import type { PlanStep } from '../../core/advise/advise';
import type { UseCaseDetail } from '../../core/catalog/detail';
import { productLabel } from '../../state/store';
import { addonLabel, addonsFor, type SearchChoice } from './search';

/** Every add-on is named, whatever its vendor; one made for other equipment says so (D-043, updates D-032). */
export function youNeed(step: PlanStep, det?: UseCaseDetail, choice?: SearchChoice): string {
  const addons = addonsFor(step.productId, choice, det).map(
    (a) => `the ${addonLabel(a)}${a.otherEquipment ? ' (made for other equipment)' : ''}`,
  );
  return `Logs from your ${productLabel(step.productId)} sent to Splunk${addons.length ? `, plus ${addons.join(' and ')}` : ''}`;
}
