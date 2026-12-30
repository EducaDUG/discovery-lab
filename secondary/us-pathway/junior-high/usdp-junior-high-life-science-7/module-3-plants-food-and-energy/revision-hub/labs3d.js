/* 3D scenes of the Plants Revision Hub (vendored Three.js). Each has a text equivalent on the page. */
import { stage, bench, C, M, T3, tex, speckle, labelSprite, glowTexture } from "../../../../../../engine/hub/stage3d.js?v=2";
import { L, reduced } from "../../../../../../engine/hub/hub.js?v=4";

const rnd = (a, b) => a + Math.random() * (b - a);
const ball = (r, mat) => new T3.Mesh(new T3.SphereGeometry(r, 24, 18), mat);
const cyl = (a, b, h, mat, s = 20) => new T3.Mesh(new T3.CylinderGeometry(a, b, h, s), mat);
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
function tag(text, color, x, y, z, parent, k = 0.75) { const s = labelSprite(T3, text, color); s.position.set(x, y, z); s.scale.multiplyScalar(k); s.material.depthTest = false; s.renderOrder = 9; parent.add(s); return s; }
const tube = (pts, r, mat) => new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(p => new T3.Vector3(...p))), 40, r, 8), mat);

/* a leaf blade with a bent midrib, textured with veins */
export function leafGeo(len = 1.2, wid = 0.55) {
  const g = new T3.PlaneGeometry(len, wid * 2, 24, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), u = x / len + 0.5;
    const w = Math.sin(Math.PI * Math.min(0.98, u * 0.92 + 0.04));
    p.setXYZ(i, x + len / 2, Math.abs(y / wid) * 0.12 - u * u * 0.18, (y) * w);
  }
  g.computeVertexNormals(); return g;
}
export const leafTex = (base = "#3fa95a", vein = "#d8f7a8") => tex((x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) { x.fillStyle = i % 2 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.08)"; x.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  x.strokeStyle = vein; x.lineCap = "round"; x.lineWidth = 5; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  x.lineWidth = 2; for (let i = 1; i < 8; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(i * w / 9, h / 2); x.quadraticCurveTo(i * w / 9 + 14, h / 2 + s * h * 0.22, i * w / 9 + 34, h / 2 + s * h * 0.42); x.stroke(); }
}, 256, 128);
const leafMat = () => M("#ffffff", { map: leafTex(), side: T3.DoubleSide, roughness: 0.55 });
export function leaf(mat, len, wid) { const m = new T3.Mesh(leafGeo(len, wid), mat); m.castShadow = true; return m; }

