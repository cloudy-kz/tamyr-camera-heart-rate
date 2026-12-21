// Runs the pulse network off the main thread so face tracking and inference overlap.
import { createNet } from './net.js';
let net, queue = Promise.resolve();
onmessage = ({ data }) => {
  queue = queue.then(async () => {
    if (data.type === 'init') { net = await createNet(data.urls); return postMessage({ type: 'ready' }); }
    if (data.type === 'reset') return net.reset();
    if (data.type === 'step') postMessage({ type: 'bvp', id: data.id, v: await net.step(data.crop, data.t) });
  }).catch(e => postMessage({ type: 'error', message: String(e) }));
};
