// Downloads the large files once, with progress, and hands them to the workers as local blob URLs.
const at = p => new URL(p, import.meta.url).href;
// Sizes in bytes drive the progress figure: servers that compress do not send a usable Content-Length.
export const HEAVY = {
  faceWasm: ['../vendor/mediapipe/wasm/vision_wasm_internal.wasm', 13793926, 'application/wasm'],
  faceModel: ['../models/face_landmarker.task', 3758596, 'application/octet-stream'],
  ortWasm: ['../vendor/ort/ort-wasm-simd-threaded.wasm', 14848852, 'application/wasm'],
  netModel: ['../models/me_rppg.onnx', 2487146, 'application/octet-stream'],
  netState: ['../models/me_rppg.state.bin', 1532928, 'application/octet-stream'],
};
export async function download(onProgress) {
  const total = Object.values(HEAVY).reduce((s, h) => s + h[1], 0);
  let got = 0;
  return Object.fromEntries(await Promise.all(Object.entries(HEAVY).map(async ([key, [path, , type]]) => {
    const res = await fetch(at(path));
    if (!res.ok) throw new Error(`${res.status} ${path}`);
    const parts = [], reader = res.body.getReader();
    for (let r; !(r = await reader.read()).done;) { parts.push(r.value); got += r.value.length; onProgress(Math.min(1, got / total)); }
    return [key, URL.createObjectURL(new Blob(parts, { type }))];
  })));
}
