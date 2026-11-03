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
}: {
  ranked: Recommendation[];
  initialFocus?: string | null;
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

  // When paging a bundle, one row is kept for the next "+N more".
  const bundledTotal = explore ? Math.max(0, explore.result.total - explore.planCount) : 0;
  const page = explore
    ? pageOf(explore.result.top.length, bundledTotal, Math.max(3, fit - 1), explore.page)
    : null;

  const shown = useMemo(
    () =>
      explore && page
        ? explore.result.top.slice(page.start, page.end).map(neighborToRec)
        : ranked.slice(0, fit),
    [ranked, fit, explore, page?.start, page?.end],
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

  const base = useMemo(() => buildFabric(threads, { depth, showGaps }), [threads, depth, showGaps]);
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
            showGaps,
            bundle: {
              from: bundleFrom,
              count: extra,
              sub: explore ? 'use cases · next page' : undefined,
            },
          })
        : base,
    [base, threads, depth, showGaps, bundleFrom, extra],
  );
  const lit = litNodes(fabric, focus);

  const enterExplore = () => {
    if (!focusNode || bundle?.status !== 'ready' || !bundle.result) return;
    setExplore({
      from: { id: focusNode.id, label: focusNode.label, kind: focusNode.kind },
      result: bundle.result,
      planCount: focusNode.threads.length,
      page: 0,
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (explore) exitExplore();
      else setFocus(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [explore]);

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
        <label class="toggle">
          <input
            type="checkbox"
            checked={showGaps}
            onChange={(e) => setShowGaps((e.target as HTMLInputElement).checked)}
          />
          <span class="toggle__track" aria-hidden="true" />
          Show data gaps
        </label>
        {!explore && ranked.length > recs.length && (
          <span class="fabric__count">
            Showing {recs.length} of {ranked.length}. A taller window shows more.
          </span>
        )}
        <Legend />
      </div>

      {explore && page && (
        <div class="fabric__explore" role="navigation" aria-label="Paging through bundled use cases">
          <button type="button" class="fold" onClick={exitExplore}>
            <Icon name="chevronDown" size={14} />
            Your {Math.min(fit, ranked.length)} use cases are folded · show them
          </button>
          <span class="fabric__explorewhere">
            Running on <span class={mono ? 'mpanel__mono' : undefined}>{explore.from.label}</span>:{' '}
            <strong>
              {page.start + 1}–{page.end}
            </strong>{' '}
            of {bundledTotal}
          </span>
          <span class="fabric__explorenav">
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
        </div>
      )}

      <div class="fabric__body">
        <div
          class="fabric__canvas"
          ref={canvasRef}
          onClick={(e) => e.target === e.currentTarget && setFocus(explore ? explore.from.id : null)}
        >
          <Canvas
            fabric={fabric}
            lit={lit}
            focus={focus}
            onFocus={(id) => {
              if (id === 'bundle') {
                if (explore) goPage(explore.page + 1);
                else enterExplore();
              } else setFocus(id === focus ? null : id);
            }}
          />
        </div>
        <aside class="fabric__panel" aria-live="polite" aria-label="Selected brick">
          <Panel
            key={focus ?? ''}
            node={selected}
            recs={recs}
            rankOf={rankOf}
            planIndex={planIndex}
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
  onFocus,
}: {
  fabric: Fabric;
  lit: Set<string> | null;
  focus: string | null;
  onFocus: (id: string) => void;
}) {
  const { nodeW, nodeH } = fabric;
  return (
    <div class="fabric__plane" style={{ width: `${fabric.width}px`, height: `${fabric.height}px` }}>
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
            onClick={() => onFocus(n.id)}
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
  bundle,
  onClose,
}: {
  node: FabricNode | null;
  recs: Recommendation[];
  rankOf: Map<string, number>;
  planIndex: Map<string, number>;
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
