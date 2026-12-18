# Data fixes

One line per problem found while building (D-020). Fixed upstream in the open catalog (UCL) in batches. Newest last. "Fixed upstream" is checked against the live catalog; the date and version show when it was last checked.

| # | Found | Use case / scope | Problem | Fix | Fixed upstream |
|---|---|---|---|---|---|
| 1 | 2026-11-03 (iter 02) | UC-17.2.3 | Secure Firewall use case with a Cisco ASA search lists the Palo Alto Networks Add-on (Splunkbase 2757) as primary add-on. | Point `ta_link` at the Cisco Security Cloud / ASA add-on. | No (9.0.0, 2026-12-18: `ta_link` is still 2757) |
| 2 | 2026-11-03 (iter 02) | UC-5.2.39, 17.2.3, 5.4.8 | `cimModels` empty on all three demo top picks. | Fill CIM model (G-3). | No (9.0.0: still empty on all three) |
| 3 | 2026-11-02 (iter 01) | UC-5.2.39 | Ranks #1 for "Catch threats" but describes itself as a weak proxy for DLP. | Lower criticality or rewrite. | **Yes** (9.0.0: criticality medium, value says "a weak but cheap signal"; it left the demo top three) |
| 4 | 2026-11-03 (iter 04) | API: `uc-thin.json` | No category or subcategory names in the light index (only in detail records), so FOCUS can't offer a Category facet or subcategory groups without fetching every detail. | Add `cat`/`sub` names to uc-thin, or publish a `categories.json` endpoint. | No (9.0.0: no category fields in uc-thin) |
| 5 | 2026-11-03 (iter 06) | e.g. UC-9.6.2, 9.6.3, 9.6.1 | Plain-language text (`ge`) is a generic template ending with the title ("…while it still matters — Mobile Device Enrollment…"). It reads oddly in the customer plan. | Rewrite `ge` for the templated use cases. | Partly (9.0.0: text unchanged, but `gf` now flags it as machine-templated; BACKLOG 30) |
| 6 | 2026-12-18 (iter 09) | UC-5.4.38–5.4.40, 17.1.73; `cisco_wlc` evidence | The C9800 wireless controller searches read `cisco:ios` (the 9800 runs IOS XE), so they are tagged only `cisco_ios`. `cisco_wlc` evidence is just `cisco:wlc*`, which no search uses, so `cisco_wlc` is on one use case (22.51.12) with no wireless evidence. The one `cisco:ewc` search is tagged `cisco_ios`. Catalyst wireless shows no use cases in FOCUS. | Add `cisco:ewc*` to the `cisco_wlc` evidence, and tag the C9800 searches `cisco_wlc` through `equipment-tag-overrides.json`, or give them a wireless-specific filter the evidence rule can see. | No |
