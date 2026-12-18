// The advisor (D-031): turns the scored candidates into a phased implementation plan for a customer
// who is new to monitoring. Pure and deterministic. Phases come from catalog data only:
// wave (crawl/walk/run), difficulty, monitoring type, prerequisites and shared data feeds.

import type { CatalogIndex } from '../catalog/index';
import type { Criticality, Difficulty, Wave } from '../catalog/types';
import { scoredCandidates, type RecommendInput, type ScoredCandidate } from '../recommend/engine';

export type PhaseId = 'visibility' | 'ahead' | 'further';

export interface PlanStep {
  id: string;
  title: string;
  phase: PhaseId;
  productId: string;
  criticality: Criticality;
  difficulty: Difficulty;
  wave: Wave;
  monitoringType: string[];
  cimModels: string[];
  feed?: { sourcetype: string; count: number };
  /** Basic visibility: is it up, is it healthy, what changed. */
  foundation: boolean;
  /** An earlier step in the plan whose data this one reuses, or that it requires. */
  buildsOn?: { id: string; why: 'same-data' | 'prerequisite' };
}

export interface Phase {
  id: PhaseId;
  steps: PlanStep[];
}

export interface Advice {
  phases: Phase[];
  /** Candidates considered: eligible use cases tagged for the selected products. */
  candidateCount: number;
}

/** Monitoring types that answer "what do I have, is it OK, what changed?" */
export const FOUNDATION_TYPES: ReadonlySet<string> = new Set([
  'Availability',
  'Fault',
  'Performance',
  'Capacity',
  'Reliability',
  'Operations',
  'Change',
  'Configuration',
  'Inventory',
]);

export const PHASE_CAP: Record<PhaseId, number> = { visibility: 6, ahead: 5, further: 5 };
const EASY: ReadonlySet<Difficulty> = new Set(['beginner', 'intermediate']);

const isFoundation = (c: ScoredCandidate) => c.uc.monitoringType.some((t) => FOUNDATION_TYPES.has(t));

