import type { Terrain } from '@wb/terrain';

/** Fixed simulation rate. All velocities are in pixels per tick. */
export const TICK_RATE = 60;
export const GRAVITY = 0.19;
export const MAX_SPEED = 26;

export interface Body { x: number; y: number; vx: number; vy: number }
export interface Hit { x: number; y: number; nx: number; ny: number; px: number; py: number }

export interface Force { gravity: number; wind: number; drag?: number }
export function integrate(b: Body, f: Force): void {
  b.vy += f.gravity;
  b.vx += f.wind;
  if (f.drag) { b.vx *= 1 - f.drag; b.vy *= 1 - f.drag; }
  const s = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (s > MAX_SPEED) { b.vx *= MAX_SPEED / s; b.vy *= MAX_SPEED / s; }
}

/**
 * Swept circle-vs-terrain test in sub-steps of at most 2px, so fast projectiles never tunnel.
 * Samples the leading edge plus two flanks. Returns the first contact, with the last free position (px, py).
 */
export function sweep(t: Terrain, x: number, y: number, dx: number, dy: number, r: number): Hit | null {
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return null;
  const n = Math.max(1, Math.ceil(len / 2));
  const ux = dx / len, uy = dy / len;
  let px = x, py = y;
  for (let i = 1; i <= n; i++) {
    const cx = x + (dx * i) / n, cy = y + (dy * i) / n;
    if (
      t.solid(cx + ux * r, cy + uy * r) ||
      (r > 1 && (t.solid(cx - uy * r * 0.8 + ux * r * 0.5, cy + ux * r * 0.8 + uy * r * 0.5) || t.solid(cx + uy * r * 0.8 + ux * r * 0.5, cy - ux * r * 0.8 + uy * r * 0.5)))
    ) {
      const m = t.normal(cx + ux * r, cy + uy * r, 5);
      // If sampling inside a thin wall gives a normal pointing along travel, face it back.
      if (m.x * ux + m.y * uy > 0.2) { m.x = -ux; m.y = -uy; }
      return { x: cx + ux * r, y: cy + uy * r, nx: m.x, ny: m.y, px, py };
    }
    px = cx; py = cy;
  }
  return null;
}
/** Reflect velocity about a normal with restitution and tangential friction. */
export function bounce(b: Body, nx: number, ny: number, restitution: number, friction: number): void {
  const vn = b.vx * nx + b.vy * ny;
  if (vn >= 0) return;
  const tx = b.vx - vn * nx, ty = b.vy - vn * ny;
  b.vx = tx * friction - vn * nx * restitution;
  b.vy = ty * friction - vn * ny * restitution;
}
/** March a ray; returns the first solid point or the end point. */
export function raycast(t: Terrain, x: number, y: number, ux: number, uy: number, max: number, step = 2): { x: number; y: number; d: number; hit: boolean } {
  for (let d = 0; d <= max; d += step) if (t.solid(x + ux * d, y + uy * d)) return { x: x + ux * d, y: y + uy * d, d, hit: true };
  return { x: x + ux * max, y: y + uy * max, d: max, hit: false };
}
/** Closest distance from point to segment and the parameter along it. */
export function segDist(px: number, py: number, x0: number, y0: number, x1: number, y1: number): { d: number; t: number } {
  const dx = x1 - x0, dy = y1 - y0;
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - x0) * dx + (py - y0) * dy) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - x0 - dx * t, ey = py - y0 - dy * t;
  return { d: Math.sqrt(ex * ex + ey * ey), t };
}
