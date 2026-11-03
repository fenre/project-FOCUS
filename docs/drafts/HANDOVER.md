> **Superseded by `docs/HANDOVER.md` (v1) and `docs/iterations/`. History only.** Draft, 2026-11-02. Kept so nothing is lost (D-012).
> Superseded: everything about porting to Cisco Cloud Control, the Cloud Control shell, AI Canvas and Assistant (see D-004), and the hand-approximated colors (see D-011).
> Still valid: the no-copy rule, the data contract and field map, the performance approach, the recommender scoring, and the Cisco taxonomy.
> The final handover is written after UI sign-off.

# Project FOCUS: Handover Specification

**Audience:** the AI coding agent (Claude Opus 5.5 in Cursor) building Project FOCUS, and Fredrik as product owner.
**Status:** v1.0 handover from design and research, 2 November 2026.
**Rule zero:** this document is the source of truth. If you change a decision, update this file (or add an ADR, section 14) in the same commit.

---

## 0. TL;DR

Project FOCUS is a dark-mode web app that looks and behaves like a native **Cisco Cloud Control** app. A user tells it which Cisco products they run, what matters most (uptime, threats or compliance) and how mature their Splunk practice is. It answers with **exactly three** Splunk use cases to build first, in order, with the data, SPL and implementation steps for each.

All content is fetched **at runtime** from the open FOCUS catalog's public JSON API at `https://fenre.github.io/splunk-monitoring-use-cases/api/v1/`. There is no fork, no premium content and no copy of catalog data in this repo.

It ships first as a **standalone static web app**. It is built so that the move into Cloud Control (Studio app or onboarded product) is a shell swap plus three adapter implementations, not a rewrite.

It must feel **instant**, like the Omarchy manual (a 37signals Writebook site): no spinners after first load, sub-100 ms interactions and keyboard-driven navigation.

---

## 1. Context and naming

| Thing | Name | Visibility | Notes |
|---|---|---|---|
| Open catalog (data + its current UI) | **FOCUS** (Free and Open Catalog of Use Cases for Splunk) | Public, MIT | Repo `fenre/splunk-monitoring-use-cases`. Keeps its own interface. |
| This app | **Project FOCUS** (internal codename) | Private repo, Cisco property | Never customer-facing under this name. Cisco branding names the product at launch. |

- Do **not** expand the FOCUS acronym anywhere in Project FOCUS UI. It means "Free and Open…", which contradicts a closed product.
- UI label: "Project FOCUS" in the pinned-app chip and app header.
- Owner: Fredrik Lima Sudmann (Splunk/Cisco). Several internal Cisco engineering teams are already in the loop.

---

## 2. Product requirements

### 2.1 Must have (v1)

1. **Guided start.** Three inputs on one screen:
   - Cisco products: multi-select, full portfolio, grouped by Cloud Control domain (section 6).
   - Goal: single select (Keep it running, Catch threats, Prove compliance).
   - Splunk maturity: single select (New to Splunk, Some dashboards, Mature practice).
2. **Never push too many use cases.**
   - Show **3** recommended use cases, in order.
   - Show the next **3** as locked. They unlock when step 1 is marked live.
   - Nothing else on the results screen. No "show all" button on this flow.
3. **Product filtering.** Selecting a Cisco product filters candidates to use cases tagged for that product (section 5.4).
4. **Use case detail, in-app:**
   - why it is first, value, criticality and wave;
   - required data (sourcetypes and fields) and Splunkbase apps;
   - SPL (raw and accelerated `tstats` variant);
   - implementation steps, known false positives and visualization guidance;
   - a link to the canonical page in the open catalog.
5. **Plan state.** Mark a use case "Started", then "Live". Live unlocks the next one. State persists locally (section 9.4).
6. **Shareable plan URL.** All guided-start inputs are encoded in the URL so an SE can send a customer a link that reproduces the same three. Example: `/start?p=meraki,ise&g=threats&m=new`.
7. **Cloud Control look and feel**, dark mode only (section 7).
8. **Instant feel** (section 8).
9. **Zero catalog data in the repo** (section 4).

### 2.2 Should have (v1.1)

- **Catalog view.** Power-user table of all use cases for the selected products, styled like the Cloud Control Inventory table: filters, search, virtualized rows.
- **Coverage view.** Per selected product: how many use cases exist, how many are in your plan and how many are live.
- **"Ask about this plan"** box: copies a prepared prompt for the open catalog's MCP server or an AI assistant. In Cloud Control this becomes "Continue in AI Canvas" (section 10.5).

### 2.3 Won't have (v1)

- Accounts, login or multi-user state.
- A backend of any kind. The app is static files only.
- Editing or contributing use cases. Gaps link to the open repo's issue tracker instead (section 6.3).
- Light mode.

---

## 3. Architecture overview

```
                       ┌──────────────────────────────────────────────┐
  Open catalog (public)│ https://fenre.github.io/splunk-monitoring-   │
  GitHub Pages, CORS * │ use-cases/api/v1/…  +  /uc/UC-x.y.z/index.json│
                       └──────────────────────┬───────────────────────┘
                                              │ HTTPS fetch at runtime (never at build)
┌─────────────────────────────────────────────▼────────────────────────────────────┐
│ Project FOCUS (static SPA)                                                        │
│                                                                                    │
│  shell/        Cloud Control–style top bar. REMOVED when embedded in Cloud Control.│
│  features/     guided-start, results, plan, catalog, coverage (UI)                 │
│  core/         PURE TypeScript. No DOM, no framework imports.                      │
│    catalog/    API client, contract types, version checks                          │
│    recommend/  scoring + ordering engine (deterministic)                           │
│    taxonomy/   Cisco product → catalog tag mapping (config, not content)           │
│  adapters/     InventorySource, PlanStore, AssistantBridge, HostShell              │
│  worker/       Web Worker: fetch + parse + index uc-thin.json                      │
│  sw.ts         Service Worker: stale-while-revalidate cache of API responses       │
│  tokens/       design tokens (CSS custom properties) – one file to swap for Magnetic│
└──────────────────────────────────────────────────────────────────────────────────┘
```

**Porting principle:** anything in `core/` must run unchanged inside Cloud Control. Anything Cloud Control will provide (shell, identity, inventory, assistant, storage) sits behind an interface in `adapters/`.

### 3.1 Tech stack (decided)

