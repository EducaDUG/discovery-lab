/* Meadow Chain - the living rules. No drawing here: the scene only reads this world.
   Energy really flows: grass -> rabbit -> fox, and grass -> mouse -> hawk. Change one link and the others answer.
   Ticked on setInterval (wall-clock), never on requestAnimationFrame. */
export const R = 34;                       // meadow radius
export const KINDS = {
  rabbit: { eats: "grass", speed: 2.7, flee: 5.8, decay: 1.5, bite: 0.3, gain: 30, breedAt: 88, breedCd: 18, cap: 14, fearOf: "fox", fearDist: 9, isHerb: true },
  mouse:  { eats: "grass", speed: 2.3, flee: 5.2, decay: 1.5, bite: 0.2, gain: 30, breedAt: 88, breedCd: 16, cap: 14, fearOf: "hawk", fearDist: 11, isHerb: true },
  fox:    { eats: "rabbit", speed: 3.6, decay: 1.2, gain: 62, hungry: 78, reach: 1.3, cap: 4, sight: 22 },
  hawk:   { eats: "mouse", speed: 9, decay: 1.0, gain: 62, hungry: 80, reach: 1.7, cap: 3, sight: 30 },
};
const rnd = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
let NEXT = 1;

export function createWorld() {
  const w = { t: 0, grass: [], animals: [], events: [], away: { rabbit: 0, mouse: 0, fox: 0, hawk: 0 }, eaten: { rabbit: 0, mouse: 0 }, player: null };
  const emit = (type, o = {}) => w.events.push({ type, ...o });
  const edge = (x, z, m = 1.5) => { const d = Math.hypot(x, z); if (d > R - m) { x *= (R - m) / d; z *= (R - m) / d; } return [x, z]; };

  w.addGrass = (x, z, amt = 0.35) => { [x, z] = edge(x, z); const g = { id: NEXT++, x, z, amt, max: 1 }; w.grass.push(g); emit("plant", { x, z }); return g; };
  w.addAnimal = (kind, x, z, energy = 70) => {
    const k = KINDS[kind]; if (w.animals.filter(a => a.kind === kind).length >= k.cap) { emit("full", { kind }); return null; }
    [x, z] = edge(x, z); const a = { id: NEXT++, kind, x, z, y: kind === "hawk" ? 7 : 0, yaw: rnd(0, 6.28), energy, tx: x, tz: z, wait: 0, cd: rnd(4, k.breedCd || 10), bite: 0, state: "wander", dive: 0 };
    w.animals.push(a); emit("arrive", { kind, x, z }); return a;
  };
  w.sendAway = kind => { const list = w.animals.filter(a => a.kind === kind); list.forEach(a => emit("leave", { kind, x: a.x, z: a.z, why: "sent" })); w.away[kind] += list.length; w.animals = w.animals.filter(a => a.kind !== kind); return list.length; };
  w.count = kind => w.animals.filter(a => a.kind === kind).length;
  w.grassTotal = () => w.grass.reduce((s, g) => s + g.amt, 0);
  w.grassPatches = () => w.grass.filter(g => g.amt > 0.2).length;
  w.near = (list, p, d = 1e9) => { let best = null, bd = d; for (const o of list) { const e = dist(o, p); if (e < bd) { bd = e; best = o; } } return best; };
  w.chain = () => {            // which food chains are alive right now
    const c = []; const has = k => w.count(k) > 0;
    if (w.grassPatches() && has("rabbit")) c.push(has("fox") ? ["grass", "rabbit", "fox"] : ["grass", "rabbit"]);
    if (w.grassPatches() && has("mouse")) c.push(has("hawk") ? ["grass", "mouse", "hawk"] : ["grass", "mouse"]);
    return c;
  };

  w.step = dt => {
    dt = Math.min(dt, 0.25); w.t += dt;
    for (const g of w.grass) g.amt = Math.min(g.max, g.amt + 0.028 * dt);
    const gone = [];
    for (const a of w.animals) {
      const k = KINDS[a.kind]; a.energy -= k.decay * dt; a.cd -= dt; a.bite -= dt;
      let tx = a.tx, tz = a.tz, sp = k.speed, mode = "wander";
      if (a.player) { continue; }
      if (k.isHerb) {
        const foe = w.animals.find(o => o.kind === k.fearOf && dist(o, a) < (o.player ? 6 : k.fearDist));
        if (foe) { const dx = a.x - foe.x, dz = a.z - foe.z, d = Math.hypot(dx, dz) || 1; tx = a.x + dx / d * 8; tz = a.z + dz / d * 8; sp = foe.player ? k.flee * .55 : k.flee; mode = "flee"; }
        else if (a.energy < 92) {
          const g = w.near(w.grass.filter(q => q.amt > 0.12), a, 40);
          if (g) { tx = g.x; tz = g.z; mode = "seek"; if (dist(g, a) < 1) { mode = "eat"; sp = 0; g.amt = Math.max(0, g.amt - k.bite * dt); a.energy = Math.min(100, a.energy + k.gain * dt); if (a.bite <= 0) { a.bite = 0.9; emit("eat", { from: "grass", to: a.kind, x: g.x, z: g.z, ax: a.x, az: a.z }); } } }
        }
        if (a.energy >= k.breedAt && a.cd <= 0 && w.count(a.kind) < k.cap) { a.cd = k.breedCd; a.energy -= 34; const b = w.addAnimal(a.kind, a.x + rnd(-1.5, 1.5), a.z + rnd(-1.5, 1.5), 55); if (b) emit("baby", { kind: a.kind, x: a.x, z: a.z }); }
      } else {
        const prey = w.animals.filter(o => o.kind === k.eats);
        if (a.energy < k.hungry && prey.length) {
          const p = w.near(prey, a, k.sight);
          if (p) { tx = p.x; tz = p.z; mode = "hunt"; if (a.kind === "hawk") { a.state = "dive"; }
            if (dist(p, a) < k.reach) { p.dead = true; a.energy = Math.min(100, a.energy + k.gain); w.eaten[p.kind]++; emit("catch", { from: p.kind, to: a.kind, x: p.x, z: p.z, ax: a.x, az: a.z, ay: a.y }); } }
        }
        if (mode === "wander" && a.kind === "hawk") a.state = "circle";
      }
      if (mode === "wander") { a.wait -= dt; if (a.wait <= 0 || Math.hypot(a.tx - a.x, a.tz - a.z) < 1) { const r = a.kind === "hawk" ? 16 : 7; const ang = rnd(0, 6.28); [a.tx, a.tz] = edge(a.x + Math.cos(ang) * rnd(3, r), a.z + Math.sin(ang) * rnd(3, r), 2); a.wait = rnd(1.5, 4.5); } tx = a.tx; tz = a.tz; sp *= 0.45; }
      const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
      if (d > 0.15 && sp > 0) { const s = Math.min(d, sp * dt); a.x += dx / d * s; a.z += dz / d * s; const want = Math.atan2(dx, dz); let dy = want - a.yaw; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283; a.yaw += dy * Math.min(1, dt * 8); }
      [a.x, a.z] = edge(a.x, a.z, 0.8); a.mode = mode;
      if (a.kind === "hawk") { const goal = mode === "hunt" ? 1.2 : 7 + Math.sin(w.t * .7 + a.id) * 1.2; a.y += (goal - a.y) * Math.min(1, dt * 2.2); }
      if (a.energy <= 0) { gone.push(a); }
    }
    for (const a of gone) { emit("leave", { kind: a.kind, x: a.x, z: a.z, why: "hungry" }); w.away[a.kind]++; }
    w.animals = w.animals.filter(a => !a.dead && !gone.includes(a));
  };
  w.drain = () => { const e = w.events; w.events = []; return e; };
  return w;
}

export function startingMeadow(w) {
  [[-8, -6], [6, -9], [10, 5], [-5, 9], [0, 0], [-12, 2]].forEach(([x, z]) => w.addGrass(x, z, 0.7));
  w.addAnimal("rabbit", -3, 3, 65); w.addAnimal("rabbit", 4, -3, 60); w.addAnimal("mouse", 8, 2, 65); w.addAnimal("mouse", -9, -2, 60);
  w.drain();
}
