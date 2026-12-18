# Is the sourcetype safeguard still needed? (catalog 9.0.0)

**Date:** 2026-12-18 · **Catalog:** 9.0.0 · **Iteration:** 09 · **About:** HANDOVER §6.2 rule 2, BACKLOG 10, D-014, D-016, D-043
**Status:** decided. Fredrik removed the safeguard entirely on 2026-12-18 (D-043). The outcome is at the end; the review below is the input to that decision.

## The question

HANDOVER §6.2 rule 2 keeps a tagged use case only when one of its indexed sourcetypes starts with one of the product's `sourcetypePrefixes`. It was added because the 8.26.0 catalog tagged Cisco models from loose word matches (`CISCO-TAG-AUDIT.md`). The rule said: remove it when the open catalog's tag audit passes in CI.

## What changed upstream

- [UCL #156](https://github.com/fenre/splunk-monitoring-use-cases/pull/156) (8.27.0): a Cisco model tag needs evidence in the search. That means one of:
  - a sourcetype, index or macro that the model produces;
  - a `splVariants` entry for the model;
  - the product named in `app` plus a CIM data model that the add-on documents.
  Prose never counts, and the tags are recomputed on every build.
- [UCL #171](https://github.com/fenre/splunk-monitoring-use-cases/pull/171): the tags are computed at build time, and `audit-cisco-tag-evidence --check` runs in CI.
- [UCL #195](https://github.com/fenre/splunk-monitoring-use-cases/pull/195): every equipment pattern matches as a whole word.

So the condition in §6.2 is met: the tag audit runs in CI.

## What rule 2 excludes today

These numbers use the iteration 09 taxonomy against the live 9.0.0 API. There are 153 distinct tagged use cases that rule 2 removes. Each was classified from its detail record (`q`, `qs`, `qv`) against upstream's per-model evidence lists.

| What the search reads | Use cases | Example | Right for the customer's Cisco product? |
|---|---|---|---|
| A Cisco macro from upstream's evidence list (`cisco_asa`, `cisco_secure_firewall`, ThousandEyes `stream_index`, `cisco_network_visibility_module`, …) | 85 | UC-10.1.10–10.1.19 (`` `cisco_asa` ``), 45 Secure Firewall searches in total | **Yes.** Rule 2 can't see them because the sourcetype index only parses `sourcetype=`. |
| A CIM data model (`tstats … from datamodel=…`), tagged through `app` plus a documented data model | 40 | UC-5.2.5 (Network_Traffic), 14 Secure Client ESCU detections (Endpoint) | **Yes, if the Cisco add-on feeds that data model.** Upstream checks that against the add-on's docs. |
| A Cisco index from upstream's evidence list | 5 | Nexus `index=cisco_dc` | **Yes.** |
| A multi-vendor search whose default `q` reads another vendor; the Cisco version is in `qv` (`variantModels` lists the model) | 14 | UC-10.1.1: default `pan:threat`, Cisco variant `cisco:sfw:estreamer` (draft) | **Not as shown today.** FOCUS shows the default `q`, which is Palo Alto SPL. |
| Index only, or no search | 8 | UC-5.18.x, 22.5x.x compliance evidence | Unclear; small. |
| Another sourcetype | 1 | UC-22.54.21 (`safety:bypass`) | No. |

**Rule 2 now mostly hides real Cisco content:** 130 of 153 (85%) read a Cisco macro, index or documented data model. Rule 2 still does one useful thing: it keeps out the 14 multi-vendor use cases whose shown search is another vendor's.

The "N tagged use cases skipped: search not written for this product" line is now mostly wrong. Most of the skipped searches *are* written for the product. In the demo plan it says 76.

## What turning rule 2 off would change

Measured with the iteration 09 taxonomy, "Catch threats" and "New to Splunk". The throwaway test was not committed.

| Selection | Candidates, rule 2 on → off | Top three |
|---|---|---|
| Meraki + ISE + Secure Firewall (demo) | 255 → 331 | unchanged: 5.8.15, 17.2.3, 5.4.8 |
| Secure Firewall | 47 → 120 | unchanged; `next` gains CIM searches (22.11.91, 17.2.12) |
| Secure Client | 2 → 31 | 22.56.16, 22.56.43 → ESCU Endpoint detections 10.3.61, 10.3.65, 10.3.69 |
| Duo | 23 → 24 | unchanged |
| Umbrella | 15 → 15 | unchanged |

The `vendorFocus` penalty (−40, D-016) keeps the 14 other-vendor defaults out of the top ranks. They could still land in Phase 2 or 3 of a large plan, with Palo Alto SPL under "For your Splunk team".

## Recommendation

**Replace rule 2 with a narrower rule; don't delete it outright.** Fredrik decides.

1. **Trust the upstream tag** for inclusion. It's now evidence-based and gated in CI, which is the condition §6.2 set.
2. **Keep one exclusion:** skip a tagged use case when its indexed sourcetypes name another vendor (the `vendorFocus` list) and none matches the chosen product. Today that is the 14 `variantModels` use cases whose default search is Palo Alto or Fortinet.
3. **Reword the count** to match: "N use cases skipped: the search shown is for another vendor".
4. **Lift the exclusion per use case** once FOCUS shows the `qv` variant for the customer's product (BACKLOG 9). That's new visual work and needs a mockup first. Upstream marks all 15 Secure Firewall variants `draft` with `requiresSmeReview`, so they also need a trust decision.

**Cost:** a few lines in `candidatesForProduct`, unit tests, an e2e check of the new wording, and HANDOVER §6.2. The `sourcetypePrefixes` stay, because the map's feed column and the "feed powers N use cases" reason use them.

**Risk if nothing changes:** low for the demo, but products whose content is mostly macro- or data-model-based are under-served. Secure Client shows 2 of 31 use cases and Isovalent 3 of 16. The skipped count also misleads.

## Outcome (2026-12-18, D-043)

**Fredrik decided to remove rule 2 entirely and trust the upstream tags,** rather than take the narrower rule above. A tagged, eligible use case is now a candidate, and the "skipped" line is gone. `vendorFocus` (D-016) still ranks down searches that read another vendor's data. Those searches are right for that vendor's customers, but they are not the product this customer chose.

**Measured on catalog 9.0.0 after the change:**
- The demo top three is unchanged: 5.8.15, 17.2.3, 5.4.8. The pool went from 255 to 331 candidates.
- The start screen counts every tagged use case:
  - Secure Firewall 120 (was 47), Secure Client 31 (was 2), Isovalent 16 (was 3);
  - Catalyst switches and Routers 178 (was 162), Cisco Cyber Vision 15 (was 10), ThousandEyes 64 (was 57), Nexus and ACI 51 (was 46);
  - Catalyst wireless 1 (22.51.12, tagged `cisco_wlc` upstream).
- `npm run check`, the contract tests and e2e (79 checks) pass. The e2e guards check the demo plan ("Catch threats") and the top three SPL, and no other-vendor SPL or add-on reaches those.

**Other-vendor SPL that removing the rule lets into plans.** This comes from a scan of every product alone and the demo selection, for all goals and maturities.
- **Five Secure Firewall use cases** have a shown search that is Palo Alto or Fortinet only. The Cisco version exists only as a draft `qv` variant, and the primary add-on is Palo Alto's.

  | Use case | Shown search | Where it lands |
  |---|---|---|
  | 5.2.2 | `pan:config` | Phase 1 of every `audit` plan with Secure Firewall, including Meraki + ISE + Secure Firewall |
  | 5.2.13 | `pan:*`, `fgt_event` | Phases 2–3, goal `run` |
  | 5.2.14 | `pan:system`, `fgt_event` | Phase 2, goal `run` |
  | 5.2.17 | `pan:traffic`, `fgt_traffic` | Phase 2, goal `run`, some or a lot of monitoring |
  | 5.20.83 | `pan:traffic` | Phase 3, goal `threats`, a lot of monitoring |

  The customer text hides other vendors' add-on names (D-032), but the SPL under "For your Splunk team" is the Palo Alto one. Showing the Cisco variant fixes this (BACKLOG 30a).
- **Two more are mixed-vendor searches that include the chosen product,** the kind plans already had: UC-5.20.65 (`cisco:asa`, `cisco:ios` and `pan:traffic`; phase 2 of the demo plan) and UC-18.3.4 for Nexus (`cisco:ios` with Arista and Juniper). They were candidates before too. The larger pool reshuffled the plan, so they now make the cut.
- Before the change, 23 (selection, use case) pairs already had a mixed-vendor search in a plan; now there are 31.

## Follow-on: selection-relative vendor rule (2026-12-18, D-043)

**Fredrik's rule:** a use case may enter the plan only if its shown search reads data from a product the customer selected. It replaces the fixed `vendorFocus` list (D-016) instead of extending it, so no vendor's own searches are ranked down. It applies across vendors, because upstream checks tags against the search only for Cisco; other vendors are still keyword-tagged (`open-advisor-plan.md`, safeguard section).

**How it is built** (HANDOVER §6.2):
- A sourcetype's vendor comes from the products' prefixes, then `src/core/taxonomy/vendors.ts`. Generic data such as `syslog`, `netflow`, `snmp` and `radius` belongs to no vendor.
- A candidate is left out when every vendor-owned sourcetype it reads belongs to a vendor the customer didn't select.
- A candidate with a draft search (`variantModels`) for a selected model is left out until the draft display ships (BACKLOG 30a).
- It compares vendors, not products. A per-product check would drop UC-5.1.1 from Nexus plans, although its own text says NX-OS syslog arrives as `cisco:ios`.

**Left out on 9.0.0** (each product selected alone):

| Product | Use cases | Why |
|---|---|---|
| Secure Firewall | 5.2.2, 5.2.3, 5.2.8, 5.2.9, 5.2.10, 5.2.13, 5.2.14, 5.2.15, 5.2.16, 5.2.17, 5.2.18, 5.20.83, 10.1.1, 10.2.1, 10.16.6 | Draft Cisco search only; the shown search is Palo Alto, Fortinet or Snort (10.2.1). Includes the five that reached plans. |
| Nexus and ACI | 18.3.5 | Reads Arista data and generic SDN sourcetypes only. |
| Cisco Cyber Vision | 14.9.1 | Draft Cisco search only; the shown search reads Nozomi. |

Start screen: Secure Firewall 120 → 105, Nexus and ACI 51 → 50, Cyber Vision 15 → 14. The demo top three is unchanged (5.8.15, 17.2.3, 5.4.8), with 316 candidates.

**What an index-only rule misses.** The sourcetype index lists a draft's sourcetypes next to the shown search's (DATA-FIXES #7). UC-14.9.1 has `cisco:cybervision:devices` indexed but searches only `nozomi:nn_asset`; UC-5.2.3 is the same with `cisco:firepower:alert`. The draft clause catches both. The guard (`tests/contract/plan-search.contract.test.ts`) reads the live SPL of all 443 use cases that reach any single-product plan, for every goal and maturity, and found no other-vendor search after the change.

**Still allowed, by design:** mixed searches that read the selected vendor's data as well, such as UC-5.20.65 (`cisco:asa`, `cisco:ios`, `pan:traffic`) and UC-18.3.4 (`cisco:ios` with Arista and Juniper).
