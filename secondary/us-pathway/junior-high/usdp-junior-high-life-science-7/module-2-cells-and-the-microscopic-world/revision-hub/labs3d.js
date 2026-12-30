/* 3D scenes of the Cells Revision Hub (vendored Three.js). Each has a text equivalent on the page. */
import { stage, bench, C, M, T3, tex, speckle, labelSprite, glowTexture } from "../../../../../../engine/hub/stage3d.js?v=2";
import { L, reduced } from "../../../../../../engine/hub/hub.js?v=4";

const rnd = (a, b) => a + Math.random() * (b - a);
/* a box with rounded corners, made by pushing the corners of a fine box onto a radius */
function rounded(w, h, d, r) {
  const g = new T3.BoxGeometry(w, h, d, 14, 14, 14), p = g.attributes.position, v = new T3.Vector3(), c = new T3.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)));
    v.sub(c).setLength(r).add(c); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
const glass = (hex, op, o = {}) => M(hex, Object.assign({ transparent: true, opacity: op, depthWrite: false, roughness: 0.15, metalness: 0.1, side: T3.DoubleSide }, o));
const ball = (r, mat) => new T3.Mesh(new T3.SphereGeometry(r, 28, 20), mat);
function tag(text, color, x, y, z, parent) { const s = labelSprite(T3, text, color); s.position.set(x, y, z); s.scale.multiplyScalar(0.75); s.material.depthTest = false; s.renderOrder = 9; parent.add(s); return s; }
const nucleus = r => { const g = new T3.Group(); const n = ball(r, M("#8d63d9", { map: speckle("#8d63d9", "#7449bf", "#a585ea"), roughness: 0.45 })); g.add(n); const n2 = ball(r * 0.34, M("#4b2a86")); n2.position.set(r * 0.3, r * 0.45, r * 0.62); g.add(n2); return g; };
function mitochondrion() {
  const g = new T3.Group(), body = ball(0.19, M("#ff9d4d", { roughness: 0.4 })); body.scale.set(1.9, 1, 1); g.add(body);
  for (let i = -2; i <= 2; i++) { const fold = new T3.Mesh(new T3.TorusGeometry(0.15, 0.022, 8, 20), M("#c2601a")); fold.position.x = i * 0.11; fold.rotation.y = Math.PI / 2; fold.scale.set(1 - Math.abs(i) * 0.14, 1 - Math.abs(i) * 0.14, 1); g.add(fold); }
  return g;
}
const chloroplast = () => { const m = ball(0.21, M("#43c463", { map: speckle("#43c463", "#2c9b49", "#7be08f"), roughness: 0.4 })); m.scale.set(1.4, 0.7, 1); return m; };

