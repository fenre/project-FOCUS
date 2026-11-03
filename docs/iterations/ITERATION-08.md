# Iteration 08 · The quality bar

**Goal:** make it hard to break what works, and know when something is slow or inaccessible, without making the code base heavier.

## Scope
**In:**
- the e2e test split into scenarios;
- accessibility checks with axe;
- budgets measured inside the page;
- E2E and the size budget in CI.

**Out (D-037):** a Service Worker or IndexedDB cache (measured; the HTTP cache already covers repeat visits), and visual snapshots (live data makes them fail for the wrong reasons). Both are in BACKLOG 27–28.

## Definition of done
- [x] `tests/e2e/run.mjs` runs six scenarios (`start`, `plan`, `takeaway`, `details`, `map`, `a11y`), each in its own browser context and each checking console errors. `--only map,plan` runs some of them.
- [x] Scenarios open the plan through its link, not by clicking through the start screen (D-034 made setup one line).
- [x] axe-core (WCAG 2.1 A and AA) runs on start, plan with everything open, details, map Simple and map Detailed. Serious and critical issues fail; the rest are listed.
- [x] Budgets: shell 2 s, plan 400 ms and map 400 ms after the click (measured in the page), initial JS 60 KB gzipped.
- [x] CI: a new E2E workflow on pull requests and main (live catalog, it does not block Pages); the size budget also runs in Pages.
- [x] Lint, types, unit (42) and e2e (79 checks) green.

## Found and fixed
- **SPL boxes could scroll but not be reached with the keyboard** (axe `scrollable-region-focusable`, serious). They are now focusable regions named "Search (SPL)".
- **"Critical" pills failed contrast:** 4.0:1 on their tinted background. A new token `--critical-ink` gives 5.1:1.

## Measured (2026-11-03, local)
| What | Value | Budget |
|---|---|---|
| Shell visible | 167–462 ms | 2 s |
| Catalog ready, cold | about 1.0–2.6 s | (live network) |
| Catalog ready, repeat visit (live site) | about 0.9 s | |
| Plan after click | 76–81 ms | 400 ms |
| Map after click | 23–30 ms | 400 ms |
| Initial JS / CSS (gzip) | 31.7 KB / 15.1 KB | 60 KB JS |

## Result
**Shipped 2026-11-03 as v0.8.0.**
