# Project FOCUS: handover (v1)

**Read this first.** It's the single source of truth for building Project FOCUS. Decisions and their reasons are in `decisions/DECISIONS.md`. When you change a decision, update both in the same commit.
**Supersedes:** the early drafts, removed when the repo went open source (D-044).
**Owners:** Fredrik Lima Sudmann and Simon Ric-Hansen. **Code is written by AI** (Claude Opus 5.5 in Cursor). Single developer: Fredrik reviews in chat, and pull requests need no approvals (D-042).

---

## 1. What we're building

An **open-source (MIT), standalone, dark-mode web app** (D-044). A user picks the products they run (today: Cisco products), what matters most, and their Splunk maturity. It recommends **exactly three** Splunk use cases to build first, in order, with the data, SPL and steps for each. The next three are locked until step 1 is live. A **map** shows how the three connect from product to outcome.

**Not:** a vendor's app, an AI assistant, a catalog browser for technical experts (that's the open catalog's UI), or a backend service.

**Planned second mode (D-040):** *Explore*, a seller and SE view for navigating the whole catalog by facets, ranked search and a graph. It is a separate lazy route, fetches a catalog-published export at runtime, and is not built until the catalog's enrichment lands. The guided flow above stays the default and keeps customer language.

## 2. Hard rules

1. **No copy of catalog data (D-006).** All use case content is fetched **at runtime in the browser** from the public API. No catalog JSON, SPL or text in the repo: no fixtures, no snapshots, no build-time downloads. Tests use the live API (contract tests) or hand-written, obviously synthetic fixtures. A CI guard enforces this (section 9).
2. **Three visible, three locked (D-002).** Nothing else on the guided flow.
3. **Standalone (D-004, D-044).** No vendor's product branding, and no embedded AI assistant or canvas.
4. **Dark only (D-005).**
5. **No invented content.** Everything shown comes from the API or the product taxonomy. Missing data is shown as missing.
6. **The map never draws everything (D-009).** Only the user's threads, plus one bundled hop on request.
7. **Document as you go.** Every change to architecture, data access, tokens or screens updates the docs in the same commit.

## 3. Stack (decided; changing it needs an ADR in `docs/adr/`)

| Concern | Choice |
|---|---|
| Language | TypeScript, `strict: true` |
| Build | Vite, static output to `dist/`, must work under a sub-path (`base`) |
| UI | Preact + `@preact/signals` |
| Styling | Plain CSS + custom properties from `src/styles/tokens.css`. No hex values outside that file. |
| Routing | Own tiny History-API router plus the View Transitions API |
| Data | A Web Worker parses and indexes catalog data. The main thread never parses `uc-thin.json`. |
| Markdown | `marked` + **DOMPurify** (both lazy). Catalog markdown is third-party content and is always sanitized. |
| Tests | Vitest (unit), Playwright (e2e), contract tests against the live API |
| Lint | ESLint + Prettier, with a boundary rule: `src/core/**` imports no Preact or DOM |

## 4. Data contract (verified against catalog 8.26.0, 2026-11-02; re-checked against 9.0.0, 2026-12-18)

9.0.0 adds fields FOCUS doesn't read yet: `variantModels[]` and `gf[]` in `uc-thin.json`, and `qv` (SPL variants) in detail records. The assessment is in BACKLOG 30.

Base: `https://fenre.github.io/splunk-monitoring-use-cases`. It sends a CORS header allowing any origin, `cache-control: max-age=600`, ETags, and supports gzip. Define the base once, in `src/core/catalog/config.ts`, overridable by `VITE_CATALOG_BASE`.

| Endpoint | gz size | Use |
|---|---|---|
| `/api/v1/manifest.json` | 1 KB | Version (`catalogueVersion`), counts, `status`, endpoint paths. Fetch on every start. |
| `/api/v1/recommender/uc-thin.json` | 1.0 MB (15 MB raw) | All use cases, compact. **Parse in the Worker.** |
| `/api/v1/recommender/sourcetype-index.json` | 94 KB | `sourcetypes: { "<sourcetype>": ["<uc id>", …] }`. Used for the feed column and the map. |
| `/uc/UC-{id}/index.json` | ~4 KB each | Full detail for one use case. Fetch on demand and prefetch on hover. |
| `/uc/UC-{id}/` | HTML | "Open in catalog" link |
| `/schemas/uc.schema.json` | | Schema. Detail records declare `/schemas/v2/…`, which returns 404 (gap G-8). |

