// Tamyr against the best published weights (open-rppg ME-chunk.rlap, ME-flow.rlap) on recordings both have run on.
// node research/compare_heldout.mjs <tracesDir> <res_or dir>
import fs from 'node:fs';
import { createEngine, FS } from '../src/engine.js';
import { resample, bandpass, power } from '../src/dsp.js';
const [dir, or] = process.argv.slice(2), F = Array.from({ length: 841 }, (_, i) => 0.7 + i * 2.8 / 840);
const refHr = (r, a, b) => {
  const t = [], x = []; r.t.forEach((v, i) => { if (v >= a && v <= b && r.ppg[i] !== null) { t.push(v); x.push(r.ppg[i]); } });
  const p = power(bandpass(resample(t, x, FS, t[0], Math.floor((t.at(-1) - t[0]) * FS)), 0.7, 3.5, FS), FS, F);
  return F[p.indexOf(Math.max(...p))] * 60;
};
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, others = ['ME-chunk.rlap', 'ME-flow.rlap'];
const res = Object.fromEntries(others.map(m => [m, JSON.parse(fs.readFileSync(`${or}/${m}.json`))])), sum = {};
for (const id of Object.keys(res[others[0]])) {
  const r = JSON.parse(fs.readFileSync(`${dir}/${id}.json`)), row = {};
  for (const [name, opt] of [['Tamyr', {}], ['Tamyr, network only', { netPrior: 1e9 }]]) {
    const e = createEngine(opt), err = []; let next = r.t[0] + 10;   // full 10 s windows only, like the Python benchmark
    r.t.forEach((t, i) => {
      e.push({ t, regions: r.regions[i], bvp: r.bvp[i], nose: r.nose[i], size: r.size[i] });
      if (t >= next) { next += 1; const q = e.update(); if (q) err.push(Math.abs(q.bpm - refHr(r, t - 10, t))); }
    });
    row[name] = mean(err);
  }
  for (const m of others) { const v = res[m][id], n = Math.min(v.w.length, v.ref_w.length); row[m] = mean(v.w.slice(0, n).map((x, i) => Math.abs(x - v.ref_w[i]))); }
  for (const k in row) ((sum[k] ??= { dev: [], test: [] })[r.split]).push(row[k]);
}
console.table(Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, { [`dev (${v.dev.length})`]: +mean(v.dev).toFixed(2), [`held-out (${v.test.length})`]: +mean(v.test).toFixed(2) }])));
