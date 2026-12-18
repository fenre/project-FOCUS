# Iteration 09 · Catalog 9.0.0 catch-up

**Goal:** the plan tells the truth about the catalog again. On 2026-12-18 the open catalog shipped 9.0.0, with Cisco tags computed from search evidence ([UCL #156](https://github.com/fenre/splunk-monitoring-use-cases/pull/156), [#171](https://github.com/fenre/splunk-monitoring-use-cases/pull/171), [#195](https://github.com/fenre/splunk-monitoring-use-cases/pull/195)). FOCUS still mapped only the 17 model tags from November, so Duo and Umbrella showed "no checks written yet" when the catalog had 23 and 15. Source: the project review, section 3, item 1.

## Scope
**In:**
- map every Cisco model tag in the live catalog to a product;
- review the sourcetype safeguard;
- re-run the demo, e2e and contract tests on 9.0.0;
- docs.

**Changed during the iteration:**
- After the review, Fredrik decided to remove the safeguard entirely and trust the upstream tags (D-043). Docs and code also use vendor-neutral wording now. Another vendor's SPL is wrong for this customer's product, not a "competitor's".
- Fredrik then added a selection-relative vendor rule (D-043): a use case enters the plan only if its shown search reads data from a vendor the customer selected. It replaces the fixed other-vendor penalty (D-016), with a guard for every product, goal and maturity. No visual change.

**Out:**
- showing per-product variant SPL (`qv`) and using `gf`. Both change what the plan shows, so they need a mockup first (BACKLOG 9, 30);
- products that share a broad tag (BACKLOG 31);
- other vendors' products (planned separately).

## Definition of done
- [x] All 35 `cisco_*` tags in 9.0.0 map to a product (D-043). A new contract test fails when a Cisco tag is unmapped.
- [x] Sourcetype prefixes follow upstream's evidence lists, so Duo (`cisco:duo`, not `duo:`) and Umbrella (`cisco:cloud_security:`, not `cisco:umbrella`) match real data.
- [x] Safeguard reviewed with measurements (`../data/SAFEGUARD-REVIEW.md`), then removed with its "skipped" line, as Fredrik decided.
- [x] Demo re-run: top three 5.8.15, 17.2.3, 5.4.8, the same with and without the safeguard (HANDOVER §6.3). Contract test pinned to 9.0.0.
- [x] `npm run check` (guard, lint, types, 39 unit tests), 9 contract tests and 79 e2e checks green against 9.0.0.
- [x] Selection-relative vendor rule in the engine; no Palo Alto, Fortinet or Nozomi search reaches any single-product plan. The guard (`tests/contract/plan-search.contract.test.ts`) checks the live SPL of all 443 plan use cases and runs before e2e in CI.
- [x] `CISCO-TAG-AUDIT.md` status, a "Fixed upstream" column in `DATA-FIXES.md`, BACKLOG 9, 10 (closed), 30 and 31, and HANDOVER §4–6 updated.

## Tags mapped (live API, 9.0.0, 2026-12-18)
"Use cases" counts those carrying the tag. "On the start screen" counts the product's eligible use cases from all its tags.

| Tag | Use cases | Product | On the start screen |
|---|---|---|---|
| `cisco_duo` | 23 | Duo | 24 (with Identity Intelligence) |
| `cisco_identity_intelligence` | 1 | Duo | |
| `cisco_umbrella` | 15 | Umbrella, and Secure Access (upstream: the tag "also covers Secure Access and `cisco:cloud_security:*`") | 15 each |
| `cisco_secure_client` | 31 | Secure Client (new) | 31 |
| `cisco_isovalent` | 16 | Isovalent (new) | 16 |
| `cisco_hyperflex` | 13 | HyperFlex (new) | 13 |
| `cisco_multicloud_defense` | 7 | Multicloud Defense (new) | 7 |
| `cisco_secure_endpoint` | 4 | Secure Endpoint | 5 (with Malware Analytics) |
| `cisco_secure_malware_analytics` | 1 | Secure Endpoint | |
| `cisco_unity` | 3 | Unified CM | 20 (with `cisco_ucm` and IM&P) |
| `cisco_imp` | 1 | Unified CM | |
| `cisco_secure_network_analytics` | 3 | Secure Network Analytics | 3 |
| `cisco_xdr` | 2 | XDR | 2 |
| `cisco_ai_defense` | 2 | AI Defense | 2 |
| `cisco_ndo` | 2 | Nexus Dashboard | 2 |
| `cisco_secure_email` | 1 | Secure Email | 2 (with Email Threat Defense) |
| `cisco_email_threat_defense` | 1 | Secure Email | |
| `cisco_secure_workload` | 1 | Secure Workload | 1 |

**Existing products whose count changed on 9.0.0, from the old mapping with the safeguard to the new mapping without it:**
- Secure Firewall 47 → 120, then 105 with the vendor rule;
- Catalyst switches and Routers 162 → 178;
- ThousandEyes 57 → 64;
- Nexus and ACI 45 → 51 (50 with the vendor rule);
- Cyber Vision 10 → 15 (14 with the vendor rule);
- Unified CM 5 → 20, because upstream moved CUCM searches to `cucm_cdr` and `cucm_cmr`;
- UCS 23 → 24, Meraki 113 → 114, ISE 95 → 97, SD-WAN 23 → 25.

**Not mapped, because the catalog has no use cases for them:** upstream's registry also lists `cisco_vulnerability_intelligence`, `cisco_endpoint_visibility_module`, `cisco_hypershield`, `cisco_hyperfabric` and `cisco_industrial_ethernet`, but no use case carries those tags. AppDynamics has no tag at all.

## Catalyst wireless: one use case, the real fix is upstream
`cisco_wlc` is on one use case (22.51.12, wireless access control on OT networks). Without the safeguard it now counts, so Catalyst wireless shows 1 instead of "No use cases yet".

The C9800 use cases (5.4.38–5.4.40, 17.1.73) read `cisco:ios`, because the 9800 runs IOS XE, so upstream tags them `cisco_ios`. Mapping `cisco_ios` to Catalyst wireless was re-checked after the safeguard went. It would now list all 178 IOS use cases (switching, routing, BGP) as wireless, which is not honest, so it isn't mapped. The fix belongs upstream: DATA-FIXES #6. BACKLOG 31 describes the FOCUS side.

## Found
- Two of the old prefixes never matched real data: `duo:` and `cisco:umbrella`. Upstream renamed `duo:*` to `cisco:duo:*` in #156, and Umbrella data arrives as `cisco:cloud_security:*`. They were dormant only because neither product had a tag.
- Upstream lowered UC-5.2.39 from critical to medium, so it left the demo top three. That closes DATA-FIXES #3 and BACKLOG 12's example.
- `gf` (machine-templated narrative fields) flags exactly the templated `ge` text in DATA-FIXES #5 (UC-9.6.1–9.6.3).
- **Without the safeguard, five Secure Firewall use cases reach plans with Palo Alto or Fortinet SPL:** 5.2.2, 5.2.13, 5.2.14, 5.2.17 and 5.20.83. The Cisco version exists only as a draft `qv` variant. UC-5.2.2 is in phase 1 of every `audit`-goal plan with Secure Firewall. The e2e guards stay as they are and pass, because they cover the demo plan ("Catch threats") and the top three. Details: `../data/SAFEGUARD-REVIEW.md`, Outcome. **Fixed by the vendor rule:** they are left out until the draft display ships (BACKLOG 30a).
- **The sourcetype index mixes draft searches in.** UC-14.9.1 lists `cisco:cybervision:devices` (from its Cisco draft) next to `nozomi:nn_asset`, but its shown search reads only Nozomi; UC-5.2.3 is the same with `cisco:firepower:alert`. A rule on the index alone would let them through, so the guard reads the SPL itself, and use cases with a draft for the chosen product wait (DATA-FIXES #7).

## Result
Ready for review on 2026-12-18. No version bump yet: the entry is under "Unreleased" in `CHANGELOG.md`, because several pull requests are open at once. The owners bump to `0.9.0` when they accept the iteration.
