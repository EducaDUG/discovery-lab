/* 3D scenes of the Human Body as an Integrated System Revision Hub (vendored Three.js). Each has a text equivalent on the page.
   Every scene returns a small control object, or null without WebGL (the page still works). */
import { stage, C, M, T3, speckle, labelSprite, glowTexture } from "../../../../../../engine/hub/stage3d.js?v=2";
import { L, reduced } from "../../../../../../engine/hub/hub.js?v=4";

const rnd = (a, b) => a + Math.random() * (b - a);
const V = a => new T3.Vector3(...a);
const ball = (r, mat) => new T3.Mesh(new T3.SphereGeometry(r, 24, 18), mat);
const boxm = (w, h, d, mat) => new T3.Mesh(new T3.BoxGeometry(w, h, d), mat);
const cyl = (a, b, h, mat, n = 24) => new T3.Mesh(new T3.CylinderGeometry(a, b, h, n), mat);
const curve = pts => new T3.CatmullRomCurve3(pts.map(V));
const tube = (pts, r, mat, n = 80) => new T3.Mesh(new T3.TubeGeometry(curve(pts), n, r, 14), mat);
const glass = (color, opacity = 0.4) => M(color, { transparent: true, opacity, roughness: 0.25, depthWrite: false, side: T3.DoubleSide });
function tag(text, color, x, y, z, parent, k = 1.25) { const s = labelSprite(T3, text, color); s.position.set(x, y, z); s.scale.multiplyScalar(k); s.material.depthTest = false; s.renderOrder = 9; parent.add(s); return s; }
function glow(rgb, k, parent) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, rgb), transparent: true, depthWrite: false, depthTest: false, blending: T3.AdditiveBlending })); s.scale.set(k, k, 1); s.renderOrder = 8; parent.add(s); return s; }
function motes(sc, n, w, h, d, rgb) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([rnd(-w, w), rnd(0, h), rnd(-d, d * 0.5)], i * 3);
  const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.BufferAttribute(p, 3));
  const pts = new T3.Points(g, new T3.PointsMaterial({ size: 0.08, map: glowTexture(T3, rgb), transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0.55 })); sc.add(pts); return pts;
}
const floor = (sc, color = "#123047", y = 0) => { const f = cyl(9, 9, 0.3, M("#ffffff", { map: speckle(color, "#1b4763", "#0b2233", 5), roughness: 0.95 }), 72); f.position.y = y - 0.15; f.receiveShadow = true; sc.add(f); const r = new T3.Mesh(new T3.TorusGeometry(9, 0.07, 8, 100), M("#29e3d4", { emissive: C("#0b6b63") })); r.rotation.x = Math.PI / 2; r.position.y = y; sc.add(r); return f; };
const sway = (g, t, a = 0.16) => { g.rotation.y = reduced() ? 0 : Math.sin(t * 0.25) * a; };
/* beads that travel along a curve */
function stream(g, path, n, color, r = 0.08) {
  const c = curve(path), list = [];
  for (let i = 0; i < n; i++) { const m = ball(r, M(color, { emissive: C(color).multiplyScalar(0.35) })); g.add(m); list.push(m); }
  let off = 0;
  return { set visible(v) { list.forEach(m => (m.visible = v)); }, step(d) { off = (off + d) % 1; list.forEach((m, i) => m.position.copy(c.getPoint((off + i / n) % 1))); } };
}
/* a simple see-through person */
function person(g, x = 0, k = 1, color = "#a9d8ff", opacity = 0.14) {
  const p = new T3.Group(), skin = glass(color, opacity); p.position.x = x; p.scale.setScalar(k); g.add(p);
  const head = ball(0.55, skin); head.position.y = 5.6; p.add(head);
  const torso = cyl(1.05, 0.75, 2.8, skin); torso.position.y = 3.6; torso.scale.z = 0.6; p.add(torso);
  const limbs = [];
  for (const s of [-1, 1]) {
    const arm = cyl(0.24, 0.18, 2.5, skin, 14); arm.position.set(s * 1.35, 3.6, 0); arm.rotation.z = s * 0.18; p.add(arm);
    const leg = new T3.Group(); leg.position.set(s * 0.42, 2.25, 0); const m = cyl(0.34, 0.2, 2.25, skin, 14); m.position.y = -1.1; leg.add(m); p.add(leg); limbs.push(leg);
  }
  p.userData.legs = limbs; return p;
}

