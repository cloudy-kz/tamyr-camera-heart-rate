// "Ask AI": a ready question with the latest measurements, opened in a service the person picks.
// Nothing is sent until they press one of these links.
export const LIMIT = 20;   // keeps the link short enough for every service
/** Gemini takes no text from a link, so there the copied question has to be pasted. */
export const SERVICES = [
  ['ChatGPT', 'https://chatgpt.com/?q='],
  ['Claude', 'https://claude.ai/new?q='],
  ['Perplexity', 'https://www.perplexity.ai/search?q='],
  ['Gemini', 'https://gemini.google.com/app', true],
];

const two = n => String(n).padStart(2, '0');
const stamp = ts => { const d = new Date(ts); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };

/** The question: instructions, then one line per measurement. Names and own notes are left out. */
export function question(records, { intro, unit, tag }) {
  return [intro, '', ...records.slice(-LIMIT).map(r => `${stamp(r.ts)}: ${r.bpm} ${unit}, ${tag(r.tag || 'Rest')}`)].join('\n');
}
export const link = ([, url, paste], text) => paste ? url : url + encodeURIComponent(text);
