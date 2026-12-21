// Small, dependency-free signal processing. Pure functions, shared by the app, the worker and Node tests.

export const mean = a => { let s = 0; for (const v of a) s += v; return a.length ? s / a.length : 0; };
export const std = a => { const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / (a.length || 1)); };
export const median = a => {
  if (!a.length) return NaN;
  const b = Float64Array.from(a).sort(), k = b.length >> 1;
  return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2;
};

/** Linear interpolation of irregular samples (t in seconds, ascending) onto a uniform grid. */
export function resample(t, x, fs, t0, n) {
  const out = new Float64Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const at = t0 + i / fs;
    while (j < t.length - 2 && t[j + 1] < at) j++;
    const span = t[j + 1] - t[j] || 1e-9;
    const f = Math.min(1, Math.max(0, (at - t[j]) / span));
    out[i] = x[j] + (x[j + 1] - x[j]) * f;
  }
  return out;
}

/** Second-order Butterworth section. */
function biquad(x, fc, fs, high) {
  const w = Math.tan(Math.PI * fc / fs), n = 1 / (1 + Math.SQRT2 * w + w * w);
  const b0 = high ? n : w * w * n, b1 = high ? -2 * n : 2 * b0;
  const a1 = 2 * (w * w - 1) * n, a2 = (1 - Math.SQRT2 * w + w * w) * n;
  const y = new Float64Array(x.length);
  let x1 = x[0], x2 = x[0], y1 = high ? 0 : x[0], y2 = y1;
  for (let i = 0; i < x.length; i++) {
    const v = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}

/** Zero-phase band-pass: each section runs forward and backward, with reflected edges. */
export function bandpass(x, lo, hi, fs) {
  const pad = Math.min(x.length - 1, Math.round(fs * 2)), n = x.length;
  let y = new Float64Array(n + 2 * pad);
  for (let i = 0; i < pad; i++) { y[i] = 2 * x[0] - x[pad - i]; y[n + pad + i] = 2 * x[n - 1] - x[n - 2 - i]; }
  y.set(x, pad);
  for (let pass = 0; pass < 2; pass++) { y = biquad(biquad(y, lo, fs, true), hi, fs, false).reverse(); }
  return y.slice(pad, pad + n);
}

/** Hann-windowed power at arbitrary frequencies (Goertzel-style), so peaks are not tied to FFT bins. */
export function power(x, fs, freqs) {
  const n = x.length, m = mean(x), w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = (x[i] - m) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));
  return freqs.map(f => {
    const c = 2 * Math.cos(2 * Math.PI * f / fs);
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) { const s = w[i] + c * a - b; b = a; a = s; }
    return Math.max(0, a * a + b * b - c * a * b);
  });
}

/** Plane-Orthogonal-to-Skin projection (Wang et al., 2017), 1.6 s overlap-add windows. */
export function pos(r, g, b, fs) {
  const n = g.length, l = Math.round(1.6 * fs), out = new Float64Array(n);
  const x = new Float64Array(l), y = new Float64Array(l);
  for (let s = 0; s + l <= n; s++) {
    let mr = 0, mg = 0, mb = 0;
    for (let i = s; i < s + l; i++) { mr += r[i]; mg += g[i]; mb += b[i]; }
    if (!(mr > 0 && mg > 0 && mb > 0)) continue;
    for (let i = 0; i < l; i++) {
      const R = r[s + i] * l / mr, G = g[s + i] * l / mg, B = b[s + i] * l / mb;
      x[i] = G - B; y[i] = G + B - 2 * R;
    }
    const a = std(x) / (std(y) || 1e-9);
    let m = 0;
    for (let i = 0; i < l; i++) { x[i] += a * y[i]; m += x[i]; }
    m /= l;
    for (let i = 0; i < l; i++) out[s + i] += x[i] - m;
  }
  return out;
}
