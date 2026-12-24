import { createTracking } from './tracking.js';
import { download as fetchModels } from './assets.js';
import { createEngine, scanDone, STRETCH } from './engine.js';
import { REGIONS } from './face.js';
import { EYES, openness, blinks, rate, LENGTH as BLINK_TIME } from './blink.js';
import { T, LANGS, pickLang } from './i18n.js';
import * as store from './store.js';
import { pack, unpack, merge, LIMIT as SHARED } from './share.js';
import { SERVICES, question, link } from './ask.js';
import { parse, host, message } from './mode.js';
import { ics, google } from './remind.js';

const $ = id => document.getElementById(id), all = s => document.querySelectorAll(s);
const overlay = document.getElementById('overlay').getContext('2d');
const body = document.body, ACCENT = '#FF5A47', TAGS = ['Rest', 'Sport', 'Coffee', 'Stress', 'Morning'];
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs) => { const e = document.createElementNS(SVG, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const icon = (name, cls = '') => { const s = svg('svg', { class: `ic ${cls}`, 'aria-hidden': 'true' }); s.append(svg('use', { href: `#i-${name}` })); return s; };

const set = store.settings(), engine = createEngine();
const { mode, send, theme: look } = parse(location.search), site = send ? host() : null, REST = 30;   // REST: seconds a kiosk waits before it clears the screen
if (mode) { body.dataset.mode = mode; Object.assign(set, { seen: true, dur: store.LENGTHS[0] }, look && { theme: look }); }
let lang = pickLang(), tracker, worker, source = null, run = null, last = null, current = null, saved = false, tag = 'Rest', period = 30;
let shared = null;   // measurements from someone's link; undefined when the link is damaged
let kind = 'pulse', blinkRate = null;   // what is being measured, and the finished blink count per minute
let loading, loaded = 0, failed = false, opening = 0, wasOpen = false, shown = {};   // shown: the light, face and still checks as displayed
const t = k => T[lang][k] ?? T.en[k] ?? k;
// Browsers rarely ship Kazakh formats; Russian ones use the same decimal comma and 24-hour clock.
const locale = () => lang === 'kk' ? 'ru' : lang;
const num = (x, d = 1) => new Intl.NumberFormat(locale(), { maximumFractionDigits: d, minimumFractionDigits: d }).format(x);
const save = patch => { Object.assign(set, patch); if (!mode) store.saveSettings(set); render(); };

// ---------- everything that is not live ----------
function choices(node, cls, items, value, pick) {
  // Buttons are kept and updated in place: replacing them would drop focus, hover and transitions.
  while (node.children.length > items.length) node.lastChild.remove();
  items.forEach(([v, label], i) => {
    const b = node.children[i] || node.appendChild(el('button', cls));
    if (b.textContent !== label) b.textContent = label;
    b.setAttribute('aria-pressed', v === value); b.onclick = () => pick(v);
  });
}
const setLang = k => { lang = k; if (!mode) localStorage.setItem('tamyr.lang', k); render(); };
const theme = () => set.theme === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : set.theme;

function render() {
  document.documentElement.lang = lang;
  document.documentElement.dataset.theme = theme();
  document.querySelector('meta[name=theme-color]').content = theme() === 'light' ? '#F3F3F1' : '#0E0F11';
  all('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  all('[data-label]').forEach(e => e.setAttribute('aria-label', t(e.dataset.label)));
  document.title = t('title');
  all('[data-page]').forEach(a => { a.href = (lang === 'en' ? '' : 'ru/') + a.dataset.page; });
  all('[data-num]').forEach(e => { e.textContent = num(+e.dataset.num); });
  all('[data-dur-text]').forEach(e => { e.textContent = `${set.dur} ${t('sec')}`; });
  $('lang-code').textContent = LANGS[lang];
  const langs = Object.entries(LANGS);
  choices($('welcome-lang'), 'seg__i', langs, lang, setLang);
  choices($('lang-seg'), 'seg__i', langs, lang, setLang);
  choices($('theme'), 'seg__i', [['auto', t('auto')], ['dark', t('darkT')], ['light', t('lightT')]], set.theme, v => save({ theme: v }));
  choices($('period'), 'seg__i', [[7, t('d7')], [30, t('d30')], [90, t('d90')]], period, v => { period = v; render(); });
  choices($('kinds'), 'seg__i', [['pulse', t('kindPulse')], ['blink', t('kindBlink')]], kind, setKind);
  choices($('tags'), 'chip', TAGS.map(k => [k, t('tag' + k)]), tag, v => { tag = v; render(); });
  choices($('profiles'), 'chip', store.profiles().map(p => [p.id, p.name || t('me')]), set.profile, v => save({ profile: v }));
  $('add-profile').onclick = () => { const name = prompt(t('profileName'))?.trim().slice(0, 24); if (name) save({ profile: store.addProfile(name) }); };
  for (const k of ['sound', 'vib']) $(k).setAttribute('aria-checked', set[k]);
  $('vib-row').hidden = !navigator.vibrate;
  const off = !!navigator.serviceWorker?.controller;
  $('offline').textContent = t(off ? 'yes' : 'no'); $('offline').className = off ? 'ok' : 'mu';
  if (coachKey) $('coach').textContent = t(coachKey);
  startLabel(); renderResult(); renderHistory(); renderAbout(); status();
}
function setKind(k) { kind = body.dataset.kind = k; render(); }
function startLabel() {
  const busy = !failed && (!tracker || opening > 0);
  $('start').disabled = busy; all('[data-again]').forEach(b => { b.disabled = busy; });
  $('start').textContent = failed ? t('again') : !tracker ? `${t('loading')} ${Math.floor(loaded * 99)}%` : opening ? t('opening') : source && kind === 'blink' ? `${t('start')}, ${BLINK_TIME} ${t('sec')}` : t(source || mode === 'kiosk' ? 'start' : 'cameraOn');
}
function go(tab) {
  if (body.dataset.tab === tab && body.classList.contains('is-ready')) return;
  if (tab !== 'measure') {
    if (run) cancel();
    opening = 0; closeSource();
    if (body.dataset.phase === 'weak' || saved || blinkRate !== null) leaveResult();   // nothing unsaved to come back to
  }
  body.dataset.tab = tab;
  all('[data-go]').forEach(b => b.dataset.go === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  scrollTo(0, 0); render();
  if (tab === 'measure' && wasOpen && body.dataset.phase === 'idle') preview();
}
function leaveResult() { blinkRate = null; relax(false); phase('idle'); $('stage').classList.remove('is-still'); progress(0, 0); }
function phase(p) { body.dataset.phase = p; status(); rest(); }
/** Kiosk: nobody at the tablet for a while, so clear the result and switch the camera off. */
let resting, auto = false;   // auto: start as soon as light, face and stillness are fine
function rest() {
  clearTimeout(resting);
  if (mode !== 'kiosk' || run || (body.dataset.phase === 'idle' && !source)) return;
  resting = setTimeout(() => { auto = false; current = null; lang = pickLang(); coach(null); closeSource(); leaveResult(); render(); }, REST * 1000);
}
function status() {
  const p = body.dataset.phase;
  const s = p === 'scan' ? t('scanning') : p === 'result' ? t('done') : source && tracker ? t(shown.face === undefined ? 'sigWait' : shown.face ? 'faceFound' : 'noFace') : '';
  if ($('status').textContent !== s) $('status').textContent = s;
  $('status').hidden = !s; $('timer').hidden = p !== 'scan';
}
let coachKey = null;
function coach(k) { if (k !== coachKey) { coachKey = k; $('coach').textContent = k ? t(k) : ''; } }

// ---------- models (all local files) ----------
async function load() {
  const urls = await fetchModels(p => { loaded = p; startLabel(); });
  worker = new Worker(new URL('./net-worker.js', import.meta.url), { type: 'module' });
  const ready = new Promise((ok, fail) => {
    worker.addEventListener('message', ({ data }) => { if (data.type === 'ready') ok(); if (data.type === 'error') fail(new Error(data.message)); });
    worker.addEventListener('error', e => fail(new Error(e.message)));
  });
  worker.addEventListener('message', onPulse); worker.postMessage({ type: 'init', urls });
  const [tr] = await Promise.all([createTracking(urls), ready]);
  Object.values(urls).forEach(u => URL.revokeObjectURL(u));
  tracker = tr; startLabel(); status();
}
const pending = new Map();
let frameId = 0;
function onPulse({ data }) {
  if (data.type !== 'bvp') return;
  const s = pending.get(data.id); pending.delete(data.id);
  if (s && run) { s.bvp = data.v; engine.push(s); }
}

// ---------- camera or file ----------
const video = $('video');
/** Resolves once there is a picture to show; until then the previous one stays on screen. */
async function picture() {
  await video.play();
  if (video.readyState < 2) await new Promise(ok => video.addEventListener('loadeddata', ok, { once: true }));
}
async function openCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false,
  });
  const src = { file: false, close: () => stream.getTracks().forEach(tr => tr.stop()) };
  src.start = () => { video.removeAttribute('src'); video.srcObject = stream; return picture(); };
  stream.getVideoTracks()[0].onended = () => { if (source === src) { if (run) cancel(); closeSource(); coach('noCamera'); } };
  // After auto-exposure settles, freeze exposure and white balance where the browser allows it:
  // automatic corrections otherwise add slow colour drifts on top of the pulse.
  setTimeout(() => {
    const [track] = stream.getVideoTracks(), caps = track.getCapabilities?.() || {}, adv = {};
    if (caps.exposureMode?.includes('manual')) adv.exposureMode = 'manual';
    if (caps.whiteBalanceMode?.includes('manual')) adv.whiteBalanceMode = 'manual';
    if (Object.keys(adv).length) track.applyConstraints({ advanced: [adv] }).catch(() => {});
  }, 2500);
  return src;
}
async function openFile(file) {
  const href = URL.createObjectURL(file);
  return {
    file: true, close: () => URL.revokeObjectURL(href),
    start: () => { video.srcObject = null; video.src = href; return picture(); },
  };
}
/** Stops the camera. After a finished scan the last picture stays on screen. */
function closeSource() {
  if (source && video.videoWidth) {
    const c = overlay.canvas; c.width = video.videoWidth; c.height = video.videoHeight;
    overlay.drawImage(video, 0, 0); $('stage').classList.add('is-still');
  }
  source?.close(); source = null; shown = {}; showChecks();
  $('stage').classList.remove('has-video');
  video.pause(); video.srcObject = null; video.removeAttribute('src');
  if (body.dataset.phase === 'idle') { $('stage').classList.remove('is-still'); clearRegions(); }
  startLabel(); status();
}
/** Opens the camera or a file; returns false and says why when that fails. The latest request wins. */
let request = 0;
async function preview(file) {
  const mine = opening = ++request, stale = () => mine !== opening;
  // Say what is needed only if the browser is still waiting for an answer.
  const hint = setTimeout(() => { if (!stale() && !file) coach('allow'); }, 1200);
  let next;
  startLabel();
  try {
    next = await (file ? openFile(file) : openCamera());
    if (stale()) { next.close(); return false; }
    clearTimeout(hint); coach(null); closeSource();
    await next.start();
    if (stale()) { next.close(); return false; }
  } catch (e) {
    next?.close(); if (stale()) return false;
    opening = 0; phase('idle'); closeSource(); progress(0, 0);
    coach(file ? 'badFile' : e.name === 'NotAllowedError' ? 'allow' : 'noCamera'); return false;
  } finally { clearTimeout(hint); }
  opening = 0; source = next; wasOpen = !file && !mode;
  $('stage').classList.toggle('is-mirrored', !file);
  $('stage').classList.remove('is-still'); clearRegions(); $('stage').classList.add('has-video');
  startLabel(); status(); loop(source); rest(); return true;
}
// A hidden page gets no frames, and nobody wants the camera light on in the background.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (source) { if (run) cancel(); closeSource(); } }
  else if (wasOpen && !source && !opening && body.dataset.tab === 'measure' && body.dataset.phase === 'idle') preview();
});

