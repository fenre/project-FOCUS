// A tiny History-API router that respects the build's base path (so the app can live under /focus/).

import { signal } from '@preact/signals';

export type Route = 'start' | 'plan' | 'dev';

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

function routeFromPath(pathname: string): Route {
  const p = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  const clean = p.replace(/\/+$/, '') || '/';
  if (clean === '/plan') return 'plan';
  if (clean === '/dev') return 'dev';
  return 'start';
}

const PATHS: Record<Route, string> = { start: '/', plan: '/plan', dev: '/dev' };

export const route = signal<Route>(routeFromPath(location.pathname));

export function href(r: Route): string {
  return `${BASE}${PATHS[r]}`;
}

export function navigate(r: Route, opts: { replace?: boolean; query?: string } = {}): void {
  const url = href(r) + (opts.query ? `?${opts.query}` : '');
  if (opts.replace) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
  route.value = r;
  window.scrollTo({ top: 0 });
}

addEventListener('popstate', () => {
  route.value = routeFromPath(location.pathname);
});