**`uc-thin.json` → `useCases[]`** fields:
- `id` (short, e.g. `"5.4.8"`), `title`, `value`;
- `criticality` (critical | high | medium | low);
- `difficulty` (beginner | intermediate | advanced | expert);
- `wave` (crawl | walk | run | `""`; handle empty);
- `monitoringType[]`, `splunkPillar`;
- `equipment[]`, `equipmentModels[]`;
- `prerequisiteUseCases[]`, `app[]`, `sb[]`, `cimModels[]`, `mitreAttack[]`.

**Detail record (`/uc/UC-{id}/index.json`):** top level `id`, `title`, `category`, `subcategory`, `implementationOrdering`, `html`, `markdown`, `fields`. `fields` uses **abbreviated keys**. Map them once in `src/core/catalog/detail.ts`, and never use raw keys in UI code:

| Key | Meaning | Key | Meaning |
|---|---|---|---|
| `n` | title | `q` | SPL |
| `ge` | plain-language explanation | `qs` | accelerated SPL (tstats) |
| `v` | value | `m` | implementation (short) |
| `c` | criticality | `md` | detailed implementation (markdown) |
| `f` | difficulty | `kfp` | known false positives |
| `wv` | wave | `z` | visualization guidance |
| `d` | data sources (prose) | `refs` | references (markdown links) |
| `t` | add-on / technology (prose) | `sver` | Splunk versions |
| `ta_link` | `{id,name,url}` primary add-on | `status` | editorial status (draft…) |
| `reqf` | required fields | `_q*`, `_qg` | internal; **never render** |
| `oc` | outcome `{s, r, vt, src, conf, refs}` (proposed, D-021; not live yet) | | |

`oc.src = ai-best-effort` is shown with an "AI draft" label. Mapped by `mapOutcome` in `src/core/catalog/detail.ts`.

A missing field means the section is hidden. Never crash on a missing field.

## 5. Cisco product taxonomy (`src/core/taxonomy/products.ts`)

This is configuration, not catalog content, so it's allowed in the repo. Each product has `id`, `label`, `sublabel`, `domain`, `group`, `models[]` (catalog `equipmentModels` tags) and `sourcetypePrefixes[]` (which of a use case's sourcetypes is the product's feed, for the map and the "feed powers N" reason).

