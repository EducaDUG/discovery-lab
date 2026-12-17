/* Night Tracker - a snowy forest at night explored ON FOOT with a lantern
   (arrows walk/turn, Space jumps). Display + movement only; game logic is in night-ui.js. */
import { loadThree, loadModel, cloneModel } from "../../../../engine/game/assets.js?v=25";

const KID = new URL("../../../../engine/game/models/kenney-platformer/character.glb", import.meta.url).href;
const photo = id => new URL("./photos/" + id + ".jpg", import.meta.url).href;

export const SPOTS = {
  start: [0, 6],
  rabbit: [-10, -6], deer: [8, -10], fox: [-14, 8], duck: [14, 4], bear: [2, -20],           // trail starts
  owl: [-24, -22], dog: [24, -16], bat: [28, 16],                                            // sense hunts
  wolf: [-28, 14], firefly: [-10, 28], bee: [12, 28],                                        // signals
  den: [0, -38],
};
export const TRAIL_END = { rabbit: [-22, -12], deer: [20, -26], fox: [-32, -2], duck: [30, 0], bear: [-10, -32] };
export const HIDE = { owl: [-36, -30], dog: [38, -26], bat: [40, 26] };
const R = 52;

export async function initScene(view, cb = {}) {
  let THREE;
  try { THREE = await loadThree(); } catch (e) { return null; }
  try { const c = document.createElement("canvas"); if (!(c.getContext("webgl2") || c.getContext("webgl"))) return null; } catch (e) { return null; }
  const reduced = cb.reduced || (() => false);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
  renderer.domElement.tabIndex = 0;
  view.prepend(renderer.domElement);
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const scene = new THREE.Scene(); scene.background = C(0x131b3f); scene.fog = new THREE.FogExp2(C(0x1b2550).getHex(), .017);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, 600);
  const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  const glowTex = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(.35, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const glow = (color, s, x, y, z, parent = scene) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(color), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.set(s, s, 1); sp.position.set(x, y, z); parent.add(sp); return sp; };

  const hemi = new THREE.HemisphereLight(C(0x9db8ff), C(0x2a3358), .75); scene.add(hemi);
  const moonL = new THREE.DirectionalLight(C(0xcfdcff), .8); moonL.position.set(-30, 45, 20); moonL.castShadow = true;
  moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 140 }); scene.add(moonL);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 24), new THREE.MeshBasicMaterial({ color: C(0xfff4cf), fog: false })); moon.position.set(-90, 90, -200); scene.add(moon); glow(0x9bb0ff, 60, -90, 90, -200);

  const snowTex = tex(256, 256, (g, w, h) => { g.fillStyle = "#dfe8ff"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? "#ffffff" : "#c3d0f2"; g.globalAlpha = rnd(.2, .8); g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 3), rnd(1, 3)); } });
  snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping; snowTex.repeat.set(26, 26);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(110, 64), new THREE.MeshStandardMaterial({ map: snowTex, roughness: .92 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, h = rnd(6, 16); const m = new THREE.Mesh(new THREE.ConeGeometry(rnd(14, 24), h, 7), new THREE.MeshStandardMaterial({ color: C(0x8d9bd1), flatShading: true })); m.position.set(Math.cos(a) * rnd(92, 108), h / 2 - 1, Math.sin(a) * rnd(92, 108)); scene.add(m); }

  /* snowy pines, kept off the paths between camp and each spot */
  const obstacles = [];
  const nearPath = (x, z) => { const seg = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
    return Object.values(SPOTS).some(([a, b]) => seg(0, 6, a, b) < 3.6) || Object.entries(TRAIL_END).some(([k, [a, b]]) => seg(...SPOTS[k], a, b) < 3.6) || Object.entries(HIDE).some(([k, [a, b]]) => seg(...SPOTS[k], a, b) < 3.6); };
  const trunkG = new THREE.CylinderGeometry(.28, .38, 1.4, 7), trunkM = new THREE.MeshStandardMaterial({ color: C(0x4a3226) });
  const leafM = new THREE.MeshStandardMaterial({ color: C(0x1d5a4c), flatShading: true }), capM = new THREE.MeshStandardMaterial({ color: C(0xeef3ff), flatShading: true });
  const pine = (x, z, s) => { const g = new THREE.Group(), t = new THREE.Mesh(trunkG, trunkM); t.position.y = .7; g.add(t);
    [[1.9, 2.2, 1.9], [1.5, 1.9, 3.1], [1.05, 1.6, 4.2]].forEach(([r, h, y]) => { const l = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), leafM); l.position.y = y; l.castShadow = true; g.add(l); const c = new THREE.Mesh(new THREE.ConeGeometry(r * .55, h * .45, 9), capM); c.position.y = y + h * .3; g.add(c); });
    g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g); obstacles.push([x, z, .55 * s]); };
  for (let i = 0, n = 0; i < 900 && n < 120; i++) { const a = rnd(0, 6.283), r = rnd(9, 70), x = Math.cos(a) * r, z = Math.sin(a) * r; if (nearPath(x, z) || obstacles.some(o => Math.hypot(o[0] - x, o[1] - z) < 3.4)) continue; pine(x, z, rnd(.8, 1.5)); n++; }
  const rockM = new THREE.MeshStandardMaterial({ color: C(0x66708f), flatShading: true });
  for (let i = 0, n = 0; i < 200 && n < 26; i++) { const x = rnd(-45, 45), z = rnd(-45, 40); if (nearPath(x, z)) continue; const r = rnd(.4, 1); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockM); m.position.set(x, r * .4, z); m.castShadow = true; scene.add(m); obstacles.push([x, z, r * .8]); n++; }

  /* camp fire at the start */
  const fire = new THREE.Group(); fire.position.set(3.4, 0, 8); scene.add(fire);
  for (let i = 0; i < 5; i++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 1.3, 6), trunkM); lg.rotation.set(Math.PI / 2, 0, i * 1.26); lg.position.y = .15; fire.add(lg); }
  const flame = glow(0xff9a2e, 2.6, 0, .9, 0, fire), flame2 = glow(0xffe08a, 1.3, 0, .7, 0, fire);
  const fireL = new THREE.PointLight(C(0xff8a3c), 1.6, 16, 2); fireL.position.set(0, 1.4, 0); fire.add(fireL);
  obstacles.push([3.4, 8, .9]);

  /* footprints */
  const pawTex = kind => tex(128, 128, g => { g.fillStyle = "#3a4a86"; const el = (x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
    if (kind === "rabbit") { el(40, 36, 15, 32, -.15); el(88, 36, 15, 32, .15); el(56, 92, 11, 12); el(74, 112, 11, 12); }
    else if (kind === "deer") { el(47, 64, 17, 48, -.18); el(81, 64, 17, 48, .18); }
    else if (kind === "fox") { el(64, 88, 26, 22); el(30, 56, 12, 17, -.4); el(50, 30, 12, 18); el(80, 30, 12, 18); el(100, 56, 12, 17, .4); [[24, 32], [48, 6], [82, 6], [106, 32]].forEach(([x, y]) => el(x, y, 3, 7)); }
    else if (kind === "duck") { g.beginPath(); g.moveTo(64, 118); g.lineTo(8, 34); g.quadraticCurveTo(40, 52, 64, 8); g.quadraticCurveTo(88, 52, 120, 34); g.closePath(); g.fill(); }
    else { el(64, 82, 44, 34); [[20, 44], [40, 24], [64, 16], [88, 24], [108, 44]].forEach(([x, y]) => { el(x, y, 11, 13); el(x, y - 17, 3, 6); }); } });
  const SIZE = { rabbit: .8, deer: 1, fox: .85, duck: .95, bear: 1.5 };
  const beacons = {};
  const beacon = (id, x, z, color) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 2.6, 8), trunkM); pole.position.set(2, 1.3, 0); g.add(pole);
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(.34), new THREE.MeshBasicMaterial({ color: C(color) })); lamp.position.set(2, 2.8, 0); g.add(lamp);
    glow(color, 2, 2, 2.8, 0, g);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2, 40), new THREE.MeshBasicMaterial({ color: C(color), transparent: true, opacity: .6, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; g.add(ring);
    beacons[id] = { g, lamp, ring }; };
  const BC = { rabbit: 0xffd23f, deer: 0xffd23f, fox: 0xffd23f, duck: 0xffd23f, bear: 0xffd23f, owl: 0x6ee7ff, dog: 0x6ee7ff, bat: 0x6ee7ff, wolf: 0xff8ad8, firefly: 0xff8ad8, bee: 0xff8ad8, den: 0x8dff6a };
  Object.entries(BC).forEach(([id, c]) => beacon(id, SPOTS[id][0], SPOTS[id][1], c));

  const loader = new THREE.TextureLoader();
  const card = (img, x, z, s = 2.8) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const t = loader.load(img); t.encoding = THREE.sRGBEncoding;
    const back = new THREE.Sprite(new THREE.SpriteMaterial({ color: C(0xfff1c2), fog: false })); back.scale.set(s + .25, s + .25, 1); back.position.y = s / 2 + 2.1; g.add(back);
    const pic = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthTest: false })); pic.scale.set(s, s, 1); pic.position.y = s / 2 + 2.1; pic.renderOrder = 2; g.add(pic);
    back.renderOrder = 1; back.material.depthTest = false; return g; };

  const prints = {};
  Object.entries(TRAIL_END).forEach(([id, [ex, ez]]) => { const [sx, sz] = SPOTS[id], dx = ex - sx, dz = ez - sz, len = Math.hypot(dx, dz), n = Math.floor(len / 1.25), ang = Math.atan2(dx, dz);
    const mat = new THREE.MeshBasicMaterial({ map: pawTex(id), transparent: true, depthWrite: false, opacity: .92 }), s = SIZE[id];
    for (let i = 2; i <= n; i++) { const t = i / (n + 1), side = i % 2 ? .38 : -.38; const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mat);
      p.position.set(sx + dx * t + Math.cos(ang) * side, .06, sz + dz * t - Math.sin(ang) * side); p.rotation.set(-Math.PI / 2, 0, ang + Math.PI); scene.add(p); }
    const end = card(photo(id), ex, ez); end.visible = false; prints[id] = end; });
  const hidden = {};
  const HIMG = { owl: null, dog: null, bat: null };
  Object.keys(HIMG).forEach(id => { const [x, z] = HIDE[id]; const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const body = new THREE.Mesh(new THREE.SphereGeometry(.55, 16, 12), new THREE.MeshStandardMaterial({ color: C(id === "owl" ? 0x8a7a6a : id === "dog" ? 0xf1ead8 : 0xd9c27a), emissive: C(0x332a18) }));
    if (id === "dog") body.scale.set(1.8, .35, .45); else body.scale.set(1, .8, 1.2); body.position.y = .45; g.add(body);
    if (id === "owl") [-.22, .22].forEach(e => { const ear = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), body.material); ear.position.set(e, .95, .2); g.add(ear); });
    if (id === "dog") [-1, 1].forEach(e => { const k = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), body.material); k.position.set(e, .45, 0); g.add(k); });
    if (id === "bat") [-1, 1].forEach(e => { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .8), new THREE.MeshStandardMaterial({ color: C(0xc9b27a), side: THREE.DoubleSide })); w.position.set(e * .8, .7, 0); g.add(w); });
    g.visible = false; hidden[id] = g; });
  card(photo("wolf"), SPOTS.wolf[0] - 2.6, SPOTS.wolf[1] - 1.5);
  card(photo("firefly"), SPOTS.firefly[0] - 2.6, SPOTS.firefly[1] + 1);
  card(photo("bee"), SPOTS.bee[0] + 2.8, SPOTS.bee[1] + 1);
  const den = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 12, 0, 6.283, 0, 1.57), capM); den.position.set(0, 0, -41.5); scene.add(den); obstacles.push([0, -41.5, 3]);

  const flies = []; for (let i = 0; i < 26; i++) flies.push(glow(0xd8ff6a, .5, SPOTS.firefly[0] + rnd(-5, 5), rnd(.6, 3), SPOTS.firefly[1] + rnd(-5, 5)));
  const SN = reduced() ? 250 : 1100, sp = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) sp.set([rnd(-55, 55), rnd(0, 26), rnd(-55, 55)], i * 3);
  const snowG = new THREE.BufferGeometry(); snowG.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(snowG, new THREE.PointsMaterial({ color: C(0xffffff), size: .16, map: glowTex, transparent: true, depthWrite: false })));
  const st = new Float32Array(600 * 3); for (let i = 0; i < 600; i++) { const a = rnd(0, 6.283), e = rnd(.12, 1.4); st.set([Math.cos(a) * Math.cos(e) * 320, Math.sin(e) * 320, Math.sin(a) * Math.cos(e) * 320], i * 3); }
  const starG = new THREE.BufferGeometry(); starG.setAttribute("position", new THREE.BufferAttribute(st, 3)); scene.add(new THREE.Points(starG, new THREE.PointsMaterial({ color: C(0xffffff), size: 1.6, fog: false })));

  /* the explorer and the lantern */
  const kid = new THREE.Group(); scene.add(kid); kid.position.set(SPOTS.start[0], 0, SPOTS.start[1]);
  let model = null;
  loadModel(KID).then(m => { model = cloneModel(m); const box = new THREE.Box3().setFromObject(model.root); model.root.scale.setScalar(2 / (box.max.y - box.min.y || 1)); kid.add(model.root); model.play("idle"); })
    .catch(() => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.45, .55, 1.7, 10), new THREE.MeshStandardMaterial({ color: C(0xe2532c) })); b.position.y = .85; kid.add(b); });
  const lantern = new THREE.PointLight(C(0xffc873), .8, 18, 1.6); lantern.position.set(.8, 1.9, .8); kid.add(lantern); glow(0xffc873, .7, .75, 1.15, .45, kid);

  const waves = [];
  const wave = (x, z, color, max = 14) => { const m = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 48), new THREE.MeshBasicMaterial({ color: C(color), transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .2, z); scene.add(m); waves.push({ m, t: 0, max }); };
  const trail = []; const scent = (id) => { const [x, z] = HIDE[id], px = kid.position.x, pz = kid.position.z; for (let i = 1; i < 30; i++) { const t = i / 30; const s = glow(0x8dff6a, .42, px + (x - px) * t + Math.sin(i * .9), .4, pz + (z - pz) * t + Math.cos(i * .9)); trail.push({ s, life: 5 + i * .05 }); } };

  let yaw = Math.PI, vy = 0, y = 0, frozen = false, near = null, camReady = false, override = null;
  const keys = new Set();
  const onKey = e => { const k = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", " ": "jump" }[e.key]; if (!k) return;
    if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) && e.type === "keydown" && k === "jump") return;
    const r = view.getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight - 80) return;
    if (e.type === "keydown") { keys.add(k); e.preventDefault(); } else keys.delete(k); };
  addEventListener("keydown", onKey); addEventListener("keyup", onKey); addEventListener("blur", () => keys.clear());
  const pad = document.createElement("div"); pad.className = "nt-pad";
  [["left", "⬅️", "Turn left"], ["up", "⬆️", "Walk"], ["down", "⬇️", "Back"], ["right", "➡️", "Turn right"], ["jump", "⏫", "Jump"]].forEach(([k, icon, label]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = icon; b.setAttribute("aria-label", label);
    b.onpointerdown = e => { e.preventDefault(); keys.add(k); }; ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => keys.delete(k)));
    b.onclick = e => { if (e.detail === 0) { keys.add(k); setTimeout(() => keys.delete(k), 350); } }; pad.append(b); });
  view.append(pad);

  const resize = () => { const w = view.clientWidth || 640, h = view.clientHeight || 420; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(view); resize();
  const camPos = new THREE.Vector3(), look = new THREE.Vector3();
  let last = performance.now(), T = 0, anim = "idle";
  function step(dt) {
    T += dt;
    let fwd = 0, turn = 0;
    if (!frozen) { fwd = (keys.has("up") ? 1 : 0) - (keys.has("down") ? .6 : 0); turn = (keys.has("left") ? 1 : 0) - (keys.has("right") ? 1 : 0); if (keys.has("jump") && y <= 0) { vy = 7.2; cb.onJump && cb.onJump(); } }
    yaw += turn * 2.3 * dt;
    let x = kid.position.x + Math.sin(yaw) * fwd * 8 * dt, z = kid.position.z + Math.cos(yaw) * fwd * 8 * dt;
    if (y < 1) for (const [ox, oz, r] of obstacles) { const d = Math.hypot(x - ox, z - oz), m = r + .5; if (d < m && d > 0) { x = ox + (x - ox) / d * m; z = oz + (z - oz) / d * m; } }
    const rr = Math.hypot(x, z); if (rr > R) { x *= R / rr; z *= R / rr; }
    kid.position.x = x; kid.position.z = z;
    vy -= 20 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0; kid.position.y = y; kid.rotation.y = yaw;
    const want = y > .05 ? "jump" : Math.abs(fwd) > 0 ? "walk" : "idle";
    if (model) { if (want !== anim) { model.play(want); anim = want; } model.update(dt); }

    let hit = null; for (const [id, [sx, sz]] of Object.entries(SPOTS)) if (id !== "start" && Math.hypot(x - sx, z - sz) < 2.3) hit = id;
    for (const [id, [sx, sz]] of Object.entries(TRAIL_END)) if (Math.hypot(x - sx, z - sz) < 3) hit = "end:" + id;
    for (const [id, [sx, sz]] of Object.entries(HIDE)) if (Math.hypot(x - sx, z - sz) < 3) hit = "find:" + id;
    if (hit !== near) { near = hit; if (hit && !frozen) cb.onNear && cb.onNear(hit); }

    const still = reduced();
    Object.values(beacons).forEach((b, i) => { if (still) return; b.lamp.rotation.y += dt; b.ring.scale.setScalar(1 + Math.sin(T * 2 + i) * .07); });
    flame.scale.setScalar(2.6 + (still ? 0 : Math.sin(T * 5) * .18)); flame2.position.y = .7 + (still ? 0 : Math.sin(T * 4) * .08);
    flies.forEach((f, i) => { if (!still) { f.position.x += Math.sin(T + i) * dt * .5; f.position.y = 1.6 + Math.sin(T * .8 + i * 2) * 1.1; } f.material.opacity = .65 + Math.sin(T * 1.2 + i) * .3; });
    for (let i = 0; i < SN; i++) { let yy = sp[i * 3 + 1] - dt * (still ? .5 : 1.6); if (yy < 0) yy = 26; sp[i * 3 + 1] = yy; sp[i * 3] += Math.sin(T * .7 + i) * dt * .3; } snowG.attributes.position.needsUpdate = true;
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; w.m.scale.setScalar(1 + w.t / 1.6 * w.max); w.m.material.opacity = Math.max(0, 1 - w.t / 1.6); if (w.t > 1.6) { scene.remove(w.m); waves.splice(i, 1); } }
    for (let i = trail.length - 1; i >= 0; i--) { trail[i].life -= dt; trail[i].s.material.opacity = Math.min(1, trail[i].life); if (trail[i].life <= 0) { scene.remove(trail[i].s); trail.splice(i, 1); } }

    const want3 = override ? new THREE.Vector3(...override.pos) : new THREE.Vector3(x - Math.sin(yaw) * 8.5, 5 + y * .4, z - Math.cos(yaw) * 8.5);
    if (!camReady) { camPos.copy(want3); camReady = true; } else camPos.lerp(want3, 1 - Math.pow(.002, dt));
    camera.position.copy(camPos); look.set(...(override ? override.look : [x + Math.sin(yaw) * 2, 1.6 + y * .6, z + Math.cos(yaw) * 2])); camera.lookAt(look);
  }
  renderer.setAnimationLoop(() => { const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; step(dt); renderer.render(scene, camera); });

  return {
    /* stand just short of a spot, facing it */
    goTo(id) { const [x, z] = SPOTS[id] || SPOTS.start; const d = Math.hypot(x, z - 6) || 1; kid.position.set(x - x / d * 3.2, 0, z - (z - 6) / d * 3.2); yaw = Math.atan2(x - kid.position.x, z - kid.position.z); camReady = false; near = null; },
    jumpTo(x, z) { const px = kid.position.x, pz = kid.position.z; yaw = Math.atan2(x - px, z - pz); kid.position.set(x - Math.sin(yaw) * 2.4, 0, z - Math.cos(yaw) * 2.4); camReady = false; near = null; },
    reveal(id) { if (prints[id]) prints[id].visible = true; if (hidden[id]) hidden[id].visible = true; },
    wave: (id, color) => { const [x, z] = HIDE[id] || [kid.position.x, kid.position.z]; wave(x, z, color, 9); },
    ping: () => { wave(kid.position.x, kid.position.z, 0x6ee7ff, 40); hidden.bat.visible = true; glow(0x6ee7ff, 4, HIDE.bat[0], 1, HIDE.bat[1]).userData.ping = true; },
    scent, ring: (color = 0xffd23f) => wave(kid.position.x, kid.position.z, color, 8),
    freeze(v) { frozen = v; if (v) keys.clear(); },
    where: () => ({ x: kid.position.x, z: kid.position.z, yaw }),
    setCam(f) { override = f; }, step,
  };
}
