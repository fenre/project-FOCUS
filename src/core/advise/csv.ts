// The plan as CSV, out and back in (D-035). Column names and status values follow UCL
// (uc_id, status: not_started | implemented), so a FOCUS file joins with UCL's own exports.

import { decodeInputs, type PlanInputs } from './link';

export const STATUS = { done: 'implemented', todo: 'not_started' } as const;

export function toCsv(rows: string[][]): string {
  const esc = (v: string) => (/[",;\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return rows.map((r) => r.map(esc).join(',')).join('\r\n');
}

/** RFC 4180, with the delimiter read from the header line: Excel in Norway saves with ";". */
export function parseCsv(text: string): string[][] {
  const t = text.startsWith('\uFEFF') ? text.slice(1) : text;
  const head = t.split(/\r?\n/, 1)[0] ?? '';
  const delim = [';', '\t'].find((d) => head.split(d).length > head.split(',').length) ?? ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (t[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') {
      quoted = true;
    } else if (c === delim) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += c;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const DONE = /^(implemented|done|yes|y|x|ja|true|1)$/i;

export interface PlanFile {
  /** From the plan_link column. Null for a file that only carries statuses (e.g. a UCL export). */
  inputs: PlanInputs | null;
  catalog?: string;
  /** Use case id (without "UC-") → done. Only ids the file names. */
  status: Record<string, boolean>;
}

export function readPlanFile(text: string): PlanFile | { error: string } {
  const [header, ...rows] = parseCsv(text);
  const col = (name: string) => (header ?? []).findIndex((h) => h.trim().toLowerCase() === name);
  const id = col('uc_id');
  const st = col('status');
  if (id < 0 || st < 0) return { error: 'The file needs a "uc_id" and a "status" column.' };
  const status: Record<string, boolean> = {};
  for (const r of rows) {
    const uc = (r[id] ?? '').trim().replace(/^UC-/i, '');
    if (/^\d+(\.\d+)+$/.test(uc)) status[uc] = DONE.test((r[st] ?? '').trim());
  }
  if (!Object.keys(status).length) return { error: 'No use case ids found in the "uc_id" column.' };
  const link = col('plan_link') >= 0 ? (rows[0]?.[col('plan_link')] ?? '') : '';
  const search = link.includes('?') ? link.slice(link.indexOf('?')) : '';
  return {
    inputs: decodeInputs(search),
    catalog: new URLSearchParams(search).get('v') ?? undefined,
    status,
  };
}
