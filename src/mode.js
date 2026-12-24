// How the page is being used, from its address:
//   ?mode=embed  inside another site's iframe; &send=1 lets the person hand the result to that site
//   ?mode=kiosk  a shared tablet: one tap to measure, and the result clears itself
// Both keep nothing on the device. &lang= and &theme= set the look.
export function parse(search) {
  const q = new URLSearchParams(search), pick = (k, list) => list.includes(q.get(k)) ? q.get(k) : null;
  const mode = pick('mode', ['embed', 'kiosk']);
  return { mode, send: mode === 'embed' && q.get('send') === '1', theme: mode && pick('theme', ['light', 'dark']) };
}
/** Origin of the page around the iframe, or null when there is none or it hides itself. */
export function host(win = window) {
  if (win.parent === win) return null;
  try { return new URL(win.location.ancestorOrigins?.[0] ?? win.document.referrer).origin.match(/^https?:.*/)?.[0] ?? null; } catch { return null; }
}
export const message = r => ({ type: 'tamyr-result', bpm: r.bpm, spread: r.spread, quality: r.quality, measuredAt: new Date(r.ts).toISOString() });
