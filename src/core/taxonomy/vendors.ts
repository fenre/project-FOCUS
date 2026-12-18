// Whose data a sourcetype is (D-043). Products bring their own prefixes (products.ts); this list covers vendors
// FOCUS does not offer as products yet. It says only whose data a search reads, never that a vendor is unwanted:
// the plan rule compares it with the customer's selection.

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
