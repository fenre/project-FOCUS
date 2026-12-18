// App state (signals) and the bridge to the catalog Worker.

import { computed, signal } from '@preact/signals';
import { fetchDetail, fetchJson } from '../core/catalog/client';
import { ENDPOINTS } from '../core/catalog/config';
import type { UseCaseDetail } from '../core/catalog/detail';
import type { Advice } from '../core/advise/advise';
import { readPlanFile } from '../core/advise/csv';
import { decodeInputs, encodeInputs, planLinkQuery, type PlanInputs } from '../core/advise/link';
import { loadProgress, mergeProgress } from './progress';
import { navigate, route } from './router';
import type { NeighborQuery, NeighborResult } from '../core/map/neighbors';
import type { Goal, Maturity, RecommendResult } from '../core/recommend/engine';
import { PRODUCT_BY_ID, type DomainId } from '../core/taxonomy/products';
import type { FromWorker, ToWorker } from '../worker/protocol';

// ---------- catalog ----------

export interface CatalogState {
  status: 'loading' | 'ready' | 'error';
  version?: string;
  generatedAt?: string;
  apiVersion?: string;
  counts?: Record<string, { count: number }>;
  error?: string;
  timings?: { fetchMs: number; parseAndIndexMs: number };
}

export const catalog = signal<CatalogState>({ status: 'loading' });

// ---------- guided start selection ----------

export const selectedProducts = signal<string[]>([]);
export const goal = signal<Goal | null>(null);
export const maturity = signal<Maturity>('new');
export const domain = signal<DomainId>('networking');
export const productQuery = signal('');

export const ready = computed(() => selectedProducts.value.length > 0 && goal.value !== null);

export function toggleProduct(id: string): void {
  const cur = selectedProducts.value;
  selectedProducts.value = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
}

// ---------- plan ----------

export interface PlanState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  result?: RecommendResult;
  error?: string;
  ms?: number;
  inputs?: { productIds: string[]; goal: Goal; maturity: Maturity };
}

export const plan = signal<PlanState>({ status: 'idle' });
export const selectedIndex = signal(0);

// ---------- details ----------

export interface DetailState {
  status: 'loading' | 'ready' | 'error';
  data?: UseCaseDetail;
  error?: string;
}
export const details = signal<Record<string, DetailState>>({});

export function loadDetail(shortId: string): void {
  const cur = details.value[shortId];
  if (cur && cur.status !== 'error') return;
  details.value = { ...details.value, [shortId]: { status: 'loading' } };
  fetchDetail(shortId)
    .then((data) => {
      details.value = { ...details.value, [shortId]: { status: 'ready', data } };
      if (data.variants.some((v) => v.splunkbaseAppId)) loadAppNames();
    })
    .catch((e: unknown) => {
      details.value = {
        ...details.value,
        [shortId]: { status: 'error', error: e instanceof Error ? e.message : String(e) },
      };
    });
}

/** Splunkbase app names from the catalog's index, loaded once, when a draft search first names an app id. */
export const appNames = signal<Record<number, string>>({});
let appNamesLoading = false;

function loadAppNames(): void {
  if (appNamesLoading) return;
  appNamesLoading = true;
  fetchJson<{ apps?: Record<string, { displayName?: string }> }>(ENDPOINTS.splunkbaseIndex)
    .then((f) => {
      const out: Record<number, string> = {};
      for (const [id, a] of Object.entries(f.apps ?? {})) if (a.displayName) out[Number(id)] = a.displayName;
      appNames.value = out;
    })
    .catch(() => {
      appNamesLoading = false;
    });
}

// ---------- worker bridge ----------

let worker: Worker | null = null;
let nextRequest = 1;
const pending = new Map<number, (msg: FromWorker) => void>();
let readyWaiters: (() => void)[] = [];

function onMessage(ev: MessageEvent<FromWorker>) {
  const msg = ev.data;
  switch (msg.type) {
    case 'manifest':
      catalog.value = {
        ...catalog.value,
        version: msg.version,
        generatedAt: msg.generatedAt,
        apiVersion: msg.apiVersion,
      };
      break;
    case 'ready':
      catalog.value = {
        ...catalog.value,
        status: 'ready',
        version: msg.version,
        counts: msg.counts,
        timings: msg.timings,
        error: undefined,
      };
      readyWaiters.forEach((f) => f());
      readyWaiters = [];
      break;
    case 'advice':
    case 'neighbors':
    case 'recommendation': {
      const cb = pending.get(msg.requestId);
      pending.delete(msg.requestId);
      cb?.(msg);
      break;
    }
    case 'error':
      if (msg.stage === 'catalog') catalog.value = { ...catalog.value, status: 'error', error: msg.message };
      if (
        (msg.stage === 'recommend' || msg.stage === 'neighbors' || msg.stage === 'advise') &&
        msg.requestId !== undefined
      ) {
        const cb = pending.get(msg.requestId);
        pending.delete(msg.requestId);
        cb?.(msg);
      }
      break;
  }
}

