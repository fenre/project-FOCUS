# Project FOCUS

Recommends the **first three** Splunk use cases worth building for the Cisco products you run, in order. All content comes live from the open [FOCUS catalog](https://github.com/fenre/splunk-monitoring-use-cases); this repo holds no copy of it.

Dark, standalone, styled after Cisco Cloud Control. Owners: Fredrik Lima Sudmann and Simon Ric-Hansen.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

## Check it

```bash
npm run check                          # no-copy guard, lint, types, unit tests
npm run test:contract                  # contract tests against the live catalog API
npm run build && npm run test:e2e      # end-to-end in a real browser, live data (scenarios + axe + budgets)
node tests/e2e/run.mjs --only map,a11y # some scenarios
npm run build && npm run size          # bundle budget (initial JS ≤ 60 KB gz)
```

## Read first

- [AGENTS.md](AGENTS.md): rules for anyone (human or AI) changing this repo
- [docs/HANDOVER.md](docs/HANDOVER.md): the build spec
- [docs/iterations/](docs/iterations/): what's being built, iteration by iteration
- [docs/decisions/DECISIONS.md](docs/decisions/DECISIONS.md): why things are the way they are

**Live:** https://fenre.github.io/project-FOCUS/ (public; deployed from `main` by `.github/workflows/pages.yml`).
