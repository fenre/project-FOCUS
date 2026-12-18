// Cisco product taxonomy (HANDOVER.md section 5). Configuration, not catalog content.
// `models` are the catalog's equipmentModels tags. `sourcetypePrefixes` pick the feed shown for a
// use case (the map, "feed powers N") and follow the sourcetype evidence the open catalog declares for each model (catalog 9.0.0, D-043).
// An empty `models` list means the catalog has no tag for the product yet: the UI shows "No use cases yet".

export type DomainId = 'networking' | 'security' | 'compute' | 'observability' | 'collaboration';

export interface Domain {
  id: DomainId;
  label: string;
}

export interface Product {
  id: string;
  /** Whose data `sourcetypePrefixes` describe; the plan rule compares vendors (D-043). */
  vendor: string;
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
): Product => ({ id, vendor: 'Cisco', label, sublabel, domain, group, models, sourcetypePrefixes });

export const PRODUCTS: Product[] = [
  p(
    'catalyst_sw',
    'Catalyst switches',
    'Catalyst 9000, IOS XE',
    'networking',
    'Campus and branch',
    ['cisco_ios'],
    ['cisco:ios', 'cisco:iosxe', 'cisco:xe', 'cisco:telemetry', 'switch_cisco'],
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
    ['cisco:dnac', 'cisco:catalyst', 'cisco:catc'],
  ),
  p(
    'meraki',
    'Meraki',
    'MX, MS, MR, MV',
    'networking',
    'Campus and branch',
    ['cisco_meraki'],
    ['meraki', 'cisco:meraki'],
  ),
  p(
    'sdwan',
    'Catalyst SD-WAN',
    'SD-WAN Manager and edges',
    'networking',
    'Campus and branch',
    ['cisco_sdwan'],
    ['cisco:sdwan', 'cisco:vmanage', 'cisco:viptela'],
  ),
  p(
    'routers',
    'Routers',
    'ISR, ASR, Catalyst 8000',
    'networking',
    'Campus and branch',
    ['cisco_ios'],
    ['cisco:ios', 'cisco:iosxe', 'cisco:xe', 'cisco:xr', 'cisco:telemetry'],
  ),
  p(
    'nexus',
    'Nexus and ACI',
    'NX-OS, APIC',
    'networking',
    'Data center',
    ['cisco_nexus', 'cisco_aci'],
    [
      'cisco:nxos',
      'cisco:nx-os',
      'cisco:nexus',
      'cisco:mds',
      'nxos:',
      'cisco:aci',
      'cisco:apic',
      'cisco:dc:aci:',
      'cisco:dc:nexus9k',
      'cisco:dcnm',
      'cisco:ndfc',
      'cisco:ndi',
    ],
  ),
  p(
    'nexus_dashboard',
    'Nexus Dashboard',
    'Fabric operations, Orchestrator',
    'networking',
    'Data center',
    ['cisco_ndo'],
    ['cisco:ndo', 'cisco:mso', 'cisco:dc:mso:'],
  ),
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
    [
      'cisco:ftd',
      'cisco:firepower',
      'cisco:fmc',
      'cisco:asa',
      'cisco:sfw',
      'cisco:secure_firewall',
      'cisco:estreamer',
      'cisco:pix',
      'cisco:fwsm',
    ],
  ),
  p(
    'secure_workload',
    'Secure Workload',
    'Microsegmentation',
    'security',
    'Network security',
    ['cisco_secure_workload'],
    ['cisco:secure:workload'],
  ),
  p(
    'multicloud_defense',
    'Multicloud Defense',
    'Cloud network security',
    'security',
    'Network security',
    ['cisco_multicloud_defense'],
    ['cisco:multicloud:defense'],
  ),
  p(
    'isovalent',
    'Isovalent',
    'Cilium and Tetragon for Kubernetes',
    'security',
    'Network security',
    ['cisco_isovalent'],
    ['cisco:isovalent'],
  ),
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
  p(
    'duo',
    'Duo',
    'MFA, device trust, Identity Intelligence',
    'security',
    'Identity and access',
    ['cisco_duo', 'cisco_identity_intelligence'],
    ['cisco:duo', 'duo:', 'cisco:cii'],
  ),
  p(
    'secure_access',
    'Secure Access',
    'SSE and ZTNA',
    'security',
    'Identity and access',
    ['cisco_umbrella'],
    ['cisco:secure_access:', 'cisco:cloud_security:'],
  ),
  p(
    'umbrella',
    'Umbrella',
    'DNS-layer security',
    'security',
    'Identity and access',
    ['cisco_umbrella'],
    ['cisco:umbrella:', 'cisco:cloud_security:', 'opendns:'],
  ),
  p(
    'secure_client',
    'Secure Client',
    'VPN and Network Visibility Module',
    'security',
    'Identity and access',
    ['cisco_secure_client'],
    ['cisco:nvm:', 'cisco_anyconnect:'],
  ),
  p(
    'xdr',
    'XDR',
    'Cross-domain detection',
    'security',
    'Detection and response',
    ['cisco_xdr'],
    ['cisco:xdr:'],
  ),
  p(
    'secure_endpoint',
    'Secure Endpoint',
    'EDR, Malware Analytics',
    'security',
    'Detection and response',
    ['cisco_secure_endpoint', 'cisco_secure_malware_analytics'],
    ['cisco:se', 'cisco:sma:'],
  ),
  p(
    'secure_email',
    'Secure Email',
    'Email gateway and threat defense',
    'security',
    'Detection and response',
    ['cisco_secure_email', 'cisco_email_threat_defense'],
    ['cisco:esa', 'cisco:etd'],
  ),
  p(
    'sna',
    'Secure Network Analytics',
    'Flow analytics',
    'security',
    'Detection and response',
    ['cisco_secure_network_analytics'],
    ['cisco:sna', 'stealthwatch:'],
  ),
  p(
    'ai_defense',
    'AI Defense',
    'AI application security',
    'security',
    'Detection and response',
    ['cisco_ai_defense'],
    ['cisco:ai:defense'],
  ),
  p(
    'cyber_vision',
    'Cyber Vision',
    'OT visibility',
    'security',
    'OT security',
    ['cisco_cyber_vision'],
    ['cisco:cybervision', 'cisco:cyber_vision', 'cisco:cyber-vision'],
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
    ['cisco:ucs', 'ucsm:', 'cisco:infraops', 'ta_cisco_ucs', 'cisco:intersight'],
  ),
  p(
    'hyperflex',
    'HyperFlex',
    'Hyperconverged infrastructure',
    'compute',
    'Servers',
    ['cisco_hyperflex'],
    ['cisco:hyperflex', 'hyperflex:'],
  ),

  p(
    'thousandeyes',
    'ThousandEyes',
    'Internet and SaaS paths',
    'observability',
    'Experience and applications',
    ['cisco_thousandeyes'],
    ['cisco:thousandeyes', 'ciscothousandeyes:', 'thousandeyes'],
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
    'On-premises calling, Unity voicemail, IM and Presence',
    'collaboration',
    'Meetings and calling',
    ['cisco_ucm', 'cisco_unity', 'cisco_imp'],
    [
      'cisco:ucm',
      'cisco:cucm',
      'cisco:cdr',
      'cisco_cdr',
      'cisco:voip:',
      'ciscoucm:',
      'cucm_cdr',
      'cucm_cmr',
      'cisco:unity',
      'cisco:cuc',
      'cisco:imp',
      'cisco:cup',
    ],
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