/* ---------------------------------------------------------------- opening: the bus stop. Six routes, revealed one at a time */
export const ROUTES = [
  { path: [[-1.9, 5.75, 0.45], [-1.5, 6.1, 0.4], [-2.1, 5.9, 0]], color: "#ffd45c" },
  { path: [[-2.1, 5.9, 0], [-2.1, 4.6, -0.2], [-2.1, 3, -0.2], [-2.5, 1.9, 0.2], [-2.5, 0.6, 0.3]], color: "#ffd45c" },
  { path: [[-1.9, 5.5, 0.9], [-2.05, 5, 0.5], [-2.1, 4.3, 0.2], [-2.55, 3.9, 0.3]], color: "#7fe9ff" },
  { path: [[-2.55, 3.9, 0.3], [-2.05, 3.7, 0.45], [-1.8, 2.4, 0.4], [-1.7, 0.9, 0.4], [-2.45, 0.9, 0.4]], color: "#ff5d6c" },
  { path: [[-2.5, 0.8, 0.4], [-2.9, 2.2, 0.4], [-2.6, 3.4, 0.4], [-2.2, 3.9, 0.4], [-2.1, 4.9, 0.4], [-1.9, 5.5, 0.9]], color: "#b9a6ff" },
  { path: [[-2.1, 3.6, 0.6], [-1, 4.6, 0.9], [-0.5, 6, 0.9]], color: "#ff9a4d" }
];
export function busScene(host) {
  let stop = 0, beads = null;
  const ok = stage(host, { cam: [0, 3.9, 11.6], target: [0, 3, 0], fov: 40, wide: 1.4, bg: "#07182a" }, (S, sc) => {
    floor(sc, "#17364a"); const g = new T3.Group(); sc.add(g);
    const bus = new T3.Group(); g.add(bus);
    const body = boxm(3.6, 2.2, 1.6, M("#e8484f", { roughness: 0.4 })); body.position.y = 1.55; body.castShadow = true; bus.add(body);
    for (let i = -1; i <= 1; i++) { const w = boxm(0.85, 0.8, 0.05, M("#bfeaff", { emissive: C("#23576e") })); w.position.set(i * 1.05, 1.95, 0.83); bus.add(w); }
    const wheels = [-1.15, 1.15].map(x => { const w = cyl(0.42, 0.42, 1.85, M("#11161c", { roughness: 0.8 })); w.rotation.x = Math.PI / 2; w.position.set(x, 0.42, 0); bus.add(w); return w; });
    const pole = cyl(0.06, 0.06, 3.2, M("#c9d6e2")); pole.position.set(-0.55, 1.6, 1.4); g.add(pole);
    const sign = boxm(0.8, 0.55, 0.08, M("#ffd45c", { emissive: C("#5a4200") })); sign.position.set(-0.55, 3.2, 1.4); g.add(sign);
    const kai = person(g, -2.1, 1, "#a9d8ff", 0.18);
    const brain = ball(0.32, M("#ff9bab", { emissive: C("#4a1020") })); brain.position.set(-2.1, 5.85, 0); g.add(brain);
    const heart = ball(0.25, M("#ff5d6c", { emissive: C("#5a0a14") })); heart.position.set(-2.0, 3.65, 0.25); g.add(heart);
    const lungs = [-1, 1].map(s => { const l = ball(0.38, M("#7fe9ff", { transparent: true, opacity: 0.6 })); l.scale.set(0.8, 1.35, 0.6); l.position.set(-2.1 + s * 0.45, 3.95, 0); g.add(l); return l; });
    beads = ROUTES.map(r => stream(g, r.path, 14, r.color, 0.085));
    const dust = motes(sc, 70, 5, 7, 3, "170,230,255");
    let bx = 9, beat = 0;
    S.tick = (dt, t) => {
      dt = Math.max(0, dt);
      bx += (2.4 - bx) * Math.min(1, dt * 0.9); bus.position.x = bx; wheels.forEach(w => (w.rotation.y = -bx * 2.2));
      beat += dt; lungs.forEach(l => l.scale.set(0.8, 1.35 + Math.sin(beat * 4.6) * 0.14, 0.6)); heart.scale.setScalar(1 + Math.max(0, Math.sin(beat * 11)) * 0.18);
      beads.forEach((s, i) => { s.visible = i === stop; s.step(dt * (reduced() ? 0.04 : 0.22)); });
      dust.rotation.y = t * 0.02; sway(g, t, 0.1);
    };
  });
  if (!ok) return null;
  return { go: i => { stop = i; } };
}

