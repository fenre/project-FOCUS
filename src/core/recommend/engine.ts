// The recommender (HANDOVER.md section 6). Pure and deterministic: the same inputs always give the same output.

import type { CatalogIndex } from '../catalog/index';
import type { Criticality, Difficulty, ThinUseCase, Wave } from '../catalog/types';
import type { Product } from '../taxonomy/products';
import {
  COMPETING_SOURCETYPE_PREFIXES,
  CRITICALITY,
  DIFFICULTY_FIT,
  ENABLES_MAX,
  ENABLES_PER_UC,
  EXCLUDED_CATEGORY_PREFIXES,
  GOAL_MATCH,
  GOAL_TYPES,
  LOCKED,
  RANKED_MAX,
  PILLAR_BONUS,
  VENDOR_FOCUS_PENALTY,
  VISIBLE,
  WAVE_FIT,
  type Goal,
  type Maturity,
} from './weights';

export type { Goal, Maturity };

export interface RecommendInput {
  products: Product[];
  goal: Goal;
  maturity: Maturity;
  progress?: Record<string, 'started' | 'live'>;
}

export type Reason =
  | { kind: 'goal'; goal: Goal }
  | { kind: 'criticality'; value: Criticality }
  | { kind: 'wave'; value: Exclude<Wave, ''> }
  | { kind: 'difficulty'; value: Difficulty }
  | { kind: 'feed'; sourcetype: string; count: number }
  | { kind: 'unlocks'; count: number }
  | { kind: 'prerequisite'; forId: string };

export interface Recommendation {
  id: string;
  title: string;
  criticality: Criticality;
  difficulty: Difficulty;
  wave: Exclude<Wave, ''>;
  productId: string;
  score: number;
  reasons: Reason[];
  /** The sourcetype that ties this use case to the selected product, with how many catalog use cases it feeds. */
  feed?: { sourcetype: string; count: number };
  /** CIM data models the catalog lists for this use case (often empty, gap G-3). */
  cimModels: string[];
}

export interface RecommendResult {
  catalogVersion: string;
  candidateCount: number;
  /** Tagged for a selected product, but no search written for it (tag safeguard, D-014). */
  excludedCount: number;
  top: Recommendation[];
  next: Recommendation[];
  /** Ranked after `next`, for views with room for more (the map). Up to RANKED_MAX in total. */
  more: Recommendation[];
}

// ---------- eligibility ----------

function isEligible(uc: ThinUseCase): boolean {
  if (!uc.wave) return false;
  if (EXCLUDED_CATEGORY_PREFIXES.some((pre) => uc.id.startsWith(pre))) return false;
  return true;
}

function matchingSourcetypes(index: CatalogIndex, ucId: string, product: Product): string[] {
  const sts = index.sourcetypesByUc.get(ucId) ?? [];
  return sts.filter((s) => product.sourcetypePrefixes.some((pre) => s.startsWith(pre)));
}

/** Use cases tagged for a product, split by the tag safeguard (HANDOVER.md section 6.2). */
export function candidatesForProduct(
  index: CatalogIndex,
  product: Product,
): { included: string[]; excluded: string[] } {
  const tagged = new Set<string>();
  for (const m of product.models) for (const id of index.ucsByModel.get(m) ?? []) tagged.add(id);
  const included: string[] = [];
  const excluded: string[] = [];
  for (const id of tagged) {
    const uc = index.byId.get(id);
    if (!uc || !isEligible(uc)) continue;
    if (matchingSourcetypes(index, id, product).length > 0) included.push(id);
    else excluded.push(id);
  }
  return { included: included.sort(compareIds), excluded: excluded.sort(compareIds) };
}

export function productCounts(
  index: CatalogIndex,
  products: Product[],
): Record<string, { count: number; excluded: number }> {
  const out: Record<string, { count: number; excluded: number }> = {};
  for (const prod of products) {
    const c = candidatesForProduct(index, prod);
    out[prod.id] = { count: c.included.length, excluded: c.excluded.length };
  }
  return out;
}

// ---------- scoring ----------

export function compareIds(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? -1) - (pb[i] ?? -1);
    if (d !== 0) return d;
  }
  return 0;
}

function hasCompetingSourcetype(index: CatalogIndex, ucId: string): boolean {
  return (index.sourcetypesByUc.get(ucId) ?? []).some((s) =>
    COMPETING_SOURCETYPE_PREFIXES.some((pre) => s.startsWith(pre)),
  );
}

