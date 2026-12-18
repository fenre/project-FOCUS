# Project FOCUS

An open-source advisor for Splunk monitoring. Tell it what you run, what matters most and how far along you are with Splunk, and it gives you a **phased plan** in plain language: where to start, what comes next, and why each step is worth it.

The plan is built from the open [FOCUS catalog of Splunk use cases](https://github.com/fenre/splunk-monitoring-use-cases) (MIT), fetched live in your browser. This repo holds no copy of the catalog.

**Try it:** https://fenre.github.io/project-FOCUS/

## What it does

1. **Three questions:** what you run, what worries you most (problems you hear about too late, security, or audits and changes) and how much monitoring you do today.
2. **A plan in three phases:** *Get visibility*, *Get ahead* and *Go further*, at most 6 + 5 + 5 steps. Each step says what it answers, why it's worth it and what you need. The searches and technical detail sit under "For your Splunk team".
3. **A map** that shows how each step connects, from what you run to the data it sends to what you get, without drawing everything at once.
4. **Take it with you:** a link that reopens the plan, progress saved in your browser, and CSV out and back in.

**Coverage today:** the product picker lists Cisco products, because that is where the catalog's product tags have been checked against the searches. The goal is any equipment or platform the catalog covers (decision D-044 in [`docs/decisions/DECISIONS.md`](docs/decisions/DECISIONS.md)).

No account, no server and no tracking: everything runs in the browser.

## Run it

Needs Node.js 20 or later.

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

## Contributing

Read [AGENTS.md](AGENTS.md) first: its rules apply to people and AI assistants alike. The ones that matter most:

- **Never commit catalog data.** Content is fetched at runtime; `npm run guard` checks it.
- **Never invent content.** Missing data is shown as missing. Data problems go to [`docs/data/DATA-FIXES.md`](docs/data/DATA-FIXES.md), and fixes to the catalog itself go [upstream](https://github.com/fenre/splunk-monitoring-use-cases).
- **Docs change with the code.** Decisions are appended to [`docs/decisions/DECISIONS.md`](docs/decisions/DECISIONS.md), never rewritten.

More: [docs/HANDOVER.md](docs/HANDOVER.md) (the build spec) and [docs/iterations/](docs/iterations/) (what's being built).

## License

[MIT](LICENSE) © Fredrik Lima Sudmann.

Splunk, Cisco and the product names shown in the app are trademarks of their respective owners. Project FOCUS is an independent project, not affiliated with or endorsed by Splunk or Cisco.
