// A real street, from OpenStreetMap data to the small file that the game drives on.
// Everything ends up in game metres around the start: x to the east, z to the south. Map tiles come in through `load`.
const LENGTH = 3000, STEP = 4, CLEAR = 10.6; // route length, sample spacing, kept free on each side of the centre
const RANK = { motorway: 5, trunk: 5, primary: 5, secondary: 4, tertiary: 3, minor: 2, path: 1 };

/* The colour or material that mappers noted for a building: 'glass', 'brick', a colour as rrggbb, or 0 when nobody did.
   The tiles give a material as one fixed colour. */
const NAMED = { white: 'f2f1ec', black: '26282a', grey: '8a8a88', gray: '8a8a88', lightgrey: 'c4c4c0', lightgray: 'c4c4c0', darkgrey: '5c5d5e', darkgray: '5c5d5e', dimgray: '696969', dimgrey: '696969', silver: 'b4b6b8', red: '9c3b30', darkred: '7a2520', firebrick: '96392e', brown: '6f4a35', saddlebrown: '7a4a28', maroon: '6b2a26', sienna: '94583a', chocolate: 'a5653a', peru: 'b98352', tan: 'cbb08a', beige: 'e6dcc2', wheat: 'e8d3a8', linen: 'efe6da', ivory: 'f3efdf', cream: 'f0e6c8', oldlace: 'f1e9da', snow: 'f3f1ef', cornsilk: 'f1e8cd', lemonchiffon: 'f1ebc6', lightyellow: 'efe9bd', yellow: 'd8b84e', gold: 'c9a03c', khaki: 'd6c98c', orange: 'cc7a3a', salmon: 'dd907c', lightsalmon: 'e4a586', coral: 'd97e60', pink: 'e3b1b0', lightpink: 'e6b9bb', mistyrose: 'eed7d0', peachpuff: 'ecccae', bisque: 'ecd6b8', antiquewhite: 'ece0cc', navajowhite: 'e9cfa4', moccasin: 'e8d1a2', sandybrown: 'd99c68', burlywood: 'd3b183', green: '5d7a54', darkgreen: '3e5a40', lightgreen: 'a9c49a', olive: '7f7c44', blue: '4a6a94', lightblue: 'a9c3d0', skyblue: '94b6cb', steelblue: '5c7f9d', darkblue: '2f4468', navy: '2f3f5c', turquoise: '6fb0ab', teal: '3f7a7a', purple: '74557c', violet: 'a583ac' };
export function look(v) {
  v = String(v || '').toLowerCase().split(';')[0].trim().replace(/[\s_-]/g, ''); if (v === '#5a81a0') return 'glass'; if (v === '#bd8161') return 'brick';
  if (/^#?[0-9a-f]{6}$/.test(v)) return v.replace('#', ''); if (/^#[0-9a-f]{3}$/.test(v)) return v.slice(1).replace(/./g, '$&$&'); return NAMED[v] || NAMED[v.replace(/^light/, '')] || 0;
}

/* Join lines that touch into one network of nodes. */
export function network(roads) {
  const cells = new Map(), nodes = [], R = 2.4, key = (x, z) => Math.floor(x / R) + ':' + Math.floor(z / R);
  const node = (x, z) => {
    const cx = Math.floor(x / R), cz = Math.floor(z / R);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const n of cells.get((cx + i) + ':' + (cz + j)) || []) if (Math.hypot(n.x - x, n.z - z) < R) return n;
    const n = { id: nodes.length, x, z, next: [] }; nodes.push(n); const k = key(x, z); cells.has(k) ? cells.get(k).push(n) : cells.set(k, [n]); return n;
  };
  const lines = roads.map(w => ({ w, on: w.pts.map(p => node(p[0], p[1])).filter((n, i, a) => n !== a[i - 1]) }));
  // a side street that ends on the middle of another one
  const big = new Map(), B = 60;
  lines.forEach(l => l.on.forEach((n, i) => { if (!i) return; const a = l.on[i - 1]; for (let x = Math.floor(Math.min(a.x, n.x) / B); x <= Math.floor(Math.max(a.x, n.x) / B); x++) for (let z = Math.floor(Math.min(a.z, n.z) / B); z <= Math.floor(Math.max(a.z, n.z) / B); z++) { const k = x + ':' + z; big.has(k) ? big.get(k).push([l, a, n]) : big.set(k, [[l, a, n]]); } }));
  for (const l of lines) for (const e of [l.on[0], l.on.at(-1)]) for (const [m, a, b] of big.get(Math.floor(e.x / B) + ':' + Math.floor(e.z / B)) || []) {
    if (m === l || m.on.includes(e)) continue; const q = segment(e.x, e.z, [a.x, a.z], [b.x, b.z]);
    if (Math.hypot(q[0] - e.x, q[1] - e.z) < R) { const i = m.on.indexOf(b); if (i > 0 && m.on[i - 1] === a) m.on.splice(i, 0, e); }
  }
  for (const { w, on } of lines) for (let i = 1; i < on.length; i++) { const a = on[i - 1], b = on[i], old = a.next.find(e => e.to === b); if (old) { if (!old.w.name && w.name) { old.w = w; b.next.find(e => e.to === a).w = w; } continue; } a.next.push({ to: b, w }); b.next.push({ to: a, w }); }
  return nodes;
}

