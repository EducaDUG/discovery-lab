/* Squirrel Year - 3D oak wood: third-person squirrel, four seasons, items you can place. Game rules live in sq-ui.js. */
const T = () => window.THREE;
export const SPOTS = { oak: [0, -6], pond: [13, 3], grove: [-13, 2], pines: [2, 15], lot: [15, -14], road: [-16, -15] };
export async function loadThree() {
  if (window.THREE) return true;
  return new Promise(res => { const s = document.createElement("script"); s.src = "../../../../engine/vendor/three.min.js"; s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s); });
}
export function initScene(view, { reduced, labels }) {
  const THREE = T(); let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; view.prepend(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(48, 1.4, .1, 300);
  const M = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .85, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, parent = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const ball = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 20, 14), m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const tex = (w, draw, rep = 1) => { const c = document.createElement("canvas"); c.width = c.height = w; draw(c.getContext("2d"), w); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t; };
  const speck = (cols) => tex(256, (g, w) => { g.fillStyle = cols[0]; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { g.fillStyle = cols[1 + i % (cols.length - 1)]; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * w, 1 + Math.random() * 3, 1 + Math.random() * 2, Math.random() * 3, 0, 7); g.fill(); } }, 14);
  const SEASONS = {
    summer: { sky: "#9fd6ff", ground: ["#6fae45", "#5f9c3a", "#83c056", "#a7cf62"], leaf: "#4e9a38", leaf2: "#6bb044", sun: "#fff2d0", sunI: 2.1, hemi: .9, fall: null },
    autumn: { sky: "#ffd7a3", ground: ["#9a8a3e", "#c9762c", "#b4521f", "#d9a43a"], leaf: "#d9711f", leaf2: "#e8a825", sun: "#ffd9a0", sunI: 2.0, hemi: .8, fall: "#e07b1f" },
    winter: { sky: "#c4d6ea", ground: ["#eef4fb", "#dfe9f5", "#ffffff", "#d3e0f0"], leaf: null, leaf2: null, sun: "#dbe8ff", sunI: 1.5, hemi: 1.0, fall: "#ffffff" },
    spring: { sky: "#bfe6ff", ground: ["#7fc04e", "#8fd05a", "#f3f0a0", "#f6c0d8"], leaf: "#8ccf55", leaf2: "#ffc7dc", sun: "#fff6de", sunI: 2.0, hemi: .95, fall: "#ffd1e3" },
  };
  const gtex = {}; Object.entries(SEASONS).forEach(([k, s]) => gtex[k] = speck(s.ground));
  scene.background = C(SEASONS.summer.sky); scene.fog = new THREE.Fog(C(SEASONS.summer.sky), 34, 90);
  const hemi = new THREE.HemisphereLight(C("#ffffff"), C("#6b5a3a"), .9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(C("#fff2d0"), 2.1); sun.position.set(14, 24, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 80 }); sun.shadow.bias = -.0005; scene.add(sun);
  const groundM = M("#ffffff", { map: gtex.summer }); const ground = mesh(new THREE.CircleGeometry(70, 64), groundM); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;
  /* trees */
  const bark = M("#ffffff", { map: tex(128, (g, w) => { g.fillStyle = "#7a5232"; g.fillRect(0, 0, w, w); for (let i = 0; i < 90; i++) { g.strokeStyle = i % 2 ? "#5b3a21" : "#94683f"; g.lineWidth = 1 + Math.random() * 3; const x = Math.random() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 9, 40, x - 9, 90, x, w); g.stroke(); } }) });
  const leafM = M("#4e9a38"), leafM2 = M("#6bb044"), pineM = M("#2f6b3a"), snowM = M("#f4f8ff");
  const crowns = [], snows = [], solids = [];
  function oak(x, z, s = 1, big = false) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    mesh(new THREE.CylinderGeometry(.55, .85, 4.4, 14), bark, 0, 2.2, 0, g);
    for (const [a, h] of [[.6, 3.3], [2.7, 3.8], [4.6, 3.5]]) { const b = mesh(new THREE.CylinderGeometry(.14, .26, 2.4, 8), bark, Math.cos(a) * .9, h, Math.sin(a) * .9, g); b.rotation.z = -Math.cos(a) * .95; b.rotation.x = Math.sin(a) * .95; }
    [[0, 5.6, 0, 2], [1.6, 4.9, .4, 1.3], [-1.5, 5, -.3, 1.4], [.2, 4.8, 1.5, 1.2], [-.3, 5.2, -1.5, 1.3], [.5, 6.8, .2, 1.3]].forEach(([a, b, c, r], i) => crowns.push(ball(r, i % 2 ? leafM2 : leafM, a, b, c, g, 1, .8, 1)));
    [[.9, 4.25, 0], [-.9, 4.5, -.5], [0, 4.4, .9]].forEach(([a, b, c]) => snows.push(ball(.3, snowM, a, b, c, g, 2, .45, 1)));
    if (big) { ball(.42, M("#24150c"), 0, 1.5, .72, g, 1, 1.3, .35); const rim = mesh(new THREE.TorusGeometry(.48, .1, 8, 20), bark, 0, 1.5, .76, g); rim.scale.y = 1.3; }
    solids.push([x, z, .95 * s]); return g;
  }
  function pine(x, z, s = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g); mesh(new THREE.CylinderGeometry(.25, .35, 1.6, 10), bark, 0, .8, 0, g); for (let i = 0; i < 4; i++) { mesh(new THREE.ConeGeometry(1.9 - i * .38, 1.7, 12), pineM, 0, 2 + i * .95, 0, g); snows.push(mesh(new THREE.ConeGeometry((1.9 - i * .38) * .62, .65, 12), snowM, 0, 2.6 + i * .95, 0, g)); } solids.push([x, z, .6 * s]); }
  oak(SPOTS.oak[0], SPOTS.oak[1], 1.25, true);
  oak(-13, 0, 1); oak(-16, 6, .85); oak(-9, -13, .9); oak(8, -16, .8);
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2 + (i % 3) * .05, r = 27 + (i % 4) * 2.2; i % 3 ? pine(Math.cos(a) * r, Math.sin(a) * r, .9 + (i % 5) * .12) : oak(Math.cos(a) * r, Math.sin(a) * r, .9); }
  [[-1, 15], [3, 17], [6, 14]].forEach(([x, z]) => pine(x, z, 1.15));
  /* pond */
  const water = M("#3aa7d8", { roughness: .12, metalness: .25 }); const pond = mesh(new THREE.CircleGeometry(3.6, 40), water, SPOTS.pond[0], .05, SPOTS.pond[1]); pond.rotation.x = -Math.PI / 2; pond.castShadow = false;
  for (let i = 0; i < 22; i++) { const a = i / 22 * 7, x = SPOTS.pond[0] + Math.cos(a) * 3.8, z = SPOTS.pond[1] + Math.sin(a) * 3.8; ball(.28 + (i % 3) * .1, M("#9aa0a6"), x, .1, z, scene, 1.2, .6, 1); if (i % 3 === 0) mesh(new THREE.CylinderGeometry(.04, .05, 1.3, 6), M("#6d8b3a"), x * 1.01, .65, z); }
  /* road */
  const road = mesh(new THREE.PlaneGeometry(18, 5), M("#4a4d55"), SPOTS.road[0] - 3, .03, SPOTS.road[1] - 2); road.rotation.set(-Math.PI / 2, 0, -.75); road.castShadow = false;
  /* lot marker */
  const ring = mesh(new THREE.RingGeometry(4.6, 5, 48), M("#ffd23f", { side: THREE.DoubleSide }), SPOTS.lot[0], .06, SPOTS.lot[1]); ring.rotation.x = -Math.PI / 2; ring.castShadow = false;
  /* bushes + flowers */
  const bushes = []; for (let i = 0; i < 46; i++) { const x = Math.sin(i * 12.9) * 22, z = Math.cos(i * 7.7) * 22; if (Math.hypot(x, z) < 7 || Math.hypot(x - 13, z - 3) < 6 || Math.hypot(x - 15, z + 14) < 7) continue; bushes.push(ball(.45 + (i % 3) * .18, i % 2 ? leafM : leafM2, x, .25, z, scene, 1.2, .8, 1.2)); }
  /* squirrel */
  const fur = M("#b4602a"), fur2 = M("#f6dfc0"), dark = M("#1d120b", { roughness: .3 });
  function squirrel(furM = fur) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    ball(.45, furM, 0, .55, 0, body, .95, 1, 1.15); ball(.34, fur2, 0, .48, .22, body, .85, 1, .8);
    const head = new THREE.Group(); head.position.set(0, 1.08, .34); body.add(head);
    ball(.33, furM, 0, 0, 0, head); ball(.19, fur2, 0, -.1, .22, head, 1.1, .8, .9); ball(.055, dark, 0, -.02, .4, head);
    for (const s of [-1, 1]) { ball(.075, dark, s * .15, .07, .27, head); ball(.022, M("#ffffff"), s * .17, .1, .33, head); const ear = mesh(new THREE.ConeGeometry(.1, .28, 10), furM, s * .19, .35, -.02, head); ear.rotation.z = -s * .25; ball(.17, furM, s * .3, .2, -.05, body, .7, 1, 1.3); ball(.09, furM, s * .2, .12, .36, body, 1, .7, 1.6); ball(.07, furM, s * .16, .62, .46, body, 1, 1, 1.4); }
    const tail = new THREE.Group(); tail.position.set(0, .45, -.45); body.add(tail);
    [[0, .05, -.1, .2], [0, .3, -.3, .28], [0, .65, -.38, .34], [0, 1.0, -.3, .36], [0, 1.28, -.08, .3], [0, 1.36, .14, .2]].forEach(([x, y, z, r], i) => { ball(r, i % 2 ? furM : M("#cd7a3a"), x, y, z, tail); });
    g.userData = { body, tail, head }; return g;
  }
  const me = squirrel(); me.position.set(0, 0, -1); scene.add(me);
  /* other animals */
  function fox() { const g = new THREE.Group(), o = M("#e0661f"), w = M("#fff1e0"); ball(.6, o, 0, .75, 0, g, .85, .85, 1.5); ball(.4, o, 0, 1.2, .9, g); const s = mesh(new THREE.ConeGeometry(.2, .5, 12), w, 0, 1.1, 1.35, g); s.rotation.x = Math.PI / 2; ball(.07, dark, 0, 1.1, 1.62, g); for (const k of [-1, 1]) { ball(.06, dark, k * .17, 1.3, 1.22, g); mesh(new THREE.ConeGeometry(.15, .38, 8), o, k * .23, 1.62, .85, g); for (const z of [-.5, .5]) mesh(new THREE.CylinderGeometry(.09, .08, .5, 8), M("#4a2412"), k * .3, .25, z, g); } ball(.35, o, 0, .95, -1.15, g, .8, .8, 1.7); ball(.24, w, 0, 1.05, -1.7, g); return g; }
  function hedgehog() { const g = new THREE.Group(), q = M("#6a4a33"); ball(.55, q, 0, .4, 0, g, 1, .75, 1.1); for (let i = 0; i < 90; i++) { const a = i * 2.39, h = (i % 30) / 30 * 1.3 + .15, c = mesh(new THREE.ConeGeometry(.045, .26, 5), i % 2 ? q : M("#cbb08c"), Math.cos(a) * Math.sin(h) * .58, .4 + Math.cos(h) * .46, Math.sin(a) * Math.sin(h) * .62, g); c.lookAt(c.position.x * 2 + g.position.x, c.position.y * 2, c.position.z * 2 + g.position.z); c.rotateX(Math.PI / 2); } ball(.22, M("#e8cfae"), 0, .28, .6, g, 1, .9, 1.2); ball(.06, dark, 0, .28, .86, g); for (const k of [-1, 1]) mesh(new THREE.BoxGeometry(.11, .025, .02), dark, k * .1, .36, .8, g); return g; }
  function geese() { const g = new THREE.Group(), m = M("#8b8f97"), w = M("#f2f2f2"); for (let i = 0; i < 7; i++) { const b = new THREE.Group(); const k = i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0; b.position.set(k * 1.3, 0, -Math.abs(k) * 1.1); ball(.25, m, 0, 0, 0, b, .8, .7, 1.8); ball(.13, dark, 0, .12, .55, b); const wl = mesh(new THREE.BoxGeometry(.8, .04, .28), w, -.5, 0, 0, b), wr = mesh(new THREE.BoxGeometry(.8, .04, .28), w, .5, 0, 0, b); b.userData = { wl, wr }; g.add(b); } return g; }
  const animals = { fox: fox(), hedgehog: hedgehog(), geese: geese() };
  animals.fox.position.set(9, 0, -5); animals.fox.rotation.y = -.9; animals.hedgehog.position.set(-6, 0, 8); animals.hedgehog.rotation.y = .7; animals.geese.position.set(0, 7.5, -14);
  Object.values(animals).forEach(a => { a.visible = false; scene.add(a); });
  /* labels */
  function label(text, y = 2.4) { const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d"); g.font = "800 52px system-ui,sans-serif"; const w = Math.min(500, g.measureText(text).width + 56); g.fillStyle = "rgba(34,20,10,.82)"; g.beginPath(); const x = 256 - w / 2; g.moveTo(x + 40, 20); g.arcTo(x + w, 20, x + w, 108, 40); g.arcTo(x + w, 108, x, 108, 40); g.arcTo(x, 108, x, 20, 40); g.arcTo(x, 20, x + w, 20, 40); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 66, 470); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(4, 1, 1); s.position.y = y; return s; }
  /* items */
  const items = new Set();
  function build(kind) {
    const g = new THREE.Group();
    if (kind === "acorn") { ball(.22, M("#c98a3c", { roughness: .4 }), 0, .26, 0, g, 1, 1.25, 1); ball(.23, M("#6b451f"), 0, .46, 0, g, 1.05, .55, 1.05); mesh(new THREE.CylinderGeometry(.025, .025, .14, 6), M("#4a2f14"), 0, .63, 0, g); g.scale.setScalar(1.5); }
    else if (kind === "twig") for (let i = 0; i < 4; i++) { const c = mesh(new THREE.CylinderGeometry(.05, .07, 1.2, 6), bark, (i - 1.5) * .12, .1 + i * .05, 0, g); c.rotation.set(0, i * .7, Math.PI / 2); }
    else if (kind === "leaves") for (let i = 0; i < 12; i++) { const o = ball(.22, M(i % 2 ? "#d9871f" : "#b4521f"), Math.sin(i * 2) * .35, .1 + (i % 3) * .08, Math.cos(i * 3) * .35, g, 1, .18, .7); o.rotation.y = i; }
    else if (kind === "moss") for (let i = 0; i < 7; i++) ball(.2, M("#6c9a3a"), Math.sin(i * 2) * .28, .14, Math.cos(i * 2) * .28, g, 1.2, .8, 1.2);
    else if (kind === "mound") { ball(.34, M("#6b4a2c"), 0, .03, 0, g, 1.3, .4, 1.3); }
    else if (kind === "sapling") { mesh(new THREE.CylinderGeometry(.05, .08, 1, 8), bark, 0, .5, 0, g); for (let i = 0; i < 5; i++) { const o = ball(.26, M("#8ccf55"), Math.cos(i * 1.3) * .28, .75 + i * .12, Math.sin(i * 1.3) * .28, g, 1.2, .35, .8); o.rotation.y = i; } }
    else if (kind === "drey") { for (let i = 0; i < 26; i++) { const c = mesh(new THREE.CylinderGeometry(.05, .05, 1, 5), bark, Math.sin(i * 2.4) * .2, Math.cos(i * 1.7) * .2, Math.cos(i * 3.1) * .2, g); c.rotation.set(i, i * 2, i * 3); } ball(.45, M("#a8742c"), 0, 0, 0, g); ball(.18, dark, 0, -.05, .42, g, 1, 1, .4); for (let i = 0; i < 8; i++) ball(.16, M("#6c9a3a"), Math.sin(i) * .4, .3, Math.cos(i * 2) * .4, g, 1, .4, 1); }
    else if (kind === "tree") { mesh(new THREE.CylinderGeometry(.3, .45, 2.2, 10), bark, 0, 1.1, 0, g); ball(1.3, M("#4e9a38"), 0, 2.9, 0, g, 1, .85, 1); ball(.8, M("#6bb044"), .9, 2.5, .2, g); }
    else if (kind === "water") { mesh(new THREE.CylinderGeometry(1, 1.15, .25, 24), M("#9aa0a6"), 0, .12, 0, g); mesh(new THREE.CylinderGeometry(.85, .85, .06, 24), water, 0, .28, 0, g); }
    else if (kind === "nuts") { mesh(new THREE.CylinderGeometry(.18, .26, 1.1, 8), bark, 0, .55, 0, g); ball(.75, M("#5c8f2e"), 0, 1.5, 0, g); for (let i = 0; i < 9; i++) ball(.13, M("#c98a3c"), Math.cos(i * 2.4) * .72, 1.3 + (i % 3) * .25, Math.sin(i * 2.4) * .72, g); }
    else if (kind === "bin") { mesh(new THREE.CylinderGeometry(.55, .45, 1.4, 14), M("#3f6b4a"), 0, .7, 0, g); mesh(new THREE.CylinderGeometry(.62, .62, .14, 14), M("#2c4a35"), 0, 1.47, 0, g); }
    else if (kind === "slide") { g.rotation.y = 1.2; const r = mesh(new THREE.BoxGeometry(.8, .1, 2.6), M("#e0434d"), 0, .8, .3, g); r.rotation.x = .6; for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(.8, .08, .12), M("#f2c14e"), 0, .3 + i * .3, -1.05, g); for (const k of [-.45, .45]) mesh(new THREE.CylinderGeometry(.05, .05, 1.7, 6), M("#3a6ea5"), k, .85, -1.05, g); }
    else if (kind === "lamp") { mesh(new THREE.CylinderGeometry(.07, .1, 3, 8), M("#333844"), 0, 1.5, 0, g); ball(.28, M("#fff2b0", { emissive: C("#ffdd66"), emissiveIntensity: 1 }), 0, 3.1, 0, g); }
    return g;
  }
  function add(kind, x, z, y = 0) { const g = build(kind); g.position.set(x, y, z); g.userData.kind = kind; g.userData.born = performance.now(); scene.add(g); const it = { kind, g, x, z, remove() { scene.remove(g); items.delete(it); } }; items.add(it); return it; }
  /* falling leaves / snow / petals */
  const N = 500, pg = new THREE.BufferGeometry(), pa = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) pa[i] = i % 3 === 1 ? Math.random() * 14 : (Math.random() - .5) * 50; pg.setAttribute("position", new THREE.BufferAttribute(pa, 3));
  const dot = tex(64, g => { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(32, 32, 30, 20, .6, 0, 7); g.fill(); });
  const pm = new THREE.PointsMaterial({ size: .18, color: C("#ffffff"), map: dot, alphaTest: .5 }); const fall = new THREE.Points(pg, pm); scene.add(fall); fall.visible = false;
  let season = "summer";
  function setSeason(k) {
    season = k; const s = SEASONS[k]; scene.background = C(s.sky); scene.fog.color = C(s.sky); groundM.map = gtex[k];
    if (s.leaf) { leafM.color.copy(C(s.leaf)); leafM2.color.copy(C(s.leaf2)); }
    crowns.forEach(c => c.visible = !!s.leaf); bushes.forEach(b => b.visible = k !== "winter"); snows.forEach(o => o.visible = k === "winter");
    water.color.copy(C(k === "winter" ? "#cfe8f7" : "#3aa7d8")); sun.color.copy(C(s.sun)); sun.intensity = s.sunI; hemi.intensity = s.hemi;
    fall.visible = !!s.fall && !reduced(); if (s.fall) { pm.color.copy(C(s.fall)); pm.size = k === "winter" ? .16 : .26; }
    animals.fox.visible = animals.hedgehog.visible = animals.geese.visible = k === "winter";
  }
  setSeason("summer");
  const signs = Object.entries(labels || {}).map(([k, t]) => { const s = label(t, k === "oak" ? 4.2 : 3.4); s.position.x = SPOTS[k][0]; s.position.z = SPOTS[k][1]; scene.add(s); return s; });
  /* movement + camera */
  let heading = 0, moving = 0, hop = 0, cam = null, fixed = null;
  const look = new THREE.Vector3(0, 1, -1), want = new THREE.Vector3();
  function move(dx, dz, dt) {
    if (!dx && !dz) { moving = 0; return; }
    const l = Math.hypot(dx, dz), v = 7.2 * dt; let x = me.position.x + dx / l * v, z = me.position.z + dz / l * v;
    for (const [sx, sz, r] of solids) { const d = Math.hypot(x - sx, z - sz), m = r + .45; if (d < m && d > 0) { x = sx + (x - sx) / d * m; z = sz + (z - sz) / d * m; } }
    const R = Math.hypot(x, z); if (R > 24) { x *= 24 / R; z *= 24 / R; }
    me.position.x = x; me.position.z = z; heading = Math.atan2(dx, dz); moving = 1;
  }
  let dead = false, last = performance.now(), W = 0, H = 0;
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced();
    const w = view.clientWidth, h = view.clientHeight; if (w !== W || h !== H) { W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    let d = heading - me.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); me.rotation.y += d * Math.min(1, dt * 12);
    const u = me.userData; hop = moving ? hop + dt * 13 : 0; u.body.position.y = moving && !calm ? Math.abs(Math.sin(hop)) * .3 : 0; u.tail.rotation.x = calm ? 0 : Math.sin(t * 2.4) * .12 - (moving ? .25 : 0); u.head.rotation.y = calm || moving ? 0 : Math.sin(t * .8) * .35;
    const near = Math.max(1, 1.25 / camera.aspect);
    if (fixed) { want.set(fixed.p[0], fixed.p[1] * near, fixed.p[2]); look.lerp(new THREE.Vector3(...fixed.l), .08); camera.position.lerp(want, .07); }
    else { want.set(me.position.x, 5.4 * near, me.position.z + 8 * near); camera.position.lerp(want, cam === null ? 1 : .09); cam = 1; look.lerp(new THREE.Vector3(me.position.x, 1.1, me.position.z - 1), .14); }
    camera.lookAt(look);
    if (fall.visible) { for (let i = 0; i < N; i++) { pa[i * 3 + 1] -= dt * (season === "winter" ? 1.6 : 1.1); pa[i * 3] += Math.sin(t + i) * dt * .6; if (pa[i * 3 + 1] < 0) pa[i * 3 + 1] = 13; } pg.attributes.position.needsUpdate = true; }
    if (!calm) { water.roughness = .12 + Math.sin(t * 2) * .04; animals.geese.children.forEach((b, i) => { const f = Math.sin(t * 7 + i) * .5; b.userData.wl.rotation.z = -f; b.userData.wr.rotation.z = f; }); animals.geese.position.x = (t * 2.2 % 50) - 25; animals.hedgehog.scale.setScalar(1 + Math.sin(t * 1.6) * .03); animals.fox.position.y = Math.abs(Math.sin(t * 2)) * .04; }
    for (const it of items) { const a = Math.min(1, (now - it.g.userData.born) / 500); const base = it.kind === "acorn" ? 1.5 : 1; it.g.scale.setScalar(base * (calm ? 1 : .2 + .8 * a)); if (it.kind === "acorn" && !calm) it.g.rotation.y = t * 1.4; }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return {
    me, add, items, animals, setSeason, move,
    stop() { moving = 0; },
    pos: () => ({ x: me.position.x, z: me.position.z }),
    place(x, z) { me.position.set(x, 0, z); cam = null; },
    face(a) { heading = a; },
    setFixed(v) { fixed = v; },
    showSigns(v) { signs.forEach(s => s.visible = v); },
    dispose() { dead = true; renderer.dispose(); }
  };
}
