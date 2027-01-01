/* 3D scenes of the Biodiversity Revision Hub (vendored Three.js). Each has a text equivalent on the page. */
import { stage, C, M, T3, tex, speckle, labelSprite, glowTexture } from "../../../../../../engine/hub/stage3d.js?v=2";
import { L, reduced } from "../../../../../../engine/hub/hub.js?v=4";

const rnd = (a, b) => a + Math.random() * (b - a);
const ball = (r, mat) => new T3.Mesh(new T3.SphereGeometry(r, 24, 18), mat);
const cyl = (a, b, h, mat, s = 18) => new T3.Mesh(new T3.CylinderGeometry(a, b, h, s), mat);
const boxm = (w, h, d, mat) => new T3.Mesh(new T3.BoxGeometry(w, h, d), mat);
const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const V = a => new T3.Vector3(...a);
function tag(text, color, x, y, z, parent, k = 1.25) { const s = labelSprite(T3, text, color); s.position.set(x, y, z); s.scale.multiplyScalar(k); s.material.depthTest = false; s.renderOrder = 9; parent.add(s); return s; }
const tube = (pts, r, mat, n = 32) => new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(V)), n, r, 8), mat);
/* a rounded bone or limb segment between two points */
function seg(a, b, r, mat) {
  const g = new T3.Group(), A = V(a), B = V(b), d = B.clone().sub(A);
  const m = cyl(r, r, d.length(), mat, 12); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V([0, 1, 0]), d.normalize()); g.add(m);
  const e1 = ball(r * 1.15, mat), e2 = e1.clone(); e1.position.copy(A); e2.position.copy(B); g.add(e1, e2);
  return g;
}
const bubbles = (n, spread, h) => {
  const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([rnd(-spread, spread), rnd(0, h), rnd(-spread, spread * 0.6)], i * 3);
  const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.BufferAttribute(p, 3));
  return new T3.Points(g, new T3.PointsMaterial({ size: 0.09, map: glowTexture(T3, "200,245,255"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0.7 }));
};
function rise(pts, dt, h, speed = 0.25) { const p = pts.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * speed * (1 + (i % 3) * 0.3); if (y > h) y = 0; p.setY(i, y); } p.needsUpdate = true; }

