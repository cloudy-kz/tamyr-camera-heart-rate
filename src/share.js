// Measurements travel inside the link itself, after the "#", which browsers never send to a server.
// Eight bytes each: minute (4), bpm, quality in %, spread x10, tag. Names and notes are left out.
const TAGS = ['Rest', 'Sport', 'Coffee', 'Stress', 'Morning'], VERSION = 1, SIZE = 8;
export const LIMIT = 120;   // about 1300 characters, which messengers still keep as one link

const byte = x => Math.max(0, Math.min(255, Math.round(x) || 0));

export function pack(records) {
  const rows = records.slice(-LIMIT), v = new DataView(new ArrayBuffer(1 + rows.length * SIZE));
  v.setUint8(0, VERSION);
  rows.forEach((r, i) => {
    const at = 1 + i * SIZE;
    v.setUint32(at, Math.floor(r.ts / 6e4));
    [r.bpm, r.quality * 100, r.spread * 10, Math.max(0, TAGS.indexOf(r.tag))].forEach((x, k) => v.setUint8(at + 4 + k, byte(x)));
  });
  return btoa(String.fromCharCode(...new Uint8Array(v.buffer))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/** Returns the measurements, or null when the link is damaged. Links come from other people, so every value is checked. */
export function unpack(text) {
  let bytes;
  try { bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)); } catch { return null; }
  const n = (bytes.length - 1) / SIZE, v = new DataView(bytes.buffer);
  if (bytes[0] !== VERSION || n < 1 || n > LIMIT || !Number.isInteger(n)) return null;
  const rows = Array.from({ length: n }, (_, i) => {
    const at = 1 + i * SIZE;
    return { ts: v.getUint32(at) * 6e4, bpm: bytes[at + 4], quality: bytes[at + 5] / 100, spread: bytes[at + 6] / 10, tag: TAGS[bytes[at + 7]] };
  });
  const ok = r => r.bpm >= 30 && r.bpm <= 240 && r.quality <= 1 && r.tag && r.ts > 0 && r.ts < Date.now() + 864e5;
  return rows.every(ok) ? rows.sort((a, b) => a.ts - b.ts) : null;
}

/** Adds only the measurements that are not there yet, so opening a newer link updates the same person. */
export function merge(own, incoming) {
  const minute = r => Math.floor(r.ts / 6e4), have = new Set(own.map(minute));
  return [...own, ...incoming.filter(r => !have.has(minute(r)))].sort((a, b) => a.ts - b.ts);
}