// ---------- measuring ----------
let audio;
async function measure(file) {
  if (run) return;
  auto = false;
  if (set.sound) (audio ??= new AudioContext()).resume();
  await loading; if (failed) return;
  if ((file || !source) && !await preview(file)) return;
  relax(false); blinkRate = null;
  engine.reset(); tracker.reset(); worker.postMessage({ type: 'reset' }); pending.clear();
  coach(null); run = { t0: null, next: 0, slow: 0, marks: [], problems: {}, now: {}, seen: 0, good: null, file: source.file, eyes: [], frames: 0 };
  const mine = run;
  navigator.wakeLock?.request('screen').then(l => run === mine ? (mine.lock = l) : l.release()).catch(() => {});
  live(null); marks(); progress(0, 0); if (kind === 'blink') $('bpm').textContent = 0;
  phase('scan'); wave(mine);
}
function cancel() {
  const { file, lock } = run; lock?.release(); run = null;
  progress(0, 0); coach(null); phase('idle'); clearRegions();
  if (file) closeSource();
}
function finish() {
  const r = run, s = kind === 'blink' ? {} : engine.summary(); r.lock?.release(); run = null; coach(null);
  const good = r.marks.filter(m => m === 'good').length, total = r.marks.filter(Boolean).length;
  if (kind === 'blink' && (blinkRate = rate(r.eyes, r.frames)) !== null) phase('result');
  else if (s.bpm) {
    current = { ts: Date.now(), bpm: Math.round(s.bpm), quality: +s.quality.toFixed(2), coverage: +(s.coverage || 0).toFixed(2), spread: +s.spread.toFixed(1), good, total };
    tag = 'Rest'; tapMode(false); saved = false;
    phase('result');
  } else {
    const why = Object.entries(r.problems).filter(([, n]) => n > r.frames * .1).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k);
    r.why = why.length ? why : [kind !== 'blink' ? 'lowSignal' : r.eyes.length < r.frames * .9 ? 'eyesLost' : 'slow'];
    $('why').replaceChildren(...r.why.map(k => {
      const li = el('li'), text = el('span'); text.dataset.t = k;
      li.append(icon({ dark: 'sun', bright: 'sun', moving: 'move', noFace: 'face', closer: 'face' }[k] || 'activity', 'warn'), text); return li;
    }));
    $('w-good').textContent = kind === 'blink' ? '' : `${good}/${total}`;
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
  const v = video, wait = {};
  let still = 0, prev = null, lastTs = -1;
  // Frame callbacks can stop without an error (seen in Chrome), so a timer keeps the scan moving.
  const next = () => {
    let done = false, timer;
    const once = (now, meta) => { if (!done) { done = true; clearTimeout(timer); step(now, meta); } };
    timer = setTimeout(() => once(performance.now(), {}), 700);
    v.requestVideoFrameCallback ? v.requestVideoFrameCallback(once) : requestAnimationFrame(now => once(now, {}));
  };
  const step = async (now, meta) => {
    if (source !== mine) return;
    if (!tracker || !v.videoWidth) return next();
    const ts = lastTs = Math.max(lastTs + .001, mine.file ? (meta.mediaTime ?? v.currentTime) : (meta.captureTime ?? meta.expectedDisplayTime ?? now) / 1000);
    const began = performance.now(), scan = run;
    let f = null;
    try { f = await tracker.process(v, v.videoWidth, v.videoHeight, ts); } catch (e) { console.warn(e); }
    if (source !== mine) return;
    const spent = performance.now() - began;
    let problem = 'noFace', state = { light: null, face: false, still: null };
    if (f) {
      if (prev && ts > prev.ts) still = .9 * still + .1 * Math.hypot(f.nose[0] - prev.nose[0], f.nose[1] - prev.nose[1]) / (ts - prev.ts);
      const g = f.regions.filter(Boolean).map(c => c[1]), lum = g.reduce((a, b) => a + b, 0) / (g.length || 1);
      problem = f.size < .16 ? 'closer' : lum < 45 ? 'dark' : lum > 225 ? 'bright' : still > .35 ? 'moving' : null;
      state = { light: lum >= 45 && lum <= 225, face: f.size >= .16, still: still <= .35 };
    }
    prev = f && { ts, nose: f.nose };
    settle(state, wait);
    if (run && run === scan) { drawRegions(f); (kind === 'blink' ? watch : collect)(f, ts, problem, spent); }
    next();
  };
  v.onended = () => { if (source === mine && run) finish(); };
  next();
}
/** A check changes on screen only after it has held for a moment, so borderline values do not flicker. */
function settle(state, wait) {
  const now = performance.now();
  let changed = false;
  for (const k in state) {
    if (!wait[k] || wait[k].v !== state[k]) wait[k] = { v: state[k], at: now };
    else if (now - wait[k].at > 350 && shown[k] !== state[k]) { shown[k] = state[k]; changed = true; }
  }
  if (changed) { showChecks(); status(); }
  if (auto && shown.light && shown.face && shown.still) measure();
}
function showChecks() {
  for (const li of all('#checks li')) { const s = shown[li.dataset.check]; li.className = s == null ? '' : s ? 'is-ok' : 'is-bad'; }
  body.classList.toggle('has-face', !!shown.face);
}
const scanLength = () => kind === 'blink' ? BLINK_TIME : run.file ? Math.min(video.duration || set.dur, 120) : run.long ? STRETCH : set.dur;
function collect(f, ts, problem, spent) {
  if (run.t0 === null) { run.t0 = ts; run.wall = performance.now(); }
  const tt = ts - run.t0, dur = scanLength();
  run.slow = .9 * run.slow + .1 * spent;
  // On a slow device skip frames rather than let the network fall further and further behind.
  if (f && pending.size < 8) {
    const id = ++frameId;
    pending.set(id, { t: tt, regions: f.regions, nose: f.nose, size: f.size, bvp: NaN });
    worker.postMessage({ type: 'step', id, crop: f.crop, t: tt }, [f.crop.buffer]);
  }
  run.seen++;
  if (problem) run.now[problem] = (run.now[problem] || 0) + 1;
  if (tt >= run.next) {
    run.next = Math.floor(tt) + 1;
    const r = f ? engine.update() : null; last = r;
    // Name a problem only when it lasted for a good part of the second.
    let [why, n] = Object.entries(run.now).sort((a, b) => b[1] - a[1])[0] || [null, 0];
    if (n < run.seen * .4) why = run.slow > 120 ? 'slow' : null;
    run.now = {}; run.seen = 0;
    if (why) run.problems[why] = (run.problems[why] || 0) + 1;
    run.marks.push(r ? r.ok ? 'good' : 'bad' : f ? null : 'bad');
    if (!run.file && tt >= dur && !scanDone(tt, dur, engine.readings)) run.long = true;
    coach(why || (run.long ? 'longer' : 'hold')); live(r); marks();
  }
  progress(Math.min(1, tt / scanLength()), tt);
  if (run.file ? tt >= dur : scanDone(tt, set.dur, engine.readings)) finish();
}
/** Blink scan: a full minute of eye openness; the count on screen catches up twice a second. */
function watch(f, ts, problem) {
  run.t0 ??= ts;
  const tt = ts - run.t0;
  run.frames++;
  if (f) run.eyes.push({ t: tt, open: openness(f.lm, video.videoWidth, video.videoHeight) });
  if (problem) run.problems[problem] = (run.problems[problem] || 0) + 1;
  if (tt >= run.next) { run.next = tt + .5; $('bpm').textContent = blinks(run.eyes).length; $('bpm').classList.remove('is-empty'); coach(f ? 'asUsual' : 'noFace'); }
  progress(Math.min(1, tt / BLINK_TIME), tt);
  if (tt >= BLINK_TIME) finish();
}
function live(r) {
  // Between clear readings the last number stays, faded, instead of blinking to dashes.
  if (r?.ok) run.good = { bpm: Math.round(r.bpm), at: performance.now() };
  const recent = run.good && performance.now() - run.good.at < 6000;
  $('bpm').textContent = recent ? run.good.bpm : '--'; $('bpm').classList.toggle('is-empty', !r?.ok);
  const [k, cls] = !r ? ['sigWait', 'mu'] : r.quality >= .65 ? ['sigGood', 'ok'] : r.ok ? ['sigMid', 'ok'] : ['sigBad', 'warn'];
  $('signal').textContent = t(k); $('signal').className = cls;
  const on = r ? Math.max(1, Math.round(r.quality * 10)) : 0;
  [...$('bars').children].forEach((b, i) => { b.className = i < on ? 'is-on' : ''; });
}
function marks() {
  const m = run.marks, total = Math.round(scanLength());
  if ($('ticks').children.length !== total) $('ticks').replaceChildren(...Array.from({ length: total }, () => el('i')));
  $('ticks').classList.toggle('ticks--fine', total > 60);
  [...$('ticks').children].forEach((b, i) => { b.className = m[i] ? `is-${m[i]}` : ''; });
  $('good').textContent = `${m.filter(x => x === 'good').length} ${t('of')} ${total} ${t('sec')}`;
}
function progress(p, sec) {
  $('stage').style.setProperty('--progress', p.toFixed(3));
  $('timer').textContent = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
}

