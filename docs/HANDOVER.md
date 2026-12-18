# Project FOCUS: handover (v1)

**Read this first.** It's the single source of truth for building Project FOCUS. Decisions and their reasons are in `decisions/DECISIONS.md`. When you change a decision, update both in the same commit.
**Supersedes:** `drafts/HANDOVER.md` (kept for history).
**Owners:** Fredrik Lima Sudmann and Simon Ric-Hansen. **Code is written by AI** (Claude Opus 5.5 in Cursor), and the owners review.

---

## 1. What we're building

A **standalone, dark-mode web app** that looks and feels like Cisco Cloud Control. A user picks the Cisco products they run, what matters most, and their Splunk maturity. It recommends **exactly three** Splunk use cases to build first, in order, with the data, SPL and steps for each. The next three are locked until step 1 is live. A **map** shows how the three connect from product to outcome.

**Not:** a Cloud Control app, an AI assistant, a catalog browser for experts (that's the open catalog's UI), or a backend service.

## 2. Hard rules

1. **No copy of catalog data (D-006).** All use case content is fetched **at runtime in the browser** from the public API. No catalog JSON, SPL or text in the repo: no fixtures, no snapshots, no build-time downloads. Tests use the live API (contract tests) or hand-written, obviously synthetic fixtures. A CI guard enforces this (section 9).
2. **Three visible, three locked (D-002).** Nothing else on the guided flow.
3. **Standalone (D-004).** No Cloud Control branding, tenant switcher, app launcher, Assistant or AI Canvas.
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

## 4. Data contract (verified against catalog 8.26.0, 2026-11-02)

Base: `https://fenre.github.io/splunk-monitoring-use-cases`. It sends a CORS header allowing any origin, `cache-control: max-age=600`, ETags, and supports gzip. Define the base once, in `src/core/catalog/config.ts`, overridable by `VITE_CATALOG_BASE`.

| Endpoint | gz size | Use |
|---|---|---|
| `/api/v1/manifest.json` | 1 KB | Version (`catalogueVersion`), counts, `status`, endpoint paths. Fetch on every start. |
| `/api/v1/recommender/uc-thin.json` | 1.0 MB (15 MB raw) | All use cases, compact. **Parse in the Worker.** |
| `/api/v1/recommender/sourcetype-index.json` | 94 KB | `sourcetypes: { "<sourcetype>": ["<uc id>", …] }`. Used for the tag safeguard and the map. |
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

This is configuration, not catalog content, so it's allowed in the repo. Each product has `id`, `label`, `sublabel`, `domain`, `group`, `models[]` (catalog `equipmentModels` tags) and `sourcetypePrefixes[]` (for the safeguard in section 6.2).