| Domain | Group | id | Label | models | sourcetypePrefixes |
|---|---|---|---|---|---|
| networking | Campus and branch | `catalyst_sw` | Catalyst switches | `cisco_ios` | `cisco:ios`, `cisco:iosxe`, `cisco:xe`, `cisco:telemetry`, `switch_cisco` |
|  |  | `catalyst_wl` | Catalyst wireless | `cisco_wlc` | `cisco:wlc`, `cisco:ewc` |
|  |  | `catalyst_center` | Catalyst Center | `cisco_catalyst_center` | `cisco:dnac`, `cisco:catalyst`, `cisco:catc` |
|  |  | `meraki` | Meraki | `cisco_meraki` | `meraki`, `cisco:meraki` |
|  |  | `sdwan` | Catalyst SD-WAN | `cisco_sdwan` | `cisco:sdwan`, `cisco:vmanage`, `cisco:viptela` |
|  |  | `routers` | Routers | `cisco_ios` | `cisco:ios`, `cisco:iosxe`, `cisco:xe`, `cisco:xr`, `cisco:telemetry` |
|  | Data center | `nexus` | Nexus and ACI | `cisco_nexus`, `cisco_aci` | `cisco:nxos`, `cisco:nx-os`, `cisco:nexus`, `cisco:mds`, `nxos:`, `cisco:aci`, `cisco:apic`, `cisco:dc:aci:`, `cisco:dc:nexus9k`, `cisco:dcnm`, `cisco:ndfc`, `cisco:ndi` |
|  |  | `nexus_dashboard` | Nexus Dashboard | `cisco_ndo` | `cisco:ndo`, `cisco:mso`, `cisco:dc:mso:` |
|  |  | `hyperfabric` | Nexus Hyperfabric | — | — |
|  | Industrial and IoT | `industrial` | Industrial Ethernet | — | — |
|  |  | `spaces` | Cisco Spaces | `cisco_spaces` | `cisco:spaces` |
| security | Network security | `firewall` | Secure Firewall | `cisco_firepower`, `cisco_asa` | `cisco:ftd`, `cisco:firepower`, `cisco:fmc`, `cisco:asa`, `cisco:sfw`, `cisco:secure_firewall`, `cisco:estreamer`, `cisco:pix`, `cisco:fwsm` |
|  |  | `secure_workload` | Secure Workload | `cisco_secure_workload` | `cisco:secure:workload` |
|  |  | `multicloud_defense` | Multicloud Defense | `cisco_multicloud_defense` | `cisco:multicloud:defense` |
|  |  | `isovalent` | Isovalent | `cisco_isovalent` | `cisco:isovalent` |
|  |  | `hypershield` | Hypershield | — | — |
|  | Identity and access | `ise` | Identity Services Engine | `cisco_ise` | `cisco:ise` |
|  |  | `duo` | Duo | `cisco_duo`, `cisco_identity_intelligence` | `cisco:duo`, `duo:`, `cisco:cii` |
|  |  | `secure_access` | Secure Access | `cisco_umbrella` | `cisco:secure_access:`, `cisco:cloud_security:` |
|  |  | `umbrella` | Umbrella | `cisco_umbrella` | `cisco:umbrella:`, `cisco:cloud_security:`, `opendns:` |
|  |  | `secure_client` | Secure Client | `cisco_secure_client` | `cisco:nvm:`, `cisco_anyconnect:` |
|  | Detection and response | `xdr` | XDR | `cisco_xdr` | `cisco:xdr:` |
|  |  | `secure_endpoint` | Secure Endpoint | `cisco_secure_endpoint`, `cisco_secure_malware_analytics` | `cisco:se`, `cisco:sma:` |
|  |  | `secure_email` | Secure Email | `cisco_secure_email`, `cisco_email_threat_defense` | `cisco:esa`, `cisco:etd` |
|  |  | `sna` | Secure Network Analytics | `cisco_secure_network_analytics` | `cisco:sna`, `stealthwatch:` |
|  |  | `ai_defense` | AI Defense | `cisco_ai_defense` | `cisco:ai:defense` |
|  | OT security | `cyber_vision` | Cyber Vision | `cisco_cyber_vision` | `cisco:cybervision`, `cisco:cyber_vision`, `cisco:cyber-vision` |
| compute | Servers | `intersight` | Intersight | `cisco_intersight` | `cisco:intersight` |
|  |  | `ucs` | UCS | `cisco_ucs` | `cisco:ucs`, `ucsm:`, `cisco:infraops`, `ta_cisco_ucs`, `cisco:intersight` |
|  |  | `hyperflex` | HyperFlex | `cisco_hyperflex` | `cisco:hyperflex`, `hyperflex:` |
| observability | Experience and applications | `thousandeyes` | ThousandEyes | `cisco_thousandeyes` | `cisco:thousandeyes`, `ciscothousandeyes:`, `thousandeyes` |
|  |  | `appdynamics` | AppDynamics | — | — |
| collaboration | Meetings and calling | `webex` | Webex | `cisco_webex` | `webex`, `wxcc`, `cisco:webex` |
|  |  | `webex_cc` | Webex Contact Center | — | `wxcc` |
|  |  | `ucm` | Unified CM | `cisco_ucm`, `cisco_unity`, `cisco_imp` | `cisco:ucm`, `cisco:cucm`, `cisco:cdr`, `cisco_cdr`, `cisco:voip:`, `ciscoucm:`, `cucm_cdr`, `cucm_cmr`, `cisco:unity`, `cisco:cuc`, `cisco:imp`, `cisco:cup` |
|  | Devices | `webex_devices` | Webex devices | — | — |

`—` means no catalog tag yet: the product shows "No use cases yet" (D-010). When the open catalog adds tags (G-5), only this table changes.

**Rules for the table (D-043):** every `cisco_*` tag in the live catalog maps to a product, and a contract test fails otherwise. Prefixes copy the open catalog's evidence globs for each model (`tools/build/enrichment.py` in UCL). A product never takes a broad tag it only shares: Catalyst wireless with `cisco_ios` would list every IOS use case as wireless (BACKLOG 31). Checked against 9.0.0: 35 tags.

Each product has a `vendor` (all `Cisco` today). Vendors FOCUS doesn't offer as products yet have their sourcetype prefixes in `src/core/taxonomy/vendors.ts`. That list says only whose data a sourcetype is. It labels the search shown (§6.2); nothing is excluded or ranked by it.

## 6. Recommendation engine (`src/core/recommend/`)

