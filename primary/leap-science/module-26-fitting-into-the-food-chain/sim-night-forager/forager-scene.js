/* Night Forager - the moonlit 3D garden. A raccoon (the student) walks with the arrow keys and eats whatever it finds.
   Plant foods and animal foods are different shapes AND different glow rings, so colour is never the only clue. The scene only draws and reports eating; the lesson rules live in forager-ui.js. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export const FOODS = {
  berry:  { kind: "plant",  name: ["berries", "moras"] },
  carrot: { kind: "plant",  name: ["carrot", "zanahoria"] },
  corn:   { kind: "plant",  name: ["corn", "maíz"] },
  worm:   { kind: "animal", name: ["worm", "gusano"] },
  egg:    { kind: "animal", name: ["egg", "huevo"] },
  beetle: { kind: "animal", name: ["beetle", "escarabajo"] },
};
const PLANTS = ["berry", "carrot", "corn"], ANIMALS = ["worm", "egg", "beetle"];

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D night garden");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .75, ...o });
  const glow = (h, o = {}) => new THREE.MeshBasicMaterial({ color: C(h), ...o });
  const scene = new THREE.Scene(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Ball = r => new THREE.SphereGeometry(r, 16, 12), Cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), Cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
  const ell = (p, m, sx, sy, sz, x, y, z) => { const o = mesh(Ball(1), m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  const R = 17;

  scene.fog = new THREE.Fog(C(0x16224a), 40, 120);
  const camera = new THREE.PerspectiveCamera(50, 1, .3, 600);
  // night sky: gradient dome, big moon, stars
  const sc = document.createElement("canvas"); sc.width = 8; sc.height = 256; const sx = sc.getContext("2d");
  const gr = sx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#070d28"); gr.addColorStop(.6, "#1d2f6b"); gr.addColorStop(1, "#4a5fa8");
  sx.fillStyle = gr; sx.fillRect(0, 0, 8, 256); const skyT = new THREE.CanvasTexture(sc); skyT.encoding = THREE.sRGBEncoding;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(380, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
  const stars = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 380; i++) { const a = rnd(0, 6.28), e = rnd(.15, 1.3), d = 350; sp.push(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
  stars.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false })));
  const glowT = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.3, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), new THREE.MeshBasicMaterial({ color: C(0xfff6d8), fog: false })); moon.position.set(-90, 120, -170); scene.add(moon);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: C(0xbcd0ff), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); halo.position.copy(moon.position); halo.scale.set(120, 120, 1); scene.add(halo);
  scene.add(new THREE.HemisphereLight(C(0x8fa6e8), C(0x1c2a1c), .75));
  const moonL = new THREE.DirectionalLight(C(0xbfd0ff), 1.25); moonL.position.set(-26, 40, -20); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048);
  Object.assign(moonL.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 120 }); moonL.shadow.bias = -.0004; scene.add(moonL, moonL.target);

  // ground: dark grass with soil rows and a stone path
  const gcv = document.createElement("canvas"); gcv.width = gcv.height = 512; const gx = gcv.getContext("2d"); gx.fillStyle = "#2c5a30"; gx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { gx.fillStyle = ["#356a38", "#274f2b", "#3a7440", "#2f5f33"][i % 4]; gx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 5, 2 + Math.random() * 3); }
  const gt = new THREE.CanvasTexture(gcv); gt.encoding = THREE.sRGBEncoding; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(14, 14); gt.anisotropy = 4;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const soil = std(0x4a3320, { roughness: 1 });
  [-9, -5].forEach(z => { const b = mesh(new THREE.BoxGeometry(14, .35, 2.2), soil, -2, .15, z); b.castShadow = false; for (let i = 0; i < 9; i++) mesh(Ball(.5), std([0x3f9a43, 0x2f8338][i % 2]), -8 + i * 1.5, .6, z + (i % 2 ? .3 : -.3)); });
  for (let i = 0; i < 12; i++) { const s = mesh(Cyl(.8, .9, .15, 9), std(0x8b8fa0, { roughness: .95 }), 4 + (i % 2) * .8 - .4, .06, 12 - i * 1.3); s.castShadow = false; }
  // fence, trees, compost heap, pond
  for (let i = -8; i <= 8; i++) { const p = mesh(new THREE.BoxGeometry(.3, 2, .3), std(0x7a5a3a), i * 2.4, 1, -R - 3); mesh(new THREE.BoxGeometry(2.4, .25, .12), std(0x8a6a46), i * 2.4 + 1.2, 1.5, -R - 3, undefined).castShadow = false; }
  const tree = (x, z, k = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(k); scene.add(g); mesh(Cyl(.5, .8, 5, 8), std(0x5a3d22), 0, 2.5, 0, g); [[0, 6.2, 0, 3.2], [1.6, 5.2, .5, 2.4], [-1.5, 5.4, -.6, 2.5]].forEach(([a, b, c, r], i) => mesh(Ball(r), std([0x1f6a35, 0x2a7c3f, 0x195a2d][i]), a, b, c, g)); return g; };
  const sway = []; [[-22, -14, 1.3], [22, -10, 1.5], [-25, 6, 1.2], [26, 8, 1.4], [-14, -24, 1.1], [10, -26, 1.3]].forEach(([x, z, k]) => sway.push(tree(x, z, k)));
  const heap = ell(scene, std(0x3a2a18, { roughness: 1 }), 2.2, 1, 1.8, 11, .4, -6);
  const pond = mesh(new THREE.CircleGeometry(3.6, 28), new THREE.MeshStandardMaterial({ color: C(0x2a4f9a), roughness: .08, metalness: .3, transparent: true, opacity: .85 }), -12, .04, 9); pond.rotation.x = -Math.PI / 2; pond.castShadow = false;
  const moonPond = new THREE.Mesh(new THREE.CircleGeometry(1, 20), glow(0xfff6d8, { transparent: true, opacity: .55 })); moonPond.rotation.x = -Math.PI / 2; moonPond.position.set(-11.2, .06, 8.6); scene.add(moonPond);
  // lantern with warm glow
  const lant = new THREE.Group(); lant.position.set(-3, 0, 14); scene.add(lant); mesh(Cyl(.08, .1, 3, 6), std(0x2b2b30), 0, 1.5, 0, lant); mesh(new THREE.BoxGeometry(.6, .8, .6), glow(0xffd27a), 0, 3.3, 0, lant);
  const lampL = new THREE.PointLight(C(0xffc866), 1.6, 18); lampL.position.set(-3, 3.3, 14); scene.add(lampL);
  const lampG = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: C(0xffc866), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); lampG.position.set(-3, 3.3, 14); lampG.scale.set(9, 9, 1); scene.add(lampG);
  // fireflies: drifting glowing points
  const ff = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: C(0xd9ff7a), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(.7, .7, 1); scene.add(s); ff.push({ s, a: rnd(0, 6.28), d: rnd(3, 20), y: rnd(.8, 3.5), sp: rnd(.2, .5), ph: rnd(0, 6) }); }

  // ---------- the raccoon ----------
  const fur = std(0x8d8f96, { roughness: 1 }), mask = std(0x15151a, { roughness: .6 }), cream = std(0xe9e6dc, { roughness: 1 }), ringc = std(0x2a2a2f, { roughness: 1 });
  const rac = new THREE.Group(), rb = new THREE.Group(); rac.add(rb); scene.add(rac);
  ell(rb, fur, .6, .5, .95, 0, .65, 0); ell(rb, cream, .4, .3, .6, 0, .5, .15);
  const head = new THREE.Group(); head.position.set(0, .85, .85); rb.add(head);
  ell(head, fur, .46, .4, .42, 0, 0, 0); ell(head, cream, .3, .22, .25, 0, -.1, .3); ell(head, mask, .5, .15, .2, 0, .05, .22);
  [-1, 1].forEach(s => { ell(head, cream, .08, .09, .06, s * .2, .08, .4); ell(head, glow(0xffffff), .035, .035, .03, s * .2, .09, .45); ell(head, fur, .14, .18, .08, s * .3, .38, -.05); });
  ell(head, mask, .09, .07, .07, 0, -.08, .55);
  const legs = [[-.35, .55], [.35, .55], [-.35, -.55], [.35, -.55]].map(([x, z]) => { const l = new THREE.Group(); l.position.set(x, .4, z); rb.add(l); mesh(Cyl(.12, .1, .5, 6), ringc, 0, -.2, 0, l); return l; });
  const tail = new THREE.Group(); tail.position.set(0, .7, -.9); rb.add(tail); for (let i = 0; i < 6; i++) { const t = ell(tail, i % 2 ? ringc : fur, .24 - i * .01, .24 - i * .01, .26, 0, i * .08, -i * .34); }
  rac.scale.setScalar(1.15); rac.position.set(0, 0, 4);
  const S = { x: 0, z: 4, yaw: 0, keys: {}, on: false, speed: 7.2, step: 0, shake: 0 };

  // ---------- food shapes (plant foods: round or tall, animal foods: wiggly or oval) ----------
  const foods = [];
  function shape(type) {
    const g = new THREE.Group(), k = FOODS[type].kind;
    if (type === "berry") { [[0, .3, 0], [.28, .22, .1], [-.2, .2, .2]].forEach(([x, y, z]) => mesh(Ball(.24), std(0xd3265a, { roughness: .4 }), x, y, z, g)); mesh(Cone(.18, .2, 5), std(0x2e8a3e), 0, .62, 0, g); }
    if (type === "carrot") { const c = mesh(Cone(.28, 1, 8), std(0xff8a1f, { roughness: .6 }), 0, .55, 0, g); c.rotation.x = Math.PI; mesh(Cone(.14, .4, 5), std(0x3aa84a), 0, 1.2, 0, g); }
    if (type === "corn") { mesh(Cyl(.24, .24, .95, 10), std(0xffd23a, { roughness: .5 }), 0, .55, 0, g); [-1, 1].forEach(s => { const l = mesh(Cone(.2, .9, 4), std(0x4cae4c), s * .22, .45, 0, g); l.rotation.z = -s * .3; }); }
    if (type === "worm") { for (let i = 0; i < 7; i++) mesh(Ball(.16), std(0xe58aa0, { roughness: .4 }), -.55 + i * .18, .18, Math.sin(i * 1.1) * .15, g); }
    if (type === "egg") ell(g, std(0xfff2d8, { roughness: .3 }), .3, .4, .3, 0, .45, 0);
    if (type === "beetle") { ell(g, std(0x2a1f4a, { roughness: .25, metalness: .35 }), .3, .2, .42, 0, .28, 0); ell(g, std(0x14101f), .16, .15, .16, 0, .3, .42); [-1, 1].forEach(s => { mesh(Cyl(.02, .02, .4, 4), std(0x14101f), s * .3, .2, 0, g).rotation.z = s * 1.2; }); }
    const ring = new THREE.Mesh(k === "plant" ? new THREE.RingGeometry(.75, .95, 28) : new THREE.RingGeometry(.75, .95, 4, 1, Math.PI / 4), glow(k === "plant" ? 0x7dff8f : 0xff6a6a, { transparent: true, opacity: .75, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; g.add(ring);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: C(k === "plant" ? 0x7dff8f : 0xff8a6a), transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.y = .6; halo.scale.set(2.4, 2.4, 1); g.add(halo);
    return g;
  }
  const sparks = []; const sparkG = Ball(.09);
  const burst = (x, y, z, col, n = 16) => { if (reduced()) n = 5; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkG, new THREE.MeshBasicMaterial({ color: C(col), transparent: true })); m.position.set(x, y, z); scene.add(m); sparks.push({ m, v: V(rnd(-3, 3), rnd(2, 5), rnd(-3, 3)), life: rnd(.6, 1.1) }); } };
  function spawn(type) {
    let x, z, t = 0; do { x = rnd(-R + 3, R - 3); z = rnd(-R + 4, R - 4); } while ((Math.hypot(x - S.x, z - S.z) < 5 || foods.some(f => Math.hypot(f.x - x, f.z - z) < 3)) && ++t < 40);
    const g = shape(type); g.position.set(x, 0, z); g.scale.setScalar(.01); scene.add(g); foods.push({ type, g, x, z, born: performance.now() });
  }
  function clearFoods() { foods.splice(0).forEach(f => scene.remove(f.g)); }
  const api = {
    setForage(on) { S.on = on; clearFoods(); if (on) { for (let i = 0; i < 4; i++) { spawn(PLANTS[i % 3]); spawn(ANIMALS[i % 3]); } } },
    hold(k, on) { S.keys[k] = on; },
    foodCount: () => foods.length,
    cheer() { burst(S.x, 1.8, S.z, 0xffe14a, 30); S.shake = .5; },
    canvas: cvs, peek: () => ({ S, foods }),
  };

  // ---------- input ----------
  const map = { ArrowUp: "f", w: "f", W: "f", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };
  addEventListener("keydown", e => { if (!(opts.active ? opts.active() : true)) return; const k = map[e.key]; if (!k || e.target.closest?.("input,textarea,select")) return; if (S.on) e.preventDefault(); S.keys[k] = true; });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  let drag = null;
  cvs.addEventListener("pointerdown", e => { if (!S.on) return; drag = { id: e.pointerId }; cvs.setPointerCapture?.(e.pointerId); aim(e); });
  cvs.addEventListener("pointermove", e => { if (drag) aim(e); });
  ["pointerup", "pointercancel"].forEach(t => cvs.addEventListener(t, () => { drag = null; S.target = null; }));
  const ray = new THREE.Raycaster(), floorP = new THREE.Plane(V(0, 1, 0), 0);
  function aim(e) { const r = cvs.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera); const p = V(); if (ray.ray.intersectPlane(floorP, p)) S.target = { x: Math.max(-R, Math.min(R, p.x)), z: Math.max(-R + 2, Math.min(R, p.z)) }; }

  function resize() { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();
  const cam = { x: 0, z: 4 }; let last = performance.now(), tt = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; tt += dt;
    let dx = (S.keys.r ? 1 : 0) - (S.keys.l ? 1 : 0), dz = (S.keys.b ? 1 : 0) - (S.keys.f ? 1 : 0);
    if (S.target) { const ex = S.target.x - S.x, ez = S.target.z - S.z, d = Math.hypot(ex, ez); if (d > .5) { dx = ex / d; dz = ez / d; } }
    const m = Math.hypot(dx, dz); let moving = false;
    if (m > 0 && S.on) { dx /= m; dz /= m; S.x = Math.max(-R, Math.min(R, S.x + dx * S.speed * dt)); S.z = Math.max(-R + 2, Math.min(R, S.z + dz * S.speed * dt)); S.yaw = Math.atan2(dx, dz); S.step += dt * 11; moving = true; }
    rac.position.set(S.x, 0, S.z); let dy = S.yaw - rac.rotation.y; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283; rac.rotation.y += dy * Math.min(1, dt * 12);
    rb.position.y = moving ? Math.abs(Math.sin(S.step)) * .12 : Math.sin(tt * 2) * .02; head.rotation.x = moving ? 0 : Math.sin(tt * 1.3) * .08;
    legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(S.step + (i % 2 ? Math.PI : 0)) * .6 : 0; }); tail.rotation.y = Math.sin(tt * 3) * .25;
    // eating
    for (let i = foods.length - 1; i >= 0; i--) { const f = foods[i]; const age = (now - f.born) / 400; f.g.scale.setScalar(Math.min(1, age) * 1.25 + (age < 1 ? 0 : Math.sin(tt * 3 + f.x) * .03)); f.g.rotation.y += dt * .8; f.g.position.y = Math.sin(tt * 2 + f.x) * .06;
      if (S.on && age > .6 && Math.hypot(f.x - S.x, f.z - S.z) < 1.5) { foods.splice(i, 1); scene.remove(f.g); burst(f.x, .8, f.z, FOODS[f.type].kind === "plant" ? 0x7dff8f : 0xff8a6a); head.rotation.x = .5; opts.onEat && opts.onEat(f.type, FOODS[f.type].kind);
        const want = FOODS[f.type].kind === "plant" ? PLANTS : ANIMALS; setTimeout(() => { if (S.on) spawn(want[Math.floor(Math.random() * 3)]); }, 700); } }
    sparks.forEach(p => { p.life -= dt; if (p.m) { p.v.y -= 9 * dt; p.m.position.addScaledVector(p.v, dt); p.m.material.opacity = Math.max(0, p.life); } }); for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) { scene.remove(sparks[i].m); sparks.splice(i, 1); }
    ff.forEach(f => { f.a += dt * f.sp; f.s.position.set(Math.cos(f.a) * f.d, f.y + Math.sin(tt + f.ph) * .4, Math.sin(f.a * 1.1) * f.d); f.s.material.opacity = .45 + Math.sin(tt * 1.5 + f.ph) * .3; });
    sway.forEach((t, i) => { t.rotation.z = Math.sin(tt * .6 + i) * .012; }); lampG.material.opacity = .85 + Math.sin(tt * 7) * .05; moonPond.scale.setScalar(1 + Math.sin(tt * 1.4) * .08);
    // fixed-direction follow camera: up arrow is always "away from the screen"
    cam.x += (S.x * .75 - cam.x) * Math.min(1, dt * 3); cam.z += (S.z - cam.z) * Math.min(1, dt * 3);
    const asp = camera.aspect, fit = asp < 1 ? 1 / asp : 1; S.shake = Math.max(0, S.shake - dt); const sh = reduced() ? 0 : S.shake * .3;
    camera.position.set(cam.x + rnd(-sh, sh), (10.5 + 2 * fit) , cam.z + 12 * Math.min(1.7, fit) + rnd(-sh, sh)); camera.lookAt(cam.x, .8, cam.z - 1.5);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return api;
}