| Concern | Choice | Why |
|---|---|---|
| Language | TypeScript, `strict: true` | Contract safety against a live API |
| Build | Vite | Fast, static output, simple |
| UI | **Preact + @preact/signals** | About 4 KB. React-compatible via `preact/compat`, so a port to a React host (likely for Cisco) is mechanical. Signals give fine-grained updates for instant filtering. |
| Styling | Plain CSS with custom properties + CSS modules | No UI kit. Tokens map 1:1 to Magnetic later. |
| Routing | Tiny History API router (own code, under 100 lines) + View Transitions API | Writebook-style instant navigation |
| Markdown | `marked` (lazy-loaded only in the detail pane) | Detail fields contain markdown |
| Tests | Vitest (unit), Playwright (e2e + perf budgets), contract tests against the live API | |
| Lint/format | ESLint + Prettier | |

Do not add React, a component library, Tailwind, a state library, or a router library without an ADR.

### 3.2 Hosting

- Output is static (`dist/`). Any static host works.
- **Not a personal GitHub Pages site.** Pages from a private repo still publishes a public site unless the org is on GitHub Enterprise Cloud with private Pages. Host on Cisco-internal infrastructure, or an access-controlled host, until launch. Owner decides. Leave `deploy/` with a README stub.
- Must work under a sub-path (for example `/focus/`). Use Vite `base` and never hardcode `/`.

---

## 4. The no-copy rule (hard constraint)

1. **No catalog content in the repo.** No JSON, markdown or SPL from the open catalog may be committed: not fixtures, not snapshots, not "temporary".
2. **No build-time download.** The build must not fetch catalog data. All catalog data arrives at runtime in the user's browser.
3. **Tests use the live API** (contract tests) or **synthetic fixtures** that you write by hand and that are clearly fake (`title: "Synthetic UC A"`). Never record real responses.
4. **Browser caching is allowed** (Service Worker and IndexedDB). It's the user's cache, not a copy in the product.
5. **Allowed in the repo:** the product taxonomy (`core/taxonomy/cisco-products.ts`). It maps Cisco product names to catalog tag IDs. That's configuration, not content.
6. **CI guard.** Add a script `scripts/check-no-catalog-copy.mjs` that fails the build if any committed file:
   - contains the keys `"useCases"` or `"spl"`, or the abbreviated detail keys `"kfp"` or `"md"` alongside `"q"`;
   - contains the string `fenre.github.io` outside `core/catalog/config.ts`, docs and tests;
   - is a `.json` file over 50 KB outside `package-lock.json`.
7. Base URL lives in one place: `core/catalog/config.ts`, overridable via `VITE_CATALOG_BASE`.

---

## 5. Data contract (verified against the live API, 2 November 2026)

Base: `https://fenre.github.io/splunk-monitoring-use-cases`
API root: `${BASE}/api/v1/`

### 5.1 Transport facts (verified)

| Property | Value |
|---|---|
| CORS | `access-control-allow-origin: *` on all endpoints |
| Caching | `cache-control: max-age=600`, `ETag` and `Last-Modified` present |
| Compression | gzip supported: `uc-thin.json` is about 14.9 MB raw and **about 1.0 MB gzipped** |
| Catalog version at handover | `8.26.0` (`apiVersion: v1`) |
| Use case count at handover | 16,689 (**never hardcode counts**; read them from the manifest) |

### 5.2 Endpoints Project FOCUS uses

| Endpoint | Size | Used for | When |
|---|---|---|---|
| `/api/v1/manifest.json` | about 2 KB | Version check, endpoint discovery, counts, `status`, `deprecations`, `successor` | On every app start (cheap) |
| `/api/v1/recommender/uc-thin.json` | about 1 MB gz | **Main index.** All use cases with the fields needed to filter and rank. | Once per catalog version, in the Worker |
| `/api/v1/equipment/index.json` | small | Equipment and model registry (labels, use case counts) | Once per version |
| `/api/v1/equipment/cisco.json` | medium | Cisco models with `useCaseIds`, apps, regulations | Once per version |
| `/api/v1/recommender/splunkbase-index.json` | about 450 KB | Splunkbase app metadata by numeric ID (name, description, cloud vetting) | Lazy, on first detail view |
| `/uc/UC-{id}/index.json` | about 10 KB each | **Full detail** for one use case | Prefetched on hover or focus, fetched on open |
| `/uc/UC-{id}/` | HTML | Canonical "Open in catalog" link | Link only |
| `/api/v1/openapi.yaml` | | Reference contract. **Read it before coding the client.** | Dev time |
| `/schemas/uc.schema.json` | | Schema for use case records. Note: detail records declare `$schema: /schemas/v2/uc.schema.json`, which returns 404; use `/schemas/uc.schema.json` (section 17). | Dev time |

Discover endpoint paths from `manifest.endpoints` where available. Don't build paths by hand except for `/uc/UC-{id}/…`, which is documented by the per-use-case records' own `json`, `html` and `markdown` fields.

### 5.3 `uc-thin.json` shape (verified)

```jsonc
{
  "apiVersion": "v1",
  "catalogueVersion": "8.26.0",
  "generatedAt": "2026-10-29T09:32:25Z",
  "useCaseCount": 16689,
  "description": "…",
  "useCases": [
    {
      "id": "1.1.1",                       // short id; full id is "UC-1.1.1"
      "title": "Sustained Linux CPU Utilization Above 90 Percent",
      "value": "Sustained processor saturation can …",   // real prose: use it for "why"
      "criticality": "high",               // critical | high | medium | low
      "difficulty": "intermediate",        // beginner | intermediate | advanced | expert
      "wave": "crawl",                     // crawl | walk | run | "" (2 records empty: handle it)
      "monitoringType": ["Capacity", "Performance"],
      "splunkPillar": "both",              // observability | security | both
      "equipment": ["linux"],              // vendor-level tags, e.g. "cisco"
      "equipmentModels": [],               // model-level tags, e.g. "cisco_meraki"
      "prerequisiteUseCases": [],          // short ids that should be done first
      "app": ["IT Essentials Work", "Splunk_TA_nix"],
      "sb": [{ "id": 833, "name": "Splunk Add-on for Unix and Linux", "role": "data-source", "minVersion": "10.2.0" }],
      "cimModels": [],
      "mitreAttack": ["…"],
      // present on only 54 records:
      "products": ["splunk-soar", "splunk-platform"],
      "productArtifacts": [{ "body": "…", "docsUrl": "…" }]
    }
  ]
}
```

### 5.4 Cisco tagging reality (verified, important)

- 1,146 use cases carry `equipment: ["cisco"]`. Of these, 1,003 also carry a `cisco_*` model tag. 143 are Cisco-tagged but have no model.
- The catalog has **17 Cisco model tags** today:

