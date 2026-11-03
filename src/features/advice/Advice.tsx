// The advisor's plan (D-031): phases in plain language for an IT manager who is new to monitoring.
// Catalog terms (sourcetype, SPL, add-on details) stay inside "For your Splunk team".

import { ENDPOINTS } from '../../core/catalog/config';
import type { Phase, PlanStep } from '../../core/advise/advise';
import { EFFORT, PHASE_COPY, TYPE_PLAIN } from '../../core/advise/plain';
import { valueFor } from '../../core/advise/value';
import { useState } from 'preact/hooks';
import { done, toggleDone } from '../../state/progress';
import { advice, details, productLabel } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { Banner, Button, Skeleton } from '../../ui/primitives';

export function AdvicePlan({
  onSeeWhy,
  productIds,
}: {
  onSeeWhy: (id: string) => void;
  productIds: string[];
}) {
  const a = advice.value;
  if (a.status === 'error') return <Banner tone="error">Couldn't make your plan: {a.error}</Banner>;
  if (a.status !== 'ready' || !a.result) return <AdviceSkeleton />;
  const phases = a.result.phases;
  if (phases.length === 0) {
    return (
      <div class="card empty">
        <h2>No plan for this equipment yet</h2>
        <p>The open catalog has no checks written for this equipment yet.</p>
      </div>
    );
  }
  const numberOf = new Map<string, number>();
  phases.flatMap((p) => p.steps).forEach((s, i) => numberOf.set(s.id, i + 1));
  const total = numberOf.size;
  const equipment = productIds.map(productLabel).join(', ');

  return (
    <div class="advice">
      <div class="advice__intro">
        <p>
          <strong>
            {total} steps in {phases.length} phases
          </strong>{' '}
          for your {equipment}. Start with phase 1: it gives you the basics on the equipment you already have,
          and the later phases reuse the same data.
        </p>
        <div class="advice__tools noprint">
          <CopyLink />
          <Button variant="outlined" icon="external" onClick={printPlan}>
            Print or save as PDF
          </Button>
        </div>
      </div>
      {phases.map((p, i) => (
        <PhaseSection key={p.id} phase={p} n={i + 1} numberOf={numberOf} onSeeWhy={onSeeWhy} />
      ))}
      <NextStep />
    </div>
  );
}

function PhaseSection({
  phase,
  n,
  numberOf,
  onSeeWhy,
}: {
  phase: Phase;
  n: number;
  numberOf: Map<string, number>;
  onSeeWhy: (id: string) => void;
}) {
  const copy = PHASE_COPY[phase.id];
  const finished = phase.steps.filter((s) => done.value[s.id]).length;
  return (
    <details class={`phase phase--${phase.id}`} open={n === 1}>
      <summary class="phase__head">
        <span class="phase__n" aria-hidden="true">
          {n}
        </span>
        <div>
          <h2 id={`phase-${phase.id}`}>
            Phase {n} · {copy.title}
          </h2>
          <p class="phase__lead">{copy.lead}</p>
          <p class="phase__after">
            <Icon name="check" size={14} /> When you're done: {copy.after}
          </p>
          <p class="phase__count noprint">
            {finished > 0 ? `${finished} of ${phase.steps.length} done` : `${phase.steps.length} steps`}{' '}
            <Icon name="chevronDown" size={14} />
          </p>
        </div>
      </summary>
      <ol class="steps">
        {phase.steps.map((s) => (
          <li key={s.id}>
            <StepCard step={s} n={numberOf.get(s.id) ?? 0} numberOf={numberOf} onSeeWhy={onSeeWhy} />
          </li>
        ))}
      </ol>
    </details>
  );
}

/** Opens every phase before printing, so the PDF has the whole plan. */
function printPlan() {
  document.querySelectorAll<HTMLDetailsElement>('details.phase').forEach((d) => (d.open = true));
  window.print();
}

