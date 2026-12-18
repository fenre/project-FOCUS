// Details view: "Data you need" and the searches (D-043). With a draft for the customer's product, the draft comes
// first and the catalog's default search follows in full; nothing is folded away.

import { useState } from 'preact/hooks';
import type { UseCaseDetail } from '../../core/catalog/detail';
import { splSourcetypes } from '../../core/catalog/variant';
import type { Recommendation } from '../../core/recommend/engine';
import { productLabel } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { Button, Pill } from '../../ui/primitives';
import { addonFor, type SearchChoice } from '../advice/search';
import { Markdown } from './Markdown';

interface Tab {
  label: string;
  spl: string;
}

function SearchBlock(props: {
  kind: string;
  title?: preact.ComponentChildren;
  note?: preact.ComponentChildren;
  tabs: Tab[];
}) {
  const tabs = props.tabs.filter((t) => t.spl);
  const [at, setAt] = useState(0);
  const [copied, setCopied] = useState(false);
  const spl = tabs[Math.min(at, tabs.length - 1)]?.spl;
  if (!spl) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(spl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div class="splblock" data-search={props.kind}>
      {props.title && <h3 class="splblock__title">{props.title}</h3>}
      <div class="splblock__bar">
        <div role="tablist" aria-label="Search variant" class="tabs">
          {tabs.map((t, i) => (
            <button
              key={t.label}
              type="button"
              role="tab"
              aria-selected={i === at ? 'true' : 'false'}
              class="tabs__tab"
              onClick={() => setAt(i)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Button variant="quiet" icon={copied ? 'check' : 'copy'} onClick={copy} aria-live="polite">
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      {props.note && <div class="splblock__note">{props.note}</div>}
      <pre class="spl" tabIndex={0} role="region" aria-label="Search (SPL)" data-search={props.kind}>
        <code>{spl}</code>
      </pre>
    </div>
  );
}

export function DataYouNeed({
  rec,
  d,
  choice,
}: {
  rec: Recommendation;
  d: UseCaseDetail;
  choice?: SearchChoice;
}) {
  const variant = choice?.kind === 'variant' ? choice.variant : undefined;
  const addon = addonFor(choice, d);
  const addonText = addon?.name ?? (addon?.id ? `Splunkbase app ${addon.id}` : undefined);
  const sourcetypes = variant ? variant.sourcetypes : rec.feed ? [rec.feed.sourcetype] : [];
  const fields = variant ? undefined : d.requiredFields;
  if (!addonText && !sourcetypes.length && !fields) return null;
  return (
    <div class="datatable">
      <div class="datatable__head">
        <h3>Data you need</h3>
        <Pill kind="tag">{productLabel(rec.productId)}</Pill>
      </div>
      <dl>
        {addonText && (
          <>
            <dt>Collect with</dt>
            <dd>
              {addon?.url ? (
                <a href={addon.url} target="_blank" rel="noopener noreferrer">
                  {addonText}
                  {addon.name && addon.id ? ` (Splunkbase ${addon.id})` : ''}
                </a>
              ) : (
                addonText
              )}
            </dd>
          </>
        )}
        {sourcetypes.length > 0 && (
          <>
            <dt>Sourcetype</dt>
            <dd>
              {sourcetypes.map((s) => (
                <code key={s}>{s}</code>
              ))}
            </dd>
          </>
        )}
        {fields && (
          <>
            <dt>Fields used</dt>
            <dd>
              <code>{fields}</code>
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}

export function DetailSearches({
  d,
  choice,
  productId,
}: {
  d: UseCaseDetail;
  choice?: SearchChoice;
  productId: string;
}) {
  const product = productLabel(productId);
  const acc = d.splAccelerated ?? '';
  if (choice?.kind === 'variant') {
    const v = choice.variant;
    // The catalog's accelerated search goes with the draft only when it names no sourcetype (a data model search).
    const neutralAcc = acc && splSourcetypes(acc).length === 0 ? acc : '';
    const draftAcc = v.splAccelerated ?? neutralAcc;
    return (
      <>
        <SearchBlock
          kind="variant"
          title={
            <>
              Search for {product} <span class="readiness readiness--draft">Draft</span>
            </>
          }
          note={`Written for ${product}${v.needsReview ? '. A specialist hasn\u2019t reviewed it yet: try it on your own data first.' : '.'}`}
          tabs={[
            { label: 'Search (SPL)', spl: v.spl ?? '' },
            { label: 'Accelerated', spl: draftAcc },
          ]}
        />
        {v.notes && (
          <details class="fold">
            <summary>
              Notes on this draft <Icon name="chevronDown" size={16} />
            </summary>
            <Markdown source={v.notes} />
          </details>
        )}
        <SearchBlock
          kind="default"
          title="Catalog's default search"
          note="Written for other equipment. Shown in full so you can compare or adapt it."
          tabs={[
            { label: 'Search (SPL)', spl: d.spl ?? '' },
            { label: 'Accelerated', spl: draftAcc === acc ? '' : acc },
          ]}
        />
      </>
    );
  }
  return (
    <SearchBlock
      kind="default"
      title={choice?.kind === 'none' ? "Catalog's search" : undefined}
      note={
        choice?.kind === 'none' ? (
          <>
            <span class="readiness readiness--gap">Not written yet</span> No search for {product} in the
            catalog yet. This one reads other equipment's data: adapt it to yours.
          </>
        ) : undefined
      }
      tabs={[
        { label: 'Search (SPL)', spl: d.spl ?? '' },
        { label: 'Accelerated', spl: acc },
      ]}
    />
  );
}
