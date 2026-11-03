# Iteration 03 · One ranked set for List and Map

**Goal:** the list and the map show the same use cases. After D-022 the map showed up to 12 ranked use cases while the list showed 3 plus 3 locked. Two views of one plan shouldn't disagree.

## Scope
**In**
- One ranked set (up to 12, `RANKED_MAX`) shared by both views: `top + next + more` from the recommender.
- **List:** the top three stay as full cards ("Your first three"). Ranks 4 and up become compact, clickable rows under **"Also relevant"**: rank, title, Critical pill when critical, product.
- Any row opens its detail in the right-hand pane, same as the cards.
- The "Up next" lock is removed. It promised "Unlocks when step 1 is live", and nothing tracks progress yet (backlog item 19).
- **Map ↔ list in both directions:**
  - "Open details" on any thread (not only the top three) returns to the list with that use case selected.
  - "See it on the map" in the detail pane opens the map with that thread selected.
- When the map can't fit them all: "Showing N of M. A taller window shows more."

**Out:** plan state (started/live), a sort-by-rank toggle on the map (backlog 18).

## Definition of done
- [x] List and map draw from the same array; the map's numbering (#4…) matches the list's.
- [x] Clicking #4 in the list shows UC-#4's detail (e2e, by `data-uc`).
- [x] "Open details" on the last thread on the map opens that use case in the list (e2e).
- [x] "See it on the map" opens the map with exactly that thread focused (e2e).
- [x] Lint, types, unit (25), e2e (32 checks) green.

## Result
**Shipped 2026-11-03.**

| Piece | Where |
|---|---|
| Shared ranked set | `src/features/plan/Plan.tsx` (`ranked`) |
| "Also relevant" rows | `Plan.tsx`, `.upnext__*` in `src/styles/screens.css` |
| Map focus hand-off | `mapFocusRequest` in `src/state/store.ts`, read once in `src/features/map/Map.tsx` |
| Screens | `screens/iter-03-list.png`, `iter-02-map-*.png` (refreshed) |

**Measurements** (demo, catalog 8.26.0): 12 ranked use cases; list shows 3 cards + 9 rows; map shows 8 at 1440×1000. Results paint ~90–120 ms after click.

**Deviations**
- The list heading stays "Your first three": the cards are still the recommended start. The map heading reads "Your use cases, mapped".
- E2E now finds the List/Map switch by `tab` role. `getByRole('button', { name: 'Map' })` had also matched "See it on the map".

**Open question for the owners**
- Are 12 the right ceiling for the list too, or should the rows stop at the number the map can show?

## Fix v0.3.1 (2026-11-03)
- Results open on the **map** (D-025). Fredrik pointed out the map is the backbone, so it shouldn't sit behind a tab.

## Fix v0.3.2 (2026-11-03)
- **"+N more" now lists its use cases and keeps the source selected.** Reported by Fredrik on the live site: clicking it cleared the selection.
- Root cause: the bundle took the selection itself, but it only exists while its source is selected.
- The bundle state (`bundleOpen`) is now separate from the selection.

## Fix v0.3.3 (2026-11-03)
- **"+N more" pages through the map** (D-027) instead of opening a side list. Fredrik's design: fold your threads, draw the next X through the same brick, and so on.
