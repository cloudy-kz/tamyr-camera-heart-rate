import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack, merge, LIMIT } from '../src/share.js';
const rec = (i, x = {}) => ({ ts: 29500000 * 6e4 + i * 36e5, bpm: 72, quality: .83, coverage: 1, spread: 1.8, tag: 'Rest', ...x });

test('a link carries the measurements, without notes', () => {
  const [a, b] = unpack(pack([rec(0, { note: 'private' }), rec(1, { bpm: 121, tag: 'Sport' })]));
  assert.deepEqual(a, { ts: rec(0).ts, bpm: 72, quality: .83, spread: 1.8, tag: 'Rest' });
  assert.deepEqual([b.bpm, b.tag], [121, 'Sport']);
});
test('a long history keeps the newest and still fits in one message', () => {
  const s = pack(Array.from({ length: 500 }, (_, i) => rec(i)));
  assert.ok(s.length < 1400 && /^[\w-]+$/.test(s));
  const r = unpack(s); assert.equal(r.length, LIMIT); assert.equal(r.at(-1).ts, rec(499).ts);
});
test('damaged or forged links are refused', () => {
  const good = pack([rec(0)]);
  for (const s of ['', '!!', 'AAAA', good.slice(0, -3), 'x' + good, pack([rec(0, { bpm: 5 })]), pack([rec(0, { ts: Date.now() + 9e9 })])]) assert.equal(unpack(s), null, s);
});
test('a newer link adds only what is new', () => {
  assert.equal(merge([rec(0), rec(1)], [rec(1), rec(2)]).length, 3);
});
