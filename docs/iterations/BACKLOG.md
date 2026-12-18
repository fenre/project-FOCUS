# Backlog

Ideas and work not in the current iteration. Rough order, top first.

1. **Iteration 5: speed and memory.** Includes getting the map's first paint after the click (about 170 ms, D-025) under 100 ms. (Moved from 2 by D-018, then from 3 by iteration 03.) Service Worker and IndexedDB cache by catalog version, prefetch detail on hover, View Transitions, keyboard shortcuts (`/`, `j`/`k`, `Esc`, `?`), and URL state for shareable plans.
2. **Iteration 6: plan state.** "Mark as started" and "Mark as live" (localStorage), unlocking the next one, the My plan screen, "Copy plan link" and "Copy as AI prompt".
3. ~~The map, Simple and Detailed views~~: shipped in iteration 02 (D-018).
4. **Map follow-ups:** open the "+N more" bundle as a filtered list; pan and zoom on phones; a URL for a focused brick; lazy-load the map chunk (main bundle grew from 18.6 to ~23 KB gzipped).
5. Catalog view: a searchable table styled like the Cloud Control Inventory table.
6. Empty state for zero-coverage products, with "Request coverage" links.
7. Trust grade on use cases, once the catalog exposes `status` in the thin index (G-6).
8. A "Start from an outcome" entry point, once outcomes exist (G-1).
9. Use `splVariants[]` when the open catalog ships it (D-014). Pick the variant for the selected product. **Shipped upstream as `qv` (detail) and `variantModels` (thin)**: see item 30.
10. ~~Remove the sourcetype safeguard once the catalog's Cisco tag audit passes in CI.~~ **Done in iteration 09 (D-043):** the audit runs in CI, and Fredrik removed the safeguard entirely. Follow-up: five Secure Firewall use cases with Palo Alto or Fortinet default SPL reached plans; they now show their Secure Firewall draft (30a).
11. Lighthouse CI with the budgets from `HANDOVER.md` section 8.
12. **Catalog quality in the top three:** UC-5.2.39 (Meraki "DLP") ranks #1 in the demo scenario but describes itself as a weak proxy. Either fix the record upstream (lower criticality, or rewrite it), or let trust grades (G-6) demote it. Collect more examples like this during review. *(9.0.0: UC-5.2.39 was fixed upstream and has left the top three; DATA-FIXES #3.)*
13. **Results under 100 ms cold:** one cold run took 116–129 ms from click to cards. Pre-computing the recommendation while the user is still choosing (debounced) would make it instant. Iteration 2.
14. **Move e2e to `@playwright/test`** if the team prefers its runner and report (ADR-0001).
15. **Add-on sanity in the fabric:** the Detailed map shows UC-17.2.3 (Secure Firewall, Cisco ASA search) collected with the *Palo Alto Networks Add-on* (Splunkbase 2757). Same root cause as G-10: the record's primary add-on is the other vendor's. Fix upstream with the tag rewrite (D-014).
16. **Second CIM model:** the fabric shows only a use case's first `cimModels` entry. Show "+1" when there are more.
17. ~~**Should the list grow like the map?**~~ Done in iteration 03: same ranked set in both. The map shows up to 12 ranked use cases (D-022); the list still shows 3 + 3. Decide whether the list follows, or stays the short "start here" view.
18. **Row order vs. rank:** the map groups rows by product and feed, so #1 isn't always on top. Consider a subtle rank marker or "sort by rank" toggle if users miss it.
19. **Plan state replaces "locked":** iteration 03 removed the fake "Unlocks when step 1 is live" lock, since progress isn't tracked yet. Bring the idea back with real plan state (iteration 5).
20. **Paged use case → detail inside FOCUS.** Paged use cases (D-027) outside your ranked set link out to the open catalog. Better: open their detail (SPL, data you need) in FOCUS, with "Add to my map".
21. **Paging by add-on in Simple view:** Simple view has no add-on column, so an add-on bundle has no brick to hang "+N more" on. Previous/Next in the bar still work.
22. **From the graph UX research** (`references/GRAPH-UX-RESEARCH.md`), in order:
    - supernode chooser and facet strip;
    - combos by subcategory, with a stable layout;
    - hover preview, `+`/`-` depth and a breadcrumb;
    - search as an entry point;
    - a coverage matrix overview, then perspectives.
