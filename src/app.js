import { createTracker } from './tracker.js';
import { createEngine } from './engine.js';
import { REGIONS } from './face.js';
import { T, LANGS, pickLang } from './i18n.js';
import * as store from './store.js';

const $ = id => document.getElementById(id), all = s => document.querySelectorAll(s);
const body = document.body, ACCENT = '#FF5A47', TAGS = ['Rest', 'Sport', 'Coffee', 'Stress', 'Morning'];
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs) => { const e = document.createElementNS(SVG, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const icon = (name, cls = '') => { const s = svg('svg', { class: `ic ${cls}`, 'aria-hidden': 'true' }); s.append(svg('use', { href: `#i-${name}` })); return s; };

const set = store.settings(), engine = createEngine();
let lang = pickLang(), tracker, worker, source = null, run = null, last = null, current = null, tag = 'Rest', period = 30;
const t = k => T[lang][k] ?? T.en[k] ?? k;
// Browsers rarely ship Kazakh formats; Russian ones use the same decimal comma and 24-hour clock.
const locale = () => lang === 'kk' ? 'ru' : lang;
const num = (x, d = 1) => new Intl.NumberFormat(locale(), { maximumFractionDigits: d, minimumFractionDigits: d }).format(x);
const save = patch => { Object.assign(set, patch); store.saveSettings(set); render(); };

// ---------- everything that is not live ----------
function choices(node, cls, items, value, pick) {
  node.replaceChildren(...items.map(([v, label]) => {
    const b = el('button', cls, label); b.setAttribute('aria-pressed', v === value);
    b.onclick = () => { pick(v); [...node.children].find(x => x.textContent === label)?.focus(); };
    return b;
  }));
}
const setLang = k => { lang = k; localStorage.setItem('tamyr.lang', k); render(); };
const theme = () => set.theme === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : set.theme;

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dataset.theme = theme();
  document.querySelector('meta[name=theme-color]').content = theme() === 'light' ? '#F3F3F1' : '#0E0F11';
  all('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  all('[data-label]').forEach(e => e.setAttribute('aria-label', t(e.dataset.label)));
  all('[data-num]').forEach(e => { e.textContent = num(+e.dataset.num); });
  all('[data-dur-text]').forEach(e => { e.textContent = `${set.dur} ${t('sec')}`; });
  $('lang-code').textContent = LANGS[lang];
  const langs = Object.entries(LANGS);
  choices($('welcome-lang'), 'seg__i', langs, lang, setLang);
  choices($('lang-seg'), 'seg__i', langs, lang, setLang);
  choices($('theme'), 'seg__i', [['auto', t('auto')], ['dark', t('darkT')], ['light', t('lightT')]], set.theme, v => save({ theme: v }));
  choices($('period'), 'seg__i', [[7, t('d7')], [30, t('d30')], [90, t('d90')]], period, v => { period = v; render(); });
  choices($('tags'), 'chip', TAGS.map(k => [k, t('tag' + k)]), tag, v => { tag = v; render(); });
  choices($('profiles'), 'chip', store.profiles().map(p => [p.id, p.name || t('me')]), set.profile, v => save({ profile: v }));
  const add = el('button', 'chip chip--icon'); add.append(icon('plus')); add.setAttribute('aria-label', t('addProfile'));
  add.onclick = () => { const name = prompt(t('profileName'))?.trim().slice(0, 24); if (name) save({ profile: store.addProfile(name) }); };
  $('profiles').append(add);
  for (const k of ['sound', 'vib']) $(k).setAttribute('aria-checked', set[k]);
  $('vib-row').hidden = !navigator.vibrate;
  const off = !!navigator.serviceWorker?.controller;
  $('offline').textContent = t(off ? 'yes' : 'no'); $('offline').className = off ? 'ok' : 'mu';
  if (coachKey) $('coach').textContent = t(coachKey);
  startLabel(); renderResult(); renderHistory(); status();
}
function startLabel() {
  $('start').disabled = !tracker;
  $('start').textContent = t(tracker ? source ? 'start' : 'cameraOn' : 'loading');
}
function go(tab) {
  if (tab !== 'measure') { if (run) cancel(); closeSource(); }
  body.dataset.tab = tab;
  all('[data-go]').forEach(b => b.dataset.go === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  scrollTo(0, 0); render();
}
function phase(p) { body.dataset.phase = p; status(); }
function status() {
  const p = body.dataset.phase;
  const s = p === 'scan' ? t('scanning') : p === 'result' ? t('done') : source && tracker ? t(body.classList.contains('has-face') ? 'faceFound' : 'noFace') : '';
  if ($('status').textContent !== s) $('status').textContent = s;
  $('status').hidden = !s; $('timer').hidden = p !== 'scan';
}
let coachKey = null;
function coach(k) { if (k !== coachKey) { coachKey = k; $('coach').textContent = k ? t(k) : ''; } }

// ---------- models (all local files) ----------
async function load() {
  worker = new Worker(new URL('./net-worker.js', import.meta.url), { type: 'module' });
  const ready = new Promise((ok, fail) => worker.addEventListener('message', function h(e) {
    if (e.data.type === 'ready') { worker.removeEventListener('message', h); ok(); }
    if (e.data.type === 'error') fail(new Error(e.data.message));
  }));
  worker.addEventListener('message', onPulse);
  [tracker] = await Promise.all([createTracker(), ready]);
  startLabel(); status();
}
const pending = new Map();
let frameId = 0;
function onPulse({ data }) {
  if (data.type !== 'bvp') return;
  const s = pending.get(data.id); pending.delete(data.id);
  if (s && run) { s.bvp = data.v; engine.push(s); }
}

// ---------- camera or file ----------
async function openCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false,
  });
  const v = $('video'); v.removeAttribute('src'); v.srcObject = stream; $('stage').classList.add('is-mirrored'); await v.play();
  // After auto-exposure settles, freeze exposure and white balance where the browser allows it:
  // automatic corrections otherwise add slow colour drifts on top of the pulse.
  setTimeout(() => {
    const [track] = stream.getVideoTracks(), caps = track.getCapabilities?.() || {}, adv = {};
    if (caps.exposureMode?.includes('manual')) adv.exposureMode = 'manual';
    if (caps.whiteBalanceMode?.includes('manual')) adv.whiteBalanceMode = 'manual';
    if (Object.keys(adv).length) track.applyConstraints({ advanced: [adv] }).catch(() => {});
  }, 2500);
  return { file: false, close: () => { v.pause(); stream.getTracks().forEach(tr => tr.stop()); } };
}
async function openFile(file) {
  const v = $('video'), href = URL.createObjectURL(file);
  v.srcObject = null; v.src = href; v.muted = true; $('stage').classList.remove('is-mirrored'); await v.play();
  return { file: true, close: () => { v.pause(); URL.revokeObjectURL(href); } };
}
/** Stops the camera. After a finished scan the last frame stays on screen. */
function closeSource() {
  const v = $('video');
  source?.close(); source = null; body.classList.remove('has-face'); all('#checks li').forEach(li => { li.className = ''; });
  drawRegions(null);
  if (body.dataset.phase === 'idle') { v.srcObject = null; v.removeAttribute('src'); v.load(); }
  startLabel(); status();
}
/** Opens the preview; returns false and says why when the camera cannot be used. */
let opening = false;
async function preview(file) {
  if (opening) return false;
  opening = true; closeSource(); coach(null);
  try { source = await (file ? openFile(file) : openCamera()); }
  catch (e) { coach(e.name === 'NotAllowedError' ? 'allow' : 'noCamera'); return false; }
  finally { opening = false; }
  if (body.dataset.tab !== 'measure') { closeSource(); return false; }
  startLabel(); status(); loop(source); return true;
}

