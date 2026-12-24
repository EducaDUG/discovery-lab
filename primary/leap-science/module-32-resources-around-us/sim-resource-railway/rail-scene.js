/* Resource Railway - a toy train on a loop between resource sites. The UI owns the lesson. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D railway");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .7, ...o });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  const scene = new THREE.Scene(); scene.background = C(0x9fd4ff); scene.fog = new THREE.Fog(C(0x9fd4ff), 45, 110);
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Ball = new THREE.SphereGeometry(1, 16, 12), Cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), Box = (a, b, c) => new THREE.BoxGeometry(a, b, c), Cone = (r, h, n = 12) => new THREE.ConeGeometry(r, h, n);
  const ell = (p, m, sx, sy, sz, x, y, z) => { const o = mesh(Ball, m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const camera = new THREE.PerspectiveCamera(44, 1, .3, 300);
  scene.add(new THREE.HemisphereLight(C(0xdff1ff), C(0x6a8a4a), .85));
  const sun = new THREE.DirectionalLight(C(0xfff2d6), 1.1); sun.position.set(12, 24, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 70 }); sun.shadow.bias = -.0004; scene.add(sun);
  { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#79b85a"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2400; i++) { x.fillStyle = ["#86c465", "#6aa84e", "#93cd70"][i % 3]; x.fillRect(rnd(0, 256), rnd(0, 256), rnd(2, 5), rnd(2, 5)); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12);
    const g = mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), 0, 0, 0); g.rotation.x = -Math.PI / 2; g.castShadow = false; }
  const R = 8;
  [R - .35, R + .35].forEach(r => { const t = mesh(new THREE.TorusGeometry(r, .09, 6, 140), std(0x6d727c, { metalness: .7, roughness: .35 }), 0, .2, 0); t.rotation.x = Math.PI / 2; });
  for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283; mesh(Box(1.2, .1, .28), std(0x7a5636), Math.cos(a) * R, .08, Math.sin(a) * R).rotation.y = -a; }
  const pond = mesh(new THREE.CircleGeometry(2.6, 32), std(0x4fb6e8, { roughness: .15 }), 0, .05, 0); pond.rotation.x = -Math.PI / 2; pond.castShadow = false;
  for (let i = 0; i < 40; i++) { const a = rnd(0, 6.283), r = rnd(16, 24), x = Math.cos(a) * r, z = Math.sin(a) * r - 3; mesh(Cyl(.15, .2, .8, 6), std(0x6b4a2a), x, .4, z); mesh(Cone(rnd(.7, 1.3), rnd(1.6, 2.6)), std(0x2f7d46), x, 1.9, z); }

  /* every site returns show(level 0..4): how much of the resource is left */
  const person = (p, shirt, hat) => { const g = new THREE.Group(); g.position.set(1.7, 0, 1); p.add(g); mesh(Cyl(.22, .3, .8), std(shirt), 0, .7, 0, g); ell(g, std(0xf0c39a), .26, .26, .26, 0, 1.33, 0); ell(g, std(hat), .3, .14, .3, 0, 1.55, 0); };
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const show = list => n => list.forEach((o, i) => o.visible = i < Math.ceil(list.length * n / 4));
  const SITE = {
    factory(p) { mesh(Box(2.8, 1.6, 2), std(0xd96b4a), 0, .8, 0, p); [-.9, .1, 1.1].forEach(x => { const r = mesh(Cone(.75, .6, 4), std(0x8a3f30), x - .1, 1.9, 0, p); r.rotation.y = .785; }); mesh(Cyl(.25, .3, 2), std(0x9aa4b0), -1, 2.4, -.5, p); const puff = many(3, i => ell(p, std(0xffffff), .3 + i * .1, .3 + i * .1, .3 + i * .1, -1 + i * .3, 3.7 + i * .5, -.5)); person(p, 0x3b6fd6, 0xffd23a); return () => puff; },
    forest(p) { const trees = many(8, i => { const g = new THREE.Group(); g.position.set((i % 4) * .9 - 1.4, 0, (i < 4 ? -.6 : .5)); p.add(g); mesh(Cyl(.12, .16, .7, 6), std(0x6b4a2a), 0, .35, 0, g); mesh(Cone(.5, 1.5), std(0x2f8a46), 0, 1.4, 0, g); return g; }); mesh(Box(1, .3, .3), std(0x9a6a3a), -1, .15, 1.3, p); person(p, 0xd9372f, 0x6b4a2a); return show(trees); },
    farm(p) { mesh(Box(1.4, 1.1, 1.2), std(0xc4453a), -1, .55, -.4, p); mesh(Cone(1.15, .7, 4), std(0x6e2a22), -1, 1.45, -.4, p).rotation.y = .785; const sheep = many(4, i => { const g = new THREE.Group(); g.position.set(.1 + (i % 2) * 1.1, 0, -.4 + (i > 1) * 1.1); p.add(g); ell(g, std(0xf7f3ea, { roughness: 1 }), .45, .34, .32, 0, .55, 0); ell(g, std(0x2b2620), .16, .17, .15, .46, .66, 0); [-.2, .2].forEach(x => mesh(Cyl(.05, .05, .35, 6), std(0x2b2620), x, .18, 0, g)); return g; }); person(p, 0x2f9a5a, 0xd8b45a); return show(sheep); },
    quarry(p) { mesh(Box(3, .5, 1), std(0xb89a6a), 0, .25, -1, p); const piles = many(4, i => { const c = mesh(Cone(.65, 1, 14), std(0xecd48f, { roughness: 1 }), (i % 2) * 1.2 - .8, .5, (i > 1) * .9 - .2, p); return c; }); person(p, 0xf08a24, 0xffffff); return show(piles); },
    mine(p) { ell(p, std(0x8d8578), 1.7, 1.6, 1.2, -.3, .1, -.7); mesh(Box(.9, 1, .3), std(0x14110e), -.3, .5, .42, p); const ore = many(8, i => mesh(new THREE.DodecahedronGeometry(.27), std(0xb5763e, { metalness: .6, roughness: .4 }), -1.4 + (i % 4) * .55, .25 + (i > 3) * .35, 1.1, p)); person(p, 0x5a5f6b, 0xffd23a); return show(ore); },
    coal(p) { const lumps = many(16, i => { const row = i < 9 ? 0 : i < 14 ? 1 : 2, k = i - [0, 9, 14][row], cols = [3, 3, 2][row]; return mesh(new THREE.DodecahedronGeometry(.42), std(0x1d1c1f, { roughness: .35, metalness: .3 }), (k % cols) * .7 - (cols - 1) * .35, .35 + row * .55, Math.floor(k / cols) * .65 - .6, p); }); person(p, 0x5a5f6b, 0xffd23a); return show(lumps); },
    oil(p) { const barrels = many(8, i => mesh(Cyl(.32, .32, .8), std(0x2d3a55, { metalness: .5, roughness: .35 }), (i % 4) * .7 - 1.1, .4, (i > 3) * .75 - .1, p)); mesh(Cone(.6, 2.4, 4), std(0x444a55), -.2, 1.2, -1.1, p); person(p, 0xf08a24, 0xd9372f); return show(barrels); },
    wind(p, spin) { mesh(Cyl(.12, .28, 3.6, 10), std(0xf2f5f8), 0, 1.8, 0, p); const r = new THREE.Group(); r.position.set(0, 3.6, .25); p.add(r); for (let i = 0; i < 3; i++) { const a = new THREE.Group(); a.rotation.z = i * 2.094; r.add(a); mesh(Box(.24, 1.7, .06), std(0xffffff), 0, .9, 0, a); } spin.push(r); person(p, 0x2f9a5a, 0xffffff); return () => {}; },
  };

  let sites = [], spin = [];
  function setSites(ids) {
    sites.forEach(s => scene.remove(s.g)); spin = [];
    sites = ids.map((id, i) => { const a = Math.PI / 2 - i * 6.283 / ids.length, g = new THREE.Group(); g.position.set(Math.cos(a) * (R + 3.1), 0, Math.sin(a) * (R + 3.1) * .9); g.scale.setScalar(1.45); scene.add(g); const f = SITE[id](g, spin); f(4);
      const ring = mesh(new THREE.TorusGeometry(2.3, .1, 8, 40), new THREE.MeshBasicMaterial({ color: C(0xfff27a) }), 0, .12, 0, g); ring.rotation.x = Math.PI / 2; ring.visible = false; return { id, a, g, f, ring }; });
    S.a = sites[0].a; S.near = -1; S.goto = null;
  }
  const loco = () => { const g = new THREE.Group(); scene.add(g); [-.55, .55].forEach(z => [-.5, .5].forEach(x => mesh(Cyl(.26, .26, .14, 14), std(0x222831), x, .5, z * .8, g).rotation.x = Math.PI / 2)); return g; };
  const engine = loco(); mesh(Box(1.5, .2, .9), std(0x222831), 0, .65, 0, engine); mesh(Cyl(.42, .42, 1, 18), std(0xe0392f, { metalness: .3, roughness: .35 }), .25, 1.15, 0, engine).rotation.z = Math.PI / 2; mesh(Box(.6, .9, .9), std(0x2b6bd6), -.5, 1.2, 0, engine); mesh(Box(.75, .12, 1), std(0xffd23a), -.5, 1.72, 0, engine); mesh(Cyl(.18, .12, .5), std(0x222831), .55, 1.7, 0, engine);
  const wagon = loco(); mesh(Box(1.3, .18, .9), std(0x222831), 0, .65, 0, wagon); [[0, .42, 1.3, .1], [0, -.42, 1.3, .1]].forEach(([x, z, w, d]) => mesh(Box(w, .5, d), std(0x2b9a8a), x, .95, z, wagon)); [-.62, .62].forEach(x => mesh(Box(.1, .5, .9), std(0x2b9a8a), x, .95, 0, wagon));
  const load = [0, 1, 2, 3, 4].map(i => { const o = mesh(new THREE.DodecahedronGeometry(.24), std(0xffffff), -.45 + i * .23, 1.05 + (i % 2) * .14, (i % 3 - 1) * .18, wagon); o.visible = false; return o; });
  const smoke = [0, 1, 2, 3].map(() => ell(scene, std(0xffffff, { transparent: true, opacity: .8 }), .2, .2, .2, 0, -5, 0));

  const S = { a: Math.PI / 2, keys: {}, goto: null, near: -1, t: 0 };
  const diff = (to, from) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const api = {
    set: setSites,
    stock(i, n) { sites[i]?.f(n); },
    cargo(col) { load.forEach(o => { o.visible = !!col; if (col) o.material.color.copy(C(col)); }); },
    goto(i) { S.goto = i; }, hold(k, on) { S.keys[k] = on; if (on) S.goto = null; },
    peek: () => ({ S, sites }),
  };
  const map = { ArrowUp: "f", ArrowRight: "f", w: "f", d: "f", ArrowDown: "b", ArrowLeft: "b", s: "b", a: "b" };
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; const k = map[e.key]; if (k) { e.preventDefault(); S.keys[k] = true; S.goto = null; } if (e.code === "Space" && !e.target.closest?.("button")) { e.preventDefault(); opts.onSpace?.(); } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  const put = (o, a) => { o.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); o.rotation.y = -a - Math.PI / 2; };
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; S.t += dt;
    let v = (S.keys.b ? 1 : 0) - (S.keys.f ? 1 : 0);   // forward runs towards smaller angles
    if (S.goto !== null && sites[S.goto]) { const d = diff(sites[S.goto].a, S.a); if (Math.abs(d) < .03) { S.a = sites[S.goto].a; S.goto = null; } else v = Math.sign(d) * Math.min(1.8, Math.abs(d) / (dt * 1.1 || 1)); }
    S.a += v * 1.1 * dt; put(engine, S.a); put(wagon, S.a + .22);
    smoke.forEach((p, i) => { const k = (S.t * .8 + i / 4) % 1; p.visible = !reduced(); p.position.set(engine.position.x, 2 + k * 2, engine.position.z); p.scale.setScalar(.12 + k * .3); });
    const near = sites.findIndex(s => Math.abs(diff(s.a, S.a)) < .25); if (near !== S.near) { S.near = near; sites.forEach((s, i) => s.ring.visible = i === near); if (near >= 0 && S.goto === null) opts.onNear?.(near); }
    if (!reduced()) spin.forEach(r => r.rotation.z -= 2.4 * dt);
    const low = camera.aspect < 1;
    if (low) { camera.position.set(engine.position.x * 1.1, 22, engine.position.z + 27); camera.lookAt(engine.position.x, -5, engine.position.z); }
    else { camera.position.set(6, 21, 25); camera.lookAt(6, -1.5, 2); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return api;
}
