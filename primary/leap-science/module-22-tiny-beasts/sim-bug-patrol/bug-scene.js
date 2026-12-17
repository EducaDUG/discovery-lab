/* Bug Patrol - 3D giant garden + bee. The scene only shows things; bug-ui.js owns progress.
   Built in code (no downloads). Arrows / WASD fly, Space = land at a site. */
import { loadThree } from "../../../../engine/game/assets.js?v=22";

export const SITES = [
  { id: "bugs", x: -46, z: -24, col: 0xff7a2a, prop: [-62, -40], dist: 30 },
  { id: "ants", x: 46, z: -22, col: 0xb45309, prop: [62, -38], dist: 34 },
  { id: "web", x: 0, z: 46, col: 0x8b5cf6, prop: [0, 70], dist: 36 },
];

export async function initScene(host, opts) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D garden");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .6, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Box = (a, b, c) => new THREE.BoxGeometry(a, b, c), Cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n), Ball = r => new THREE.SphereGeometry(r, 24, 16);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(C(0xcfeaff), 130, 330);
  const camera = new THREE.PerspectiveCamera(55, 1, .5, 900);
  const sc = document.createElement("canvas"); sc.width = 8; sc.height = 256; const sx = sc.getContext("2d");
  const gr = sx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#4aa3e8"); gr.addColorStop(.6, "#9fd4ff"); gr.addColorStop(1, "#eef8ff");
  sx.fillStyle = gr; sx.fillRect(0, 0, 8, 256); const skyT = new THREE.CanvasTexture(sc); skyT.encoding = THREE.sRGBEncoding;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
  scene.add(new THREE.HemisphereLight(C(0xdcecff), C(0x4a7a4a), .75));
  const sun = new THREE.DirectionalLight(C(0xfff0d6), 1.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, far: 400 }); scene.add(sun, sun.target);

  // giant garden: lawn, tall grass blades, giant flowers and mushrooms
  const tc = document.createElement("canvas"); tc.width = tc.height = 512; const tx = tc.getContext("2d"); tx.fillStyle = "#57a83c"; tx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) { tx.fillStyle = ["#4d9634", "#68bd4a", "#44852d", "#7acb58", "#8a6b3f"][i % (i % 17 ? 4 : 5)]; tx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 5, 4 + Math.random() * 9); }
  const grass = new THREE.CanvasTexture(tc); grass.encoding = THREE.sRGBEncoding; grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(3, 3);
  mesh(new THREE.CircleGeometry(260, 64), new THREE.MeshStandardMaterial({ map: grass, roughness: .95 })).rotation.x = -Math.PI / 2;
  const clear = (x, z, r) => !SITES.some(s => Math.hypot(s.prop[0] - x, s.prop[1] - z) < r || Math.hypot(s.x - x, s.z - z) < r * .6);
  const blade = new THREE.ConeGeometry(.7, 1, 4), bladeM = [std(0x3f8f2e), std(0x58ab3a), std(0x6fbf45)];
  for (let i = 0; i < 520; i++) { const a = Math.random() * 6.28, r = 26 + Math.random() * 100, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z, 17)) continue; const h = r > 80 ? 9 + Math.random() * 14 : 2 + Math.random() * 4;
    const b = mesh(blade, bladeM[i % 3], x, h / 2, z); b.scale.set(1, h, .35); b.rotation.set((Math.random() - .5) * .35, a * 3, (Math.random() - .5) * .35); }
  const flowers = [];
  for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, r = 18 + Math.random() * 74, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z, 18)) continue; const h = 5 + Math.random() * 9, g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    mesh(Cyl(.3, .45, h, 7), std(0x3c8a2c), 0, h / 2, 0, g);
    const petal = std([0xff6f91, 0xffd23f, 0xffffff, 0xb388ff, 0xff8a3d][i % 5], { roughness: .5 });
    for (let k = 0; k < 8; k++) { const p = mesh(Ball(1.2), petal, Math.cos(k * .785) * 1.9, h, Math.sin(k * .785) * 1.9, g); p.scale.set(1.2, .25, .7); p.rotation.y = -k * .785; }
    mesh(Ball(1.1), std(0xf5a100), 0, h + .2, 0, g).scale.y = .6; flowers.push(g); }
  for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, r = 22 + Math.random() * 62, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!clear(x, z, 16)) continue;
    const k = .8 + Math.random(); mesh(Cyl(.7 * k, k, 3 * k, 10), std(0xf3ead2), x, 1.5 * k, z); const cap = mesh(new THREE.SphereGeometry(2.4 * k, 20, 10, 0, 6.29, 0, Math.PI / 2), std(0xd9382c), x, 3 * k, z);
    for (let d = 0; d < 5; d++) mesh(Ball(.3 * k), std(0xffffff), x + Math.cos(d * 1.26) * 1.6 * k, 3 * k + 1.7 * k, z + Math.sin(d * 1.26) * 1.6 * k); }
  const clouds = []; for (let i = 0; i < 8; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(Ball(4 + Math.random() * 3), std(0xffffff, { roughness: 1 })); m.position.set(k * 5, Math.random() * 2, Math.random() * 3); g.add(m); } g.position.set((Math.random() - .5) * 260, 60 + Math.random() * 20, (Math.random() - .5) * 260); scene.add(g); clouds.push(g); }

  const leg = (p, x1, y1, z1, x2, y2, z2, m, r = .2) => { const a = V(x1, y1, z1), d = V(x2, y2, z2).sub(a); const o = mesh(Cyl(r, r, d.length(), 6), m, 0, 0, 0, p); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
  const black = std(0x1b1410, { roughness: .35 });
  // a bug built from parts: head (+x), thorax, abdomen, 3 or 4 pairs of legs
  function critter(body, legs, parent, k = 1) {
    const g = new THREE.Group(); parent.add(g); g.scale.setScalar(k); const m = std(body, { roughness: .3 });
    const head = mesh(Ball(.8), m, 1.7, 1.3, 0, g), mid = mesh(Ball(.75), m, .4, 1.2, 0, g), tail = mesh(Ball(1.15), m, -1.4, 1.35, 0, g); tail.scale.x = 1.35;
    for (const s of [-1, 1]) { for (let i = 0; i < legs; i++) { const x = .9 - i * (legs > 3 ? .45 : .6), sp = (1 - i / (legs - 1)) * 2 - 1;
        leg(g, x, 1.1, s * .5, x + sp * .8, 1.7, s * 1.6, black); leg(g, x + sp * .8, 1.7, s * 1.6, x + sp * 1.3, 0, s * 2.2, black); }
      leg(g, 2.1, 1.8, s * .3, 3, 2.7, s * .9, black, .08); mesh(Ball(.18), black, 2.35, 1.5, s * .4, g); }
    g.userData = { parts: [head, mid, tail] }; return g;
  }

  // ---- bug garden: a giant leaf with a model insect that can show its parts ----
  const bugG = new THREE.Group(); bugG.position.set(SITES[0].prop[0], 0, SITES[0].prop[1]); scene.add(bugG);
  mesh(Cyl(.5, .7, 3, 8), std(0x3c8a2c), 0, 1.5, 0, bugG);
  const lf = mesh(Ball(9), std(0x2f9e44, { roughness: .5 }), 0, 3.3, 0, bugG); lf.scale.set(1.1, .07, .75);
  leg(bugG, -9, 4, 0, 9.5, 4, 0, std(0x8fd66a), .15);
  const model = critter(0x7a2d12, 3, bugG, 2); model.position.y = 4;
  const PCOL = [0xff4d4d, 0xffd23f, 0x3f8cff]; let hop = 0;

  // ---- ant hill: mound, trail, marching ants, queen chamber ----
  const antG = new THREE.Group(); antG.position.set(SITES[1].prop[0], 0, SITES[1].prop[1]); scene.add(antG);
  mesh(new THREE.ConeGeometry(9, 8, 28), std(0x8a5a2e, { flatShading: true }), -4, 4, -2, antG);
  mesh(new THREE.CircleGeometry(1.6, 20), black, -4, 2.2, 4.2, antG).rotation.x = -.45;
  for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, f = Math.random(); mesh(Ball(.25), std(0x6e4420), -4 + Math.cos(a) * 9 * (1 - f), 8 * f, -2 + Math.sin(a) * 9 * (1 - f), antG); }
  const food = mesh(Ball(1.6), std(0xe02f45, { roughness: .3 }), 11, 1.4, 6, antG);
  const trailPts = [V(-4, 0, 6), V(0, 0, 9), V(4, 0, 6), V(7, 0, 9), V(10, 0, 6)], trail = new THREE.CatmullRomCurve3(trailPts);
  const scent = Array.from({ length: 26 }, (_, i) => { const d = mesh(Ball(.22), std(0xffe14a, { emissive: C(0x886600) }), 0, 0, 0, antG); d.position.copy(trail.getPoint(i / 25)).setY(.25); d.visible = false; return d; });
  const ants = Array.from({ length: 10 }, (_, i) => { const a = critter(0x3a1a0c, 3, antG, .42); a.visible = false;
    const crumb = mesh(Ball(.7), std(0xe02f45), 3, 2.6, 0, a); a.userData.crumb = crumb; a.userData.u = i / 10; return a; });
  let marching = 0;
  const queen = critter(0x5b2408, 3, antG, 1.2); queen.position.set(5, 0, -4); queen.rotation.y = -.6; queen.userData.parts[2].scale.set(2, 1.3, 1.3);
  for (let i = 0; i < 6; i++) mesh(Ball(.45), std(0xfdf6e3), 2 + (i % 3) * .8, .45, -1 - Math.floor(i / 3) * .8, antG).scale.x = 1.4;
  const soldier = critter(0x8a1f10, 3, antG, .8); soldier.position.set(-10, 0, 8); soldier.rotation.y = -1.2; soldier.userData.parts[0].scale.setScalar(1.45);

  // ---- spider web between two stems ----
  const webG = new THREE.Group(); webG.position.set(SITES[2].prop[0], 0, SITES[2].prop[1]); scene.add(webG);
  for (const x of [-10, 10]) { mesh(Cyl(.5, .8, 20, 8), std(0x4f7d2c), x, 10, 0, webG); mesh(Ball(1.6), std(0x3c9a35), x, 20.5, 0, webG); }
  const silk = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: C(0x99aabb), roughness: .2 }), cy = 11;
  const P = (a, r) => [Math.cos(a) * r, cy + Math.sin(a) * r, 0];
  const layer = () => { const g = new THREE.Group(); g.visible = false; webG.add(g); return g; };
  const layers = [layer(), layer(), layer()];
  const corners = [[-10, 19, 0], [10, 19, 0], [10, 3, 0], [-10, 3, 0]];
  corners.forEach((c, i) => leg(layers[0], ...c, ...corners[(i + 1) % 4], silk, .1));
  for (let k = 0; k < 12; k++) leg(layers[1], 0, cy, 0, ...P(k * .5236, 8), silk, .06);
  for (let n = 0; n < 60; n++) leg(layers[2], ...P(n * .5236, 1 + n * .115), ...P((n + 1) * .5236, 1 + (n + 1) * .115), silk, .05);
  const spider = critter(0x2b2233, 4, webG, 1.1); spider.rotation.order = "ZXY"; spider.rotation.set(Math.PI / 2, 0, -Math.PI / 2); spider.scale.setScalar(1.4); spider.userData.parts[1].visible = false; spider.position.set(0, cy, .5);
  const fly = mesh(Ball(.5), black, 16, 14, 1, webG); let webN = 0, caught = false;

  const glow = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const pads = SITES.map(s => { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); scene.add(g);
    const ring = mesh(new THREE.TorusGeometry(5, .35, 8, 48), new THREE.MeshBasicMaterial({ color: s.col }), 0, .5, 0, g); ring.rotation.x = Math.PI / 2;
    const beam = new THREE.Mesh(Cyl(4.4, 4.4, 50), new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 25; g.add(beam);
    return { ...s, ring, beam }; });

  // ---- the bee ----
  const craft = new THREE.Group(); scene.add(craft); const hull = new THREE.Group(); hull.scale.setScalar(1.15); craft.add(hull);
  const yellow = std(0xffc61a, { roughness: .7 });
  [[-1.9, .7, black], [-1.25, 1.2, yellow], [-.45, 1.4, black], [.35, 1.3, yellow]].forEach(([z, r, m]) => { const b = mesh(Ball(r), m, 0, 2, z, hull); b.scale.z = .65; });
  mesh(Ball(.95), black, 0, 2.2, 1.45, hull);
  for (const s of [-1, 1]) { mesh(Ball(.42), std(0xffffff), s * .5, 2.45, 2.15, hull); mesh(Ball(.22), black, s * .52, 2.45, 2.52, hull); leg(hull, s * .3, 2.9, 1.8, s * .9, 4, 2.6, black, .09); mesh(Ball(.2), black, s * .9, 4, 2.6, hull);
    for (const z of [-.8, 0, .8]) leg(hull, s * .7, 1.4, z, s * 1.3, .3, z - .2, black, .1); }
  const wingM = new THREE.MeshPhysicalMaterial({ color: C(0xdff4ff), transparent: true, opacity: .55, roughness: .05, side: THREE.DoubleSide });
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .6, 3.1, -.2); hull.add(w); const m = mesh(Ball(1.5), wingM, s * 1.5, 0, -.3, w); m.scale.set(1.15, .05, .6); m.castShadow = false; return w; });
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.6, 12), new THREE.MeshBasicMaterial({ color: 0xffe14a })); arrow.rotation.x = Math.PI / 2; const arrowG = new THREE.Group(); arrowG.add(arrow); scene.add(arrowG);

  const N = 500, pPos = new Float32Array(N * 3), pVel = new Float32Array(N * 3), pLife = new Float32Array(N), pCol = new Float32Array(N * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1, map: glow, vertexColors: true, transparent: true, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  let pi = 0; const burst = (p, col, n = 30, sp = 7) => { const c = C(col); for (let k = 0; k < n; k++) { const i = pi++ % N; pPos.set([p.x, p.y, p.z], i * 3); pVel.set([(Math.random() - .5) * sp, Math.random() * sp, (Math.random() - .5) * sp], i * 3); pLife[i] = .9; pCol.set([c.r, c.g, c.b], i * 3); } };
  const wp = o => o.getWorldPosition(new THREE.Vector3());

  const keys = {}; const st = { x: 0, z: 8, yaw: Math.PI, speed: 0, landed: false, near: null };
  const kmap = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
  const onKey = (e, v) => {
    if (!api.driving || (e.target.closest && e.target.closest("input,textarea,select"))) return;
    if (kmap[e.code]) { keys[kmap[e.code]] = v; e.preventDefault(); }
    if (e.code === "Space" && v && !e.repeat) { e.preventDefault(); opts.onSpace && opts.onSpace(st.near && st.near.id); }
  };
  addEventListener("keydown", e => onKey(e, true)); addEventListener("keyup", e => onKey(e, false));
  const api = {
    driving: true, st, camera, target: null, done: {},
    hold(k, v) { keys[k] = v; },
    park(id) { const s = pads.find(q => q.id === id); if (s) { st.landed = true; st.tx = s.x; st.tz = s.z; Object.keys(keys).forEach(k => keys[k] = false); } },
    leave() { st.landed = false; },
    insect(n) { hop = .7; model.userData.parts.forEach((p, k) => { p.material = std(k < n ? PCOL[k] : 0x7a2d12, { roughness: .3 }); }); burst(wp(model).add(V(0, 4, 0)), PCOL[Math.max(0, n - 1)], 30); },
    scent(n) { scent.forEach((d, i) => d.visible = i < n * 26 / 5); },
    march() { marching = 1; scent.forEach(d => d.visible = true); ants.forEach(a => a.visible = true); },
    cheer(job) { const o = { queen, soldier, worker: food }[job]; if (o) burst(wp(o).add(V(0, 3, 0)), 0xffe14a, 50, 10); },
    web(n) { webN = n; layers.forEach((l, i) => l.visible = i < n); burst(wp(webG).add(V(0, cy, 1)), 0xffffff, 30, 12); },
    catchFly() { caught = true; },
    resize() { const r = host.getBoundingClientRect(); const w = Math.max(200, r.width), h = Math.max(200, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
  };
  addEventListener("resize", () => api.resize()); api.resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => api.resize()).observe(host);

  const camPos = V(0, 30, 40), camLook = V(0, 0, 0); let last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; const red = opts.reduced();
    if (!st.landed && api.driving) {
      st.speed += (((keys.f ? 1 : 0) - (keys.b ? .6 : 0)) * 24 - st.speed) * Math.min(1, dt * 1.8); st.yaw += ((keys.l ? 1 : 0) - (keys.r ? 1 : 0)) * dt * 1.8;
      const nx = st.x + Math.sin(st.yaw) * st.speed * dt, nz = st.z + Math.cos(st.yaw) * st.speed * dt;
      if (Math.hypot(nx, nz) < 92) { st.x = nx; st.z = nz; } else st.speed *= .3;
    } else if (st.landed) { st.speed *= .8; st.x += (st.tx - st.x) * Math.min(1, dt * 3); st.z += (st.tz - st.z) * Math.min(1, dt * 3); }
    craft.position.set(st.x, (st.landed ? .2 : 3.2) * 1 + (red ? 0 : Math.sin(t * 4) * (st.landed ? .05 : .5)), st.z); craft.rotation.y = st.yaw;
    wings.forEach((w, i) => w.rotation.z = red ? 0 : (i ? 1 : -1) * Math.sin(t * (st.landed ? 6 : 38)) * .5);
    st.near = null; let best = 11;
    pads.forEach(s => { const d = Math.hypot(s.x - st.x, s.z - st.z); if (d < best) { best = d; st.near = s; } s.ring.rotation.z += dt; s.beam.material.opacity = api.done[s.id] ? .04 : .12; });
    opts.onNear && opts.onNear(st.near ? st.near.id : null, st.landed);
    const tgt = pads.find(s => s.id === api.target); arrowG.visible = !!tgt && !st.landed;
    if (tgt) { arrowG.position.set(st.x, 8, st.z); arrowG.lookAt(tgt.x, 8, tgt.z); arrow.position.z = 2 + (red ? 0 : Math.sin(t * 4) * .4); }
    clouds.forEach(c => { if (!red) c.position.x += dt * 1.2; if (c.position.x > 160) c.position.x = -160; });
    if (hop > 0) hop -= dt; model.position.y = 4 + Math.max(0, Math.sin(hop / .7 * Math.PI)) * 1.2; if (!red) model.rotation.y = Math.sin(t * .5) * .35;
    if (marching) ants.forEach(a => { const u = a.userData; u.u = (u.u + dt * (red ? .03 : .08)) % 2; const out = u.u < 1, k = out ? u.u : 2 - u.u; const p = trail.getPoint(Math.min(1, k)), d = trail.getTangent(Math.min(1, k));
      a.position.set(p.x, red ? 0 : Math.abs(Math.sin(t * 14 + u.u * 40)) * .12, p.z + (out ? .5 : -.5)); a.rotation.y = Math.atan2(-d.z, d.x) + (out ? 0 : Math.PI); u.crumb.visible = !out; });
    fly.position.x += ((caught ? 3 : webN < 3 ? 16 : 13) - fly.position.x) * Math.min(1, dt * 1.6); fly.position.y = caught ? 13 : 14 + (red ? 0 : Math.sin(t * 6) * .5);
    const sx2 = caught ? 2.4 : 0, sy2 = caught ? 12.6 : cy; spider.position.x += (sx2 - spider.position.x) * Math.min(1, dt * 1.2); spider.position.y += (sy2 - spider.position.y) * Math.min(1, dt * 1.2);
    flowers.forEach((f, i) => { if (!red) f.rotation.z = Math.sin(t * 1.3 + i) * .03; });
    for (let i = 0; i < N; i++) { if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue; } pLife[i] -= dt; pVel[i * 3 + 1] -= 10 * dt; for (let k = 0; k < 3; k++) pPos[i * 3 + k] += pVel[i * 3 + k] * dt; }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    const lp = st.landed && pads.find(s => Math.hypot(s.x - st.tx, s.z - st.tz) < 1); let want, lookAt;
    if (lp) { const Lk = V(lp.prop[0], lp.id === "web" ? 11 : 4, lp.prop[1]), d = V(lp.x - Lk.x, 0, lp.z - Lk.z).normalize();
      want = Lk.clone().addScaledVector(d, lp.dist); want.y = lp.id === "web" ? 14 : lp.dist * .6;
      lookAt = Lk.clone().addScaledVector(V(-d.z, 0, d.x), camera.aspect > 1.1 ? -lp.dist * .24 : 0); }
    else { want = V(st.x - Math.sin(st.yaw) * 18, 10, st.z - Math.cos(st.yaw) * 18); lookAt = V(st.x + Math.sin(st.yaw) * 8, 2, st.z + Math.cos(st.yaw) * 8); }
    camPos.lerp(want, Math.min(1, dt * 2.6)); camera.position.copy(camPos); camLook.lerp(lookAt, Math.min(1, dt * 3)); camera.lookAt(camLook);
    sun.position.set(st.x + 60, 120, st.z + 40); sun.target.position.set(st.x, 0, st.z);
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return api;
}
