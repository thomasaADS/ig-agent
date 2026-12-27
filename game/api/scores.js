import { randomBytes } from 'node:crypto';
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { handle, shown, Refused } from './_core.js';

const BOARD = process.env.VERCEL_ENV === 'production' ? 'scores.json' : 'scores-preview.json', SECRET = 'signing-secret';
const opts = { access: 'private', addRandomSuffix: false, contentType: 'application/json' };
const text = async path => {
  const r = await get(path, { access: 'private', useCache: false });
  return r?.statusCode === 200 ? { body: await new Response(r.stream).text(), tag: r.blob.etag } : null;
};

let secret;
const store = {
  // Made on first use and kept in the private store, so nobody has to handle it.
  secret: () => secret ??= (async () => {
    const old = await text(SECRET);
    if (old) return old.body;
    const made = randomBytes(32).toString('hex');
    try { await put(SECRET, made, { ...opts, contentType: 'text/plain', allowOverwrite: false }); return made; }
    catch (e) { const other = await text(SECRET); if (other) return other.body; throw e; }
  })().catch(e => { secret = undefined; throw e; }),
  async read() {
    const r = await text(BOARD);
    return r ? { rows: JSON.parse(r.body), tag: r.tag } : { rows: [], tag: null };
  },
  async write(rows, tag) {
    try { await put(BOARD, JSON.stringify(rows), { ...opts, ...(tag ? { allowOverwrite: true, ifMatch: tag } : { allowOverwrite: false }) }); return true; }
    catch (e) {
      if (e instanceof BlobPreconditionFailedError) return false;
      if (!tag && await text(BOARD)) return false; // someone created the board first
      throw e;
    }
  },
};

// A light brake on one address hammering one server instance.
const seen = new Map();
function tooMany(ip, now) {
  if (seen.size > 5000) seen.clear();
  const s = seen.get(ip);
  if (!s || now - s.t > 60000) { seen.set(ip, { t: now, n: 1 }); return false; }
  return ++s.n > 40;
}
const json = (data, status = 200, cache = 'no-store') => Response.json(data, { status, headers: { 'Cache-Control': cache } });

export async function GET() {
  try { return json({ rows: shown((await store.read()).rows) }, 200, 'public, max-age=0, s-maxage=10, stale-while-revalidate=30'); }
  catch (e) { console.error('scores read failed', e); return json({ error: 'unavailable' }, 503); }
}

export async function POST(req) {
  const origin = req.headers.get('origin');
  if (!origin || new URL(origin).host !== req.headers.get('host')) return json({ error: 'bad_origin' }, 403);
  if (tooMany(req.headers.get('x-real-ip') ?? '', Date.now())) return json({ error: 'slow_down' }, 429);
  const raw = await req.text();
  let body;
  try { if (raw.length > 4000) throw 0; body = JSON.parse(raw); } catch { return json({ error: 'bad_request' }, 400); }
  try { const r = await handle(store, body); return json(r.rows ? { ...r, rows: shown(r.rows) } : r); }
  catch (e) {
    if (e instanceof Refused) return json({ error: e.code }, e.status);
    console.error('scores write failed', e); return json({ error: 'unavailable' }, 503);
  }
}
