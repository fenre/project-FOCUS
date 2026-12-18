# Decision log

Newest at the bottom. Each entry gives what was decided, why, who decided, and its status.
Status values: **Accepted**, **Superseded by D-xxx**, **Open**.
Don't rewrite old entries. Add a new one that supersedes them.

---

### D-001 · Two products, two names
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- **FOCUS** (Free and Open Catalog of Use Cases for Splunk) is the open, MIT-licensed catalog, `fenre/splunk-monitoring-use-cases`. It keeps its current interface.
- **Project FOCUS** is this repo: the closed, sleek frontend.
- "Project FOCUS" is an internal project name. Don't expand the acronym inside Project FOCUS, since "Free and Open" contradicts a closed product. The final product name is decided at launch.

### D-002 · Never push too many use cases
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- The guided flow shows **three** recommended use cases in order, plus the next three as locked. Nothing else.
- When step 1 is marked live, the next one unlocks.
- **Why:** the catalog has 16,689 use cases. Less experienced Splunk users need a starting point, not a list.

### D-003 · Selecting a Cisco product filters use cases
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- Products are grouped by domain: Networking, Security, Compute, Observability, Collaboration. This mirrors how Cisco groups Cloud Control.
- Matching uses catalog model tags only (`equipmentModels`), never title text.
- Products with no tagged use cases are shown, marked "No use cases yet". See D-010.

### D-004 · Standalone; Cloud Control is a style reference only
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted. Supersedes earlier drafts that assumed a Cloud Control port.
- Project FOCUS is **not** in Cloud Control, and we don't assume it ever will be.
- No Cloud Control branding, tenant switcher, app launcher, pinned products, Assistant or AI Canvas.
- The look and feel follows Cloud Control: dark, the same component patterns and the same color logic (see `design/VISUAL-SYSTEM.md`).
- The AI hand-off is "Copy as AI prompt", which works with any assistant the user already has.
- **Why:** the Cloud Control app platform (Studio, App Builder, Marketplace) isn't generally available and has no public developer contract. Designing around it would add dependencies we can't verify.
- **Note:** keeping a clean data layer still makes a later port cheap, but nothing is built for it now.

### D-005 · Dark mode only
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted

### D-006 · The open catalog is the only content source; no copy
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- All use case content is fetched at runtime from the public catalog API (`https://fenre.github.io/splunk-monitoring-use-cases/api/v1/…`).
- No fork, no snapshot and no build-time download.
- **If Project FOCUS needs data the catalog lacks, we propose it for the open catalog** and log it in `data/CATALOG-DATA-GAPS.md`.

### D-007 · Premium enrichment is kept separate
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- Enrichment that would only exist in a paid product isn't added to the open catalog and isn't built into Project FOCUS yet. Examples: customer-specific sizing, benchmarked value figures, verified field-capability checks.
- Each such item is logged as **premium** in `data/CATALOG-DATA-GAPS.md`, so the idea isn't lost.

### D-008 · Joint ownership with Simon
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- Fredrik and Simon Ric-Hansen collaborate. Both try out ideas in their own prototypes (Use-Case Graph, fabric view, VISTA), and both will own the finished product.
- Ideas taken from either side are credited in `references/COLLABORATOR-IDEAS.md`.

### D-009 · The relationship map: a fabric without the hairball
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted (design), mockup in progress
- We build a graph of how data connects to value, inspired by the Use-Case Graph's fabric. It differs in three ways:
  1. **Never render all connections.** By default, only the user's own three threads are drawn.
  2. **Expand one hop on request.** Selecting a brick shows what else connects to it, **bundled as a count** (for example "+79 more use cases"), not as 79 lines.
  3. **Simple by default.** Regular users see four columns: You run → It sends → Use case → You get. A "Detailed" toggle shows all seven: Source → Add-on → Sourcetype → Data model → Use case → Measure → Outcome.
- Full spec: `design/FABRIC.md`.

### D-010 · Show gaps honestly
- **Date:** 2026-11-02 · **By:** Claude (recommendation), confirmed by Fredrik (D-013) · **Status:** Accepted
- Products with no use cases, and spine hops the catalog can't fill (KPI, outcome, CIM), are **shown** as dashed amber "data gap" bricks, not hidden.
- **Why:** a filter that silently removes things is worse than no filter (a principle from the Use-Case Graph). Visible gaps also make the case for catalog work.

### D-011 · Visual system: adopt the Use-Case Graph's sampled Cloud Control tokens
- **Date:** 2026-11-02 · **By:** Claude (recommendation) · **Status:** Accepted in the mockup, pending review
- Colors were sampled from public Cloud Control captures by the Use-Case Graph project. These rules apply:
  - **blue means clickable, and nothing else;**
  - **cyan means state**, including data in motion;
  - **there is no green.** Healthy is teal-cyan.
