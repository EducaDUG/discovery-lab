/* Pip's Heat Wand - the physics. Every thing in the cabin stores heat energy H (relative to "just solid at the melting point").
   Heat in and out moves H; temperature and state are DERIVED from H, so melting and boiling pause the temperature (latent heat) like real life.
   Cooking is different: it only ever goes forward (cooked never goes back), which is what makes it irreversible. */
export const MAT = {
  water: { cs: 1, cl: 2, cg: 1, Tm: 0, Tb: 100, Lm: 60, Lv: 110 },     // ice -> water -> steam (numbers are game-scaled, shape is real)
  choc:  { cs: 1.2, cl: 1.6, cg: 1, Tm: 34, Tb: 9999, Lm: 40, Lv: 1 },  // chocolate melts at body-ish warmth
  egg:   { cs: 1.5, cl: 1.5, cg: 1, Tm: -50, Tb: 9999, Lm: 1, Lv: 1 }, // egg stays a runny/set blob: only the COOK clock matters
};
export function tempOf(m, H) {
  const Hl = m.Lm, Hb = m.Lm + m.cl * (m.Tb - m.Tm), Hg = Hb + m.Lv;
  if (H < 0) return m.Tm + H / m.cs;
  if (H < Hl) return m.Tm;
  if (H < Hb) return m.Tm + (H - Hl) / m.cl;
  if (H < Hg) return m.Tb;
  return m.Tb + (H - Hg) / m.cg;
}
export function stateOf(m, H) {
  const Hl = m.Lm, Hb = m.Lm + m.cl * (m.Tb - m.Tm), Hg = Hb + m.Lv;
  if (H < 0) return "solid"; if (H < Hl) return "melting"; if (H < Hb) return "liquid"; if (H < Hg) return "boiling"; return "gas";
}
/* 0 = fully solid .. 1 = fully liquid, while melting; 0..1 while boiling */
export const meltFrac = (m, H) => Math.max(0, Math.min(1, H / m.Lm));
export const boilFrac = (m, H) => Math.max(0, Math.min(1, (H - (m.Lm + m.cl * (m.Tb - m.Tm))) / m.Lv));
export const HofT = (m, T) => T < m.Tm ? (T - m.Tm) * m.cs : m.Lm + (T - m.Tm) * m.cl;   // for liquids/solids (start values)

/* inverse of tempOf: the stored energy that gives temperature T (used for the safe min/max of each thing) */
export function HatT(m, T) {
  const Hb = m.Lm + m.cl * (m.Tb - m.Tm);
  if (T < m.Tm) return (T - m.Tm) * m.cs; if (T <= m.Tb) return m.Lm + (T - m.Tm) * m.cl; return Hb + m.Lv + (T - m.Tb) * m.cg;
}
export class Thing {
  constructor(id, kind, o) { this.id = id; this.kind = kind; this.m = MAT[o.mat]; this.mass = o.mass; this.amb = o.amb; this.H = HofT(this.m, o.T0); this.cook = 0; this.cookedAt = 0; this.pos = o.pos; this.r = o.r || 1.6; this.latch = {}; this.reversedAfter = false; this.Hmin = HatT(this.m, o.minT ?? -30); this.Hmax = HatT(this.m, o.maxT ?? 130); this.everChanged = false; }
  get T() { return tempOf(this.m, this.H); }
  get state() { return this.kind === "egg" ? (this.cook >= 1 ? "cooked" : "raw") : stateOf(this.m, this.H); }
  /* q: wand power at this thing (-60..60 units/s), dt seconds */
  step(q, dt) {
    const T = this.T, k = .018 * (this.kind === "pond" ? .5 : 1);
    this.H += (q / this.mass + k * (this.amb - T) * this.m.cl) * dt;
    if (this.kind === "pond") this.H = Math.min(this.H, this.m.Lm + this.m.cl * 40);          // the stream never boils away
    if (this.kind === "egg") { const t = this.T; if (t > 62 && this.cook < 1) { this.cook = Math.min(1, this.cook + dt * (t - 60) / 55); if (this.cook >= 1) this.cookedAt = performance.now(); } }
    if (this.H < this.Hmin) this.H = this.Hmin; if (this.H > this.Hmax) this.H = this.Hmax;
  }
}
