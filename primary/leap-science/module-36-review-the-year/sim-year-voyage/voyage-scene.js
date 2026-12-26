/* Year Voyage - four islands (life, earth, forces, engineering). The camera sails between them. The UI owns the lesson. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D islands");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .65, ...o });
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  const scene = new THREE.Scene(); scene.background = C(0x9fd4ff);
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Box = (a, b, c) => new THREE.BoxGeometry(a, b, c), Cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), Ball = r => new THREE.SphereGeometry(r, 16, 12);
  const camera = new THREE.PerspectiveCamera(40, 1, .3, 200);
  scene.add(new THREE.HemisphereLight(C(0xfff6e8), C(0x7a6a5a), .85));
  const sun = new THREE.DirectionalLight(C(0xfff0d0), 1); sun.position.set(6, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 40 }); sun.shadow.bias = -.0005; scene.add(sun);
  const canvasTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); draw(x); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return { t, x }; };
  const Cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
  const sea = mesh(new THREE.PlaneGeometry(200, 120), std(0x2f9fe8, { roughness: .25 }), 0, -.6, 0); sea.rotation.x = -Math.PI / 2; sea.castShadow = false;
  const X = { life: -24, earth: -8, force: 8, stem: 24 };
  const isle = x => { const g = new THREE.Group(); g.position.x = x; scene.add(g); return g; };
  const L = isle(X.life), E = isle(X.earth), F = isle(X.force), B = isle(X.stem);
  [L, E, F].forEach((g, i) => { mesh(Cyl(5.6, 6.2, 1, 36), std([0x6fbf4f, 0xa8905f, 0xf0d48a][i]), 0, -.3, 0, g); });
  /* life: food chain pieces */
  const chain = {};
  const piece = (id, x, make) => { const g = new THREE.Group(); g.position.set(x, .2, 1); make(g); g.visible = false; L.add(g); chain[id] = g; };
  piece("sun", -3.6, g => { mesh(Ball(.8), std(0xffd23a, { emissive: C(0xffa000) }), 0, 2.6, -1, g); });
  piece("plant", -1.2, g => { mesh(Cyl(.08, .1, 1.4), std(0x2f8a46), 0, .7, 0, g); [[-.4, 1], [.4, .7], [0, 1.5]].forEach(([x, y]) => mesh(Ball(.35), std(0x3fae4a), x, y, 0, g).scale.set(1.3, .5, .8)); });
  piece("bug", 1.2, g => { for (let i = 0; i < 4; i++) mesh(Ball(.28), std(0x9ad63a), i * .32 - .5, .3 + (i % 2) * .1, 0, g); mesh(Ball(.06), std(0x111111), .55, .45, .22, g); });
  piece("bird", 3.6, g => { const b = mesh(Ball(.55), std(0x3b6fd6), 0, .8, 0, g); b.scale.set(1.2, 1, .9); mesh(Ball(.34), std(0x3b6fd6), .5, 1.35, 0, g); mesh(Cone(.13, .4, 6), std(0xf0a030), .95, 1.33, 0, g).rotation.z = -Math.PI / 2; mesh(Ball(.06), std(0x111111), .64, 1.45, .28, g); });
  /* earth: volcano, lava, rain cloud */
  mesh(Cone(2.6, 3.4, 24), std(0x7a5a48), -1.6, 1.8, -1, E); mesh(Cyl(.55, .55, .25, 16), std(0xff5a1f, { emissive: C(0xff3000) }), -1.6, 3.4, -1, E);
  const lava = Array.from({ length: 24 }, () => mesh(Ball(.17), std(0xff7a1f, { emissive: C(0xff4000) }), 0, -9, 0, E));
  const cloud = new THREE.Group(); cloud.position.set(2.4, 4.3, .5); E.add(cloud); [[-.7, 0], [0, .3], [.7, 0]].forEach(([x, y]) => mesh(Ball(.7), std(0xdfe8f2), x, y, 0, cloud));
  const rain = Array.from({ length: 28 }, () => mesh(Ball(.07), std(0x1f7fe0), 0, -9, 0, E));
  mesh(Cyl(1.5, 1.5, .06, 28), std(0x3fa8ff, { roughness: .2 }), 2.4, .24, .5, E);
  /* forces: ramp and car */
  const ramp = mesh(Box(3.6, .18, 1.6), std(0x9a6a3a), -2.6, 1, 1, F); const prop = mesh(Box(.3, 1, 1.4), std(0x7a5a32), -4, .5, 1, F);
  const car = new THREE.Group(); F.add(car); mesh(Box(.9, .35, .6), std(0xd9372f), 0, .35, 0, car); mesh(Box(.45, .28, .55), std(0xffffff), -.05, .66, 0, car); [[-.3, .34], [.3, .34], [-.3, -.34], [.3, -.34]].forEach(([x, z]) => mesh(Cyl(.17, .17, .1, 14), std(0x222222), x, .18, z, car).rotation.x = Math.PI / 2);
  for (let i = 0; i <= 8; i++) mesh(Box(.07, .02, 1.6), std(0xffffff), -.7 + i * .7, .22, 1, F);
  /* engineering: two banks, deck, supports, crates */
  [-5, 5].forEach(x => mesh(Box(3.4, 2.4, 4), std(0x6fbf4f), x, .4, 0, B));
  const deck = new THREE.Group(); B.add(deck); const planks = Array.from({ length: 12 }, (_, i) => mesh(Box(.54, .22, 1.8), std(0x9a6a3a), -3.03 + i * .55, 1.65, 0, deck));
  const posts = [[0], [-1.2, 1.2]].map(xs => xs.map(x => { const p = mesh(Cyl(.2, .26, 2.3), std(0x8a93a0, { metalness: .4 }), x, .45, 0, B); p.visible = false; return p; }));
  const crates = Array.from({ length: 10 }, (_, i) => { const c = mesh(Box(.62, .5, .62), std(0xc98a4a), -1.3 + (i % 5) * .65, -9, (i < 5 ? -.35 : .35), B); return c; });

  const S = { at: "life", yaw: 0, keys: {}, t: 0, erupt: 0, rain: 0, h: 1, car: 0, carTo: 0, sag: 0, sagTo: 0, broke: 0, n: 0 };
  const api = {
    go(at) { S.at = at; S.yaw = 0; },
    chain(ids) { Object.entries(chain).forEach(([k, g]) => { const on = ids.includes(k); if (on && !g.visible) g.scale.setScalar(.1); g.visible = on; }); },
    erupt() { S.erupt = 4; }, rain() { S.rain = 4; },
    ramp(h) { S.h = h; S.car = S.carTo = 0; },
    roll(d) { S.car = 0; S.carTo = d + 3.6; },
    bridge(mat, sup) { planks.forEach(p => p.material = std([0, 0xf4f1e6, 0xc9a26a, 0x8a5a32][mat] || 0x8a5a32)); posts.forEach((g, i) => g.forEach(p => p.visible = (sup === 1 && i === 0) || (sup === 2 && i === 1))); S.sag = S.sagTo = 0; S.broke = 0; S.sup = sup; S.n = 0; crates.forEach(c => c.position.y = -9); },
    load(n, sag, broke) { if (n > 0) crates[n - 1].position.y = 6; S.n = n; S.sagTo = sag; S.broke = broke ? 1 : 0; },
    hold(k, on) { S.keys[k] = on; },
  };
  const map = { ArrowLeft: "b", a: "b", ArrowRight: "f", d: "f" };
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; const k = map[e.key]; if (k) { e.preventDefault(); S.keys[k] = true; } if (e.code === "Space" && !e.target.closest?.("button")) { e.preventDefault(); opts.onSpace?.(); } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  let last = performance.now(), look = X.life;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; if (!reduced()) S.t += dt; const k = 1 - Math.pow(.1, dt);
    S.yaw = Math.max(-.6, Math.min(.6, S.yaw + ((S.keys.f ? 1 : 0) - (S.keys.b ? 1 : 0)) * dt));
    Object.values(chain).forEach((g, i) => { if (g.visible) { g.scale.setScalar(g.scale.x + (1 - g.scale.x) * k); g.position.y = .2 + Math.abs(Math.sin(S.t * 1.6 + i)) * .12; } });
    if (S.erupt > 0) S.erupt -= dt; if (S.rain > 0) S.rain -= dt;
    lava.forEach((p, i) => { if (S.erupt <= 0) { p.position.y = -9; return; } const q = (S.t * .8 + i / 24) % 1, a = i * 2.4; p.position.set(-1.6 + Math.cos(a) * q * 2, 3.5 + Math.sin(q * Math.PI) * 2.2 - q * 2, -1 + Math.sin(a) * q * 2); });
    rain.forEach((p, i) => { if (S.rain <= 0) { p.position.y = -9; return; } const q = (S.t * 1.3 + i * .137) % 1; p.position.set(1.4 + (i * 37 % 20) / 10, 3.9 - q * 3.6, -.2 + (i * 23 % 14) / 10); });
    const hi = .4 + S.h * .45, ang = Math.atan2(hi, 3.4); ramp.rotation.z = -ang; ramp.position.y = .2 + hi / 2; prop.scale.y = hi; prop.position.y = .2 + hi / 2;
    if (S.car < S.carTo) S.car = Math.min(S.carTo, S.car + dt * (1.5 + Math.max(0, S.carTo - S.car) * 1.2));
    if (S.car < 3.6) { const q = S.car / 3.6; car.position.set(-4.2 + q * 3.5, .25 + hi * (1 - q), 1); car.rotation.z = -ang; } else { car.position.set(-.7 + (S.car - 3.6) * .7, .22, 1); car.rotation.z = 0; }
    S.sag += (S.sagTo - S.sag) * (1 - Math.pow(.02, dt));
    const bend = x => { const span = S.sup === 2 ? 1 - Math.min(1, Math.abs(Math.abs(x) - 1.2) / 1.2) : S.sup === 1 ? Math.min(1, Math.abs(x) / 1.5) : 1; return -S.sag * Math.max(0, 1 - (x / 3.4) ** 2) * (.35 + .65 * (S.sup ? Math.max(0, 1 - span * .7) : 1)); };
    planks.forEach(p => { const x = p.position.x; p.position.y = 1.65 + bend(x) - (S.broke && Math.abs(x) < 1.7 ? 1.6 * S.sag : 0); p.rotation.z = S.broke && Math.abs(x) < 1.7 ? (x < 0 ? -.5 : .5) : 0; });
    crates.forEach((c, i) => { if (i >= S.n) return; const t = 2.02 + (i % 5 === 2 ? 0 : 0) + bend(c.position.x) - (S.broke ? 1.7 : 0); c.position.y += (t - c.position.y) * (1 - Math.pow(.01, dt)); });
    look += (X[S.at] - look) * (1 - Math.pow(.15, dt));
    const low = camera.aspect < 1, lx = low ? look : look + (S.at === "force" ? 3.5 : 2), r = low ? 24 : 17.5, ly = low ? -3.8 : .6, a = S.yaw + (reduced() ? 0 : Math.sin(S.t * .3) * .05);
    camera.position.set(lx + Math.sin(a) * r, ly + (low ? 11 : 6.5), Math.cos(a) * r); camera.lookAt(lx, ly, 0);
    sun.position.x = look + 6; sun.target.position.x = look; sun.target.updateMatrixWorld();
    renderer.render(scene, camera);
  }
  api.bridge(3, 0); api.ramp(1); requestAnimationFrame(frame);
  return api;
}
