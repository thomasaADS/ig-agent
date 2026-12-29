// What an invitation to a room opens: /r/<code>, see vercel.json.
import { invitePage } from './_invite.js';
import { cleanCode, roomKey } from './_rooms.js';

/* The words of the game are a script for the page: give it just enough of a page to load. */
let words;
const text = () => words ??= (async () => {
  const g = globalThis, had = ['window', 'document', 'location', 'localStorage'].map(k => [k, Object.getOwnPropertyDescriptor(g, k)]), box = {};
  const set = (k, value) => Object.defineProperty(g, k, { value, configurable: true, writable: true });
  set('window', box); set('document', { documentElement: {}, querySelectorAll: () => [] }); set('location', { search: '' }); set('localStorage', { getItem: () => null, setItem() {} });
  try { await import('../lang.js'); return box.Lang.TEXT; }
  finally { for (const [k, d] of had) { delete g[k]; if (d) Object.defineProperty(g, k, d); } }
})().catch(e => { words = undefined; throw e; });

export async function GET(req) {
  const u = new URL(req.url, 'http://x'), q = u.searchParams, code = cleanCode(q.get('code') || u.pathname.split('/').pop()); let room;
  try { if (code) { const { getCache } = await import('@vercel/functions'); room = (await getCache().get(roomKey(code))) || undefined; } } // without it the scene in the link counts
  catch (e) { console.error('room read failed', e); }
  return new Response(invitePage('https://' + (req.headers.get('x-forwarded-host') || req.headers.get('host')), code, room, q.get('p'), q.get('l'), await text()), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