/* a pot of seedlings that can grow (0..1) */
function pot(color = "#c9704a") {
  const g = new T3.Group();
  const body = cyl(0.75, 0.55, 0.8, M(color, { roughness: 0.8 })); body.position.y = 0.4; g.add(body);
  const rim = new T3.Mesh(new T3.TorusGeometry(0.75, 0.08, 10, 32), M(color)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.8; g.add(rim);
  const soil = cyl(0.72, 0.72, 0.08, M("#3b2a1c", { map: speckle("#3b2a1c", "#241a10", "#5a432c") })); soil.position.y = 0.79; g.add(soil);
  return shadow(g);
}
export function plantlet(n = 6, spread = 0.9) {
  const g = new T3.Group(), mat = leafMat();
  g.add(tube([[0, 0, 0], [0.04, 0.5, 0.02], [0, 1.15, 0]], 0.04, M("#6fbf4a")));
  for (let i = 0; i < n; i++) { const l = leaf(mat, spread * (1 - i * 0.06), spread * 0.28); l.position.y = 0.25 + i * (0.9 / n); l.rotation.y = i * 2.4; l.rotation.z = 0.35; g.add(l); }
  return g;
}

/* hero: a seed on a stand beside a giant sequoia */
export function heroScene(host) {
  return stage(host, { cam: [0, 3.4, 10.5], target: [0, 2.6, 0], fov: 40, wide: 1.15 }, (S, sc) => {
    const dust = bench(sc, "#123029", 7);
    const bark = tex((x, w, h) => { x.fillStyle = "#8a4527"; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.strokeStyle = i % 2 ? "#5b2b17" : "#b4643a"; x.lineWidth = rnd(1, 5); const u = Math.random() * w; x.beginPath(); x.moveTo(u, 0); x.bezierCurveTo(u + rnd(-9, 9), h / 3, u + rnd(-9, 9), h * 0.66, u + rnd(-7, 7), h); x.stroke(); } }, 256, 256, 1);
    const tree = new T3.Group(); tree.position.set(1.6, 0, -0.6);
    const trunk = cyl(0.55, 0.95, 5.2, M("#ffffff", { map: bark, roughness: 0.95 }), 36); trunk.position.y = 2.6; tree.add(trunk);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = cyl(0.1, 0.34, 1.1, M("#7a3b20"), 10); r.position.set(Math.cos(a) * 0.85, 0.18, Math.sin(a) * 0.85); r.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15); tree.add(r); }
    const green = ["#2f8f5b", "#247a4d", "#3da86a"].map(c => M(c, { flatShading: true, roughness: 0.8 }));
    for (let i = 0; i < 46; i++) { const k = i / 46, b = new T3.Mesh(new T3.IcosahedronGeometry(rnd(0.34, 0.6) * (1.25 - k * 0.55), 1), green[i % 3]); const a = i * 2.39, rr = (1.55 - k * 1.3) * rnd(0.6, 1.05); b.position.set(Math.cos(a) * rr, 3.1 + k * 3.1, Math.sin(a) * rr); b.scale.y = 0.62; tree.add(b); }
    sc.add(shadow(tree));
    const stand = cyl(0.55, 0.7, 1.1, M("#d9d2c0", { roughness: 0.7 })); stand.position.set(-1.8, 0.55, 1); sc.add(shadow(stand));
    const seed = ball(0.22, M("#d9a15b", { roughness: 0.4 })); seed.scale.set(1.5, 0.55, 1); seed.position.set(-1.8, 1.55, 1); sc.add(shadow(seed));
    const ring = new T3.Mesh(new T3.TorusGeometry(0.5, 0.025, 8, 60), M("#ffc45c", { emissive: C("#8a5a10") })); ring.position.copy(seed.position); sc.add(ring);
    tag(L("seed", "semilla"), "#ffe0a8", -1.8, 2.35, 1, sc); tag(L("giant sequoia", "secuoya gigante"), "#c9ffd8", -0.2, 5.6, 0.6, sc, 0.95);
    /* carbon dioxide drifting from the air into the crown */
    const co2 = []; for (let i = 0; i < 22; i++) { const m = new T3.Group(), c = ball(0.07, M("#3a4350")), a = ball(0.055, M("#ff6b6b")), b = a.clone(); a.position.x = 0.11; b.position.x = -0.11; m.add(c, a, b); m.userData = { p: Math.random() }; sc.add(m); co2.push(m); }
    S.tick = (dt, t) => {
      dust.rotation.y = t * 0.03;
      ring.rotation.x = t * 0.9; ring.rotation.y = t * 0.6; seed.position.y = 1.55 + Math.sin(t * 1.6) * 0.07;
      co2.forEach((m, i) => { const u = (m.userData.p + (reduced() ? 0 : t * 0.07)) % 1; m.position.set(-3.6 + u * 5.2, 3.2 + Math.sin(i * 1.7) * 1.6 + u * 0.6, 1.6 - u * 2.2 + Math.cos(i) * 0.4); m.rotation.z = t + i; m.scale.setScalar(u > 0.92 ? (1 - u) * 12 : 1); });
    };
  });
}

