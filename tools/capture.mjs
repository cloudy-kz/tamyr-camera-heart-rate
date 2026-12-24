// node tools/capture.mjs <outDir> [split]  (EYES=1: eye openness for the blink counter instead of pulse traces)  — needs `npm i playwright-core`, Chrome, and tools/serve.py --data running.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [out, split] = process.argv.slice(2), base = process.env.BASE || 'http://localhost:8737';
fs.mkdirSync(out, { recursive: true });
const man = (await (await fetch(base + '/data/manifest')).json()).filter(m => !split || m.split === split);
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage();
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(base + '/tools/eval.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 });
for (const m of man) {
  const f = `${out}/${m.id}.json`; if (fs.existsSync(f)) continue;
  const r = await p.evaluate(([id, eyes]) => eyes ? window.captureEyes(id, 8, 60) : window.capture(id, 10, 60), [m.id, !!process.env.EYES]);
  fs.writeFileSync(f, JSON.stringify({ ...m, ...r }, (k, v) => typeof v === 'number' ? +v.toFixed(5) : v));
  console.log(m.id, m.split, 'frames', r.t.length, 'missed', r.missed ?? '', 'ms/frame', r.ms?.toFixed(1) ?? '');
}
await b.close();
