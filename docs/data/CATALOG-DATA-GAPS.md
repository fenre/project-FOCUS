# Catalog data gaps

What Project FOCUS needs from the open FOCUS catalog, what exists today, and what's missing.
Every gap is tagged:

- **OPEN**: should be added to the open catalog. It benefits everyone, and Project FOCUS reads it from the public API (D-006).
- **PREMIUM**: enrichment for a future paid product. It's kept out of the open catalog and out of Project FOCUS for now, and logged here so it isn't lost (D-007).
- **FIX**: the field exists in the catalog but is empty, inconsistent or wrong.

**Measured against:** catalog **8.26.0**, API v1, 16,689 use cases, of which 1,146 carry `equipment: ["cisco"]`. Measured 2026-11-02 from `/api/v1/recommender/uc-thin.json`, `sourcetype-index.json`, `cim-index.json`, `app-index.json`, `equipment/*.json` and per-UC detail records.

## Coverage today, per map column

| Map column | Catalog field | All use cases | Cisco use cases | Usable for the map? |
|---|---|---|---|---|
| Product | `equipmentModels` | 17% | **90%** | Yes for Cisco, with gaps per product (G-5) |
| Add-on (structured) | `sb[]` | 14% | **4%** | No. Too sparse. |
| Add-on (free text) | `app[]` | 92% | 90% | Partly. The labels are inconsistent (G-4). |
| Sourcetype | sourcetype-index | 83% | 82% | **Yes.** This is the backbone of the map today. |
| Data model | `cimModels` | **1.6%** (274) | **0.9%** (10) | No (G-3) |
| Prerequisites | `prerequisiteUseCases` | 15% | 27% | Partly. Useful for ordering. |
| MITRE technique | `mitreAttack` (real T-ids) | 28% | 23% | Not needed for the map |
| KPI / measure | none | 0% | 0% | **No field** (G-2) |
| Outcome / business value | `value` (prose) | 100% filled, but 6,932 entries are generated boilerplate starting "UC-…" | — | **No** (G-1) |
| Review / trust | `status`, `reviewed` | present in detail records only | — | Not in the thin index (G-6) |

## Gaps

### G-1 · Outcome: what the use case achieves. **OPEN** (process: `AUTHORING-OUTCOMES.md`)
- **Need:** a short, human outcome statement, the role that owns it, and a value type (risk, cost, availability or compliance).
- **Today:** the `value` field is generated boilerplate in 6,932 of 16,689 records, for example "UC-5.4.8 accelerates insight into Authentication Failures…". It can't be shown to a business reader.
- **Proposed field:**
  ```json
  "outcome": { "statement": "Users locked out by failing authentication are caught before the helpdesk call", "ownerRole": "Network operations", "valueType": "availability" }
  ```
- **Start with:** the 1,146 Cisco use cases, critical and crawl first.
- **Why open:** an outcome describes the use case, not a customer. It belongs with the use case.

### G-2 · KPI: what to measure on the dashboard. **OPEN**
- **Need:** one to three KPIs per use case, each with a name, unit, good direction and the SPL field it comes from.
- **Today:** the visualization prose (`z`) hints at it ("Bar chart (failure reasons)") but isn't structured.
- **Proposed field:**
  ```json
  "kpis": [{ "name": "Authentication failure rate", "unit": "%", "direction": "down", "splField": "failure_rate" }]
  ```
- **Why open:** it makes the open catalog's own dashboards better too. This matches the VISTA idea that "a dashboard is a use case shown through its KPIs".

### G-3 · CIM data model filled in. **FIX**
- **Today:** `cimModels` is filled on 274 of 16,689 use cases, and on 10 of 1,146 Cisco ones. The detail record's `schema` prose often names the model anyway. For example, UC-1.1.1 says "CIM Performance data model" while `cimModels` is `[]`.
- **Fix:** backfill `cimModels` from the `schema` prose and from `tstats` SPL (`qs` names the data model explicitly). Then audit it.
- **Why it matters:** the Data model column is how the map shows that one model serves many vendors.

### G-4 · Add-on identity normalized. **FIX**
- **Today:** the same add-on appears under several labels. For example, `Splunk_TA_cisco-ise` (20 use cases) and `Splunk_TA_cisco-ise — Splunk Add-on for Cisco Security (Splunkbase 1352)` (5) are different strings. The structured `sb[]` covers only 4% of Cisco use cases.
- **Fix:** give every use case `sb[]` entries with a Splunkbase id and `role: data-source`, so add-ons are counted by id, not by label.
- **Why it matters:** "Shared add-on" bricks are only trustworthy if the same add-on has one identity.