/* Walk along the road network from the start, going as straight as possible and staying on the same street while it lasts. */
export function route(nodes, start) {
  const near = (n) => Math.hypot(n.x - start.x, n.z - start.z);
  const plain = v => (v || '').toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, ''), want = plain(start.name), is = w => want && (plain(w.latin) === want || plain(w.name) === want);
  const by = (f, d = 900) => nodes.filter(n => near(n) < d && n.next.some(e => f(e.w))).sort((a, b) => near(a) - near(b));
  let best = [], length = 0, tries = 0;
  for (const pool of [by(is, 1500), by(w => w.name && ['primary', 'secondary', 'tertiary'].includes(w.kind)), by(w => w.name && RANK[w.kind] > 1), by(() => true, 2500)]) {
    const tried = [];
    for (const n of pool) { // the nearest junction can be a dead end, so look a little further
      if (tries > 30 || tried.length > 9) break; if (tried.some(m => Math.hypot(m.x - n.x, m.z - n.z) < 60)) continue; tried.push(n); tries++;
      const way = from(n, is), l = way.reduce((s, p, i) => s + (i ? Math.hypot(p.x - way[i - 1].x, p.z - way[i - 1].z) : 0), 0);
      if (l > length) { best = way; length = l; } if (length > 2200) return best;
    }
    if (length > 1200) return best;
  }
  return best;
}
function from(first, is) {
  const used = new Set([first.id]);
  const walk = (from, dir, name, left) => {
    const out = []; let n = from;
    while (left > 0) {
      let best = null, score = 1e9;
      for (const e of n.next) {
        if (used.has(e.to.id)) continue;
        const dx = e.to.x - n.x, dz = e.to.z - n.z, l = Math.hypot(dx, dz) || 1e-6;
        const a = dir ? Math.acos(Math.max(-1, Math.min(1, (dx * dir[0] + dz * dir[1]) / l))) : 0;
        if (a > 1.75) continue;
        const s = a - (name && e.w.name === name ? 1.3 : 0) + (5 - RANK[e.w.kind]) * .09 + (e.w.name ? 0 : .25) + (e.to.next.length < 2 ? .5 : 0);
        if (s < score) { score = s; best = { e, l, d: [dx / l, dz / l] }; }
      }
      if (!best) break;
      used.add(best.e.to.id); n = best.e.to; left -= best.l; name = best.e.w.name || name;
      if (best.l > 3) dir = best.d;
      out.push({ x: n.x, z: n.z, name: best.e.w.name, latin: best.e.w.latin, asked: is(best.e.w) });
    }
    return out;
  };
  const f = (first.next.find(e => is(e.w)) || first.next.find(e => e.w.name) || first.next[0]).w, name = f.name;
  const ahead = walk(first, null, name, LENGTH), len = ahead.reduce((s, p, i) => s + (i ? Math.hypot(p.x - ahead[i - 1].x, p.z - ahead[i - 1].z) : 0), 0);
  let dir = null; if (ahead.length) { const l = Math.hypot(ahead[0].x - first.x, ahead[0].z - first.z) || 1; dir = [(first.x - ahead[0].x) / l, (first.z - ahead[0].z) / l]; }
  const behind = walk(first, dir, name, Math.max(400, LENGTH - len)).reverse();
  // each point carries the name of the stretch that leads to it, so the reversed half moves on by one
  const back = behind.map((p, i) => ({ ...(behind[i - 1] || p), x: p.x, z: p.z })), last = behind.at(-1) || { name, latin: f.latin, asked: is(f) };
  return [...back, { ...last, x: first.x, z: first.z }, ...ahead];
}

