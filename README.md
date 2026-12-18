# Catalog extras (incoming)

Parts moved out of [splunk-monitoring-use-cases](https://github.com/fenre/splunk-monitoring-use-cases)
so the catalog repo can stay small. They are parked here, on an orphan branch
that is never merged, until each part is rebuilt or adapted for Project FOCUS.

Snapshot of catalog commit `3293edf29333cdde681c67cea2fbec244cd1d8d7` (2026-12-18).
The full history of every file stays in the catalog repo: run
`git log --follow -- <original path>` there.

| Folder | Original path in the catalog repo | What it is |
|---|---|---|
| `mcp/` | `mcp/` | `splunk-uc-mcp`, the MCP server over the published catalog API (`api/v1/`). |
| `data-sizing/` | `tools/data-sizing/` | The Data Sizing Assessment page, plus `equipment-dsa-map.json`: the equipment slug to data-source ids the catalog published in `data/equipment-app-map.json`. |
| `splunk-apps/` | `ta/`, `scripts/build_ta.py`, `scripts/build_es.py`, `scripts/package_{ta,itsi,es}.sh` | The TA, ES and ITSI content packs the catalog release used to package as `.spl` files. |
| `lift/` | `src/splunk_uc/tools/lift/`, `tests/splunk_uc/lift/`, `.cursor/skills/smuc-lift/`, the lift-loop spec and plan in `docs/superpowers/`, `reports/lift-batch-cat-15-poc.json` | The content-quality lift loop. `_domain_packs.py` stayed in the catalog (moved to `splunk_uc/review/`, which uses it). |
| `apps-web/` | `apps/web/` | The Vite/TypeScript frontend scaffold. The non-technical view data stayed in the catalog (`data/non-technical-view.json`). |
| `recommender-app/` | `src/splunk_uc/generators/recommender_app.py`, `tools/build/spl_canonicalise.py`, `src/splunk_uc/audits/dashboard_spl.py`, `scripts/package_splunk_apps.sh`, `scripts/deploy_to_splunk.sh`, `docs/recommender-app.md`, `tests/recommender/`, `tests/e2e/` and their tests and fixtures (snapshot of catalog commit `cd0dc9bd90`) | The `splunk-uc-recommender` Splunk app: the generator embeds the app's views, JS and saved searches and writes `splunk-apps/splunk-uc-recommender/`. The catalog's `api/v1/recommender/` indexes, which the app fetched, stayed in the catalog. |
| `review-signoffs/` | `data/provenance/`, `docs/legal-review-guide.md`, `docs/peer-review-guide.md`, `docs/signed-provenance.md`, `docs/sme-review-guide.md`, `docs/splunkbase-review-guide.md` and more (removed in catalog `3cfc7e1b52`) | The peer, legal, SME and Splunkbase sign-off files, the signed compliance mapping ledger with its generator, audit, release stamping and attestation, their schemas, and the review guides. |
| `doc-citations/` | `data/auto-generated-docs.json`, `data/inline-citation-phrases.json`, `data/source-links-status.json`, `data/source-mappings.json`, `data/source-references.json`, `scripts/check_source_links.py` and more (removed in catalog `27304f7bb6`) | The APA citation footers machinery: the bibliography (`data/source-references.json` and related files), the footer and backlink generators, and the source link checker. |
| `doc-sweeps/` | `data/doc-link-status.json`, `data/doc-regulation-mentions.json`, `data/doc-vendor-mentions.json`, `scripts/audit_doc_regulations.py`, `scripts/audit_doc_urls.py`, `scripts/audit_doc_vendor_products.py` and more (removed in catalog `c3cb7a78b8`) | The doc URL, regulation-name and vendor-name sweeps and their snapshots. |
| `telemetry/` | `data/baselines/`, `data/metrics-history/`, `docs/baselines-howto.md`, `docs/evidence-signing.md`, `docs/metrics-history.md`, `docs/observability.md` and more (removed in catalog `ebe32b9758`, `8d6f462627`) | Catalogue telemetry: the metrics.json stage and per-release snapshots, build telemetry, the stewardship digest, baseline captures, the coverage ratchet, the licence inventory, evidence signing and the observability metrics generator. |
| `unused-commands/` | `data/inventory/`, `data/spl-anti-patterns-escu-waivers.json`, `data/spl-anti-patterns.json`, `data/vendor-changelog/`, `docs/alert-action-templates.md`, `docs/dashboard-templates.md` and more (removed in catalog `27faaa0e3a`, `b4d2142970`) | Thirteen commands nothing ran (dashboard and alert-action generators, RAG chunks, cost and exclusion coverage, SPL duplicates and anti-patterns, OpenAPI drift, vendor changelog, Splunkbase id audit and mapping generator, UC inventory) with their data, schemas, templates and docs. |
| `schema-governance/` | `docs/adr/`, `docs/schema-versioning.md`, `schemas/changelogs/`, `schemas/cisco-portfolio.schema.json`, `schemas/id-ledger-collisions.schema.json`, `schemas/per-regulation-phase3.2.schema.json` and more (removed in catalog `2e916adc18`) | The schema-diff and URL-freeze gates, the per-schema changelogs, four unvalidated schemas, the schema-versioning guide and ADR-0011. |
| `process-docs/` | `docs/adr/`, `docs/migration-status.md`, `docs/migration-v8.md`, `docs/rollback-playbook.md`, `docs/scripts-taxonomy.md`, `docs/uc-migration-report.md` (removed in catalog `6bf5c6e8ed`) | The rollback playbook, migration logs, UC migration report, scripts taxonomy and ADRs 0000-0015 (except 0011, under schema-governance/). |
| `uc-review/` | `config/uc-review-models.json`, `docs/superpowers/`, `docs/uc-text-review-rubric.md`, `reports/uc-review/`, `schemas/v2/`, `scripts/uc_review_runner.py` and more (removed in catalog `c97d765e26`) | The tiered LLM text review: runner, prompts, routing, calibration, report, model config, finding schema, rubric, plan, and the 1,190-file review ledger (256 of 10,221 deep reviews done when it stopped on 2026-10-29). |

## Before any of this lands on `main`

FOCUS rule 1 holds: no catalog content in the repo. Parts of this branch break it
and must be reworked before they move to `main`:

- `splunk-apps/ta/*/default/savedsearches.conf` and the ES/ITSI `.conf` files hold SPL generated from the catalog.
- `mcp/` and its tests point at the catalog host and use catalog-shaped fixtures.
- `lift/` reads and writes catalog use case files; it only runs inside the catalog repo.
- `recommender-app/` bundles tier-1 compliance SPL from the catalog as saved searches and fetches the catalog's API at runtime.
- `uc-review/reports/uc-review/` holds model reviews of catalog use case text, and the rest of the 2026-12-18 folders read or write catalog files.

None of the code here is wired into FOCUS's build, checks or Pages. Python and
script imports still use the catalog repo's paths (`splunk_uc`, `scripts/`).
