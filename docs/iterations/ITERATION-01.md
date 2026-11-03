# Iteration 01: live data, first three, end to end

**Status:** done, 2026-11-02 (built by Claude in a cloud session, not Cursor; see Result)
**Goal:** a person can open the app, pick Cisco products, a goal and a maturity level, and see three real use cases in order, with their real SPL, all fetched live from the open catalog. It looks like the mockup.

This iteration exists to prove three assumptions that would kill the project if wrong:
1. The app can run entirely on the public API, with no copy, and still feel fast.
2. The recommender picks a sensible three from real data, with the tag safeguard.
3. The look matches the Cloud Control–style mockup in real code.

## In scope

- **Project setup:**
  - Vite, TypeScript (strict), Preact and signals;
  - ESLint, including the `core/` boundary rule, and Prettier;
  - Vitest and Playwright;
  - the no-copy guard script and a pre-commit hook (husky or simple-git-hooks);
  - `AGENTS.md` and `.cursor/rules/project-focus.mdc` (already present: follow them).
- **Styling:**
  - `src/styles/tokens.css` exactly from `design/VISUAL-SYSTEM.md`;
  - `base.css`, self-hosted Inter, and the dark radial-glow page background.
- **UI primitives:** Button (primary, outlined, ghost), Chip, Segmented, Tile (selectable product tile), OptionCard (goal and maturity), Badge, Card, Icon (inline SVG set). Plus a `/dev` route showing every primitive in every state.
- **Shell:** the TopBar from the mockup. The Project FOCUS mark and name, nav chips (Guided start, My plan, Catalog; only Guided start works, the others show a "Coming soon" state), and a catalog-version chip fed from the manifest. The search pill and help button are visual only.
- **Data layer:**
  - `core/catalog/config.ts`, `client.ts`, `types.ts` and `detail.ts` (abbreviated-key mapping per `HANDOVER.md` section 4);
  - a **Worker** that fetches `uc-thin.json` and `sourcetype-index.json`, parses them, and builds the indexes: by model tag, by sourcetype, and a reverse prerequisite map;
  - it answers queries (counts per product, recommend) with messages, not by sending the whole dataset to the main thread.
- **Taxonomy:** `core/taxonomy/products.ts` exactly from `HANDOVER.md` section 5.
- **Recommender:** `core/recommend/` exactly from `HANDOVER.md` section 6, including the safeguard and `excludedCount`.
- **Guided start screen:**
  - the domain segmented control with per-domain selected counts;
  - product tiles with **live counts** (safeguarded candidates per product), shown as "N use cases", or "No use cases yet" in amber;
  - cross-domain product search;
  - goal and maturity option cards;
  - the sticky action bar with a summary, and "Show my first three" (disabled until a product and a goal are chosen);
  - the shell and tiles render **before** the catalog arrives, with counts fading in when ready.
- **Plan screen (List view only):**
  - the left column has three numbered cards, then "Up next" with three locked rows;
  - the right column is the detail for the selected card, fetched from `/uc/UC-{id}/index.json`. It shows:
    - title and meta (criticality, wave, difficulty, UC id, subcategory, Splunk versions);
    - **Why this first** (`ge` + reason chips);
    - **SPL** with Search / Accelerated tabs (`q` / `qs`) and a copy button;
    - **How to implement** (`m`);
    - collapsed sections: Known false positives (`kfp`), Visualize it (`z`), Detailed implementation (`md`, rendered with lazy-loaded `marked`), References (`refs`);
    - "Open in catalog" (link to `/uc/UC-{id}/`);
  - a small muted line under the cards: "N tagged use cases skipped: search not written for this product" when `excludedCount > 0`.
- **Error states:**
  - catalog unreachable: a calm banner, "Can't reach the FOCUS catalog right now", with a Retry button;
  - detail fetch fails: an inline message in the detail pane.

## Known issue to watch (not to fix here)

The demo's #1, **UC-5.2.39 "Data Loss Prevention (DLP) Event Analysis (Meraki MX)"**, says in its own record that Meraki MX has no DLP engine and that the search is a weak proxy. It ranks first because the catalog marks it critical, crawl and beginner. The ranking is right; the catalog record is questionable. This is a catalog quality issue. It's logged in BACKLOG and will be addressed by trust grades (G-6), not by special-casing the recommender.

