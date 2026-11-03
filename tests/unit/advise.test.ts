import { describe, expect, it } from 'vitest';
import { advise } from '../../src/core/advise/advise';
import { FW, makeIndex, uc } from './fixtures';

describe('advise (D-031)', () => {
  const index = makeIndex(
    [
      uc('7.1.1', {
        equipmentModels: ['cisco_asa'],
        monitoringType: ['Availability'],
        wave: 'crawl',
        difficulty: 'beginner',
      }),
      uc('7.1.2', {
        equipmentModels: ['cisco_asa'],
        monitoringType: ['Security'],
        wave: 'crawl',
        difficulty: 'beginner',
        criticality: 'critical',
      }),
      uc('7.1.3', {
        equipmentModels: ['cisco_asa'],
        monitoringType: ['Change'],
        wave: 'crawl',
        difficulty: 'intermediate',
      }),
      uc('7.1.4', {
        equipmentModels: ['cisco_asa'],
        monitoringType: ['Security'],
        wave: 'walk',
        difficulty: 'intermediate',
        prerequisiteUseCases: ['UC-7.1.1'],
      }),
      uc('7.1.5', {
        equipmentModels: ['cisco_asa'],
        monitoringType: ['Security'],
        wave: 'run',
        difficulty: 'advanced',
      }),
    ],
    { 'cisco:asa': ['7.1.1', '7.1.2', '7.1.3', '7.1.4', '7.1.5'] },
  );
  const a = advise(index, { products: [FW], goal: 'threats', maturity: 'new' });

  it('puts foundations first, even when the goal is threats', () => {
    const p1 = a.phases[0]!;
    expect(p1.id).toBe('visibility');
    expect(p1.steps.slice(0, 2).every((s) => s.foundation)).toBe(true);
  });
  it('orders phases visibility → ahead → further and never repeats a step', () => {
    const ids = a.phases.flatMap((p) => p.steps.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(a.phases.map((p) => p.id)).toEqual(
      ['visibility', 'ahead', 'further'].filter((id) => a.phases.some((p) => p.id === id)),
    );
    const run = a.phases.flatMap((p) => p.steps).find((s) => s.id === '7.1.5');
    expect(run?.phase).toBe('further');
  });
  it('says what a step builds on: a prerequisite before shared data', () => {
    const s = a.phases.flatMap((p) => p.steps).find((x) => x.id === '7.1.4')!;
    expect(s.buildsOn).toEqual({ id: '7.1.1', why: 'prerequisite' });
  });
});

describe('valueFor (D-033)', () => {
  it('uses the catalog outcome when trusted, a confident draft as draft, else a marked placeholder', async () => {
    const { valueFor } = await import('../../src/core/advise/value');
    expect(valueFor(['Availability']).source).toBe('placeholder');
    expect(valueFor(['Nope']).business).toBe('Value to be described');
    expect(valueFor(['Fault'], { statement: 'X.', source: 'business-value' })).toMatchObject({
      business: 'X.',
      source: 'catalog',
    });
    expect(valueFor(['Fault'], { statement: 'Y.', source: 'ai-best-effort', confidence: 'low' }).source).toBe(
      'placeholder',
    );
    expect(
      valueFor(['Fault'], { statement: 'Z.', source: 'ai-best-effort', confidence: 'high' }).source,
    ).toBe('draft');
  });
});

describe('plan link (iteration 07)', () => {
  it('round-trips inputs and rejects anything incomplete or unknown', async () => {
    const { encodeInputs, decodeInputs } = await import('../../src/core/advise/link');
    const i = { productIds: ['catalyst_sw', 'meraki'], goal: 'run' as const, maturity: 'new' as const };
    expect(decodeInputs(encodeInputs(i))).toEqual(i);
    expect(decodeInputs('p=meraki&g=nope&m=new')).toBeNull();
    expect(decodeInputs('g=run&m=new')).toBeNull();
    expect(decodeInputs('p=<script>&g=run&m=new')).toBeNull();
  });
});

describe('plan CSV (D-035)', () => {
  it('writes and reads back a plan file, in UCL column names', async () => {
    const { toCsv, readPlanFile } = await import('../../src/core/advise/csv');
    const csv = toCsv([
      ['uc_id', 'title', 'status', 'plan_link'],
      [
        'UC-5.1.1',
        'Interface "down", alerts; fast',
        'implemented',
        'https://x/plan?p=meraki&g=run&m=new&v=8.26.0',
      ],
      ['UC-5.1.2', 'Uplink', 'not_started', ''],
    ]);
    const r = readPlanFile('﻿' + csv);
    expect(r).toEqual({
      inputs: { productIds: ['meraki'], goal: 'run', maturity: 'new' },
      catalog: '8.26.0',
      status: { '5.1.1': true, '5.1.2': false },
    });
  });
  it('reads a file Excel saved with semicolons, and lenient done values', async () => {
    const { readPlanFile } = await import('../../src/core/advise/csv');
    const r = readPlanFile('Title;UC_ID;Status\r\n"A; b";5.1.1;Ja\r\nC;UC-5.1.2;\r\n');
    expect(r).toEqual({ inputs: null, catalog: undefined, status: { '5.1.1': true, '5.1.2': false } });
  });
  it('explains a file it cannot use', async () => {
    const { readPlanFile } = await import('../../src/core/advise/csv');
    expect(readPlanFile('id,done\n1,yes')).toHaveProperty('error');
    expect(readPlanFile('uc_id,status\nhello,yes')).toHaveProperty('error');
  });
});
