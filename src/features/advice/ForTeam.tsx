// "For your Splunk team" on a plan step: the only place catalog terms appear (D-031). Shows the draft search for the
// customer's product when the catalog has one, with the catalog's default search in full beside it (D-043).

import type { PlanStep } from '../../core/advise/advise';
import type { UseCaseDetail } from '../../core/catalog/detail';
import { ENDPOINTS } from '../../core/catalog/config';
import { productLabel } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { addonFor, type SearchChoice } from './search';

function Spl({ spl, label, kind }: { spl: string; label: string; kind: string }) {
  return (
    <pre class="spl" tabIndex={0} role="region" aria-label={label} data-search={kind}>
      <code>{spl}</code>
    </pre>
  );
}

export function ForTeam({
  step,
  det,
  choice,
}: {
  step: PlanStep;
  det?: UseCaseDetail;
  choice?: SearchChoice;
}) {
  const product = productLabel(step.productId);
  const variant = choice?.kind === 'variant' ? choice.variant : undefined;
  const addon = addonFor(choice, det);
  const addonText = addon?.name ?? (variant && addon?.id ? `Splunkbase app ${addon.id}` : undefined);
  const sources = variant ? variant.sourcetypes : step.feed ? [step.feed.sourcetype] : [];

  return (
    <details class="forteam">
      <summary>For your Splunk team</summary>
      <dl>
        {sources.length > 0 && (
          <>
            <dt>Data source</dt>
            <dd>
              {sources.map((s) => (
                <code key={s}>{s}</code>
              ))}
            </dd>
          </>
        )}
        {addonText && (
          <>
            <dt>Add-on</dt>
            <dd>
              {addon?.url ? (
                <a href={addon.url} target="_blank" rel="noopener noreferrer">
                  {addonText}
                </a>
              ) : (
                addonText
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
      {variant && (
        <>
          <p class="forteam__variant">
            Search for {product} <span class="readiness readiness--draft">Draft</span>
            {variant.needsReview && <span class="forteam__hint">needs review by a specialist</span>}
          </p>
          {variant.spl && (
            <Spl spl={variant.spl} label={`Search (SPL) for ${product}, draft`} kind="variant" />
          )}
          {variant.notes && (
            <details class="forteam__more">
              <summary>Notes on this draft</summary>
              <p>{variant.notes}</p>
            </details>
          )}
        </>
      )}
      {choice?.kind === 'none' && (
        <>
          <p class="forteam__variant">
            No search for {product} yet <span class="readiness readiness--gap">Not written yet</span>
          </p>
          <p class="forteam__hint">
            The catalog's search below reads other equipment's data. Adapt it to yours.
          </p>
        </>
      )}
      {det?.spl && (
        <>
          {choice && choice.kind !== 'default' && (
            <p class="forteam__variant">Catalog's default search, written for other equipment</p>
          )}
          <Spl spl={det.spl} label="Catalog's search (SPL)" kind="default" />
        </>
      )}
      <a class="btn btn--quiet" href={ENDPOINTS.page(step.id)} target="_blank" rel="noopener noreferrer">
        UC-{step.id} in the catalog <Icon name="external" size={14} />
      </a>
    </details>
  );
}
