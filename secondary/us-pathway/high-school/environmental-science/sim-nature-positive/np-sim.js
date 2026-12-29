/* Nature Positive - the simulation engine. Pure logic: no DOM, no Three.js, deterministic from the seed.
   One simulated year: allocate labour -> production -> consumption -> trade -> wages and upkeep ->
   habitats and resources -> species and people -> events -> record and gates. */
import { N, YEARS, SEED, T, TYPE, GOODS, B, ZONES, SPECIES, EVENTS, CHAPTERS } from "./np-data.js?v=1";

export const idx = (x, y) => y * N + x;
export const xy = (i) => [i % N, Math.floor(i / N)];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function nb4(i) { const [x, y] = xy(i), o = []; if (x > 0) o.push(i - 1); if (x < N - 1) o.push(i + 1); if (y > 0) o.push(i - N); if (y < N - 1) o.push(i + N); return o; }
export function around(i, r) { const [x, y] = xy(i), o = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < N && b < N && (dx || dy)) o.push(idx(a, b)); } return o; }

function rand(s) { let a = (s.rng = (s.rng + 0x6d2b79f5) | 0); let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function noise(x, y, k = 0) { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }
export const riverX = (y) => 12.5 + Math.sin(y * 0.33) * 2.6 + Math.sin(y * 0.12 + 1) * 1.6;

/* ---------------- map generation ---------------- */
function makeTiles() {
  const tiles = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const rx = riverX(y), d = x - rx;
    let t = T.MEADOW, c = 0.7 + noise(x, y) * 0.15, m = 0.8, h = 0, f = 0, dep = "", amt = 0, a = 0;
    const edge = Math.abs(d);
    h = edge > 9.5 ? 2 : edge > 6.5 ? 1 : 0;
    if (x < 4 && y < 13) h = 3; if (x > 23 && y > 6 && y < 19) h = 3;
    if (Math.abs(d) < 1.1) { t = T.RIVER; c = 0.8; h = 0; }
    else {
      const bl = (cx, cy, r) => Math.hypot(x - cx, y - cy) + noise(x, y, 3) * 1.6 < r;
      if (bl(3, 5, 7.2)) { t = T.ANCIENT; c = 0.92; m = 1; }
      else if (bl(24, 3, 6) || bl(2, 20, 4.5) || bl(25, 24, 5.2)) { t = T.NATIVE; c = 0.7 + noise(x, y, 5) * 0.2; m = 0.55 + noise(x, y, 6) * 0.45; }
      else if (bl(19, 3, 3.4) || bl(6, 15, 2.8)) { t = T.MANAGED; c = 0.7; m = 0.45 + noise(x, y, 8) * 0.55; }
      else if (bl(24, 13, 3)) { t = T.PLANT; c = 0.6; m = 0.4 + noise(x, y, 9) * 0.5; }
      else if (bl(8, 22, 3.6) && d < 0) { t = T.WETLAND; c = 0.75; a = bl(8, 22, 1.9) ? 1 : 0; }
      else if ((d < 0 && d > -4.5 && y > 16 && y < 27 && noise(x, y, 10) > 0.25) || (d > 1 && d < 3.6 && y > 1 && y < 9 && noise(x, y, 11) > 0.45)) { t = T.WETMEADOW; c = 0.65 + noise(x, y, 4) * 0.2; }
      else if (bl(20, 22, 3.8) || bl(10, 5, 2.4) || (d > 1 && d < 3 && y > 17 && y < 23)) { t = T.BARE; c = 0.3; m = 0; }   // degraded sites
      else if (noise(x, y, 12) > 0.93) { t = T.NATIVE; c = 0.6; m = 0.5; }
      if (t === T.MEADOW && d > -5 && d < 7 && y > 5 && y < 22) f = 1;
      if ((t === T.MEADOW || t === T.BARE) && d > -3 && d < 4) f = 1;
    }
    tiles.push({ t, c: +c.toFixed(2), m: +m.toFixed(2), h, f, p: 0, b: "", z: "", r: 0, a, dep, amt, off: 0, buf: 0, healed: 0 });
  }
  const put = (x, y, dep, amt) => { const k = tiles[idx(x, y)]; if (k.t !== T.RIVER && k.t !== T.ANCIENT) { k.dep = dep; k.amt = amt; } };
  [[22, 9], [23, 9], [22, 10], [23, 10], [21, 9]].forEach(([x, y]) => put(x, y, "stone", 170));
  [[16, 24], [17, 24], [16, 25], [17, 23]].forEach(([x, y]) => put(x, y, "clay", 150));
  [[6, 10], [6, 11], [5, 11], [7, 10]].forEach(([x, y]) => put(x, y, "ore", 130));
  /* founding settlement just east of the river */
  const y0 = 12, x0 = Math.round(riverX(y0)) + 4;
  const set = (x, y, b) => { const k = tiles[idx(x, y)]; k.t = b === "farm" ? T.FARM : T.URBAN; k.b = b; k.r = 0; k.m = 0; k.c = 0.5; k.p = 0; };
  set(x0, y0, "hall"); set(x0 + 1, y0 - 1, "house"); set(x0 - 1, y0 - 1, "house"); set(x0 + 1, y0 + 1, "house");
  set(x0 - 1, y0 + 2, "farm"); set(x0 + 2, y0 + 2, "farm");
  const road = (x, y) => { const k = tiles[idx(x, y)]; if (!k.b) { k.r = 1; if (k.t !== T.RIVER) { k.t = T.URBAN; k.c = 0.4; k.m = 0; } } };
  for (let x = x0 - 2; x <= x0 + 6; x++) road(x, y0);
  road(x0, y0 + 1); road(x0, y0 + 2); road(x0 + 1, y0 + 2); road(x0 - 1, y0 + 1);
  set(x0 + 6, y0 - 1, "forester");
  return { tiles, hall: idx(x0, y0) };
}

