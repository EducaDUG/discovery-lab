/* Leaf & Bean - three 3D places: a leaf-hunting park, a weather test with two trees, and a bean bed cut open. The UI owns the lesson. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D garden");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .75, ...o });
  const scene = new THREE.Scene(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Ball = new THREE.SphereGeometry(1, 16, 12), Cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), Cone = (r, h, n = 9) => new THREE.ConeGeometry(r, h, n);
  const ell = (p, m, sx, sy, sz, x, y, z) => { const o = mesh(Ball, m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const camera = new THREE.PerspectiveCamera(46, 1, .3, 500);
  const skyC = document.createElement("canvas"); skyC.width = 8; skyC.height = 256; const sg = skyC.getContext("2d");
  const skyT = new THREE.CanvasTexture(skyC); skyT.encoding = THREE.sRGBEncoding;
  const sky = (top, bot) => { const g = sg.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, top); g.addColorStop(.7, bot); sg.fillStyle = g; sg.fillRect(0, 0, 8, 256); skyT.needsUpdate = true; };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
  scene.fog = new THREE.Fog(C(0xd8efff), 45, 130);
  scene.add(new THREE.HemisphereLight(C(0xeaf6ff), C(0x4c6030), .75));
  const sun = new THREE.DirectionalLight(C(0xfff0cf), 1.35); sun.position.set(12, 24, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 90 }); sun.shadow.bias = -.0004; scene.add(sun);
  const noise = (base, dots, rep = 12) => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = dots[i % dots.length]; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 3); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t; };
  const grassM = new THREE.MeshStandardMaterial({ map: noise("#4f9a32", ["#66b545", "#43872a", "#5aa83a"]), roughness: 1 });
  const barkM = new THREE.MeshStandardMaterial({ map: noise("#6b4a2a", ["#7d5a36", "#53391f"], 2), roughness: 1 });

  // ---------- leaf shapes (drawn outlines, extruded thin) ----------
  const leafShape = kind => { const s = new THREE.Shape();
    if (kind === "maple") { const p = [[0, 1.1], [.22, .55], [.62, .72], [.52, .3], [1, .18], [.6, -.12], [.72, -.45], [.2, -.36], [.05, -.8]]; s.moveTo(0, 1.1); p.forEach(q => s.lineTo(q[0], q[1])); [...p].reverse().forEach(q => s.lineTo(-q[0], q[1])); }
    else if (kind === "oak") { const n = 40; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 1 + .2 * Math.sin(a * 9); const x = Math.sin(a) * .52 * k, y = Math.cos(a) * .95 * (1 + .06 * Math.sin(a * 9)); i ? s.lineTo(x, y) : s.moveTo(x, y); } }
    else { s.moveTo(0, 1); s.quadraticCurveTo(.75, .35, .55, -.3); s.quadraticCurveTo(.4, -.8, 0, -.85); s.quadraticCurveTo(-.4, -.8, -.55, -.3); s.quadraticCurveTo(-.75, .35, 0, 1); }
    return s; };
  const leafGeo = {}; ["maple", "oak", "birch"].forEach(k => leafGeo[k] = new THREE.ShapeGeometry(leafShape(k), 10));
  const needleBunch = (p, col) => { for (let i = -3; i <= 3; i++) { const n = mesh(Cyl(.035, .02, 1.5, 5), std(col), i * .09, .1, 0, p); n.rotation.z = i * .17; } };
  const KINDS = { oak: { leaf: 0x3f8f2e, autumn: 0xc98a1e, ever: false }, maple: { leaf: 0x54a634, autumn: 0xd8481f, ever: false }, birch: { leaf: 0x8cc63f, autumn: 0xf1c21b, ever: false }, pine: { leaf: 0x1f6b45, autumn: 0x1f6b45, ever: true } };
  function leafMesh(kind, col, size = 1) { if (kind === "pine") { const g = new THREE.Group(); needleBunch(g, col); g.scale.setScalar(size); return g; } const m = new THREE.Mesh(leafGeo[kind], std(col, { side: THREE.DoubleSide, roughness: .55 })); m.castShadow = true; m.scale.setScalar(size); const v = mesh(Cyl(.02, .03, 1.7, 5), std(0xbfd67a), 0, -.1, .01, m); v.castShadow = false; return m; }

  // ---------- trees ----------
  function tree(kind, x, z, parent, h = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(h); parent.add(g);
    mesh(Cyl(.28, .55, 3.4, 9), kind === "birch" ? std(0xe8e4d8) : barkM, 0, 1.7, 0, g);
    for (let i = 0; i < 5; i++) { const a = i * 1.3, r = mesh(Cyl(.1, .2, 1.6, 6), barkM, Math.cos(a) * .7, 0.12, Math.sin(a) * .7, g); r.rotation.z = Math.cos(a) * 1.45; r.rotation.x = -Math.sin(a) * 1.45; r.scale.set(.7, .8, .7); }
    const crown = new THREE.Group(); g.add(crown); const leaves = [];
    if (kind === "pine") { for (let i = 0; i < 5; i++) { const c = mesh(Cone(2.3 - i * .38, 1.7, 11), std(0x1f6b45), 0, 2.6 + i * .9, 0, crown); c.material.flatShading = true; leaves.push(c); } }
    else { for (let i = 0; i < 4; i++) { const br = mesh(Cyl(.07, .15, 2.4, 6), barkM, Math.cos(i * 1.7) * .75, 3.9, Math.sin(i * 1.7) * .75, g); br.rotation.z = -Math.cos(i * 1.7) * .75; br.rotation.x = Math.sin(i * 1.7) * .75; }
      for (let i = 0; i < 260; i++) { const a = rnd(0, 6.28), b = Math.acos(rnd(-1, 1)), r = 2.1 * Math.cbrt(rnd(.25, 1)); const l = new THREE.Mesh(leafGeo[kind], null); l.position.set(Math.sin(b) * Math.cos(a) * r, 4.9 + Math.cos(b) * r * .8, Math.sin(b) * Math.sin(a) * r); l.rotation.set(rnd(-1, 1), rnd(0, 3), rnd(-1, 1)); l.scale.setScalar(.36); l.castShadow = true; crown.add(l); leaves.push(l); }
      const m = std(KINDS[kind].leaf, { side: THREE.DoubleSide }); leaves.forEach(l => l.material = m); g.userData.mat = m; }
    g.userData.leaves = leaves; g.userData.crown = crown; g.userData.kind = kind; return g; }

  let world = new THREE.Group(); scene.add(world);
  const hero = new THREE.Group(); scene.add(hero);
  { const skin = std(0xf0c39a), top = std(0xff8a2a), legs = std(0x2b4a8f);
    ell(hero, top, .42, .55, .32, 0, 1.15, 0); ell(hero, skin, .34, .34, .34, 0, 1.95, 0); ell(hero, std(0x5a371c), .36, .24, .36, 0, 2.15, -.04);
    [-1, 1].forEach(s => { ell(hero, std(0x10120f), .045, .06, .03, s * .12, 1.98, .31); mesh(Cyl(.12, .11, .65, 8), legs, s * .18, .38, 0, hero).name = "leg"; });
    mesh(Cyl(.3, .24, .4, 10), std(0xb98a4a), .55, .95, .1, hero); }
  const S = { x: 0, z: 4, yaw: Math.PI, keys: {}, target: null, mode: "park", t: 0, season: 0, goal: 0, drops: [] };
  const ITEMS = [], falling = [], sparks = [], R = 13;
  const burst = (x, y, z, col, n = 14) => { if (reduced()) n = 4; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(Ball, new THREE.MeshBasicMaterial({ color: C(col), transparent: true })); m.scale.setScalar(.09); m.position.set(x, y, z); scene.add(m); sparks.push({ m, v: V(rnd(-3, 3), rnd(1, 4.5), rnd(-3, 3)), life: rnd(.6, 1.1) }); } };
  const reset = () => { scene.remove(world); world = new THREE.Group(); scene.add(world); ITEMS.splice(0); falling.splice(0).forEach(f => scene.remove(f.m)); hero.visible = false; };
  let trees = [], snow = null, bean = null;

  function park() { reset(); S.mode = "park"; hero.visible = true; S.x = 0; S.z = 5; sky("#4a8fe0", "#e6f6ff"); scene.fog.color = C(0xd8efff);
    const g = mesh(new THREE.PlaneGeometry(200, 200), grassM, 0, 0, 0, world); g.rotation.x = -Math.PI / 2; g.castShadow = false;
    const spots = { oak: [-9, -6], maple: [9, -6], birch: [-9, 5], pine: [9, 5] };
    Object.entries(spots).forEach(([k, [x, z]]) => { tree(k, x, z, world); for (let i = 0; i < 2; i++) { const it = leafMesh(k, k === "pine" ? 0x2f8a55 : KINDS[k].leaf, .7); const holder = new THREE.Group(); holder.add(it); it.rotation.x = -.7; const ix = x * .62 + rnd(-1.6, 1.6), iz = z * .62 + rnd(-1.4, 1.4); holder.position.set(ix, .7, iz); world.add(holder); const ring = mesh(new THREE.TorusGeometry(.7, .06, 8, 28), new THREE.MeshBasicMaterial({ color: C(0xfff27a) }), 0, -.62, 0, holder); ring.rotation.x = Math.PI / 2; ITEMS.push({ kind: k, g: holder, x: ix, z: iz, ph: rnd(0, 6) }); } });
    for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), d = rnd(17, 40); tree(["oak", "pine", "pine", "maple"][i % 4], Math.cos(a) * d, Math.sin(a) * d, world, rnd(.8, 1.2)); } }

  function weather() { reset(); S.mode = "weather"; S.season = 0; S.goal = 0; sky("#4a8fe0", "#e6f6ff");
    const g = mesh(new THREE.PlaneGeometry(200, 200), grassM.clone(), 0, 0, 0, world); g.rotation.x = -Math.PI / 2; g.castShadow = false; world.userData.ground = g;
    trees = [tree("maple", -4.2, 0, world, 1.1), tree("pine", 4.2, 0, world, 1.1)];
    for (let i = 0; i < 18; i++) tree(i % 2 ? "pine" : "oak", rnd(-30, 30), rnd(-30, -14), world, rnd(.7, 1));
    const n = 700, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([rnd(-16, 16), rnd(0, 14), rnd(-10, 10)], i * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); snow = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: .16, transparent: true, opacity: 0 })); world.add(snow); }

  function beanBed() { reset(); S.mode = "bean"; sky("#4a8fe0", "#e6f6ff");
    const g = mesh(new THREE.PlaneGeometry(200, 120), grassM, 0, 0, -60, world); g.rotation.x = -Math.PI / 2; g.castShadow = false;
    const soil = new THREE.MeshStandardMaterial({ map: noise("#4a2f1c", ["#5d3b24", "#37220f", "#7a5433"], 3), roughness: 1 });
    mesh(new THREE.BoxGeometry(14, 5, 1), soil, 0, -2.5, -1, world);
    mesh(new THREE.BoxGeometry(14, .18, 1.2), std(0x66b545), 0, .02, -1, world);
    const P = new THREE.Group(); P.position.set(0, -1.4, -.2); world.add(P);
    const seed = ell(P, std(0x9b3b32, { roughness: .35 }), .55, .38, .34, 0, 0, 0); ell(P, std(0xf4e9d8), .2, .06, .05, 0, .1, .34);
    const grow = (parts) => { const o = new THREE.Group(); parts(o); o.scale.setScalar(0.001); P.add(o); return o; };
    const root = grow(o => { const m = std(0xf3ead2); mesh(Cyl(.11, .03, 2, 8), m, 0, -1, 0, o); [-1, 1, -1, 1].forEach((s, i) => { const r = mesh(Cyl(.05, .015, 1.1, 6), m, s * .45, -.6 - i * .35, 0, o); r.rotation.z = s * 1.05; }); });
    const shoot = grow(o => { mesh(Cyl(.11, .15, 2.4, 8), std(0x8fcf4a), 0, 1.2, 0, o); [-1, 1].forEach(s => { const l = leafMesh("birch", 0x9ed64e, .45); l.position.set(s * .45, 2.45, 0); l.rotation.z = -s * 1.2; o.add(l); }); });
    const leafy = grow(o => { o.position.y = 2.2; mesh(Cyl(.09, .11, 2, 8), std(0x5fae2e), 0, 1, 0, o); for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, l = leafMesh("birch", 0x4ca63a, .68); l.position.set(s * (.7 + (i % 3) * .2), .25 + i * .3, rnd(-.2, .35)); l.rotation.set(rnd(-.4, .1), 0, -s * 1.15); o.add(l); } });
    const flowers = grow(o => { o.position.y = 2.2; for (let i = 0; i < 6; i++) { const f = new THREE.Group(); f.position.set((i % 2 ? 1 : -1) * rnd(.35, 1), rnd(.6, 2.4), .55); o.add(f); for (let k = 0; k < 5; k++) ell(f, std(0xff5fa8, { emissive: C(0x40081f) }), .17, .09, .05, Math.cos(k * 1.256) * .15, Math.sin(k * 1.256) * .15, 0).rotation.z = k * 1.256; ell(f, std(0xffd23a), .08, .08, .08, 0, 0, .05); } });
    const pods = grow(o => { o.position.y = 2.2; for (let i = 0; i < 5; i++) { const p = new THREE.Group(); p.position.set((i % 2 ? 1 : -1) * (.4 + (i % 3) * .25), .5 + i * .38, .7); o.add(p); ell(p, std(0x7ac13c, { roughness: .4 }), .13, .7, .1, 0, -.4, 0); for (let k = 0; k < 3; k++) ell(p, std(0x8fd14a), .12, .12, .12, 0, -.15 - k * .25, .03); } });
    const can = new THREE.Group(); can.position.set(-3.4, 2.4, -.2); world.add(can); mesh(Cyl(.6, .6, 1, 14), std(0x3c8ae0, { metalness: .4, roughness: .3 }), 0, 0, 0, can); const sp = mesh(Cyl(.12, .2, 1.3, 8), std(0x3c8ae0), .95, .15, 0, can); sp.rotation.z = -1.05;
    const orb = mesh(Ball, new THREE.MeshBasicMaterial({ color: C(0xffe14a), transparent: true, opacity: .55 }), 4.6, 4.6, -3, world); orb.castShadow = false;
    bean = { P, seed, parts: [root, shoot, leafy, flowers, pods], stage: 0, can, orb, tip: 0, shine: 0, drought: 0 }; }

  const api = {
    set(mode) { mode === "park" ? park() : mode === "weather" ? weather() : beanBed(); },
    season(n) { S.goal = n; }, // 0 summer, 1 autumn, 2 winter
    water() { if (!bean) return; bean.tip = 1; if (reduced()) return; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(Ball, new THREE.MeshBasicMaterial({ color: C(0x5ac8ff) })); m.scale.setScalar(.09); m.position.set(-2 + rnd(-.2, .2), 2.4 + rnd(0, .6), -.2); scene.add(m); falling.push({ m, v: V(rnd(.8, 2.4), rnd(-1, .5), 0), g: 9, floor: 0 }); } },
    shine() { if (!bean) return; bean.shine = 1; burst(3.6, 4, -2, 0xffe14a, 16); },
    cold() { burst(0, -.6, .5, 0xbfe9ff, 16); },
    grow(n) { if (bean) { bean.stage = n; burst(0, -1.4 + Math.min(n, 3) * 1.4, .5, 0xfff6a0, 16); } },
    hold(k, on) { S.keys[k] = on; }, cheer() { burst(S.mode === "park" ? S.x : 0, 2.5, S.mode === "park" ? S.z : 1, 0xffe14a, 34); },
    leafIcon(kind) { return KINDS[kind]; },
    peek: () => ({ S, items: ITEMS, trees, bean }), canvas: cvs,
  };
  const map = { ArrowUp: "f", w: "f", W: "f", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; const k = map[e.key]; if (k && S.mode === "park") { e.preventDefault(); S.keys[k] = true; } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  let drag = false; const ray = new THREE.Raycaster();
  const aim = e => { const r = cvs.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera); const p = V(0, 0, 0); if (ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), p)) S.target = { x: p.x, z: p.z }; };
  cvs.addEventListener("pointerdown", e => { drag = true; cvs.focus(); if (S.mode === "park") aim(e); }); cvs.addEventListener("pointermove", e => { if (drag && S.mode === "park") aim(e); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => cvs.addEventListener(t, () => { drag = false; S.target = null; }));
  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  const tint = new THREE.Color(), cam = V(0, 0, 5); let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const tt = (S.t += dt);
    const fit = Math.min(1.8, Math.max(1, 1.25 / camera.aspect));
    if (S.mode === "park") {
      let dx = (S.keys.r ? 1 : 0) - (S.keys.l ? 1 : 0), dz = (S.keys.b ? 1 : 0) - (S.keys.f ? 1 : 0);
      if (S.target) { const ex = S.target.x - S.x, ez = S.target.z - S.z, d = Math.hypot(ex, ez); if (d > .4) { dx = ex / d; dz = ez / d; } }
      const m = Math.hypot(dx, dz); if (m > 0) { S.x = Math.max(-R, Math.min(R, S.x + dx / m * 6.5 * dt)); S.z = Math.max(-R, Math.min(R, S.z + dz / m * 6.5 * dt)); S.yaw = Math.atan2(dx, dz); }
      hero.position.set(S.x, m > 0 ? Math.abs(Math.sin(tt * 10)) * .15 : 0, S.z); hero.rotation.y = S.yaw;
      for (let i = ITEMS.length - 1; i >= 0; i--) { const it = ITEMS[i]; it.g.position.y = .75 + Math.sin(tt * 2.2 + it.ph) * .14; it.g.rotation.y += dt * .9; if (Math.hypot(it.x - S.x, it.z - S.z) < 1.15) { ITEMS.splice(i, 1); world.remove(it.g); burst(it.x, 1, it.z, 0xfff27a); opts.onPick?.(it.kind); } }
      cam.x += (S.x * .75 - cam.x) * Math.min(1, dt * 3); cam.z += (S.z * .75 - cam.z) * Math.min(1, dt * 3);
      camera.position.set(cam.x, 11 * fit, cam.z + 13.5 * fit); camera.lookAt(cam.x, .8, cam.z - .5);
    } else if (S.mode === "weather") {
      S.season += Math.max(-dt * .45, Math.min(dt * .45, S.goal - S.season)); const k = S.season, maple = trees[0], pine = trees[1];
      tint.copy(C(KINDS.maple.leaf)).lerp(C(KINDS.maple.autumn), Math.min(1, k)); maple.userData.mat.color.copy(tint);
      const drop = Math.max(0, Math.min(1, (k - .8) / 1.1));
      const lv = maple.userData.leaves, gone = Math.floor(drop * lv.length);
      lv.forEach((l, i) => { const off = i < gone; if (off && l.visible && !reduced() && i % 3 === 0 && falling.length < 90) { const m = l.clone(); l.getWorldPosition(m.position); m.scale.setScalar(.4); scene.add(m); falling.push({ m, v: V(rnd(.3, 1.6), 0, rnd(-.4, .4)), g: 1.2, floor: .06, rest: true }); } l.visible = !off; });
      if (k < .5 && falling.length) falling.splice(0).forEach(f => scene.remove(f.m));
      const w = Math.max(0, Math.min(1, k - 1)); snow.material.opacity = w; const p = snow.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * 1.8; if (y < 0) y = 14; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(tt + i) * dt * .3); } p.needsUpdate = true;
      world.userData.ground.material.color.setRGB(1 + w * 1.6, 1 + w * .7, 1 + w * 3);
      if (!reduced()) { maple.userData.crown.rotation.z = Math.sin(tt * 1.6) * .015; pine.userData.crown.rotation.z = Math.sin(tt * 1.3) * .012; }
      camera.position.set(Math.sin(tt * .15) * (reduced() ? 0 : 1.2), 6 * fit, 19 * fit); camera.lookAt(camera.aspect > 1.2 ? 4 : 0, 3.4, 0);
    } else if (bean) {
      bean.parts.forEach((o, i) => { const want = bean.stage > i ? 1 : .001, v = o.scale.x + (want - o.scale.x) * Math.min(1, dt * 2.2); o.scale.setScalar(v); o.visible = v > .02; });
      bean.seed.scale.setScalar(1); bean.seed.scale.set(.55, .38, .34); bean.seed.visible = bean.stage < 3;
      bean.tip = Math.max(0, bean.tip - dt * .9); bean.can.rotation.z = -Math.sin(Math.min(1, bean.tip) * Math.PI) * .7;
      bean.shine = Math.max(0, bean.shine - dt * .5); bean.orb.scale.setScalar(.9 + Math.sin(tt * 2) * .04 + bean.shine * .7);
      const up = Math.min(1, bean.stage / 3); camera.position.set(0, 1 + up * 2.2, (12.5 + up * 2) * fit); camera.lookAt(camera.aspect > 1.2 ? 2.2 : 0, -.4 + up * 2.2 - (camera.aspect < 1 ? 4.5 : 0), 0);
    }
    for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i]; if (f.m.position.y > f.floor) { f.v.y -= f.g * dt; if (f.rest) f.v.y = Math.max(f.v.y, -1.6); f.m.position.addScaledVector(f.v, dt); if (f.rest) { f.m.rotation.x += dt * 2; f.m.rotation.z += dt; } } else if (f.rest) { f.m.rotation.x = -Math.PI / 2; } else { scene.remove(f.m); falling.splice(i, 1); } }
    for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.life -= dt; p.v.y -= 8 * dt; p.m.position.addScaledVector(p.v, dt); p.m.material.opacity = Math.max(0, p.life); if (p.life <= 0) { scene.remove(p.m); sparks.splice(i, 1); } }
    renderer.render(scene, camera);
  }
  park(); requestAnimationFrame(frame);
  return api;
}