/* lesson 1: three matched seed trays. state: [{water, warm}] ; grow(day) animates roots and shoots */
export function trayScene(host) {
  let day = 0, shown = 0;
  const trays = [];
  const DEF = [[true, 22, "A"], [false, 22, "B"], [true, 8, "C"]];
  const S = stage(host, { cam: [0, 5, 6.4], target: [0, 0.4, 0], fov: 40, wide: 1.25 }, (S, sc) => {
    bench(sc, "#17302b");
    DEF.forEach(([wet, temp, id], k) => {
      const g = new T3.Group(); g.position.x = (k - 1) * 2.7; sc.add(g);
      const rim = M("#31414f", { roughness: 0.5 });
      [[0, 0.02, 0, 2.3, 0.08, 1.9], [0, 0.22, 0.95, 2.3, 0.4, 0.08], [0, 0.22, -0.95, 2.3, 0.4, 0.08], [1.15, 0.22, 0, 0.08, 0.4, 1.9], [-1.15, 0.22, 0, 0.08, 0.4, 1.9]].forEach(b => { const m = new T3.Mesh(new T3.BoxGeometry(b[3], b[4], b[5]), rim); m.position.set(b[0], b[1], b[2]); g.add(m); });
      const soil = new T3.Mesh(new T3.BoxGeometry(2.2, 0.22, 1.8), M(wet ? "#2e2015" : "#a2815a", { map: wet ? speckle("#3a2a1a", "#22180e", "#56412c") : speckle("#ab8a63", "#8d6f4c", "#c7a67c"), roughness: wet ? 0.35 : 1 })); soil.position.y = 0.16; g.add(soil);
      const seeds = [];
      for (let i = 0; i < 12; i++) {
        const s = new T3.Group(); s.position.set((i % 4 - 1.5) * 0.5, 0.33, (Math.floor(i / 4) - 1) * 0.52);
        const coat = ball(0.11, M("#e0b274", { roughness: 0.4 })); coat.scale.set(1.45, 0.7, 1); s.add(coat);
        const root = tube([[0.12, 0, 0], [0.24, -0.02, 0.02], [0.28, -0.09, 0.05]], 0.028, M("#fff6e0")); root.scale.setScalar(0.001); s.add(root);
        const shoot = new T3.Group(); shoot.add(tube([[0, 0, 0], [-0.03, 0.2, 0], [0, 0.36, 0]], 0.025, M("#9be06a"))); const lm = leafMat();
        [0, Math.PI].forEach(a => { const l = leaf(lm, 0.26, 0.09); l.position.y = 0.36; l.rotation.y = a; l.rotation.z = 0.3; shoot.add(l); }); shoot.scale.setScalar(0.001); s.add(shoot);
        s.userData = { coat, root, shoot, late: rnd(0, 1.3) }; shadow(s); g.add(s); seeds.push(s);
      }
      tag(`${id}: ${wet ? L("wet", "mojada") : L("dry", "seca")}, ${temp} °C`, wet ? "#b8ecff" : "#ffe0a8", 0, 1.45, -0.6, g, 0.9);
      trays.push({ wet, temp, seeds });
    });
    S.tick = dt => {
      shown += (day - shown) * Math.min(1, dt * 2);
      trays.forEach(tr => tr.seeds.forEach((s, i) => {
        const u = s.userData, speed = !tr.wet ? 0 : tr.temp < 15 ? 0.22 : 1;
        const age = shown * speed - u.late * 0.6;
        const swell = tr.wet ? 1 + Math.min(1, shown) * 0.22 : 1; u.coat.scale.set(1.45 * swell, 0.7 * swell, swell);
        u.root.scale.setScalar(Math.max(0.001, Math.min(1, age - 0.6)));
        u.shoot.scale.setScalar(Math.max(0.001, Math.min(1, (age - 2) / 2)));
      }));
    };
  });
  const count = d => trays.map(tr => tr.seeds.filter(s => (tr.wet ? (d * (tr.temp < 15 ? 0.22 : 1) - s.userData.late * 0.6) > 0.8 : false)).length);
  return S && { setDay: d => (day = d), count };
}

