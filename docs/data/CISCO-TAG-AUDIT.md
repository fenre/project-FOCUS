# Cisco tag audit (gap G-10)

**Date:** 2026-11-02 · **Catalog:** 8.26.0 · **Decision:** D-014 (fix tags before outcomes at scale)
**Prompt:** `CURSOR-PROMPT-cisco-tag-fix.md` (run before the outcomes prompt).
**Status 2026-12-18 (catalog 9.0.0): largely done upstream.**
- **Done:**
  - Cisco tags are computed from search evidence at build time, and an audit runs in CI ([UCL #156](https://github.com/fenre/splunk-monitoring-use-cases/pull/156), [#171](https://github.com/fenre/splunk-monitoring-use-cases/pull/171), [#195](https://github.com/fenre/splunk-monitoring-use-cases/pull/195)).
  - Category C is gone: no music-practice or Power BI use case carries `cisco_aci` now (28 left, all with `cisco:aci*` evidence).
  - Category G got the new tags it asked for (`cisco_unity`, `cisco_imp`, `cisco_hyperflex`, `cisco_ndo`), plus 14 more models. The catalog now carries 35 `cisco_*` tags.
- **Partly done:** category B. 16 use cases carry `splVariants` (`variantModels` in `uc-thin.json`, `qv` in detail records): 15 for Secure Firewall and 1 for Cyber Vision. All are `draft` and `requiresSmeReview`.
- **FOCUS side:** iteration 09 maps all 35 tags and trusts them (D-043). The safeguard below was removed on 2026-12-18 (`SAFEGUARD-REVIEW.md`).
- *(Status 2026-11-03: not started in UCL.)* The results below are the 8.26.0 baseline and are kept for history.
**Working list:** `cisco-tag-audit.csv` has one row per Cisco use case with a category and an action. It belongs in the open catalog repo, not here (no-copy rule).

## Method

For each of the 1,146 use cases tagged `equipment: cisco`:
1. Take its sourcetypes from `/api/v1/recommender/sourcetype-index.json`. These are parsed from the SPL by the catalog build.
2. Compare them with the sourcetype prefixes expected for each `cisco_*` model tag (for example `cisco_firepower` expects `cisco:ftd`, `cisco:firepower`, `cisco:asa`…).
3. Where no sourcetype was indexed, read the SPL from the per-UC detail record and classify it.

**Generic sources** (NetFlow, IPFIX, SNMP, syslog, Zeek, Stream) count as neutral. They neither confirm nor contradict a tag.

## Results

| Category | Count | Meaning | Action |
|---|---|---|---|
| A · OK | **721** | The SPL uses a sourcetype from the tagged Cisco product | None |
| E1 · Cisco in SPL | 21 | No indexed sourcetype, but the SPL clearly targets Cisco | Confirm |
| E4 · Data model / macro | 71 | The SPL is vendor-neutral (CIM `tstats` or macros) | Confirm the Cisco add-on feeds that data model |
| **B · Cisco variant missing** | **38** | A multi-vendor use case whose SPL covers only the other vendor (mostly Palo Alto or Fortinet) | **Add a Cisco SPL variant** |
| E3 · Both | 8 | The SPL mentions Cisco and another vendor | Check |
| E2 · Other vendor in SPL | 1 | No indexed sourcetype; the SPL names another vendor | Add a Cisco variant or remove the tag |
| **C · Wrong tag** | **86** | The SPL is for an unrelated vendor or platform, and the use case isn't multi-vendor | **Remove the Cisco tag** (or rewrite if a Cisco version makes sense) |
| G · Other Cisco product | 5 | The SPL is Cisco, but a different product than tagged (for example Unity, IM&P or HyperFlex) | Correct the model tag |
| D · Generic only | 32 | Only NetFlow, SNMP or syslog | Plausible; confirm |
| E5 · Unclear | 20 | Can't be classified automatically | Check by hand |
| F · No model tag | **143** | `equipment: cisco` with no `cisco_*` model | Add a model tag (G-5) |

**Needs rewriting or retagging:** 130 (B 38 + C 86 + E2 1 + G 5). **61 of them are critical or high.**
**Needs a check:** 151 (E1, E3, E4, D, E5).

## Two root causes, not one

### 1. Multi-vendor use cases where the other vendor's SPL is the primary (Fredrik's hypothesis: confirmed)

- **Secure Firewall:** of 62 `cisco_firepower` use cases, **12 search Palo Alto or Fortinet only** (5.2.2, 5.2.8–5.2.10, 5.2.13–5.2.18, 10.1.1, 10.16.6). Only 2 use a Cisco Firepower sourcetype directly.
- **Good news:** 41 more are written against CIM data models. That's the right design. They work for Cisco if the Cisco Security Cloud add-on maps FTD events into those models. Confirm that once, not 41 times.
- The same pattern shows up for IPv6 use cases (5.20.x) tagged `cisco_ios` or `cisco_asa`, whose SPL uses Palo Alto, NDP cache or Infoblox data.

### 2. Keyword-driven auto-tagging: a different problem

These aren't multi-vendor use cases with a missing variant. They have **no connection to Cisco at all**:

- **66 wrong tags are `cisco_aci`:**
  - **40 are personal music-practice use cases (25.45.x):** practice streaks, DAW sessions, setlists;
  - **12 are Power BI and Microsoft Fabric (24.2.x).** The word "Fabric" was probably read as the ACI fabric;
  - **11 are Linux or Windows host use cases** (1.1.x, 1.2.x, 2.3.2), several mentioning "fabric" in passing.
- **Others:**
  - `cisco_ucm` on telco CDR and IMS use cases (5.12.x);
  - `cisco_webex` on a French CERT-FR reporting use case (22.58.2) and on Five9 contact-center data (23.7.5);
  - `cisco_cyber_vision` on ADS-B aviation and safety-system evidence use cases (22.5x, 22.60.10).
- **Likely cause:** an enrichment step that assigned `equipment: cisco` and a model from loose word matches. The fix belongs in that step, not only in the sidecars. Otherwise the next enrichment run re-adds them.

## How to fix (upstream, in the open catalog)

1. **Category C (86):** remove the Cisco tags. Find and fix the tagging rule that created them, especially "fabric" and "tenant" → ACI.
2. **Category B (38) + E2 (1):** add a Cisco SPL variant to each multi-vendor use case. **Structure decision needed (D-014):**
   - **Recommended:** variants inside the same use case, for example `splVariants: [{ model: "cisco_firepower", sourcetypes: [...], q: "..." }]`. This keeps permanent IDs (ADR-0016), and a recommender can pick the variant matching the customer's product.
   - **Alternative:** split each into vendor-specific use cases. It's simpler for the schema, but creates many new IDs and near-duplicates.
3. **Category G (5):** correct the model tag. Some need new tags: `cisco_unity`, `cisco_imp`, `cisco_hyperflex`, `cisco_ndo`.
4. **E4 (71):** confirm once per add-on that the Cisco add-on populates the data model used (Network_Traffic, Intrusion_Detection, Authentication…). Record the answer per add-on.
5. **F (143):** add model tags (G-5).
6. **Add the audit itself to CI** in the open catalog: fail when a use case tagged `cisco_<model>` has no sourcetype or data model that the model can produce.

## Project FOCUS safeguard (until upstream is fixed; removed in iteration 09, D-043)

Recommend a use case for a selected product **only if** it's category A, E1 or E4 for that product. Show the rest nowhere. Log how many were excluded.
