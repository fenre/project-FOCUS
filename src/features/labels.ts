// User-facing wording for goals, maturity levels and recommendation reasons. Reasons come only from catalog data.

import type { Goal, Maturity, Reason } from '../core/recommend/engine';
import type { IconName } from '../ui/Icon';

export const GOALS: { id: Goal; name: string; sub: string; icon: IconName }[] = [
  {
    id: 'run',
    name: 'We hear about problems from users',
    sub: 'Outages and slowness we find out about too late',
    icon: 'pulse',
  },
  {
    id: 'threats',
    name: "We're worried about security",
    sub: 'Attacks, misuse, risky access',
    icon: 'shield',
  },
  {
    id: 'audit',
    name: 'Audits and changes take too long',
    sub: 'Who changed what, and proving it',
    icon: 'audit',
  },
];

export const MATURITY: { id: Maturity; name: string; sub: string; icon: IconName }[] = [
  { id: 'new', name: 'Little or none', sub: 'We mostly react when someone calls', icon: 'sprout' },
  { id: 'some', name: 'Some', sub: 'A few dashboards and alerts', icon: 'bars' },
  { id: 'mature', name: 'A lot', sub: 'A team that watches it every day', icon: 'star' },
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

/** Short names for the summary chips on the plan screen. */
export const GOAL_SHORT: Record<string, string> = {
  run: 'Problems from users',
  threats: 'Security',
  audit: 'Audits and changes',
};
export const MATURITY_SHORT: Record<string, string> = {
  new: 'Little monitoring today',
  some: 'Some monitoring today',
  mature: 'A lot of monitoring today',
};
