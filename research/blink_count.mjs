// node research/blink_count.mjs <dir with eye traces> <dev|test>
// Compares the app's blink counter with blinks marked by looking through the frames (blink_labels.json, seconds from the start).
import fs from 'node:fs';
import { blinks } from '../src/blink.js';
const [dir, split = 'test'] = process.argv.slice(2), NEAR = .35;   // seconds between a mark and a detection that still match
const labels = JSON.parse(fs.readFileSync(new URL('blink_labels.json', import.meta.url)));
const people = Object.keys(labels).map(id => JSON.parse(fs.readFileSync(`${dir}/${id}.json`))).filter(d => d.split === split)
  .map(d => ({ id: d.id, marks: labels[d.id], samples: d.t.map((t, i) => ({ t: t - d.t[0], open: d.open[i] })).filter(s => s.t < 60) }));
for (const every of [1, 2, 3]) {
  const rows = people.map(({ marks, samples }, i) => {
    const found = blinks(samples.filter((_, k) => k % every === 0)), free = new Set(found);
    let hit = 0;
    for (const m of marks) { const near = [...free].sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0]; if (near !== undefined && Math.abs(near - m) <= NEAR) { free.delete(near); hit++; } }
    return { person: i + 1, marked: marks.length, app: found.length, difference: found.length - marks.length, missed: marks.length - hit, extra: found.length - hit };
  });
  const sum = k => rows.reduce((s, r) => s + r[k], 0), marked = sum('marked'), hit = marked - sum('missed');
  console.log(`${split}, ${30 / every} frames per second`); console.table(rows);
  console.log(`mean difference ${(rows.reduce((s, r) => s + Math.abs(r.difference), 0) / rows.length).toFixed(2)} blinks a minute; found ${hit} of ${marked}, extra ${sum('extra')}`);
  const mean = Math.round(marked / rows.length); console.log(`one answer for everyone (${mean}): ${(rows.reduce((s, r) => s + Math.abs(mean - r.marked), 0) / rows.length).toFixed(2)}\n`);
}