/* ---------------------------------------------------------------- 1 breathing: ribs, lungs and a diaphragm that flattens */
export function lungScene(host) {
  let breath = 0, target = 0;
  const ok = stage(host, { cam: [0, 3.4, 8.4], target: [0, 2.9, 0], fov: 40, wide: 1.2, bg: "#081a2c" }, (S, sc) => {
    floor(sc); const g = new T3.Group(); sc.add(g);
    const pipe = tube([[0, 5.8, 0], [0, 4.9, 0], [0, 4.1, 0]], 0.17, M("#d8f3ff")); g.add(pipe);
    for (let i = 0; i < 6; i++) { const r = new T3.Mesh(new T3.TorusGeometry(0.19, 0.035, 8, 20), M("#9fd4ea")); r.rotation.x = Math.PI / 2; r.position.y = 4.35 + i * 0.25; g.add(r); }
    const lungs = [-1, 1].map(s => {
      const grp = new T3.Group(); grp.position.set(s * 0.95, 3.15, 0); g.add(grp);
      const l = ball(0.92, glass("#ff9bab", 0.45)); l.scale.set(0.85, 1.35, 0.75); grp.add(l);
      g.add(tube([[0, 4.15, 0], [s * 0.45, 3.75, 0], [s * 0.95, 3.4, 0]], 0.09, M("#d8f3ff")));
      for (let i = 0; i < 12; i++) { const a = rnd(-1, 1), b = rnd(-1, 1); g.add(tube([[s * 0.95, 3.4, 0], [s * 0.95 + a * 0.5, 3.1 + b * 0.75, rnd(-0.3, 0.3)]], 0.025, M("#d8f3ff"), 4)); const bud = ball(0.07, M("#ff9bab", { emissive: C("#4a1020") })); bud.position.set(s * 0.95 + a * 0.52, 3.1 + b * 0.78, 0); grp.parent.add(bud); }
      return grp;
    });
    const ribs = []; for (let i = 0; i < 5; i++) { const r = new T3.Mesh(new T3.TorusGeometry(2.05 - Math.abs(i - 2.4) * 0.16, 0.05, 8, 60), glass("#eaf6ff", 0.35)); r.rotation.x = Math.PI / 2; r.position.y = 2.2 + i * 0.5; r.scale.y = 0.6; g.add(r); ribs.push(r); }
    const dia = new T3.Mesh(new T3.SphereGeometry(2.05, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), M("#e06a4e", { side: T3.DoubleSide, roughness: 0.6 })); dia.position.y = 1.05; dia.scale.set(1, 0.5, 0.62); g.add(dia);
    tag(L("diaphragm", "diafragma"), "#ffb39f", 2.2, 1.1, 0.6, g); tag(L("windpipe", "tráquea"), "#d8f3ff", 1.15, 5.3, 0.2, g);
    const air = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const m = ball(0.07, M("#7fe9ff", { emissive: C("#1c6f85") })); g.add(m); return m; });
    let u = 0;
    S.tick = (dt, t) => {
      dt = Math.max(0, dt); const before = breath; breath += (target - breath) * Math.min(1, dt * 2.2);
      const flow = breath - before; u += flow * 2.4;
      dia.scale.y = 0.55 - 0.4 * breath; dia.position.y = 1.15 - 0.35 * breath;
      lungs.forEach(l => l.scale.set(1 + 0.16 * breath, 1 + 0.2 * breath, 1 + 0.16 * breath));
      ribs.forEach(r => { r.scale.x = 1 + 0.07 * breath; r.scale.y = 0.6 * (1 + 0.12 * breath); });
      air.forEach((m, i) => { const p = ((u + i / 8) % 1 + 1) % 1; m.position.set(0, 6.2 - p * 2.1, 0.22); m.visible = Math.abs(target - breath) > 0.03; });
      sway(g, t);
    };
  });
  if (!ok) return null;
  return { set: v => { target = v; } };
}

