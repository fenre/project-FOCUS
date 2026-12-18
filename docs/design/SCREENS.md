# Screens (mockup state)

**Mockup:** an interactive canvas on claude.ai, titled "Project FOCUS mockup". Its source was removed from the repo when it went open source, because it held real catalog records (D-044).
**Status:** under review. Not signed off.

## Shell

- **Left:** the Project FOCUS mark and name, then nav chips: Guided start · My plan · Catalog.
- **Right:**
  - "Search use cases" pill (`/` shortcut);
  - catalog version chip (`Catalog 8.26.0`, teal dot when the API is reachable);
  - help button.

## 1. Guided start

The pattern is the Cloud Control Assistant home: a centered question, then choices.

1. Hero: "Where should you start?"
2. **Which Cisco products do you run?**
   - Domain segmented control, with a selected-count badge per domain.
   - Cross-domain search.
   - Product tiles in sub-groups. Each shows a live use case count, or "No use cases yet" in amber.
3. **What matters most right now?** Keep it running · Catch threats · Prove compliance.
4. **How far along is your Splunk practice?** New to Splunk · Some dashboards · Mature practice.
5. A sticky action bar with a summary, "Up to N matching use cases… You will see three", and the button "Show my first three".

## 2. My plan: List view

- **Left:** three numbered cards (status: Not started, In progress, Live), then "Up next" with three locked rows.
- **Right, the detail:**
  - title and meta, plus "Open in catalog" and "Mark as started" / "Mark as live";
  - **Why this first:** plain text plus reason chips;
  - **How it connects:** a mini thread (You run → It sends → Use case → You get), with "Open in map";
  - **SPL:** Search / Accelerated tabs, with a copy button;
  - **Draft search for your product** (D-043, approved 2026-12-18): when the catalog has a draft (`qv`) for the chosen product, it comes first, labelled "Draft" in amber, with the catalog's default search shown in full below it. The plan card says "First draft: written for your …, a specialist hasn't checked it yet"; "Not written yet" (dashed amber) when the catalog has drafts only for other equipment;
  - **Data you need:** every add-on, with its Splunkbase number. One made for other equipment carries an amber "For other equipment" pill (D-043); none is hidden;
  - **How to implement:** steps;
  - collapsed sections: Known false positives, Visualize it, Detailed implementation, References;
  - **Take this plan with you:** "Copy plan link" and "Copy as AI prompt".

## 3. My plan: Map view

See `FABRIC.md`. A Simple/Detailed toggle, "Show data gaps", the canvas with three threads, a side panel and a legend.

## Not yet designed

- The Catalog view: a searchable table, styled like the Cloud Control Inventory table.
- An empty state for when only zero-coverage products are picked.
- The "Start from an outcome" entry point. Depends on G-1.
- Mobile layouts beyond basic wrapping.
