// Runs the pulse network off the main thread so face tracking and inference overlap.
import { createNet } from './net.js';
let net, queue = Promise.resolve();
const ready = createNet().then(n => { net = n; postMessage({ type: 'ready' }); }, e => postMessage({ type: 'error', message: String(e) }));
onmessage = ({ data }) => {
  queue = queue.then(async () => {
    await ready;
    if (data.type === 'reset') return net.reset();
    if (data.type === 'step') {
      const v = await net.step(data.crop, data.t);
      postMessage({ type: 'bvp', id: data.id, v });
    }
  });
};
