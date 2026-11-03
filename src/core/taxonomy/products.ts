// Cisco product taxonomy (HANDOVER.md section 5). Configuration, not catalog content.
// `models` are the catalog's equipmentModels tags. `sourcetypePrefixes` drive the tag safeguard (section 6.2).
// An empty `models` list means the catalog has no tag for the product yet: the UI shows "No use cases yet".

export type DomainId = 'networking' | 'security' | 'compute' | 'observability' | 'collaboration';

export interface Domain {
  id: DomainId;
  label: string;
}

export interface Product {
  id: string;
  label: string;
  sublabel: string;
  domain: DomainId;
  group: string;
  models: string[];
  sourcetypePrefixes: string[];
}

export const DOMAINS: Domain[] = [
  { id: 'networking', label: 'Networking' },
  { id: 'security', label: 'Security' },
  { id: 'compute', label: 'Compute' },
  { id: 'observability', label: 'Observability' },
  { id: 'collaboration', label: 'Collaboration' },
];

const p = (
  id: string,
  label: string,
  sublabel: string,
  domain: DomainId,
  group: string,
  models: string[] = [],
  sourcetypePrefixes: string[] = [],
): Product => ({ id, label, sublabel, domain, group, models, sourcetypePrefixes });

export const PRODUCTS: Product[] = [
  p(
    'catalyst_sw',
    'Catalyst switches',
    'Catalyst 9000, IOS XE',
    'networking',
    'Campus and branch',
    ['cisco_ios'],
    ['cisco:ios', 'cisco:iosxe'],
  ),
  p(
    'catalyst_wl',
    'Catalyst wireless',
    '9800 controllers, access points',
    'networking',
    'Campus and branch',
    ['cisco_wlc'],
    ['cisco:wlc', 'cisco:ewc'],
  ),
  p(
    'catalyst_center',
    'Catalyst Center',
    'Assurance and automation',
    'networking',
    'Campus and branch',
    ['cisco_catalyst_center'],
    ['cisco:dnac', 'cisco:catalyst'],
  ),
  p('meraki', 'Meraki', 'MX, MS, MR, MV', 'networking', 'Campus and branch', ['cisco_meraki'], ['meraki']),
  p(
    'sdwan',
    'Catalyst SD-WAN',
    'SD-WAN Manager and edges',
    'networking',
    'Campus and branch',
    ['cisco_sdwan'],
    ['cisco:sdwan', 'cisco:vmanage'],
  ),
  p(
    'routers',
    'Routers',
    'ISR, ASR, Catalyst 8000',
    'networking',
    'Campus and branch',
    ['cisco_ios'],
    ['cisco:ios', 'cisco:iosxe', 'cisco:xr'],
  ),
  p(
    'nexus',
    'Nexus and ACI',
    'NX-OS, APIC',
    'networking',
    'Data center',
    ['cisco_nexus', 'cisco_aci'],
    ['cisco:nxos', 'cisco:nexus', 'cisco:mds', 'nxos:', 'cisco:aci', 'cisco:apic', 'cisco:ndfc', 'cisco:ndi'],
  ),
  p('nexus_dashboard', 'Nexus Dashboard', 'Fabric operations', 'networking', 'Data center'),
  p('hyperfabric', 'Nexus Hyperfabric', 'Cloud-managed fabric', 'networking', 'Data center'),
  p('industrial', 'Industrial Ethernet', 'IE switches, IR routers', 'networking', 'Industrial and IoT'),
  p(
    'spaces',
    'Cisco Spaces',
    'Location and IoT sensors',
    'networking',
    'Industrial and IoT',
    ['cisco_spaces'],
    ['cisco:spaces'],
  ),

  p(
    'firewall',
    'Secure Firewall',
    'FTD, ASA',
    'security',
    'Network security',
    ['cisco_firepower', 'cisco_asa'],
    ['cisco:ftd', 'cisco:firepower', 'cisco:asa', 'cisco:sfw', 'cisco:estreamer'],
  ),
  p('secure_workload', 'Secure Workload', 'Microsegmentation', 'security', 'Network security'),
  p('hypershield', 'Hypershield', 'Distributed enforcement', 'security', 'Network security'),
  p(
    'ise',
    'Identity Services Engine',
    'ISE',
    'security',
    'Identity and access',
    ['cisco_ise'],
    ['cisco:ise'],
  ),
  p('duo', 'Duo', 'MFA and device trust', 'security', 'Identity and access', [], ['duo:']),
  p('secure_access', 'Secure Access', 'SSE and ZTNA', 'security', 'Identity and access'),
  p('umbrella', 'Umbrella', 'DNS-layer security', 'security', 'Identity and access', [], ['cisco:umbrella']),
  p('xdr', 'XDR', 'Cross-domain detection', 'security', 'Detection and response'),
  p('secure_endpoint', 'Secure Endpoint', 'EDR', 'security', 'Detection and response'),
  p('secure_email', 'Secure Email', 'Email threat defense', 'security', 'Detection and response'),
  p('sna', 'Secure Network Analytics', 'Flow analytics', 'security', 'Detection and response'),
  p('ai_defense', 'AI Defense', 'AI application security', 'security', 'Detection and response'),
  p(
    'cyber_vision',
    'Cyber Vision',
    'OT visibility',
    'security',
    'OT security',
    ['cisco_cyber_vision'],
    ['cisco:cybervision'],
  ),

  p(
    'intersight',
    'Intersight',
    'UCS management',
    'compute',
    'Servers',
    ['cisco_intersight'],
    ['cisco:intersight'],
  ),
  p(
    'ucs',
    'UCS',
    'B, C and X series',
    'compute',
    'Servers',
    ['cisco_ucs'],
    ['cisco:ucs', 'cisco:intersight'],
  ),

  p(
    'thousandeyes',
    'ThousandEyes',
    'Internet and SaaS paths',
    'observability',
    'Experience and applications',
    ['cisco_thousandeyes'],
    ['cisco:thousandeyes', 'thousandeyes'],
  ),
  p('appdynamics', 'AppDynamics', 'Application performance', 'observability', 'Experience and applications'),

  p(
    'webex',
    'Webex',
    'Meetings and calling',
    'collaboration',
    'Meetings and calling',
    ['cisco_webex'],
    ['webex', 'wxcc', 'cisco:webex'],
  ),
  p(
    'webex_cc',
    'Webex Contact Center',
    'Queues and agents',
    'collaboration',
    'Meetings and calling',
    [],
    ['wxcc'],
  ),
  p(
    'ucm',
    'Unified CM',
    'On-premises calling',
    'collaboration',
    'Meetings and calling',
    ['cisco_ucm'],
    ['cisco:ucm', 'cisco:cucm'],
  ),
  p('webex_devices', 'Webex devices', 'Rooms and desk devices', 'collaboration', 'Devices'),
];

export const PRODUCT_BY_ID: ReadonlyMap<string, Product> = new Map(PRODUCTS.map((x) => [x.id, x]));

export function productsInDomain(domain: DomainId): Product[] {
  return PRODUCTS.filter((x) => x.domain === domain);
}

export function groupsInDomain(domain: DomainId): { group: string; products: Product[] }[] {
  const out: { group: string; products: Product[] }[] = [];
  for (const prod of productsInDomain(domain)) {
    let g = out.find((x) => x.group === prod.group);
    if (!g) {
      g = { group: prod.group, products: [] };
      out.push(g);
    }
    g.products.push(prod);
  }
  return out;
}
