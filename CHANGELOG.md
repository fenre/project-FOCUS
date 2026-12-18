# Changelog

Every finished iteration is a release: one commit on `main`, tagged `iter-NN` and `vX.Y.Z`, with a GitHub release whose notes are the matching section below. The release is created automatically by `.github/workflows/release.yml` when a new `package.json` version reaches `main`. Process: `docs/iterations/README.md`.

Versions are `0.<iteration>.<fix>` until the owners call something 1.0.

---

## Unreleased

### CI
- **Merge gate:** a new **CI** workflow runs on every pull request to `main`. Its job `check` runs the guard, lint, typecheck and unit tests (`npm run check`), the build and the size budget, before the merge instead of after it in Pages (D-042).
- **Nightly:** a new **Nightly** workflow (job `live-catalog`) runs the contract tests and the e2e scenarios against the live catalog every day and on demand. A failure opens one issue, or comments on the open one; the next green run closes it.
- Single developer: Fredrik reviews in chat, no PR approvals. One optional setting, requiring `check` on `main`, is in `docs/HANDOVER.md` section 10b.

### Open source
- **MIT licence** (`LICENSE`, copyright Fredrik Lima Sudmann), and `package.json` gains licence, author, homepage, repository and keywords (D-044).
- **README for public users:** what FOCUS does, coverage today, how to run and check it, how to contribute.
- **Removed:** `docs/drafts/` (early Cisco-internal drafts, superseded by HANDOVER.md), `design/mockup/` (held real catalog records) and `docs/references/COLLABORATOR-IDEAS.md` (notes on collaborators' prototypes). The no-copy guard no longer exempts `design/mockup/`.
- **Plain copy:** the page description, the map's product column ("your product") and the product search label no longer say Cisco. No visual change.
- **Rules:** AGENTS.md and the Cursor rule drop Cloud Control: no vendor's product branding and no embedded AI assistant.

### Decisions
- **D-042:** a merge gate on pull requests and a nightly run against the live catalog.
- **D-044:** Project FOCUS is open source (MIT) and public. Supersedes the Cisco-ownership and private-repo parts of D-001, D-004, D-011, D-019, D-021 and D-023.

### Iteration 09 · Catalog 9.0.0 catch-up (2026-12-18)
The plan matches the open catalog again. Duo and Umbrella said "no checks written yet" when the catalog had 23 and 15.

#### Fixed
- **Every Cisco tag in catalog 9.0.0 maps to a product** (D-043): 18 new tags. Duo (24), Umbrella and Secure Access (15 each), XDR, Secure Endpoint, Secure Email, Secure Network Analytics, AI Defense, Secure Workload and Nexus Dashboard now have use cases.
- **New products:** Secure Client, Isovalent, Multicloud Defense and HyperFlex.
- **Unified CM: 5 → 20 use cases**, now including Unity Connection and IM and Presence. The catalog moved CUCM searches to `cucm_cdr` and `cucm_cmr`.
- **Prefixes follow the catalog's evidence lists.** Duo's `duo:` and Umbrella's `cisco:umbrella` never matched real data.

#### Changed
- **FOCUS trusts the catalog's tags** (D-043, Fredrik's call). The sourcetype safeguard and the "N tagged use cases skipped" line are gone, because the catalog now tags from search evidence and checks it in CI.
  - Secure Firewall goes from 47 to 120 use cases, Secure Client from 2 to 31, and Isovalent from 3 to 16.
  - The demo top three is unchanged.
- **No vendor preference** (D-043, Fredrik: "No vendors are more preferred than others. Don't hide useful stuff."). The `vendorFocus` penalty (D-016) is removed; use cases rank on their merits, whatever data their search reads.

#### Added