/* ---------------------------------------------------------------- 1b one air sac beside a capillary: gases move down their own gradients */
export function alveolusScene(host) {
  let air = 0.85, wall = 0.15, o2 = [], co2 = [], shell = null;
  const ok = stage(host, { cam: [0, 2.6, 7.4], target: [0, 2.2, 0], fov: 40, wide: 1.4, bg: "#081a2c" }, (S, sc) => {
    const g = new T3.Group(); sc.add(g);
    const sac = ball(1.55, glass("#bfeaff", 0.25)); sac.position.set(0, 3.15, 0); g.add(sac);
    shell = ball(1.57, glass("#ff9bab", 0.2)); shell.position.copy(sac.position); g.add(shell);
    g.add(tube([[-4, 1.15, 0], [-1.6, 1.1, 0], [0, 1.25, 0], [1.6, 1.1, 0], [4, 1.15, 0]], 0.48, glass("#ff4d5e", 0.32), 90));
    const cells = []; for (let i = 0; i < 10; i++) { const c = new T3.Mesh(new T3.TorusGeometry(0.17, 0.11, 10, 22), M("#a51f36")); g.add(c); cells.push(c); }
    tag(L("air sac (alveolus)", "saco de aire (alvéolo)"), "#d8f3ff", 0, 4.95, 0, g); tag(L("capillary", "capilar"), "#ff9bab", -2.5, 0.35, 0.4, g);
    const mk = (color, n) => Array.from({ length: n }, () => { const m = ball(0.085, M(color, { emissive: C(color).multiplyScalar(0.45) })); g.add(m); return { m, u: Math.random(), x: rnd(-0.9, 0.9), z: rnd(-0.35, 0.35) }; });
    o2 = mk("#7fe9ff", 22); co2 = mk("#ffd45c", 14);
    let u = 0;
    S.tick = (dt, t) => {
      dt = Math.max(0, dt); if (reduced()) dt *= 0.25; u += dt * 0.07;
      cells.forEach((c, i) => { const p = (u + i / 10) % 1; c.position.set(-4 + p * 8, 1.15, 0); c.rotation.set(0.5, t + i, 0); c.material.color.set(p > 0.52 ? "#ff3b52" : "#8d1c33").convertSRGBToLinear(); });
      const speed = Math.max(0, air - 0.3) / (0.4 + wall * 2.2);
      o2.forEach((d, i) => { d.u = (d.u + dt * speed * 0.55) % 1; d.m.visible = i < Math.round(air * 22); const p = d.u; d.m.position.set(d.x * (1 - p * 0.4) + p * 1.1, 3.6 - p * 2.45, d.z); });
      co2.forEach(d => { d.u = (d.u + dt * (0.25 / (0.4 + wall * 2.2))) % 1; const p = d.u; d.m.position.set(d.x * (0.6 + p * 0.5) - (1 - p) * 0.9, 1.15 + p * 2.3, d.z + 0.25); });
      shell.scale.setScalar(1 + wall * 0.16); shell.material.opacity = 0.1 + wall * 0.5;
      sway(g, t, 0.12);
    };
  });
  if (!ok) return null;
  return { set: (a, w) => { air = a; wall = w; } };
}

