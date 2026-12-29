// Stores a finished race for a "beat me" link and hands it to whoever opens the link.
import { Refused } from './_core.js';
import { cleanGhostCode, makeGhost } from './_ghost.js';
import { create, json, read, signingSecret, text } from './_store.js';

export const loadGhost = async code => { const r = code && await text(`ghosts/${code}.json`, false); return r ? JSON.parse(r.body) : null; };
export async function GET(req) {
  try {
    const g = await loadGhost(cleanGhostCode(new URL(req.url, 'http://x').searchParams.get('code')));
    return g ? json(g, 200, 'public, max-age=86400, s-maxage=2592000') : json({ error: 'not_found' }, 404);
  } catch (e) { console.error('ghost read failed', e); return json({ error: 'unavailable' }, 503); }
}
export async function POST(req) {
  const { body, no } = await read(req, 30000); if (no) return no;
  try {
    const code = cleanGhostCode(body?.code); if (!code) throw new Refused(400, 'bad_ghost');
    await create(`ghosts/${code}.json`, JSON.stringify(makeGhost(await signingSecret(), body))); return json({ code });
  } catch (e) {
    if (e instanceof Refused) return json({ error: e.code }, e.status);
    console.error('ghost write failed', e); return json({ error: 'unavailable' }, 503);
  }
}
