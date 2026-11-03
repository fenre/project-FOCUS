# Iteration 07 · A plan he can take with him

**Goal:** the IT manager can leave with the plan and come back to it: a link that reopens the same plan, a way to tick off steps, and a clear next step (D-034).

## Scope
**In:**
- plan inputs in the URL, restored on open or reload;
- "Copy link to this plan";
- "Done" per step, saved in this browser, with "N of M done" per phase;
- "Ready to start?" box at the end of the plan (placeholder copy, D-033).

**Out:** accounts or server-side progress; the open view in the URL; a partner directory or contact link (owners decide).

## Definition of done
- [x] Making a plan puts `?p=…&g=…&m=…` in the address bar (e2e).
- [x] Copy link puts that URL on the clipboard (e2e).
- [x] Opening the link in a new tab gives the same phase 1 steps (e2e).
- [x] A step marked done is still done in the new tab, and the phase header counts it (e2e).
- [x] Bad links are ignored (unit: incomplete, unknown goal, unsafe product id).
- [x] Lint, types, unit (39) and e2e green.

## Result
**Shipped 2026-11-03 as v0.7.0.** About 120 lines of code: `core/advise/link.ts` (encode and decode), `state/progress.ts` (done per step), and small changes to the router, store and Advice view.
Found: the Meraki taxonomy still pulls Systems Manager (MDM) into phase 1 (BACKLOG 25).
