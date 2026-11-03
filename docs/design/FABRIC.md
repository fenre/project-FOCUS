# The relationship map ("focused fabric")

**Status:** design, shown in the mockup (Plan → Map). Decision: D-009.

## Purpose

Help a person understand **why** these three use cases, and **what it takes** to get value from them, by showing how data connects to outcomes. It does not show the whole catalog as a network.

## What we keep from the Use-Case Graph fabric

- **The spine.** One thread per use case, read left to right, from the data source to the outcome.
- **Data in motion.** A cyan dash travels along live threads. It's off under `prefers-reduced-motion`.
- **Select a node to trace it.** Selecting a brick highlights its thread and fades the rest.
- **Read in both directions.** Source to outcome, or outcome to source. This is a planned second entry point (see Open questions).

## What we change, and why

| Fabric (Use-Case Graph) | Project FOCUS map | Why |
|---|---|---|
| Draws every matching thread (25 use cases, 84 threads by default) | Draws **only the user's three threads** | 84 threads is a hairball. People can't read it, and it breaks D-002. |
| All columns always visible | **Simple** (4 columns) by default, **Detailed** (7) on request | Regular users don't need pipelines and CIM models to decide what to build. |
| Full neighbor sets drawn as edges | **One hop**, and the neighbors are **bundled into a count brick** ("+79 more use cases") | Shows reach without drawing it. The list is one click away. |
| Filters for domain, priority, maturity, line of business | No filters on the map. The guided start already chose the scope. | The map explains a decision; it isn't a search tool. The Catalog view is for searching. |
| Trust marks on sourcetypes (✓ ≠ ! ? –) | Planned: a trust grade on use case bricks only | Keeps the simple view clean. |

## Columns

**Simple (default):**

| Column | Label | Catalog source |
|---|---|---|
| 1 | You run | Product taxonomy → `equipmentModels` |
| 2 | It sends | Sourcetype (`/api/v1/recommender/sourcetype-index.json`), shown with a friendly name |
| 3 | Use case | Use case record |
| 4 | You get | **Gap.** No outcome field exists (see data doc G-1) |

**Detailed:**

| Column | Label | Catalog source |
|---|---|---|
| 1 | Source | `equipmentModels` |
| 2 | Add-on | `sb[]` (structured, sparse) or `app[]` (free text, messy). See G-4. |
| 3 | Sourcetype | sourcetype-index |
| 4 | Data model | `cimModels` (exists, nearly empty). See G-3. |
| 5 | Use case | use case record |
| 6 | Measure | **Gap.** No KPI field (G-2) |
| 7 | Outcome | **Gap** (G-1) |

## Node types and how they look

| Node | Look | Meaning |
|---|---|---|
| Normal brick | Solid 1 px border, nested surface | A real catalog entity |
| Use case brick | Slightly raised surface | One of the user's three |
| **Shared** brick | Cyan border plus a "Shared" chip | Used by two or more of the user's three. **The most important signal on the map:** one piece of work serves several use cases. |
| **Bundle** brick | Dashed grey border, "+N more use cases" | Neighbors folded into a count. Selecting it leads to a list, never to more edges. |
| **Gap** brick | Dashed amber border on an amber tint | Data the catalog doesn't have yet. Selecting it shows the proposed field (see the data doc). Hidden with "Show data gaps" off. |
| Selected | 2 px blue border | Focus |

Edges are curved, 1.6 px. Edges to a gap brick are dashed grey. Edges off the focused path drop to 18% opacity.

## Interaction rules

1. **Default state:** three threads, nothing else.
2. **Select a brick:**
   - its thread or threads stay lit and everything else fades;
   - if it has neighbors outside the three, **one bundle brick** appears in the use case column, joined by one dashed edge;
   - the side panel shows the count, the top three related use cases (critical first, crawl first), and "Show all N in Catalog".
3. **Select it again,** or "Show all three threads", to clear the focus.
4. **Never more than one bundle at a time.** Never expand a second hop from a bundle.
5. **Switch Simple/Detailed:** clears the focus.
6. **Show data gaps off:** hides gap bricks and their edges, so the map shows only what the catalog actually holds.
7. **Keyboard:** every brick is a real `<button>` in reading order (column by column). `Esc` clears the focus.

## Hard limits (enforce in code)

- ~~At most 3 threads~~ **As many threads as fit the screen legibly (3–12 Simple, 3–8 Detailed; D-022)** and **1 bundle** are drawn at once. Rows are grouped by product and feed.
- At most **7 columns**.
- The node count stays under about 25 in Detailed view. If a future feature would exceed that, it belongs in the Catalog view, not the map.

## Side panel content by node type

| Node | Panel shows |
|---|---|
| None selected | Explanation of the threads |
| Product | Count of catalog use cases for that product, and a link to the list |
| Add-on | Count, and "One install serves N of your three" when shared |
| Data feed (sourcetype) | **"Onboard this feed once and every use case below can run on it"**, the count, and the top three related use cases |
| Use case | Plain-language explanation, and a link to its detail |
| Gap | What the field would hold, where it should live (open catalog or premium), and the proposed field name |
| Bundle | That it's folded, with a link to open it as a list |

## Real numbers in the mockup (catalog 8.26.0)

Demo scenario: Meraki + ISE + Secure Firewall, Catch threats, New to Splunk.

| Brick | Value |
|---|---|
| `cisco:ise:syslog` | 80 use cases |
| `cisco:asa` | 44 use cases |
| `meraki:audit` | 7 use cases |
| Cisco Security Cloud | 65 use cases (by the app label; see G-4 for label quality) |
| Meraki add-on (Splunkbase 5580) | 78 use cases (by the app label) |
| Product counts | ISE 107, Secure Firewall 138 (`cisco_firepower` + `cisco_asa`, deduplicated), Meraki 131 |
| Three recommendations | UC-5.4.8, UC-17.2.3 and UC-5.8.15 (real records, real SPL) |
| Up next | UC-5.1.39, UC-17.2.14 and UC-17.1.12 (UC-5.2.3 removed 2026-11-02: its SPL is Palo Alto, see G-10) |

## Open questions

1. **Second entry point:** "I need this outcome" walks back to the data required. It depends on G-1 (outcomes) existing.
2. Should the map be the **default** plan view, or the list? The mockup currently opens on the map for review.
3. Do bundles need a type breakdown, for example "+79: 42 compliance, 30 security, 7 operations"?
4. Trust grade on use case bricks: needs G-6.

## Paging a bundle (D-027, v0.3.3)
Clicking "+N more" folds the user's threads into a line at the top and draws the next bundled use cases through the selected brick, as many as fit. "+N more" at the bottom (or Next) goes to the next page; "show them" or `Esc` unfolds. A bar says where you are: "Running on meraki: 7–12 of 32".

## Choosing a slice (D-028, v0.4.0)
- **Bundles over three pages open a chooser first.** It breaks the bundle down by Criticality, Stage and Type, with counts and bars. Pick a slice, or "Show all, best first".
- **While paging,** a facet strip filters the bundle live, and a breadcrumb shows the path: "Your N use cases › source · total › slice: a–b of n".
- **Hover** previews a thread.
- **Keys:** `+`/`-` depth, `←`/`→` pages, `Esc` one level back.

## Simple vs Detailed are perspectives (D-029, v0.4.2)
- **Simple (sellers, SEs):** "+N more" shows the best first. "Narrow down" offers criticality only. No facet strip, gaps always shown, keys behind "?".
- **Detailed (technical):** the full chooser, facet strip, gaps toggle and breadcrumb.