## Out of scope (in BACKLOG.md)

Service Worker/IndexedDB caching, hover prefetch, View Transitions, keyboard shortcuts, URL state, Started/Live state, My plan, Catalog view, the map, empty-state design, light mode.

## Definition of done

1. `npm run dev` serves the app. `npm run build` produces a static `dist/` that works when served from a sub-path such as `/focus/`.
2. With the network tab open on a cold load: the manifest, `uc-thin.json` and `sourcetype-index.json` each load **once**, and `uc-thin.json` is parsed in the Worker, never on the main thread.
3. The shell and guided start render before catalog data arrives, and product counts fill in after.
4. **Contract tests** (`tests/contract/`) hit the live API and assert every field this iteration reads. They're tagged so they can run separately from the unit tests.
5. **Unit tests** for the recommender, using **synthetic hand-written fixtures only**:
   - determinism (the same input gives the same output);
   - product diversity with 2 products;
   - the safeguard excludes a use case tagged `cisco_firepower` whose only sourcetype is `pan:threat`;
   - an empty wave is excluded;
   - category 25 is excluded;
   - `vendorFocus`: a use case with sourcetypes `cisco:firepower:alert` and `pan:threat` ranks below an otherwise equal one with only `cisco:asa`.
6. **E2E (Playwright):** pick Meraki + ISE + Secure Firewall, Catch threats, New to Splunk → three cards appear → the first detail shows SPL → copy works.
7. **The demo scenario sanity check:** against catalog 8.26.0, step 6 should return top 3 = **UC-5.2.39, UC-17.2.3, UC-5.4.8** (verified by simulation, see `HANDOVER.md` section 6.3). If the catalog version has changed, the IDs may differ, but **no** top-3 use case may have a `pan:` or `fgt` sourcetype. Write the actual IDs and the catalog version into the Result section.
8. The no-copy guard runs in pre-commit and passes. The bundle's initial JS is ≤ 60 KB gz (report the number).
9. Side by side with `design/mockup/` (Guided start and Plan list), layout, colors and spacing match. Attach two screenshots in `docs/iterations/screens/iter-01-*.png`.
10. Docs updated: this file's Result section, any deviations logged in `decisions/DECISIONS.md`, and new questions in `iterations/BACKLOG.md`.

## Cursor prompt

Paste everything between the lines into Cursor Agent (Claude Opus 5.5), in the `project-FOCUS` repo.

---

You are building **iteration 01 of Project FOCUS**. All code is written by you. The owners review.

