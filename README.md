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

## Before any of this lands on `main`

FOCUS rule 1 holds: no catalog content in the repo. Parts of this branch break it
and must be reworked before they move to `main`:

- `splunk-apps/ta/*/default/savedsearches.conf` and the ES/ITSI `.conf` files hold SPL generated from the catalog.
- `mcp/` and its tests point at the catalog host and use catalog-shaped fixtures.
- `lift/` reads and writes catalog use case files; it only runs inside the catalog repo.
- `recommender-app/` bundles tier-1 compliance SPL from the catalog as saved searches and fetches the catalog's API at runtime.

None of the code here is wired into FOCUS's build, checks or Pages. Python and
script imports still use the catalog repo's paths (`splunk_uc`, `scripts/`).
