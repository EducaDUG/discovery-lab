/* Honey Valley 3D: one stage with five worlds (hive, extraction room, valley, stall, dance comb).
   The scene only shows state. All actions also have buttons, so it works without WebGL. */
export function createStage(host) {
  const T = window.THREE;
  if (!T) return null;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch { return null; }
  const calm = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.append(renderer.domElement);
  renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:none;cursor:grab";
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(46, 1.5, 0.1, 300);
  const C = h => new T.Color(h).convertSRGBToLinear();
  const M = (h, o = {}) => new T.MeshStandardMaterial({ color: C(h), roughness: 0.65, metalness: 0.02, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || world).add(o); return o; };
  const box = (w, h, d, m, x, y, z, p) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z, p);
  const cyl = (a, b, h, m, x, y, z, p, n = 24) => mesh(new T.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const ball = (r, m, x, y, z, p) => mesh(new T.SphereGeometry(r, 16, 12), m, x, y, z, p);
  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat); }
    return t;
  }
  const speckle = (base, cols, n = 2600) => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect((i * 97.3) % w, (i * 53.9 + i * i * 0.07) % h, 2 + i % 3, 2 + i % 4); }
  };
  const grass = canvasTex(256, 256, speckle("#5f9b3c", ["#6fae47", "#4f8632", "#85bd55", "#5a9438"]), 14);
  const wood = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#a9733f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = i % 2 ? "rgba(70,40,15,.28)" : "rgba(255,220,170,.18)"; g.lineWidth = 1 + i % 3; g.beginPath(); g.moveTo(0, i * 3); g.bezierCurveTo(80, i * 3 + 9, 170, i * 3 - 8, w, i * 3 + 3); g.stroke(); } }, 3);
  /* honeycomb: capped = % of cells sealed with wax */
  function comb(capped, seed = 1) {
    return canvasTex(512, 340, (g, w, h) => {
      g.fillStyle = "#8a5a18"; g.fillRect(0, 0, w, h);
      const r = 11, dx = r * 1.74, dy = r * 1.5; let i = 0;
      for (let row = 0; row * dy < h + r; row++) for (let col = 0; col * dx < w + r; col++, i++) {
        const x = col * dx + (row % 2 ? dx / 2 : 0), y = row * dy;
        const d = Math.hypot((x - w / 2) / w, (y - h * 0.4) / h) + ((Math.sin(i * 12.9898 * seed) * 43758.5) % 1) * 0.12;
        const sealed = d < capped / 100 * 0.78;
        g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; g[k ? "lineTo" : "moveTo"](x + Math.cos(a) * r * .9, y + Math.sin(a) * r * .9); }
        g.closePath(); g.fillStyle = sealed ? (i % 3 ? "#f4d98c" : "#eccb73") : (i % 4 ? "#c98a14" : "#a96c0c"); g.fill();
        g.strokeStyle = "#f0c25a"; g.lineWidth = 2; g.stroke();
        if (!sealed) { g.fillStyle = "rgba(255,236,150,.55)"; g.beginPath(); g.arc(x - 2, y - 2, 2.4, 0, 7); g.fill(); }
      }
    });
  }
  const skyTex = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#4f9fe0"); gr.addColorStop(0.55, "#b6ddf2"); gr.addColorStop(1, "#f6ecd2"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const glow = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,250,225,1)"); gr.addColorStop(1, "rgba(255,220,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });

  const hemi = new T.HemisphereLight(0xdff0ff, 0x6a5a30, 0.75); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff0d0, 1.25); sun.position.set(9, 15, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18 }); sun.shadow.bias = -0.0006; scene.add(sun);
  const world = new T.Group(); scene.add(world);

  /* ---------- bees ---------- */
  const stripe = canvasTex(64, 128, (g, w, h) => { g.fillStyle = "#e39a1c"; g.fillRect(0, 0, w, h); g.fillStyle = "#2b1a08"; [20, 48, 76, 102].forEach(y => g.fillRect(0, y, w, 13)); g.fillRect(0, 0, w, 10); });
  const bodyG = new T.SphereGeometry(0.16, 14, 10), headG = new T.SphereGeometry(0.085, 10, 8), wingG = new T.CircleGeometry(0.13, 10);
  const wingM = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: T.DoubleSide, roughness: 0.2 });
  const honeyBody = new T.MeshStandardMaterial({ map: stripe, roughness: 0.75 });
  const wildBody = [M("#20242e"), M("#2f5d8c"), M("#8a4b25")];
  function makeBee(scale = 1, wild = 0, parent) {
    const b = new T.Group();
    const body = new T.Mesh(bodyG, wild ? wildBody[wild % 3] : honeyBody); body.scale.set(1, 1, 1.6); body.rotation.x = Math.PI / 2; body.castShadow = true;
    const head = new T.Mesh(headG, M("#2a1c0e")); head.position.z = 0.28;
    const thorax = new T.Mesh(headG, M(wild ? "#4a4f5c" : "#c8902c", { roughness: 1 })); thorax.scale.setScalar(1.25); thorax.position.z = 0.17;
    const w = [-1, 1].map(s => { const q = new T.Group(); const m = new T.Mesh(wingG, wingM); m.scale.set(1.3, .65, 1); m.rotation.x = -Math.PI / 2; m.position.x = s * 0.15; q.add(m); q.position.set(0, 0.13, 0.12); b.add(q); return q; });
    b.add(body, head, thorax); b.scale.setScalar(scale); b.userData.wings = w; (parent || world).add(b); return b;
  }
  const flap = (b, t, i) => b.userData.wings.forEach((w, k) => w.rotation.z = (k ? 1 : -1) * (calm() ? 0.3 : 0.25 + Math.sin(t * 38 + i) * 0.6));

  /* ---------- tweens and particles ---------- */
  const tweens = [], parts = [];
  function tween(dur, fn, done) { tweens.push({ t: 0, dur: calm() ? 0.01 : dur, fn, done }); }
  function burst(x, y, z, color = "#ffd257", n = 16, rise = 1.6, size = 0.28) {
    if (calm()) return;
    for (let i = 0; i < n; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color(color), transparent: true, depthWrite: false }));
      s.position.set(x, y, z); s.scale.setScalar(size); world.add(s);
      parts.push({ s, v: new T.Vector3((Math.random() - .5) * 2.4, Math.random() * rise, (Math.random() - .5) * 2.4), life: 1 });
    }
  }

  /* ---------- camera ---------- */
  const cam = { yaw: 0.5, pitch: 0.45, dist: 12, tx: 0, ty: 1, tz: 0, sway: true };
  function view(o) { Object.assign(cam, o); }
  let drag = null, travel = 0, onPick = null;
  const dom = renderer.domElement;
  dom.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY]; travel = 0; });
  addEventListener("pointerup", () => drag = null);
  dom.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; travel += Math.abs(dx) + Math.abs(dy); drag = [e.clientX, e.clientY]; cam.yaw -= dx * 0.008; cam.pitch = Math.max(0.08, Math.min(1.35, cam.pitch + dy * 0.006)); cam.sway = false; });
  dom.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); cam.dist = Math.max(5, Math.min(30, cam.dist + e.deltaY * 0.01)); }, { passive: false });
  const ray = new T.Raycaster();
  dom.addEventListener("click", e => {
    if (travel > 8 || !onPick) return;
    const r = dom.getBoundingClientRect();
    ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera);
    for (const h of ray.intersectObjects(world.children, true)) { let o = h.object; while (o && !o.userData.pick) o = o.parent; if (o) { onPick(o.userData.pick); break; } }
  });
  dom.tabIndex = 0; dom.setAttribute("aria-label", "3D view. Arrow keys turn the camera, plus and minus zoom.");
  dom.addEventListener("keydown", e => {
    const k = { ArrowLeft: () => cam.yaw -= .15, ArrowRight: () => cam.yaw += .15, ArrowUp: () => cam.pitch = Math.min(1.35, cam.pitch + .1), ArrowDown: () => cam.pitch = Math.max(.08, cam.pitch - .1), "+": () => cam.dist -= 1, "-": () => cam.dist += 1 }[e.key];
    if (k) { e.preventDefault(); cam.sway = false; k(); }
  });

  let animate = () => {};
  function clear() {
    for (let i = world.children.length - 1; i >= 0; i--) world.remove(world.children[i]);
    tweens.length = 0; parts.length = 0; animate = () => {}; onPick = null;
  }
  function outdoors(size = 60) {
    scene.background = skyTex; scene.fog = new T.Fog(C("#cfe4ee"), 30, 80); hemi.intensity = 0.75; sun.intensity = 1.25;
    const g = new T.Mesh(new T.CircleGeometry(size, 48), new T.MeshStandardMaterial({ map: grass, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; world.add(g);
    for (let i = 0; i < 9; i++) { const a = i * 0.72 - 3.1; const h = ball(5 + i % 3 * 1.6, M(i % 2 ? "#5d8f47" : "#6fa053"), Math.sin(a) * 30, -2, -Math.cos(a) * 30 - 2); h.scale.y = 0.6; h.castShadow = false; }
    const s = new T.Sprite(new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, fog: false })); s.position.set(16, 18, -30); s.scale.setScalar(12); world.add(s);
  }
  function indoors(wall) {
    scene.background = C(wall); scene.fog = null; hemi.intensity = 0.7; sun.intensity = 1.0;
    const f = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ map: wood, roughness: 0.8 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; world.add(f);
  }
  function tree(x, z, s = 1) { const g = new T.Group(); world.add(g); g.position.set(x, 0, z); g.scale.setScalar(s); cyl(.18, .28, 1.6, M("#6b4a2b"), 0, .8, 0, g); [[0, 2.2, 1.1], [.6, 1.9, .7], [-.6, 2, .75]].forEach(p => ball(p[2], M("#3f7d35"), p[0], p[1], 0, g)); return g; }
  function hive(x, z, col, parent) {
    const g = new T.Group(); (parent || world).add(g); g.position.set(x, 0, z);
    box(1.15, .14, 1.15, M("#6d5238"), 0, .12, 0, g); box(1, .48, 1, M(col), 0, .43, 0, g); box(1, .4, 1, M("#e9e2cd"), 0, .89, 0, g);
    box(1.14, .16, 1.14, M("#aeb8c0", { metalness: .7, roughness: .35 }), 0, 1.17, 0, g);
    box(.5, .06, .06, M("#1c1208"), 0, .24, .53, g); const b = box(.8, .04, .34, M("#8a6a48"), 0, .14, .66, g); b.rotation.x = .25;
    return g;
  }
  function flowerPatch(x, z, kind, n = 26) {
    const g = new T.Group(); world.add(g); g.position.set(x, 0, z);
    const cols = [["#ffffff", "#ffd23c"], ["#c86bd1", "#ffe06a"], ["#ff6f91", "#fff2a6"], ["#ffd23c", "#b86b10"], ["#7f9cff", "#ffffff"], ["#ff9a3c", "#6b3b08"]][kind % 6];
    const pm = M(cols[0]), cm = M(cols[1]), sm = M("#3f7d2e");
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = Math.sqrt(i / n) * 1.5, h = .28 + (i % 5) * .07, px = Math.cos(a) * r, pz = Math.sin(a) * r;
      cyl(.015, .02, h, sm, px, h / 2, pz, g, 5);
      for (let k = 0; k < 5; k++) { const p = ball(.07, pm, px + Math.cos(k * 1.256) * .08, h, pz + Math.sin(k * 1.256) * .08, g); p.scale.y = .35; p.castShadow = false; }
      ball(.045, cm, px, h + .02, pz, g);
    }
    return g;
  }
  function nest(x, z) {
    const g = new T.Group(); world.add(g); g.position.set(x, 0, z);
    cyl(.06, .08, .9, M("#6b4a2b"), 0, .45, 0, g); box(.8, .65, .35, M("#a9733f"), 0, 1.15, 0, g);
    for (let i = 0; i < 16; i++) { const h = cyl(.05, .05, .04, M("#2a1a0c"), -.27 + (i % 4) * .18, .94 + Math.floor(i / 4) * .14, .19, g, 8); h.rotation.x = Math.PI / 2; }
    const r = box(.98, .08, .5, M("#7a3b2a"), 0, 1.52, 0, g); r.rotation.x = .14; return g;
  }
  const HIVE_COL = ["#7fc0c8", "#e8c24f", "#8fb56a", "#7d92d6", "#d98a6a", "#b79ad0"];

  /* ---------- world 1: open hive with smoker ---------- */
  function hiveWorld(frames, taken, pick) {
    clear(); outdoors(); onPick = pick;
    tree(-7, -6, 1.6); tree(7, -7, 1.3); flowerPatch(-5, 1, 0); flowerPatch(5.5, -1, 1);
    box(5.6, 1.3, 2.6, M("#7fb2c4"), 0, .75, 0); box(5.3, .1, 2.3, M("#3a240f"), 0, 1.36, 0);
    const lid = box(5.8, .22, 2.8, M("#aeb8c0", { metalness: .7, roughness: .35 }), -.4, .2, -3); lid.rotation.y = .3;
    const list = frames.map((cap, i) => {
      const g = new T.Group(); world.add(g); const x = -2.31 + i * .66; g.position.set(x, taken[i] ? 2.55 : 1.05, 0); g.userData.pick = i;
      box(.12, .12, 2.34, M("#c79a5b"), 0, .62, 0, g);
      const t = comb(cap, i + 2), face = new T.MeshStandardMaterial({ map: t, roughness: .45, emissive: C("#3a2200"), emissiveIntensity: .25 });
      const side = M("#b98a48");
      const pane = new T.Mesh(new T.BoxGeometry(.14, 1.1, 2), [face, face, side, side, side, side]); pane.castShadow = true; g.add(pane);
      return g;
    });
    const smoker = new T.Group(); world.add(smoker); smoker.position.set(3.9, 0, 1.6);
    const steel = M("#b9c2c8", { metalness: .85, roughness: .3 });
    cyl(.33, .33, .9, steel, 0, .55, 0, smoker); cyl(.1, .33, .32, steel, 0, 1.16, 0, smoker); const sp = cyl(.06, .12, .35, steel, -.22, 1.4, 0, smoker); sp.rotation.z = .8;
    box(.28, .85, .55, M("#e0a92c"), .48, .6, 0, smoker);
    const bees = Array.from({ length: 34 }, (_, i) => makeBee(.8));
    let angry = 1;
    animate = (t) => {
      bees.forEach((b, i) => {
        const sp2 = .4 + angry * 1.6, a = t * sp2 * (i % 2 ? 1 : -1) + i * 1.7, r = .5 + (i % 7) * .28 + angry * .8;
        const y = 1.75 + Math.sin(t * 2 + i) * .12 + angry * (1 + (i % 5) * .25) * .55;
        b.position.set(Math.cos(a) * r * 1.6, y, Math.sin(a) * r * .8); b.rotation.y = -a + (i % 2 ? 0 : Math.PI); flap(b, t, i);
      });
    };
    view({ yaw: .55, pitch: .55, dist: 9.2, tx: 0, ty: 1.3, tz: 0, sway: true });
    return {
      lift(i, up) { const g = list[i], from = g.position.y, to = up ? 2.55 : 1.05; tween(.5, k => g.position.y = from + (to - from) * k, () => burst(g.position.x, to + .4, 0, "#ffc83c", 10)); },
      puff(level) { angry = level; const a = smoker.position; for (let n = 0; n < 4; n++) setTimeout(() => burst(a.x - .5 - n * .7, 1.7 + n * .18, a.z - n * .45, "#dfe6ea", 9, .7, .8), n * 110); }
    };
  }

  /* ---------- world 2: extraction room ---------- */
  function extractWorld() {
    clear(); indoors("#e8d3a4");
    box(16, 7, .3, M("#e9d9b0"), 0, 3.5, -5);
    const frame = new T.Group(); world.add(frame); frame.position.set(-3.6, 2.1, 0);
    const combTex = comb(96, 3); box(2.5, .14, .2, M("#c79a5b"), 0, .95, 0, frame);
    const face = new T.MeshStandardMaterial({ map: combTex, roughness: .4 }); box(2.3, 1.7, .16, face, 0, 0, 0, frame);
    const wax = [];
    for (let i = 0; i < 6; i++) wax.push(box(.37, 1.66, .06, M("#f7e3a4", { roughness: .45 }), -.95 + i * .38, 0, .13, frame));
    const knife = box(.14, 1.9, .2, M("#cfd6da", { metalness: .9, roughness: .2 }), -5.2, 2.1, .4);
    box(3, .9, 1.6, M("#8a6038"), -3.6, .45, 0);
    const steel = M("#c3cbd1", { metalness: .8, roughness: .28 });
    const drum = new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 2.2, 40, 1, true), new T.MeshStandardMaterial({ color: C("#cfd8de"), metalness: .7, roughness: .25, transparent: true, opacity: .38, side: T.DoubleSide })); drum.position.set(0, 1.9, 0); world.add(drum);
    cyl(1.3, 1.3, .14, steel, 0, .8, 0); [-1, 1].forEach(s => cyl(.08, .08, .8, steel, s * .9, .4, .4));
    const rot = new T.Group(); world.add(rot); rot.position.set(0, 1.9, 0); cyl(.07, .07, 2.5, steel, 0, .1, 0, rot);
    for (let i = 0; i < 3; i++) { const a = i * 2.094, f = box(1, 1.5, .1, new T.MeshStandardMaterial({ map: comb(40, i + 5), roughness: .4 }), Math.cos(a) * .7, 0, Math.sin(a) * .7, rot); f.rotation.y = -a + Math.PI / 2; }
    const honeyM = new T.MeshStandardMaterial({ color: C("#e79a10"), roughness: .12, metalness: .15, transparent: true, opacity: .9, emissive: C("#5a3300"), emissiveIntensity: .35 });
    const pool = cyl(1.18, 1.18, 1, honeyM, 0, .9, 0); pool.scale.y = .02;
    const strainer = cyl(.62, .35, .28, steel, 2.6, 1.75, 0); strainer.visible = false;
    const stream = cyl(.06, .05, 1, honeyM, 2.6, 1.2, 0); stream.visible = false;
    const jar = new T.Group(); world.add(jar); jar.position.set(2.6, .02, 0);
    box(2.2, .1, 1.6, M("#8a6038"), 2.6, 0, 0);
    const glass = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .26, roughness: .05, metalness: .3 });
    cyl(.55, .55, 1.3, glass, 0, .72, 0, jar); const fill = cyl(.5, .5, 1.2, honeyM, 0, .72, 0, jar); fill.scale.y = .001;
    const lineRing = mesh(new T.TorusGeometry(.57, .025, 8, 40), M("#d0392b"), 0, 1.08, 0, jar); lineRing.rotation.x = Math.PI / 2;
    let rpm = 0;
    animate = (t, dt) => { rot.rotation.y += rpm * dt; knife.position.z = .4; };
    view({ yaw: .12, pitch: .3, dist: 10.5, tx: -.2, ty: 1.6, tz: 0, sway: true });
    return {
      uncap(k) { const i = k - 1; if (!wax[i]) return; const x = -3.6 - .95 + i * .38; knife.position.x = x; wax[i].visible = false; burst(x, 2.6, .4, "#ffe9a8", 14, .4); },
      spin(speed, amount) { rpm = speed * 14; pool.scale.y = Math.max(.02, amount * .9); pool.position.y = .9 + pool.scale.y / 2; if (speed > .85) burst(0, 2.8, 0, "#ff8a3c", 2); },
      strain() { strainer.visible = true; burst(2.6, 2, 0, "#ffd257", 12, .6); },
      pour(level, on) { stream.visible = on; fill.scale.y = Math.max(.001, level / 100); fill.position.y = .12 + 1.2 * fill.scale.y / 2; if (on) burst(2.6, .2 + 1.2 * level / 100, 0, "#ffc02e", 1, .3, .18); },
      cap() { cyl(.58, .58, .16, M("#c9a227", { metalness: .8, roughness: .3 }), 0, 1.45, 0, jar); burst(2.6, 1.8, 0, "#fff2b0", 24); }
    };
  }

  /* ---------- world 3: the valley ---------- */
  function valleyWorld(cfg) {
    clear(); outdoors(); 
    const river = new T.Mesh(new T.PlaneGeometry(1.6, 50), M("#4a9fd0", { roughness: .15, metalness: .3 })); river.rotation.x = -Math.PI / 2; river.position.set(9.3, .02, 0); river.rotation.z = .12; world.add(river);
    [[-10, -7], [-11, 3], [11.5, -6], [12, 4], [-3, -10], [5, -10]].forEach((p, i) => tree(p[0], p[1], 1.2 + (i % 3) * .25));
    box(2.6, 1.5, 2, M("#efe3c6"), -8.5, .75, -3); const roof = mesh(new T.ConeGeometry(2.1, 1.1, 4), M("#b4503a"), -8.5, 2.05, -3); roof.rotation.y = Math.PI / 4;
    const hives = [], patches = [], nests = [];
    for (let i = 0; i < cfg.hives; i++) hives.push(hive(-6.2 + (i % 4) * 1.45, 1 + Math.floor(i / 4) * 1.5, HIVE_COL[i % 6]));
    const spots = [[.6, -1], [4, -3.6], [4.6, .8], [1.6, 3.8], [-1, -4.6], [6.6, 3.6]];
    flowerPatch(-2.4, -1.6, 0, 16); flowerPatch(2, -6, 3, 16);
    for (let i = 0; i < cfg.plots; i++) patches.push(flowerPatch(spots[i][0], spots[i][1], i + 1, 34));
    for (let i = 0; i < cfg.nests; i++) nests.push(nest(2.4 + (i % 3) * 1.4, -7.4 + Math.floor(i / 3) * 1.2));
    const targets = [[-2.4, -1.6], [2, -6], ...spots.slice(0, cfg.plots)];
    const bees = [];
    const nH = Math.min(56, cfg.hives * 4), nW = Math.min(40, Math.round((cfg.wild || 0) / 3));
    for (let i = 0; i < nH; i++) { const h = hives[i % Math.max(1, hives.length)]; if (h) bees.push({ b: makeBee(.75), home: [h.position.x, .4, h.position.z + .6], to: targets[(i * 5) % targets.length], off: i * .37 }); }
    for (let i = 0; i < nW; i++) { const h = nests[i % Math.max(1, nests.length)]; bees.push({ b: makeBee(.5 + (i % 3) * .18, 1 + i % 3), home: h ? [h.position.x, 1.1, h.position.z + .3] : [2 + (i % 5), .15, -7], to: targets[(i * 3 + 1) % targets.length], off: i * .71 + 3 }); }
    animate = (t) => bees.forEach((o, i) => {
      const k = .5 - .5 * Math.cos(t * .7 + o.off), a = o.home, c = o.to, j = Math.sin(t * 3 + i) * .25;
      const x = a[0] + (c[0] - a[0]) * k + j, z = a[2] + (c[1] - a[2]) * k + Math.cos(t * 2.4 + i) * .25, y = a[1] + (.55 - a[1]) * k + Math.sin(k * Math.PI) * (1.2 + (i % 4) * .25);
      o.b.lookAt(x + (x - o.b.position.x), y, z + (z - o.b.position.z)); o.b.position.set(x, y, z); flap(o.b, t, i);
    });
    view({ yaw: .1, pitch: .62, dist: 18, tx: -.3, ty: .5, tz: -1, sway: true });
    return { pop() { patches.forEach(p => burst(p.position.x, .8, p.position.z, "#fff0a0", 10)); hives.forEach(h => burst(h.position.x, 1.5, h.position.z, "#ffc02e", 6)); } };
  }

  /* ---------- world 4: the farm stall ---------- */
  function stallWorld(jars, plots) {
    clear(); outdoors(); tree(-8, -5, 1.6); tree(8, -5, 1.4); flowerPatch(-6, 1.5, 1); if (plots > 1) flowerPatch(6, 1.5, 2); if (plots > 3) flowerPatch(-5, -3, 3);
    hive(-4.6, -2.5, "#7fc0c8"); hive(4.8, -2.8, "#e8c24f");
    box(5.4, 1.1, 1.3, new T.MeshStandardMaterial({ map: wood }), 0, .55, 0);
    [-2.6, 2.6].forEach(x => cyl(.09, .09, 3.4, M("#6b4a2b"), x, 1.7, -.55));
    for (let i = 0; i < 11; i++) { const a = box(.52, .1, 1.9, M(i % 2 ? "#f6f0e0" : "#e6a417"), -2.6 + i * .52, 3.45, -.05); a.rotation.x = .24; }
    const sign = canvasTex(512, 110, (g, w, h) => { g.fillStyle = "#4a2c0c"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd257"; g.font = "700 58px Georgia,serif"; g.textAlign = "center"; g.fillText("HONEY VALLEY", w / 2, 76); });
    box(3.2, .7, .08, new T.MeshStandardMaterial({ map: sign }), 0, 2.9, .55);
    const honeyM = M("#e79a10", { roughness: .15, emissive: C("#5a3300"), emissiveIntensity: .35 }), lidM = M("#c9a227", { metalness: .8, roughness: .3 });
    const shelf = [];
    const shown = Math.min(36, Math.ceil(jars / 20));
    for (let i = 0; i < shown; i++) { const g = new T.Group(); world.add(g); g.position.set(-2.1 + (i % 12) * .38, 1.1 + Math.floor(i / 12) * .34, .1 - Math.floor(i / 12) * .3); cyl(.13, .13, .24, honeyM, 0, .13, 0, g, 14); cyl(.14, .14, .05, lidM, 0, .27, 0, g, 14); shelf.push(g); }
    const people = [];
    function person(i) {
      const g = new T.Group(); world.add(g);
      cyl(.24, .34, .95, M(["#d9534f", "#3f7fbf", "#5a9a4a", "#8a5ab0", "#e08a2c", "#2a8c88"][i % 6]), 0, .72, 0, g);
      ball(.25, M(["#f1c9a5", "#c68a5e", "#8d5a3b", "#e3ac7f"][i % 4]), 0, 1.42, 0, g);
      const hat = ball(.26, M("#4a3020"), 0, 1.5, -.04, g); hat.scale.set(1, .6, 1);
      [-.12, .12].forEach(x => cyl(.08, .08, .3, M("#333a48"), x, .14, 0, g, 8));
      return g;
    }
    const bees = Array.from({ length: 8 }, () => makeBee(.6));
    animate = (t) => {
      bees.forEach((b, i) => { const a = t * (.6 + i * .05) + i; b.position.set(Math.cos(a) * (2 + i * .4), 2 + Math.sin(t * 2 + i) * .3, Math.sin(a) * 1.6 - 1); b.rotation.y = -a; flap(b, t, i); });
      people.forEach((p, i) => p.position.y = calm() ? 0 : Math.abs(Math.sin(t * 6 + i)) * (p.userData.walk ? .09 : 0));
    };
    view({ yaw: .2, pitch: .28, dist: 9, tx: 0, ty: 1.4, tz: .5, sway: true });
    return {
      customer(i, happy) {
        const p = person(i), x = -1.6 + (i % 5) * .8; people.push(p); p.userData.walk = true; p.position.set(x + 7, 0, 3.6); p.rotation.y = -Math.PI / 2;
        tween(.9, k => { p.position.x = x + 7 - 7 * k; p.position.z = 3.6 - 2.2 * k; }, () => {
          p.rotation.y = Math.PI; p.userData.walk = false; burst(x, 2, 1.4, happy ? "#ffd257" : "#9aa7b5", happy ? 14 : 5);
          if (happy && shelf.length) shelf.pop().visible = false;
          setTimeout(() => { p.userData.walk = true; p.rotation.y = -Math.PI / 2; tween(.9, k => { p.position.x = x - 8 * k; p.position.z = 1.4 + 2.4 * k; }, () => world.remove(p)); }, 450);
        });
      }
    };
  }

  /* ---------- world 5: waggle dance, then the flight ---------- */
  function danceWorld() {
    clear(); indoors("#2a1a08"); sun.intensity = .8;
    const c = comb(62, 9); box(9, 6, .3, new T.MeshStandardMaterial({ map: c, roughness: .6 }), 0, 3, -.3);
    const dancer = makeBee(2.6); const crowd = Array.from({ length: 10 }, () => makeBee(1.3));
    const trail = Array.from({ length: 14 }, () => { const d = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color("#4a0500"), transparent: true, depthWrite: false, depthTest: false })); d.renderOrder = 9; d.scale.setScalar(.62); d.visible = false; world.add(d); return d; });
    const sunMark = new T.Sprite(new T.SpriteMaterial({ map: glow, color: new T.Color("#ffd21f"), transparent: true, depthWrite: false })); sunMark.scale.setScalar(1.8); sunMark.position.set(0, 6.3, .4); world.add(sunMark);
    let ang = 0, secs = 1, onClock = null;
    crowd.forEach((b, i) => { const a = (i + .5) / 10 * 6.283; b.position.set(Math.cos(a) * 3.8, 3 + Math.sin(a) * 2.5, .15); b.up.set(0, 0, 1); b.lookAt(0, 3, .15); });
    animate = (t) => {
      const run = secs, loop = 1.1, cyc = (run + loop) * 2, u = t % cyc, half = Math.floor(u / (run + loop)), v = u % (run + loop);
      const dir = [Math.sin(ang), Math.cos(ang)], side = [Math.cos(ang), -Math.sin(ang)], L = Math.min(2.5, .7 * run + .9);
      onClock?.(v < run ? v : run, v < run);
      let x, y, hx, hy, wag = 0;
      if (v < run) { const k = v / run - .5; x = dir[0] * L * k * 2 * .7; y = dir[1] * L * k * 2 * .7; hx = dir[0]; hy = dir[1]; wag = Math.sin(t * 28) * .22; }
      else { const k = (v - run) / loop, a = k * Math.PI, s = half ? -1 : 1; x = dir[0] * L * .7 * Math.cos(a) + side[0] * s * Math.sin(a) * 1.3; y = dir[1] * L * .7 * Math.cos(a) + side[1] * s * Math.sin(a) * 1.3; hx = -dir[0] * Math.sin(a) + side[0] * s * Math.cos(a); hy = -dir[1] * Math.sin(a) + side[1] * s * Math.cos(a); }
      trail.forEach((d, i) => { const k = i / 13 - .5; d.position.set(dir[0] * L * k * 1.4, 3 + dir[1] * L * k * 1.4, .25); d.visible = v >= run || i / 13 <= v / run; d.material.opacity = v < run ? 1 : .7; });
      dancer.position.set(x + side[0] * wag, 3 + y + side[1] * wag, .45);
      dancer.up.set(0, 0, 1); dancer.lookAt(dancer.position.x + hx, dancer.position.y + hy, .45);
      flap(dancer, t * (v < run ? 1.4 : .3), 0);
      crowd.forEach((b, i) => flap(b, t * .2, i));
    };
    view({ yaw: 0, pitch: .1, dist: 10.5, tx: 0, ty: 3, tz: 0, sway: false });
    return { dance(a, s, clock) { ang = a; secs = s; onClock = clock; } };
  }
  /* bearing = radians clockwise from the sun's direction (straight ahead) */
  function fieldWorld(target, guess, done) {
    clear(); outdoors();
    const K = 3.2, P = o => [Math.sin(o.a) * o.d * K, -Math.cos(o.a) * o.d * K];
    hive(0, 0, "#e8c24f");
    const [tx, tz] = P(target), [gx, gz] = P(guess);
    flowerPatch(tx, tz, 1, 44); [[-7, -4], [8, -9], [-10, 3], [9, 5]].forEach(p => tree(p[0], p[1], 1.2));
    const s = new T.Sprite(new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, fog: false, color: new T.Color("#fff3b0") })); s.position.set(0, 6, -22); s.scale.setScalar(9); world.add(s);
    const bee = makeBee(2); bee.position.set(0, 1.4, 0);
    let k = 0;
    const xs = [0, gx, tx], zs = [0, gz, tz], mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2, span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    animate = (t, dt) => {
      if (k < 1) { k = Math.min(1, k + dt / (calm() ? .05 : 2.2)); const x = gx * k, z = gz * k, y = 1.4 + Math.sin(k * Math.PI) * 1.8 - k * .5; bee.lookAt(gx, y, gz); bee.position.set(x, y, z); if (k === 1) { burst(gx, 1.2, gz, "#ffd257", 24); done(Math.hypot(gx - tx, gz - tz) / K); } }
      else bee.position.y = .95 + Math.sin(t * 4) * .15;
      flap(bee, t, 0);
    };
    view({ yaw: 0, pitch: 1.05, dist: 9 + span * 1.15, tx: mx, ty: .5, tz: mz, sway: false });
  }

  function resize() { const w = host.clientWidth || 600, h = host.clientHeight || 400; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const ro = window.ResizeObserver ? new ResizeObserver(resize) : null; ro?.observe(host); resize();
  let last = performance.now(), T0 = 0, raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!host.isConnected || !host.offsetParent) { last = now; return; }
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; T0 += calm() ? dt * .3 : dt;
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t = Math.min(w.dur, w.t + dt); const k = w.t / w.dur; w.fn(k * k * (3 - 2 * k)); if (k >= 1) { tweens.splice(i, 1); w.done?.(); } }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt * 1.2; p.s.position.addScaledVector(p.v, dt); p.v.y -= dt * .8; p.s.material.opacity = Math.max(0, p.life); if (p.life <= 0) { world.remove(p.s); parts.splice(i, 1); } }
    animate(T0, dt);
    const yaw = cam.yaw + (cam.sway && !calm() ? Math.sin(T0 * .25) * .16 : 0), far = cam.dist * Math.max(1, 1.25 / camera.aspect);
    camera.position.set(cam.tx + Math.sin(yaw) * Math.cos(cam.pitch) * far, cam.ty + Math.sin(cam.pitch) * far, cam.tz + Math.cos(yaw) * Math.cos(cam.pitch) * far);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  return { hiveWorld, extractWorld, valleyWorld, stallWorld, danceWorld, fieldWorld, view, resize, dom, stop() { cancelAnimationFrame(raf); ro?.disconnect(); renderer.dispose(); } };
}