// ---------- measuring ----------
let audio;
async function measure(file) {
  if (!tracker || run) return;
  if (set.sound) (audio ??= new AudioContext()).resume();
  phase('idle');
  if ((file || !source) && !await preview(file)) return;
  engine.reset(); tracker.reset(); worker.postMessage({ type: 'reset' }); pending.clear();
  run = { t0: null, next: 0, slow: 0, marks: [], problems: {}, file: source.file };
  const mine = run;
  navigator.wakeLock?.request('screen').then(l => run === mine ? (mine.lock = l) : l.release()).catch(() => {});
  live(null); marks(); progress(0, 0);
  phase('scan'); drawWave();
}
function cancel() { run?.lock?.release(); run = null; progress(0, 0); coach(null); phase('idle'); }
function finish() {
  const r = run, s = engine.summary(); r.lock?.release(); run = null; coach(null);
  const good = r.marks.filter(m => m === 'good').length, total = r.marks.filter(Boolean).length;
  if (s.bpm) {
    current = { ts: Date.now(), bpm: Math.round(s.bpm), quality: +s.quality.toFixed(2), coverage: +(s.coverage || 0).toFixed(2), spread: +s.spread.toFixed(1), good, total };
    tag = 'Rest'; tapMode(false); $('save').disabled = false; progress(1, 0);
    phase('result');
  } else {
    const why = Object.entries(r.problems).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
    r.why = why.length ? why : ['lowSignal'];
    $('why').replaceChildren(...r.why.map(k => {
      const li = el('li'), text = el('span'); text.dataset.t = k;
      li.append(icon({ dark: 'sun', bright: 'sun', moving: 'move', noFace: 'face', closer: 'face' }[k] || 'activity', 'warn'), text); return li;
    }));
    $('w-good').textContent = `${good}/${total}`;
    phase('weak');
  }
  closeSource(); render();
  if (set.sound && audio) beep();
  if (set.vib) navigator.vibrate?.(120);
}
function beep() {
  const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
  o.frequency.value = 660; g.gain.setValueAtTime(.15, now); g.gain.exponentialRampToValueAtTime(.001, now + .35);
  o.connect(g).connect(audio.destination); o.start(now); o.stop(now + .35);
}

