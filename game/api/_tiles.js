// Reads OpenStreetMap vector tiles (OpenFreeMap, OpenMapTiles schema) into metres around one point.
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import { look } from './_street.js';

const AGENT = { 'User-Agent': 'sunset-chase-game/1.0 (+https://sunset-chase-game.vercel.app)' }, Z = 14;
let source = null, until = 0;
async function template() {
  if (source && Date.now() < until) return source;
  const r = await fetch('https://tiles.openfreemap.org/planet', { headers: AGENT, signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error('tiles ' + r.status);
  source = (await r.json()).tiles[0]; until = Date.now() + 36e5; return source;
}
const NOT_SHOPS = /^(bus|railway|parking|bicycle_parking|motorcycle_parking|toilets|drinking_water|waste_basket|recycling|bench|entrance|information|gate|bollard|atm|post|telephone|playground|swimming|pitch|cemetery|office|school|kindergarten|police|fire_station|hospital|dentist|doctors|veterinary|place_of_worship|charging_station|car_sharing|bicycle_rental|fuel|shelter|picnic_site|dog_park|sports_centre|community_centre|social_facility)$/;
/* Keep the part of a line that is inside its own tile: tiles overlap a little at the edges. */
function inside(line, E) {
  const out = []; let run = [];
  const cut = (a, b) => { let t = 1; for (const k of ['x', 'y']) { const d = b[k] - a[k]; if (b[k] < 0) t = Math.min(t, -a[k] / d); if (b[k] > E) t = Math.min(t, (E - a[k]) / d); } return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; };
  line.forEach((p, i) => { const ok = p.x >= 0 && p.x <= E && p.y >= 0 && p.y <= E, q = line[i - 1], was = run.length > 0; if (ok) { if (!was && q) run.push(cut(p, q)); run.push(p); } else if (was) { run.push(cut(q, p)); out.push(run); run = []; } });
  if (run.length) out.push(run); return out.filter(l => l.length > 1);
}
export async function load(lat, lon) {
  const url = await template(), n = 2 ** Z, wx = v => (v + 180) / 360 * n, wy = v => (1 - Math.asinh(Math.tan(v * Math.PI / 180)) / Math.PI) / 2 * n;
  const X = wx(lon), Y = wy(lat), size = 40075016.686 / n * Math.cos(lat * Math.PI / 180), R = size > 1700 ? 1 : 2, out = { roads: [], buildings: [], shops: [], areas: [] }, jobs = [];
  for (let x = Math.floor(X) - R; x <= Math.floor(X) + R; x++) for (let y = Math.floor(Y) - R; y <= Math.floor(Y) + R; y++) jobs.push([x, y]);
  await Promise.all(jobs.map(async ([x, y]) => {
    let r; for (let go = 0; ; go++) { try { r = await fetch(url.replace('{z}', Z).replace('{x}', (x + n) % n).replace('{y}', y), { headers: AGENT, signal: AbortSignal.timeout(12000) }); if (r.ok || r.status === 404 || r.status === 204) break; throw new Error('tile ' + r.status); } catch (e) { if (go === 2) throw e; } }
    if (r.status !== 200) return; const L = new VectorTile(new PbfReader(new Uint8Array(await r.arrayBuffer()))).layers;
    const each = (name, f) => { const l = L[name]; for (let i = 0; l && i < l.length; i++) { const e = l.feature(i); f(e, e.properties, p => [(x + p.x / l.extent - X) * size, (y + p.y / l.extent - Y) * size], l.extent); } };
    for (const layer of ['transportation_name', 'transportation']) each(layer, (e, t, at, E) => {
      if (t.brunnel === 'tunnel' || (t.class === 'path' && t.subclass !== 'pedestrian') || e.type !== 2) return;
      for (const l of e.loadGeometry()) for (const p of inside(l, E)) out.roads.push({ kind: t.class.replace('_construction', ''), name: t.name || '', latin: t['name:en'] || t['name:latin'] || t.name || '', pts: p.map(at) });
    });
    each('building', (e, t, at) => { if (t.hide_3d) return; for (const g of outer(e.loadGeometry())) out.buildings.push({ h: t.render_height || 0, look: look(t.colour), ring: g.map(at) }); });
    each('poi', (e, t, at, E) => { const p = e.loadGeometry()[0][0]; if (t.name && !NOT_SHOPS.test(t.class) && !NOT_SHOPS.test(t.subclass) && p.x >= 0 && p.x < E && p.y >= 0 && p.y < E) { const [a, b] = at(p); out.shops.push({ x: a, z: b, name: t.name }); } });
    each('landcover', (e, t, at) => { const k = { grass: 0, wood: 1, sand: 3 }[t.class]; if (k !== undefined) for (const g of outer(e.loadGeometry())) out.areas.push({ kind: k, ring: g.map(at) }); });
    each('water', (e, t, at) => { for (const g of outer(e.loadGeometry())) out.areas.push({ kind: 2, ring: g.map(at) }); });
  }));
  return out;
}
/* Outer rings only, without the repeated last point. */
function outer(rings) { return rings.map(r => r.slice(0, -1)).filter(r => r.length > 2 && r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p.x * q.y - q.x * p.y; }, 0) > 0); }
