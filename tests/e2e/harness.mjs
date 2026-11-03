// Shared e2e plumbing: preview server, a fresh browser context per scenario, assertions and budgets.

import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

export function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
  console.log('  ok  ' + msg);
}

/** Starts `vite preview` in its own process group, so the whole npx → vite tree can be stopped. */
export async function startServer({ dist, base, port }) {
  const server = spawn(
    'npx',
    ['vite', 'preview', '--outDir', dist, '--base', base, '--port', String(port), '--strictPort'],
    { stdio: ['ignore', 'pipe', 'pipe'], detached: true },
  );
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('preview server did not start')), 20_000);
    server.stdout.on('data', (d) => {
      if (String(d).includes('localhost')) {
        clearTimeout(t);
        resolve();
      }
    });
  });
  return () => {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      server.kill();
    }
  };
}

/** A fresh context and page that record catalog requests and console errors. */
export async function openPage(browser, viewport = { width: 1440, height: 1000 }) {
  const ctx = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const requests = [];
  ctx.on('request', (req) => {
    const u = req.url();
    if (u.includes('/api/v1/') || u.includes('/uc/UC-')) requests.push(u);
  });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  return { ctx, page, requests, errors };
}

/**
 * Milliseconds from the next click to the moment `selector` is in the DOM, measured inside the page
 * (no test-runner round trips). Call before the click, await after it.
 */
export async function timeToSelector(page, selector) {
  await page.evaluate((sel) => {
    window.__focusTiming = new Promise((resolve) => {
      document.addEventListener(
        'click',
        () => {
          const t0 = performance.now();
          const done = () =>
            document.querySelector(sel) && (obs.disconnect(), resolve(performance.now() - t0));
          const obs = new MutationObserver(done);
          obs.observe(document.body, { childList: true, subtree: true, attributes: true });
          done();
        },
        { capture: true, once: true },
      );
    });
  }, selector);
  return () => page.evaluate(() => window.__focusTiming);
}

export function screenshotter(enabled) {
  if (enabled) mkdirSync('docs/iterations/screens', { recursive: true });
  return async (page, name, fullPage = true) => {
    if (enabled) await page.screenshot({ path: `docs/iterations/screens/${name}.png`, fullPage });
  };
}