23. **Status of BACKLOG 22 after iteration 04:**
    - Done: the chooser and facet strip, hover preview, `+`/`-` depth, and the breadcrumb (D-028).
    - Remaining:
      - combos by subcategory (needs category names, DATA-FIXES #4);
      - breadcrumb and map state in the URL (iteration 05);
      - search as an entry point;
      - a coverage matrix;
      - perspectives;
      - upstream/downstream direction.
24. **Plan for iterations 05–08:** `PLAN-05-08.md`. It supersedes the order of items 1, 2 and 22–23 here. Speed and caching are split between 05 (under 100 ms) and 08 (IndexedDB and Service Worker).
25. **Split Meraki in the product taxonomy** (MX / MS / MR / MV / Systems Manager). Today "Meraki" includes MDM, so a security plan can start with device enrolment.
26. **URL state and Back** moved from iteration 05 to iteration 07 (sharing).
27. **Service Worker / IndexedDB catalog cache** (out of 08, D-037). Today a repeat visit is ready in about 0.9 s via the HTTP cache. Do this only if start-up time is reported as a problem, and then cache the parsed index with a version check against the manifest.
28. **Visual snapshot tests** (out of 08, D-037). Only meaningful with synthetic data (a fake catalog served in tests), which is a bigger change than it looks.
29. **Scale with the catalog (D-039).** Load per-equipment indexes (`api/v1/equipment/*.json` exists) or a Cisco-only thin index instead of the full `uc-thin.json`, before the catalog grows several times. Measure parse time and Worker memory against a budget when the catalog passes 25,000 use cases.
30. **`variantModels`, `qv` and `gf` (checked in iteration 09, catalog 9.0.0).** None is built. Items a and c change what the plan shows, so the owners approve a mockup first.
    - **a. `qv`, per-product variant SPL. Built in iteration 09 (D-043), after Fredrik approved the mockup; drafts are shown and labelled.** _Original assessment:_ It is on 16 use cases: 15 Secure Firewall, 1 Cyber Vision. Each item has `{model, q, qs?, sourcetypes, splunkbaseAppId, notes, status, requiresSmeReview}`, one per model. It is the only way to show those 16 with SPL for the product the customer chose, since today FOCUS shows the default `q` (Palo Alto or Fortinet). **More urgent since the safeguard went (D-043):** 5.2.2, 5.2.13, 5.2.14, 5.2.17 and 5.20.83 now reach Secure Firewall plans with Palo Alto or Fortinet SPL, and 5.2.2 is in phase 1 of every `audit`-goal plan with Secure Firewall. All 15 Secure Firewall variants are `draft` with `requiresSmeReview`. Decide first whether FOCUS shows draft SPL (labelled, like "AI draft") or waits for review. Build: map `qv` in `core/catalog/detail.ts`; pick the item whose `model` is in the step's product models; show its SPL, sourcetypes and add-on under "For your Splunk team".
    - **b. `variantModels` (thin). Used by the contract test to find plan steps with a draft; not yet used to prefetch.** It lets the Worker know a use case has a Cisco variant without fetching detail. That is the input for picking or prefetching the right SPL. It's useless on its own until item a ships.
    - **c. `gf`, machine-templated narrative fields. Worth it, cheap.** It is on 16,213 use cases, listing `description`, `v` or `ge`; on Cisco-tagged ones `v` is flagged 111 times and `ge` 6. Upstream says a listed field "counts as absent". FOCUS should treat it so: drop a templated `v` or `ge` from the customer view and fall back to the marked placeholder (D-033). It flags exactly the DATA-FIXES #5 text (UC-9.6.1–9.6.3). The text a customer sees changes, so show the owners a before and after first.
31. **Products that share a broad tag.** Catalyst wireless (C9800 searches tagged `cisco_ios`), Nexus Dashboard (NDFC and NDI searches tagged `cisco_nexus`), Webex Contact Center (`wxcc:*` under `cisco_webex`) and Webex devices (`webex:device*`) could claim use cases by sourcetype from a shared tag. Since D-043 removed the sourcetype filter, taking a shared tag would list every use case with that tag (all 178 IOS use cases as wireless). Prefer fixing the tags upstream (DATA-FIXES #6). If FOCUS has to do it, it needs a per-product sourcetype filter for shared tags only.
32. **Explore mode for sellers (D-040).** Facets, ranked search and an in-app graph over a catalog-published `nav` export, fetched at runtime. Blocked on the catalog's registries and enrichment pilot. Open points are listed in D-040. Cisco and enterprise first; category 25 hidden by default.
