// Taking the plan away and bringing it back (D-034, D-035): link, CSV out, CSV in, and the notes they leave.

import { useRef, useState } from 'preact/hooks';
import { ENDPOINTS } from '../../core/catalog/config';
import type { Phase } from '../../core/advise/advise';
import { STATUS, toCsv } from '../../core/advise/csv';
import { EFFORT, PHASE_COPY, TYPE_PLAIN } from '../../core/advise/plain';
import { valueFor } from '../../core/advise/value';
import { done } from '../../state/progress';
import { catalog, details, imported, importPlan, madeWith } from '../../state/store';
import { Banner, Button } from '../../ui/primitives';
import { searchFor, searchNote } from './search';
import { youNeed } from './stepText';

export function CopyLink() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', location.href);
    }
  };
  return (
    <Button variant="outlined" icon="copy" onClick={copy}>
      {copied ? 'Link copied' : 'Copy link to this plan'}
    </Button>
  );
}

const COLUMNS = [
  'uc_id',
  'phase',
  'step',
  'title',
  'status',
  'effort',
  'answers',
  'you_need',
  'search_note',
  'builds_on',
  'business_value',
  'operational_value',
  'value_source',
  'catalog_link',
  'plan_link',
];

/** One row per step. Column names and status values follow UCL (D-035). */
export function planRows(phases: Phase[]): string[][] {
  const steps = phases.flatMap((p, i) =>
    p.steps.map((s) => ({ s, phase: `${i + 1} ${PHASE_COPY[p.id].title}` })),
  );
  const n = new Map(steps.map(({ s }, i) => [s.id, i + 1]));
  return [
    COLUMNS,
    ...steps.map(({ s, phase }) => {
      const det = details.value[s.id]?.data;
      const choice = searchFor(s.productId, det);
      const v = valueFor(s.monitoringType, det?.outcome);
      return [
        `UC-${s.id}`,
        phase,
        String(n.get(s.id)),
        s.title,
        done.value[s.id] ? STATUS.done : STATUS.todo,
        EFFORT[s.difficulty].label,
        s.monitoringType
          .map((t) => TYPE_PLAIN[t])
          .filter(Boolean)
          .join('; '),
        youNeed(s, det, choice),
        searchNote(choice, s.productId),
        s.buildsOn ? `Step ${n.get(s.buildsOn.id) ?? ''}` : '',
        v.business,
        v.operational,
        v.source,
        ENDPOINTS.page(s.id),
        location.href,
      ];
    }),
  ];
}

export function ExportCsv({ phases }: { phases: Phase[] }) {
  const save = () => {
    // BOM so Excel reads UTF-8; comma like UCL's exports.
    const blob = new Blob(['﻿' + toCsv(planRows(phases))], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `monitoring-plan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <Button variant="outlined" icon="download" onClick={save}>
      Download CSV
    </Button>
  );
}

export function ImportCsv({ label = 'Import CSV' }: { label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button variant="outlined" icon="upload" onClick={() => input.current?.click()}>
        {label}
      </Button>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        hidden
        aria-label="Plan file (CSV)"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          if (f) void importPlan(f);
          e.currentTarget.value = '';
        }}
      />
    </>
  );
}

/** What the import did, and what didn't fit: done steps in the file that aren't in this plan. */
export function ImportNote({ stepIds }: { stepIds: string[] }) {
  const r = imported.value;
  if (!r) return null;
  if ('error' in r) return <Banner tone="error">Couldn't import the file: {r.error}</Banner>;
  const inPlan = new Set(stepIds);
  const ids = Object.keys(r.status);
  const doneHere = ids.filter((id) => r.status[id] && inPlan.has(id)).length;
  const lost = ids.filter((id) => r.status[id] && !inPlan.has(id));
  return (
    <Banner tone={lost.length ? 'warning' : 'info'}>
      Imported {r.name}: {doneHere} {doneHere === 1 ? 'step' : 'steps'} marked done.
      {lost.length > 0 &&
        ` ${lost.length} done ${lost.length === 1 ? 'step is' : 'steps are'} no longer in this plan: ${lost.map((id) => `UC-${id}`).join(', ')}.`}
    </Banner>
  );
}

/** A linked or imported plan made with an older catalog may differ from what it was. Say so; don't guess. */
export function VersionNote() {
  const then = madeWith.value;
  const now = catalog.value.version;
  if (!then || !now || then === now) return null;
  return (
    <Banner tone="info">
      This plan was made with catalog {then}. The catalog is now {now}, so some steps may have changed.
    </Banner>
  );
}

export function NextStep() {
  return (
    <aside class="nextstep">
      <h2>Take it with you</h2>
      <p>
        Download the plan as CSV to track it in Excel or import it into your task tool. Bring the file back
        here any time: Import puts the plan, and what's done, back in place. The link opens the same plan, and
        Print gives you a PDF.
      </p>
      <p class="nextstep__note">
        Ticking "Done" here is saved in this browser only. The CSV carries it anywhere.
      </p>
    </aside>
  );
}
