# Iterations

Project FOCUS is built in small, shippable steps. Each one ends with something you can open in a browser.

## Rules
- **One iteration, one file:** `ITERATION-NN.md`, holding the goal, scope (in and out), definition of done, the Cursor prompt, and, once finished, the **result**: what shipped, measurements, deviations and open questions.
- **Scope is fixed when it starts.** New ideas go into `BACKLOG.md`, not the current iteration.
- **Done means:** every definition-of-done item verified, docs updated, a section in `CHANGELOG.md`, and a **release on GitHub**:
  1. one commit on `main` (`Iteration NN: <goal>`),
  2. tags `iter-NN` and `v0.NN.0`,
  3. a GitHub release named after the CHANGELOG heading, with that section as notes and the iteration's screenshots (`screens/iter-NN-*.png`) attached.

### How a release ships
1. Bump `package.json` to `0.NN.0` and write the `## v0.NN.0 · Iteration NN · <goal>` section in `CHANGELOG.md`.
2. Commit on a branch `release/v0.NN.0`, open a pull request, and merge it to `main` once the `check` job is green (D-042). (Claude sessions can't push to `main` or create tags and releases directly; the PR path works.)
3. `.github/workflows/release.yml` sees the new version on `main`, creates the tags `v0.NN.0` and `iter-NN`, and publishes the release from `scripts/release-notes.mjs`.
4. Locally: `git fetch && git reset origin/main` to line your folder up with GitHub (no files change).
- **Fredrik reviews in chat** before the next iteration starts (single developer, no PR approvals; D-042).

## Log

| # | Goal | Status |
|---|---|---|
| 01 | Live data → guided start → your first three → detail, end to end | ✅ Done 2026-11-02 |
| 02 | The fabric: map of your three threads, Simple and Detailed, one bundled hop, side panel | ✅ Done 2026-11-02 |
| 03 | One ranked set for List and Map (up to 12), selection shared between views | ✅ Done 2026-11-03 |
| 04 | Explore without overload: chooser, facets, breadcrumb, hover, keys (from the graph UX research) | ✅ Done 2026-11-03 |
| 05 | The advisor: customer-language start, phased plan in plain language, foundations first, See why, print | ✅ Done 2026-11-03 |
| 06 | Why it's worth it: business and operational value per step (placeholders until UCL fills them), folded phases, Map split | ✅ Done 2026-11-03 |
| 07 | A plan he can take with him: plan link, copy link, done per step, next-step box | ✅ Done 2026-11-03 |
| 08 | Quality bar: e2e scenarios, axe, budgets in the page, E2E in CI (caching and snapshots out, D-037) | ✅ Done 2026-11-03 |
| 09 | Catalog 9.0.0 catch-up: every Cisco tag mapped, catalog tags trusted (safeguard removed, D-043) | In review 2026-12-18 |

Plan and reasoning: `PLAN-05-08.md`.
