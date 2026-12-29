import test from 'node:test';
import assert from 'node:assert/strict';
import { paperDefaults, paperPresets, normalizePaper, paperHeightSample, paperPixelSample, PaperMaterial } from '../src/character/paper.js';

test('paper presets are named and defaults stay subtly smooth', () => {
  assert.deepEqual(Object.keys(paperPresets), ['Flat Colour', 'Smooth Paper', 'Textured Paper', 'Lightly Crumpled', 'Heavily Crumpled', 'Kraft Paper']);
  const defaults = paperDefaults();
  assert.equal(defaults.preset, 'Smooth Paper');
  assert.ok(defaults.strength > 0 && defaults.strength < .4);
  assert.equal(normalizePaper('Flat Colour').strength, 0);
  const kraft = normalizePaper({ preset: 'Kraft Paper', strength: 9, seed: 22 });
  assert.equal(kraft.preset, 'Kraft Paper');
  assert.equal(kraft.strength, 4);
  assert.equal(kraft.seed, 22);
});

test('height and pixel samplers are deterministic and respond to settings', () => {
  const smooth = { preset: 'Smooth Paper', seed: 17 };
  const heavy = { preset: 'Heavily Crumpled', seed: 17 };
  const a = paperHeightSample(20, 30, 128, 96, smooth);
  const b = paperHeightSample(20, 30, 128, 96, smooth);
  const c = paperHeightSample(20, 30, 128, 96, heavy);
  assert.equal(a, b);
  assert.notEqual(a, c);
  const p = paperPixelSample(20, 30, 128, 96, '#d9c7aa', heavy);
  assert.ok(Number.isFinite(p.r) && Number.isFinite(p.g) && Number.isFinite(p.b) && Number.isFinite(p.a));
  assert.equal(p.a, 255);
  assert.ok(p.height >= 0 && p.height <= 1);
});

test('PaperMaterial bounds output and caches generated canvases', () => {
  const calls = [];
  const originalDocument = globalThis.document;
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, 'canvas');
      const ctx = {
        fillStyle: '#000000',
        createImageData(width, height) {
          return { width, height, data: new Uint8ClampedArray(width * height * 4) };
        },
        putImageData(imageData) {
          this.lastImageData = imageData;
        },
      };
      const canvas = {
        width: 0,
        height: 0,
        getContext(type) {
          assert.equal(type, '2d');
          return ctx;
        },
      };
      calls.push(canvas);
      return canvas;
    },
  };

  try {
    const material = new PaperMaterial({ maxEdge: 64, cacheLimit: 4 });
    assert.equal(material.get(200, 100, '#d9c7aa', 'Flat Colour'), null);
    assert.equal(material.generationCount, 0);

    const first = material.get(200, 100, '#d9c7aa', { preset: 'Smooth Paper', seed: 4 });
    assert.ok(first);
    assert.ok(first.width <= 64 && first.height <= 64);
    assert.equal(material.generationCount, 1);
    assert.equal(calls.length, 1);
    assert.ok(calls[0].getContext('2d').lastImageData.data.some(v => v !== 0));

    const again = material.get(200, 100, '#d9c7aa', { preset: 'Smooth Paper', seed: 4 });
    assert.strictEqual(again, first);
    assert.equal(material.generationCount, 1);
    assert.equal(calls.length, 1);

    const second = material.get(200, 100, '#d9c7aa', { preset: 'Smooth Paper', seed: 5 });
    assert.ok(second);
    assert.notStrictEqual(second, first);
    assert.equal(material.generationCount, 2);
    assert.equal(calls.length, 2);
  } finally {
    globalThis.document = originalDocument;
  }
});
