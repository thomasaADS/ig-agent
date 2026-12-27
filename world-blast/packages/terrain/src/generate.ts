import { Rng, clamp, dsin, fbm1, hash2, lerp, noise2, PI } from '@wb/shared';
import { MAT, Terrain } from './terrain';
import { mapDef, type MapDef, type Stamp, type Style } from './maps';

export const SIZES = { small: [1600, 900], medium: [2200, 1000], large: [3000, 1100], xl: [4000, 1200] } as const;
export type SizeId = keyof typeof SIZES;
export interface Point { x: number; y: number }
export interface MapObject { k: 'barrel' | 'mine' | 'spring' | 'gate' | 'lift' | 'target' | 'crate'; x: number; y: number; a?: number; b?: number }
export interface GeneratedMap { terrain: Terrain; waterY: number; objects: MapObject[]; seed: number }

interface Ctx { t: Terrain; r: Rng; d: MapDef; seed: number; w: number; h: number; ground: number }

/** Fill columns from a height function, layering top/body/deep materials. */
function columns(c: Ctx, height: (x: number) => number, thickness?: (x: number) => number): void {
  const { t, d, seed, w, h } = c;
  for (let x = 0; x < w; x++) {
    const y0 = Math.round(height(x));
    if (y0 >= h) continue;
    const y1 = thickness ? Math.min(h, y0 + Math.round(thickness(x))) : h;
    const topT = 16 + 8 * fbm1(seed + 5, x / 60, 2);
    const deepAt = y0 + 110 + 90 * fbm1(seed + 9, x / 170, 3);
    for (let y = Math.max(0, y0); y < y1; y++) {
      const v = y - y0 < topT ? d.top : y > deepAt || noise2(seed + 31, x / 46, y / 34) > 0.8 ? d.deep : d.body;
      t.m[y * w + x] = v;
    }
  }
}
const shore = (x: number, w: number, m = 150): number => {
  const e = Math.min(x, w - x) / m;
  return e >= 1 ? 1 : e <= 0 ? 0 : e * e * (3 - 2 * e);
};