interface Scored {
  uc: ThinUseCase;
  productId: string;
  score: number;
  enables: number;
  feed?: { sourcetype: string; count: number };
  sourcetypes: Set<string>;
}

function scoreOne(
  index: CatalogIndex,
  uc: ThinUseCase,
  product: Product,
  goal: Goal,
  maturity: Maturity,
  enablesCount: number,
): Scored {
  const goalMatch = uc.monitoringType.some((t) => GOAL_TYPES[goal].has(t)) ? GOAL_MATCH : 0;
  const pillar =
    (goal === 'threats' && (uc.splunkPillar === 'security' || uc.splunkPillar === 'both')) ||
    (goal === 'run' && (uc.splunkPillar === 'observability' || uc.splunkPillar === 'both'))
      ? PILLAR_BONUS
      : 0;
  const wave = uc.wave as Exclude<Wave, ''>;
  const score =
    goalMatch +
    pillar +
    (CRITICALITY[uc.criticality] ?? 0) +
    (WAVE_FIT[maturity][wave] ?? 0) +
    (DIFFICULTY_FIT[maturity][uc.difficulty] ?? 0) +
    Math.min(ENABLES_MAX, ENABLES_PER_UC * enablesCount) +
    (hasCompetingSourcetype(index, uc.id) ? VENDOR_FOCUS_PENALTY : 0);

  let feed: { sourcetype: string; count: number } | undefined;
  for (const s of matchingSourcetypes(index, uc.id, product)) {
    const count = index.ucsBySourcetype.get(s)?.length ?? 0;
    if (!feed || count > feed.count || (count === feed.count && s < feed.sourcetype))
      feed = { sourcetype: s, count };
  }
  return {
    uc,
    productId: product.id,
    score,
    enables: enablesCount,
    feed,
    sourcetypes: new Set(index.sourcetypesByUc.get(uc.id) ?? []),
  };
}

// ---------- recommend ----------