/* lesson 2: leaf, cheek and onion cells with removable parts */
export function cellScene(host) {
  let group = null, movers = [], want = ["leaf", new Set()];
  const S = stage(host, { cam: [0, 3, 6.1], target: [0, 1.35, 0], fov: 40, wide: 1.25 }, (S, sc) => {
    const dust = bench(sc, "#14283a");
    S.tick = (dt, t) => {
      dust.rotation.y = t * 0.03;
      if (reduced()) return;
      movers.forEach((m, i) => {
        if (m.userData.orbit) { const a = m.userData.a + t * 0.16; m.position.set(Math.cos(a) * m.userData.rx, m.userData.y + Math.sin(t + i) * 0.04, Math.sin(a) * m.userData.rz); m.rotation.y = -a; }
        else m.position.y = m.userData.y + Math.sin(t * 1.1 + i) * 0.04;
      });
    };
  });
  function build(type, off) {
    if (!S) return;
    if (group) S.scene.remove(group);
    group = new T3.Group(); group.position.y = 1.35; movers = []; S.scene.add(group);
    const on = k => !off.has(k);
    const W = type === "leaf" ? 3.4 : type === "onion" ? 4.4 : 3.2, H = type === "cheek" ? 1.3 : 2.1, D = type === "onion" ? 1.7 : 2.2;
    const orbiter = (o, a, rx, rz, y) => { o.userData = { orbit: 1, a, rx, rz, y }; o.position.set(Math.cos(a) * rx, y, Math.sin(a) * rz); o.rotation.y = -a; group.add(o); movers.push(o); };
    if (type !== "cheek") {
      if (on("wall")) {
        const g = rounded(W + 0.3, H + 0.3, D + 0.3, 0.3);
        const w = new T3.Mesh(g, glass("#9be06a", 0.14)); w.renderOrder = 3; group.add(w);
        const frame = new T3.LineSegments(new T3.EdgesGeometry(new T3.BoxGeometry(W + 0.2, H + 0.2, D + 0.2)), new T3.LineBasicMaterial({ color: C("#c9f59a") })); group.add(frame);
        tag(L("cell wall", "pared celular"), "#d5ffb0", -W / 2 - 0.2, H / 2 + 0.45, D / 2, group);
      }
      if (on("membrane")) { const m = new T3.Mesh(rounded(W, H, D, 0.35), glass("#ffd166", 0.2)); m.renderOrder = 2; group.add(m); tag(L("membrane", "membrana"), "#ffe3a0", W / 2 + 0.3, H / 2 + 0.1, D / 2, group); }
    } else if (on("membrane")) {
      const g = new T3.SphereGeometry(1, 48, 32), p = g.attributes.position, v = new T3.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.09 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.z * 2.7) + 0.05 * Math.sin(v.y * 4 + v.x * 5); p.setXYZ(i, v.x * k * 1.85, v.y * k * 0.72, v.z * k * 1.35); }
      g.computeVertexNormals(); const m = new T3.Mesh(g, glass("#ffd166", 0.26)); m.renderOrder = 2; group.add(m);
      tag(L("membrane", "membrana"), "#ffe3a0", 1.7, 0.8, 0.8, group);
    }
    if (on("cytoplasm")) {
      const n = 170, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([rnd(-W / 2.3, W / 2.3), rnd(-H / 2.6, H / 2.6), rnd(-D / 2.6, D / 2.6)], i * 3);
      const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.BufferAttribute(a, 3));
      group.add(new T3.Points(g, new T3.PointsMaterial({ size: 0.09, map: glowTexture(T3, "140,225,255"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })));
      tag(L("cytoplasm", "citoplasma"), "#b8ecff", -W / 2 + 0.1, -H / 2 - 0.35, D / 2, group);
    }
    const big = type !== "cheek";
    if (big && on("vacuole")) { const v = ball(1, glass("#3aa7ff", 0.45)); v.scale.set(W * 0.27, H * 0.33, D * 0.27); v.position.x = type === "onion" ? 0.35 : 0.1; v.userData.y = 0; group.add(v); movers.push(v); tag(L("vacuole", "vacuola"), "#a9d8ff", 0.2, 0, D / 2 + 0.2, group); }
    if (on("nucleus")) {
      const n = nucleus(type === "cheek" ? 0.44 : 0.36); n.position.set(type === "cheek" ? 0 : -W / 2 + 0.6, type === "cheek" ? 0 : 0.3, 0.2); n.userData.y = n.position.y; group.add(n); movers.push(n);
      tag(L("nucleus", "núcleo"), "#dcc6ff", n.position.x, n.position.y + 0.65, 0.3, group);
    }
    if (on("mito")) {
      const n = 5; for (let i = 0; i < n; i++) orbiter(mitochondrion(), i / n * 6.283 + 0.5, W * 0.36, D * 0.33, (i % 2 ? -1 : 1) * H * 0.2);
      tag(L("mitochondrion", "mitocondria"), "#ffc99a", W / 2 - 0.2, -H / 2 - 0.35, D / 2, group);
    }
    if (type === "leaf" && on("chloro")) {
      for (let i = 0; i < 16; i++) orbiter(chloroplast(), i / 16 * 6.283, W * 0.4, D * 0.38, rnd(-H * 0.36, H * 0.36));
      tag(L("chloroplast", "cloroplasto"), "#b9f7c4", 0.3, H / 2 + 0.45, D / 2, group);
    }
    group.traverse(m => { if (m.isMesh && !m.material.transparent) m.castShadow = true; });
  }
  build(...want);
  return { set: (type, off) => build(type, off) };
}