- This replaces Claude's earlier hand-approximated palette, which wrongly used green for "Crawl" and "Live".

### D-012 · Spec and Cursor prompt come after UI sign-off
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- The build spec and the Cursor kickoff prompt are written only once the UI is signed off.
- The early drafts are kept in `docs/drafts/`, marked as partly superseded.
- Code is written in Cursor (Opus 5.5), from a handover document produced here.

### D-013 · Outcomes and KPIs: AI drafts, humans review, then upstream
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- Outcome and KPI fields (gaps G-1, G-2) are drafted by AI, reviewed by Fredrik and Simon, and only then proposed to the open catalog.
- Unreviewed drafts never ship, in the catalog or in Project FOCUS.
- Process, schema, writing rules and kill switch: `data/AUTHORING-OUTCOMES.md`.
- The 20-record pilot found **5 Cisco-tagged use cases whose SPL targets another vendor or platform** (G-10). Tag fixes come before outcomes at scale.

### D-014 · Fix Cisco tagging before outcomes at scale; the owners rewrite the wrong use cases
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted. Variant structure: **Open**.
- A full audit of 1,146 Cisco use cases (`data/CISCO-TAG-AUDIT.md`) finds two causes:
  1. Multi-vendor use cases whose single SPL is the other vendor's (38). This was Fredrik's hypothesis, and it's confirmed: 12 of 62 Secure Firewall use cases are Palo Alto or Fortinet only.
  2. Keyword-driven auto-tagging that attached Cisco to unrelated use cases (86). For example, 40 music-practice and 12 Power BI / Microsoft Fabric use cases are tagged ACI.
- Fredrik and Simon rewrite the affected use cases upstream. Prompt: `cisco-tag-audit/CURSOR-PROMPT-cisco-tag-fix.md`, kept with the CSV.
- **Open:** Cisco versions as `splVariants[]` inside the same use case (recommended, keeps permanent IDs), or as separate use cases.
- Outcome drafting (D-013) resumes after the tags are fixed.

### D-015 · Build in small iterations; the handover is v1
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- Building starts. Work is split into small, shippable iterations ("100 iterations ahead"). Each is specified in `docs/iterations/ITERATION-NN.md`, with a Cursor prompt and a result section.
- `docs/HANDOVER.md` (v1) is the single source of truth. `docs/drafts/` is history only.
- This supersedes the part of D-012 that waited for full UI sign-off: the UI is refined iteration by iteration in real code.

### D-016 · Recommender prefers Cisco-specific searches (`vendorFocus`)
- **Date:** 2026-11-02 · **By:** Claude (recommendation, from simulation on live data) · **Status:** Accepted pending review
- Use cases whose sourcetypes include a competing vendor's get −40.
- **Why:** the sourcetype safeguard alone let UC-5.2.3 (Palo Alto SPL, one Cisco sourcetype indexed) into the demo's next three.
- Penalize on sourcetypes only. Penalizing on `equipmentModels` wrongly demoted UC-17.2.3, which is tagged multi-vendor but has a pure Cisco ASA search.

### D-017 · Iteration 01 built in a Claude session; DOMPurify added
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- Fredrik chose to have Claude build iteration 01 directly instead of Cursor. The iteration file's Cursor prompt stays as the template for later iterations.
- Catalog markdown is third-party content. It's sanitized with DOMPurify before rendering (ADR-0001).
- Result and measurements: `iterations/ITERATION-01.md`.

### D-018 · The fabric is the core of Project FOCUS; pulled forward to iteration 02
- **Date:** 2026-11-02 · **By:** Fredrik · **Status:** Accepted
- "The fabric will be the fabric of this project." The map moves from backlog items 3–4 (iterations 4–5) to iteration 02, and speed and memory moves to iteration 03.
- The map is a second view of the same plan (List / Map), not a separate screen. It reuses the plan's three recommendations and never queries more threads.
- Hard limits are enforced in code (`src/core/map/fabric.ts`): at most 3 threads, at most 1 bundle. A unit test covers both.
- The "+N more" count comes from the Worker (`neighbors` message). The full index never reaches the main thread.
- Gaps (outcome G-1, KPI G-2, CIM G-3, add-on G-4) are drawn as dashed amber bricks with the gap id in the side panel. Nothing is filled in.
- Result: `iterations/ITERATION-02.md`.

