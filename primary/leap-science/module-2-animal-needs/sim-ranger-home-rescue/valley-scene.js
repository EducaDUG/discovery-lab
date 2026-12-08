/* Ranger Home Rescue - autumn valley at golden hour, explored by DRIVING a ranger truck
   (arrow keys: up = drive, down = brake/reverse, left/right = steer, Space = turbo boost).
   Rolling hills (height field), a lake, orange/red/gold woods, supply depots, animal homes,
   boost rings and a build site. Display + driving only; game logic lives in valley-ui.js. */
import { loadThree, loadModel, cloneModel } from "../../../../engine/game/assets.js?v=25";

const TRUCK = new URL("../../../../engine/game/models/kenney-racing/vehicle-truck-green.glb", import.meta.url).href;
const U = p => new URL("./models/" + p, import.meta.url).href;

export const SPOTS = {
  start: [0, 30],
  food: [-22, 6], water: [-30, 30], wood: [22, 4],                      // supply depots
  rabbit: [8, -30], deer: [-44, -10], bird: [40, -22], squirrel: [-8, -58], // animals that need help
  nest: [30, 34], burrow: [52, 8], web: [-52, 40], drey: [18, -60], den: [-38, -44], // animal homes
  build: [0, 0], lab: [44, 52],                                          // nest builder + woodlouse lab
};
export const LAKE = [-30, 30, 13];
export const RINGS = [[0, 14], [-14, -16], [26, -40], [40, 20], [-30, -26], [10, 50], [-50, 12], [30, -6]];

export function heightAt(x, z) {
  let h = Math.sin(x * .045) * 2.2 + Math.cos(z * .05) * 2 + Math.sin((x + z) * .03) * 2.5 + Math.cos(x * .11 - z * .07) * .7;
  const r = Math.hypot(x, z); if (r > 80) h += (r - 80) * .45;                         // valley walls
  const dl = Math.hypot(x - LAKE[0], z - LAKE[1]); if (dl < LAKE[2] + 8) h = h * Math.min(1, Math.max(0, (dl - LAKE[2]) / 8)) - 2.2 * Math.max(0, 1 - dl / (LAKE[2] + 4));
  return h;
}

