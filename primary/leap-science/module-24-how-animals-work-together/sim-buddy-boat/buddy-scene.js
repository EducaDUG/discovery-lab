/* Buddy Boat - 3D sea, a little boat, dolphins, a reef and a harbour. The scene only shows things; buddy-ui.js owns progress.
   Built in code (no downloads). Arrows / WASD sail, Space = anchor at a site. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export const SITES = [
  { id: "pod", x: -44, z: -26, col: 0x38bdf8, prop: [-62, -40], dist: 36 },
  { id: "reef", x: 46, z: -22, col: 0xff7a59, prop: [62, -38], dist: 32 },
  { id: "harbour", x: 0, z: 44, col: 0xfacc15, prop: [0, 72], dist: 46 },
];
const ISLE = { x: 0, z: 82, r: 26 };

export async function initScene(host, opts) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D sea");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .6, ...o });
  const scene = new THREE.Scene();
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Box = (a, b, c) => new THREE.BoxGeometry(a, b, c), Cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), Ball = r => new THREE.SphereGeometry(r, 20, 14);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  scene.fog = new THREE.Fog(C(0xcfeaff), 140, 340);
  const camera = new THREE.PerspectiveCamera(55, 1, .5, 900);
  const sc = document.createElement("canvas"); sc.width = 8; sc.height = 256; const sx = sc.getContext("2d");
  const gr = sx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#3d9be0"); gr.addColorStop(.6, "#9fd4ff"); gr.addColorStop(1, "#f4fbff");
  sx.fillStyle = gr; sx.fillRect(0, 0, 8, 256); const skyT = new THREE.CanvasTexture(sc); skyT.encoding = THREE.sRGBEncoding;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
  scene.add(new THREE.HemisphereLight(C(0xdcecff), C(0x3b6f8a), .8));
  const sun = new THREE.DirectionalLight(C(0xfff0d6), 1.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, far: 400 }); scene.add(sun, sun.target);

  // ---- sea floor (sand) and the water on top, with moving waves ----
  const tc = document.createElement("canvas"); tc.width = tc.height = 256; const tx = tc.getContext("2d"); tx.fillStyle = "#b9a878"; tx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) { tx.fillStyle = ["#d9c28a", "#f0e0b4", "#cdb77c"][i % 3]; tx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 1 + Math.random() * 3); }
  const sand = new THREE.CanvasTexture(tc); sand.encoding = THREE.sRGBEncoding; sand.wrapS = sand.wrapT = THREE.RepeatWrapping; sand.repeat.set(10, 10);
  mesh(new THREE.CircleGeometry(330, 48), new THREE.MeshStandardMaterial({ map: sand, roughness: 1 }), 0, -6, 0).rotation.x = -Math.PI / 2;
  const seaG = new THREE.PlaneGeometry(560, 560, 80, 80); const seaP = seaG.attributes.position;
  const sea = new THREE.Mesh(seaG, new THREE.MeshStandardMaterial({ color: C(0x1479c2), roughness: .15, metalness: .05, transparent: true, opacity: .55, depthWrite: false }));
  sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  const wave = (x, y, t) => Math.sin(x * .09 + t * 1.3) * .22 + Math.sin(y * .13 - t * 1.7) * .16 + Math.sin((x + y) * .05 + t * .8) * .2;
  let frameN = 0;

  const leg = (p, x1, y1, z1, x2, y2, z2, m, r = .2) => { const a = V(x1, y1, z1), d = V(x2, y2, z2).sub(a); const o = mesh(Cyl(r, r, d.length(), 6), m, 0, 0, 0, p); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
  const black = std(0x1b1410, { roughness: .35 }), white = std(0xffffff, { roughness: .8 });
  const palmTree = (x, z, k = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(k); scene.add(g); mesh(Cyl(.5, .9, 12, 8), std(0x9a6b34), 0, 6, 0, g).rotation.z = .12;
    for (let i = 0; i < 6; i++) { const f = mesh(Ball(3.2), std(0x2f9e44), Math.cos(i * 1.05) * 2.2, 12.2, Math.sin(i * 1.05) * 2.2, g); f.scale.set(1, .1, .35); f.rotation.y = -i * 1.05; } return g; };
  // far islands for scenery
  [[150, -60, 22], [-140, 40, 26], [-90, -130, 20], [120, 110, 18], [-30, -170, 24]].forEach(([x, z, r]) => { const m = mesh(new THREE.SphereGeometry(r, 20, 10, 0, 6.29, 0, Math.PI / 2), std(0xe6d3a0, { roughness: 1 }), x, -2, z); m.scale.y = .35; palmTree(x + r * .2, z, 1); palmTree(x - r * .3, z + 4, .8); });
  const buoys = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, g = new THREE.Group(); g.position.set(Math.cos(a) * 95, 0, Math.sin(a) * 95); scene.add(g);
    mesh(Cyl(.2, 1.1, 2.4, 12), i % 2 ? std(0xe11d48) : white, 0, .9, 0, g); mesh(Ball(.35), std(0xfacc15), 0, 2.3, 0, g); buoys.push(g); }
  const clouds = []; for (let i = 0; i < 8; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(Ball(4 + Math.random() * 3), std(0xffffff, { roughness: 1 })); m.position.set(k * 5, Math.random() * 2, Math.random() * 3); g.add(m); } g.position.set((Math.random() - .5) * 280, 62 + Math.random() * 20, (Math.random() - .5) * 280); scene.add(g); clouds.push(g); }
  const gulls = Array.from({ length: 5 }, (_, i) => { const g = new THREE.Group(); const b = mesh(Ball(.8), white, 0, 0, 0, g); b.scale.set(.6, .5, 1.5);
    const ws = [-1, 1].map(s => { const w = new THREE.Group(); g.add(w); const m = mesh(Ball(1.4), white, s * 1.5, 0, 0, w); m.scale.set(1.5, .12, .5); return w; }); mesh(Cyl(.08, .08, .6, 5), std(0xf59e0b), 0, 0, 1.4, g).rotation.x = Math.PI / 2; g.userData = { ws, i }; scene.add(g); return g; });

  // ---------------- DOLPHIN BAY ----------------
  const podG = new THREE.Group(); podG.position.set(SITES[0].prop[0], 0, SITES[0].prop[1]); scene.add(podG);
  const dolM = std(0x6f8fa8, { roughness: .3 }), dolB = std(0xdfeaf2, { roughness: .4 });
  function mkDolphin(k) {
    const g = new THREE.Group(); g.scale.setScalar(k);
    mesh(Ball(1), dolM, 0, 0, 0, g).scale.set(.95, .9, 3.2); mesh(Ball(1), dolB, 0, -.28, .2, g).scale.set(.8, .6, 2.9);
    mesh(Ball(.62), dolM, 0, .05, 3.1, g).scale.set(.9, .8, 1); mesh(Cyl(.2, .32, 1.1, 10), dolB, 0, -.1, 3.95, g).rotation.x = Math.PI / 2;
    mesh(new THREE.ConeGeometry(.55, 1.5, 8), dolM, 0, 1.15, -.2, g).rotation.x = -.5;
    for (const s of [-1, 1]) { mesh(Ball(.12), black, s * .5, .3, 3.4, g); const f = mesh(Ball(.7), dolM, s * .95, -.45, 1.4, g); f.scale.set(.9, .12, .5); f.rotation.z = s * .5;
      const fl = mesh(Ball(.8), dolM, s * .8, 0, -3.3, g); fl.scale.set(1.1, .12, .45); fl.rotation.y = s * .3; }
    return g; }
  const dolphins = Array.from({ length: 6 }, (_, i) => { const d = mkDolphin(1.15); d.userData.i = i; podG.add(d); d.visible = i < 3; return d; });
  const fishM = std(0xcfe6ff, { roughness: .25, metalness: .3 });
  const fish = Array.from({ length: 40 }, (_, i) => { const f = new THREE.Group(); mesh(Ball(.5), fishM, 0, 0, 0, f).scale.set(.5, .6, 1.3); mesh(new THREE.ConeGeometry(.35, .7, 4), fishM, 0, 0, -.85, f).rotation.x = -Math.PI / 2; f.userData.i = i; podG.add(f); return f; });
  const rock = (x, y, z, r, c, p) => { const m = mesh(new THREE.IcosahedronGeometry(r, 1), std(c, { roughness: .95, flatShading: true }), x, y, z, p); m.scale.y = .8; return m; };
  rock(-16, -2.5, 14, 4, 0x8a8f98, podG); rock(-12, -2, 17, 2.6, 0x9aa0a8, podG); rock(18, -2.5, -10, 3.4, 0x7d838c, podG);

  // ---------------- CLEANING REEF ----------------
  const reefG = new THREE.Group(); reefG.position.set(SITES[1].prop[0], 0, SITES[1].prop[1]); scene.add(reefG);
  const coralCols = [0xff6f91, 0xff8a3d, 0xb388ff, 0xffd23f, 0x4ade80];
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28 + (i % 3) * .2, r = 13 + (i % 4) * 3, x = Math.cos(a) * r, z = Math.sin(a) * r, c = coralCols[i % 5];
    if (i % 3 === 0) { for (let k = 0; k < 4; k++) mesh(new THREE.ConeGeometry(.5, 3 + (k % 2) * 1.5, 7), std(c, { roughness: .5 }), x + (k - 1.5) * .8, -1.2, z + (k % 2) * .6, reefG); }
    else { const m = mesh(new THREE.IcosahedronGeometry(1.8 + (i % 3) * .5, 1), std(c, { roughness: .55, flatShading: true }), x, -2 + (i % 2), z, reefG); m.scale.y = .85; } }
  rock(-18, -1, -4, 4.4, 0x7d838c, reefG); rock(16, -1.4, 8, 3, 0x8a8f98, reefG);
  const anem = new THREE.Group(); anem.position.set(0, -2.2, 0); reefG.add(anem);
  mesh(Cyl(1.7, 2.1, 2, 12), std(0x7c3aed), 0, 1, 0, anem);
  const tent = []; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = .4 + (i % 5) * .32, t = new THREE.Group(); t.position.set(Math.cos(a) * r, 2, Math.sin(a) * r); anem.add(t); const m = mesh(Cyl(.07, .16, 2.6, 5), std(i % 3 ? 0xf472b6 : 0xfde68a, { roughness: .5 }), 0, 1.3, 0, t); t.userData = { i, ph: Math.random() * 6 }; t.rotation.z = Math.cos(a) * .3; t.rotation.x = Math.sin(a) * .3; t.userData.base = [t.rotation.x, t.rotation.z]; tent.push(t); }
  const clownM = std(0xff7a1a, { roughness: .35 });
  function mkClown() { const g = new THREE.Group(); mesh(Ball(1), clownM, 0, 0, 0, g).scale.set(.7, .8, 1.5);
    for (const z of [-.7, .1, .9]) { const b = mesh(Ball(1), white, 0, 0, z, g); b.scale.set(.76, .86, .12); } mesh(new THREE.ConeGeometry(.5, 1, 4), clownM, 0, 0, -1.7, g).rotation.x = -Math.PI / 2; mesh(Ball(.8), clownM, 0, .75, -.2, g).scale.set(.12, .5, .8);
    for (const s of [-1, 1]) mesh(Ball(.12), black, s * .55, .2, 1.1, g); return g; }
  const clowns = [mkClown(), mkClown()]; clowns.forEach((c, i) => { c.scale.setScalar(.95 - i * .1); reefG.add(c); });
  const grouperM = std(0x8c7a5b, { roughness: .45 });
  const big = new THREE.Group(); big.position.set(-9, -.8, 5); reefG.add(big); big.rotation.y = .6;
  mesh(Ball(1), grouperM, 0, 0, 0, big).scale.set(2.3, 2.1, 4.4); mesh(Ball(1), std(0xc9b88f), 0, -.7, .3, big).scale.set(2, 1.2, 4);
  mesh(new THREE.ConeGeometry(1.8, 3, 5), grouperM, 0, 0, -5.4, big).rotation.x = -Math.PI / 2; mesh(Ball(1), grouperM, 0, 2, -.4, big).scale.set(.25, 1.4, 2.4);
  const mouth = mesh(Ball(1), std(0x3b0f10), 0, -.3, 4.2, big); mouth.scale.set(1.2, .9, .6);
  for (const s of [-1, 1]) { mesh(Ball(.55), white, s * 1.25, .75, 3.4, big); mesh(Ball(.28), black, s * 1.4, .78, 3.75, big); }
  const bugs = [[1.6, .5, 1.5], [-1.7, .9, 0], [1.5, 1.1, -1.8], [-1.4, 0, 2.4], [.4, 1.9, .8], [-.5, 1.7, -2.4]].map(([x, y, z]) => { const b = mesh(Ball(.34), std(0x7f1d1d, { roughness: .4 }), x, y, z, big); return b; });
  const wrasse = new THREE.Group(); reefG.add(wrasse); mesh(Ball(.5), std(0x3b82f6), 0, 0, 0, wrasse).scale.set(.5, .5, 1.9); mesh(Ball(.5), std(0xfacc15), 0, .02, .8, wrasse).scale.set(.45, .45, .6); mesh(Ball(.4), std(0x1d4ed8), 0, 0, -.9, wrasse).scale.set(.1, .6, .6);
  const shark = new THREE.Group(); shark.visible = false; reefG.add(shark); mesh(Ball(1), std(0x4b5563, { roughness: .35 }), 0, 0, 0, shark).scale.set(1.6, 1.5, 5); mesh(new THREE.ConeGeometry(1, 2.4, 6), std(0x4b5563), 0, 2, -.4, shark);
  mesh(new THREE.ConeGeometry(1.3, 2.6, 5), std(0x4b5563), 0, 0, -5.4, shark).rotation.x = -Math.PI / 2; for (const s of [-1, 1]) mesh(Ball(.2), white, s * .9, .3, 4, shark);

  // ---------------- HARBOUR: people and animals ----------------
  const harG = new THREE.Group(); harG.position.set(SITES[2].prop[0], 0, SITES[2].prop[1]); scene.add(harG);
  const isle = mesh(new THREE.CylinderGeometry(ISLE.r, ISLE.r + 3, 4, 40), std(0xe3cf98, { roughness: 1 }), ISLE.x - SITES[2].prop[0], -1.2, ISLE.z - SITES[2].prop[1], harG);
  const lawn = mesh(new THREE.CylinderGeometry(ISLE.r - 4, ISLE.r - 3, .4, 40), std(0x5aa83e, { roughness: 1 }), ISLE.x - SITES[2].prop[0], .9, ISLE.z - SITES[2].prop[1], harG);
  const LZ = ISLE.z - SITES[2].prop[1];
  mesh(Box(6, .7, 16), std(0xb98a4a), 0, .9, -13, harG); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) mesh(Cyl(.3, .3, 3, 6), std(0x6e4420), s * 2.7, -.2, -19 + i * 4, harG);
  const barn = new THREE.Group(); barn.position.set(-14, 1, LZ - 4); harG.add(barn); mesh(Box(10, 7, 9), std(0xc0392b), 0, 3.5, 0, barn); mesh(new THREE.ConeGeometry(8, 4, 4), std(0x7f1d1d), 0, 9, 0, barn).rotation.y = Math.PI / 4; mesh(Box(3, 4.4, .3), white, 0, 2.2, 4.6, barn);
  const lh = new THREE.Group(); lh.position.set(16, 1, LZ + 10); harG.add(lh); mesh(Cyl(2, 3, 14, 16), white, 0, 7, 0, lh); mesh(Cyl(2.1, 2.5, 3, 16), std(0xe11d48), 0, 5, 0, lh); mesh(Cyl(2.2, 2.4, 2, 16), std(0xe11d48), 0, 11, 0, lh); mesh(Ball(1.7), std(0xfde047, { emissive: C(0x996600) }), 0, 15, 0, lh); mesh(new THREE.ConeGeometry(2.4, 2, 12), std(0xe11d48), 0, 17.5, 0, lh);
  // the pen
  const PEN = V(11, 1, LZ - 6); const penG = new THREE.Group(); penG.position.copy(PEN); harG.add(penG); const fenceM = std(0xb98a4a);
  [[0, -5, 12, 0], [0, 5, 12, 0], [-6, 0, 10, 1], [6, 0, 10, 1]].forEach(([x, z, l, r]) => { for (let h = 0; h < 2; h++) mesh(Box(r ? .3 : l, .3, r ? l : .3), fenceM, x, 1 + h * 1, z, penG); });
  for (const x of [-6, 0, 6]) for (const z of [-5, 5]) mesh(Box(.5, 2.4, .5), std(0x6e4420), x, 1.2, z, penG);
  // sheep and dog
  function mkSheep() { const g = new THREE.Group(); const wool = std(0xf8f5ee, { roughness: 1 });
    for (const [x, y, z, r] of [[0, 1.6, 0, 1.3], [.6, 1.7, .9, 1], [-.6, 1.7, .8, 1], [0, 1.9, -.9, 1.1]]) mesh(Ball(r), wool, x, y, z, g);
    mesh(Ball(.65), std(0x2b2523), 0, 2.1, 1.9, g).scale.set(.9, 1, 1.1); for (const s of [-1, 1]) { mesh(Ball(.25), std(0x2b2523), s * .75, 2.2, 1.7, g).scale.set(1, .4, .6); for (const z of [-.7, .8]) leg(g, s * .6, 1.2, z, s * .6, 0, z, std(0x2b2523), .17); } return g; }
  const sheep = Array.from({ length: 5 }, (_, i) => { const s = mkSheep(); s.userData = { i, home: V(-4 + (i % 3) * 5, 1, LZ + 6 + Math.floor(i / 3) * 5), pen: V(PEN.x - 3 + (i % 3) * 3, 1, PEN.z - 2 + Math.floor(i / 3) * 4) }; s.position.copy(s.userData.home); s.rotation.y = i; harG.add(s); return s; });
  function mkDog(body, patch, vest) { const g = new THREE.Group(); const m = std(body, { roughness: .8 }), p = std(patch, { roughness: .8 });
    mesh(Ball(1), m, 0, 1.6, 0, g).scale.set(.8, .75, 1.6); mesh(Ball(.7), p, 0, 1.9, 1.7, g); mesh(Ball(.35), p, 0, 1.75, 2.5, g).scale.set(.8, .7, 1); mesh(Ball(.14), black, 0, 1.85, 2.8, g);
    for (const s of [-1, 1]) { mesh(Ball(.3), black, s * .3, 2.4, 1.6, g).scale.set(.5, 1, .6); mesh(Ball(.1), black, s * .3, 2.1, 2.2, g); for (const z of [-.9, .9]) leg(g, s * .45, 1.1, z, s * .45, 0, z, m, .18); }
    const tail = mesh(Cyl(.12, .22, 1.6, 6), p, 0, 2.1, -1.7, g); tail.rotation.x = -.9; g.userData.tail = tail; if (vest) mesh(Box(1.5, .5, 1.3), std(vest), 0, 2.15, .1, g); return g; }
  const dog = mkDog(0x2b2523, 0xf5f0e6); dog.position.set(0, 1, LZ + 16); harG.add(dog);
  const guide = mkDog(0xe7c581, 0xe7c581, 0xfacc15); guide.position.set(-1.7, 1.3, -16); guide.rotation.y = Math.PI; harG.add(guide);
  const person = new THREE.Group(); person.position.set(.9, 1.3, -16); harG.add(person); mesh(Cyl(.6, .7, 3, 10), std(0x2563eb), 0, 2.5, 0, person); mesh(Ball(.7), std(0xf1c9a5), 0, 4.5, 0, person); mesh(Cyl(.2, .25, 2.6, 8), std(0x1e3a8a), -.3, .9, 0, person); mesh(Cyl(.2, .25, 2.6, 8), std(0x1e3a8a), .3, .9, 0, person);
  // horse and plough
  const horse = new THREE.Group(); horse.position.set(-20, 1, LZ + 22); horse.rotation.y = Math.PI / 2; harG.add(horse); const hm = std(0x8b5a2b, { roughness: .6 });
  mesh(Ball(1), hm, 0, 3.4, 0, horse).scale.set(1.2, 1.3, 2.6); mesh(Cyl(.55, .8, 2.6, 8), hm, 0, 4.8, 2.1, horse).rotation.x = .6; mesh(Ball(.7), hm, 0, 5.8, 3.1, horse).scale.set(.8, .9, 1.5); mesh(Ball(.12), black, .5, 6.1, 3.3, horse); mesh(Ball(.12), black, -.5, 6.1, 3.3, horse);
  mesh(Box(.25, 1.6, 2), black, 0, 5.8, 1.6, horse); mesh(Cyl(.2, .1, 2.2, 6), black, 0, 3.4, -3, horse).rotation.x = .4;
  for (const sx of [-.7, .7]) for (const z of [-1.7, 1.7]) leg(horse, sx, 2.6, z, sx, 0, z, hm, .26);
  const plough = new THREE.Group(); plough.position.set(-20, 1, LZ + 22); harG.add(plough); mesh(Box(3, .3, .3), std(0x4b3621), -3, 1.6, 0, plough); mesh(Box(1.5, 1.2, .8), std(0x6b7280), -5, .9, 0, plough);
  const field = mesh(Box(26, .2, 9), std(0x9a7b4f, { roughness: 1 }), -8, 1, LZ + 22, harG); const furrows = [-3, -1, 1, 3].map(z => { const f = mesh(Box(1, .3, .7), std(0x4b3621, { roughness: 1 }), -20, 1.15, LZ + 22 + z, harG); f.scale.x = .01; return f; });
  palmTree(-26, LZ + 4, 1); palmTree(24, LZ - 8, .9);
  mesh(Box(11, 1, 5), std(0x94a3b8), 6, 1.4, LZ + 20, harG).visible = false;
  const state = { herd: 0, herdT: -1, ploughT: -1, clean: 0, danger: -1, hide: 0, pod: 3, school: 0, feast: -1, wag: 0 };

  const glow = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const pads = SITES.map(s => { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); scene.add(g);
    const ring = mesh(new THREE.TorusGeometry(5, .35, 8, 48), new THREE.MeshBasicMaterial({ color: s.col }), 0, .6, 0, g); ring.rotation.x = Math.PI / 2;
    const beam = new THREE.Mesh(Cyl(4.4, 4.4, 50), new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 25; g.add(beam);
    return { ...s, ring, beam }; });

  // ---- the boat ----
  const craft = new THREE.Group(); scene.add(craft); const hull = new THREE.Group(); hull.scale.setScalar(1.15); craft.add(hull);
  const red = std(0xe11d48, { roughness: .4 });
  mesh(new THREE.SphereGeometry(1, 24, 12, 0, 6.29, Math.PI / 2, Math.PI / 2), red, 0, .9, 0, hull).scale.set(2.3, 1.7, 4.8);
  const deck = mesh(new THREE.CircleGeometry(1, 24), std(0xd9a441, { roughness: .8 }), 0, .88, 0, hull); deck.scale.set(2.3, 4.8, 1); deck.rotation.x = -Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(1, .05, 8, 40), white, 0, .92, 0, hull); rim.scale.set(2.3, 4.8, 1); rim.rotation.x = Math.PI / 2;
  mesh(Box(3, 2.2, 2.6), white, 0, 2, -.8, hull); mesh(Box(3.4, .35, 3), red, 0, 3.2, -.8, hull);
  for (const s of [-1, 1]) mesh(Box(.08, .9, 1.4), std(0x1e3a8a, { roughness: .1 }), s * 1.52, 2.2, -.8, hull); mesh(Box(2.4, .9, .08), std(0x1e3a8a, { roughness: .1 }), 0, 2.3, .52, hull);
  mesh(Cyl(.12, .12, 4, 8), std(0x6e4420), 0, 5, -1.6, hull); const flag = mesh(new THREE.ConeGeometry(.7, 1.6, 3), std(0xfacc15), .8, 6.6, -1.6, hull); flag.rotation.z = -Math.PI / 2;
  mesh(new THREE.TorusGeometry(.5, .16, 8, 16), std(0xffffff), 1.78, 1.9, -.8, hull).rotation.y = Math.PI / 2;
  mesh(Ball(.62), std(0xf1c9a5), 0, 3.9, -.8, hull); mesh(new THREE.SphereGeometry(.66, 16, 8, 0, 6.29, 0, Math.PI / 2), std(0x1e3a8a), 0, 4.05, -.8, hull); mesh(Ball(.08), black, .22, 3.95, -.25, hull); mesh(Ball(.08), black, -.22, 3.95, -.25, hull);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.6, 12), new THREE.MeshBasicMaterial({ color: 0xffe14a })); arrow.rotation.x = Math.PI / 2; const arrowG = new THREE.Group(); arrowG.add(arrow); scene.add(arrowG);

  const N = 600, pPos = new Float32Array(N * 3), pVel = new Float32Array(N * 3), pLife = new Float32Array(N), pCol = new Float32Array(N * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1, map: glow, vertexColors: true, transparent: true, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  let pi = 0; const burst = (p, col, n = 30, sp = 7) => { const c = C(col); for (let k = 0; k < n; k++) { const i = pi++ % N; pPos.set([p.x, p.y, p.z], i * 3); pVel.set([(Math.random() - .5) * sp, Math.random() * sp, (Math.random() - .5) * sp], i * 3); pLife[i] = .9; pCol.set([c.r, c.g, c.b], i * 3); } };
  const wp = o => o.getWorldPosition(new THREE.Vector3());

  const keys = {}; const st = { x: 0, z: 10, yaw: Math.PI, speed: 0, landed: false, near: null };
  const kmap = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
  const onKey = (e, v) => {
    if (!api.driving || (e.target.closest && e.target.closest("input,textarea,select"))) return;
    if (kmap[e.code]) { keys[kmap[e.code]] = v; e.preventDefault(); }
    if (e.code === "Space" && v && !e.repeat) { e.preventDefault(); opts.onSpace && opts.onSpace(st.near && st.near.id); }
  };
  addEventListener("keydown", e => onKey(e, true)); addEventListener("keyup", e => onKey(e, false));
  const api = {
    driving: true, st, camera, target: null, done: {}, state,
    hold(k, v) { keys[k] = v; },
    park(id) { const s = pads.find(q => q.id === id); if (s) { st.landed = true; st.tx = s.x; st.tz = s.z; Object.keys(keys).forEach(k => keys[k] = false); } },
    leave() { st.landed = false; },
    pod(n) { state.pod = n; dolphins.forEach((d, i) => { if (i < n && !d.visible) { d.visible = true; burst(wp(d), 0xffffff, 30, 9); } else if (i >= n) d.visible = false; }); },
    herd(k) { state.school = k; if (k >= 1) { state.feast = 0; } },
    clean(n) { state.clean = n; },
    danger() { state.danger = 0; },
    herdSheep() { if (state.herdT < 0) state.herdT = 0; },
    plough() { if (state.ploughT < 0) state.ploughT = 0; },
    wag() { state.wag = 1.6; burst(wp(guide).add(V(0, 4, 0)), 0xfacc15, 30, 8); },
    resize() { const r = host.getBoundingClientRect(); const w = Math.max(200, r.width), h = Math.max(200, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
  };
  addEventListener("resize", () => api.resize()); api.resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => api.resize()).observe(host);

  const camPos = V(0, 30, 40), camLook = V(0, 0, 0); let last = performance.now(), t = 0, cleanShown = 0, wakeT = 0;
  const blocked = (x, z) => Math.hypot(x - ISLE.x, z - ISLE.z) < ISLE.r + 3;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; frameN++; const red_ = opts.reduced();
    if (!st.landed && api.driving) {
      st.speed += (((keys.f ? 1 : 0) - (keys.b ? .6 : 0)) * 22 - st.speed) * Math.min(1, dt * 1.5); st.yaw += ((keys.l ? 1 : 0) - (keys.r ? 1 : 0)) * dt * (.45 + Math.min(1, Math.abs(st.speed) / 8) * 1.2);
      const nx = st.x + Math.sin(st.yaw) * st.speed * dt, nz = st.z + Math.cos(st.yaw) * st.speed * dt;
      if (Math.hypot(nx, nz) < 92 && !blocked(nx, nz)) { st.x = nx; st.z = nz; } else st.speed *= .3;
    } else if (st.landed) { st.speed *= .8; st.x += (st.tx - st.x) * Math.min(1, dt * 3); st.z += (st.tz - st.z) * Math.min(1, dt * 3); }
    const bob = red_ ? 0 : Math.sin(t * 2.2) * .22;
    craft.position.set(st.x, .1 + bob, st.z); craft.rotation.set(red_ ? 0 : Math.sin(t * 1.7) * .03 - (keys.l ? -.06 : keys.r ? .06 : 0) * Math.min(1, st.speed / 10), st.yaw, red_ ? 0 : Math.sin(t * 1.4) * .04 + ((keys.l ? 1 : 0) - (keys.r ? 1 : 0)) * -.06 * Math.min(1, st.speed / 10), "YXZ");
    if (!red_ && Math.abs(st.speed) > 3) { wakeT += dt; if (wakeT > .05) { wakeT = 0; const i = pi++ % N; pPos.set([st.x - Math.sin(st.yaw) * 5.5, .5, st.z - Math.cos(st.yaw) * 5.5], i * 3); pVel.set([(Math.random() - .5) * 3, 1.5, (Math.random() - .5) * 3], i * 3); pLife[i] = .55; pCol.set([.9, .97, 1], i * 3); } }
    st.near = null; let best = 11;
    pads.forEach(s => { const d = Math.hypot(s.x - st.x, s.z - st.z); if (d < best) { best = d; st.near = s; } s.ring.rotation.z += dt; s.beam.material.opacity = api.done[s.id] ? .04 : .12; });
    opts.onNear && opts.onNear(st.near ? st.near.id : null, st.landed);
    const tgt = pads.find(s => s.id === api.target); arrowG.visible = !!tgt && !st.landed;
    if (tgt) { arrowG.position.set(st.x, 8, st.z); arrowG.lookAt(tgt.x, 8, tgt.z); arrow.position.z = 2 + (red_ ? 0 : Math.sin(t * 4) * .4); }
    clouds.forEach(c => { if (!red_) c.position.x += dt * 1.2; if (c.position.x > 170) c.position.x = -170; });
    buoys.forEach((b, i) => { b.position.y = red_ ? 0 : wave(b.position.x, b.position.z, t) + Math.sin(t * 2 + i) * .1; b.rotation.z = red_ ? 0 : Math.sin(t * 1.5 + i) * .12; });
    gulls.forEach(g => { const u = t * .25 + g.userData.i * 1.3, r = 40 + g.userData.i * 14; g.position.set(Math.cos(u) * r, 26 + g.userData.i * 2 + Math.sin(t + g.userData.i) * 1.5, Math.sin(u) * r); g.rotation.y = -u; g.userData.ws.forEach((w, k) => w.rotation.z = (k ? 1 : -1) * Math.sin(t * 6 + g.userData.i) * .5); });
    // waves
    if (!red_ && frameN % 2 === 0) { for (let i = 0; i < seaP.count; i++) seaP.setZ(i, wave(seaP.getX(i), -seaP.getY(i), t)); seaP.needsUpdate = true; if (frameN % 6 === 0) seaG.computeVertexNormals(); }
    // dolphins + fish school
    const sch = state.school, fr = 9.5 - sch * 7, dr = 14 - sch * 6.5, fc = V(0, -1.7, 0);
    if (state.feast >= 0) { state.feast += dt; if (state.feast > .5 && !state.feasted) { state.feasted = 1; burst(wp(podG).add(V(0, -2, 0)), 0xffffff, 70, 14); } if (state.feast > 3.2) { state.feast = -1; state.feasted = 0; } }
    dolphins.forEach(d => { if (!d.visible) return; const i = d.userData.i, a = t * (.55 + sch * .25) + i * (6.28 / Math.max(3, state.pod)), ph = t * (1.5 + sch * .5) + i * 1.3, s = Math.sin(ph), jump = Math.max(0, s);
      const feast = state.feast >= 0 && state.feast < 2.6, rr = feast ? dr * (1 - Math.min(1, state.feast / 1.2)) + (state.feast > 1.2 ? Math.min(1, (state.feast - 1.2) / 1.2) * dr : 0) : dr;
      const nx = Math.cos(a) * rr, nz = Math.sin(a) * rr, y = -1.1 + jump * 4.8 * (red_ ? .3 : 1) - (feast ? 1.2 : 0);
      d.position.set(nx, y, nz); const tx2 = -Math.sin(a), tz2 = Math.cos(a), dir = feast ? (state.feast < 1.2 ? -1 : 1) : 1; d.rotation.set(0, 0, 0); d.rotation.y = Math.atan2(tx2 * dir, tz2 * dir); d.rotateX(-Math.cos(ph) * (s > 0 ? .55 : .15)); });
    fish.forEach(f => { const i = f.userData.i, a = t * (.8 + (i % 5) * .09) * (i % 2 ? 1 : -1) + i, r = fr * (.55 + (i % 7) * .08), y = fc.y + Math.sin(t * 2 + i) * (.5 + (fr / 9.5) * 1.4);
      f.position.set(Math.cos(a) * r, y, Math.sin(a) * r); const dir = i % 2 ? 1 : -1; f.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir); });
    // reef
    tent.forEach(tn => { const u = tn.userData, close = state.hide; tn.rotation.x = u.base[0] * (1 - close * .8) + (red_ ? 0 : Math.sin(t * 1.6 + u.ph) * .18); tn.rotation.z = u.base[1] * (1 - close * .8) + (red_ ? 0 : Math.cos(t * 1.3 + u.ph) * .18); tn.scale.y = 1 - close * .45; });
    clowns.forEach((c, i) => { const hidden = state.danger >= 0 && state.danger < 4.6; state.hide += (((hidden ? 1 : 0) - state.hide) * Math.min(1, dt * .6)) / clowns.length;
      const a = t * (1.1 + i * .3) + i * 3, r = hidden ? .5 : 3.6 + i * 1.4; c.position.x += (Math.cos(a) * r - c.position.x) * Math.min(1, dt * 3); c.position.z += (Math.sin(a) * r - c.position.z) * Math.min(1, dt * 3); c.position.y += ((hidden ? -1.2 : -.7 + Math.sin(t * 2 + i) * .4) - c.position.y) * Math.min(1, dt * 3);
      c.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); });
    if (state.danger >= 0) { state.danger += dt; shark.visible = state.danger < 5; const u = Math.min(1, state.danger / 5); shark.position.set(-28 + u * 56, -1.6, 12 - u * 22); shark.rotation.y = Math.atan2(56, -22); if (!shark.userData.s && state.danger > 1.2) { shark.userData.s = 1; burst(wp(shark), 0xffffff, 24, 8); }
      if (state.danger > 5.6) { state.danger = -1; shark.userData.s = 0; shark.visible = false; } }
    state.hide = Math.min(1, Math.max(0, state.hide));
    big.position.y = -.8 + (red_ ? 0 : Math.sin(t * 1.2) * .2); big.rotation.y = .6 + (red_ ? 0 : Math.sin(t * .7) * .12);
    bugs.forEach((b, i) => { b.visible = i >= state.clean; });
    if (cleanShown !== state.clean) { const i = Math.max(0, state.clean - 1); if (state.clean > cleanShown && bugs[i]) burst(wp(bugs[i]), 0x4ade80, 30, 8); cleanShown = state.clean; }
    { const k = Math.min(5, state.clean), b = bugs[k], bp = b ? wp(b) : wp(big).add(V(0, 2, 0)); const wl = reefG.worldToLocal(bp.clone());
      const wob = red_ ? 0 : Math.sin(t * 9) * .25; wrasse.position.x += (wl.x + wob - wrasse.position.x) * Math.min(1, dt * 4); wrasse.position.y += (wl.y + .8 - wrasse.position.y) * Math.min(1, dt * 4); wrasse.position.z += (wl.z + 1.4 - wrasse.position.z) * Math.min(1, dt * 4); wrasse.rotation.y = Math.atan2(-1.4 - 0, -.1) + Math.PI + Math.sin(t * 3) * .3; }
    // harbour
    if (state.herdT >= 0) { state.herdT += dt / 4.5; const u = Math.min(1, state.herdT), e = ease(u), a = u * 6.28 * 1.5;
      dog.position.set(1 + Math.cos(a) * (9 - 5 * u), 1, LZ + 10 + Math.sin(a) * (7 - 3 * u)); dog.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)) * 1;
      sheep.forEach(s => { s.position.lerpVectors(s.userData.home, s.userData.pen, e); s.position.y = 1 + (red_ ? 0 : Math.abs(Math.sin(t * 9 + s.userData.i)) * .25 * (u < 1 ? 1 : 0)); s.rotation.y = Math.atan2(s.userData.pen.x - s.userData.home.x, s.userData.pen.z - s.userData.home.z); });
      if (u >= 1) { state.herdT = -2; burst(wp(penG).add(V(0, 3, 0)), 0xffffff, 40, 8); dog.rotation.y = 2.8; } }
    else if (!red_) dog.position.y = 1 + Math.abs(Math.sin(t * 3)) * (state.herdT === -2 ? .5 : .05);
    if (state.ploughT >= 0) { state.ploughT += dt / 5; const u = Math.min(1, state.ploughT); const x = -20 + u * 24; horse.position.x = x; plough.position.x = x; horse.position.y = 1 + (red_ ? 0 : Math.abs(Math.sin(t * 8)) * .2);
      furrows.forEach(f => { f.scale.x = Math.max(.01, (x + 20) * .95); f.position.x = -20 + (x + 20) / 2; }); if (u >= 1) { state.ploughT = -2; burst(wp(horse).add(V(0, 5, 0)), 0xd9a441, 40, 9); } }
    if (state.wag > 0) { state.wag -= dt; guide.userData.tail.rotation.z = Math.sin(t * 22) * .8; } else guide.userData.tail.rotation.z = Math.sin(t * 2) * .12;
    for (let i = 0; i < N; i++) { if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue; } pLife[i] -= dt; pVel[i * 3 + 1] -= 10 * dt; for (let k = 0; k < 3; k++) pPos[i * 3 + k] += pVel[i * 3 + k] * dt; }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    const lp = st.landed && pads.find(s => Math.hypot(s.x - st.tx, s.z - st.tz) < 1); let want, lookAt;
    if (lp) { const Lk = V(lp.prop[0], { pod: 1, reef: .5, harbour: 5 }[lp.id], lp.prop[1]), d = V(lp.x - Lk.x, 0, lp.z - Lk.z).normalize();
      const cs = Math.cos(.7), sn = Math.sin(.7), dr = V(d.x * cs - d.z * sn, 0, d.x * sn + d.z * cs); want = Lk.clone().addScaledVector(dr, lp.dist); want.y = Lk.y + lp.dist * (lp.id === "harbour" ? .36 : .5);
      lookAt = Lk.clone().addScaledVector(V(-dr.z, 0, dr.x), camera.aspect > 1.1 ? -lp.dist * .18 : 0); }
    else { want = V(st.x - Math.sin(st.yaw) * 20, 11, st.z - Math.cos(st.yaw) * 20); lookAt = V(st.x + Math.sin(st.yaw) * 8, 1, st.z + Math.cos(st.yaw) * 8); }
    camPos.lerp(want, Math.min(1, dt * 2.6)); camera.position.copy(camPos); camLook.lerp(lookAt, Math.min(1, dt * 3)); camera.lookAt(camLook);
    sun.position.set(st.x + 60, 120, st.z + 40); sun.target.position.set(st.x, 0, st.z);
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return api;
}