| Model tag | Label | Use cases |
|---|---|---|
| `cisco_ios` | Cisco IOS / Catalyst / ISR / ASR | 228 |
| `cisco_meraki` | Cisco Meraki | 131 |
| `cisco_aci` | Cisco ACI | 121 |
| `cisco_ise` | Cisco ISE | 107 |
| `cisco_catalyst_center` | Cisco Catalyst Center | 105 |
| `cisco_asa` | Cisco ASA | 76 |
| `cisco_thousandeyes` | Cisco ThousandEyes | 69 |
| `cisco_firepower` | Cisco Firepower / Secure Firewall | 62 |
| `cisco_cyber_vision` | Cisco Cyber Vision | 52 |
| `cisco_nexus` | Cisco Nexus / NDFC / MDS | 52 |
| `cisco_sdwan` | Cisco SD-WAN / vManage | 41 |
| `cisco_ucm` | Cisco UCM / Unified Communications | 36 |
| `cisco_ucs` | Cisco UCS | 33 |
| `cisco_webex` | Cisco Webex | 32 |
| `cisco_wlc` | Cisco WLC / Catalyst 9800 | 19 |
| `cisco_spaces` | Cisco Spaces | 12 |
| `cisco_intersight` | Cisco Intersight | 9 |

- **Gaps.** Some Cisco products have content but no model tag:
  - Duo: 20 use cases, tagged `cisco` only (for example `9.5.7`);
  - Umbrella: 4;
  - Secure Endpoint: 4;
  - Nexus Dashboard: 8, under `cisco_nexus`;
  - Secure Workload: 4;
  - AI Defense: 1;
  - Webex Contact Center and Webex devices: some, under `cisco_webex`.
- Others have **no content at all yet**: Secure Access, XDR, Nexus Hyperfabric, Industrial Ethernet, Secure Network Analytics and Hypershield.
- **Resolution:** fix tags upstream in the open catalog (see `UPSTREAM-CATALOG-PROMPT.md`). Project FOCUS must:
  - match on `equipmentModels` only, never on title text;
  - show untagged or uncovered products honestly (section 6.3).

### 5.5 Detail record (`/uc/UC-{id}/index.json`): field map (verified)

Top level: `id`, `shortId`, `title`, `category {id, name, slug, url}`, `subcategory {id, name}`, `implementationOrdering {wave, enabledBy[]}`, `html`, `json`, `markdown`, `version`, `$schema`, and `fields`.

`fields` uses **abbreviated keys**. Map them once in `core/catalog/detail.ts` and never use raw keys in UI code:

| Key | Meaning | Rendered as |
|---|---|---|
| `n` | Title | Heading |
| `v` | Value statement | "Why it matters" |
| `ge` | Plain-language explanation | "In plain words" |
| `c` | Criticality | Badge |
| `f` | Difficulty | Meta |
| `wv` | Wave | Badge |
| `a` / `mtype` | Monitoring type(s) | Chips |
| `pillar` | Splunk pillar | Meta |
| `d` | Data sources (prose) | "Data you need" |
| `t` | Technology / TA (prose) | "Collect with" |
| `ta_link` | `{id, name, url}` primary Splunkbase app | Link |
| `sapp` | Supporting Splunk apps `[{desc,…}]` | List |
| `reqf` | Required fields (comma list) | Code chips |
| `schema` | CIM model notes | Small text |
| `dma` | Data model acceleration notes | Small text |
| `q` | **SPL** (raw) | Code block + copy |
| `qs` | **SPL** (`tstats` / accelerated) | Tab next to `q` |
| `m` | Implementation (short) | Markdown |
| `md` | Detailed implementation (long markdown) | Collapsible markdown |
| `kfp` | Known false positives | Markdown |
| `z` | Visualization guidance | Markdown |
| `hw` | Supported hardware/platforms | Small text |
| `sver` | Supported Splunk versions | Meta |
| `refs` | References (markdown links) | Link list |
| `mitre` | MITRE ATT&CK | Chips (security only) |
| `status` | Editorial status (`draft`, …) | Show "Draft" badge if not final |
| `reviewed` | Last review date | Meta |
| `_q*`, `_qg` | Internal quality-gate data | **Do not render** |

The abbreviations are an implementation detail of the open catalog. Validate against `/schemas/uc.schema.json` at dev time, and write the mapping defensively: missing field means hide the section.

### 5.6 Versioning and resilience

- On start, fetch `manifest.json` (no-cache):
  - if `apiVersion !== "v1"`, show a non-blocking banner "Catalog API changed" and continue with the cache;
  - if `status !== "passed"`, keep using the cached index and log it;
  - honor `deprecations[]` and `successor` (log them, and surface them in a dev overlay).
- The cache key is `catalogueVersion`. A new version triggers a background refresh of `uc-thin.json`, with a swap when it's ready, never blocking the UI.
- Offline or catalog down: run fully from IndexedDB, with a subtle "Showing catalog 8.26.0 (offline)" chip.
- Read `docs/api-versioning.md` in the open repo before coding the client.

### 5.7 The open catalog's MCP server

The open catalog ships an MCP server (see `docs/mcp-server.md` in the open repo) with tools such as `get_use_case`, `get_use_case_markdown` and compliance tools.

- **Not used by the browser app.**
- Use it during development in Cursor to explore data.
- Reference it in the "Ask about this plan" prompt (section 10.5).

---

## 6. Cisco product taxonomy

### 6.1 Domains

These mirror how Cisco groups Cloud Control: Networking, Security, Compute, Observability, Collaboration.

`core/taxonomy/cisco-products.ts` exports:

```ts
export type DomainId = 'networking' | 'security' | 'compute' | 'observability' | 'collaboration';
export interface CiscoProduct {
  id: string;                 // stable FOCUS product id, e.g. "meraki"
  label: string;              // "Meraki"
  sublabel: string;           // "MX, MS, MR, MV"
  domain: DomainId;
  group: string;              // sub-group heading, e.g. "Campus and branch"
  catalogModels: string[];    // equipmentModels tags this product maps to; [] = no coverage yet
  ccAssetTypes?: string[];    // Cloud Control Inventory asset types that imply this product (section 10.3)
  icon: string;               // icon name from the local icon set
}
```

### 6.2 Initial mapping

Today's tags are on the left. When upstream adds new tags, update `catalogModels`. That's the only change Project FOCUS needs.

