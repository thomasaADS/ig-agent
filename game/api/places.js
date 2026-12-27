// Finds a street or a town anywhere, by name.
const AGENT = { 'User-Agent': 'sunset-chase-game/1.0 (+https://sunset-chase-game.vercel.app)' };
const json = (data, status, cache) => Response.json(data, { status, headers: { 'Cache-Control': cache } });
const ask = async url => { const r = await fetch(url, { headers: AGENT, signal: AbortSignal.timeout(7000) }); if (!r.ok) throw new Error('search ' + r.status); return r.json(); };

export function fromPhoton(d) {
  return d.features.filter(f => (f.properties.osm_key === 'highway' && f.properties.type === 'street') || f.properties.osm_key === 'place').map(({ properties: p, geometry: g }) => ({
    street: p.osm_key === 'highway' ? p.name : '', city: p.osm_key === 'highway' ? p.city || p.county || '' : p.name, state: p.state || '', cc: p.countrycode || '', lat: +g.coordinates[1].toFixed(4), lon: +g.coordinates[0].toFixed(4) }));
}
export function fromNominatim(d) {
  return d.filter(f => f.category === 'highway' || f.category === 'place' || f.category === 'boundary').map(f => { const a = f.address || {}, city = a.city || a.town || a.village || a.municipality || a.county || '', road = f.category === 'highway';
    return { street: road ? f.name : '', city: road ? city : f.name, state: a.state || '', cc: (a.country_code || '').toUpperCase(), lat: +(+f.lat).toFixed(4), lon: +(+f.lon).toFixed(4) }; });
}
export async function GET(req) {
  const q = (new URL(req.url, 'http://x').searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (q.length < 2) return json({ places: [] }, 200, 'public, s-maxage=86400');
  const e = encodeURIComponent(q); let list = [], failed = 0;
  for (const go of [async () => fromPhoton(await ask(`https://photon.komoot.io/api/?q=${e}&limit=20&lang=en`)), async () => fromNominatim(await ask(`https://nominatim.openstreetmap.org/search?q=${e}&format=jsonv2&addressdetails=1&accept-language=en&limit=12`))]) {
    try { list = await go(); if (list.length) break; } catch (x) { failed++; console.error('search failed', x); }
  }
  if (!list.length && failed) return json({ error: 'unavailable' }, 503, 'no-store');
  const seen = new Set(), places = list.filter(p => { const k = [p.street, p.city, p.cc].join(); return p.street + p.city && !seen.has(k) && seen.add(k); }).slice(0, 8);
  return json({ places }, 200, 'public, max-age=3600, s-maxage=604800, stale-while-revalidate=604800');
}
