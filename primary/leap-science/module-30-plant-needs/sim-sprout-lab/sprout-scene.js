/* Sprout Lab - a greenhouse, a helper robot and three pots. The UI owns the lesson. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D greenhouse");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .75, ...o });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  const scene = new THREE.Scene(); scene.background = C(0xbfe6ff); scene.fog = new THREE.Fog(C(0xbfe6ff), 40, 110);
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Ball = new THREE.SphereGeometry(1, 18, 14), Cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), Box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
  const ell = (p, m, sx, sy, sz, x, y, z) => { const o = mesh(Ball, m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const noise = (base, dots, rep, s = 3) => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = dots[i % dots.length]; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, rnd(1, s), 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t; };
  const camera = new THREE.PerspectiveCamera(46, 1, .3, 300);
  scene.add(new THREE.HemisphereLight(C(0xeaf6ff), C(0x5a4a30), .8));
  const sun = new THREE.DirectionalLight(C(0xfff0cf), 1.2); sun.position.set(8, 20, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 70 }); sun.shadow.bias = -.0004; scene.add(sun);

  /* greenhouse */
  const floor = mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: noise("#c99a68", ["#b9895a", "#d8ab7a", "#a97a4e"], 14), roughness: 1 }), 0, 0, 0); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const frameM = std(0xffffff, { roughness: .4 }), glassM = new THREE.MeshStandardMaterial({ color: C(0xbfefff), transparent: true, opacity: .22, roughness: .1 });
  for (let x = -10; x <= 10; x += 4) mesh(Box(.18, 8, .18), frameM, x, 4, -6);
  [1.4, 8].forEach(y => mesh(Box(20.2, .18, .18), frameM, 0, y, -6));
  const g = mesh(Box(20, 6.6, .05), glassM, 0, 4.7, -6); g.castShadow = g.receiveShadow = false;
  for (let i = 0; i < 40; i++) ell(scene, std([0x3f8f2e, 0x55a93a, 0x2f7a38][i % 3]), rnd(1, 2), rnd(1, 2.4), rnd(1, 1.5), rnd(-18, 18), rnd(0, 1), rnd(-13, -9));
  const leafM = std(0x3da043);
  for (let i = 0; i < 14; i++) { const x = (i % 2 ? 1 : -1) * rnd(8.5, 11), z = rnd(-4.5, 5); mesh(Cyl(.45, .32, .7), std(0xc4622d), x, .35, z); for (let j = 0; j < 6; j++) ell(scene, leafM, .28, .5, .18, x + rnd(-.35, .35), rnd(.9, 1.4), z + rnd(-.3, .3)); }

  /* pots */
  const soilTex = { sand: noise("#e2c583", ["#f0d9a0", "#c9a866"], 2), clay: noise("#b5603c", ["#c8744c", "#9a4a2c"], 2, 8), garden: noise("#3f2a1a", ["#5d3f26", "#251709", "#8a6a44"], 2, 5) };
  const PX = [-4.4, 0, 4.4];
  const pots = PX.map((x, i) => {
    const grp = new THREE.Group(); grp.position.set(x, 0, 0); scene.add(grp);
    mesh(Box(3, .5, 2.6), std(0x8a5a32), 0, .25, 0, grp);
    mesh(Cyl(1.15, .82, 1.3), std(0xd2703a), 0, 1.15, 0, grp); mesh(new THREE.TorusGeometry(1.16, .1, 8, 36), std(0xe0854c), 0, 1.8, 0, grp).rotation.x = Math.PI / 2;
    const soil = mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshStandardMaterial({ map: soilTex.garden, roughness: 1 }), 0, 1.81, 0, grp); soil.rotation.x = -Math.PI / 2;
    const water = mesh(new THREE.CircleGeometry(1.08, 32), new THREE.MeshStandardMaterial({ color: C(0x3bb7ee), transparent: true, opacity: .55, roughness: .05 }), 0, 1.84, 0, grp); water.rotation.x = -Math.PI / 2; water.visible = false;
    const plant = new THREE.Group(); plant.position.y = 1.8; grp.add(plant);
    const stemM = std(0x6fbf3a), lm = std(0x4caf3f);
    const stem = mesh(Cyl(.07, .11, 1, 8), stemM, 0, .5, 0, plant);
    const leaves = []; for (let j = 0; j < 8; j++) { const h = new THREE.Group(); h.rotation.y = j * 2.4; plant.add(h); const l = ell(h, lm, .48, .07, .24, .46, 0, 0); l.rotation.z = .25; leaves.push(h); }
    const box = new THREE.Group(); grp.add(box); const dm = std(0x2b2f3a, { roughness: .9 });
    [[0, 4, -1.3, 2.9, 4.6, .12], [-1.45, 4, 0, .12, 4.6, 2.6], [1.45, 4, 0, .12, 4.6, 2.6], [0, 6.35, 0, 2.9, .12, 2.6]].forEach(b => mesh(Box(b[3], b[4], b[5]), dm, b[0], b[1], b[2], box)); box.visible = false;
    const shade = new THREE.Group(); grp.add(shade); mesh(Box(3, .1, 2.2), std(0x7a8aa0, { transparent: true, opacity: .75 }), 0, 6.1, 0, shade); shade.visible = false;
    const orb = new THREE.Mesh(Ball, new THREE.MeshBasicMaterial({ color: C(0xffd83a), fog: false })); orb.scale.setScalar(.45); orb.position.set(-.9, 7, -.6); grp.add(orb);
    const cubes = new THREE.Group(); cubes.position.set(1.5, 1.8, .7); grp.add(cubes);
    const mark = mesh(new THREE.TorusGeometry(1.75, .09, 8, 48), new THREE.MeshBasicMaterial({ color: C(0xfff27a) }), 0, .08, .1, grp); mark.rotation.x = Math.PI / 2; mark.visible = false;
    const num = document.createElement("canvas"); num.width = num.height = 128; const nx = num.getContext("2d"); nx.fillStyle = "#fff"; nx.beginPath(); nx.arc(64, 64, 60, 0, 7); nx.fill(); nx.fillStyle = "#1a2230"; nx.font = "900 84px sans-serif"; nx.textAlign = "center"; nx.textBaseline = "middle"; nx.fillText(i + 1, 64, 70);
    const nt = new THREE.CanvasTexture(num); nt.encoding = THREE.sRGBEncoding; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: nt })); sp.position.set(0, .75, 1.55); sp.scale.setScalar(.85); grp.add(sp);
    return { grp, soil, water, plant, stem, leaves, lm, stemM, box, shade, orb, cubes, mark, h: .5, goal: .5, sick: 0, droop: 0 };
  });

  /* robot gardener */
  const bot = new THREE.Group(); bot.position.set(0, 0, 3.4); scene.add(bot);
  const white = std(0xf6f7fb, { roughness: .3, metalness: .15 }), teal = std(0x14b8a6, { roughness: .35 }), dark = std(0x1f2937);
  ell(bot, white, .7, .75, .6, 0, 1.05, 0); ell(bot, teal, .55, .45, .5, 0, 2.05, 0); ell(bot, dark, .4, .24, .12, 0, 2.08, -.43);
  [-.16, .16].forEach(x => ell(bot, new THREE.MeshBasicMaterial({ color: C(0x7df9ff) }), .08, .1, .04, x, 2.09, -.55));
  [-.6, .6].forEach(x => mesh(Cyl(.34, .34, .25), dark, x, .34, 0, bot).rotation.z = Math.PI / 2);
  mesh(Cyl(.03, .03, .5, 6), dark, 0, 2.7, 0, bot); ell(bot, new THREE.MeshBasicMaterial({ color: C(0xff6b6b) }), .1, .1, .1, 0, 3, 0);

  const fx = []; const burst = (x, y, z, col, n = 14) => { if (reduced()) n = 4; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(Ball, new THREE.MeshBasicMaterial({ color: C(col), transparent: true })); m.scale.setScalar(.09); m.position.set(x, y, z); scene.add(m); fx.push({ m, v: new THREE.Vector3(rnd(-2, 2), rnd(1, 4), rnd(-2, 2)), life: 1 }); } };

  const S = { keys: {}, near: -1, t: 0, x: 0, z: 3.4, goto: null };
  const light = i => pots[i].light;
  function setPot(i, s) {
    const p = pots[i]; p.soil.material.map = soilTex[s.soil]; p.water.visible = s.water === "lots"; p.soil.material.color.setScalar(s.water === "none" ? 1 : .72);
    p.box.visible = s.light === "dark"; p.shade.visible = s.light === "shade"; p.orb.visible = s.light !== "dark"; p.orb.scale.setScalar(s.light === "full" ? .55 : .35); p.light = s.light;
  }
  function cubes(i, n) { const p = pots[i]; while (p.cubes.children.length) p.cubes.remove(p.cubes.children[0]); for (let k = 0; k < n; k++) mesh(Box(.36, .36, .36), std(k % 2 ? 0xffffff : 0xffc933, { emissive: C(k % 2 ? 0x333333 : 0x3a2a00) }), 0, .2 + k * .4, 0, p.cubes); }

  const api = {
    setPot, cubes,
    /* h is the height in blocks (0.4 m each), sick: 0 healthy, 1 pale and floppy */
    grow(i, h, sick) { pots[i].goal = h; pots[i].sick = sick; },
    reset() { pots.forEach((p, i) => { p.h = p.goal = .5; p.sick = 0; cubes(i, 0); }); S.x = 0; S.z = 3.4; },
    sparkle(i, col = 0xffe14a) { burst(PX[i], 2.6, .3, col, 16); },
    goto(i) { S.goto = i; },
    hold(k, on) { S.keys[k] = on; },
    peek: () => ({ S, pots }),
  };
  const map = { ArrowUp: "f", w: "f", W: "f", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; const k = map[e.key]; if (k) { e.preventDefault(); S.keys[k] = true; S.goto = null; } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = (S.t += dt);
    let dx = (S.keys.r ? 1 : 0) - (S.keys.l ? 1 : 0), dz = (S.keys.b ? 1 : 0) - (S.keys.f ? 1 : 0);
    if (S.goto !== null) { const gx = PX[S.goto] - S.x, gz = 2.4 - S.z, d = Math.hypot(gx, gz); if (d < .15) S.goto = null; else { dx = gx / d * 1.6; dz = gz / d * 1.6; } }
    S.x = Math.max(-7.5, Math.min(7.5, S.x + dx * 5 * dt)); S.z = Math.max(2, Math.min(5, S.z + dz * 5 * dt));
    bot.position.set(S.x, reduced() ? 0 : Math.sin(t * 3) * .04, S.z); const face = (dx || dz) ? Math.atan2(-dx, -dz) : 0; bot.rotation.y += (face - bot.rotation.y) * Math.min(1, dt * 8);
    const near = PX.findIndex(x => Math.abs(x - S.x) < 1.6 && S.z < 3.1); if (near !== S.near) { S.near = near; pots.forEach((p, i) => p.mark.visible = i === near); if (near >= 0) opts.onNear?.(near); }
    pots.forEach((p, i) => {
      p.h += (p.goal - p.h) * Math.min(1, dt * 2.2); const H = p.h * .4;
      p.stem.scale.y = H; p.stem.position.y = H / 2;
      p.leaves.forEach((l, j) => { const f = (j + 1) / 8; l.position.y = H * (.25 + .75 * f); l.scale.setScalar(Math.min(1, .25 + p.h / 8) * (1 - f * .3)); l.children[0].rotation.z = .25 - p.sick * .9 + (reduced() ? 0 : Math.sin(t * 1.6 + j) * .06); l.visible = j < 2 + p.h; });
      p.plant.rotation.z = p.sick * .14 + (reduced() ? 0 : Math.sin(t * .9 + i) * .02);
      p.lm.color.copy(C(0x4caf3f)).lerp(C(0xd9cf6a), p.sick); p.stemM.color.copy(C(0x6fbf3a)).lerp(C(0xe6e2a0), p.sick);
    });
    const fit = Math.max(1, 1.35 / camera.aspect), low = camera.aspect < 1;
    const cx = low ? PX[Math.max(0, S.near >= 0 ? S.near : 1)] * .9 : 2.7;
    camera.position.set(low ? cx * .85 : 1.2, 7.4 * (low ? 1.5 : fit), 14.5 * (low ? 1.55 : fit)); camera.lookAt(low ? cx * .85 : 2.6, low ? -2.6 : 1.1, 0);
    for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; p.life -= dt; p.v.y -= 8 * dt; p.m.position.addScaledVector(p.v, dt); p.m.material.opacity = Math.max(0, p.life); if (p.life <= 0) { scene.remove(p.m); fx.splice(i, 1); } }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return api;
}