export function newGame(seed = SEED) {
  const { tiles, hall } = makeTiles();
  const stock = {}; GOODS.forEach((g) => (stock[g.id] = 0));
  Object.assign(stock, { food: 30, planks: 24, timber: 14, stone: 14 });
  const trade = {}; GOODS.forEach((g) => (trade[g.id] = { sell: g.id !== "stone" || true, keep: g.id === "food" ? 30 : g.id === "timber" ? 20 : g.id === "tools" ? 6 : 14 }));
  const s = {
    v: 1, seed, rng: seed | 0, year: 0, cash: 600, stock, trade, importFood: true, pop: 14, wellbeing: 72, tiles, hall,
    pri: ["food", "materials", "industry", "town", "services", "nature"], history: [], decisions: [], log: [], events: [],
    sp: {}, critLost: 0, extinct: [], shortFood: [], unpaid: [], goals: {}, seen: {}, sightings: {}, surveys: 0, seedBonus: 0,
    boom: 0, slump: 0, nextEvent: 6, finished: false, sandbox: false, last: null, snaps: [],
  };
  s.sp = speciesK(s).K;
  const o = {}; SPECIES.forEach((p) => (o[p.id] = { n: Math.round(s.sp[p.id]), n0: Math.round(s.sp[p.id]), prev: Math.round(s.sp[p.id]), why: "" }));
  s.sp = o;
  s.baseline = rawIndices(s);
  refresh(s);
  s.history.push(recordRow(s, null));
  return s;
}

/* ---------------- ecology ---------------- */
export function habitatValue(k) {
  if (k.b) return 0;
  const b = TYPE[k.t].v;
  if (k.t === T.NATIVE || k.t === T.MANAGED || k.t === T.PLANT) return b * k.c * (0.2 + 0.8 * k.m);
  if (k.t === T.MEADOW || k.t === T.WETMEADOW || k.t === T.WETLAND) return b * k.c * (0.45 + 0.55 * k.m);
  return b * k.c;
}
const NATIVE_TYPES = new Set([T.ANCIENT, T.NATIVE, T.MEADOW, T.WETMEADOW, T.WETLAND, T.RIVER]);
export const nativeValue = (k) => (NATIVE_TYPES.has(k.t) && !k.b && !k.r ? habitatValue(k) : k.t === T.MANAGED && !k.r ? habitatValue(k) * 0.4 : 0);

export function waterQuality(s) {
  const rows = new Array(N).fill(0), count = new Array(N).fill(0), tq = new Array(N * N).fill(0);
  const reed = s.tiles.map((k, i) => (k.b === "reedbed" && !k.off ? i : -1)).filter((i) => i >= 0);
  let load = 0;
  for (let y = 0; y < N; y++) {
    let src = 0, clean = 0;
    for (let x = 0; x < N; x++) {
      const i = idx(x, y), k = s.tiles[i];
      if (k.t !== T.RIVER) continue;
      for (const j of around(i, 2)) {
        const q = s.tiles[j], near = Math.abs((j % N) - x) <= 1 && Math.abs(Math.floor(j / N) - y) <= 1;
        let p = q.b === "farm" ? 0.5 : q.b === "mine" ? 1.3 : q.b === "quarry" || q.b === "claypit" ? 0.7 : q.b === "brick" || q.b === "smithy" || q.b === "sawmill" ? 0.6 : q.b ? 0.18 : q.t === T.BARE ? 0.28 : q.t === T.QUARRY ? 0.4 : 0;
        if (p && reed.some((r) => Math.abs((r % N) - (j % N)) <= 4 && Math.abs(Math.floor(r / N) - Math.floor(j / N)) <= 4)) p *= 0.35;
        src += near ? p : p * 0.5;
        if (near && !q.b && (q.buf || q.t === T.WETLAND || q.t === T.WETMEADOW || q.t === T.NATIVE || q.t === T.ANCIENT)) clean += q.buf ? 0.5 * (0.4 + q.m) : 0.28;
      }
    }
    load = Math.max(0, load * 0.82 + src * 0.5 - clean * 0.45);
    for (let x = 0; x < N; x++) { const i = idx(x, y); if (s.tiles[i].t === T.RIVER) { tq[i] = clamp(96 - load * 7, 0, 100); rows[y] += tq[i]; count[y]++; } }
  }
  const vals = tq.filter((v, i) => s.tiles[i].t === T.RIVER);
  return { mean: vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length), tile: tq };
}

export function patches(s, pred) {
  const seen = new Uint8Array(N * N), out = [];
  for (let i = 0; i < N * N; i++) {
    if (seen[i] || !pred(s.tiles[i], i)) continue;
    const q = [i], cells = []; seen[i] = 1;
    while (q.length) { const c = q.pop(); cells.push(c); for (const j of nb4(c)) if (!seen[j] && pred(s.tiles[j], j)) { seen[j] = 1; q.push(j); } }
    out.push(cells);
  }
  return out.sort((a, b) => b.length - a.length);
}
export const isWild = (k) => !k.b && !k.r && (k.t === T.RIVER || habitatValue(k) >= 0.46);

export function connectivity(s) {
  const ps = patches(s, (k) => k.t !== T.RIVER && isWild(k)), total = ps.reduce((a, p) => a + p.length, 0);
  if (!total) return 0;
  const mesh = ps.reduce((a, p) => a + p.length * p.length, 0) / total;    // effective mesh size
  return clamp((mesh / (N * N)) * 100 * 2, 0, 100);   // bigger joined patches score more
}

