// Offline: everything is cached on the first visit. Models and libraries then come from the cache;
// the app's own small files are checked on the network first, so updates arrive at once.
const VERSION = 'tamyr-v10';
const FILES = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/fonts/Geist-Variable.woff2', 'assets/fonts/GeistMono-Variable.woff2',
  'src/app.js', 'src/store.js', 'src/share.js', 'src/ask.js', 'src/mode.js', 'src/remind.js', 'src/engine.js', 'src/blink.js', 'src/dsp.js', 'src/face.js', 'src/tracker.js', 'src/tracking.js', 'src/track-worker.js', 'src/assets.js', 'src/net.js', 'src/net-worker.js', 'src/i18n.js', 'docs/data/models.json', 'docs/data/services.json',
  'vendor/mediapipe/vision_bundle.js', 'vendor/mediapipe/wasm/vision_wasm_internal.js', 'vendor/mediapipe/wasm/vision_wasm_internal.wasm',
  'vendor/ort/ort.wasm.min.js', 'vendor/ort/ort-wasm-simd-threaded.js', 'vendor/ort/ort-wasm-simd-threaded.wasm',
  'models/face_landmarker.task', 'models/me_rppg.onnx', 'models/me_rppg.state.bin', 'models/me_rppg.state.json',
];
const HEAVY = /(vendor|models|fonts)\//;
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: HEAVY.test(f) ? 'default' : 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    if (!hit) return fetch(e.request);
    if (HEAVY.test(new URL(e.request.url).pathname)) return hit;
    // A slow or missing connection falls back to the saved copy.
    return Promise.race([fetch(e.request).then(r => r.ok ? r : hit), new Promise(ok => setTimeout(ok, 2500, hit))]).catch(() => hit);
  }));
});