/* Even samples with rounded corners. */
export function smooth(pts, scale = 1) {
  const out = []; let left = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.z - a.z) * scale;
    for (; left < l; left += STEP) out.push({ x: (a.x + (b.x - a.x) * left / l) * scale, z: (a.z + (b.z - a.z) * left / l) * scale, name: b.name, latin: b.latin, asked: b.asked });
    left -= l;
  }
  for (let pass = 0; pass < 3; pass++) {
    const src = out.map(p => [p.x, p.z]);
    for (let i = 0; i < out.length; i++) { let x = 0, z = 0, n = 0; const r = Math.min(6, i, out.length - 1 - i); for (let j = -r; j <= r; j++) { x += src[i + j][0]; z += src[i + j][1]; n++; } out[i].x = x / n; out[i].z = z / n; }
  }
  return out;
}
const segment = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1))); return [a[0] + dx * t, a[1] + dz * t]; };
/* Closest approach of an outline to the route: distance, sample index and the direction away from the route. */
export function gap(ring, line, step = 1) {
  let best = { d: 1e9 }; const box = ring.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
  for (let i = 0; i < line.length; i += step) {
    const p = line[i]; if (Math.max(box[0] - p.x, p.x - box[2], box[1] - p.z, p.z - box[3]) > best.d) continue;
    let inside = false;
    for (let j = 0, k = ring.length - 1; j < ring.length; k = j++) {
      const a = ring[j], b = ring[k]; if ((a[1] > p.z) !== (b[1] > p.z) && p.x < (b[0] - a[0]) * (p.z - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
      const q = segment(p.x, p.z, a, b), d = Math.hypot(q[0] - p.x, q[1] - p.z);
      if (d < best.d) best = { d, i, x: (q[0] - p.x) / (d || 1), z: (q[1] - p.z) / (d || 1) };
    }
    if (inside) return { d: -1, i };
  }
  return best;
}
const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

export async function street({ lat, lon, name = '' }, load) {
  const map = await load(lat, lon); // roads, buildings, shops and areas in metres around the start
  const raw = route(network(map.roads.filter(w => RANK[w.kind])), { x: 0, z: 0, name }), rough = smooth(raw);
  if (rough.length * STEP < 400) throw Object.assign(new Error('no road'), { code: 'no_road' });
  const reach = rough.filter((_, i) => i % 6 === 0), near = (x, z, d) => reach.some(p => Math.abs(p.x - x) < d && Math.abs(p.z - z) < d);

  const rings = [];
  for (const { h, ring, look = 0 } of map.buildings) {
    if (!near(ring[0][0], ring[0][1], 130)) continue;
    let r = area(ring) < 0 ? [...ring].reverse() : ring;
    r = r.filter((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > .5 * Math.hypot(b[0] - a[0], b[1] - a[1]); }); // drop points on a straight wall
    if (r.length >= 3 && Math.abs(area(r)) > 18) { const g = gap(r, rough, 2); if (g.d < (h > 45 ? 130 : 75)) rings.push({ r, h, g, look }); }
  }
  // Old streets are narrower than the game's road, so such a place is enlarged a little.
  const front = rings.map(b => b.g.d).filter(d => d > 0 && d < 30).sort((a, b) => a - b), mid = front[front.length >> 1] || 20;
  const scale = Math.max(1, Math.min(1.6, CLEAR / mid)), line = smooth(raw, scale), known = rings.map(b => b.h).filter(h => h && h !== 5).sort((a, b) => a - b), usual = known.length > 8 ? known[known.length >> 1] : 9;
  const d1 = v => Math.round(v * 10), buildings = [];
  for (const b of rings) {
    let r = b.r.map(p => [p[0] * scale, p[1] * scale]), g = gap(r, line);
    for (let go = 0; go < 4 && g.d < CLEAR && g.d >= 0; go++) { const m = CLEAR - g.d + .1; r = r.map(p => [p[0] + g.x * m, p[1] + g.z * m]); g = gap(r, line); }
    if (g.d < 9.6) continue;
    const id = Math.abs(d1(r[0][0]) * 31 + d1(r[0][1])) % 997, h = !b.h || b.h === 5 ? Math.min(usual, 30) * (.75 + id % 8 / 14) : b.h; // 5 stands for an unknown height
    buildings.push([b.look, g.i, d1(Math.max(3.4, h) * (1 + (scale - 1) * .6)), id, ...r.flatMap(p => [d1(p[0]), d1(p[1])])]);
  }
  const shops = [], seen = new Set();
  for (const e of map.shops) {
    if (shops.length > 199 || seen.has(e.name) || !near(e.x, e.z, 45)) continue;
    const x = e.x * scale, z = e.z * scale; let d = 1e9, i = 0; line.forEach((p, j) => { const l = Math.hypot(p.x - x, p.z - z); if (l < d) { d = l; i = j; } });
    if (d > 32 * scale) continue; const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]; seen.add(e.name);
    shops.push([i, (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) > 0 ? 1 : -1, e.name.slice(0, 26)]);
  }
  const cross = []; // other streets, only near the route
  for (const w of map.roads) {
    let run = [], all = []; const wide = RANK[w.kind] > 2 ? 5 : w.kind === 'minor' ? 3.4 : 0; if (!wide) continue;
    const flush = () => { if (run.length > 1) cross.push([wide, w.name.slice(0, 34), ...run.flatMap(p => [d1(p[0] * scale), d1(p[1] * scale)])]); run = []; };
    w.pts.forEach((b, i) => { if (i) { const a = w.pts[i - 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25); for (let j = 1; j < n; j++) all.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } all.push(b); });
    for (const p of all) if (near(p[0], p[1], 80)) run.push(p); else flush(); flush();
  }
  const areas = map.areas.filter(a => a.ring.some(p => near(p[0], p[1], 110)) || reach.some(p => gap(a.ring, [p]).d < 40)).slice(0, 220).map(a => [a.kind, ...a.ring.flatMap(p => [d1(p[0] * scale), d1(p[1] * scale)])]);
  let start = Math.max(0, line.findIndex(p => p.asked)); if (line.length - start < 250) start = 0;
  const names = []; line.forEach((p, i) => { if (p.name && p.name !== names.at(-1)?.[1]) names.push([i, p.name, p.latin || p.name]); });
  buildings.sort((a, b) => a[1] - b[1]);
  return { v: 1, start, lat: +lat.toFixed(5), lon: +lon.toFixed(5), step: STEP, scale: +scale.toFixed(2), line: line.flatMap(p => [d1(p.x), d1(p.z)]), names, buildings: buildings.map(b => b.slice(1)), looks: buildings.map(b => b[0]), shops: shops.sort((a, b) => a[0] - b[0]), cross, areas };
}
