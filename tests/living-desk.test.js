import test from 'node:test';
import assert from 'node:assert/strict';
import { deskStudy, behaviors, nodes } from '../src/living-desk/studies.js';
import { makeGridTrack, restingGrid } from '../src/living-desk/living-grid.js';

test('Living Desk studies have deterministic, ordered and anchored divisions', () => {
  for (const name of ['Showcase', ...nodes.flatMap(n => n.behaviors)]) {
    const study = deskStudy(name), sample = makeGridTrack(study.gridEvents);
    const rest = restingGrid();
    for (let t = 0; t <= study.duration; t += .01) {
      const grid = sample(t);
      assert.deepEqual(grid, sample(t));
      for (const axis of ['x','y']) {
        const values = grid[axis];
        assert.equal(values[0], rest[axis][0]);
        assert.equal(values.at(-1), rest[axis].at(-1));
        for (let i=1; i<values.length; i++) assert(values[i]-values[i-1] >= 25.9999);
      }
    }
    // Type studies retain their authored poster cell at the endpoint.
    if (!study.typeAt) assert.deepEqual(sample(study.duration), rest);
  }
});

test('Showcase includes every grid behavior', () => {
  const s = deskStudy('Showcase');
  assert(s.gridEvents.some(e => e.rect));
  for (const name of behaviors.slice(1)) assert(s.cues.some(c => c.type === name));
});

test('Living Type studies keep a valid poster cell and deterministic compositions', () => {
  for (const name of ['Independent Type','Grid-led','Type-led','Synchronized','Composition','Play Showcase']) {
    const study = deskStudy(name), grid = makeGridTrack(study.gridEvents);
    assert(study.typeAt);
    for (let t=0; t<=study.duration; t+=.025) {
      const a = grid(t);
      for (const axis of ['x','y'])
        for (let i=1;i<a[axis].length;i++) assert(a[axis][i]-a[axis][i-1]>=25.9999);
      assert.deepEqual(study.typeAt(t), study.typeAt(t));
    }
  }
});
