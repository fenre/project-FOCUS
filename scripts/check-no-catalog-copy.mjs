#!/usr/bin/env node
// No-copy guard (HANDOVER.md section 9, decision D-006).
// Fails if catalog content looks like it has been committed to this repo.
import { execSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

const ALLOW_URL = [/^src\/core\/catalog\/config\.ts$/, /^docs\//, /^tests\/contract\//, /^tests\/e2e\//, /^README\.md$/, /^AGENTS\.md$/, /^\.cursor\//];
const EXEMPT = [/^design\/mockup\//, /^docs\//, /^scripts\/check-no-catalog-copy\.mjs$/, /^package-lock\.json$/];
const MAX_JSON = 50 * 1024;

function listFiles() {
  try {
    const out = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' });
    return out.split('\n').filter(Boolean);
  } catch {
    console.error('check-no-catalog-copy: not a git repository; nothing to check.');
    process.exit(0);
  }
}

const problems = [];
for (const file of listFiles()) {
  if (EXEMPT.some((r) => r.test(file))) continue;
  let text;
  try {
    if (statSync(file).isDirectory()) continue;
    text = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (file.endsWith('.json') && Buffer.byteLength(text) > MAX_JSON) {
    problems.push(`${file}: JSON file over 50 KB (catalog data must be fetched at runtime)`);
  }
  if (/"useCases"\s*:/.test(text)) problems.push(`${file}: contains a "useCases" key`);
  if (/"(spl|kfp)"\s*:/.test(text)) problems.push(`${file}: contains a "spl" or "kfp" key`);
  if (text.includes('fenre.github.io/splunk-monitoring-use-cases') && !ALLOW_URL.some((r) => r.test(file))) {
    problems.push(`${file}: references the catalog host outside src/core/catalog/config.ts`);
  }
}

if (problems.length) {
  console.error('No-copy guard failed. Catalog content must not be committed (D-006):');
  for (const p of problems) console.error('  - ' + p);
  process.exit(1);
}
console.log('No-copy guard passed.');
