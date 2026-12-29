import { daily, handle, shown, Refused } from './_core.js';
import { boards, json, read } from './_store.js';

let past; // yesterday's table does not change any more
async function winner(day) {
  if (past?.day !== day) past = { day, top: shown((await boards.read(day)).rows)[0] ?? null };
  return past.top && { name: past.top.name, dist: past.top.dist };
}
export async function GET(req) {
  try {
    if (!new URL(req.url, 'http://x').searchParams.has('daily')) return json({ rows: shown((await boards.read()).rows) }, 200, 'public, max-age=0, s-maxage=10, stale-while-revalidate=30');
    const now = Date.now(), { before, ...today } = daily(now), [{ rows }, last] = await Promise.all([boards.read(today.day), winner(before)]);
    return json({ ...today, now, last, rows: shown(rows) }, 200, 'public, max-age=0, s-maxage=15');
  } catch (e) { console.error('scores read failed', e); return json({ error: 'unavailable' }, 503); }
}

export async function POST(req) {
  const { body, no } = await read(req, 4000); if (no) return no;
  try { const r = await handle(boards, body); return json(r.rows ? { ...r, rows: shown(r.rows) } : r); }
  catch (e) {
    if (e instanceof Refused) return json({ error: e.code }, e.status);
    console.error('scores write failed', e); return json({ error: 'unavailable' }, 503);
  }
}
