import { describe, expect, it } from 'vitest';
import { mapDetail } from '../../src/core/catalog/detail';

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
