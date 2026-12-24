import test from 'node:test';
import assert from 'node:assert/strict';
import { question, link, LIMIT, SERVICES } from '../src/ask.js';
import { T } from '../src/i18n.js';

const many = Array.from({ length: 50 }, (_, i) => ({ ts: Date.UTC(2026, 0, 1 + i), bpm: 60 + i, tag: 'Sport', note: 'private note' }));
for (const l of Object.keys(T)) test(`the question holds the newest measurements, no notes, and fits a link: ${l}`, () => {
  const text = question(many, { intro: T[l].askIntro, unit: T[l].bpm, tag: k => T[l]['tag' + k] });
  assert.ok(text.includes(`: 109 ${T[l].bpm}, ${T[l].tagSport}`));
  assert.equal(text.split('\n').length, LIMIT + 2);
  assert.ok(!text.includes('private'));
  for (const s of SERVICES) assert.ok(link(s, text).length < 8000, `${s[0]} ${link(s, text).length}`);
  assert.equal(new URL(link(SERVICES[0], text)).searchParams.get('q'), text);
});