function buildStyle(c: Ctx, style: Style): void {
  const { t, r, d, seed, w, h, ground } = c;
  const amp = h * 0.42;
  const hills = (x: number) => ground - 40 - amp * (fbm1(seed, x / 380, 4) * 1.25 - 0.18);
  switch (style) {
    case 'hills':
      columns(c, (x) => lerp(h + 20, hills(x), shore(x, w)));
      // An overhang or two to keep things interesting.
      for (let i = 0; i < Math.round(w / 900); i++) {
        const x = r.range(w * 0.2, w * 0.8);
        const y = t.floor(x, 0);
        t.fillEllipse(x, y + r.range(50, 90), r.range(60, 120), r.range(20, 34), 0);
      }
      break;
    case 'bowl':
      columns(c, (x) => {
        const u = Math.abs((x / w) * 2 - 1);
        return lerp(h + 20, ground - 30 - amp * 0.95 * u * u - 90 * (fbm1(seed, x / 210, 3) - 0.3), shore(x, w, 110));
      });
      break;
    case 'canyon': {
      const gap = r.range(0.42, 0.58);
      columns(c, (x) => {
        const u = Math.abs(x / w - gap) * w;
        const wall = clamp((u - 90) / 110, 0, 1);
        const s = wall * wall * (3 - 2 * wall);
        return lerp(h + 20, lerp(ground + 20, ground - amp * 0.75 - 110 * (fbm1(seed, x / 260, 4) - 0.4), s), shore(x, w));
      });
      break;
    }
    case 'plateau': {
      const step = r.int(190, 270);
      columns(c, (x) => {
        const k = Math.floor(x / step);
        const f = x / step - k;
        const a = hash2(seed, k, 1), b = hash2(seed, k + 1, 1);
        const s = clamp((f - 0.86) / 0.14, 0, 1);
        return lerp(h + 20, ground - 30 - amp * (0.1 + 0.85 * lerp(a, b, s)) + 7 * fbm1(seed + 3, x / 24, 2), shore(x, w, 90));
      });
      break;
    }
    case 'caves': {
      columns(c, (x) => lerp(h + 20, ground - amp * 0.72 - 130 * (fbm1(seed, x / 340, 4) - 0.35), shore(x, w)));
      // Noise-carved tunnels on a coarse grid.
      const g = 4;
      for (let y = 0; y < h; y += g) for (let x = 0; x < w; x += g) {
        if (!t.m[y * w + x]) continue;
        const n = noise2(seed + 77, x / 130, y / 62) * 0.65 + noise2(seed + 78, x / 58, y / 40) * 0.35;
        if (n > 0.6) t.fillRect(x, y, g, g, 0);
      }
      break;
    }
    case 'islands': {
      const n = Math.max(3, Math.round(w / 560));
      const cell = w / n;
      columns(c, (x) => {
        const k = Math.floor(x / cell);
        const cx = (k + 0.5 + (hash2(seed, k, 3) - 0.5) * 0.18) * cell;
        const u = clamp(Math.abs(x - cx) / (cell * (0.4 + 0.07 * hash2(seed, k, 4))), 0, 1);
        const p = 1 - u * u * u * u;
        return lerp(h + 20, ground - 50 - amp * (0.3 + 0.55 * hash2(seed, k, 5)) - 80 * (fbm1(seed, x / 130, 3) - 0.4), p);
      });
      break;
    }
    case 'floating': {
      const n = Math.round(w / 230);
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n) * (w - 160) + 80 + r.range(-40, 40);
        const lane = i % 3;
        const y = h * (0.36 + lane * 0.19) + r.range(-40, 40);
        const rx = r.range(110, 190), depth = r.range(60, 130);
        for (let px = Math.max(0, Math.floor(x - rx)); px < Math.min(w, x + rx); px++) {
          const u = (px - x) / rx;
          const top = y - 16 * (fbm1(seed + i, px / 60, 3) - 0.5) * 2 + 18 * u * u * u * u;
          const bot = y + depth * (1 - u * u) * (0.55 + 0.6 * fbm1(seed + 40 + i, px / 34, 3));
          for (let py = Math.floor(top); py < bot; py++) t.set(px, py, py - top < 15 ? d.top : py - top > 62 ? d.deep : d.body);
        }
      }
      break;
    }
    case 'towers': {
      let x = 60;
      while (x < w - 120) {
        const bw = r.int(130, 260);
        const top = ground - r.range(0.12, 1) * amp;
        t.fillRect(x, top, Math.min(bw, w - 60 - x), h - top, d.body);
        t.fillRect(x - 6, top, Math.min(bw + 12, w - 54 - x), 18, d.top);
        // Hollow storeys with floors give indoor fighting space.
        for (let y = top + 70; y < ground - 40; y += 86) {
          if (r.chance(0.62)) {
            t.fillRect(x + 16, y, bw - 32, 58, 0);
            const side = r.chance(0.5) ? x - 8 : x + bw - 20;
            t.fillRect(side, y + 6, 30, 52, 0);
          }
        }
        x += bw + r.int(34, 90);
      }
      break;
    }
    case 'platforms': {
      columns(c, (x) => lerp(h + 20, ground - 10 - h * 0.13 * (fbm1(seed, x / 240, 3) * 1.5), shore(x, w, 90)));
      const lanes = 3;
      for (let l = 0; l < lanes; l++) {
        const y = ground - 175 - l * h * 0.17;
        let x = 90 + r.range(0, 160);
        while (x < w - 200) {
          const len = r.range(140, 340);
          const yy = y + r.range(-28, 28);
          t.fillRect(x, yy, Math.min(len, w - 70 - x), 26, d.body);
          t.fillRect(x, yy, Math.min(len, w - 70 - x), 9, d.top);
          t.fillRect(x + 12, yy + 26, 14, 16, d.deep);
          t.fillRect(x + len - 30, yy + 26, 14, 16, d.deep);
          x += len + r.range(100, 240);
        }
      }
      break;
    }
  }
}

