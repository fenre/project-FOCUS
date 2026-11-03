// The fabric: the user's ranked use cases as threads from Cisco product to outcome. Spec: docs/design/FABRIC.md.
// Rules kept here: as many threads as fit legibly on screen (D-022), one bundle; gaps are shown, not hidden.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ENDPOINTS } from '../../core/catalog/config';
import {
  buildFabric,
  layoutOrder,
  litNodes,
  threadsThatFit,
  type Depth,
  type Fabric,
  type FabricNode,
  type ThreadInput,
} from '../../core/map/fabric';
import type { NeighborItem, NeighborQuery, NeighborResult } from '../../core/map/neighbors';
import {
  applyFacets,
  facetCounts,
  FACET_GROUPS,
  needsChooser,
  type FacetFilters,
  type FacetGroup,
  type FacetValue,
} from '../../core/map/facets';
import { pageOf } from '../../core/map/paging';
import type { Recommendation } from '../../core/recommend/engine';
import {
  catalog,
  details,
  loadDetail,
  mapFocusRequest,
  planView,
  productLabel,
  requestNeighbors,
  selectedIndex,
} from '../../state/store';
import { Icon } from '../../ui/Icon';
import { Button, Pill, Segmented } from '../../ui/primitives';
import { cap1, reasonText } from '../labels';

interface BundleState {
  from: string;
  status: 'loading' | 'ready';
  result?: NeighborResult;
}

/** Paging through a bundle (D-027): the user's threads are folded away while this is set. */
interface ExploreState {
  from: { id: string; label: string; kind: FabricNode['kind'] };
  result: NeighborResult;
  /** Use cases through the source that are in the user's ranked set (not part of the bundle). */
  planCount: number;
  page: number;
  /** Facet slice being paged (iteration 04). */
  filters: FacetFilters;
  /** Showing the "choose before you expand" view instead of threads. */
  choosing: boolean;
}

const OTHER_PRODUCT = 'other';

function neighborToRec(n: NeighborItem): Recommendation {
  return {
    id: n.id,
    title: n.title,
    criticality: n.criticality,
    difficulty: n.difficulty,
    wave: n.wave as Recommendation['wave'],
    productId: n.productId ?? OTHER_PRODUCT,
    score: 0,
    reasons: [],
    feed: n.feed,
    cimModels: n.cimModels,
  };
}