export async function initScene(view, cb = {}) {
  let THREE;
  try { THREE = await loadThree(); } catch (e) { return null; }
  try { const c = document.createElement("canvas"); if (!(c.getContext("webgl2") || c.getContext("webgl"))) return null; } catch (e) { return null; }
  const reduced = cb.reduced || (() => false);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none";
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xf3c9a0, 55, 210);
  const camera = new THREE.PerspectiveCamera(55, 1, .1, 700);
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const tex = (w, h, draw, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
  const noise = (base, specks, rep, n = 3000) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = specks[(Math.random() * specks.length) | 0]; g.globalAlpha = rnd(.1, .4); g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rnd(1, 5), 0, 7); g.fill(); } g.globalAlpha = 1; }, rep);
  const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(color), roughness: .85 }, o));
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
  const at = (x, z, dy = 0) => new THREE.Vector3(x, heightAt(x, z) + dy, z);
  const glowTex = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.35, "rgba(255,255,255,.4)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const emojiTex = (e, bg) => tex(128, 128, g => { if (bg) { g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 7; g.stroke(); }
    g.font = "76px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 64, 70); });
  const sprite = (t, s = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.scale.set(s, s, s); return sp; };
  const labelTex = (txt, col) => tex(512, 128, g => { g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(8, 14, 496, 100, 50) : g.rect(8, 14, 496, 100); g.fill(); g.lineWidth = 8; g.strokeStyle = "#fff"; g.stroke();
    g.fillStyle = "#fff"; g.font = "800 50px 'Segoe UI Emoji','Segoe UI',system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, 66); });
  const photoTex = src => { const c = document.createElement("canvas"); c.width = 256; c.height = 200; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const im = new Image(); im.onload = () => { const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 256, 200); const s = Math.min(im.width / 240, im.height / 184); const w = 240 * s, h = 184 * s;
      x.drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, 8, 8, 240, 184); t.needsUpdate = true; }; im.src = src; return t; };

  /* ---------- golden-hour sky + light ---------- */
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(560, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false,
    map: tex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5a6fb8"); gr.addColorStop(.35, "#e9a07a"); gr.addColorStop(.52, "#ffd59a"); gr.addColorStop(.6, "#f3c9a0"); gr.addColorStop(1, "#8a6a3a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })));
  const sunDisc = sprite(glowTex, 90); sunDisc.material.color = new THREE.Color(0xffd08a); sunDisc.material.fog = false; sunDisc.position.set(-300, 70, -380); scene.add(sunDisc);
  scene.add(new THREE.HemisphereLight(0xffd9b0, 0x6b4a2a, .75));
  const sun = new THREE.DirectionalLight(0xffb36b, 2.3); sun.position.set(-40, 30, -30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 }); sun.shadow.bias = -.0008; scene.add(sun); scene.add(sun.target);

  /* ---------- terrain ---------- */
  const tg = new THREE.PlaneGeometry(320, 320, 160, 160); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, tcol = [];
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i), y = heightAt(x, z); tp.setY(i, y);
    const dl = Math.hypot(x - LAKE[0], z - LAKE[1]), r = Math.hypot(x, z), n = Math.sin(x * .3) * Math.cos(z * .27) * .06;
    const c = dl < LAKE[2] + 2 ? [.62, .52, .36] : r > 85 ? [.42 + n, .36, .24] : y > 2.8 ? [.74 + n, .58, .26] : [.55 + n, .55 + n, .22]; tcol.push(...c); }
  tg.setAttribute("color", new THREE.Float32BufferAttribute(tcol, 3)); tg.computeVertexNormals();
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, map: noise("#ffffff", ["#d8d0b8", "#ece4cc", "#c8bc98"], 30) })); ground.receiveShadow = true; scene.add(ground);
  /* dirt road loop */
  const roadM = M(0xa57a4a, { map: noise("#a57a4a", ["#8a633a", "#bd9160", "#6e4f2e"], 2) });
  for (let i = 0; i < 260; i++) { const a = i / 260 * 6.283, r = 34 + Math.sin(a * 3) * 8, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const d = mesh(new THREE.CircleGeometry(3.1, 10), roadM); d.position.copy(at(x, z, .06)); d.rotation.x = -Math.PI / 2; d.castShadow = false; scene.add(d); }
  /* lake */
  const waterTex = tex(256, 256, (g, w, h) => { g.fillStyle = "#3d7fa6"; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(255,220,170,${rnd(.1, .4)})`; g.lineWidth = rnd(1, 2.5); const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(8, 22), y); g.stroke(); } }, 3);
  const lake = mesh(new THREE.CircleGeometry(LAKE[2] + 3, 48), new THREE.MeshStandardMaterial({ map: waterTex, color: C(0x8fc4e0), roughness: .1, metalness: .2, transparent: true, opacity: .92 }), LAKE[0], -.5, LAKE[1]);
  lake.rotation.x = -Math.PI / 2; lake.castShadow = false; scene.add(lake);
  /* distant mountains */
  const mtnMat = new THREE.MeshStandardMaterial({ color: C(0x7a5d78), flatShading: true, roughness: 1 });
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28, r = rnd(180, 220), H = rnd(45, 95); const m = new THREE.Mesh(new THREE.ConeGeometry(rnd(40, 60), H, 7), mtnMat); m.position.set(Math.cos(a) * r, H / 2 - 4, Math.sin(a) * r); scene.add(m); }

  /* ---------- autumn woods (instanced, warm colours) ---------- */
  const avoid = (x, z, pad) => Object.values(SPOTS).some(([a, b]) => Math.hypot(x - a, z - b) < pad) || RINGS.some(([a, b]) => Math.hypot(x - a, z - b) < pad)
    || Math.hypot(x - LAKE[0], z - LAKE[1]) < LAKE[2] + 3 || Math.abs(Math.hypot(x, z) - 34) < 7;
  const trunkG = new THREE.CylinderGeometry(.3, .45, 3, 7), crownG = new THREE.IcosahedronGeometry(2.3, 1), pineG = new THREE.ConeGeometry(2, 5.5, 8);
  const trunkM = M(0x5a3b22), cols = [0xd9541e, 0xe8892a, 0xf2c14e, 0xb8321e, 0x8a9a2e, 0xe86a2a];
  const leafMats = cols.map(c => M(c, { roughness: .7, flatShading: true })), pineM = M(0x2f5a34, { flatShading: true });
  const trees = [];
  for (let i = 0; i < 900 && trees.length < 260; i++) { const a = rnd(0, 6.28), r = rnd(12, 120), x = Math.cos(a) * r, z = Math.sin(a) * r; if (avoid(x, z, 5)) continue; trees.push([x, z, rnd(.8, 1.6), (Math.random() * 7) | 0]); }
  const dummy = new THREE.Object3D();
  const inst = (geo, mat, list, f) => { const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = true; im.receiveShadow = true; list.forEach((t, i) => { f(t); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); scene.add(im); };
  inst(trunkG, trunkM, trees, ([x, z, s]) => { dummy.position.copy(at(x, z, 1.5 * s)); dummy.scale.setScalar(s); dummy.rotation.set(0, 0, 0); });
  leafMats.forEach((m, k) => inst(crownG, m, trees.filter(t => t[3] === k), ([x, z, s]) => { dummy.position.copy(at(x, z, 4.1 * s)); dummy.scale.set(s, s * 1.1, s); dummy.rotation.set(0, x, 0); }));
  inst(pineG, pineM, trees.filter(t => t[3] === 6), ([x, z, s]) => { dummy.position.copy(at(x, z, 4.4 * s)); dummy.scale.setScalar(s); dummy.rotation.set(0, 0, 0); });
  /* falling leaves */
  const leafTex = tex(32, 32, g => { g.fillStyle = "#e8892a"; g.beginPath(); g.ellipse(16, 16, 13, 7, .6, 0, 7); g.fill(); });
  const leaves = []; for (let i = 0; i < 70; i++) { const s = sprite(leafTex, .5); s.material.color = new THREE.Color(cols[i % 5]); scene.add(s); leaves.push({ s, x: rnd(-30, 30), y: rnd(0, 14), z: rnd(-30, 30), sp: rnd(.6, 1.4), ph: rnd(0, 6) }); }

  /* ---------- markers: depots, animals, homes, build site, lab ---------- */
  const marks = {};
  const marker = (id, col, icon, label, size = 2.4) => {
    const [x, z] = SPOTS[id]; const g = new THREE.Group(); g.position.copy(at(x, z)); scene.add(g); const c = C(col);
    const disc = mesh(new THREE.CylinderGeometry(size, size + .2, .2, 36), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .45, roughness: .4 })); disc.position.y = .1; disc.castShadow = false; g.add(disc);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(size - .1, size - .1, 7, 28, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .15, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 3.5; g.add(beam);
    const ic = sprite(emojiTex(icon, col), 2.4); ic.position.y = 4; g.add(ic);
    let lab = null; if (label) { lab = sprite(labelTex(label, col), 1); lab.scale.set(5.4, 1.35, 1); lab.position.y = 6.2; g.add(lab); }
    return marks[id] = { id, g, disc, beam, ic, lab, x, z, r: size + .6, done: false, pulse: 0, col };
  };
  const L = cb.labels || {};
  marker("food", "#e0a21f", "🌾", L.food); marker("water", "#2f8fe0", "💧", L.water); marker("wood", "#8a5a2b", "🌲", L.wood);
  [["rabbit", "🐰"], ["deer", "🦌"], ["bird", "🐦"], ["squirrel", "🐿️"]].forEach(([k, e]) => marker(k, "#e8504a", e));
  ["nest", "burrow", "web", "drey", "den"].forEach(k => { const m = marker(k, "#8e5cf0", "🔍", null, 2.2);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.8), new THREE.MeshBasicMaterial({ map: photoTex("photos/" + k + ".jpg"), side: THREE.DoubleSide })); board.position.y = 7.2; m.g.add(board); m.board = board; });
  marker("build", "#16b5a0", "🐣", L.build, 3); marker("lab", "#5a8a2b", "🔬", L.lab, 3);
  /* depot props */
  const bale = M(0xe0b84a, { map: noise("#e0b84a", ["#c9a03a", "#f0cf6a"], 1) });
  for (let i = 0; i < 3; i++) { const b = mesh(new THREE.CylinderGeometry(.9, .9, 1.4, 16), bale); b.rotation.z = Math.PI / 2; b.position.copy(at(SPOTS.food[0] + 3.5, SPOTS.food[1] - 1.5 + i * 1.6, .9)); scene.add(b); }
  const tank = mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.4, 16), M(0x3d8fd6, { metalness: .4, roughness: .3 })); tank.position.copy(at(SPOTS.water[0] + 5, SPOTS.water[1] - 3, 1.2)); scene.add(tank);
  for (let i = 0; i < 6; i++) { const l = mesh(new THREE.CylinderGeometry(.3, .3, 2.6, 8), M(0x7a4f2b)); l.rotation.z = Math.PI / 2; l.position.copy(at(SPOTS.wood[0] + 3.5, SPOTS.wood[1], .3 + (i % 3) * .55)); l.position.z += (i / 3 | 0) * .6 - .3; scene.add(l); }
  /* build-site 3D nest that grows */
  const nestG = new THREE.Group(); nestG.position.copy(at(SPOTS.build[0], SPOTS.build[1] - 4.5, 0)); scene.add(nestG);
  const stump = mesh(new THREE.CylinderGeometry(1.8, 2, 1.4, 16), M(0x6a4428)); stump.position.y = .7; nestG.add(stump);
  const nestParts = [];
  function addNestPart(kind) {
    const k = nestParts.length, col = { twig: 0x6b4423, grass: 0xc9b04a, mud: 0x5c4326, feather: 0xf4efe6, moss: 0x6a8a32 }[kind] || 0x999999;
    const ring = mesh(new THREE.TorusGeometry(1.25 - (kind === "feather" ? .25 : 0) + Math.min(k, 6) * .03, kind === "twig" ? .14 : .2, 6, 18), M(col, { flatShading: true }));
    ring.rotation.x = Math.PI / 2; ring.rotation.z = k; ring.position.y = 1.5 + Math.min(k, 9) * .09; ring.scale.y = .8 + Math.random() * .3; nestG.add(ring); nestParts.push(ring);
    burst(nestG.position.x, nestG.position.y + 2, nestG.position.z, kind === "feather" ? "🕊️" : "✨", 8);
  }
  const eggs = []; for (let i = 0; i < 3; i++) { const e = mesh(new THREE.SphereGeometry(.28, 12, 8), M(0x9fd3e6, { roughness: .4 })); e.scale.y = 1.3; e.position.set(Math.cos(i * 2.1) * .35, 1.75, Math.sin(i * 2.1) * .35); e.visible = false; nestG.add(e); eggs.push(e); }
  /* boost rings */
  const ringObjs = RINGS.map(([x, z], i) => { const r = mesh(new THREE.TorusGeometry(2.6, .28, 10, 32), new THREE.MeshStandardMaterial({ color: C(0xffd23f), emissive: C(0xff9a1f), emissiveIntensity: .8, metalness: .3, roughness: .3 }));
    r.position.copy(at(x, z, 2.8)); scene.add(r); return { r, x, z, i, got: false }; });

  /* ---------- wildlife (Kenney Cube Pets, CC0) ---------- */
  const animals = {};
  const live = [];
  (async () => {
    try {
      const pet = n => loadModel(U("pets/animal-" + n + ".glb"));
      for (const [id, n, s] of [["rabbit", "bunny", 1.6], ["deer", "deer", 2.4], ["bird", "parrot", 1.7], ["squirrel", "beaver", 1.5]]) {
        const m = cloneModel(await pet(n)); const [x, z] = SPOTS[id]; m.root.position.copy(at(x + 3, z)); m.root.scale.setScalar(s); m.root.rotation.y = rnd(0, 6); scene.add(m.root); m.play("idle"); animals[id] = m;
      }
      for (const [n, c, s, cx, cz, r] of [["deer", 3, 2.2, 60, -40, 10], ["bunny", 4, 1.3, -10, 60, 8], ["fox", 2, 1.9, -55, -30, 8], ["chick", 3, 1, 20, 40, 5]]) {
        const m = await pet(n);
        for (let i = 0; i < c; i++) { const a = cloneModel(m); a.root.scale.setScalar(s); a.root.position.copy(at(cx + rnd(-r, r), cz + rnd(-r, r))); scene.add(a.root); a.play("idle"); live.push({ a, cx, cz, r, tx: a.root.position.x, tz: a.root.position.z, wait: rnd(0, 4) }); }
      }
      const nat = n => loadModel(U("nature/" + n + ".glb"));
      const small = await Promise.all(["rock_largeA", "plant_bushLarge", "mushroom_redGroup", "log_large", "flower_yellowA", "grass_large"].map(nat));
      for (let i = 0; i < 160; i++) { const a = rnd(0, 6.28), r = rnd(10, 75), x = Math.cos(a) * r, z = Math.sin(a) * r; if (avoid(x, z, 3.5)) continue;
        const o = small[i % small.length].scene.clone(); o.position.copy(at(x, z)); o.scale.setScalar(rnd(1.6, 3)); o.rotation.y = rnd(0, 6); scene.add(o); }
    } catch (e) { console.warn("models", e); }
  })();

  /* ---------- the truck ---------- */
  const car = new THREE.Group(); scene.add(car);
  let truck = null;
  try { truck = (await loadModel(TRUCK)).scene.clone(); truck.scale.setScalar(2.2); car.add(truck); }
  catch (e) { const b = mesh(new THREE.BoxGeometry(2, 1.2, 3.6), M(0x3a9a4a)); b.position.y = .9; car.add(b); }
  const cargo = sprite(emojiTex("📦", "#ffffff"), 1.4); cargo.position.set(0, 3.2, 0); cargo.visible = false; car.add(cargo);
  const dust = []; const dustTex = tex(32, 32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "rgba(220,180,130,.8)"); r.addColorStop(1, "rgba(220,180,130,0)"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  for (let i = 0; i < 30; i++) { const s = sprite(dustTex, 1); s.visible = false; scene.add(s); dust.push({ s, t: 1 }); }
  const st = { x: SPOTS.start[0], z: SPOTS.start[1], heading: Math.PI, speed: 0, boost: 0 };
  const keys = {};
  const kd = e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (/^Arrow/.test(e.code) || e.code === "Space") { if (cb.frozen && cb.frozen()) return; e.preventDefault(); } keys[e.code] = true;
    if (e.code === "Space" && st.boost <= 0 && !(cb.frozen && cb.frozen())) { st.boost = 1.2; cb.onBoost && cb.onBoost(); } };
  const ku = e => { keys[e.code] = false; };
  addEventListener("keydown", kd); addEventListener("keyup", ku);
  /* touch pedals for tablets */
  const touch = { x: 0, y: 0 };
  if ("ontouchstart" in window || matchMedia("(pointer:coarse)").matches) {
    const pad = document.createElement("div"); pad.className = "rv-pad"; pad.innerHTML = `<button data-k="ArrowLeft">◀</button><button data-k="ArrowRight">▶</button><button data-k="ArrowDown">⏬</button><button data-k="ArrowUp">⏫</button><button data-k="Space">🚀</button>`;
    view.append(pad);
    pad.querySelectorAll("button").forEach(b => { const k = b.dataset.k; b.addEventListener("pointerdown", e => { e.preventDefault(); kd({ code: k, target: b, preventDefault() {} }); }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => ku({ code: k }))); });
  }

  /* ---------- loop ---------- */
  const fx = [];
  function burst(x, y, z, e = "✨", n = 14) { if (reduced()) n = 4; const t = emojiTex(e); for (let i = 0; i < n; i++) { const s = sprite(t, .8); s.position.set(x, y, z); scene.add(s); fx.push({ s, v: new THREE.Vector3(rnd(-5, 5), rnd(5, 10), rnd(-5, 5)), t: 0 }); } }
  function resize() { const w = view.clientWidth || 640, h = view.clientHeight || 420; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1 ? 70 : 55; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(view); resize();
  const near = new Set(); let tm = 0, last = performance.now(), punch = 0, alive = true, raf = 0, shake = 0;
  const camPos = new THREE.Vector3(st.x, 10, st.z + 14);
  function frame(now) {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now; tm += dt; const rd = reduced();
    const frozen = cb.frozen && cb.frozen();
    /* driving physics: arcade car */
    const up = !frozen && keys.ArrowUp, dn = !frozen && keys.ArrowDown, lf = !frozen && keys.ArrowLeft, rt = !frozen && keys.ArrowRight;
    st.boost = Math.max(-1.5, st.boost - dt); const boosting = st.boost > 0;
    const maxV = boosting ? 26 : 15, inWater = Math.hypot(st.x - LAKE[0], st.z - LAKE[1]) < LAKE[2] - 1;
    if (up) st.speed += (boosting ? 30 : 14) * dt; else if (dn) st.speed -= (st.speed > 0 ? 26 : 10) * dt; else st.speed *= Math.pow(.35, dt);
    st.speed = Math.max(-6, Math.min(inWater ? 5 : maxV, st.speed));
    const steer = (lf ? 1 : 0) - (rt ? 1 : 0);
    st.heading += steer * dt * 2.1 * Math.min(1, Math.abs(st.speed) / 5) * Math.sign(st.speed || 1);
    let nx = st.x + Math.sin(st.heading) * st.speed * dt, nz = st.z + Math.cos(st.heading) * st.speed * dt;
    if (Math.hypot(nx, nz) > 92) { st.speed *= -.3; nx = st.x; nz = st.z; shake = .3; }
    st.x = nx; st.z = nz;
    const y = heightAt(st.x, st.z), yF = heightAt(st.x + Math.sin(st.heading) * 1.6, st.z + Math.cos(st.heading) * 1.6), yS = heightAt(st.x + Math.cos(st.heading), st.z - Math.sin(st.heading));
    car.position.set(st.x, Math.max(y, inWater ? -.7 : y), st.z);
    car.rotation.set(0, st.heading, 0); car.rotateX(-Math.atan2(yF - y, 1.6)); car.rotateZ(Math.atan2(yS - y, 1) * .8);
    if (!rd && Math.abs(st.speed) > 4) { const d = dust.find(p => p.t >= 1); if (d) { d.t = 0; d.s.visible = true; d.s.position.set(st.x - Math.sin(st.heading) * 2 + rnd(-.5, .5), y + .4, st.z - Math.cos(st.heading) * 2 + rnd(-.5, .5)); d.s.material.color.set(inWater ? 0xbfe6ff : 0xffffff); } }
    dust.forEach(d => { if (d.t < 1) { d.t += dt * 1.4; d.s.scale.setScalar(1 + d.t * 2.5); d.s.material.opacity = (1 - d.t) * .8; d.s.position.y += dt; if (d.t >= 1) d.s.visible = false; } });
    /* chase camera behind the truck (truck faces +Z, so "behind" = -heading direction) */
    const back = 13 + Math.abs(st.speed) * .2, want = new THREE.Vector3(st.x - Math.sin(st.heading) * back, y + 7 + (boosting ? -1 : 0), st.z - Math.cos(st.heading) * back);
    want.y = Math.max(want.y, heightAt(want.x, want.z) + 3);
    camPos.lerp(want, 1 - Math.pow(.02, dt)); camera.position.copy(camPos);
    if (shake > 0 && !rd) { shake -= dt; camera.position.x += rnd(-.3, .3) * shake; camera.position.y += rnd(-.3, .3) * shake; }
    camera.lookAt(st.x, y + 2.2, st.z);
    const fov0 = camera.aspect < 1 ? 70 : 55; camera.fov += ((fov0 + (boosting && !rd ? 10 : 0) - punch * 6) - camera.fov) * Math.min(1, dt * 5); punch = Math.max(0, punch - dt); camera.updateProjectionMatrix();
    sun.position.set(st.x - 40, 30, st.z - 30); sun.target.position.set(st.x, 0, st.z);
    /* proximity */
    for (const m of Object.values(marks)) {
      const d = Math.hypot(st.x - m.x, st.z - m.z), inside = d < m.r;
      if (inside && !near.has(m.id)) { near.add(m.id); cb.onNear && cb.onNear(m.id); } else if (!inside && d > m.r + 1.5) near.delete(m.id);
      m.ic.position.y = 4 + (rd ? 0 : Math.sin(tm * 2 + m.x) * .3); m.beam.material.opacity = m.done ? .04 : .13 + Math.sin(tm * 3) * .04 + m.pulse * .5; m.pulse = Math.max(0, m.pulse - dt);
      if (m.board) m.board.lookAt(camera.position.x, m.g.position.y + 7.2, camera.position.z);
    }
    ringObjs.forEach(o => { if (o.got) return; o.r.rotation.y += dt * 1.5; if (Math.hypot(st.x - o.x, st.z - o.z) < 2.8) { o.got = true; o.r.visible = false; st.boost = 1.4; burst(o.x, o.r.position.y, o.z, "⭐", 14); punch = .5; cb.onRing && cb.onRing(o.i); } });
    /* leaves follow the camera area */
    leaves.forEach(l => { if (!rd) { l.y -= dt * l.sp; l.ph += dt; } if (l.y < -1) { l.y = 14; l.x = rnd(-30, 30); l.z = rnd(-30, 30); } l.s.position.set(st.x + l.x + Math.sin(l.ph) * 1.2, heightAt(st.x + l.x, st.z + l.z) + l.y, st.z + l.z); });
    if (!rd) waterTex.offset.x += dt * .02;
    Object.values(animals).forEach(a => a.update(dt));
    live.forEach(w => { const ps = w.a.root.position, dx = w.tx - ps.x, dz = w.tz - ps.z, d = Math.hypot(dx, dz);
      if (rd || d < .3) { w.wait -= dt; w.a.play("idle"); if (w.wait <= 0 && !rd) { w.tx = w.cx + rnd(-w.r, w.r); w.tz = w.cz + rnd(-w.r, w.r); w.wait = rnd(2, 6); } }
      else { const s2 = Math.min(d, 1.8 * dt); ps.x += dx / d * s2; ps.z += dz / d * s2; ps.y = heightAt(ps.x, ps.z); w.a.root.rotation.y = Math.atan2(dx, dz); w.a.play("walk"); } w.a.update(dt); });
    eggs.forEach((e, i) => { if (e.visible && !rd) e.rotation.z = Math.sin(tm * 3 + i) * .1; });
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; f.v.y -= 14 * dt; f.s.position.addScaledVector(f.v, dt); if (f.t > 1.4) { scene.remove(f.s); fx.splice(i, 1); } }
    cb.onTick && cb.onTick(st);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  return {
    get state() { return st; },
    setDone(id) { const m = marks[id]; if (m) { m.done = true; m.disc.material.emissiveIntensity = .1; m.ic.material.map = emojiTex("✅", "#2bb673"); } },
    flash(id) { const m = marks[id]; if (m) { m.pulse = 1; burst(m.x, m.g.position.y + 2, m.z, "✨", 16); punch = .6; } },
    burstAt(id, e) { const m = marks[id]; if (m) burst(m.x, m.g.position.y + 2, m.z, e, 16); punch = .5; },
    setCargo(e) { if (e) { cargo.material.map = emojiTex(e, "#ffffff"); cargo.visible = true; } else cargo.visible = false; },
    animalHappy(id) { const a = animals[id]; if (a) { a.play("eat") || a.play("idle"); } this.burstAt(id, "💚"); },
    addNestPart, showEggs() { eggs.forEach(e => e.visible = true); burst(nestG.position.x, nestG.position.y + 2.5, nestG.position.z, "🐣", 14); },
    nestCount: () => nestParts.length, clearNest() { nestParts.splice(0).forEach(p => nestG.remove(p)); eggs.forEach(e => e.visible = false); },
    restoreRings(list) { list.forEach(i => { const o = ringObjs[i]; if (o) { o.got = true; o.r.visible = false; } }); },
    teleport(id) { const [x, z] = SPOTS[id]; st.x = x; st.z = z + 7; st.heading = Math.PI; st.speed = 0; camPos.set(x, heightAt(x, z + 20) + 9, z + 20); near.add(id); },
    dispose() { alive = false; cancelAnimationFrame(raf); removeEventListener("keydown", kd); removeEventListener("keyup", ku); },
  };
}
