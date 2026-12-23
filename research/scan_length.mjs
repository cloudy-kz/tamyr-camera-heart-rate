// Accuracy of a scan as the app takes it (10, 20 or 60 s; 30 s was the default before), and what the fusion adds over its parts.
// node research/scan_length.mjs <tracesDir> [split]
import fs from 'node:fs';
import { createEngine, scanDone, STRETCH, FS } from '../src/engine.js';
import { resample, bandpass, power } from '../src/dsp.js';
const [dir, split] = process.argv.slice(2);
const F = Array.from({ length: 841 }, (_, i) => 0.7 + i * 2.8 / 840);
function refHr(r, a, b) {
  const t = [], x = []; r.t.forEach((v, i) => { if (v >= a && v <= b && r.ppg[i] !== null) { t.push(v); x.push(r.ppg[i]); } });
  const p = power(bandpass(resample(t, x, FS, t[0], Math.floor((t.at(-1) - t[0]) * FS)), 0.7, 3.5, FS), FS, F);
  return F[p.indexOf(Math.max(...p))] * 60;
}
const recs = fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(`${dir}/${f}`))).filter(r => !split || r.split === split);
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), f2 = x => +x.toFixed(2);
function scan(r, a, b, opt) {
  const e = createEngine(opt), live = []; let next = a + 1;
  r.t.forEach((t, i) => {
    if (t < a || t > b) return;
    e.push({ t: t - a, regions: r.regions[i], bvp: r.bvp[i], nose: r.nose[i], size: r.size[i] });
    if (t >= next) { next += 1; const q = e.update(); if (q) live.push({ q, end: t }); }
  });
  return { s: e.summary(), live };
}
function score(sec, opt, firstOnly) {
  let n = 0; const err = [], id = new Set();
  for (const r of recs) for (let a = r.t[0], end = r.t.at(-1); a + sec <= end + 0.5; a += sec) {
    n++; const { s } = scan(r, a, a + sec, opt);
    if (s.bpm) { err.push(Math.abs(s.bpm - refHr(r, a, a + sec))); id.add(r.id); }
    if (firstOnly) break;
  }
  err.sort((x, y) => x - y);
  return { sec, scans: n, answered: err.length, MAE: f2(mean(err)), median: f2(err[err.length >> 1]), within5: f2(err.filter(e => e <= 5).length / err.length), worst: f2(err.at(-1) ?? 0), people: id.size };
}
console.log('recordings', recs.length, 'seconds each', recs.map(r => Math.round(r.t.at(-1) - r.t[0])).sort((a, b) => a - b).filter((_, i, a) => i === 0 || i === a.length - 1).join('-'));
console.table([['first scan', score(10, {}, true)], ['all scans', score(10, {})], ['first scan', score(20, {}, true)], ['all scans', score(20, {})], ['first scan', score(30, {}, true)], ['all scans', score(30, {})], ['all scans', score(60, {})]].map(([k, v]) => ({ what: k, ...v })));
// What the app does by default: 10 s, going on to at most 20 s while there is no clear reading yet.
function shipped(firstOnly) {
  let scans = 0, longer = 0, secs = 0; const err = [];
  for (const r of recs) for (let a = r.t[0], last = r.t.at(-1); a + STRETCH <= last + 0.5; a += STRETCH) {
    const e = createEngine(); let next = a + 1, end = a + STRETCH;
    for (let i = 0; i < r.t.length; i++) {
      const t = r.t[i]; if (t < a) continue;
      e.push({ t: t - a, regions: r.regions[i], bvp: r.bvp[i], nose: r.nose[i], size: r.size[i] });
      if (t >= next) { next += 1; e.update(); }
      if (scanDone(t - a, 10, e.readings)) { end = t; break; }
    }
    scans++; secs += end - a; if (end - a > 10.5) longer++;
    const { bpm } = e.summary(); if (bpm) err.push(Math.abs(bpm - refHr(r, a, end)));
    if (firstOnly) break;
  }
  err.sort((x, y) => x - y);
  return { scans, longer, seconds: f2(secs / scans), answered: err.length, MAE: f2(mean(err)), median: f2(err[err.length >> 1]), within5: err.filter(e => e <= 5).length, worst: f2(err.at(-1)) };
}
console.log('As the app scans by default: 10 s, up to 20 s without a clear reading');
console.table([{ what: 'first scan', ...shipped(true) }, { what: 'all scans', ...shipped(false) }]);
const parts = { 'fusion (shipped)': {}, 'network only': { netPrior: 1e9 }, 'colour regions only': { netPrior: 0 } };
const seen = new Map(), refAt = (r, t) => { const k = r.id + t; if (!seen.has(k)) seen.set(k, refHr(r, t - 10, t)); return seen.get(k); };
const rows = {}, cover = {};
for (const [name, opt] of Object.entries(parts)) {
  const e = recs.flatMap(r => scan(r, r.t[0], r.t.at(-1), opt).live.map(({ q, end }) => ({ err: Math.abs(q.bpm - refAt(r, end)), ok: q.ok, quality: q.quality })));
  const all = e.map(x => x.err), ok = e.filter(x => x.ok).map(x => x.err);
  rows[name] = { everySecondMAE: f2(mean(all)), everySecondWithin5: f2(all.filter(x => x <= 5).length / all.length), shownMAE: f2(mean(ok)), shownShare: f2(ok.length / all.length) };
  // Same comparison at equal strictness: keep only the readings each variant is most sure about.
  e.sort((a, b) => b.quality - a.quality);
  cover[name] = Object.fromEntries([1, .8, .68, .5].map(k => [`surest ${k * 100}%`, f2(mean(e.slice(0, Math.round(e.length * k)).map(x => x.err)))]));
}
console.table(rows); console.table(cover);
const refs = recs.map(r => refHr(r, r.t[0], r.t.at(-1))), mid = refs.slice().sort((a, b) => a - b)[refs.length >> 1];
console.log('always guessing the median', f2(mid), 'bpm gives MAE', f2(mean(refs.map(x => Math.abs(x - mid)))));
