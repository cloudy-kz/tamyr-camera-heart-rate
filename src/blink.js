// Counts blinks from how open the eyes are, using the same face points as the pulse scan.
export const EYES = [[33, 160, 158, 133, 153, 144], [362, 385, 387, 263, 373, 380]];   // corner, two upper, corner, two lower
export const LENGTH = 60;                       // seconds: people blink too rarely for a shorter scan
export const DEFAULTS = { drop: .7, back: .35, before: .35, after: .8 };
const ALONE = .25;                             // seconds: two dips closer than this are one blink
const SLOWEST = 10;                            // frames per second: below this quick blinks fall between frames

/** Height of the eye opening relative to its width, mean of both eyes: about 0.3 open, near 0.1 shut. */
export function openness(lm, W, H) {
  const d = (a, b) => Math.hypot((lm[a].x - lm[b].x) * W, (lm[a].y - lm[b].y) * H);
  return EYES.reduce((s, [a, u1, u2, b, l2, l1]) => s + (d(u1, l1) + d(u2, l2)) / (2 * d(a, b)), 0) / EYES.length;
}

/**
 * Times of blinks in samples { t, open }. A blink is a sudden dip with a quick return: the lowest point is well below
 * how open the eyes were a moment before and a moment after. Looking down narrows the eyes too, but they stay narrow.
 */
export function blinks(samples, options = {}) {
  const { drop, back, before, after } = { ...DEFAULTS, ...options }, found = [];
  for (let i = 1; i < samples.length - 1; i++) {
    const { t, open } = samples[i];
    let was = 0, next = 0, lowest = true;
    for (let k = i - 1; k >= 0 && samples[k].t >= t - before; k--) { was = Math.max(was, samples[k].open); if (samples[k].open <= open && t - samples[k].t < ALONE) lowest = false; }
    for (let k = i + 1; lowest && k < samples.length && samples[k].t <= t + after; k++) { next = Math.max(next, samples[k].open); if (samples[k].open < open && samples[k].t - t < ALONE) lowest = false; }
    if (lowest && open < was * drop && next - open > (was - open) * back) found.push(t);
  }
  return found;
}

/** Blinks per minute, or null when the eyes were out of sight too often or the frames came too rarely to catch blinks. */
export function rate(samples, frames) {
  if (samples.length < 2) return null;
  const time = samples.at(-1).t - samples[0].t;
  if (time < LENGTH * .8 || samples.length < frames * .9 || samples.length / time < SLOWEST) return null;
  return Math.round(blinks(samples).length / time * 60);
}
