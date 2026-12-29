import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { cueAt, formatTime } from '../src/timing.js';
import { CUE_TO_CELL, cellForCue } from '../src/mapping.js';
const cues = [{start: .1, end: .3, value: 'A'}, {start: .3, end: .5, value: 'B'}];
test('cue timing uses half-open intervals and rest outside speech', () => {
  assert.equal(cueAt(cues, 0), 'X');assert.equal(cueAt(cues, .1), 'A');
  assert.equal(cueAt(cues, .3), 'B');assert.equal(cueAt(cues, .5), 'X');
});
test('positive offset delays animation; negative offset advances it', () => {
  assert.equal(cueAt(cues, .15, .1), 'X');assert.equal(cueAt(cues, .25, .1), 'A');
  assert.equal(cueAt(cues, .25, -.1), 'B');
});
test('mapping covers eight sprites, uses EH for unsupported tongue-up L', () => {
  assert.deepEqual([...new Set(Object.values(CUE_TO_CELL))].sort(), [0,1,2,3,4,5,6,7]);
  assert.equal(cellForCue('H'), 3);assert.equal(cellForCue('unknown'), 0);
});
test('time formatting handles millisecond rollover', () => {
  assert.equal(formatTime(59.9996), '01:00.000');assert.equal(formatTime(3.3250625), '00:03.325');
});
const samples = JSON.parse(readFileSync(new URL('../public/assets/audio/samples_v01.json', import.meta.url)));
for (const sample of samples) test(`${sample.id}: licensed WAV, transcript, waveform and generated cue integrity`, () => {
  const folder = new URL(`../public${sample.base}`, import.meta.url);
  const wav = readFileSync(new URL('speech.wav', folder));
  assert.equal(createHash('sha256').update(wav).digest('hex'), sample.sha256);
  assert.ok(sample.duration >= 3 && sample.duration <= 10);
  assert.match(readFileSync(new URL('LICENSE.txt', folder), 'utf8'), /free for use for any purpose/);
  assert.equal(readFileSync(new URL('transcript.txt', folder), 'utf8').trim(), sample.transcript);
  const data = JSON.parse(readFileSync(new URL('cues.json', folder)));
  assert.ok(Math.abs(data.metadata.duration - sample.duration) < .011);
  let end = 0;
  for (const cue of data.mouthCues) {
    assert.equal(cue.start, end);assert.ok(cue.end > cue.start);assert.ok(cue.value in CUE_TO_CELL);end = cue.end;
  }
  const waveform = JSON.parse(readFileSync(new URL('waveform.json', folder)));
  assert.equal(waveform.duration, sample.duration);assert.ok(waveform.peaks.length > 700);
});