/* lesson 2: a whole plant with peel-away layers */
export function plantScene(host) {
  let layers = {}, flow = [];
  const S = stage(host, { cam: [0, 2.6, 7.4], target: [0, 1.9, 0], fov: 40, wide: 1 }, (S, sc) => {
    bench(sc, "#14283a", 4);
    const g = new T3.Group(); sc.add(g);
    const soil = new T3.Mesh(new T3.CylinderGeometry(1.7, 1.7, 1.1, 40, 1, true, Math.PI * 0.5, Math.PI), M("#7a5636", { map: speckle("#4a3422", "#2b1d11", "#6b4e33", 3), side: T3.DoubleSide, roughness: 1 })); soil.position.y = 0.55; g.add(soil);
    const roots = new T3.Group(); g.add(roots); const rm = M("#f1e2c6");
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, r = rnd(0.5, 1.25); roots.add(tube([[0, 1.1, 0], [Math.cos(a) * r * 0.45, 0.75, Math.sin(a) * r * 0.45], [Math.cos(a) * r, rnd(0.08, 0.4), Math.sin(a) * r]], 0.035, rm)); }
    const hairs = new T3.Group(); roots.add(hairs);
    roots.children.slice(0, 9).forEach(t => { const curve = t.geometry.parameters.path; for (let k = 0; k < 26; k++) { const p = curve.getPoint(rnd(0.35, 0.98)); const h = cyl(0.006, 0.006, 0.2, rm, 5); h.position.copy(p); h.rotation.set(rnd(-1.6, 1.6), 0, rnd(-1.6, 1.6)); hairs.add(h); } });
    const stem = cyl(0.13, 0.18, 2.5, M("#7ccf5a", { transparent: true, opacity: 0.55, depthWrite: false })); stem.position.y = 2.3; g.add(stem);
    const leaves = new T3.Group(); g.add(leaves); const lm = leafMat();
    const spots = [[1.8, 0], [2.3, 2.3], [2.75, 4.5], [3.25, 1.2], [3.55, 3.7]];
    spots.forEach(([y, a], i) => { const l = leaf(lm, 1.35 - i * 0.1, 0.45); l.position.y = y; l.rotation.y = a; l.rotation.z = 0.22; leaves.add(l); });
    const fruit = ball(0.26, M("#ff5a4f", { roughness: 0.25 })); fruit.position.set(-0.55, 2.0, 0.45); leaves.add(fruit);
    leaves.add(tube([[0, 2.45, 0], [-0.35, 2.4, 0.3], [-0.55, 2.22, 0.45]], 0.035, M("#6fbf4a")));
    const xylem = new T3.Group(), phloem = new T3.Group(); g.add(xylem, phloem);
    const xm = M("#3aa7ff", { emissive: C("#0d4a80") }), pm = M("#ffb02e", { emissive: C("#7a4a00") });
    const paths = [];
    spots.forEach(([y, a], i) => {
      const dx = Math.cos(a), dz = -Math.sin(a), len = 1.1 - i * 0.08;
      const x = [[-0.055, 0.9, 0], [-0.055, y - 0.1, 0], [dx * 0.1, y + 0.02, dz * 0.1], [dx * len, y + 0.06, dz * len]];
      xylem.add(tube(x, 0.028, xm)); paths.push({ kind: "x", c: new T3.CatmullRomCurve3(x.map(p => new T3.Vector3(...p))) });
      const ph = [[dx * len * 0.85, y + 0.11, dz * len * 0.85], [dx * 0.12, y + 0.07, dz * 0.12], [0.06, y - 0.15, 0.02], [0.055, 1.5, 0], [0.4, 0.5, 0.25]];
      phloem.add(tube(ph, 0.022, pm)); paths.push({ kind: "p", c: new T3.CatmullRomCurve3(ph.map(p => new T3.Vector3(...p))) });
    });
    const toFruit = [[0.9, 2.82, 0.55], [0.06, 2.5, 0.05], [-0.35, 2.4, 0.3], [-0.55, 2.15, 0.45]];
    phloem.add(tube(toFruit, 0.022, pm)); paths.push({ kind: "p", c: new T3.CatmullRomCurve3(toFruit.map(p => new T3.Vector3(...p))) });
    paths.forEach(p => { for (let k = 0; k < 4; k++) { const d = ball(0.05, p.kind === "x" ? M("#bfe6ff", { emissive: C("#2b7fc4") }) : M("#ffe3a0", { emissive: C("#a86a00") })); d.userData = { p, o: k / 4 }; (p.kind === "x" ? xylem : phloem).add(d); flow.push(d); } });
    layers = { roots, hairs, stem, leaves, xylem, phloem };
    tag(L("root hairs", "pelos radicales"), "#fff1d6", 1.5, 0.35, 0.9, roots, 0.7);
    tag(L("fruit: a sink", "fruto: sumidero"), "#ffd2cc", -1.25, 1.75, 0.6, leaves, 0.7);
    tag(L("leaf: a source", "hoja: fuente"), "#d5ffb0", 1.5, 3.55, 0.3, leaves, 0.7);
    S.tick = (dt, t) => flow.forEach(d => d.position.copy(d.userData.p.c.getPoint(((reduced() ? 0 : t * 0.16) + d.userData.o) % 1)));
  });
  return S && { show: (k, on) => { if (layers[k]) layers[k].visible = on; } };
}