export function speciesK(s, w = waterQuality(s)) {
  const K = { otter: 0, crayfish: 0, fritillary: 0, woodpecker: 0 };
  const quiet = (i) => !around(i, 1).some((j) => s.tiles[j].b && s.tiles[j].b !== "reedbed");
  for (const p of patches(s, (k, i) => !k.b && !k.r && (k.t === T.ANCIENT || (k.t === T.NATIVE && k.m > 0.55 && k.c > 0.45))))
    if (p.length >= 8) K.woodpecker += p.reduce((a, i) => a + (s.tiles[i].t === T.ANCIENT ? 1 : 0.6) * s.tiles[i].c, 0) * 0.3;
  for (const p of patches(s, (k) => !k.b && !k.r && (k.t === T.WETMEADOW || k.t === T.MEADOW) && k.c > 0.5))
    if (p.length >= 5) K.fritillary += p.reduce((a, i) => a + (s.tiles[i].t === T.WETMEADOW ? 1 : 0.18) * s.tiles[i].c * s.tiles[i].m, 0) * 2.2;
  for (const p of patches(s, (k, i) => k.t === T.RIVER && w.tile[i] >= 68 && nb4(i).some((j) => !s.tiles[j].b && s.tiles[j].t !== T.RIVER && habitatValue(s.tiles[j]) > 0.3)))
    if (p.length >= 3) K.crayfish += p.reduce((a, i) => a + 2.4 * (w.tile[i] / 100), 0);
  for (const p of patches(s, (k, i) => (k.t === T.RIVER && w.tile[i] >= 52) || (!k.b && !k.r && (k.t === T.WETLAND || (k.buf && k.m > 0.3)))))
    if (p.length >= 8) K.otter += p.reduce((a, i) => a + (quiet(i) ? 0.3 : 0.06), 0);
  return { K, water: w };
}

/* ---------------- indices ---------------- */
export function rawIndices(s) {
  const w = waterQuality(s);
  let hab = 0, anc = 0, wild = 0;
  for (const k of s.tiles) { hab += nativeValue(k); if (k.t === T.ANCIENT) anc++; if (isWild(k)) wild++; }
  const con = connectivity(s);
  const flood = s.tiles.filter((k, i) => Math.abs((i % N) - riverX(Math.floor(i / N))) < 3.5 && k.t !== T.RIVER);
  const resil = (100 * flood.filter((k) => !k.b && habitatValue(k) > 0.3).length) / Math.max(1, flood.length);
  return { habitat: hab, water: w.mean, connectivity: con, resilience: resil, ancient: anc, wild };
}
export function refresh(s) {
  const r = rawIndices(s), b = s.baseline;
  const hab = (100 * r.habitat) / Math.max(1, b.habitat);
  const spec = SPECIES.reduce((a, p) => a + Math.min(160, (100 * s.sp[p.id].n) / Math.max(1, s.sp[p.id].n0)), 0) / SPECIES.length;
  const func = (Math.min(160, (100 * r.water) / Math.max(1, b.water)) + Math.min(160, (100 * r.connectivity) / Math.max(1, b.connectivity)) + Math.min(160, (100 * r.resilience) / Math.max(1, b.resilience))) / 3;
  s.ix = { ...r, habPct: hab, spec, func, nature: Math.round(hab * 0.4 + spec * 0.3 + func * 0.3) };
  s.counts = {
    protected: s.tiles.filter((k) => k.p).length,
    buffer: s.tiles.filter((k) => k.buf).length,
    restored: s.tiles.filter((k) => (k.z === "woodland" || k.z === "wetland" || k.z === "meadow" || k.z === "buffer") || k.healed).length,
    healedSite: s.tiles.filter((k) => k.healed === 2).length,
  };
  s.gates = gates(s);
  return s;
}
export const viable = (s, id) => s.sp[id].n >= Math.max(2, s.sp[id].n0 * 0.45);

export function gates(s) {
  const h = s.history.slice(-5).filter((r) => r.year > 0);
  const flow = h.length ? h.reduce((a, r) => a + r.flow, 0) / h.length : 0;
  const cap = capacity(s), jobs = jobsFor(s), workers = workforce(s);
  const E = [
    [s.cash >= 0, ["Treasury not negative", "Tesorería no negativa"]],
    [flow >= 0 && h.length > 0, ["Earning more than you spend (last 5 years)", "Ganas más de lo que gastas (últimos 5 años)"]],
    [!s.unpaid.some((y) => y > s.year - 3), ["No unpaid bills in the last 3 years", "Sin impagos en los últimos 3 años"]],
  ];
  const C = [
    [s.pop >= 30, ["At least 30 residents", "Al menos 30 habitantes"]],
    [cap >= s.pop, ["Everyone has a home", "Todos tienen casa"]],
    [!s.shortFood.some((y) => y > s.year - 5), ["No food shortage for 5 years", "Sin escasez de comida en 5 años"]],
    [Math.min(jobs, workers) >= workers * 0.65, ["Most adults have work", "La mayoría tiene empleo"]],
    [s.wellbeing >= 60, ["Wellbeing 60 or more", "Bienestar 60 o más"]],
  ];
  const r = s.ix || rawIndices(s), b = s.baseline;
  const Nn = [
    [r.nature >= 110, ["Nature index 110 or more (Year 0 = 100)", "Índice de naturaleza 110 o más (año 0 = 100)"]],
    [r.habitat > b.habitat, ["More and better native habitat than Year 0", "Más y mejor hábitat nativo que en el año 0"]],
    [r.water > b.water - 0.01 && r.connectivity > b.connectivity - 0.01, ["River and connectivity at least as good", "Río y conectividad al menos igual de bien"]],
    [s.critLost === 0, ["No irreplaceable habitat lost", "Sin pérdida de hábitat irremplazable"]],
    [s.extinct.length === 0, ["No local extinction", "Sin extinciones locales"]],
    [SPECIES.filter((p) => p.threat).every((p) => s.sp[p.id].n >= s.sp[p.id].n0), ["Threatened species stable or recovering", "Especies amenazadas estables o en recuperación"]],
  ];
  const pack = (list) => ({ ok: list.every((x) => x[0]), list });
  return { economy: pack(E), community: pack(C), nature: pack(Nn), flow };
}