/* ---------------------------------------------------------------- swimmers */
/* triangular fin lying in the x-y plane */
function fin(pts, mat, depth = 0.05) {
  const s = new T3.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) s.quadraticCurveTo(...pts[i]); s.closePath();
  const m = new T3.Mesh(new T3.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), mat); m.position.z = -depth / 2; return m;
}
export function swimmer(kind) {
  const dolphin = kind === "dolphin", g = new T3.Group();
  const skin = M(dolphin ? "#6f9fc4" : "#7d8a95", { roughness: dolphin ? 0.28 : 0.55 }), belly = M("#dfe9ee", { roughness: 0.5 });
  const prof = [[0.01, -1.55], [0.1, -1.2], [0.24, -0.75], [0.38, -0.2], [0.42, 0.25], [0.36, 0.7], [0.24, 1.05], [dolphin ? 0.1 : 0.16, 1.3], [0.01, dolphin ? 1.5 : 1.62]].map(p => new T3.Vector2(p[0], p[1]));
  const bg = new T3.LatheGeometry(prof, 32); bg.rotateZ(-Math.PI / 2);
  const body = new T3.Mesh(bg, skin); g.add(body);
  const under = new T3.Mesh(bg.clone(), belly); under.scale.set(0.93, 0.8, 0.94); under.position.y = -0.11; g.add(under);
  if (dolphin) { const beak = cyl(0.04, 0.11, 0.42, skin); beak.rotation.z = -Math.PI / 2; beak.position.set(1.57, -0.06, 0); g.add(beak); const hole = ball(0.06, M("#1d3346")); hole.scale.y = 0.4; hole.position.set(0.62, 0.38, 0); g.add(hole); }
  const dorsal = fin([[-0.35, 0], [-0.15, 0.4, -0.38, 0.62], [0.2, 0.42, 0.35, 0]], skin); dorsal.position.set(0, 0.36, -0.02); g.add(dorsal);
  for (const s of [1, -1]) { const f = fin([[0, 0], [-0.1, -0.35, -0.5, -0.55], [-0.05, -0.2, 0.3, 0]], skin); f.position.set(0.45, -0.22, s * 0.3); f.rotation.x = -s * 0.5; g.add(f); }
  const tail = new T3.Group(); tail.position.x = -1.5;
  if (dolphin) { const t = fin([[0.1, 0], [-0.2, 0.28, -0.55, 0.62], [-0.28, 0.1, -0.22, 0], [-0.28, -0.1, -0.55, -0.62], [-0.2, -0.28, 0.1, 0]], skin); t.rotation.x = Math.PI / 2; t.position.set(0, 0.02, 0); tail.add(t); }
  else tail.add(fin([[0.1, 0], [-0.25, 0.35, -0.6, 0.8], [-0.32, 0.2, -0.22, 0], [-0.3, -0.18, -0.45, -0.4], [-0.15, -0.2, 0.1, 0]], skin));
  g.add(tail);
  for (const s of [1, -1]) { const e = ball(0.055, M("#0b1116", { roughness: 0.15 })); e.position.set(1.08, 0.05, s * 0.225); g.add(e); }
  if (!dolphin) for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const slit = boxm(0.022, 0.22, 0.015, M("#2c3640")); slit.position.set(0.68 - i * 0.09, -0.02, s * (0.355 + i * 0.012)); slit.rotation.z = -0.15; g.add(slit); }
  shadow(g);
  g.userData = { tail, dolphin, mats: [skin, belly], swim: t => { if (dolphin) tail.rotation.z = Math.sin(t * 4) * 0.18; else tail.rotation.y = Math.sin(t * 4) * 0.28; } };
  return g;
}
const seaSurface = (y, w = 16) => {
  const g = new T3.PlaneGeometry(w, w * 0.6, 48, 28); g.rotateX(-Math.PI / 2);
  const m = new T3.Mesh(g, new T3.MeshStandardMaterial({ color: C("#3fc6d8"), transparent: true, opacity: 0.34, roughness: 0.15, metalness: 0.1, side: T3.DoubleSide, depthWrite: false })); m.position.y = y;
  m.userData.wave = (t, a = 0.07) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 1.4 + t * 1.5) * a + Math.cos(p.getZ(i) * 1.9 + t) * a * 0.6); p.needsUpdate = true; g.computeVertexNormals(); };
  return m;
};
const seabed = sc => {
  const sand = new T3.Mesh(new T3.PlaneGeometry(30, 20), M("#ffffff", { map: speckle("#6e5a38", "#55432a", "#8c7550", 8), roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; sc.add(sand);
  const weeds = [];
  for (let i = 0; i < 26; i++) {
    const x = rnd(-7, 7), z = rnd(-4, -0.8);
    if (i % 2) { const r = new T3.Mesh(new T3.DodecahedronGeometry(rnd(0.15, 0.6), 0), M("#4c6472", { flatShading: true })); r.position.set(x, 0.1, z); sc.add(shadow(r)); }
    else { const h = rnd(0.5, 1.5), w = tube([[0, 0, 0], [0.12, h * 0.4, 0], [-0.08, h * 0.75, 0], [0.06, h, 0]], 0.04, M(i % 4 ? "#2f9e6b" : "#c2643f"), 16); w.position.set(x, 0, z); sc.add(w); weeds.push(w); }
  }
  return weeds;
};

export function heroScene(host) {
  return stage(host, { cam: [0, 3.1, 9.4], target: [0, 2.4, 0], fov: 40, wide: 1.2, bg: "#07233a" }, (S, sc) => {
    const weeds = seabed(sc), sea = seaSurface(4.4), bub = bubbles(110, 6, 4.2); sc.add(sea, bub);
    const boat = new T3.Group(), hull = new T3.Mesh(new T3.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M("#e4573d", { side: T3.DoubleSide })); hull.scale.set(1.35, 0.55, 0.62); boat.add(hull);
    const deck = cyl(0.9, 0.9, 0.06, M("#c99a5c")); deck.scale.set(1.35, 1, 0.62); boat.add(deck);
    const mast = cyl(0.035, 0.035, 1.2, M("#e9e2d0")); mast.position.y = 0.6; boat.add(mast);
    const flag = boxm(0.45, 0.28, 0.02, M("#ffc45c")); flag.position.set(0.23, 1.02, 0); boat.add(flag); boat.position.set(-2.4, 4.52, -0.6); sc.add(shadow(boat));
    const a = swimmer("dolphin"), b = swimmer("shark"); a.scale.setScalar(0.95); b.scale.setScalar(0.95); sc.add(a, b);
    const q = tag("?", "#ffc45c", 0, 2.5, 0.8, sc, 2);
    S.tick = (dt, t) => {
      const s = reduced() ? 0.2 : 1;
      sea.userData.wave(t * s); rise(bub, dt, 4.2); boat.rotation.z = Math.sin(t * 1.3) * 0.05 * s;
      a.position.set(Math.sin(t * 0.25 * s) * 2.6 + 0.7, 2.75 + Math.sin(t * 0.8 * s) * 0.3, 0.4); a.rotation.y = Math.cos(t * 0.25 * s) >= 0 ? 0 : Math.PI; a.userData.swim(t * s);
      b.position.set(Math.sin(t * 0.22 * s + 2.4) * 2.8, 1.45 + Math.sin(t * 0.6 * s) * 0.18, -0.2); b.rotation.y = Math.cos(t * 0.22 * s + 2.4) >= 0 ? 0 : Math.PI; b.userData.swim(t * s * 0.9);
      weeds.forEach((w, i) => (w.rotation.z = Math.sin(t * s + i) * 0.08));
      q.position.y = 2.35 + Math.sin(t * 1.5) * 0.08;
    };
  });
}

/* the opening mystery: two shadows, then breathing, support and young are revealed one at a time */
export function swimScene(host) {
  const on = {};
  let parts = null;
  const apply = () => {
    if (!parts) return;
    const { a, b, spineA, spineB, calf, pup, spout, flow, tags } = parts, solid = on.breathe || on.support || on.young;
    [a, b, calf, pup].forEach(m => m.userData.mats.forEach(x => { x.color.copy(x.userData.c || (x.userData.c = x.color.clone())); if (!solid) x.color.multiplyScalar(0.03); x.transparent = !!on.support; x.opacity = on.support ? 0.28 : 1; x.depthWrite = !on.support; }));
    spineA.visible = spineB.visible = !!on.support; calf.visible = pup.visible = !!on.young; spout.visible = flow.visible = !!on.breathe;
    tags.breathe.forEach(t => (t.visible = !!on.breathe && !on.support && !on.young)); tags.support.forEach(t => (t.visible = !!on.support && !on.young)); tags.young.forEach(t => (t.visible = !!on.young));
  };
  const S = stage(host, { cam: [0, 2.7, 7.6], target: [0, 2, 0], fov: 40, wide: 1.35, bg: "#07233a", auto: 0 }, (S, sc) => {
    const weeds = seabed(sc), sea = seaSurface(3.6), bub = bubbles(70, 5, 3.5); sc.add(sea, bub);
    const a = swimmer("dolphin"), b = swimmer("shark"), calf = swimmer("dolphin"), pup = swimmer("shark"); sc.add(a, b, calf, pup);
    calf.scale.setScalar(0.42); pup.scale.setScalar(0.38);
    const spine = (col, body) => { const g = new T3.Group(), mat = M(col, { emissive: C(col).multiplyScalar(0.25) }); for (let i = 0; i < 20; i++) { const v = ball(0.065 - Math.abs(i - 11) * 0.002, mat); v.position.set(-1.35 + i * 0.125, 0.06 + Math.sin(i / 19 * Math.PI) * 0.1, 0); g.add(v); } const skull = ball(0.17, mat); skull.scale.set(1.4, 0.8, 0.8); skull.position.set(1.18, 0.03, 0); g.add(skull); g.add(seg([0.5, -0.1, 0], [0.22, -0.48, 0.3], 0.035, mat)); body.add(g); return g; };
    const spineA = spine("#fff3d6", a), spineB = spine("#6fe3ff", b);
    const spout = bubbles(36, 0.14, 0.8); sc.add(spout); const flow = bubbles(30, 0.1, 0.5); sc.add(flow);
    const tags = { breathe: [tag(L("lungs: breathes air", "pulmones: respira aire"), "#ffe0a8", -1.7, 4.15, 0.5, sc), tag(L("gills: oxygen from water", "branquias: oxígeno del agua"), "#c9f6ff", 1.6, 0.6, 0.8, sc)], support: [tag(L("skeleton of bone", "esqueleto de hueso"), "#fff3d6", -1.7, 3.55, 0.5, sc), tag(L("skeleton of cartilage", "esqueleto de cartílago"), "#c9f6ff", 1.6, 0.6, 0.8, sc)], young: [tag(L("calf drinks milk", "la cría mama leche"), "#c9ffd8", -1.9, 3.55, 0.6, sc), tag(L("pup: no milk", "cría: sin leche"), "#ffd0dc", 1.9, 0.6, 0.9, sc)] };
    parts = { a, b, spineA, spineB, calf, pup, spout, flow, tags }; apply();
    S.tick = (dt, t) => {
      const s = reduced() ? 0.25 : 1; sea.userData.wave(t * s, 0.05); rise(bub, dt, 3.5); rise(spout, dt, 0.8, 0.9); rise(flow, dt, 0.5, 0.5);
      const ya = on.breathe && !on.support && !on.young ? 3.2 : 2.55;
      a.position.y += (ya + Math.sin(t * 1.1 * s) * 0.07 - a.position.y) * Math.min(1, dt * 2.5); a.position.x = -1.6; a.userData.swim(t * s);
      b.position.set(1.6, 1.45 + Math.sin(t * s + 2) * 0.08, 0.2); b.userData.swim(t * s);
      calf.position.set(-2.15, a.position.y - 0.62, 0.35); calf.userData.swim(t * s * 1.3); pup.position.set(0.9, 0.85, 0.7); pup.userData.swim(t * s * 1.3);
      spout.position.set(a.position.x + 0.62, a.position.y + 0.4, 0); flow.position.set(b.position.x + 0.35, b.position.y - 0.1, 0.45);
      weeds.forEach((w, i) => (w.rotation.z = Math.sin(t * s + i) * 0.08));
    };
    a.position.y = 2.55;
  });
  return S && { reveal: k => { on[k] = true; apply(); } };
}

/* ---------------------------------------------------------------- a crab whose leg joint can be blocked; an octopus arm that curls */
export function moveScene(host) {
  let who = "crab", blocked = false, parts = null;
  const apply = () => { if (!parts) return; parts.crab.visible = who === "crab"; parts.octo.visible = who === "octo"; parts.tape.forEach(m => (m.visible = blocked)); parts.suck.forEach(m => (m.visible = !blocked)); };
  const S = stage(host, { cam: [0, 3.4, 6], target: [0, 0.7, 0], fov: 40, wide: 1.35, bg: "#0a2436" }, (S, sc) => {
    const sand = cyl(4.2, 4.2, 0.2, M("#ffffff", { map: speckle("#6b5534", "#503e26", "#86704a", 4), roughness: 1 }), 60); sand.position.y = -0.1; sand.receiveShadow = true; sc.add(sand);
    const shell = M("#d9653b", { roughness: 0.4 }), dark = M("#8c3a20"), tapeMat = M("#d8dde2", { roughness: 0.3 });
    const crab = new T3.Group(), legs = [], tape = [], suck = [];
    const carapace = ball(0.9, shell); carapace.scale.set(1.15, 0.5, 0.85); carapace.position.y = 0.85; crab.add(carapace);
    for (const s of [1, -1]) {
      const eye = ball(0.09, M("#101418", { roughness: 0.1 })); eye.position.set(s * 0.25, 1.38, 0.68); crab.add(seg([s * 0.25, 1.1, 0.62], [s * 0.25, 1.36, 0.68], 0.045, dark), eye);
      for (let i = 0; i < 3; i++) {
        const hip = new T3.Group(); hip.position.set(s * 0.9, 0.8, 0.35 - i * 0.42);
        hip.add(seg([0, 0, 0], [s * 0.62, 0.28, -i * 0.08], 0.09, shell));
        const knee = new T3.Group(); knee.position.set(s * 0.62, 0.28, -i * 0.08); knee.add(seg([0, 0, 0], [s * 0.45, -0.98, -i * 0.05], 0.065, dark)); hip.add(knee);
        const t = new T3.Mesh(new T3.TorusGeometry(0.13, 0.055, 8, 20), tapeMat); t.rotation.y = Math.PI / 2; knee.add(t); tape.push(t);
        crab.add(hip); legs.push({ hip, knee, s, i });
      }
      const arm = new T3.Group(); arm.position.set(s * 0.8, 0.85, 0.6); arm.add(seg([0, 0, 0], [s * 0.4, 0.1, 0.5], 0.13, shell));
      for (const up of [1, -1]) { const c = new T3.Mesh(new T3.ConeGeometry(0.11, 0.55, 12), shell); c.rotation.x = Math.PI / 2; c.position.set(s * 0.4, 0.1 + up * 0.09, 0.85); c.rotation.z = up * 0.25; arm.add(c); }
      crab.add(arm);
    }
    sc.add(shadow(crab));
    const octo = new T3.Group(), skin = M("#c24f7a", { roughness: 0.35 }), pale = M("#ffd3c2");
    const head = ball(0.62, skin); head.scale.set(1, 1.25, 1); head.position.set(-1.5, 1.35, 0); head.rotation.z = 0.35; octo.add(head);
    for (const z of [0.5, -0.1]) { const e = ball(0.11, M("#f8e9a0", { roughness: 0.2 })), p = ball(0.05, M("#111")); e.position.set(-1.05, 1.35, z); p.position.set(-0.96, 1.35, z + 0.03); octo.add(e, p); }
    for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.6; octo.add(tube([[-1.4, 0.9, 0], [-1.4 + Math.cos(a) * 0.8, 0.25, Math.sin(a) * 0.9], [-1.4 + Math.cos(a) * 1.5, 0.12, Math.sin(a) * 1.5], [-1.4 + Math.cos(a) * 1.7, 0.4, Math.sin(a) * 1.65]], 0.09, skin)); }
    const chain = []; let prev = octo;
    for (let i = 0; i < 14; i++) {
      const j = new T3.Group(); if (i) j.position.x = 0.23; else j.position.set(-1.05, 0.8, 0.25);
      const r = 0.19 - i * 0.011; j.add(seg([0, 0, 0], [0.23, 0, 0], r, skin));
      const dot = cyl(r * 0.62, r * 0.75, 0.06, pale, 14); dot.position.set(0.11, -r - 0.015, 0); j.add(dot); suck.push(dot);
      const strip = boxm(0.24, 0.035, r * 1.7, tapeMat); strip.position.set(0.11, -r - 0.02, 0); j.add(strip); tape.push(strip);
      prev.add(j); prev = j; chain.push(j);
    }
    sc.add(shadow(octo));
    const prey = new T3.Mesh(new T3.IcosahedronGeometry(0.22, 1), M("#6fb3e0", { flatShading: true })); prey.position.set(1.75, 0.25, 0.25); sc.add(shadow(prey));
    parts = { crab, octo, tape, suck }; apply();
    S.tick = (dt, t) => {
      const s = reduced() ? 0.2 : 1;
      legs.forEach(l => { const w = Math.sin(t * 3 * s + l.i * 2 + (l.s > 0 ? 0 : 1.5)); l.hip.rotation.z = l.s * w * 0.14; l.knee.rotation.z = blocked ? 0 : l.s * -w * 0.4; });
      const reach = (Math.sin(t * 0.9 * s) + 1) / 2;
      chain.forEach((j, i) => (j.rotation.z = (i < 2 ? 0.12 : -0.015) + (1 - reach) * (i > 5 ? 0.26 : 0.02) - (i > 1 && i < 6 ? 0.08 : 0)));
      prey.visible = who === "octo";
      const grab = !blocked && who === "octo" && reach < 0.35; prey.position.y = 0.25 + (grab ? (0.35 - reach) * 2 : 0); prey.position.x = 1.75 - (grab ? (0.35 - reach) * 1.4 : 0);
    };
  });
  return S && { show: w => { who = w; blocked = false; apply(); }, block: v => { blocked = v; apply(); } };
}

/* ---------------------------------------------------------------- the wave-swept rock */
export function shoreScene(host) {
  let parts = null, pulse = 0, held = true, grip = 0;
  const S = stage(host, { cam: [0, 3, 6.6], target: [0, 1.1, 0], fov: 40, wide: 1.35, bg: "#123352", auto: 0 }, (S, sc) => {
    const rock = new T3.Mesh(new T3.SphereGeometry(2.6, 24, 16), M("#ffffff", { map: speckle("#33424a", "#1f2b33", "#5a6a70", 3), roughness: 1, flatShading: true })); rock.scale.set(1.25, 0.42, 0.9); sc.add(shadow(rock));
    const top = 1.09;
    const limpet = new T3.Group(); limpet.position.set(0, top, 0.3);
    const foot = cyl(0.55, 0.6, 0.09, M("#e0a070", { roughness: 0.3 }), 32); foot.position.y = 0.04; limpet.add(foot);
    const shell = new T3.Mesh(new T3.ConeGeometry(0.72, 0.5, 40, 6, true), M("#ffffff", { map: tex((x, w, h) => { x.fillStyle = "#d9c7a0"; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.strokeStyle = i % 2 ? "#8a6b49" : "#f0e4c6"; x.lineWidth = 3; x.beginPath(); x.moveTo(i * w / 40, 0); x.lineTo(i * w / 40 + 4, h); x.stroke(); } }, 256, 64), side: T3.DoubleSide })); shell.position.y = 0.34; limpet.add(shell);
    sc.add(shadow(limpet));
    for (const [x, z, k] of [[-1.7, 0.6, 1], [-1.35, 0.95, 0.85], [-2, 0.95, 0.8]]) {
      const m = new T3.Group(); const sh = ball(0.28, M("#27304f", { roughness: 0.3, metalness: 0.2 })); sh.scale.set(0.6, 1.4, 0.45); sh.position.set(0, 0.45, 0); sh.rotation.z = 0.5; m.add(sh);
      for (let i = 0; i < 6; i++) m.add(tube([[-0.14, 0.18, 0], [-0.3 + i * 0.11, -0.03, rnd(-0.2, 0.2)]], 0.008, M("#c9b27a"), 4));
      m.position.set(x, top - 0.3, z); m.scale.setScalar(k); sc.add(shadow(m));
    }
    const algae = []; for (let i = 0; i < 90; i++) { const a = ball(rnd(0.025, 0.06), M("#5fbf5a")); a.scale.y = 0.35; const x = rnd(0.7, 2.2), z = rnd(-0.6, 1); a.position.set(x, 1.09 * Math.sqrt(Math.max(0, 1 - (x / 3.25) ** 2 - (z / 2.34) ** 2)) + 0.01, z); sc.add(a); algae.push(a); }
    const water = seaSurface(0.35, 12); water.material.color.copy(C("#0f7f96")); water.material.opacity = 0.6; sc.add(water);
    const moon = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, "210,235,255"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: 0.6 })); moon.position.set(3.6, 3.3, -5); moon.scale.set(2.6, 2.6, 1); sc.add(moon);
    for (let i = 0; i < 9; i++) { const crag = new T3.Mesh(new T3.DodecahedronGeometry(rnd(0.5, 1.2), 0), M("#1d3447", { flatShading: true })); crag.position.set(-6 + i * 1.5, 0.2, -3.6 - (i % 3) * 0.7); crag.scale.y = 1.4; sc.add(crag); }
    const wave = new T3.Group();
    for (let i = 0; i < 160; i++) { const b = ball(rnd(0.05, 0.17), new T3.MeshStandardMaterial({ color: C(i % 3 ? "#bfeeff" : "#ffffff"), transparent: true, opacity: 0.6, roughness: 0.2 })); b.position.set(rnd(-0.6, 0.6), rnd(0, 1.5), rnd(-1, 1.4)); wave.add(b); }
    wave.visible = false; sc.add(wave);
        parts = { limpet, wave, water };
    S.tick = (dt, t) => {
      const s = reduced() ? 0.3 : 1; water.userData.wave(t * s * (1 + pulse), 0.06 + pulse * 0.18);
      if (pulse > 0) { pulse = Math.max(0, pulse - dt * 0.8); const u = 1 - pulse; wave.visible = true; wave.position.set(-4 + u * 8, top - 0.2, 0.2);
        if (!held && u > 0.45) { limpet.position.x += dt * 4; limpet.position.y += dt * (u < 0.75 ? 1.6 : -2.4); limpet.rotation.z -= dt * 5; }
        else if (u > 0.4 && u < 0.6) limpet.rotation.z = Math.sin(t * 40) * 0.03 * s; }
      else { wave.visible = false; limpet.position.x += (0 - limpet.position.x) * Math.min(1, dt * 3); limpet.position.y += (top - limpet.position.y) * Math.min(1, dt * 3); limpet.rotation.z *= 0.9; }
      shell.position.y = 0.34 - grip * 0.07; foot.scale.setScalar(1 + grip * 0.14);
    };
  });
  return S && { hit: holds => { held = holds; pulse = 1; }, grip: g => { grip = g; } };
}

