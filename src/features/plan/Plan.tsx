import { useEffect, useState } from 'preact/hooks';
import { ENDPOINTS } from '../../core/catalog/config';
import type { Recommendation } from '../../core/recommend/engine';
import { navigate } from '../../state/router';
import {
  advice,
  catalog,
  details,
  loadDetail,
  mapFocusRequest,
  plan,
  planView,
  productLabel,
  requestPlan,
  selectedIndex,
  startCatalog,
} from '../../state/store';
import { Icon } from '../../ui/Icon';
import { Banner, Button, Pill, Segmented, Skeleton } from '../../ui/primitives';
import { FabricMap } from '../map/Map';
import { AdvicePlan } from '../advice/Advice';
import { cap1, GOAL_SHORT, MATURITY_SHORT, reasonText } from '../labels';
import { Markdown, loadRenderer, splitInlineSteps } from './Markdown';

export function Plan() {
  const p = plan.value;

  useEffect(() => {
    if (p.status === 'idle') navigate('start', { replace: true });
    void loadRenderer();
  }, [p.status]);

  if (p.status === 'idle') return null;

  const inputs = p.inputs;
  const chips = inputs
    ? [...inputs.productIds.map(productLabel), GOAL_SHORT[inputs.goal]!, MATURITY_SHORT[inputs.maturity]!]
    : [];
  const result = p.result;
  // One ranked set for both views (D-022, iteration 03): the list and the map show the same use cases.
  const ranked = result ? [...result.top, ...result.next, ...result.more] : [];
  // The map explains the plan (D-031): when the plan is ready, the map draws its steps in plan order.
  const a = advice.value;
  const planSteps: Recommendation[] =
    a.status === 'ready' && a.result
      ? a.result.phases.flatMap((ph) =>
          ph.steps.map((s) => ({
            id: s.id,
            title: s.title,
            criticality: s.criticality,
            difficulty: s.difficulty,
            wave: s.wave as Recommendation['wave'],
            productId: s.productId,
            score: 0,
            reasons: [],
            feed: s.feed,
            cimModels: s.cimModels,
          })),
        )
      : [];
  const mapSet = planSteps.length ? planSteps : ranked;
  // All three views show the same steps (D-031). Reasons come from the recommender where a step overlaps.
  const reasonsOf = new Map(ranked.map((r) => [r.id, r.reasons]));
  const listSet = planSteps.length
    ? planSteps.map((s) => ({ ...s, reasons: reasonsOf.get(s.id) ?? [] }))
    : ranked;
  const top3 = listSet.slice(0, 3);
  const view = planView.value;
  const openStep = (id: string) => {
    planView.value = 'advice';
    requestAnimationFrame(() => {
      const el = document.querySelector(`.step[data-uc="${id}"]`);
      const phase = el?.closest('details');
      if (phase) phase.open = true;
      el?.scrollIntoView({ block: 'center' });
      el?.classList.add('step--flash');
      setTimeout(() => el?.classList.remove('step--flash'), 1600);
    });
  };
  const seeWhy = (id: string) => {
    mapFocusRequest.value = `uc:${id}`;
    planView.value = 'map';
  };

  return (
    <div class="plan">
      <div class="plan__head">
        <button type="button" class="btn btn--ghost" onClick={() => navigate('start')}>
          <Icon name="chevronLeft" size={14} />
          Change selection
        </button>
        <div class="plan__titlerow">
          <h1>{view === 'advice' ? 'Your plan' : view === 'map' ? 'Why this order' : 'Technical details'}</h1>
          <Segmented
            label="View"
            value={view}
            onChange={(v) => (planView.value = v as 'advice' | 'map' | 'list')}
            items={[
              { id: 'advice', label: 'Plan', icon: 'check' },
              { id: 'map', label: 'Map', icon: 'fabric' },
              { id: 'list', label: 'Details', icon: 'list' },
            ]}
          />
        </div>
        <div class="plan__chips">
          {chips.map((c) => (
            <Pill kind="tag" key={c}>
              {c}
            </Pill>
          ))}
        </div>
      </div>

      {catalog.value.status === 'error' && (
        <Banner
          tone="error"
          action={
            <Button
              variant="quiet"
              icon="retry"
              onClick={() => {
                startCatalog();
                void requestPlan();
              }}
            >
              Retry
            </Button>
          }
        >
          Can't reach the FOCUS catalog right now.
        </Banner>
      )}

      {p.status === 'error' && (
        <Banner tone="error">Something went wrong while picking your use cases: {p.error}</Banner>
      )}

      {view === 'advice' && p.status !== 'error' && (
        <AdvicePlan onSeeWhy={seeWhy} productIds={inputs?.productIds ?? []} />
      )}

      {view === 'map' && p.status === 'ready' && result && mapSet.length > 0 && (
        <FabricMap ranked={mapSet} onOpen={planSteps.length ? openStep : undefined} />
      )}

      {view === 'list' && (p.status === 'loading' || (p.status === 'ready' && result)) && (
        <div class="plan__body">
          <section class="plan__list" aria-label="Your first three">
            {p.status === 'loading' || !result ? (
              <ListSkeleton />
            ) : top3.length === 0 ? (
              <EmptyResult excluded={result.excludedCount} />
            ) : (
              <>
                <ol class="cards">
                  {top3.map((r, i) => (
                    <li key={r.id}>
                      <RecCard
                        rec={r}
                        n={i + 1}
                        selected={selectedIndex.value === i}
                        onSelect={() => (selectedIndex.value = i)}
                      />
                    </li>
                  ))}
                </ol>
                {listSet.length > top3.length && (
                  <div class="upnext">
                    <div class="upnext__head">
                      <h2>Also relevant</h2>
                      <span>Ranked for your selection</span>
                    </div>
                    {listSet.slice(top3.length).map((r, i) => {
                      const idx = top3.length + i;
                      return (
                        <button
                          type="button"
                          class="upnext__row"
                          data-uc={r.id}
                          key={r.id}
                          aria-pressed={selectedIndex.value === idx ? 'true' : 'false'}
                          onClick={() => (selectedIndex.value = idx)}
                        >
                          <span class="upnext__rank">#{idx + 1}</span>
                          <span class="upnext__title">{r.title}</span>
                          {r.criticality === 'critical' && <Pill kind="critical">Critical</Pill>}
                          <span class="upnext__product">{productLabel(r.productId)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {result.excludedCount > 0 && (
                  <p class="plan__excluded">
                    {result.excludedCount} tagged use cases skipped: search not written for this product.
                  </p>
                )}
              </>
            )}
          </section>

          <section class="plan__detail" aria-label="Use case detail" aria-live="polite">
            {p.status === 'ready' && result && listSet[selectedIndex.value] ? (
              <Detail rec={listSet[selectedIndex.value]!} />
            ) : p.status === 'loading' ? (
              <DetailSkeleton />
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}

function RecCard({
  rec,
  n,
  selected,
  onSelect,
}: {
  rec: Recommendation;
  n: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const d = details.value[rec.id];
  return (
    <button type="button" class="reccard" aria-pressed={selected ? 'true' : 'false'} onClick={onSelect}>
      <span class="reccard__top">
        <span class="reccard__num" aria-hidden="true">
          {n}
        </span>
        <span class="reccard__title">
          <span class="visually-hidden">Step {n}: </span>
          {rec.title}
        </span>
        <span class="reccard__status">Not started</span>
      </span>
      <span class="reccard__plain">
        {d?.data?.plainLanguage ?? (d?.status === 'error' ? '' : <Skeleton width="85%" height={12} />)}
      </span>
      <span class="reccard__meta">
        {rec.criticality === 'critical' ? (
          <Pill kind="critical">Critical</Pill>
        ) : (
          <Pill>{cap1(rec.criticality)}</Pill>
        )}
        <Pill>{cap1(rec.wave)}</Pill>
        <Pill>{productLabel(rec.productId)}</Pill>
        <span class="reccard__id">UC-{rec.id}</span>
      </span>
    </button>
  );
}

function Detail({ rec }: { rec: Recommendation }) {
  const st = details.value[rec.id];
  const [tab, setTab] = useState<'spl' | 'acc'>('spl');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadDetail(rec.id);
    setTab('spl');
    setCopied(false);
  }, [rec.id]);

  if (!st || st.status === 'loading') return <DetailSkeleton title={rec.title} />;
  if (st.status === 'error' || !st.data) {
    return (
      <div class="detail">
        <h2 class="detail__title">{rec.title}</h2>
        <Banner
          tone="error"
          action={
            <Button variant="quiet" icon="retry" onClick={() => loadDetail(rec.id)}>
              Retry
            </Button>
          }
        >
          Couldn't load this use case from the catalog.
        </Banner>
      </div>
    );
  }

  const d = st.data;
  const spl = tab === 'acc' && d.splAccelerated ? d.splAccelerated : d.spl;
  const copy = async () => {
    if (!spl) return;
    try {
      await navigator.clipboard.writeText(spl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article class="detail" data-uc={rec.id}>
      <header class="detail__head">
        <div class="detail__headtext">
          <h2 class="detail__title">{d.title}</h2>
          <div class="detail__meta">
            <span class="detail__crit">
              <span class={`dot dot--${rec.criticality}`} aria-hidden="true" />
              {cap1(rec.criticality)}
            </span>
            <span>
              {cap1(rec.wave)} · {cap1(rec.difficulty)}
            </span>
            <span>
              {d.id}
              {d.subcategoryName ? ` · ${d.subcategoryName}` : ''}
            </span>
            {d.splunkVersions && <span>Splunk {d.splunkVersions}</span>}
            {d.status && d.status !== 'verified' && <Pill>{cap1(d.status)}</Pill>}
          </div>
        </div>
        <div class="detail__actions">
          <Button
            variant="quiet"
            icon="fabric"
            onClick={() => {
              mapFocusRequest.value = `uc:${rec.id}`;
              planView.value = 'map';
            }}
          >
            See it on the map
          </Button>
          <a
            class="btn btn--outlined"
            href={ENDPOINTS.page(d.shortId)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open in catalog
            <Icon name="external" size={14} />
          </a>
        </div>
      </header>

      <div class="card why">
        <span class="eyebrow">Why this first</span>
        {d.plainLanguage && <p class="why__text">{d.plainLanguage}</p>}
        {d.outcome && (
          <p class="why__outcome">
            <span class="why__outcomelabel">You get</span> {d.outcome.statement}
            {d.outcome.source === 'ai-best-effort' && <Pill>AI draft</Pill>}
          </p>
        )}
        <div class="why__reasons">
          {rec.reasons.map((r) => (
            <Pill kind="plain" key={JSON.stringify(r)}>
              {reasonText(r)}
            </Pill>
          ))}
        </div>
        {rec.feed && (
          <p class="why__feed">
            Runs on <code>{rec.feed.sourcetype}</code>
            {rec.feed.count > 1 ? `, which feeds ${rec.feed.count} use cases in the catalog.` : '.'}
          </p>
        )}
      </div>

      {(d.primaryAddon?.name || rec.feed || d.requiredFields) && (
        <div class="datatable">
          <div class="datatable__head">
            <h3>Data you need</h3>
            <Pill kind="tag">{productLabel(rec.productId)}</Pill>
          </div>
          <dl>
            {d.primaryAddon?.name && (
              <>
                <dt>Collect with</dt>
                <dd>
                  {d.primaryAddon.url ? (
                    <a href={d.primaryAddon.url} target="_blank" rel="noopener noreferrer">
                      {d.primaryAddon.name}
                      {d.primaryAddon.id ? ` (Splunkbase ${d.primaryAddon.id})` : ''}
                    </a>
                  ) : (
                    d.primaryAddon.name
                  )}
                </dd>
              </>
            )}
            {rec.feed && (
              <>
                <dt>Sourcetype</dt>
                <dd>
                  <code>{rec.feed.sourcetype}</code>
                </dd>
              </>
            )}
            {d.requiredFields && (
              <>
                <dt>Fields used</dt>
                <dd>
                  <code>{d.requiredFields}</code>
                </dd>
              </>
            )}
          </dl>
        </div>
      )}

      {spl && (
        <div class="splblock">
          <div class="splblock__bar">
            <div role="tablist" aria-label="Search variant" class="tabs">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'spl' ? 'true' : 'false'}
                class="tabs__tab"
                onClick={() => setTab('spl')}
              >
                Search (SPL)
              </button>
              {d.splAccelerated && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'acc' ? 'true' : 'false'}
                  class="tabs__tab"
                  onClick={() => setTab('acc')}
                >
                  Accelerated
                </button>
              )}
            </div>
            <Button variant="quiet" icon={copied ? 'check' : 'copy'} onClick={copy} aria-live="polite">
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <pre class="spl" tabIndex={0} role="region" aria-label="Search (SPL)">
            <code>{spl}</code>
          </pre>
        </div>
      )}

      {d.implementation && (
        <section class="detail__section">
          <h3>How to implement</h3>
          <Markdown source={splitInlineSteps(d.implementation)} />
        </section>
      )}

      <div class="folds">
        {d.knownFalsePositives && (
          <details class="fold">
            <summary>
              Known false positives <Icon name="chevronDown" size={16} />
            </summary>
            <Markdown source={d.knownFalsePositives} />
          </details>
        )}
        {d.visualization && (
          <details class="fold">
            <summary>
              Visualize it <Icon name="chevronDown" size={16} />
            </summary>
            <Markdown source={d.visualization} />
          </details>
        )}
        {d.detailedImplementation && (
          <details class="fold">
            <summary>
              Detailed implementation <Icon name="chevronDown" size={16} />
            </summary>
            <Markdown source={d.detailedImplementation} />
          </details>
        )}
        {d.references && (
          <details class="fold">
            <summary>
              References <Icon name="chevronDown" size={16} />
            </summary>
            <Markdown source={d.references} />
          </details>
        )}
      </div>
    </article>
  );
}

function ListSkeleton() {
  return (
    <ol class="cards" aria-busy="true" aria-label="Picking your first three">
      {[0, 1, 2].map((i) => (
        <li key={i}>
          <div class="reccard reccard--skeleton">
            <Skeleton width="70%" height={16} />
            <Skeleton width="95%" height={12} />
            <Skeleton width="40%" height={12} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function DetailSkeleton({ title }: { title?: string }) {
  return (
    <div class="detail" aria-busy="true">
      {title ? <h2 class="detail__title">{title}</h2> : <Skeleton width="60%" height={28} />}
      <Skeleton width="40%" height={12} />
      <Skeleton width="100%" height={90} />
      <Skeleton width="100%" height={140} />
    </div>
  );
}

function EmptyResult({ excluded }: { excluded: number }) {
  return (
    <div class="card empty">
      <h2>No use cases for this selection yet</h2>
      <p>
        The open FOCUS catalog has no use cases with searches written for these products
        {excluded > 0 ? ` (${excluded} are tagged, but their searches target other products)` : ''}.
      </p>
      <Button variant="outlined" onClick={() => navigate('start')}>
        Pick other products
      </Button>
    </div>
  );
}
