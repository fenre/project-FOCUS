# AGENTS.md: Project FOCUS

You are working on **Project FOCUS**: an open-source (MIT), standalone, dark-mode web app that advises a customer, in plain language, on a phased Splunk monitoring plan for what they run (D-031, D-044). Today the product picker lists Cisco products. A seller *Explore* mode for navigating the catalog is decided but not scheduled (D-040). All code is written by AI. Owners: Fredrik Lima Sudmann and Simon Ric-Hansen. Single developer: Fredrik reviews in chat, and pull requests need no approvals (D-042).

## Read first
1. `docs/HANDOVER.md`: what to build, the data contract, the recommender, stack and layout.
2. `docs/decisions/DECISIONS.md`: why things are the way they are.
3. The current iteration file in `docs/iterations/`.
4. For history and the reasoning behind decisions: `docs/sessions/` (session logs; local only, not in git).

## Hard rules
1. **Never commit catalog data.** Use case content is fetched at runtime from `https://fenre.github.io/splunk-monitoring-use-cases/`. No fixtures, snapshots or build-time downloads of catalog content. Tests use the live API or obviously synthetic data. `scripts/check-no-catalog-copy.mjs` must pass.
2. **Never invent content:** no made-up use cases, counts or add-on names. Show missing data as missing. Exceptions: best-effort outcomes marked `ai-best-effort` (D-021), and placeholders for missing data marked `placeholder` in data and UI, from one module per kind (D-033).
   Data problems you notice go to `docs/data/DATA-FIXES.md`, one line each (D-020).
3. **Never so many that it becomes a hairball** (D-022). The plan (D-031, D-032) is the one set every view shows: at most 6 + 5 + 5 steps in three phases. The map draws as many as fit legibly (at most 12, 8 in Detailed).
   **Customer language** in the Plan view: catalog terms only inside "For your Splunk team" (`src/core/advise/plain.ts`; e2e checks it).
4. **Standalone:** no vendor's product branding, and no embedded AI assistant or canvas. "Copy as AI prompt" works with any assistant (D-044).
5. **Dark only.** All colors, radii, spacing and font sizes come from `src/styles/tokens.css`. No hex values anywhere else.
6. **`src/core/` is pure TypeScript.** No Preact, no DOM.
7. **Parse `uc-thin.json` only in the Worker.**
8. **The map never draws everything:** the ranked threads that fit, plus one bundled hop.
9. **Docs are part of the work.** Update `docs/` in the same commit as the change. New decisions are appended to `DECISIONS.md`, never rewritten.
10. **Stay in scope.** Out-of-scope ideas go to `docs/iterations/BACKLOG.md`.
11. When the spec is wrong or impossible: log it, pick the least surprising option, continue, and report it.
12. **Keep it simple and clean** (Fredrik: "UCL became a beast; let's not make this as bad"). Split files over about 400 lines by responsibility, no speculative abstractions, and note lessons in `docs/LEARNINGS.md`.

## Session log (every session, every tool)
Fredrik's standing rule: **everything done in a session is written to `docs/sessions/`**, so Claude Code and Cursor can read it later.
- One file per session: `docs/sessions/YYYY-MM-DD-<tool>-session-NN.md`. Keep it updated during the session, not only at the end.
- Claude cloud sessions: `python3 scripts/export-claude-session.py <session.jsonl> <out.md> --session-url <url>`.
- Other tools (Cursor, Claude Code): write a short log by hand: what was asked, what was decided, what changed (files, commits, PRs), what is open.
- **Never commit session logs.** They are private and stay local: `docs/sessions/*` is git-ignored (D-026).