### D-019 · Roles: UCL is the data, FOCUS is the guided layer; built as a website first
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- The Use Case Library (UCL, the open catalog, 16k+ use cases) is the data foundation. It stays open source and lives its own life.
- Project FOCUS reads from UCL and is the visualization and guidance layer: it helps people find the right use cases. UCL works for technical users; FOCUS is for everyone else.
- Primary users: sellers, SEs and others **at their own PC**. Not a meeting tool. No meeting mode for now.
- `graph.html` in UCL was an early exploration and will probably be removed. It is not a model for FOCUS.
- FOCUS may become an app in Cisco Cloud Control later. Until then it runs as a website. (D-008 still holds: no Cloud Control branding or dependencies today.)
- Starts with Cisco because Cisco pays; other vendors' use cases come later.

### D-020 · Content quality is logged, not debated; UX and UI come first
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- Data problems found while building go to `data/DATA-FIXES.md` as one line each. They don't block an iteration and aren't raised again in conversation.
- A manual quality pass on content happens once structure and workflow settle. Until then iterations focus on UX and UI.

### D-021 · Outcomes on every use case, best effort now; supersedes D-013's "unreviewed drafts never ship"
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- Every use case gets an outcome. Fredrik has asked Cisco's Business Value team for help; until they deliver, AI researches and writes **best-effort placeholders**.
- Placeholders are marked as such in the data (`source: "ai-best-effort"`) and in the UI, so the Business Value team's versions can replace them later without guessing what was a draft.
- Supersedes the D-013 rule that unreviewed drafts never ship. The rest of D-013 (process, schema) still applies.

