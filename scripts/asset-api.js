import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const PARAMETERS = ['x', 'y', 'scale', 'rotation', 'opacity'];
const LIMIT = 32 * 1024 * 1024;
const PUBLIC_KEYS = ['id', 'name', 'type', 'image', 'thumbnail', 'width', 'height', 'parameters', 'defaults'];
const IMAGE_TYPES = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/webp', 'webp'],
]);

const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const nowStamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const clean = value => String(value ?? '').normalize('NFKC').replace(/[\0/\\/:*?"<>|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
const slug = value => clean(value).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
const baseName = value => path.basename(clean(value) || '');
const publicFile = fileName => `/api/assets/files/${fileName}`;
const backupPublicFile = fileName => `/api/assets/backups/${fileName}`;

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function json(res, status, value) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(value));
}

async function bodyBuffer(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > LIMIT) throw httpError(413, 'Image exceeds 32 MB');
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

function normalizeContentType(value) {
  return String(value || '').split(';', 1)[0].trim().toLowerCase();
}

function readUInt24LE(buffer, offset) {
  return buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);
}

function inspectPng(buffer) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length < 33 || !buffer.subarray(0, 8).equals(signature)) throw httpError(400, 'Invalid PNG signature');
  const length = buffer.readUInt32BE(8);
  const chunk = buffer.subarray(12, 16).toString('ascii');
  if (length !== 13 || chunk !== 'IHDR') throw httpError(400, 'Invalid PNG header');
  return {type: 'image/png', ext: 'png', width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20)};
}

function inspectJpeg(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) throw httpError(400, 'Invalid JPEG signature');
  let offset = 2;
  while (offset < buffer.length) {
    while (offset < buffer.length && buffer[offset] !== 0xff) offset += 1;
    if (offset >= buffer.length) break;
    while (offset < buffer.length && buffer[offset] === 0xff) offset += 1;
    if (offset >= buffer.length) break;
    const marker = buffer[offset];
    offset += 1;
    if (marker === 0xd9) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > buffer.length) throw httpError(400, 'Invalid JPEG header');
    const size = buffer.readUInt16BE(offset);
    if (size < 2 || offset + size > buffer.length) throw httpError(400, 'Invalid JPEG segment');
    if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
      if (size < 7) throw httpError(400, 'Invalid JPEG dimensions');
      return {
        type: 'image/jpeg',
        ext: 'jpg',
        width: buffer.readUInt16BE(offset + 5),
        height: buffer.readUInt16BE(offset + 3),
      };
    }
    offset += size;
  }
  throw httpError(400, 'JPEG dimensions not found');
}

function inspectWebp(buffer) {
  if (buffer.length < 12 || buffer.subarray(0, 4).toString('ascii') !== 'RIFF' || buffer.subarray(8, 12).toString('ascii') !== 'WEBP') {
    throw httpError(400, 'Invalid WebP signature');
  }
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const chunkType = buffer.subarray(offset, offset + 4).toString('ascii');
    const size = buffer.readUInt32LE(offset + 4);
    const data = offset + 8;
    if (data + size > buffer.length) throw httpError(400, 'Invalid WebP chunk');
    if (chunkType === 'VP8X') {
      if (size < 10) throw httpError(400, 'Invalid WebP dimensions');
      return {type: 'image/webp', ext: 'webp', width: readUInt24LE(buffer, data + 4) + 1, height: readUInt24LE(buffer, data + 7) + 1};
    }
    if (chunkType === 'VP8L') {
      if (size < 5 || buffer[data] !== 0x2f) throw httpError(400, 'Invalid WebP dimensions');
      const b1 = buffer[data + 1];
      const b2 = buffer[data + 2];
      const b3 = buffer[data + 3];
      const b4 = buffer[data + 4];
      return {
        type: 'image/webp',
        ext: 'webp',
        width: 1 + (((b2 & 0x3f) << 8) | b1),
        height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)),
      };
    }
    if (chunkType === 'VP8 ' || chunkType === 'VP8') {
      if (size < 10 || buffer[data + 3] !== 0x9d || buffer[data + 4] !== 0x01 || buffer[data + 5] !== 0x2a) throw httpError(400, 'Invalid WebP dimensions');
      return {
        type: 'image/webp',
        ext: 'webp',
        width: buffer.readUInt16LE(data + 6) & 0x3fff,
        height: buffer.readUInt16LE(data + 8) & 0x3fff,
      };
    }
    offset = data + size + (size % 2);
  }
  throw httpError(400, 'WebP dimensions not found');
}

