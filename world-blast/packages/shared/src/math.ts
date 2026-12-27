/**
 * Deterministic math helpers.
 *
 * ECMAScript guarantees exact IEEE-754 results for + - * / and Math.sqrt, but
 * NOT for Math.sin / cos / atan2 / pow, which may differ between browsers.
 * Everything in the simulation must use these implementations instead.
 */
export const PI = 3.141592653589793;
export const TAU = 6.283185307179586;
export const HALF_PI = 1.5707963267948966;

export function dsin(x: number): number {
  x = x - TAU * Math.floor((x + PI) / TAU); // reduce to [-PI, PI)
  if (x > HALF_PI) x = PI - x;
  else if (x < -HALF_PI) x = -PI - x;
  const x2 = x * x;
  return (
    x *
    (1 + x2 * (-1 / 6 + x2 * (1 / 120 + x2 * (-1 / 5040 + x2 * (1 / 362880 + x2 * (-1 / 39916800 + x2 / 6227020800))))))
  );
}
export const dcos = (x: number): number => dsin(x + HALF_PI);

function atanUnit(x: number): number {
  // Argument reduction to |x| <= 0.2679 (tan 15deg), then a Taylor series.
  const s3 = 1.7320508075688772;
  let add = 0;
  if (x > 0.2679491924311227) {
    x = (x * s3 - 1) / (s3 + x);
    add = PI / 6;
  }
  const x2 = x * x;
  return (
    add +
    x * (1 + x2 * (-1 / 3 + x2 * (1 / 5 + x2 * (-1 / 7 + x2 * (1 / 9 + x2 * (-1 / 11 + x2 * (1 / 13 - x2 / 15)))))))
  );
}
export function datan2(y: number, x: number): number {
  if (x === 0 && y === 0) return 0;
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  let a = ay <= ax ? atanUnit(ay / ax) : HALF_PI - atanUnit(ax / ay);
  if (x < 0) a = PI - a;
  return y < 0 ? -a : a;
}
export const hypot = (x: number, y: number): number => Math.sqrt(x * x + y * y);
export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const wrapAngle = (a: number): number => a - TAU * Math.floor((a + PI) / TAU);

/** Seeded PRNG (sfc32-style via splitmix). State is one uint32 so it snapshots trivially. */
export class Rng {
  s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  u32(): number {
    this.s = (this.s + 0x9e3779b9) >>> 0;
    let z = this.s;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    return (z ^ (z >>> 15)) >>> 0;
  }
  /** [0, 1) */
  next(): number {
    return this.u32() / 4294967296;
  }
  range(lo: number, hi: number): number {
    return lo + (hi - lo) * this.next();
  }
  /** Inclusive integer range. */
  int(lo: number, hi: number): number {
    return lo + Math.floor(this.next() * (hi - lo + 1));
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.next() * a.length)];
  }
  shuffle<T>(a: T[]): T[] {
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Incremental FNV-style hasher over quantised numbers, used for desync detection. */
export class StateHash {
  h = 2166136261;
  add(n: number): void {
    const v = Math.round(n * 1000) | 0;
    this.h = Math.imul(this.h ^ v, 16777619);
    this.h ^= this.h >>> 13;
  }
  get value(): number {
    return this.h >>> 0;
  }
}

/** Smooth 1D value noise. */
export function noise1(seed: number, x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash2(seed, i, 0), hash2(seed, i + 1, 0), u);
}
export function hash2(seed: number, x: number, y: number): number {
  let h = Math.imul(seed ^ Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263), 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise2(seed: number, x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  return lerp(
    lerp(hash2(seed, ix, iy), hash2(seed, ix + 1, iy), u),
    lerp(hash2(seed, ix, iy + 1), hash2(seed, ix + 1, iy + 1), u),
    v,
  );
}
export function fbm1(seed: number, x: number, oct = 4): number {
  let a = 0.5;
  let s = 0;
  let n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise1(seed + i * 101, x);
    n += a;
    x *= 2;
    a *= 0.5;
  }
  return s / n;
}
