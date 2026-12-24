import test from 'node:test';
import assert from 'node:assert/strict';
import { blinks, rate, openness, LENGTH } from '../src/blink.js';

/** A minute at `fps` with eyes shut for `dur` seconds from each time in `at`. */
const minute = (at, { fps = 30, dur = .15, open = .3 } = {}) => Array.from({ length: LENGTH * fps + 1 }, (_, i) => {
  const t = i / fps; return { t, open: at.some(b => t >= b && t < b + dur) ? open * .4 : open * (1 + .03 * Math.sin(i)) };
});
const TIMES = [2, 9, 9.6, 20, 31, 44, 58];

test('counts each blink once, also two in a row, for wide and narrow eyes and at 20 frames a second', () => {
  for (const o of [{}, { open: .2 }, { fps: 20 }]) assert.equal(blinks(minute(TIMES, o)).length, TIMES.length);
});
test('open eyes and long closures are not blinks', () => {
  assert.equal(blinks(minute([])).length, 0);
  assert.equal(blinks(minute([10, 30], { dur: 1.6 })).length, 0);
});
test('gives no number when the eyes were lost, frames were rare or the scan was cut short', () => {
  const s = minute(TIMES);
  assert.equal(rate(s, s.length), TIMES.length);
  assert.equal(rate(s, s.length * 1.3), null);
  assert.equal(rate(minute(TIMES, { fps: 8 }), 480), null);
  assert.equal(rate(s.slice(0, 600), 600), null);
  assert.equal(rate([], 100), null);
});
test('openness is the height of the eye over its width', () => {
  const lm = [];
  for (const [[a, u1, u2, b, l2, l1], x] of [[[33, 160, 158, 133, 153, 144], 0], [[362, 385, 387, 263, 373, 380], .5]]) {
    lm[a] = { x, y: .5 }; lm[b] = { x: x + .1, y: .5 };
    for (const i of [u1, u2]) lm[i] = { x: x + .05, y: .485 };
    for (const i of [l1, l2]) lm[i] = { x: x + .05, y: .515 };
  }
  assert.ok(Math.abs(openness(lm, 100, 100) - .3) < 1e-9);
  assert.ok(Math.abs(openness(lm, 200, 100) - .15) < 1e-9);
});