- **Draft search for your product** (D-043, look approved by Fredrik). When the catalog has a draft (`qv`) for the chosen product, the plan shows it:
  - the plan card says "First draft: written for your …, a specialist hasn't checked it yet";
  - "For your Splunk team" and Details show the draft first, with its sourcetype and add-on (named from the catalog's Splunkbase index), and the catalog's default search in full below it;
  - the map's feed and add-on, and the CSV (`you_need` and a new `search_note` column), follow the draft;
  - **Every add-on is listed** in "You need", "For your Splunk team" and Details, whatever its vendor. One made for other equipment is labelled, not hidden (updates D-032's Cisco-or-Meraki filter);
  - "Not written yet" when there is no draft and the search reads only other vendors' data (UC-18.3.5 for Nexus); the step stays in the plan.
  - On 9.0.0 this covers 10 use cases in plans: 5.2.2, 5.2.3, 5.2.10, 5.2.13, 5.2.14, 5.2.15, 5.2.17, 5.20.83 and 10.1.1 for Secure Firewall, and 14.9.1 for Cyber Vision.

#### Not changed
- **Catalyst wireless shows 1 use case** (22.51.12, tagged `cisco_wlc` upstream). The C9800 searches are tagged Cisco IOS upstream, and taking that tag would list all 178 IOS use cases as wireless. The fix is upstream (DATA-FIXES #6).

#### Tests
- Contract: fails when the catalog has a Cisco tag that no product maps. The demo top three is pinned to 9.0.0 (5.8.15, 17.2.3, 5.4.8).
- Contract labelling guard (`plan-search.contract`, still run before e2e): for every product, goal and maturity, every tagged use case is a candidate, a step with a draft for its product shows it, and a step whose search reads only other vendors' data otherwise says "Not written yet".
- E2E `variant` scenario: draft and "Not written yet" labels match the search shown on every Secure Firewall plan; UC-5.2.2 shows its draft and the default search; UC-18.3.5 stays in the Nexus plan as "Not written yet"; Details names the add-on. Guards that encoded vendor preference (no `pan:`/`fgt` SPL, no "Palo Alto" text) are replaced. The jargon guard stays.
- Add-ons: the labelling guard fails when a plan step hides the catalog's add-on or leaves another vendor's unlabelled; e2e checks UC-5.2.2 (Cisco ASA and Palo Alto add-ons) and UC-18.3.5; unit tests cover `addonsNeeded` and `vendorOfName`.
- Unit: vendor changes neither candidacy nor score; variant mapping and choice, including "Not written yet".
- E2E (90 checks), contract tests (9) and 44 unit tests are green against 9.0.0.

#### Docs
- `docs/iterations/ITERATION-09.md`, `docs/data/SAFEGUARD-REVIEW.md`.
- `DATA-FIXES.md` has a "Fixed upstream" column, and the `CISCO-TAG-AUDIT.md` status is updated.
- BACKLOG 9, 10 (closed), 30 (`variantModels`, `qv`, `gf`) and 31; HANDOVER §4–6.

---

## v0.8.0 · Iteration 08 · The quality bar (2026-11-03)

Harder to break, and we know when it is slow or inaccessible. Two real accessibility problems found and fixed.

### Fixed
- **SPL boxes are reachable with the keyboard.** They scroll sideways, but couldn't be focused (axe: serious). They are now focusable regions named "Search (SPL)", in the plan and in Details.
- **"Critical" pills meet AA contrast:** 4.0:1 → 5.1:1, with a new token `--critical-ink`.

### Tests
- **E2E split into six scenarios** in `tests/e2e/scenarios/`: start, plan, takeaway, details, map, a11y.
  - Each runs in its own browser context and fails on console errors.
  - Scenarios open the plan through its link instead of clicking through the start screen.
  - `--only map,a11y` runs some of them.
  - The old single 440-line file is gone; the largest scenario is 145 lines.
- **Accessibility:** axe-core, WCAG 2.1 A and AA, on the start screen, the plan with everything open, Details, map Simple and map Detailed. Serious and critical issues fail; the rest are listed. Today there are none.
- **Budgets measured inside the page** (click to element in the DOM): shell 2 s, plan 400 ms, map 400 ms. Measured: plan about 80 ms, map about 30 ms. The under 100 ms target from PLAN-05-08 is met; earlier "180 ms" figures were the test runner's round trips.
- 79 e2e checks, 42 unit tests.

### CI
- New **E2E** workflow on every pull request and on `main`: build, size budget, all scenarios against the live catalog. It does not block the Pages deploy.
- **Pages** now also fails if the initial JS goes over 60 KB gzipped (today 31.7 KB).

### Decisions
- **D-037:** no Service Worker or IndexedDB cache and no visual snapshots for now. Repeat visits are already about 0.9 s through the HTTP cache, and live data makes snapshots fail for the wrong reasons. BACKLOG 27–28.

### Docs
- `docs/iterations/ITERATION-08.md` with measurements, LEARNINGS 21–24, iteration log (09: owners decide).
 · Iteration 07 follow-up · CSV out and back in (2026-11-03)

The plan can now leave FOCUS as a file and come back. Download it as CSV, track it in Excel or a task tool, and import it again: the plan and what's done come back (D-035).

### Added
- **"Download CSV"**: one row per step with `uc_id`, phase, step, title, `status`, effort, answers, what you need, builds on, business and operational value (and whether it's a placeholder), the catalog link and the plan link. Column names and status values (`not_started`, `implemented`) follow UCL.
- **"Import CSV"** in the plan, and **"Import your plan (CSV)"** on the start screen.
  - A FOCUS file opens its plan with its statuses.
  - A file with only `uc_id` and `status`, such as an export from UCL, ticks off matching steps in the open plan.
  - Reads comma, semicolon (Norwegian Excel) and tab files, and done as implemented, done, yes, x, ja, true or 1.
  - Says what it did ("2 steps marked done"), and names done steps that are no longer in the plan.
- **Catalog version in the plan link** (`&v=8.26.0`). A plan opened from an older link or file says when the catalog has changed since.

### Changed
- "Ready to start?" is now **"Take it with you"**. It's about carrying the plan, not who gets it.
- Plan links keep commas readable: `?p=meraki,ise` instead of `?p=meraki%2Cise`.
- The "You need" text comes from one helper (`features/advice/stepText.ts`), shared by the cards and the CSV.
- The take-away parts live in `features/advice/TakeAway.tsx`, so `Advice.tsx` stays small.
- New `info` tone on the banner, and download and upload icons.

### Tests
- Unit 39 → 42: CSV round-trip with quotes, commas and semicolons in cells; a semicolon file from Excel with lenient done values; clear errors for unusable files.
- E2E 68 checks:
  - download the CSV (UCL column names, one row per step, the done step as `implemented`);
  - edit it like a customer would;
  - import it on the start screen;
  - the plan opens with both steps done, and the banner says so.

### Decisions
- **D-035:** one CSV format, UCL column names, `plan_link` on every row, lenient import, and the version in the link.

### Docs
- ITERATION-07 follow-up, LEARNINGS 18–20.
 · Iteration 07 · A plan he can take with him (2026-11-03)

The plan now has a link. Send it, bookmark it or reload it: it opens the same plan. Steps can be ticked off, and the plan ends with what to do next (D-034).

### Added
- **Plan link.** Making a plan puts the inputs in the address bar: `/plan?p=meraki,ise&g=threats&m=new`. Opening or reloading it makes the same plan. Before, a reload sent you back to the start.
- **"Copy link to this plan"** next to "Print or save as PDF".
- **"Done" on every step.** Ticked steps fold to a muted card, and the phase header says "2 of 6 done". Saved in this browser only, per plan link. Not printed.
- **"Ready to start?"** at the end of the plan: take it to your Cisco partner or Splunk team. Placeholder copy until the owners decide the hand-off (D-033).

### Code
- `src/core/advise/link.ts`: encode and decode plan inputs; anything incomplete or unknown is ignored.
- `src/state/progress.ts`: done per step in `localStorage`, wrapped in try/catch.
- `restorePlanFromUrl()` in the store runs before the first render; `navigate()` takes a query.

### Tests
- Unit: link round-trip and rejection of bad links (39 tests).
- E2E: the URL carries the plan, Copy link fills the clipboard, a new tab with the link shows the same phase 1, and a done step stays done there. Network counts are scoped to the first tab.

### Decisions
- **D-034:** a plan has a link; progress stays in the browser; the open view is not part of the link.

### Docs
- `docs/iterations/ITERATION-07.md`, LEARNINGS 16–17, iteration log (08 next).

---

## v0.6.0 · Iteration 06 · Why it's worth it (2026-11-03)

Every step now says why it's worth doing, for the business and for operations. Where the open catalog doesn't have the value yet, a clearly marked placeholder stands in (D-033), so the plan reads complete and the gap stays visible.

### Added
- **"Why it's worth it" on every step**, with two lines: **For the business** and **For operations**.
  - Source order: a trusted catalog outcome; an AI draft with high or medium confidence (marked "draft"); otherwise a **placeholder** for the step's main monitoring type, marked "placeholder".
  - All in one module, `src/core/advise/value.ts`, with a unit test.
- **Phases 2 and 3 start folded.** Phase 1 is open, and each folded phase shows its step count. "Print or save as PDF" opens every phase first.
- `docs/LEARNINGS.md`: what went wrong, and what we now do differently.

### Changed
- **Split `Map.tsx` (909 lines) by responsibility** into `Map.tsx` (state and layout, 456), `Canvas.tsx` (drawing), `Panel.tsx` (side panel) and `Facets.tsx` (chooser and facet strip). No behaviour change.
- Jumping from the map to a step in a folded phase opens that phase.

### Fixed
- **Other-vendor add-ons in the customer view.** The guard allowed "Palo Alto Networks Add-on for Splunk" because the name contains "Splunk". Only add-ons named Cisco or Meraki are shown now, and e2e asserts that no "Palo Alto" or "Fortinet" text reaches the customer view.

### Tests
- Unit tests: 32.
- E2E checks:
  - value on every phase 1 step;
  - phases 2+ folded, and clicking opens them;
  - no other-vendor add-on named;
  - all earlier checks still pass.

### Known
- **Every value is a placeholder today.** The UCL outcome run fills them (`docs/data/CURSOR-PROMPT-outcomes.md`).
- **Some catalog plain-language texts are templates** that end with the title (DATA-FIXES #5).

### Decisions
- **D-033:** marked placeholders for missing data.

---

## v0.5.0 · Iteration 05 · The advisor (2026-11-03)

FOCUS now gives a customer advice, not just a tool (D-031). An IT operations manager new to monitoring answers three questions in his own words and gets a **phased implementation plan in plain language**: what to do first, what next, what later, and why.

### Added
- **The Plan view is the new home.** Results open on it. Views: **Plan | Map | Details**.
  - **Phase 1 · Get visibility.** Start here: the basics on the equipment you already have. Every product you named gets a step, foundations first (is it up, what broke, what changed), easy and early-stage.
  - **Phase 2 · Get ahead.** Next steps on data the plan already collects, so no new setup. Early-stage before mid-stage.
  - **Phase 3 · Go further.** Specialist and later-stage work, product by product.
  - Each phase says what you have **when you're done**.
- **Step cards in customer language:**
  - what it does (the catalog's plain-language text);
  - effort as Easy / Moderate / Involved / Specialist, with a hint;
  - what it answers ("Is it up?", "What changed?");
  - what you need ("Logs from your Catalyst switches sent to Splunk, plus the Cisco … add-on");
  - what it builds on ("Same data as step 1: no new setup" or "Do step 3 first").
  - Technical detail (data source, add-on link, data model, SPL, catalog link) sits behind **"For your Splunk team"**.
- **"See why"** on every step opens the map on that step's thread. On the map, "Open details" goes back to the step in the plan.
- **One set everywhere.** Plan, Map and Details all show the plan's steps, in plan order.
- **Guided start in customer language:**
  - "What equipment do you have?";
  - "What bothers you most today?" (problems from users / worried about security / audits and changes take too long);
  - "How much monitoring do you do today?" (little or none / some / a lot);
  - the button reads **"Make my plan"**.
- **"Print or save as PDF"**: a light print layout of the plan, without the technical sections (an early taste of iteration 07).
- **Trust rules in the customer view:**
  - value statements only when confident (AI drafts are marked) (D-031);
  - an add-on name is shown only when it's Cisco, Meraki or Splunk, so the Palo Alto add-on wrongly attached to a Cisco firewall step stays out of the customer's plan (DATA-FIXES #1).
- **Core:**
  - `src/core/advise/advise.ts` (`advise`: phases, foundation rule, round-robin per product, device-kind coverage, builds-on);
  - `src/core/advise/plain.ts` (effort words, phase copy, plain meanings of monitoring types, the jargon list);
  - `scoredCandidates` in the recommender.
- Worker message `advise`, and the `advice` state in the store.

### Changed
- The heading follows the view: "Your plan", "Why this order", "Technical details".
- The summary chips use customer wording.

### Tests
- Unit tests: 31 (advise: foundations first, phase order, no repeats, builds-on).
- E2E:
  - results open on the plan;
  - phase 1 is "Get visibility" and covers every product named;
  - every step shows its effort;
  - **no jargon in the customer view** outside "For your Splunk team";
  - "See why" opens the map on the step;
  - "Open details" on the map returns to the step;
  - all earlier map checks still pass.
- New screenshot: `iter-05-plan.png`.

### Checked on live data (catalog 8.26.0)
- **Catalyst switches + Meraki, "problems from users", little monitoring:**
  - phase 1: interface up/down, uplink health, BGP/OSPF neighbours, uplink failover, warm spare;
  - phase 2: power supply and fan failures, VPN tunnel status, flapping;
  - phase 3: advanced routing and multi-domain health.

### Known
- **Meraki includes Systems Manager (MDM).** For a security goal, the first Meraki step can be device enrolment. The product taxonomy should split MX/MS/MR/MV/SM (BACKLOG 25).
- **Value statements wait for the UCL outcome run** (iteration 06).
- **URL state, Back and share links move to iteration 07** with sharing and export.

### Decisions
- **D-032:** the advisor's rules.

---

## v0.4.2 · Iteration 04 fix · Simple means simple (2026-11-03)

Fredrik asked whether Simple mode had too many choices and filters. It did: v0.4.0 put tools built for analysts in front of sellers. Simple and Detailed are now two perspectives (Neo4j Bloom), not just two depths.

### Changed (Simple view)
- **"+N more" goes straight to the best use cases, best first.** No chooser up front.
- **One "Narrow down" button** in the paging bar opens a small chooser with **criticality only**. Once a level is picked, the button reads "Change".
- **No facet strip.**
- **No "Show data gaps" toggle.** Gaps are always shown.
- **Keyboard shortcuts sit behind a "?" fold** in the side panel.
- `Esc` closes "Narrow down", then unfolds your threads.
- Switching from Detailed to Simple keeps a criticality filter and drops the others.

### Unchanged (Detailed view)
- The full chooser for large bundles, the facet strip, the gaps toggle and the breadcrumb, as in v0.4.0.

### Both views
- Filter groups with only one value (e.g. Stage when everything is "crawl") are hidden in the chooser and the facet strip.

### Tests
- E2E covers both views:
  - **Simple:** pages best first with no chooser, no facets and no gaps toggle. `→` pages. "Narrow down" offers one group. "Critical" slices to its count. `Esc` unfolds.
  - **Detailed:** opens the full chooser. The facet strip is there while paging. `Esc Esc` steps back.
- New screenshot: `iter-04-simple.png`.

### Decisions
- **D-029:** Simple is the seller perspective.

---

## v0.4.1 · Iteration 04 fix · Keys never act on stale state (2026-11-03)

### Fixed
- **Pressing `Esc` twice quickly could skip a level or do nothing.** The keyboard listener was re-registered after each render, so a second key press could reach the old one. Now one listener reads the latest state through a ref. Found while verifying v0.4.0 on the live site.

### Tests
- E2E presses `Esc` twice in a row (slice → chooser → your threads) and expects your threads back.

---

## v0.4.0 · Iteration 04 · Explore without overload (2026-11-03)

Built from the graph UX research (`docs/references/GRAPH-UX-RESEARCH.md`): the patterns other graph tools use to show big neighbourhoods without a hairball, applied to the fabric map.

### Added
- **Choose before you expand** (Linkurious "Selective Expand").
  - When "+N more" hides more than three pages of use cases, clicking it opens a **chooser** instead of page 1.
  - The chooser shows the bundle broken down by **Criticality**, **Stage** (crawl/walk/run) and **Type** (Security, Availability, Performance…). Each row has a count and a bar.
  - Pick a slice and page inside it, or choose "Show all N, best first".
  - Smaller bundles page directly, as before.
  - The bundle brick says "use cases · choose a slice" when the chooser will open.
- **A facet strip with counts while paging** (Graphistry histograms, Splunk Security Essentials).
  - Toggle one value per group. The groups combine, e.g. Critical + Security.
  - Each count says what you'd get if you picked that value, given the other filters.
  - Values that would give nothing are disabled.
- **A breadcrumb** (Cambridge Intelligence: reversible, traceable navigation), e.g. "Your 7 use cases › meraki · 32 › Critical: 1–5 of 6".
  - "Your N use cases" unfolds your threads.
  - The source crumb goes back to the chooser.
- **Hover preview** (ITSI). Hovering or keyboard-focusing a brick lights its threads without selecting it, more lightly than a selection.
- **Keyboard** (Kumu):
  - `+`/`-` switch to Detailed or Simple;
  - `←`/`→` page;
  - `Esc` steps back one level: slice → chooser → your threads → no selection.
  - A key hint sits in the side panel.
- **No mystery truncation.** Every brick has a tooltip and an accessible name with its full label (and "shared" when it is).
- Worker `neighbors` items include `monitoringType`.
- `src/core/map/facets.ts` (`facetCounts`, `applyFacets`, `needsChooser`), with unit tests.

### Tests
- Unit tests: 28.
- E2E on catalog 8.26.0 covers:
  - the chooser for `meraki` (32 more), then "Show all";
  - the breadcrumb "All: 1–N of 32", the facet strip, and `→` going to the next page;
  - "Critical" slicing to its count;
  - unfolding, hover preview, and `+`/`-` depth.
- New screenshots: `iter-04-chooser.png`, `iter-04-paging.png`.

### Known
- **There is no Category facet.** The catalog's light index has no category names, only ids. Logged in DATA-FIXES.
- Map first paint is still about 130–180 ms after the click. Speed is iteration 05.
- Breadcrumb state isn't in the URL yet (iteration 05).

### Decisions
- **D-028:** choose before you expand, facets and keys.

---

## v0.3.3 · Iteration 03 fix · "+N more" pages through the map (2026-11-03)

Fredrik's call: the bundled use cases belong on the map, not in a side list. Clicking "+N more" now folds your threads away and draws the next use cases through the same brick, as many as fit, and so on.

### Changed
- **"+N more" pages the map (D-027).** This replaces v0.3.2's side-panel list:
  - Your threads fold into one line at the top: "Your N use cases are folded · show them".
  - The map draws the next use cases that run through the selected brick (product, feed or add-on) as full threads: product → feed → use case → outcome.
  - As many as fit. One row is kept for the next "+N more".
  - "+N more" at the bottom goes to the next page. Previous/Next in the paging bar do the same.
  - The bar says where you are, e.g. "Running on meraki: 7–12 of 32".
  - "show them", or `Esc`, unfolds your own threads and keeps the source brick selected.
- **In the side panel,** a paged use case that isn't in your ranked set offers "Open in catalog" instead of "Open details".
- The bundle brick reads "use cases · click to show", and "use cases · next page" while paging.

### Added
- **Worker `neighbors` returns full thread data per use case** (product, busiest feed for that product, CIM models, difficulty):
  - It prefers the products you selected.
  - It asks for up to 500.
- `src/core/map/paging.ts` (`pageOf`), with a unit test. `ThreadInput.tag` overrides the use case brick's second line ("UC-5.2.19 · 2 of 32").

### Removed
- The v0.3.2 side-panel list for "+N more" (`BundlePanel`).

### Tests
- Unit: 26.
- E2E covers paging on catalog 8.26.0:
  - the paging bar reads "1–6 of 32";
  - your threads are folded;
  - the source stays selected;
  - "+N more" goes to page 2 ("7–12 of 32");
  - unfolding brings your threads back.

---

## v0.3.2 · Iteration 03 fix · "+N more" lists its use cases (2026-11-03)

Clicking the "+N more" brick used to clear the selection: the map snapped back to no selection, as if it had jumped to another product. Fredrik reported it from the live site. Now it does what it says.

### Fixed
- **Clicking "+N more" keeps the selected brick selected.** Before, the bundle took the selection itself. The bundle only exists while its source is selected, so the source was deselected, the bundle vanished, and the map reset.

### Added
- **The bundled use cases open as a list in the side panel:**
  - Sorted critical first, then crawl first.
  - 10 at a time, with "Show 10 more", up to 50.
  - Beyond 50, a note says how many more are in the open catalog.
  - Each item links to its page in the open catalog.
- **A back link to the source brick** (for example "‹ meraki") at the top of the list. `Esc` closes the list first, then the selection.
- The bundle brick now reads "use cases · click to list", shows as selected while open, and sets `aria-expanded`.
- The Worker's `neighbors` message takes a `limit`. The map asks for 50, and the source brick's panel still shows the top 3 under "Next ones it unlocks".

### Changed
- Removed the outdated line "Project FOCUS shows three at a time on purpose" (D-022 removed the fixed three).

### Tests
- E2E covers the bundle:
  - clicking it lists at least 5 use cases;
  - the source stays selected (`aria-pressed`);
  - the bundle stays on the map;
  - back returns to the source's panel.
- New screenshot: `iter-03-bundle.png`.

---

## v0.3.1 · Iteration 03 fix · Results open on the map (2026-11-03)

The map is the backbone of Project FOCUS (D-018). It should be the first thing people see, so results now open there instead of in the list.

### Changed
- **"Show my first three" opens the Map view.** The List is one click away.
- The view switch reads **Map | List**: the map comes first.

### Tests
- E2E asserts that results open on the map (D-025), then switches to List for the list and detail checks. All checks pass on catalog 8.26.0.

### Known
- **The map paints about 170 ms after the click; the list painted in about 100 ms.** The map does more layout work. This goes into iteration 04, which covers speed: memoize the layout and pre-compute while the user is still choosing.

### Decisions
- **D-025:** results open on the map.

---

## v0.3.0 · Iteration 03 · One ranked set for List and Map (2026-11-03)

The list and the map now show the same use cases. Before this, the map showed up to 12 while the list showed 3 plus 3 locked rows.

### Added
- **"Also relevant" in the list.** Ranks #4 to #12 appear as compact, clickable rows under the three cards, showing rank, title, a Critical pill when critical, and the product. Clicking a row opens its detail in the right-hand pane.
- **Map → list:** "Open details" works on every thread on the map, not only the top three, and selects that use case in the list.
- **List → map:** "See it on the map" in the detail pane opens the map with that use case's thread selected (`mapFocusRequest` in `src/state/store.ts`).
- **"Showing N of M. A taller window shows more"** on the map when not all ranked use cases fit.
- `data-uc` attributes on list rows and the detail pane, used by the e2e tests.

### Changed
- List and map read from one array: `top + next + more`.
- The map's rank labels (#4…) match the list.

### Removed
- **The "Up next" lock** ("Unlocks when step 1 is live"). Nothing tracks progress yet, so it promised something the app couldn't do. It returns with real plan state (backlog 19).

### Tests
- E2E now covers row #4 → detail, map → list for the last thread, and list → map focus. 32 checks on the live catalog.
- E2E finds the List/Map switch by its `tab` role. A `button` named "Map" also matched "See it on the map".

### Docs
- `docs/iterations/ITERATION-03.md` (scope, definition of done, result).
- AGENTS.md rule 3: both views show the same ranked set.
- Speed and memory moves to iteration 04, plan state to 05.

---

## v0.2.0 · Iteration 02 · The fabric (2026-11-02 to 11-03)

The relationship map, "the fabric", is now part of the app on live data. Follow-ups on 11-03 added outcome support and the screen-filling map.

### Added
- **List / Map switch** on the plan screen.
- **The fabric map** (`src/features/map/Map.tsx`), with each use case drawn as a thread:
  - **Simple view**, four columns: You run → It sends → Use case → You get.
  - **Detailed view**, seven columns: Source → Add-on → Sourcetype → Data model (CIM) → Use case → Measure (KPI) → Outcome.
  - **Shared bricks:** a product, add-on or feed used by more than one thread is drawn once, with a cyan outline and a "Shared" chip.
  - **Select to trace:** selecting a brick lights its threads and dims the rest. `Esc` or clicking empty space clears it.
  - **One bundled hop:** selecting a product, feed or add-on adds a single "+N more" brick, counted in the Worker.
  - **Side panel per brick type:**
    - how many catalog use cases run through the brick, which use cases on the map use it, and the next three it unlocks (critical first, then crawl first);
    - for gap bricks, which data is missing and its gap id;
    - for outcome bricks, the statement, who cares, the value type and draft status.
  - **Gap bricks:** dashed amber for data the open catalog doesn't have yet: outcome (G-1), KPI (G-2), CIM (G-3), add-on (G-4). There's a "Show data gaps" toggle.
  - Cyan flow animation on edges, off under `prefers-reduced-motion`.
  - A legend.
- **The map fills the screen (D-022).** It shows as many ranked use cases as fit legibly: 3–12 in Simple, 3–8 in Detailed. It re-measures on resize.
  - Rows are grouped by product, then feed, so lines run mostly straight and shared bricks gather their threads.
  - Rank labels (#1, #4…) keep the recommendation order.
- **Outcome support (D-021).** FOCUS reads the proposed `oc` field from the catalog detail record (`mapOutcome` in `src/core/catalog/detail.ts`).
  - When present, the outcome brick fills in and the detail pane shows "You get …".
  - AI best-effort placeholders are labelled "AI draft".
  - Nothing changes on screen until the open catalog ships the field.
- **Pure core modules:**
  - `src/core/map/fabric.ts`: `buildFabric`, `litNodes`, `threadsThatFit`, `layoutOrder`.
  - `src/core/map/neighbors.ts`: neighbor counts per product, sourcetype or add-on.
- **Worker message** `neighbors`, with `requestNeighbors` on the main thread. The full index never leaves the Worker.
- **Recommender** ranks up to 12 (`RANKED_MAX`). It returns `more` after `top` and `next`, and `Recommendation` gains `cimModels`.
- Icons: `fabric`, `list`, `close`.

### Fixed
- **E2E preview server leak.** The server is spawned detached and its whole process group is stopped, so repeated runs no longer fail with "preview server did not start".

### Tests
- Unit, from 14 to 25. New coverage:
  - fabric limits;
  - shared-brick merge;
  - no overlap within a column;
  - one bundle and the gaps toggle;
  - focus lighting;
  - neighbor ranking;
  - the product safeguard;
  - outcome bricks and drafts;
  - `mapOutcome`;
  - `threadsThatFit`;
  - `layoutOrder`.
- E2E covers the map on live data:
  - thread count;
  - gap bricks;
  - exactly one bundle with a "+N more" label;
  - the panel's catalog count;
  - dimming;
  - Detailed with seven columns;
  - map → list.

### Decisions
- **D-018:** the fabric is the core of Project FOCUS, pulled forward to iteration 02.
- **D-019:**
  - The Use Case Library (UCL, the open catalog) is the data. FOCUS is the guided layer, for sellers and SEs at their own PC.
  - No meeting mode for now.
  - `graph.html` in UCL was an early experiment.
  - FOCUS runs as a website until a Cloud Control app becomes relevant.
- **D-020:** data problems are logged in `docs/data/DATA-FIXES.md`, one line each. UX and UI come first.
- **D-021:** every use case gets an outcome. AI best-effort placeholders ship, marked `ai-best-effort`, until the Business Value team delivers. This supersedes D-013's "unreviewed drafts never ship".
- **D-022:** the rule is legibility, not a number. "Three" was a misreading of "never so many that it becomes a hairball".

### Docs
- `docs/iterations/ITERATION-02.md`, including the follow-ups.
- `docs/data/DATA-FIXES.md` (new): it starts with UC-17.2.3 listing the Palo Alto add-on, empty CIM on the demo picks, and UC-5.2.39's weak DLP proxy.
- `docs/data/CURSOR-PROMPT-outcomes.md` (new): the Cursor run that adds best-effort outcomes to about 1,150 Cisco use cases in UCL.
- `docs/data/AUTHORING-OUTCOMES.md`: schema with `source`, `confidence` and `refs`.
- `docs/design/FABRIC.md`, `docs/HANDOVER.md` (the `oc` key), AGENTS.md and `.cursor/rules` updated.

### Found on live data
- **UC-17.2.3** is a Secure Firewall use case with a pure Cisco ASA search, but it names the **Palo Alto Networks Add-on** (Splunkbase 2757) as its collector. Logged in DATA-FIXES.
- `cimModels` is empty for all three demo top picks.

### Size
- Main JS grew from 18.6 to about 23 KB gzipped. Lazy-loading the map is in the backlog.

---

## v0.1.0 · Iteration 01 · Live data to your first three (2026-11-02)

The first working version, end to end on live catalog 8.26.0.

### Added
- **Stack:**
  - Vite 7, Preact 10 with signals, TypeScript (strict);
  - a Web Worker that fetches and parses `uc-thin.json`;
  - lazy-loaded marked and DOMPurify;
  - self-hosted Inter and JetBrains Mono.
- **Catalog client:** reads the open catalog's public API live. Nothing is copied into the repo (D-006). Abbreviated detail keys are mapped in one place (`src/core/catalog/detail.ts`).
- **Cisco product taxonomy:** about 30 products grouped by domain, with models and sourcetype prefixes (`src/core/taxonomy/products.ts`).
- **Recommender** (`src/core/recommend/`):
  - **Safeguard:** a use case counts for a product only if it is tagged with one of the product's models *and* its search uses one of the product's sourcetypes.
  - **Scoring:** goal match, criticality, maturity fit, difficulty fit, what it unlocks, and `vendorFocus`, a penalty for searches that use a competing vendor's sourcetypes (D-016).
  - **Ordering:** product diversity, ties broken by shared sourcetype then id, and prerequisites pulled forward.
- **Guided start:**
  - domain tabs, product search, and product tiles with live counts;
  - goal and maturity choices, and a sticky action bar.
- **Plan screen:**
  - three cards with plain-language text and three "Up next" rows;
  - a note on how many tagged use cases the safeguard skipped.
- **Detail pane:**
  - "Why this first" (reasons and feed);
  - "Data you need" (add-on, sourcetype, fields);
  - SPL and accelerated SPL tabs with copy;
  - "How to implement";
  - folds for false positives, visualization, detailed implementation and references.
- **App shell:** top bar, History API router that respects a sub-path, and a `/dev` gallery of UI primitives.
- **Guard script** that fails the commit if catalog content is committed. Bundle-size report.

### Tests
- 14 unit tests on synthetic data, and 6 contract tests against the live API.
- E2E (Node + Playwright library):
  - Meraki + ISE + Secure Firewall → three cards → SPL → copy;
  - no Palo Alto or Fortinet sourcetypes in the top three;
  - each catalog file fetched once, and by the Worker;
  - main-thread heap under 60 MB, no console errors, no overflow at 390 px.

### Measurements
- Initial JS 18.6 KB gzipped.
- Shell visible in about 150–250 ms.
- Results painted 68–129 ms after click.

### Decisions
- D-001 to D-017. See `docs/decisions/DECISIONS.md`.
