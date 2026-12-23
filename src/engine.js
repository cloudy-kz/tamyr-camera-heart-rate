// Pulse engine: per-frame samples in, heart rate + signal quality out.
// Several independent pulse candidates (the neural network and colour projections over facial regions)
// are compared in the frequency domain and fused by how clean each one is right now.
import { resample, bandpass, power, pos, median, mean, std } from './dsp.js';
import { N_REGIONS } from './face.js';

export const FS = 30;
const LO = 0.7, HI = 3.5;                       // 42–210 bpm
const FREQS = Array.from({ length: 281 }, (_, i) => LO + i * (HI - LO) / 280);   // 0.6 bpm steps

export const DEFAULTS = {
  window: 10,          // seconds for the live reading
  netPrior: 1.6,       // trust in the network relative to one colour candidate
  trackSigma: 14,      // bpm a reading may plausibly move between two updates
  minQuality: 0.5,     // below this a reading is withheld
};

/** Longest a short scan may run while it waits for its first clear reading, seconds. */
export const STRETCH = 20;
/** Is a scan of `dur` seconds over at second t? A short one without a clear reading goes on instead of failing. */
export const scanDone = (t, dur, readings) => t >= dur && (t >= STRETCH || readings.some(r => r.ok));

/** Spectral quality: share of in-band power near the peak and its first harmonic. */
function quality(p) {
  let k = 0, tot = 0;
  for (let i = 0; i < p.length; i++) { tot += p[i]; if (p[i] > p[k]) k = i; }
  const near = i => Math.abs(FREQS[i] - FREQS[k]) <= 0.1 || Math.abs(FREQS[i] - 2 * FREQS[k]) <= 0.1;
  let s = 0; for (let i = 0; i < p.length; i++) if (near(i)) s += p[i];
  return { peak: k, snr: tot ? s / tot : 0 };
}

const normalise = p => { let s = 0; for (const v of p) s += v; return s ? p.map(v => v / s) : p; };

/** Candidates over one window of samples. Returns [{name, spec, snr}] */
export function candidates(win, opt = DEFAULTS) {
  const t = win.map(s => s.t), t0 = t[0], n = Math.floor((t[t.length - 1] - t0) * FS);
  if (n < FS * 4) return [];
  const out = [];
  const bvp = win.map(s => s.bvp);
  if (bvp.every(Number.isFinite)) {
    const y = bandpass(resample(t, bvp, FS, t0, n), LO, HI, FS), spec = normalise(power(y, FS, FREQS));
    out.push({ name: 'net', spec, prior: opt.netPrior, wave: y, ...quality(spec) });
  }
  for (let r = 0; r < N_REGIONS; r++) {
    const ok = win.filter(s => s.regions[r]);
    if (ok.length < win.length * 0.9) continue;
    const tt = ok.map(s => s.t), ch = c => resample(tt, ok.map(s => s.regions[r][c]), FS, t0, n);
    const y = bandpass(pos(ch(0), ch(1), ch(2), FS), LO, HI, FS), spec = normalise(power(y, FS, FREQS));
    out.push({ name: 'pos' + r, spec, prior: 1, wave: y, ...quality(spec) });
  }
  return out;
}

/** Fuse candidate spectra, weight = prior * snr^2. */
export function fuse(cands) {
  const f = new Float64Array(FREQS.length);
  let wsum = 0;
  for (const c of cands) {
    const w = c.prior * c.snr * c.snr; wsum += w;
    for (let i = 0; i < f.length; i++) f[i] += w * c.spec[i];
  }
  return wsum ? Array.from(f, v => v / wsum) : null;
}

function refine(p, k) {             // parabolic interpolation around the peak
  if (k <= 0 || k >= p.length - 1) return FREQS[k];
  const a = p[k - 1], b = p[k], c = p[k + 1], d = (a - 2 * b + c) || 1e-12;
  return FREQS[k] + 0.5 * (a - c) / d * (FREQS[1] - FREQS[0]);
}

/**
 * Streaming estimator. push() every frame; update() about once a second.
 * Reading: { bpm, quality (0..1), ok (quality high enough), agree (share of candidates near the result) }
 */
