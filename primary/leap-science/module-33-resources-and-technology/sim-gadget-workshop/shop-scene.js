/* Gadget Workshop - a 3D workshop with three corners: sorting bench, computer desk and house meters. The UI owns the lesson. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D workshop");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .65, ...o });
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  const scene = new THREE.Scene(); scene.background = C(0xf3d9b1);
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Box = (a, b, c) => new THREE.BoxGeometry(a, b, c), Cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), Ball = r => new THREE.SphereGeometry(r, 16, 12);
  const camera = new THREE.PerspectiveCamera(40, 1, .3, 200);
  scene.add(new THREE.HemisphereLight(C(0xfff6e8), C(0x7a6a5a), .85));
  const sun = new THREE.DirectionalLight(C(0xfff0d0), 1); sun.position.set(6, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 40 }); sun.shadow.bias = -.0005; scene.add(sun);
  const canvasTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); draw(x); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return { t, x }; };
  /* room */
  const floor = canvasTex(256, 256, x => { for (let i = 0; i < 8; i++) { x.fillStyle = ["#b98552", "#a97543"][i % 2]; x.fillRect(0, i * 32, 256, 31); } }); floor.t.wrapS = floor.t.wrapT = THREE.RepeatWrapping; floor.t.repeat.set(5, 5);
  mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: floor.t, roughness: .9 }), 0, 0, 0).rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(60, 20), std(0x8fc7c0, { roughness: 1 }), 0, 10, -6);
  [-9, -6, 6, 9].forEach((x, i) => { mesh(Box(2.4, .15, .8), std(0x8a5a32), x, 4 + (i % 2), -5.6); [0xe4573d, 0xffc53d, 0x3d7fe4].forEach((c, k) => mesh(k % 2 ? Cyl(.25, .25, .6) : Box(.5, .55, .4), std(c), x - .7 + k * .7, 4.4 + (i % 2), -5.6)); });
  const table = (g, w = 8, d = 4) => { mesh(Box(w, .3, d), std(0xd9a066), 0, 2, 0, g); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => mesh(Box(.3, 2, .3), std(0x8a5a32), a * (w / 2 - .3), 1, b * (d / 2 - .3), g)); };
  const groups = { bench: new THREE.Group(), desk: new THREE.Group(), home: new THREE.Group() }; Object.values(groups).forEach(g => scene.add(g));

  /* bench: a belt with two bins */
  const bench = groups.bench; table(bench);
  mesh(Box(7, .12, 1.3), std(0x33373f), 0, 2.22, -.2, bench); const rollers = Array.from({ length: 12 }, (_, i) => mesh(Cyl(.08, .08, 1.3, 10), std(0x9aa4b0, { metalness: .7, roughness: .3 }), -3.3 + i * .6, 2.3, -.2, bench)); rollers.forEach(r => r.rotation.x = Math.PI / 2);
  const bin = (x, col, label) => { mesh(Box(1.8, 1, 1.4), std(col), x, 2.65, 1.2, bench); const s = canvasTex(256, 96, c => { c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 96); c.fillStyle = "#1d2733"; c.font = "bold 40px sans-serif"; c.textAlign = "center"; c.fillText(label, 128, 62, 240); }); mesh(new THREE.PlaneGeometry(1.5, .56), new THREE.MeshBasicMaterial({ map: s.t }), x, 2.65, 1.92, bench); };
  bin(-2.5, 0x4a9d4a, opts.natural || "Natural"); bin(2.5, 0x7a62c9, opts.made || "Human-made");
  const crate = new THREE.Group(); bench.add(crate); mesh(Box(1, .8, .9), std(0xe8c07a), 0, 0, 0, crate); mesh(Box(1.06, .14, .96), std(0xb07c3a), 0, .2, 0, crate); crate.position.set(0, 2.75, -.2);

  /* desk: computer parts appear as they are plugged in */
  const desk = groups.desk; table(desk);
  const parts = {};
  const part = id => { const g = new THREE.Group(); desk.add(g); g.visible = false; parts[id] = g; const slot = canvasTex(64, 64, () => {}); void slot; return g; };
  const screen = canvasTex(512, 300, () => {});
  { const g = part("monitor"); mesh(Box(3, 1.9, .18), std(0x2a2f3a), 0, 3.6, -1.1, g); mesh(new THREE.PlaneGeometry(2.76, 1.66), new THREE.MeshBasicMaterial({ map: screen.t }), 0, 3.6, -1.0, g); mesh(Box(.3, .6, .2), std(0x2a2f3a), 0, 2.45, -1.15, g); mesh(Box(1.2, .1, .6), std(0x2a2f3a), 0, 2.2, -1.1, g); }
  { const g = part("tower"); mesh(Box(1, 2, 1.6), std(0x3d4657, { metalness: .4 }), -3, 3.15, -.6, g); mesh(Ball(.07), new THREE.MeshBasicMaterial({ color: C(0x4dff88) }), -3, 3.8, .22, g); for (let i = 0; i < 4; i++) mesh(Box(.6, .05, .05), std(0x171b22), -3, 2.6 + i * .15, .22, g); }
  { const g = part("keyboard"); mesh(Box(2.8, .14, 1), std(0xe9edf3), -.2, 2.24, .8, g); for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) mesh(Box(.19, .1, .2), std(0x55606f), -1.37 + k * .26, 2.34, .52 + r * .27, g); }
  { const g = part("mouse"); const m = mesh(Ball(.3), std(0xe9edf3), 1.9, 2.25, .85, g); m.scale.set(.85, .6, 1.3); mesh(Box(.05, .08, .2), std(0x55606f), 1.9, 2.44, .65, g); }
  { const g = part("speaker"); [2.3, 3.3].forEach(x => { mesh(Box(.7, 1.2, .6), std(0x2a2f3a), x, 2.75, -.9, g); mesh(Cyl(.24, .24, .06), std(0x9aa4b0), x, 2.65, -.58, g).rotation.x = Math.PI / 2; }); }
  const ghosts = Object.entries({ monitor: [0, 2.2, -1.1], tower: [-3, 2.2, -.6], keyboard: [-.2, 2.2, .8], mouse: [1.9, 2.2, .85], speaker: [2.8, 2.2, -.9] }).map(([id, p]) => { const r = mesh(new THREE.TorusGeometry(.45, .05, 8, 32), new THREE.MeshBasicMaterial({ color: C(0xfff27a) }), ...p, desk); r.rotation.x = Math.PI / 2; r.position.y = 2.18; return { id, r }; });
  const notes = [0, 1, 2].map(i => mesh(Ball(.12), new THREE.MeshBasicMaterial({ color: C(0xff5fa2) }), 2.8, 3.4, -.8, desk)); let noisy = 0;
  function write(text) { const x = screen.x; x.fillStyle = "#163a63"; x.fillRect(0, 0, 512, 300); x.fillStyle = "#9fe8ff"; x.textAlign = "center"; x.font = `bold ${text.length > 8 ? 60 : 90}px sans-serif`; x.fillText(text, 256, 180, 480); screen.t.needsUpdate = true; }
  write("");

  /* home: a cut-away house with a water tank, a battery, a tap and a lamp */
  const home = groups.home;
  mesh(Box(8, .2, 4), std(0xc9b79c), 0, .3, 0, home); mesh(Box(8, 4, .2), std(0xfbe3c0), 0, 2.4, -1.9, home); const roof = mesh(new THREE.ConeGeometry(6, 1.8, 4), std(0xc4553f), 0, 5.4, -1, home); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, .45);
  const tankShell = mesh(Cyl(1, 1, 3), std(0xcfe8f5, { transparent: true, opacity: .3, depthWrite: false }), -2.8, 1.9, 0, home); tankShell.castShadow = false;
  const water = mesh(Cyl(.92, .92, 1), std(0x2f9fe8, { roughness: .15 }), -2.8, 1.9, 0, home);
  mesh(Box(1.2, 3, .9), std(0x333a47), 2.9, 1.9, 0, home); const charge = mesh(Box(.9, 1, .1), new THREE.MeshBasicMaterial({ color: C(0x6fe35a) }), 2.9, 1.9, .5, home);
  mesh(Box(1.4, 1, .9), std(0xffffff), -.7, .9, 0, home); mesh(Cyl(.08, .08, .7), std(0x9aa4b0, { metalness: .8 }), -.7, 1.7, -.2, home); mesh(Box(.1, .1, .5), std(0x9aa4b0, { metalness: .8 }), -.7, 2.05, 0, home);
  const drips = [0, 1, 2, 3, 4].map(() => mesh(Ball(.07), std(0x2f9fe8), -.7, 1.9, .22, home));
  mesh(Cyl(.02, .02, 1.2, 6), std(0x222831), 1, 3.8, -.4, home); const bulb = mesh(Ball(.32), new THREE.MeshBasicMaterial({ color: C(0xffe36b) }), 1, 3, -.4, home); const glow = new THREE.PointLight(C(0xffd36b), 1, 7); glow.position.set(1, 3, .2); home.add(glow);
  const jar = mesh(Cyl(.3, .3, .6), std(0xbfe8ff, { transparent: true, opacity: .55 }), 1.1, .7, .9, home);
  const pencils = [0xe4573d, 0xffc53d, 0x4a9d4a].map((c, i) => mesh(Cyl(.04, .04, .8, 6), std(c), 1 + i * .1, 1.1, .9, home)); void jar;

  const S = { mode: "bench", crate: 0, crateTo: 0, tank: 1, tankTo: 1, power: 1, powerTo: 1, tap: true, lamp: true, yaw: 0, keys: {}, t: 0, pop: {} };
  const api = {
    mode(m) { S.mode = m; Object.entries(groups).forEach(([k, g]) => g.visible = k === m); S.yaw = 0; },
    item() { S.crate = 0; S.crateTo = 0; crate.position.set(-3.6, 2.75, -.2); },
    drop(side) { S.crateTo = side === "natural" ? -2.5 : 2.5; S.crate = 1; },
    plug(id) { if (parts[id]) { parts[id].visible = true; S.pop[id] = 0; } },
    unplug() { Object.values(parts).forEach(p => p.visible = false); write(""); },
    screen: write,
    sound() { noisy = 2.5; },
    house(o) { if ("water" in o) S.tankTo = o.water; if ("power" in o) S.powerTo = o.power; if ("tap" in o) S.tap = o.tap; if ("lamp" in o) S.lamp = o.lamp; if ("reuse" in o) pencils.forEach(p => p.visible = o.reuse); },
    hold(k, on) { S.keys[k] = on; },
  };
  const map = { ArrowLeft: "b", a: "b", ArrowRight: "f", d: "f" };
  addEventListener("keydown", e => { if (e.target.closest?.("input,textarea,select")) return; const k = map[e.key]; if (k) { e.preventDefault(); S.keys[k] = true; } if (e.code === "Space" && !e.target.closest?.("button")) { e.preventDefault(); opts.onSpace?.(); } });
  addEventListener("keyup", e => { const k = map[e.key]; if (k) S.keys[k] = false; });
  new ResizeObserver(() => { const w = host.clientWidth || 800, h = host.clientHeight || 450; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; S.t += dt; const k = 1 - Math.pow(.02, dt);
    S.yaw = Math.max(-.7, Math.min(.7, S.yaw + ((S.keys.f ? 1 : 0) - (S.keys.b ? 1 : 0)) * dt));
    const sway = reduced() ? 0 : Math.sin(S.t * .4) * .05, a = S.yaw + sway;
    if (S.crate) { crate.position.x += (S.crateTo - crate.position.x) * k; crate.position.z += (1.2 - crate.position.z) * k; crate.position.y += (3.35 - crate.position.y) * k; }
    else { crate.position.x += (0 - crate.position.x) * k; crate.position.y = 2.75; crate.position.z = -.2; }
    if (!reduced()) rollers.forEach(r => r.rotation.y += dt * 2);
    Object.entries(S.pop).forEach(([id, t]) => { const n = Math.min(1, t + dt * 2.5); S.pop[id] = n; parts[id].position.y = (1 - n) * (1 - n) * 2.5; });
    ghosts.forEach(g => { g.r.visible = !parts[g.id].visible; g.r.scale.setScalar(1 + (reduced() ? 0 : Math.sin(S.t * 4) * .08)); });
    noisy = Math.max(0, noisy - dt); notes.forEach((n, i) => { const q = (S.t + i / 3) % 1; n.visible = noisy > 0; n.position.set(2.8 + Math.sin(q * 6 + i) * .4, 3.3 + q * 1.3, -.7); });
    S.tank += (S.tankTo - S.tank) * k; S.power += (S.powerTo - S.power) * k;
    water.scale.y = Math.max(.02, 2.9 * S.tank); water.position.y = .45 + water.scale.y / 2;
    charge.scale.y = Math.max(.02, 2.7 * S.power); charge.position.y = .55 + charge.scale.y / 2;
    drips.forEach((d, i) => { const q = (S.t * 1.6 + i / 5) % 1; d.visible = S.tap && !reduced(); d.position.y = 1.95 - q * .55; });
    bulb.material.color.copy(C(S.lamp ? 0xffe36b : 0x8a8577)); glow.intensity = S.lamp ? 1 : 0;
    const low = camera.aspect < 1, r = low ? 25 : 16, look = low ? [0, -.8, 0] : [2.4, 2.4, 0];
    camera.position.set(look[0] + Math.sin(a) * r, low ? 9 : 7.5, Math.cos(a) * r); camera.lookAt(...look);
    renderer.render(scene, camera);
  }
  api.mode("bench"); requestAnimationFrame(frame);
  return api;
}
