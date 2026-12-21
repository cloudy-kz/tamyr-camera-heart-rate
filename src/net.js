// ME-rPPG streaming network (Apache-2.0), run locally with ONNX Runtime WebAssembly.
// One 36x36 face crop in, one pulse-wave sample out; the recurrent state stays in memory.
import * as ort from '../vendor/ort/ort.wasm.min.mjs';
import { SIZE } from './face.js';

const url = p => new URL(p, import.meta.url).href;
ort.env.wasm.wasmPaths = url('../vendor/ort/');
ort.env.wasm.numThreads = 1;                // no cross-origin isolation needed, works on any static host

export async function createNet(urls = {}) {
  if (urls.ortWasm) ort.env.wasm.wasmPaths = { wasm: urls.ortWasm, mjs: url('../vendor/ort/ort-wasm-simd-threaded.mjs') };
  const [session, manifest, raw] = await Promise.all([
    ort.InferenceSession.create(urls.netModel || url('../models/me_rppg.onnx'), { executionProviders: ['wasm'] }),
    fetch(url('../models/me_rppg.state.json')).then(r => r.json()),
    fetch(urls.netState || url('../models/me_rppg.state.bin')).then(r => r.arrayBuffer()),
  ]);
  const inputs = session.inputNames, outputs = session.outputNames;
  let state, last;
  function reset() {
    state = {}; last = null;
    let at = 0;
    for (const [name, shape] of manifest) {
      const n = shape.reduce((a, b) => a * b, 1);
      state[name] = new ort.Tensor('float32', new Float32Array(raw.slice(at, at + n * 4)), shape);
      at += n * 4;
    }
  }
  reset();
  return {
    reset,
    async step(crop, t) {
      const dt = last === null ? 1 / 30 : Math.min(0.5, Math.max(1 / 90, t - last));
      last = t;
      const out = await session.run({
        [inputs[0]]: new ort.Tensor('float32', crop, [1, 1, SIZE, SIZE, 3]),
        ...state,
        [inputs[inputs.length - 1]]: new ort.Tensor('float32', new Float32Array([dt]), []),
      });
      for (let i = 1; i < outputs.length; i++) state[inputs[i]] = out[outputs[i]];
      return out[outputs[0]].data[0];
    },
  };
}
