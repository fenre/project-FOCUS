import { DOMAINS, PRODUCTS, groupsInDomain, PRODUCT_BY_ID } from '../../core/taxonomy/products';
import {
  catalog,
  domain,
  goal,
  maturity,
  productQuery,
  ready,
  imported,
  madeWith,
  planQuery,
  requestPlan,
  selectedProducts,
  startCatalog,
  toggleProduct,
} from '../../state/store';
import { navigate } from '../../state/router';
import { Banner, Button, OptionCard, ProductTile, Segmented } from '../../ui/primitives';
import { Icon } from '../../ui/Icon';
import { GOALS, MATURITY, goalName, maturityName } from '../labels';
import { ImportCsv } from '../advice/TakeAway';

export function GuidedStart() {
  const sel = selectedProducts.value;
  const counts = catalog.value.counts;
  const q = productQuery.value.trim().toLowerCase();

  const domainItems = DOMAINS.map((d) => ({
    id: d.id,
    label: d.label,
    count: sel.filter((id) => PRODUCT_BY_ID.get(id)?.domain === d.id).length,
  }));

  const groups = q
    ? (() => {
        const hits = PRODUCTS.filter((p) => `${p.label} ${p.sublabel}`.toLowerCase().includes(q));
        return hits.length
          ? [
              {
                group: `${hits.length} ${hits.length === 1 ? 'match' : 'matches'} across all domains`,
                products: hits,
              },
            ]
          : [];
      })()
    : groupsInDomain(domain.value);

  const names = sel.map((id) => PRODUCT_BY_ID.get(id)?.label ?? id);
  const g = goal.value;
  const summary =
    names.length === 0
      ? 'Pick at least one product to begin'
      : `${names.length > 3 ? `${names.slice(0, 3).join(', ')} +${names.length - 3}` : names.join(', ')}${g ? ` · ${goalName(g)}` : ''} · ${maturityName(maturity.value)}`;
  const upTo = counts ? sel.reduce((n, id) => n + (counts[id]?.count ?? 0), 0) : undefined;
  const matchLine =
    names.length === 0
      ? 'Matched against the open FOCUS catalog'
      : upTo === undefined
        ? 'Counting matching use cases in the open FOCUS catalog…'
        : `Up to ${upTo} matching use cases in the open FOCUS catalog. You will see three.`;
  const missing = !sel.length ? 'Pick at least one product' : !g ? 'Pick what matters most' : '';

  const go = () => {
    if (!ready.value) return;
    imported.value = null;
    madeWith.value = undefined;
    void requestPlan();
    navigate('plan', { query: planQuery() });
  };

  return (
    <div class="start">
      <div class="start__hero">
        <h1>Get a monitoring plan for your network</h1>
        <p>
          Answer three questions. You get a plan in plain language: what to do first, what comes next, and why
          it's worth it.
        </p>
        <p class="start__import">
          Have a plan file? <ImportCsv label="Import your plan (CSV)" />
        </p>
      </div>
      {imported.value && 'error' in imported.value && (
        <Banner tone="error">Couldn't import the file: {imported.value.error}</Banner>
      )}

      {catalog.value.status === 'error' && (
        <Banner
          tone="error"
          action={
            <Button variant="quiet" icon="retry" onClick={() => startCatalog()}>
              Retry
            </Button>
          }
        >
          Can't reach the FOCUS catalog right now. You can still make your selection.
        </Banner>
      )}

      <section class="start__section" aria-labelledby="s1">
        <div class="start__row">
          <h2 id="s1">What equipment do you have?</h2>
          <label class="searchfield">
            <Icon name="search" size={16} />
            <span class="visually-hidden">Search Cisco products</span>
            <input
              type="search"
              placeholder="Search all products"
              value={productQuery.value}
              onInput={(e) => (productQuery.value = (e.currentTarget as HTMLInputElement).value)}
            />
          </label>
        </div>
        <Segmented
          label="Domains"
          items={domainItems}
          value={q ? null : domain.value}
          onChange={(id) => {
            domain.value = id as typeof domain.value;
            productQuery.value = '';
          }}
        />
        <div class="start__groups">
          {groups.map((grp) => (
            <div class="start__group" key={grp.group}>
              <h3>{grp.group}</h3>
              <div class="grid-tiles">
                {grp.products.map((p) => (
                  <ProductTile
                    key={p.id}
                    name={p.label}
                    sub={p.sublabel}
                    pressed={sel.includes(p.id)}
                    onToggle={() => toggleProduct(p.id)}
                    count={counts ? (counts[p.id]?.count ?? 0) : undefined}
                  />
                ))}
              </div>
            </div>
          ))}
          {q && groups.length === 0 && <p class="muted">No Cisco product matches that search.</p>}
        </div>
      </section>

      <section class="start__section" aria-labelledby="s2">
        <h2 id="s2">What bothers you most today?</h2>
        <div class="grid-options">
          {GOALS.map((o) => (
            <OptionCard
              key={o.id}
              icon={o.icon}
              name={o.name}
              sub={o.sub}
              pressed={goal.value === o.id}
              onSelect={() => (goal.value = o.id)}
            />
          ))}
        </div>
      </section>

      <section class="start__section" aria-labelledby="s3">
        <h2 id="s3">How much monitoring do you do today?</h2>
        <div class="grid-options">
          {MATURITY.map((o) => (
            <OptionCard
              key={o.id}
              icon={o.icon}
              name={o.name}
              sub={o.sub}
              pressed={maturity.value === o.id}
              onSelect={() => (maturity.value = o.id)}
            />
          ))}
        </div>
      </section>

      <div class="actionbar">
        <div class="actionbar__text">
          <span class="actionbar__summary">{summary}</span>
          <span class="actionbar__sub">{matchLine}</span>
        </div>
        <Button
          variant="primary"
          size="lg"
          iconAfter="arrowRight"
          disabled={!ready.value}
          title={missing || undefined}
          onClick={go}
        >
          Make my plan
        </Button>
      </div>
    </div>
  );
}
