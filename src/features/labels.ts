// User-facing wording for goals, maturity levels and recommendation reasons. Reasons come only from catalog data.

import type { Goal, Maturity, Reason } from '../core/recommend/engine';
import type { IconName } from '../ui/Icon';

export const GOALS: { id: Goal; name: string; sub: string; icon: IconName }[] = [
  { id: 'run', name: 'Keep it running', sub: 'Outages, performance, capacity', icon: 'pulse' },
  { id: 'threats', name: 'Catch threats', sub: 'Attacks, misuse, risky access', icon: 'shield' },
  { id: 'audit', name: 'Prove compliance', sub: 'Changes, access, evidence', icon: 'audit' },
];

export const MATURITY: { id: Maturity; name: string; sub: string; icon: IconName }[] = [
  { id: 'new', name: 'New to Splunk', sub: 'Little or no data in yet', icon: 'sprout' },
  { id: 'some', name: 'Some dashboards', sub: 'Data flowing, a few searches', icon: 'bars' },
  { id: 'mature', name: 'Mature practice', sub: 'Enterprise Security or ITSI in use', icon: 'star' },
];

export const goalName = (g: Goal) => GOALS.find((x) => x.id === g)?.name ?? g;
export const maturityName = (m: Maturity) => MATURITY.find((x) => x.id === m)?.name ?? m;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function reasonText(r: Reason): string {
  switch (r.kind) {
    case 'goal':
      return `Matches ${goalName(r.goal)}`;
    case 'criticality':
      return r.value === 'critical' ? 'Critical' : `${cap(r.value)} priority`;
    case 'wave':
      return `${cap(r.value)} stage`;
    case 'difficulty':
      return r.value === 'beginner' ? 'Beginner friendly' : cap(r.value);
    case 'feed':
      return `Feed powers ${r.count} use cases`;
    case 'unlocks':
      return `Unlocks ${r.count} more`;
    case 'prerequisite':
      return `Do before UC-${r.forId}`;
  }
}

export const cap1 = cap;