export function advise(index: CatalogIndex, input: RecommendInput): Advice {
  const pool = scoredCandidates(index, input);
  const taken = new Set<string>();
  const steps: PlanStep[] = [];
  const feedsInPlan = new Set<string>();

  const toStep = (c: ScoredCandidate, phase: PhaseId): PlanStep => {
    const sts = new Set(c.sourcetypes);
    const prereqs = (c.uc.prerequisiteUseCases ?? []).map((p) => p.replace(/^UC-/, ''));
    const pre = steps.find((s) => prereqs.includes(s.id));
    const same = pre ? undefined : steps.find((s) => s.feed && sts.has(s.feed.sourcetype));
    return {
      id: c.uc.id,
      title: c.uc.title,
      phase,
      productId: c.productId,
      criticality: c.uc.criticality,
      difficulty: c.uc.difficulty,
      wave: c.uc.wave,
      monitoringType: c.uc.monitoringType,
      cimModels: c.uc.cimModels ?? [],
      feed: c.feed,
      foundation: isFoundation(c),
      buildsOn: pre
        ? { id: pre.id, why: 'prerequisite' }
        : same
          ? { id: same.id, why: 'same-data' }
          : undefined,
    };
  };
  const take = (c: ScoredCandidate, phase: PhaseId) => {
    const s = toStep(c, phase);
    steps.push(s);
    taken.add(c.uc.id);
    for (const st of c.sourcetypes) feedsInPlan.add(st);
    return s;
  };
  const reusesPlanData = (c: ScoredCandidate) => c.sourcetypes.some((st) => feedsInPlan.has(st));
  const count = (phase: PhaseId) => steps.filter((s) => s.phase === phase).length;

  const products = [...new Set(input.products.map((p) => p.id))];
  const modelsOf = new Map(input.products.map((p) => [p.id, new Set(p.models)]));
  const coveredModels = new Map<string, Set<string>>();
  const ownModels = (c: ScoredCandidate) =>
    c.uc.equipmentModels.filter((m) => modelsOf.get(c.productId)?.has(m));
  const free = (c: ScoredCandidate) => !taken.has(c.uc.id);

  /** Fill a phase product by product (round-robin), each product taking its best from `tiers` in order. */
  const fillRoundRobin = (
    phase: PhaseId,
    tiers: ((c: ScoredCandidate) => boolean)[],
    prefer?: (c: ScoredCandidate) => boolean,
  ) => {
    let progress = true;
    while (count(phase) < PHASE_CAP[phase] && progress) {
      progress = false;
      for (const pid of products) {
        if (count(phase) >= PHASE_CAP[phase]) break;
        let pick: ScoredCandidate | undefined;
        for (const tier of tiers) {
          const options = pool.filter((c) => free(c) && c.productId === pid && tier(c));
          pick = (prefer && options.find(prefer)) || options[0];
          if (pick) break;
        }
        if (pick) {
          take(pick, phase);
          progress = true;
        }
      }
    }
  };

  // Phase 1 · Get visibility. Every product you named gets a step, foundations first.
  // Round 1: one per product. Round 2: a foundation on a different kind of device (model) of the same product.
  const crawlEasy = (c: ScoredCandidate) => c.uc.wave === 'crawl' && EASY.has(c.uc.difficulty);
  const round1: ((c: ScoredCandidate) => boolean)[] = [
    (c) => crawlEasy(c) && isFoundation(c),
    crawlEasy,
    (c) => c.uc.wave === 'crawl',
    () => true,
  ];
  for (const pid of products) {
    for (const tier of round1) {
      const c = pool.find((x) => free(x) && x.productId === pid && tier(x));
      if (c) {
        take(c, 'visibility');
        coveredModels.set(pid, new Set(ownModels(c)));
        break;
      }
    }
  }
  // Then more foundations on device kinds not covered yet (e.g. Meraki MR after MS and MX), until the phase is full.
  let added = true;
  while (added && count('visibility') < PHASE_CAP.visibility) {
    added = false;
    for (const pid of products) {
      if (count('visibility') >= PHASE_CAP.visibility) break;
      const seen = coveredModels.get(pid) ?? new Set<string>();
      const c = pool.find(
        (x) =>
          free(x) &&
          x.productId === pid &&
          crawlEasy(x) &&
          isFoundation(x) &&
          ownModels(x).some((m) => !seen.has(m)),
      );
      if (c) {
        take(c, 'visibility');
        for (const m of ownModels(c)) seen.add(m);
        coveredModels.set(pid, seen);
        added = true;
      }
    }
  }

  // Fill phase 1 with more basics, product by product: foundations on data the plan already collects first.
  fillRoundRobin('visibility', [
    (c) => crawlEasy(c) && isFoundation(c) && reusesPlanData(c),
    (c) => crawlEasy(c) && isFoundation(c),
  ]);

  // Phase 2 · Get ahead: next steps on data the plan already collects (no new onboarding), crawl stage before walk,
  // product by product. A newcomer shouldn't get specialist protocol checks as step 2.
  fillRoundRobin('ahead', [
    (c) => c.uc.wave === 'crawl' && reusesPlanData(c),
    (c) => c.uc.wave === 'walk' && reusesPlanData(c),
    (c) => c.uc.wave === 'walk' || c.uc.wave === 'crawl',
  ]);

  // Phase 3 · Go further: run stage or specialist work first, then walk, then whatever is left.
  fillRoundRobin(
    'further',
    [
      (c) => c.uc.wave === 'run' || c.uc.difficulty === 'advanced' || c.uc.difficulty === 'expert',
      (c) => c.uc.wave === 'walk',
      () => true,
    ],
    reusesPlanData,
  );

  const order: PhaseId[] = ['visibility', 'ahead', 'further'];
  return {
    phases: order
      .map((id) => ({ id, steps: steps.filter((s) => s.phase === id) }))
      .filter((p) => p.steps.length),
    candidateCount: pool.length,
  };
}
