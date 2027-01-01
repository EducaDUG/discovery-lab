/* 3D scenes of the Nutrition and Digestion Revision Hub (vendored Three.js). Each has a text equivalent on the page.
   Every scene returns a small control object, or null without WebGL (the page still works). */
import { stage, C, M, T3, speckle, labelSprite, glowTexture } from "../../../../../../engine/hub/stage3d.js?v=2";
import { L, reduced } from "../../../../../../engine/hub/hub.js?v=4";

const rnd = (a, b) => a + Math.random() * (b - a);
const V = a => new T3.Vector3(...a);
const ball = (r, mat) => new T3.Mesh(new T3.SphereGeometry(r, 24, 18), mat);
const boxm = (w, h, d, mat) => new T3.Mesh(new T3.BoxGeometry(w, h, d), mat);
const curve = pts => new T3.CatmullRomCurve3(pts.map(V));
const tube = (pts, r, mat, n = 80) => new T3.Mesh(new T3.TubeGeometry(curve(pts), n, r, 14), mat);
const glass = (color, opacity = 0.42) => M(color, { transparent: true, opacity, roughness: 0.25, depthWrite: false, side: T3.DoubleSide });
function tag(text, color, x, y, z, parent, k = 1.3) { const s = labelSprite(T3, text, color); s.position.set(x, y, z); s.scale.multiplyScalar(k); s.material.depthTest = false; s.renderOrder = 9; parent.add(s); return s; }
function glow(rgb, k, parent) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, rgb), transparent: true, depthWrite: false, depthTest: false, blending: T3.AdditiveBlending })); s.scale.set(k, k, 1); s.renderOrder = 8; parent.add(s); return s; }
function motes(sc, n, w, h, d, rgb) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([rnd(-w, w), rnd(0, h), rnd(-d, d * 0.5)], i * 3);
  const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.BufferAttribute(p, 3));
  const pts = new T3.Points(g, new T3.PointsMaterial({ size: 0.08, map: glowTexture(T3, rgb), transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0.6 })); sc.add(pts); return pts;
}
const floor = (sc, color = "#3a2148") => { const f = new T3.Mesh(new T3.CylinderGeometry(9, 9, 0.3, 72), M("#ffffff", { map: speckle(color, "#4d2d5e", "#2b1736", 5), roughness: 0.95 })); f.position.y = -0.15; f.receiveShadow = true; sc.add(f); const r = new T3.Mesh(new T3.TorusGeometry(9, 0.07, 8, 100), M("#6ef2b5", { emissive: C("#15694a") })); r.rotation.x = Math.PI / 2; sc.add(r); return f; };

/* the digestive route as one continuous tube; y is height, used by the journey and the tube lab */
const PARTS = {
  mouth: [[-0.9, 6.3, 0.3], [-0.2, 6.15, 0]],
  food: [[-0.2, 6.15, 0], [0, 5.5, 0], [0, 4.4, 0], [0.1, 3.9, 0]],
  stomach: [[0.1, 3.9, 0], [0.65, 3.65, 0], [0.9, 3.15, 0], [0.5, 2.8, 0], [-0.2, 2.9, 0]],
  small: [[-0.2, 2.9, 0], [-0.75, 2.65, 0.1], [-0.6, 2.25, 0.3], [0.6, 2.25, 0.25], [0.65, 1.9, 0], [-0.6, 1.85, 0.25], [-0.65, 1.5, 0], [0.6, 1.45, 0.3], [0.5, 1.1, 0], [-0.5, 1.15, 0.2]],
  large: [[-0.5, 1.15, 0.2], [-1.25, 0.95, 0], [-1.35, 2.5, -0.1], [-0.6, 3.05, -0.35], [0.9, 2.5, -0.35], [1.35, 1.9, -0.1], [1.25, 0.9, 0], [0.4, 0.65, 0], [0.1, 0.25, 0]]
};
const PCOL = { mouth: "#ff8fa3", food: "#ffb08a", stomach: "#ff7b8a", small: "#ffc45c", large: "#b58cff" };
const PRAD = { mouth: 0.24, food: 0.15, stomach: 0.42, small: 0.16, large: 0.25 };
function body(sc, g) {
  const skin = glass("#b9c9ff", 0.1);
  const head = ball(0.85, skin); head.position.set(-0.15, 6.45, 0); g.add(head);
  const torso = new T3.Mesh(new T3.CylinderGeometry(1.75, 1.3, 5.3, 32, 1, true), skin); torso.position.y = 3; torso.scale.z = 0.55; g.add(torso);
}

