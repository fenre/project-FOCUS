> **Superseded by `docs/HANDOVER.md` (v1) and `docs/iterations/`. History only.** Draft, 2026-11-02. Kept so nothing is lost (D-012).
> Superseded: everything about porting to Cisco Cloud Control, the Cloud Control shell, AI Canvas and Assistant (see D-004), and the hand-approximated colors (see D-011).
> Still valid: the no-copy rule, the data contract and field map, the performance approach, the recommender scoring, and the Cisco taxonomy.
> The final handover is written after UI sign-off.

# Cursor prompt: open catalog tagging fixes (Phase 0)

Paste everything below the line into Cursor in the **open** repo `splunk-monitoring-use-cases`. This is public, MIT-licensed work. Nothing here mentions Project FOCUS or Cisco-internal plans.

---

Improve Cisco product tagging in the catalog so tools consuming the public API can filter use cases by Cisco product reliably.

## Findings (verified against the live API, catalogue 8.26.0)

- 1,146 use cases have `equipment: ["cisco"]`. Of these, 143 have no `cisco_*` entry in `equipmentModels`.
- Existing Cisco model tags (17):
  - `cisco_ios`, `cisco_meraki`, `cisco_aci`, `cisco_ise`, `cisco_catalyst_center`, `cisco_asa`;
  - `cisco_thousandeyes`, `cisco_firepower`, `cisco_cyber_vision`, `cisco_nexus`, `cisco_sdwan`;
  - `cisco_ucm`, `cisco_ucs`, `cisco_webex`, `cisco_wlc`, `cisco_spaces`, `cisco_intersight`.
- Cisco products with content but no model tag:
  - Duo: 20 use cases, none with a model tag, e.g. `9.5.7` "Duo Authentication Denials";
  - Umbrella: about 4;
  - Secure Endpoint: about 4;
  - Secure Email: about 1–2;
  - Nexus Dashboard: 8, currently under `cisco_nexus`;
  - Secure Workload: about 4;
  - AI Defense: 1, `10.3.9`;
  - AppDynamics: 1, `10.7.65`, not Cisco-tagged at all;
  - Webex Contact Center and Webex devices: under `cisco_webex`.
- `api/v1/equipment/cisco.json` reports `complianceUseCaseCount: 1146`, equal to `useCaseCount`. Verify whether that's correct.
- 2 records in `api/v1/recommender/uc-thin.json` have an empty `wave`: `1.1.2` and `1.1.21`.
- Per-UC detail records (`/uc/UC-{id}/index.json`) declare `$schema: /schemas/v2/uc.schema.json`, which returns 404. Only `/schemas/uc.schema.json` is published.
- `cisco_ios` covers both Catalyst switching and ISR/ASR/Catalyst 8000 routing.

## Tasks

1. **Add model tags to the equipment registry** (wherever `build.py` / the EQUIPMENT registry defines `cisco` models), with labels:
   - `cisco_duo` "Cisco Duo";
   - `cisco_umbrella` "Cisco Umbrella";
   - `cisco_secure_endpoint` "Cisco Secure Endpoint";
   - `cisco_secure_email` "Cisco Secure Email";
   - `cisco_secure_access` "Cisco Secure Access";
   - `cisco_xdr` "Cisco XDR";
   - `cisco_secure_workload` "Cisco Secure Workload";
   - `cisco_secure_network_analytics` "Cisco Secure Network Analytics";
   - `cisco_ai_defense` "Cisco AI Defense";
   - `cisco_hypershield` "Cisco Hypershield";
   - `cisco_nexus_dashboard` "Cisco Nexus Dashboard";
   - `cisco_hyperfabric` "Cisco Nexus Hyperfabric";
   - `cisco_industrial_ethernet` "Cisco Industrial Ethernet / IoT";
   - `cisco_appdynamics` "Splunk AppDynamics";
   - `cisco_webex_contact_center` "Webex Contact Center";
   - `cisco_webex_devices` "Webex Devices".

   Follow the existing naming convention exactly. Check the `modelId` and label patterns in `api/v1/equipment/cisco.json`.
2. **Retag existing sidecars:**
   - Find the use cases for each product above, using title, apps, sourcetypes and Splunkbase IDs. Add the right model tag to `equipmentModels` in the source sidecars, which are the source of truth, not the generated outputs.
   - Keep existing tags. Move Nexus Dashboard use cases to `cisco_nexus_dashboard`, keeping `cisco_nexus` only where the use case is genuinely about the switches.
   - Ensure every tagged use case also has `equipment: ["cisco"]`.
   - Produce a review report listing every change (UC id, title, tags added) in `reports/cisco-tagging-<date>.md` so I can spot-check it.
3. **Split `cisco_ios`** into `cisco_catalyst_switching` and `cisco_routing`, but only if the content supports it cleanly. Otherwise leave it and note why in the report.
4. **Fix** the empty `wave` on the 2 records, publish the schema at the path the detail records declare (or correct the `$schema` value), and investigate the `complianceUseCaseCount` value for Cisco.
5. **Add an audit** (as a `splunk_uc` dispatcher verb, following the repo's conventions) that fails when:
   - a use case has `equipment` containing `cisco` but no `cisco_*` model;
   - a use case title clearly names a Cisco product whose model tag is missing.

   Wire it into CI.
6. **Don't create placeholder use cases** for products with no content (Secure Access, XDR, Hyperfabric, Industrial Ethernet, Secure Network Analytics, Hypershield). Register their model tags so they appear in the equipment index with `useCaseCount: 0`, and open one GitHub issue per product labelled `coverage-request`.
7. Rebuild, run the full audit suite, and confirm `api/v1/equipment/cisco.json` and `api/v1/recommender/uc-thin.json` reflect the new tags.
8. Bump the catalogue minor version, and add a release-notes entry in the repo's existing style. Model tags are additive, so this is not a breaking API change.

Report back with: counts per new tag, the review report path, audit results, and anything you chose not to change and why.