export const capacity = (s) => s.tiles.filter((k) => k.b === "house").length * 5 + 3 * s.tiles.filter((k) => k.b === "hall").length;
export const workforce = (s) => Math.floor(s.pop * 0.7);
export const jobsFor = (s) => s.tiles.reduce((a, k) => a + (k.b && !k.off ? B[k.b].w : 0), 0);
export const storeCap = (s) => 90 + 90 * s.tiles.filter((k) => k.b === "store").length;

/* ---------------- roads and building ---------------- */
function roadPath(s, target) {
  const dist = new Float64Array(N * N).fill(1e9), prev = new Int32Array(N * N).fill(-1), open = [];
  s.tiles.forEach((k, i) => { if (k.r || i === s.hall) { dist[i] = 0; open.push(i); } });
  while (open.length) {
    let bi = 0; for (let q = 1; q < open.length; q++) if (dist[open[q]] < dist[open[bi]]) bi = q;
    const c = open.splice(bi, 1)[0];
    if (c === target || (nb4(c).includes(target))) { const path = []; let p = c; while (p >= 0 && dist[p] > 0) { path.push(p); p = prev[p]; } return { path: path.reverse(), ok: true }; }
    for (const j of nb4(c)) {
      const k = s.tiles[j];
      if (k.b || j === target) continue;
      if (k.t === T.ANCIENT || (k.t === T.WETLAND && k.a)) continue;           // never cut irreplaceable habitat
      const w = 1 + habitatValue(k) * 6 + (k.t === T.RIVER ? 9 : 0) + k.h * 0.3 + (k.p ? 8 : 0);
      if (dist[c] + w < dist[j]) { dist[j] = dist[c] + w; prev[j] = c; if (!open.includes(j)) open.push(j); }
    }
  }
  return { path: [], ok: false };
}
export function costOf(type, roadTiles = 0, bridges = 0) {
  const c = { ...B[type].cost };
  c.cash = (c.cash || 0) + roadTiles * 4 + bridges * 40;
  if (bridges) c.planks = (c.planks || 0) + bridges * 4;
  return c;
}
export function canPay(s, c) { if ((c.cash || 0) > s.cash) return false; return Object.entries(c).every(([g, v]) => g === "cash" || s.stock[g] >= v); }
function pay(s, c) { for (const [g, v] of Object.entries(c)) { if (g === "cash") s.cash -= v; else s.stock[g] -= v; } }
const clone = (s) => ({ ...s, tiles: s.tiles.map((k) => ({ ...k })) });
const L = (en, es) => [en, es];

export function preview(s, type, i) {
  const k = s.tiles[i], def = B[type], out = { ok: false, why: null, path: [], cost: costOf(type), lost: 0, warn: [], critical: false };
  if (k.b) return { ...out, why: L("Something is already built here.", "Aquí ya hay un edificio.") };
  if (k.t === T.RIVER) return { ...out, why: L("You cannot build in the river.", "No se puede construir en el río.") };
  if (k.t === T.ANCIENT || (k.t === T.WETLAND && k.a)) return { ...out, critical: true, why: L("Irreplaceable habitat. Money cannot buy this back, so it cannot be built on. Choose another site (Avoid).", "Hábitat irremplazable. El dinero no puede recuperarlo, así que no se puede construir. Elige otro sitio (Evitar).") };
  if (k.p) return { ...out, why: L("This parcel is a protected reserve.", "Esta parcela es una reserva protegida.") };
  if (def.on === "fertile" && !k.f) return { ...out, why: L("A farm needs fertile soil (look for the gold dots).", "Una granja necesita suelo fértil (busca los puntos dorados).") };
  if (def.on && def.on !== "fertile" && k.dep !== def.on) return { ...out, why: L(`Needs a ${def.on} deposit (marked on the map).`, `Necesita un yacimiento (marcado en el mapa).`) };
  if (!def.on && k.dep) return { ...out, why: L("This is a mineral deposit: keep it for the right building.", "Es un yacimiento: resérvalo para su edificio.") };
  const rp = roadPath(s, i);
  if (!rp.ok) return { ...out, why: L("No road can reach this place without cutting irreplaceable habitat.", "Ningún camino llega aquí sin cortar hábitat irremplazable.") };
  const bridges = rp.path.filter((j) => s.tiles[j].t === T.RIVER).length;
  out.path = rp.path; out.cost = costOf(type, rp.path.length, bridges);
  out.lost = [i, ...rp.path].reduce((a, j) => a + nativeValue(s.tiles[j]), 0);
  const c = clone(s); apply(c, type, i, rp.path);
  const K = speciesK(c).K;
  for (const p of SPECIES) {
    if (K[p.id] < 0.5 && !s.extinct.includes(p.id) && speciesK(s).K[p.id] >= 1) return { ...out, critical: true, why: L(`This would leave the ${p.n[0].toLowerCase()} with no home at all. Not allowed.`, `Dejaría a la ${p.n[1].toLowerCase()} sin ningún hogar. No está permitido.`) };
  }
  const K0 = speciesK(s).K;
  SPECIES.forEach((p) => { if (K[p.id] < K0[p.id] * 0.93 - 0.3) out.warn.push(L(`Less room for the ${p.n[0].toLowerCase()}.`, `Menos espacio para: ${p.n[1].toLowerCase()}.`)); });
  if (waterQuality(c).mean < waterQuality(s).mean - 0.7) out.warn.push(L("River water gets dirtier. A riverbank buffer or reed bed would help.", "El río se ensucia más. Una franja de ribera o un filtro de juncos ayudaría."));
  if (out.lost > 0.6) out.warn.push(L("Removes wild habitat. Could you build on degraded or already-built land?", "Elimina hábitat silvestre. ¿Podrías construir en suelo degradado o ya usado?"));
  if (!canPay(s, out.cost)) return { ...out, why: L("Not enough money or materials yet.", "Aún no tienes suficiente dinero o materiales.") };
  out.ok = true; return out;
}
function apply(s, type, i, path) {
  const set = (j, road) => { const k = s.tiles[j]; if (k.b) return; if (road) { k.r = 1; if (k.t !== T.RIVER) { k.t = T.URBAN; k.c = 0.4; k.m = 0; k.z = ""; k.buf = 0; k.p = 0; } } };
  path.forEach((j) => set(j, true));
  const k = s.tiles[i];
  k.b = type; k.z = ""; k.buf = 0; k.p = 0;
  k.t = type === "farm" ? T.FARM : type === "quarry" || type === "claypit" || type === "mine" ? T.QUARRY : type === "reedbed" ? T.WETMEADOW : T.URBAN;
  k.c = type === "reedbed" ? 0.5 : 0.4; k.m = 0;
}
export function build(s, type, i) {
  const p = preview(s, type, i);
  if (!p.ok) return p;
  pay(s, p.cost); apply(s, type, i, p.path);
  s.decisions.push({ y: s.year, k: "build", t: type, lost: +p.lost.toFixed(1) });
  refresh(s); return p;
}
export function demolish(s, i) {
  const k = s.tiles[i];
  if (!k.b || k.b === "hall") return false;
  if (s.cash < 20) return false;
  s.cash -= 20;
  const type = k.b; k.b = ""; k.off = 0;
  k.t = type === "quarry" || type === "claypit" || type === "mine" ? T.QUARRY : T.BARE; k.c = 0.3; k.m = 0;   // demolishing never brings the old ecosystem back
  s.decisions.push({ y: s.year, k: "demolish", t: type }); refresh(s); return true;
}