function clearRegions() { overlay.clearRect(0, 0, overlay.canvas.width, overlay.canvas.height); }
/** Shows the exact skin areas the signal is read from. Drawn tiny: scaling up gives soft edges for free. */
function drawRegions(f, areas = kind === 'blink' ? EYES : REGIONS) {
  const c = overlay.canvas, w = 96, h = Math.round(96 * video.videoHeight / video.videoWidth);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  clearRegions();
  if (!f) return;
  overlay.fillStyle = ACCENT;
  for (const idx of areas) { overlay.beginPath(); idx.forEach((k, i) => overlay[i ? 'lineTo' : 'moveTo'](f.lm[k].x * w, f.lm[k].y * h)); overlay.fill(); }
}
/** The last five seconds of the pulse wave, scrolling at the screen's own frame rate. */
function wave(mine) {
  const c = $('wave'), ctx = c.getContext('2d'), span = 5;
  let lo = null, hi = null;
  const draw = () => {
    if (run !== mine) return;
    requestAnimationFrame(draw);
    const k = devicePixelRatio, w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else ctx.clearRect(0, 0, w, h);
    if (mine.t0 === null) return;
    const right = (performance.now() - mine.wall) / 1000 - .25, s = engine.samples.filter(x => x.t > right - span - .2 && Number.isFinite(x.bvp));
    if (s.length < 10) return;
    let a = Infinity, b = -Infinity;
    for (const x of s) { a = Math.min(a, x.bvp); b = Math.max(b, x.bvp); }
    lo = lo === null ? a : lo + .08 * (a - lo); hi = hi === null ? b : hi + .08 * (b - hi);
    ctx.beginPath(); ctx.strokeStyle = ACCENT; ctx.lineWidth = 2.5 * k; ctx.lineJoin = 'round';
    s.forEach((x, i) => ctx[i ? 'lineTo' : 'moveTo']((x.t - right + span) / span * w, h * (.9 - .75 * (x.bvp - lo) / (hi - lo || 1))));
    ctx.stroke();
  };
  draw();
}

