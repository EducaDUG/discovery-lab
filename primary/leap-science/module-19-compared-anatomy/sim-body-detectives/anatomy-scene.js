/* Body Detectives - real-time PBR 3D garden (vendored Three.js r13x).
   Three stages in one world: the Trio (human, cow, daisy on photo pedestals + a living 3D daisy),
   the Five Classes arc (fish, amphibian, reptile, bird, mammal) and the Tree of Life.
   The scene only DISPLAYS state; all game logic lives in anatomy-ui.js. */
export function loadThree() {
  if (window.THREE) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement("script");
    s.src = "../../../../engine/vendor/three.min.js"; s.onload = res; s.onerror = rej; document.head.append(s); });
}

import { buildFarm, FARM_POS } from "./farm-scene.js?v=3";
import { dressWorld } from "./world-models.js?v=5";
import { makeExplorer } from "./explore.js?v=6";
export const TRIO = ["human", "cow", "daisy"];
export const CLASSES = ["fish", "frog", "lizard", "bird", "cow"];
export const TREE = ["daisy", "fish", "frog", "lizard", "bird", "cow", "human"];

export async function initScene(view, opts = {}) {
  try { await loadThree(); } catch (e) { return null; }
  const THREE = window.THREE; let gl = null;
  try { const c = document.createElement("canvas"); gl = c.getContext("webgl2") || c.getContext("webgl"); } catch (e) {}
  if (!gl) return null;
  const reduced = opts.reduced || (() => false);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9ad6f2); scene.fog = new THREE.Fog(0xcfe9f7, 70, 290);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 700);
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const tex = (w, h, draw, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const noiseTex = (base, specks, rep, n = 2600) => tex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = specks[(Math.random() * specks.length) | 0]; g.globalAlpha = rnd(.08, .35); const r = rnd(1, 4.5); g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 7); g.fill(); }
    g.globalAlpha = 1; }, rep);
  const glowTex = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.35, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(color), roughness: .85, metalness: 0 }, o));
  const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
  const emojiTex = (e, bg) => tex(128, 128, g => { if (bg) { g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 6; g.stroke(); }
    g.font = "78px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 64, 70); });
  const sprite = (t, s = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(s, s, s); return sp; };

  /* ---------- sky, light, ground ---------- */
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(560, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false,
    map: tex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3a86d6"); gr.addColorStop(.48, "#9ad6f2"); gr.addColorStop(.6, "#fff0d2"); gr.addColorStop(1, "#cdeccf"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })));
  scene.add(new THREE.HemisphereLight(0xd6edff, 0x5d8a3e, .8));
  const sunL = new THREE.DirectionalLight(0xfff1d6, 1.9); sunL.position.set(-22, 34, 18); sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048);
  Object.assign(sunL.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 110 }); sunL.shadow.bias = -.0006; scene.add(sunL);
  const grassTex = noiseTex("#4c8f37", ["#3b7a2b", "#6aad45", "#86c25a", "#2f6522"], 14, 4200);
  const ground = mesh(new THREE.CircleGeometry(260, 72), M(0x4c8f37, { map: grassTex }), 0, 0, 0, false); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const pathMat = M(0xc9b48a, { map: noiseTex("#c9b48a", ["#b39b6c", "#ddd0a8", "#9c8557"], 4) });
  const plaza = mesh(new THREE.CircleGeometry(19, 56), pathMat, 0, .02, 5, false); plaza.rotation.x = -Math.PI / 2; scene.add(plaza);
  /* distant hills + trees + flowers (dressing, never empty) */
  const hillMat = M(0x5f9e45, { map: noiseTex("#5f9e45", ["#4a8a35", "#79b85a"], 3) });
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, r = rnd(92, 105); const h = mesh(new THREE.SphereGeometry(rnd(10, 18), 16, 10), hillMat, Math.cos(a) * r, -4, Math.sin(a) * r, false); h.scale.y = .5; scene.add(h); }
  /* snow-capped mountain range on the horizon */
  const mtnGeo = (r, h, seed) => { const geo = new THREE.ConeGeometry(r, h, 9, 7); const pos = geo.attributes.position, cols = [];
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), f = (y + h / 2) / h;
      const n = Math.sin(x * .21 + seed) * Math.cos(z * .17 + seed * 2) * r * .14 * (1 - f) + (f < .98 ? rnd(-1, 1) * r * .05 : 0);
      pos.setXYZ(i, x + x / r * n, y + (f > .02 && f < .98 ? rnd(-1, 1) * h * .03 : 0), z + z / r * n);
      const c = f > .66 + Math.sin(x + seed) * .05 ? [.97, .98, 1] : f > .42 ? [.5, .49, .5] : f > .2 ? [.38, .44, .33] : [.27, .45, .22]; cols.push(...c); }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals(); return geo; };
  const mtnMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28 + rnd(-.08, .08), r = rnd(175, 215), H = rnd(55, 110), R0 = rnd(38, 60);
    const m = new THREE.Mesh(mtnGeo(R0, H, i), mtnMat); m.position.set(Math.cos(a) * r, H / 2 - 3, Math.sin(a) * r); m.rotation.y = rnd(0, 6); m.receiveShadow = true; scene.add(m); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28 + .2, r = rnd(140, 160), H = rnd(28, 45);
    const m = new THREE.Mesh(mtnGeo(rnd(26, 38), H, i + 40), mtnMat); m.position.set(Math.cos(a) * r, H / 2 - 3, Math.sin(a) * r); scene.add(m); }
  const trunkMat = M(0x6b4a2b, { map: noiseTex("#6b4a2b", ["#4f341c", "#86613b"], 2) }), crownMat = M(0x2f7f32, { roughness: .75, map: noiseTex("#2f7f32", ["#246626", "#4a9a3e", "#1c5420"], 2) });
  for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), r = rnd(26, 70), x = Math.cos(a) * r, z = Math.sin(a) * r, s = rnd(.8, 1.5); if (Math.hypot(x - 44, z) < 20 || Math.hypot(x, z + 38) < 20 || Math.hypot(x, z - 30) < 26 || Math.hypot(x - FARM_POS.x, z - FARM_POS.z) < 34) continue;
    const t = mesh(new THREE.CylinderGeometry(.3 * s, .45 * s, 3 * s, 8), trunkMat, x, 1.5 * s, z); scene.add(t);
    const cr = mesh(new THREE.IcosahedronGeometry(2.2 * s, 1), crownMat, x, 4 * s, z); scene.add(cr); }
  const flowerCols = [0xffffff, 0xffd84a, 0xff7aa8, 0xb38cff];
  for (let i = 0; i < 160; i++) { const a = rnd(0, 6.28), r = rnd(16, 34); const f = mesh(new THREE.SphereGeometry(.13, 6, 4), M(flowerCols[i % 4], { roughness: .5 }), Math.cos(a) * r, .14, Math.sin(a) * r, false); scene.add(f); }

  /* ---------- photo plaques ---------- */
  const loader = new THREE.TextureLoader(); const photoTex = {};
  const getPhoto = k => { if (!photoTex[k]) { photoTex[k] = loader.load("photos/" + k + ".jpg"); photoTex[k].encoding = THREE.sRGBEncoding; photoTex[k].anisotropy = 4; } return photoTex[k]; };
  const ASPECT = { human: 331 / 554, cow: 960 / 641, daisy: 960 / 640, bird: 960 / 768, fish: 4 / 3, frog: 4 / 3, lizard: 4 / 3 };
  const stoneMat = M(0xb8b0a2, { map: noiseTex("#b8b0a2", ["#9c9486", "#d4ccbe", "#857d70"], 2), roughness: .9 });
  const frameMat = M(0x3b2a1c, { roughness: .45, metalness: .1 });
  const plaques = {};
  function makePlaque(key, h = 3.2) {
    const g = new THREE.Group(); const ar = ASPECT[key] || 1.3, w = h * ar;
    const ped = mesh(new THREE.CylinderGeometry(1.5, 1.8, 1.2, 24), stoneMat, 0, .6, 0); g.add(ped);
    const post = mesh(new THREE.BoxGeometry(.25, 1.4, .25), frameMat, 0, 1.9, -.1); g.add(post);
    const board = new THREE.Group(); board.position.y = 2.6 + h / 2; g.add(board);
    board.add(mesh(new THREE.BoxGeometry(w + .3, h + .3, .18), frameMat, 0, 0, -.1));
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: getPhoto(key), roughness: .55 })); ph.position.z = .005; board.add(ph);
    const halo = sprite(glowTex, 1); halo.material.color = new THREE.Color(0xfff2a8); halo.material.opacity = 0; halo.scale.set(w + 3, h + 3, 1); halo.position.z = -.3; board.add(halo);
    g.userData = { board, halo, h, badges: [], key }; return g;
  }

  /* ---------- stage 1: TRIO + living daisy ---------- */
  const trio = new THREE.Group(); scene.add(trio);
  const TRIO_X = { human: -7, cow: 0, daisy: 7 };
  TRIO.forEach(k => { const p = makePlaque(k); p.position.set(TRIO_X[k], 0, 0); trio.add(p); plaques["trio:" + k] = p; });
  /* a 3D daisy in a pot next to the daisy plaque */
  const daisy = new THREE.Group(); daisy.position.set(10.2, 0, 2.4); trio.add(daisy);
  daisy.add(mesh(new THREE.CylinderGeometry(.9, .7, 1.1, 20), M(0xb8562e, { roughness: .8 }), 0, .55, 0));
  daisy.add(mesh(new THREE.CylinderGeometry(.82, .82, .1, 20), M(0x4a3522, { map: noiseTex("#4a3522", ["#2f2114", "#6b4f33"], 1) }), 0, 1.08, 0));
  const plant = new THREE.Group(); plant.position.y = 1.1; daisy.add(plant);
  const stemMat = M(0x3f8f2f, { roughness: .6 }), petalMat = M(0xffffff, { roughness: .45, side: THREE.DoubleSide }), coreMat = M(0xffc823, { roughness: .5, emissive: C(0x553a00), emissiveIntensity: .25 });
  plant.add(mesh(new THREE.CylinderGeometry(.06, .08, 2.2, 8), stemMat, 0, 1.1, 0));
  for (let i = 0; i < 5; i++) { const lf = mesh(new THREE.SphereGeometry(.5, 12, 8), M(0x3d9a35, { roughness: .6 }), 0, .15, 0); lf.scale.set(.32, .08, 1); const a = i / 5 * 6.28;
    lf.position.set(Math.cos(a) * .45, .14, Math.sin(a) * .45); lf.rotation.y = -a + Math.PI / 2; plant.add(lf); }
  const head = new THREE.Group(); head.position.y = 2.25; head.rotation.x = .5; plant.add(head);
  const core = mesh(new THREE.SphereGeometry(.22, 16, 10), coreMat, 0, 0, 0); core.scale.set(1, .55, 1); head.add(core);
  for (let i = 0; i < 18; i++) { const pt = mesh(new THREE.PlaneGeometry(.14, .62), petalMat, 0, 0, 0); const a = i / 18 * 6.28;
    pt.position.set(Math.cos(a) * .48, 0, Math.sin(a) * .48); pt.rotation.set(-Math.PI / 2, 0, -a + Math.PI / 2); head.add(pt); }
  /* roots (shown through a glass pot when we look at "roots") */
  const roots = new THREE.Group(); roots.position.y = .9; daisy.add(roots);
  for (let i = 0; i < 7; i++) { const pts = []; let x = 0, y = 0, z = 0; for (let j = 0; j < 5; j++) { pts.push(new THREE.Vector3(x, y, z)); x += rnd(-.18, .18); y -= .16; z += rnd(-.18, .18); }
    roots.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, .025, 5), M(0xd9c09a))); }
  roots.visible = false;
  /* the Sun and its rays (used by the photosynthesis mission) */
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(1.6, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false }));
  sunBall.position.set(15, 14, -4); trio.add(sunBall);
  const sunGlow = sprite(glowTex, 9); sunGlow.material.color = new THREE.Color(0xffe27a); sunGlow.position.copy(sunBall.position); trio.add(sunGlow);
  const cloud = new THREE.Group(); cloud.position.set(5, 12, -2); trio.add(cloud);
  [[0, 0, 0, 1.3], [1.3, -.2, 0, 1], [-1.3, -.2, 0, 1], [.6, .6, 0, .9]].forEach(([x, y, z, r]) => cloud.add(mesh(new THREE.SphereGeometry(r, 14, 10), M(0xffffff, { roughness: 1 }), x, y, z, false)));
  /* food plate near cow & human */
  const plate = new THREE.Group(); plate.position.set(-3.5, 0, 3); trio.add(plate);
  plate.add(mesh(new THREE.CylinderGeometry(1, 1, .12, 24), M(0xf4f4f4, { roughness: .3 }), 0, .1, 0));
  const plateItem = sprite(emojiTex("🍎"), 1.3); plateItem.position.y = 1; plate.add(plateItem); plate.visible = false;

  /* ---------- stage 2: FIVE CLASSES arc ---------- */
  const classes = new THREE.Group(); classes.position.set(0, 0, -42); scene.add(classes);
  CLASSES.forEach((k, i) => { const p = makePlaque(k, 2.6); const a = (i - 2) * .38; p.position.set(Math.sin(a) * 14, 0, -Math.cos(a) * 14 + 14); p.rotation.y = -a; classes.add(p); plaques["cls:" + k] = p; });
  /* a little pond for the classes stage (fish & frogs start in water) */
  const pond = mesh(new THREE.CircleGeometry(4, 32), M(0x2c86b8, { roughness: .15, metalness: .2, map: noiseTex("#2c86b8", ["#56b7e0", "#1d6a96", "#fff"], 3) }), 0, .04, 8, false); pond.rotation.x = -Math.PI / 2; classes.add(pond);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; classes.add(mesh(new THREE.DodecahedronGeometry(rnd(.35, .6), 0), stoneMat, Math.cos(a) * 4.3, .15, 8 + Math.sin(a) * 4.3)); }

  /* ---------- stage 3: TREE OF LIFE ---------- */
  const tree = new THREE.Group(); tree.position.set(44, 0, 0); scene.add(tree);
  const barkMat = M(0x7a5232, { map: noiseTex("#7a5232", ["#5a3a20", "#93693f", "#4a2f19"], 2), roughness: .9 });
  const rootOrb = sprite(glowTex, 4); rootOrb.material.color = new THREE.Color(0xfff27a); rootOrb.position.set(0, .8, 0); tree.add(rootOrb);
  const rootStar = sprite(emojiTex("🌱", "#2e7d32"), 1.4); rootStar.position.set(0, .9, 0); tree.add(rootStar);
  const tube = (pts, r) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 24, r, 8), barkMat);
  /* branch tips: daisy splits off first at the bottom; then fish, frog, lizard, bird, cow; human at the top next to cow */
  const TIP = { daisy: [-7.5, 4.5, 0], fish: [7.5, 6.5, 0], frog: [-7.5, 10, 0], lizard: [7.5, 12.5, 0], bird: [-6.5, 16, 0], cow: [6, 18.5, 0], human: [-1.2, 22, 0] };
  const SPLIT = { daisy: [0, 1.5, 0], fish: [0, 3.5, 0], frog: [0, 7, 0], lizard: [0, 10, 0], bird: [0, 12.8, 0], cow: [0, 16, 0], human: [0, 17, 0] };
  const branches = {}; tree.add(tube([[0, .2, 0], [0, 6, 0], [.2, 12, 0], [.3, 17, 0]], .45)).castShadow = true;
  TREE.forEach(k => { const s = SPLIT[k], t = TIP[k]; const b = tube([[0, 0, 0], [t[0] * .5, (t[1] - s[1]) * .65, 0], [t[0], t[1] - s[1] - 1.6, 0]], .24); b.position.set(...s); b.castShadow = true; tree.add(b); b.scale.setScalar(.001);
    const p = makePlaque(k, 2.6); p.userData.board.parent.remove(p.userData.board); const bd = p.userData.board; bd.position.set(t[0], t[1], 0); bd.scale.setScalar(.001); tree.add(bd);
    branches[k] = { b, bd, grow: 0, target: 0 }; plaques["tree:" + k] = { userData: { board: bd, halo: bd.children[2], badges: [] }, position: bd.position }; });
  const ground2 = mesh(new THREE.CircleGeometry(12, 40), M(0x3f7d2e, { map: noiseTex("#3f7d2e", ["#2e6522", "#5a9a3e"], 3) }), 0, .03, 0, false); ground2.rotation.x = -Math.PI / 2; tree.add(ground2);

  /* ---------- idle life: pollen motes + butterflies ---------- */
  const moteN = 260, mg = new THREE.BufferGeometry(), mp = new Float32Array(moteN * 3);
  for (let i = 0; i < moteN; i++) { mp[i * 3] = rnd(-60, 60); mp[i * 3 + 1] = rnd(.5, 12); mp[i * 3 + 2] = rnd(-60, 30); }
  mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: .22, map: glowTex, color: 0xfff6c0, transparent: true, depthWrite: false, opacity: .85 })); scene.add(motes);
  const flies = []; for (let i = 0; i < 5; i++) { const f = sprite(emojiTex("🦋"), .9); f.userData = { a: rnd(0, 6), r: rnd(9, 14), s: rnd(.3, .6), y: rnd(2, 6), cx: i < 3 ? 0 : 44, cz: i < 3 ? 2 : 0 }; scene.add(f); flies.push(f); }

  const avoid = (x, z, pad = 0) => Math.hypot(x, z - 8) < 28 + pad || Math.hypot(x, z + 34) < 24 + pad || Math.hypot(x - 44, z - 10) < 26 + pad || Math.hypot(x - FARM_POS.x, z - FARM_POS.z) < 33 + pad;
  let world = null; dressWorld({ THREE, scene, FARM_POS, reduced, avoid }).then(w => world = w).catch(e => console.warn(e));
  const farm = buildFarm({ THREE, scene, M, mesh, noiseTex, tex, sprite, emojiTex, glowTex, rnd, C });

  /* ---------- particles: flows (photosynthesis, food) + bursts ---------- */
  const flows = [];
  function flow(from, to, emoji, n = 10, dur = 1.6) {
    const t = emojiTex(emoji); for (let i = 0; i < (reduced() ? 3 : n); i++) { const s = sprite(t, .7); s.position.copy(from); scene.add(s);
      flows.push({ s, from: from.clone(), to: to.clone(), t: -i * .09, dur, wob: rnd(-1.2, 1.2) }); }
  }
  const W = (obj, y = 0) => { const v = new THREE.Vector3(); obj.getWorldPosition(v); v.y += y; return v; };

  /* ---------- camera ---------- */
  const STAGE = { trio: { tg: new THREE.Vector3(1.5, 5.2, 0), d: 30, th: 0, ph: 1.25 }, classes: { tg: new THREE.Vector3(0, 3.5, -38), d: 25, th: 0, ph: 1.2 }, tree: { tg: new THREE.Vector3(44, 12.8, 0), d: 33, th: 0, ph: 1.4 }, farm: { tg: new THREE.Vector3(FARM_POS.x + 1, 1, FARM_POS.z), d: 46, th: 0, ph: .95 } };
  const cam = { th: 0, ph: 1.25, d: 30, tg: STAGE.trio.tg.clone(), th0: 0, ph0: 1.2, d0: 27, tg0: STAGE.trio.tg.clone(), drag: false, idle: 0, punch: 0, mode: "trio" };
  const el = renderer.domElement; let pd = null, last = null, travel = 0;
  el.addEventListener("pointerdown", e => { pd = { x: e.clientX, y: e.clientY }; travel = 0; last = pd; cam.drag = true; el.style.cursor = "grabbing"; try { el.setPointerCapture(e.pointerId); } catch (x) {} });
  el.addEventListener("pointermove", e => { if (!pd) return; const dx = e.clientX - last.x, dy = e.clientY - last.y; travel += Math.hypot(dx, dy); last = { x: e.clientX, y: e.clientY };
    cam.th0 = Math.max(-1.1, Math.min(1.1, cam.th0 - dx * .006)); cam.ph0 = Math.min(1.45, Math.max(.6, cam.ph0 - dy * .005)); });
  const up = () => { pd = null; cam.drag = false; cam.idle = 0; el.style.cursor = "grab"; };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  el.addEventListener("wheel", e => { e.preventDefault(); cam.d0 = Math.max(12, Math.min(60, cam.d0 + e.deltaY * .02)); }, { passive: false });
  /* tap a photo plaque in 3D = same as tapping its card */
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  el.addEventListener("click", e => { if (travel > 8 || !api.onPick) return; const r = el.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(v2, camera);
    if (cam.mode === "farm") { const n = farm.pick(ray); if (n) api.onPick(n, e); return; }
    const pref = cam.mode === "trio" ? "trio:" : cam.mode === "classes" ? "cls:" : "tree:";
    const list = Object.entries(plaques).filter(([k]) => k.startsWith(pref)).map(([k, p]) => ({ k: k.slice(pref.length), b: p.userData.board }));
    const hits = ray.intersectObjects(list.map(x => x.b), true); if (!hits.length) return;
    let o = hits[0].object; while (o && !list.find(x => x.b === o)) o = o.parent; const f = list.find(x => x.b === o); if (f) api.onPick(f.k, e); });

  const explorer = makeExplorer({ THREE, scene, camera, el, view, sprite, emojiTex, glowTex, reduced, punch: () => { if (!reduced()) cam.punch = .6; } });
  const resize = () => { const r = view.getBoundingClientRect(); const w = Math.max(10, r.width), h = Math.max(10, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(view); resize();

  let tm = 0, prev = performance.now(), bloom = 0, bloomT = 0;
  const pulses = [];
  function frame() {
    if (!document.body.contains(el)) { ro.disconnect(); return; }
    const now = performance.now(), dt = Math.min(.05, (now - prev) / 1000); prev = now; tm += dt; const rd = reduced();
    cam.idle += dt; if (!cam.drag && !rd && cam.idle > 3) cam.th0 = Math.sin(tm * .12) * .22;
    const k = 1 - Math.pow(.02, dt);
    cam.th += (cam.th0 - cam.th) * k; cam.ph += (cam.ph0 - cam.ph) * k; cam.d += (cam.d0 - cam.d) * k; cam.tg.lerp(cam.tg0, k);
    cam.punch *= Math.pow(.05, dt);
    const d = cam.d * (camera.aspect < 1 ? 1.1 / Math.max(.55, camera.aspect) : 1) - cam.punch * 4;
    if (!explorer.update(dt)) { camera.position.set(cam.tg.x + Math.sin(cam.th) * Math.sin(cam.ph) * d, cam.tg.y + Math.cos(cam.ph) * d, cam.tg.z + Math.cos(cam.th) * Math.sin(cam.ph) * d); camera.lookAt(cam.tg); }
    if (world) world.update(dt, tm);
    /* idle motion */
    if (!rd) { const a = mg.attributes.position; for (let i = 0; i < moteN; i++) { a.array[i * 3 + 1] += Math.sin(tm + i) * .004 + .003; a.array[i * 3] += Math.cos(tm * .5 + i) * .006; if (a.array[i * 3 + 1] > 13) a.array[i * 3 + 1] = .5; } a.needsUpdate = true;
      flies.forEach(f => { const u = f.userData; u.a += dt * u.s; f.position.set(u.cx + Math.cos(u.a) * u.r, u.y + Math.sin(tm * 3 + u.a) * .4, u.cz + Math.sin(u.a) * u.r * .5); });
      plant.rotation.z = Math.sin(tm * 1.3) * .05; head.rotation.y += dt * .2; cloud.position.x = 5 + Math.sin(tm * .2) * 2; sunGlow.scale.setScalar(9 + Math.sin(tm * 2) * .4);
      rootOrb.scale.setScalar(4 + Math.sin(tm * 2.4) * .5); }
    Object.values(plaques).forEach((p, i) => { const b = p.userData.board; if (!rd && b.parent !== tree) b.position.y = 2.6 + p.userData.h / 2 + Math.sin(tm * 1.4 + i) * .06;
      p.userData.badges.forEach((s, j) => { s.position.x = (j % 3 - 1) * .95; s.position.y = (p.userData.h || 2) / 2 + .9 + Math.floor(j / 3) * .95 + (rd ? 0 : Math.sin(tm * 2 + j) * .08); }); });
    farm.update(dt, tm, rd);
    /* daisy growth */
    bloomT += (bloom - bloomT) * Math.min(1, dt * 2.5); plant.scale.setScalar(.75 + bloomT * .14); coreMat.emissiveIntensity = .25 + bloomT * .18;
    /* tree growth */
    Object.values(branches).forEach(B => { B.grow += (B.target - B.grow) * Math.min(1, dt * 2.2); const g = Math.max(.001, B.grow); B.b.scale.setScalar(g); B.bd.scale.setScalar(Math.max(.001, (g - .5) * 2)); });
    /* flows */
    for (let i = flows.length - 1; i >= 0; i--) { const f = flows[i]; f.t += dt / f.dur; if (f.t < 0) { f.s.visible = false; continue; } f.s.visible = true;
      const u = Math.min(1, f.t); f.s.position.lerpVectors(f.from, f.to, u); f.s.position.y += Math.sin(u * Math.PI) * 2; f.s.position.x += Math.sin(u * 6 + f.wob) * .25;
      f.s.material.opacity = u > .85 ? (1 - u) / .15 : 1; if (u >= 1) { scene.remove(f.s); flows.splice(i, 1); } }
    for (let i = pulses.length - 1; i >= 0; i--) { const p = pulses[i]; p.t += dt; p.h.material.opacity = Math.max(0, .9 * (1 - p.t / 1.4)); if (p.t > 1.4) pulses.splice(i, 1); }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const plaqueOf = key => plaques[(cam.mode === "trio" ? "trio:" : cam.mode === "classes" ? "cls:" : "tree:") + key];
  const api = {
    onPick: null,
    explorer,
    setMode(m) { if (m !== "explore") explorer.stop(); cam.mode = m; const s = STAGE[m]; cam.tg0.copy(s.tg); cam.d0 = s.d; cam.th0 = s.th; cam.ph0 = s.ph; cam.idle = 0; },
    focus(key, d = 13) { const p = plaqueOf(key); if (!p) return; const v = W(p.userData.board); cam.tg0.copy(v); cam.d0 = d; cam.th0 = 0; cam.idle = -4; },
    overview() { if (explorer.active) { explorer.recenter(); return; } api.setMode(cam.mode); },
    glow(key) { const p = plaqueOf(key); if (!p) return; pulses.push({ h: p.userData.halo, t: 0 }); },
    badge(stage, key, emoji, bg = "#16744f") { const p = plaques[stage + ":" + key]; if (!p || p.userData.board.parent === tree) return; const s = sprite(emojiTex(emoji, bg), .85);
      s.position.set(p.userData.badges.length % 2 ? .55 : -.55, 0, .3); p.userData.board.add(s); p.userData.badges.push(s); },
    clearBadges(stage) { Object.entries(plaques).forEach(([k, p]) => { if (!k.startsWith(stage + ":")) return; p.userData.badges.forEach(s => s.parent && s.parent.remove(s)); p.userData.badges = []; }); },
    feed(kind) { const head2 = W(head), base = W(daisy, 1.1);
      if (kind === "sun") flow(W(sunBall), head2, "✨", 12); if (kind === "water") { roots.visible = true; flow(W(daisy, -.2).add(new THREE.Vector3(0, 0, 0)), head2, "💧", 10); setTimeout(() => roots.visible = false, 2500); }
      if (kind === "air") flow(W(cloud), head2, "💨", 10); if (kind === "soil") { roots.visible = true; flow(base.clone().add(new THREE.Vector3(0, -1, 1)), head2, "🟤", 8); setTimeout(() => roots.visible = false, 2500); }
      if (kind === "sugar") flow(head2, base.clone().add(new THREE.Vector3(0, 6, 0)), "🍬", 14, 2); },
    setBloom(n) { bloom = n; },
    eat(key, emoji) { const p = plaqueOf(key); if (!p) return; plate.visible = true; plateItem.material.map = emojiTex(emoji); plate.position.set(TRIO_X[key] + 2.6, 0, 3); flow(W(plate, 1), W(p.userData.board, -1), emoji, 6, 1.2); setTimeout(() => plate.visible = false, 1800); },
    growTree(keys) { Object.entries(branches).forEach(([k, B]) => { B.target = keys.includes(k) ? 1 : 0; }); },
    punch() { if (!reduced()) cam.punch = 1; },
    worldPos(key, yOff = 0) { const p = plaqueOf(key); if (!p) return null; const v = W(p.userData.board, yOff).project(camera); const r = el.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; },
    farm: farm.api,
    farmFocus(name, d = 20) { const v = farm.centre(name); cam.tg0.copy(v); cam.tg0.y = 1; cam.d0 = d; cam.idle = -4; farm.api.highlight(name); },
    farmBoatFocus() { const u = farm.api.boatU; cam.tg0.set(FARM_POS.x - 22 + 44 * u, 1, FARM_POS.z + 9); cam.d0 = 20; cam.idle = -4; },
    get mode() { return cam.mode; },
  };
  return api;
}