/* lesson 3: four specialised cells */
export function specialScene(host) {
  let group = null, tick = null;
  const S = stage(host, { cam: [0, 2.2, 4.7], target: [0, 1.3, 0], fov: 40, wide: 1.15 }, (S, sc) => {
    const dust = bench(sc, "#1a2238");
    S.tick = (dt, t) => { dust.rotation.y = t * 0.03; if (tick) tick(reduced() ? 0 : t, dt); };
  });
  const tube = (pts, r, mat) => new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(p => new T3.Vector3(...p))), 40, r, 10), mat);
  const make = {
    rbc(g) {
      const pts = [[0.001, 0.1], [0.25, 0.12], [0.52, 0.22], [0.76, 0.27], [0.92, 0.18], [0.98, 0]];
      const prof = [...pts.slice().reverse().map(p => new T3.Vector2(p[0], -p[1])), ...pts.map(p => new T3.Vector2(p[0], p[1]))];
      const geo = new T3.LatheGeometry(prof, 48), mat = M("#d63a4a", { roughness: 0.35, side: T3.DoubleSide });
      const cells = [[0, 0, 0.95], [-1.9, 0.35, 0.55], [1.8, -0.2, 0.6], [0.9, 0.85, 0.4]].map(([x, y, s], i) => { const m = new T3.Mesh(geo, mat); m.position.set(x, y, i ? -0.6 : 0.3); m.scale.setScalar(s); m.castShadow = true; g.add(m); return m; });
      tag(L("thin dipped centre", "centro fino hundido"), "#ffd0d6", 0, 1.3, 0.3, g);
      return t => cells.forEach((m, i) => { m.rotation.x = 1.0 + Math.sin(t * 0.7 + i) * 0.35; m.rotation.z = Math.sin(t * 0.5 + i * 2) * 0.3; m.position.y = [0, 0.35, -0.2, 0.85][i] + Math.sin(t + i) * 0.08; });
    },
    neuron(g) {
      const mat = M("#f0b65a", { roughness: 0.45 });
      const soma = ball(0.55, mat); soma.position.set(-1.9, 0.1, 0); soma.scale.set(1, 0.9, 0.9); g.add(soma);
      const n = nucleus(0.2); n.position.set(-1.9, 0.12, 0.45); g.add(n);
      [[-1, 0.9, 0.3], [-1.2, -0.6, 0.6], [-0.3, 1.1, -0.5], [-0.2, -0.9, -0.3], [-1.1, 0.2, -0.9], [0.3, 0.9, 0.7]].forEach(([dx, dy, dz]) => {
        const a = [-1.9, 0.1, 0], b = [-1.9 + dx * 0.7, 0.1 + dy * 0.7, dz * 0.6], c = [-1.9 + dx * 1.15, 0.1 + dy, dz];
        g.add(tube([a, b, c], 0.07, mat), tube([b, [b[0] - 0.2, b[1] + dy * 0.45, b[2] + 0.3]], 0.04, mat));
      });
      const axon = new T3.CatmullRomCurve3([[-1.5, 0.1, 0], [-0.4, -0.25, 0.1], [0.8, 0.2, 0], [2.0, -0.05, 0]].map(p => new T3.Vector3(...p)));
      g.add(new T3.Mesh(new T3.TubeGeometry(axon, 60, 0.09, 12), mat));
      [[2.6, 0.45, 0.2], [2.7, -0.1, -0.2], [2.55, -0.55, 0.15]].forEach(e => { g.add(tube([[2.0, -0.05, 0], e], 0.045, mat)); const k = ball(0.11, mat); k.position.set(...e); g.add(k); });
      const pulse = new T3.Sprite(new T3.SpriteMaterial({ map: glowTexture(T3, "130,240,255"), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); pulse.scale.set(0.8, 0.8, 1); g.add(pulse);
      tag(L("branches receive", "las ramas reciben"), "#ffe3b0", -2.4, 1.45, 0, g); tag(L("axon carries away", "el axón transmite"), "#ffe3b0", 0.7, 0.75, 0, g);
      return t => pulse.position.copy(axon.getPoint((t * 0.35) % 1));
    },
    root(g) {
      const soil = M("#6b4a30", { map: speckle("#6b4a30", "#4a2f1c", "#8a6644") });
      for (let i = 0; i < 70; i++) { const s = ball(rnd(0.08, 0.2), soil); s.position.set(rnd(-0.6, 2.8), rnd(-1.2, 1.2), rnd(-1.4, -0.5)); s.scale.y = rnd(0.6, 1); g.add(s); }
      const skin = glass("#f3ead2", 0.75, { depthWrite: true });
      const body = new T3.Mesh(rounded(1.1, 1.9, 1.0, 0.3), skin); body.position.x = -1.5; g.add(body);
      g.add(tube([[-1.05, 0.1, 0], [0, 0.05, 0.1], [1.2, 0.2, 0.15], [2.4, 0.05, 0.1]], 0.17, skin));
      const cap = ball(0.17, skin); cap.position.set(2.4, 0.05, 0.1); g.add(cap);
      const nu = nucleus(0.24); nu.position.set(-1.6, 0.35, 0.55); g.add(nu);
      const water = M("#4fc3ff", { emissive: C("#0a4a70"), roughness: 0.2 });
      const drops = Array.from({ length: 26 }, (_, i) => { const d = ball(0.07, water); d.userData = { x: rnd(-0.6, 2.4), side: i % 2 ? 1 : -1, off: Math.random() }; g.add(d); return d; });
      tag(L("long thin extension", "prolongación larga y fina"), "#fff0cc", 0.8, 0.95, 0.2, g); tag(L("soil water", "agua del suelo"), "#bfe9ff", 1.6, -0.9, 0.3, g);
      return t => drops.forEach(d => { const k = (t * 0.25 + d.userData.off) % 1; d.position.set(d.userData.x, 0.1 + d.userData.side * (1 - k) * 0.95, 0.15); d.scale.setScalar(0.5 + (1 - k) * 0.7); });
    },
    amoeba(g) {
      const geo = new T3.SphereGeometry(1, 64, 48), base = geo.attributes.position.array.slice();
      const m = new T3.Mesh(geo, glass("#b8f0c8", 0.55, { side: T3.FrontSide })); m.renderOrder = 3; g.add(m);
      const nu = nucleus(0.26); nu.position.set(-0.3, 0.1, 0.1); g.add(nu);
      const food = ball(0.2, M("#c6e04a", { roughness: 0.5 })); g.add(food);
      for (let i = 0; i < 40; i++) { const d = ball(rnd(0.03, 0.08), M("#5f7d5a")); d.position.set(rnd(-0.7, 0.7), rnd(-0.35, 0.35), rnd(-0.5, 0.5)); g.add(d); }
      const arms = [[1, 0.1, 0.3], [0.7, 0.5, -0.5], [-0.8, -0.1, 0.6], [-0.4, 0.3, -0.9], [0.3, -0.4, 0.9]].map(a => new T3.Vector3(...a).normalize());
      tag(L("food being surrounded", "alimento rodeado"), "#eaffb0", 1.9, 1.0, 0.3, g); tag(L("one whole organism", "un organismo completo"), "#c9ffdd", -0.6, 1.5, 0, g);
      const v = new T3.Vector3();
      const shape = t => {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          v.fromArray(base, i * 3); let k = 1 + 0.05 * Math.sin(v.x * 6 + t) * Math.cos(v.z * 5 - t);
          arms.forEach((a, j) => { k += Math.pow(Math.max(0, v.dot(a)), 14) * (0.55 + 0.45 * Math.sin(t * 0.9 + j * 1.7)); });
          p.setXYZ(i, v.x * k * 1.5, v.y * k * 0.7, v.z * k * 1.1);
        }
        p.needsUpdate = true; geo.computeVertexNormals();
        food.position.set(2.05 - 0.5 * (0.5 + 0.5 * Math.sin(t * 0.9)), 0.15, 0.45);
      };
      shape(0); return shape;
    }
  };
  return {
    set: k => { if (!S) return; if (group) S.scene.remove(group); group = new T3.Group(); group.position.y = 1.35; if (k === "neuron") group.scale.setScalar(0.63); S.scene.add(group); tick = make[k](group); tick(0); }
  };
}