export function FabricMap({
  ranked,
  initialFocus,
  onOpen,
}: {
  ranked: Recommendation[];
  initialFocus?: string | null;
  /** When set, "Open details" calls this (e.g. back to the step in the plan) instead of the list view. */
  onOpen?: (id: string) => void;
}) {
  const [depth, setDepth] = useState<Depth>('simple');
  const [explore, setExplore] = useState<ExploreState | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [roomPx, setRoomPx] = useState(0);

  // How many threads fit: measured from the canvas top to the bottom of the window.
  useLayoutEffect(() => {
    const measure = () => {
      const top = canvasRef.current?.getBoundingClientRect().top ?? 300;
      setRoomPx(window.innerHeight - top - 24);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [explore !== null]);
  const fit = threadsThatFit(roomPx, depth);
  // Simple is for sellers and SEs (D-019, D-029): fewer choices, best first, "Narrow down" on criticality only.
  const simple = depth === 'simple';

  // When paging a bundle, one row is kept for the next "+N more".
  const per = Math.max(3, fit - 1);
  const bundledTotal = explore ? Math.max(0, explore.result.total - explore.planCount) : 0;
  const filtered = useMemo(
    () => (explore ? applyFacets(explore.result.top, explore.filters) : []),
    [explore?.result, explore?.filters],
  );
  const hasFilter = !!explore && Object.values(explore.filters).some(Boolean);
  const sliceTotal = hasFilter ? filtered.length : bundledTotal;
  const page = explore ? pageOf(filtered.length, sliceTotal, per, explore.page) : null;
  const facets = useMemo(
    () => (explore ? facetCounts(explore.result.top, explore.filters) : null),
    [explore?.result, explore?.filters],
  );

  const shown = useMemo(
    () =>
      explore && page
        ? explore.choosing
          ? []
          : filtered.slice(page.start, page.end).map(neighborToRec)
        : ranked.slice(0, fit),
    [ranked, fit, explore?.choosing, filtered, page?.start, page?.end],
  );
  // Drawn grouped by product and feed; `rankOf` keeps the order for labels.
  const recs = useMemo(() => layoutOrder(shown), [shown]);
  const rankOf = useMemo(
    () => new Map(shown.map((r, i) => [r.id, (page?.start ?? 0) + i])),
    [shown, page?.start],
  );
  const planIndex = useMemo(() => new Map(ranked.map((r, i) => [r.id, i])), [ranked]);

  useEffect(() => {
    for (const r of recs) loadDetail(r.id);
  }, [recs]);

  const [showGaps, setShowGaps] = useState(true);
  const [focus, setFocus] = useState<string | null>(() => {
    const req = mapFocusRequest.peek();
    mapFocusRequest.value = null;
    return req ?? initialFocus ?? null;
  });
  const [bundle, setBundle] = useState<BundleState | null>(null);
  const d = details.value;
  const counts = catalog.value.counts;

  const threads: ThreadInput[] = useMemo(
    () =>
      recs.map((r) => {
        const a = d[r.id]?.data?.primaryAddon;
        const pos = rankOf.get(r.id) ?? 0;
        return {
          ucId: r.id,
          ucTitle: r.title,
          productId: r.productId,
          productLabel: r.productId === OTHER_PRODUCT ? 'Other product' : productLabel(r.productId),
          productCount: counts?.[r.productId]?.count,
          feed: r.feed,
          addon: a?.name
            ? { key: a.id ? `sb${a.id}` : a.name, label: a.name, splunkbaseId: a.id }
            : undefined,
          cimModels: r.cimModels,
          rank: pos,
          tag: explore ? `UC-${r.id} · ${pos + 1} of ${bundledTotal}` : undefined,
          outcome: d[r.id]?.data?.outcome
            ? {
                statement: d[r.id]!.data!.outcome!.statement,
                draft: d[r.id]!.data!.outcome!.source === 'ai-best-effort',
              }
            : undefined,
        };
      }),
    [recs, d, counts, rankOf, explore, bundledTotal],
  );

  const gapsOn = simple || showGaps;
  const base = useMemo(() => buildFabric(threads, { depth, showGaps: gapsOn }), [threads, depth, gapsOn]);
  const focusNode = base.nodes.find((n) => n.id === focus) ?? null;
  const shownIds = recs.map((r) => r.id);
  const selectedProducts = useMemo(() => [...new Set(ranked.map((r) => r.productId))], [ranked]);

  // The "+N more" count for the selected brick, fetched from the Worker. Not while paging.
  useEffect(() => {
    if (explore) return;
    const q = focusNode ? queryFor(focusNode, threads) : null;
    if (!q || !focusNode) {
      setBundle(null);
      return;
    }
    let live = true;
    setBundle({ from: focusNode.id, status: 'loading' });
    void requestNeighbors(q, shownIds, 500, selectedProducts).then((result) => {
      if (live && result) setBundle({ from: focusNode.id, status: 'ready', result });
    });
    return () => {
      live = false;
    };
  }, [focusNode?.id, threads, explore !== null]);

  const [hover, setHover] = useState<string | null>(null);
  const supernode =
    !simple && !explore && bundle?.status === 'ready' && bundle.result && focusNode
      ? needsChooser(bundle.result.total - focusNode.threads.length, per)
      : false;
  const extra = explore
    ? (page?.remainingTotal ?? 0)
    : bundle?.status === 'ready' && bundle.result && focusNode
      ? bundle.result.total - focusNode.threads.length
      : 0;
  const bundleFrom = explore ? explore.from.id : bundle?.from;
  const fabric = useMemo(
    () =>
      extra > 0 && bundleFrom
        ? buildFabric(threads, {
            depth,
            showGaps: gapsOn,
            bundle: {
              from: bundleFrom,
              count: extra,
              sub: explore ? 'use cases · next page' : supernode ? 'use cases · choose a slice' : undefined,
            },
          })
        : base,
    [base, threads, depth, gapsOn, bundleFrom, extra, supernode],
  );
  const preview = !focus && hover ? hover : null;
  const lit = litNodes(fabric, focus ?? preview);

  const enterExplore = () => {
    if (!focusNode || bundle?.status !== 'ready' || !bundle.result) return;
    const total = bundle.result.total - focusNode.threads.length;
    setExplore({
      from: { id: focusNode.id, label: focusNode.label, kind: focusNode.kind },
      result: bundle.result,
      planCount: focusNode.threads.length,
      page: 0,
      filters: {},
      choosing: !simple && needsChooser(total, per),
    });
  };
  const exitExplore = () => {
    const from = explore?.from.id ?? null;
    setExplore(null);
    setFocus(from);
  };
  const goPage = (p: number) => {
    if (!explore || !page) return;
    setExplore({ ...explore, page: Math.min(Math.max(0, p), page.pages - 1) });
    setFocus(explore.from.id);
  };
  const pickSlice = (filters: FacetFilters) => {
    if (!explore) return;
    setExplore({ ...explore, filters, page: 0, choosing: false });
    setFocus(explore.from.id);
  };
  const toggleFacet = (g: FacetGroup, value: string) => {
    if (!explore) return;
    pickSlice({ ...explore.filters, [g]: explore.filters[g] === value ? undefined : value });
  };
  const backToChooser = () => explore && setExplore({ ...explore, choosing: true });
  const largeBundle = !!explore && !simple && needsChooser(bundledTotal, per);
  const closeChooser = () => explore && setExplore({ ...explore, choosing: false });

  // Simple only narrows by criticality: drop other facets when switching down.
  useEffect(() => {
    if (!simple || !explore) return;
    if (explore.filters.wave || explore.filters.type) {
      setExplore({ ...explore, filters: { criticality: explore.filters.criticality }, page: 0 });
    }
  }, [simple]);

  // Keys read the latest state through a ref, so quick repeated presses never hit a stale closure.
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandler.current = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') {
      // One level back at a time (Cambridge Intelligence: reversible navigation).
      if (explore && explore.choosing && simple) closeChooser();
      else if (explore && !explore.choosing && largeBundle) backToChooser();
      else if (explore) exitExplore();
      else setFocus(null);
    } else if (e.key === '+' || e.key === '=') setDepth('detailed');
    else if (e.key === '-' || e.key === '_') setDepth('simple');
    else if (explore && !explore.choosing && e.key === 'ArrowRight') goPage(explore.page + 1);
    else if (explore && !explore.choosing && e.key === 'ArrowLeft') goPage(explore.page - 1);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (focus && !fabric.nodes.some((n) => n.id === focus)) setFocus(explore ? explore.from.id : null);
  }, [fabric, focus]);

  const selected = fabric.nodes.find((n) => n.id === focus) ?? null;
  const mono = explore && (explore.from.kind === 'st' || explore.from.kind === 'cim');

  return (
    <div class="fabric">
      <div class="fabric__bar">
        <Segmented
          label="Map depth"
          role="group"
          value={depth}
          onChange={(v) => setDepth(v as Depth)}
          items={[
            { id: 'simple', label: 'Simple' },
            { id: 'detailed', label: 'Detailed' },
          ]}
        />
        {!simple && (
          <label class="toggle">
            <input
              type="checkbox"
              checked={showGaps}
              onChange={(e) => setShowGaps((e.target as HTMLInputElement).checked)}
            />
            <span class="toggle__track" aria-hidden="true" />
            Show data gaps
          </label>
        )}
        {!explore && ranked.length > recs.length && (
          <span class="fabric__count">
            Showing {recs.length} of {ranked.length}. A taller window shows more.
          </span>
        )}
        <Legend />
      </div>

      {explore && page && (
        <div class="fabric__explore" role="navigation" aria-label="Exploring bundled use cases">
          <ol class="crumbs">
            <li>
              <button type="button" class="fold" onClick={exitExplore}>
                <Icon name="chevronDown" size={14} />
                Your {Math.min(fit, ranked.length)} use cases
                <span class="crumbs__hint">folded · show them</span>
              </button>
            </li>
            <li>
              {largeBundle && !explore.choosing ? (
                <button type="button" class="crumbs__link" onClick={backToChooser}>
                  <span class={mono ? 'mpanel__mono' : undefined}>{explore.from.label}</span> · {bundledTotal}
                </button>
              ) : (
                <span>
                  <span class={mono ? 'mpanel__mono' : undefined}>{explore.from.label}</span> · {bundledTotal}
                </span>
              )}
            </li>
            {!explore.choosing && (
              <li class="crumbs__here" aria-current="page">
                <span>
                  {hasFilter
                    ? FACET_GROUPS.map((g) => explore.filters[g])
                        .filter(Boolean)
                        .map((v) => cap1(v!))
                        .join(' · ')
                    : 'All'}
                  : <strong>{page.end > 0 ? `${page.start + 1}–${page.end}` : '0'}</strong> of {sliceTotal}
                </span>
              </li>
            )}
          </ol>
          {!explore.choosing && (
            <span class="fabric__explorenav">
              {simple && (
                <Button variant="outlined" icon="search" onClick={backToChooser}>
                  {explore.filters.criticality ? 'Change' : 'Narrow down'}
                </Button>
              )}
              <Button
                variant="quiet"
                icon="chevronLeft"
                disabled={explore.page === 0}
                onClick={() => goPage(explore.page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="quiet"
                iconAfter="arrowRight"
                disabled={page.remaining === 0}
                onClick={() => goPage(explore.page + 1)}
              >
                Next
              </Button>
            </span>
          )}
          {!simple && !explore.choosing && facets && (
            <FacetStrip facets={facets} filters={explore.filters} onToggle={toggleFacet} />
          )}
        </div>
      )}

      <div class="fabric__body">
        <div
          class="fabric__canvas"
          ref={canvasRef}
          onClick={(e) => e.target === e.currentTarget && setFocus(explore ? explore.from.id : null)}
        >
          {explore?.choosing && facets ? (
            <Chooser
              label={explore.from.label}
              mono={!!mono}
              total={bundledTotal}
              facets={facets}
              groups={simple ? ['criticality'] : FACET_GROUPS}
              simple={simple}
              onPick={(g, v) => pickSlice({ [g]: v })}
              onAll={() => pickSlice({})}
            />
          ) : (
            <Canvas
              fabric={fabric}
              lit={lit}
              focus={focus}
              preview={!!preview}
              onHover={setHover}
              onFocus={(id) => {
                if (id === 'bundle') {
                  if (explore) goPage(explore.page + 1);
                  else enterExplore();
                } else setFocus(id === focus ? null : id);
              }}
            />
          )}
        </div>
        <aside class="fabric__panel" aria-live="polite" aria-label="Selected brick">
          <Panel
            key={focus ?? ''}
            node={selected}
            recs={recs}
            rankOf={rankOf}
            planIndex={planIndex}
            onOpen={onOpen}
            bundle={explore ? null : bundle}
            onClose={() => setFocus(explore ? explore.from.id : null)}
          />
        </aside>
      </div>
    </div>
  );
}

function queryFor(n: FabricNode, threads: ThreadInput[]): NeighborQuery | null {
  if (n.gap) return null;
  if (n.kind === 'product') return { kind: 'product', productId: n.id.slice('product:'.length) };
  if (n.kind === 'st') return { kind: 'sourcetype', sourcetype: n.id.slice('st:'.length) };
  if (n.kind === 'addon') {
    const t = threads.find((x) => x.addon && `addon:${x.addon.key}` === n.id);
    return t?.addon ? { kind: 'addon', splunkbaseId: t.addon.splunkbaseId, name: t.addon.label } : null;
  }
  return null;
}

function Canvas({
  fabric,
  lit,
  focus,
  preview,
  onHover,
  onFocus,
}: {
  fabric: Fabric;
  lit: Set<string> | null;
  focus: string | null;
  preview: boolean;
  onHover: (id: string | null) => void;
  onFocus: (id: string) => void;
}) {
  const { nodeW, nodeH } = fabric;
  return (
    <div
      class={preview ? 'fabric__plane fabric__plane--preview' : 'fabric__plane'}
      style={{ width: `${fabric.width}px`, height: `${fabric.height}px` }}
      onPointerLeave={() => onHover(null)}
    >
      {fabric.columns.map((c) => (
        <div class="fabric__col" key={c.id} style={{ left: `${c.x}px`, width: `${nodeW}px` }}>
          <span class="fabric__coltitle">{c.title}</span>
          <span class="fabric__colsub">{c.sub}</span>
        </div>
      ))}
      <svg class="fabric__edges" width={fabric.width} height={fabric.height} aria-hidden="true">
        {fabric.edges.map((e) => {
          const on = !lit || (lit.has(e.from) && lit.has(e.to));
          const cls = [
            'edge',
            e.gap && 'edge--gap',
            e.bundle && 'edge--bundle',
            lit && on && 'edge--lit',
            lit && !on && 'edge--dim',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <g key={e.id} class={cls}>
              <path class="edge__base" d={e.d} />
              {!e.gap && on && <path class="edge__flow" d={e.d} />}
            </g>
          );
        })}
      </svg>
      {fabric.nodes.map((n) => {
        const dim = lit && !lit.has(n.id);
        const cls = [
          'brick',
          `brick--${n.kind}`,
          n.gap && 'brick--gap',
          n.shared && 'brick--shared',
          n.draft && 'brick--draft',
          dim && 'brick--dim',
          focus === n.id && 'brick--focus',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <button
            type="button"
            key={n.id}
            class={cls}
            data-node={n.id}
            aria-pressed={focus === n.id ? 'true' : 'false'}
            style={{ left: `${n.x}px`, top: `${n.y}px`, width: `${nodeW}px`, height: `${nodeH}px` }}
            title={`${n.label} · ${n.sub}`}
            aria-label={`${n.label}, ${n.sub}${n.shared ? ', shared' : ''}`}
            onClick={() => onFocus(n.id)}
            onPointerEnter={() => onHover(n.id)}
            onFocus={() => onHover(n.id)}
            onBlur={() => onHover(null)}
          >
            <span
              class={n.kind === 'st' || n.kind === 'cim' ? 'brick__label brick__label--mono' : 'brick__label'}
            >
              {n.label}
            </span>
            <span class="brick__sub">
              {n.shared && <span class="brick__chip">Shared</span>}
              {n.sub}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Legend() {
  return (
    <div class="legend" aria-label="Legend">
      <span class="legend__item">
        <span class="legend__swatch legend__swatch--flow" /> Data flow
      </span>
      <span class="legend__item">
        <span class="legend__swatch legend__swatch--shared" /> Shared brick
      </span>
      <span class="legend__item">
        <span class="legend__swatch legend__swatch--gap" /> Not in catalog yet
      </span>
    </div>
  );
}

const GAP_TEXT: Record<string, { title: string; body: string; ref: string }> = {
  outcome: {
    title: 'Outcome not in the catalog yet',
    body: 'The open catalog does not yet say what this use case achieves for the business. Project FOCUS will not guess it.',
    ref: 'G-1',
  },
  kpi: {
    title: 'Measure not in the catalog yet',
    body: 'The open catalog does not yet name the KPI this use case puts on a dashboard.',
    ref: 'G-2',
  },
  cim: {
    title: 'No data model mapped',
    body: 'This use case has no CIM data model in the catalog, so its search reads the raw sourcetype.',
    ref: 'G-3',
  },
  addon: {
    title: 'Add-on not stated',
    body: 'The catalog entry does not name the add-on that collects this data.',
    ref: 'G-4',
  },
  st: {
    title: 'No sourcetype indexed',
    body: 'The catalog does not index a sourcetype for this use case.',
    ref: '',
  },
};

function Panel({
  node,
  recs,
  rankOf,
  planIndex,
  onOpen,
  bundle,
  onClose,
}: {
  node: FabricNode | null;
  recs: Recommendation[];
  rankOf: Map<string, number>;
  planIndex: Map<string, number>;
  onOpen?: (id: string) => void;
  bundle: BundleState | null;
  onClose: () => void;
}) {
  if (!node) {
    return (
      <div class="mpanel">
        <span class="eyebrow">How to read this</span>
        <h3 class="mpanel__title">Your use cases, end to end</h3>
        <p>
          Each line is one recommended use case, ranked (#1 is the best place to start): the Cisco product you
          run, the data it sends to Splunk, what you build on it, and what you get.
        </p>
        <p>Select any brick to trace it. Bricks with a cyan outline serve more than one of your use cases.</p>
        <p class="mpanel__note">
          Dashed amber bricks are data the open catalog doesn't have yet. They're logged, not guessed.
        </p>
        <details class="mpanel__keys">
          <summary>Keyboard shortcuts</summary>
          <kbd>+</kbd>/<kbd>−</kbd> more or less detail · <kbd>←</kbd>/<kbd>→</kbd> pages · <kbd>Esc</kbd> one
          step back
        </details>
      </div>
    );
  }

  const steps = node.threads.map((t) => recs[t]).filter((r): r is Recommendation => !!r);
  const head = (eyebrow: string) => (
    <div class="mpanel__head">
      <span class="eyebrow">{eyebrow}</span>
      <button type="button" class="iconbtn" aria-label="Clear selection" onClick={onClose}>
        <Icon name="close" size={14} />
      </button>
    </div>
  );

  if (node.gap) {
    const g = GAP_TEXT[node.col] ?? GAP_TEXT.outcome!;
    return (
      <div class="mpanel">
        {head('Data gap')}
        <h3 class="mpanel__title">{g.title}</h3>
        <p>{g.body}</p>
        {g.ref && (
          <p class="mpanel__note">
            Logged as {g.ref} in the proposals for the open catalog. When it lands there, this brick fills in.
          </p>
        )}
        <InPlan steps={steps} rankOf={rankOf} />
      </div>
    );
  }

  if (node.kind === 'outcome') {
    const r = steps[0];
    const oc = r ? details.value[r.id]?.data?.outcome : undefined;
    return (
      <div class="mpanel">
        {head('Outcome')}
        <h3 class="mpanel__title">{node.label}</h3>
        {oc?.ownerRole && <p>Who cares: {oc.ownerRole}</p>}
        {oc?.valueType && (
          <div class="why__reasons">
            <Pill kind="plain">{cap1(oc.valueType.replace(/-/g, ' '))}</Pill>
          </div>
        )}
        {oc?.source === 'ai-best-effort' && (
          <p class="mpanel__note">
            AI draft, written as a best-effort placeholder. It will be replaced by the Business Value team's
            version.
          </p>
        )}
        <InPlan steps={steps} rankOf={rankOf} />
      </div>
    );
  }

  if (node.kind === 'uc') {
    const r = steps[0];
    const det = r ? details.value[r.id]?.data : undefined;
    return (
      <div class="mpanel">
        {head(`Use case · #${(r ? (rankOf.get(r.id) ?? 0) : 0) + 1}`)}
        <h3 class="mpanel__title">{node.label}</h3>
        {det?.plainLanguage && <p>{det.plainLanguage}</p>}
        {r && (
          <div class="why__reasons">
            {r.reasons.map((x) => (
              <Pill kind="plain" key={JSON.stringify(x)}>
                {reasonText(x)}
              </Pill>
            ))}
          </div>
        )}
        <div class="mpanel__actions">
          {r && planIndex.has(r.id) ? (
            <Button
              variant="primary"
              iconAfter="arrowRight"
              onClick={() => {
                if (onOpen) return onOpen(r.id);
                selectedIndex.value = planIndex.get(r.id) ?? 0;
                planView.value = 'list';
              }}
            >
              Open details
            </Button>
          ) : (
            r && (
              <a
                class="btn btn--outlined"
                href={ENDPOINTS.page(r.id)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in catalog
                <Icon name="external" size={14} />
              </a>
            )
          )}
        </div>
      </div>
    );
  }

  const eyebrow =
    { product: 'You run', addon: 'Add-on', st: 'Data feed', cim: 'Data model' }[node.kind as string] ?? '';
  const total = bundle?.status === 'ready' ? bundle.result?.total : undefined;
  return (
    <div class="mpanel">
      {head(eyebrow)}
      <h3
        class={
          node.kind === 'st' || node.kind === 'cim' ? 'mpanel__title mpanel__title--mono' : 'mpanel__title'
        }
      >
        {node.label}
      </h3>
      {node.shared && (
        <p class="mpanel__shared">
          <span class="brick__chip">Shared</span> Onboard once: it serves {node.threads.length} use cases on
          this map.
        </p>
      )}
      {node.kind === 'cim' && <p>Searches read this CIM data model, so any source mapped to it works.</p>}
      {total !== undefined && (
        <p class="mpanel__stat">
          <strong>{total}</strong> use cases in the catalog run on it
        </p>
      )}
      {bundle?.status === 'loading' && <p class="mpanel__note">Counting…</p>}
      <InPlan steps={steps} rankOf={rankOf} />
      {bundle?.result && bundle.result.top.length > 0 && (
        <>
          <h4 class="mpanel__sub">Next ones it unlocks</h4>
          <NeighborList items={bundle.result.top.slice(0, 3)} />
        </>
      )}
    </div>
  );
}

function InPlan({ steps, rankOf }: { steps: Recommendation[]; rankOf: Map<string, number> }) {
  if (steps.length === 0) return null;
  return (
    <>
      <h4 class="mpanel__sub">On this map</h4>
      <ul class="mpanel__list">
        {steps.map((r) => (
          <li key={r.id}>
            <span class="mpanel__step">{(rankOf.get(r.id) ?? 0) + 1}</span>
            {r.title}
          </li>
        ))}
      </ul>
    </>
  );
}

function NeighborList({ items }: { items: NeighborResult['top'] }) {
  return (
    <ul class="mpanel__list">
      {items.map((x) => (
        <li key={x.id}>
          <a href={ENDPOINTS.page(x.id)} target="_blank" rel="noopener noreferrer">
            {x.title}
          </a>
          <span class="mpanel__meta">
            {cap1(x.criticality)} · {cap1(x.wave)} · UC-{x.id}
          </span>
        </li>
      ))}
    </ul>
  );
}

const GROUP_LABEL: Record<FacetGroup, string> = {
  criticality: 'Criticality',
  wave: 'Stage',
  type: 'Type',
};

/** "Choose before you expand" (Linkurious Selective Expand): a slice with counts, then pages. */
function Chooser({
  label,
  mono,
  total,
  facets,
  groups,
  simple,
  onPick,
  onAll,
}: {
  label: string;
  mono: boolean;
  total: number;
  facets: Record<FacetGroup, FacetValue[]>;
  groups: FacetGroup[];
  simple: boolean;
  onPick: (g: FacetGroup, value: string) => void;
  onAll: () => void;
}) {
  return (
    <div class="chooser" role="group" aria-label="Choose a slice to explore">
      <div class="chooser__head">
        <h3>
          <span class={mono ? 'mpanel__mono' : undefined}>{label}</span> runs {total} more use cases
        </h3>
        <p>
          {simple
            ? 'Narrow down by how critical they are, or see them all, best first.'
            : "That's a lot to page through. Pick a slice to explore, or see them all, best first."}
        </p>
        <Button variant="primary" iconAfter="arrowRight" onClick={onAll}>
          Show all {total}, best first
        </Button>
      </div>
      <div class="chooser__groups">
        {groups
          .filter((g) => facets[g].length > 1)
          .map((g) => {
            const max = Math.max(1, ...facets[g].map((v) => v.count));
            return (
              <div class="chooser__group" key={g}>
                <h4>{GROUP_LABEL[g]}</h4>
                {facets[g].map((v) => (
                  <button type="button" class="chooser__row" key={v.value} onClick={() => onPick(g, v.value)}>
                    <span class="chooser__name">{cap1(v.value)}</span>
                    <span class="chooser__bar" aria-hidden="true">
                      <span style={{ width: `${(v.count / max) * 100}%` }} />
                    </span>
                    <span class="chooser__count">{v.count}</span>
                  </button>
                ))}
              </div>
            );
          })}
      </div>
    </div>
  );
}

/** Facets with counts while paging (Graphistry histograms, SSE): toggle one value per group. */
function FacetStrip({
  facets,
  filters,
  onToggle,
}: {
  facets: Record<FacetGroup, FacetValue[]>;
  filters: FacetFilters;
  onToggle: (g: FacetGroup, value: string) => void;
}) {
  return (
    <div class="facets" role="group" aria-label="Filter the bundled use cases">
      {FACET_GROUPS.filter((g) => facets[g].length > 1 || filters[g]).map((g) => (
        <span class="facets__group" key={g}>
          <span class="facets__label">{GROUP_LABEL[g]}</span>
          {facets[g].map((v) => (
            <button
              type="button"
              key={v.value}
              class="facet"
              aria-pressed={filters[g] === v.value ? 'true' : 'false'}
              disabled={v.count === 0 && filters[g] !== v.value}
              onClick={() => onToggle(g, v.value)}
            >
              {cap1(v.value)} <span class="facet__count">{v.count}</span>
            </button>
          ))}
        </span>
      ))}
    </div>
  );
}
