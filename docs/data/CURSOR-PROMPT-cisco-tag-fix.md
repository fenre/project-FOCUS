# Cursor prompt: fix Cisco tags and add Cisco SPL variants (open catalog)

Run in the **open** repo `splunk-monitoring-use-cases`, **before** `CURSOR-PROMPT-outcomes.md` (D-014: tags first, so no outcomes are written for use cases that aren't Cisco). Put `cisco-tag-audit.csv` in `reports/` first; it is kept outside this repo (no-copy rule), with the prompt's original in Fredrik's `cisco-tag-audit/` folder. It's the working list: one row per Cisco-tagged use case, with `category` and `action`.

---

Fix Cisco product tagging in the catalog, and add Cisco versions of multi-vendor use cases. The work list is `reports/cisco-tag-audit.csv`, produced from catalog 8.26.0 by comparing each use case's SPL sourcetypes with its `cisco_*` model tags.

Categories in the CSV:

- **A, E1:** OK. Leave alone.
- **B (38), E2 (1):** multi-vendor use cases whose SPL covers only the other vendor (mostly Palo Alto `pan:*` or Fortinet `fgt_*`).
- **C (86):** the SPL is unrelated to Cisco. Mostly caused by loose keyword tagging. 66 are `cisco_aci`, including 40 personal music-practice use cases (25.45.x) and 12 Power BI / Microsoft Fabric ones (24.2.x).
- **G (5):** Cisco SPL, but the wrong Cisco model.
- **E4 (71):** CIM data model / macro based (vendor-neutral).
- **D, E3, E5:** need a human check.
- **F (143):** `equipment: cisco` with no model tag.

## Tasks, in order. Stop after each and report.

1. **Find the root cause of category C.**
   - Locate the enrichment or generator step that sets `equipment` and `equipmentModels` (search `scripts/`, `src/splunk_uc/`, the EQUIPMENT registry in `build.py`).
   - Find why "fabric", "tenant" and similar words produce `cisco_aci`, and why `cisco_ucm`, `cisco_webex` and `cisco_cyber_vision` get attached to telco, CERT-FR, Five9 and ADS-B use cases. Check the same rule for non-Cisco vendors too (for example UC-25.13.31 "Obsidian Sync" is tagged `hashicorp` and `mqtt`).
   - Fix the rule so it requires sourcetype or Splunkbase-app evidence, not words in the prose.
   - Show me the rule and the fix **before** changing sidecars.
2. **Remove the wrong tags (C).** Edit the source sidecars (the source of truth), not generated output.
   - Remove `cisco` from `equipment`, and the `cisco_*` entry from `equipmentModels`, where nothing in the SPL or apps relates to Cisco.
   - List any case where you think a Cisco version would be genuinely useful instead of a removal. Don't write it yet.
3. **Correct category G.**
   - Fix the model tags. Propose new model tags where needed: `cisco_unity`, `cisco_imp`, `cisco_hyperflex`, `cisco_ndo`. Follow the existing registry conventions.
4. **Schema for vendor variants (needed for B).** The structure is decided (FOCUS D-038): variants inside the same use case.
   - Propose an additive, optional field on the use case schema: `splVariants[]`, each item `{ model, sourcetypes[], splunkbaseAppId, q, qs?, notes? }`.
   - The existing `q` stays as the default.
   - Bump the schema minor version. Update `api/v1` output and docs, so `uc-thin.json` exposes which models have a variant: `variantModels[]`.
   - **Do not create new use case IDs.** Permanent IDs (ADR-0016) must hold.
   - Show me the schema diff and wait for my OK on the details before step 5. The structure itself is not up for discussion.
5. **Write the Cisco variants for category B and E2.**
   - Secure Firewall first: 5.2.2, 5.2.8, 5.2.9, 5.2.10, 5.2.13–5.2.18, 10.1.1, 10.16.6. Use the sourcetypes produced by Cisco Security Cloud / the Cisco Secure Firewall add-on (`cisco:ftd:*`, `cisco:asa`, `cisco:firepower:*`). Check the add-on documentation for exact sourcetype and field names. Don't guess field names.
   - Then the rest of B.
   - Mark each new variant `status: draft` and `requires_sme_review: true`.
6. **Category E4.** For each Cisco add-on involved, state which CIM data models it populates, with a doc reference. Record this once per add-on, in the equipment or app registry, not per use case.
7. **Category F (143):** add model tags where the SPL or app gives evidence; list the rest for me.
8. **Add a CI audit** (a new `splunk_uc` dispatcher verb, following repo conventions).
   - It fails when a use case tagged `cisco_<model>` has neither a sourcetype nor a data model that model can produce, in `q` or in its matching `splVariants` entry.
   - Base the expected-sourcetype map on the one in this prompt's CSV method, extended as you learn.
9. Rebuild, run all audits, bump the catalog minor version, and write release notes in the existing style.

Report: counts per category before and after, the root-cause fix, the schema diff, the list of variants written, and anything left for human review (D, E3, E5).

_The same prompt, with house rules, is in Todoist task "06" under Project FOCUS → "UCL · i rekkefølge"._
