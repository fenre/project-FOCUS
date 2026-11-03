// The side panel: what the selected brick is, why it matters, and what it connects to.

import { ENDPOINTS } from '../../core/catalog/config';
import { type FabricNode } from '../../core/map/fabric';
import type { NeighborResult } from '../../core/map/neighbors';
import type { Recommendation } from '../../core/recommend/engine';
import { details, planView, selectedIndex } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { Button, Pill } from '../../ui/primitives';
import { cap1, reasonText } from '../labels';

export interface BundleState {
  from: string;
  status: 'loading' | 'ready';
  result?: NeighborResult;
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

export function Panel({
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