function loop(mine) {
  const v = $('video');
  let still = 0, prev = null, n = 0, lastTs = -1;
  // Frame callbacks can stop without an error (seen in Chrome), so a timer keeps the scan moving.
  const next = () => {
    let done = false, timer;
    const once = (now, meta) => { if (!done) { done = true; clearTimeout(timer); step(now, meta); } };
    timer = setTimeout(() => once(performance.now(), {}), 700);
    v.requestVideoFrameCallback ? v.requestVideoFrameCallback(once) : requestAnimationFrame(now => once(now, {}));
  };
  const step = (now, meta) => {
    if (source !== mine) return;
    if (!tracker || !v.videoWidth) return next();
    const ts = lastTs = Math.max(lastTs + .001, mine.file ? (meta.mediaTime ?? v.currentTime) : (meta.captureTime ?? meta.expectedDisplayTime ?? now) / 1000);
    const began = performance.now(), f = tracker.process(v, v.videoWidth, v.videoHeight, ts), spent = performance.now() - began;
    let problem = 'noFace', state = { light: null, face: false, still: null };
    if (f) {
      if (prev && ts > prev.ts) still = .9 * still + .1 * Math.hypot(f.nose[0] - prev.nose[0], f.nose[1] - prev.nose[1]) / (ts - prev.ts);
      const g = f.regions.filter(Boolean).map(c => c[1]), lum = g.reduce((a, b) => a + b, 0) / (g.length || 1);
      problem = f.size < .16 ? 'closer' : lum < 45 ? 'dark' : lum > 225 ? 'bright' : still > .35 ? 'moving' : null;
      state = { light: lum >= 45 && lum <= 225, face: f.size >= .16, still: still <= .35 };
    }
    prev = f && { ts, nose: f.nose };
    if (n++ % 10 === 0) check(state);
    drawRegions(f);
    if (run) collect(f, ts, problem, spent);
    next();
  };
  v.onended = () => { if (source === mine && run) finish(); };
  next();
}
function check(state) {
  for (const li of all('#checks li')) { const s = state[li.dataset.check]; li.className = s === null ? '' : s ? 'is-ok' : 'is-bad'; }
  body.classList.toggle('has-face', state.face); status();
}
function collect(f, ts, problem, spent) {
  run.t0 ??= ts;
  const tt = ts - run.t0, dur = run.file ? Math.min($('video').duration || set.dur, 120) : set.dur;
  run.slow = .9 * run.slow + .1 * spent;
  if (f) {
    const id = ++frameId;
    pending.set(id, { t: tt, regions: f.regions, nose: f.nose, size: f.size, bvp: NaN });
    worker.postMessage({ type: 'step', id, crop: f.crop, t: tt }, [f.crop.buffer]);
  }
  if (tt >= run.next) {
    run.next = Math.floor(tt) + 1;
    const r = f ? engine.update() : null; last = r;
    problem ??= run.slow > 70 ? 'slow' : null;
    if (problem) run.problems[problem] = (run.problems[problem] || 0) + 1;
    run.marks.push(r ? r.ok ? 'good' : 'bad' : f ? null : 'bad');
    coach(problem || 'hold'); live(r); marks(); drawWave();
  }
  progress(Math.min(1, tt / dur), tt);
  if (tt >= dur) finish();
}
function live(r) {
  $('bpm').textContent = r?.ok ? Math.round(r.bpm) : '--'; $('bpm').classList.toggle('is-empty', !r?.ok);
  const [k, cls] = !r ? ['sigWait', 'mu'] : r.quality >= .5 ? ['sigGood', 'ok'] : r.ok ? ['sigMid', 'ok'] : ['sigBad', 'warn'];
  $('signal').textContent = t(k); $('signal').className = cls;
  const on = r ? Math.max(1, Math.round(r.quality * 10)) : 0;
  [...$('bars').children].forEach((b, i) => { b.className = i < on ? 'is-on' : ''; });
}
function marks() {
  const m = run.marks, total = run.file ? Math.round(Math.min($('video').duration || set.dur, 120)) : set.dur;
  if ($('ticks').children.length !== total) $('ticks').replaceChildren(...Array.from({ length: total }, () => el('i')));
  [...$('ticks').children].forEach((b, i) => { b.className = m[i] ? `is-${m[i]}` : ''; });
  $('good').textContent = `${m.filter(x => x === 'good').length} ${t('of')} ${total} ${t('sec')}`;
}
function progress(p, sec) {
  $('stage').style.setProperty('--progress', p.toFixed(3));
  $('timer').textContent = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
}

