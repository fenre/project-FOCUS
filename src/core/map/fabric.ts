// Builds the focused fabric: the user's threads from product to outcome, laid out in columns.
// Pure and deterministic. Hard limits from design/FABRIC.md: at most 3 threads and 1 bundle are ever drawn.

export type Depth = 'simple' | 'detailed';
export type ColumnId = 'product' | 'addon' | 'st' | 'cim' | 'uc' | 'kpi' | 'outcome';
export type NodeKind = ColumnId | 'bundle';

export interface ThreadInput {
  ucId: string;
  ucTitle: string;
  productId: string;
  productLabel: string;
  productCount?: number;
  feed?: { sourcetype: string; count: number };
  feedLabel?: string;
  /** The feed comes from a draft search for this product, not the catalog's index (D-043). */
  feedDraft?: boolean;
  addon?: { key: string; label: string; splunkbaseId?: number };
  cimModels: string[];
  /** Rank in the recommendation (0 = best). Rows may be grouped differently; labels use this. */
  rank?: number;
  /** Overrides the use case brick's second line (used when paging a bundle). */
  tag?: string;
  /** From the detail record's `oc` field. `draft` = AI best effort, not yet from the Business Value team. */
  outcome?: { statement: string; draft: boolean };
}

export interface FabricNode {
  id: string;
  kind: NodeKind;
  col: ColumnId;
  label: string;
  sub: string;
  /** Data the catalog does not have yet: drawn as a dashed amber brick. */
  gap: boolean;
  /** Used by more than one of the user's threads. */
  shared: boolean;
  /** Content is an AI best-effort placeholder (D-021). */
  draft?: boolean;
  threads: number[];
  x: number;
  y: number;
}

export interface FabricEdge {
  id: string;
  from: string;
  to: string;
  threads: number[];
  gap: boolean;
  bundle: boolean;
  d: string;
}

export interface FabricColumn {
  id: ColumnId;
  title: string;
  sub: string;
  x: number;
}

export interface Fabric {
  columns: FabricColumn[];
  nodes: FabricNode[];
  edges: FabricEdge[];
  width: number;
  height: number;
  nodeW: number;
  nodeH: number;
}

/** Hard ceiling, whatever the screen size (D-022). The real limit is what fits legibly. */
export const MAX_THREADS = 12;
/** Vertical space one thread needs; the map uses it to work out how many fit. */
export const ROW_PX = 78;
export const TOP_PX = 70;

/** How many threads fit in `heightPx`. Never fewer than 3. */
export function threadsThatFit(heightPx: number, depth: Depth): number {
  const cap = depth === 'detailed' ? 8 : MAX_THREADS;
  const rows = Math.floor((heightPx - TOP_PX) / ROW_PX);
  return Math.max(3, Math.min(cap, rows));
}

const COLUMNS: Record<Depth, { id: ColumnId; title: string; sub: string }[]> = {
  simple: [
    { id: 'product', title: 'You run', sub: 'your product' },
    { id: 'st', title: 'It sends', sub: 'the data feed' },
    { id: 'uc', title: 'Use case', sub: 'what you build' },
    { id: 'outcome', title: 'You get', sub: 'the outcome' },
  ],
  detailed: [
    { id: 'product', title: 'Source', sub: 'product' },
    { id: 'addon', title: 'Add-on', sub: 'how it reaches Splunk' },
    { id: 'st', title: 'Sourcetype', sub: 'what it lands as' },
    { id: 'cim', title: 'Data model', sub: 'CIM, what searches read' },
    { id: 'uc', title: 'Use case', sub: 'what it powers' },
    { id: 'kpi', title: 'Measure', sub: 'KPI on the dashboard' },
    { id: 'outcome', title: 'Outcome', sub: 'what that achieves' },
  ],
};

const GEOM: Record<Depth, { colW: number; nodeW: number }> = {
  simple: { colW: 250, nodeW: 196 },
  detailed: { colW: 152, nodeW: 136 },
};
const NODE_H = 60;
const TOP = TOP_PX;
const ROW_H = ROW_PX;
const PAD = 20;
const MIN_GAP_ROWS = 0.8;

