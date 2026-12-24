import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, host, message } from '../src/mode.js';
import { first, ics, google } from '../src/remind.js';

test('modes come only from known values', () => {
  assert.deepEqual(parse('?mode=embed&send=1&theme=light'), { mode: 'embed', send: true, theme: 'light' });
  assert.deepEqual(parse('?mode=kiosk&send=1'), { mode: 'kiosk', send: false, theme: null });
  assert.deepEqual(parse('?mode=x&theme=light'), { mode: null, send: false, theme: null });
});
test('the surrounding site is known only when the browser names a web address', () => {
  const win = (o, referrer = '') => ({ parent: {}, location: { ancestorOrigins: o }, document: { referrer } });
  assert.equal(host(win(['https://clinic.example'])), 'https://clinic.example');
  assert.equal(host(win(undefined, 'https://clinic.example/page?id=1')), 'https://clinic.example');
  assert.equal(host(win(['null'])), null);
  assert.equal(host(win(undefined)), null);
  const top = win(['https://a.example']); top.parent = top; assert.equal(host(top), null);
});
test('a site receives the result and nothing else', () => {
  assert.deepEqual(message({ bpm: 70, spread: 1, quality: .8, ts: 0, tag: 'Sport', good: 3 }), { type: 'tamyr-result', bpm: 70, spread: 1, quality: .8, measuredAt: '1970-01-01T00:00:00.000Z' });
});
test('a reminder starts at the next such time and repeats daily', () => {
  const now = new Date(2026, 11, 31, 10, 30);
  assert.deepEqual(first('11:58', now), ['20261231T115800', '20261231T120300']);
  assert.deepEqual(first('09:00', now), ['20270101T090000', '20270101T090500']);
  const file = ics('09:00', 'Pulse, daily', 'https://a.example/', now);
  assert.match(file, /DTSTART:20270101T090000\r\n[\s\S]*RRULE:FREQ=DAILY\r\nSUMMARY:Pulse\\, daily\r\n/);
  assert.match(file, /DTSTAMP:\d{8}T\d{6}Z\r\n/);
  assert.equal(new URL(google('09:00', 'Pulse', 'https://a.example/', now)).searchParams.get('recur'), 'RRULE:FREQ=DAILY');
});
