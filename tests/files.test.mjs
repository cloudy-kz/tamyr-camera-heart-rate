import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HEAVY } from '../src/assets.js';
import { T } from '../src/i18n.js';
const root = new URL('../', import.meta.url), read = p => fs.readFileSync(new URL(p, root), 'utf8');

test('download sizes match the files, so the progress figure is right', () => {
  for (const [path, size] of Object.values(HEAVY)) assert.equal(fs.statSync(new URL(path, new URL('src/', root))).size, size, path);
});
test('every file kept for offline use exists, and every module is kept', () => {
  const files = [...read('sw.js').match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of files) if (f !== './') assert.ok(fs.existsSync(new URL(f, root)), f);
  for (const f of fs.readdirSync(new URL('src/', root))) assert.ok(files.includes(`src/${f}`), `src/${f} is missing in sw.js`);
});
test('all languages have the same strings, and the page uses only known ones', () => {
  const keys = Object.keys(T.en).sort();
  for (const l of ['ru', 'kk']) assert.deepEqual(Object.keys(T[l]).sort(), keys, l);
  for (const [, k] of read('index.html').matchAll(/data-(?:t|label)="(\w+)"/g)) assert.ok(keys.includes(k), k);
});
