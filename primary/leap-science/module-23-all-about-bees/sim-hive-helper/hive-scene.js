/* Hive Helper - 3D giant garden + bee. The scene only shows things; bug-ui.js owns progress.
   Built in code (no downloads). Arrows / WASD fly, Space = land at a site. */
import { loadThree } from "../../../../engine/game/assets.js?v=29";

export const SITES = [
  { id: "hive", x: -46, z: -24, col: 0xffb300, prop: [-62, -40], dist: 34 },
  { id: "comb", x: 46, z: -22, col: 0xe8890a, prop: [62, -38], dist: 36 },
  { id: "seeds", x: 0, z: 46, col: 0x22c55e, prop: [0, 70], dist: 40 },
];

export async function initScene(host, opts) {
  let THREE; try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas"); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D garden");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .6, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; (p || scene).add(o); return o; };
  const Box = (a, b, c) => new THREE.BoxGeometry(a, b, c), Cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n), Ball = r => new THREE.SphereGeometry(r, 24, 16);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(C(0xcfeaff), 130, 330);
  const camera = new THREE.PerspectiveCamera(55, 1, .5, 900);
  const sc = document.createElement("canvas"); sc.width = 8; sc.height = 256; const sx = sc.getContext("2d");
  const gr = sx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#4aa3e8"); gr.addColorStop(.6, "#9fd4ff"); gr.addColorStop(1, "#eef8ff");
  sx.fillStyle = gr; sx.fillRect(0, 0, 8, 256); const skyT = new THREE.CanvasTexture(sc); skyT.encoding = THREE.sRGBEncoding;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
  scene.add(new THREE.HemisphereLight(C(0xdcecff), C(0x4a7a4a), .75));
  const sun = new THREE.DirectionalLight(C(0xfff0d6), 1.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, far: 400 }); scene.add(sun, sun.target);

  // giant garden: lawn, tall grass blades, giant flowers and mushrooms
  const tc = document.createElement("canvas"); tc.width = tc.height = 512; const tx = tc.getContext("2d"); tx.fillStyle = "#57a83c"; tx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) { tx.fillStyle = ["#4d9634", "#68bd4a", "#44852d", "#7acb58", "#8a6b3f"][i % (i % 17 ? 4 : 5)]; tx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 5, 4 + Math.random() * 9); }
  const grass = new THREE.CanvasTexture(tc); grass.encoding = THREE.sRGBEncoding; grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(3, 3);
  mesh(new THREE.CircleGeometry(260, 64), new THREE.MeshStandardMaterial({ map: grass, roughness: .95 })).rotation.x = -Math.PI / 2;
  const clear = (x, z, r) => !SITES.some(s => Math.hypot(s.prop[0] - x, s.prop[1] - z) < r || Math.hypot(s.x - x, s.z - z) < r * .6);
  const blade = new THREE.ConeGeometry(.7, 1, 4), bladeM = [std(0x3f8f2e), std(0x58ab3a), std(0x6fbf45)];
  for (let i = 0; i < 520; i++) { const a = Math.random() * 6.28, r = 26 + Math.random() * 100, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z, 17)) continue; const h = r > 80 ? 9 + Math.random() * 14 : 2 + Math.random() * 4;
    const b = mesh(blade, bladeM[i % 3], x, h / 2, z); b.scale.set(1, h, .35); b.rotation.set((Math.random() - .5) * .35, a * 3, (Math.random() - .5) * .35); }
  const flowers = [];
  for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, r = 18 + Math.random() * 74, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z, 18)) continue; const h = 5 + Math.random() * 9, g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    mesh(Cyl(.3, .45, h, 7), std(0x3c8a2c), 0, h / 2, 0, g);
    const petal = std([0xff6f91, 0xffd23f, 0xffffff, 0xb388ff, 0xff8a3d][i % 5], { roughness: .5 });
    for (let k = 0; k < 8; k++) { const p = mesh(Ball(1.2), petal, Math.cos(k * .785) * 1.9, h, Math.sin(k * .785) * 1.9, g); p.scale.set(1.2, .25, .7); p.rotation.y = -k * .785; }
    mesh(Ball(1.1), std(0xf5a100), 0, h + .2, 0, g).scale.y = .6; flowers.push(g); }
  for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, r = 22 + Math.random() * 62, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!clear(x, z, 16)) continue;
    const k = .8 + Math.random(); mesh(Cyl(.7 * k, k, 3 * k, 10), std(0xf3ead2), x, 1.5 * k, z); const cap = mesh(new THREE.SphereGeometry(2.4 * k, 20, 10, 0, 6.29, 0, Math.PI / 2), std(0xd9382c), x, 3 * k, z);
    for (let d = 0; d < 5; d++) mesh(Ball(.3 * k), std(0xffffff), x + Math.cos(d * 1.26) * 1.6 * k, 3 * k + 1.7 * k, z + Math.sin(d * 1.26) * 1.6 * k); }
  const clouds = []; for (let i = 0; i < 8; i++) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(Ball(4 + Math.random() * 3), std(0xffffff, { roughness: 1 })); m.position.set(k * 5, Math.random() * 2, Math.random() * 3); g.add(m); } g.position.set((Math.random() - .5) * 260, 60 + Math.random() * 20, (Math.random() - .5) * 260); scene.add(g); clouds.push(g); }

  const leg = (p, x1, y1, z1, x2, y2, z2, m, r = .2) => { const a = V(x1, y1, z1), d = V(x2, y2, z2).sub(a); const o = mesh(Cyl(r, r, d.length(), 6), m, 0, 0, 0, p); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
  const black = std(0x1b1410, { roughness: .35 });
  // a bug built from parts: head (+x), thorax, abdomen, 3 or 4 pairs of legs
  function critter(body, legs, parent, k = 1) {
    const g = new THREE.Group(); parent.add(g); g.scale.setScalar(k); const m = std(body, { roughness: .3 });
    const head = mesh(Ball(.8), m, 1.7, 1.3, 0, g), mid = mesh(Ball(.75), m, .4, 1.2, 0, g), tail = mesh(Ball(1.15), m, -1.4, 1.35, 0, g); tail.scale.x = 1.35;
    for (const s of [-1, 1]) { for (let i = 0; i < legs; i++) { const x = .9 - i * (legs > 3 ? .45 : .6), sp = (1 - i / (legs - 1)) * 2 - 1;
        leg(g, x, 1.1, s * .5, x + sp * .8, 1.7, s * 1.6, black); leg(g, x + sp * .8, 1.7, s * 1.6, x + sp * 1.3, 0, s * 2.2, black); }
      leg(g, 2.1, 1.8, s * .3, 3, 2.7, s * .9, black, .08); mesh(Ball(.18), black, 2.35, 1.5, s * .4, g); }
    g.userData = { parts: [head, mid, tail] }; return g;
  }

  // ---- a small bee builder, used for hive bees (the player's bee is built further down) ----
  const yellow = std(0xffc61a, { roughness: .7 });
  function mkBee(k, extra) {
    const g = new THREE.Group(); g.scale.setScalar(k);
    [[-1.9, .7, black], [-1.25, 1.2, yellow], [-.45, 1.4, black], [.35, 1.3, yellow]].forEach(([z, r, m]) => { const b = mesh(Ball(r), m, 0, 2, z, g); b.scale.z = .65; });
    mesh(Ball(.95), black, 0, 2.2, 1.45, g);
    for (const s of [-1, 1]) { mesh(Ball(.42), std(0xffffff), s * .5, 2.45, 2.15, g); mesh(Ball(.22), black, s * .52, 2.45, 2.52, g); leg(g, s * .3, 2.9, 1.8, s * .9, 4, 2.6, black, .09);
      for (const z of [-.8, 0, .8]) leg(g, s * .7, 1.4, z, s * 1.3, .3, z - .2, black, .1); }
    const wm = new THREE.MeshPhysicalMaterial({ color: C(0xdff4ff), transparent: true, opacity: .55, roughness: .05, side: THREE.DoubleSide });
    const ws = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .6, 3.1, -.2); g.add(w); const m = mesh(Ball(1.5), wm, s * 1.5, 0, -.3, w); m.scale.set(1.15, .05, .6); m.castShadow = false; return w; });
    g.userData.wings = ws; if (extra) extra(g); return g;
  }
  const pollenBlob = std(0xff9d00, { roughness: .9 });

  // ---- the hive: wooden boxes, a doorway, and three bees with three different jobs ----
  const hiveG = new THREE.Group(); hiveG.position.set(SITES[0].prop[0], 0, SITES[0].prop[1]); scene.add(hiveG);
  const wood = std(0xd9a441, { roughness: .8 });
  for (let i = 0; i < 2; i++) { mesh(Box(15, 4, 15), i ? std(0xe6b957, { roughness: .8 }) : wood, 0, 4 + i * 4.1, 0, hiveG); }
  mesh(Box(16.5, 1, 16.5), std(0xb9852a), 0, 10.6, 0, hiveG); mesh(Box(3.8, 1.4, .6), black, 0, 2.4, 7.6, hiveG); mesh(Box(7, .4, 3), std(0xb9852a), 0, 1.6, 8.6, hiveG);
  for (let i = 0; i < 4; i++) mesh(Box(2, 4, 2), std(0x8a5a2e), (i % 2 ? 6 : -6), 2, (i < 2 ? 6 : -6), hiveG);
  const queen = mkBee(1.3, g => { const m = mesh(Ball(.55), std(0xff3d81), 0, 3.3, -.4, g); m.scale.y = .5; }); queen.position.set(15, 0, 4); queen.rotation.y = -1.9; hiveG.add(queen);
  mesh(new THREE.CylinderGeometry(4.5, 4.5, .4, 6), std(0xe8b04a), 15, .2, 4, hiveG);
  for (let i = 0; i < 5; i++) { const e = mesh(Ball(.5), std(0xfdf6e3), 12.4 + (i % 3) * 1.6, .7, 2.2 + Math.floor(i / 3) * 1.8, hiveG); e.scale.set(.5, 1, .5); e.rotation.z = .3; }
  const nurse = mkBee(1, null); nurse.position.set(-14, 0, 5); nurse.rotation.y = 1.9; hiveG.add(nurse);
  mesh(new THREE.CylinderGeometry(4, 4, .4, 6), std(0xe8b04a), -14, .2, 9, hiveG);
  for (let i = 0; i < 4; i++) { const l = mesh(Ball(.9), std(0xfdf6e3), -16 + i * 1.8, .8, 9 + (i % 2) * 1.2, hiveG); l.scale.set(1.5, .8, 1); }
  const forager = mkBee(1, g => { for (const s of [-1, 1]) mesh(Ball(.55), pollenBlob, s * 1.3, .5, -.2, g); }); forager.position.set(4, 0, 17); forager.rotation.y = 3.14; hiveG.add(forager);
  { const fl = new THREE.Group(); fl.position.set(8, 0, 20); hiveG.add(fl); mesh(Cyl(.3, .4, 6, 7), std(0x3c8a2c), 0, 3, 0, fl);
    for (let k = 0; k < 8; k++) { const p = mesh(Ball(1.1), std(0xff6f91), Math.cos(k * .785) * 1.8, 6, Math.sin(k * .785) * 1.8, fl); p.scale.set(1.2, .25, .7); p.rotation.y = -k * .785; } mesh(Ball(1), std(0xf5a100), 0, 6.2, 0, fl).scale.y = .6; }
  const orbit = Array.from({ length: 5 }, (_, i) => { const b = mkBee(.55, null); b.userData.i = i; hiveG.add(b); return b; });

  // ---- honeycomb wall: a wax wall that grows hexagon by hexagon ----
  const combG = new THREE.Group(); combG.position.set(SITES[1].prop[0], 0, SITES[1].prop[1]); combG.rotation.y = -Math.PI / 4; scene.add(combG);
  mesh(Box(26, 26, 1.4), std(0x8a5a2e), 0, 13, -1, combG); mesh(Box(2, 13, 2), std(0x6e4420), -10, 6.5, -2, combG); mesh(Box(2, 13, 2), std(0x6e4420), 10, 6.5, -2, combG);
  const HEXR = 2.5, cells = [], honeyCells = []; const axial = [[0, 0]]; for (let r = 1; r <= 2; r++) { let q = r, s = 0; const dirs = [[-1, 1], [-1, 0], [0, -1], [1, -1], [1, 0], [0, 1]]; for (const d of dirs) for (let k = 0; k < r; k++) { axial.push([q, s]); q += d[0]; s += d[1]; } }
  const waxM = std(0xe8b04a, { roughness: .55 }), honeyM = std(0xffb300, { roughness: .15, emissive: C(0x663300) });
  axial.forEach(([q, r]) => { const x = Math.sqrt(3) * HEXR * (q + r / 2), y = 13 + 1.5 * HEXR * r; const g = new THREE.Group(); g.position.set(x, y, 0); g.visible = false; combG.add(g);
    const wall = mesh(new THREE.CylinderGeometry(HEXR * .97, HEXR * .97, 1.6, 6), waxM, 0, 0, 0, g); wall.rotation.x = Math.PI / 2;
    const hole = mesh(new THREE.CylinderGeometry(HEXR * .78, HEXR * .78, .4, 6), std(0x9a6a16), 0, 0, .9, g); hole.rotation.x = Math.PI / 2;
    const hon = mesh(new THREE.CylinderGeometry(HEXR * .74, HEXR * .74, .5, 6), honeyM, 0, 0, 1.0, g); hon.rotation.x = Math.PI / 2; hon.visible = false; g.userData = { hon, born: 0 }; cells.push(g); });
  const combBee = mkBee(.9, null); combBee.position.set(-12, 0, 6); combBee.rotation.y = 1.0; combG.add(combBee);

  // ---- seed station: dandelion, burr bush, berry bush, palm by a pond, and a flower for the bee ----
  const seedG = new THREE.Group(); seedG.position.set(SITES[2].prop[0], 0, SITES[2].prop[1]); scene.add(seedG);
  const dand = new THREE.Group(); dand.position.set(-18, 0, 0); seedG.add(dand); mesh(Cyl(.35, .5, 12, 7), std(0x3c8a2c), 0, 6, 0, dand);
  const puff = mesh(new THREE.SphereGeometry(3.2, 20, 14), std(0xffffff, { roughness: 1 }), 0, 13, 0, dand); puff.material.transparent = true; puff.material.opacity = .85;
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1); mesh(Cyl(.04, .04, 1.6, 4), std(0xeeeeee), Math.sin(b) * Math.cos(a) * 3.6, 13 + Math.cos(b) * 3.6, Math.sin(b) * Math.sin(a) * 3.6, dand).lookAt(dand.position.x, 13, dand.position.z); }
  const burrG = new THREE.Group(); burrG.position.set(-7, 0, 2); seedG.add(burrG); mesh(Cyl(.5, .7, 8, 7), std(0x4f7d2c), 0, 4, 0, burrG);
  for (let i = 0; i < 6; i++) { const bb = mesh(new THREE.IcosahedronGeometry(1.5, 1), std(0x7a4a22, { flatShading: true }), Math.cos(i * 1.05) * 2.4, 7 + (i % 3), Math.sin(i * 1.05) * 2.4, burrG); bb.scale.setScalar(1 - (i % 2) * .15); }
  const berryG = new THREE.Group(); berryG.position.set(6, 0, 0); seedG.add(berryG);
  for (let i = 0; i < 4; i++) mesh(Ball(3.6), std(0x2f8a3a, { roughness: .8 }), (i - 1.5) * 2.6, 3.2 + (i % 2) * 1.2, (i % 2) * 1.4, berryG);
  for (let i = 0; i < 18; i++) mesh(Ball(.5), std(0xe0203a, { roughness: .2 }), (Math.random() - .5) * 9, 2 + Math.random() * 5, 2.5 + Math.random() * 2.5, berryG);
  const pond = mesh(new THREE.CircleGeometry(8, 32), new THREE.MeshStandardMaterial({ color: C(0x3aa0ff), roughness: .1, metalness: .1, transparent: true, opacity: .9 }), 20, .08, 2, seedG); pond.rotation.x = -Math.PI / 2; pond.castShadow = false;
  const palm = new THREE.Group(); palm.position.set(13, 0, 3); seedG.add(palm); mesh(Cyl(.5, .9, 12, 8), std(0x9a6b34), 0, 6, 0, palm).rotation.z = .12;
  for (let i = 0; i < 6; i++) { const f = mesh(Ball(3.2), std(0x2f9e44), Math.cos(i * 1.05) * 2.2, 12.2, Math.sin(i * 1.05) * 2.2, palm); f.scale.set(1, .1, .35); f.rotation.y = -i * 1.05; }
  mesh(Ball(.9), std(0x5b3a1a), 1, 11, 1, palm); mesh(Ball(.9), std(0x5b3a1a), -.6, 10.8, .6, palm);
  const pflower = new THREE.Group(); pflower.position.set(-1, 0, 12); seedG.add(pflower); mesh(Cyl(.3, .4, 7, 7), std(0x3c8a2c), 0, 3.5, 0, pflower);
  for (let k = 0; k < 8; k++) { const p = mesh(Ball(1.3), std(0xffd23f), Math.cos(k * .785) * 2.1, 7, Math.sin(k * .785) * 2.1, pflower); p.scale.set(1.2, .25, .7); p.rotation.y = -k * .785; } mesh(Ball(1.2), std(0x7a3b0a), 0, 7.2, 0, pflower).scale.y = .6;
  const pbee = mkBee(.8, g => { for (const s of [-1, 1]) mesh(Ball(.5), pollenBlob, s * 1.3, .5, -.2, g); }); pbee.position.set(-4, 7.5, 12); pbee.rotation.y = 1.5; seedG.add(pbee);
  const DEST = { wind: [-18, 0, 26, 0xffffff], animal: [-4, 0, -22, 0xa0642c], bird: [18, 0, -20, 0xe0203a], water: [30, 0, 20, 0x8a5a2e] };
  const flyers = [], sprouts = []; let sproutN = 0;

  const glow = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const pads = SITES.map(s => { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); scene.add(g);
    const ring = mesh(new THREE.TorusGeometry(5, .35, 8, 48), new THREE.MeshBasicMaterial({ color: s.col }), 0, .5, 0, g); ring.rotation.x = Math.PI / 2;
    const beam = new THREE.Mesh(Cyl(4.4, 4.4, 50), new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 25; g.add(beam);
    return { ...s, ring, beam }; });

  // ---- the bee ----
  const craft = new THREE.Group(); scene.add(craft); const hull = new THREE.Group(); hull.scale.setScalar(1.15); craft.add(hull);
  [[-1.9, .7, black], [-1.25, 1.2, yellow], [-.45, 1.4, black], [.35, 1.3, yellow]].forEach(([z, r, m]) => { const b = mesh(Ball(r), m, 0, 2, z, hull); b.scale.z = .65; });
  mesh(Ball(.95), black, 0, 2.2, 1.45, hull);
  for (const s of [-1, 1]) { mesh(Ball(.42), std(0xffffff), s * .5, 2.45, 2.15, hull); mesh(Ball(.22), black, s * .52, 2.45, 2.52, hull); leg(hull, s * .3, 2.9, 1.8, s * .9, 4, 2.6, black, .09); mesh(Ball(.2), black, s * .9, 4, 2.6, hull);
    for (const z of [-.8, 0, .8]) leg(hull, s * .7, 1.4, z, s * 1.3, .3, z - .2, black, .1); }
  const wingM = new THREE.MeshPhysicalMaterial({ color: C(0xdff4ff), transparent: true, opacity: .55, roughness: .05, side: THREE.DoubleSide });
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .6, 3.1, -.2); hull.add(w); const m = mesh(Ball(1.5), wingM, s * 1.5, 0, -.3, w); m.scale.set(1.15, .05, .6); m.castShadow = false; return w; });
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.6, 12), new THREE.MeshBasicMaterial({ color: 0xffe14a })); arrow.rotation.x = Math.PI / 2; const arrowG = new THREE.Group(); arrowG.add(arrow); scene.add(arrowG);

  const N = 500, pPos = new Float32Array(N * 3), pVel = new Float32Array(N * 3), pLife = new Float32Array(N), pCol = new Float32Array(N * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1, map: glow, vertexColors: true, transparent: true, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  let pi = 0; const burst = (p, col, n = 30, sp = 7) => { const c = C(col); for (let k = 0; k < n; k++) { const i = pi++ % N; pPos.set([p.x, p.y, p.z], i * 3); pVel.set([(Math.random() - .5) * sp, Math.random() * sp, (Math.random() - .5) * sp], i * 3); pLife[i] = .9; pCol.set([c.r, c.g, c.b], i * 3); } };
  const wp = o => o.getWorldPosition(new THREE.Vector3());

  const keys = {}; const st = { x: 0, z: 8, yaw: Math.PI, speed: 0, landed: false, near: null };
  const kmap = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
  const onKey = (e, v) => {
    if (!api.driving || (e.target.closest && e.target.closest("input,textarea,select"))) return;
    if (kmap[e.code]) { keys[kmap[e.code]] = v; e.preventDefault(); }
    if (e.code === "Space" && v && !e.repeat) { e.preventDefault(); opts.onSpace && opts.onSpace(st.near && st.near.id); }
  };
  addEventListener("keydown", e => onKey(e, true)); addEventListener("keyup", e => onKey(e, false));
  const api = {
    driving: true, st, camera, target: null, done: {},
    hold(k, v) { keys[k] = v; },
    park(id) { const s = pads.find(q => q.id === id); if (s) { st.landed = true; st.tx = s.x; st.tz = s.z; Object.keys(keys).forEach(k => keys[k] = false); } },
    leave() { st.landed = false; },
    cheer(job) { const o = { queen, nurse, forager }[job]; if (o) burst(wp(o).add(V(0, 4, 0)), job === "queen" ? 0xff3d81 : 0xffe14a, 50, 10); },
    comb(n) { cells.forEach((c, i) => { if (i < n && !c.visible) { c.visible = true; c.userData.born = 1; burst(wp(c).add(V(0, 0, 2)), 0xffc61a, 14, 6); } else if (i >= n) c.visible = false; }); },
    honey(n) { cells.forEach((c, i) => { const on = i < n; if (on && !c.userData.hon.visible) burst(wp(c).add(V(0, 0, 2)), 0xffb300, 16, 6); c.userData.hon.visible = on; }); },
    pollinate() { burst(wp(pbee).add(V(0, 0, 1)), 0xffd23f, 40, 9); burst(wp(pflower).add(V(0, 7, 0)), 0xffd23f, 30, 6); },
    seed(kind) { const d = DEST[kind]; if (!d) return; const from = { wind: dand, animal: burrG, bird: berryG, water: palm }[kind]; const s = mesh(Ball(.7), std(kind === "wind" ? 0xffffff : d[3]), 0, 0, 0, scene); const p0 = wp(from).add(V(0, kind === "wind" ? 13 : 6, 0));
      flyers.push({ m: s, a: p0, b: wp(seedG).add(V(d[0], 0, d[2])), t: 0, kind, col: d[3] }); burst(p0, d[3], 26, 10); },
    resize() { const r = host.getBoundingClientRect(); const w = Math.max(200, r.width), h = Math.max(200, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
  };
  addEventListener("resize", () => api.resize()); api.resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => api.resize()).observe(host);

  const camPos = V(0, 30, 40), camLook = V(0, 0, 0); let last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; const red = opts.reduced();
    if (!st.landed && api.driving) {
      st.speed += (((keys.f ? 1 : 0) - (keys.b ? .6 : 0)) * 24 - st.speed) * Math.min(1, dt * 1.8); st.yaw += ((keys.l ? 1 : 0) - (keys.r ? 1 : 0)) * dt * 1.8;
      const nx = st.x + Math.sin(st.yaw) * st.speed * dt, nz = st.z + Math.cos(st.yaw) * st.speed * dt;
      if (Math.hypot(nx, nz) < 92) { st.x = nx; st.z = nz; } else st.speed *= .3;
    } else if (st.landed) { st.speed *= .8; st.x += (st.tx - st.x) * Math.min(1, dt * 3); st.z += (st.tz - st.z) * Math.min(1, dt * 3); }
    craft.position.set(st.x, (st.landed ? .2 : 3.2) * 1 + (red ? 0 : Math.sin(t * 4) * (st.landed ? .05 : .5)), st.z); craft.rotation.y = st.yaw;
    wings.forEach((w, i) => w.rotation.z = red ? 0 : (i ? 1 : -1) * Math.sin(t * (st.landed ? 6 : 38)) * .5);
    st.near = null; let best = 11;
    pads.forEach(s => { const d = Math.hypot(s.x - st.x, s.z - st.z); if (d < best) { best = d; st.near = s; } s.ring.rotation.z += dt; s.beam.material.opacity = api.done[s.id] ? .04 : .12; });
    opts.onNear && opts.onNear(st.near ? st.near.id : null, st.landed);
    const tgt = pads.find(s => s.id === api.target); arrowG.visible = !!tgt && !st.landed;
    if (tgt) { arrowG.position.set(st.x, 8, st.z); arrowG.lookAt(tgt.x, 8, tgt.z); arrow.position.z = 2 + (red ? 0 : Math.sin(t * 4) * .4); }
    clouds.forEach(c => { if (!red) c.position.x += dt * 1.2; if (c.position.x > 160) c.position.x = -160; });
    queen.rotation.y = -1.9 + (red ? 0 : Math.sin(t * .8) * .25); combBee.rotation.y = 1 + (red ? 0 : Math.sin(t) * .2);
    [queen, nurse, forager, combBee, pbee].forEach((b, i) => b.userData.wings.forEach((w, k) => w.rotation.z = red ? 0 : (k ? 1 : -1) * Math.sin(t * 30 + i) * .45));
    orbit.forEach(b => { const u = t * .9 + b.userData.i * 1.26, r = 12 + b.userData.i; b.position.set(Math.cos(u) * r, 6 + Math.sin(t * 2 + b.userData.i) * 1.2, Math.sin(u) * r + 2); b.rotation.y = -u + Math.PI; b.userData.wings.forEach((w, k) => w.rotation.z = red ? 0 : (k ? 1 : -1) * Math.sin(t * 40 + b.userData.i) * .5); });
    cells.forEach(c => { if (c.userData.born > 0) { c.userData.born = Math.max(0, c.userData.born - dt * 3); const s = 1 - c.userData.born * .7; c.scale.setScalar(Math.max(.3, s)); } else c.scale.setScalar(1); });
    for (let i = flyers.length - 1; i >= 0; i--) { const f = flyers[i]; f.t += dt / (f.kind === "wind" ? 2.6 : 2); const u = Math.min(1, f.t);
      f.m.position.lerpVectors(f.a, f.b, u); f.m.position.y = f.a.y * (1 - u) + (f.kind === "water" ? .3 : 0) * u + Math.sin(u * Math.PI) * (f.kind === "wind" ? 6 : 9);
      if (f.kind === "wind") f.m.position.x += Math.sin(u * 14) * 1.2;
      if (u >= 1) { scene.remove(f.m); const sp = mesh(new THREE.ConeGeometry(.6, 2.4, 6), std(0x4ade80), f.b.x, 1.2, f.b.z); sp.scale.setScalar(.2); sp.userData.g = 0; sproutN++; sprouts.push(sp); burst(V(f.b.x, 1, f.b.z), 0x4ade80, 24, 6); flyers.splice(i, 1); } }
    sprouts.forEach(s => { s.userData.g = Math.min(1, s.userData.g + dt * .8); s.scale.setScalar(.2 + s.userData.g * .8); });
    flowers.forEach((f, i) => { if (!red) f.rotation.z = Math.sin(t * 1.3 + i) * .03; });
    for (let i = 0; i < N; i++) { if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue; } pLife[i] -= dt; pVel[i * 3 + 1] -= 10 * dt; for (let k = 0; k < 3; k++) pPos[i * 3 + k] += pVel[i * 3 + k] * dt; }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    const lp = st.landed && pads.find(s => Math.hypot(s.x - st.tx, s.z - st.tz) < 1); let want, lookAt;
    if (lp) { const Lk = V(lp.prop[0], { hive: 5, comb: 12, seeds: 7 }[lp.id], lp.prop[1]), d = V(lp.x - Lk.x, 0, lp.z - Lk.z).normalize();
      want = Lk.clone().addScaledVector(d, lp.dist); want.y = Lk.y + lp.dist * .3;
      lookAt = Lk.clone().addScaledVector(V(-d.z, 0, d.x), camera.aspect > 1.1 ? -lp.dist * .24 : 0); }
    else { want = V(st.x - Math.sin(st.yaw) * 18, 10, st.z - Math.cos(st.yaw) * 18); lookAt = V(st.x + Math.sin(st.yaw) * 8, 2, st.z + Math.cos(st.yaw) * 8); }
    camPos.lerp(want, Math.min(1, dt * 2.6)); camera.position.copy(camPos); camLook.lerp(lookAt, Math.min(1, dt * 3)); camera.lookAt(camLook);
    sun.position.set(st.x + 60, 120, st.z + 40); sun.target.position.set(st.x, 0, st.z);
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return api;
}
