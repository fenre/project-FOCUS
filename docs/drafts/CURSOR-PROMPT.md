> **Superseded by `docs/HANDOVER.md` (v1) and `docs/iterations/`. History only.** Draft, 2026-11-02. Kept so nothing is lost (D-012).
> Superseded: everything about porting to Cisco Cloud Control, the Cloud Control shell, AI Canvas and Assistant (see D-004), and the hand-approximated colors (see D-011).
> Still valid: the no-copy rule, the data contract and field map, the performance approach, the recommender scoring, and the Cisco taxonomy.
> The final handover is written after UI sign-off.

# Cursor kickoff prompt: Project FOCUS

Paste everything below the line into Cursor (Agent mode, Claude Opus 5.5) in the new private repo. Put `HANDOVER.md` in the repo root first.

---

You are the lead engineer for **Project FOCUS**, an internal Cisco project. You write all the code. I'm the product owner. I review and decide, but I don't hand-write code.

## Read first, in this order

1. `HANDOVER.md` in the repo root, **in full**. It's the source of truth for scope, architecture, data contract, design, performance budgets and delivery phases. Don't skim it.
2. From the public open catalog repo `fenre/splunk-monitoring-use-cases` (or its published site), read:
   - `https://fenre.github.io/splunk-monitoring-use-cases/api/v1/openapi.yaml`
   - `https://fenre.github.io/splunk-monitoring-use-cases/api/v1/manifest.json`
   - `docs/api-versioning.md` and `docs/mcp-server.md` in that repo
   - `/schemas/uc.schema.json` (detail records point at a v2 path that returns 404)
3. Look at the five Cloud Control reference screenshots listed in HANDOVER section 7.1. Download them **to a temp folder outside the repo** for viewing. Don't commit them.

Then reply with:
- a short summary of what you'll build;
- any contradictions or gaps you found between HANDOVER.md and the live API;
- your Phase 1 plan as a checklist.

Wait for my "go" before writing code.

## What we're building, in one paragraph

A dark-mode web app that looks like a native Cisco Cloud Control app. A user picks the Cisco products they run, their goal (uptime, threats or compliance) and their Splunk maturity. It recommends **exactly three** Splunk use cases to build first, in order, with full implementation detail. Three more are locked until step 1 is live. It ships as a standalone static app now, and is architected so moving it into Cloud Control later means swapping the shell, the tokens, the UI primitives and four adapters. `core/` never changes.

## Non-negotiable constraints

1. **No copy of catalog data, ever.**
   - All use case content is fetched at runtime in the browser from `https://fenre.github.io/splunk-monitoring-use-cases/api/v1/…` and `/uc/UC-{id}/index.json`.
   - No catalog JSON, SPL or text in the repo: not as fixtures, snapshots, seed data or "temporary" files.
   - No build-time downloads.
   - Tests use the live API (contract tests) or obviously synthetic hand-written fixtures.
   - Implement the CI guard in HANDOVER section 4 in Phase 1.
2. **Cloud Control look and feel, dark only.**
   - Use the patterns in HANDOVER section 7.2 and the tokens in section 7.3. All visual values come from `src/tokens/tokens.css`. No hex values anywhere else.
   - Match the reference screenshots closely: shell, chips, segmented controls, outlined dropdowns, master–detail, selected-card blue border, gradient AI borders and the prompt box.
3. **Instant.**
   - Meet every budget in HANDOVER section 8.2.
   - uc-thin (about 15 MB raw, about 1 MB gzipped) is parsed only in a Web Worker.
   - Data never blocks first paint.
   - Service Worker + IndexedDB caching keyed by `catalogueVersion`.
   - Prefetch details on hover or focus, View Transitions, keyboard shortcuts.
   - The target feel is the Omarchy manual (37signals Writebook: Turbo Drive + View Transitions).
4. **Never push too many use cases.** Three visible, three locked, nothing else on the guided flow.
5. **Deterministic, explainable recommendations.**
   - Implement HANDOVER section 9 exactly. Weights go in `core/recommend/weights.ts`.
   - "Why this first" uses only real catalog fields. No invented text, counts or app names anywhere in the UI.
6. **Products match on `equipmentModels` only**, via the taxonomy in HANDOVER section 6. Products with no coverage are shown honestly with "No use cases yet" and "Request coverage".
7. **Porting seams.**
   - `core/` is pure TypeScript with no DOM or Preact (enforce with an ESLint boundary rule).
   - Host-provided concerns (shell, plan storage, inventory, identity, assistant) sit behind adapters with `standalone` and `cloudcontrol` implementations.
   - The `cloudcontrol` ones are stubs with precise `TODO(cc)` notes.
   - A `HOST=cloudcontrol` build must render with no shell.
8. **Stack:** TypeScript strict, Vite, Preact + @preact/signals, plain CSS with custom properties, own tiny router, Vitest, Playwright, `marked` (lazy). Adding anything else requires an ADR in `docs/adr/` and my approval.

## Documentation is part of the deliverable

This app will move into Cisco Cloud Control later, possibly by another team. **Everything you build must be documented well enough to port without reading the code.**

- Keep these current in the same commit as the change: `HANDOVER.md`, `docs/PORTING.md`, `docs/DATA-CONTRACT.md`, `docs/DESIGN-TOKENS.md`, `docs/PERFORMANCE.md`, `docs/CHANGELOG.md`, and ADRs for decisions.
- When the spec is wrong or impossible, log it in `docs/OPEN-QUESTIONS.md`, pick the least surprising option and continue. Then tell me in your summary.
- Create `AGENTS.md`, pointing to HANDOVER.md and restating HANDOVER section 15's rules. Also create `.cursor/rules/project-focus.mdc` with the same rules, so every future session follows them.

## How to work

- Follow the phases in HANDOVER section 16, in order.
- At the end of each phase, stop and give me:
  - what was built;
  - how each Definition of Done item was verified (commands run and results);
  - budget measurements;
  - doc updates made;
  - open questions.
- Wait for my "go" before the next phase.
- Small, reviewable commits with clear messages.
- Run lint, unit tests, the no-copy guard and the relevant Playwright tests before saying a phase is done.
- When you need to understand the catalog's data, use the open catalog's live API or its MCP server. Don't guess field meanings. HANDOVER section 5.5 has the abbreviated-key map. Verify it against the schema.

## Out of scope for you

Phase 0 (tagging fixes in the open catalog repo) is a separate task with its own prompt. If you notice data problems, add them to HANDOVER section 17 and keep going. Don't work around them in code.

Start now: read, then reply with the summary, the gaps you found and the Phase 1 checklist.
