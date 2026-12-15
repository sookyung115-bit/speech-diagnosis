import { put, list, get, del } from '@vercel/blob';
import { promises as fs } from 'fs';
import path from 'path';

const PREFIX = 'responses/';
const useBlob = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL_DIR = path.join(process.cwd(), '.data', 'responses');

export async function saveResponse(record) {
  const body = JSON.stringify(record);
  if (useBlob()) {
    await put(`${PREFIX}${record.id}.json`, body, {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
    });
    return;
  }
  if (process.env.VERCEL) throw new Error('Blob 스토어가 연결되지 않았습니다 (BLOB_READ_WRITE_TOKEN 없음).');
  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, `${record.id}.json`), body);
}

async function readBlob(pathname) {
  const res = await get(pathname, { access: 'private', useCache: false });
  if (!res || !res.stream) return null;
  return new Response(res.stream).json();
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  }));
  return out;
}

export async function listResponses() {
  if (useBlob()) {
    const blobs = [];
    let cursor;
    do {
      const r = await list({ prefix: PREFIX, cursor, limit: 1000 });
      blobs.push(...r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    const recs = await mapLimit(blobs, 10, (b) => readBlob(b.pathname).catch(() => null));
    return recs.filter(Boolean).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  if (process.env.VERCEL) throw new Error('Blob 스토어가 연결되지 않았습니다 (BLOB_READ_WRITE_TOKEN 없음).');
  try {
    const files = await fs.readdir(LOCAL_DIR);
    const recs = await Promise.all(files.filter((f) => f.endsWith('.json'))
      .map(async (f) => JSON.parse(await fs.readFile(path.join(LOCAL_DIR, f), 'utf8'))));
    return recs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

export async function deleteResponse(id) {
  if (!/^[a-z0-9-]+$/i.test(id)) throw new Error('bad id');
  if (useBlob()) return del(`${PREFIX}${id}.json`);
  await fs.rm(path.join(LOCAL_DIR, `${id}.json`), { force: true });
}