/* lesson 3: follow one carbon atom from air to wood */
export function carbonScene(host) {
  let stageNo = 0, atom, o1, o2, glc, chain, ray;
  const POS = [[-3.4, 3.4, 0], [-0.9, 2.5, 0.4], [-0.2, 2.45, 0.5], [2.35, 1.6, 0.9]];
  const S = stage(host, { cam: [0, 3, 8.6], target: [0, 2.1, 0], fov: 40, wide: 1.55 }, (S, sc) => {
    bench(sc, "#14283a");
    const sun = ball(0.45, M("#ffd166", { emissive: C("#ffae00") })); sun.position.set(-3.2, 5, -1.5); sc.add(sun);
    const halo = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, "255,200,90"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); halo.scale.set(3, 3, 1); halo.position.copy(sun.position); sc.add(halo);
    ray = []; for (let i = 0; i < 9; i++) { const d = cyl(0.025, 0.025, 0.2, M("#ffd166", { emissive: C("#ffae00") }), 6); d.userData.o = i / 9; sc.add(d); ray.push(d); }
    const big = leaf(leafMat(), 3.4, 1.35); big.position.set(-1.9, 2.1, 0); big.rotation.x = 0.5; sc.add(big);
    const stem = tube([[1.45, 2.0, 0], [2.2, 1.5, 0], [2.6, 0.1, 0]], 0.1, M("#6fbf4a")); sc.add(stem);
    const ringTex = tex((x, w, h) => { x.fillStyle = "#c98f55"; x.fillRect(0, 0, w, h); x.strokeStyle = "#8a5228"; for (let r = 8; r < 64; r += 9) { x.lineWidth = 3; x.beginPath(); x.arc(64, 64, r, 0, 7); x.stroke(); } });
    const log = new T3.Mesh(new T3.CylinderGeometry(1.05, 1.05, 0.9, 40), [M("#7a3b20", { roughness: 0.95 }), M("#ffffff", { map: ringTex }), M("#ffffff", { map: ringTex })]); log.rotation.x = Math.PI / 2 - 0.25; log.position.set(3, 1.05, 0); sc.add(shadow(log));
    atom = new T3.Group(); atom.add(ball(0.19, M("#1d2430", { emissive: C("#3a2a00"), roughness: 0.3 })));
    const halo2 = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, "255,210,90"), transparent: true, depthWrite: false, depthTest: false, blending: T3.AdditiveBlending })); halo2.scale.set(1.4, 1.4, 1); atom.add(halo2);
    o1 = ball(0.16, M("#ff5d5d")); o2 = o1.clone(); o1.position.x = 0.31; o2.position.x = -0.31; atom.add(o1, o2); atom.position.set(...POS[0]); sc.add(atom);
    const hex = (cx, mat) => { const g = new T3.Group(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = ball(0.12, mat); b.position.set(cx + Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0); g.add(b); const n = ball(0.05, M("#eef3f7")); n.position.set(cx + Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0); g.add(n); } return g; };
    glc = hex(0, M("#3a4350")); glc.position.set(-0.55, 2.75, 0.5); sc.add(glc);
    chain = new T3.Group(); [-0.9, 0, 0.9].forEach(x => chain.add(hex(x, M("#3a4350")))); chain.position.set(2.6, 2.5, 0.8); chain.scale.setScalar(0.75); sc.add(chain);
    tag(L("air", "aire"), "#dff3ff", -3.4, 4.2, 0, sc); tag(L("leaf", "hoja"), "#d5ffb0", -1.4, 1.1, 1, sc); tag(L("wood", "madera"), "#ffd9a8", 3, -0.05, 1.3, sc);
    tag(L("dashed = energy", "discontinua = energía"), "#ffe0a8", -1.4, 4.9, -0.8, sc, 0.9);
    S.tick = (dt, t) => {
      const goal = new T3.Vector3(...POS[stageNo]); atom.position.lerp(goal, Math.min(1, dt * 2.2)); atom.position.y += Math.sin(t * 2) * 0.004;
      atom.rotation.y = t * 0.7;
      const free = stageNo < 2; o1.visible = o2.visible = free;
      glc.visible = stageNo === 2; glc.rotation.z = t * 0.4; chain.visible = stageNo === 3; chain.rotation.y = Math.sin(t * 0.6) * 0.3;
      ray.forEach(d => { const u = (d.userData.o + (reduced() ? 0 : t * 0.25)) % 1; d.position.set(-3.2 + u * 2.2, 5 - u * 2.6, -1.5 + u * 1.8); d.rotation.z = 0.7; });
    };
  });
  return S && { go: i => (stageNo = i) };
}
/* lesson 4: one leaf, gas particles in and out. rate(inRate, outRate, light) */
export function exchangeScene(host) {
  let rin = 8, rout = 3, light = 1, sun, halo, amb = [];
  const S = stage(host, { cam: [0, 2.6, 6.6], target: [0, 1.6, 0], fov: 42, wide: 1.4 }, (S, sc) => {
    bench(sc, "#14283a");
    const big = leaf(leafMat(), 3.6, 1.5); big.position.set(-1.8, 1.5, 0); big.rotation.x = 0.62; sc.add(big);
    sun = ball(0.4, M("#ffd166", { emissive: C("#ffae00") })); sun.position.set(2.6, 3.6, -1); sc.add(sun);
    halo = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, "255,200,90"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); halo.scale.set(2.8, 2.8, 1); halo.position.copy(sun.position); sc.add(halo);
    const make = (kind, i) => { const d = ball(0.11, kind ? M("#ff9d7a", { emissive: C("#70230a") }) : M("#7fe8ff", { emissive: C("#0a5870") })); d.userData = { kind, i, o: Math.random() }; sc.add(d); amb.push(d); };
    for (let i = 0; i < 12; i++) { make(0, i); make(1, i); }
    tag(L("CO₂ in (photosynthesis)", "CO₂ entra (fotosíntesis)"), "#b8ecff", -2.1, 3.3, 0, sc, 0.95);
    tag(L("CO₂ out (respiration)", "CO₂ sale (respiración)"), "#ffd2c2", 1.9, 0.5, 1.2, sc, 0.95);
    S.tick = (dt, t) => {
      sun.visible = halo.visible = light > 0.02; sun.scale.setScalar(0.4 + light * 0.6); halo.scale.setScalar(1 + light * 2);
      amb.forEach(d => {
        const u = d.userData, n = u.kind ? rout : rin; d.visible = u.i < n;
        const k = (u.o + (reduced() ? 0 : t * 0.22)) % 1, z = Math.sin(u.i * 2.1) * 0.8;
        if (!u.kind) d.position.set(-3.6 + k * 3.2, 3.4 - k * 1.8 + Math.sin(u.i) * 0.3, z);
        else d.position.set(0.1 + k * 3.2, 1.5 - k * 1.1 + Math.sin(u.i) * 0.2, z + k * 0.6);
      });
    };
  });
  return S && { set: (i, o, l) => { rin = i; rout = o; light = l; } };
}