// ---------- result ----------
const median = a => { const s = a.slice().sort((x, y) => x - y); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
/** Median of saved resting measurements; needs at least three. */
const usual = () => { const h = store.history(set.profile).filter(x => !x.tag || x.tag === 'Rest' || x.tag === 'Morning').slice(-30); return h.length >= 3 ? Math.round(median(h.map(x => x.bpm))) : null; };
function renderResult() {
  $('b-rate').textContent = blinkRate ?? ''; if (!resting20) $('relax').textContent = t('relax');
  $('give').hidden = !site; if (site) $('give').textContent = saved ? t('given') : `${t('give')} ${new URL(site).host}`;
  $('save').textContent = t(saved ? 'saved' : 'save'); $('save').classList.toggle('btn--2', saved);
  if (!current) return;
  $('r-bpm').textContent = current.bpm;
  $('r-time').textContent = new Intl.DateTimeFormat(locale(), { timeStyle: 'short' }).format(current.ts);
  $('r-mark').style.setProperty('--at', Math.max(0, Math.min(1, (current.bpm - 50) / 70)));
  $('r-spread').textContent = current.good > 1 ? '±' + num(current.spread) : t('na');
  $('r-good').textContent = `${current.good}/${current.total}`;
  $('r-usual').textContent = usual() ?? t('na');
}
$('save').onclick = () => {
  if (saved) { location.hash = 'history'; return; }
  store.addRecord(set.profile, record()); saved = true; render();
};
// The site around the iframe learns the result only from this button.
$('give').onclick = () => { if (saved) return; parent.postMessage(message(current), site); saved = true; render(); };
$('to-pulse').onclick = () => { leaveResult(); setKind('pulse'); preview(); };
/** Twenty seconds away from the screen, counted down on the button; the sound says when to look back. */
let resting20 = null;
function relax(on) {
  clearInterval(resting20); resting20 = null; $('relax').textContent = t('relax');
  if (!on) return;
  const end = performance.now() + 20000, tick = () => {
    const s = Math.ceil((end - performance.now()) / 1000);
    if (s > 0) { $('relax').textContent = `${t('lookAway')} ${s}`; return; }
    relax(false); if (set.sound && audio) beep(); if (set.vib) navigator.vibrate?.(120);
  };
  resting20 = setInterval(tick, 250); tick();
}
$('relax').onclick = () => { if (set.sound) (audio ??= new AudioContext()).resume(); relax(!resting20); };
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
const rows = () => shared === null ? store.history(set.profile) : shared ?? [];
function renderHistory() {
  const h = rows(), since = Date.now() - period * 864e5, recent = h.filter(x => x.ts >= since), b = recent.map(x => x.bpm);
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length, half = b.length >> 1;
  all('.tools .chip').forEach(b => { b.disabled = !h.length; });
  $('from-link').hidden = shared === null; $('keep').hidden = !shared;
  $('from-link-text').textContent = t(shared === undefined ? 'badLink' : 'fromLink');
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
  $('send-sheet').close();
}
// Sharing and asking work from the history and right after a scan, saved or not.
const record = () => { const { good, total, ...rec } = current; return { ...rec, tag }; };
const outgoing = () => body.dataset.tab === 'measure' && current && !saved ? [...store.history(set.profile), record()] : rows();
function ask() {
  const text = question(outgoing(), { intro: t('askIntro'), unit: t('bpm'), tag: k => t('tag' + k) });
  $('ask-list').replaceChildren(...SERVICES.map(s => {
    const a = el('a', 'btn btn--line btn--sm', s[0]);
    a.href = link(s, text); a.target = '_blank'; a.rel = 'noopener noreferrer';
    // Copied as well: a phone may open the service's own app, which can drop the text from the link.
    a.onclick = () => { navigator.clipboard?.writeText(text).catch(() => {}); $('ask-sheet').close(); };
    return a;
  }));
}
all('[data-open]').forEach(b => { b.onclick = () => {
  const n = outgoing().length; all('[data-count]').forEach(e => { e.textContent = Math.min(n, SHARED); });
  if (b.dataset.open === 'ask') ask();
  $(b.dataset.open + '-sheet').showModal();
}; });
all('.sheet').forEach(d => { d.onclick = e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }; });
$('send').onclick = async () => {
  const url = `${location.origin}${location.pathname}#shared=${pack(outgoing())}`;
  if (navigator.share) { navigator.share({ title: t('shareTitle'), url }).then(() => $('send-sheet').close()).catch(() => {}); return; }
  try { await navigator.clipboard.writeText(url); } catch { prompt(t('copyLink'), url); return; }
  $('send-text').textContent = t('copied'); setTimeout(() => { $('send-text').textContent = t('send'); $('send-sheet').close(); }, 1500);
};
$('keep').onclick = () => {
  const name = prompt(t('profileName'))?.trim().slice(0, 24); if (!name) return;
  const id = store.profiles().find(p => p.name === name)?.id ?? store.addProfile(name);
  store.setHistory(id, merge(store.history(id), shared));
  save({ profile: id }); location.hash = 'history';
};
$('csv').onclick = () => {
  // A leading apostrophe stops spreadsheets from running text that looks like a formula.
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s) && isNaN(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
  const table = [['time', 'bpm', 'quality', 'spread', 'tag', 'note'], ...outgoing().map(x => [new Date(x.ts).toISOString(), x.bpm, x.quality, x.spread, x.tag, x.note])];
  download('tamyr-history.csv', table.map(r => r.map(cell).join(',')).join('\n'), 'text/csv');
};
$('json').onclick = () => download('tamyr-history.json', JSON.stringify(outgoing(), null, 1), 'application/json');
$('report').onclick = () => {
  const list = outgoing(); $('send-sheet').close(); const w = open('', '_blank'); if (!w) return;
  const d = w.document, p = shared === null && store.profiles().find(x => x.id === set.profile);
  const add = (k, text) => { const e = d.createElement(k); e.textContent = text; d.body.append(e); return e; };
  d.title = 'Tamyr'; add('h1', `Tamyr: ${p?.name || t('history')}`); add('p', t('reportNote'));
  const tb = d.createElement('table'); tb.border = 1; tb.cellPadding = 6; d.body.append(tb);
  const line = cells => { const tr = tb.insertRow(); cells.forEach(v => { tr.insertCell().textContent = v; }); };
  line([t('time'), t('bpm'), t('quality'), t('tag')]);
  for (const x of list) line([new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(x.ts), x.bpm, Math.round(x.quality * 100) + '%', x.note || t('tag' + (x.tag || 'Rest'))]);
  w.print();
};