/* lesson 4: a plant cell in liquid; water flows through the membrane */
export function osmosisScene(host) {
  let salt = 1, shown = 1, inner, vac, saltPts, flow = [];
  const S = stage(host, { cam: [0, 2.5, 5.5], target: [0, 1.4, 0], fov: 40, auto: 0.07, wide: 1.15 }, (S, sc) => {
    bench(sc, "#10324a");
    const g = new T3.Group(); g.position.y = 1.45; sc.add(g);
    const wall = new T3.Mesh(rounded(2.7, 2.1, 1.7, 0.25), glass("#9be06a", 0.16)); wall.renderOrder = 4; g.add(wall);
    g.add(new T3.LineSegments(new T3.EdgesGeometry(new T3.BoxGeometry(2.65, 2.05, 1.65)), new T3.LineBasicMaterial({ color: C("#c9f59a") })));
    inner = new T3.Group(); g.add(inner);
    const mem = new T3.Mesh(rounded(2.45, 1.85, 1.45, 0.35), glass("#ffd166", 0.3)); mem.renderOrder = 3; inner.add(mem);
    const nu = nucleus(0.24); nu.position.set(-0.85, 0.45, 0.2); inner.add(nu);
    for (let i = 0; i < 7; i++) { const c = chloroplast(); c.position.set(Math.cos(i) * 0.95, Math.sin(i * 2.3) * 0.65, Math.sin(i) * 0.5); c.scale.multiplyScalar(0.8); inner.add(c); }
    vac = ball(1, glass("#3aa7ff", 0.55)); vac.renderOrder = 2; inner.add(vac);
    tag(L("wall stays", "la pared sigue"), "#d5ffb0", -1.3, 1.4, 0.8, g); tag(L("vacuole", "vacuola"), "#a9d8ff", 0.2, 0, 1.1, g);
    const n = 130, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = rnd(1.75, 2.7); p.set([Math.cos(a) * r, rnd(-1.3, 1.3), Math.sin(a) * r * 0.65], i * 3); }
    const geo = new T3.BufferGeometry(); geo.setAttribute("position", new T3.BufferAttribute(p, 3));
    saltPts = new T3.Points(geo, new T3.PointsMaterial({ size: 0.13, map: glowTexture(T3, "255,255,255"), transparent: true, depthWrite: false })); g.add(saltPts);
    const water = M("#4fc3ff", { emissive: C("#0a5a86"), roughness: 0.2 });
    flow = Array.from({ length: 22 }, (_, i) => { const d = ball(0.075, water); d.userData = { a: i / 22 * 6.283, y: rnd(-0.8, 0.8), off: Math.random(), pick: (i * 7 % 22) / 22 }; g.add(d); return d; });
    S.tick = (dt, t) => {
      shown += (salt - shown) * Math.min(1, dt * 2);
      const k = shown <= 1 ? 1 + (1 - shown) * 0.05 : 1 - (shown - 1) * 0.11;
      inner.scale.setScalar(k);
      const v = shown <= 1 ? 1 + (1 - shown) * 0.18 : 1 - (shown - 1) * 0.2;
      vac.scale.set(0.85 * v, 0.62 * v, 0.52 * v);
      geo.setDrawRange(0, Math.round(shown * 32));
      saltPts.rotation.y = reduced() ? 0 : t * 0.08;
      const inShare = salt < 1 ? 0.8 : salt > 1 ? 0.2 : 0.5;
      flow.forEach(d => {
        const u = d.userData, into = u.pick < inShare, q = ((reduced() ? 0 : t * 0.3) + u.off) % 1, r = into ? 2.3 - q * 1.4 : 0.9 + q * 1.4;
        d.position.set(Math.cos(u.a) * r, u.y, Math.sin(u.a) * r * 0.65);
      });
    };
  });
  return { set: v => { salt = v; if (S && reduced()) shown = v; } };
}

