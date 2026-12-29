import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createTimeScale, clampTime, pointerTime, rulerTicks, formatTime} from '../src/shared/timeline/geometry.js';

test('shared timeline scale preserves exact seconds and Director origin/zoom', () => {
  const scale = createTimeScale({pixelsPerSecond:45, origin:112});
  assert.ok(Object.isFrozen(scale));
  for (const time of [0, .001, 1.234567, 20.5]) assert.ok(Math.abs(scale.xToTime(scale.timeToX(time)) - time) < 1e-12);
  assert.equal(scale.timeToX(2), 202);
  for (const pixelsPerSecond of [0, -1, Infinity, NaN]) assert.throws(() => createTimeScale({pixelsPerSecond}), RangeError);
});

test('shared pointer conversion separates scroll, origin and clamping', () => {
  const scale = createTimeScale({pixelsPerSecond:50, origin:112});
  assert.equal(pointerTime(200, {left:100,scrollLeft:112}, scale, 10), 2);
  assert.equal(pointerTime(0, {left:100}, scale, 10), 0);
  assert.equal(pointerTime(9999, {left:100}, scale, 10), 10);
  assert.equal(clampTime(NaN,10),0);
  assert.equal(clampTime(5,Infinity),0);
});

test('fitted narration scale uses same recording seconds without mutating source', () => {
  const source = Object.freeze({duration:8, start:1.23, end:1.23});
  for (const width of [320,900]) {
    const scale = createTimeScale({pixelsPerSecond:width/source.duration});
    assert.equal(scale.timeToX(8),width);
    assert.equal(pointerTime(width/2,{left:0},scale,8),4);
  }
  assert.deepEqual(source,{duration:8,start:1.23,end:1.23});
});

test('shared ruler ticks use readable spacing and recording bounds', () => {
  for (const zoom of [15,45,150]) {
    const ticks = rulerTicks(20.5,createTimeScale({pixelsPerSecond:zoom}));
    assert.equal(ticks[0].time,0);
    assert.ok(ticks.every(tick=>tick.time<=20.5));
    assert.ok(ticks.slice(1).every((tick,index)=>tick.x-ticks[index].x>=60-1e-9));
  }
  assert.throws(()=>rulerTicks(Infinity,createTimeScale({pixelsPerSecond:45})),RangeError);
});

test('shared formatter rounds display only and handles minute rollover', () => {
  assert.equal(formatTime(59.999), '1:00.00');
  assert.equal(formatTime(61.234,3), '1:01.234');
  assert.equal(formatTime(0,1), '0:00.0');
  assert.equal(formatTime(-5), '0:00.00');
  assert.throws(()=>formatTime(1,4),RangeError);
});

test('Audio and Character retain synchronous narration stylesheet compatibility', () => {
  const read = path => fs.readFileSync(new URL('../'+path,import.meta.url),'utf8');
  assert.match(read('src/audio/style.css'), /@import '\.\.\/character\/narration.css'/);
  assert.match(read('src/character/style.css'), /@import '\.\/narration.css'/);
  assert.match(read('src/character/narration.css'), /@import '\.\.\/shared\/timeline\/narration.css'/);
  assert.match(read('src/shared/timeline/narration.css'), /#narration-timeline\{position:absolute/);
  assert.match(read('src/shared/timeline/narration.css'), /@media\(max-width:720px\)/);
});