| Domain | Group | Product (`id`) | `catalogModels` today | Target upstream tag |
|---|---|---|---|---|
| Networking | Campus and branch | Catalyst switches (`catalyst_sw`) | `cisco_ios` | (shared) |
| | | Catalyst wireless (`catalyst_wl`) | `cisco_wlc` | |
| | | Catalyst Center (`catalyst_center`) | `cisco_catalyst_center` | |
| | | Meraki (`meraki`) | `cisco_meraki` | |
| | | Catalyst SD-WAN (`sdwan`) | `cisco_sdwan` | |
| | | Routers: ISR, ASR, Catalyst 8000 (`routers`) | `cisco_ios` | (shared) |
| | Data center | Nexus and ACI (`nexus`) | `cisco_nexus`, `cisco_aci` | |
| | | Nexus Dashboard (`nexus_dashboard`) | `[]` | `cisco_nexus_dashboard` |
| | | Nexus Hyperfabric (`hyperfabric`) | `[]` | `cisco_hyperfabric` |
| | Industrial and IoT | Industrial Ethernet (`industrial`) | `[]` | `cisco_industrial_ethernet` |
| | | Cisco Spaces (`spaces`) | `cisco_spaces` | |
| Security | Network security | Secure Firewall, FTD + ASA (`firewall`) | `cisco_firepower`, `cisco_asa` | |
| | | Secure Workload (`secure_workload`) | `[]` | `cisco_secure_workload` |
| | | Hypershield (`hypershield`) | `[]` | `cisco_hypershield` |
| | Identity and access | Identity Services Engine (`ise`) | `cisco_ise` | |
| | | Duo (`duo`) | `[]` | `cisco_duo` |
| | | Secure Access (`secure_access`) | `[]` | `cisco_secure_access` |
| | | Umbrella (`umbrella`) | `[]` | `cisco_umbrella` |
| | Detection and response | XDR (`xdr`) | `[]` | `cisco_xdr` |
| | | Secure Endpoint (`secure_endpoint`) | `[]` | `cisco_secure_endpoint` |
| | | Secure Email (`secure_email`) | `[]` | `cisco_secure_email` |
| | | Secure Network Analytics (`sna`) | `[]` | `cisco_secure_network_analytics` |
| | | AI Defense (`ai_defense`) | `[]` | `cisco_ai_defense` |
| | OT security | Cyber Vision (`cyber_vision`) | `cisco_cyber_vision` | |
| Compute | Servers | Intersight (`intersight`) | `cisco_intersight` | |
| | | UCS (`ucs`) | `cisco_ucs` | |
| Observability | Experience and apps | ThousandEyes (`thousandeyes`) | `cisco_thousandeyes` | |
| | | AppDynamics (`appdynamics`) | `[]` | `cisco_appdynamics` |
| Collaboration | Meetings and calling | Webex (`webex`) | `cisco_webex` | |
| | | Webex Contact Center (`webex_cc`) | `[]` | `cisco_webex_contact_center` |
| | | Unified CM (`ucm`) | `cisco_ucm` | |
| | Devices | Webex devices (`webex_devices`) | `[]` | `cisco_webex_devices` |

Shared tags: Catalyst switches and Routers both map to `cisco_ios` until upstream splits them. When both are selected, deduplicate.

### 6.3 Coverage-aware product tiles

Each tile shows a live count: the number of use cases matching its `catalogModels`, computed in the Worker.

- **Count > 0:** a normal tile with the count in muted text, for example "131 use cases".
- **Count = 0:** a dimmed tile that is still selectable. It shows "No use cases yet" and a small link, "Request coverage", which opens a prefilled GitHub issue on the open repo (`https://github.com/fenre/splunk-monitoring-use-cases/issues/new?title=Coverage request: <product>&labels=coverage-request`).
- If the user selects **only** zero-coverage products, the results screen says so plainly. Don't fall back to unrelated use cases.

---

## 7. Look and feel: Cisco Cloud Control

### 7.1 References (public Cisco screenshots; view them before building)

- Actions view (shell, master–detail, cards, chips, buttons, prompt box):
  `https://www.cisco.com/content/dam/cisco-cdc/site/images/photography/solutions/artificial-intelligence/agentic-ops/ai-canvas/cloud-control.jpg`
- Assistant home ("Where should we begin?", category buttons, prompt box):
  `https://www.cisco.com/content/dam/cisco-cdc/site/images/photography/solutions/artificial-intelligence/cloud-control-ai-assistant-1600x900.jpg`
- Inventory table (filters, table, AI Insight cards with gradient border):
  `https://www.cisco.com/content/dam/cisco-cdc/site/images/photography/solutions/artificial-intelligence/inventory-750x422.jpg`
- Topology (left panel with status counts, outlined buttons):
  `https://www.cisco.com/content/dam/cisco-cdc/site/images/photography/solutions/artificial-intelligence/cloud-control-features-topology-1600x900.jpg`
- AI Canvas:
  `https://www.cisco.com/content/dam/cisco-cdc/site/images/heroes/solutions/artificial-intelligence/agentic-ops/ai-canvas-cloud_control-1600x900.jpg`
- Docs (UI structure): `https://www.cisco.com/c/en/us/td/docs/ai/cisco-cloud-control/articles/cisco-cloud-control-overview.html`

Cisco's real design system is **Magnetic**, which is not public. Everything below is an approximation from screenshots, structured so Magnetic tokens drop in by editing **one file** (`src/tokens/tokens.css`). Ask the owner for Magnetic access before v1 polish.

### 7.2 Observed Cloud Control patterns to replicate

**Global shell (top bar, 56 px):**
- left side: Cisco logo, "Cloud Control" in regular weight, a thin vertical divider, a tenant switcher ("APJ Production ⌄"), and a 9-dot app launcher;
- pinned-app **chips**: dark fill, 6 px radius, icon + label, 32 px tall, for example "Home", "Intersight", "Meraki", "Security", "📌 +2"; the active chip has a blue outline;
- right side: a wide pill **Search** field, "Assistant" with a gradient orb icon, "Canvas", a vertical divider, a bell, and a user icon.

**Page background:**
- near-black navy with a soft violet/indigo ambient glow toward the bottom (a radial gradient), never flat grey;
- panels float on it with subtle borders.

**Segmented control:** for example "Assistant | Canvas | Actions" in a slightly raised container. The active segment gets a filled background, with an optional red dot for attention.

**Tabs:** text tabs with the active tab in blue plus a 2 px blue underline, for example "Open / Resolved / Dismissed".

**Dropdown filters:** outlined (1 px light-grey border), 4 px radius, transparent fill, chevron, for example "Categories ⌄", "Assignee ⌄", "Sort ⌄".

**Master–detail:**
- the list on the left is cards (8 px radius, 1 px border); the **selected card has a 2 px blue border**;
- the detail pane on the right has a large title (about 28 px, semibold), then a meta row (status badge, time, assignee dropdown), then sections;
- the top-right of the detail has a secondary outlined button and a primary filled button, for example "Dismiss" and "Collaborate in canvas".

**Status iconography:**
- red hexagon/circle with ✕ for critical;
- amber triangle for warning;
- blue check circle for healthy.

**Product tag chips:** tiny 20 px pills with a product icon and name, for example "Intersight" or "Nexus Dashboard", plus an outlined "+2" overflow counter.

**Tables:** semibold header, thin row dividers, blue link text for primary names, and status icons inline.