export function createEngine(options = {}) {
  const opt = { ...DEFAULTS, ...options };
  let samples = [], track = null, readings = [];
  return {
    opt,
    reset() { samples = []; track = null; readings = []; },
    push(s) { samples.push(s); if (samples.length > FS * 120) samples.shift(); },
    get samples() { return samples; },
    get readings() { return readings; },
    update() {
      if (!samples.length) return null;
      const end = samples[samples.length - 1].t;
      const win = samples.filter(s => s.t >= end - opt.window);
      if (win.length < 2 || end - win[0].t < opt.window * 0.8) return null;
      const cands = candidates(win, opt), fused = fuse(cands);
      if (!fused) return null;
      // Tracking prior: prefer readings near the previous one, without forbidding real jumps.
      const p = fused.map((v, i) => track === null ? v : v * (0.35 + Math.exp(-0.5 * ((FREQS[i] - track) * 60 / opt.trackSigma) ** 2)));
      const q = quality(p), hz = refine(p, q.peak), bpm = hz * 60;
      const agree = cands.filter(c => Math.abs(FREQS[c.peak] - hz) * 60 < 6).length / cands.length;
      const motion = movement(win);
      const qual = Math.max(0, Math.min(1, quality(fused).snr * 1.6 * (0.5 + 0.5 * agree) - motion));
      track = track === null ? hz : track + 0.5 * (hz - track);
      const r = { t: end, bpm, quality: qual, ok: qual >= opt.minQuality, agree, motion, cands: cands.map(c => ({ name: c.name, bpm: FREQS[c.peak] * 60, snr: c.snr })) };
      readings.push(r);
      return r;
    },
    /** One number for the whole scan: quality-weighted median of the live readings. */
    summary() { return summarise(readings, samples, opt); },
  };
}

/** Head motion, in face widths per second (robust): large values mean the reading is unreliable. */
function movement(win) {
  if (win.length < 3) return 0;
  const d = [];
  for (let i = 1; i < win.length; i++) {
    const dt = win[i].t - win[i - 1].t || 1 / FS;
    d.push(Math.hypot(win[i].nose[0] - win[i - 1].nose[0], win[i].nose[1] - win[i - 1].nose[1]) / dt);
  }
  return Math.max(0, median(d) - 0.05) * 2;
}

export function summarise(readings, samples, opt = DEFAULTS) {
  const good = readings.filter(r => r.ok);
  if (!good.length) return { bpm: null, quality: readings.length ? Math.max(...readings.map(r => r.quality)) : 0, coverage: 0 };
  const sorted = good.slice().sort((a, b) => a.bpm - b.bpm), W = sorted.reduce((s, r) => s + r.quality, 0);
  let acc = 0, bpm = sorted[0].bpm;
  for (const r of sorted) { acc += r.quality; if (acc >= W / 2) { bpm = r.bpm; break; } }
  const out = { bpm, quality: mean(good.map(r => r.quality)), coverage: good.length / readings.length, spread: std(good.map(r => r.bpm)) };
  const hrv = variability(samples, bpm);
  if (hrv) out.hrv = hrv;
  return out;
}

/** Beat-to-beat intervals from the network pulse wave; only reported when beats are regular enough to trust. */
export function variability(samples, bpm) {
  if (!bpm || samples.length < FS * 20) return null;
  const t = samples.map(s => s.t), t0 = t[0], n = Math.floor((t[t.length - 1] - t0) * FS);
  const lo = Math.max(LO, bpm / 60 * 0.6), hi = Math.min(HI, bpm / 60 * 1.6);
  const y = bandpass(resample(t, samples.map(s => s.bvp), FS, t0, n), lo, hi, FS);
  const minGap = 60 / bpm * 0.6 * FS, peaks = [];
  for (let i = 2; i < y.length - 2; i++) {
    if (y[i] > y[i - 1] && y[i] >= y[i + 1] && y[i] > 0 && (!peaks.length || i - peaks[peaks.length - 1] > minGap)) {
      const a = y[i - 1], b = y[i], c = y[i + 1], d = (a - 2 * b + c) || 1e-12;
      peaks.push(i + 0.5 * (a - c) / d);
    }
  }
  const ibi = [];
  for (let i = 1; i < peaks.length; i++) ibi.push((peaks[i] - peaks[i - 1]) / FS * 1000);
  const ref = 60000 / bpm, nn = ibi.filter(v => Math.abs(v - ref) < ref * 0.3);
  if (nn.length < 15 || nn.length < ibi.length * 0.8) return null;
  let sd = 0; for (let i = 1; i < nn.length; i++) sd += (nn[i] - nn[i - 1]) ** 2;
  return { rmssd: Math.sqrt(sd / (nn.length - 1)), sdnn: std(nn), beats: nn.length };
}
