/* Material Mouse - a giant playroom. The child rolls a mouse in a ball (arrows steer, Space scans a toy or hops).
   Toys on pedestals, a water tub, two sorting boxes, and a mouse house for the design tests. Dollhouse view: open front and top. */
import { makeAnimal } from "../../module-3-how-animals-act/sim-night-tracker/night-animals.js?v=1";
import { makeMouse } from "./mouse.js?v=1";

const load = src => new Promise((ok, no) => { if (window.THREE) return ok(); const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
export const TOYS = { wood: [-4, -3], ball: [1, -8], spoon: [8, -7], marble: [11, 0], sponge: [-8, 3], duck: [3, 1] };
const TUB = { x: 8, z: 5, r: 3.2 }, BIN = { soft: [-2.5, 8.2], hard: [3.2, 8.2] }, HOUSE = { x: -12, z: -7.6 }, ROOM = { x: 13.2, zf: 11, zb: -9.2 };

export async function initScene(view, { reduced, onScan, onNear }) {
  let THREE, renderer;
  try { await load(new URL("../../../../engine/vendor/three.min.js", import.meta.url).href); THREE = window.THREE; renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch (e) { return null; }
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  view.append(renderer.domElement);
  const cv = renderer.domElement; cv.tabIndex = 0; cv.setAttribute("aria-label", "3D playroom. Arrow keys roll the mouse, Space scans a toy or hops."); cv.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
  const scene = new THREE.Scene(); scene.background = C(0xffe9c7); scene.fog = new THREE.Fog(C(0xffe9c7), 40, 90);
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 200);
  scene.add(new THREE.HemisphereLight(C(0xfff4de), C(0xc89a6a), .8));
  const sun = new THREE.DirectionalLight(C(0xfff0c8), 1.25); sun.position.set(-10, 20, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); scene.add(sun);
  const rnd = (a, b) => a + Math.random() * (b - a), mats = {};
  const M = (h, r = .7, m = 0) => mats[h + "_" + r + "_" + m] || (mats[h + "_" + r + "_" + m] = new THREE.MeshStandardMaterial({ color: C(h), roughness: r, metalness: m }));
  const add = (geo, h, x, y, z, p = scene, shadow = true) => { const m = new THREE.Mesh(geo, typeof h === "number" ? M(h) : h); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; p.add(m); return m; };
  const box = (h, x, y, z, w, ht, d, p) => add(new THREE.BoxGeometry(w, ht, d), h, x, y, z, p);
  const cyl = (h, x, y, z, r, len, p, seg = 20) => add(new THREE.CylinderGeometry(r, r, len, seg), h, x, y, z, p);
  const sph = (h, x, y, z, r, p) => add(new THREE.SphereGeometry(r, 20, 14), h, x, y, z, p);
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
  /* room */
  const floorT = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#d9a566", "#cf9a5c", "#e0ae72", "#d3a05f"][i % 4]; g.fillRect(0, i * h / 8, w, h / 8 - 3); for (let k = 0; k < 40; k++) { g.fillStyle = "#0000000f"; g.fillRect(Math.random() * w, i * h / 8 + Math.random() * h / 8, 30 + Math.random() * 70, 2); } g.fillStyle = "#7a4a1f55"; g.fillRect(0, i * h / 8 + h / 8 - 3, w, 3); } }, [4, 3]);
  const floor = box(new THREE.MeshStandardMaterial({ map: floorT, roughness: .55 }), 0, -.3, 0, 60, .6, 40); floor.castShadow = false;
  const wallT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#bfe3f5"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = "#ffffff55"; g.fillRect(x, 0, 32, h); } g.fillStyle = "#ffd23f"; for (let i = 0; i < 14; i++) { const x = (i * 83) % w, y = (i * 47) % h; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4 : 9, a = k * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } g.fillStyle = "#9a6a3b"; g.fillRect(0, h - 14, w, 14); }, [7, 2]);
  const wm = new THREE.MeshStandardMaterial({ map: wallT, roughness: .95 });
  box(wm, 0, 6.4, -10, 60, 13, .5, scene).castShadow = false; box(wm, -14.5, 6.4, 0, .5, 13, 40, scene).castShadow = false;
  const rugT = canvasTex(512, 512, (g, w, h) => { const cols = ["#e5484d", "#ffd23f", "#3b9cff", "#55b34a", "#ff8a3c"]; for (let i = 0; i < 5; i++) { g.fillStyle = cols[i]; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - i * 48, 0, 7); g.fill(); } g.fillStyle = "#fff6d5"; g.beginPath(); g.arc(w / 2, h / 2, 50, 0, 7); g.fill(); });
  const rug = add(new THREE.CircleGeometry(9, 48), new THREE.MeshStandardMaterial({ map: rugT, roughness: 1 }), -2, .02, 1, scene, false); rug.rotation.x = -Math.PI / 2;
  /* window and sun beam */
  box(0xffffff, 3, 7.5, -9.7, 6.2, 5.4, .3); box(0xbfe9ff, 3, 7.5, -9.6, 5.6, 4.8, .3);
  [[0, 0, .2, 4.8], [0, 0, 5.6, .2]].forEach(([x, y, w, h]) => box(0xffffff, 3 + x, 7.5 + y, -9.45, w, h, .2));
  const beam = add(new THREE.PlaneGeometry(6, 15), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 4, -4.5, scene, false); beam.rotation.set(-.9, 0, 0); beam.position.set(3, 5, -4);
  const motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, size: .12, transparent: true, opacity: .8, depthWrite: false })); const mp = new Float32Array(120 * 3); for (let i = 0; i < 120; i++) { mp[i * 3] = rnd(-2, 8); mp[i * 3 + 1] = rnd(.5, 9); mp[i * 3 + 2] = rnd(-9, 2); } motes.geometry.setAttribute("position", new THREE.BufferAttribute(mp, 3)); scene.add(motes);
  /* decor: alphabet blocks, shelf, crayons, lamp */
  const letter = (ch, bg) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffffdd"; g.font = "bold 90px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, w / 2, h / 2 + 6); });
  [["A", "#e5484d", -12, 6, .3], ["B", "#3b9cff", -10.2, 7.6, -.4], ["C", "#55b34a", -12.2, 8.4, .8]].forEach(([c, bg, x, z, r]) => { const b = add(new THREE.BoxGeometry(1.7, 1.7, 1.7), new THREE.MeshStandardMaterial({ map: letter(c, bg), roughness: .6 }), x, .85, z); b.rotation.y = r; });
  [[0xe5484d, 12, 8], [0x3b9cff, 12.8, 8.6], [0xffd23f, 11.2, 8.9]].forEach(([h, x, z], i) => { const c = new THREE.Group(); c.position.set(x, .3, z); c.rotation.y = i * 1.1; scene.add(c); cyl(h, 0, 0, 0, .28, 3, c, 10).rotation.z = Math.PI / 2; add(new THREE.ConeGeometry(.28, .7, 10), h, 1.8, 0, 0, c).rotation.z = -Math.PI / 2; });
  box(0x9a6a3b, -9.5, 3, -9.5, 7, .3, 1.3); box(0xb07d49, -9.5, 5.4, -9.5, 7, .3, 1.3); box(0xb07d49, -12.9, 4.2, -9.5, .3, 5.4, 1.3);
  [[-11.3, 3.5, 0xe5484d], [-10.4, 3.6, 0x3b9cff], [-9.6, 3.4, 0xffd23f], [-8.4, 3.55, 0x55b34a]].forEach(([x, y, h]) => box(h, x, y, -9.5, .7, .8, .9));
  /* tub (basin of water) */
  const tubG = new THREE.Group(); tubG.position.set(TUB.x, 0, TUB.z); scene.add(tubG);
  const wall = add(new THREE.CylinderGeometry(TUB.r + .2, TUB.r, 2.2, 40, 1, true), new THREE.MeshStandardMaterial({ color: C(0x3b9cff), roughness: .35, side: THREE.DoubleSide }), 0, 1.1, 0, tubG); cyl(0x2c7fd6, 0, .05, 0, TUB.r, .1, tubG, 40); add(new THREE.TorusGeometry(TUB.r + .2, .14, 10, 40), 0xffffff, 0, 2.2, 0, tubG).rotation.x = Math.PI / 2;
  const water = add(new THREE.CircleGeometry(TUB.r - .05, 40, 0, Math.PI * 2), new THREE.MeshStandardMaterial({ color: C(0x5bd0f2), roughness: .12, metalness: .2, transparent: true, opacity: .8 }), 0, 1.7, 0, tubG, false); water.rotation.x = -Math.PI / 2;
  const WY = 1.7 + TUB.r * 0 + 0;
  /* sorting boxes */
  const sortBox = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); box(h, 0, .15, 0, 4.2, .3, 2.6, g); [[0, 1.25], [0, -1.25]].forEach(([a, b]) => box(h, a, .8, b, 4.2, 1.2, .18, g)); [[2.0, 0], [-2.0, 0]].forEach(([a, b]) => box(h, a, .8, b, .18, 1.2, 2.6, g)); return g; };
  sortBox(BIN.soft[0], BIN.soft[1], 0x6aa8ff); sortBox(BIN.hard[0], BIN.hard[1], 0xe5484d);
  /* mouse house (window test) */
  const house = new THREE.Group(); house.position.set(HOUSE.x, 0, HOUSE.z); scene.add(house);
  box(0xf6dcb8, 0, 1.6, -1.4, 5, 3.2, .3, house); box(0xf6dcb8, -2.4, 1.6, 0, .3, 3.2, 3, house); box(0xf6dcb8, 2.4, 1.6, 0, .3, 3.2, 3, house); box(0xc98a4b, 0, .08, 0, 4.8, .16, 2.8, house);
  add(new THREE.ConeGeometry(3.7, 1.6, 4), 0xd9503f, 0, 4, -.2, house).rotation.y = Math.PI / 4;
  const friend = makeAnimal(THREE, "rabbit"); friend.scale.setScalar(.55); friend.position.set(0, .15, -.4); house.add(friend);
  const glow = new THREE.PointLight(C(0xffd98a), 0, 9); glow.position.set(0, 2.2, 0); house.add(glow);
  const paneMat = new THREE.MeshStandardMaterial({ color: C(0xbfe9ff), transparent: true, opacity: .25, roughness: .05 }), pane = add(new THREE.BoxGeometry(2.2, 1.5, .08), paneMat, 0, 2.1, 1.38, house, false);
  [[0, .78, 2.4, .1], [0, -.78, 2.4, .1]].forEach(([x, y, w, h]) => box(0x7a4a1f, x, 2.1 + y, 1.4, w, h, .14, house)); [[-1.45, 0], [1.45, 0]].forEach(([x]) => box(0x7a4a1f, x, 2.1, 1.4, .1, 1.6, .14, house));
  box(0x7a4a1f, 0, 1.95, -1.2, 1.1, 1.4, .1, house); /* back door, closed */
  const roomFront = new THREE.Group(); house.add(roomFront); /* front wall pieces around window so the inside is visible only through the pane */
  box(0xf6dcb8, 0, 3.0, 1.4, 4.6, .7, .16, house); box(0xf6dcb8, 0, .55, 1.4, 4.6, 1.1, .16, house); box(0xf6dcb8, -1.9, 2.1, 1.4, .9, 1.5, .16, house); box(0xf6dcb8, 1.9, 2.1, 1.4, .9, 1.5, .16, house);
  const blind = box(0xd9d2c4, 0, 2.1, 1.3, 2.1, 1.4, .06, house); blind.visible = false;
  /* toys */
  const toyG = {}, toyMark = {}, pads = new THREE.Group(); scene.add(pads);
  const mkToy = id => { const g = new THREE.Group();
    if (id === "wood") { box(0xd9a45f, 0, .75, 0, 1.4, 1.4, 1.4, g); box(0xc08848, 0, 1.45, 0, 1.45, .06, 1.45, g); }
    if (id === "ball") sph(0xe5484d, 0, .75, 0, .75, g);
    if (id === "spoon") { const b = sph(new THREE.MeshStandardMaterial({ color: C(0xe3e8ee), roughness: .28, metalness: .6, emissive: C(0x556070), emissiveIntensity: .35 }), 0, .45, 0, .6, g); b.scale.set(1, .45, 1.4); const h = cyl(new THREE.MeshStandardMaterial({ color: C(0xe3e8ee), roughness: .28, metalness: .6, emissive: C(0x556070), emissiveIntensity: .35 }), 0, .4, 1.5, .11, 1.8, g, 10); h.rotation.x = Math.PI / 2; }
    if (id === "marble") { sph(new THREE.MeshPhysicalMaterial({ color: C(0x7fc8ff), roughness: .04, transparent: true, opacity: .55, clearcoat: 1 }), 0, .7, 0, .62, g); sph(0xffffff, .12, .86, .1, .13, g).material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 }); }
    if (id === "sponge") { box(0xffd93d, 0, .55, 0, 1.6, 1, 1.1, g); box(0x55b34a, 0, 1.08, 0, 1.6, .12, 1.1, g); for (let i = 0; i < 12; i++) sph(0xc9a21c, rnd(-.7, .7), rnd(.3, .9), 0.56, .09, g); }
    if (id === "duck") { sph(0xffd23f, 0, .65, 0, .65, g).scale.set(1.2, .85, 1); sph(0xffd23f, .6, 1.25, 0, .4, g); add(new THREE.ConeGeometry(.16, .4, 8), 0xff8a3c, 1.05, 1.2, 0, g).rotation.z = -Math.PI / 2; [.3, -.3].forEach(z => sph(0x1b1b2e, .78, 1.38, z * .5, .06, g)); }
    return g; };
  Object.entries(TOYS).forEach(([id, [x, z]]) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); cyl(0xffffff, 0, .06, 0, 1.6, .12, g, 28); const t = mkToy(id); t.position.y = .12; g.add(t); toyG[id] = { g, t, base: [x, z] };
    const ring = add(new THREE.TorusGeometry(.5, .09, 8, 24), 0xffd23f, 0, 3.6, 0, g, false); ring.rotation.x = Math.PI / 2; toyMark[id] = ring; });
  const critter = makeAnimal(THREE, "bear"); critter.position.set(TUB.x - 4.4, 0, TUB.z - 2.2); critter.rotation.y = .7; critter.scale.setScalar(.9); scene.add(critter);
  /* the mouse in a ball */
  const me = new THREE.Group(); scene.add(me); const yaw = new THREE.Group(); me.add(yaw);
  const mouse = makeMouse(THREE); mouse.scale.setScalar(.9); mouse.position.y = .1; yaw.add(mouse);
  const shell = add(new THREE.SphereGeometry(1.45, 28, 20), new THREE.MeshPhysicalMaterial({ color: C(0xdff6ff), roughness: .05, transparent: true, opacity: .22, clearcoat: 1 }), 0, 1.45, 0, me, false);
  [0, 1, 2].forEach(i => { const r = add(new THREE.TorusGeometry(1.45, .025, 6, 36), 0xffffff, 0, 0, 0, shell, false); r.rotation.set(i * 1.05, i * .7, 0); });
  me.position.set(0, 0, 6); let heading = Math.PI, v = 0, hop = 0, hopV = 0;
  /* effects */
  const fx = [], tweens = [];
  const tween = (ms, f) => tweens.push({ t0: performance.now(), ms, f });
  const burst = (x, y, z, color = 0xffe08a, n = 22, up = 5) => { for (let i = 0; i < n; i++) { const m = add(new THREE.SphereGeometry(rnd(.05, .13), 6, 5), new THREE.MeshBasicMaterial({ color }), x, y, z, scene, false); const p = { vx: rnd(-3, 3), vy: rnd(1, up), vz: rnd(-3, 3), t: 0 }; fx.push(dt => { p.t += dt; p.vy -= 12 * dt; m.position.x += p.vx * dt; m.position.y += p.vy * dt; m.position.z += p.vz * dt; if (p.t > 1) { scene.remove(m); m.geometry.dispose(); return true; } }); } };
  const sleep = ms => new Promise(ok => setTimeout(ok, ms));
  const scanned = {}; let nearest = null, camOver = null, busy = false, goal = null;
  const setScanned = o => { Object.assign(scanned, o); Object.keys(toyMark).forEach(id => { toyMark[id].material = M(scanned[id] ? 0x55b34a : 0xffd23f); }); };
  const dist = (id) => Math.hypot(me.position.x - TOYS[id][0], me.position.z - TOYS[id][1]);
  /* actions */
  function scan(id) { const t = toyG[id]; burst(t.base[0], 1.4, t.base[1], 0xffe08a); tween(900, k => { t.t.position.y = .12 + Math.sin(k * Math.PI) * 1.2; t.t.rotation.y = k * Math.PI * 2; }); const ring = add(new THREE.TorusGeometry(1, .06, 8, 36), 0x9fe8ff, t.base[0], .3, t.base[1], scene, false); ring.rotation.x = Math.PI / 2; tween(800, k => { ring.scale.setScalar(.6 + k * 2.2); ring.material.opacity = 1 - k; ring.material.transparent = true; if (k >= 1) scene.remove(ring); }); }
  function goTo(id) { return new Promise(ok => { const [tx, tz] = TOYS[id]; const a = Math.atan2(me.position.x - tx, me.position.z - tz); const gx = tx + Math.sin(a) * 2.7, gz = tz + Math.cos(a) * 2.7, x0 = me.position.x, z0 = me.position.z, d = Math.hypot(gx - x0, gz - z0);
    busy = true; heading = Math.atan2(gx - x0, gz - z0); tween(Math.max(500, d * 130), k => { me.position.x = x0 + (gx - x0) * k; me.position.z = z0 + (gz - z0) * k; v = k < 1 ? 5 : 0; if (k >= 1) { busy = false; heading = Math.atan2(tx - gx, tz - gz); ok(); } }); }); }
  async function drop(id) { const t = toyG[id], floats = { wood: 1, ball: 1, sponge: 1, duck: 1, spoon: 0, marble: 0 }[id]; busy = true; camOver = { pos: [TUB.x - 7, 9, TUB.z + 10], look: [TUB.x, 2, TUB.z] };
    const from = new THREE.Vector3(t.base[0], 1, t.base[1]), to = new THREE.Vector3(TUB.x + rnd(-.8, .8), 6, TUB.z + rnd(-.6, .6)); scene.attach(t.t); t.t.position.copy(from);
    await new Promise(ok => tween(900, k => { t.t.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * 3, from.z + (to.z - from.z) * k); t.t.rotation.y += .2; if (k >= 1) ok(); }));
    const x = to.x, z = to.z; burst(x, WY + .2, z, 0xdff6ff, 36, 7); shake = .25;
    const y0 = 6; await new Promise(ok => tween(500, k => { t.t.position.y = y0 + (WY + (floats ? .4 : -.2) - y0) * k; if (k >= 1) ok(); }));
    if (floats) tween(4000, k => { t.t.position.y = WY + .35 + Math.sin(k * 20) * .12 * (1 - k * .3); t.t.rotation.z = Math.sin(k * 15) * .1; });
    else { tween(1400, k => { t.t.position.y = WY - .2 - k * 1.2; t.t.rotation.z = k * 1.4; }); for (let i = 0; i < 4; i++) setTimeout(() => burst(x, WY, z, 0xffffff, 6, 3), i * 300); }
    await sleep(2200); busy = false; camOver = null; return floats ? "float" : "sink"; }
  function resetToys() { Object.entries(toyG).forEach(([id, t]) => { t.g.add(t.t); t.t.position.set(0, .12, 0); t.t.rotation.set(0, 0, 0); }); fx.length = 0; clearDesign(); wetT = 0; mouse.userData.wet(0); }
  function toBin(id, side) { const t = toyG[id], [bx, bz] = BIN[side]; const from = new THREE.Vector3(); t.t.getWorldPosition(from); scene.attach(t.t); t.t.position.copy(from); const n = Object.values(toyG).filter(o => o.t.userData.inBin === side).length; t.t.userData.inBin = side;
    const tx = bx + (n % 2 ? .8 : -.8), tz = bz + (n > 1 ? .4 : -.4);
    tween(900, k => { t.t.position.set(from.x + (tx - from.x) * k, from.y + (.7 - from.y) * k + Math.sin(k * Math.PI) * 4, from.z + (tz - from.z) * k); t.t.rotation.y += .15; if (k >= 1) burst(tx, 1, tz, side === "soft" ? 0x9fc8ff : 0xff9d9d, 12, 4); }); }
  /* design tests */
  let designObjs = [], wetT = 0;
  const clearDesign = () => { designObjs.forEach(o => o.parent && o.parent.remove(o)); designObjs = []; paneMat.opacity = .25; blind.visible = false; glow.intensity = 0; friend.position.y = .15; };
  const MCOL = { plastic: 0x9fdcff, paper: 0xfff8e8, cotton: 0xf3e3c3, wood: 0xc98a4b, metal: 0xb8c2cc, glass: 0xbfe9ff, rubber: 0xe5484d };
  async function designTest(purpose, key, pass) {
    busy = true; clearDesign(); const c = MCOL[key] || 0xcccccc; camOver = purpose === "boat" ? { pos: [TUB.x - 6, 9, TUB.z + 10], look: [TUB.x, 1.5, TUB.z] } : { pos: [HOUSE.x + 4, 7, HOUSE.z + 14], look: [HOUSE.x, 2, HOUSE.z + 2] };
    if (purpose === "umbrella") {
      const x = HOUSE.x + 1, z = HOUSE.z + 5; await goTo2(x + 1.8, z + 1.6); const u = new THREE.Group(); u.position.set(x + .5, 0, z + 1.6); scene.add(u); designObjs.push(u);
      cyl(0x5a4030, 0, 2, 0, .06, 4, u, 8); const can = add(new THREE.ConeGeometry(2.1, .8, 16, 1, true), new THREE.MeshStandardMaterial({ color: C(c), roughness: .5, transparent: key === "plastic", opacity: key === "plastic" ? .6 : 1, side: THREE.DoubleSide }), 0, 4.1, 0, u); designObjs.push(can);
      const cloud = new THREE.Group(); cloud.position.set(x + .5, 8.4, z + 1.6); scene.add(cloud); designObjs.push(cloud); [[0, 0, 1.4], [1.5, -.2, 1.1], [-1.5, -.3, 1], [.6, .5, 1]].forEach(([a, b, r]) => add(new THREE.SphereGeometry(r, 14, 10), 0x8c97a8, a, b, 0, cloud, false));
      const drops = []; for (let i = 0; i < 70; i++) { const m = add(new THREE.SphereGeometry(.07, 6, 5), new THREE.MeshBasicMaterial({ color: 0x5bb8ff }), 0, 0, 0, scene, false); designObjs.push(m); drops.push({ m, x: x + .5 + rnd(-1.8, 1.8), z: z + 1.6 + rnd(-1.8, 1.8), y: rnd(2, 8.2), vx: 0, vy: rnd(-9, -6), b: 0 }); }
      let t = 0; const task = dt => { t += dt; drops.forEach(d => { d.y += d.vy * dt; d.x += d.vx * dt; if (d.b === 0 && d.y < 4.1 && Math.hypot(d.x - (x + .5), d.z - (z + 1.6)) < 1.9 && pass) { d.b = 1; d.vy = 3.5; d.vx = rnd(-3, 3); } if (d.b === 1) d.vy -= 14 * dt; if (d.y < .1) { d.y = rnd(7, 9); d.vy = rnd(-9, -6); d.vx = 0; d.b = 0; d.x = x + .5 + rnd(-1.8, 1.8); d.z = z + 1.6 + rnd(-1.8, 1.8); } d.m.position.set(d.x, d.y, d.z); });
        if (!pass) { can.material.color.lerp(C(0x6f7a8c), dt * .8); can.scale.y = Math.max(.5, 1 - t * .12); wetT = Math.min(1, t / 3.2); mouse.userData.wet(wetT); } return t > 4.2; };
      fx.push(task); await sleep(4400); if (pass) burst(x + .5, 3, z + 1.6, 0xffe08a, 20, 5); await sleep(300);
    }
    if (purpose === "boat") {
      const b = new THREE.Group(); b.position.set(TUB.x, WY + .25, TUB.z); scene.add(b); designObjs.push(b); const hullM = new THREE.MeshStandardMaterial({ color: C(c), roughness: key === "metal" ? .3 : .6, metalness: key === "metal" ? .6 : 0, transparent: key === "glass", opacity: key === "glass" ? .6 : 1 });
      box(hullM, 0, .3, 0, 2.6, .5, 1.5, b); box(hullM, 1.6, .5, 0, .9, .4, 1.1, b).rotation.y = .0; add(new THREE.ConeGeometry(.75, 1, 4), hullM, -1.7, .45, 0, b).rotation.z = Math.PI / 2;
      const ch = add(new THREE.CylinderGeometry(.35, .35, .3, 8), 0xffd23f, 0, .75, 0, b); const m2 = makeMouse(THREE); m2.scale.setScalar(.4); m2.position.set(.3, .45, 0); b.add(m2); m2.rotation.y = Math.PI / 2;
      b.position.y = 5; await new Promise(ok => tween(700, k => { b.position.y = 5 + (WY + (pass ? .35 : .1) - 5) * k; if (k >= 1) ok(); })); burst(TUB.x, WY + .2, TUB.z, 0xdff6ff, 30, 6);
      if (pass) await new Promise(ok => tween(3600, k => { b.position.y = WY + .35 + Math.sin(k * 20) * .08; b.rotation.z = Math.sin(k * 14) * .06; b.position.x = TUB.x + Math.sin(k * Math.PI * 2) * 1.6; b.position.z = TUB.z + Math.cos(k * Math.PI * 2) * .6; if (k >= 1) ok(); }));
      else { await new Promise(ok => tween(2400, k => { b.position.y = WY + .1 - k * 2.2; b.rotation.z = k * .9; if (k >= 1) ok(); })); for (let i = 0; i < 4; i++) setTimeout(() => burst(TUB.x, WY, TUB.z, 0xffffff, 6, 3), i * 250); await sleep(800); }
    }
    if (purpose === "window") {
      await goTo2(HOUSE.x + 0, HOUSE.z + 5.2); const sunBeam = add(new THREE.PlaneGeometry(4.5, 9), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), HOUSE.x, 3, HOUSE.z + 3.5, scene, false); sunBeam.rotation.x = -1.2; designObjs.push(sunBeam);
      paneMat.color = C(c); paneMat.opacity = pass ? .22 : 1; if (!pass) paneMat.color = C(key === "wood" ? 0xa86f3a : 0xe5484d); glow.intensity = pass ? 1.6 : 0; await sleep(500);
      if (pass) { tween(1200, k => friend.position.y = .15 + Math.abs(Math.sin(k * 18)) * .5 * (1 - k)); burst(HOUSE.x, 2.2, HOUSE.z + 1.5, 0xffe08a, 24, 5); }
      await sleep(2800); paneMat.color = C(0xbfe9ff);
    }
    busy = false; camOver = null; heading = Math.PI; return pass;
  }
  const goTo2 = (x, z) => new Promise(ok => { const x0 = me.position.x, z0 = me.position.z, d = Math.hypot(x - x0, z - z0); busy = true; heading = Math.atan2(x - x0, z - z0); tween(Math.max(300, d * 110), k => { me.position.x = x0 + (x - x0) * k; me.position.z = z0 + (z - z0) * k; v = k < 1 ? 5 : 0; if (k >= 1) { busy = false; ok(); } }); });
  /* input */
  const held = new Set(); const K = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d", a: "l", d: "r", w: "u", s: "d" };
  const space = () => { if (busy) return; if (hop <= 0) { hopV = 6.5; onHop && onHop(); } if (nearest) { scan(nearest); onScan && onScan(nearest); } };
  let onHop = null;
  cv.addEventListener("keydown", e => { if (K[e.key]) { held.add(K[e.key]); e.preventDefault(); } else if (e.code === "Space") { e.preventDefault(); if (!e.repeat) space(); } });
  cv.addEventListener("keyup", e => K[e.key] && held.delete(K[e.key])); cv.addEventListener("blur", () => held.clear()); cv.addEventListener("pointerdown", () => cv.focus({ preventScroll: true }));
  const pad = document.createElement("div"); pad.className = "cc-pad"; view.append(pad);
  [["l", "⬅️", "Turn left"], ["u", "⬆️", "Roll forward"], ["d", "⬇️", "Roll back"], ["r", "➡️", "Turn right"], ["g", "🔍", "Scan or hop"]].forEach(([k, t, n]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("aria-label", n);
    if (k === "g") b.onclick = () => space(); else { b.onpointerdown = e => { e.preventDefault(); held.add(k); }; ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => held.delete(k))); b.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); held.add(k); setTimeout(() => held.delete(k), 350); } }; } pad.append(b); });
  const size = () => { const w = view.clientWidth || 600, h = view.clientHeight || 400; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(view); size();
  let last = performance.now(), shake = 0; const look = new THREE.Vector3(), cg = new THREE.Vector3(), lg = new THREE.Vector3(), first = { v: true }, fwd = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced();
    if (!busy) { if (held.has("l")) heading += dt * 2.3; if (held.has("r")) heading -= dt * 2.3; if (held.has("u")) v = Math.min(8.5, v + dt * 16); if (held.has("d")) v = Math.max(-4.5, v - dt * 16); }
    if (!busy && !held.has("u") && !held.has("d")) v -= v * Math.min(1, dt * 3.2);
    if (!busy) { me.position.x += Math.sin(heading) * v * dt; me.position.z += Math.cos(heading) * v * dt; me.position.x = Math.max(-ROOM.x, Math.min(ROOM.x, me.position.x)); me.position.z = Math.max(ROOM.zb, Math.min(ROOM.zf, me.position.z));
      const dx = me.position.x - TUB.x, dz = me.position.z - TUB.z, dd = Math.hypot(dx, dz); if (dd < TUB.r + 1.4) { me.position.x = TUB.x + dx / dd * (TUB.r + 1.4); me.position.z = TUB.z + dz / dd * (TUB.r + 1.4); } }
    yaw.rotation.y += ((heading - yaw.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 10);
    shell.rotation.x -= v * dt / 1.45; hopV -= 16 * dt; hop = Math.max(0, hop + hopV * dt); if (hop === 0) hopV = Math.max(0, hopV); me.children[1].position.y = 1.45 + hop; yaw.position.y = hop;
    mouse.userData.moving = Math.min(1, Math.abs(v) / 4); mouse.userData.tick(t); friend.userData.tick && friend.userData.tick(t); critter.userData.tick && critter.userData.tick(t);
    shell.position.y = 1.45 + hop;
    tweens.splice(0, tweens.length, ...tweens.filter(a => { const k = Math.min(1, (now - a.t0) / a.ms); a.f(k); return k < 1; }));
    for (let i = fx.length - 1; i >= 0; i--) if (fx[i](dt)) fx.splice(i, 1);
    nearest = null; let nd = 4.2; Object.keys(TOYS).forEach(id => { const d = dist(id); if (d < nd) { nd = d; nearest = id; } });
    Object.entries(toyMark).forEach(([id, r]) => { r.position.y = 3.4 + (calm ? 0 : Math.sin(t * 3 + id.length) * .25); r.rotation.z = t * 1.5; r.scale.setScalar(id === nearest ? 1.4 : 1); });
    nearest !== prevNear && (prevNear = nearest, onNear && onNear(nearest));
    if (!calm) { const p = motes.geometry.attributes.position; for (let i = 0; i < 120; i++) { p.array[i * 3 + 1] += Math.sin(t + i) * .004; p.array[i * 3] += .003; if (p.array[i * 3] > 8) p.array[i * 3] = -2; } p.needsUpdate = true; beam.material.opacity = .2 + Math.sin(t * .8) * .03; water.position.y = 1.7 + Math.sin(t * 2) * .03; }
    const fit = Math.max(1, 1.25 / cam.aspect);
    if (camOver) { cam.position.set(...camOver.pos); look.set(...camOver.look); }
    else { fwd.set(Math.sin(heading), 0, Math.cos(heading)); const back = 10.5 * fit; cg.set(me.position.x - fwd.x * back, 8.6 * fit, Math.min(me.position.z - fwd.z * back, 19)); cg.x = Math.max(-17, Math.min(17, cg.x)); lg.set(me.position.x + fwd.x * 2, 1, me.position.z + fwd.z * 2);
      if (first.v || calm) { cam.position.copy(cg); look.copy(lg); first.v = false; } else { cam.position.lerp(cg, Math.min(1, dt * 2.6)); look.lerp(lg, Math.min(1, dt * 4)); } }
    if (shake > 0) { shake = Math.max(0, shake - dt); if (!calm) cam.position.y += Math.sin(t * 60) * shake * .4; }
    cam.lookAt(look); renderer.render(scene, cam);
  }
  let prevNear = null; requestAnimationFrame(frame);
  return { scan: id => { scan(id); onScan && onScan(id); }, goTo, drop, toBin, resetToys, designTest, setScanned, focus: () => cv.focus({ preventScroll: true }), setCam: o => camOver = o, place: (x, z, h) => { me.position.set(x, 0, z); if (h != null) heading = h; first.v = true; },
    nearest: () => nearest, busy: () => busy, hold: (k, on) => on ? held.add(k) : held.delete(k), hop: space, onHop: f => onHop = f };
}
