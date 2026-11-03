// "Choose before you expand" and the facet strip (D-028, D-029).

import { FACET_GROUPS, type FacetFilters, type FacetGroup, type FacetValue } from '../../core/map/facets';
import { Button } from '../../ui/primitives';
import { cap1 } from '../labels';

const GROUP_LABEL: Record<FacetGroup, string> = {
  criticality: 'Criticality',
  wave: 'Stage',
  type: 'Type',
};

/** "Choose before you expand" (Linkurious Selective Expand): a slice with counts, then pages. */
export function Chooser({
  label,
  mono,
  total,
  facets,
  groups,
  simple,
  onPick,
  onAll,
}: {
  label: string;
  mono: boolean;
  total: number;
  facets: Record<FacetGroup, FacetValue[]>;
  groups: FacetGroup[];
  simple: boolean;
  onPick: (g: FacetGroup, value: string) => void;
  onAll: () => void;
}) {
  return (
    <div class="chooser" role="group" aria-label="Choose a slice to explore">
      <div class="chooser__head">
        <h3>
          <span class={mono ? 'mpanel__mono' : undefined}>{label}</span> runs {total} more use cases
        </h3>
        <p>
          {simple
            ? 'Narrow down by how critical they are, or see them all, best first.'
            : "That's a lot to page through. Pick a slice to explore, or see them all, best first."}
        </p>
        <Button variant="primary" iconAfter="arrowRight" onClick={onAll}>
          Show all {total}, best first
        </Button>
      </div>
      <div class="chooser__groups">
        {groups
          .filter((g) => facets[g].length > 1)
          .map((g) => {
            const max = Math.max(1, ...facets[g].map((v) => v.count));
            return (
              <div class="chooser__group" key={g}>
                <h4>{GROUP_LABEL[g]}</h4>
                {facets[g].map((v) => (
                  <button type="button" class="chooser__row" key={v.value} onClick={() => onPick(g, v.value)}>
                    <span class="chooser__name">{cap1(v.value)}</span>
                    <span class="chooser__bar" aria-hidden="true">
                      <span style={{ width: `${(v.count / max) * 100}%` }} />
                    </span>
                    <span class="chooser__count">{v.count}</span>
                  </button>
                ))}
              </div>
            );
          })}
      </div>
    </div>
  );
}

/** Facets with counts while paging (Graphistry histograms, SSE): toggle one value per group. */
export function FacetStrip({
  facets,
  filters,
  onToggle,
}: {
  facets: Record<FacetGroup, FacetValue[]>;
  filters: FacetFilters;
  onToggle: (g: FacetGroup, value: string) => void;
}) {
  return (
    <div class="facets" role="group" aria-label="Filter the bundled use cases">
      {FACET_GROUPS.filter((g) => facets[g].length > 1 || filters[g]).map((g) => (
        <span class="facets__group" key={g}>
          <span class="facets__label">{GROUP_LABEL[g]}</span>
          {facets[g].map((v) => (
            <button
              type="button"
              key={v.value}
              class="facet"
              aria-pressed={filters[g] === v.value ? 'true' : 'false'}
              disabled={v.count === 0 && filters[g] !== v.value}
              onClick={() => onToggle(g, v.value)}
            >
              {cap1(v.value)} <span class="facet__count">{v.count}</span>
            </button>
          ))}
        </span>
      ))}
    </div>
  );
}
