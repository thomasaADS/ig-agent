// What a "beat me" link opens: /b/<code>, see vercel.json.
import { beatPage, cleanGhostCode } from './_ghost.js';
import { loadGhost } from './ghost.js';

export async function GET(req) {
  const u = new URL(req.url, 'http://x'), code = cleanGhostCode(u.searchParams.get('code') || u.pathname.split('/').pop()); let g = null;
  try { g = await loadGhost(code); } catch (e) { console.error('ghost read failed', e); }
  return new Response(beatPage('https://' + (req.headers.get('x-forwarded-host') || req.headers.get('host')), code, g, u.searchParams.get('l')), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': g ? 'public, max-age=0, s-maxage=86400' : 'no-store' } });
}