// ---------- reminder ----------
const home = location.origin + location.pathname, at = () => $('remind-time').value || '09:00';
$('remind-google').onclick = () => { open(google(at(), t('remindTitle'), home), '_blank', 'noopener'); $('remind-sheet').close(); };
$('remind-file').onclick = () => { download('tamyr.ics', ics(at(), t('remindTitle'), home), 'text/calendar'); $('remind-sheet').close(); };

// ---------- comparison ----------
let pane = 'own', data;
async function renderAbout() {
  choices($('about-seg'), 'seg__i', [['own', 'Tamyr'], ['models', t('models')], ['services', t('services')]], pane, v => { pane = v; renderAbout(); });
  all('[data-pane]').forEach(e => { e.hidden = e.dataset.pane !== pane; });
  if (pane === 'own') return;
  try { data ??= await Promise.all(['models', 'services'].map(async f => (await fetch(`docs/data/${f}.json`)).json())); } catch { return; }
  const row = (...cells) => { const tr = el('tr'); tr.append(...cells); return tr; }, td = (text, cls = '') => el('td', cls, text);
  const head = (name, under) => { const th = el('th', '', name); th.scope = 'row'; if (under) th.append(el('span', 'fine under', under)); return th; };
  const [{ models }, { services }] = data, L = v => v[lang] ?? v.ru, error = v => v ? num(+v, /\.\d\d$/.test(v) ? 2 : 1) : '';
  const licence = m => m.licence === 'see paper' ? t('seePaper') : m.licence === 'none needed' ? t('noNet') : m.licence;
  $('models').replaceChildren(...models.slice(0, 8).map(m => {
    // "PURE_FactorizePhys_FSAM_Res" and "PhysNet.rlap" both name the training data next to the architecture.
    const [, name, set] = m.source === 'rPPG-Toolbox' ? m.name.match(/^([^_]+)_([^_]+)/).map((x, i, a) => a[[0, 2, 1][i]]) : [0, ...m.name.split('.')];
    return row(head(name, [set?.toUpperCase(), licence(m)].filter(Boolean).join(', ')), td(num(m.mae, 2), 'num'), td(`${Math.round(m.within5)}%`, 'num'));
  }));
  $('services').replaceChildren(...services.filter(s => s.app).map(s => row(head(s.name.replace(/ (\(.*|SmartSpectra|Vitals AI)$/, ''), L(s.where).split(',')[0].split(' (')[0]), td(L(s.short), s.open ? 'ok' : ''),
    td(s.error ? error(s.error) : s.rmse ? `${error(s.rmse)}*` : t('na'), s.error || s.rmse ? 'num' : 'mu'), td(s.people ? new Intl.NumberFormat(locale()).format(s.people) : t('na'), s.people ? 'num wide' : 'mu wide'), td(L(s.metrics), 'mu wide'))));
}

// ---------- wiring ----------
$('bars').append(...Array.from({ length: 10 }, () => el('i')));
// Tabs live in the address, so Back works and a page can be linked to.
const TABS = ['measure', 'history', 'settings', 'about'];
const route = () => {
  if (mode) { go('measure'); return; }
  const h = location.hash.slice(1), was = shared;
  shared = h.startsWith('shared=') ? unpack(h.slice(7)) ?? undefined : null;
  if (shared !== null) { period = 90; go('history'); render(); return; }
  if (was !== null) render();
  go(h === 'about' ? h : !set.seen ? 'welcome' : TABS.includes(h) ? h : 'measure');
};
addEventListener('hashchange', route);
all('[data-go]').forEach(b => { b.onclick = () => { location.hash = b.dataset.go; }; });
const brand = document.querySelector('.brand');
if (mode === 'embed') brand.target = '_blank';   // the full app opens next to the site, not inside the frame
else brand.onclick = e => { e.preventDefault(); location.hash = 'measure'; };
all('[data-dur]').forEach(b => { b.onclick = () => save({ dur: store.LENGTHS[(store.LENGTHS.indexOf(set.dur) + 1) % store.LENGTHS.length] }); });
all('[data-again]').forEach(b => { b.onclick = () => measure(); });
$('lang').onclick = () => { const k = Object.keys(LANGS); setLang(k[(k.indexOf(lang) + 1) % k.length]); };
$('welcome-go').onclick = () => { save({ seen: true }); go('measure'); preview(); };
$('start').onclick = () => { if (failed) location.reload(); else if (source) measure(); else { auto = mode === 'kiosk'; preview(); } };
$('stop').onclick = cancel;
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) measure(f); };
for (const k of ['sound', 'vib']) $(k).onclick = () => save({ [k]: !set[k] });
$('clear').onclick = () => { if (!confirm(t('clearAsk'))) return; store.clear(); Object.assign(set, store.settings()); current = null; leaveResult(); render(); };
matchMedia('(prefers-color-scheme: light)').addEventListener('change', render);
let deferred;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('install-row').hidden = false; });
$('install').onclick = () => { deferred?.prompt(); $('install-row').hidden = true; };
loading = load().catch(e => { console.error(e); failed = true; coach('loadFail'); startLabel(); });
route();
document.documentElement.classList.remove('is-booting');
requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('is-ready')));   // transitions start after the first picture
if (mode !== 'embed' && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, updating = !!sw.controller;
  // After the models, so the first visit does not download them twice at once.
  loading.then(() => sw.register('sw.js')).catch(() => {});
  sw.addEventListener('controllerchange', () => updating && !run && !current && blinkRate === null ? location.reload() : render());
}
window.tamyr = { engine, get last() { return last; } };   // handy for debugging in the console
