// Offline: cache the app and its models on first visit, then serve from cache.
const VERSION = 'tamyr-v2';
const FILES = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/fonts/Geist-Variable.woff2', 'assets/fonts/GeistMono-Variable.woff2',
  'src/app.js', 'src/store.js', 'src/engine.js', 'src/dsp.js', 'src/face.js', 'src/tracker.js', 'src/net.js', 'src/net-worker.js', 'src/i18n.js',
  'vendor/mediapipe/vision_bundle.mjs', 'vendor/mediapipe/wasm/vision_wasm_internal.js', 'vendor/mediapipe/wasm/vision_wasm_internal.wasm',
  'vendor/ort/ort.wasm.min.mjs', 'vendor/ort/ort-wasm-simd-threaded.mjs', 'vendor/ort/ort-wasm-simd-threaded.wasm',
  'models/face_landmarker.task', 'models/me_rppg.onnx', 'models/me_rppg.state.bin', 'models/me_rppg.state.json',
];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