export function zoneCheck(s, kind, i) {
  const k = s.tiles[i];
  const no = (en, es) => ({ ok: false, why: [en, es] });
  if (kind === "clear") return k.p || k.z || k.buf ? { ok: true, cost: 0 } : no("Nothing to remove here.", "No hay nada que quitar aquí.");
  if (k.b || k.r) return no("Buildings and roads cannot be zoned.", "Los edificios y caminos no se zonifican.");
  if (k.t === T.RIVER && kind !== "protect") return no("Work on the banks, next to the water.", "Trabaja en las orillas, junto al agua.");
  let cost = ZONES[kind].cash;
  if (s.tiles.some((q) => q.b === "nursery") && ["woodland", "wetland", "meadow", "buffer"].includes(kind)) cost = Math.round(cost * 0.6);
  if (s.seedBonus > s.year && ["woodland", "meadow", "buffer"].includes(kind)) cost = Math.round(cost * 0.7);
  if (kind === "protect") {
    if (k.p) return no("Already protected.", "Ya está protegido.");
    if (k.t === T.BARE || k.t === T.QUARRY || k.t === T.FARM || k.t === T.URBAN) return no("Protect natural habitat. Damaged land needs restoring first.", "Protege hábitat natural. El suelo dañado hay que restaurarlo antes.");
  } else if (kind === "managed") {
    if (k.t !== T.NATIVE && k.t !== T.PLANT) return no("Choose native woodland or a plantation. Ancient forest is never harvested.", "Elige bosque nativo o plantación. El bosque antiguo no se tala.");
    if (k.p) return no("Protected parcels are not harvested.", "Las parcelas protegidas no se talan.");
  } else if (kind === "buffer") {
    if (!nb4(i).some((j) => s.tiles[j].t === T.RIVER || s.tiles[j].t === T.WETLAND)) return no("A riverbank buffer must touch water.", "La franja de ribera debe tocar el agua.");
    if (k.buf) return no("This bank already has a buffer.", "Esta orilla ya tiene franja.");
    if (k.t === T.ANCIENT || k.t === T.WETLAND) return no("This is already natural.", "Ya es natural.");
  } else if (kind === "wetland") {
    if (![T.BARE, T.QUARRY, T.MEADOW, T.MANAGED, T.PLANT].includes(k.t)) return no("Restore wetland on damaged or ordinary low ground.", "Restaura humedal en terreno dañado o bajo.");
    if (k.h > 0 || !around(i, 2).some((j) => s.tiles[j].t === T.RIVER || s.tiles[j].t === T.WETLAND)) return no("A wetland needs low ground near water.", "Un humedal necesita terreno bajo cerca del agua.");
  } else if (kind === "woodland" || kind === "meadow" || kind === "plant") {
    if (![T.BARE, T.QUARRY, T.PLANT, T.MEADOW, T.MANAGED].includes(k.t)) return no("Use degraded, worked-out or ordinary open land.", "Usa terreno degradado, agotado o abierto.");
    if (k.t === T.MEADOW && k.c > 0.75 && kind !== "meadow") return { ok: true, cost, warn: ["This meadow is already good habitat. Planting trees here would harm meadow species.", "Esta pradera ya es buen hábitat. Plantar árboles dañaría a las especies de pradera."] };
  }
  if (cost > s.cash) return no("Not enough money.", "No hay dinero suficiente.");
  return { ok: true, cost };
}
export function zone(s, kind, i) {
  const c = zoneCheck(s, kind, i);
  if (!c.ok) return c;
  const k = s.tiles[i];
  s.cash -= c.cost;
  if (kind === "protect") k.p = 1;
  else if (kind === "clear") { k.p = 0; k.z = ""; k.buf = 0; }
  else if (kind === "managed") k.t = T.MANAGED;
  else if (kind === "buffer") { k.buf = 1; k.z = "buffer"; if (k.t !== T.WETMEADOW && k.t !== T.NATIVE) { if (k.t === T.BARE || k.t === T.QUARRY || k.t === T.FARM) { k.healed = k.t === T.QUARRY ? 2 : 1; } k.t = T.WETMEADOW; k.c = Math.max(0.35, k.c * 0.8); k.m = 0.1; } }
  else {
    const was = k.t;
    if (was === T.BARE) k.healed = 1; if (was === T.QUARRY) k.healed = 2;
    k.t = kind === "woodland" ? T.NATIVE : kind === "wetland" ? T.WETLAND : kind === "plant" ? T.PLANT : T.MEADOW;
    k.z = kind === "plant" ? "" : kind; k.m = 0.04; k.c = was === T.QUARRY ? 0.25 : was === T.BARE ? 0.35 : 0.5; k.a = 0;
  }
  s.decisions.push({ y: s.year, k: "zone", t: kind });
  refresh(s); return c;
}
export function toggleBuilding(s, i) { const k = s.tiles[i]; if (k.b && k.b !== "hall" && B[k.b].w) { k.off = k.off ? 0 : 1; refresh(s); } }

