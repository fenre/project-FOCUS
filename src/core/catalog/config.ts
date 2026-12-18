// The one place the catalog host is defined (HANDOVER.md section 4).
// Override at build time with VITE_CATALOG_BASE, for example to point at a staging copy of the open catalog.

const DEFAULT_BASE = 'https://fenre.github.io/splunk-monitoring-use-cases';

function readEnvBase(): string | undefined {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return env?.VITE_CATALOG_BASE;
  } catch {
    return undefined;
  }
}

export const CATALOG_BASE: string = (readEnvBase() || DEFAULT_BASE).replace(/\/+$/, '');

export const ENDPOINTS = {
  manifest: `${CATALOG_BASE}/api/v1/manifest.json`,
  ucThin: `${CATALOG_BASE}/api/v1/recommender/uc-thin.json`,
  sourcetypeIndex: `${CATALOG_BASE}/api/v1/recommender/sourcetype-index.json`,
  splunkbaseIndex: `${CATALOG_BASE}/api/v1/recommender/splunkbase-index.json`,
  detail: (shortId: string) => `${CATALOG_BASE}/uc/UC-${shortId}/index.json`,
  page: (shortId: string) => `${CATALOG_BASE}/uc/UC-${shortId}/`,
} as const;

export const SUPPORTED_API_VERSION = 'v1';
