/* Body Detectives - real 3D models dressing the world (Kenney Cube Pets + Nature Kit, CC0, see models/credits.json).
   Trees, rocks, bushes, flowers and mushrooms scattered around, plus animated animals that wander, graze,
   fly and swim. Loaded after the scene is up, so the page never waits for them. Display only. */
import { loadModel, cloneModel } from "../../../../engine/game/assets.js?v=22";

const U = p => new URL("./models/" + p, import.meta.url).href;

export async function dressWorld({ THREE, scene, FARM_POS, reduced, avoid }) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const live = [];
  const nat = async n => loadModel(U("nature/" + n + ".glb"));
  const put = (m, x, z, s, ry = rnd(0, 6.28), y = 0) => { const o = m.scene.clone(); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; scene.add(o); return o; };
  const free = (x, z, pad = 0) => !avoid(x, z, pad);

  /* ---------- nature ---------- */
  try {
    const names = ["tree_detailed", "tree_default", "tree_cone", "tree_fat", "tree_detailed_dark", "tree_cone_dark", "tree_default_fall"];
    const trees = await Promise.all(names.map(nat));
    const [rA, rC, rE, tA, tC, tE, sA, bushL, bushD, bush, fP, fR, fY, fY2, mush, grass, lily, log] = await Promise.all(
      ["rock_largeA", "rock_largeC", "rock_largeE", "rock_tallA", "rock_tallC", "rock_tallE", "stone_tallA", "plant_bushLarge", "plant_bushDetailed", "plant_bush",
        "flower_purpleA", "flower_redA", "flower_yellowA", "flower_yellowB", "mushroom_redGroup", "grass_large", "lily_large", "log_large"].map(nat));
    let n = 0;
    for (let i = 0; i < 400 && n < 150; i++) { const a = rnd(0, 6.28), r = rnd(22, 108), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, 4)) continue;
      put(trees[(Math.random() * trees.length) | 0], x, z, rnd(3.2, 5.5)); n++; }
    /* forest clumps for a denser wood */
    [[30, -70], [-20, -75], [70, 40], [-30, 60], [90, -20]].forEach(([cx, cz]) => { for (let i = 0; i < 14; i++) { const x = cx + rnd(-12, 12), z = cz + rnd(-12, 12); if (free(x, z, 3)) put(trees[i % 3 ? 4 : 5], x, z, rnd(3.5, 6)); } });
    const rocks = [rA, rC, rE, tA, tC, tE, sA];
    for (let i = 0; i < 80; i++) { const a = rnd(0, 6.28), r = rnd(18, 105), x = Math.cos(a) * r, z = Math.sin(a) * r; if (free(x, z, 2)) put(rocks[i % rocks.length], x, z, rnd(2, 5)); }
    const small = [bushL, bushD, bush, fP, fR, fY, fY2, mush, grass, grass, fY, fP];
    for (let i = 0; i < 360; i++) { const a = rnd(0, 6.28), r = rnd(13, 70), x = Math.cos(a) * r, z = Math.sin(a) * r; if (free(x, z, .5)) put(small[i % small.length], x, z, rnd(1.6, 3.2)); }
    /* flower beds around the trio plaza */
    for (let i = 0; i < 70; i++) { const a = rnd(3.3, 6.1), r = rnd(23, 27), x = Math.cos(a) * r, z = Math.sin(a) * r + 5; put([fP, fR, fY, fY2][i % 4], x, z, rnd(2, 3)); }
    /* lilies on the classes pond */
    for (let i = 0; i < 6; i++) put(lily, rnd(-2.6, 2.6), -34 + rnd(-2.5, 2.5), 2.4, rnd(0, 6), .06);
    for (let i = 0; i < 4; i++) put(log, 40 + rnd(-30, 30), rnd(-60, 60), 3);
  } catch (e) { console.warn("nature models", e); }

  /* ---------- animals ---------- */
  const pet = async n => loadModel(U("pets/animal-" + n + ".glb"));
  const herd = [
    { n: "bunny", c: 5, s: 1.3, zone: [-30, 28, 8], sp: 1.6 }, { n: "chick", c: 4, s: 1.1, zone: [-26, 14, 5], sp: 1.1 },
    { n: "dog", c: 1, s: 1.8, zone: [24, 26, 6], sp: 2.4 }, { n: "deer", c: 4, s: 2, zone: [30, -60, 18], sp: 2 },
    { n: "fox", c: 2, s: 1.9, zone: [-25, -60, 16], sp: 2.6 }, { n: "beaver", c: 2, s: 1.5, zone: [FARM_POS.x - 12, FARM_POS.z + 15, 6], sp: 1.2 },
    { n: "cow", c: 4, s: 1.6, zone: [FARM_POS.x + 10, FARM_POS.z - 11.5, 6.5], sp: .9 }, { n: "pig", c: 3, s: 1.3, zone: [FARM_POS.x - 4, FARM_POS.z - 20, 5], sp: 1.1 },
    { n: "deer", c: 3, s: 2, zone: [75, 10, 15], sp: 2 }, { n: "bunny", c: 4, s: 1.3, zone: [66, -22, 10], sp: 1.6 },
  ];
  for (const h of herd) {
    let m; try { m = await pet(h.n); } catch (e) { continue; }
    for (let i = 0; i < h.c; i++) { const a = cloneModel(m); const [cx, cz, r] = h.zone;
      a.root.scale.setScalar(h.s); a.root.position.set(cx + rnd(-r, r) * .7, 0, cz + rnd(-r, r) * .7); scene.add(a.root);
      const w = { a, cx, cz, r, sp: h.sp, tx: 0, tz: 0, wait: rnd(0, 4), face: rnd(0, 6) }; w.tx = a.root.position.x; w.tz = a.root.position.z; a.play("idle"); live.push({ kind: "walk", w }); }
  }
  /* flyers: parrots and bees circling */
  for (const [n, c, s, cx, cz, rr, yy] of [["parrot", 4, 1.4, 0, 0, 24, 11], ["parrot", 3, 1.4, FARM_POS.x, FARM_POS.z, 20, 13], ["bee", 4, .35, 30, 22, 6, 2.2], ["bee", 3, .35, FARM_POS.x + 10, FARM_POS.z + 2, 5, 1.8]]) {
    let m; try { m = await pet(n); } catch (e) { continue; }
    for (let i = 0; i < c; i++) { const a = cloneModel(m); a.root.scale.setScalar(s); scene.add(a.root); a.play("run") || a.play("walk");
      live.push({ kind: "fly", a, cx, cz, r: rr * rnd(.7, 1.1), y: yy + rnd(-1, 2), t: rnd(0, 6), sp: rnd(.25, .45) * (n === "bee" ? 2.4 : 1) }); }
  }
  /* fish swimming in the classes pond */
  try { const m = await pet("fish"); for (let i = 0; i < 3; i++) { const a = cloneModel(m); a.root.scale.setScalar(.8); scene.add(a.root); a.play("walk"); live.push({ kind: "swim", a, cx: 0, cz: -34, r: rnd(1.5, 3), t: rnd(0, 6), sp: rnd(.5, .9) }); } } catch (e) {}

  return {
    update(dt, tm) {
      const rd = reduced();
      for (const L of live) {
        if (L.kind === "walk") { const w = L.w, p = w.a.root.position;
          if (rd) { w.a.play("idle"); w.a.update(dt); continue; }
          const dx = w.tx - p.x, dz = w.tz - p.z, d = Math.hypot(dx, dz);
          if (d < .3) { w.wait -= dt; w.a.play(w.eat ? "eat" : "idle"); if (w.wait <= 0) { w.tx = w.cx + rnd(-w.r, w.r); w.tz = w.cz + rnd(-w.r, w.r); w.wait = rnd(2, 6); w.eat = Math.random() < .5; } }
          else { const st = Math.min(d, w.sp * dt); p.x += dx / d * st; p.z += dz / d * st; const t = Math.atan2(dx, dz); let df = t - w.face; df = Math.atan2(Math.sin(df), Math.cos(df)); w.face += df * Math.min(1, dt * 6); w.a.root.rotation.y = w.face; w.a.play(w.sp > 2 ? "run" : "walk"); }
          w.a.update(dt); }
        else { if (!rd) L.t += dt * L.sp; const x = L.cx + Math.cos(L.t) * L.r, z = L.cz + Math.sin(L.t) * L.r;
          L.a.root.position.set(x, L.kind === "swim" ? -.15 : L.y + Math.sin(L.t * 3) * .5, z); L.a.root.rotation.y = -L.t; L.a.update(dt); }
      }
    },
  };
}
