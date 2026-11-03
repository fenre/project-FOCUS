import { describe, expect, it } from 'vitest';
import { candidatesForProduct, recommend } from '../../src/core/recommend/engine';
import { FW, NAC, WIFI, makeIndex, uc } from './fixtures';

describe('tag safeguard (HANDOVER 6.2, D-014)', () => {
  it('excludes a use case tagged for the product whose only sourcetype is another vendor', () => {
    const index = makeIndex(
      [
        uc('1.1.1', { equipmentModels: ['cisco_firepower'] }),
        uc('1.1.2', { equipmentModels: ['cisco_firepower'] }),
      ],
      { 'pan:threat': ['1.1.1'], 'cisco:asa': ['1.1.2'] },
    );
    const c = candidatesForProduct(index, FW);
    expect(c.included).toEqual(['1.1.2']);
    expect(c.excluded).toEqual(['1.1.1']);
    const r = recommend(index, { products: [FW], goal: 'threats', maturity: 'new' });
    expect(r.top.map((x) => x.id)).toEqual(['1.1.2']);
    expect(r.excludedCount).toBe(1);
  });

  it('excludes use cases with an empty wave', () => {
    const index = makeIndex([uc('2.1.1', { equipmentModels: ['cisco_asa'], wave: '' })], {
      'cisco:asa': ['2.1.1'],
    });
    expect(candidatesForProduct(index, FW).included).toEqual([]);
  });

  it('excludes category 25 (personal and hobby)', () => {
    const index = makeIndex([uc('25.1.1', { equipmentModels: ['cisco_asa'] })], { 'cisco:asa': ['25.1.1'] });
    expect(candidatesForProduct(index, FW).included).toEqual([]);
  });
});

describe('vendorFocus (D-016)', () => {
  it('ranks a mixed-vendor search below an otherwise equal Cisco-only search', () => {
    const index = makeIndex(
      [
        uc('3.1.1', { equipmentModels: ['cisco_firepower'] }),
        uc('3.1.2', { equipmentModels: ['cisco_asa', 'paloalto_pan_firewall'] }),
      ],
      { 'cisco:firepower:alert': ['3.1.1'], 'pan:threat': ['3.1.1'], 'cisco:asa': ['3.1.2'] },
    );
    const r = recommend(index, { products: [FW], goal: 'threats', maturity: 'new' });
    expect(r.top.map((x) => x.id)).toEqual(['3.1.2', '3.1.1']);
    // Penalised on sourcetypes only: 3.1.2 is tagged Palo Alto too, but its search is pure Cisco.
    expect(r.top[0]!.score).toBeGreaterThan(r.top[1]!.score);
  });
});

describe('determinism and ordering', () => {
  const ucs = [
    uc('4.1.1', { equipmentModels: ['cisco_asa'], criticality: 'critical' }),
    uc('4.1.2', { equipmentModels: ['cisco_asa'], criticality: 'critical' }),
    uc('4.1.3', { equipmentModels: ['cisco_asa'], criticality: 'critical' }),
    uc('4.2.1', { equipmentModels: ['cisco_ise'], criticality: 'high' }),
    uc('4.3.1', { equipmentModels: ['cisco_meraki'], criticality: 'medium' }),
    uc('4.1.4', { equipmentModels: ['cisco_asa'], criticality: 'low', monitoringType: ['Performance'] }),
  ];
  const sts = {
    'cisco:asa': ['4.1.1', '4.1.2', '4.1.3', '4.1.4'],
    'cisco:ise:syslog': ['4.2.1'],
    meraki: ['4.3.1'],
  };

  it('returns the same result for the same input', () => {
    const index = makeIndex(ucs, sts);
    const input = { products: [FW, NAC], goal: 'threats' as const, maturity: 'new' as const };
    expect(recommend(index, input)).toEqual(recommend(index, input));
  });

  it('gives each selected product a slot in the top three before filling by score', () => {
    const index = makeIndex(ucs, sts);
    const r = recommend(index, { products: [FW, NAC, WIFI], goal: 'threats', maturity: 'new' });
    expect(new Set(r.top.map((x) => x.productId))).toEqual(new Set(['fw', 'nac', 'wifi']));
    expect(r.top).toHaveLength(3);
    expect(r.next.map((x) => x.id)).toEqual(['4.1.2', '4.1.3', '4.1.4']);
  });

  it('with one product, takes the top scores and breaks ties by id', () => {
    const index = makeIndex(ucs, sts);
    const r = recommend(index, { products: [FW], goal: 'threats', maturity: 'new' });
    expect(r.top.map((x) => x.id)).toEqual(['4.1.1', '4.1.2', '4.1.3']);
  });

  it('drops live use cases and keeps the rest in order', () => {
    const index = makeIndex(ucs, sts);
    const r = recommend(index, {
      products: [FW],
      goal: 'threats',
      maturity: 'new',
      progress: { '4.1.1': 'live' },
    });
    expect(r.top.map((x) => x.id)).toEqual(['4.1.2', '4.1.3', '4.1.4']);
  });
});

describe('prerequisites', () => {
  it('moves a candidate prerequisite ahead of the use case that needs it', () => {
    const index = makeIndex(
      [
        uc('5.1.1', {
          equipmentModels: ['cisco_asa'],
          criticality: 'critical',
          prerequisiteUseCases: ['5.1.2'],
        }),
        uc('5.1.2', { equipmentModels: ['cisco_asa'], criticality: 'low', monitoringType: ['Inventory'] }),
      ],
      { 'cisco:asa': ['5.1.1', '5.1.2'] },
    );
    const r = recommend(index, { products: [FW], goal: 'threats', maturity: 'new' });
    expect(r.top.map((x) => x.id)).toEqual(['5.1.2', '5.1.1']);
    expect(r.top[0]!.reasons).toContainEqual({ kind: 'prerequisite', forId: '5.1.1' });
    expect(r.top[0]!.reasons).toContainEqual({ kind: 'unlocks', count: 1 });
  });
});

describe('reasons come only from data', () => {
  it('reports goal, criticality, wave, difficulty and feed reach', () => {
    const index = makeIndex(
      [
        uc('6.1.1', { equipmentModels: ['cisco_asa'], criticality: 'critical', difficulty: 'beginner' }),
        uc('6.1.2', { equipmentModels: ['cisco_asa'] }),
      ],
      { 'cisco:asa': ['6.1.1', '6.1.2'] },
    );
    const r = recommend(index, { products: [FW], goal: 'threats', maturity: 'new' });
    expect(r.top[0]!.reasons).toEqual([
      { kind: 'goal', goal: 'threats' },
      { kind: 'criticality', value: 'critical' },
      { kind: 'wave', value: 'crawl' },
      { kind: 'difficulty', value: 'beginner' },
      { kind: 'feed', sourcetype: 'cisco:asa', count: 2 },
    ]);
  });
});