/** Shows the exact skin areas the signal is read from. */
function drawRegions(f) {
  const c = $('overlay'), v = $('video'), ctx = c.getContext('2d');
  if (c.width !== v.videoWidth || c.height !== v.videoHeight) { c.width = v.videoWidth; c.height = v.videoHeight; }
  ctx.clearRect(0, 0, c.width, c.height);
  if (!f || !run) return;
  ctx.fillStyle = ACCENT; ctx.filter = `blur(${Math.round(f.box.w / 40)}px)`;
  for (const idx of REGIONS) { ctx.beginPath(); idx.forEach((k, i) => ctx[i ? 'lineTo' : 'moveTo'](f.lm[k].x * c.width, f.lm[k].y * c.height)); ctx.fill(); }
  ctx.filter = 'none';
}
function drawWave() {
  const c = $('wave'), ctx = c.getContext('2d'), s = engine.samples.slice(-150).map(x => x.bvp).filter(Number.isFinite), k = devicePixelRatio;
  c.width = c.clientWidth * k; c.height = c.clientHeight * k;
  if (s.length < 10) return;
  const lo = Math.min(...s), sc = Math.max(...s) - lo || 1;
  ctx.beginPath(); ctx.strokeStyle = ACCENT; ctx.lineWidth = 2.5 * k; ctx.lineJoin = 'round';
  s.forEach((y, i) => ctx[i ? 'lineTo' : 'moveTo'](i / (s.length - 1) * c.width, c.height * (.9 - .75 * (y - lo) / sc)));
  ctx.stroke();
}