/* ---------------------------------------------------------------- 1 the tube: a bite moves by waves of squeezing */
export function tubeScene(host, onStop) {
  let bite = 0, target = 0, T = null, meshes = {};
  const NAMES = ["mouth", "food", "stomach", "small", "large"];
  const ok = stage(host, { cam: [0, 3.9, 10.2], target: [0, 3.35, 0], fov: 40, wide: 0.9, bg: "#1a0d26" }, (S, sc) => {
    floor(sc); const g = new T3.Group(); sc.add(g); body(sc, g);
    NAMES.forEach(k => { const m = tube(PARTS[k], PRAD[k], glass(PCOL[k], 0.5), 120); m.castShadow = true; g.add(m); meshes[k] = m; });
    const liver = ball(0.75, M("#9c4b3c", { roughness: 0.7 })); liver.scale.set(1.15, 0.6, 0.55); liver.position.set(-0.95, 3.55, 0.1); g.add(liver);
    const gall = ball(0.17, M("#3fbf7a")); gall.scale.y = 1.4; gall.position.set(-0.62, 3.2, 0.5); g.add(gall);
    const panc = ball(0.5, M("#f2d38a")); panc.scale.set(1.5, 0.32, 0.4); panc.position.set(0.15, 2.65, -0.15); g.add(panc);
    const parts = NAMES.map(k => curve(PARTS[k])); T = parts;
    const food = ball(0.2, M("#ffe08a", { emissive: C("#8a5a00") })); g.add(food); const halo = glow("255,214,120", 1.1, g);
    const squeeze = [0, 1].map(() => { const r = new T3.Mesh(new T3.TorusGeometry(0.22, 0.07, 10, 30), M("#ffffff", { emissive: C("#6ef2b5") })); g.add(r); return r; });
    const dust = motes(sc, 90, 4, 7, 3, "255,180,220");
    S.tick = (dt, t) => { dt = Math.max(0, dt); /* the first frame can report a negative step */
      bite += (target - bite) * Math.min(1, dt * 1.3);
      const i = Math.min(4, Math.floor(bite)), u = Math.min(1, bite - i), p = parts[i].getPoint(u);
      food.position.copy(p); halo.position.copy(p);
      const churn = i === 2 && !reduced() ? Math.sin(t * 8) * 0.07 : 0; meshes.stomach.position.x = churn; food.position.x += churn * 2; food.scale.setScalar(Math.max(0.45, 1 - bite * 0.13));
      squeeze.forEach((r, k) => { const uu = Math.max(0, Math.min(1, u - 0.08 - k * 0.1)), q = parts[i].getPoint(uu), tan = parts[i].getTangent(uu); r.position.copy(q); r.quaternion.setFromUnitVectors(V([0, 0, 1]), tan); r.visible = i === 1 || i >= 3; r.scale.setScalar((i === 4 ? 1.35 : 1) * (1 - 0.18 * Math.abs(Math.sin(t * 5 + k)))); });
      dust.rotation.y = t * 0.03;
      g.rotation.y = reduced() ? 0 : Math.sin(t * 0.25) * 0.18;
    };
  });
  if (!ok) return null;
  return { go: i => { target = i + 0.9; onStop && onStop(NAMES[i]); }, reset: () => { bite = 0; target = 0.05; } };
}

