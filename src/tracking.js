// Same interface for both ways to track a face: in a worker, or on the page where the browser cannot do that.
async function inWorker(urls) {
  const w = new Worker(new URL('./track-worker.js', import.meta.url));
  let answer;
  w.onmessage = ({ data }) => data.type === 'error' ? answer?.no(new Error(data.message)) : answer?.ok(data.face ?? null);
  w.onerror = e => { e.preventDefault?.(); answer?.no(new Error(e.message || 'worker')); };
  const ask = (msg, move = []) => new Promise((ok, no) => { answer = { ok, no }; w.postMessage(msg, move); });
  // The page's own tracker must be able to take over, so nothing here is final until the worker says it is ready.
  try { await ask({ type: 'init', urls }); } catch (e) { w.terminate(); throw e; }
  let queue = Promise.resolve();
  return {
    reset: () => w.postMessage({ type: 'reset' }),
    process: (video, W, H, t) => {
      const job = queue.then(async () => { const bitmap = await createImageBitmap(video); return ask({ type: 'frame', bitmap, t }, [bitmap]); });
      queue = job.catch(() => {});
      return job;
    },
  };
}
export async function createTracking(urls) {
  try { return await inWorker(urls); } catch (e) {
    console.warn('Tracking on the page instead of a worker:', e.message);
    const tracker = await (await import('./tracker.js')).createTracker({ urls });
    return { reset: tracker.reset, process: async (...frame) => tracker.process(...frame) };
  }
}
