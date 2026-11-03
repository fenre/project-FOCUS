# How other tools show connected data: what Project FOCUS can borrow

**Researched:** 2026-11-03, at Fredrik's request: "we're reinventing the wheel; let's borrow and steal other people's ideas."
**Scope:**
- **Graph tools:** Neo4j Bloom, Graphistry, Linkurious, Cambridge Intelligence (KeyLines/ReGraph), yFiles, Kumu, Obsidian.
- **Topology and lineage views:** Splunk ITSI Service Analyzer, Dynatrace Smartscape, DataHub, Microsoft Purview, Backstage.
- **Content mapping:** Splunk Security Essentials.

Sources are at the end. Where a source didn't confirm a detail, it isn't claimed here.

---

## 1. What everyone agrees on (and FOCUS already does)

| Principle | Who says it | FOCUS today |
|---|---|---|
| **Start small, expand on demand.** Never load the whole graph. | Cambridge Intelligence ("load a small number of nodes first", rule 7 "reveal detail progressively"), Kumu focus, Obsidian local graph, Backstage (depth 1 by default) | ✅ Ranked threads that fit, plus one bundle (D-022, D-027) |
| **Layered, directional layouts beat force-directed** for "what feeds what" | ITSI tree (dependents under the services that rely on them), lineage tools (DataHub, Purview), Smartscape layers | ✅ Fixed columns: product → feed → use case → outcome |
| **Dim, don't delete,** to show context | Cambridge Intelligence ("node ghosting"), ITSI (hover highlights a service and its dependents) | ✅ Selecting dims the other threads |
| **Pick the view for the audience** | Cambridge Intelligence rule 1; the Purview thread (business users get "spider webs" from a technical lineage view) | ✅ Simple vs Detailed |
| **Show missing data honestly** | SSE "Needs data" status | ✅ Amber gap bricks |

The core shape is right. What's missing is how to handle **big neighborhoods**, **filtering**, and **entry points other than the guided start**.

## 2. Worth stealing, ranked by value for FOCUS

### 2.1 Supernodes: choose before you expand (Linkurious "Selective Expand")
- **How Linkurious does it:** a node above a threshold gets a badge with its connection count. Expanding it opens a chooser (category, edge type, most or least connected, how many) instead of dumping every neighbor.
- **Cambridge Intelligence** names the same problem "starbursts" (rule 6): limit expansion, group minor nodes.
- **For FOCUS:** "+143 more" on Catalyst switches is a starburst. Paging it 6 at a time is 24 pages.
  - **Steal:** "+N more" first offers a short breakdown with counts: by criticality, by wave, by feed, by category ("Routing 31 · Wireless 18 · …").
  - You page *inside* the slice you picked.

### 2.2 Combos: fold many use cases into one brick (KeyLines combos, yFiles folding)
- **How they do it:** KeyLines groups nodes into a parent "combo" that is treated as one item and can be opened. Combos can nest.
- **yFiles adds the important bit:** expanding should only make room locally, without rearranging everything else. Collapsing should give the space back. The diagram should stay stable across open and close.
- **For FOCUS:** group bundled use cases by subcategory, e.g. "BGP & routing (12)", as one brick in the use case column, and open it in place. Keep product and feed bricks where they are when things open and close, so people keep their mental map.

### 2.3 Facets with counts above the map (Graphistry histograms, Bloom filter pane, SSE status)
- **Graphistry:** histograms of attribute distributions double as filters and as color and size encodings.
- **Bloom:** a filter pane with histograms, plus rule-based styling (e.g. edge width by a numeric property).
- **SSE:** colors its ATT&CK matrix by **Active / Available / Needs data**, and filters by threat group, platform and data source.
- **For FOCUS:** a thin facet strip above the map with counts: Criticality, Wave, Monitoring type. Clicking a facet filters the threads. Later, when plan state exists (iteration 5), color threads by **SSE's vocabulary: Active / Available / Needs data**. Splunk users already know it.

### 2.4 Depth as an explicit control (Kumu, Obsidian, ITSI, Backstage)
- **Kumu:** `+`/`-` steps focus out or in by one degree, number keys set the degree, and there's an in/out/all direction.
- **Obsidian:** a depth slider on the local graph.
- **ITSI:** "Filter by Service Depth".
- **Backstage:** `maxDepth`.
- **For FOCUS:** treat Simple/Detailed as depth and add `+`/`-` as shortcuts. Kumu's *direction* idea also fits: "upstream only" (what does this use case need?) vs "downstream only" (what does this feed unlock?).

### 2.5 Search as an entry point (Bloom search phrases, Kumu "prompt" mode)
- **Bloom:** starts from a search bar with saved "search phrases" (e.g. "show me a graph").
- **Kumu:** a prompted mode that shows no map until you type an element, optionally with a degree ("out 3").
- **For FOCUS:** the top bar's search pill isn't built yet. Make it a second way in:
  - typing `cisco:asa`, "ISE" or "ransomware" opens the map focused on that brick;
  - the guided start stays the default for newcomers.

### 2.6 Hover preview (ITSI)
- **ITSI:** hovering over a node highlights it and its dependents, without clicking.
- **For FOCUS:** cheap to add. Hover lights a thread; click selects it.

