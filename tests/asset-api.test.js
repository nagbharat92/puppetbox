import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {Readable} from 'node:stream';
import {createAssetApiHandler, createAssetApiPlugin, inspectImageBuffer} from '../scripts/asset-api.js';

const pngBytes = await fs.readFile(new URL('../public/assets/characters/bharat/talking/sprites/speech-front-REST.png', import.meta.url));

function jpegBytes(width, height) {
  const header = Buffer.from([
    0xff, 0xd8,
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0xff, 0xc0, 0x00, 0x11, 0x08,
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x03, 0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xff, 0xd9,
  ]);
  return header;
}

function webpBytes(width, height) {
  const chunk = Buffer.from([
    0x56, 0x50, 0x38, 0x58,
    0x0a, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
    (width - 1) & 0xff, ((width - 1) >> 8) & 0xff, ((width - 1) >> 16) & 0xff,
    (height - 1) & 0xff, ((height - 1) >> 8) & 0xff, ((height - 1) >> 16) & 0xff,
  ]);
  const size = Buffer.alloc(4);
  size.writeUInt32LE(10, 0);
  const riffSize = Buffer.alloc(4);
  riffSize.writeUInt32LE(4 + chunk.length, 0);
  return Buffer.concat([
    Buffer.from('RIFF'),
    riffSize,
    Buffer.from('WEBP'),
    chunk,
  ]);
}

async function tempRoot() {
  await fs.mkdir(new URL('../tools/asset-api-tests/',import.meta.url),{recursive:true});return await fs.mkdtemp(path.join(new URL('../tools/asset-api-tests/',import.meta.url).pathname,'case-'));
}

async function cleanup(dir) {
  await fs.rm(dir, {recursive: true, force: true});
}

function exchange(handler, {method = 'GET', url = '/', headers = {}, body = Buffer.alloc(0)} = {}) {
  const chunks = [];
  let resolveDone;
  const done = new Promise(resolve => {
    resolveDone = resolve;
  });
  const req = Readable.from(body.length ? [body] : []);
  req.method = method;
  req.url = url;
  req.headers = headers;
  const res = {
    statusCode: 200,
    headers: {},
    setHeader(name, value) {
      this.headers[String(name).toLowerCase()] = value;
    },
    end(chunk) {
      if (chunk !== undefined && chunk !== null) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      resolveDone();
    },
  };
  let nextCalled = false;
  const next = () => {
    nextCalled = true;
    resolveDone();
  };
  const run = handler(req, res, next);
  return Promise.resolve(run).then(() => done).then(() => ({
    statusCode: res.statusCode,
    headers: res.headers,
    body: Buffer.concat(chunks),
    nextCalled,
  }));
}

test('image parsers accept PNG, JPEG and WebP signatures and dimensions', () => {
  const png = inspectImageBuffer(pngBytes, 'image/png');
  assert.equal(png.type, 'image/png');
  assert.ok(png.width > 0);
  assert.ok(png.height > 0);

  assert.deepEqual(inspectImageBuffer(jpegBytes(3, 2), 'image/jpeg'), {type: 'image/jpeg', ext: 'jpg', width: 3, height: 2});
  assert.deepEqual(inspectImageBuffer(webpBytes(5, 7), 'image/webp'), {type: 'image/webp', ext: 'webp', width: 5, height: 7});
  assert.throws(() => inspectImageBuffer(Buffer.from('not an image'), 'image/png'));
});

test('plugin hooks attach the same asset middleware for dev and preview', () => {
  const plugin = createAssetApiPlugin({rootDir: process.cwd()});
  let devCount = 0;
  let previewCount = 0;
  plugin.configureServer({middlewares: {use(fn) {devCount += 1; assert.equal(typeof fn, 'function');}}});
  plugin.configurePreviewServer({middlewares: {use(fn) {previewCount += 1; assert.equal(typeof fn, 'function');}}});
  assert.equal(devCount, 1);
  assert.equal(previewCount, 1);
});

