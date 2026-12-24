// Face tracking off the main thread, so the page never freezes while the model works.
// A classic worker on purpose: MediaPipe loads its runtime with importScripts, which module workers lack.
// MediaPipe reports usage statistics to Google. Workers do not inherit the page's Content-Security-Policy, so requests
// to other sites are refused here as well.
const load = self.fetch.bind(self);
self.fetch = (what, options) => new URL(what.url || what, location.href).origin === location.origin || /^(blob|data):/.test(what.url || what) ? load(what, options) : Promise.reject(new TypeError('Outside requests are off'));
let tracker;
onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      tracker = await (await import('./tracker.js')).createTracker({ urls: data.urls });
      postMessage({ type: 'ready' });
    }
    if (data.type === 'reset') tracker.reset();
    if (data.type === 'frame') {
      const face = tracker.process(data.bitmap, data.bitmap.width, data.bitmap.height, data.t);
      data.bitmap.close();
      postMessage({ type: 'face', face }, face ? [face.crop.buffer] : []);
    }
  } catch (e) { postMessage({ type: 'error', message: String(e) }); }
};
