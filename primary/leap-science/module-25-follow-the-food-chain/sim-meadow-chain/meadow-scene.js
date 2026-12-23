/* Meadow Chain - the 3D picture of the world in meadow-sim.js. It only draws; it never owns the rules.
   Built in code (no downloads) except the real CC0 fox model. A glowing arrow flies from food to eater every time energy moves. */
import { loadThree, loadModel, cloneModel } from "../../../../engine/game/assets.js?v=29";
import { R } from "./meadow-sim.js?v=2";

export async function initScene(host, world, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D meadow");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .75, ...o });
  const scene = new THREE.Scene(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Ball = r => new THREE.SphereGeometry(r, 16, 12), Cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), Cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
  const ell = (p, m, sx, sy, sz, x, y, z) => { const o = mesh(Ball(1), m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";

  scene.fog = new THREE.Fog(C(0xcfe9d0), 70, 190);
  const camera = new THREE.PerspectiveCamera(52, 1, .3, 700);
  // sky: gradient dome + glowing sun
  const sc = document.createElement("canvas"); sc.width = 8; sc.height = 256; const sx = sc.getContext("2d");
  const gr = sx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#3b8fe6"); gr.addColorStop(.55, "#9dd2ff"); gr.addColorStop(.85, "#fff2cf"); gr.addColorStop(1, "#d8efc8");
  sx.fillStyle = gr; sx.fillRect(0, 0, 8, 256); const skyT = new THREE.CanvasTexture(sc); skyT.encoding = THREE.sRGBEncoding;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(420, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
  scene.add(new THREE.HemisphereLight(C(0xe4f2ff), C(0x5d7a3a), .7));
  const sun = new THREE.DirectionalLight(C(0xfff1d0), 1.55); sun.position.set(30, 46, 18); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, far: 160 }); sun.shadow.bias = -.0004; scene.add(sun, sun.target);
  const glowT = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.35, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: C(0xfff0b0), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); sunGlow.position.set(150, 190, 70); sunGlow.scale.set(120, 120, 1); scene.add(sunGlow);

  // ground: painted grass with flowers, soft hills round the rim
  const gcv = document.createElement("canvas"); gcv.width = gcv.height = 512; const gx = gcv.getContext("2d"); gx.fillStyle = "#3f8a2c"; gx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { gx.fillStyle = ["#4a9a32", "#397f27", "#58ab3a", "#438f2e"][i % 4]; gx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 5, 2 + Math.random() * 3); }
  for (let i = 0; i < 260; i++) { gx.fillStyle = ["#ffffff", "#ffd23f", "#ff8fb1", "#b79cff"][i % 4]; gx.beginPath(); gx.arc(Math.random() * 512, Math.random() * 512, 2.2, 0, 6.3); gx.fill(); }
  const gt = new THREE.CanvasTexture(gcv); gt.encoding = THREE.sRGBEncoding; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(16, 16); gt.anisotropy = 4;
  const hill = (x, z) => { const d = Math.hypot(x, z); const t = Math.max(0, (d - (R - 2)) / 30); return t * t * 16 + Math.sin(x * .13) * Math.cos(z * .11) * Math.min(1, t * 3) * 2.2; };
  const tg = new THREE.PlaneGeometry(260, 260, 90, 90); tg.rotateX(-Math.PI / 2); const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) tp.setY(i, hill(tp.getX(i), tp.getZ(i)) - .02); tg.computeVertexNormals();
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: gt, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
  const ring = new THREE.Mesh(new THREE.RingGeometry(R - .35, R, 72), new THREE.MeshBasicMaterial({ color: C(0xffffff), transparent: true, opacity: .22, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .06; scene.add(ring);

  // trees, rocks and bushes beyond the edge; a little pond for scenery
  const tree = (x, z, k = 1) => { const g = new THREE.Group(); g.position.set(x, hill(x, z), z); g.scale.setScalar(k); scene.add(g); mesh(Cyl(.45, .7, 5, 8), std(0x7a5230), 0, 2.5, 0, g);
    [[0, 6.2, 0, 3.2], [1.6, 5.2, .5, 2.4], [-1.5, 5.4, -.6, 2.5]].forEach(([a, b, c, r], i) => mesh(Ball(r), std([0x2f8f3a, 0x3da04a, 0x278233][i]), a, b, c, g)); return g; };
  const sway = []; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.28 + rnd(-.1, .1), d = R + 4 + rnd(0, 20); sway.push(tree(Math.cos(a) * d, Math.sin(a) * d, rnd(.8, 1.6))); }
  for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28), d = R - 2 + rnd(0, 6); const r = mesh(Ball(rnd(.5, 1.2)), std(0x8b8d93, { roughness: .95 }), Math.cos(a) * d, .2, Math.sin(a) * d); r.scale.y = .6; }
  const pond = mesh(new THREE.CircleGeometry(4.2, 28), new THREE.MeshStandardMaterial({ color: C(0x3d9be0), roughness: .1, metalness: .1, transparent: true, opacity: .8 }), -19, .05, 17); pond.rotation.x = -Math.PI / 2; pond.castShadow = false;
  const clouds = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(Ball(5 + Math.random() * 3), std(0xffffff, { roughness: 1, fog: false })); m.position.set(k * 6, Math.random() * 2, Math.random() * 3); g.add(m); } g.position.set(rnd(-120, 120), 70 + rnd(0, 18), rnd(-120, 120)); scene.add(g); clouds.push(g); }
  const butter = Array.from({ length: 7 }, (_, i) => { const g = new THREE.Group(); const m = std([0xffd23f, 0xff8fb1, 0xffffff][i % 3], { side: THREE.DoubleSide }); const ws = [-1, 1].map(s => { const w = new THREE.Group(); g.add(w); const o = mesh(new THREE.PlaneGeometry(.45, .35), m, s * .22, 0, 0, w); o.rotation.x = -Math.PI / 2; o.castShadow = false; return w; }); g.userData = { ws, a: rnd(0, 6.28), r: rnd(6, 24), s: rnd(.25, .5), h: rnd(1.2, 2.6) }; scene.add(g); return g; });

  // ---------- grass patches ----------
  const grassMeshes = new Map();
  const grassCols = [0x4fa83a, 0x66be3f, 0x3f9230, 0x7acb4a];
  function makeGrass(gd) { const g = new THREE.Group(); g.position.set(gd.x, 0, gd.z);
    for (let i = 0; i < 16; i++) { const a = rnd(0, 6.28), d = rnd(0, 1.1); const b = mesh(Cone(.1, 1, 5), std(grassCols[i % 4], { roughness: .9 }), Math.cos(a) * d, .5, Math.sin(a) * d, g); b.castShadow = false; b.userData = { h: rnd(.7, 1.3), ph: rnd(0, 6) }; b.rotation.z = rnd(-.25, .25); b.rotation.x = rnd(-.25, .25); }
    scene.add(g); return g; }

  // ---------- animals ----------
  const fur = { rabbit: std(0x9c8b7a, { roughness: 1 }), mouse: std(0x8a7560, { roughness: 1 }) };
  const dark = std(0x14110e, { roughness: .3 }), pink = std(0xf1a3a3), white = std(0xf6f2ea, { roughness: 1 });
  function buildRabbit() { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const m = fur.rabbit;
    ell(b, m, .42, .38, .68, 0, .45, 0); ell(b, m, .38, .4, .42, 0, .5, -.34); ell(b, m, .27, .26, .3, 0, .72, .5); ell(b, m, .09, .38, .05, -.13, 1.1, .46).rotation.z = .12; ell(b, m, .09, .38, .05, .13, 1.1, .46).rotation.z = -.12;
    ell(b, pink, .04, .24, .03, -.13, 1.1, .5).rotation.z = .12; ell(b, pink, .04, .24, .03, .13, 1.1, .5).rotation.z = -.12;
    [-1, 1].forEach(s => { ell(b, dark, .045, .045, .045, s * .2, .78, .66); }); ell(b, pink, .05, .045, .04, 0, .7, .78); ell(b, white, .15, .15, .15, 0, .5, -.7);
    [-1, 1].forEach(s => { ell(b, m, .09, .09, .25, s * .15, .12, .4); ell(b, m, .1, .1, .3, s * .3, .12, -.35); });
    g.userData = { body: b, hop: 1 }; g.scale.setScalar(1.15); return g; }
  function buildMouse() { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const m = fur.mouse;
    ell(b, m, .22, .2, .4, 0, .24, 0); ell(b, m, .15, .15, .2, 0, .27, .4); ell(b, pink, .07, .07, .03, -.11, .42, .36); ell(b, pink, .07, .07, .03, .11, .42, .36);
    [-1, 1].forEach(s => ell(b, dark, .03, .03, .03, s * .08, .3, .56)); ell(b, pink, .035, .03, .03, 0, .25, .6);
    const t = mesh(Cyl(.02, .035, .6, 5), pink, 0, .2, -.6, b); t.rotation.x = 1.25; g.userData = { body: b, hop: .55 }; g.scale.setScalar(1.25); return g; }
  function buildHawk() { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const br = std(0x6b4524, { roughness: .9 }), rust = std(0xb5532a), beak = std(0xe8b923, { roughness: .4 });
    ell(b, br, .32, .3, .85, 0, 0, 0); ell(b, white, .22, .2, .5, 0, -.1, .15); ell(b, br, .26, .26, .26, 0, .12, .8); const bk = mesh(Cone(.09, .3, 6), beak, 0, .06, 1.12, b); bk.rotation.x = Math.PI / 2 + .45;
    [-1, 1].forEach(s => ell(b, dark, .045, .045, .045, s * .17, .2, .92)); const tl = mesh(new THREE.BoxGeometry(.5, .04, .8), rust, 0, 0, -1, b); tl.rotation.x = .15;
    const ws = [-1, 1].map(s => { const w = new THREE.Group(); b.add(w); ell(w, br, 1.1, .05, .5, s * 1.1, 0, 0); ell(w, std(0x4a2f17), .9, .04, .38, s * 2.1, 0, -.1); return w; });
    g.userData = { body: b, ws }; g.scale.setScalar(1.15); return g; }
  function buildFoxFallback() { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const o = std(0xd9622b, { roughness: 1 });
    ell(b, o, .38, .36, .9, 0, .6, 0); ell(b, o, .3, .28, .34, 0, .85, .85); ell(b, white, .12, .1, .2, 0, .78, 1.12); ell(b, dark, .05, .05, .05, 0, .86, 1.3);
    [-1, 1].forEach(s => { ell(b, o, .09, .22, .06, s * .17, 1.16, .8); ell(b, dark, .04, .04, .04, s * .13, .96, 1.05); });
    ell(b, o, .22, .22, .7, 0, .6, -1.2).rotation.x = .35; ell(b, white, .17, .17, .3, 0, .62, -1.7);
    [-1, 1].forEach(s => { ell(b, dark, .08, .35, .08, s * .22, .3, .6); ell(b, dark, .08, .35, .08, s * .22, .3, -.55); });
    g.userData = { body: b, hop: .15 }; return g; }
  let foxModel = null; try { foxModel = await loadModel("../../../../engine/game/models/animals/fox.glb"); } catch { foxModel = null; }
  function buildFox() { if (!foxModel) return buildFoxFallback(); const c = cloneModel(foxModel), g = new THREE.Group(), box = new THREE.Box3().setFromObject(c.root); const len = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) || 1;
    c.root.scale.setScalar(2.4 / len); c.root.position.y = -box.min.y * (2.4 / len); c.root.rotation.y = opts.foxYaw ?? 0; g.add(c.root); c.play("walk") || c.play("run") || c.play("idle"); g.userData = { body: g, hop: 0, fox: c }; return g; }

  const meshes = new Map();
  const builders = { rabbit: buildRabbit, mouse: buildMouse, hawk: buildHawk, fox: buildFox };
  // ---------- effects: sparkles + energy arrows ----------
  const sparks = []; const sparkG = Ball(.1);
  const burst = (x, y, z, col, n = 14, up = 4) => { if (reduced()) n = Math.min(n, 5); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(sparkG, new THREE.MeshBasicMaterial({ color: C(col), transparent: true })); m.position.set(x, y, z); scene.add(m);
    sparks.push({ m, v: V(rnd(-3, 3), rnd(up * .5, up), rnd(-3, 3)), life: rnd(.6, 1.1) }); } };
  const arrows = [];
  const arrowShape = () => { const g = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: C(0xffe14a), transparent: true, depthTest: false }); const sh = new THREE.Mesh(Cyl(.12, .12, .8, 8), mat), hd = new THREE.Mesh(Cone(.32, .6, 10), mat); sh.rotation.x = hd.rotation.x = Math.PI / 2; sh.position.z = -.5; hd.position.z = .1; g.add(sh, hd); g.traverse(o => o.renderOrder = 20); g.userData.mat = mat; return g; };
  function flyArrow(a, b, col) { const g = arrowShape(); g.userData.mat.color = C(col); scene.add(g); arrows.push({ g, a: V(a.x, .9, a.z), b: V(b.x, 1.1 + (b.y || 0), b.z), t: 0, col }); }
  function ripple(x, z, col) { const m = new THREE.Mesh(new THREE.RingGeometry(.4, .6, 32), new THREE.MeshBasicMaterial({ color: C(col), transparent: true, opacity: .9, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, .1, z); scene.add(m); sparks.push({ m, ring: true, life: .9, t: 0 }); }

  // ---------- ranger cursor ----------
  const cur = new THREE.Group(); scene.add(cur);
  const curRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.3, 40), new THREE.MeshBasicMaterial({ color: C(0xffe14a), transparent: true, opacity: .95, side: THREE.DoubleSide, depthTest: false })); curRing.rotation.x = -Math.PI / 2; curRing.renderOrder = 15; cur.add(curRing);
  const beam = new THREE.Mesh(Cyl(.1, .1, 7, 8), new THREE.MeshBasicMaterial({ color: C(0xffe14a), transparent: true, opacity: .45, depthTest: false })); beam.position.y = 3.5; beam.renderOrder = 15; cur.add(beam);
  const ghost = new THREE.Group(); cur.add(ghost); let ghostKind = null;
  const S = { x: 0, z: 0, yaw: 0, camYaw: 0, keys: {}, mode: "ranger", hawk: null, tool: "seed", speed: 11, pulse: 0, shake: 0, shakeAmp: 0, drag: null, lastCatch: 0 };
  function setGhost(kind) { if (ghostKind === kind) return; ghostKind = kind; ghost.clear(); if (!kind || kind === "seed") return; const g = builders[kind](); g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .55; } o.castShadow = false; }); ghost.add(g); }

  // ---------- input ----------
  const KEYMAP = { ArrowUp: "f", ArrowDown: "b", ArrowLeft: "l", ArrowRight: "r", KeyW: "f", KeyS: "b", KeyA: "l", KeyD: "r", Space: "a", KeyQ: "q", KeyE: "e" };
  const down = e => { const k = KEYMAP[e.code]; if (!k || !opts.active()) return; if (e.target.closest && e.target.closest("input,textarea")) return; e.preventDefault(); if (k === "a" && !S.keys.a && S.mode === "ranger") opts.onPlace && opts.onPlace(S.x, S.z); S.keys[k] = true; };
  const up = e => { const k = KEYMAP[e.code]; if (k) S.keys[k] = false; };
  addEventListener("keydown", down); addEventListener("keyup", up);
  const toGround = (cx, cy) => { const r = cvs.getBoundingClientRect(), nx = (cx - r.left) / r.width * 2 - 1, ny = -((cy - r.top) / r.height) * 2 + 1; const ray = new THREE.Raycaster(); ray.setFromCamera({ x: nx, y: ny }, camera); const t = -ray.ray.origin.y / ray.ray.direction.y; if (!(t > 0)) return null; const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t); return [p.x, p.z]; };
  cvs.addEventListener("pointerdown", e => { S.drag = { x: e.clientX, y: e.clientY, tx: 0, yaw: S.camYaw }; cvs.setPointerCapture(e.pointerId); cvs.focus(); });
  cvs.addEventListener("pointermove", e => { if (!S.drag) return; const dx = e.clientX - S.drag.x; S.drag.tx = Math.max(S.drag.tx, Math.abs(dx) + Math.abs(e.clientY - S.drag.y)); if (S.drag.tx > 8 && S.mode === "ranger") S.camYaw = S.drag.yaw - dx * .008; });
  cvs.addEventListener("pointerup", e => { const d = S.drag; S.drag = null; if (d && d.tx <= 8 && S.mode === "ranger" && opts.active()) { const p = toGround(e.clientX, e.clientY); if (p) { const dd = Math.hypot(p[0], p[1]); const k = dd > R - 1 ? (R - 1) / dd : 1; S.x = p[0] * k; S.z = p[1] * k; opts.onPlace && opts.onPlace(S.x, S.z); } } });
  cvs.addEventListener("wheel", e => { e.preventDefault(); S.zoom = Math.max(.6, Math.min(1.6, (S.zoom || 1) + e.deltaY * .001)); }, { passive: false });

  // ---------- resize + loop ----------
  const resize = () => { const w = host.clientWidth || 640, h = host.clientHeight || 420; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); S.fit = Math.max(1, 1.5 / camera.aspect); };
  resize(); new ResizeObserver(resize).observe(host);
  let last = performance.now(), run = true, camPos = V(0, 20, 20), camLook = V(0, 0, 0), time = 0;
  const camTarget = V(0, 0, 0);
  function frame(now) { if (!run) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
    const k = S.keys, rm = reduced();
    // ranger cursor / hawk control
    if (S.mode === "ranger") { const mx = (k.r ? 1 : 0) - (k.l ? 1 : 0), mz = (k.b ? 1 : 0) - (k.f ? 1 : 0); if (k.q) S.camYaw += dt * 1.6; if (k.e) S.camYaw -= dt * 1.6;
      if (mx || mz) { const c = Math.cos(S.camYaw), s = Math.sin(S.camYaw); S.x += (mx * c + mz * s) * S.speed * dt; S.z += (-mx * s + mz * c) * S.speed * dt; const d = Math.hypot(S.x, S.z); if (d > R - 1) { S.x *= (R - 1) / d; S.z *= (R - 1) / d; } }
    } else if (S.mode === "hawk" && S.hawk) { const h = S.hawk; const turn = (k.l ? 1 : 0) - (k.r ? 1 : 0); h.yaw += turn * 1.9 * dt; const boost = k.f ? 1.45 : k.b ? .6 : 1; const sp = 10 * boost * (1 - .65 * h.dive);
      h.x += Math.sin(h.yaw) * sp * dt; h.z += Math.cos(h.yaw) * sp * dt; const d = Math.hypot(h.x, h.z); if (d > R - 1.5) { const ang = Math.atan2(-h.x, -h.z); let dy = ang - h.yaw; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283; h.yaw += dy * Math.min(1, dt * 3); h.x *= (R - 1.5) / d; h.z *= (R - 1.5) / d; }
      const goal = k.a ? 0.9 : 7; h.dive = k.a ? Math.min(1, h.dive + dt * 2.2) : Math.max(0, h.dive - dt * 1.4); h.y += (goal - h.y) * Math.min(1, dt * (k.a ? 4.2 : 2)); h.mode = "player"; S.pulse += dt;
      if (h.y < 2.6) { const p = world.animals.find(a => a.kind === "mouse" && !a.dead && Math.hypot(a.x - h.x, a.z - h.z) < 3.3); if (p) { p.dead = true; world.eaten.mouse++; h.energy = Math.min(100, h.energy + 40); world.events.push({ type: "catch", from: "mouse", to: "hawk", x: p.x, z: p.z, ax: h.x, az: h.z, ay: h.y, player: true }); } } }
    cur.position.set(S.x, .15, S.z); cur.visible = S.mode === "ranger"; curRing.scale.setScalar(1 + Math.sin(time * 5) * .06); beam.material.opacity = .3 + Math.sin(time * 4) * .1; ghost.position.y = -.1 + Math.abs(Math.sin(time * 3)) * .2;
    // draw grass
    const seen = new Set();
    for (const gd of world.grass) { seen.add(gd.id); let gm = grassMeshes.get(gd.id); if (!gm) { gm = makeGrass(gd); gm.scale.setScalar(.01); grassMeshes.set(gd.id, gm); gm.userData.born = time; }
      const grow = Math.min(1, (time - gm.userData.born) * 2.5); gm.children.forEach((b, i) => { const h = Math.max(.12, gd.amt) * b.userData.h * 1.5 * grow; b.scale.y = h; b.position.y = h * .5; b.scale.x = b.scale.z = .8 + gd.amt * .4; if (!rm) b.rotation.z += Math.sin(time * 1.6 + b.userData.ph + i) * .0016; }); gm.scale.setScalar(1); }
    for (const [id, gm] of grassMeshes) if (!seen.has(id)) { scene.remove(gm); grassMeshes.delete(id); }
    // draw animals
    const live = new Set();
    for (const a of world.animals) { live.add(a.id); let m = meshes.get(a.id); if (!m) { m = builders[a.kind](); m.position.set(a.x, 0, a.z); m.userData.pop = 0; scene.add(m); meshes.set(a.id, m); }
      const u = m.userData, lerp = Math.min(1, dt * 12); const px = m.position.x, pz = m.position.z; m.position.x += (a.x - m.position.x) * lerp; m.position.z += (a.z - m.position.z) * lerp;
      const mvx = m.position.x - px, mvz = m.position.z - pz, spd = Math.hypot(mvx, mvz) / Math.max(dt, .001); let dy = a.yaw - m.rotation.y; while (dy > Math.PI) dy -= 6.283; while (dy < -Math.PI) dy += 6.283; m.rotation.y += dy * Math.min(1, dt * 9);
      u.pop = Math.min(1, u.pop + dt * 3); const pop = 1 - Math.pow(1 - u.pop, 3) * Math.cos(u.pop * 8) * (1 - u.pop); m.scale.setScalar((u.baseScale ??= m.scale.x) * Math.max(.05, pop));
      if (a.kind === "hawk") { m.position.y = a.y; u.ws.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * (Math.sin(time * (a.mode === "player" && a.y < 3 ? 22 : 7) + a.id) * .55 + (a.mode === "player" && a.y < 3 ? -.9 : .15))); u.body.rotation.x = a.mode === "hunt" || (a.mode === "player" && a.dive > .3) ? .75 : Math.sin(time + a.id) * .05; u.body.rotation.z = a.mode === "player" ? -(S.keys.r ? 1 : S.keys.l ? -1 : 0) * .35 : 0; }
      else { const hopping = spd > .6; if (u.fox) { u.fox.update(dt); u.fox.play(spd > 2.2 ? "run" : spd > .5 ? "walk" : "idle") || u.fox.play("walk"); }
        else if (u.body) { const hop = hopping && !rm ? Math.abs(Math.sin(time * (a.mode === "flee" ? 15 : 9) + a.id)) * (u.hop || .3) * .6 : 0; u.body.position.y = hop; u.body.rotation.x = hopping ? -Math.cos(time * 9 + a.id) * .12 : (a.mode === "eat" ? .35 + Math.sin(time * 14) * .08 : 0); }
        m.position.y = 0; }
    }
    for (const [id, m] of meshes) if (!live.has(id)) { scene.remove(m); meshes.delete(id); }
    // effects
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life -= dt; if (s.ring) { s.t += dt; s.m.scale.setScalar(1 + s.t * 7); s.m.material.opacity = Math.max(0, s.life); } else { s.v.y -= 9 * dt; s.m.position.addScaledVector(s.v, dt); s.m.material.opacity = Math.max(0, s.life); } if (s.life <= 0) { scene.remove(s.m); sparks.splice(i, 1); } }
    for (let i = arrows.length - 1; i >= 0; i--) { const ar = arrows[i]; ar.t += dt / (rm ? .5 : 1.1); const t = Math.min(1, ar.t), e = t * t * (3 - 2 * t); const p = ar.a.clone().lerp(ar.b, e); p.y += Math.sin(t * Math.PI) * 3.2; const nx = ar.a.clone().lerp(ar.b, Math.min(1, e + .02)); nx.y += Math.sin(Math.min(1, t + .02) * Math.PI) * 3.2; ar.g.position.copy(p); ar.g.lookAt(nx.x === p.x && nx.z === p.z ? p.x + .01 : nx.x, nx.y, nx.z); ar.g.scale.setScalar(1 + Math.sin(t * Math.PI) * .3); ar.g.userData.mat.opacity = t > .85 ? (1 - t) / .15 : 1; if (ar.t >= 1) { scene.remove(ar.g); arrows.splice(i, 1); } }
    clouds.forEach((c, i) => { c.position.x += dt * (.7 + i * .06); if (c.position.x > 140) c.position.x = -140; });
    butter.forEach(b => { const d = b.userData; d.a += dt * d.s; b.position.set(Math.cos(d.a) * d.r, d.h + Math.sin(time * 2 + d.r) * .4, Math.sin(d.a) * d.r); b.rotation.y = -d.a; d.ws.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * Math.sin(time * 18 + d.r) * .8); });
    if (!rm) sway.forEach((t, i) => t.rotation.z = Math.sin(time * .8 + i) * .01);
    // camera
    const fit = S.fit || 1, zoom = S.zoom || 1;
    if (S.mode === "hawk" && S.hawk) { const h = S.hawk, back = 9 * zoom, hh = 5.2 + h.y * .5; const want = V(h.x - Math.sin(h.yaw) * back, hh + (1 - h.dive) * 1, h.z - Math.cos(h.yaw) * back); camPos.lerp(want, Math.min(1, dt * 3.2)); camLook.lerp(V(h.x + Math.sin(h.yaw) * 6, Math.max(0.4, h.y - 2.2), h.z + Math.cos(h.yaw) * 6), Math.min(1, dt * 5)); camera.fov += ((52 + h.dive * 20) - camera.fov) * Math.min(1, dt * 4); }
    else { const dist = 36 * fit * zoom, pitch = .9; const want = V(S.x * .75 + Math.sin(S.camYaw) * dist * Math.cos(pitch), dist * Math.sin(pitch), S.z * .75 + Math.cos(S.camYaw) * dist * Math.cos(pitch)); camPos.lerp(want, Math.min(1, dt * 4)); camLook.lerp(V(S.x * .75, 0, S.z * .75), Math.min(1, dt * 5)); camera.fov += (52 - camera.fov) * Math.min(1, dt * 4); }
    camera.updateProjectionMatrix(); camera.position.copy(camPos); if (S.shake > 0) { S.shake -= dt; const a = S.shakeAmp * (rm ? 0 : 1); camera.position.x += rnd(-a, a); camera.position.y += rnd(-a, a); } camera.lookAt(camLook);
    sunGlow.material.opacity = .9; renderer.render(scene, camera); }
  requestAnimationFrame(frame);

  const api = {
    S, canvas: cvs,
    setTool(t) { S.tool = t; setGhost(t); },
    setCursor(x, z) { S.x = x; S.z = z; },
    hold(k, on) { S.keys[k] = on; if (k === "a" && on && S.mode === "ranger" && opts.active()) opts.onPlace && opts.onPlace(S.x, S.z); },
    playHawk(h) { S.mode = "hawk"; S.hawk = h; S.keys = {}; camPos.set(h.x - 9, 12, h.z - 9); },
    rangerMode() { S.mode = "ranger"; S.hawk = null; S.keys = {}; },
    fx(type, e) { // visual reaction to a world event
      if (type === "eat") flyArrow({ x: e.x, z: e.z }, { x: e.ax, z: e.az, y: 0 }, 0x9be34a);
      if (type === "plant") { burst(e.x, .3, e.z, 0x7be34a, 12, 3); ripple(e.x, e.z, 0x7be34a); }
      if (type === "arrive") { burst(e.x, .6, e.z, 0xffe14a, 16, 5); ripple(e.x, e.z, 0xffe14a); }
      if (type === "baby") { burst(e.x, 1, e.z, 0xff8fb1, 14, 5); }
      if (type === "catch") { flyArrow({ x: e.x, z: e.z }, { x: e.ax, z: e.az, y: e.ay || 0 }, 0xff8a2a); burst(e.x, 1, e.z, 0xff9a3a, 22, 6); ripple(e.x, e.z, 0xff9a3a); S.shake = .25; S.shakeAmp = .35; }
      if (type === "leave") { burst(e.x, .8, e.z, 0xcfd8e3, 10, 3); }
    },
    arrow(a, b, col) { flyArrow(a, b, col); },
    flyEnergy(from, to, col) { const f = typeof from === "object" ? from : { x: 0, z: 0 }; flyArrow(f, to, col); },
    project(x, y, z) { const v = V(x, y, z).project(camera), r = cvs.getBoundingClientRect(); return { x: r.left + (v.x * .5 + .5) * r.width, y: r.top + (-v.y * .5 + .5) * r.height, behind: v.z > 1 }; },
    snapshot() { renderer.render(scene, camera); return cvs.toDataURL("image/jpeg", .8); },
    dispose() { run = false; removeEventListener("keydown", down); removeEventListener("keyup", up); renderer.dispose(); cvs.remove(); },
  };
  return api;
}
