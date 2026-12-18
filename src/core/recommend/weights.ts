// Tunable constants for the recommender (HANDOVER.md section 6.3). Change here, document in DECISIONS.md.

import type { Criticality, Difficulty } from '../catalog/types';

export type Goal = 'run' | 'threats' | 'audit';
export type Maturity = 'new' | 'some' | 'mature';

export const GOAL_TYPES: Record<Goal, ReadonlySet<string>> = {
  run: new Set([
    'Availability',
    'Performance',
    'Fault',
    'Capacity',
    'Reliability',
    'Operations',
    'Resilience',
  ]),
  threats: new Set(['Security', 'Anomaly', 'Vulnerability', 'Fraud', 'Risk']),
  audit: new Set(['Compliance', 'Audit', 'Configuration', 'Change', 'Governance', 'Inventory']),
};

export const GOAL_MATCH = 100;
export const PILLAR_BONUS = 10;

export const CRITICALITY: Record<Criticality, number> = { critical: 30, high: 20, medium: 10, low: 0 };

export const WAVE_FIT: Record<Maturity, Record<'crawl' | 'walk' | 'run', number>> = {
  new: { crawl: 25, walk: 5, run: -20 },
  some: { crawl: 10, walk: 20, run: 0 },
  mature: { crawl: 0, walk: 15, run: 25 },
};

export const DIFFICULTY_FIT: Record<Maturity, Record<Difficulty, number>> = {
  new: { beginner: 10, intermediate: 5, advanced: -5, expert: -15 },
  some: { beginner: 5, intermediate: 10, advanced: 0, expert: -5 },
  mature: { beginner: 0, intermediate: 5, advanced: 10, expert: 5 },
};

export const ENABLES_PER_UC = 2;
export const ENABLES_MAX = 10;

// D-016: searches written for the product the customer chose rank first. These are other vendors' sourcetypes,
// right for their own customers but not in a plan for Cisco equipment. Applied on sourcetypes only, never on equipmentModels.
export const VENDOR_FOCUS_PENALTY = -40;
export const OTHER_VENDOR_SOURCETYPE_PREFIXES: readonly string[] = [
  'pan:',
  'fgt',
  'fortigate',
  'juniper',
  'junos',
  'arista',
  'checkpoint',
  'cp_log',
  'nozomi',
  'claroty',
  'aruba',
  'f5:',
  'zscaler',
  'netskope',
];

// Category 25 is personal and hobbyist monitoring; never recommended here.
export const EXCLUDED_CATEGORY_PREFIXES: readonly string[] = ['25.'];

export const VISIBLE = 3;
export const LOCKED = 3;
/** Most use cases ranked per request. The map shows as many as fit the screen, up to this (D-022). */
export const RANKED_MAX = 12;