It's pure, deterministic and explainable. The same inputs always give the same three, so URLs are shareable.

### 6.1 Inputs
`{ productIds[], goal: 'run'|'threats'|'audit', maturity: 'new'|'some'|'mature', progress: { [ucId]: 'started'|'live' } }`

### 6.2 Candidates (D-043)
A use case is a candidate for a selected product when `equipmentModels ∩ product.models ≠ ∅`. FOCUS trusts the open catalog's tag: since UCL #156 and #171 a model tag needs evidence in the search, and an audit enforces it in CI.

**No vendor preference (D-043, supersedes D-016):** nothing is excluded or ranked down because of whose data its search reads. Vendor knowledge only labels the search shown (below). The labelling guard (`tests/contract/plan-search.contract.test.ts`) checks it against the live catalog before e2e.

**Search shown (D-043):** the plan, Details, map and CSV show one search per step, chosen by `chooseSearch` (`core/catalog/variant.ts`) from the detail record:

- **Draft:** the first `qv` variant whose `model` is one of the product's models. Labelled "First draft", with its sourcetypes and its Splunkbase add-on (named from `splunkbase-index.json`). The catalog's default search is shown in full beside it.
- **Not written yet:** no draft for the product, and the search reads vendor data of which none is the product's `vendor`'s (`readsOnlyOtherVendors`; ownership from the product's prefixes, then `taxonomy/vendors.ts`). Generic data gets no label. The step stays, with a dashed amber marker. On 9.0.0: UC-18.3.5 for Nexus.
- **Default:** otherwise, the catalog's search as before.
- **Add-ons (updates D-032):** "You need", "For your Splunk team" and Details list every add-on the step needs (the draft's, then `ta_link`), whatever its vendor. One whose name names another vendor than the product's, or that comes with a "Not written yet" search, is labelled "for other equipment" (`addonsNeeded`, `core/catalog/variant.ts`).

*History:* until iteration 09 a second rule (the tag safeguard, D-014) also required a sourcetype matching `product.sourcetypePrefixes`, and the plan said "N tagged use cases skipped". Fredrik removed it on 2026-12-18 (D-043). The measurements are in `data/SAFEGUARD-REVIEW.md`. `sourcetypePrefixes` still pick the feed shown for a use case.

Also exclude: an empty `wave`, and category 25 (personal and hobby).

### 6.3 Score (constants in `weights.ts`)
```
goalMatch     = monitoringType ∩ GOAL_TYPES[goal] ≠ ∅ ? 100 : 0
pillarBonus   = (threats & pillar∈{security,both}) or (run & pillar∈{observability,both}) ? 10 : 0
criticality   = {critical:30, high:20, medium:10, low:0}
waveFit       = new:{crawl:25,walk:5,run:-20}  some:{crawl:10,walk:20,run:0}  mature:{crawl:0,walk:15,run:25}
difficultyFit = new:{beginner:10,intermediate:5,advanced:-5,expert:-15}
                some:{beginner:5,intermediate:10,advanced:0,expert:-5}
                mature:{beginner:0,intermediate:5,advanced:10,expert:5}
enables       = min(10, 2 × number of candidates listing this UC in prerequisiteUseCases)
score = sum
GOAL_TYPES: run = Availability, Performance, Fault, Capacity, Reliability, Operations, Resilience
            threats = Security, Anomaly, Vulnerability, Fraud, Risk
            audit = Compliance, Audit, Configuration, Change, Governance, Inventory
```

*No vendor term:* the `vendorFocus` penalty (−40, D-016) is gone (D-043). Where the catalog has a draft search for the chosen product, the step shows it instead (§6.2).

**Verified 2026-12-18 against 9.0.0.** Meraki + ISE + Secure Firewall, Catch threats, New to Splunk gives top 3 = **5.8.15, 17.2.3, 5.4.8**, and next 3 = 5.1.39, 5.2.3, 5.2.15 (5.2.21 and 5.2.22 before the vendor penalty went). 5.2.3 and 5.2.15 show their Secure Firewall drafts. 331 candidates (255 while the safeguard ran; the top three didn't change, D-043). *(8.26.0, 2026-11-02: 5.2.39, 17.2.3, 5.4.8. UC-5.2.39 left when upstream lowered it to medium, DATA-FIXES #3.)*

### 6.4 Ordering
1. **Product diversity:** with 2 or more products, pick the best of each product round-robin, then fill by score.
2. **Ties:** shared sourcetype with an earlier pick first, then UC id ascending (for determinism).
3. **Prerequisites:** if a pick has a candidate prerequisite that isn't live, move the prerequisite ahead of it.
4. **Progress:** live use cases drop out; started ones keep their slot.
5. Output `top3`, `next3`, `candidateCount`, and per pick `reasons[]`. Reasons come only from fields: goal match, criticality, wave, difficulty, "feed powers N use cases", "unlocks N".

## 7. Look and feel

- Tokens and rules: `design/VISUAL-SYSTEM.md`.
  - Blue means clickable, cyan means state, there is no green, amber marks gaps.
- Screens: `design/SCREENS.md`.
- Map: `design/FABRIC.md`.
- **Visual reference:** the app itself and `design/SCREENS.md`. The original claude.ai canvas mockup is no longer in the repo (D-044). New visual work needs Fredrik's mockup approval first.
- Font: Inter, self-hosted, latin subset. No runtime Google Fonts.

## 8. Performance targets

| Metric | Target |
|---|---|
| Initial JS (gz) | ≤ 60 KB |
| First paint of shell and guided start (cold) | ≤ 1.0 s, with **no catalog data needed** |
| Catalog ready in the Worker (cold, fast 4G) | ≤ 2.5 s, in the background |
| Selection change → counts and summary | ≤ 16 ms |
| "Show my first three" → results painted | ≤ 100 ms |
| Open detail (prefetched) | ≤ 100 ms |
| CLS | ≤ 0.02 |

Caching (from iteration 4): a Service Worker with stale-while-revalidate, and IndexedDB holding the parsed index keyed by `catalogueVersion`. Browser caches are the user's, not a copy in the repo.

## 9. No-copy guard (`scripts/check-no-catalog-copy.mjs`, pre-commit and CI)

Fail if any committed file:
- contains `"useCases"`;
- contains `"spl"` or `"kfp"` keys;
- contains `fenre.github.io` outside `src/core/catalog/config.ts`, `docs/` and `tests/contract/`;
- or is a `.json` file over 50 KB other than the lockfile.

`docs/` is exempt; it describes the catalog but holds no copy of it.

## 10. Repo layout

```
AGENTS.md  .cursor/rules/project-focus.mdc
docs/  (this file, decisions/, design/, data/, iterations/, adr/)
src/
  main.tsx  router.ts
  styles/tokens.css  styles/base.css  fonts/
  ui/          primitives: Button, Chip, Card, Segmented, Tile, Badge, Icon
  shell/       TopBar
  features/    guided-start/  plan/  map/
  core/        catalog/ (config, client, types, detail)  taxonomy/  recommend/
  worker/      catalog.worker.ts
tests/  unit/  e2e/  contract/
scripts/check-no-catalog-copy.mjs
```

## 10b. Hosting and CI

Public repo and public GitHub Pages: https://fenre.github.io/project-FOCUS/ (D-023, D-044). Licence: MIT (`LICENSE`). Workflow: `.github/workflows/pages.yml`. Releases: `.github/workflows/release.yml`.

CI (D-042):

| Workflow | Job (check name) | When | What | Required |
|---|---|---|---|---|
| `ci.yml` (CI) | `check` | every pull request to `main` | `npm run check` (guard, lint, typecheck, unit), `npm run build`, `npm run size` | optional (see below) |
| `e2e.yml` (E2E) | `e2e` | every pull request, `main` | build, size, e2e scenarios against the live catalog | no (catalog outage must not block merges) |
| `nightly.yml` (Nightly) | `live-catalog` | daily 04:00 UTC, by hand, PRs that change it | `test:contract` and e2e against the live catalog; opens or updates the issue "Nightly live-catalog check failed", closes it when green | no |
| `pages.yml` (Pages) | `build`, `deploy` | push to `main` | `npm run check` again, build, size, deploy | — |

**Review:** single developer. Fredrik reviews in chat; pull requests need no approvals (D-042).

**Optional setting** (Fredrik, Settings → Branches → rule for `main`): require the status check **`check`** before merging. Nothing else. On the public repo this needs no paid plan (D-044).

## 11. Iterations

Work happens in small, shippable iterations. Each has a file in `docs/iterations/`: scope, definition of done, and the result. See `iterations/README.md`.

**Done so far:** iterations 01–03 (2026-11-02/03). See `iterations/ITERATION-0N.md`, Result. Exact versions: `adr/0001-stack.md`.