export function startCatalog(): void {
  if (!worker) {
    worker = new Worker(new URL('../worker/catalog.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = onMessage;
    worker.onerror = (e) => {
      catalog.value = { ...catalog.value, status: 'error', error: e.message || 'Worker failed to start' };
    };
  }
  catalog.value = { ...catalog.value, status: 'loading', error: undefined };
  post({ type: 'load' });
}

function post(msg: ToWorker) {
  worker?.postMessage(msg);
}

function whenCatalogReady(): Promise<void> {
  if (catalog.value.status === 'ready') return Promise.resolve();
  return new Promise((resolve) => readyWaiters.push(resolve));
}

export async function requestPlan(): Promise<void> {
  const g = goal.value;
  if (!g || selectedProducts.value.length === 0) return;
  const inputs = { productIds: [...selectedProducts.value], goal: g, maturity: maturity.value };
  plan.value = { status: 'loading', inputs };
  selectedIndex.value = 0;
  await whenCatalogReady();
  const requestId = nextRequest++;
  const msg = await new Promise<FromWorker>((resolve) => {
    pending.set(requestId, resolve);
    post({ type: 'recommend', requestId, ...inputs });
  });
  if (msg.type === 'recommendation') {
    plan.value = { status: 'ready', result: msg.result, ms: msg.ms, inputs };
    void requestAdvice(inputs);
    // The three visible use cases are fetched right away: their plain-language text shows on the cards.
    for (const r of msg.result.top) loadDetail(r.id);
  } else if (msg.type === 'error') {
    plan.value = { status: 'error', error: msg.message, inputs };
  }
}

export const productLabel = (id: string) => PRODUCT_BY_ID.get(id)?.label ?? id;

// ---------- map (the fabric) ----------

export type PlanView = 'advice' | 'map' | 'list';
/** The phased plan is the product (D-031): results open on it. The map is "see why", the list is the technical view. */
export const planView = signal<PlanView>('advice');
/** Set by "See it on the map": the map opens with this use case's thread selected. */
export const mapFocusRequest = signal<string | null>(null);

/** Asks the Worker what else runs through one brick. Answers come from the full index, which never leaves the Worker. */
export async function requestNeighbors(
  query: NeighborQuery,
  exclude: string[],
  limit = 500,
  preferProducts: string[] = [],
): Promise<NeighborResult | null> {
  await whenCatalogReady();
  const requestId = nextRequest++;
  const msg = await new Promise<FromWorker>((resolve) => {
    pending.set(requestId, resolve);
    post({ type: 'neighbors', requestId, query, exclude, limit, preferProducts });
  });
  return msg.type === 'neighbors' ? msg.result : null;
}

// ---------- the advisor (D-031) ----------

export interface AdviceState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  result?: Advice;
  ms?: number;
  error?: string;
}
export const advice = signal<AdviceState>({ status: 'idle' });

async function requestAdvice(inputs: {
  productIds: string[];
  goal: Goal;
  maturity: Maturity;
}): Promise<void> {
  advice.value = { status: 'loading' };
  await whenCatalogReady();
  const requestId = nextRequest++;
  const msg = await new Promise<FromWorker>((resolve) => {
    pending.set(requestId, resolve);
    post({ type: 'advise', requestId, ...inputs });
  });
  if (msg.type === 'advice') {
    advice.value = { status: 'ready', result: msg.result, ms: msg.ms };
    loadProgress(encodeInputs(inputs));
    // Plain-language text and the add-on name come from the detail records: fetch them for phase 1 first.
    for (const p of msg.result.phases) for (const s of p.steps) loadDetail(s.id);
  } else if (msg.type === 'error') {
    advice.value = { status: 'error', error: msg.message };
  }
}

/** The plan's link: the inputs plus the catalog version (D-034, D-035). */
export const planQuery = () =>
  plan.value.inputs ? planLinkQuery(plan.value.inputs, madeWith.value ?? catalog.value.version) : '';

/** The catalog version a linked or imported plan was made with. Undefined for a plan made here and now. */
export const madeWith = signal<string | undefined>(undefined);

/** What the last CSV import said, shown above the plan until the next plan is made. */
export const imported = signal<{ name: string; status: Record<string, boolean> } | { error: string } | null>(
  null,
);

function openPlan(inputs: PlanInputs, version?: string): boolean {
  const known = inputs.productIds.filter((id) => PRODUCT_BY_ID.has(id));
  if (!known.length) return false;
  selectedProducts.value = known;
  goal.value = inputs.goal;
  maturity.value = inputs.maturity;
  madeWith.value = version;
  void requestPlan();
  return true;
}

/** Opening a plan link (/plan?p=…&g=…&m=…&v=…) makes that plan. Call before the first render. */
export function restorePlanFromUrl(): void {
  if (route.value !== 'plan') return;
  const inputs = decodeInputs(location.search);
  if (inputs) openPlan(inputs, new URLSearchParams(location.search).get('v') ?? undefined);
}

/**
 * CSV import (D-035). A FOCUS file opens its plan with its statuses. A file with only uc_id and status
 * (for example a UCL export) applies its statuses to the plan that is open.
 */
export async function importPlan(file: File): Promise<void> {
  const r = readPlanFile(await file.text());
  if ('error' in r) {
    imported.value = r;
    return;
  }
  const target = r.inputs ?? plan.value.inputs;
  if (!target) {
    imported.value = {
      error: 'This file has no plan link. Make or open a plan first, then import it again.',
    };
    return;
  }
  mergeProgress(encodeInputs(target), r.status);
  imported.value = { name: file.name, status: r.status };
  if (r.inputs && openPlan(r.inputs, r.catalog)) navigate('plan', { query: planQuery() });
}
