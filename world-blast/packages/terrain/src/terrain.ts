import { hash2 } from '@wb/shared';

/** Terrain materials. 0 is always air. */
export const MAT = { AIR: 0, DIRT: 1, SAND: 2, ROCK: 3, SNOW: 4, ICE: 5, WOOD: 6, METAL: 7, CONCRETE: 8, BEDROCK: 9 } as const;
export type Mat = (typeof MAT)[keyof typeof MAT];
export const MATERIALS: { name: string; blast: number; friction: number; bounce: number }[] = [
  { name: 'Air', blast: 1, friction: 1, bounce: 0 },
  { name: 'Dirt', blast: 1, friction: 0.72, bounce: 0.45 },
  { name: 'Sand', blast: 1.12, friction: 0.55, bounce: 0.25 },
  { name: 'Rock', blast: 0.84, friction: 0.78, bounce: 0.6 },
  { name: 'Snow', blast: 1.15, friction: 0.7, bounce: 0.3 },
  { name: 'Ice', blast: 1.0, friction: 0.985, bounce: 0.55 },
  { name: 'Wood', blast: 1.05, friction: 0.74, bounce: 0.5 },
  { name: 'Metal', blast: 0.66, friction: 0.82, bounce: 0.68 },
  { name: 'Concrete', blast: 0.74, friction: 0.76, bounce: 0.6 },
  { name: 'Bedrock', blast: 0, friction: 0.78, bounce: 0.6 },
];
export const CHUNK = 128;

export class Terrain {
  readonly w: number;
  readonly h: number;
  readonly m: Uint8Array;
  /** Chunk indices modified since the renderer last drained them. */
  readonly dirty = new Set<number>();
  readonly cols: number;