/* ---------------------------------------------------------------- 2 the double loop, with the person's right on our left */
export function heartScene(host) {
  let show = "both", parts = null;
  const ok = stage(host, { cam: [0, 3.7, 12], target: [0, 3.55, 0], fov: 40, wide: 1.1, bg: "#1a1022" }, (S, sc) => {
    floor(sc, "#2a1b38"); const g = new T3.Group(); sc.add(g);
    const chamber = (x, y, r, color) => { const m = ball(r, glass(color, 0.62)); m.position.set(x, y, 0); g.add(m); return m; };
    const ra = chamber(-0.62, 3.9, 0.52, "#5b7bd6"), rv = chamber(-0.55, 3.0, 0.66, "#5b7bd6"), la = chamber(0.62, 3.9, 0.52, "#ff4d5e"), lv = chamber(0.55, 2.95, 0.74, "#ff4d5e");
    const lungs = [-1, 1].map(s => { const l = ball(0.75, glass("#ff9bab", 0.35)); l.scale.set(1.25, 0.85, 0.7); l.position.set(s * 0.9, 5.9, 0); g.add(l); return l; });
    const bodyBox = boxm(2.8, 0.8, 0.9, glass("#d99a6c", 0.45)); bodyBox.position.y = 0.75; g.add(bodyBox);
    const paths = {
      lungsOut: [[-0.55, 3.0, 0.3], [-0.9, 3.6, 0.7], [-2, 4.6, 0.3], [-1.5, 5.7, 0.4], [-0.9, 6.15, 0.4]],
      lungsBack: [[-0.9, 6.15, 0.4], [0.9, 6.15, 0.4], [1.9, 5.2, 0.3], [1.4, 4.1, 0.5], [0.62, 3.9, 0.3]],
      bodyOut: [[0.62, 3.9, 0.3], [0.55, 2.95, 0.4], [1.9, 3.6, 0.4], [2.4, 2.2, 0.4], [1.2, 0.8, 0.5], [0, 0.75, 0.5]],
      bodyBack: [[0, 0.75, 0.5], [-1.2, 0.8, 0.5], [-2.3, 2.2, 0.4], [-1.7, 3.7, 0.4], [-0.62, 3.9, 0.3], [-0.55, 3.0, 0.3]]
    };
    const colors = { lungsOut: "#5b7bd6", lungsBack: "#ff4d5e", bodyOut: "#ff4d5e", bodyBack: "#5b7bd6" };
    parts = Object.keys(paths).map(k => { const t = tube(paths[k], 0.1, glass(colors[k], 0.5), 90); g.add(t); return { k, t, s: stream(g, paths[k], 10, k === "lungsOut" || k === "bodyBack" ? "#9db7ff" : "#ff8a94", 0.09) }; });
    tag(L("lungs", "pulmones"), "#ff9bab", 0, 6.95, 0, g); tag(L("body", "cuerpo"), "#ffd0a8", 0, 0.1, 0.8, g);
    tag(L("RIGHT side", "lado DERECHO"), "#b9ccff", -2.9, 2.9, 0.5, g, 1.1); tag(L("LEFT side", "lado IZQUIERDO"), "#ffb3ba", 2.9, 2.9, 0.5, g, 1.1);
    S.tick = (dt, t) => {
      dt = Math.max(0, dt); const b = reduced() ? 0 : Math.max(0, Math.sin(t * 7)) * 0.09;
      [ra, la].forEach(m => m.scale.setScalar(1 + b * 0.5)); [rv, lv].forEach(m => m.scale.setScalar(1 - b));
      parts.forEach(p => { const on = show === "both" || p.k.startsWith(show); p.t.visible = p.s.visible = on; p.s.step(dt * (reduced() ? 0.03 : 0.17)); });
      lungs.forEach(l => (l.material.opacity = show === "body" ? 0.12 : 0.38));
      sway(g, t, 0.14);
    };
  });
  if (!ok) return null;
  return { show: k => { show = k; } };
}

