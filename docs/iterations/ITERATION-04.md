# Iteration 04 · Explore without overload

**Goal:** make the fabric map the easiest way to explore what a product, feed or add-on unlocks, using the patterns other graph tools have proven (`references/GRAPH-UX-RESEARCH.md`). Fredrik: "use everything you've learned from this research … make this the best and most accessible service possible."

## Scope
**In**
1. **Choose before you expand** (Linkurious): a slice chooser for large bundles, with counts per Criticality, Stage and Type.
2. **Facet strip with counts while paging** (Graphistry, SSE). Filters combine across groups.
3. **Breadcrumb**, reversible one level at a time (Cambridge Intelligence).
4. **Hover preview** (ITSI).
5. **Keyboard** (Kumu): `+`/`-` depth, `←`/`→` pages, `Esc` back.
6. **Accessibility:** full labels on every brick (tooltip and accessible name). Keyboard focus previews too.

**Out** (→ BACKLOG 23):
- combos by subcategory (category names are missing from the API);
- URL state (iteration 05);
- search as an entry point;
- a coverage matrix;
- perspectives;
- direction.

## Definition of done
- [x] A large bundle opens the chooser. "Show all" and any slice page inside it (e2e).
- [x] The facet strip filters live, and each count matches the slice it gives ("Critical" gives "of 6", e2e).
- [x] The breadcrumb shows the path. `Esc` and the crumbs step back.
- [x] Hover dims the other threads without selecting. `+`/`-` switch depth (e2e).
- [x] Pure facet logic in `src/core/map/facets.ts`, unit-tested.
- [x] Lint, types, unit (28) and e2e green; screenshots reviewed.

## Result
**Shipped 2026-11-03 as v0.4.0.**

| Piece | Where |
|---|---|
| Facet logic | `src/core/map/facets.ts` |
| Chooser, facet strip, breadcrumb, hover, keys | `src/features/map/Map.tsx` (`Chooser`, `FacetStrip`) |
| Styles | end of `src/styles/screens.css` |
| Screens | `screens/iter-04-chooser.png`, `screens/iter-04-paging.png` |

**Found while building**
- **The light index has no category names** (DATA-FIXES #4), so the third facet is monitoring type instead of category.
- All 32 use cases on the `meraki` feed are crawl stage, so the Stage facet has one value there. The facet stays because it's useful for other products.

**Open questions for the owners**
1. The chooser opens above three pages of use cases. Is that the right threshold, or should it always open for a product?
2. Should the list view get the same facet strip?

## Fix v0.4.1 (2026-11-03)
- Keyboard handling reads the latest state through a ref, so quick repeated keys (`Esc` `Esc`) step back correctly. Found while verifying v0.4.0 on the live site.

## Fix v0.4.2 (2026-11-03)
- **Simple means simple** (D-029). Fredrik asked whether Simple had too many choices; Claude agreed and proposed option A, which he chose.
- Simple now pages best first, with "Narrow down" on criticality only. The chooser with all filters and the facet strip move to Detailed.
