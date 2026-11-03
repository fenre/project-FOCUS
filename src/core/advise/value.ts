// Why a step is worth it, for the customer (D-031, D-033): business value and operational value.
// Real values come from the catalog's outcome field. Until it's filled, a marked placeholder per
// monitoring type stands in, so the plan reads complete and the gap is visible. Replace, don't extend.

import type { Outcome } from '../catalog/detail';

export type ValueSource = 'catalog' | 'draft' | 'placeholder';

export interface StepValue {
  business: string;
  operational: string;
  source: ValueSource;
}

const BY_TYPE: Record<string, [business: string, operational: string]> = {
  Availability: ['Fewer outages that stop people working', 'You hear about failures before users call'],
  Fault: ['Less downtime from hardware and link faults', 'Faster to find what broke'],
  Performance: ['A network that feels fast to users', 'See slowdowns and where they start'],
  Capacity: ['Upgrade when needed, not too early or too late', 'Spot equipment running out of room'],
  Reliability: ['A more stable network for daily work', 'See what keeps flapping'],
  Operations: ['Less time spent on routine checks', 'One place to see daily status'],
  Change: ['Fewer outages caused by changes', 'Know who changed what, and when'],
  Configuration: ['Fewer outages caused by changes', 'Know who changed what, and when'],
  Inventory: ['Know what you own and what needs attention', 'An up-to-date list of devices'],
  Security: ['Lower risk of a costly incident', 'Spot attacks and misuse early'],
  Anomaly: ['Catch the unusual before it becomes a problem', 'Fewer manual checks for odd behaviour'],
  Compliance: ['Easier, cheaper audits', 'Evidence ready when auditors ask'],
  Audit: ['Clear accountability', 'Who did what, when, in one place'],
  Risk: ['Know where you are exposed', 'Fix the riskiest things first'],
};

/** Trusted catalog value first; an AI draft only when confident; otherwise the placeholder for its type. */
export function valueFor(monitoringType: string[], outcome?: Outcome): StepValue {
  const type = monitoringType.find((t) => BY_TYPE[t]);
  const [business, operational] = type ? BY_TYPE[type]! : ['Value to be described', 'Value to be described'];
  if (outcome) {
    const trusted = outcome.source !== 'ai-best-effort';
    const confident = outcome.confidence === 'high' || outcome.confidence === 'medium';
    if (trusted || confident)
      return { business: outcome.statement, operational, source: trusted ? 'catalog' : 'draft' };
  }
  return { business, operational, source: 'placeholder' };
}
