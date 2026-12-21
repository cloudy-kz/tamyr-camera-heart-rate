// Camera frame in, engine sample out. Everything happens in this tab.
import { FaceLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';
import { faceBox, regionMeans, shrink } from './face.js';

const url = p => new URL(p, import.meta.url).href;

export async function createTracker({ delegate = 'GPU', urls = {} } = {}) {
  const files = {
    wasmLoaderPath: url('../vendor/mediapipe/wasm/vision_wasm_internal.js'),
    wasmBinaryPath: urls.faceWasm || url('../vendor/mediapipe/wasm/vision_wasm_internal.wasm'),
  };
  const make = d => FaceLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: urls.faceModel || url('../models/face_landmarker.task'), delegate: d },
    runningMode: 'VIDEO', numFaces: 1,
  });
  let mesh;
  try { mesh = await make(delegate); } catch (e) { if (delegate === 'CPU') throw e; mesh = await make('CPU'); }

  const canvas = globalThis.document ? document.createElement('canvas') : new OffscreenCanvas(40, 40);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let box = null, lastMs = -1;
  return {
    reset() { box = null; },
    /** source: video or canvas; W,H: its pixel size; t: capture time in seconds. Returns null when no face is found. */
    process(source, W, H, t) {
      const ms = Math.max(lastMs + 1, Math.round(t * 1000)); lastMs = ms;
      const lm = mesh.detectForVideo(source, ms).faceLandmarks?.[0];
      if (!lm) { box = null; return null; }
      const prev = box;
      box = faceBox(lm, W, H, box);
      // Work on at most ~320 px of face: plenty for averaging, cheap on phones.
      const scale = Math.min(1, 320 / box.w), w = Math.max(40, Math.round(box.w * scale)), h = Math.max(40, Math.round(box.h * scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(source, box.x, box.y, box.w, box.h, 0, 0, w, h);
      const px = ctx.getImageData(0, 0, w, h).data;
      const sb = { x: box.x * scale, y: box.y * scale };
      const nose = lm[1];
      return {
        t, lm, box,
        crop: shrink(px, w, h),
        regions: regionMeans(px, w, h, lm, W * scale, H * scale, sb),
        nose: [nose.x * W / box.w, nose.y * H / box.w],     // in face widths, for motion
        size: box.w / W,
        jumped: !!prev && Math.abs(prev.x - box.x) > box.w * 0.3,
      };
    },
  };
}
