// Maps the per-use-case detail record (/uc/UC-{id}/index.json) to named fields.
// The catalog uses abbreviated keys inside `fields`. This is the only place they appear (HANDOVER.md section 4).
// Internal quality-gate keys (_q*, _qg) are deliberately never mapped.

export interface RawDetail {
  id: string;
  shortId?: string;
  title: string;
  url?: string;
  category?: { id?: number; name?: string };
  subcategory?: { id?: string; name?: string };
  implementationOrdering?: { wave?: string; enabledBy?: string[] };
  fields?: Record<string, unknown>;
}

export interface UseCaseDetail {
  id: string; // "UC-5.4.8"
  shortId: string; // "5.4.8"
  title: string;
  categoryName?: string;
  subcategoryName?: string;
  plainLanguage?: string; // ge
  value?: string; // v
  criticality?: string; // c
  difficulty?: string; // f
  wave?: string; // wv
  dataSources?: string; // d
  technology?: string; // t
  primaryAddon?: { id?: number; name?: string; url?: string }; // ta_link
  requiredFields?: string; // reqf
  spl?: string; // q
  splAccelerated?: string; // qs
  implementation?: string; // m
  detailedImplementation?: string; // md
  knownFalsePositives?: string; // kfp
  visualization?: string; // z
  references?: string; // refs
  splunkVersions?: string; // sver
  status?: string; // status
  reviewed?: string; // reviewed
  enabledBy: string[];
  /** oc: what the use case achieves for the business (D-021). Absent until UCL ships the field. */
  outcome?: Outcome;
  /** qv: the same check written for one equipment model (D-043). Empty when the catalog has none. */
  variants: SplVariant[];
}

export interface SplVariant {
  model: string;
  spl?: string; // q
  splAccelerated?: string; // qs
  sourcetypes: string[];
  splunkbaseAppId?: number;
  notes?: string;
  status?: string; // "draft" until a specialist reviews it
  needsReview: boolean; // requiresSmeReview
}

export type OutcomeSource = 'ai-best-effort' | 'business-value' | 'reviewed';

export interface Outcome {
  statement: string;
  ownerRole?: string;
  valueType?: string;
  source: OutcomeSource;
  confidence?: string;
}

const OUTCOME_SOURCES: OutcomeSource[] = ['ai-best-effort', 'business-value', 'reviewed'];

/** Reads `oc` ({s, r, vt, src, conf}); also accepts long keys. Unknown or missing source counts as a draft. */
export function mapOutcome(v: unknown): Outcome | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const statement = str(o['s'] ?? o['statement']);
  if (!statement) return undefined;
  const src = str(o['src'] ?? o['source']);
  return {
    statement,
    ownerRole: str(o['r'] ?? o['ownerRole']),
    valueType: str(o['vt'] ?? o['valueType']),
    source: OUTCOME_SOURCES.includes(src as OutcomeSource) ? (src as OutcomeSource) : 'ai-best-effort',
    confidence: str(o['conf'] ?? o['confidence']),
  };
}

function str(v: unknown): string | undefined {
  if (typeof v === 'string') {
    const t = v.trim();
    return t.length ? t : undefined;
  }
  if (Array.isArray(v)) {
    const parts = v.filter((x) => typeof x === 'string' && x.trim()).map((x) => (x as string).trim());
    return parts.length ? parts.join(', ') : undefined;
  }
  return undefined;
}

export function mapDetail(raw: RawDetail): UseCaseDetail {
  const f = raw.fields ?? {};
  const shortId = raw.shortId ?? raw.id.replace(/^UC-/, '');
  const ta = f['ta_link'];
  const primaryAddon =
    ta && typeof ta === 'object'
      ? {
          id: typeof (ta as { id?: unknown }).id === 'number' ? (ta as { id: number }).id : undefined,
          name: str((ta as { name?: unknown }).name),
          url: str((ta as { url?: unknown }).url),
        }
      : undefined;
  return {
    id: raw.id.startsWith('UC-') ? raw.id : `UC-${raw.id}`,
    shortId,
    title: str(f['n']) ?? raw.title,
    categoryName: raw.category?.name,
    subcategoryName: raw.subcategory?.name,
    plainLanguage: str(f['ge']),
    value: str(f['v']),
    criticality: str(f['c']),
    difficulty: str(f['f']),
    wave: str(f['wv']) ?? str(raw.implementationOrdering?.wave),
    dataSources: str(f['d']),
    technology: str(f['t']),
    primaryAddon,
    requiredFields: str(f['reqf']),
    spl: str(f['q']),
    splAccelerated: str(f['qs']),
    implementation: str(f['m']),
    detailedImplementation: str(f['md']),
    knownFalsePositives: str(f['kfp']),
    visualization: str(f['z']),
    references: str(f['refs']),
    splunkVersions: str(f['sver']),
    status: str(f['status']),
    reviewed: str(f['reviewed']),
    enabledBy: Array.isArray(raw.implementationOrdering?.enabledBy)
      ? raw.implementationOrdering!.enabledBy!
      : [],
    outcome: mapOutcome(f['oc']),
    variants: mapVariants(f['qv']),
  };
}

function mapVariants(v: unknown): SplVariant[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (x): x is Record<string, unknown> => !!x && typeof x === 'object' && typeof x['model'] === 'string',
    )
    .map((x) => ({
      model: x['model'] as string,
      spl: str(x['q']),
      splAccelerated: str(x['qs']),
      sourcetypes: Array.isArray(x['sourcetypes'])
        ? (x['sourcetypes'] as unknown[]).filter((s): s is string => typeof s === 'string')
        : [],
      splunkbaseAppId: typeof x['splunkbaseAppId'] === 'number' ? x['splunkbaseAppId'] : undefined,
      notes: str(x['notes']),
      status: str(x['status']),
      needsReview: x['requiresSmeReview'] === true,
    }));
}