### D-022 · Legibility, not a number: the map fills the screen
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- Fredrik's requirement was "never push so many that it becomes a hairball" (the counter-example had over a thousand threads). "Three" was Claude's translation of that, not his rule.
- The map now shows as many ranked use cases as fit the screen legibly: at least 3, at most 12 in Simple, 8 in Detailed (`threadsThatFit`, `MAX_THREADS` in `src/core/map/fabric.ts`). It re-measures when the window changes size.
- Rows are grouped by product, then feed, so lines run mostly straight and shared bricks gather the threads they serve. Labels keep the recommendation rank (#1 = start here; steps 1–3 match the list).
- The recommender ranks up to 12 (`RANKED_MAX`); `top` and `next` are unchanged, `more` is new.
- The list view keeps three plus three up next for now. Whether it should grow too is open. → Resolved in iteration 03: same ranked set in both views.
- Updates AGENTS.md rules 3 and 8 and FABRIC.md's "3 threads" limit.

### D-023 · Hosted on public GitHub Pages
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- The app is published to **https://fenre.github.io/project-FOCUS/** by `.github/workflows/pages.yml` on every push to `main`. It runs `npm run check` first, then builds with `--base=/project-FOCUS/` and copies `index.html` to `404.html` so deep links work.
- **The site is public even though the repo is private.** What's exposed: the built app (minified JS and CSS). The data comes from the public open catalog. Docs, decisions and session transcripts stay private in the repo.
- Revisit before anything confidential goes into the app, or when a Cisco-internal host becomes available (Cisco enterprise Pages, Cloud Control).
- 2026-11-03: Fredrik considered making the whole repo public and chose instead to upgrade his GitHub plan so Pages can publish from the private repo. The repo stays private. Live since 2026-11-03, with the guided flow, list and map checked on the live URL.

### D-025 · Results open on the map
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- Fredrik: the map is the backbone (D-018), so it's what people land on after the guided start. Until v0.3.0 the list was the default and the map was a tab you had to find.
- `planView` defaults to `'map'`. The switch reads Map | List.
- Cost: first paint after the click is about 170 ms on the map against about 100 ms for the list. Iteration 04 (speed) owns it.

### D-026 · Session logs are private and stay local
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- Session logs in `docs/sessions/` are written during every session (the rule stays), but they don't go to GitHub. `.gitignore` excludes everything there except the README.
- Session 01 was committed earlier on 2026-11-03 and has been removed from `main`. It still sits in the private repo's git history (commits up to #9). Removing it from history needs a force-push to `main`, which only Fredrik can do.
- Copies live in the local project folder and in the claude.ai project "Project FOCUS".

### D-027 · "+N more" pages the map instead of opening a list
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- Clicking a bundle folds the user's threads into one line and draws the next use cases through the selected brick, as many as fit, with "+N more" for the next page. Fredrik: rather than a side panel, fold the top ones and expand the next X, "and so on".
- Keeps the map as the backbone (D-018, D-025). Never more than fit on screen (D-022), and still one bundle.
- Supersedes the v0.3.2 side-panel list.

### D-028 · Choose before you expand; facets, breadcrumb, hover and keys (iteration 04)
- **Date:** 2026-11-03 · **By:** Fredrik ("use everything you've learned from the research") · **Status:** Accepted
- **Chooser for large bundles:** when a bundle exceeds three pages of what fits (`needsChooser`), the map first shows a slice chooser with counts. Smaller bundles page directly (D-027).
- **Facets:** Criticality, Stage and Type (`monitoringType`). One value per group; groups combine. Counts are computed against the other groups' filters.
- **Navigation:**
  - The breadcrumb is the way back.
  - `Esc` steps back one level.
  - `+`/`-` set depth and `←`/`→` page.
  - Hover previews a thread.
- **Category is not a facet:** the open catalog's light index has no category names (DATA-FIXES #4).
- Sources: Linkurious Selective Expand, Graphistry histograms, SSE status filters, Cambridge Intelligence reversible navigation, ITSI hover, Kumu depth keys (`references/GRAPH-UX-RESEARCH.md`).

### D-029 · Simple is the seller perspective: fewer choices
- **Date:** 2026-11-03 · **By:** Fredrik (chose option A) · **Status:** Accepted
- Claude's review: v0.4.0 gave Simple a chooser and a facet strip that did the same job twice, filter groups with a single value, and an always-visible gaps toggle and key hint. Too much for the D-019 audience.
- **Simple:**
  - "+N more" shows the best first;
  - one "Narrow down" button with criticality only;
  - no facet strip and no gaps toggle (gaps always on);
  - keys behind "?".
- **Detailed** keeps the full chooser and facets (D-028).
- One-value filter groups are hidden in both.
- **Kill switch:** if a first-time user needs the controls explained before getting going in Simple, it's still too much.

### D-030 · Fredrik is the reference user; no separate user test
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- "Skip the one real user thing. I am that user."
- Mitigation for the builder's blind spot: a cold-start check in a private window at the end of each iteration (`iterations/PLAN-05-08.md`).

### D-031 · FOCUS is an advisor for the customer; the plan is the product
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted. Refines D-019 (who the user is).
- **Primary user:** an IT operations manager at a customer, new to monitoring, who wants advice: what first, what later, business and operational value, in plain language. Sellers and SEs use the same flow with him.
- **The output is a phased implementation plan** (Phase 1 start here, Phase 2 next, Phase 3 later), not just a ranked set. The map becomes "see why".
- **Customer language everywhere.** Catalog terms (sourcetype, CIM, SPL) go behind "For your Splunk team".
- **Trust rule for value statements** in the customer view: high or medium confidence only, drafts marked, no unsourced numbers.
- Plan: `iterations/PLAN-05-08.md` (v2).

### D-032 · The advisor's rules (iteration 05)
- **Date:** 2026-11-03 · **By:** Fredrik ("build out the plan as far as it goes now") · **Status:** Accepted
- **Phases come from catalog data only:** wave, difficulty, monitoring type, prerequisites and shared feeds. Caps: 6 / 5 / 5.
- **Phase 1:**
  - every product named gets a step;
  - foundations first (Availability, Fault, Performance, Capacity, Reliability, Operations, Change, Configuration, Inventory), at crawl stage and beginner/intermediate;
  - then other device kinds of the same product;
  - then more basics on the same data.
- **Phase 2:** next steps on data the plan already collects, crawl before walk. Specialist protocol checks don't land as step 2 for a newcomer.
- **Phase 3:** run stage and advanced or expert work first, product by product.
- **Plain language** comes from one module (`core/advise/plain.ts`), and e2e fails on jargon outside "For your Splunk team".
- **Trust:**
  - value only when confident;
  - add-on names in the customer view only when Cisco, Meraki or Splunk.
- **One set:** Plan, Map and Details show the same steps in plan order.

### D-033 · Marked placeholders for missing data; keep it simple
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- "Use placeholders for everything that lacks enough data. We can fix the content later or in parallel. Remember KISS, but don't cut essential things."
- Placeholders are:
  - **marked in the data** (`source: 'placeholder'`) and **in the UI** (a "placeholder" tag);
  - kept **in one module per kind** (`core/advise/value.ts` for value);
  - **replaced, not extended,** when real data arrives.
- They describe the *type* of value (e.g. Availability → "Fewer outages that stop people working"), never a specific claim or a number.
- Updates AGENTS.md rule 2.

### D-034 · A plan has a link; progress stays in the browser
- **Date:** 2026-11-03 · **By:** Claude (iteration 07, under D-031 and D-033) · **Status:** Accepted
- The plan's inputs live in the URL: `/plan?p=<products>&g=<goal>&m=<maturity>`. Opening or reloading that link makes the same plan. Unknown or malformed values are ignored, never guessed.
- "Copy link to this plan" puts that URL on the clipboard.
- "Done" per step is saved in `localStorage`, keyed by the plan link, and only there. No accounts, no server. If storage is blocked, the plan still works; progress just isn't remembered.
- "Ready to start?" at the end of the plan is placeholder hand-off copy (no partner link) until the owners decide who the customer goes to next.
- Not in the URL: which view (Plan, Map, Details) is open. KISS: the link is for the plan, not the screen.

### D-035 · The plan travels as CSV, out and back in
- **Date:** 2026-11-03 · **By:** Fredrik ("CSV export, but then we also need CSV import"; "what matters is that it can be taken along") · **Status:** Accepted
- **One format.** One row per step. Column names and status values follow UCL (`uc_id` as `UC-x.y.z`, `status` as `not_started` or `implemented`, like the UCL Splunk app), so a FOCUS file joins with UCL's exports. UCL has three exports in three shapes (catalog CSV, inventory JSON, app CSV); FOCUS keeps one.
- **Every row carries `plan_link`,** so the file alone can reopen its plan. No metadata rows: they break Excel sorting and task-tool imports.
- **Import** is lenient where people edit: comma, semicolon (Norwegian Excel) or tab, any column order, and done as `implemented`, done, yes, x, ja, true or 1.
  - A FOCUS file opens its plan with its statuses.
  - A file with only `uc_id` and `status` (e.g. a UCL export) applies its statuses to the open plan.
  - Done steps that are no longer in the plan are named, never dropped silently.
- **The link carries the catalog version** (`&v=8.26.0`). When the catalog has moved on, the plan says so in one line. Progress is keyed without the version, so a catalog update keeps what's done.
- "Ready to start?" becomes "Take it with you": about carrying the plan, not about who receives it.

### D-036 · Comma, in FOCUS and UCL
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- "CSV stands for comma-separated values, so we stick to that." Exports use comma in FOCUS and, when UCL's exports are unified, in UCL too.
- Known cost: double-clicking the file in Norwegian Excel puts everything in one column. The BOM keeps UTF-8 right, and the import still reads semicolon files that Excel saves.

### D-037 · No Service Worker or IndexedDB cache; no visual snapshots (for now)
- **Date:** 2026-11-03 · **By:** Claude (iteration 08, under D-006 and D-033's KISS) · **Status:** Accepted
- **Measured first.** The live catalog is sent with `Cache-Control: max-age=600`. A repeat visit is ready in about 0.9 s against about 2.0 s cold; what remains is parsing in the Worker, not the network.
- A Service Worker or IndexedDB copy would save under a second at the cost of a second copy of the catalog that can go stale, against "live, never copied" (D-006). Not now. Revisit if a real user on a slow line says start-up hurts (BACKLOG 27).
- **Visual snapshots** compare pixels against a stored picture. With live data the pictures change whenever the catalog does, so they would fail for the wrong reasons. The screenshots in `docs/iterations/screens/` stay as review material; axe and the e2e scenarios guard behaviour (BACKLOG 28).
- **Budgets** are measured inside the page (click to element in the DOM): plan 400 ms, map 400 ms, shell 2 s, initial JS 60 KB gzipped. Measured on 2026-11-03: plan about 80 ms and map about 30 ms, so the PLAN-05-08 target of under 100 ms is met. The 180 ms reported in earlier iterations was mostly the test runner's own round trips.

### D-038 · Cisco versions live as `splVariants[]` inside the same use case
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted. Closes the open point in D-014.
- A multi-vendor use case keeps one ID and gets `splVariants: [{ model, sourcetypes[], splunkbaseAppId, q, qs?, notes? }]`. The existing `q` stays as the default. No new use case IDs (permanent IDs, UCL ADR-0016).
- `uc-thin.json` exposes `variantModels[]`, so FOCUS can pick the variant for the customer's product without fetching the detail (BACKLOG 9).
- Rejected: one use case per vendor. It would add about 39 IDs and near-duplicates to a catalog that is already too big.

### D-039 · UCL aims for breadth; FOCUS is the curation layer
- **Date:** 2026-11-03 · **By:** Fredrik · **Status:** Accepted
- "The catalog is about uses of Splunk, not business use cases for Splunk. The goal is as many as possible. If we reach 100,000 at some point, that's good. It means FOCUS is even more important."
- UCL keeps every category, including the 6,432 personal and hobbyist use cases (category 25). Volume is a goal there, not a problem to fix.
- **For FOCUS this means:**
  - FOCUS never assumes the catalog is curated. The product safeguard (sourcetype evidence, D-016) and the plan's caps (D-022, D-031) are what keep the customer view small and relevant, and they stay strict.
  - Trust signals (status, review, generated vs. written; G-6) become more important as the catalog grows, so FOCUS can prefer reviewed content.
  - FOCUS must not depend on loading the whole catalog in the browser. At 100,000 use cases `uc-thin.json` would be about six times today's size (BACKLOG 29).
- **For UCL this means** the build must scale with the number of use cases. GitHub Pages documents a 1 GB limit per published site and a 10-minute deploy timeout; the local `dist/` for 16,717 use cases is already 1.6 GB, and one build takes about 161 s. That is tracked as Todoist tasks in UCL, not here.

### D-040 · Explore: seller navigation of the catalog, a second mode in FOCUS
- **Date:** 2026-12-18 · **By:** Fredrik · **Status:** Accepted (decision only; no feature code, no iteration scheduled). Refines D-019 and D-031 (who the user is); amends HANDOVER section 1 ("not a catalog browser"). Written before D-044 and reconciled with it.
- **Context:** Splunk and Cisco sales people need a fast way to navigate the whole catalog (16.7k use cases) by business value, business area, user group, sourcetype, vendor product and relationships. That navigation tool belongs in FOCUS. The catalog repo stays the data source and the data pipeline.
- **Decided:**
  1. **Scope:** sellers and SEs navigating the catalog become a second audience. It is a new **Explore** mode in the same app (a separate lazy route), not a separate app. The customer's plan stays the default product and keeps customer language (D-031, D-032); catalog terms are allowed in Explore.
  2. **Delivery:** runtime fetch of an export the catalog builds and publishes (a `nav` namespace under its `api/v1/`). D-006 stands: no copy, no snapshot, no build-time download. The catalog repo owns the registries, enrichment, validators and exports (including a graph export); FOCUS owns the UI, the query engine and the ranking.
  3. **Timing:** wait for enrichment. The Explore UI is not built until the catalog's controlled registries and a reviewed enrichment pilot exist and the export is published. Until then FOCUS only records requirements.
  4. **Breadth:** Cisco and enterprise first, as Fredrik chose. D-044 dropped "starts with Cisco because Cisco pays" from D-019, so this is a default order for Explore, not a vendor tie; widening it is later product work. Personal and hobby use cases (category 25) are hidden by default in Explore and can be shown on request. They stay in the catalog (D-039).
  5. **Graph:** an in-app graph first, built on the map's rules (never everything, one bundled hop, a legibility cap: D-009, D-022). Graphistry is optional and later, and only through the catalog's graph export.
- **Still open** (to be decided before the Explore iteration starts):
  - Whether the catalog's vendor-product registry becomes the source of truth for FOCUS's Cisco product list (`src/core/taxonomy/products.ts`).
  - Whether AI-inferred facet values are shown, marked as drafts, or only authored values (D-021 allows best-effort markers for outcomes only).
  - Who signs off the business-outcome and persona lists (Cisco's Business Value team is no longer involved, D-044; Fredrik, Simon or contributors).
  - Graphistry details if it is ever used: whose account, hosted or self-hosted, and whether catalog data may go to that service.
- **Hosting** is settled by D-044: public repo and public Pages.
- **Not decided or changed here:** the export format and file list. The proposal is in the Project store's `internal/focus-navigation-plan.md` and becomes an ADR or HANDOVER section when the catalog side lands.
- **Rules that still hold:** D-006 (no copy), D-039 (no dependence on loading the whole catalog in the browser), the 60 KB initial JS budget, dark only, tokens only, and `src/core/` pure.

### D-042 · A merge gate on pull requests, and a nightly run against the live catalog
- **Date:** 2026-12-18 · **By:** Cursor agent, from the project review (section 3, item 2) · **Status:** Accepted
- **Why:** nothing stopped a bad merge. `npm run check` ran only in Pages, after the merge, and broke `main` three times on 3 November (LEARNINGS 9). Contract tests never ran in CI.
- **The gate:** a new `CI` workflow (`.github/workflows/ci.yml`) runs on every pull request to `main`. Its one job, named **`check`**, runs `npm run check` (guard, lint, typecheck, unit tests), `npm run build` and `npm run size`. It does not touch the live catalog, so a catalog outage never blocks a merge. The job name is stable so it can be required: rename it only together with that setting.
- **The nightly run:** `.github/workflows/nightly.yml`, job **`live-catalog`**, runs `test:contract` and the e2e scenarios against the live catalog every day at 04:00 UTC, and by hand (`workflow_dispatch`). On failure it opens one issue, "Nightly live-catalog check failed", or comments on it while it is open; the next green run closes it. It also runs on pull requests that change the workflow file, without touching issues.
- **E2E stays as it is** (every PR and `main`, not required): it uses the live catalog, and an outage should not block merges (D-037's reasoning for Pages).
- **Single developer** (Fredrik: "There will be no other developers or reviewers. This is a single developer project. Make it simple."): Fredrik reviews in chat, and pull requests need no approvals. The gate is CI, not a second person.
- **One optional setting:** require the status check `check` on `main` (HANDOVER section 10b). It needs GitHub Pro on a private repo; without it, `check` still runs on every PR but doesn't block the merge.

### D-043 · Trust the catalog's tags, no vendor preference, show the draft search for the chosen product
- **Date:** 2026-12-18 · **By:** Claude (mapping, iteration 09) and Fredrik (removing the safeguard) · **Status:** Accepted. Supersedes D-014's FOCUS safeguard (HANDOVER §6.2 rule 2) and D-016 (`vendorFocus`).
- **Every `cisco_*` model tag in the live catalog maps to a product.** A contract test fails when one doesn't, so FOCUS can't silently fall behind again. Tags with no use cases are not mapped.
- **`sourcetypePrefixes` copy the sourcetype globs** that the open catalog's registry declares as evidence for each model (`tools/build/enrichment.py`, `EQUIPMENT` → `cisco` → `models[].evidence`), with the `*` removed. FOCUS no longer guesses prefixes. Two guesses (`duo:`, `cisco:umbrella`) had never matched real data.
- **Where one product sells another, they share a product rather than adding a tile with one or two use cases:**
  - Identity Intelligence goes under Duo;
  - Malware Analytics goes under Secure Endpoint;
  - Email Threat Defense goes under Secure Email;
  - Unity Connection and IM and Presence go under Unified CM.
  The sublabels say so.
- **`cisco_umbrella` feeds Umbrella and Secure Access.** Upstream defines it to cover both (`cisco:cloud_security:*`).
- **A product never takes a broad tag it only shares.** Catalyst wireless with `cisco_ios` would list all 178 IOS use cases as wireless. It stays on `cisco_wlc` until upstream tags the C9800 searches (DATA-FIXES #6, BACKLOG 31).
- **The sourcetype safeguard is removed** (Fredrik, 2026-12-18: "remove it entirely and trust the upstream tags"). A tagged, eligible use case is a candidate. The "N tagged use cases skipped" line goes with it. Upstream's tag audit runs in CI, which is the condition §6.2 set. Measurements: `data/SAFEGUARD-REVIEW.md`.
- **Principle (Fredrik, 2026-12-18):** "No vendors are more preferred than others. Don't hide useful stuff. Every use case is a potential first-class citizen."
  - **No vendor-based exclusion or penalty anywhere.** `vendorFocus` (D-016, −40 for a fixed list of other vendors' sourcetypes) is removed. Use cases rank on their merits, whatever data their search reads. A selection-relative exclusion rule was built and dropped the same day for this reason.
- **Show the draft search for the chosen product** (`qv`, BACKLOG 30a; look approved by Fredrik after a mockup):
  - The first variant, in catalog order, whose `model` is one of the product's models wins (`core/catalog/variant.ts`).
  - The plan card says "First draft: written for your …, a specialist hasn't checked it yet" (amber, outside "For your Splunk team", no catalog terms). Upstream marks every variant `draft` with `requiresSmeReview`.
  - The add-on is the variant's Splunkbase app, named from the catalog's `splunkbase-index.json` (loaded once, only when a draft needs it).
- **Add-ons (updates D-032's trust rule, "add-on names in the customer view only when Cisco, Meraki or Splunk"):** the principle settles it, so "You need", "For your Splunk team" and Details list every add-on the step's searches need, whatever its vendor: the draft's, then the catalog's (`ta_link`).
  - An add-on is labelled "for other equipment" when its name names a vendor other than the step's product's (`vendorOfName`, `taxonomy/vendors.ts`), or when it comes with a "Not written yet" search. It is never hidden.
  - Generic add-ons (no vendor in the name) are listed without a label. The catalog's add-on errors (DATA-FIXES #1) now show up labelled instead of disappearing.
  - On 9.0.0, 45 plan steps across all products, goals and maturities show an add-on labelled this way; the labelling guard checks every one.
  - **The catalog's default search is never hidden.** It is shown in full beside the draft, labelled "written for other equipment". The accelerated search goes with the draft when it names no sourcetype (a data model search).
  - The map's feed and add-on, and the CSV (`you_need`, new `search_note`), use the draft.
  - **No matching draft:** when the search reads vendor data and none of it is the step's product's vendor's, the step stays in the plan with a dashed amber "Not written yet". Whose data a sourcetype is comes from the product's own prefixes, then `taxonomy/vendors.ts` (each product carries a `vendor`). Generic data (syslog, data models) gets no label. On 9.0.0 one plan step is in that state: UC-18.3.5 for Nexus (an Arista-only search).
  - The vendor list and the `vendor` field only label. Nothing is excluded or ranked by them.
- **Tests:** guards that encoded vendor preference (no `pan:`/`fgt` in SPL, no "Palo Alto" in the customer view) are replaced:
  - **Labelling guard** (`tests/contract/plan-search.contract.test.ts`, run before e2e by `npm run test:e2e`): for every product, goal and maturity, every tagged use case is a candidate; a step with a draft for its product shows that draft; a step whose search reads none of its vendor's data and has no draft carries "Not written yet". It reads the live SPL, not the sourcetype index (DATA-FIXES #7).
  - An e2e scenario checks the labels in the page, including UC-18.3.5 staying in the Nexus plan.
  - A unit test checks that vendor changes neither candidacy nor score.
  - The jargon guard stays.

### D-044 · Project FOCUS is open source (MIT) and public
- **Date:** 2026-12-18 · **By:** Fredrik (open source, MIT, public repo, clean history); wording by a Cursor agent · **Status:** Accepted. Supersedes the parts of D-001, D-004, D-011, D-019, D-021 and D-023 that assume Cisco ownership, a Cisco context or a private repo. The rest of those entries still holds.
- **Why:** Fredrik has left Cisco and takes Project FOCUS with him as an open-source project. Its purpose: help anyone on their monitoring, security, observability and data journey with Splunk find where to start and how to progress, on any equipment or platform the open catalog covers.
- **Licence:** MIT, copyright Fredrik Lima Sudmann (`LICENSE`), like the open catalog. `package.json` keeps `"private": true`; it only stops an accidental npm publish.
- **Repo:** made public once its history is cleaned: the session 01 transcript (D-026), `docs/drafts/` ("Cisco property" and Cisco-internal hosting), `design/mockup/` (real catalog records) and `docs/references/COLLABORATOR-IDEAS.md` (notes on collaborators' prototypes) are removed from every commit, and Claude session links are removed from commit messages. This change also deletes those three from `main`.
- **What changes in each superseded entry:**
  - **D-001:** Project FOCUS is not closed, so "don't expand the acronym because Free and Open contradicts a closed product" no longer applies. The final name is still open; keep "Project FOCUS" until a later decision names it.
  - **D-004:** Cloud Control is no longer a style reference. What stays, as FOCUS's own rules: no branding of any vendor's product, no embedded AI assistant or canvas, and "Copy as AI prompt" works with any assistant.
  - **D-011:** the token values and their rules (blue means clickable, cyan means state, no green, amber marks gaps) stay as FOCUS's palette, with no visual change. Where the values came from is kept as history in `design/VISUAL-SYSTEM.md`. A new visual identity, if wanted, is new visual work and needs Fredrik's mockup approval first.
  - **D-019:** "starts with Cisco because Cisco pays" and "may become an app in Cisco Cloud Control" are dropped. FOCUS is for anyone using Splunk (D-031's customer, widened). The product picker still lists Cisco products today; widening it is product work for later iterations, not part of this decision.
  - **D-021:** Cisco's Business Value team is no longer involved. Outcomes stay `ai-best-effort` placeholders, marked in data and UI, until Fredrik or contributors review them.
  - **D-023:** the repo is public as well as the site. No paid GitHub plan is needed, and the "Cisco-internal host" revisit point is dropped. Public source maps are fine (PR #31, closed). Requiring `check` on `main` (D-042) needs no paid plan either.
- **`references/COLLABORATOR-IDEAS.md` is removed** (Fredrik, 2026-12-18), from `main` and from history, so D-008's pointer to it no longer resolves. The co-ownership part of D-008 is for Fredrik and Simon Ric-Hansen to settle and is not changed here. D-026 still holds: session logs stay local and are never committed.
- **Updated in the same change:** `LICENSE` (new), `README.md`, `package.json`, `index.html`, plain UI copy ("Cisco product" → "product" in the map and the product search), `tokens.css` comments, `AGENTS.md` (intro and rule 4), `.cursor/rules/project-focus.mdc`, `HANDOVER.md` (sections 1, 2, 7, 9, 10 and 10b), `docs/README.md`, `design/VISUAL-SYSTEM.md`, `design/SCREENS.md`, `data/AUTHORING-OUTCOMES.md`, `data/CURSOR-PROMPT-outcomes.md`, `data/CATALOG-DATA-GAPS.md` (G-5), `CHANGELOG.md`, comments in `pages.yml` and the dev gallery, and the no-copy guard, which no longer exempts `design/mockup/`.
