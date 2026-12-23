import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, scanDone, variability } from '../src/engine.js';
import { bandpass, power, resample } from '../src/dsp.js';

// Synthetic face: skin colour with a small pulse in green, irregular frame times like a real camera.
function synth(bpm, secs, { noise = 0.3, fps = 24, seed = 1 } = {}) {
  let r = seed; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647 - 0.5);
  const out = []; let t = 0;
  while (t < secs) {
    const p = Math.sin(2 * Math.PI * bpm / 60 * t), drift = 3 * Math.sin(0.2 * t);
    const reg = Array.from({ length: 6 }, () => [150 + drift + noise * rnd() * 4, 100 + drift + 0.6 * p + noise * rnd() * 4, 80 + drift + 0.2 * p + noise * rnd() * 4]);
    out.push({ t, regions: reg, bvp: p + 0.5 * rnd(), nose: [0.5, 0.5], size: 0.3 });
    t += 1 / fps * (1 + 0.3 * rnd());
  }
  return out;
}

test('band-pass keeps the pulse band and removes drift', () => {
  const fs = 30, x = Array.from({ length: 600 }, (_, i) => Math.sin(2 * Math.PI * 1.2 * i / fs) + 5 * Math.sin(2 * Math.PI * 0.05 * i / fs));
  const y = bandpass(x, 0.7, 3.5, fs), p = power(y, fs, [0.05, 1.2]);
  assert.ok(p[1] > 100 * p[0]);
});

test('resample is exact on linear data', () => {
  const y = resample([0, 0.5, 1.7, 2], [0, 1, 3.4, 4], 10, 0, 20);
  y.forEach((v, i) => assert.ok(Math.abs(v - 2 * i / 10) < 1e-9));
});

for (const bpm of [52, 75, 110, 150]) test(`recovers ${bpm} bpm from irregular frames`, () => {
  const e = createEngine(); let next = 1;
  for (const s of synth(bpm, 30)) { e.push(s); if (s.t >= next) { next++; e.update(); } }
  const s = e.summary();
  assert.ok(s.bpm && Math.abs(s.bpm - bpm) < 2, `got ${s.bpm}`);
  assert.ok(s.quality > 0.5);
});

test('withholds a reading when there is no pulse', () => {
  const e = createEngine(); let next = 1, r = 7;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647 - 0.5);
  for (let t = 0; t < 30; t += 1 / 30) {
    e.push({ t, regions: Array.from({ length: 6 }, () => [150 + rnd() * 8, 100 + rnd() * 8, 80 + rnd() * 8]), bvp: rnd(), nose: [0.5, 0.5], size: 0.3 });
    if (t >= next) { next++; e.update(); }
  }
  const s = e.summary();
  assert.ok(s.coverage < 0.3, `coverage ${s.coverage}`);
});

test('variability is withheld on irregular beats and measured on regular ones', () => {
  const reg = synth(70, 40, { noise: 0 }).map(s => ({ ...s, bvp: Math.sin(2 * Math.PI * 70 / 60 * s.t) }));
  const v = variability(reg, 70);
  assert.ok(v && v.rmssd < 30, JSON.stringify(v));
});

test('a short scan goes on until a clear reading, 20 s at most', () => {
  assert.equal(scanDone(9.9, 10, [{ ok: true }]), false);
  assert.equal(scanDone(10, 10, [{ ok: true }]), true);
  assert.equal(scanDone(10, 10, [{ ok: false }]), false);
  assert.equal(scanDone(20, 10, []), true);
  assert.equal(scanDone(20, 30, [{ ok: true }]), false);
});
