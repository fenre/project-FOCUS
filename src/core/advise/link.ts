// A plan's inputs as a short query string, so a plan has a link (D-034): ?p=catalyst_sw,meraki&g=run&m=new&v=8.26.0
// encodeInputs (without v) is also the key for progress, so a catalog update keeps what's done.

import type { Goal, Maturity } from '../recommend/engine';

export interface PlanInputs {
  productIds: string[];
  goal: Goal;
  maturity: Maturity;
}

const GOALS: Goal[] = ['run', 'threats', 'audit'];
const LEVELS: Maturity[] = ['new', 'some', 'mature'];

export function encodeInputs(i: PlanInputs): string {
  // Commas are kept readable: ?p=meraki,ise rather than ?p=meraki%2Cise
  return new URLSearchParams({ p: i.productIds.join(','), g: i.goal, m: i.maturity })
    .toString()
    .replace(/%2C/g, ',');
}

/** The shareable link: the inputs plus the catalog version the plan was made with (D-035). */
export function planLinkQuery(i: PlanInputs, catalog?: string): string {
  return encodeInputs(i) + (catalog ? `&v=${encodeURIComponent(catalog)}` : '');
}

/** Returns null unless every part is present and valid. Unknown product ids are dropped by the caller. */
export function decodeInputs(search: string): PlanInputs | null {
  const q = new URLSearchParams(search);
  const productIds = (q.get('p') ?? '').split(',').filter((x) => /^[a-z0-9_]+$/.test(x));
  const goal = q.get('g') as Goal;
  const maturity = q.get('m') as Maturity;
  if (!productIds.length || !GOALS.includes(goal) || !LEVELS.includes(maturity)) return null;
  return { productIds, goal, maturity };
}
