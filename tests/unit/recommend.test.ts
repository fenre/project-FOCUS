import { describe, expect, it } from 'vitest';
import { candidatesFor, candidatesForProduct, recommend } from '../../src/core/recommend/engine';
import { FW, NAC, PAN, WIFI, makeIndex, uc } from './fixtures';

describe('candidates (HANDOVER 6.2, D-043)', () => {
  it('trusts the catalog tag: a tagged use case is a candidate whatever sourcetype it reads', () => {
    const index = makeIndex(
      [
        uc('1.1.1', { equipmentModels: ['cisco_firepower'] }),
        uc('1.1.2', { equipmentModels: ['cisco_firepower'] }),
        uc('1.1.3', { equipmentModels: ['paloalto_pan_firewall'] }),
      ],
      { 'cisco:sfw:estreamer': ['1.1.1'], 'cisco:asa': ['1.1.2'], 'pan:threat': ['1.1.3'] },
    );
    expect(candidatesForProduct(index, FW)).toEqual(['1.1.1', '1.1.2']);
    const r = recommend(index, { products: [FW], goal: 'threats', maturity: 'new' });
    expect(r.candidateCount).toBe(2);
  });

  it('excludes use cases with an empty wave', () => {
    const index = makeIndex([uc('2.1.1', { equipmentModels: ['cisco_asa'], wave: '' })], {
      'cisco:asa': ['2.1.1'],
    });
    expect(candidatesForProduct(index, FW)).toEqual([]);
  });

  it('excludes category 25 (personal and hobby)', () => {
    const index = makeIndex([uc('25.1.1', { equipmentModels: ['cisco_asa'] })], { 'cisco:asa': ['25.1.1'] });
    expect(candidatesForProduct(index, FW)).toEqual([]);
  });
});

describe('the search reads the selection (D-043)', () => {
  const index = makeIndex(
    [
      uc('3.1.1', { equipmentModels: ['cisco_firepower'] }),
      uc('3.1.2', { equipmentModels: ['cisco_firepower'] }),
      uc('3.1.3', { equipmentModels: ['cisco_firepower'] }),
      uc('3.1.4', { equipmentModels: ['cisco_firepower'] }),
      uc('3.1.5', { equipmentModels: ['cisco_firepower', 'paloalto_pan_firewall'] }),
      uc('3.1.6', { equipmentModels: ['paloalto_pan_firewall'] }),
      uc('3.1.7', { equipmentModels: ['paloalto_pan_firewall'] }),
    ],
    {
      'pan:threat': ['3.1.1', '3.1.2', '3.1.5', '3.1.6'],
      'cisco:asa': ['3.1.2', '3.1.5', '3.1.7'],
      netflow: ['3.1.1', '3.1.3'],
    },
  );
  const ids = (products: Parameters<typeof candidatesFor>[1]) =>
    [...candidatesFor(index, products).keys()].sort();

  it('leaves out a tagged use case whose search reads only an unselected vendor', () => {
    expect(ids([FW])).toEqual(['3.1.2', '3.1.3', '3.1.4', '3.1.5']);
  });

  it('is relative to the selection: the same data is right for its own vendor', () => {
    expect(ids([PAN])).toEqual(['3.1.5', '3.1.6']);
    expect(ids([FW, PAN])).toEqual(['3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5', '3.1.6', '3.1.7']);
  });

  it('waits for the draft display when the catalog has a draft search for a selected model', () => {
    const drafts = makeIndex(
      [
        uc('3.2.1', { equipmentModels: ['cisco_firepower'], variantModels: ['cisco_firepower'] }),
        uc('3.2.2', { equipmentModels: ['cisco_firepower'], variantModels: ['cisco_meraki'] }),
      ],
      { 'cisco:ftd': ['3.2.1', '3.2.2'] },
    );
    expect([...candidatesFor(drafts, [FW]).keys()]).toEqual(['3.2.2']);
  });

  it("never ranks a vendor's own searches down", () => {
    const pan = recommend(index, { products: [PAN], goal: 'threats', maturity: 'new' });
    const fw = recommend(index, { products: [FW], goal: 'threats', maturity: 'new' });
    const score = (r: typeof pan, id: string) => [...r.top, ...r.next].find((x) => x.id === id)!.score;
    expect(score(pan, '3.1.6')).toBe(score(fw, '3.1.4'));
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
