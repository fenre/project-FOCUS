# Ideas from collaborators' prototypes

These are three prototypes reviewed on 2026-11-02. This file records **what we took, what we changed, what we deliberately left out, and who it came from**, so credit and context aren't lost.

## Sources

| Prototype | What it is | Owner |
|---|---|---|
| **Use-Case Graph** (`splunk-uc-graph`) | A knowledge graph over the open catalog. Seven Python stages write CSVs (extract, derive, enrich, dashboards, fabric, capability, audit), with views on top. Pinned to catalog 8.25.0, plus 535 Cisco use cases of its own. | Simon Ric-Hansen |
| **Use-case fabric** (`fabric.html`) | The fabric drawn: every thread from source to business outcome across eight columns, with filters, animated flow and "tap to trace". | Simon Ric-Hansen (Use-Case Graph output) |
| **VISTA Robot Builder** | The LEGO metaphor. The graph is a box of bricks, each vertical has an instruction book, and VISTA is the gantry that assembles trusted bricks into a working model. Missing bricks show as blanks and become review-queue items. | VISTA project. Owner to confirm. |

## Taken, as is or adapted

| Idea | From | How Project FOCUS uses it |
|---|---|---|
| **The spine:** source → pipeline → sourcetype → CIM → use case → KPI → outcome | Use-Case Graph | The map's Detailed view. The Simple view collapses it to four columns. |
| **One thread per use case,** select to trace | Fabric | The map's default: three threads |
| **Cyan dash for data in motion** | Fabric | The same motif, only on lit threads |
| **Shared bricks:** the same brick serves several outcomes | VISTA | The "Shared" chip and the side panel's "onboard once, N use cases run" |
| **A missing brick is shown, not hidden** | VISTA, Use-Case Graph ("never guess") | Dashed amber gap bricks, and products marked "No use cases yet" |
| **A filter must say what it hid** | Use-Case Graph | Planned: "N unreviewed use cases skipped" in recommendations |
| **Read in both directions** | Fabric | Planned second entry point: start from an outcome |
| **Trust grades** (defective, verified, evidenced, derived, unverified) | Use-Case Graph audit | Planned. Needs G-6. |
| **Sampled Cloud Control tokens:** blue means clickable, cyan means state, no green | Use-Case Graph stylesheet | `design/VISUAL-SYSTEM.md` |
| **"A dashboard is a use case shown through its KPIs"** | VISTA | Basis for gap G-2 (a KPI field in the open catalog) |
| **Customer-facing numbers are upper bounds:** "up to N" | Use-Case Graph | The guided start says "Up to 376 matching use cases" |

## Deliberately not taken (and why)

| Idea | Reason |
|---|---|
| Rendering all matching threads at once | It produces a hairball. Breaks D-002 and D-009. |
| Filters on the map (domain, line of business, priority, maturity) | The guided start already scoped the selection. The map explains rather than searches. |
| The LEGO and gantry metaphor in the product UI | Strong for workshops and storytelling, too playful for the product. Worth keeping for pitch material. |
| Neo4j or a CSV pipeline as a runtime dependency | Project FOCUS reads only the public catalog API (D-006) |
| The 535 added Cisco use cases | Not in the open catalog. Decide upstream or premium (P-7). |
| Capability, inventory, sizing and value enrichment | Logged as premium P-1 to P-6 |

## To discuss with Simon

1. Should Project FOCUS and the Use-Case Graph share one taxonomy of Cisco products, so tags don't drift?
2. Do the 535 Cisco use cases go upstream into the open catalog?
3. Should outcome and KPI data (G-1, G-2) be authored in the open catalog, so the fabric and Project FOCUS both read it from one place?
4. Do the Use-Case Graph's audit findings (for example "29 of 159 Splunkbase ids named a different app") become open-catalog FIX items?
