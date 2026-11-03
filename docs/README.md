# Project FOCUS: documentation

Project FOCUS is a standalone, dark-mode web app that recommends the **first three** Splunk use cases a team should build, based on the Cisco products they run. All use case content comes from the open FOCUS catalog at runtime. This repo holds no copy of it.

**Owners:** Fredrik Lima Sudmann and Simon Ric-Hansen (joint).
**Status:** building. Iteration 01 is done (`iterations/ITERATION-01.md`); iteration 02 is next.

**Start here:** [HANDOVER.md](HANDOVER.md) (what to build), then [iterations/](iterations/) (what's being built now).

## Where things are

| Doc | What it holds |
|---|---|
| [HANDOVER.md](HANDOVER.md) | The build spec: rules, data contract, taxonomy, recommender, stack, layout. |
| [iterations/](iterations/) | One file per iteration (scope, done criteria, Cursor prompt, result) and the backlog. |
| [decisions/DECISIONS.md](decisions/DECISIONS.md) | Every product and design decision, dated, with the reason and its status. **Start here.** |
| [design/FABRIC.md](design/FABRIC.md) | The relationship map (the "focused fabric"): what it shows, what it never shows, and how it expands. |
| [design/SCREENS.md](design/SCREENS.md) | The screens as they stand in the mockup: guided start, plan list, plan map. |
| [design/VISUAL-SYSTEM.md](design/VISUAL-SYSTEM.md) | Colors, type and shape rules, and where they come from. |
| [data/CATALOG-DATA-GAPS.md](data/CATALOG-DATA-GAPS.md) | What the open catalog can and can't feed today, measured, with each gap tagged **open catalog** or **premium**. |
| [data/AUTHORING-OUTCOMES.md](data/AUTHORING-OUTCOMES.md) | How outcomes and KPIs are drafted by AI and reviewed by people before going upstream, including pilot results. |
| [data/CISCO-TAG-AUDIT.md](data/CISCO-TAG-AUDIT.md) | Audit of all 1,146 Cisco-tagged use cases: which tags are wrong, why, and how to fix them. |
| [references/COLLABORATOR-IDEAS.md](references/COLLABORATOR-IDEAS.md) | Ideas taken from the Use-Case Graph, the fabric view and VISTA, with credit, and the ideas we chose not to take. |
| [drafts/](drafts/) | Earlier drafts, superseded by HANDOVER.md. History only. |
| [../design/mockup/](../design/mockup/) | Source of the current interactive mockup. |

## Ground rules (summary; full text in DECISIONS.md)

1. **Standalone product.** It looks and feels like Cisco Cloud Control, but depends on nothing from it (D-004).
2. **The open catalog is the only content source.** It's read at runtime, never copied. Missing data is requested upstream (D-006).
3. **Premium enrichment stays separate** until there is a premium product to put it in (D-007).
4. **Never push too many use cases:** three visible, three locked (D-002).
5. **No hairball:** the map draws only the user's own threads, plus one hop when asked (D-009).
6. **Document as we go:** every decision lands here in the same change that makes it.