/* ---------------------------------------------------------------- one bone pattern, three limbs */
export const BONES = [["#ffd166", ["upper arm bone", "hueso del brazo"]], ["#4fd8ff", ["forearm bones", "huesos del antebrazo"]], ["#ff8fb3", ["wrist bones", "huesos de la muñeca"]], ["#9dffb0", ["finger bones", "huesos de los dedos"]]];
export function limbScene(host) {
  let mats = null, pick = -1;
  const apply = () => mats && mats.forEach((list, k) => list.forEach(m => { const dim = pick >= 0 && pick !== k; m.color.copy(m.userData.c); if (dim) m.color.multiplyScalar(0.12); m.emissive.copy(m.userData.c).multiplyScalar(pick === k ? 0.45 : dim ? 0 : 0.08); }));
  const S = stage(host, { cam: [0, 0.4, 8.8], target: [0, 0.15, 0], fov: 40, wide: 1.6, bg: "#101c30", auto: 0 }, (S, sc) => {
    mats = BONES.map(() => []);
    const mat = k => { const m = M(BONES[k][0], { roughness: 0.4 }); m.userData.c = m.color.clone(); mats[k].push(m); return m; };
    const skin = (pts, col) => { const s = new T3.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) s.quadraticCurveTo(...pts[i]); const m = new T3.Mesh(new T3.ShapeGeometry(s, 16), new T3.MeshStandardMaterial({ color: C(col), transparent: true, opacity: 0.2, side: T3.DoubleSide, depthWrite: false, roughness: 0.6 })); m.position.z = -0.08; return m; };
    const limb = (x, name, build) => { const g = new T3.Group(); g.position.x = x; build(g); sc.add(g); tag(name, "#ffffff", x, 2.65, 0, sc, 1.15); return g; };
    const limbs = [
      limb(-3.4, L("human arm", "brazo humano"), g => {
        g.add(seg([0, 2.1, 0], [0, 0.75, 0], 0.15, mat(0)), seg([-0.13, 0.65, 0], [-0.17, -0.55, 0], 0.085, mat(1)), seg([0.13, 0.65, 0], [0.15, -0.55, 0], 0.085, mat(1)));
        for (let i = 0; i < 6; i++) { const b = ball(0.085, mat(2)); b.position.set(-0.16 + (i % 3) * 0.16, -0.76 - Math.floor(i / 3) * 0.15, 0); g.add(b); }
        [[-0.2, -0.62, -0.38], [-0.13, -0.15, 0], [0, 0, 0], [0.12, 0.13, 0], [0.22, 0.27, 0.05]].forEach(([sx, dx, dy], i) => { const a = [sx, -1.05, 0], m = [sx + dx * 0.7, i ? -1.6 : -1.35, 0], e = [sx + dx, (i ? -2.1 : -1.65) - dy * 0.5, 0]; g.add(seg(a, m, 0.052, mat(3)), seg(m, e, 0.045, mat(3))); });
        g.add(skin([[-0.35, 2.2], [-0.5, 0.6, -0.4, -0.5], [-0.75, -1.2, -0.72, -1.7], [-0.4, -1.5, -0.3, -1.3], [-0.35, -2.4, 0.1, -2.3], [0.55, -2.3, 0.45, -0.7], [0.4, 0.6, 0.35, 2.2]], "#e8b088"));
      }),
      limb(0, L("bat wing", "ala de murciélago"), g => {
        g.add(seg([-1.15, 1.9, 0], [-0.35, 1.25, 0], 0.085, mat(0)), seg([-0.35, 1.25, 0], [0.25, 2.0, 0], 0.062, mat(1)), seg([-0.3, 1.14, 0], [0.18, 1.9, 0], 0.035, mat(1)));
        for (let i = 0; i < 4; i++) { const b = ball(0.07, mat(2)); b.position.set(0.25 + (i % 2) * 0.12, 2.0 - Math.floor(i / 2) * 0.12, 0); g.add(b); }
        g.add(seg([0.3, 2.05, 0], [0.05, 2.35, 0], 0.035, mat(3)));
        [[[1.15, 1.75], [1.65, 0.9]], [[0.95, 1.05], [1.25, -0.4]], [[0.55, 0.8], [0.5, -1.15]], [[0.1, 0.9], [-0.45, -1.25]]].forEach(([m, e]) => { g.add(seg([0.38, 1.9, 0], [...m, 0], 0.035, mat(3)), seg([...m, 0], [...e, 0], 0.028, mat(3))); });
        g.add(skin([[-1.2, 1.95], [-0.3, 2.2, 0.35, 2.1], [1.4, 1.9, 1.7, 0.9], [1.2, 0.5, 1.25, -0.4], [0.75, -0.2, 0.5, -1.15], [0.1, -0.5, -0.45, -1.25], [-0.9, 0.2, -1.2, 1.95]], "#a4739c"));
      }),
      limb(3.4, L("dolphin flipper", "aleta de delfín"), g => {
        g.add(seg([-0.2, 2.0, 0], [0, 1.35, 0], 0.22, mat(0)), seg([-0.17, 1.1, 0], [-0.2, 0.5, 0], 0.16, mat(1)), seg([0.22, 1.1, 0], [0.3, 0.55, 0], 0.14, mat(1)));
        for (let i = 0; i < 6; i++) { const b = ball(0.12, mat(2)); b.position.set(-0.22 + (i % 3) * 0.26, 0.26 - Math.floor(i / 3) * 0.24, 0); g.add(b); }
        [[-0.38, -0.1, 2], [-0.12, -0.05, 5], [0.16, 0.08, 5], [0.42, 0.2, 3], [0.6, 0.3, 1]].forEach(([x, dx, n], i) => { for (let k = 0; k < n; k++) g.add(seg([x + dx * k * 0.6, -0.28 - k * 0.34, 0], [x + dx * (k + 0.6) * 0.6, -0.28 - k * 0.34 - 0.21, 0], 0.07 - k * 0.006, mat(3))); });
        g.add(skin([[-0.6, 2.1], [-0.8, 0.4, -0.7, -0.6], [-0.5, -2.0, 0.35, -2.35], [0.9, -2.2, 0.9, -0.8], [0.85, 0.8, 0.35, 2.1]], "#6f9fc4"));
      })
    ];
    apply();
    S.tick = (dt, t) => { const s = reduced() ? 0 : 1; limbs.forEach((g, i) => (g.rotation.y = Math.sin(t * 0.7 + i) * 0.45 * s)); };
  });
  return S && { pick: k => { pick = k; apply(); } };
}

