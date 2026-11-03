# ADR-0001: Stack for iteration 01

**Date:** 2026-11-02 · **Status:** Accepted

## Decision

| Concern | Choice | Version |
|---|---|---|
| UI | Preact + @preact/signals | 10.29.8 / 2.11.4 |
| Build | Vite + @preact/preset-vite | 7.3.7 / 2.10.6 |
| Language | TypeScript, strict | 5.9.3 |
| Markdown | marked (lazy-loaded) | 18.1.3 |
| **Sanitizing** | **DOMPurify (lazy-loaded)** | 3.4.17 |
| Fonts | @fontsource-variable/inter, @fontsource/jetbrains-mono (self-hosted) | 5.3.0 |
| Unit and contract tests | Vitest | 4.0.18 |
| End-to-end | Playwright library, driven by `tests/e2e/run.mjs` | 1.63.0 |
| Lint/format | ESLint 9 + typescript-eslint, Prettier | 9.39.5 / 8.72.1 / 3.9.10 |
| Git hooks | simple-git-hooks | 2.14.0 |

## Additions beyond HANDOVER.md

- **DOMPurify.** Catalog markdown is third-party content rendered as HTML. Without sanitizing it, any catalog contributor could inject script into Project FOCUS. It's lazy-loaded with marked, so it costs nothing at start (11 KB gz, only when a detail opens).

## Deviations

- **Vitest 4.0.18 rather than the latest 4.1.x.** npm 10.9 crashes resolving the peer set of 4.1.12 with Vite 7 (`Cannot read properties of null (reading 'edgesOut')`). 4.0.18 installs cleanly. Revisit when npm or Vitest is updated.
- **End-to-end tests use the Playwright library in a plain Node script,** not `@playwright/test`. It keeps one dependency, and the script also measures timings and network behavior. It can move to `@playwright/test` later without changing what's checked.
- **Fonts:** the Inter package includes all subsets, but each has a `unicode-range`, so a browser only downloads the Latin file in practice.