export function inspectImageBuffer(buffer, contentType) {
  const normalized = normalizeContentType(contentType);
  if (normalized === 'image/png') return inspectPng(buffer);
  if (normalized === 'image/jpeg' || normalized === 'image/jpg') return inspectJpeg(buffer);
  if (normalized === 'image/webp') return inspectWebp(buffer);
  if (normalized) throw httpError(400, `Unsupported image type: ${normalized}`);
  throw httpError(400, 'Missing content-type');
}

function publicAsset(record) {
  const asset = {
    id: record.id,
    name: record.name,
    type: 'image',
    image: publicFile(record.fileName),
    thumbnail: publicFile(record.fileName),
    parameters: PARAMETERS,
    defaults: {},
  };
  if (Number.isFinite(record.width)) asset.width = record.width;
  if (Number.isFinite(record.height)) asset.height = record.height;
  return asset;
}

async function atomicWrite(filePath, content) {
  await fs.mkdir(path.dirname(filePath), {recursive: true});
  const tmp = `${filePath}.tmp-${process.pid}-${crypto.randomBytes(6).toString('hex')}`;
  await fs.writeFile(tmp, content);
  await fs.rename(tmp, filePath);
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, 'utf8'));
}

function parseAssetId(raw) {
  if (!/^image-[a-f0-9]{64}$/i.test(raw)) throw httpError(404, 'Unknown asset');
  return raw.toLowerCase();
}

function fileNameFromId(id) {
  return `${id.slice(6)}.${idExt(id)}`;
}

function idExt(id) {
  return id.endsWith('jpg') || id.endsWith('jpeg') ? 'jpg' : 'png';
}

export async function loadAssetState(rootDir) {
  const assetsDir = path.resolve(rootDir, '.assets');
  await fs.mkdir(assetsDir, {recursive: true});
  const records = new Map();
  const entries = await fs.readdir(assetsDir, {withFileTypes: true});
  for (const entry of entries) {
    if (!entry.isFile() || !/^[a-f0-9]{64}\.json$/i.test(entry.name)) continue;
    try {
      const record = await readJson(path.join(assetsDir, entry.name));
      if (!record?.id || !record?.fileName || !record?.name) continue;
      records.set(record.id, record);
    } catch {
      continue;
    }
  }
  return {assetsDir, records};
}

function makeAssetRecord({hashHex, ext, name, width, height, sourceName, createdAt}) {
  const fileName = `${hashHex}.${ext}`;
  const id = `image-${hashHex}`;
  return {
    id,
    hash: hashHex,
    ext,
    fileName,
    name,
    type: 'image',
    image: publicFile(fileName),
    thumbnail: publicFile(fileName),
    width,
    height,
    parameters: PARAMETERS,
    defaults: {},
    sourceName,
    createdAt,
    updatedAt: createdAt,
  };
}

function metadataPath(assetsDir, id) {
  return path.join(assetsDir, `${id.slice(6)}.json`);
}

