#!/usr/bin/env node
// Reports gzip sizes of the built JS and CSS, split into what loads at start and what is lazy.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const dist = process.argv[2] || 'dist';
if (!existsSync(dist)) {
  console.error(`No ${dist}/ folder. Run npm run build first.`);
  process.exit(1);
}
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const initial = new Set([...html.matchAll(/(?:src|href)="[^"]*?\/?(assets\/[^"]+)"/g)].map((m) => m[1]));
const rows = [];
for (const f of readdirSync(join(dist, 'assets'))) {
  if (!/\.(js|css)$/.test(f)) continue;
  const gz = gzipSync(readFileSync(join(dist, 'assets', f))).length;
  rows.push({ f, gz, initial: initial.has('assets/' + f) });
}
rows.sort((a, b) => b.gz - a.gz);
const kb = (n) => (n / 1024).toFixed(1) + ' KB';
for (const r of rows) console.log(`${r.initial ? 'initial' : 'lazy   '}  ${kb(r.gz).padStart(9)}  ${r.f}`);
const initJs = rows.filter((r) => r.initial && r.f.endsWith('.js')).reduce((s, r) => s + r.gz, 0);
const initCss = rows.filter((r) => r.initial && r.f.endsWith('.css')).reduce((s, r) => s + r.gz, 0);
console.log(`\nInitial JS (gz): ${kb(initJs)}  (budget 60 KB)`);
console.log(`Initial CSS (gz): ${kb(initCss)}`);
if (initJs > 60 * 1024) process.exit(1);

// D-041: the site is public and the repo private, so `dist/` must not carry source maps.
const leaks = readdirSync(dist, { recursive: true }).filter((f) => {
  if (String(f).endsWith('.map')) return true;
  return /\.(js|css)$/.test(f) && readFileSync(join(dist, f), 'utf8').includes('sourceMappingURL=');
});
if (leaks.length) {
  console.error(`\nSource maps in ${dist}/ (D-041): ${leaks.join(', ')}`);
  process.exit(1);
}
