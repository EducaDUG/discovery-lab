/* Seed Flyer - ride the wind as a seed, run a plant nursery, then dim the sun over a little food chain. The UI owns the lesson. */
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

  let world = new THREE.Group(); scene.add(world);
  const S = { x: 0, z: 0, y: 6, keys: {}, mode: "fly", t: 0, round: 0, sun: 1, landed: false };
  const sparks = [], drops = [];
  const burst = (x, y, z, col, n = 14) => { if (reduced()) n = 4; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(Ball, new THREE.MeshBasicMaterial({ color: C(col), transparent: true })); m.scale.setScalar(.1); m.position.set(x, y, z); scene.add(m); sparks.push({ m, v: V(rnd(-3, 3), rnd(1, 4.5), rnd(-3, 3)), life: rnd(.6, 1.1) }); } };
  const clear = () => { scene.remove(world); world = new THREE.Group(); scene.add(world); drops.splice(0).forEach(d => scene.remove(d.m)); };
  const ground = m => { const g = mesh(new THREE.PlaneGeometry(200, 200), m || grassM, 0, 0, 0, world); g.rotation.x = -Math.PI / 2; g.castShadow = false; return g; };
  const bush = (x, z, k = 1, col = 0x3f8f2e, p = world) => { for (let i = 0; i < 5; i++) ell(p, std(col), rnd(.5, .9) * k, rnd(.5, .8) * k, rnd(.5, .9) * k, x + rnd(-.7, .7) * k, .45 * k, z + rnd(-.7, .7) * k); };

  /* ---- 1. seed flight ---- */
  const seed = new THREE.Group(); scene.add(seed);
  { mesh(Cyl(.03, .03, 1.1, 5), std(0xf4f0dc), 0, .55, 0, seed); ell(seed, std(0x7a4a22), .14, .28, .14, 0, 0, 0);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, f = mesh(Cyl(.012, .012, 1, 4), std(0xffffff, { emissive: C(0x555555) }), Math.cos(a) * .42, 1.22, Math.sin(a) * .42, seed); f.rotation.z = Math.cos(a) * -1.2; f.rotation.x = Math.sin(a) * 1.2; ell(seed, std(0xffffff, { emissive: C(0x777777) }), .06, .06, .06, Math.cos(a) * .86, 1.4, Math.sin(a) * .86); } }
  let spots = [], sprout = null;
  const SPOTS = { soil: [-6, -5], rock: [6, -4], pond: [-5, 5], road: [6, 5] };
  function fly() { clear(); S.mode = "fly"; S.landed = false; S.x = 0; S.z = 0; S.y = 9; sky("#4a8fe0", "#e6f6ff"); scene.fog.color = C(0xd8efff); ground(); seed.visible = true; sprout = null;
    const pos = Object.values(SPOTS).sort(() => Math.random() - .5); spots = Object.keys(SPOTS).map((k, i) => ({ k, x: pos[i][0], z: pos[i][1] }));
    for (const s of spots) { const disc = (col, r, y = .05) => { const m = mesh(new THREE.CircleGeometry(r, 32), std(col, { roughness: s.k === "pond" ? .1 : 1 }), s.x, y, s.z, world); m.rotation.x = -Math.PI / 2; return m; };
      if (s.k === "soil") { disc(0x4a2f1c, 2.6); for (let i = 0; i < 30; i++) ell(world, std(0x5d3b24), .2, .1, .2, s.x + rnd(-2, 2), .08, s.z + rnd(-2, 2)); }
      else if (s.k === "rock") { disc(0x9a9a92, 2.6); for (let i = 0; i < 9; i++) ell(world, std(0x8b8d88), rnd(.4, .9), rnd(.3, .7), rnd(.4, .9), s.x + rnd(-1.6, 1.6), .3, s.z + rnd(-1.6, 1.6)); }
      else if (s.k === "pond") { disc(0x2f9fc4, 2.6); for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CircleGeometry(.5, 16, .3, 5.8), std(0x3fae46), s.x + rnd(-1.6, 1.6), .09, s.z + rnd(-1.6, 1.6), world); l.rotation.x = -Math.PI / 2; } }
      else { disc(0x3d4148, 2.6); for (let i = -1; i <= 1; i++) mesh(new THREE.BoxGeometry(.25, .04, .9), std(0xffe36a), s.x, .09, s.z + i * 1.5, world); }
      const ring = mesh(new THREE.TorusGeometry(2.7, .08, 8, 48), new THREE.MeshBasicMaterial({ color: C(0xfff27a) }), s.x, .12, s.z, world); ring.rotation.x = Math.PI / 2; }
    for (let i = 0; i < 24; i++) { const a = rnd(0, 6.28), d = rnd(14, 34); bush(Math.cos(a) * d, Math.sin(a) * d, rnd(1, 2)); } }
  function grow() { sprout = new THREE.Group(); sprout.position.set(S.x, 0, S.z); sprout.scale.setScalar(.01); world.add(sprout); mesh(Cyl(.1, .14, 1.8, 8), std(0x7cc33e), 0, .9, 0, sprout); [-1, 1].forEach(k => ell(sprout, std(0x8fd14a), .6, .08, .3, k * .55, 1.8, 0).rotation.z = k * .4); burst(S.x, 1, S.z, 0xfff6a0, 22); }

  /* ---- 2. nursery: four very different plants ---- */
  let plants = [];
  const PLANTS = ["cactus", "fern", "lily", "sunflower"];
  function makePlant(k, g) { const body = new THREE.Group(); g.add(body);
    if (k === "cactus") { const m = std(0x3f9a4a); ell(body, m, .5, 1.2, .5, 0, 1.6, 0); [-1, 1].forEach(s => { ell(body, m, .28, .6, .28, s * .75, 2, 0); mesh(Cyl(.18, .18, .5, 8), m, s * .5, 1.6, 0, body).rotation.z = Math.PI / 2; }); for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), y = rnd(.7, 2.6); ell(body, std(0xfff4c2), .03, .03, .03, Math.cos(a) * .5, y, Math.sin(a) * .5); } }
    else if (k === "fern") for (let i = 0; i < 9; i++) { const f = new THREE.Group(); f.position.y = .8; f.rotation.y = i * .7; body.add(f); for (let j = 0; j < 9; j++) ell(f, std(0x2f9a50), .09, .03, .32 - j * .025, .18 + j * .17, .5 * Math.sin(j / 8 * 2.6) + j * .04, 0); }
    else if (k === "lily") { for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CircleGeometry(.6, 18, .3, 5.8), std(0x3fae46, { side: THREE.DoubleSide }), Math.cos(i * 2.1) * .6, .86, Math.sin(i * 2.1) * .6, body); l.rotation.x = -Math.PI / 2; } for (let i = 0; i < 10; i++) ell(body, std(0xffb3d9, { emissive: C(0x40102a) }), .34, .07, .14, Math.cos(i * .628) * .25, 1.05, Math.sin(i * .628) * .25).rotation.set(0, -i * .628, .5); ell(body, std(0xffd23a), .14, .1, .14, 0, 1.12, 0); }
    else { mesh(Cyl(.08, .11, 2.4, 8), std(0x4f9a32), 0, 1.9, 0, body); [-1, 1].forEach(s => ell(body, std(0x4ca63a), .5, .06, .25, s * .45, 1.6 + s * .2, 0).rotation.z = s * .4); const h = new THREE.Group(); h.position.set(0, 3.2, .1); body.add(h); for (let i = 0; i < 16; i++) ell(h, std(0xffc81e, { emissive: C(0x3a2a00) }), .34, .1, .06, Math.cos(i * .393) * .55, Math.sin(i * .393) * .55, 0).rotation.z = i * .393; ell(h, std(0x5b3a1a), .38, .38, .14, 0, 0, .04); }
    return body; }
  function nursery() { clear(); S.mode = "nursery"; seed.visible = false; sky("#7ab8ee", "#fdf6e3"); ground(std(0xc9a477, { roughness: 1 }));
    mesh(new THREE.BoxGeometry(20, 4, .4), std(0xe8d9bd), 0, 2, -3.5, world);
    plants = PLANTS.map((k, i) => { const g = new THREE.Group(); g.position.set((i - 1.5) * 3.4, 0, 0); world.add(g);
      mesh(Cyl(1.15, .85, .8, 24), std(k === "lily" ? 0x3c6e9a : 0xc4622d), 0, .4, 0, g);
      const top = mesh(new THREE.CircleGeometry(1.1, 28), std(k === "cactus" ? 0xe4c98a : k === "lily" ? 0x2f9fc4 : 0x4a2f1c, { roughness: k === "lily" ? .1 : 1 }), 0, .81, 0, g); top.rotation.x = -Math.PI / 2;
      return { k, g, body: makePlant(k, g), health: .55, goal: .55, bounce: 0 }; }); }

  /* ---- 3. sun and food chain ---- */
  let chain = null;
  function sunLab() { clear(); S.mode = "sun"; S.sun = 1; seed.visible = false; sky("#4a8fe0", "#e6f6ff"); ground(grassM.clone());
    const blades = new THREE.Group(); blades.position.set(-6, 0, 0); world.add(blades); const bm = std(0x55b53a);
    for (let i = 0; i < 150; i++) { const b = mesh(Cone(.09, rnd(.8, 1.7), 4), bm, rnd(-2, 2), .5, rnd(-1.8, 1.8), blades); b.rotation.z = rnd(-.2, .2); }
    const rabbit = new THREE.Group(); rabbit.position.set(0, 0, 0); world.add(rabbit); const fur = std(0xcbb59a);
    ell(rabbit, fur, .9, .75, .65, 0, .8, 0); ell(rabbit, fur, .48, .46, .44, .8, 1.5, .1); [-1, 1].forEach(s => ell(rabbit, fur, .12, .65, .1, .72, 2.25, s * .2 + .1)); ell(rabbit, std(0xffffff), .25, .25, .25, -.9, .9, 0); ell(rabbit, std(0x10120f), .07, .08, .05, 1.12, 1.6, .42);
    const fox = new THREE.Group(); fox.position.set(6, 0, 0); world.add(fox); const red = std(0xd8661f);
    ell(fox, red, 1.3, .7, .6, 0, 1.2, 0); ell(fox, red, .55, .5, .5, -1.25, 1.9, .1); [-1, 1].forEach(s => mesh(Cone(.2, .55, 6), red, -1.25, 2.5, s * .28 + .1, fox)); mesh(Cone(.22, .6, 8), std(0xf4e6d4), -1.85, 1.8, .15, fox).rotation.z = Math.PI / 2; ell(fox, std(0x10120f), .07, .07, .05, -1.45, 2.05, .55); const tail = ell(fox, red, .9, .28, .28, 1.7, 1.5, 0); tail.rotation.z = .5; ell(fox, std(0xf4e6d4), .3, .2, .2, 2.4, 1.9, 0); [-.8, -.4, .5, .9].forEach((x, i) => mesh(Cyl(.12, .1, .8, 6), std(0x5a2f14), x, .4, i % 2 ? .3 : -.3, fox));
    [-3, 3].forEach(x => { const a = mesh(Cone(.35, .9, 8), new THREE.MeshBasicMaterial({ color: C(0xffd54a) }), x, 1.2, 0, world); a.rotation.z = -Math.PI / 2; });
    const orb = new THREE.Mesh(Ball, new THREE.MeshBasicMaterial({ color: C(0xffd83a), fog: false })); orb.position.set(0, 7.5, -6); orb.scale.setScalar(1.3); world.add(orb);
    for (let i = 0; i < 20; i++) { const a = rnd(-30, 30); bush(a, rnd(-24, -12), rnd(1, 2)); }
    chain = { blades, bm, rabbit, fox, orb, now: [1, 1, 1] }; }

  const api = {
    set(mode) { mode === "fly" ? fly() : mode === "nursery" ? nursery() : sunLab(); },
    reseed() { fly(); },
    care(i, good) { const p = plants[i]; if (!p) return; p.goal = good ? Math.min(1, p.goal + .25) : Math.max(.25, p.goal - .15); p.bounce = 1; burst(p.g.position.x, 2.4, 0, good ? 0x9dff6a : 0x8a6a4a, good ? 18 : 8); },
    pick(i) { plants.forEach((p, j) => p.sel = i === j); },
    sun(v) { S.sun = v; },
    hold(k, on) { S.keys[k] = on; }, cheer() { burst(S.mode === "fly" ? S.x : 0, 3, S.mode === "fly" ? S.z : 0, 0xffe14a, 34); },
    peek: () => ({ S, spots, plants, chain }), canvas: cvs,
  };
  const map = { ArrowUp: "f", w: "f", W: "f", ArrowDown: "b", s: "b", S: "b", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" };
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; const k = map[e.key]; if (k && S.mode === "fly") { e.preventDefault(); S.keys[k] = true; } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  const skyMesh = scene.children[0]; let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const tt = (S.t += dt);
    const fit = Math.min(1.8, Math.max(1, 1.25 / camera.aspect)), low = camera.aspect < 1;
    let light = 1;
    if (S.mode === "fly") {
      if (!S.landed) { const sp = 4.2 * dt; S.x += ((S.keys.r ? 1 : 0) - (S.keys.l ? 1 : 0)) * sp + Math.sin(tt * .9) * .45 * dt; S.z += ((S.keys.b ? 1 : 0) - (S.keys.f ? 1 : 0)) * sp + Math.cos(tt * .7) * .35 * dt;
        S.x = Math.max(-11, Math.min(11, S.x)); S.z = Math.max(-9, Math.min(9, S.z)); S.y -= .72 * dt;
        if (S.y <= .25) { S.y = .25; S.landed = true; const at = spots.find(s => Math.hypot(s.x - S.x, s.z - S.z) < 2.7); const where = at ? at.k : "grass"; if (where === "soil") grow(); else burst(S.x, .6, S.z, 0xbbbbbb, 8); opts.onLand?.(where); } }
      seed.position.set(S.x, S.y, S.z); seed.rotation.z = S.landed ? 0 : Math.sin(tt * 2.2) * .18; seed.rotation.y += S.landed ? 0 : dt * .8; seed.visible = !(sprout);
      if (sprout) sprout.scale.setScalar(sprout.scale.x + (1 - sprout.scale.x) * Math.min(1, dt * 1.6));
      camera.position.set(S.x * .35, (13 + S.y * .5) * fit, (14 + S.z * .2) * fit); camera.lookAt(S.x * .35, low ? -1 : 1.5, S.z * .3);
    } else if (S.mode === "nursery") {
      plants.forEach((p, i) => { p.health += (p.goal - p.health) * Math.min(1, dt * 3); p.bounce = Math.max(0, p.bounce - dt * 2); const h = p.health; p.body.scale.set(.8 + h * .25, (.55 + h * .5) * (1 + Math.sin(p.bounce * 9) * .06 * p.bounce), .8 + h * .25); p.body.rotation.z = (1 - h) * .28 + Math.sin(tt * 1.3 + i) * .015; p.g.position.y = p.sel ? Math.sin(tt * 4) * .08 + .12 : 0; });
      const sx = plants.find(p => p.sel)?.g.position.x || 0; camera.position.set(low ? sx : 1.6, 5.4 * fit, 12.5 * fit); camera.lookAt(low ? sx : 2.6, low ? -4.5 : 1.3, 0);
    } else if (chain) {
      const target = [S.sun, Math.min(1, chain.now[0] * 1.05), Math.min(1, chain.now[1] * 1.05)];
      chain.now = chain.now.map((v, i) => v + (target[i] - v) * Math.min(1, dt * [1.1, .8, .6][i])); const [g, r, f] = chain.now;
      chain.blades.scale.set(1, .2 + g * .8, 1); chain.bm.color.copy(C(0x9a8a4a)).lerp(C(0x55b53a), g);
      chain.rabbit.scale.setScalar(.45 + r * .55); chain.rabbit.position.y = r > .7 ? Math.abs(Math.sin(tt * 3)) * .25 : 0;
      chain.fox.scale.setScalar(.45 + f * .55); chain.fox.rotation.z = (1 - f) * .12;
      chain.orb.scale.setScalar(.35 + S.sun * .95); light = .18 + S.sun * .82;
      camera.position.set(low ? 0 : 1, 5.5 * fit, 14.5 * fit); camera.lookAt(low ? 0 : 3.4, low ? -1 : 2, 0);
    }
    sun.intensity += (1.35 * light - sun.intensity) * Math.min(1, dt * 3); renderer.toneMappingExposure = .35 + sun.intensity * .45; skyMesh.material.color.setScalar(.25 + Math.min(1, sun.intensity / 1.35) * .75);
    for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.life -= dt; p.v.y -= 8 * dt; p.m.position.addScaledVector(p.v, dt); p.m.material.opacity = Math.max(0, p.life); if (p.life <= 0) { scene.remove(p.m); sparks.splice(i, 1); } }
    renderer.render(scene, camera);
  }
  fly(); requestAnimationFrame(frame);
  return api;
}