function stamp(c: Ctx, s: Stamp, x: number): void {
  const { t, r, d } = c;
  const g = t.floor(x, 60);
  if (g > c.ground - 6 && s !== 'bridge' && s !== 'dock') return;
  switch (s) {
    case 'bridge': {
      // Span the widest nearby gap at matching heights.
      let a = Math.round(x);
      while (a > 40 && t.floor(a, 0) > c.ground - 20) a -= 4;
      let b = Math.round(x);
      while (b < c.w - 40 && t.floor(b, 0) > c.ground - 20) b += 4;
      if (b - a < 40) { a = Math.round(x - 110); b = Math.round(x + 110); }
      if (b - a > 520) return;
      const ya = t.floor(a, 0), yb = t.floor(b, 0);
      if (Math.max(ya, yb) > c.ground) return;
      const n = b - a;
      for (let i = 0; i <= n; i += 2) t.fillRect(a + i, lerp(ya, yb, i / n) + 22 * dsin((PI * i) / n), 3, 10, MAT.WOOD, true);
      break;
    }
    case 'castle': {
      const h = r.int(110, 170), w = r.int(110, 150);
      t.fillRect(x - w / 2, g - h, w, h + 30, MAT.CONCRETE);
      for (let i = 0; i < 5; i++) t.fillRect(x - w / 2 + (i * w) / 4.5, g - h - 16, w / 9, 16, MAT.CONCRETE);
      t.fillRect(x - w / 2 + 16, g - h + 26, w - 32, 44, 0);
      t.fillRect(x - w / 2 - 2, g - h + 34, 20, 36, 0);
      t.fillRect(x - 22, g - 44, w, 44, 0);
      break;
    }
    case 'bunker':
      t.fillEllipse(x, g + 4, 82, 58, MAT.CONCRETE);
      t.fillRect(x - 58, g - 36, 116, 40, 0);
      t.fillRect(x + 40, g - 36, 50, 40, 0);
      t.fillRect(x - 84, g - 30, 30, 14, 0);
      t.fillRect(x - 84, g + 4, 168, 14, MAT.CONCRETE);
      break;
    case 'containers':
      for (let i = 0; i < 3; i++) {
        const bx = x - 70 + (i % 2) * 74 + (i === 2 ? 36 : 0), by = g - 44 - (i === 2 ? 44 : 0);
        t.fillRect(bx, by, 72, 46, MAT.METAL);
        if (i !== 1) t.fillRect(bx + 6, by + 6, 72, 32, 0);
        t.fillRect(bx, by, 72, 5, MAT.METAL);
      }
      break;
    case 'ship': {
      const w = 150;
      for (let i = -w; i <= w; i++) {
        const u = i / w;
        const top = g - 58 - 34 * u * u;
        t.fillRect(x + i, top, 1, Math.max(0, 62 * (1 - u * u * u * u) + 30 * u * u), MAT.WOOD);
      }
      t.fillRect(x - 90, g - 40, 180, 26, 0);
      t.fillRect(x - 6, g - 190, 11, 134, MAT.WOOD);
      t.fillRect(x - 48, g - 150, 96, 8, MAT.WOOD);
      break;
    }
    case 'ziggurat':
      for (let i = 0; i < 5; i++) t.fillRect(x - 110 + i * 22, g - 26 * (i + 1), 220 - i * 44, 30, MAT.ROCK);
      t.fillRect(x - 24, g - 60, 48, 60, 0);
      t.fillRect(x - 120, g - 40, 110, 36, 0);
      break;
    case 'mushroom': {
      const h = r.int(80, 160);
      t.fillRect(x - 10, g - h, 20, h + 10, MAT.WOOD);
      t.fillEllipse(x, g - h, r.int(56, 90), 30, d.top);
      t.fillRect(x - 100, g - h + 6, 200, 30, 0);
      t.fillRect(x - 10, g - h, 20, h + 10, MAT.WOOD);
      break;
    }
    case 'saloon':
      t.fillRect(x - 74, g - 104, 148, 110, MAT.WOOD);
      t.fillRect(x - 62, g - 48, 160, 44, 0);
      t.fillRect(x - 62, g - 96, 124, 38, 0);
      t.fillRect(x - 90, g - 96, 30, 34, 0);
      t.fillRect(x - 100, g - 58, 200, 8, MAT.WOOD);
      t.fillRect(x - 60, g - 126, 120, 24, MAT.WOOD);
      break;
    case 'pipes':
      for (let i = 0; i < 2; i++) {
        t.fillRect(x - 90 + i * 24, g - 70 - i * 36, 180, 16, MAT.METAL);
        t.fillRect(x - 74 + i * 110, g - 70 - i * 36, 14, 80 + i * 36, MAT.METAL);
      }
      break;
    case 'ribs':
      for (let i = 0; i < 5; i++) {
        const rx = 34 + 8 * Math.min(i, 4 - i);
        const cx = x - 100 + i * 50;
        t.fillEllipse(cx, g - 26, rx * 0.6, rx * 1.7, MAT.ROCK);
        t.fillEllipse(cx + 5, g - 22, rx * 0.6 - 7, rx * 1.7 - 8, 0);
      }
      t.fillRect(x - 130, g - 4, 260, 16, d.top);
      break;
    case 'cake':
      t.fillRect(x - 60, g - 46, 120, 50, MAT.WOOD);
      t.fillRect(x - 42, g - 86, 84, 42, MAT.WOOD);
      t.fillRect(x - 64, g - 52, 128, 10, MAT.SNOW);
      t.fillRect(x - 46, g - 94, 92, 10, MAT.SNOW);
      t.fillRect(x - 3, g - 118, 7, 26, MAT.WOOD);
      break;
    case 'pan':
      t.fillEllipse(x, g - 20, 86, 34, MAT.METAL);
      t.fillEllipse(x, g - 30, 76, 32, 0);
      t.fillRect(x - 90, g - 66, 180, 40, 0);
      t.fillLine(x + 80, g - 24, x + 170, g - 54, 12, MAT.METAL);
      break;
    case 'igloo':
      t.fillEllipse(x, g, 62, 60, MAT.SNOW);
      t.fillEllipse(x, g + 2, 46, 46, 0);
      t.fillRect(x + 30, g - 38, 50, 38, 0);
      t.fillRect(x - 64, g, 128, 14, MAT.SNOW);
      break;
    case 'dome':
      t.fillEllipse(x, g, 84, 78, MAT.METAL);
      t.fillEllipse(x, g, 74, 68, 0);
      t.fillRect(x - 90, g - 40, 24, 40, 0);
      t.fillRect(x + 66, g - 40, 24, 40, 0);
      t.fillRect(x - 84, g, 168, 14, MAT.METAL);
      break;
    case 'pillars':
      for (let i = 0; i < 4; i++) {
        const ph = r.int(40, 110), px = x - 84 + i * 56;
        const pg = t.floor(px, 40);
        t.fillRect(px - 9, pg - ph, 18, ph + 6, MAT.ROCK);
        t.fillRect(px - 14, pg - ph - 8, 28, 9, MAT.ROCK);
      }
      break;
    case 'grave':
      for (let i = 0; i < 4; i++) {
        const px = x - 80 + i * 52, pg = t.floor(px, 40);
        t.fillRect(px - 9, pg - 20, 18, 24, MAT.ROCK);
        t.fillEllipse(px, pg - 20, 9, 8, MAT.ROCK);
      }
      break;
    case 'watertower':
      t.fillRect(x - 34, g - 92, 7, 98, MAT.WOOD);
      t.fillRect(x + 27, g - 92, 7, 98, MAT.WOOD);
      t.fillRect(x - 46, g - 98, 92, 9, MAT.WOOD);
      t.fillRect(x - 34, g - 146, 68, 50, MAT.WOOD);
      break;
    case 'dock':
      t.fillRect(x - 130, c.ground - 34, 260, 11, MAT.WOOD, true);
      for (let i = 0; i < 5; i++) t.fillRect(x - 120 + i * 58, c.ground - 34, 9, 120, MAT.WOOD, true);
      break;
    case 'boulder':
      t.fillEllipse(x, g - 14, r.int(24, 46), r.int(22, 38), MAT.ROCK);
      break;
    case 'truss':
      for (let i = 0; i < 6; i++) t.fillLine(x - 120 + i * 40, g - 70 + (i % 2) * 34, x - 80 + i * 40, g - 70 + ((i + 1) % 2) * 34, 5, MAT.METAL);
      t.fillRect(x - 122, g - 76, 246, 8, MAT.METAL);
      t.fillRect(x - 122, g - 38, 246, 7, MAT.METAL);
      t.fillRect(x - 100, g - 34, 9, 40, MAT.METAL);
      t.fillRect(x + 92, g - 34, 9, 40, MAT.METAL);
      break;
  }
}