**AI content:**
- cards produced by AI have a **gradient border** (orange to violet to blue) and an "AI Insights" chip;
- the assistant identity is a gradient orb.

**Prompt box:** a large outlined box with a "+" menu, the placeholder "Ask anything, / for prompts, # for knowledge", a mode selector ("Default ⌄") and a send arrow. A small disclaimer line sits below.

**Assistant home:** a centered large heading ("Where should we begin?"), a muted subtitle, and a **2-column grid of outlined category buttons** (icon + label + chevron).

**Project FOCUS's guided start must mirror this exact pattern.**

### 7.3 Design tokens (approximations; one file)

```css
/* src/tokens/tokens.css — Cloud Control approximation. Replace values with Magnetic tokens; keep names. */
:root {
  color-scheme: dark;
  /* surfaces */
  --cc-bg:               #0B0D14;
  --cc-bg-glow:          radial-gradient(120% 80% at 50% 110%, rgba(88,58,160,.35) 0%, rgba(30,24,60,.15) 45%, transparent 70%);
  --cc-surface-1:        #12151E;   /* cards, panels */
  --cc-surface-2:        #1A1F2B;   /* chips, inputs, active segment */
  --cc-surface-3:        #232938;   /* hover */
  --cc-border:           #2B3242;
  --cc-border-strong:    #8C95A8;   /* outlined dropdowns */
  /* text */
  --cc-text:             #F2F4F8;
  --cc-text-2:           #B4BCCB;
  --cc-text-3:           #8A93A5;   /* check 4.5:1 on surface-1 before using for body text */
  /* accent */
  --cc-accent:           #64AEFF;   /* links, selected borders, outlined buttons, active tab */
  --cc-accent-fill:      #5EA8F8;   /* primary button background */
  --cc-on-accent:        #0A1A2F;   /* text on primary button */
  --cc-focus:            #8EC5FF;
  /* status */
  --cc-critical:         #F2555A;
  --cc-warning:          #F5B83D;
  --cc-healthy:          #4AA3F0;
  --cc-success:          #3CC27A;
  /* AI */
  --cc-ai-gradient:      linear-gradient(90deg, #F59E42, #C26CF2 50%, #5BA8FF);
  /* wave badges */
  --focus-crawl-bg: #12301F; --focus-crawl-fg: #7CD39A;
  --focus-walk-bg:  #12284A; --focus-walk-fg:  #8EC2FF;
  --focus-run-bg:   #2A1A44; --focus-run-fg:   #C9A6F5;
  /* shape */
  --cc-radius-xs: 4px;   /* buttons, inputs, dropdowns */
  --cc-radius-sm: 6px;   /* chips */
  --cc-radius-md: 8px;   /* cards */
  --cc-radius-lg: 12px;  /* panels, prompt box */
  /* type — Inter stands in for CiscoSans (proprietary) */
  --cc-font: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --cc-font-mono: "JetBrains Mono", ui-monospace, Menlo, monospace;
  --cc-fs-xs: 12px; --cc-fs-sm: 13px; --cc-fs-md: 14px; --cc-fs-base: 16px;
  --cc-fs-lg: 20px; --cc-fs-xl: 28px; --cc-fs-hero: 44px;
  /* layout */
  --cc-topbar-h: 56px;
  --cc-chip-h: 32px;
  --cc-space: 4px;       /* 4-pt grid: use multiples */
}
```

- Self-host Inter (variable, latin subset, `font-display: swap`). Don't pull fonts from Google at runtime.
- Icons: a local SVG sprite of about 30 stroke icons (1.5 px stroke, 20 px). Use no emoji in the UI. The pin glyph in the overflow chip is an icon.
- Contrast: all text at least 4.5:1, verified with an automated check in CI (axe in Playwright).

### 7.4 Responsive behavior

- Desktop first, at 1280–1920 px.
- Below 1024 px:
  - the master–detail layout stacks, and the detail opens as a full-screen sheet;
  - top-bar pinned chips collapse into the launcher;
  - search becomes an icon.
- Below 640 px: product tiles become a single column, and the action bar stays sticky at the bottom.

---

## 8. Performance: the "instant" bar

### 8.1 What makes the Omarchy manual feel instant (apply the same principles)

The Omarchy manual is hosted at `learn.omacom.io` on 37signals' **Writebook**, a Rails app using **Hotwire Turbo Drive** and the **View Transitions API** (`meta view-transition: same-origin`).

- HTML is server-rendered and tiny.
- Navigation swaps the body without a full reload.
- Pages animate with view transitions.
- There is almost no client JS, a sidebar table of contents and keyboard-friendly controls.

Project FOCUS can't server-render (no backend, data from a third-party origin). So you get the same feel by:

1. **Shell first, data never blocks.**
   - First paint is the shell plus guided start in under 1 s with **zero** catalog data. The product picker needs only the taxonomy, which is bundled.
   - `uc-thin.json` loads in the background Worker while the user picks.
   - Tile counts fade in when ready.
2. **One fetch, then everything in memory.**
   - Parse `uc-thin.json` in a **Web Worker** (raw parse is about 15 MB of JSON and must never touch the main thread).
   - Build compact indexes there: by model tag, by monitoring type and the reverse prerequisite map.
   - All filtering and ranking happen in memory, in under 10 ms.
3. **Cache aggressively, revalidate quietly.**
   - A Service Worker caches API responses stale-while-revalidate.
   - IndexedDB stores the *parsed, slimmed* index keyed by `catalogueVersion`.
   - A repeat visit renders the results with no network at all.
4. **Prefetch like Turbo.**
   - On `pointerenter` or `focus` of any use case card (after 65 ms intent delay), prefetch `/uc/UC-{id}/index.json`.
   - On the results screen, prefetch the details of all three recommended use cases immediately.
5. **View Transitions** for screen changes: `document.startViewTransition`, about 150 ms crossfade plus a shared-element morph of the selected card into the detail title.
   - Respect `prefers-reduced-motion`.
   - Fall back to no animation where unsupported.
6. **Keyboard first:**
   - `/` focuses search;
   - `1` `2` `3` select goal or maturity in context;
   - `j`/`k` move through lists;
   - `Enter` opens and `Esc` closes;
   - `g s` goes to guided start and `g p` to plan;
   - `?` shows the shortcut sheet.
7. **Tiny JS:**
   - initial bundle 60 KB gzipped or less (Preact, signals, router, taxonomy and core);
   - `marked` and the detail renderer are lazy-loaded.
8. **No layout shift.** Reserve space for counts and badges, and use skeletons only for the detail pane on a cold miss.

### 8.2 Budgets (enforced in CI with Playwright + Lighthouse CI)

