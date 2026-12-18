#!/usr/bin/env node
// End-to-end checks against the LIVE catalog, one scenario per file in ./scenarios (iteration 08).
// Usage: npm run build && npm run test:e2e
//   --only plan,map      run some scenarios
//   --screens            write screenshots to docs/iterations/screens/
//   --dist dist-subpath --base /focus/   test a sub-path build

import { chromium } from 'playwright';
import { assert, openPage, screenshotter, startServer } from './harness.mjs';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const BASE = opt('--base', '/');
const PORT = Number(opt('--port', '4317'));
const appUrl = `http://localhost:${PORT}${BASE}`;
// One fixed plan every scenario can open directly: the plan link makes setup a single goto (D-034).
const planUrl = `${appUrl}plan?p=meraki,ise,firewall&g=threats&m=new`;

const ALL = ['start', 'plan', 'takeaway', 'details', 'variant', 'map', 'a11y'];
const only = opt('--only', '');
const names = only ? only.split(',') : ALL;

const stop = await startServer({ dist: opt('--dist', 'dist'), base: BASE, port: PORT });
const browser = await chromium.launch();
const ctx = { browser, appUrl, planUrl, assert, shot: screenshotter(args.includes('--screens')), openPage };
const results = [];
let failed = false;
console.log(`\nE2E against ${appUrl}`);
for (const name of names) {
  console.log(`\n# ${name}`);
  const t0 = Date.now();
  try {
    const { default: run } = await import(`./scenarios/${name}.mjs`);
    const note = await run(ctx);
    results.push(`${name} ok (${((Date.now() - t0) / 1000).toFixed(1)} s)${note ? ': ' + note : ''}`);
  } catch (e) {
    failed = true;
    console.error(e);
    results.push(`${name} FAILED`);
  }
}
await browser.close();
stop();
console.log(`\nRESULT\n  ${results.join('\n  ')}\n`);
process.exit(failed ? 1 : 0);