### G-5 · Cisco product tags. **FIX**
- Specified in an early upstream prompt draft, removed with `docs/drafts/` (D-044). The current upstream prompt is `CURSOR-PROMPT-cisco-tag-fix.md`.
- **Content without a model tag:** Duo (20 use cases, 0 tagged), Umbrella, Secure Endpoint, Secure Email, Nexus Dashboard, Secure Workload, AI Defense and AppDynamics.
- **No content at all:** Secure Access, XDR, Hyperfabric, Industrial Ethernet, Secure Network Analytics and Hypershield.
- **Questionable tag:** UC-5.2.3 "Threat Detection Events" is tagged `cisco_firepower`, but its main sourcetype is `pan:threat` (Palo Alto). `cisco:firepower:alert` is used by only 1 use case. Multi-vendor use cases need a clear "which vendor is this SPL for" signal.

### G-6 · Review status in the thin index. **OPEN**
- **Need:** `status` (draft, community or verified) in `uc-thin.json`, so the recommender can prefer reviewed use cases and say how many it skipped, without fetching every detail record.
- **Today:** it's only in per-UC detail records.

### G-7 · Collection method. **OPEN**
- **Need:** how the data reaches Splunk: syslog/SC4S, API/modular input, HEC, Universal Forwarder or Edge Hub. It's the "pipeline" column in the Use-Case Graph.
- **Today:** only prose in `t` and `d`.
- **Proposed field:** `collection: ["syslog-sc4s", "api-modinput"]`.

### G-8 · Schema path. **FIX**
- Detail records declare `$schema: /schemas/v2/uc.schema.json`, which returns 404. The published schema is at `/schemas/uc.schema.json`.

### G-9 · Two use cases without a wave. **FIX**
- `1.1.2` and `1.1.21` have an empty `wave`.

### G-10 · Cisco tags on use cases whose SPL is for another vendor. **FIX, high priority**
- Found in the outcome pilot (`AUTHORING-OUTCOMES.md`): 5 of 20 sampled Cisco-tagged use cases search another vendor's or platform's data.
  - UC-5.2.3 and UC-10.1.1: `pan:threat` (Palo Alto), tagged `cisco_firepower`.
  - UC-14.9.1 and UC-14.9.11: Nozomi, tagged `cisco_cyber_vision`.
  - UC-1.1.86: Linux, tagged `cisco_aci`.
- **Effect:** Project FOCUS would recommend searches that return nothing to a Cisco customer.
- **Fix:** an audit that compares each use case's SPL sourcetypes with its model tags, run across all 1,146 Cisco use cases. Remove wrong tags, or add vendor-specific SPL variants.
- **Project FOCUS safeguard until then:** only recommend a use case when at least one of its SPL sourcetypes belongs to the selected product.

## Premium enrichment (kept separate, logged so it isn't lost)

| ID | Idea | Source of idea | Why premium |
|---|---|---|---|
| P-1 | **Will it run?** Compare the fields a use case's SPL reads with what the customer's sourcetypes actually provide | Use-Case Graph `capability.py` | Needs customer data or curated field profiles per add-on version |
| P-2 | **Customer inventory match** (exact, mapped, family or none) | Use-Case Graph `inventory.py` | Uses the customer's real sourcetypes |
| P-3 | **Data sizing and cost per thread** | Use-Case Graph `enrich.py`, the open catalog's sizing tool | Customer-specific volumes |
| P-4 | **Value figures**, for example downtime cost per hour | VISTA | Benchmarks need sources and caveats per customer |
| P-5 | **Build records:** what was actually deployed and what it caught, fed back into the ranking | VISTA builds.jsonl | Customer telemetry |
| P-6 | **Ease-of-implementation score** and maturity level (1–4) | Use-Case Graph `fabric.py` | Rule-derived judgement (confidence 0.6). Needs curation before it's quoted. |
| P-7 | **535 additional Cisco use cases** in `library/cisco/` | Use-Case Graph | Owner-authored. Fredrik and Simon to decide: contribute them upstream to the open catalog (then OPEN), or keep them premium. |

## Process

1. A gap is found: add it here with an ID, a tag, the measurement and a proposed field.
2. **OPEN or FIX:** raise an issue or PR on the open catalog. Link it here.
3. **PREMIUM:** leave it here. Don't build it into Project FOCUS until a premium product exists.
4. Once it's resolved upstream, record the catalog version that closed it.
