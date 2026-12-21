/* Magnet Hover - 3D science island + hovercraft. The scene only shows things; hover-ui.js owns progress.
   Built in code (no downloads). Arrows / WASD drive, Space = stop at a site. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export const SITES = [
  { id: "track", x: -46, z: -24, col: 0xff7a2a, prop: [-62, -40], dist: 40 },
  { id: "magnet", x: 46, z: -22, col: 0xe0314b, prop: [62, -38], dist: 34 },
  { id: "gravity", x: 0, z: 46, col: 0x3f8cff, prop: [0, 70], dist: 52 },
];

export async function initScene(host, opts) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D island");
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
  const gr = sx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#2f7fd8"); gr.addColorStop(.6, "#9fd4ff"); gr.addColorStop(1, "#eef8ff");
  sx.fillStyle = gr; sx.fillRect(0, 0, 8, 256); const skyT = new THREE.CanvasTexture(sc); skyT.encoding = THREE.sRGBEncoding;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
  scene.add(new THREE.HemisphereLight(C(0xdcecff), C(0x4a7a4a), .75));
  const sun = new THREE.DirectionalLight(C(0xfff0d6), 1.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, far: 400 }); scene.add(sun, sun.target);

  // sea + grassy island with mottled colour
  const sea = mesh(new THREE.CircleGeometry(400, 48), std(0x2f8fd0, { roughness: .25, metalness: .2 }), 0, -1.4); sea.rotation.x = -Math.PI / 2;
  const ig = new THREE.CylinderGeometry(100, 108, 3, 72, 1); mesh(ig, std(0xd9c08a), 0, -1.55);
  const tc = document.createElement("canvas"); tc.width = tc.height = 512; const tx = tc.getContext("2d"); tx.fillStyle = "#6cbb4f"; tx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { tx.fillStyle = ["#62ad46", "#7bc95a", "#5a9e41", "#8ad267"][i % 4]; tx.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 6, 3 + Math.random() * 6); }
  const grass = new THREE.CanvasTexture(tc); grass.encoding = THREE.sRGBEncoding;
  const g0 = mesh(new THREE.CircleGeometry(96, 72), new THREE.MeshStandardMaterial({ map: grass, roughness: .95 }), 0, .02); g0.rotation.x = -Math.PI / 2;
  const leaf = std(0x2f7a3a, { flatShading: true }), trunk = std(0x6b4a2b);
  for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = 82 + Math.random() * 12, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (SITES.some(s => Math.hypot(s.prop[0] - x, s.prop[1] - z) < 18)) continue;
    mesh(Cyl(.4, .5, 3, 6), trunk, x, 1.5, z); mesh(new THREE.ConeGeometry(2.6, 6, 7), leaf, x, 5.5, z); }
  for (let i = 0; i < 140; i++) { const a = Math.random() * 6.28, r = 12 + Math.random() * 68; mesh(Ball(.35), std([0xffd23f, 0xff6f91, 0xffffff, 0xb388ff][i % 4]), Math.cos(a) * r, .3, Math.sin(a) * r).castShadow = false; }
  const clouds = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(Ball(4 + Math.random() * 3), std(0xffffff, { roughness: 1 })); m.position.set(k * 5, Math.random() * 2, Math.random() * 3); g.add(m); } g.position.set((Math.random() - .5) * 260, 55 + Math.random() * 20, (Math.random() - .5) * 260); scene.add(g); clouds.push(g); }

  // ---- motion park: track, ball, pattern runner with trail ----
  const trackG = new THREE.Group(); trackG.position.set(SITES[0].prop[0], 0, SITES[0].prop[1]); scene.add(trackG);
  mesh(new THREE.CircleGeometry(13, 40), std(0x4a5568), 0, .06, 0, trackG).rotation.x = -Math.PI / 2;
  for (let i = 0; i <= 10; i++) mesh(Box(.25, .12, 3), std(0xffffff), -10 + i * 2, .15, 9, trackG);
  const ball = mesh(Ball(1), std(0xff8a1f, { roughness: .3 }), -10, 1.1, 9, trackG);
  const runner = mesh(Ball(1), std(0x8b5cf6, { roughness: .2, emissive: C(0x2a1060) }), 0, 1.2, 0, trackG);
  const trail = Array.from({ length: 70 }, () => { const d = mesh(Ball(.3), std(0xffe14a, { emissive: C(0x665500) }), 0, -5, 0, trackG); d.castShadow = false; return d; });
  let rollT = 0, rollFar = 0, pattern = null, pt = 0, ti = 0, tick = 0;
  const path = (k, u) => k === "straight" ? V(-10 + (u % 4) * 5, 1.2, 0) : k === "zigzag" ? V(-10 + (u % 4) * 5, 1.2, (Math.abs((u * 2 % 2) - 1) - .5) * 10)
    : k === "circle" ? V(Math.cos(u * 1.8) * 7, 1.2, Math.sin(u * 1.8) * 7) : V(Math.sin(u * 2.4) * 8, 1.2 + (1 - Math.cos(Math.sin(u * 2.4))) * 8, 0);

  // ---- magnet bay: table, horseshoe magnet, test object, car, pole magnets ----
  const magG = new THREE.Group(); magG.position.set(SITES[1].prop[0], 0, SITES[1].prop[1]); scene.add(magG);
  mesh(Box(20, .6, 10), std(0x9a6a40), 0, 3, 0, magG);
  for (const x of [-9, 9]) for (const z of [-4, 4]) mesh(Box(.6, 3, .6), std(0x7a5030), x, 1.5, z, magG);
  const shoe = new THREE.Group(); shoe.position.set(0, 8.5, -2); magG.add(shoe);
  mesh(new THREE.TorusGeometry(2, .65, 12, 32, Math.PI), std(0xd92f45, { roughness: .3 }), 0, 0, 0, shoe);
  for (const x of [-2, 2]) { mesh(Cyl(.65, .65, 1.4), std(0xd92f45), x, -.7, 0, shoe); mesh(Cyl(.66, .66, .9), std(0xd8dde4, { metalness: .9, roughness: .25 }), x, -1.85, 0, shoe); }
  const obj = mesh(Box(1.4, 1.4, 1.4), std(0xaab4c0, { metalness: .8, roughness: .3 }), 0, 4.1, -2, magG); obj.visible = false; let objY = 4.1, objShake = 0;
  const car = new THREE.Group(); car.position.set(-7, 3.9, 2.5); magG.add(car);
  mesh(Box(2, .8, 1.3), std(0x2f6fed, { metalness: .6, roughness: .3 }), 0, 0, 0, car);
  for (const x of [-.7, .7]) for (const z of [-.7, .7]) mesh(Cyl(.35, .35, .2, 12), std(0x222222), x, -.35, z, car).rotation.x = Math.PI / 2;
  const hand = mesh(Box(1.6, .6, 1.2), std(0xd92f45), -7, 2.2, 2.5, magG); let carX = -7;
  const flag = new THREE.Group(); flag.position.set(7, 3.3, 2.5); magG.add(flag); mesh(Cyl(.08, .08, 3, 8), std(0xffffff), 0, 1.5, 0, flag); mesh(Box(1.4, .8, .1), std(0x22c55e), .7, 2.6, 0, flag);
  const bars = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 5, 5.2, 2.5); g.visible = false; magG.add(g);
    mesh(Box(1.6, 1, 1), std(0xd92f45), -s * .8, 0, 0, g); mesh(Box(1.6, 1, 1), std(0x2f5fd9), s * .8, 0, 0, g); return g; });
  let barTo = [5, 5];

  // ---- gravity tower ----
  const towG = new THREE.Group(); towG.position.set(SITES[2].prop[0], 0, SITES[2].prop[1]); scene.add(towG);
  for (const x of [-7, 7]) for (let k = 0; k < 10; k++) mesh(Box(1.6, 2.2, 1.6), std(k % 2 ? 0xffc21a : 0x25282e), x, 1.1 + k * 2.2, 0, towG);
  mesh(Box(16, .6, 3), std(0x8a5a36), 0, 22.3, 0, towG);
  const heavy = mesh(Ball(1.7), std(0x4b5563, { metalness: .8, roughness: .3 }), -3, 24.3, 0, towG), light = mesh(Ball(.9), std(0xff5fa2, { roughness: .4 }), 3, 23.5, 0, towG);
  const feather = mesh(new THREE.ConeGeometry(.5, 2.4, 5), std(0xfdfdfd), 3, 23.6, 0, towG); feather.scale.z = .15; feather.visible = false;
  let drop = null;

  const glow = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const pads = SITES.map(s => { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); scene.add(g);
    const ring = mesh(new THREE.TorusGeometry(5, .35, 8, 48), new THREE.MeshBasicMaterial({ color: s.col }), 0, .5, 0, g); ring.rotation.x = Math.PI / 2;
    const beam = new THREE.Mesh(Cyl(4.4, 4.4, 50), new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 25; g.add(beam);
    return { ...s, ring, beam }; });

  // ---- hovercraft ----
  const craft = new THREE.Group(); scene.add(craft); const hull = new THREE.Group(); craft.add(hull);
  const skirt = mesh(new THREE.TorusGeometry(2.2, .8, 12, 32), std(0x25282e), 0, .8, 0, hull); skirt.rotation.x = Math.PI / 2; skirt.scale.y = 1.35;
  const deck = mesh(Cyl(2.2, 2.2, .7, 32), new THREE.MeshPhysicalMaterial({ color: C(0xe0314b), roughness: .3, metalness: .2, clearcoat: .8 }), 0, 1.5, 0, hull); deck.scale.z = 1.35;
  mesh(Ball(1.1), new THREE.MeshPhysicalMaterial({ color: C(0x9fe0ff), transparent: true, opacity: .55, roughness: .05 }), 0, 2, .5, hull);
  mesh(new THREE.TorusGeometry(1.5, .18, 8, 32), std(0xffc21a), 0, 3, -2.4, hull);
  const fan = new THREE.Group(); fan.position.set(0, 3, -2.4); hull.add(fan); for (let k = 0; k < 3; k++) mesh(Box(2.6, .3, .1), std(0xe5e7eb), 0, 0, 0, fan).rotation.z = k * 1.05;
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
    leave() { st.landed = false; pattern = null; },
    roll(metres) { rollFar = metres; rollT = .001; burst(wp(ball), 0xffd9a0, 20); },
    pattern(k) { pattern = k; pt = 0; trail.forEach(d => d.position.y = -5); },
    magTest(sticks, col, metal) { obj.visible = true; obj.material.color = C(col); obj.material.metalness = metal ? .8 : .05; objY = 4.1; obj.position.y = 4.1; setTimeout(() => { if (sticks) { objY = 6.2; burst(wp(shoe), 0xffe14a); } else objShake = .6; }, 450); },
    steer(x) { carX = x; },
    poles(same) { bars.forEach(b => b.visible = true); bars[1].rotation.y = same ? Math.PI : 0; bars[0].position.x = -5; bars[1].position.x = 5; barTo = [5, 5];
      setTimeout(() => { barTo = same ? [9, 9] : [1.6, 1.6]; burst(wp(magG).add(V(0, 6, 2.5)), same ? 0xff6a6a : 0x7cffb0); }, 500); },
    drop(withFeather) { feather.visible = !!withFeather; light.visible = !withFeather; drop = { t: 0, hit: {} }; },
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
      if (Math.hypot(nx, nz) < 90) { st.x = nx; st.z = nz; } else st.speed *= .3;
      if (Math.abs(st.speed) > 6 && !red && Math.random() < .5) burst(V(st.x - Math.sin(st.yaw) * 3, .6, st.z - Math.cos(st.yaw) * 3), 0xf4f9ff, 2, 3);
    } else if (st.landed) { st.speed *= .8; st.x += (st.tx - st.x) * Math.min(1, dt * 3); st.z += (st.tz - st.z) * Math.min(1, dt * 3); }
    craft.position.set(st.x, red ? .3 : .3 + Math.sin(t * 3) * .15, st.z); craft.rotation.y = st.yaw; if (!red) fan.rotation.z += dt * (6 + Math.abs(st.speed));
    st.near = null; let best = 11;
    pads.forEach(s => { const d = Math.hypot(s.x - st.x, s.z - st.z); if (d < best) { best = d; st.near = s; } s.ring.rotation.z += dt; s.beam.material.opacity = api.done[s.id] ? .04 : .12; });
    opts.onNear && opts.onNear(st.near ? st.near.id : null, st.landed);
    const tgt = pads.find(s => s.id === api.target); arrowG.visible = !!tgt && !st.landed;
    if (tgt) { arrowG.position.set(st.x, 8, st.z); arrowG.lookAt(tgt.x, 8, tgt.z); arrow.position.z = 2 + (red ? 0 : Math.sin(t * 4) * .4); }
    clouds.forEach(c => { if (!red) c.position.x += dt * 1.2; if (c.position.x > 160) c.position.x = -160; });
    if (rollT > 0) { rollT = Math.min(1, rollT + dt / 2); const e = 1 - (1 - rollT) ** 2; ball.position.x = -10 + e * rollFar * 2; ball.rotation.z = -e * rollFar * 2; }
    runner.visible = !!pattern;
    if (pattern) { pt += dt * (red ? .4 : .8); if (pattern !== "circle" && pattern !== "swing" && pt % 4 < dt) trail.forEach(d => d.position.y = -5);
      runner.position.copy(path(pattern, pt)); tick += dt; if (tick > .08) { tick = 0; trail[ti++ % trail.length].position.copy(runner.position); } }
    else trail.forEach(d => d.position.y = -5);
    obj.position.y += (objY - obj.position.y) * Math.min(1, dt * (objY > 5 ? 9 : 3)); if (objShake > 0) { objShake -= dt; obj.position.x = Math.sin(t * 40) * .12; } else obj.position.x = 0;
    car.position.x += (carX - car.position.x) * Math.min(1, dt * 3); hand.position.x += (carX - hand.position.x) * Math.min(1, dt * 12);
    bars.forEach((b, i) => { const s = i ? 1 : -1; b.position.x += (s * barTo[i] - b.position.x) * Math.min(1, dt * 4); });
    if (drop) { drop.t += dt * (red ? .6 : .7); const d = 10.5 * drop.t * drop.t;
      heavy.position.y = Math.max(1.7, 24.3 - d); if (feather.visible) { feather.position.y = Math.max(1.2, 23.6 - drop.t * 5.5); feather.position.x = 3 + Math.sin(drop.t * 5) * 1.6; feather.rotation.z = Math.sin(drop.t * 5) * .8; } else light.position.y = Math.max(.9, 23.5 - d);
      if (heavy.position.y <= 1.7 && !drop.hit.h) { drop.hit.h = 1; burst(wp(heavy), 0xffe9b0, 60, 12); } }
    for (let i = 0; i < N; i++) { if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue; } pLife[i] -= dt; pVel[i * 3 + 1] -= 10 * dt; for (let k = 0; k < 3; k++) pPos[i * 3 + k] += pVel[i * 3 + k] * dt; }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    const lp = st.landed && pads.find(s => Math.hypot(s.x - st.tx, s.z - st.tz) < 1); let want, lookAt;
    if (lp) { const Lk = V(lp.prop[0], lp.id === "gravity" ? 11 : 4, lp.prop[1]), d = V(lp.x - Lk.x, 0, lp.z - Lk.z).normalize();
      want = Lk.clone().addScaledVector(d, lp.dist); want.y = lp.id === "gravity" ? 18 : lp.dist * .6;
      lookAt = Lk.clone().addScaledVector(V(-d.z, 0, d.x), camera.aspect > 1.1 ? -lp.dist * .24 : 0); }
    else { want = V(st.x - Math.sin(st.yaw) * 18, 10, st.z - Math.cos(st.yaw) * 18); lookAt = V(st.x + Math.sin(st.yaw) * 8, 2, st.z + Math.cos(st.yaw) * 8); }
    camPos.lerp(want, Math.min(1, dt * 2.6)); camera.position.copy(camPos); camLook.lerp(lookAt, Math.min(1, dt * 3)); camera.lookAt(camLook);
    sun.position.set(st.x + 60, 120, st.z + 40); sun.target.position.set(st.x, 0, st.z);
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return api;
}
