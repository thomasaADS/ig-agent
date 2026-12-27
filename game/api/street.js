import { street } from './_street.js';
import { load } from './_tiles.js';

const json = (data, status, cache) => Response.json(data, { status, headers: { 'Cache-Control': cache } });
export async function GET(req) {
  const q = new URL(req.url, 'http://x').searchParams, lat = parseFloat(q.get('lat')), lon = parseFloat(q.get('lon')), name = (q.get('name') || '').slice(0, 80);
  if (!(Math.abs(lat) <= 80) || !(Math.abs(lon) <= 180)) return json({ error: 'bad_place' }, 400, 'public, s-maxage=86400');
  try { return json(await street({ lat, lon, name }, load), 200, 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=2592000'); }
  catch (e) {
    if (e.code === 'no_road') return json({ error: 'no_road' }, 404, 'public, s-maxage=86400');
    console.error('street failed', e); return json({ error: 'unavailable' }, 503, 'no-store');
  }
}
