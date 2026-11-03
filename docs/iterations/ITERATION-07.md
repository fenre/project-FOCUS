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

## Follow-up · CSV out and back in (v0.7.1)
Fredrik: "what matters is not who it's taken to, but that it can be taken along", and "CSV export, but then we also need CSV import" (D-035).
- [x] Download CSV with UCL column names, one row per step, status as `implemented` / `not_started` (e2e).
- [x] Import on the start screen opens the plan with the file's statuses (e2e, with a file edited between export and import).
- [x] Semicolon files and lenient done values (unit).
- [x] Version note when a link or file is older than the catalog; lost done steps are named.
Prior art checked first: UCL exports use case lists as CSV and the inventory as JSON, and its Splunk app exports `uc_id,…,status`. None of them import CSV.
