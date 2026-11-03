# Cursor prompt: best-effort outcomes on Cisco use cases (open catalog, UCL)

Run in the **open** repo `splunk-monitoring-use-cases`, **after** `CURSOR-PROMPT-cisco-tag-fix.md` is done (D-014; Fredrik 2026-11-03: "we have time to do this right"). Put `outcome-kpi-pilot.json` in `reports/` first: it holds 20 hand-checked examples (15 drafted, 5 blocked) that set the bar for tone and format.

Decisions behind this: Project FOCUS D-021 (outcomes on every use case, best effort now, Business Value team replaces them later) and D-020 (data problems are logged, not fixed on the side).

---

Add a business **outcome** to every Cisco-tagged use case (`equipment` contains `cisco`, about 1,150). Every outcome you write is a placeholder marked `ai-best-effort`. Cisco's Business Value team will replace them later, so the format has to make that swap trivial.

## 1. Schema (stop and show me before step 2)

Add an optional field to the use case schema and sidecars, then expose it in the API:

```json
"outcome": {
  "statement": "One plain sentence: what changes for the business.",
  "ownerRole": "Who cares about the result, e.g. 'Network operations'",
  "valueType": "availability | security-risk | compliance | cost | experience",
  "source": "ai-best-effort | business-value | reviewed",
  "confidence": "high | medium | low",
  "refs": ["https://... public page the statement is grounded in"]
}
```

- **Detail API** (`/uc/UC-{id}/index.json`, inside `fields`): abbreviated as `oc: { s, r, vt, src, conf, refs }`, following the existing key convention.
- **Thin index** (`uc-thin.json`): add only `oc` = the statement string, so list views can show it without a detail fetch. Keep the thin file small.
- Bump the schema minor version. Additive only. No new use case IDs.
- `refs` are public pages only: Cisco product docs, Splunk Lantern, Splunk docs, the Splunkbase add-on page. Never invent a URL; leave `refs` empty if you have none.

## 2. Research and write, in batches of 50

For each use case, read the title, plain-language text (`ge`), SPL (`q`) and the product. Research the product feature and the business problem it addresses. Then write:

1. **The statement is about the business, not the tool.** "Callers wait less and fewer hang up", not "Monitor queue SLA via webex:calling_queue".
2. **One sentence, under 25 words.** No product names unless the product *is* the outcome.
3. **Grounded in the SPL.** If the search can't deliver the claim, write a smaller claim.
4. **No numbers you can't source.** No "reduces downtime by 40%".
5. **Honest confidence.** `low` when you didn't fully understand the SPL or the product.
6. **Don't stop for data problems.** If the SPL doesn't match the product, the add-on is the wrong vendor, or a field looks wrong, still write the outcome when you can, and add one line to `reports/data-fixes.csv`: `id, problem, suggested fix`.

Order: critical + crawl first, then high + crawl, then the rest. Stop after the first batch of 50 so I can check tone.

## 3. Check before each commit

- Every statement is at most 25 words and contains no digits other than in product versions.
- No two statements in a batch are identical. Near-duplicates across a subcategory are fine; identical ones mean you didn't read the use case.
- Every `refs` URL returns 200.
- `source` is `ai-best-effort` on everything you wrote. Never write `reviewed` or `business-value`.

## 4. Finish

Rebuild, run all audits, bump the catalog minor version, write release notes in the existing style.

Report: count written per product and per confidence level, the 10 you are least sure of, and the number of lines added to `reports/data-fixes.csv`.

_The same prompt, with house rules, is in Todoist task "09" under Project FOCUS → "UCL · i rekkefølge"._