**Before writing any code, read these in full:**
1. `AGENTS.md`
2. `docs/HANDOVER.md`
3. `docs/iterations/ITERATION-01.md` (this file: scope and definition of done)
4. `docs/design/VISUAL-SYSTEM.md` and `docs/design/SCREENS.md`
5. `design/mockup/Main.dc.html` (a visual reference only; it runs in a different runtime, so match its look, not its code)
6. The live API: fetch `https://fenre.github.io/splunk-monitoring-use-cases/api/v1/manifest.json`, then one record from `uc-thin.json` (stream it, it's 15 MB), and `/uc/UC-5.4.8/index.json`. Confirm that the fields in `HANDOVER.md` section 4 still match. If they don't, stop and report.

**Then reply with:**
- a short plan as a checklist, mapped to the definition of done;
- any conflicts between the docs and the live API.

Wait for "go".

**After "go":** build in small commits, in the order: setup → tokens and primitives → shell → data layer and Worker → taxonomy and recommender with tests → guided start → plan list and detail → error states → e2e → docs.

**Rules:** never commit catalog data, never invent content, never use hex colors outside `tokens.css`, and `core/` stays free of Preact and the DOM.

**When done:**
- verify every definition-of-done item and report how (commands and numbers);
- fill in the Result section of `docs/iterations/ITERATION-01.md`;
- update the iteration log in `docs/iterations/README.md`;
- commit and tag `iter-01`.

If something in the spec is impossible or clearly wrong: log it in `docs/decisions/DECISIONS.md` as a new entry, choose the least surprising option, and continue. Then tell me in the report.

---

## Result

**Built by:** Claude (Opus 5.5), in a Claude cloud session at Fredrik's request, instead of Cursor.
**Catalog:** 8.26.0 (generated 2026-10-29).

### Definition of done

| # | Item | Result |
|---|---|---|
| 1 | `npm run dev`; static build works under a sub-path | ✅ `npm run build` → `dist/`. `npm run build:subpath` → `dist-subpath/`, served at `/focus/`, and the full e2e passes there. |
| 2 | Each big catalog file loads once; uc-thin parsed only in the Worker | ✅ e2e asserts one request each for manifest, uc-thin and sourcetype-index. uc-thin is absent from the main document's resource timing. Main-thread JS heap 9.5 MB. |
| 3 | Shell and guided start render before data | ✅ Shell in ~150–260 ms. Counts fade in when the Worker is ready (0.6–2.4 s in tests). |
| 4 | Contract tests against the live API | ✅ `npm run test:contract`: 6 tests covering manifest, uc-thin fields, sourcetype index, the detail mapping and the demo scenario. |
| 5 | Unit tests on synthetic fixtures | ✅ `npm test`: 14 tests (safeguard, empty wave, category 25, vendorFocus, determinism, diversity, live progress, prerequisites, reasons, detail mapping, step splitting). |
| 6 | E2E: Meraki + ISE + Secure Firewall → three cards → SPL → copy | ✅ `npm run build && npm run test:e2e` |
| 7 | Demo IDs, no `pan:`/`fgt` in the top three | ✅ **UC-5.2.39, UC-17.2.3, UC-5.4.8**. Next: 5.8.15, 5.1.39, 5.2.21. 113 tagged use cases skipped by the safeguard. All three SPLs checked in the browser. |
| 8 | No-copy guard in pre-commit; initial JS ≤ 60 KB gz | ✅ Guard passes. Hook configured via simple-git-hooks (`npm install` sets it up). **Initial JS 18.6 KB gz**, CSS 12.0 KB. Lazy: marked 14.5 KB, DOMPurify 11.3 KB, Worker 4.3 KB. |
| 9 | Matches the mockup; screenshots | ✅ `screens/iter-01-guided-start.png`, `screens/iter-01-plan.png`. |
| 10 | Docs updated | ✅ This section, the iteration log, `adr/0001-stack.md`, DECISIONS D-017, and BACKLOG. |

### Measurements (e2e, cloud container, warm network)
- Shell visible: 148–256 ms.
- Catalog ready in the UI: 643–2,360 ms (cold network varies).
- "Show my first three" → cards painted: **68–129 ms**. Target is ≤ 100 ms. One cold run took 116–129 ms, before details were cached.
- No console errors. No horizontal scroll at 390 px.

### Product counts after the safeguard (catalog 8.26.0)
These differ from the mockup, which used raw tag counts: Secure Firewall 47 (raw 138), ISE 100 (raw 107), Cyber Vision 34 (raw 52). The rest are 91 tagged firewall use cases with non-Cisco searches. This is the tag audit (G-10) made visible.

### Deviations from the spec
1. **Built in a Claude session, not Cursor** (Fredrik's call).
2. **Added DOMPurify** to sanitize catalog markdown (security; ADR-0001).
3. **Vitest 4.0.18,** because of an npm resolver crash with 4.1.x (ADR-0001).
4. **E2E is a Node script using the Playwright library** (ADR-0001).
5. **Added "Data you need"** (add-on, sourcetype, fields) to the detail pane. It's in the mockup but wasn't in this iteration's list.
6. **Implementation steps** that arrive on one line ("1. … 2. …") are split into a list for display. The text itself isn't changed.

### Found while building
- **UC-5.2.39 is #1 and describes itself as a weak proxy** (Meraki has no DLP). This was already in BACKLOG; it's confirmed in the real UI.
- **The Secure Firewall count drops from 138 to 47 under the safeguard.** That's the clearest evidence so far for fixing the tags upstream.

### How to run
```
npm install
npm run dev               # http://localhost:5173
npm run check             # guard + lint + types + unit tests
npm run test:contract     # live API
npm run build && npm run test:e2e        # add --screens to refresh screenshots
npm run build:subpath && node tests/e2e/run.mjs --dist dist-subpath --base /focus/ --port 4318
npm run build && npm run size
```
