// Fetch helpers for the open catalog. Pure: uses the global fetch only, no DOM.

import { ENDPOINTS } from './config';
import type { Manifest, SourcetypeIndexFile, ThinIndexFile } from './types';
import { mapDetail, type RawDetail, type UseCaseDetail } from './detail';

export class CatalogError extends Error {
  constructor(
    message: string,
    readonly url: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'CatalogError';
  }
}

export async function fetchJson<T>(
  url: string,
  opts: { timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 30_000);
  const onAbort = () => ctrl.abort();
  opts.signal?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new CatalogError(`Catalog returned ${res.status}`, url, res.status);
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof CatalogError) throw err;
    throw new CatalogError(err instanceof Error ? err.message : 'Network error', url);
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onAbort);
  }
}

export const fetchManifest = () => fetchJson<Manifest>(ENDPOINTS.manifest, { timeoutMs: 15_000 });
export const fetchThinIndex = () => fetchJson<ThinIndexFile>(ENDPOINTS.ucThin, { timeoutMs: 60_000 });
export const fetchSourcetypeIndex = () => fetchJson<SourcetypeIndexFile>(ENDPOINTS.sourcetypeIndex);

export async function fetchDetail(shortId: string, signal?: AbortSignal): Promise<UseCaseDetail> {
  const raw = await fetchJson<RawDetail>(ENDPOINTS.detail(shortId), { timeoutMs: 20_000, signal });
  return mapDetail(raw);
}