/** All standable points: flat enough, dry, with head room. */
export function standable(t: Terrain, waterY: number, step = 14): Point[] {
  const out: Point[] = [];
  for (let x = 40; x < t.w - 40; x += step) {
    let y = 50;
    while (y < waterY - 24) {
      if (t.m[y * t.w + x]) {
        while (y < t.h && t.m[y * t.w + x]) y++;
        continue;
      }
      const f = t.floor(x, y);
      if (f >= waterY - 24 || f >= t.h) break;
      if (f - y >= 44 && Math.abs(t.floor(x - 8, f - 22) - f) < 12 && Math.abs(t.floor(x + 8, f - 22) - f) < 12) {
        let clear = true;
        for (let j = 4; j < 40 && clear; j += 4) clear = !t.solid(x - 9, f - 10 - j) && !t.solid(x + 9, f - 10 - j);
        if (clear) out.push({ x, y: f });
      }
      y = f;
    }
  }
  return out;
}

/** Choose n well separated spawn points, spread evenly along the map. */
export function pickSpawns(t: Terrain, waterY: number, n: number, r: Rng, avoid: Point[] = []): Point[] {
  const all = standable(t, waterY);
  const out: Point[] = [];
  const far = (p: Point, min: number) =>
    out.every((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) * 0.8 > min) && avoid.every((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 60);
  for (let min = Math.max(50, (t.w / (n + 1)) * 0.8); out.length < n && min > 8; min *= 0.75) {
    for (let k = 0; k < 240 && out.length < n && all.length; k++) {
      const band = (out.length + r.next()) / n; // stratified by x so both sides fill
      const p = r.chance(0.7) ? all[Math.floor(clamp(band, 0, 0.999) * all.length)] : r.pick(all);
      if (far(p, min)) out.push(p);
    }
  }
  while (out.length < n) {
    // Degenerate terrain: build a small ledge so nobody spawns in the water.
    const x = Math.round(((out.length + 1) / (n + 1)) * t.w);
    t.fillRect(x - 20, waterY - 90, 40, 12, MAT.WOOD);
    out.push({ x, y: waterY - 90 });
  }
  return out;
}

export function generateMap(id: string, layout: number, size: SizeId, seed: number, opts: { waterLevel?: number; hazards?: boolean } = {}): GeneratedMap {
  const d = mapDef(id);
  const [w, h] = SIZES[size] ?? SIZES.medium;
  const r = new Rng(seed ^ 0x5bd1e995);
  const t = new Terrain(w, h);
  const ground = h - 90;
  const c: Ctx = { t, r, d, seed: seed >>> 0, w, h, ground };
  const ly = d.layouts[((layout % d.layouts.length) + d.layouts.length) % d.layouts.length];
  buildStyle(c, ly.style);
  const count = Math.max(2, Math.round(w / 620));
  for (let i = 0; i < count; i++) stamp(c, d.stamps[(i + r.int(0, 2)) % d.stamps.length], Math.round(((i + 0.5 + r.range(-0.2, 0.2)) / count) * w));
  if (d.liquid !== 'void' && ly.style !== 'floating') {
    for (let x = 0; x < w; x++) for (let y = h - 12; y < h; y++) t.m[y * w + x] = MAT.BEDROCK;
  }
  const waterY = h - 62 - Math.round(((opts.waterLevel ?? 0) / 100) * 220);

  const objects: MapObject[] = [];
  if (opts.hazards !== false) {
    const free = standable(t, waterY, 22);
    const spots = (n: number) => { const o: Point[] = []; for (let i = 0; i < n * 8 && o.length < n && free.length; i++) { const p = r.pick(free); if (o.every((q) => Math.abs(q.x - p.x) > 150)) o.push(p); } return o; };
    if (d.springs) for (const p of spots(Math.round(w / 1000))) objects.push({ k: 'spring', x: p.x, y: p.y });
    if (d.gates) { const [a, b] = spots(2); if (a && b) { objects.push({ k: 'gate', x: a.x, y: a.y, a: b.x, b: b.y }, { k: 'gate', x: b.x, y: b.y, a: a.x, b: a.y }); } }
    if (d.lifts) for (let i = 0; i < Math.round(w / 1100); i++) {
      const x = Math.round(((i + 0.5) / Math.round(w / 1100)) * w + r.range(-80, 80));
      const f = Math.min(t.floor(x, 60), waterY);
      if (f > 320) objects.push({ k: 'lift', x, y: f - 130, a: r.int(50, 90), b: r.int(260, 420) });
    }
  }
  t.dirty.clear();
  return { terrain: t, waterY, objects, seed };
}
