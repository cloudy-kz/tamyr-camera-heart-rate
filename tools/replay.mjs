// Replays captured traces (tools/capture.mjs) through the engine and scores it against the contact PPG.
// node tools/replay.mjs <tracesDir> [split] [json-options]
import fs from 'node:fs';
import { createEngine, FS } from '../src/engine.js';
import { resample, bandpass, power } from '../src/dsp.js';
const [dir, split, o] = process.argv.slice(2), opt = o ? JSON.parse(o) : {};
const F = Array.from({ length: 841 }, (_, i) => 0.7 + i * 2.8 / 840);
function refHr(t, x, a, b) {
  const tt = [], xx = []; t.forEach((v, i) => { if (v >= a && v <= b && x[i] !== null) { tt.push(v); xx.push(x[i]); } });
  const n = Math.floor((tt[tt.length - 1] - tt[0]) * FS), y = bandpass(resample(tt, xx, FS, tt[0], n), 0.7, 3.5, FS), p = power(y, FS, F);
  return F[p.indexOf(Math.max(...p))] * 60;
}
const rows = [], all = [];
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(`${dir}/${f}`));
  if (split && r.split !== split) continue;
  const e = createEngine(opt); let next = r.t[0] + 1;
  const live = [];
  r.t.forEach((t, i) => {
    e.push({ t, regions: r.regions[i], bvp: r.bvp[i], nose: r.nose[i], size: r.size[i] });
    if (t >= next) { next += 1; const q = e.update(); if (q) live.push({ ...q, ref: refHr(r.t, r.ppg, t - e.opt.window, t) }); }
  });
  const s = e.summary(), ref = refHr(r.t, r.ppg, r.t[0], r.t[r.t.length - 1]);
  const ok = live.filter(q => q.ok), err = ok.map(q => Math.abs(q.bpm - q.ref)), rawErr = live.map(q => Math.abs(q.bpm - q.ref));
  all.push(...live);
  rows.push({ id: r.id, ref: +ref.toFixed(1), scan: s.bpm && +s.bpm.toFixed(1), scanErr: s.bpm ? +Math.abs(s.bpm - ref).toFixed(1) : null,
    liveMAE: +(err.reduce((a, b) => a + b, 0) / (err.length || 1)).toFixed(2), rawMAE: +(rawErr.reduce((a, b) => a + b, 0) / rawErr.length).toFixed(2), cover: +(ok.length / live.length).toFixed(2), hrv: s.hrv && Math.round(s.hrv.rmssd) });
}
console.table(rows);
const sc = rows.filter(r => r.scanErr !== null), ok = all.filter(q => q.ok);
const m = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
console.log(JSON.stringify({
  n: rows.length, scanMAE: +m(sc.map(r => r.scanErr)).toFixed(2), scanWithin5: +(sc.filter(r => r.scanErr <= 5).length / rows.length).toFixed(2), scanAnswered: sc.length,
  liveMAE: +m(ok.map(q => Math.abs(q.bpm - q.ref))).toFixed(2), liveWithin5: +(ok.filter(q => Math.abs(q.bpm - q.ref) <= 5).length / (ok.length || 1)).toFixed(3),
  coverage: +(ok.length / all.length).toFixed(3), rawLiveMAE: +m(all.map(q => Math.abs(q.bpm - q.ref))).toFixed(2),
}));
