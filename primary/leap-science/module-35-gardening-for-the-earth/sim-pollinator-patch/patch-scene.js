/* Pollinator Patch - a garden bed that fills with flowers and visitors, a compost bin and weeds to pull. The UI owns the lesson. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D garden");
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
  mesh(Box(60, 1, 40), std(0x6fbf4f, { roughness: 1 }), 0, -.5, -4);
  for (let i = 0; i < 26; i++) { const x = -19 + i * 1.5; mesh(Box(.35, 2.2, .2), std(0xd8b48a), x, 1.1, -10); }
  mesh(Box(40, .25, .15), std(0xd8b48a), 0, 1.6, -9.9);
  const soil = mesh(Box(11, .5, 6), std(0x8a5a32, { roughness: 1 }), 0, .1, 0);
  const dryC = C(0xb8905f), wetC = C(0x5a3a1f);
  const mulch = new THREE.Group(); scene.add(mulch); mulch.visible = false;
  for (let i = 0; i < 160; i++) { const m = mesh(Box(.35, .06, .15), std([0xc9a35a, 0xa87b3f, 0xdcc07a][i % 3]), -5.3 + (i * 37 % 107) / 10, .39, -2.8 + (i * 53 % 57) / 10, mulch); m.rotation.y = i; m.castShadow = false; }
  /* flowers */
  const SPOTS = [[-4, -1.4], [0, -1.4], [4, -1.4], [-4, 1.4], [0, 1.4], [4, 1.4]];
  const COL = { crocus: 0x8a5ad6, lavender: 0x7a6ae0, sunflower: 0xffc61a, cosmos: 0xf0569a, aster: 0x4f8ff0, clover: 0xffffff };
  let plants = [];
  const flower = (kind, i) => { const g = new THREE.Group(); g.position.set(SPOTS[i][0], .35, SPOTS[i][1]); g.userData.g = .2;
    if (kind === "gravel") for (let n = 0; n < 9; n++) mesh(Ball(.22), std(0x9aa0a8), (n % 3 - 1) * .45, .1, (Math.floor(n / 3) - 1) * .45, g);
    else for (let n = 0; n < 3; n++) { const x = (n - 1) * .55, h = 1 + (n === 1 ? .45 : 0); mesh(Cyl(.06, .08, h, 6), std(0x2f8a46), x, h / 2, 0, g); const leaf = mesh(Ball(.22), std(0x3f9a46), x + .2, h * .4, 0, g); leaf.scale.set(1.3, .3, .7);
      if (kind === "fake") { mesh(Box(.5, .5, .5), std(0xd9d9e8, { metalness: .6, roughness: .2 }), x, h + .2, 0, g); continue; }
      const head = new THREE.Group(); head.position.set(x, h + .1, 0); head.rotation.x = .5; g.add(head);
      for (let p = 0; p < 8; p++) { const a = p / 8 * Math.PI * 2; const pet = mesh(Ball(.17), std(COL[kind]), Math.cos(a) * .3, 0, Math.sin(a) * .3, head); pet.scale.set(1.2, .35, .8); pet.rotation.y = -a; }
      mesh(Ball(.17), std(kind === "sunflower" ? 0x5a3a1f : 0xffd23a), 0, .05, 0, head); }
    scene.add(g); return g; };
  /* visitors */
  const bug = i => { const g = new THREE.Group(); if (i % 3 === 2) { [-1, 1].forEach(s => { const w = mesh(Ball(.22), std([0xff8c3a, 0x4fb0ff][i % 2]), 0, 0, s * .2, g); w.scale.set(1, .12, 1); w.userData.s = s; }); const b = mesh(Ball(.07), std(0x222222), 0, 0, 0, g); b.scale.x = 3; }
    else { const b = mesh(Ball(.17), std(0xffc61a), 0, 0, 0, g); b.scale.x = 1.4; mesh(new THREE.TorusGeometry(.165, .04, 6, 16), std(0x222222), 0, 0, 0, g).rotation.y = Math.PI / 2; [-1, 1].forEach(s => { const w = mesh(Ball(.14), std(0xeaf6ff, { transparent: true, opacity: .75 }), 0, .16, s * .12, g); w.scale.set(1, .15, .8); w.userData.s = s; }); }
    scene.add(g); return g; };
  const bugs = Array.from({ length: 14 }, (_, i) => bug(i));
  /* weeds */
  const WEEDS = [[-2, .1], [2, -.1], [-5, 2.2], [5, -2.3]].map(([x, z], i) => { const g = new THREE.Group(); for (let n = 0; n < 7; n++) { const b = mesh(Cone(.09, .9 + (n % 3) * .2, 5), std(0x9ab82f), Math.cos(n) * .2, .45, Math.sin(n) * .2, g); b.rotation.z = Math.cos(n) * .45; b.rotation.x = Math.sin(n) * .45; } g.position.set(x, .35, z); g.userData.id = "w" + i; g.visible = false; scene.add(g); return g; });
  /* compost bin */
  const bin = new THREE.Group(); bin.position.set(0, 0, 7); scene.add(bin); bin.visible = false;
  [[-1.6, 0], [1.6, 0]].forEach(([x]) => mesh(Box(.2, 2.4, 2.8), std(0x9a6a3a), x, 1.2, 0, bin)); mesh(Box(3.4, 2.4, .2), std(0x8a5a32), 0, 1.2, -1.4, bin); mesh(Box(3.4, .7, .2), std(0x9a6a3a), 0, .35, 1.4, bin);
  const pile = new THREE.Group(); bin.add(pile);
  const newSoil = mesh(Box(2.9, 1.2, 2.5), std(0x4a2f18, { roughness: 1 }), 0, .6, 0, bin); newSoil.visible = false;
  const worms = Array.from({ length: 5 }, (_, i) => { const w = mesh(new THREE.TorusGeometry(.25, .06, 6, 16, 4), std(0xe88a8a), -1 + i * .5, 1.3, .3 + (i % 2) * .5, bin); w.rotation.x = -Math.PI / 2; w.visible = false; return w; });
  const drops = Array.from({ length: 60 }, (_, i) => { const d = mesh(Ball(.06), std(0x3fa8ff), 0, -9, 0); d.castShadow = false; return d; });

  const S = { mode: "garden", wet: .3, wetTo: .3, bugs: 0, rain: 0, yaw: 0, keys: {}, t: 0, gone: {} };
  const api = {
    mode(m) { S.mode = m; S.yaw = 0; bin.visible = m === "compost"; },
    plants(list) { plants.forEach(p => scene.remove(p.g)); plants = []; list.forEach(k => api.plant(k)); },
    plant(k) { const i = plants.length; if (i < 6) plants.push({ k, g: flower(k, i) }); },
    bugs(n) { S.bugs = n; },
    soil(wet, m) { S.wetTo = wet; mulch.visible = !!m; },
    water() { S.rain = 2; S.wetTo = 1; },
    weeds(on) { S.gone = {}; WEEDS.forEach(w => { w.visible = on; w.position.y = .35; w.scale.setScalar(1); }); },
    pull(id) { S.gone[id] = 1; },
    compost(kind) { const n = pile.children.length; const col = { apple: 0xd9372f, leaf: 0xc9872f, peel: 0xffd23a, card: 0xb89466, egg: 0xf4ead8, grass: 0x6fbf4f }[kind] || 0x888888; const m = mesh(kind === "card" ? Box(.9, .1, .7) : Ball(.38), std(col), (n % 3 - 1) * .8, 4, (Math.floor(n / 3) % 2) * .7 - .3, pile); m.userData.y = .4 + Math.floor(n / 3) * .42; },
    worms(on) { worms.forEach(w => w.visible = on); },
    rot() { S.rot = 1; newSoil.visible = true; newSoil.scale.y = .05; },
    reset() { pile.children.slice().forEach(c => pile.remove(c)); S.rot = 0; newSoil.visible = false; api.worms(false); api.weeds(false); },
    hold(k, on) { S.keys[k] = on; },
  };
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  cvs.addEventListener("click", e => { const r = cvs.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, camera);
    let best = null, d = .9; WEEDS.filter(w => w.visible && !S.gone[w.userData.id]).forEach(w => { const x = ray.ray.distanceToPoint(w.position.clone().setY(.8)); if (x < d) { d = x; best = w.userData.id; } }); if (best) opts.onPick?.(best); });
  const map = { ArrowLeft: "b", a: "b", ArrowRight: "f", d: "f" };
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; const k = map[e.key]; if (k) { e.preventDefault(); S.keys[k] = true; } if (e.code === "Space" && !e.target.closest?.("button")) { e.preventDefault(); opts.onSpace?.(); } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!reduced()) S.t += dt; const k = 1 - Math.pow(.1, dt);
    S.yaw = Math.max(-.6, Math.min(.6, S.yaw + ((S.keys.f ? 1 : 0) - (S.keys.b ? 1 : 0)) * dt));
    S.wet += (S.wetTo - S.wet) * k; soil.material.color.copy(dryC).lerp(wetC, S.wet);
    plants.forEach((p, i) => { p.g.userData.g += (1 - p.g.userData.g) * k; p.g.scale.setScalar(p.g.userData.g); p.g.rotation.z = Math.sin(S.t * 1.4 + i) * .04; });
    const hosts = plants.filter(p => p.k !== "gravel" && p.k !== "fake");
    bugs.forEach((b, i) => { b.visible = i < S.bugs && hosts.length > 0; if (!b.visible) return; const h = hosts[i % hosts.length].g.position, a = S.t * (.8 + (i % 4) * .2) + i * 2.1; const r = .7 + (i % 3) * .45; b.position.set(h.x + Math.cos(a) * r, 2.1 + Math.sin(a * 2.3) * .35 + (i % 2) * .4, h.z + Math.sin(a) * r); b.rotation.y = -a - Math.PI / 2; b.children.forEach(w => { if (w.userData.s) w.rotation.x = w.userData.s * (.3 + Math.sin(S.t * (i % 3 === 2 ? 9 : 40)) * .7) * (reduced() ? 0 : 1); }); });
    WEEDS.forEach(w => { if (w.visible && S.gone[w.userData.id]) { w.position.y += dt * 4; w.scale.multiplyScalar(1 - dt * 2.2); if (w.scale.x < .1) w.visible = false; } });
    pile.children.forEach(m => { m.position.y += (m.userData.y - m.position.y) * (1 - Math.pow(.01, dt)); });
    if (S.rot) { newSoil.scale.y = Math.min(1, newSoil.scale.y + dt * .5); newSoil.position.y = newSoil.scale.y * .6; pile.children.forEach(m => m.scale.multiplyScalar(1 - dt * .9)); }
    worms.forEach((w, i) => { w.rotation.z = S.t * 1.5 + i; w.position.y = (S.rot ? 1.3 : .5 + Math.floor((pile.children.length - 1) / 3) * .42 + .35); });
    if (S.rain > 0) S.rain -= dt;
    drops.forEach((d, i) => { if (S.rain <= 0 || reduced()) { d.position.y = -9; return; } const q = (S.t * 1.8 + i * .173) % 1; d.position.set(-5 + (i * 41 % 100) / 10, 4 - q * 3.6, -2.6 + (i * 29 % 52) / 10); });
    const low = camera.aspect < 1, cp = S.mode === "compost", look = cp ? (low ? [0, -.6, 7] : [2, 1, 7]) : (low ? [0, -1.6, 0] : [3.6, .4, 0]), r = cp ? (low ? 13 : 8.5) : (low ? 24 : 14.5);
    const a = S.yaw + (reduced() ? 0 : Math.sin(S.t * .3) * .05);
    camera.position.set(look[0] + Math.sin(a) * r, look[1] + (cp ? 4.5 : low ? 14 : 7.5), look[2] + Math.cos(a) * r); camera.lookAt(...look);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return api;
}
