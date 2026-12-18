import { describe, expect, it } from 'vitest';
import { mapDetail } from '../../src/core/catalog/detail';
import { addonsNeeded, chooseSearch, splSourcetypes } from '../../src/core/catalog/variant';
import { vendorOfName } from '../../src/core/taxonomy/vendors';
import { FW, NAC, PAN } from './fixtures';

describe('mapDetail (abbreviated keys → named fields)', () => {
  it('maps known keys and never exposes internal quality-gate keys', () => {
    const d = mapDetail({
      id: 'UC-9.9.9',
      shortId: '9.9.9',
      title: 'Synthetic title',
      subcategory: { id: '9.9', name: 'Synthetic sub' },
      fields: {
        n: 'Synthetic name',
        ge: 'Plain words.',
        q: 'index=synthetic',
        qs: '| tstats count',
        c: 'high',
        _qg: ['x'],
        _qs: 1,
      },
    });
    expect(d.title).toBe('Synthetic name');
    expect(d.plainLanguage).toBe('Plain words.');
    expect(d.spl).toBe('index=synthetic');
    expect(d.splAccelerated).toBe('| tstats count');
    expect(d.subcategoryName).toBe('Synthetic sub');
    expect(JSON.stringify(d)).not.toContain('_qg');
  });

  it('hides empty fields instead of crashing', () => {
    const d = mapDetail({ id: '9.9.8', title: 'Synthetic', fields: { q: '   ', kfp: '' } });
    expect(d.id).toBe('UC-9.9.8');
    expect(d.spl).toBeUndefined();
    expect(d.knownFalsePositives).toBeUndefined();
  });
});

describe('mapOutcome (oc, D-021)', () => {
  it('reads the short keys and treats an unknown source as an AI draft', async () => {
    const { mapOutcome } = await import('../../src/core/catalog/detail');
    const o = mapOutcome({ s: 'Synthetic outcome.', r: 'Synthetic team', vt: 'cost', src: 'whatever' });
    expect(o).toEqual({
      statement: 'Synthetic outcome.',
      ownerRole: 'Synthetic team',
      valueType: 'cost',
      source: 'ai-best-effort',
      confidence: undefined,
    });
    expect(mapOutcome({ s: '  ' })).toBeUndefined();
    expect(mapOutcome('nope')).toBeUndefined();
  });
});

describe('draft variants and labels (qv, D-043)', () => {
  const det = mapDetail({
    id: 'UC-9.9.7',
    title: 'Synthetic',
    fields: {
      q: 'index=x sourcetype="pan:config" | stats count',
      qv: [
        {
          model: 'cisco_asa',
          q: 'index=x sourcetype=cisco:asa',
          sourcetypes: ['cisco:asa'],
          status: 'draft',
          requiresSmeReview: true,
          splunkbaseAppId: 1,
        },
        { model: 'cisco_firepower', q: 'index=x sourcetype=cisco:ftd', sourcetypes: ['cisco:ftd'] },
        { q: 'no model' },
      ],
    },
  });
  const plain = (q: string) => mapDetail({ id: 'UC-9.9.6', title: 'S', fields: { q } });

  it('maps qv and drops items without a model', () => {
    expect(det.variants.map((v) => v.model)).toEqual(['cisco_asa', 'cisco_firepower']);
    expect(det.variants[0]).toMatchObject({ status: 'draft', needsReview: true, splunkbaseAppId: 1 });
  });

  it('shows the first draft matching the product, in catalog order', () => {
    const c = chooseSearch(det, FW);
    expect(c.kind === 'variant' && c.variant.model).toBe('cisco_asa');
  });

  it("shows a vendor's own search unlabelled", () => {
    expect(chooseSearch(det, PAN).kind).toBe('default');
  });

  it('labels "not written yet" when the search reads only other vendors and no draft fits', () => {
    expect(chooseSearch(det, NAC).kind).toBe('none');
    expect(chooseSearch(plain('sourcetype=fgt_traffic'), FW).kind).toBe('none');
  });

  it('leaves generic and mixed searches unlabelled', () => {
    expect(chooseSearch(plain('sourcetype=syslog | stats count'), FW).kind).toBe('default');
    expect(chooseSearch(plain('sourcetype IN (cisco:asa, pan:traffic)'), FW).kind).toBe('default');
    expect(chooseSearch(plain('| tstats count from datamodel=Change'), FW).kind).toBe('default');
  });

  it('reads sourcetypes from SPL', () => {
    expect(splSourcetypes('sourcetype IN ("cisco:asa", fgt_traffic*) OR sourcetype="pan:config"')).toEqual([
      'pan:config',
      'cisco:asa',
      'fgt_traffic',
    ]);
  });

  it('lists every add-on and labels the ones for other equipment (updates D-032)', () => {
    const withTa = { ...det, primaryAddon: { id: 2, name: 'Synthetic Palo Alto add-on', url: 'u' } };
    const names = (id: number) => (id === 1 ? 'Synthetic Cisco ASA add-on' : undefined);
    expect(addonsNeeded(withTa, FW, chooseSearch(withTa, FW), names)).toEqual([
      {
        id: 1,
        name: 'Synthetic Cisco ASA add-on',
        url: 'https://splunkbase.splunk.com/app/1',
        otherEquipment: false,
      },
      { id: 2, name: 'Synthetic Palo Alto add-on', url: 'u', otherEquipment: true },
    ]);
    expect(addonsNeeded(withTa, PAN, chooseSearch(withTa, PAN))).toEqual([
      { id: 2, name: 'Synthetic Palo Alto add-on', url: 'u', otherEquipment: false },
    ]);
    const generic = { ...plain('sourcetype=fgt_traffic'), primaryAddon: { name: 'Synthetic lookup add-on' } };
    expect(addonsNeeded(generic, FW, chooseSearch(generic, FW))).toEqual([
      { name: 'Synthetic lookup add-on', otherEquipment: true },
    ]);
    const neutral = { ...plain('sourcetype=syslog'), primaryAddon: { name: 'Synthetic lookup add-on' } };
    expect(addonsNeeded(neutral, FW, chooseSearch(neutral, FW))[0]?.otherEquipment).toBe(false);
  });

  it('names vendors in add-on titles, and none in generic ones', () => {
    expect(vendorOfName('Splunk Add-on for Cisco ASA')).toBe('Cisco');
    expect(vendorOfName('Splunk Add-on for Palo Alto')).toBe('Palo Alto Networks');
    expect(vendorOfName('Fortinet FortiGate Add-On for Splunk')).toBe('Fortinet');
    expect(vendorOfName('TA-user-agents')).toBeUndefined();
  });
});