// ---------- result ----------
const median = a => { const s = a.slice().sort((x, y) => x - y); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
/** Median of saved resting measurements; needs at least three. */
const usual = () => { const h = store.history(set.profile).filter(x => !x.tag || x.tag === 'Rest' || x.tag === 'Morning').slice(-30); return h.length >= 3 ? Math.round(median(h.map(x => x.bpm))) : null; };
function renderResult() {
  $('save').textContent = t($('save').disabled ? 'saved' : 'save');
  if (!current) return;
  $('r-bpm').textContent = current.bpm;
  $('r-time').textContent = new Intl.DateTimeFormat(locale(), { timeStyle: 'short' }).format(current.ts);
  $('r-mark').style.setProperty('--at', Math.max(0, Math.min(1, (current.bpm - 50) / 70)));
  $('r-spread').textContent = '±' + num(current.spread);
  $('r-good').textContent = `${current.good}/${current.total}`;
  $('r-usual').textContent = usual() ?? t('na');
}
$('save').onclick = () => {
  const { good, total, ...rec } = current;
  store.addRecord(set.profile, { ...rec, tag }); $('save').disabled = true; render();
};
let taps = [];
function tapMode(open) { $('tap-box').hidden = !open; $('tags').hidden = open; $('tap-open').setAttribute('aria-expanded', open); taps = []; $('tap-out').textContent = t('tapHint'); }
function onTap() {
  const now = performance.now(); if (taps.length && now - taps.at(-1) > 3000) taps = [];
  taps.push(now);
  if (taps.length > 4) $('tap-out').textContent = `${t('tapResult')}: ${Math.round(60000 / median(taps.slice(1).map((x, i) => x - taps[i])))} ${t('bpm')}`;
}
$('tap-open').onclick = () => tapMode($('tap-box').hidden);
$('tap').onpointerdown = onTap;
$('tap').onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) onTap(); };

