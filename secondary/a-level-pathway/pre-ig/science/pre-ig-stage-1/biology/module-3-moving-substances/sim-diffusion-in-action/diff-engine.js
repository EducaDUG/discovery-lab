/* Diffusion models. Every particle takes random steps in a uniformly random direction.
   No concentration, target or push enters the movement rule: net movement EMERGES from random motion. */
export function rng(seed) { let s = seed >>> 0; return () => (s = (1664525 * s + 1013904223) >>> 0) / 4294967296; }
const gauss = r => { let u = 0; for (let i = 0; i < 4; i++) u += r(); return (u - 2) * 1.73; };

/* ---------- 2D chamber (Station 1 + Observation): width 2, height 1, centre partition at x=1 ---------- */
export class Chamber {
  constructor(left, right, seed = 1) {
    this.r = rng(seed); this.p = []; this.open = false; this.lr = 0; this.rl = 0; this.t = 0;
    for (let i = 0; i < left + right; i++) this.p.push({ x: (i < left ? 0 : 1) + this.r() * 0.98 + 0.01, y: this.r(), tr: [] });
    this.n = left + right;
  }
  step(temp = 25, mult = 1) {
    const s = 0.065 * (0.55 + temp / 55) * mult; this.t++;
    for (const q of this.p) {
      const a = this.r() * 6.2832, d = s * (0.45 + 0.9 * this.r());
      let nx = q.x + Math.cos(a) * d, ny = q.y + Math.sin(a) * d;
      if (ny < 0) ny = -ny; if (ny > 1) ny = 2 - ny; if (nx < 0) nx = -nx; if (nx > 2) nx = 4 - nx;
      if (!this.open && (q.x < 1) !== (nx < 1)) nx = q.x;
      else if ((q.x < 1) && nx >= 1) this.lr++; else if ((q.x >= 1) && nx < 1) this.rl++;
      q.x = nx; q.y = ny;
    }
  }
  left() { return this.p.filter(q => q.x < 1).length; }
}

/* ---------- 3D cell bath (Station 2): ellipsoid cell of constant volume, bath cube ---------- */
export const SUBSTANCES = {
  oxygen:  { perm: 0.2, inside: 3,   dir: "in" },
  carbon:  { perm: 0.2, inside: 150, dir: "out" },
  glucose: { perm: 0.07, inside: 3,   dir: "in" },
  protein: { perm: 0,     inside: 3,   dir: "none" },
};
export const BOX = 1.15;
export function cellAxes(shape) { const a = 0.62 * (1 + 0.6 * shape), c = 0.238 / (a * a); return [a, a, c]; }
export function area(ax) { const [a, b, c] = ax, p = 1.6075; return 4 * Math.PI * Math.pow((Math.pow(a * b, p) + Math.pow(a * c, p) + Math.pow(b * c, p)) / 3, 1 / p); }
export function volume(ax) { return 4 / 3 * Math.PI * ax[0] * ax[1] * ax[2]; }

export class Bath {
  constructor() { this.n = 0; this.pos = new Float32Array(3 * 520); this.reset({ substance: "oxygen", outside: 120, shape: 0, temp: 25 }); }
  reset(cfg, seed = (Math.random() * 1e9) | 0) {
    this.cfg = { ...cfg }; this.r = rng(seed); this.ax = cellAxes(cfg.shape); this.sub = SUBSTANCES[cfg.substance];
    this.entered = 0; this.left = 0; this.ticks = 0;
    const nin = this.sub.inside, nout = cfg.outside; this.n = nin + nout;
    for (let i = 0; i < this.n; i++) {
      let p; do { p = [(this.r() * 2 - 1) * BOX, (this.r() * 2 - 1) * BOX, (this.r() * 2 - 1) * BOX]; } while (this.inside(p) !== (i < nin));
      this.pos.set(p, i * 3);
    }
  }
  inside(p) { const a = this.ax; return (p[0] / a[0]) ** 2 + (p[1] / a[1]) ** 2 + (p[2] / a[2]) ** 2 < 1; }
  countIn() { let c = 0; for (let i = 0; i < this.n; i++) if (this.inside([this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]])) c++; return c; }
  step(counting = false) {
    const s = 0.034 * (0.55 + this.cfg.temp / 55), r = this.r, perm = this.sub.perm; this.ticks++;
    for (let i = 0; i < this.n; i++) {
      const o = i * 3, p = [this.pos[o], this.pos[o + 1], this.pos[o + 2]];
      const g = [gauss(r), gauss(r), gauss(r)], m = Math.hypot(g[0], g[1], g[2]) || 1, d = s * (0.5 + 0.8 * r()) / m;
      const q = [p[0] + g[0] * d, p[1] + g[1] * d, p[2] + g[2] * d];
      for (let k = 0; k < 3; k++) { if (q[k] > BOX) q[k] = 2 * BOX - q[k]; if (q[k] < -BOX) q[k] = -2 * BOX - q[k]; }
      const a = this.inside(p), b = this.inside(q);
      if (a !== b) { if (r() < perm) { if (counting) { if (b) this.entered++; else this.left++; } } else { q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; } }
      this.pos[o] = q[0]; this.pos[o + 1] = q[1]; this.pos[o + 2] = q[2];
    }
  }
}

/* ---------- Race (Station 4): same dye in gas / liquid / solid ---------- */
export const MEDIA = { gas: 0.060, liquid: 0.020, solid: 0.0 };
export class Lane {
  constructor(kind, seed) { this.kind = kind; this.r = rng(seed); this.p = []; for (let i = 0; i < 70; i++) this.p.push({ x: this.r() * 0.12, y: this.r() }); this.t = 0; }
  step(temp) {
    this.t++; const s = MEDIA[this.kind] * (0.55 + temp / 55);
    if (!s) return;
    for (const q of this.p) { const a = this.r() * 6.2832, d = s * (0.45 + 0.9 * this.r()); let nx = q.x + Math.cos(a) * d, ny = q.y + Math.sin(a) * d; if (ny < 0) ny = -ny; if (ny > 1) ny = 2 - ny; if (nx < 0) nx = -nx; if (nx > 1) nx = 2 - nx; q.x = nx; q.y = ny; }
  }
  past() { return Math.round(100 * this.p.filter(q => q.x > 0.5).length / this.p.length); }
}

/* Solid lane: a crystal lattice with vacancies. Atoms only move by swapping into an empty site. */
export class SolidLane {
  constructor(seed) { this.r = rng(seed); this.kind = "solid"; this.cols = 16; this.rows = 5; this.t = 0; this.g = [];
    for (let c = 0; c < this.cols; c++) for (let w = 0; w < this.rows; w++) this.g.push({ c, w, dye: c < 2, hole: false });
    for (let k = 0; k < 2; k++) { const a = this.g[(3 + k * 5) * this.rows + 1 + k]; a.hole = true; a.dye = false; } }
  at(c, w) { return c < 0 || w < 0 || c >= this.cols || w >= this.rows ? null : this.g[c * this.rows + w]; }
  step(temp) {
    this.t++; if (this.t % Math.max(4, Math.round(26 - temp / 2)) !== 0) return;
    const holes = this.g.filter(a => a.hole), h = holes[(this.r() * holes.length) | 0];
    const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][(this.r() * 4) | 0], n = this.at(h.c + d[0], h.w + d[1]);
    if (n && !n.hole) { h.dye = n.dye; h.hole = false; n.hole = true; n.dye = false; h.hop = 20; }
  }
  past() { const dyes = this.g.filter(a => a.dye); return Math.round(100 * dyes.filter(a => a.c >= this.cols / 2).length / dyes.length); }
}