function StepCard({
  step,
  n,
  numberOf,
  onSeeWhy,
}: {
  step: PlanStep;
  n: number;
  numberOf: Map<string, number>;
  onSeeWhy: (id: string) => void;
}) {
  const d = details.value[step.id];
  const det = d?.data;
  const effort = EFFORT[step.difficulty];
  const checks = step.monitoringType
    .map((t) => TYPE_PLAIN[t])
    .filter(Boolean)
    .slice(0, 2);
  // Trust rule (D-031) and placeholders (D-033): confident catalog value, else a marked placeholder.
  const value = valueFor(step.monitoringType, det?.outcome);
  const builds = step.buildsOn ? numberOf.get(step.buildsOn.id) : undefined;
  // Trust guard: an add-on from another vendor on a Cisco step is a catalog error (DATA-FIXES #1). Only Cisco or Meraki add-ons are named to the customer.
  const addon =
    det?.primaryAddon?.name && /cisco|meraki/i.test(det.primaryAddon.name)
      ? det.primaryAddon.name
      : undefined;

  return (
    <article class={`step${done.value[step.id] ? ' step--done' : ''}`} data-uc={step.id}>
      <div class="step__top">
        <span class="step__n">Step {n}</span>
        <h3 class="step__title">{step.title}</h3>
        <label class="step__done noprint">
          <input type="checkbox" checked={!!done.value[step.id]} onChange={() => toggleDone(step.id)} />
          Done
        </label>
      </div>
      <p class="step__what">
        {det?.plainLanguage ?? (d?.status === 'error' ? '' : <Skeleton width="80%" height={12} />)}
      </p>
      <div class={`step__value step__value--${value.source}`}>
        <span class="step__label">
          Why it's worth it
          {value.source !== 'catalog' && <span class="step__draft">{value.source}</span>}
        </span>
        <p>
          <strong>For the business:</strong> {value.business}
        </p>
        <p>
          <strong>For operations:</strong> {value.operational}
        </p>
      </div>
      <dl class="step__facts">
        <div>
          <dt>Effort</dt>
          <dd title={effort.hint}>
            <span class={`effort effort--${step.difficulty}`}>{effort.label}</span>
            <span class="step__hint">{effort.hint}</span>
          </dd>
        </div>
        {checks.length > 0 && (
          <div>
            <dt>Answers</dt>
            <dd>{checks.join(' · ')}</dd>
          </div>
        )}
        <div>
          <dt>You need</dt>
          <dd>
            Logs from your {productLabel(step.productId)} sent to Splunk
            {addon ? `, plus the ${addon}` : ''}
          </dd>
        </div>
        {builds && (
          <div>
            <dt>Builds on</dt>
            <dd>
              {step.buildsOn!.why === 'prerequisite'
                ? `Do step ${builds} first`
                : `Same data as step ${builds}: no new setup`}
            </dd>
          </div>
        )}
      </dl>
      <div class="step__actions noprint">
        <Button variant="quiet" icon="fabric" onClick={() => onSeeWhy(step.id)}>
          See why
        </Button>
      </div>
      <details class="forteam">
        <summary>For your Splunk team</summary>
        <dl>
          {step.feed && (
            <>
              <dt>Data source</dt>
              <dd>
                <code>{step.feed.sourcetype}</code>
              </dd>
            </>
          )}
          {det?.primaryAddon?.name && (
            <>
              <dt>Add-on</dt>
              <dd>
                {det.primaryAddon.url ? (
                  <a href={det.primaryAddon.url} target="_blank" rel="noopener noreferrer">
                    {det.primaryAddon.name}
                  </a>
                ) : (
                  det.primaryAddon.name
                )}
              </dd>
            </>
          )}
          {step.cimModels.length > 0 && (
            <>
              <dt>Data model</dt>
              <dd>{step.cimModels.join(', ')}</dd>
            </>
          )}
        </dl>
        {det?.spl && (
          <pre class="spl">
            <code>{det.spl}</code>
          </pre>
        )}
        <a class="btn btn--quiet" href={ENDPOINTS.page(step.id)} target="_blank" rel="noopener noreferrer">
          UC-{step.id} in the catalog <Icon name="external" size={14} />
        </a>
      </details>
    </article>
  );
}

/** The plan's link restores the same plan (D-034). Progress stays in this browser. */
function CopyLink() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', location.href);
    }
  };
  return (
    <Button variant="outlined" icon="external" onClick={copy}>
      {copied ? 'Link copied' : 'Copy link to this plan'}
    </Button>
  );
}

/** What to do after reading the plan. Placeholder copy until the owners decide the hand-off (D-033). */
function NextStep() {
  return (
    <aside class="nextstep">
      <h2>Ready to start?</h2>
      <p>
        Take this plan to your Cisco partner or your Splunk team. Phase 1 needs only the equipment you already
        have and its logs sent to Splunk. Print it, or send them the link: it opens the same plan.
      </p>
      <p class="nextstep__note">Ticking "Done" is saved in this browser only.</p>
    </aside>
  );
}

function AdviceSkeleton() {
  return (
    <div class="advice" aria-busy="true" aria-label="Making your plan">
      {[0, 1].map((i) => (
        <div class="phase" key={i}>
          <Skeleton width="40%" height={22} />
          <Skeleton width="70%" height={12} />
          <Skeleton width="100%" height={110} />
          <Skeleton width="100%" height={110} />
        </div>
      ))}
    </div>
  );
}
