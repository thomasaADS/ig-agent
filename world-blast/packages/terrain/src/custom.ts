import { cleanName } from '@wb/shared';
import type { GeneratedMap, MapObject, Point } from './generate';
import { MAP } from './maps';
import { CHUNK, decodeRle, encodeRle, Terrain } from './terrain';

/** Editor / community map document. The mask is stored at CELL-pixel resolution. */
export interface CustomMap {
  v: 1;
  name: string;
  theme: string;
  w: number;
  h: number;
  water: number;
  weather: string;
  mask: string;
  objects: MapObject[];
  spawns: Point[];
}
export const CELL = 4;
export const LIMITS = { minW: 800, maxW: 4000, minH: 600, maxH: 1200, objects: 80, minSpawns: 8, maxSpawns: 64, maskChars: 400_000 };
const KINDS = ['barrel', 'mine', 'spring', 'gate', 'lift', 'target', 'crate'];

/** Validate untrusted JSON. Returns a clean document or a list of human-readable problems. */
export function validateCustomMap(raw: unknown): { ok: true; map: CustomMap } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const r = raw as Partial<CustomMap> | null;
  if (!r || typeof r !== 'object') return { ok: false, errors: ['The file is not a World Blast map.'] };
  const w = Number(r.w), h = Number(r.h);
  if (r.v !== 1) errors.push('Unsupported map version.');
  if (!Number.isInteger(w) || w % CELL || w < LIMITS.minW || w > LIMITS.maxW) errors.push(`Width must be ${LIMITS.minW}-${LIMITS.maxW} in steps of ${CELL}.`);
  if (!Number.isInteger(h) || h % CELL || h < LIMITS.minH || h > LIMITS.maxH) errors.push(`Height must be ${LIMITS.minH}-${LIMITS.maxH} in steps of ${CELL}.`);
  if (typeof r.theme !== 'string' || !(r.theme in MAP)) errors.push('Unknown background theme.');
  if (typeof r.mask !== 'string' || r.mask.length > LIMITS.maskChars) errors.push('Terrain data is missing or too large.');
  const water = Number(r.water);
  if (!Number.isFinite(water) || water < h * 0.4 || water > h - 20) errors.push('The water level is out of range.');
  const inside = (p: { x: unknown; y: unknown }) => Number.isFinite(p?.x) && Number.isFinite(p?.y) && (p.x as number) >= 0 && (p.x as number) <= w && (p.y as number) >= 0 && (p.y as number) <= h;
  const objects = Array.isArray(r.objects) ? r.objects : [];
  const spawns = Array.isArray(r.spawns) ? r.spawns : [];
  if (objects.length > LIMITS.objects) errors.push(`Too many objects (max ${LIMITS.objects}).`);
  if (objects.some((o) => !o || !KINDS.includes(o.k) || !inside(o))) errors.push('An object is invalid or outside the map.');
  if (spawns.length < LIMITS.minSpawns) errors.push(`Add at least ${LIMITS.minSpawns} spawn points (found ${spawns.length}).`);
  if (spawns.length > LIMITS.maxSpawns) errors.push(`Too many spawn points (max ${LIMITS.maxSpawns}).`);
  if (spawns.some((s) => !s || !inside(s))) errors.push('A spawn point is outside the map.');
  if (errors.length) return { ok: false, errors };
  let cells: Uint8Array;
  try {
    cells = decodeRle(r.mask!, (w / CELL) * (h / CELL));
  } catch {
    return { ok: false, errors: ['Terrain data is corrupted.'] };
  }
  const at = (x: number, y: number) => cells[Math.min(h / CELL - 1, Math.floor(y / CELL)) * (w / CELL) + Math.min(w / CELL - 1, Math.floor(x / CELL))];
  spawns.forEach((s, i) => {
    if (at(s.x, s.y - 10)) errors.push(`Spawn ${i + 1} is buried in terrain.`);
    let y = s.y;
    while (y < h && !at(s.x, y)) y += CELL;
    if (y >= water || y >= h) errors.push(`Spawn ${i + 1} is above water with nothing to stand on.`);
  });
  if (errors.length) return { ok: false, errors: errors.slice(0, 8) };
  return {
    ok: true,
    map: {
      v: 1, name: cleanName(r.name, 40, 'Untitled map'), theme: r.theme!, w, h, water: Math.round(water), weather: typeof r.weather === 'string' ? r.weather.slice(0, 20) : 'auto', mask: r.mask!,
      objects: objects.map((o) => ({ k: o.k, x: Math.round(o.x), y: Math.round(o.y), ...(Number.isFinite(o.a) ? { a: Math.round(o.a!) } : {}), ...(Number.isFinite(o.b) ? { b: Math.round(o.b!) } : {}) })),
      spawns: spawns.map((s) => ({ x: Math.round(s.x), y: Math.round(s.y) })),
    },
  };
}
export function cellsToMask(cells: Uint8Array): string {
  return encodeRle(cells);
}
/** Expand an editor document to full resolution, softening the blocky cell edges. */
export function buildCustomMap(c: CustomMap): GeneratedMap {
  const cw = c.w / CELL, ch = c.h / CELL;
  const cells = decodeRle(c.mask, cw * ch);
  const t = new Terrain(c.w, c.h);
  const get = (x: number, y: number) => (x < 0 || y < 0 || x >= cw || y >= ch ? 0 : cells[y * cw + x]);
  for (let y = 0; y < c.h; y++) {
    const cy = Math.floor(y / CELL), sy = y % CELL < CELL / 2 ? -1 : 1;
    const ey = y % CELL === 0 || y % CELL === CELL - 1;
    for (let x = 0; x < c.w; x++) {
      const cx = Math.floor(x / CELL), sx = x % CELL < CELL / 2 ? -1 : 1;
      let v = get(cx, cy);
      const ex = x % CELL === 0 || x % CELL === CELL - 1;
      if (v && (ex || ey) && !get(cx + sx, cy) && !get(cx, cy + sy)) v = ex && ey ? 0 : v;
      t.m[y * c.w + x] = v;
    }
  }
  t.dirty.clear();
  return { terrain: t, waterY: c.water, objects: c.objects, seed: 1 };
}
export { CHUNK };