export function buildFabric(
  threadsIn: ThreadInput[],
  opts: { depth: Depth; showGaps: boolean; bundle?: { from: string; count: number; sub?: string } },
): Fabric {
  const threads = threadsIn.slice(0, MAX_THREADS);
  const cols = COLUMNS[opts.depth];
  const { colW, nodeW } = GEOM[opts.depth];
  const colX = new Map<ColumnId, number>(cols.map((c, i) => [c.id, PAD + i * colW]));
  const has = (c: ColumnId) => colX.has(c);

  const nodes = new Map<string, Omit<FabricNode, 'x' | 'y'>>();
  const chains: string[][] = [];
  const add = (
    id: string,
    kind: NodeKind,
    col: ColumnId,
    label: string,
    sub: string,
    gap: boolean,
    t: number,
  ) => {
    const n = nodes.get(id);
    if (n) {
      if (!n.threads.includes(t)) n.threads.push(t);
    } else nodes.set(id, { id, kind, col, label, sub, gap, shared: false, threads: [t] });
    return id;
  };

  threads.forEach((th, t) => {
    const chain: string[] = [];
    chain.push(
      add(
        `product:${th.productId}`,
        'product',
        'product',
        th.productLabel,
        th.productCount !== undefined ? `${th.productCount} use cases` : '',
        false,
        t,
      ),
    );
    if (has('addon')) {
      chain.push(
        th.addon
          ? add(
              `addon:${th.addon.key}`,
              'addon',
              'addon',
              th.addon.label,
              th.addon.splunkbaseId ? `Splunkbase ${th.addon.splunkbaseId}` : '',
              false,
              t,
            )
          : add(`addon:gap:${t}`, 'addon', 'addon', 'Add-on', 'not stated in catalog', true, t),
      );
    }
    if (th.feed) {
      const label = opts.depth === 'simple' ? (th.feedLabel ?? th.feed.sourcetype) : th.feed.sourcetype;
      chain.push(
        add(
          `st:${th.feed.sourcetype}`,
          'st',
          'st',
          label,
          th.feedDraft ? 'from the draft search' : `feeds ${th.feed.count} use cases`,
          false,
          t,
        ),
      );
    } else {
      chain.push(add(`st:gap:${t}`, 'st', 'st', 'Data feed', 'not indexed', true, t));
    }
    if (has('cim')) {
      const m = th.cimModels[0];
      chain.push(
        m
          ? add(`cim:${m}`, 'cim', 'cim', m, 'CIM data model', false, t)
          : add(`cim:gap:${t}`, 'cim', 'cim', 'Not mapped', 'cimModels is empty', true, t),
      );
    }
    chain.push(
      add(
        `uc:${th.ucId}`,
        'uc',
        'uc',
        th.ucTitle,
        th.tag ??
          ((th.rank ?? t) < 3
            ? `UC-${th.ucId} · step ${(th.rank ?? t) + 1}`
            : `UC-${th.ucId} · #${(th.rank ?? t) + 1}`),
        false,
        t,
      ),
    );
    if (has('kpi')) chain.push(add(`kpi:gap:${t}`, 'kpi', 'kpi', 'Measure', 'not in catalog yet', true, t));
    if (th.outcome) {
      chain.push(
        add(
          `outcome:${th.ucId}`,
          'outcome',
          'outcome',
          th.outcome.statement,
          th.outcome.draft ? 'AI draft' : 'Outcome',
          false,
          t,
        ),
      );
      if (th.outcome.draft) nodes.get(`outcome:${th.ucId}`)!.draft = true;
    } else {
      chain.push(add(`outcome:gap:${t}`, 'outcome', 'outcome', 'Outcome', 'not in catalog yet', true, t));
    }
    chains.push(chain);
  });

  for (const n of nodes.values()) n.shared = n.threads.length > 1;

  // Rows: each node sits at the mean row of its threads; nodes in one column never overlap.
  const placed = new Map<string, FabricNode>();
  for (const c of cols) {
    const inCol = [...nodes.values()]
      .filter((n) => n.col === c.id)
      .map((n) => ({ n, want: n.threads.reduce((a, b) => a + b, 0) / n.threads.length }))
      .sort((a, b) => a.want - b.want || a.n.id.localeCompare(b.n.id));
    let prev = -Infinity;
    for (const { n, want } of inCol) {
      const row = Math.max(want, prev + MIN_GAP_ROWS);
      prev = row;
      placed.set(n.id, { ...n, x: colX.get(c.id)!, y: TOP + row * ROW_H });
    }
  }

  let maxRow = Math.max(threads.length - 1, 0);
  for (const n of placed.values()) maxRow = Math.max(maxRow, (n.y - TOP) / ROW_H);

  // One bundle at most: "+N more", always in the use case column, below the threads.
  if (opts.bundle && placed.has(opts.bundle.from)) {
    const row = Math.max(threads.length, Math.ceil(maxRow + MIN_GAP_ROWS));
    placed.set('bundle', {
      id: 'bundle',
      kind: 'bundle',
      col: 'uc',
      label: `+${opts.bundle.count} more`,
      sub: opts.bundle.sub ?? 'use cases · click to show',
      gap: false,
      shared: false,
      threads: [],
      x: colX.get('uc')!,
      y: TOP + row * ROW_H,
    });
    maxRow = Math.max(maxRow, row);
  }

  const edgeMap = new Map<string, FabricEdge>();
  const path = (a: FabricNode, b: FabricNode) => {
    const x1 = a.x + nodeW;
    const y1 = a.y + NODE_H / 2;
    const x2 = b.x;
    const y2 = b.y + NODE_H / 2;
    if (x2 < x1) {
      // bundle sits left of or under its source (e.g. from the outcome side): route from the bottom edge
      const sx = a.x + nodeW / 2;
      const sy = a.y + NODE_H;
      const ex = b.x + nodeW / 2;
      const ey = b.y;
      const my = (sy + ey) / 2;
      return `M${sx},${sy} C${sx},${my} ${ex},${my} ${ex},${ey}`;
    }
    const mx = (x1 + x2) / 2;
    return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  };
  chains.forEach((chain, t) => {
    for (let i = 0; i < chain.length - 1; i++) {
      const a = placed.get(chain[i]!)!;
      const b = placed.get(chain[i + 1]!)!;
      const id = `${a.id}>${b.id}`;
      const e = edgeMap.get(id);
      if (e) e.threads.push(t);
      else
        edgeMap.set(id, {
          id,
          from: a.id,
          to: b.id,
          threads: [t],
          gap: a.gap || b.gap,
          bundle: false,
          d: path(a, b),
        });
    }
  });
  if (placed.has('bundle') && opts.bundle) {
    const a = placed.get(opts.bundle.from)!;
    const b = placed.get('bundle')!;
    edgeMap.set('bundle', {
      id: 'bundle',
      from: a.id,
      to: 'bundle',
      threads: [],
      gap: false,
      bundle: true,
      d: path(a, b),
    });
  }

  let outNodes = [...placed.values()];
  let outEdges = [...edgeMap.values()];
  if (!opts.showGaps) {
    const gapIds = new Set(outNodes.filter((n) => n.gap).map((n) => n.id));
    outNodes = outNodes.filter((n) => !gapIds.has(n.id));
    outEdges = outEdges.filter((e) => !gapIds.has(e.from) && !gapIds.has(e.to));
  }

  return {
    columns: cols.map((c) => ({ ...c, x: colX.get(c.id)! })),
    nodes: outNodes,
    edges: outEdges,
    width: PAD * 2 + (cols.length - 1) * colW + nodeW,
    height: TOP + (maxRow + 1) * ROW_H,
    nodeW,
    nodeH: NODE_H,
  };
}