| Metric | Budget |
|---|---|
| Initial JS (gz) | 60 KB or less |
| Initial CSS (gz) | 15 KB or less |
| First Contentful Paint (cold, fast 4G) | 1.0 s or less |
| Guided start interactive (cold) | 1.2 s or less |
| uc-thin ready (cold, fast 4G) | 2.5 s or less, in the background and never blocking |
| Warm start to results visible (from IndexedDB) | 300 ms or less |
| Selection change to counts/summary update | 16 ms or less (one frame) |
| "Show my first three" to results painted | 100 ms or less |
| Card to detail open (prefetched) | 100 ms or less |
| INP (p75) | 100 ms or less |
| CLS | 0.02 or less |

---

## 9. Recommendation engine (`core/recommend/`)

It is deterministic, explainable and pure. The same inputs always give the same three, which is what makes shareable URLs work.

### 9.1 Inputs

```ts
interface RecommendInput {
  productIds: string[];                 // FOCUS product ids
  goal: 'run' | 'threats' | 'audit';
  maturity: 'new' | 'some' | 'mature';
  progress: Record<string, 'started' | 'live'>; // UC short id → state
}
```

### 9.2 Candidate set

- `models = union(product.catalogModels for selected products)`
- `candidates = uc-thin records where equipmentModels ∩ models ≠ ∅`
- Exclude records with an empty `wave`. Count them in a dev log.

### 9.3 Scoring (tunable constants live in `core/recommend/weights.ts`)

```
goalMatch       = |monitoringType ∩ GOAL_TYPES[goal]| > 0 ? 100 : 0
pillarBonus     = goal==='threats' && splunkPillar in {security,both} ? 10
                : goal==='run'     && splunkPillar in {observability,both} ? 10 : 0
criticality     = {critical:30, high:20, medium:10, low:0}
waveFit[maturity] =
   new:    {crawl:+25, walk:+5,  run:-20}
   some:   {crawl:+10, walk:+20, run:0}
   mature: {crawl:0,   walk:+15, run:+25}
difficultyFit[maturity] =
   new:    {beginner:+10, intermediate:+5, advanced:-5, expert:-15}
   some:   {beginner:+5,  intermediate:+10, advanced:0, expert:-5}
   mature: {beginner:0,   intermediate:+5, advanced:+10, expert:+5}
enablesBonus    = min(10, 2 × number of candidates that list this UC in prerequisiteUseCases)
score = goalMatch + pillarBonus + criticality + waveFit + difficultyFit + enablesBonus
```

**Goal to monitoringType mapping** (`GOAL_TYPES`, based on actual values in the data):

- `run`: Availability, Performance, Fault, Capacity, Reliability, Operations, Resilience
- `threats`: Security, Anomaly, Vulnerability, Fraud, Risk
- `audit`: Compliance, Audit, Configuration, Change, Governance, Inventory

Note: 82% of all use cases are `crawl` (Cisco subset: 728 crawl, 276 walk, 142 run). Wave alone does not discriminate. That's why criticality, goal and difficulty carry most of the weight.

### 9.4 Ordering rules (applied after scoring)

1. **Prerequisites first.** If a candidate in the top slots has `prerequisiteUseCases` that are not live and are also candidates, pull the prerequisite in ahead of it (a topological sort within the top 6). Don't pull in prerequisites outside the selected products. Mention them as "Assumes UC-x is in place" instead.
2. **Product diversity.** With 2 or more products selected, the top 3 must cover as many distinct products as possible: round-robin by best score per product, then fill.
3. **Shared data bonus.** Break ties in favor of use cases sharing a Splunkbase app (`sb[].id`) with an earlier pick, since it's the same add-on and less work.
4. **Progress.**
   - Live use cases leave the list.
   - Started ones stay in their slot, marked "In progress".
   - When slot 1 goes live, slot 4 unlocks.
5. Output `top3` and `next3`, plus for each one a **reason list** (section 9.5).

### 9.5 "Why this first", generated and never invented

Compose from real fields only:

- the goal-match chip ("Matches: Catch threats");
- the criticality chip ("Critical");
- the wave chip ("Crawl, a good first step") and difficulty;
- "Unlocks N other use cases" (from the reverse prerequisite map);
- "Same add-on as step 1" (shared `sb`);
- the body: the first sentence of the catalog `value` field, verbatim.

No LLM-generated text in v1.

### 9.6 Unit tests (synthetic fixtures only)

- the same input gives the same output (golden test with synthetic data);
- diversity with 2 products;
- prerequisite pull-forward;
- zero-coverage products give an empty result plus a reason;
- progress unlocks the next slot.

---

## 10. Adapters: the Cloud Control porting seams

Every adapter has a **Standalone** implementation now and a **CloudControl** stub with `TODO(cc):` comments describing the expected platform API. The app selects an implementation via `src/host.ts` (`HOST = 'standalone' | 'cloudcontrol'`, from build env or `?host=` in dev).

### 10.1 `HostShell`

- Standalone: renders the Cloud Control–style top bar (`shell/TopBar`) with:
  - a static "Cloud Control" wordmark (no Cisco logo asset until legal OK, so use a placeholder mark);
  - a tenant switcher showing "Standalone";
  - pinned chips "Home" and "Project FOCUS" (active);
  - search, Assistant, Canvas, bell and user, **visually present but disabled with tooltips**.
- CloudControl: renders **nothing**. The platform provides the shell. The app must lay out correctly with no top bar (`embed` mode). Test this in CI with `?host=cloudcontrol`.

### 10.2 `PlanStore`

- Standalone: `localStorage` key `focus.plan.v1`. It holds `{ inputs, progress, updatedAt }`.
- CloudControl: platform per-user or per-tenant storage (unknown API yet).
- Use the interface methods `load()`, `save()` and `subscribe()`.

### 10.3 `InventorySource`

- Standalone: `ManualInventory`, meaning the user picks products.
- CloudControl: `CCInventory` reads the Cloud Control Inventory service and maps asset types to FOCUS product ids via `ccAssetTypes`. Asset types seen in public screenshots:
  - "Meraki AP" and "Meraki MX device", which map to `meraki`;
  - "Catalyst switch", which maps to `catalyst_sw`;
  - "NX-OS switch", which maps to `nexus`;
  - "Meraki MS switch", which maps to `meraki`.
  - Extend this list when the real API is known.
- UI: the guided start shows an "Use products from your Cloud Control inventory" banner **only** when `InventorySource.canDetect()` is true. In standalone it's hidden.

### 10.4 `Identity`

- Standalone: anonymous.
- CloudControl: Cisco identity ("born deployed" apps are auto-authenticated).
- Use it only for display (initials in the user icon) and PlanStore scoping.

### 10.5 `AssistantBridge`

