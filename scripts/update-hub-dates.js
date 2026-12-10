#!/usr/bin/env node
// Writes the "Updated" date of every card on the hub (/) and the
// components page (/components/) from git history.
//
// Usage: node scripts/update-hub-dates.js   (run it before committing a
// change to a prototype, in the same commit, so the hub stays current)
//
// A card's date is the last commit that touched its directory, skipping
// sweeps that touched more than SWEEP_LIMIT prototypes at once (asset
// self-hosting, image resizing...): those are not work on the prototype
// and would make every card look freshly updated.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PAGES = ['index.html', 'components/index.html'];
const SWEEP_LIMIT = 3;
// Directories that hold one prototype per subdirectory.
const NESTED = new Set(['jobs', 'components']);

function keyFor(file) {
  const parts = file.split('/');
  if (parts.length < 2) return null; // a file at the repo root
  if (NESTED.has(parts[0]) && parts.length > 2) return parts[0] + '/' + parts[1];
  return parts[0];
}

const log = execFileSync('git', ['log', '--format=@%cs', '--name-only'], { cwd: ROOT, encoding: 'utf8' });
const latest = new Map();
const lastAny = new Map();
for (const commit of log.split('@').slice(1)) {
  const [date, ...files] = commit.trim().split('\n');
  const keys = new Set(files.map(keyFor).filter(Boolean));
  for (const k of keys) {
    if (!lastAny.has(k)) lastAny.set(k, date);
    if (keys.size <= SWEEP_LIMIT && !latest.has(k)) latest.set(k, date);
  }
}

function dateFor(dir) {
  return latest.get(dir) || lastAny.get(dir);
}

const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
let count = 0;
for (const page of PAGES) {
  const file = path.join(ROOT, page);
  const html = fs.readFileSync(file, 'utf8').replace(
    /(<article class="card"[^>]*?) data-updated="[^"]*"([^>]*>[\s\S]*?)<time class="updated" datetime="[^"]*">[^<]*<\/time>([\s\S]*?class="btn primary" href="\/([^"]+?)\/")/g,
    (match, open, between, rest, dir) => {
      const date = dateFor(dir);
      if (!date) throw new Error(`No git history for ${dir}/ — commit it first`);
      count++;
      const label = 'Updated ' + fmt.format(new Date(date + 'T00:00:00Z'));
      return `${open} data-updated="${date}"${between}<time class="updated" datetime="${date}">${label}</time>${rest}`;
    }
  );
  fs.writeFileSync(file, html);
}
console.log(`Dated ${count} cards`);
