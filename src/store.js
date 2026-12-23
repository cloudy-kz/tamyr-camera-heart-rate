// Everything the app remembers lives in this browser's localStorage.
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const key = id => id === 'me' ? 'tamyr.history' : `tamyr.history.${id}`;

/** Scan lengths to choose from, seconds; the first is the default. */
export const LENGTHS = [10, 20, 30, 60];
export const settings = () => {
  const old = read('tamyr.settings', {}), s = { theme: 'auto', sound: true, vib: false, profile: 'me', seen: false, ...old, v: 2 };
  // Before v2 the default was 20 s and got saved with any other preference, so it was not a choice.
  if (!LENGTHS.includes(s.dur) || (old.v !== 2 && s.dur !== 60)) s.dur = LENGTHS[0];
  return s;
};
export const saveSettings = s => write('tamyr.settings', s);
export const profiles = () => read('tamyr.profiles', [{ id: 'me' }]);
export function addProfile(name) {
  const id = Date.now().toString(36);
  write('tamyr.profiles', [...profiles(), { id, name }]);
  return id;
}
export const history = id => read(key(id), []);
export const setHistory = (id, h) => write(key(id), h);
export const addRecord = (id, r) => write(key(id), [...history(id), r]);
/** Deletes measurements and profiles; keeps theme, language and other preferences. */
export function clear() {
  const keep = { ...settings(), profile: 'me' };
  Object.keys(localStorage).filter(k => k.startsWith('tamyr.') && k !== 'tamyr.lang').forEach(k => localStorage.removeItem(k));
  saveSettings(keep);
}