- Standalone: "Ask about this plan" builds a prompt and copies it to the clipboard. The prompt contains:
  - the inputs;
  - the 3 use case IDs and titles;
  - their canonical URLs;
  - instructions to use the open catalog's MCP server or URLs.
- CloudControl: "Continue in AI Canvas" opens a canvas seeded with the same context (unknown API).

### 10.6 Porting checklist (keep `docs/PORTING.md` current)

1. Build with `HOST=cloudcontrol`, so the shell is removed.
2. Swap `tokens.css` values for Magnetic tokens, or map variables to Magnetic's.
3. Replace primitives in `ui/` (Button, Chip, Card, Tabs, Segmented, Dropdown, Badge, Table, PromptBox) with Magnetic components. **Feature code imports only from `ui/`**, so this is a contained swap.
4. Implement `CCInventory`, `CCPlanStore`, `CCIdentity` and `CCAssistantBridge`.
5. If the host is React, alias `preact/compat` to React and run the test suite.
6. `core/` is unchanged.

---

## 11. Screens (v1)

All screens use the shell (section 10.1) plus a **FOCUS sub-header**:

- a target icon, "Project FOCUS", and text tabs: **Guided start · My plan · Catalog (v1.1) · Coverage (v1.1)**;
- the active tab is blue text with a blue underline;
- a right-aligned muted chip shows "Catalog 8.26.0" (from the manifest), with a tooltip showing `generatedAt`.

### 11.1 Guided start (`/start`). Mirrors the Cloud Control Assistant home.

1. **Hero.** Centered heading "Where should you start?" in 44 px bold. Subtitle in `--cc-text-2`: "Tell us what you run and what matters most. We'll pick the first three use cases worth building, in order. Nothing more."
2. **Inventory banner** (only if `canDetect()`). It has an AI-style gradient border and a "Use these products" outlined button.
3. **Step 1: "Which Cisco products do you run?"**
   - Segmented control of domains: Networking, Security, Compute, Observability, Collaboration, each with a selected-count badge.
   - A search field on the right searches across all domains. When non-empty, it replaces the domain view with matches.
   - Tiles in sub-groups, multi-select, each showing a checkbox, label, sublabel and live use case count (section 6.3).
   - A "Selected" row of removable chips below.
4. **Step 2: "What matters most right now?"** Three outlined option buttons in the Cloud Control category-button style (icon + label + description):
   - Keep it running: "Outages, performance, capacity"
   - Catch threats: "Attacks, misuse, risky access"
   - Prove compliance: "Changes, access, evidence"
5. **Step 3: "How far along is your Splunk practice?"**
   - New to Splunk: "Little or no data in yet"
   - Some dashboards: "Data flowing, a few searches"
   - Mature practice: "Enterprise Security or ITSI in use"
6. **Sticky action bar.**
   - A live summary, for example "3 products · Catch threats · New to Splunk".
   - A muted line, "Matched against the open FOCUS catalog".
   - The primary button "Show my first three". It's disabled until at least 1 product and a goal are chosen. The tooltip explains what's missing.
7. The URL updates on every change (`replaceState`).

### 11.2 Results (`/plan?…`). Mirrors the Cloud Control Actions master–detail.

- **Left column, about 40%:**
  - a header "Your first three", a back link "Change selection" and input chips;
  - 3 cards in a numbered order (1, 2, 3), each with a criticality icon, title, a product tag chip with "+n" overflow, a wave badge and status ("Not started" / "In progress" / "Live");
  - the selected card has a 2 px blue border;
  - below, the "Up next" header and 3 locked rows with a lock icon and "Unlocks when step 1 is live";
  - below that, a small explainer card, "Why only three?": "Starting small means each use case gets tuned and trusted before the next one lands."
- **Right column, the detail:**
  - title (28 px);
  - meta row: criticality badge, wave badge, difficulty, Splunk versions, and a "Draft" badge if `status` is draft;
  - top-right buttons: "Open in catalog" (outlined) and "Mark as started" / "Mark as live" (primary).
  - Sections in order, each collapsible, with the first three open:
    1. **Why this first.** Reason chips plus the value sentence (section 9.5).
    2. **In plain words** (`ge`).
    3. **Data you need**: `d`, `reqf` chips, `t`, `ta_link`, with Splunkbase apps enriched from `splunkbase-index.json`, plus "Cloud vetted" where true.
    4. **Search (SPL).** Tabs "Standard" (`q`) and "Accelerated" (`qs`). Monospace block with a copy button that shows "Copied" for 1.5 s.
    5. **How to implement**: `m`, then an expandable "Detailed steps" (`md`).
    6. **Known false positives** (`kfp`).
    7. **Visualize it** (`z`).
    8. **References** (`refs`).
  - At the bottom: the prompt box styled like the Cloud Control prompt box, with the placeholder "Ask about this plan…" and the AssistantBridge behavior (section 10.5).
- **Empty state:** only zero-coverage products selected. Show "We don't have use cases for these products yet." with "Request coverage" links and "Pick other products".

### 11.3 My plan (`/my-plan`)

- A list of every use case the user started or set live, grouped by status, with dates.
- The progress summary at the top reads, for example, "2 live · 1 in progress".
- Reset plan sits behind a confirm dialog.

### 11.4 Catalog (`/catalog`, v1.1). Mirrors the Cloud Control Inventory table.

- Filters: Product, Goal, Criticality, Wave and Difficulty dropdowns, plus search.
- The result count shows, for example, "131 results".
- A virtualized table with columns Criticality icon, ID, Title (blue link), Product chips, Wave, Difficulty and Monitoring type.
- A row opens the same detail pane as a side sheet.

### 11.5 Coverage (`/coverage`, v1.1)

- For each selected product: total use cases, number in plan, number live, and a crawl/walk/run split as a small stacked bar.

---

## 12. Accessibility

- WCAG 2.2 AA.
- All interactive elements are real `<button>`, `<a href>` or `<input>` with labels.
- Product tiles use `aria-pressed`. The domain switcher is a `role="tablist"`.
- Visible focus ring uses `--cc-focus` (2 px).
- Shortcuts never trap focus, and the `?` sheet lists them.
- `prefers-reduced-motion` disables view transitions.
- Screen-reader announcement when results update: "Showing your first three use cases."
- Axe runs in Playwright CI on every screen with zero violations.

---

## 13. Repo layout