function assetFilePath(assetsDir, record) {
  return path.join(assetsDir, record.fileName);
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const host = req.headers.host;
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function ensureAssetFile(assetsDir, record, bytes) {
  const filePath = assetFilePath(assetsDir, record);
  if (!(await fileExists(filePath))) await atomicWrite(filePath, bytes);
}

async function writeMetadata(assetsDir, record) {
  const stored = {
    id: record.id,
    hash: record.hash,
    ext: record.ext,
    fileName: record.fileName,
    name: record.name,
    type: record.type,
    width: record.width,
    height: record.height,
    sourceName: record.sourceName,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
  await atomicWrite(metadataPath(assetsDir, record.id), `${JSON.stringify(stored, null, 2)}\n`);
}

function queueRunner() {
  let queue = Promise.resolve();
  return fn => {
    const next = queue.then(fn);
    queue = next.catch(() => {});
    return next;
  };
}

function safeBackupName(name, payload) {
  const stamp = nowStamp();
  const digest = hash(Buffer.from(payload)).slice(0, 12);
  const pieces = ['backup', stamp, digest];
  const label = slug(name);
  if (label) pieces.push(label);
  return `${pieces.join('-')}.json`;
}

async function serveFile(res, filePath, contentType) {
  const bytes = await fs.readFile(filePath);
  res.statusCode = 200;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', bytes.length);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.end(bytes);
}

export function createAssetApiHandler(options = {}) {
  const rootDir = options.rootDir ? path.resolve(options.rootDir) : process.cwd();
  const runner = queueRunner();
  const init = loadAssetState(rootDir);

  return async function handleAssetApi(req, res, next) {
    const url = new URL(req.url || '/', 'http://localhost');
    if (!url.pathname.startsWith('/api/assets')) return next();
    try {
      const state = await init;
      if (req.method !== 'GET' && req.method !== 'HEAD' && !sameOrigin(req)) throw httpError(403, 'Only same-origin local requests are accepted');
      const parts = url.pathname.split('/').filter(Boolean).slice(2);
      if (req.method === 'GET' && parts[0] === 'catalog') {
        return json(res, 200, {assets: [...state.records.values()].map(publicAsset)});
      }
      if (req.method === 'GET' && parts[0] === 'files' && parts[1]) {
        const fileName = path.basename(parts[1]);
        if (!/^[a-f0-9]{64}\.(png|jpg|webp)$/i.test(fileName)) throw httpError(404, 'Unknown asset file');
        const ext = fileName.split('.').pop().toLowerCase();
        return await serveFile(res, path.join(state.assetsDir, fileName), ext === 'png' ? 'image/png' : ext === 'jpg' ? 'image/jpeg' : 'image/webp');
      }
      if (req.method === 'GET' && parts[0] === 'backups' && parts[1]) {
        const fileName = path.basename(parts[1]);
        if (!/^backup-[a-z0-9t-]+-[a-f0-9]{12,64}(?:-[a-z0-9._-]+)?\.json$/i.test(fileName)) throw httpError(404, 'Unknown backup file');
        return await serveFile(res, path.join(state.assetsDir, 'backups', fileName), 'application/json; charset=utf-8');
      }
      if (req.method === 'POST' && parts[0] === 'import') {
        const bytes = await bodyBuffer(req);
        const type = normalizeContentType(req.headers['content-type']);
        const info = inspectImageBuffer(bytes, type);
        const digest = hash(bytes);
        const id = `image-${digest}`;
        const sourceName = baseName(decodeURIComponent(String(req.headers['x-filename'] || 'imported-image')) || 'imported-image');
        const name = sourceName || 'imported-image';
        return await runner(async () => {
          const existing = state.records.get(id);
          if (existing) {
            await ensureAssetFile(state.assetsDir, existing, bytes);
            return json(res, 200, publicAsset(existing));
          }
          const createdAt = new Date().toISOString();
          const record = makeAssetRecord({hashHex: digest, ext: info.ext, name, width: info.width, height: info.height, sourceName: name, createdAt});
          await ensureAssetFile(state.assetsDir, record, bytes);
          await writeMetadata(state.assetsDir, record);
          state.records.set(record.id, record);
          return json(res, 200, publicAsset(record));
        });
      }
      if (req.method === 'POST' && parts[0] === 'backups') {
        const payload = JSON.parse((await bodyBuffer(req)).toString('utf8') || '{}');
        return await runner(async () => {
          const name = clean(payload.name || 'project backup') || 'project backup';
          const serialized = JSON.stringify({name, data: payload.data, createdAt: new Date().toISOString()}, null, 2) + '\n';
          const fileName = safeBackupName(name, serialized);
          const filePath = path.join(state.assetsDir, 'backups', fileName);
          await atomicWrite(filePath, serialized);
          return json(res, 200, {file: backupPublicFile(fileName)});
        });
      }
      if (req.method === 'POST' && parts.length === 2 && parts[1] === 'rename') {
        const id = parseAssetId(parts[0]);
        const payload = JSON.parse((await bodyBuffer(req)).toString('utf8') || '{}');
        const nextName = clean(payload.name);
        if (!nextName) throw httpError(400, 'Missing asset name');
        return await runner(async () => {
          const record = state.records.get(id);
          if (!record) throw httpError(404, 'Unknown asset');
          record.name = nextName;
          record.updatedAt = new Date().toISOString();
          await writeMetadata(state.assetsDir, record);
          return json(res, 200, publicAsset(record));
        });
      }
      throw httpError(404, 'Unknown asset endpoint');
    } catch (error) {
      json(res, error.status || (error.code === 'ENOENT' ? 404 : 400), {error: error.message});
    }
  };
}

export function createAssetApiPlugin(options = {}) {
  const handle = createAssetApiHandler(options);
  return {
    name: 'puppet-local-assets',
    configureServer(server) {
      server.middlewares.use(handle);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle);
    },
  };
}

export {PARAMETERS as ASSET_PARAMETERS, publicAsset};