/* ---------------------------------------------------------------- opening: one carbon atom, six stops */
export function journeyScene(host) {
  let stop = 0, shown = 0;
  const path = [
    PARTS.mouth.concat(PARTS.food.slice(1)),
    PARTS.stomach.concat(PARTS.small.slice(1, 6)),
    [PARTS.small[5], [-1.1, 2.4, 0.5], [-0.95, 3.5, 0.4]],
    [[-0.95, 3.5, 0.4], [0.3, 4.6, 0.4], [1.8, 2.5, 0.3], [2.6, 0.9, 0.2], [3.2, 0.9, 0.2]],
    [[3.2, 0.9, 0.2], [3.3, 1.35, 0.5], [2.9, 1.5, 0.6], [2.9, 0.95, 0.4]],
    [[2.9, 0.95, 0.4], [1.6, 2.8, 0.5], [0.7, 4.7, 0.4], [-0.1, 5.7, 0.4], [-0.9, 6.35, 0.5], [-2.4, 6.5, 0.6]]
  ];
  const ok = stage(host, { cam: [0.8, 4.2, 10.8], target: [0.5, 3.4, 0], fov: 42, wide: 1.25, bg: "#1a0d26" }, (S, sc) => {
    floor(sc); const g = new T3.Group(); sc.add(g); body(sc, g);
    ["mouth", "food", "stomach", "small", "large"].forEach(k => g.add(tube(PARTS[k], PRAD[k], glass(PCOL[k], 0.3), 100)));
    for (const s of [1, -1]) { const lung = ball(0.6, glass("#ff9db0", 0.5)); lung.scale.set(0.7, 1.35, 0.5); lung.position.set(s * 0.85, 4.75, -0.25); g.add(lung); }
    const liver = ball(0.7, glass("#c2644f", 0.75)); liver.scale.set(1.15, 0.6, 0.55); liver.position.set(-0.95, 3.5, 0.1); g.add(liver);
    const muscle = ball(0.75, M("#e4576b", { roughness: 0.55 })); muscle.scale.set(0.75, 1.5, 0.65); muscle.position.set(3.1, 1.15, 0); muscle.castShadow = true; g.add(muscle);
    const fibres = [-0.3, 0, 0.3].map(x => { const f = tube([[3.1 + x, 0.15, 0.35], [3.1 + x * 1.4, 1.15, 0.52], [3.1 + x, 2.15, 0.35]], 0.04, M("#ffb3bf"), 24); g.add(f); return f; });
    tag(L("leg muscle", "músculo de la pierna"), "#ff9db0", 3.4, 2.55, 0.3, g);
    const cs = path.map(curve), lines = cs.map(c => { const m = new T3.Mesh(new T3.TubeGeometry(c, 80, 0.035, 8), new T3.MeshBasicMaterial({ color: C("#6ef2b5"), transparent: true, opacity: 0.75, depthTest: false })); m.renderOrder = 6; g.add(m); return m; });
    const atom = ball(0.19, M("#1a1420", { roughness: 0.2, metalness: 0.6 })); atom.renderOrder = 10; atom.material.depthTest = false; g.add(atom);
    const halo = glow("110,242,181", 1.2, g);
    const ox = [1, -1].map(() => { const o = ball(0.13, M("#ff5c6c", { emissive: C("#5a0a12"), depthTest: false })); o.renderOrder = 10; g.add(o); return o; });
    const dust = motes(sc, 90, 5, 7, 3, "190,255,230");
    let u = 0, last = -1;
    S.tick = (dt, t) => { dt = Math.max(0, dt); /* the first frame can report a negative step */
      if (last !== shown) { last = shown; u = 0; }
      u = Math.min(1, u + dt * (reduced() ? 1.5 : 0.32));
      const p = cs[shown].getPoint(u); atom.position.copy(p); halo.position.copy(p);
      ox.forEach((o, k) => { o.visible = shown === 5; o.position.set(p.x + (k ? 0.25 : -0.25), p.y, p.z); });
      lines.forEach((m, k) => { m.visible = k <= stop; m.material.opacity = k === shown ? 0.9 : 0.25; });
      muscle.scale.x = 0.75 + (shown === 4 ? Math.sin(t * 6) * 0.09 : 0);
      dust.rotation.y = t * 0.03;
    };
  });
  if (!ok) return null;
  return { go: i => { stop = Math.max(stop, i); shown = i; }, replay: () => { const i = shown; shown = i ? i - 1 : 1; setTimeout(() => (shown = i), 30); } };
}

/* ---------------------------------------------------------------- 2 one cube of fat or eight small ones */
export function cubeScene(host) {
  let split = 0, shown = 0;
  const ok = stage(host, { cam: [3.6, 4.2, 6.4], target: [0, 1.3, 0], fov: 40, wide: 1.3, bg: "#1a0d26" }, (S, sc) => {
    floor(sc);
    const cubes = [];
    for (let i = 0; i < 8; i++) {
      const c = new T3.Group(), m = boxm(0.96, 0.96, 0.96, M("#ffcf6b", { roughness: 0.25, transparent: true, opacity: 0.93 })); m.castShadow = true;
      const e = new T3.LineSegments(new T3.EdgesGeometry(m.geometry), new T3.LineBasicMaterial({ color: C("#6a3d00") })); c.add(m, e); sc.add(c); cubes.push(c);
    }
    const lipase = []; for (let i = 0; i < 26; i++) { const b = ball(0.09, M("#6ef2b5", { emissive: C("#0f6a48") })); sc.add(b); lipase.push(b); }
    const dust = motes(sc, 60, 4, 4, 3, "255,220,150");
    S.tick = (dt, t) => { dt = Math.max(0, dt); /* the first frame can report a negative step */
      shown += (split - shown) * Math.min(1, dt * 3);
      const gap = 1 + shown * 0.95;
      cubes.forEach((c, i) => { const x = (i & 1) - 0.5, y = ((i >> 1) & 1) - 0.5, z = ((i >> 2) & 1) - 0.5; c.position.set(x * gap, 1.4 + y * gap + (reduced() ? 0 : Math.sin(t * 2 + i) * 0.05 * shown), z * gap); });
      lipase.forEach((b, i) => {
        const a = t * (reduced() ? 0 : 0.5) + i * 2.4, r = shown > 0.5 && i % 2 ? 0.55 + (i % 5) * 0.22 : 1.75 + (i % 4) * 0.18;
        b.position.set(Math.cos(a) * r, 0.5 + (i % 9) * 0.23, Math.sin(a) * r);
      });
      dust.rotation.y = t * 0.05;
    };
  });
  if (!ok) return null;
  return { set: on => { split = on ? 1 : 0; } };
}