export function recommend(index: CatalogIndex, input: RecommendInput): RecommendResult {
  const progress = input.progress ?? {};
  const candidates = new Map<string, Product>();
  const excluded = new Set<string>();
  for (const prod of input.products) {
    const c = candidatesForProduct(index, prod);
    for (const id of c.included) if (!candidates.has(id)) candidates.set(id, prod);
    for (const id of c.excluded) excluded.add(id);
  }
  for (const id of candidates.keys()) excluded.delete(id);

  // Reverse prerequisites within the candidate set.
  const enabledBy = new Map<string, number>();
  for (const id of candidates.keys()) {
    for (const pre of index.byId.get(id)?.prerequisiteUseCases ?? []) {
      const key = pre.replace(/^UC-/, '');
      if (candidates.has(key)) enabledBy.set(key, (enabledBy.get(key) ?? 0) + 1);
    }
  }

  const pool: Scored[] = [];
  for (const [id, prod] of candidates) {
    if (progress[id] === 'live') continue;
    const uc = index.byId.get(id);
    if (!uc) continue;
    pool.push(scoreOne(index, uc, prod, input.goal, input.maturity, enabledBy.get(id) ?? 0));
  }

  const want = Math.max(VISIBLE + LOCKED, RANKED_MAX);
  const picked: Scored[] = [];
  const pickedIds = new Set<string>();
  const sharesWithPicked = (s: Scored) =>
    picked.some((p) => [...s.sourcetypes].some((x) => p.sourcetypes.has(x)));
  const better = (a: Scored, b: Scored) => {
    if (a.score !== b.score) return b.score - a.score;
    const sa = sharesWithPicked(a) ? 1 : 0;
    const sb = sharesWithPicked(b) ? 1 : 0;
    if (sa !== sb) return sb - sa;
    return compareIds(a.uc.id, b.uc.id);
  };
  const takeBest = (filter: (s: Scored) => boolean) => {
    const rest = pool.filter((s) => !pickedIds.has(s.uc.id) && filter(s)).sort(better);
    const best = rest[0];
    if (best) {
      picked.push(best);
      pickedIds.add(best.uc.id);
    }
    return best;
  };

  // 1. Product diversity: the best of each selected product, round-robin, in selection order.
  const productIds = [...new Set(input.products.map((p) => p.id))];
  if (productIds.length > 1) {
    for (const pid of productIds) {
      if (picked.length >= VISIBLE) break;
      takeBest((s) => s.productId === pid);
    }
  }
  // 2. Fill by score.
  while (picked.length < want && takeBest(() => true));

  // 3. Within the visible and locked groups, order by score (ties: id).
  const order = (a: Scored, b: Scored) => b.score - a.score || compareIds(a.uc.id, b.uc.id);
  let ordered = [...picked.slice(0, VISIBLE).sort(order), ...picked.slice(VISIBLE).sort(order)];

  // 4. Prerequisites first: a candidate prerequisite that is not live moves ahead of the use case that needs it.
  const prereqFor = new Map<string, string>();
  for (let i = 0; i < ordered.length; i++) {
    const cur = ordered[i]!;
    for (const pre of cur.uc.prerequisiteUseCases ?? []) {
      const pid = pre.replace(/^UC-/, '');
      if (!candidates.has(pid) || progress[pid] === 'live') continue;
      const at = ordered.findIndex((s) => s.uc.id === pid);
      if (at > i) {
        const [moved] = ordered.splice(at, 1);
        ordered.splice(i, 0, moved!);
        prereqFor.set(pid, cur.uc.id);
        i++;
      } else if (at === -1) {
        const s = pool.find((x) => x.uc.id === pid);
        if (s) {
          ordered.splice(i, 0, s);
          prereqFor.set(pid, cur.uc.id);
          i++;
        }
      }
    }
  }
  ordered = ordered.slice(0, want);

  const toRec = (s: Scored): Recommendation => {
    const reasons: Reason[] = [];
    if (s.uc.monitoringType.some((t) => GOAL_TYPES[input.goal].has(t)))
      reasons.push({ kind: 'goal', goal: input.goal });
    reasons.push({ kind: 'criticality', value: s.uc.criticality });
    reasons.push({ kind: 'wave', value: s.uc.wave as Exclude<Wave, ''> });
    reasons.push({ kind: 'difficulty', value: s.uc.difficulty });
    if (s.feed && s.feed.count > 1)
      reasons.push({ kind: 'feed', sourcetype: s.feed.sourcetype, count: s.feed.count });
    if (s.enables > 0) reasons.push({ kind: 'unlocks', count: s.enables });
    const forId = prereqFor.get(s.uc.id);
    if (forId) reasons.push({ kind: 'prerequisite', forId });
    return {
      id: s.uc.id,
      title: s.uc.title,
      criticality: s.uc.criticality,
      difficulty: s.uc.difficulty,
      wave: s.uc.wave as Exclude<Wave, ''>,
      productId: s.productId,
      score: s.score,
      reasons,
      feed: s.feed,
      cimModels: s.uc.cimModels ?? [],
    };
  };

  return {
    catalogVersion: index.version,
    candidateCount: candidates.size,
    excludedCount: excluded.size,
    top: ordered.slice(0, VISIBLE).map(toRec),
    next: ordered.slice(VISIBLE, VISIBLE + LOCKED).map(toRec),
    more: ordered.slice(VISIBLE + LOCKED, want).map(toRec),
  };
}

// ---------- all candidates, scored (used by the advisor) ----------

export interface ScoredCandidate {
  uc: ThinUseCase;
  productId: string;
  score: number;
  feed?: { sourcetype: string; count: number };
  sourcetypes: string[];
}

/** Every candidate for the selected products, scored like `recommend`, best first. Live ones are left out. */
export function scoredCandidates(index: CatalogIndex, input: RecommendInput): ScoredCandidate[] {
  const progress = input.progress ?? {};
  const candidates = new Map<string, Product>();
  for (const prod of input.products) {
    for (const id of candidatesForProduct(index, prod).included)
      if (!candidates.has(id)) candidates.set(id, prod);
  }
  const enabledBy = new Map<string, number>();
  for (const id of candidates.keys()) {
    for (const pre of index.byId.get(id)?.prerequisiteUseCases ?? []) {
      const key = pre.replace(/^UC-/, '');
      if (candidates.has(key)) enabledBy.set(key, (enabledBy.get(key) ?? 0) + 1);
    }
  }
  const out: ScoredCandidate[] = [];
  for (const [id, prod] of candidates) {
    if (progress[id] === 'live') continue;
    const uc = index.byId.get(id);
    if (!uc) continue;
    const s = scoreOne(index, uc, prod, input.goal, input.maturity, enabledBy.get(id) ?? 0);
    out.push({ uc, productId: s.productId, score: s.score, feed: s.feed, sourcetypes: [...s.sourcetypes] });
  }
  return out.sort((a, b) => b.score - a.score || compareIds(a.uc.id, b.uc.id));
}