/** Node ids lit when `focus` is selected: every node on a thread that passes through it (plus the bundle). */
export function litNodes(fabric: Fabric, focus: string | null): Set<string> | null {
  if (!focus) return null;
  const f = fabric.nodes.find((n) => n.id === focus);
  if (!f) return null;
  const threads = new Set(f.threads);
  const lit = new Set<string>([focus, 'bundle']);
  for (const n of fabric.nodes) if (n.threads.some((t) => threads.has(t))) lit.add(n.id);
  return lit;
}

/** Orders ranked use cases for drawing: grouped by product, then by feed, so lines run mostly straight.
 *  Groups appear in the order of their best-ranked member. */
export function layoutOrder<T extends { productId: string; feed?: { sourcetype: string } }>(
  ranked: T[],
): T[] {
  const first = (key: (x: T) => string) => {
    const m = new Map<string, number>();
    ranked.forEach((x, i) => {
      const k = key(x);
      if (!m.has(k)) m.set(k, i);
    });
    return m;
  };
  const prod = first((x) => x.productId);
  const feed = first((x) => `${x.productId}|${x.feed?.sourcetype ?? ''}`);
  const rank = new Map(ranked.map((x, i) => [x, i]));
  return [...ranked].sort(
    (a, b) =>
      prod.get(a.productId)! - prod.get(b.productId)! ||
      feed.get(`${a.productId}|${a.feed?.sourcetype ?? ''}`)! -
        feed.get(`${b.productId}|${b.feed?.sourcetype ?? ''}`)! ||
      rank.get(a)! - rank.get(b)!,
  );
}