/* ---------------------------------------------------------------- 4 a flat lining or one folded into villi, with sugars crossing */
export function villiScene(host) {
  let folded = true;
  const ok = stage(host, { cam: [0, 4.4, 7.6], target: [0, 1.2, 0], fov: 40, wide: 1.4, bg: "#1a0d26" }, (S, sc) => {
    const base = boxm(8, 0.8, 4, M("#7c3450", { roughness: 0.85 })); base.position.y = -0.4; base.receiveShadow = true; sc.add(base);
    const vessel = tube([[-4, -0.35, 2.05], [-1.3, -0.25, 2.1], [1.3, -0.45, 2.1], [4, -0.3, 2.05]], 0.17, M("#ff4d5e", { emissive: C("#4a0810") }), 50); sc.add(vessel);
    const pink = M("#ff9db0", { roughness: 0.55, transparent: true, opacity: 0.86 }), villi = [], flat = boxm(8, 0.14, 4, pink); flat.position.y = 0.07; flat.receiveShadow = true; sc.add(flat);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
      const v = new T3.Group(), x = -3.3 + i * 1.1, z = -1.25 + j * 1.25;
      const shaft = new T3.Mesh(new T3.CylinderGeometry(0.27, 0.33, 1.7, 16), pink); shaft.position.y = 0.85; const cap = ball(0.27, pink); cap.position.y = 1.7;
      const cap2 = tube([[-0.09, 0, 0], [-0.07, 1.5, 0], [0, 1.7, 0], [0.07, 1.5, 0], [0.09, 0, 0]], 0.028, M("#ff4d5e", { emissive: C("#5a0a12") }), 30);
      shaft.castShadow = true; v.add(cap2, shaft, cap); v.position.set(x, 0, z); sc.add(v); villi.push(v);
    }
    const drops = []; for (let i = 0; i < 70; i++) { const b = ball(0.085, M("#ffd45c", { emissive: C("#7a4d00") })); b.userData = { x: rnd(-4, 4), z: rnd(-1.7, 1.7), y: rnd(0.2, 3) }; sc.add(b); drops.push(b); }
    const in_ = []; for (let i = 0; i < 24; i++) { const b = glow("255,214,92", 0.34, sc); b.userData = i / 24; in_.push(b); }
    let h = 1;
    S.tick = (dt, t) => { dt = Math.max(0, dt); /* the first frame can report a negative step */
      h += ((folded ? 1 : 0.001) - h) * Math.min(1, dt * 3);
      villi.forEach((v, i) => { v.scale.y = Math.max(0.001, h); v.visible = h > 0.05; v.rotation.z = reduced() ? 0 : Math.sin(t * 1.6 + i) * 0.06; });
      const speed = reduced() ? 0.06 : 0.25;
      drops.forEach((b, i) => { const d = b.userData; d.y -= dt * speed * (1 + (i % 3) * 0.4); const floorY = folded && i % 3 ? 1.5 : 0.18; if (d.y < floorY) d.y = rnd(2.4, 3.2); b.position.set(d.x + dt, d.y, d.z); });
      in_.forEach((b, i) => { const u = (b.userData + t * (folded ? 0.2 : 0.07) * (reduced() ? 0 : 1)) % 1; b.position.set(-4 + u * 8, -0.33 + Math.sin(u * 9) * 0.07, 2.28); b.visible = folded || i % 3 === 0; });
    };
  });
  if (!ok) return null;
  return { set: on => { folded = on; } };
}

