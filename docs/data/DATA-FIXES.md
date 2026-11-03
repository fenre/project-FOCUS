# Data fixes

One line per problem found while building (D-020). Fixed upstream in the open catalog (UCL) in batches. Newest last.

| # | Found | Use case / scope | Problem | Fix |
|---|---|---|---|---|
| 1 | 2026-11-03 (iter 02) | UC-17.2.3 | Secure Firewall use case with a Cisco ASA search lists the Palo Alto Networks Add-on (Splunkbase 2757) as primary add-on. | Point `ta_link` at the Cisco Security Cloud / ASA add-on. |
| 2 | 2026-11-03 (iter 02) | UC-5.2.39, 17.2.3, 5.4.8 | `cimModels` empty on all three demo top picks. | Fill CIM model (G-3). |
| 3 | 2026-11-02 (iter 01) | UC-5.2.39 | Ranks #1 for "Catch threats" but describes itself as a weak proxy for DLP. | Lower criticality or rewrite. |
| 4 | 2026-11-03 (iter 04) | API: `uc-thin.json` | No category or subcategory names in the light index (only in detail records), so FOCUS can't offer a Category facet or subcategory groups without fetching every detail. | Add `cat`/`sub` names to uc-thin, or publish a `categories.json` endpoint. |
| 5 | 2026-11-03 (iter 06) | e.g. UC-9.6.2, 9.6.3, 9.6.1 | Plain-language text (`ge`) is a generic template ending with the title ("…while it still matters — Mobile Device Enrollment…"). It reads oddly in the customer plan. | Rewrite `ge` for the templated use cases. |