| Domain | Group | id | Label | models | sourcetypePrefixes |
|---|---|---|---|---|---|
| networking | Campus and branch | `catalyst_sw` | Catalyst switches | `cisco_ios` | `cisco:ios`, `cisco:iosxe` |
| | | `catalyst_wl` | Catalyst wireless | `cisco_wlc` | `cisco:wlc`, `cisco:ewc` |
| | | `catalyst_center` | Catalyst Center | `cisco_catalyst_center` | `cisco:dnac`, `cisco:catalyst` |
| | | `meraki` | Meraki | `cisco_meraki` | `meraki` |
| | | `sdwan` | Catalyst SD-WAN | `cisco_sdwan` | `cisco:sdwan`, `cisco:vmanage` |
| | | `routers` | Routers | `cisco_ios` | `cisco:ios`, `cisco:iosxe`, `cisco:xr` |
| | Data center | `nexus` | Nexus and ACI | `cisco_nexus`, `cisco_aci` | `cisco:nxos`, `cisco:nexus`, `cisco:mds`, `nxos:`, `cisco:aci`, `cisco:apic`, `cisco:ndfc`, `cisco:ndi` |
| | | `nexus_dashboard` | Nexus Dashboard | — | — |
| | | `hyperfabric` | Nexus Hyperfabric | — | — |
| | Industrial and IoT | `industrial` | Industrial Ethernet | — | — |
| | | `spaces` | Cisco Spaces | `cisco_spaces` | `cisco:spaces` |
| security | Network security | `firewall` | Secure Firewall | `cisco_firepower`, `cisco_asa` | `cisco:ftd`, `cisco:firepower`, `cisco:asa`, `cisco:sfw`, `cisco:estreamer` |
| | | `secure_workload` | Secure Workload | — | — |
| | | `hypershield` | Hypershield | — | — |
| | Identity and access | `ise` | Identity Services Engine | `cisco_ise` | `cisco:ise` |
| | | `duo` | Duo | — | `duo:` |
| | | `secure_access` | Secure Access | — | — |
| | | `umbrella` | Umbrella | — | `cisco:umbrella` |
| | Detection and response | `xdr` | XDR | — | — |
| | | `secure_endpoint` | Secure Endpoint | — | — |
| | | `secure_email` | Secure Email | — | — |
| | | `sna` | Secure Network Analytics | — | — |
| | | `ai_defense` | AI Defense | — | — |
| | OT security | `cyber_vision` | Cyber Vision | `cisco_cyber_vision` | `cisco:cybervision` |
| compute | Servers | `intersight` | Intersight | `cisco_intersight` | `cisco:intersight` |
| | | `ucs` | UCS | `cisco_ucs` | `cisco:ucs`, `cisco:intersight` |
| observability | Experience and applications | `thousandeyes` | ThousandEyes | `cisco_thousandeyes` | `cisco:thousandeyes`, `thousandeyes` |
| | | `appdynamics` | AppDynamics | — | — |
| collaboration | Meetings and calling | `webex` | Webex | `cisco_webex` | `webex`, `wxcc`, `cisco:webex` |
| | | `webex_cc` | Webex Contact Center | — | `wxcc` |
| | | `ucm` | Unified CM | `cisco_ucm` | `cisco:ucm`, `cisco:cucm` |
| | Devices | `webex_devices` | Webex devices | — | — |

`—` means no catalog tag yet: the product shows "No use cases yet" (D-010). When the open catalog adds tags (G-5), only this table changes.

## 6. Recommendation engine (`src/core/recommend/`)

It's pure, deterministic and explainable. The same inputs always give the same three, so URLs are shareable.

### 6.1 Inputs
`{ productIds[], goal: 'run'|'threats'|'audit', maturity: 'new'|'some'|'mature', progress: { [ucId]: 'started'|'live' } }`

### 6.2 Candidates, with the tag safeguard (D-014)
A use case is a candidate for a selected product only if **both** hold:
1. `equipmentModels ∩ product.models ≠ ∅`;
2. at least one of its sourcetypes (from `sourcetype-index`) starts with one of `product.sourcetypePrefixes`.

**Why:** the catalog currently has Cisco tags on use cases whose SPL targets other vendors (see `data/CISCO-TAG-AUDIT.md`). Count the excluded use cases and expose the number: "N tagged use cases skipped: search not written for this product". **Remove rule 2 only when the open catalog's tag audit passes in CI.**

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
vendorFocus   = -40 if any of the UC's sourcetypes starts with a competing vendor prefix
                (pan:, fgt, fortigate, juniper, junos, arista, checkpoint, cp_log, nozomi, claroty, aruba, f5:, zscaler, netskope)
score = sum
GOAL_TYPES: run = Availability, Performance, Fault, Capacity, Reliability, Operations, Resilience
            threats = Security, Anomaly, Vulnerability, Fraud, Risk
            audit = Compliance, Audit, Configuration, Change, Governance, Inventory