/* lesson 5: a potato piece on a balance */
export function balanceScene(host) {
  let value = null, drop = 0, potato;
  const S = stage(host, { cam: [0, 2.4, 4.8], target: [0, 0.8, 0], fov: 40, auto: 0.05, wide: 1.2 }, (S, sc) => {
    bench(sc, "#20303f");
    const steel = M("#dbe4ee", { metalness: 0.7, roughness: 0.28 });
    const body = new T3.Mesh(rounded(2.2, 0.6, 1.6, 0.12), steel); body.position.y = 0.3; sc.add(body);
    const pan = new T3.Mesh(new T3.CylinderGeometry(0.75, 0.75, 0.09, 48), steel); pan.position.set(0, 0.66, -0.1); sc.add(pan);
    potato = new T3.Mesh(new T3.CylinderGeometry(0.2, 0.2, 1.0, 32), M("#efdc9a", { map: speckle("#efdc9a", "#e2ca80", "#f8ecc0"), roughness: 0.55 })); potato.rotation.z = Math.PI / 2; potato.position.set(0, 0.92, -0.1); potato.visible = false; sc.add(potato);
    [["0%", -2.05], ["1%", -1.25], ["2%", 1.25], ["3%", 2.05]].forEach(([n, x]) => {
      const beaker = new T3.Mesh(new T3.CylinderGeometry(0.36, 0.34, 0.9, 32, 1, true), glass("#bfe3ff", 0.25)); beaker.position.set(x, 0.45, -0.9); sc.add(beaker);
      const liq = new T3.Mesh(new T3.CylinderGeometry(0.33, 0.32, 0.6, 32), glass("#4fb8ff", 0.35)); liq.position.set(x, 0.31, -0.9); sc.add(liq);
      tag(n, "#cfeaff", x, 1.2, -0.9, sc);
    });
    const cv = document.createElement("canvas"); cv.width = 256; cv.height = 80;
    const st = new T3.CanvasTexture(cv); st.encoding = T3.sRGBEncoding;
    const screen = new T3.Mesh(new T3.PlaneGeometry(1.1, 0.34), new T3.MeshBasicMaterial({ map: st })); screen.position.set(0, 0.3, 0.81); sc.add(screen);
    [body, pan, potato].forEach(o => { o.castShadow = true; o.receiveShadow = true; });
    let drawn = null;
    S.tick = dt => {
      drop = Math.max(0, drop - dt * 2.4);
      potato.position.y = 0.92 + drop * drop * 1.4;
      const text = value === null ? "0 g" : drop > 0.05 ? "…" : L(String(value), String(value).replace(".", ",")) + " g";
      if (text !== drawn) { drawn = text; const x = cv.getContext("2d"); x.fillStyle = "#06251d"; x.fillRect(0, 0, 256, 80); x.fillStyle = "#6dffd2"; x.font = "bold 46px monospace"; x.textAlign = "center"; x.fillText(text, 128, 56); st.needsUpdate = true; }
    };
  });
  return { weigh: g => { value = g; drop = reduced() ? 0 : 1; if (potato) { potato.visible = true; potato.scale.x = potato.scale.z = g / 25; } } };
}

