# Iteration 02 · The fabric

**Goal:** the user's first three, drawn as threads from Cisco product to outcome, on live catalog data. Spec: `design/FABRIC.md`. Why now: D-018.

## Scope
**In**
- A List / Map toggle on the plan screen. The map reuses the plan's three recommendations.
- **Simple view**, four columns: You run → It sends → Use case → You get.
- **Detailed view**, seven columns: Source → Add-on → Sourcetype → Data model (CIM) → Use case → Measure (KPI) → Outcome.
- Shared bricks (used by more than one thread) merge into one brick with a cyan outline and a "Shared" chip.
- Selecting a brick lights its threads, dims the rest, and adds **one** bundled "+N more" brick (product, sourcetype or add-on).
- A side panel per brick type: what it is, how many catalog use cases run on it, which of your steps use it, and the next three it unlocks (critical first, then crawl first).
- Gap bricks (dashed amber) for data the open catalog lacks, with the gap id. A "Show data gaps" toggle.
- Cyan flow animation on edges, switched off under `prefers-reduced-motion`. `Esc` clears the selection.
- "See it on the map" in the detail pane; "Open details" in the map panel goes back to the list.

**Out** (→ `BACKLOG.md`): opening the bundle as a full list, pan and zoom on phones, URL state for a focused brick, reading from an outcome backwards.

## Definition of done
- [x] At most 3 threads and 1 bundle, enforced in `src/core/map/fabric.ts` and unit-tested.
- [x] Bricks in one column never overlap (unit test).
- [x] The bundle count comes from the Worker; the main thread never sees the full index (e2e: heap and resource timing).
- [x] No invented content: outcome, KPI and missing CIM or add-on show as gaps.
- [x] E2E on live data: Map shows 3 use case threads and gap bricks; selecting a feed adds exactly one bundle; panel shows the catalog count; Detailed has 7 columns; "Open details" returns to the list.
- [x] Lint, types, unit (21) and e2e (29 checks) green.

## Result
**Shipped 2026-11-02** (built in a Claude session, like iteration 01).

| Piece | Where |
|---|---|
| Graph builder (pure) | `src/core/map/fabric.ts`: `buildFabric`, `litNodes` |
| Neighbor queries (pure) | `src/core/map/neighbors.ts` |
| Worker message | `neighbors` in `src/worker/protocol.ts`; bridge `requestNeighbors` in `src/state/store.ts` |
| UI | `src/features/map/Map.tsx`, styles at the end of `src/styles/screens.css` |
| Tests | `tests/unit/fabric.test.ts`, map section of `tests/e2e/run.mjs` |
| Screens | `screens/iter-02-map-simple.png`, `iter-02-map-focus.png`, `iter-02-map-detailed.png` |

**Measurements** (demo: Meraki + ISE + Secure Firewall, Catch threats, New to Splunk, catalog 8.26.0)
- Main JS: ~23.4 KB gzipped (iteration 01: 18.6 KB). Lazy-loading the map is in the backlog.
- Selecting the `meraki` feed: "37 use cases in the catalog run on it", bundle "+36 more". Answer from the Worker in well under a frame on a warm index.
- Main-thread heap stays ~10 MB.

**What the map revealed on live data**
- **UC-17.2.3** (Secure Firewall, pure Cisco ASA search) names the **Palo Alto Networks Add-on for Splunk** (Splunkbase 2757) as its collector. Same root cause as G-10. Logged in the backlog for the upstream rewrite (D-014).
- **CIM is empty** for all three demo use cases: the Data model column is all gaps (G-3).
- Outcome and KPI columns are all gaps, as expected (G-1, G-2).

**Deviations**
- `Recommendation` gained `cimModels: string[]` (from the thin index) so the map needs no extra fetch.
- The Simple view labels the feed with the sourcetype itself. A friendly name ("Meraki syslog") would be invented, so it waits for catalog data.

**Open questions for the owners**
1. Should the "+N more" bundle open as a list inside FOCUS, or link to the open catalog filtered by that brick?
2. Is the Detailed view for everyone behind a toggle (as now), or only for a "technical" mode?

## Follow-up 2026-11-03
- D-019 to D-021 recorded: UCL is the data, FOCUS the guided layer for people at their PC; data problems go to `data/DATA-FIXES.md`; outcomes ship as AI best-effort placeholders.
- FOCUS reads the proposed `oc` field (`mapOutcome`). When present, the outcome brick fills in, marked "AI draft" for `ai-best-effort`, and the detail pane shows "You get …". Until UCL ships it, nothing changes on screen.
- The Cisco-wide outcome run is specified in `data/CURSOR-PROMPT-outcomes.md`, to be run in UCL.
- Unit tests: 23.
- **D-022:** the map fills the screen: 8 threads at 1440×1000 in the demo, grouped by product and feed. The `meraki` feed now shows as shared by 5 of them. Unit tests: 25. Screens updated.
