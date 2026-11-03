# AGENTS.md: Project FOCUS

You are working on **Project FOCUS**: a standalone, dark-mode web app that recommends the first three Splunk use cases to build, based on the Cisco products a team runs. All code is written by AI. The owners (Fredrik Lima Sudmann and Simon Ric-Hansen) review.

## Read first
1. `docs/HANDOVER.md`: what to build, the data contract, the recommender, stack and layout.
2. `docs/decisions/DECISIONS.md`: why things are the way they are.
3. The current iteration file in `docs/iterations/`.
4. For history and the reasoning behind decisions: `docs/sessions/` (session logs; local only, not in git).

## Hard rules
1. **Never commit catalog data.** Use case content is fetched at runtime from `https://fenre.github.io/splunk-monitoring-use-cases/`. No fixtures, snapshots or build-time downloads of catalog content. Tests use the live API or obviously synthetic data. `scripts/check-no-catalog-copy.mjs` must pass.
2. **Never invent content:** no made-up use cases, counts or add-on names. Show missing data as missing. Exception (D-021): best-effort outcome placeholders, always marked `ai-best-effort` in data and UI.
   Data problems you notice go to `docs/data/DATA-FIXES.md`, one line each (D-020).
3. **Never so many that it becomes a hairball** (D-022). List and map show the same ranked set (up to 12): the list as three cards plus compact rows, the map as many threads as fit the screen legibly (at most 12, 8 in Detailed).
4. **Standalone:** no Cloud Control branding, Assistant or AI Canvas. Cloud Control is a style reference only.
5. **Dark only.** All colors, radii, spacing and font sizes come from `src/styles/tokens.css`. No hex values anywhere else.
6. **`src/core/` is pure TypeScript.** No Preact, no DOM.
7. **Parse `uc-thin.json` only in the Worker.**
8. **The map never draws everything:** the ranked threads that fit, plus one bundled hop.
9. **Docs are part of the work.** Update `docs/` in the same commit as the change. New decisions are appended to `DECISIONS.md`, never rewritten.
10. **Stay in scope.** Out-of-scope ideas go to `docs/iterations/BACKLOG.md`.
11. When the spec is wrong or impossible: log it, pick the least surprising option, continue, and report it.

## Session log (every session, every tool)
Fredrik's standing rule: **everything done in a session is written to `docs/sessions/`**, so Claude Code and Cursor can read it later.
- One file per session: `docs/sessions/YYYY-MM-DD-<tool>-session-NN.md`. Keep it updated during the session, not only at the end.
- Claude cloud sessions: `python3 scripts/export-claude-session.py <session.jsonl> <out.md> --session-url <url>`.
- Other tools (Cursor, Claude Code): write a short log by hand: what was asked, what was decided, what changed (files, commits, PRs), what is open.
- **Never commit session logs.** They are private and stay local: `docs/sessions/*` is git-ignored (D-026).