/* ---------------------------------------------------------------- the paper bridge between two books */
export function bridgeScene(host) {
  let paper = null, coins = null, state = { folded: false, load: 0, sag: 0, fail: false }, shown = 0, dirty = true;
  const S = stage(host, { cam: [0, 3.1, 7.2], target: [0, 1, 0], fov: 38, wide: 1.5, bg: "#1a2336", auto: 0 }, (S, sc) => {
    const table = boxm(11, 0.3, 5, M("#ffffff", { map: tex((x, w, h) => { x.fillStyle = "#8a5a34"; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.strokeStyle = i % 2 ? "rgba(60,32,14,.45)" : "rgba(220,170,110,.3)"; x.lineWidth = rnd(1, 3); const y = rnd(0, h); x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + rnd(-8, 8), w * 0.6, y + rnd(-8, 8), w, y); x.stroke(); } }, 512, 256), roughness: 0.6 })); table.position.y = -0.15; table.receiveShadow = true; sc.add(table);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const book = boxm(1.6, 0.36, 2.2, M(["#b8434b", "#2f7f86", "#d39a3a"][i])); book.position.set(s * 2.75 + s * i * 0.04, 0.18 + i * 0.37, 0); sc.add(shadow(book)); const pages = boxm(1.5, 0.28, 0.04, M("#f4efe2")); pages.position.set(book.position.x, book.position.y, 1.11); sc.add(pages); }
    const g = new T3.PlaneGeometry(5.4, 1.7, 60, 16); g.rotateX(-Math.PI / 2);
    g.setAttribute("color", new T3.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    paper = new T3.Mesh(g, M("#fbf8ef", { side: T3.DoubleSide, roughness: 0.9, vertexColors: true })); paper.position.y = 1.16; paper.castShadow = true; paper.receiveShadow = true; sc.add(paper);
    coins = new T3.Group(); const cm = M("#e8b84a", { metalness: 0.75, roughness: 0.28 });
    for (let i = 0; i < 16; i++) { const c = cyl(0.3, 0.3, 0.07, cm, 30); c.castShadow = true; coins.add(c); } sc.add(coins);
    S.tick = (dt) => {
      if (Math.abs(shown - state.sag) > 0.002 || dirty) {
        shown += (state.sag - shown) * Math.min(1, dt * 6); dirty = false;
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), mid = Math.max(0, 1 - (x / 2.05) ** 2); const rib = state.folded ? (Math.abs((((z + 0.85) / 0.425) % 2) - 1) - 0.5) * 0.42 : 0; p.setY(i, rib - shown * mid); const k = state.folded ? 0.62 + rib * 1.8 : 1; g.attributes.color.setXYZ(i, k, k, k); }
        g.attributes.color.needsUpdate = true;
        p.needsUpdate = true; g.computeVertexNormals();
      }
      coins.children.forEach((c, i) => { c.visible = i < state.load; const y = 1.16 - shown + (state.folded ? 0.24 : 0.04) + i * 0.075; c.position.set(state.fail ? (i % 4) * 0.35 - 0.5 : Math.sin(i * 9) * 0.015, state.fail ? 0.05 + Math.floor(i / 4) * 0.07 : y, state.fail ? 1.2 - (i % 3) * 0.3 : 0); });
    };
  });
  return S && { set: s => { if (s.folded !== state.folded) dirty = true; Object.assign(state, s); } };
}
