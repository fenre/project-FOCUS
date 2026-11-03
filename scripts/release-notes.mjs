// Prints the release title and notes for a version, taken from CHANGELOG.md.
// Usage: node scripts/release-notes.mjs <version> <title|notes> [--all]
// --all: notes include every older section too (used for the first release).
import { readFileSync } from 'node:fs';

const [version, what, all] = process.argv.slice(2);
const log = readFileSync('CHANGELOG.md', 'utf8');
const sections = log.split(/\n(?=## v)/).filter((s) => s.startsWith('## v'));
const i = sections.findIndex((s) => s.startsWith(`## v${version} `));
if (i < 0) {
  console.error(`No "## v${version}" section in CHANGELOG.md`);
  process.exit(1);
}
const clean = (s) => s.replace(/\n---\s*$/, '').trim();
if (what === 'title') {
  console.log(sections[i].split('\n')[0].replace(/^## /, ''));
} else {
  const body =
    all === '--all'
      ? sections.slice(i).map(clean).join('\n\n')
      : clean(sections[i]).split('\n').slice(1).join('\n').trim();
  console.log(body);
}