/* ---------------------------------------------------------------- 5 two deliveries and a return */
export function muscleScene(host) {
  let pace = 1, mito = true;
  const ok = stage(host, { cam: [0, 3.6, 9.2], target: [0, 2.1, 0], fov: 40, wide: 1.45, bg: "#1a0d26" }, (S, sc) => {
    floor(sc);
    for (const s of [1, -1]) { const lung = ball(0.75, M("#ff9db0", { roughness: 0.6 })); lung.scale.set(0.6, 1.15, 0.55); lung.position.set(-3.4 + s * 0.48, 3.75, 0); lung.castShadow = true; sc.add(lung); }
    const coil = tube([[-4.2, 1.5, 0], [-3.1, 1.6, 0.35], [-3.8, 1.15, 0.2], [-2.8, 1.05, 0], [-3.9, 0.65, 0.25], [-2.9, 0.5, 0]], 0.24, M("#ffc45c", { roughness: 0.5 }), 90); coil.castShadow = true; sc.add(coil);
    const cell = ball(1.65, glass("#ff6f86", 0.28)); cell.scale.set(1.2, 1, 0.8); cell.position.set(2.5, 2.1, 0); sc.add(cell);
    const mitos = [[1.9, 2.6, 0.2], [3.1, 1.7, 0.3], [2.4, 1.35, -0.2], [3.2, 2.75, -0.2]].map((p, i) => {
      const g = new T3.Group(), skin = ball(0.42, glass("#b58cff", 0.65)); skin.scale.set(1.45, 0.75, 0.75); g.add(skin);
      const fold = tube([[-0.45, 0, 0], [-0.25, 0.18, 0], [-0.1, -0.18, 0], [0.08, 0.18, 0], [0.24, -0.18, 0], [0.45, 0, 0]], 0.05, M("#e7d4ff", { emissive: C("#3b1d66") }), 40); g.add(fold);
      g.position.set(...p); g.rotation.z = i * 0.7; sc.add(g); return g;
    });
    const routes = [
      { c: curve([[-3.4, 3.4, 0.4], [-1.2, 3.7, 0.5], [0.4, 3.0, 0.5], [2, 2.4, 0.4]]), col: "#5cc8ff", rgb: "120,200,255", n: 9, name: L("oxygen from the lungs", "oxígeno desde los pulmones") },
      { c: curve([[-3.1, 1.2, 0.4], [-1.4, 0.9, 0.6], [0.4, 1.5, 0.5], [2, 1.9, 0.4]]), col: "#ffd45c", rgb: "255,214,92", n: 9, name: L("glucose from the gut", "glucosa desde el intestino") },
      { c: curve([[2.3, 2.3, -0.2], [0.8, 4.4, -0.3], [-1.4, 4.7, -0.3], [-3.2, 4, 0]]), col: "#c9c9d6", rgb: "200,200,215", n: 9, name: L("carbon dioxide back", "vuelta del dióxido de carbono") }
    ];
    routes.forEach(r => { const line = new T3.Mesh(new T3.TubeGeometry(r.c, 60, 0.03, 6), new T3.MeshBasicMaterial({ color: C(r.col), transparent: true, opacity: 0.4 })); sc.add(line); r.dots = []; for (let i = 0; i < r.n; i++) { const b = ball(0.11, M(r.col, { emissive: C(r.col).multiplyScalar(0.35) })); sc.add(b); r.dots.push(b); } });
    tag(routes[0].name, "#8fdcff", -0.9, 4.0, 0.7, sc); tag(routes[1].name, "#ffd45c", -0.9, 0.65, 0.8, sc); tag(routes[2].name, "#e4e4ee", -0.4, 5.1, 0, sc);
    const atp = []; for (let i = 0; i < 40; i++) { const s = glow("110,242,181", 0.38, sc); atp.push(s); }
    let phase = 0;
    S.tick = (dt, t) => { dt = Math.max(0, dt); /* the first frame can report a negative step */
      const v = (reduced() ? 0.04 : 0.11) * pace; phase += dt * v;
      routes.forEach(r => r.dots.forEach((b, i) => { b.position.copy(r.c.getPoint((i / r.n + phase) % 1)); b.visible = i < 2 + pace * 2.4; }));
      atp.forEach((s, i) => { const u = (i / 40 + phase * 1.6) % 1, a = i * 2.4; s.visible = mito && i < 8 * pace + 4; s.position.set(2.5 + Math.cos(a) * u * 2.1, 2.1 + Math.sin(a) * u * 1.5, 0.9); s.material.opacity = 1 - u; });
      mitos.forEach((m, i) => { m.scale.setScalar(1 + (reduced() ? 0 : Math.sin(t * 3 * pace + i) * 0.06)); });
      cell.scale.x = 1.2 + (reduced() ? 0 : Math.sin(t * 2.5 * pace) * 0.05);
    };
  });
  if (!ok) return null;
  return { pace: p => { pace = p; } };
}