  constructor(w: number, h: number, m?: Uint8Array) {
    this.w = w;
    this.h = h;
    this.m = m ?? new Uint8Array(w * h);
    this.cols = Math.ceil(w / CHUNK);
  }
  clone(): Terrain {
    return new Terrain(this.w, this.h, this.m.slice());
  }
  /** Material at a point. Out of bounds is air. */
  at(x: number, y: number): number {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    return ix < 0 || iy < 0 || ix >= this.w || iy >= this.h ? 0 : this.m[iy * this.w + ix];
  }
  solid(x: number, y: number): boolean {
    return this.at(x, y) !== 0;
  }
  set(x: number, y: number, v: number): void {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.m[y * this.w + x] = v;
  }
  touch(x0: number, y0: number, x1: number, y1: number): void {
    // One pixel of padding so that edge shading in neighbouring chunks refreshes too.
    const cx0 = Math.max(0, Math.floor((x0 - 6) / CHUNK));
    const cx1 = Math.min(this.cols - 1, Math.floor((x1 + 6) / CHUNK));
    const cy0 = Math.max(0, Math.floor((y0 - 6) / CHUNK));
    const cy1 = Math.min(Math.ceil(this.h / CHUNK) - 1, Math.floor((y1 + 14) / CHUNK));
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) this.dirty.add(cy * this.cols + cx);
  }
  fillRect(x: number, y: number, w: number, h: number, v: number, onlyAir = false): void {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const x0 = Math.max(0, x), x1 = Math.min(this.w, x + w);
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) {
      for (let i = x0; i < x1; i++) {
        const k = j * this.w + i;
        if (!onlyAir || this.m[k] === 0) this.m[k] = v;
      }
    }
    this.touch(x, y, x + w, y + h);
  }
  fillEllipse(cx: number, cy: number, rx: number, ry: number, v: number, onlyAir = false): void {
    for (let j = Math.floor(cy - ry); j <= cy + ry; j++) {
      const t = (j - cy) / ry;
      const s = 1 - t * t;
      if (s < 0 || j < 0 || j >= this.h) continue;
      const hw = rx * Math.sqrt(s);
      for (let i = Math.max(0, Math.ceil(cx - hw)); i <= Math.min(this.w - 1, cx + hw); i++) {
        const k = j * this.w + i;
        if (!onlyAir || this.m[k] === 0) this.m[k] = v;
      }
    }
    this.touch(cx - rx, cy - ry, cx + rx, cy + ry);
  }
  /** Thick line, used for bridges and girders. */
  fillLine(x0: number, y0: number, x1: number, y1: number, th: number, v: number, onlyAir = true): void {
    const dx = x1 - x0, dy = y1 - y0;
    const n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 2));
    for (let i = 0; i <= n; i++) this.fillEllipse(x0 + (dx * i) / n, y0 + (dy * i) / n, th / 2 + 0.5, th / 2 + 0.5, v, onlyAir);
  }

  /**
   * Blast a crater. Materials resist by scaling the effective radius and the rim is slightly irregular.
   * Returns the number of pixels removed.
   */
  carve(cx: number, cy: number, r: number, rough = 0.08, seed = 0): number {
    if (r <= 0) return 0;
    let removed = 0;
    const R = Math.ceil(r * 1.25);
    const x0 = Math.floor(cx), y0 = Math.floor(cy);
    for (let j = Math.max(0, y0 - R); j <= Math.min(this.h - 1, y0 + R); j++) {
      const dy = j - cy;
      for (let i = Math.max(0, x0 - R); i <= Math.min(this.w - 1, x0 + R); i++) {
        const k = j * this.w + i;
        const mat = this.m[k];
        if (mat === 0 || mat === MAT.BEDROCK) continue;
        const dx = i - cx;
        const d = Math.sqrt(dx * dx + dy * dy);
        const eff = r * MATERIALS[mat].blast * (1 + rough * (hash2(seed, i >> 3, j >> 3) - 0.5) * 2);
        if (d <= eff) {
          this.m[k] = 0;
          removed++;
        }
      }
    }
    if (removed) {
      this.touch(cx - R, cy - R, cx + R, cy + R);
      removed += this.collapse(cx, cy, r + 6);
    }
    return removed;
  }
  /** Convert exposed surface pixels in a disc to another material. */
  coat(cx: number, cy: number, r: number, v: number, depth = 7): void {
    for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(this.w - 1, cx + r); i++) {
      for (let j = Math.max(1, Math.floor(cy - r)); j <= Math.min(this.h - 1, cy + r); j++) {
        if (this.m[j * this.w + i] !== 0 && this.m[(j - 1) * this.w + i] === 0) {
          for (let d = 0; d < depth && j + d < this.h; d++) {
            const k = (j + d) * this.w + i;
            if (this.m[k] === 0 || this.m[k] === MAT.BEDROCK) break;
            this.m[k] = v;
          }
        }
      }
    }
    this.touch(cx - r, cy - r, cx + r, cy + r + depth);
  }
  /**
   * Remove small disconnected fragments left around a crater so nothing floats absurdly.
   * Bounded flood fill: anything larger than the limit is considered stable.
   */
  private collapse(cx: number, cy: number, r: number, limit = 900): number {
    let removed = 0;
    const seen = new Set<number>();
    const steps = Math.max(12, Math.ceil(r));
    for (let s = 0; s < steps; s++) {
      // Walk the rim as a diamond so no trigonometry is needed.
      const t = (s / steps) * 4;
      const q = Math.floor(t);
      const f = t - q;
      const ux = q === 0 ? 1 - f : q === 1 ? -f : q === 2 ? f - 1 : f;
      const uy = q === 0 ? f : q === 1 ? 1 - f : q === 2 ? -f : f - 1;
      const l = Math.sqrt(ux * ux + uy * uy);
      const sx = Math.floor(cx + (ux / l) * r), sy = Math.floor(cy + (uy / l) * r);
      if (sx < 0 || sy < 0 || sx >= this.w || sy >= this.h) continue;
      const k0 = sy * this.w + sx;
      if (this.m[k0] === 0 || seen.has(k0)) continue;
      const stack = [k0];
      const comp: number[] = [];
      const local = new Set([k0]);
      while (stack.length && comp.length <= limit) {
        const k = stack.pop()!;
        comp.push(k);
        const x = k % this.w;
        if (this.m[k] === MAT.BEDROCK) { comp.length = limit + 1; break; }
        for (const n of [x > 0 ? k - 1 : -1, x < this.w - 1 ? k + 1 : -1, k - this.w, k + this.w]) {
          if (n >= 0 && n < this.m.length && this.m[n] !== 0 && !local.has(n)) {
            local.add(n);
            stack.push(n);
          }
        }
      }
      for (const k of comp) seen.add(k);
      if (comp.length <= limit) {
        for (const k of comp) this.m[k] = 0;
        removed += comp.length;
        this.touch(cx - r - 30, cy - r - 30, cx + r + 30, cy + r + 30);
      }
    }
    return removed;
  }

  /** Outward surface normal estimated by sampling occupancy in a disc. */
  normal(x: number, y: number, r = 5): { x: number; y: number } {
    let nx = 0, ny = 0;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (i * i + j * j <= r * r && this.solid(x + i, y + j)) { nx -= i; ny -= j; }
    }
    const l = Math.sqrt(nx * nx + ny * ny);
    return l < 1e-6 ? { x: 0, y: -1 } : { x: nx / l, y: ny / l };
  }
  /** First solid y at or below `y` in column x (or h if none). */
  floor(x: number, y: number): number {
    const ix = Math.floor(x);
    if (ix < 0 || ix >= this.w) return this.h;
    for (let j = Math.max(0, Math.floor(y)); j < this.h; j++) if (this.m[j * this.w + ix]) return j;
    return this.h;
  }
  hash(): number {
    let h = 2166136261;
    const words = new Uint32Array(this.m.buffer, this.m.byteOffset, this.m.length >> 2);
    for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words[i], 16777619);
    return h >>> 0;
  }

  /** Run-length snapshot, base64 encoded: [material, varint length] pairs. */
  snapshot(): string {
    return encodeRle(this.m);
  }
  static restore(w: number, h: number, s: string): Terrain {
    return new Terrain(w, h, decodeRle(s, w * h));
  }
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function encodeRle(m: Uint8Array): string {
  const out: number[] = [];
  let i = 0;
  while (i < m.length) {
    const v = m[i];
    let n = 1;
    while (i + n < m.length && m[i + n] === v) n++;
    i += n;
    // First byte: material in low nibble, up to 3 bits of length, continuation flag.
    let rest = n >> 3;
    out.push(v | ((n & 7) << 4) | (rest ? 128 : 0));
    while (rest) {
      const b = rest & 127;
      rest >>= 7;
      out.push(b | (rest ? 128 : 0));
    }
  }
  const parts: string[] = [];
  let s = '';
  for (let k = 0; k < out.length; k += 3) {
    const a = out[k], b = out[k + 1], c = out[k + 2];
    s += B64[a >> 2] + B64[((a & 3) << 4) | ((b ?? 0) >> 4)] + (b === undefined ? '=' : B64[((b & 15) << 2) | ((c ?? 0) >> 6)]) + (c === undefined ? '=' : B64[c & 63]);
    if (s.length > 8192) { parts.push(s); s = ''; }
  }
  parts.push(s);
  return parts.join('');
}
const REV = new Int16Array(128).fill(-1);
for (let i = 0; i < 64; i++) REV[B64.charCodeAt(i)] = i;
export function decodeRle(s: string, size: number): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i + 3 < s.length; i += 4) {
    const a = REV[s.charCodeAt(i)] ?? -1, b = REV[s.charCodeAt(i + 1)] ?? -1, c = REV[s.charCodeAt(i + 2)] ?? -1, d = REV[s.charCodeAt(i + 3)] ?? -1;
    if (a < 0 || b < 0) throw new Error('bad terrain data');
    bytes.push((a << 2) | (b >> 4));
    if (c >= 0) bytes.push(((b & 15) << 4) | (c >> 2));
    if (c >= 0 && d >= 0) bytes.push(((c & 3) << 6) | d);
  }
  const m = new Uint8Array(size);
  let p = 0;
  for (let i = 0; i < bytes.length; ) {
    const f = bytes[i++];
    const v = f & 15;
    if (v > 9) throw new Error('bad material');
    let n = (f >> 4) & 7;
    let sh = 3;
    let more = f & 128;
    while (more) {
      const b = bytes[i++];
      if (b === undefined || sh > 24) throw new Error('bad run');
      n |= (b & 127) << sh;
      sh += 7;
      more = b & 128;
    }
    if (p + n > size) throw new Error('terrain overflow');
    m.fill(v, p, p + n);
    p += n;
  }
  if (p !== size) throw new Error('terrain underflow');
  return m;
}
