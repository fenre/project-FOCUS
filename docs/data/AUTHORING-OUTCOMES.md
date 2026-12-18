# Authoring outcomes and KPIs (gaps G-1 and G-2)

**Decisions:** D-013, updated by **D-021 (2026-11-03): outcomes ship as AI best-effort placeholders now**, marked `source: ai-best-effort`, and reviewed versions replace them later (D-044: Fredrik or contributors review; Cisco's Business Value team is no longer involved). The review rules below apply when that pass happens.
**Status:** pilot drafted 2026-11-02. Cisco-wide run: `CURSOR-PROMPT-outcomes.md` (run in UCL). FOCUS reads `oc` from the detail record and labels drafts "AI draft".

## Why this needs a process, not a script

Generating outcomes is cheap. **Review is the bottleneck.** The risk is plausible AI text being approved without being read. The open catalog already has 6,932 generated value statements that no reader can use. Repeating that, one field over, would make things worse, not better.

## Pilot (2026-11-02)

- **20 Cisco use cases:** the six from the mockup demo, plus a spread of critical, crawl-stage use cases across products.
- **The draft file** lives **outside this repo**, because it's catalog content and the no-copy rule applies (D-006). It goes into the open catalog repo as a proposal: `outcome-kpi-pilot.json`.
- **Results of drafting:**
  - **15 drafted**, with confidence: 8 high, 6 medium, 1 low.
  - **5 blocked:** wrong vendor tag (see below).
  - Of the drafted KPIs, 13 come straight from fields in the SPL and 16 need the SPL extended (`derived`).
  - **Flags raised on 14 of 20 records**, beyond outcome and KPI.

### The finding that matters more than outcomes

**5 of 20 Cisco-tagged use cases have searches for another vendor or another platform:**

| Use case | Tagged | SPL actually searches |
|---|---|---|
| UC-5.2.3 Threat Detection Events | `cisco_firepower` | `pan:threat` (Palo Alto) |
| UC-10.1.1 Threat Prevention Event Trending | `cisco_firepower` | `pan:threat` (Palo Alto) |
| UC-14.9.1 OT Asset Discovery | `cisco_cyber_vision` | `nozomi:nn_asset` (Nozomi) |
| UC-14.9.11 Controller Mode Change | `cisco_cyber_vision` | `nozomi:alert` (Nozomi) |
| UC-1.1.86 Fork Bomb Detection | `cisco_aci` | `linux:process_capacity` (Linux) |

A Cisco customer handed these would get searches that return nothing. UC-5.2.3 is in the mockup's "Up next" and will be replaced.
**This is gap G-10. The tags must be fixed before outcomes are written at scale.**

## Schema (proposal for the open catalog)

```json
"outcome": {
  "statement": "One plain sentence: what changes for the business.",
  "ownerRole": "Who cares about the result",
  "valueType": "availability | security-risk | compliance | cost | experience",
  "source": "ai-best-effort | business-value | reviewed",
  "confidence": "high | medium | low",
  "refs": ["public URL"]
},
"kpis": [
  { "name": "What a panel counts", "unit": "count | % | s | Mbps | score",
    "direction": "up | down", "splField": "field in the SPL, or null",
    "basis": "in-spl | derived" }
]
```

`basis: derived` means the SPL has to be extended to produce that KPI. That's a signal for SPL work.

## Writing rules for drafts

1. **The statement is about the business, not the tool.** "Callers wait less and fewer hang up", not "Monitor queue SLA via webex:calling_queue".
2. **One sentence.** No product names unless the product *is* the outcome.
3. **KPIs come from the SPL where possible.** If the SPL doesn't produce the field, mark it `derived`. Don't pretend.
4. **If the SPL doesn't match the tagged product, don't draft.** Mark it BLOCKED and explain why.
5. **Flag what you see.** Generic plain-language text, hardcoded values that won't fit a customer (for example the US/CA/UK country allowlist in UC-17.2.3), and missing prerequisites.
6. **Confidence is honest.** Low when the SPL wasn't fully understood.

## Review rules

- Each record needs `reviewer`, `decision` (accept, edit or reject), and `reviewedAt` before merging.
- **The reviewer must read the SPL,** not just the outcome sentence.
- Track the edit rate: the share of drafts that needed changes.

## Scaling plan and kill switch

1. Review the 20-record pilot. Measure the edit rate and the time spent per record.
2. **Fix the tagging first (G-5 and G-10)** across all 1,146 Cisco use cases. This is a pass that checks SPL sourcetypes against model tags.
3. Then draft the **133 critical, crawl-stage** Cisco use cases.
4. Then the 503 critical-or-high crawl-stage ones.
5. **Kill switch:**
   - **If more than 40% of drafts need substantial edits,** stop scaling. Improve the drafting prompt and the inputs, then run another pilot of 20.
   - ~~If review falls behind drafting, stop drafting.~~ Superseded by D-021: drafts ship marked `ai-best-effort`.
