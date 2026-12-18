// Synthetic, hand-written fixtures. NOT catalog data (D-006). Ids and titles are obviously fake.

import { buildIndex } from '../../src/core/catalog/index';
import type { ThinUseCase } from '../../src/core/catalog/types';
import type { Product } from '../../src/core/taxonomy/products';

export function uc(id: string, over: Partial<ThinUseCase> = {}): ThinUseCase {
  return {
    id,
    title: `Synthetic use case ${id}`,
    value: 'Synthetic value.',
    criticality: 'high',
    difficulty: 'intermediate',
    wave: 'crawl',
    monitoringType: ['Security'],
    splunkPillar: 'security',
    equipment: ['cisco'],
    equipmentModels: [],
    prerequisiteUseCases: [],
    app: [],
    sb: [],
    cimModels: [],
    ...over,
  };
}

export function makeIndex(ucs: ThinUseCase[], sourcetypes: Record<string, string[]>) {
  return buildIndex(
    {
      apiVersion: 'v1',
      catalogueVersion: '0.0.0-test',
      generatedAt: '2000-01-01T00:00:00Z',
      useCaseCount: ucs.length,
      useCases: ucs,
    },
    { apiVersion: 'v1', catalogueVersion: '0.0.0-test', sourcetypes },
  );
}

export const FW: Product = {
  vendor: 'Cisco',
  id: 'fw',
  label: 'Test Firewall',
  sublabel: '',
  domain: 'security',
  group: 'g',
  models: ['cisco_firepower', 'cisco_asa'],
  sourcetypePrefixes: ['cisco:asa', 'cisco:ftd', 'cisco:firepower'],
};
export const NAC: Product = {
  vendor: 'Cisco',
  id: 'nac',
  label: 'Test NAC',
  sublabel: '',
  domain: 'security',
  group: 'g',
  models: ['cisco_ise'],
  sourcetypePrefixes: ['cisco:ise'],
};
export const WIFI: Product = {
  vendor: 'Cisco',
  id: 'wifi',
  label: 'Test Wireless',
  sublabel: '',
  domain: 'networking',
  group: 'g',
  models: ['cisco_meraki'],
  sourcetypePrefixes: ['meraki'],
};
export const PAN: Product = {
  vendor: 'Palo Alto Networks',
  id: 'pan',
  label: 'Test Palo Alto firewall',
  sublabel: '',
  domain: 'security',
  group: 'g',
  models: ['paloalto_pan_firewall'],
  sourcetypePrefixes: ['pan:'],
};
