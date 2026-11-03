# Iteration 05 · The advisor

**Goal (D-031):** an IT operations manager, new to monitoring, answers three questions in his words and gets a phased plan in plain language: what first, what next, what later, and why. Plan: `PLAN-05-08.md`.

## Scope
**In:**
- a guided start in customer language;
- the Plan view as home, with three phases;
- step cards (what it does, effort, what it answers, what you need, builds on), with "For your Splunk team" for the technical detail;
- "See why" into the map;
- one set across Plan, Map and Details;
- the foundation rule;
- a plain-language layer and a jargon check;
- print / save as PDF;
- trust guards.

**Out:**
- value statements (iteration 06, waiting on the UCL outcome run);
- URL state, Back and share links (iteration 07);
- progress (iteration 07).

## Definition of done
- [x] Cold-start check: "Catalyst switches + Meraki, problems from users, little monitoring" gives a three-phase plan with basics first (live data, see CHANGELOG v0.5.0).
- [x] Every product named appears in phase 1 (e2e).
- [x] No jargon outside "For your Splunk team" (e2e).
- [x] "See why" opens the map on the step; the map's "Open details" returns to it (e2e).
- [x] Lint, types, unit (31) and e2e green; screenshot reviewed.

## Result
**Shipped 2026-11-03 as v0.5.0.** Code:
- `src/core/advise/advise.ts`, `src/core/advise/plain.ts`;
- `scoredCandidates` in `src/core/recommend/engine.ts`;
- `src/features/advice/Advice.tsx`;
- the Plan, Map and Details wiring in `src/features/plan/Plan.tsx`;
- the print theme in `tokens.css`.

**Found while building:**
1. **Phase 1 first missed a product.** For Meraki + ISE + Firewall, the firewall didn't appear at all. Fixed with a step per product.
2. **Phase 3 wasn't "further"**: basic AP uptime landed there. Fixed by ordering phases on wave and difficulty.
3. **Phase 2 gave a newcomer IPv6 protocol checks.** Fixed: crawl before walk on reused data.
4. **The Palo Alto add-on appeared on a Cisco firewall step in the customer view** (DATA-FIXES #1). It's now guarded.
5. **Meraki includes Systems Manager** (BACKLOG 25).

**Cold-start notes (Fredrik to add his own):**
- 16 steps is a long page. Consider folding phases 2 and 3 by default.
