# Visual system

**Status:** in use in the mockup. Decision: D-011.

Project FOCUS looks and feels like Cisco Cloud Control without being part of it (D-004).
The colors come from the **Use-Case Graph** stylesheet, which sampled them pixel by pixel from public Cloud Control captures. They are not Cisco's official tokens (Magnetic), which aren't public. If Magnetic becomes available, replace the values and keep the names.

## Rules

1. **Blue (`--accent`) means clickable, and nothing else.** Links, outlined and primary buttons, selected borders, active tabs.
2. **Cyan (`--signal`) means state:** data in motion, counts, "Shared" bricks, section eyebrows.
3. **There is no green.** Healthy or live is teal-cyan (`--healthy`).
4. **Amber (`--warning`) marks gaps and caution.** Dashed amber means "not in the catalog yet".
5. **Red only for critical.**
6. Hierarchy comes from weight and four greys, not big size jumps.
7. Dark only (D-005).

## Tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0a1017` | Page |
| `--panel` | `#131a24` | Cards, panels |
| `--nested` | `#172029` | Bricks, nested surfaces |
| `--row` | `#1a232c` | Rows, chips |
| `--line` | `#1f2630` | Borders |
| `--line-strong` | `#2a3340` | Strong borders, outlined controls |
| `--ink` | `#ecf0f5` | Headings, primary text |
| `--body` | `#d3d8df` | Body text |
| `--muted` | `#a3abb5` | Secondary text |
| `--dim` | `#858c96` | Tertiary text (at least 12 px only) |
| `--accent` | `#649ef5` | Clickable |
| `--accent-soft` | `#8fbcff` | Hover, focus ring |
| `--signal` | `#07b6fe` | State, data in motion |
| `--healthy` | `#01c0d3` | Live, healthy |
| `--critical` / tint | `#fa5762` / `#482a2d` | Critical |
| `--warning` / tint | `#f0c243` / `#35301c` | Gaps, caution |
| Page glow | radial violet, `rgba(96,62,176,.30)` at the bottom | Cloud Control background feel |

**Shape:** controls 8 px, cards 10 px, panels 12 px, pills 999 px.
**Type:** Inter as a stand-in for CiscoSans; tabular numbers; monospace for SPL and sourcetypes.

## Patterns borrowed from Cloud Control screenshots

- A top bar with chip-style navigation and a pill search field.
- A segmented control (the "Assistant | Canvas | Actions" style), used for domains, List/Map and Simple/Detailed.
- An assistant-home style hero: a centered question with outlined option buttons.
- An Actions-style list and detail: the selected card gets a 2 px blue border.
- Outlined tables for structured facts.

## Not borrowed

- Cloud Control branding, the tenant switcher, app launcher, pinned products, Assistant and AI Canvas (D-004).
- The AI gradient border. In Cloud Control it marks AI-generated content, and Project FOCUS reasons are rule-based, so using it would mislead.