### 2.7 Reversible, traceable navigation (Cambridge Intelligence)
- **Cambridge Intelligence:** interactions should be consistent and reversible, with undo/redo, so an accidental click doesn't lose work.
- **For FOCUS:** a breadcrumb of map states, e.g. "Your use cases › Catalyst switches › Routing › page 2", with Back. This ties in with URL state in iteration 4, so each state can be shared.

### 2.8 An overview that isn't a graph (SSE matrix and Sankey, Cambridge Intelligence rule 2)
- **SSE:** offers a matrix heatmap plus Sankey, Chart, Radar and Journey views of the same content. Cambridge Intelligence's rule 2: match the format to the data.
- **For FOCUS:** a one-screen **coverage matrix**, with Cisco products as rows and goals or categories as columns, colored by use case count and gaps. Good as the "what do we have for Cisco" landing view for Simon's and Fredrik's conversations. Not urgent.

### 2.9 Perspectives (Neo4j Bloom)
- **Bloom:** "perspectives" are named business views that decide which categories, properties and relationships a user sees.
- **For FOCUS:** later, role presets (Network ops, SOC analyst, Executive) that choose columns and wording. Simple/Detailed is the first step.

## 3. What not to copy

| Idea | Why not for FOCUS |
|---|---|
| Global force-directed graph (Obsidian global graph, Graphistry at scale) | Built for analysts hunting patterns in 100k+ nodes. FOCUS users want an answer, not a constellation. It's also the hairball D-002 rules out. |
| Neo4j or Graphistry as the runtime | FOCUS reads the open catalog's static API (D-006). A graph database adds hosting, auth and a sync job for ~16k nodes the browser already handles. |
| Free-form drag-and-arrange canvases (Bloom scenes, Kumu editor) | Authoring tools. FOCUS is guidance; a stable layout is a feature. |
| Column-level / field-level lineage | Purview's own users find it overwhelming. Fields stay in the detail pane. |

**Where Graphistry or Neo4j *would* pay off:** as an **internal tool on the open catalog's data**, to find tagging errors, orphan sourcetypes and supernodes before users do. One CSV export to Graphistry would have shown the "Fabric → ACI" auto-tagging problem (D-014) in minutes. That's catalog quality work, not FOCUS UI.

## 4. Proposed order

1. **Supernode chooser + facet strip** (2.1 + 2.3). Biggest UX gain; fixes paging through 143.
2. **Combos by subcategory, with stable layout** (2.2).
3. **Hover preview + `+`/`-` depth + breadcrumb** (2.4, 2.6, 2.7), small and cheap. The breadcrumb pairs with URL state.
4. **Search as an entry point** (2.5).
5. **Coverage matrix overview** (2.8) and **perspectives** (2.9), later.

---

## Sources
- Neo4j Bloom:
  - [Autumn is Bloom-ing with new visualization features](https://neo4j.com/blog/developer/autumn-is-bloom-ing-with-new-visualization-features/)
  - [Time travel with Neo4j Bloom 2.1](https://neo4j.com/blog/developer/time-travel-with-neo4j-bloom-2-1/)
  - [Search bar](https://neo4j.com/docs/aura/explore/explore-visual-tour/search-bar/)
- [Graphistry UI guide](https://pygraphistry.readthedocs.io/en/0.40.0/visualization/uiguide.html)
- [Linkurious: Expand nodes](https://doc.linkurious.com/user-manual/latest/expand)
- Cambridge Intelligence:
  - [KeyLines combos concepts](https://developers.cambridge-intelligence.com/docs/keylines/combos-concepts)
  - [10 rules for great graph design](https://cambridge-intelligence.com/10-rules-great-graph-design/)
  - [Graph visualization UX](https://cambridge-intelligence.com/?p=17486)
- [yFiles: Collapsing groups in diagrams](https://www.yfiles.com/resources/how-to/collapsing-groups-in-diagrams)
- [Kumu: Focus](https://docs.kumu.io/guides/focus)
- [Obsidian: Graph view](https://obsidian.md/help/plugins/graph)
- [Splunk ITSI: Service Analyzer tree view](https://help.splunk.com/en/splunk-it-service-intelligence/splunk-it-service-intelligence/visualize-and-assess-service-health/5.0/service-analyzer/use-the-service-analyzer-tree-view-in-itsi)
- [Dynatrace: Smartscape vertical topology](https://dynatrace.com/news/blog/vertical-topology-grouping-in-smartscape)
- [DataHub lineage](https://docs.datahub.com/docs/features/feature-guides/lineage)
- [Microsoft Q&A: Simplifying data lineage visualization in Purview](https://learn.microsoft.com/en-us/answers/questions/5845759/request-for-guidance-simplifying-data-lineage-visu)
- [Backstage catalog graph (Roadie docs)](https://roadie.io/docs/integrations/catalog-graph/)
- Splunk Security Essentials:
  - [Analytics Advisor](https://www.splunk.com/blog/2019/04/25/introducing-analytics-advisor-to-splunk-security-essentials.html)
  - [MITRE ATT&CK Framework dashboard](https://docs.splunk.com/Documentation/SSE/3.6.0/User/MITREFramework)
