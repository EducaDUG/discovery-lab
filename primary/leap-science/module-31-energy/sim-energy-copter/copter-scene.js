/* Energy Copter - a night-time town where places change when energy reaches them. The UI owns the lesson. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D town");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .7, ...o });
  const glow = (h, o = {}) => new THREE.MeshBasicMaterial({ color: C(h), ...o });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  const scene = new THREE.Scene(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.background = C(0x243a73); scene.fog = new THREE.Fog(C(0x243a73), 40, 100);
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Ball = new THREE.SphereGeometry(1, 18, 14), Cyl = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n), Box = (a, b, c) => new THREE.BoxGeometry(a, b, c), Cone = (r, h, n = 16) => new THREE.ConeGeometry(r, h, n);
  const ell = (p, m, sx, sy, sz, x, y, z) => { const o = mesh(Ball, m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const camera = new THREE.PerspectiveCamera(46, 1, .3, 300);
  scene.add(new THREE.HemisphereLight(C(0xaac4ff), C(0x2c4030), .75));
  const moon = new THREE.DirectionalLight(C(0xdfe8ff), .8); moon.position.set(-10, 20, 10); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 70 }); moon.shadow.bias = -.0004; scene.add(moon);
  { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = "#3f7a4a"; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = ["#4c8c56", "#356a40", "#5a9a5e"][i % 3]; x.fillRect(rnd(0, 256), rnd(0, 256), rnd(2, 5), rnd(2, 5)); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12);
    const g = mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), 0, 0, 0); g.rotation.x = -Math.PI / 2; g.castShadow = false; }
  { const p = new Float32Array(900); for (let i = 0; i < 300; i++) { p[i * 3] = rnd(-90, 90); p[i * 3 + 1] = rnd(12, 55); p[i * 3 + 2] = rnd(-90, -45); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .35, fog: false }))); }
  ell(scene, glow(0xfff4cf, { fog: false }), 2.5, 2.5, 2.5, -26, 24, -55);
  for (let i = 0; i < 34; i++) { const x = rnd(-24, 24), z = rnd(-20, -9); mesh(Cyl(.2, .3, 1.2, 6), std(0x6b4a2a), x, .6, z); mesh(Cone(rnd(.9, 1.6), rnd(2, 3.4), 9), std(0x2f6b45), x, 2.4, z); }

  /* Each site builds a little 3D model and returns a function that shows how it reacts to an energy level 0-3. */
  const house = (p, wall, roof) => { mesh(Box(3, 2.2, 2.4), std(wall), 0, 1.1, 0, p); const r = mesh(Cone(2.4, 1.4, 4), std(roof), 0, 2.9, 0, p); r.rotation.y = Math.PI / 4; mesh(Box(.7, 1.2, .1), std(0x6b4a2a), -.7, .6, 1.22, p); };
  const BUILD = {
    library(p) { house(p, 0xe8c9a0, 0x9a4a3a); const m = std(0x26304a, { emissive: C(0xffd45a), emissiveIntensity: 0 }); mesh(Box(1, .8, .1), m, .7, 1.3, 1.22, p); const l = new THREE.PointLight(C(0xffd45a), 0, 9); l.position.set(.7, 1.5, 2); p.add(l);
      return n => { m.emissiveIntensity = n / 3 * 1.2; l.intensity = n * .6; }; },
    sunflower(p) { const g = new THREE.Group(); p.add(g); mesh(Cyl(1, .8, .8), std(0xc4622d), 0, .4, 0, p); mesh(Cyl(.1, .13, 2.6, 8), std(0x4f9a32), 0, 2, 0, g); const h = new THREE.Group(); h.position.set(0, 3.3, 0); g.add(h); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; ell(h, std(0xffcc1f), .38, .18, .08, Math.cos(a) * .7, Math.sin(a) * .7, 0).rotation.z = a; } ell(h, std(0x5a3416), .48, .48, .2, 0, 0, .05);
      const l = new THREE.PointLight(C(0xfff0b0), 0, 8); l.position.set(0, 4.5, 2); p.add(l); return n => { g.rotation.x = (3 - n) * .2; h.rotation.x = (3 - n) * .35; l.intensity = n * .6; }; },
    owl(p) { mesh(Cyl(.45, .6, 3, 9), std(0x6b4a2a), 0, 1.5, 0, p); ell(p, std(0x2f6b45), 1.4, 1, 1.2, -.9, 3, -.6); const b = std(0x9a6a3a); ell(p, b, .75, .95, .65, 0, 3.8, .2); [-.35, .35].forEach(x => mesh(Cone(.18, .45, 8), b, x, 4.75, .2, p));
      const eyes = [-.28, .28].map(x => { ell(p, std(0xffffff), .24, .24, .08, x, 4.05, .82); return ell(p, std(0x15120c), .11, .11, .05, x, 4.05, .9); }); const lids = [-.28, .28].map(x => ell(p, b, .26, .26, .1, x, 4.05, .93)); mesh(Cone(.12, .3, 6), std(0xf0a030), 0, 3.75, .9, p).rotation.x = Math.PI;
      mesh(Cyl(.08, .08, 4.6, 8), std(0x555b66), 1.9, 2.3, .4, p); const lm = glow(0xffe9a0); ell(p, lm, .35, .35, .35, 1.9, 4.7, .4); const l = new THREE.PointLight(C(0xffe9a0), 0, 8); l.position.set(1.7, 4.5, .9); p.add(l);
      return n => { l.intensity = n * .9; lm.color.copy(C(0x55524a)).lerp(C(0xfff0a0), n / 3); lids.forEach(o => o.visible = n === 0); eyes.forEach(o => o.scale.y = n === 3 ? .04 : .11); }; },
    pond(p) { const water = mesh(new THREE.CircleGeometry(2.4, 36), std(0x2f9fd0, { roughness: .1 }), 0, .06, 0, p); water.rotation.x = -Math.PI / 2; const ice = mesh(Cyl(2.3, 2.3, .25, 36), std(0xdff6ff, { roughness: .15, transparent: true, opacity: .93 }), 0, .2, 0, p);
      const duck = new THREE.Group(); p.add(duck); ell(duck, std(0xffd83a), .55, .4, .4, 0, .5, 0); ell(duck, std(0xffd83a), .28, .28, .28, .45, .95, 0); ell(duck, std(0xf08030), .18, .08, .12, .75, .92, 0); duck.position.set(3, 0, .8);
      return n => { const s = Math.max(.001, 1 - n / 3); ice.visible = n < 3; ice.scale.set(s, 1, s); duck.position.set(n === 3 ? 0 : 3, n === 3 ? 0 : 0, .8); }; },
    icecream(p) { mesh(Box(3.4, 1.8, 2), std(0xff8fb8), 0, 1.3, 0, p); mesh(Box(1.2, 1.2, 2), std(0x9fdcff), 2.2, 1, 0, p); [-1.1, 1, 2.3].forEach(x => mesh(Cyl(.4, .4, .3), std(0x222831), x, .4, 1.05, p).rotation.x = Math.PI / 2);
      mesh(Cone(.6, 1.5), std(0xd99a4e), 0, 3, 0, p).rotation.x = Math.PI; const s1 = ell(p, std(0xfff3d0), .7, .65, .7, 0, 4.1, 0), s2 = ell(p, std(0xff6f9c), .52, .5, .52, 0, 4.85, 0); const drip = [0, 1, 2, 3].map(i => ell(p, std(0xfff3d0), .1, .22, .1, -.5 + i * .33, 3.4, .55));
      return n => { s1.scale.set(.7 + n * .09, .65 - n * .14, .7 + n * .09); s2.position.y = 4.85 - n * .32; s2.scale.y = .5 - n * .1; drip.forEach((d, i) => { d.visible = i < n + (n ? 1 : 0); d.position.y = 3.5 - n * .35; }); }; },
    greenhouse(p) { mesh(Box(3.4, .3, 2.4), std(0x8a5a32), 0, .15, 0, p); const gm = std(0xbfefff, { transparent: true, opacity: .25 }); mesh(Box(3.2, 2.6, 2.2), gm, 0, 1.6, 0, p).castShadow = false; const lm = std(0x3da043); const leaves = [0, 1, 2, 3, 4, 5, 6].map(i => ell(p, lm, .55, .16, .3, Math.sin(i * 2.4) * .6, .7 + i * .25, Math.cos(i * 2.4) * .5)); mesh(Cyl(.08, .1, 1.8, 8), lm, 0, 1.1, 0, p);
      const fruit = [[-.5, 1.2], [.55, 1.7], [-.2, 2.1]].map(([x, y]) => ell(p, std(0xe0342a), .25, .25, .25, x, y, .7));
      return n => { lm.color.copy(C(n === 3 ? 0xb99a3a : n === 0 ? 0x6f9a8a : 0x3da043)); leaves.forEach((l, i) => l.rotation.z = n === 3 ? -.8 : n === 0 ? -.4 : .15); fruit.forEach(f => { f.visible = n > 0; f.scale.setScalar(n === 2 ? .3 : .15); }); }; },
    lighthouse(p) { mesh(Cyl(.8, 1.2, 4.2), std(0xf4f4f4), 0, 2.1, 0, p); [1, 2.6].forEach(y => mesh(Cyl(1.12 - y * .1, 1.15 - y * .1, .6), std(0xd8392f), 0, y, 0, p)); const lm = glow(0x333a44); ell(p, lm, .6, .55, .6, 0, 4.7, 0); mesh(Cone(.85, .7), std(0xd8392f), 0, 5.5, 0, p);
      const beam = mesh(Cone(1.3, 7, 20), glow(0xfff0a0, { transparent: true, opacity: .3, depthWrite: false }), 0, 4.7, 3.4, p); beam.rotation.x = -Math.PI / 2; beam.castShadow = false;
      return n => { beam.visible = n > 0; lm.color.copy(C(n ? 0xfff0a0 : 0x333a44)); }; },
    pipe(p) { mesh(Box(2.6, 2.4, .4), std(0xb06a4a), 0, 1.2, -.8, p); const pm = std(0x9aa4b0, { metalness: .5 }); mesh(Cyl(.2, .2, 2.4, 10), pm, -.2, 2, -.35, p).rotation.z = Math.PI / 2; mesh(Cyl(.2, .2, .5, 10), pm, 1, 1.8, -.35, p); const ice = [0, 1, 2, 3, 4].map(i => mesh(Cone(.14, .7, 6), std(0xdff6ff), -1 + i * .45, 1.55, -.35, p)); ice.forEach(o => o.rotation.x = Math.PI);
      mesh(Cyl(.7, .55, .8), std(0x4a7ac0), 1, .4, .1, p); const water = ell(p, std(0x3bb7ee), .09, .55, .09, 1, 1.15, -.35), pool = mesh(new THREE.CircleGeometry(.66, 24), std(0x3bb7ee), 1, .82, .1, p); pool.rotation.x = -Math.PI / 2;
      return n => { ice.forEach(o => o.visible = n < 2); water.visible = pool.visible = n >= 2; }; },
    sleeper(p) { mesh(Box(3, .5, 1.6), std(0x8a5a32), 0, .35, 0, p); mesh(Box(2.2, .45, 1.5), std(0x4a7ac0), .35, .8, 0, p); const head = new THREE.Group(); head.position.set(-1.05, 1.1, 0); p.add(head); ell(head, std(0xf0c39a), .45, .45, .45, 0, 0, 0); ell(head, std(0x8a5a32), .48, .2, .48, 0, .35, 0); const eyes = [-.16, .16].map(x => ell(head, std(0x15120c), .07, .07, .04, x, .05, .44));
      const z = [0, 1, 2].map(i => ell(p, glow(0xbfd8ff), .1 + i * .06, .1 + i * .06, .05, -.5 + i * .35, 2 + i * .45, 0));
      return n => { const up = n >= 2; head.position.set(-1.05, up ? 1.75 : 1.1, 0); eyes.forEach(e => e.scale.y = up ? .09 : .015); z.forEach(o => o.visible = !up); }; },
    windmill(p, spin) { mesh(Cyl(.45, .9, 4, 10), std(0xe8d9bd), 0, 2, 0, p); mesh(Cone(.7, .8, 10), std(0x9a4a3a), 0, 4.4, 0, p); const r = new THREE.Group(); r.position.set(0, 3.8, .75); p.add(r); for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.rotation.z = i * Math.PI / 2; r.add(a); mesh(Box(.5, 2.1, .08), std(0xffffff), .2, 1.15, 0, a); }
      return n => { spin.push({ r, v: n * 1.3 }); }; },
  };

  let sites = [], spin = [], waves = [];
  const clear = () => { sites.forEach(s => scene.remove(s.g)); sites = []; spin.length = 0; };
  function setSites(list) {
    clear(); const xs = list.length === 4 ? [-9, -3, 3, 9] : [-6.5, 0, 6.5];
    sites = list.map((s, i) => { const g = new THREE.Group(); g.position.set(xs[i], 0, -2.5); g.scale.setScalar(1.35); scene.add(g); const show = BUILD[s.id](g, spin); show(s.level);
      const ring = mesh(new THREE.TorusGeometry(2.8, .09, 8, 48), glow(0xfff27a), 0, .1, 0, g); ring.rotation.x = Math.PI / 2; ring.visible = false; return { g, show, ring }; });
    S.near = -1;
  }

  /* the helicopter */
  const heli = new THREE.Group(); scene.add(heli);
  const red = std(0xff5a3c, { roughness: .35, metalness: .2 }), dark = std(0x222831);
  ell(heli, red, 1, .75, .75, 0, 0, 0); ell(heli, std(0x9fdcff, { roughness: .1, metalness: .4 }), .55, .48, .55, .55, .1, 0); mesh(Box(1.6, .18, .18), red, -1.5, .1, 0, heli); mesh(Box(.12, .7, .12), red, -2.3, .35, 0, heli);
  const rotor = new THREE.Group(); rotor.position.y = .92; heli.add(rotor); mesh(Box(3.6, .05, .22), dark, 0, 0, 0, rotor); mesh(Box(.22, .05, 3.6), dark, 0, 0, 0, rotor); mesh(Cyl(.07, .07, .3), dark, 0, .8, 0, heli);
  [-.5, .5].forEach(z => mesh(Box(1.7, .08, .1), dark, 0, -.9, z, heli));
  const tail = new THREE.Group(); tail.position.set(-2.3, .35, .15); heli.add(tail); mesh(Box(.7, .1, .04), dark, 0, 0, 0, tail);
  const shadow = mesh(new THREE.CircleGeometry(.9, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .3, depthWrite: false }), 0, .07, 0); shadow.rotation.x = -Math.PI / 2; shadow.castShadow = false;

  const S = { keys: {}, x: 0, z: 4, near: -1, t: 0, goto: null };
  const COL = { light: 0xffe14a, heat: 0xff7a2a, sound: 0x5ad1ff, motion: 0x7dff8a };
  const api = {
    set: setSites,
    beam(i, type, level) { const s = sites[i]; if (!s) return; const from = heli.position.clone(), to = s.g.position.clone().add(V(0, 1.8, 0));
      for (let k = 0; k < (reduced() ? 1 : 6); k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .09, 8, 32), glow(level ? COL[type] : 0x6a7aa8, { transparent: true })); m.lookAt(to.clone().sub(from)); scene.add(m); waves.push({ m, from, to, t: -k * .09 }); }
      setTimeout(() => s.show(level), reduced() ? 0 : 450); },
    goto(i) { S.goto = i; }, hold(k, on) { S.keys[k] = on; },
    peek: () => ({ S, sites }),
  };
  const map = { ArrowUp: "f", w: "f", W: "f", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; const k = map[e.key]; if (k) { e.preventDefault(); S.keys[k] = true; S.goto = null; } if (e.code === "Space" && !e.target.closest?.("button")) { e.preventDefault(); opts.onSpace?.(); } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = (S.t += dt);
    let dx = (S.keys.r ? 1 : 0) - (S.keys.l ? 1 : 0), dz = (S.keys.b ? 1 : 0) - (S.keys.f ? 1 : 0);
    if (S.goto !== null && sites[S.goto]) { const gx = sites[S.goto].g.position.x - S.x, gz = 1.2 - S.z, d = Math.hypot(gx, gz); if (d < .2) S.goto = null; else { dx = gx / d * 1.7; dz = gz / d * 1.7; } }
    S.x = Math.max(-12, Math.min(12, S.x + dx * 7 * dt)); S.z = Math.max(-3, Math.min(6, S.z + dz * 7 * dt));
    heli.position.set(S.x, 6 + (reduced() ? 0 : Math.sin(t * 2.4) * .14), S.z); heli.rotation.z += (-dx * .18 - heli.rotation.z) * Math.min(1, dt * 6); heli.rotation.x += (dz * .14 - heli.rotation.x) * Math.min(1, dt * 6);
    rotor.rotation.y += dt * (reduced() ? 5 : 22); tail.rotation.z += dt * 25; shadow.position.set(S.x, .07, S.z);
    const near = sites.findIndex(s => Math.abs(s.g.position.x - S.x) < 2.8 && S.z < 2.6); if (near !== S.near) { S.near = near; sites.forEach((s, i) => s.ring.visible = i === near); if (near >= 0) opts.onNear?.(near); }
    spin.forEach(s => { s.speed ??= 0; }); const newest = new Map(); spin.forEach(s => newest.set(s.r, s.v)); newest.forEach((v, r) => r.rotation.z -= v * dt);
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt * 1.6; const k = Math.max(0, Math.min(1, w.t)); w.m.visible = w.t > 0; w.m.position.lerpVectors(w.from, w.to, k); w.m.scale.setScalar(.3 + k * 1.3); w.m.material.opacity = 1 - k * .6; if (w.t >= 1) { scene.remove(w.m); waves.splice(i, 1); } }
    const low = camera.aspect < 1, cx = low ? S.x * .9 : S.x * .15 + 7.8, wide = sites.length === 4;
    camera.position.set(cx, low ? 17 : wide ? 15.5 : 13, low ? 27 : wide ? 25 : 21); camera.lookAt(cx, low ? -2.5 : 1.2, -1);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return api;
}