/* ---------------------------------------------------------------- 2b the elbow: two muscles that only pull */
export function elbowScene(host) {
  let bend = 0.15, shown = 0.15, cheat = false;
  const ok = stage(host, { cam: [0, 2.8, 9], target: [0.4, 2.6, 0], fov: 40, wide: 1.4, bg: "#0a1a2a" }, (S, sc) => {
    floor(sc); const g = new T3.Group(); sc.add(g);
    const bone = M("#f1e7d2", { roughness: 0.55 });
    const upper = cyl(0.2, 0.2, 3, bone); upper.position.set(-1, 3.5, 0); g.add(upper);
    const fore = new T3.Group(); fore.position.set(-1, 2, 0); g.add(fore);
    const ulna = cyl(0.17, 0.13, 2.7, bone); ulna.position.y = -1.35; fore.add(ulna);
    const hand = ball(0.3, M("#e8b48c")); hand.position.y = -2.85; fore.add(hand);
    const joint = ball(0.28, M("#9fe6ff", { emissive: C("#1d5568") })); joint.position.set(-1, 2, 0); g.add(joint);
    const muscle = color => { const m = ball(1, M(color, { roughness: 0.5 })); g.add(m); return m; };
    const bi = muscle("#e8485a"), tri = muscle("#b93a72");
    const tendons = [0, 1, 2, 3].map(() => { const t = cyl(0.045, 0.045, 1, M("#ffffff"), 8); g.add(t); return t; });
    const span = (mesh, a, b) => { const d = b.clone().sub(a); mesh.position.copy(a).add(d.clone().multiplyScalar(0.5)); mesh.quaternion.setFromUnitVectors(V([0, 1, 0]), d.clone().normalize()); return d.length(); };
    const t1 = tag(L("biceps", "bíceps"), "#ff9bab", 0.35, 3.9, 0.5, g), t2 = tag(L("triceps", "tríceps"), "#f5a8cf", -2.55, 3.9, 0.5, g);
    tag(L("tendon", "tendón"), "#ffffff", -2.45, 1.75, 0.6, g, 0.9);
    S.tick = (dt, t) => {
      dt = Math.max(0, dt); shown += (bend - shown) * Math.min(1, dt * 3);
      const ang = shown * 2.25; fore.rotation.z = ang;
      const at = d => V([-1 + Math.sin(ang) * d, 2 - Math.cos(ang) * d, 0]);
      const draw = (m, a, b, fat, tA, tB, from, to) => {
        const mid = a.clone().add(b).multiplyScalar(0.5); m.position.copy(mid);
        const len = a.distanceTo(b); m.quaternion.setFromUnitVectors(V([0, 1, 0]), b.clone().sub(a).normalize()); m.scale.set(fat, len / 2, fat);
        tA.scale.y = span(tA, from, a); tB.scale.y = span(tB, b, to);
      };
      const biTop = V([-0.62, 4.5, 0.1]), biLow = at(0.7).add(V([0.08, 0.08, 0.1]));
      const triTop = V([-1.42, 4.5, -0.05]), triLow = V([-1.32 - shown * 0.05, 1.9 - shown * 0.22, 0]);
      draw(bi, biTop.clone().lerp(biLow, 0.12), biTop.clone().lerp(biLow, 0.84), 0.22 + shown * 0.24, tendons[0], tendons[1], biTop, biLow);
      draw(tri, triTop.clone().lerp(triLow, 0.14), triTop.clone().lerp(triLow, 0.84), 0.38 - shown * 0.18, tendons[2], tendons[3], triTop, triLow);
      sway(g, t, 0.18);
    };
  });
  if (!ok) return null;
  return { set: v => { bend = v; } };
}

