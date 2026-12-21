// Turns a camera frame plus face landmarks into the two things the engine needs:
// a 36x36 face crop for the neural network, and mean skin colour per facial region.

export const SIZE = 36;
// MediaPipe Face Mesh indices.
export const REGIONS = [
  [109, 10, 338, 337, 336, 9, 107, 108],              // forehead, centre
  [54, 103, 67, 109, 108, 107, 66, 105, 63, 68],      // forehead, one side
  [338, 297, 332, 284, 298, 293, 334, 296, 336, 337], // forehead, other side
  [117, 118, 101, 36, 203, 206, 207, 187, 123],       // cheek
  [346, 347, 330, 266, 423, 426, 427, 411, 352],      // other cheek
  [6, 174, 198, 49, 48, 5, 278, 279, 420, 399],       // nose
];
export const N_REGIONS = REGIONS.length;

/** Face box in pixels: mesh extent, smoothed over time so the crop does not jitter. */
export function faceBox(lm, W, H, prev) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of lm) { x0 = Math.min(x0, p.x * W); x1 = Math.max(x1, p.x * W); y0 = Math.min(y0, p.y * H); y1 = Math.max(y1, p.y * H); }
  const raw = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  if (!prev || Math.hypot(raw.x - prev.x, raw.y - prev.y) > raw.w * 0.5) return raw;
  const k = 0.13, o = {};
  for (const d of ['x', 'y', 'w', 'h']) o[d] = prev[d] + k * (raw[d] - prev[d]);
  return o;
}

/** Area-average an RGBA buffer (w x h) down to SIZE x SIZE x RGB, values 0..1. */
export function shrink(px, w, h) {
  const out = new Float32Array(SIZE * SIZE * 3);
  for (let cy = 0; cy < SIZE; cy++) {
    const ya = Math.floor(cy * h / SIZE), yb = Math.max(ya + 1, Math.floor((cy + 1) * h / SIZE));
    for (let cx = 0; cx < SIZE; cx++) {
      const xa = Math.floor(cx * w / SIZE), xb = Math.max(xa + 1, Math.floor((cx + 1) * w / SIZE));
      let r = 0, g = 0, b = 0;
      for (let y = ya; y < yb; y++) for (let i = (y * w + xa) * 4, e = (y * w + xb) * 4; i < e; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
      const n = (yb - ya) * (xb - xa) * 255, k = (cy * SIZE + cx) * 3;
      out[k] = r / n; out[k + 1] = g / n; out[k + 2] = b / n;
    }
  }
  return out;
}

/** Mean RGB (0..255) inside each region polygon, read from the same pixel buffer. */
export function regionMeans(px, w, h, lm, W, H, box) {
  return REGIONS.map(idx => {
    const P = idx.map(i => [lm[i].x * W - box.x, lm[i].y * H - box.y]);
    const ya = Math.max(0, Math.ceil(Math.min(...P.map(p => p[1])))), yb = Math.min(h - 1, Math.max(...P.map(p => p[1])));
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = ya; y <= yb; y++) {
      const xs = [];
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, yi] = P[i], [xj, yj] = P[j];
        if ((yi > y) !== (yj > y)) xs.push(xi + (y - yi) * (xj - xi) / (yj - yi));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.max(0, Math.ceil(xs[k])), z = Math.min(w - 1, Math.floor(xs[k + 1]));
        for (let x = a, i = (y * w + a) * 4; x <= z; x++, i += 4) {
          if (px[i] > 250 || px[i] < 20) continue;      // blown out or black
          r += px[i]; g += px[i + 1]; b += px[i + 2]; n++;
        }
      }
    }
    return n > 20 ? [r / n, g / n, b / n] : null;
  });
}
