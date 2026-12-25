/* Bay Rescue - a living bay that gets dirty and recovers, a bird feeder to build and a poster stand. The UI owns the lesson. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D bay");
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
  const water = mesh(new THREE.PlaneGeometry(80, 40), std(0x2f9fe8, { roughness: .2, transparent: true, opacity: .72 }), 0, 1, -12); water.rotation.x = -Math.PI / 2; water.castShadow = false;
  mesh(new THREE.PlaneGeometry(80, 40), std(0xd9c08a, { roughness: 1 }), 0, -.2, -12).rotation.x = -Math.PI / 2;
  mesh(Box(80, 1.4, 24), std(0xecd48f, { roughness: 1 }), 0, .45, 14);
  /* far shore: factory and trees */
  mesh(Box(30, 1.6, 4), std(0x6aa84e), -2, .9, -14);
  mesh(Box(3.4, 2.2, 2), std(0xd96b4a), -6, 2.8, -14); const chim = mesh(Cyl(.35, .45, 3), std(0x9aa4b0), -7.3, 4.6, -14); void chim;
  for (let i = 0; i < 9; i++) { const x = -2 + i * 1.5; mesh(Cyl(.15, .2, .8, 6), std(0x6b4a2a), x, 2, -14); mesh(Cone(.7, 1.8), std(0x2f8a46), x, 3.2, -14); }
  const smoke = Array.from({ length: 8 }, () => mesh(Ball(1), std(0x555560, { transparent: true, opacity: .65 }), -7.3, -5, -14));
  const pipe = mesh(Cyl(.35, .35, 3), std(0x555f6e, { metalness: .5 }), -6, 1.5, -11.5); pipe.rotation.x = Math.PI / 2;
  const sludge = mesh(new THREE.CircleGeometry(1, 32), std(0x3b2f1c, { transparent: true, opacity: .85 }), -5, 1.02, -7); sludge.rotation.x = -Math.PI / 2; sludge.castShadow = false;
  /* fish */
  const fish = Array.from({ length: 12 }, (_, i) => { const g = new THREE.Group(); const col = [0xff8c3a, 0xffd23a, 0xe0478a][i % 3]; const b = mesh(Ball(.4), std(col), 0, 0, 0, g); b.scale.set(1.5, .8, .5); mesh(Cone(.28, .45, 4), std(col), -.75, 0, 0, g).rotation.z = -Math.PI / 2; mesh(Ball(.07), std(0x111111), .42, .08, .2, g); scene.add(g); return { g, a: i * .9, r: 2 + (i % 5) * 1.1, s: .25 + (i % 4) * .08, z: -2 - (i % 6) * .9 }; });
  /* litter */
  const KIND = {
    bottle: g => { mesh(Cyl(.3, .3, 1), std(0x9fe0c0, { transparent: true, opacity: .8 }), 0, 0, 0, g); mesh(Cyl(.12, .12, .3), std(0x2b6bd6), 0, .65, 0, g); g.rotation.z = 1.25; },
    can: g => { mesh(Cyl(.32, .32, .7), std(0xd9372f, { metalness: .7, roughness: .3 }), 0, 0, 0, g); g.rotation.z = .8; },
    paper: g => { mesh(Box(.9, .05, .7), std(0xf7f3ea), 0, 0, 0, g); },
    jar: g => { mesh(Cyl(.35, .35, .7), std(0xcfe8f5, { transparent: true, opacity: .7 }), 0, 0, 0, g); mesh(Cyl(.3, .3, .14), std(0xd8b45a, { metalness: .7 }), 0, .42, 0, g); },
    bag: g => { const m = mesh(Ball(.5), std(0x7a62c9), 0, 0, 0, g); m.scale.set(1, .5, .8); },
    peel: g => { const m = mesh(new THREE.TorusGeometry(.35, .12, 8, 16, 3.6), std(0xffd23a), 0, 0, 0, g); m.rotation.x = -Math.PI / 2; },
  };
  const SPOT = { bottle: [-4, 1.25, 1], can: [-1.5, 1.45, 2.4], paper: [1, 1.2, .6], jar: [3, 1.5, 2.6], bag: [-3, 1.1, -2], peel: [1.6, 1.4, 3] };
  const litter = Object.entries(KIND).map(([id, make]) => { const g = new THREE.Group(); make(g); g.position.set(...SPOT[id]); g.userData.id = id; g.visible = false; scene.add(g); return g; });
  const ring = mesh(new THREE.TorusGeometry(.9, .08, 8, 36), new THREE.MeshBasicMaterial({ color: C(0xfff27a) }), 0, -9, 0); ring.rotation.x = Math.PI / 2;
  /* bird feeder, built on the beach */
  const feeder = new THREE.Group(); feeder.position.set(0, 1.1, 7); scene.add(feeder);
  const P = {}; const part = id => { const g = new THREE.Group(); g.visible = false; feeder.add(g); P[id] = g; return g; };
  mesh(Cyl(.1, .1, 1.2), std(0x8a5a32), 0, .5, 0, feeder);
  { const g = part("bottle"); mesh(Cyl(.55, .55, 1.6), std(0x9fe0c0, { transparent: true, opacity: .8 }), 0, 1.9, 0, g); mesh(Cyl(.2, .2, .35), std(0x2b6bd6), 0, 2.85, 0, g); }
  { const g = part("perch"); const s = mesh(Cyl(.08, .08, 2.2), std(0x9a6a3a), 0, 1.45, 0, g); s.rotation.z = Math.PI / 2; mesh(Cyl(.8, .8, .12), std(0xc98a4a), 0, 1.05, 0, g); }
  { const g = part("seeds"); mesh(Cyl(.48, .48, .9), std(0xd8a93a, { roughness: 1 }), 0, 1.6, 0, g); }
  { const g = part("string"); mesh(Cyl(.03, .03, 1.2, 6), std(0x222831), 0, 3.6, 0, g); }
  const bird = new THREE.Group(); feeder.add(bird); { const b = mesh(Ball(.3), std(0x3b6fd6), 0, 0, 0, bird); b.scale.set(1.2, 1, .9); mesh(Ball(.19), std(0x3b6fd6), .28, .26, 0, bird); mesh(Cone(.07, .2, 6), std(0xf0a030), .52, .26, 0, bird).rotation.z = -Math.PI / 2; mesh(Ball(.04), std(0x111111), .36, .32, .15, bird); bird.visible = false; }

  const S = { mode: "bay", dirty: 0, dirtyTo: 0, fish: 12, smoke: false, oil: 0, pick: null, yaw: 0, keys: {}, t: 0, gone: {}, birdT: 0 };
  const clean = C(0x2f9fe8), murk = C(0x6b6a32);
  const api = {
    mode(m) { S.mode = m; feeder.visible = m === "make"; if (m !== "bay") litter.forEach(l => l.visible = false); S.pick = null; S.yaw = 0; },
    bay(o) { if ("dirty" in o) S.dirtyTo = o.dirty; if ("fish" in o) S.fish = o.fish; if ("smoke" in o) S.smoke = o.smoke; if ("oil" in o) S.oil = o.oil; },
    litter(ids) { S.gone = {}; litter.forEach(l => { l.visible = ids.includes(l.userData.id); l.position.set(...SPOT[l.userData.id]); l.scale.setScalar(1); }); },
    pick(id) { S.pick = id; },
    remove(id) { S.gone[id] = 1; S.pick = null; },
    build(id) { if (P[id]) { P[id].visible = true; P[id].position.y = 2.5; } },
    unbuild() { Object.values(P).forEach(p => p.visible = false); bird.visible = false; },
    bird() { bird.visible = true; S.birdT = 0; },
    hold(k, on) { S.keys[k] = on; },
  };
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  cvs.addEventListener("click", e => { const r = cvs.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
    let best = null, d = 1.1; litter.filter(l => l.visible && !S.gone[l.userData.id]).forEach(l => { const x = ray.ray.distanceToPoint(l.position); if (x < d) { d = x; best = l.userData.id; } }); if (best) opts.onPick?.(best); });
  const map = { ArrowLeft: "b", a: "b", ArrowRight: "f", d: "f" };
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; const k = map[e.key]; if (k) { e.preventDefault(); S.keys[k] = true; } if (e.code === "Space" && !e.target.closest?.("button")) { e.preventDefault(); opts.onSpace?.(); } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!reduced()) S.t += dt; const k = 1 - Math.pow(.1, dt);
    S.yaw = Math.max(-.5, Math.min(.5, S.yaw + ((S.keys.f ? 1 : 0) - (S.keys.b ? 1 : 0)) * dt));
    S.dirty += (S.dirtyTo - S.dirty) * k; water.material.color.copy(clean).lerp(murk, S.dirty); water.material.opacity = .62 + S.dirty * .3;
    fish.forEach((f, i) => { f.g.visible = i < S.fish; const a = f.a + S.t * f.s, x = Math.cos(a) * f.r * 1.6; f.g.position.set(x, .7 + Math.sin(a * 3) * .1 + (S.mode === "bay" ? .35 : 0), f.z + Math.sin(a) * 1.2); f.g.rotation.y = Math.atan2(-Math.cos(a) * 1.2, -Math.sin(a) * f.r * 1.6); });
    smoke.forEach((p, i) => { const q = (S.t * .25 + i / 8) % 1; p.visible = S.smoke; p.position.set(-7.3 + q * 5, 6.2 + q * 3, -14); p.scale.setScalar(.4 + q * 1.3); });
    const os = S.oil * 4; sludge.visible = os > 0; sludge.scale.setScalar(Math.max(.01, sludge.scale.x + (os - sludge.scale.x) * k));
    ring.position.y = -9;
    litter.forEach(l => { const id = l.userData.id; if (!l.visible) return; if (S.gone[id]) { l.position.y += dt * 5; l.scale.multiplyScalar(1 - dt * 2.5); if (l.scale.x < .1) l.visible = false; return; } l.position.y = SPOT[id][1] + Math.sin(S.t * 2 + l.position.x) * .08; if (S.pick === id) { ring.position.set(l.position.x, l.position.y - .1, l.position.z); ring.scale.setScalar(1 + Math.sin(S.t * 5) * .08); } });
    Object.values(P).forEach(p => p.position.y += (0 - p.position.y) * (1 - Math.pow(.01, dt)));
    if (bird.visible) { S.birdT = Math.min(1, S.birdT + dt * .7); const q = 1 - S.birdT; bird.position.set(-.85 - q * 6, 1.8 + q * 3 + (q ? Math.sin(q * 18) * .2 : 0), .2); }
    const low = camera.aspect < 1, make = S.mode === "make", look = make ? (low ? [0, 1.2, 7] : [1.8, 2.6, 7]) : (low ? [0, -1.5, -2] : [3, .6, -2]), r = make ? (low ? 15 : 9) : (low ? 27 : 17);
    const a = S.yaw + (reduced() ? 0 : Math.sin(S.t * .3) * .04);
    camera.position.set(look[0] + Math.sin(a) * r, look[1] + (make ? 3 : low ? 14 : 8.5), look[2] + Math.cos(a) * r); camera.lookAt(...look);
    renderer.render(scene, camera);
  }
  api.mode("bay"); requestAnimationFrame(frame);
  return api;
}