/* first screen: two cucumber slices, one salted; the salted one bends */
export function cucumberScene(host) {
  return stage(host, { cam: [0, 3.3, 5.4], target: [0, 0.7, 0], fov: 40, auto: 0 }, (S, sc) => {
    const dust = bench(sc, "#2a2440", 5.2);
    const board = new T3.Mesh(rounded(5.2, 0.24, 2.9, 0.1), M("#b98552", { map: speckle("#b98552", "#a06c40", "#cc9c66") })); board.position.y = 0.12; board.receiveShadow = true; sc.add(board);
    const face = tex((x, W) => {
      const c = W / 2; const ring = (r, col) => { x.fillStyle = col; x.beginPath(); x.arc(c, c, r, 0, 7); x.fill(); };
      ring(c, "#2f7d32"); ring(c * 0.91, "#cdeaa0"); ring(c * 0.8, "#e4f4bd");
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4; x.fillStyle = "#d2ea9c"; x.beginPath(); x.ellipse(c + Math.cos(a) * c * 0.3, c + Math.sin(a) * c * 0.3, c * 0.3, c * 0.17, a, 0, 7); x.fill();
        for (let i = 0; i < 9; i++) { x.fillStyle = "#f7f2cf"; x.beginPath(); x.ellipse(c + Math.cos(a + (i - 4) * 0.12) * c * (0.3 + (i % 2) * 0.12), c + Math.sin(a + (i - 4) * 0.12) * c * (0.3 + (i % 2) * 0.12), 7, 4, a, 0, 7); x.fill(); } }
    }, 512, 512);
    const slice = (x, salted) => {
      const g = new T3.CylinderGeometry(1, 1, 0.3, 72, 1);
      const m = new T3.Mesh(g, [M("#2f7d32", { roughness: 0.45 }), M("#b9c2a8", { map: face, roughness: 0.6 }), M("#dff2b8")]);
      m.position.set(x, 0.4, 0); m.castShadow = true; m.receiveShadow = true; sc.add(m);
      return { m, g, base: g.attributes.position.array.slice(), salted };
    };
    const a = slice(-1.2, false), b = slice(1.2, true);
    const salt = M("#ffffff", { emissive: C("#555566"), roughness: 0.2 });
    const grains = Array.from({ length: 70 }, () => { const s = new T3.Mesh(new T3.BoxGeometry(0.045, 0.045, 0.045), salt); const an = rnd(0, 6.283), r = Math.sqrt(Math.random()) * 0.85; s.userData = { x: Math.cos(an) * r, z: Math.sin(an) * r, off: Math.random() }; s.rotation.set(rnd(0, 3), rnd(0, 3), 0); sc.add(s); return s; });
    const puddle = new T3.Mesh(new T3.CircleGeometry(1.2, 48), glass("#8fd4ff", 0.35)); puddle.rotation.x = -Math.PI / 2; puddle.position.set(1.2, 0.252, 0); sc.add(puddle);
    tag(L("plain", "sin sal"), "#d5ffb0", -1.2, 1.35, -0.7, sc); tag(L("salted", "con sal"), "#ffe3a0", 1.2, 1.35, -0.7, sc);
    S.tick = (dt, t) => {
      dust.rotation.y = t * 0.03;
      const k = reduced() ? 1 : Math.min(1, ((t % 12) / 7));
      const bend = y => { const p = b.g.attributes.position; for (let i = 0; i < p.count; i++) { const x = b.base[i * 3]; p.setY(i, b.base[i * 3 + 1] - y * x * x * 0.28); } p.needsUpdate = true; b.g.computeVertexNormals(); };
      bend(k); b.m.position.y = 0.4 + k * 0.2; puddle.scale.setScalar(0.3 + k * 0.75);
      grains.forEach(s => { const fall = reduced() ? 1 : Math.min(1, Math.max(0, (t % 12) - s.userData.off * 2)); s.position.set(1.2 + s.userData.x, 0.57 + k * 0.2 - k * 0.28 * s.userData.x * s.userData.x + (1 - fall) * 1.6, s.userData.z); });
      if (!reduced()) S.az = Math.sin(t * 0.22) * 0.22;
    };
  });
}
