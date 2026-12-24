/* Shape Shifter - one 3D creature that changes body, inside three habitats. The scene moves and draws; shifter-ui.js owns the lesson. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D habitat");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .7, ...o });
  const scene = new THREE.Scene(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Ball = r => new THREE.SphereGeometry(r, 18, 14), Cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), Cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
  const ell = (p, m, sx, sy, sz, x, y, z) => { const o = mesh(Ball(1), m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  const R = 11;
  const camera = new THREE.PerspectiveCamera(46, 1, .3, 500);
  const skyC = document.createElement("canvas"); skyC.width = 8; skyC.height = 256; const sx = skyC.getContext("2d");
  const skyT = new THREE.CanvasTexture(skyC); skyT.encoding = THREE.sRGBEncoding;
  const sky = (top, bot) => { const g = sx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, top); g.addColorStop(.75, bot); sx.fillStyle = g; sx.fillRect(0, 0, 8, 256); skyT.needsUpdate = true; };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
  scene.fog = new THREE.Fog(C(0xbfe6ff), 45, 130);
  scene.add(new THREE.HemisphereLight(C(0xe8f6ff), C(0x45602f), .75));
  const sun = new THREE.DirectionalLight(C(0xfff0cf), 1.4); sun.position.set(14, 26, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 80 }); sun.shadow.bias = -.0004; scene.add(sun);
  const noise = (base, dots) => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = dots[i % dots.length]; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 3); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); return t; };

  // ---------- habitats ----------
  let world = new THREE.Group(); scene.add(world); let water = null;
  const ground = (tex, y = 0) => { const m = mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }), 0, y, 0, world); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
  const tuft = (x, z, col, h = 1.4) => { for (let i = 0; i < 7; i++) { const b = mesh(Cone(.09, h * rnd(.6, 1.1), 4), std(col), x + rnd(-.5, .5), h * .4, z + rnd(-.5, .5), world); b.rotation.z = rnd(-.25, .25); } };
  const flower = (x, z, col, h = 1.3) => { const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); mesh(Cyl(.07, .09, h, 6), std(0x3c8a35), 0, h / 2, 0, g); for (let i = 0; i < 6; i++) ell(g, std(col), .32, .08, .18, Math.cos(i) * .3, h, Math.sin(i) * .3).rotation.y = -i; ell(g, std(0xffd23a), .2, .14, .2, 0, h + .05, 0); return g; };
  function habitat(name) {
    scene.remove(world); world = new THREE.Group(); scene.add(world); water = null;
    if (name === "pond") { sky("#2f7fd6", "#cfeeff"); scene.fog.color = C(0xbfe6ff);
      ground(noise("#6b5a32", ["#7a6a3c", "#584a28", "#4f6b34"]), -1.4);
      const bank = mesh(new THREE.RingGeometry(R + 1, 60, 48), new THREE.MeshStandardMaterial({ map: noise("#3f8a2c", ["#58ab3a", "#397f27"]), roughness: 1 }), 0, .25, 0, world); bank.rotation.x = -Math.PI / 2;
      water = mesh(new THREE.CircleGeometry(R + 1.2, 48), new THREE.MeshPhysicalMaterial({ color: C(0x2f9fc4), roughness: .08, metalness: .1, transparent: true, opacity: .68, depthWrite: false }), 0, .12, 0, world); water.rotation.x = -Math.PI / 2; water.castShadow = false;
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; tuft(Math.cos(a) * (R + 1.8), Math.sin(a) * (R + 1.8), 0x4f9c34, 2.4); }
      for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), d = rnd(3, R - 1); mesh(Cyl(.06, .08, 1.3, 5), std(0x2f7a3a), Math.cos(a) * d, -.7, Math.sin(a) * d, world); const p = mesh(new THREE.CircleGeometry(rnd(.7, 1.2), 18, .3, 5.8), std(0x3fae46, { side: THREE.DoubleSide }), Math.cos(a) * d, .16, Math.sin(a) * d, world); p.rotation.x = -Math.PI / 2; } }
    else { sky(name === "garden" ? "#4a8fe0" : "#e98f4a", name === "garden" ? "#eaf7ff" : "#ffe9b0"); scene.fog.color = C(name === "garden" ? 0xd8efff : 0xffe2b0);
      ground(noise(name === "garden" ? "#3f8a2c" : "#8a9a2c", name === "garden" ? ["#58ab3a", "#397f27", "#4a9a32"] : ["#a9b83a", "#77852a", "#c2b145"]));
      for (let i = 0; i < 70; i++) { const a = rnd(0, 6.28), d = rnd(R, R + 14); tuft(Math.cos(a) * d, Math.sin(a) * d, name === "garden" ? 0x3c8a35 : 0xb4a93a, 2.2); }
      for (let i = 0; i < 18; i++) { const a = rnd(0, 6.28), d = rnd(R - 1, R + 8); flower(Math.cos(a) * d, Math.sin(a) * d, [0xff6fa0, 0xffffff, 0xb58cff, 0xff8a2a][i % 4], rnd(1, 2)); } }
  }

  // ---------- the creature ----------
  const hero = new THREE.Group(); scene.add(hero); let body = new THREE.Group(), parts = {}; hero.add(body);
  const black = std(0x10120f, { roughness: .2 }), white = std(0xffffff);
  const eyes = (p, x, y, z, r) => [-1, 1].forEach(s => { ell(p, white, r, r, r, s * x, y, z); ell(p, black, r * .55, r * .55, r * .4, s * x, y, z + r * .75); });
  const legs = (p, m, list) => list.map(([x, y, z, len, tilt]) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const s = mesh(Cyl(.07, .05, len, 6), m, Math.sign(x) * len * .35, -len * .2, 0, g); s.rotation.z = Math.sign(x) * tilt; return g; });
  const wing = (p, col, s, w, d, z) => { const g = new THREE.Group(); g.position.set(s * .1, .25, z); p.add(g); ell(g, black, w, .025, d, s * w, 0, 0); ell(g, std(col, { side: THREE.DoubleSide, emissive: C(0x3a1600) }), w * .82, .04, d * .76, s * w * .94, 0, 0); [-.6, -.2, .2, .6].forEach(k => ell(g, white, .05, .05, .05, s * w * (1 + Math.cos(k) * .9), 0, Math.sin(k) * d * .9)); ell(g, black, w * .7, .045, .03, s * w * .8, 0, 0); return g; };
  const MODEL = {
    frogegg: b => { for (let i = 0; i < 14; i++) { const x = rnd(-.7, .7), z = rnd(-.7, .7), y = rnd(-.25, .25); ell(b, std(0xdff4ff, { transparent: true, opacity: .45, roughness: .1 }), .32, .32, .32, x, y, z); ell(b, black, .11, .11, .11, x, y, z); } },
    tadpole: b => { const m = std(0x3b3424, { roughness: .35 }); ell(b, m, .42, .36, .55, 0, 0, .15); eyes(b, .22, .14, .55, .1); parts.tail = new THREE.Group(); parts.tail.position.z = -.3; b.add(parts.tail); ell(parts.tail, std(0x5b5036, { transparent: true, opacity: .9 }), .06, .3, .75, 0, 0, -.6); },
    froglet: b => { const m = std(0x5d8a35, { roughness: .4 }); ell(b, m, .45, .34, .6, 0, 0, .1); eyes(b, .25, .26, .45, .14); parts.tail = new THREE.Group(); parts.tail.position.z = -.4; b.add(parts.tail); ell(parts.tail, m, .05, .18, .5, 0, 0, -.4); parts.legs = legs(b, m, [[-.35, 0, .3, .5, .9], [.35, 0, .3, .5, .9], [-.4, 0, -.3, .7, 1.1], [.4, 0, -.3, .7, 1.1]]); },
    frog: b => { const m = std(0x44a83a, { roughness: .35 }); ell(b, m, .7, .48, .85, 0, .1, 0); ell(b, std(0xe9efb0), .5, .26, .6, 0, -.08, .2); eyes(b, .34, .55, .5, .2); ell(b, std(0x1f5a22), .42, .03, .05, 0, .12, .83); parts.legs = legs(b, m, [[-.55, 0, .45, .7, .6], [.55, 0, .45, .7, .6], [-.65, .1, -.45, 1.3, 1.2], [.65, .1, -.45, 1.3, 1.2]]);
      parts.tongue = mesh(Cyl(.08, .08, 1, 8), std(0xff5f7e), 0, .15, .85, b); parts.tongue.rotation.x = Math.PI / 2; parts.tongue.visible = false; },
    bfegg: b => { const leaf = mesh(new THREE.CircleGeometry(1.4, 20), std(0x3fa546, { side: THREE.DoubleSide }), 0, -.15, 0, b); leaf.rotation.x = -Math.PI / 2; leaf.scale.y = .7; for (let i = 0; i < 5; i++) ell(b, std(0xfff1c2, { roughness: .25 }), .16, .22, .16, rnd(-.5, .5), .05, rnd(-.4, .4)); },
    caterpillar: b => { parts.segs = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.z = .9 - i * .36; b.add(g); parts.segs.push(g); ell(g, std([0xf2d13a, 0x17180f, 0xf4f4e8][i % 3]), .3, .3, .24, 0, 0, 0); [-1, 1].forEach(s => ell(g, black, .06, .1, .06, s * .2, -.27, 0)); } eyes(parts.segs[0], .14, .1, .18, .07); [-1, 1].forEach(s => { mesh(Cyl(.02, .02, .45, 5), black, s * .14, .4, .1, parts.segs[0]).rotation.z = -s * .4; }); },
    chrysalis: b => { const twig = mesh(Cyl(.1, .12, 3, 8), std(0x6b4a26), 0, 1.5, 0, b); twig.rotation.z = Math.PI / 2; parts.pod = new THREE.Group(); parts.pod.position.y = 1.4; b.add(parts.pod); ell(parts.pod, std(0x5fd08a, { roughness: .2, metalness: .25 }), .42, .75, .42, 0, -.75, 0); for (let i = 0; i < 7; i++) ell(parts.pod, std(0xffd23a, { metalness: .6, roughness: .2 }), .05, .05, .05, Math.cos(i) * .38, -.45, Math.sin(i) * .38); },
    butterfly: b => { ell(b, black, .14, .14, .7, 0, .2, 0); ell(b, black, .18, .18, .18, 0, .25, .7); eyes(b, .1, .3, .82, .07); parts.wings = [-1, 1].flatMap(s => [wing(b, 0xf6811f, s, .8, .52, .2), wing(b, 0xf59f2b, s, .6, .4, -.45)]); [-1, 1].forEach(s => { mesh(Cyl(.02, .02, .6, 5), black, s * .15, .55, .85, b).rotation.z = -s * .4; }); },
    hopegg: b => { ell(b, std(0x8a6a3a, { roughness: 1 }), 1.1, .3, .9, 0, -.2, 0); for (let i = 0; i < 9; i++) ell(b, std(0xf0d9a0), .11, .28, .11, rnd(-.6, .6), .15, rnd(-.4, .4)).rotation.z = rnd(-.5, .5); },
    nymph: b => hopper(b, 0x9fd14a, false), grasshopper: b => hopper(b, 0x5fae2e, true),
  };
  function hopper(b, col, wings) { const m = std(col, { roughness: .45 }); ell(b, m, .26, .26, .8, 0, .2, -.15); ell(b, m, .28, .3, .3, 0, .35, .65); eyes(b, .2, .45, .82, .09); [-1, 1].forEach(s => { mesh(Cyl(.02, .02, .8, 5), black, s * .14, .85, .9, b).rotation.x = .7; });
    parts.legs = legs(b, m, [[-.2, .2, .45, .55, .7], [.2, .2, .45, .55, .7], [-.22, .2, .05, .6, .7], [.22, .2, .05, .6, .7], [-.28, .45, -.45, 1.2, 1], [.28, .45, -.45, 1.2, 1]]);
    if (wings) parts.wings = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .1, .48, .2); b.add(g); ell(g, std(0xb9a447, { transparent: true, opacity: .85 }), .2, .03, .85, s * .12, 0, -.7); return g; }); }

  // ---------- items ----------
  const ITEM = {
    algae: g => { for (let i = 0; i < 6; i++) ell(g, std(0x8be04a, { emissive: C(0x2f7a1a) }), .17, .17, .17, rnd(-.3, .3), rnd(-.2, .2), rnd(-.3, .3)); },
    bug: g => { ell(g, std(0x6a2fb0, { metalness: .4, roughness: .25 }), .26, .18, .36, 0, 0, 0); [-1, 1].forEach(s => mesh(Cyl(.02, .02, .6, 4), black, s * .25, -.05, 0, g).rotation.z = s * 1.3); },
    fly: g => { ell(g, std(0x23252e), .17, .15, .24, 0, 0, 0); [-1, 1].forEach(s => ell(g, std(0xdff1ff, { transparent: true, opacity: .7 }), .24, .02, .12, s * .24, .1, 0)); },
    leaf: g => { const l = mesh(new THREE.CircleGeometry(.6, 14), std(0x7ed957, { side: THREE.DoubleSide, emissive: C(0x1c4a12) }), 0, 0, 0, g); l.rotation.x = -Math.PI / 2 + .3; l.scale.x = .65; },
    nectar: g => { for (let i = 0; i < 6; i++) ell(g, std(0xff5fa8, { emissive: C(0x5a1030) }), .42, .08, .22, Math.cos(i * 1.047) * .42, 0, Math.sin(i * 1.047) * .42).rotation.y = -i * 1.047; ell(g, std(0xffd23a, { emissive: C(0x6a5000) }), .28, .18, .28, 0, .08, 0); mesh(Cyl(.07, .09, 2, 6), std(0x3c8a35), 0, -1.05, 0, g); },
    grass: g => { for (let i = 0; i < 6; i++) mesh(Cone(.12, rnd(.8, 1.2), 4), std(0x7fe04a, { emissive: C(0x1c4a12) }), rnd(-.35, .35), .3, rnd(-.35, .35), g).rotation.z = rnd(-.3, .3); },
  };
  const items = [], husks = [], sparks = [];
  const burst = (x, y, z, col, n = 14) => { if (reduced()) n = 4; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(Ball(.09), new THREE.MeshBasicMaterial({ color: C(col), transparent: true })); m.position.set(x, y, z); scene.add(m); sparks.push({ m, v: V(rnd(-3, 3), rnd(1, 4.5), rnd(-3, 3)), life: rnd(.6, 1.1) }); } };
  const S = { x: 0, z: 0, yaw: 0, keys: {}, target: null, mode: "idle", form: "", size: 1, t: 0, hop: 0, tongue: 0, hold: false, held: 0, holdSecs: 8 };
  const FLOAT = { pond: -.45, garden: .5, meadow: .35 };
  let hab = "", step = null;
  function form(name, size = 1) { hero.remove(body); body = new THREE.Group(); parts = {}; hero.add(body); MODEL[name](body); S.form = name; S.size = size; }
  function spawn(type) { let x, z, t = 0; do { const a = rnd(0, 6.28), d = rnd(3, R - 1.5); x = Math.cos(a) * d; z = Math.sin(a) * d; } while ((Math.hypot(x - S.x, z - S.z) < 4 || items.some(o => Math.hypot(o.x - x, o.z - z) < 2.5)) && ++t < 40);
    const g = new THREE.Group(); ITEM[type](g); scene.add(g); items.push({ type, g, x, z, ph: rnd(0, 6), y: hab === "pond" ? (type === "fly" ? 1 : -.4) : type === "nectar" ? 2.1 : .5 }); }
  const clear = () => { items.splice(0).forEach(o => scene.remove(o.g)); };

  const api = {
    setStage(o) { // {habitat, form, size, step}
      clear(); if (o.habitat !== hab) { hab = o.habitat; habitat(hab); husks.splice(0).forEach(h => scene.remove(h)); S.x = 0; S.z = 0; }
      form(o.form, o.size || 1); step = o.step; S.held = 0; S.hold = false; S.mode = step ? step.type : "idle";
      if (step && step.item) for (let i = 0; i < 6; i++) spawn(step.item);
    },
    shed(size) { const h = body.clone(true); h.traverse(m => { if (m.material) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = .28; } }); h.position.set(S.x, FLOAT[hab], S.z); h.rotation.y = S.yaw; h.scale.setScalar(S.size); scene.add(h); husks.push(h); S.size = size; burst(S.x, 1.2, S.z, 0xfff6a0, 26); },
    action(down) { if (!step) return; if (step.type === "hold") { S.hold = down; return; } if (!down) return;
      if (step.type === "press") { S.hop = .35; burst(S.x, FLOAT[hab] + .4, S.z, 0xfff6a0, 7); opts.onStep?.({ type: "press" }); }
      if (step.type === "collect" && step.tongue && S.tongue <= 0) { S.tongue = .28; const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
        let best = -1, bd = 4.6; items.forEach((it, i) => { const dx = it.x - S.x, dz = it.z - S.z, d = Math.hypot(dx, dz); if (d < bd && (d < 1.6 || (dx * fx + dz * fz) / d > .6)) { best = i; bd = d; } });
        if (best >= 0) { const it = items[best]; S.yaw = Math.atan2(it.x - S.x, it.z - S.z); S.tongueLen = bd; eat(best); } else S.tongueLen = 3; } },
    hold(k, on) { S.keys[k] = on; }, cheer() { burst(S.x, 1.8, S.z, 0xffe14a, 34); },
    peek: () => ({ S, items }), canvas: cvs,
  };
  function eat(i) { const it = items.splice(i, 1)[0]; scene.remove(it.g); burst(it.g.position.x, it.g.position.y, it.g.position.z, 0x9dff6a, 12); opts.onStep?.({ type: "eat" }); const t = it.type, s = step; setTimeout(() => { if (step === s && items.length < 6) spawn(t); }, 800); }

  const map = { ArrowUp: "f", w: "f", W: "f", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };
  const typing = e => e.target.closest?.("input,textarea,select,button,a");
  addEventListener("keydown", e => { if (typing(e) && e.target !== cvs) { if (!map[e.key] || e.target.closest("input,textarea,select")) return; } const k = map[e.key]; if (k && step) { e.preventDefault(); S.keys[k] = true; } if (e.code === "Space" && step && !typing(e)) { e.preventDefault(); if (!e.repeat) api.action(true); } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; if (e.code === "Space") api.action(false); });
  let drag = false; const ray = new THREE.Raycaster();
  const aim = e => { const r = cvs.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera); const p = V(0, 0, 0); if (ray.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), p)) S.target = { x: p.x, z: p.z }; };
  cvs.addEventListener("pointerdown", e => { drag = true; cvs.focus(); aim(e); }); cvs.addEventListener("pointermove", e => { if (drag) aim(e); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => cvs.addEventListener(t, () => { drag = false; S.target = null; }));

  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  const cam = V(0, 0, 0); let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const tt = (S.t += dt);
    let dx = (S.keys.r ? 1 : 0) - (S.keys.l ? 1 : 0), dz = (S.keys.b ? 1 : 0) - (S.keys.f ? 1 : 0);
    if (S.target) { const ex = S.target.x - S.x, ez = S.target.z - S.z, d = Math.hypot(ex, ez); if (d > .4) { dx = ex / d; dz = ez / d; } }
    const m = Math.hypot(dx, dz), still = !step || step.type === "press" || step.type === "hold"; let moving = false;
    if (m > 0 && !still) { const sp = (step.speed || 5) / m; S.x += dx * sp * dt; S.z += dz * sp * dt; const d = Math.hypot(S.x, S.z); if (d > R) { S.x *= R / d; S.z *= R / d; } S.yaw = Math.atan2(dx, dz); moving = true; }
    const f = S.form, flying = f === "butterfly", hopping = f === "frog" || f === "nymph" || f === "grasshopper";
    S.hop = Math.max(0, S.hop - dt);
    let y = (FLOAT[hab] ?? 0) + (hab === "pond" && f === "frog" ? .6 : 0) + Math.sin(tt * 2) * .05 + (S.hop ? Math.sin(S.hop * 9) * .4 : 0);
    if (flying) y = 2 + Math.sin(tt * 3) * .3; else if (hopping && moving) y += Math.abs(Math.sin(tt * 7)) * (f === "grasshopper" ? 1.1 : .6);
    if (f === "chrysalis") y = 0;
    hero.position.set(S.x, y, S.z); hero.rotation.y = f === "chrysalis" ? 0 : S.yaw; hero.scale.setScalar(S.size * (f === "butterfly" ? 1.15 : 1));
    if (parts.tail) parts.tail.rotation.y = Math.sin(tt * (moving ? 16 : 4)) * .55;
    if (parts.wings) parts.wings.forEach((w, i) => { const s = w.children[0].position.x > 0 ? 1 : -1; w.rotation.z = flying ? s * Math.sin(tt * 11) * .55 : 0; });
    if (parts.legs && moving) parts.legs.forEach((l, i) => l.rotation.x = Math.sin(tt * 12 + i * 2) * .5);
    if (parts.segs) parts.segs.forEach((s, i) => s.position.y = moving ? Math.max(0, Math.sin(tt * 9 - i)) * .18 : 0);
    S.tongue = Math.max(0, S.tongue - dt); if (parts.tongue) { parts.tongue.visible = S.tongue > 0; const L = Math.max(.1, Math.sin((S.tongue / .28) * Math.PI) * (S.tongueLen || 2)); parts.tongue.scale.y = L; parts.tongue.position.z = .8 + L / 2; }
    if (parts.pod) { parts.pod.rotation.z = Math.sin(tt * (S.hold ? 9 : 1.5)) * (S.hold ? .16 : .04); }
    if (step?.type === "hold" && S.hold) { S.held = Math.min(S.holdSecs, S.held + dt); const k = (S.held / S.holdSecs) * 5 % 1; sun.position.set(Math.cos(k * 3.14) * 22, Math.sin(k * 3.14) * 24 + 3, 8); sun.intensity = .2 + Math.sin(k * 3.14) * 1.4; opts.onStep?.({ type: "hold", done: S.held / S.holdSecs }); } else { sun.position.set(14, 26, 10); sun.intensity = 1.4; }
    for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; let px = it.x, pz = it.z; if (it.type === "fly") { px += Math.sin(tt * 1.3 + it.ph) * 1.2; pz += Math.cos(tt * 1.7 + it.ph) * 1.2; } it.g.position.set(px, it.y + Math.sin(tt * 2.5 + it.ph) * .12, pz); it.g.rotation.y += dt * .6;
      if (step?.type === "collect" && !step.tongue && Math.hypot(px - S.x, pz - S.z) < 1.3) eat(i); }
    for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.life -= dt; p.v.y -= 8 * dt; p.m.position.addScaledVector(p.v, dt); p.m.material.opacity = Math.max(0, p.life); if (p.life <= 0) { scene.remove(p.m); sparks.splice(i, 1); } }
    if (water) water.position.y = .12 + Math.sin(tt * 1.3) * .03;
    cam.x += (S.x * .7 - cam.x) * Math.min(1, dt * 3); cam.z += (S.z * .7 - cam.z) * Math.min(1, dt * 3);
    const fit = Math.min(1.7, Math.max(1, 1.25 / camera.aspect)); const close = step && (step.type === "press" || step.type === "hold") ? .55 : 1;
    camera.position.set(cam.x, 9.5 * fit * close + 1, cam.z + 11.5 * fit * close); camera.lookAt(cam.x, .4, cam.z);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return api;
}
