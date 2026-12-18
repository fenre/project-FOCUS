// Whose data a sourcetype is (D-043). Products bring their own prefixes (products.ts); this list covers vendors
// FOCUS does not offer as products yet. It only labels a search ("Not written yet" for your product) or an add-on
// ("for other equipment"); nothing is excluded, hidden or ranked by it.

import { PRODUCTS, type Product } from './products';

export const VENDOR_SOURCETYPE_PREFIXES: Readonly<Record<string, readonly string[]>> = {
  'Palo Alto Networks': ['pan:'],
  Fortinet: ['fgt', 'fortigate'],
  Juniper: ['juniper', 'junos'],
  Arista: ['arista'],
  'Check Point': ['checkpoint', 'cp_log'],
  'Nozomi Networks': ['nozomi'],
  Claroty: ['claroty'],
  'HPE Aruba': ['aruba'],
  F5: ['f5:'],
  Zscaler: ['zscaler'],
  Netskope: ['netskope'],
};

/** How each vendor is named in add-on titles. Labels only, like the prefixes. */
export const VENDOR_NAME_PATTERNS: Readonly<Record<string, RegExp>> = {
  Cisco: /\bcisco\b|\bmeraki\b|\bthousandeyes\b/i,
  'Palo Alto Networks': /\bpalo alto\b/i,
  Fortinet: /\bforti/i,
  Juniper: /\bjuniper\b/i,
  Arista: /\barista\b/i,
  'Check Point': /\bcheck ?point\b/i,
  'Nozomi Networks': /\bnozomi\b/i,
  Claroty: /\bclaroty\b/i,
  'HPE Aruba': /\baruba\b/i,
  F5: /\bf5\b/i,
  Zscaler: /\bzscaler\b/i,
  Netskope: /\bnetskope\b/i,
};

/** The vendor an add-on's name names, or undefined for a generic add-on (TA-user-agents, CIM...). */
export function vendorOfName(name: string): string | undefined {
  for (const [vendor, re] of Object.entries(VENDOR_NAME_PATTERNS)) if (re.test(name)) return vendor;
  return undefined;
}

const matches = (s: string, prefixes: readonly string[]) => prefixes.some((pre) => s.startsWith(pre));

/** The vendor whose data a lower-cased sourcetype is, or undefined for generic data (syslog, netflow, snmp...). */
export function vendorOfSourcetype(
  sourcetype: string,
  selected: readonly Product[] = [],
): string | undefined {
  for (const p of selected) if (matches(sourcetype, p.sourcetypePrefixes)) return p.vendor;
  for (const p of PRODUCTS) if (matches(sourcetype, p.sourcetypePrefixes)) return p.vendor;
  for (const [vendor, prefixes] of Object.entries(VENDOR_SOURCETYPE_PREFIXES))
    if (matches(sourcetype, prefixes)) return vendor;
  return undefined;
}