/* lesson 6: the greenhouse the student designs. set({lamp 0..3, shade bool, water 0..1, growth 0..1, warm bool}) */
export function greenhouseScene(host) {
  let st = { lamp: 2, shade: false, water: 0.6, growth: 0.5 }, plants = [], bulb, glow, cloth, drops = [], shownG = 0.3;
  const S = stage(host, { cam: [3.6, 3.8, 7.4], target: [0, 1.4, 0], fov: 40, wide: 1.45 }, (S, sc) => {
    bench(sc, "#17302b");
    const frame = M("#dfe9ef", { metalness: 0.6, roughness: 0.3 });
    [[-2.4, -1.4], [2.4, -1.4], [-2.4, 1.4], [2.4, 1.4]].forEach(([x, z]) => { const p = cyl(0.05, 0.05, 3, frame, 10); p.position.set(x, 1.5, z); sc.add(p); });
    [-1.4, 1.4].forEach(z => { sc.add(tube([[-2.4, 3, z], [0, 3.9, z], [2.4, 3, z]], 0.045, frame)); });
    sc.add(tube([[0, 3.9, -1.4], [0, 3.9, 1.4]], 0.045, frame));
    const glass = M("#bfe9ff", { transparent: true, opacity: 0.1, depthWrite: false, side: T3.DoubleSide, roughness: 0.1 });
    [-1, 1].forEach(s => { const roof = new T3.Mesh(new T3.PlaneGeometry(2.57, 2.8), glass); roof.position.set(s * 1.2, 3.45, 0); roof.rotation.set(-Math.PI / 2, 0, 0); roof.rotateY(-s * 0.36); sc.add(roof); });
    const table = new T3.Mesh(new T3.BoxGeometry(4.4, 0.14, 1.9), M("#8a5a36", { roughness: 0.8 })); table.position.y = 0.55; sc.add(shadow(table));
    for (let i = 0; i < 4; i++) { const p = pot(); p.scale.setScalar(0.52); p.position.set(-1.6 + i * 1.07, 0.62, 0); sc.add(p); const b = plantlet(7, 0.75); b.position.set(-1.6 + i * 1.07, 1.03, 0); sc.add(b); plants.push(b); }
    const housing = new T3.Mesh(new T3.BoxGeometry(3.2, 0.16, 0.5), M("#2b3444", { metalness: 0.5 })); housing.position.set(0, 2.95, 0); sc.add(housing);
    bulb = new T3.Mesh(new T3.BoxGeometry(3, 0.05, 0.4), M("#fff4c9", { emissive: C("#ffd166") })); bulb.position.set(0, 2.85, 0); sc.add(bulb);
    glow = new T3.PointLight(0xffd98a, 1, 7); glow.position.set(0, 2.5, 0); sc.add(glow);
    cloth = new T3.Mesh(new T3.PlaneGeometry(4.4, 2.2, 20, 10), M("#1e2a24", { transparent: true, opacity: 0.6, depthWrite: false, side: T3.DoubleSide, wireframe: true })); cloth.rotation.x = -Math.PI / 2; cloth.position.y = 2.65; sc.add(cloth);
    const tank = cyl(0.5, 0.5, 1.3, M("#cfe6ff", { transparent: true, opacity: 0.25, depthWrite: false })); tank.position.set(3.2, 0.65, 0); sc.add(tank);
    const water = cyl(0.46, 0.46, 1.2, M("#3aa7ff", { transparent: true, opacity: 0.7 })); water.position.set(3.2, 0.65, 0); sc.add(water);
    sc.add(tube([[3.2, 1.3, 0], [2.6, 1.55, 0], [1.6, 1.5, 0], [-1.6, 1.5, -0.45]], 0.035, M("#3aa7ff")));
    for (let i = 0; i < 24; i++) { const d = ball(0.035, M("#9fd8ff", { emissive: C("#1b6aa8") })); d.userData = { x: -1.6 + (i % 4) * 1.07, o: Math.random() }; sc.add(d); drops.push(d); }
    tag(L("lamp", "lámpara"), "#ffe9a8", -2.3, 3.45, 0.4, sc, 0.8); tag(L("water", "agua"), "#b8ecff", 3.2, 1.75, 0.4, sc, 0.8);
    S.tick = (dt, t) => {
      shownG += (st.growth - shownG) * Math.min(1, dt * 2.5);
      plants.forEach((p, i) => { p.scale.setScalar(0.3 + shownG * 0.85); p.rotation.y = Math.sin(t * 0.7 + i) * 0.12 + i; });
      const l = st.lamp / 3; bulb.material.emissive.copy(C("#ffd166")).multiplyScalar(0.15 + l); glow.intensity = 0.15 + l * 1.3;
      cloth.visible = st.shade; water.scale.y = Math.max(0.05, st.water); water.position.y = 0.05 + 0.6 * water.scale.y;
      drops.forEach((d, i) => { d.visible = i < st.water * 24; const u = (d.userData.o + (reduced() ? 0 : t * 0.7)) % 1; d.position.set(d.userData.x, 1.5 - u * 0.6, -0.45 + u * 0.3); });
    };
  });
  return S && { set: o => Object.assign(st, o) };
}
