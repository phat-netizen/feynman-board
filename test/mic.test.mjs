// Speech recognition behaves differently per browser; these fakes follow what each one is reported to send.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const listen = async (userAgent, steps) => {
  let rec, starts = 0; const timers = [], said = [];
  class Rec { start() { rec = this; starts++; this.onstart(); } stop() { this.onend(); } }
  const window = { webkitSpeechRecognition: Rec };
  vm.runInNewContext(readFileSync(new URL('../public/local.js', import.meta.url), 'utf8'), { window, navigator: { userAgent }, setTimeout: (f, ms) => timers.push([f, ms]), clearTimeout: id => { if (id) timers[id - 1] = null; } });
  const mic = await window.claude.use('dictation'); mic.onFinal(({ text }) => said.push(text)); await mic.start({ language: 'vi' });
  for (const s of steps) {
    if (typeof s === 'number') for (const t of timers.splice(0)) t && t[1] <= s && t[0]();
    else rec.onresult({ resultIndex: s.length - 1, results: s.map(([transcript, isFinal, confidence = .9]) => Object.assign([{ transcript, confidence }], { isFinal })) });
  }
  return { said, starts };
};

test('desktop Chrome: partial words, then one final', async () => {
  assert.deepEqual((await listen('Windows', [[['xin', false]], [['xin chào', true]], [['xin chào', true], ['các bạn', true]]])).said, ['xin chào', 'các bạn']);
});
test('Android: partial words flagged final are not repeated in the lesson', async () => {
  assert.deepEqual((await listen('Android 14', [[['xin', true, 0]], [['xin', true, 0], ['xin chào', true, 0]], [['xin chào', true]], [['xin chào', true]]])).said, ['xin chào']);
});
test('Safari: a sentence that never becomes final is kept after a pause, and the mic goes on', async () => {
  const r = await listen('iPhone', [[['xin', false]], [['xin chào', false]], 3000, 200, [['các bạn', false]], 3000]);
  assert.deepEqual(r, { said: ['xin chào', 'các bạn'], starts: 2 });
});
