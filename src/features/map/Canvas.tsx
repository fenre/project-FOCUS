// The map's drawing surface: bricks, edges, column headers and the legend. No state of its own.

import { type Fabric } from '../../core/map/fabric';

export function Canvas({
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

export function Legend() {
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