// ---------- history (this browser only) ----------
const dayOf = ts => new Date(ts).setHours(0, 0, 0, 0);
function when(ts) {
  const d = Math.round((dayOf(Date.now()) - dayOf(ts)) / 864e5), time = new Intl.DateTimeFormat(locale(), { timeStyle: 'short' }).format(ts);
  return `${d === 0 ? t('today') : d === 1 ? t('yesterday') : new Intl.DateTimeFormat(locale(), { day: 'numeric', month: lang === 'kk' ? '2-digit' : 'short' }).format(ts)} ${time}`;
}
function renderHistory() {
  const h = store.history(set.profile), since = Date.now() - period * 864e5, recent = h.filter(x => x.ts >= since), b = recent.map(x => x.bpm);
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, half = b.length >> 1;
  $('export').hidden = !h.length;
  $('h-avg').textContent = b.length ? Math.round(mean(b)) : '--'; $('h-avg').classList.toggle('is-empty', !b.length);
  const tr = b.length >= 4 ? Math.round(mean(b.slice(half)) - mean(b.slice(0, half))) : null;
  $('h-trend').textContent = tr === null ? t('na') : `${tr > 0 ? '+' : tr < 0 ? '-' : ''}${Math.abs(tr)}`;
  $('h-count').textContent = b.length;
  $('h-list').replaceChildren(...(h.length ? h.slice(-4).reverse().map(x => {
    const li = el('li'); li.append(el('b', 'list__bpm num', x.bpm), el('span', 'list__tag', x.note || t('tag' + (x.tag || 'Rest'))), el('span', 'fine num', when(x.ts))); return li;
  }) : [el('li', 'mu', t('empty'))]));
  chart(recent, since);
}
function chart(rows, since) {
  const c = $('chart'); c.setAttribute('aria-label', t('chart')); c.toggleAttribute('hidden', rows.length < 2);
  if (rows.length < 2) return;
  const s = rows.map(r => r.bpm).sort((x, y) => x - y), lo = s[0] - 6, hi = s.at(-1) + 6, end = rows.at(-1), q = p => s[Math.round(p * (s.length - 1))];
  const X = ts => 10 + (ts - since) / (Date.now() - since) * 580, Y = v => 190 - (v - lo) / (hi - lo) * 180;
  c.replaceChildren(
    svg('rect', { class: 'chart__band', x: 0, width: 600, y: Y(q(.8)) - 4, height: Y(q(.2)) - Y(q(.8)) + 8, rx: 6 }),
    svg('polyline', { class: 'chart__line', points: rows.map(r => `${X(r.ts).toFixed(1)},${Y(r.bpm).toFixed(1)}`).join(' ') }),
    svg('circle', { class: 'chart__dot', cx: X(end.ts), cy: Y(end.bpm), r: 7 }));
}
function download(name, text, type) {
  const a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  $('export').open = false;
}
$('csv').onclick = () => {
  // A leading apostrophe stops spreadsheets from running text that looks like a formula.
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s) && isNaN(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
  const rows = [['time', 'bpm', 'quality', 'spread', 'tag', 'note'], ...store.history(set.profile).map(x => [new Date(x.ts).toISOString(), x.bpm, x.quality, x.spread, x.tag, x.note])];
  download('tamyr-history.csv', rows.map(r => r.map(cell).join(',')).join('\n'), 'text/csv');
};
$('json').onclick = () => download('tamyr-history.json', JSON.stringify(store.history(set.profile), null, 1), 'application/json');
$('report').onclick = () => {
  $('export').open = false; const w = open('', '_blank'); if (!w) return;
  const d = w.document, p = store.profiles().find(x => x.id === set.profile);
  const add = (k, text) => { const e = d.createElement(k); e.textContent = text; d.body.append(e); return e; };
  d.title = 'Tamyr'; add('h1', `Tamyr: ${p?.name || t('history')}`); add('p', t('reportNote'));
  const tb = d.createElement('table'); tb.border = 1; tb.cellPadding = 6; d.body.append(tb);
  const line = cells => { const tr = tb.insertRow(); cells.forEach(v => { tr.insertCell().textContent = v; }); };
  line([t('time'), t('bpm'), t('quality'), t('tag')]);
  for (const x of store.history(set.profile)) line([new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(x.ts), x.bpm, Math.round(x.quality * 100) + '%', x.note || t('tag' + (x.tag || 'Rest'))]);
  w.print();
};

// ---------- wiring ----------
$('bars').append(...Array.from({ length: 10 }, () => el('i')));
all('[data-go]').forEach(b => { b.onclick = () => go(b.dataset.go); });
all('[data-dur]').forEach(b => { b.onclick = () => save({ dur: set.dur === 30 ? 60 : 30 }); });
all('[data-again]').forEach(b => { b.onclick = () => measure(); });
$('lang').onclick = () => { const k = Object.keys(LANGS); setLang(k[(k.indexOf(lang) + 1) % k.length]); };
$('welcome-go').onclick = () => { save({ seen: true }); go('measure'); preview(); };
$('start').onclick = () => source ? measure() : preview();
$('stop').onclick = cancel;
$('file').onchange = e => { const f = e.target.files[0]; if (f) measure(f); e.target.value = ''; };
for (const k of ['sound', 'vib']) $(k).onclick = () => save({ [k]: !set[k] });
$('clear').onclick = () => { if (!confirm(t('clearAsk'))) return; store.clear(); Object.assign(set, store.settings()); current = null; phase('idle'); render(); };
matchMedia('(prefers-color-scheme: light)').addEventListener('change', render);
let deferred;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('install-row').hidden = false; });
$('install').onclick = () => { deferred?.prompt(); $('install-row').hidden = true; };
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', render);
}

go(set.seen ? 'measure' : 'welcome');
load().catch(e => { console.error(e); coach('loadFail'); });
window.tamyr = { engine, get last() { return last; } };   // handy for debugging in the console