```

**Why `vendorFocus`:** many multi-vendor use cases pass the safeguard on one Cisco sourcetype while their main search targets another vendor. UC-5.2.3, for example, has `cisco:firepower:alert` indexed, but its SPL searches `pan:threat`. The penalty keeps Cisco-specific searches first (D-016). Penalize only on sourcetypes, never on `equipmentModels`: UC-17.2.3 is tagged Palo Alto and Fortinet too, but its SPL is pure `cisco:asa`.

**Verified 2026-11-02 against 8.26.0.** Meraki + ISE + Secure Firewall, Catch threats, New to Splunk gives top 3 = **5.2.39, 17.2.3, 5.4.8**, and next 3 = 5.8.15, 5.1.39, 5.2.21. No `pan:` or `fgt` sourcetype appears.

### 6.4 Ordering
1. **Product diversity:** with 2 or more products, pick the best of each product round-robin, then fill by score.
2. **Ties:** shared sourcetype with an earlier pick first, then UC id ascending (for determinism).
3. **Prerequisites:** if a pick has a candidate prerequisite that isn't live, move the prerequisite ahead of it.
4. **Progress:** live use cases drop out; started ones keep their slot.
5. Output `top3`, `next3`, `excludedCount`, and per pick `reasons[]`. Reasons come only from fields: goal match, criticality, wave, difficulty, "feed powers N use cases", "unlocks N".

## 7. Look and feel

- Tokens and rules: `design/VISUAL-SYSTEM.md`.
  - Blue means clickable, cyan means state, there is no green, amber marks gaps.
- Screens: `design/SCREENS.md`.
- Map: `design/FABRIC.md`.
- **Visual reference:** `../design/mockup/Main.dc.html`. Match its layout, spacing and states. Don't copy its code; it targets a different runtime.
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

`design/mockup/` is exempt. It holds a hand-picked demo, and is excluded from the build.

## 10. Repo layout

```
AGENTS.md  .cursor/rules/project-focus.mdc
docs/  (this file, decisions/, design/, data/, iterations/, adr/)
design/mockup/            visual reference only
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

Public GitHub Pages: https://fenre.github.io/project-FOCUS/ (D-023). Workflow: `.github/workflows/pages.yml`. Releases: `.github/workflows/release.yml`.

CI (D-041):

| Workflow | Job (check name) | When | What | Required |
|---|---|---|---|---|
| `ci.yml` (CI) | `check` | every pull request to `main` | `npm run check` (guard, lint, typecheck, unit), `npm run build`, `npm run size` | **yes** |
| `e2e.yml` (E2E) | `e2e` | every pull request, `main` | build, size, e2e scenarios against the live catalog | no (catalog outage must not block merges) |
| `nightly.yml` (Nightly) | `live-catalog` | daily 04:00 UTC, by hand, PRs that change it | `test:contract` and e2e against the live catalog; opens or updates the issue "Nightly live-catalog check failed", closes it when green | no |
| `pages.yml` (Pages) | `build`, `deploy` | push to `main` | `npm run check` again, build, size, deploy | — |

**Branch protection for `main`** (recommended; Fredrik applies it in Settings → Branches → Add classic branch protection rule, pattern `main`):
- Require a pull request before merging: **on**, required approvals: **1**, dismiss stale approvals when new commits are pushed: **on**.
- Require status checks to pass before merging: **on**, require branches to be up to date: **on**, required check: **`check`** (GitHub Actions). Not `e2e` or `live-catalog`.
- Do not allow bypassing the above settings: **on**. All PRs are opened as `fenre`, the admin, so a bypass would skip the gate for every PR.
- Allow force pushes: **off**. Allow deletions: **off**.
- Before turning on approvals, give Simon Write access: an author can't approve their own PR. If one approval is too slow, set approvals to 0, keep `check` required, and record in a new decision that review happens in chat.
- The repo is private on a personal account: branch protection there needs GitHub Pro (or an organization on Team).

## 11. Iterations

Work happens in small, shippable iterations. Each has a file in `docs/iterations/`: scope, definition of done, and the result. See `iterations/README.md`.

**Done so far:** iterations 01–03 (2026-11-02/03). See `iterations/ITERATION-0N.md`, Result. Exact versions: `adr/0001-stack.md`.
