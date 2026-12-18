// The fabric: the user's ranked use cases as threads from Cisco product to outcome. Spec: docs/design/FABRIC.md.
// Rules kept here: as many threads as fit legibly on screen (D-022), one bundle; gaps are shown, not hidden.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  buildFabric,
  layoutOrder,
  litNodes,
  threadsThatFit,
  type Depth,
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
} from '../../core/map/facets';
import { pageOf } from '../../core/map/paging';
import type { Recommendation } from '../../core/recommend/engine';
import {
  appNames,
  catalog,
  details,
  loadDetail,
  mapFocusRequest,
  productLabel,
  requestNeighbors,
} from '../../state/store';
import { Icon } from '../../ui/Icon';
import { Button, Segmented } from '../../ui/primitives';
import { addonFor, searchFor } from '../advice/search';
import { cap1 } from '../labels';
import { Canvas, Legend } from './Canvas';
import { Chooser, FacetStrip } from './Facets';
import { Panel, type BundleState } from './Panel';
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
  const names = appNames.value;
  const counts = catalog.value.counts;

  const threads: ThreadInput[] = useMemo(
    () =>
      recs.map((r) => {
        const choice = searchFor(r.productId, d[r.id]?.data);
        const variant = choice?.kind === 'variant' ? choice.variant : undefined;
        const a = addonFor(choice, d[r.id]?.data);
        const draftFeed = variant?.sourcetypes[0];
        const pos = rankOf.get(r.id) ?? 0;
        return {
          ucId: r.id,
          ucTitle: r.title,
          productId: r.productId,
          productLabel: r.productId === OTHER_PRODUCT ? 'Other product' : productLabel(r.productId),
          productCount: counts?.[r.productId]?.count,
          feed: draftFeed ? { sourcetype: draftFeed, count: 0 } : r.feed,
          feedDraft: !!draftFeed,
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
    [recs, d, names, counts, rankOf, explore, bundledTotal],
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