/* ---------------------------------------------------------------- 3 signals: a planned catch and an automatic withdrawal */
const NERVE = {
  catch: [[[1.9, 5.5, 2], [0.25, 5.65, 0.5]], [[0.25, 5.65, 0.5], [0, 5.9, 0.1]], [[0, 5.9, 0.1], [0, 4.6, -0.1], [0, 4.2, 0]], [[0, 4.2, 0], [0.9, 4.4, 0.2], [1.4, 3.8, 0.2]]],
  reflex: [[[1.65, 2.3, 0.4], [1.6, 3.3, 0.1], [0.9, 4.0, 0], [0, 3.9, -0.1]], [[0, 3.9, -0.1], [0.5, 4.35, 0.3], [1.3, 4.1, 0.25], [1.38, 3.7, 0.25]], [[0, 3.9, -0.1], [0, 4.9, -0.1], [0, 5.9, 0.1]]]
};
export function nerveScene(host) {
  let mode = "catch", clock = 0, sets = null, ball3 = null, pin = null, arm = null;
  const ok = stage(host, { cam: [0.5, 3.9, 9.4], target: [0.2, 3.7, 0], fov: 40, wide: 1.1, bg: "#0b1630" }, (S, sc) => {
    floor(sc); const g = new T3.Group(); sc.add(g); person(g, 0, 1, "#a9d8ff", 0.12);
    const brain = ball(0.42, M("#ff9bab", { emissive: C("#3a0c18") })); brain.position.set(0, 5.85, 0.05); g.add(brain);
    g.add(tube([[0, 5.6, -0.1], [0, 4.6, -0.15], [0, 3.4, -0.15], [0, 2.6, -0.1]], 0.1, M("#ffe08a", { emissive: C("#4a3600") })));
    const eye = ball(0.12, M("#ffffff", { emissive: C("#556") })); eye.position.set(0.25, 5.65, 0.5); g.add(eye);
    arm = ball(0.28, M("#e8485a")); arm.scale.set(0.8, 1.6, 0.8); arm.position.set(1.38, 3.75, 0.2); g.add(arm);
    ball3 = ball(0.34, M("#ffffff", { roughness: 0.35 })); g.add(ball3);
    pin = cyl(0, 0.13, 0.6, M("#ffd45c", { emissive: C("#5a3a00") }), 10); g.add(pin);
    sets = {};
    for (const k of Object.keys(NERVE)) sets[k] = NERVE[k].map(p => { const line = tube(p, 0.04, glass("#29e3d4", 0.55), 40); g.add(line); const dot = ball(0.15, M("#ffffff", { emissive: C("#29e3d4") })); g.add(dot); const halo = glow("120,255,240", 0.9, g); return { line, dot, halo, c: curve(p) }; });
    tag(L("brain", "encéfalo"), "#ff9bab", -1.5, 6.2, 0, g); tag(L("spinal cord", "médula espinal"), "#ffe08a", -2, 3.4, 0, g); tag(L("muscle", "músculo"), "#ff8a94", 2.75, 3.75, 0, g);
    S.tick = (dt, t) => {
      dt = Math.max(0, dt); clock += dt * (reduced() ? 0.35 : 1);
      const steps = mode === "catch" ? 4 : 3, per = mode === "catch" ? 0.9 : 0.55, T = clock % (steps * per + 1.6);
      ball3.visible = mode === "catch"; pin.visible = mode === "reflex";
      const fly = Math.min(1, T / (steps * per)); ball3.position.set(2.9 - fly * 1.3, 5.4 - fly * 3.1, 2.6 - fly * 2.2);
      pin.position.set(1.78, 2.05, 0.4); pin.rotation.z = 0.9;
      for (const k of Object.keys(sets)) sets[k].forEach((s, i) => {
        s.line.visible = k === mode;
        /* in the reflex, the motor route and the route up to the brain start together */
        const start = k === "reflex" && i === 2 ? per * 1.35 : i * per, u = (T - start) / per;
        const on = k === mode && u >= 0 && u <= 1; s.dot.visible = s.halo.visible = on; if (on) { const p = s.c.getPoint(u); s.dot.position.copy(p); s.halo.position.copy(p); }
      });
      const fired = mode === "catch" ? T > per * 4 : T > per * 2; arm.scale.set(fired ? 1.15 : 0.8, fired ? 1.15 : 1.6, fired ? 1.15 : 0.8);
      sway(g, t, 0.1);
    };
  });
  if (!ok) return null;
  return { run: k => { mode = k; clock = 0; } };
}