test('import, catalog, file serving and rename persist through disk metadata', async () => {
  const root = await tempRoot();
  try {
    const handler = createAssetApiHandler({rootDir: root});
    const originHeaders = {host: '127.0.0.1:5178', origin: 'http://127.0.0.1:5178'};
    const upload = await exchange(handler, {
      method: 'POST',
      url: '/api/assets/import',
      headers: {
        ...originHeaders,
        'content-type': 'image/png',
        'x-filename': encodeURIComponent('hero portrait.png'),
      },
      body: pngBytes,
    });
    assert.equal(upload.statusCode, 200);
    const asset = JSON.parse(upload.body.toString('utf8'));
    assert.match(asset.id, /^image-[a-f0-9]{64}$/);
    assert.equal(asset.name, 'hero portrait.png');
    assert.equal(asset.type, 'image');
    assert.equal(asset.image, asset.thumbnail);
    assert.deepEqual(asset.parameters, ['x', 'y', 'scale', 'rotation', 'opacity']);
    assert.deepEqual(asset.defaults, {});
    assert.ok(Number.isFinite(asset.width));
    assert.ok(Number.isFinite(asset.height));

    const hash = asset.id.slice(6);
    const storedImage = await fs.readFile(path.join(root, '.assets', `${hash}.png`));
    assert.deepEqual(storedImage, pngBytes);
    const storedMeta = JSON.parse(await fs.readFile(path.join(root, '.assets', `${hash}.json`), 'utf8'));
    assert.equal(storedMeta.name, 'hero portrait.png');

    const catalog = await exchange(handler, {method: 'GET', url: '/api/assets/catalog', headers: {host: '127.0.0.1:5178'}});
    assert.equal(catalog.statusCode, 200);
    const listed = JSON.parse(catalog.body.toString('utf8'));
    assert.equal(listed.assets.length, 1);
    assert.equal(listed.assets[0].id, asset.id);
    assert.equal(listed.assets[0].thumbnail, asset.image);

    const served = await exchange(handler, {method: 'GET', url: `/api/assets/files/${hash}.png`, headers: {host: '127.0.0.1:5178'}});
    assert.equal(served.statusCode, 200);
    assert.equal(served.headers['content-type'], 'image/png');
    assert.deepEqual(served.body, pngBytes);

    const renamed = await exchange(handler, {
      method: 'POST',
      url: `/api/assets/${asset.id}/rename`,
      headers: {
        ...originHeaders,
        'content-type': 'application/json',
      },
      body: Buffer.from(JSON.stringify({name: 'Poster art'})),
    });
    assert.equal(renamed.statusCode, 200);
    assert.equal(JSON.parse(renamed.body.toString('utf8')).name, 'Poster art');

    const restarted = createAssetApiHandler({rootDir: root});
    const reopened = await exchange(restarted, {method: 'GET', url: '/api/assets/catalog', headers: {host: '127.0.0.1:5178'}});
    const reopenedCatalog = JSON.parse(reopened.body.toString('utf8'));
    assert.equal(reopenedCatalog.assets[0].name, 'Poster art');
  } finally {
    await cleanup(root);
  }
});

test('rejects cross-origin writes', async () => {
  const root = await tempRoot();
  try {
    const handler = createAssetApiHandler({rootDir: root});
    const response = await exchange(handler, {
      method: 'POST',
      url: '/api/assets/import',
      headers: {
        host: '127.0.0.1:5178',
        origin: 'http://evil.example',
        'content-type': 'image/png',
        'x-filename': encodeURIComponent('blocked.png'),
      },
      body: pngBytes,
    });
    assert.equal(response.statusCode, 403);
    assert.match(response.body.toString('utf8'), /same-origin/i);
  } finally {
    await cleanup(root);
  }
});

test('writes recoverable project backups under .assets/backups', async () => {
  const root = await tempRoot();
  try {
    const handler = createAssetApiHandler({rootDir: root});
    const response = await exchange(handler, {
      method: 'POST',
      url: '/api/assets/backups',
      headers: {
        host: '127.0.0.1:5178',
        origin: 'http://127.0.0.1:5178',
        'content-type': 'application/json',
      },
      body: Buffer.from(JSON.stringify({name: 'Local migration backup', data: {version: 1, assets: ['a', 'b']}})),
    });
    assert.equal(response.statusCode, 200);
    const body = JSON.parse(response.body.toString('utf8'));
    assert.match(body.file, /^\/api\/assets\/backups\/backup-[0-9TZ]+-[a-f0-9]{12}(?:-[a-z0-9._-]+)?\.json$/i);
    const relative = body.file.replace('/api/assets/backups/', '');
    const backup = JSON.parse(await fs.readFile(path.join(root, '.assets', 'backups', relative), 'utf8'));
    assert.equal(backup.name, 'Local migration backup');
    assert.deepEqual(backup.data, {version: 1, assets: ['a', 'b']});

    const served = await exchange(handler, {method: 'GET', url: body.file, headers: {host: '127.0.0.1:5178'}});
    assert.equal(served.statusCode, 200);
    assert.deepEqual(JSON.parse(served.body.toString('utf8')), backup);
  } finally {
    await cleanup(root);
  }
});
