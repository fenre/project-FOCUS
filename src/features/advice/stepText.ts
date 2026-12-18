// Customer-language text for a step, shared by the plan cards and the CSV export, so both say the same thing.

import type { PlanStep } from '../../core/advise/advise';
import type { UseCaseDetail } from '../../core/catalog/detail';
import { productLabel } from '../../state/store';
import { addonFor, type SearchChoice } from './search';

/** Trust guard (D-032): an add-on that doesn't fit the step is a catalog error (DATA-FIXES #1). Only Cisco or Meraki add-ons are named. */
export function youNeed(step: PlanStep, det?: UseCaseDetail, choice?: SearchChoice): string {
  const name = addonFor(choice, det)?.name;
  const addon = name && /cisco|meraki/i.test(name) ? name : undefined;
  return `Logs from your ${productLabel(step.productId)} sent to Splunk${addon ? `, plus the ${addon}` : ''}`;
}