/* ---------------- the year ---------------- */
export function tick(s) {
  if (s.finished && !s.sandbox) return null;
  s.year++;
  const y = s.year, rep = { year: y, made: {}, sold: {}, rev: 0, exp: 0, tax: 0, tour: 0, wages: 0, upkeep: 0, care: 0, imports: 0, notes: [], events: [], per: {} };
  GOODS.forEach((g) => { rep.made[g.id] = 0; rep.sold[g.id] = 0; });
  const dryNow = s.events.some((e) => e.id === "dry" && e.until >= y), boomNow = s.boom >= y, slumpNow = s.slump >= y;
  /* events are chosen first so this year's production feels them */
  if (y >= s.nextEvent && y < YEARS - 1) {
    const pool = ["dry", "flood", "blight", "boom", "slump", "storm"];
    if (s.tiles.filter((k) => k.t === T.PLANT).length >= 8) pool.push("drybeetle");
    const id = pool[Math.floor(rand(s) * pool.length)];
    applyEvent(s, id, rep);
    s.nextEvent = y + 5 + Math.floor(rand(s) * 4);
  }
  const dry = dryNow || rep.events.includes("dry");
  /* labour */
  let free = workforce(s);
  const staffed = new Map();
  const order = s.tiles.map((k, i) => i).filter((i) => s.tiles[i].b && !s.tiles[i].off && B[s.tiles[i].b].w)
    .sort((a, b) => s.pri.indexOf(B[s.tiles[a].b].cat) - s.pri.indexOf(B[s.tiles[b].b].cat));
  const broke = s.unpaid.includes(y - 1);
  for (const i of order) { const w = B[s.tiles[i].b].w; if (free >= w) { free -= w; staffed.set(i, broke ? 0.5 : 1); } else if (free > 0) { staffed.set(i, (free / w) * (broke ? 0.5 : 1)); free = 0; } }
  /* production: raw materials first, then processing */
  const cap = storeCap(s);
  const toolBoost = s.stock.tools > 0 ? 1.2 : 1;
  if (s.stock.tools > 0) s.stock.tools = Math.max(0, s.stock.tools - Math.ceil(staffed.size / 6));
  const add = (g, q) => { q = Math.min(q, cap - s.stock[g]); if (q > 0) { s.stock[g] += q; rep.made[g] += q; } return Math.max(0, q); };
  const rank = (i) => (B[s.tiles[i].b].inp ? (s.tiles[i].b === "smithy" ? 2 : 1) : 0);
  for (const [i, eff] of [...staffed].sort((a, b) => rank(a[0]) - rank(b[0]))) {
    const k = s.tiles[i], type = k.b, d = B[type];
    let q = eff * toolBoost;
    if (type === "farm") {
      const wet = nb4(i).some((j) => s.tiles[j].t === T.RIVER) || around(i, 2).some((j) => s.tiles[j].t === T.RIVER);
      q *= (wet ? 1.15 : 1) * (dry ? (wet ? 0.8 : 0.6) : 1) * (rep.events.includes("blight") ? (around(i, 1).some((j) => s.tiles[j].b === "farm") ? 0.55 : 0.8) : 1);
      if (nb4(i).filter((j) => !s.tiles[j].b && habitatValue(s.tiles[j]) > 0.35).length >= 2) q *= 1.1;   // pollinators and pest predators
      add("food", Math.round(16 * q)); continue;
    }
    if (type === "forester") {
      let want = Math.round(12 * q), got = 0;
      const spots = around(i, 5).filter((j) => { const t = s.tiles[j]; return !t.b && !t.p && (t.t === T.MANAGED || t.t === T.PLANT) && t.m >= 0.7; }).sort((a, b) => s.tiles[b].m - s.tiles[a].m);
      for (const j of spots) {
        if (got >= want || cap - s.stock.timber <= 0) break;
        const t = s.tiles[j]; got += add("timber", Math.round(8 * t.m)); t.m = 0.02;
        const fee = 2; if (s.cash >= fee) { s.cash -= fee; rep.care += fee; } else t.c = Math.max(0.2, t.c - 0.25);   // replanting 1.5 seedlings for each tree
      }
      if (!spots.length) rep.notes.push("nomature");
      continue;
    }
    if (d.on) {
      const out = Object.keys(d.out)[0], want = Math.round(d.out[out] * q), take = Math.min(want, k.amt);
      k.amt -= add(out, take);
      if (k.amt <= 0) { k.b = ""; k.t = T.QUARRY; k.c = 0.3; k.dep = ""; rep.notes.push("depleted"); }
      continue;
    }
    if (d.inp) {
      let ratio = 1; for (const [g, v] of Object.entries(d.inp)) ratio = Math.min(ratio, s.stock[g] / (v * q || 1));
      if (ratio <= 0.05) { rep.notes.push("noinput:" + type); continue; }
      const out = Object.keys(d.out)[0], room = (cap - s.stock[out]) / (d.out[out] * q || 1);
      ratio = Math.min(ratio, room, 1); if (ratio <= 0) continue;
      for (const [g, v] of Object.entries(d.inp)) s.stock[g] = Math.max(0, s.stock[g] - Math.round(v * q * ratio));
      add(out, Math.round(d.out[out] * q * ratio));
    }
  }
  /* consumption */
  const eat = s.pop;
  if (s.stock.food < eat && s.importFood) {
    const need = eat - s.stock.food, price = 7, n = Math.min(need, Math.floor(s.cash / price));
    s.stock.food += n; s.cash -= n * price; rep.imports += n * price;
  }
  const fed = Math.min(eat, s.stock.food); s.stock.food -= fed;
  const hungry = fed < eat * 0.95; if (hungry) s.shortFood.push(y);
  /* trade: only goods above your reserve, limited demand, more with a market */
  const markets = Math.min(2, s.tiles.filter((k, i) => k.b === "market" && staffed.get(i)).length);
  for (const g of GOODS) {
    const tr = s.trade[g.id];
    if (!tr.sell) continue;
    const demand = (markets ? 18 + markets * 12 : 9) * (boomNow && (g.id === "planks" || g.id === "bricks") ? 1.5 : 1);
    const n = Math.max(0, Math.min(Math.floor(s.stock[g.id] - tr.keep), Math.round(demand)));
    if (!n) continue;
    const price = g.price * (1 + 0.08 * Math.sin(y * 0.7 + g.price)) * (slumpNow ? 0.7 : 1) * (boomNow && (g.id === "planks" || g.id === "bricks") ? 1.25 : 1);
    s.stock[g.id] -= n; rep.sold[g.id] = n; rep.rev += n * price;
  }
  rep.rev = Math.round(rep.rev);
  const employed = Math.min(workforce(s), jobsFor(s));
  rep.tax = employed * 9;
  /* nature lodge: income follows the health of nature */
  s.tiles.forEach((k, i) => { if (k.b === "lodge" && staffed.get(i)) rep.tour += Math.max(0, Math.round((s.ix.nature - 92) * 2.4 + SPECIES.filter((p) => viable(s, p.id)).length * 8)); });
  s.cash += rep.rev + rep.tax + rep.tour;
  /* wages, upkeep, conservation care: never negative, unpaid bills are remembered */
  const bill = { wages: employed * 6, upkeep: s.tiles.reduce((a, k) => a + (k.b && !k.off ? B[k.b].up : 0), 0), care: Math.round(s.tiles.reduce((a, k) => a + (k.p ? 0.5 : 0) + (k.z && ZONES[k.z] && k.m < 0.6 ? ZONES[k.z].care || 0 : 0), 0)) };
  let short = 0;
  for (const key of ["wages", "upkeep", "care"]) { const paid = Math.min(bill[key], Math.floor(s.cash)); s.cash -= paid; rep[key] += paid; short += bill[key] - paid; }
  if (short > 0) { s.unpaid.push(y); rep.notes.push("unpaid"); }
  s.cash = Math.round(s.cash);
  rep.exp = rep.wages + rep.upkeep + rep.care + rep.imports;
  rep.flow = Math.round(rep.rev + rep.tax + rep.tour - rep.exp);
  /* habitats and regeneration */
  const nursery = s.tiles.some((k, i) => k.b === "nursery" && staffed.get(i));
  s.tiles.forEach((k, i) => {
    if (k.b || k.r || k.t === T.RIVER || k.t === T.URBAN) return;
    const seeds = nb4(i).filter((j) => s.tiles[j].t === T.ANCIENT || (s.tiles[j].t === T.NATIVE && s.tiles[j].m > 0.6)).length;
    const cared = !k.z || !rep.notes.includes("unpaid");
    const speed = (nursery ? 1.3 : 1) * (dry ? 0.5 : 1) * (cared ? 1 : 0.4);
    if (k.t === T.NATIVE) { k.m = clamp(k.m + (0.022 + seeds * 0.004) * speed, 0, 1); k.c = clamp(k.c + (k.p ? 0.012 : k.z ? 0.009 : 0.002) * speed, 0.1, 0.92); }
    else if (k.t === T.MANAGED) k.m = clamp(k.m + 0.05 * speed, 0, 1);
    else if (k.t === T.PLANT) k.m = clamp(k.m + 0.06 * speed, 0, 1);
    else if (k.t === T.WETLAND || k.t === T.WETMEADOW || k.t === T.MEADOW) {
      k.m = clamp(k.m + 0.07 * speed, 0, 1); k.c = clamp(k.c + (k.p ? 0.012 : k.z ? 0.012 : 0.001) * speed, 0.1, k.healed === 2 ? 0.7 : 0.95);
      if (!k.p && !k.z && !k.a && around(i, 1).filter((j) => s.tiles[j].b === "farm").length >= 3) k.c = clamp(k.c - 0.012, 0.3, 1);
    } else if (k.t === T.ANCIENT) k.c = clamp(k.c + (k.p ? 0.004 : around(i, 1).some((j) => s.tiles[j].b) ? -0.006 : 0), 0.4, 1);
    else if (k.t === T.BARE && seeds >= 2 && rand(s) < 0.06) { k.t = T.NATIVE; k.m = 0.02; k.c = 0.35; }
    if (k.healed === 2 && k.t === T.NATIVE) k.c = Math.min(k.c, 0.7);
  });
  /* species */
  const { K, water } = speciesK(s);
  SPECIES.forEach((p) => {
    const sp = s.sp[p.id]; sp.prev = sp.n;
    const k = K[p.id];
    if (s.extinct.includes(p.id)) { sp.n = 0; return; }
    let n = sp.n + (k > 0.5 ? 0.3 * sp.n * (1 - sp.n / k) : -0.3 * sp.n);
    if (dry && (p.id === "crayfish" || p.id === "otter")) n *= 0.95;
    if (rep.events.includes("flood") && s.ix.resilience < 40 && p.id === "crayfish") n *= 0.9;
    if (k > 1 && n < 2 && sp.n > 0) n = 2;
    sp.n = Math.max(0, +n.toFixed(1));
    sp.K = +k.toFixed(1);
    sp.why = k > sp.prev + 1 ? "more" : k < sp.prev - 1 ? "less" : "steady";
    if (p.id === "crayfish" && water.mean < 65) sp.why = "water";
    if (sp.n < 1) { sp.n = 0; s.extinct.push(p.id); rep.notes.push("extinct:" + p.id); }
  });
  /* people */
  const houses = capacity(s), jobs = jobsFor(s), work = workforce(s);
  const school = Math.min(1, s.tiles.filter((k, i) => k.b === "school" && staffed.get(i)).length * (40 / Math.max(1, s.pop)));
  const greenNear = s.tiles.reduce((a, k, i) => a + (k.b === "house" ? (around(i, 2).some((j) => isWild(s.tiles[j])) ? 1 : 0) : 0), 0) / Math.max(1, s.tiles.filter((k) => k.b === "house").length);
  let wb = 40 + (hungry ? -20 : 14) + (houses >= s.pop ? 10 : -14) + school * 16 + greenNear * 8 + (Math.min(1, jobs / Math.max(1, work)) - 0.6) * 22 + (s.ix.water > 70 ? 5 : 0) + (rep.notes.includes("unpaid") ? -12 : 0);
  s.wellbeing = Math.round(clamp(s.wellbeing * 0.5 + clamp(wb, 0, 100) * 0.5, 0, 100));
  if (hungry || s.wellbeing < 40) s.pop = Math.max(8, s.pop - (hungry ? 2 : 1));
  else if (houses > s.pop && s.wellbeing >= 55 && jobs >= work * 0.8) s.pop += Math.min(3, houses - s.pop);
  s.last = rep;
  refresh(s);
  s.history.push(recordRow(s, rep));
  refresh(s);
  /* chapter goals */
  rep.newGoals = [];
  CHAPTERS.forEach((ch) => ch.goals.forEach((g) => { if (!s.goals[g.id] && y >= ch.from && g.t(s) && (ch.from < 45 || y >= 46)) { s.goals[g.id] = y; s.cash += 40; rep.newGoals.push(g.id); } }));
  if (y >= YEARS && !s.sandbox) s.finished = true;
  return rep;
}
function applyEvent(s, id, rep) {
  const y = s.year; rep.events.push(id);
  if (id === "dry") s.events.push({ id, y, until: y });
  else { s.events.push({ id, y, until: y }); }
  if (id === "boom") s.boom = y + 1;
  if (id === "slump") s.slump = y + 1;
  if (id === "flood") {
    const protect = (s.ix.resilience || 0) / 100;
    const exposed = s.tiles.filter((k, i) => k.b && k.b !== "hall" && nb4(i).some((j) => s.tiles[j].t === T.RIVER)).length;
    const cost = Math.min(Math.floor(s.cash), Math.round((60 + exposed * 30) * (1.2 - protect)));
    s.cash -= cost; rep.floodCost = cost; rep.care += 0;
    s.stock.food = Math.round(s.stock.food * (0.7 + protect * 0.25));
  }
  if (id === "storm") { const houses = s.tiles.filter((k) => k.b === "house").length; const cost = Math.min(Math.floor(s.cash), 20 + houses * 4); s.cash -= cost; rep.floodCost = cost; }
  if (id === "drybeetle") s.tiles.forEach((k) => { if (k.t === T.PLANT && rand(s) < 0.45) { k.m = 0.05; k.c = 0.4; } });
}
export function recordRow(s, rep) {
  return {
    year: s.year, cash: Math.round(s.cash), pop: s.pop, wellbeing: s.wellbeing, rev: rep ? rep.rev + rep.tax + rep.tour : 0, exp: rep ? rep.exp : 0, flow: rep ? rep.flow : 0,
    nature: s.ix ? s.ix.nature : 100, habitat: +(s.ix ? s.ix.habitat : s.baseline.habitat).toFixed(0), water: Math.round(s.ix ? s.ix.water : s.baseline.water), connect: Math.round(s.ix ? s.ix.connectivity : s.baseline.connectivity),
    otter: Math.round(s.sp.otter.n), crayfish: Math.round(s.sp.crayfish.n), fritillary: Math.round(s.sp.fritillary.n), woodpecker: Math.round(s.sp.woodpecker.n),
  };
}
export const won = (s) => s.gates.economy.ok && s.gates.community.ok && s.gates.nature.ok;

/* ---------------- save / load ---------------- */
const KEYS = ["t", "c", "m", "h", "f", "p", "b", "z", "r", "a", "dep", "amt", "off", "buf", "healed"];
export function serialize(s) { const { tiles, ix, counts, gates: g, ...rest } = s; return { ...rest, tiles: tiles.map((k) => KEYS.map((n) => (n === "c" || n === "m" ? Math.round(k[n] * 1000) / 1000 : k[n]))) }; }
export function deserialize(o) {
  if (!o || o.v !== 1 || !Array.isArray(o.tiles) || o.tiles.length !== N * N) return null;
  const s = { ...o, tiles: o.tiles.map((a) => Object.fromEntries(KEYS.map((n, i) => [n, a[i]]))) };
  refresh(s); return s;
}
export { EVENTS };
