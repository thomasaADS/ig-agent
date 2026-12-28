// The private file store behind the tables and the challenges, and a few helpers every route needs.
import { randomBytes } from 'node:crypto';
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';

const SECRET = 'signing-secret', opts = { access: 'private', addRandomSuffix: false, contentType: 'application/json' };
export const text = async (path, fresh = true) => {
  const r = await get(path, { access: 'private', useCache: !fresh });
  return r?.statusCode === 200 ? { body: await new Response(r.stream).text(), tag: r.blob.etag } : null;
};
export const create = (path, body, contentType = 'application/json') => put(path, body, { ...opts, contentType, allowOverwrite: false });

let secret;
// Made on first use and kept in the private store, so nobody has to handle it.
export const signingSecret = () => secret ??= (async () => {
  const old = await text(SECRET);
  if (old) return old.body;
  const made = randomBytes(32).toString('hex');
  try { await create(SECRET, made, 'text/plain'); return made; }
  catch (e) { const other = await text(SECRET); if (other) return other.body; throw e; }
})().catch(e => { secret = undefined; throw e; });

const live = process.env.VERCEL_ENV === 'production';
const board = day => day ? `daily/${live ? '' : 'preview-'}${day}.json` : live ? 'scores.json' : 'scores-preview.json';
export const boards = {
  secret: signingSecret,
  async read(day) {
    const r = await text(board(day));
    return r ? { rows: JSON.parse(r.body), tag: r.tag } : { rows: [], tag: null };
  },
  async write(rows, tag, day) {
    try { await put(board(day), JSON.stringify(rows), { ...opts, ...(tag ? { allowOverwrite: true, ifMatch: tag } : { allowOverwrite: false }) }); return true; }
    catch (e) {
      if (e instanceof BlobPreconditionFailedError) return false;
      if (!tag && await text(board(day))) return false; // someone created the board first
      throw e;
    }
  },
};

export const json = (data, status = 200, cache = 'no-store') => Response.json(data, { status, headers: { 'Cache-Control': cache } });
// A light brake on one address hammering one server instance.
const seen = new Map();
function tooMany(ip, now) {
  if (seen.size > 5000) seen.clear();
  const s = seen.get(ip);
  if (!s || now - s.t > 60000) { seen.set(ip, { t: now, n: 1 }); return false; }
  return ++s.n > 40;
}
/** The body of a request sent by our own page, or the answer that turns it down. */
export async function read(req, max) {
  const origin = req.headers.get('origin');
  if (!origin || new URL(origin).host !== req.headers.get('host')) return { no: json({ error: 'bad_origin' }, 403) };
  if (tooMany(req.headers.get('x-real-ip') ?? '', Date.now())) return { no: json({ error: 'slow_down' }, 429) };
  const raw = await req.text();
  try { if (raw.length > max) throw 0; return { body: JSON.parse(raw) }; } catch { return { no: json({ error: 'bad_request' }, 400) }; }
}
