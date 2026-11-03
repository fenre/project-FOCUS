/// <reference lib="webworker" />
// Fetches and indexes the catalog off the main thread. uc-thin.json (~15 MB raw) is parsed only here.

import { fetchJson, fetchManifest } from '../core/catalog/client';
import { ENDPOINTS } from '../core/catalog/config';
import { buildIndex, type CatalogIndex } from '../core/catalog/index';
import type { SourcetypeIndexFile, ThinIndexFile } from '../core/catalog/types';
import { advise } from '../core/advise/advise';
import { neighbors } from '../core/map/neighbors';
import { productCounts, recommend } from '../core/recommend/engine';
import { PRODUCTS, PRODUCT_BY_ID } from '../core/taxonomy/products';
import type { FromWorker, ToWorker } from './protocol';

declare const self: DedicatedWorkerGlobalScope;

let index: CatalogIndex | null = null;
let loading: Promise<void> | null = null;

const post = (msg: FromWorker) => self.postMessage(msg);

async function load(): Promise<void> {
  const t0 = performance.now();
  fetchManifest()
    .then((m) =>
      post({
        type: 'manifest',
        version: m.catalogueVersion,
        generatedAt: m.generatedAt,
        apiVersion: m.apiVersion,
        status: m.status,
      }),
    )
    .catch((e: unknown) =>
      post({ type: 'error', stage: 'manifest', message: e instanceof Error ? e.message : String(e) }),
    );

  const [thinRes, st] = await Promise.all([
    fetch(ENDPOINTS.ucThin).then(async (r) => {
      if (!r.ok) throw new Error(`Catalog returned ${r.status}`);
      return r.text();
    }),
    fetchJson<SourcetypeIndexFile>(ENDPOINTS.sourcetypeIndex),
  ]);
  const t1 = performance.now();
  const thin = JSON.parse(thinRes) as ThinIndexFile;
  index = buildIndex(thin, st);
  const t2 = performance.now();
  post({
    type: 'ready',
    version: index.version,
    counts: productCounts(index, PRODUCTS),
    timings: { fetchMs: Math.round(t1 - t0), parseAndIndexMs: Math.round(t2 - t1) },
  });
}

self.onmessage = (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data;
  if (msg.type === 'load') {
    if (!loading || !index) {
      loading = load().catch((e: unknown) => {
        loading = null;
        post({ type: 'error', stage: 'catalog', message: e instanceof Error ? e.message : String(e) });
      });
    }
    return;
  }
  if (msg.type === 'advise') {
    if (!index) {
      post({ type: 'error', stage: 'advise', requestId: msg.requestId, message: 'Catalog not loaded yet' });
      return;
    }
    const t = performance.now();
    const products = msg.productIds
      .map((id) => PRODUCT_BY_ID.get(id))
      .filter((p): p is NonNullable<typeof p> => !!p);
    const result = advise(index, { products, goal: msg.goal, maturity: msg.maturity });
    post({ type: 'advice', requestId: msg.requestId, result, ms: Math.round(performance.now() - t) });
    return;
  }
  if (msg.type === 'neighbors') {
    if (!index) {
      post({
        type: 'error',
        stage: 'neighbors',
        requestId: msg.requestId,
        message: 'Catalog not loaded yet',
      });
      return;
    }
    post({
      type: 'neighbors',
      requestId: msg.requestId,
      result: neighbors(
        index,
        msg.query,
        PRODUCT_BY_ID,
        msg.exclude,
        msg.limit ?? 3,
        msg.preferProducts ?? [],
      ),
    });
    return;
  }
  if (msg.type === 'recommend') {
    if (!index) {
      post({
        type: 'error',
        stage: 'recommend',
        requestId: msg.requestId,
        message: 'Catalog not loaded yet',
      });
      return;
    }
    const t = performance.now();
    const products = msg.productIds
      .map((id) => PRODUCT_BY_ID.get(id))
      .filter((p): p is NonNullable<typeof p> => !!p);
    const result = recommend(index, {
      products,
      goal: msg.goal,
      maturity: msg.maturity,
      progress: msg.progress,
    });
    post({ type: 'recommendation', requestId: msg.requestId, result, ms: Math.round(performance.now() - t) });
  }
};