```
project-focus/
  AGENTS.md                 ← short pointer: "Read HANDOVER.md first" + rules from section 15
  HANDOVER.md               ← this file
  docs/
    PORTING.md              ← living checklist (section 10.6)
    DATA-CONTRACT.md        ← sections 5.2–5.5 kept in sync with the live API
    DESIGN-TOKENS.md        ← token table + screenshots of each primitive
    PERFORMANCE.md          ← budgets + latest measurements
    adr/                    ← 0001-stack.md, 0002-no-copy.md, 0003-recommender.md …
    CHANGELOG.md
  src/
    main.tsx  host.ts  router.ts
    tokens/tokens.css  fonts/
    ui/                     ← primitives only (Button, Chip, Card, Tabs, Segmented, Dropdown, Badge, Table, PromptBox, Icon)
    shell/                  ← TopBar, AppHeader (standalone only)
    features/
      guided-start/  results/  my-plan/  catalog/  coverage/
    core/
      catalog/  (config.ts, client.ts, types.ts, detail.ts, version.ts)
      recommend/ (engine.ts, weights.ts, reasons.ts)
      taxonomy/  (cisco-products.ts, domains.ts)
    adapters/   (host-shell, plan-store, inventory, identity, assistant) each with standalone.ts + cloudcontrol.ts
    worker/catalog.worker.ts
    sw.ts
  tests/
    unit/  e2e/  contract/   ← contract tests hit the live API, run nightly and on demand
  scripts/check-no-catalog-copy.mjs
  .cursor/rules/project-focus.mdc
```

---

## 14. Decisions log (seed these as ADRs)

1. **Standalone static app first, Cloud Control later.** Studio, App Builder and Marketplace aren't generally available yet (WWT: not in the July GA, on the 2026 roadmap). No public SDK or docs for app contracts exist.
2. **No copy of catalog data.** Runtime fetch only (section 4).
3. **Preact + signals** over React: size and speed now, with React compatibility for the port.
4. **Match products by `equipmentModels` only.** Fix tagging upstream, not with heuristics here.
5. **Deterministic recommender.** It's explainable and shareable. No LLM in the ranking path.
6. **Dark only**, Cloud Control approximation tokens, with Magnetic later via a token swap.
7. **Three visible, three locked, nothing else** on the guided flow.

---

## 15. Working rules for the coding agent

1. Read this whole file before writing code. Then read the open catalog's `api/v1/openapi.yaml`, `docs/api-versioning.md` and `schemas/uc.schema.json`.
2. Work in the phases of section 16. Finish each phase's Definition of Done before starting the next, and keep a running checklist in `docs/CHANGELOG.md`.
3. **Documentation is part of the work.** Every commit that changes architecture, data access, tokens, adapters or screens updates the matching doc (`HANDOVER.md`, `docs/*.md` or a new ADR) in the same commit. A port to Cloud Control must be possible from the docs alone.
4. Never commit catalog data. Run `scripts/check-no-catalog-copy.mjs` before every commit (pre-commit hook).
5. `core/` never imports from `ui/`, `features/`, `shell/`, `adapters/`, Preact or the DOM. Enforce this with an ESLint boundary rule.
6. Feature code imports UI only from `ui/`. No raw styled elements in features beyond layout.
7. All colors, radii, spacing and font sizes come from tokens. No hex values outside `tokens.css`. Lint for it.
8. Keep the bundle within budget. If a dependency pushes it over, write an ADR or drop it.
9. When something in this spec is impossible or wrong, stop and write a short note in `docs/OPEN-QUESTIONS.md`, then choose the least surprising option and continue.
10. Don't invent use case content, counts or app names in the UI. Everything shown comes from the API or the taxonomy.

---

## 16. Delivery phases and Definition of Done

**Phase 0: Upstream tagging** (in the open catalog repo, separate prompt: `UPSTREAM-CATALOG-PROMPT.md`).

**Phase 1: Skeleton**
- Vite, TypeScript, Preact, ESLint boundaries, Prettier, Vitest, Playwright, the no-copy guard and the pre-commit hook.
- `tokens.css`, self-hosted Inter and the icon sprite.
- `ui/` primitives with a `/dev/primitives` gallery route showing each primitive in every state.
- Shell (standalone) and the FOCUS sub-header.
- *Done when:* the gallery matches section 7.2 patterns side by side with the reference screenshots, the no-copy guard runs in CI, and the bundle is under 40 KB gz.

**Phase 2: Data layer**
- `core/catalog/` client, types and version checks.
- The Worker builds indexes. The Service Worker and IndexedDB cache by `catalogueVersion`.
- Contract tests hit the live API and assert every field this spec relies on (sections 5.3 and 5.5).
- *Done when:* a cold load fetches the manifest plus uc-thin once, a warm load makes zero catalog requests, the contract tests pass, and the main thread never parses uc-thin.

**Phase 3: Guided start**
- Taxonomy, tiles with live counts, domain segmented control, cross-domain search, goal and maturity, sticky bar, URL state and keyboard shortcuts.
- *Done when:* selection-change updates fit in one frame, zero-coverage tiles behave per section 6.3, and axe is clean.

**Phase 4: Recommender + Results**
- Engine with unit tests (section 9.6), master–detail, detail rendering of all fields (section 5.5), prefetch, view transitions and copy SPL.
- *Done when:* the budgets in section 8.2 are met for results and detail, the same URL gives the same three, and reasons come only from data.

**Phase 5: Plan state**
- PlanStore (standalone), Started/Live, unlocking, My plan screen and reset.
- *Done when:* the unlock flow is covered end to end.

**Phase 6: Hardening**
- Lighthouse CI budgets, reduced motion, offline mode, error states (catalog down, API version change), the responsive breakpoints in section 7.4.
- *Done when:* all budgets pass in CI and offline works after one visit.

**Phase 7: Porting readiness**
- The `HOST=cloudcontrol` build renders without a shell. CloudControl adapter stubs carry precise `TODO(cc)` notes. `docs/PORTING.md` is complete.
- *Done when:* someone who has never seen the code can follow `PORTING.md`.

**v1.1:** Catalog table, Coverage view, AssistantBridge prompt builder.

---

## 17. Known upstream data issues (report, don't work around)

1. Cisco products without model tags, and the coverage gaps (section 5.4).
2. `equipment/cisco.json` reports `complianceUseCaseCount: 1146`, equal to the total. This is probably wrong.
3. Two records have an empty `wave` (`1.1.2`, `1.1.21`).
4. Catalyst switches and routers share `cisco_ios`.
5. The manifest count (16,689) differs from the site's meta description (16,644). Always read counts from the manifest.
6. Detail records declare `$schema: /schemas/v2/uc.schema.json`, which returns 404. The published schema is `/schemas/uc.schema.json`.

---

## 18. Open questions for the owner

1. Magnetic design system access: who to ask, and can tokens or components be used in a pre-launch internal app?
2. Internal hosting target for the standalone app (section 3.2).
3. Can the Cisco logo and "Cloud Control" wordmark be used in the standalone shell before platform onboarding?
4. Cloud Control platform contact for Studio early access and the product-onboarding contract.
5. Should "Request coverage" issues go to the public repo, or to an internal tracker?