/* ---------------------------------------------------------------- 5 one nephron: filter, take back, send on. ADH changes how much water returns */
export function nephronScene(host) {
  let adh = 0.4, urine = null, back = null, level = null;
  const ok = stage(host, { cam: [0, 3.2, 10], target: [0, 2.9, 0], fov: 40, wide: 1.4, bg: "#101c26" }, (S, sc) => {
    floor(sc, "#1d3440"); const g = new T3.Group(); sc.add(g);
    const cup = ball(0.75, glass("#ffd45c", 0.28)); cup.position.set(-3.2, 4.7, 0); g.add(cup);
    const knot = new T3.Mesh(new T3.TorusKnotGeometry(0.34, 0.09, 80, 10, 2, 3), M("#ff4d5e")); knot.position.copy(cup.position); g.add(knot);
    const path = [[-3.2, 4.4, 0], [-2.3, 4.3, 0], [-1.5, 4.8, 0.2], [-0.9, 4.1, 0], [-0.7, 1.4, 0], [-0.2, 1.1, 0], [0.3, 1.5, 0], [0.5, 4.2, 0], [1.3, 4.7, 0.2], [2.1, 4.4, 0], [2.6, 3.6, 0], [2.7, 1.5, 0]];
    g.add(tube(path, 0.2, glass("#ffd45c", 0.34), 140));
    const blood = [[-4.4, 5.3, 0], [-3.2, 5.1, 0], [-2.2, 3.7, -0.6], [0, 3.3, -0.8], [1.5, 3.6, -0.6], [3.9, 3.9, -0.4]];
    g.add(tube(blood, 0.22, glass("#ff4d5e", 0.3), 90));
    const cells = stream(g, blood, 14, "#c62a40", 0.11);
    const waste = stream(g, path, 18, "#c9a227", 0.07), glucose = [-1.9, -0.6, 0.6].map(x => stream(g, [[x, 4.5, 0], [x + 0.25, 4, -0.4], [x + 0.35, 3.45, -0.75]], 4, "#ffffff", 0.07));
    back = [[0.4, 2.2], [0.5, 3.2], [2.5, 3.9], [2.65, 2.9], [2.7, 2.2]].map(([x, y]) => stream(g, [[x, y, 0], [x - 0.35, y + 0.35, -0.45], [x - 0.65, Math.max(y + 0.2, 3.45), -0.75]], 3, "#7fe9ff", 0.085));
    const jar = cyl(0.65, 0.65, 1.5, glass("#d8f3ff", 0.25)); jar.position.set(2.7, 0.75, 0); g.add(jar);
    level = cyl(0.6, 0.6, 1, M("#ffd45c", { transparent: true, opacity: 0.85 })); g.add(level);
    tag(L("filter", "filtro"), "#ffd45c", -3.2, 6.0, 0, g); tag(L("blood", "sangre"), "#ff9bab", 3.8, 4.8, 0, g); tag(L("urine", "orina"), "#ffe08a", 3.9, 0.8, 0.3, g); tag(L("tubule", "túbulo"), "#fff2c0", -0.1, 0.5, 0.6, g);
    let shownH = 1;
    S.tick = (dt, t) => {
      dt = Math.max(0, dt); const s = reduced() ? 0.25 : 1;
      cells.step(dt * 0.1 * s); waste.step(dt * 0.09 * s); glucose.forEach(x => x.step(dt * 0.45 * s));
      back.forEach((x, i) => { x.visible = i < 1 + Math.round(adh * 4); x.step(dt * 0.4 * s); });
      shownH += ((1.25 - adh * 0.95) - shownH) * Math.min(1, dt * 2);
      level.scale.y = shownH; level.position.y = 0.05 + shownH / 2;
      level.material.color.set("#fff3a8").lerp(C("#c88400"), adh).convertSRGBToLinear();
      knot.rotation.z = t * 0.3; sway(g, t, 0.12);
    };
  });
  if (!ok) return null;
  return { set: v => { adh = v; } };
}
