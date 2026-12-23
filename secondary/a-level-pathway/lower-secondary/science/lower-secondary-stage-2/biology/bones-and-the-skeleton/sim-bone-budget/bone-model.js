/* Bone Budget: the rules of the world. Pure functions, no DOM, no 3D.
   The science drives everything: the load path is only as strong as its weakest link,
   skull and ribs absorb hits, long legs and flexible joints give speed and reach,
   and every bit of bone is mass that must be carried and kept warm. */

export const CAP = 100, MIN = 5, MAX = 40;
export const REGIONS = ["skull", "ribs", "spine", "legs", "joints"];
export const COLORS = { skull: "#ff6b6b", ribs: "#ffb454", spine: "#5ee1a8", legs: "#4cc3ff", joints: "#c58bff" };
export const DEFAULT = { skull: 20, ribs: 20, spine: 20, legs: 20, joints: 20 };

export const sum = a => REGIONS.reduce((s, k) => s + a[k], 0);

export function stats(a) {
  const bone = sum(a);
  const mass = 30 + bone * 0.3;                       // soft tissue + bone, in "kg-ish" units
  const link = Math.min(a.spine, a.legs);             // load path: spine -> pelvis -> legs, weakest link
  const support = 20 + link * 2;                      // the most weight the path can carry safely
  const stride = 0.5 + a.legs / 40;
  const agility = 0.35 + (a.joints / 40) * 0.9;
  const burden = mass / support;
  const speed = 12 * stride * agility / (1 + Math.max(0, burden - 0.8) * 1.2);
  return {
    bone, mass, link, support, stride, agility, burden, speed,
    weak: a.spine < a.legs ? "spine" : a.legs < a.spine ? "legs" : "both",
    headArm: a.skull / (a.skull + 10), chestArm: a.ribs / (a.ribs + 10),
    jump: 1.2 * stride * agility,
  };
}

/* One event of a "day". `nz` is a damage multiplier (1 = standard; the herd adds luck). */
export function resolve(ev, a, en, nz = 1) {
  const s = stats(a); const r = { ev, hp: 0, en: 0, ok: true, s, kind: ev.t };
  switch (ev.t) {
    case "rock": r.hp = ev.v * nz * (1 - s.headArm); r.ok = r.hp < 12; r.absorb = s.headArm; break;
    case "bite": r.hp = ev.v * nz * (1 - s.chestArm); r.ok = r.hp < 12; r.absorb = s.chestArm; break;
    case "stumble": r.hp = ev.v * nz * Math.max(0, 1 - s.agility); r.ok = r.hp < 6; break;
    case "ledge": r.ok = s.jump >= ev.v; if (!r.ok) r.en = 25; break;
    case "chase": r.en = 6; r.caught = s.speed < ev.v;
      if (r.caught) { r.hp = 40 * nz * (1 - s.chestArm) * (1 + (ev.v - s.speed) / ev.v); r.ok = false; } break;
    case "haul": { const b = (s.mass + ev.v) / s.support; r.burden2 = b; r.hp = Math.max(0, b - 1) * 60 * nz; r.en = 8; r.ok = b <= 1; break; }
    case "winter": r.en = s.mass * 0.35; r.ok = r.en < 20; break;
  }
  return r;
}

export const EVENTS = {
  rock: { t: "rock", v: 45 }, branch: { t: "rock", v: 25 }, ledge: { t: "ledge", v: 1.0 }, stumble: { t: "stumble", v: 24 },
  chase9: { t: "chase", v: 9 }, chase6: { t: "chase", v: 6 }, haul: { t: "haul", v: 20 }, bite: { t: "bite", v: 50 }, winter: { t: "winter", v: 0 },
};

export const HABITATS = {
  cliffs: { seq: ["rock", "rock", "ledge", "stumble", "rock", "ledge"] },
  plains: { seq: ["chase9", "chase9", "haul", "chase9", "bite"] },
  tundra: { seq: ["winter", "haul", "winter", "chase6", "winter", "haul"] },
  forest: { seq: ["bite", "branch", "stumble", "bite", "stumble", "branch"] },
};

/* A whole day. `rng` (optional) makes each event's severity vary, for herds. */
export function runDay(a, habitat, rng) {
  let hp = 100, en = 100; const log = [];
  for (const k of HABITATS[habitat].seq) {
    const nz = rng ? 0.75 + rng() * 0.5 : 1;
    const r = resolve(EVENTS[k], a, en, nz);
    hp -= r.hp; en -= r.en; r.hpAfter = hp; r.enAfter = en; log.push(r);
  }
  const starve = en < 0 ? -en * 0.8 : 0; hp -= starve;
  return { hp: Math.max(0, hp), en: Math.max(0, en), starve, log, alive: hp > 0 };
}

export function mulberry(seed) {
  let t = seed >>> 0;
  return () => { t += 0x6D2B79F5; let x = Math.imul(t ^ (t >>> 15), 1 | t); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

/* Offspring: move a few bone points from one region to another (the total never changes). */
export function mutate(a, rng, steps = 2) {
  const b = { ...a };
  for (let i = 0; i < steps; i++) {
    const from = REGIONS[Math.floor(rng() * 5)], to = REGIONS[Math.floor(rng() * 5)];
    const n = 1 + Math.floor(rng() * 4);
    if (from === to) continue;
    const m = Math.min(n, b[from] - MIN, MAX - b[to]);
    if (m > 0) { b[from] -= m; b[to] += m; }
  }
  return b;
}

export function meanOf(pop) {
  const m = {}; REGIONS.forEach(k => m[k] = pop.reduce((s, x) => s + x[k], 0) / pop.length); return m;
}

/* One generation: everyone lives the day, the better half breeds, with small random changes. */
export function nextGeneration(pop, habitat, gen) {
  const rng = mulberry(gen * 7919 + 13);
  const scored = pop.map((a, i) => ({ a, i, day: runDay(a, habitat, rng) })).sort((x, y) => y.day.hp - x.day.hp);
  let alive = scored.filter(x => x.day.alive);
  const lucky = alive.length < 4;                      // never a dead end: a few always cling on
  if (lucky) alive = scored.slice(0, 4);
  const parents = alive.slice(0, Math.max(4, Math.ceil(pop.length / 2))).map(x => x.a);
  const kids = [];
  for (let i = 0; i < pop.length; i++) kids.push(mutate(parents[i % parents.length], rng));
  return { next: kids, scored, survivors: lucky ? 0 : alive.length, lucky };
}
