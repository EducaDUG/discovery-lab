/* Levels of Organisation Lab - hyper-real 3D view of the 12 scenes (sunflower and human, six levels).
   Three.js r128 is loaded globally (engine/vendor/three.min.js). PBR materials, ACES tone mapping, soft shadows,
   fog, drifting particles, continuous idle motion, drag-to-orbit. Numbered tap-buttons (real <button>s, projected from
   each scene's three anchor points) match HOTS[side][lvl] order, so the 3D view marks the same parts as the 2D art.
   Game state never depends on this file: it only draws. */
const T3 = () => window.THREE;

export function webgl() {
  try { const c = document.createElement("canvas"); return !!(window.THREE && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; }
}

/* ---------- tiny helpers ---------- */
/* r128 has no CapsuleGeometry: build one with a lathe (axis = Y, total height = len + 2r) */
function capsuleGeo(THREE, r, len) {
  const pts = [], n = 10; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r - len / 2)); }
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r + len / 2)); }
  return new THREE.LatheGeometry(pts, 24);
}

function mat(THREE, color, o = {}) {
  return new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: .45, metalness: 0, clearcoat: .35, clearcoatRoughness: .4 }, o));
}
function glass(THREE, color, op = .32) { return mat(THREE, color, { transparent: true, opacity: op, roughness: .15, clearcoat: 1, depthWrite: false }); }
function glow(THREE, color, k = 1) { return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9 * k }); }
function mesh(g, m) { const x = new (T3().Mesh)(g, m); x.castShadow = true; x.receiveShadow = true; return x; }
function ell(THREE, r, sx, sy, sz, m) { const x = mesh(new THREE.SphereGeometry(r, 40, 28), m); x.scale.set(sx, sy, sz); return x; }
function tube(THREE, pts, r, m) { return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 48, r, 12, false), m); }
function noiseTex(THREE, a, b, n = 256) {
  const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); g.fillStyle = a; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 1800; i++) { g.fillStyle = b; g.globalAlpha = Math.random() * .12; const r = 1 + Math.random() * 5; g.beginPath(); g.arc(Math.random() * n, Math.random() * n, r, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const col = (THREE, hex) => new THREE.Color(hex).convertSRGBToLinear();

/* Each builder returns { group, anchors:[Vector3 x3], tick(t) }. Anchors are the three numbered tap points. */
function B(THREE) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const P = {
    green: col(THREE, "#2f9e44"), dgreen: col(THREE, "#1b6b2e"), lgreen: col(THREE, "#8be05a"), red: col(THREE, "#d63b4a"), dred: col(THREE, "#8c1d2c"),
    gold: col(THREE, "#ffc94a"), blue: col(THREE, "#4a9bff"), cyan: col(THREE, "#5ee6d0"), brown: col(THREE, "#8a5a33"), pink: col(THREE, "#f0a69c"), skin: col(THREE, "#e8b48f"), purple: col(THREE, "#8a5bd6")
  };
  const rays = (g, y) => { const s = mesh(new THREE.SphereGeometry(.28, 24, 16), glow(THREE, P.gold)); s.castShadow = false; s.position.set(-1.6, y, 0); g.add(s); for (let i = 0; i < 8; i++) { const r = mesh(new THREE.CylinderGeometry(.02, .02, .5, 6), glow(THREE, P.gold, .7)); r.castShadow = false; const a = i / 8 * 6.283; r.position.set(-1.6 + Math.cos(a) * .5, y + Math.sin(a) * .5, 0); r.rotation.z = a + 1.5708; g.add(r); } return s; };
  const chloro = (s = 1) => { const g = new THREE.Group(); const shell = ell(THREE, 1, 1.5 * s, .8 * s, .8 * s, glass(THREE, P.green, .35)); shell.castShadow = false; g.add(shell); const stacks = []; for (let i = 0; i < 4; i++) { const st = new THREE.Group(); for (let j = 0; j < 6; j++) { const d = mesh(new THREE.CylinderGeometry(.22 * s, .22 * s, .06 * s, 28), mat(THREE, P.dgreen, { roughness: .35 })); d.position.y = (j - 2.5) * .075 * s; st.add(d); } st.position.set((i - 1.5) * .55 * s, 0, ((i % 2) - .5) * .4 * s); st.rotation.z = .15 * (i - 1.5); g.add(st); stacks.push(st); } g.userData = { shell, stacks }; return g; };
  const mito = (s = 1) => { const g = new THREE.Group(); const outer = ell(THREE, 1, 1.7 * s, .8 * s, .8 * s, glass(THREE, P.red, .34)); outer.castShadow = false; g.add(outer); const inner = []; for (let i = 0; i < 6; i++) { const f = mesh(new THREE.TorusGeometry(.5 * s, .05 * s, 10, 24, 4.4), mat(THREE, P.dred, { roughness: .3 })); f.position.x = (i - 2.5) * .45 * s; f.rotation.y = 1.5708; f.rotation.z = (i % 2) * 3.14; g.add(f); inner.push(f); } g.userData = { outer, inner }; return g; };
  const nucleus = (r = .5) => { const g = new THREE.Group(); g.add(ell(THREE, r, 1, 1, 1, glass(THREE, P.purple, .55))); const n = ell(THREE, r * .38, 1, 1, 1, mat(THREE, col(THREE, "#5a2ea8"))); g.add(n); return g; };
  const sunSprite = (g, x, y, z) => { const s = mesh(new THREE.SphereGeometry(.3, 24, 16), glow(THREE, P.gold)); s.castShadow = false; s.position.set(x, y, z); g.add(s); return s; };

  const SC = {};
  /* ===== plant ===== */
  SC["1-0"] = () => { const g = new THREE.Group(); const c = chloro(1.3); g.add(c); const sun = rays(g, 1.5); return { group: g, anchors: [V(.4, .1, .4), V(-1.8, -.25, 0), V(-1.6, 1.5, 0)], tick: t => { c.rotation.y = t * .3; sun.scale.setScalar(1 + Math.sin(t * 3) * .08); } }; };
  SC["1-1"] = () => { const g = new THREE.Group(); const wall = mesh(new THREE.BoxGeometry(3.6, 2.4, 2.2), glass(THREE, P.lgreen, .22)); wall.castShadow = false; g.add(wall); const edge = new THREE.LineSegments(new THREE.EdgesGeometry(wall.geometry), new THREE.LineBasicMaterial({ color: P.lgreen })); g.add(edge); const cs = []; for (let i = 0; i < 6; i++) { const c = chloro(.28); c.position.set(-1.2 + (i % 3) * 1.1, i < 3 ? .85 : -.85, (i % 2) * .5 - .25); g.add(c); cs.push(c); } const n = nucleus(.55); n.position.set(.1, 0, 0); g.add(n); return { group: g, anchors: [V(1, .85, .2), V(.1, 0, .5), V(1.8, 0, 0)], tick: t => { cs.forEach((c, i) => { c.position.y += Math.sin(t * 1.5 + i) * .0015; c.rotation.y = t * .4 + i; }); n.rotation.y = t * .2; } }; };
  SC["1-2"] = () => { const g = new THREE.Group(); const cells = []; for (let i = 0; i < 7; i++) { const c = new THREE.Group(); c.add(mesh(new THREE.BoxGeometry(.7, 2.2, .9), glass(THREE, P.lgreen, .35))); for (let k = 0; k < 4; k++) { const d = ell(THREE, .13, 1.4, .8, 1, mat(THREE, P.green)); d.position.set((k % 2 - .5) * .3, -.7 + k * .45, 0); c.add(d); } c.position.x = (i - 3) * .75; g.add(c); cells.push(c); } const sun = sunSprite(g, 0, 2.2, 0); return { group: g, anchors: [V(-2.25, 0, .5), V(.75, 1.15, .5), V(0, 2.2, 0)], tick: t => { sun.scale.setScalar(1 + Math.sin(t * 3) * .1); cells.forEach((c, i) => { c.position.y = Math.sin(t * 1.4 + i * .6) * .04; }); } }; };
  SC["1-3"] = () => { const g = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(0, -1.6); sh.bezierCurveTo(1.6, -1, 1.7, 1, 0, 1.8); sh.bezierCurveTo(-1.7, 1, -1.6, -1, 0, -1.6); const blade = mesh(new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 4 }), mat(THREE, P.green, { map: noiseTex(THREE, "#2f9e44", "#0e4d1c"), side: THREE.DoubleSide })); blade.rotation.x = -.5; g.add(blade); const mid = tube(THREE, [[0, -1.6, .1], [0, 0, .12], [0, 1.7, .12]], .045, mat(THREE, P.lgreen)); mid.rotation.x = -.5; g.add(mid); for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 4; k++) { const v = tube(THREE, [[0, -.9 + k * .6, .12], [s * .7, -.5 + k * .6, .12], [s * 1.2, -.2 + k * .55, .12]], .022, mat(THREE, P.lgreen)); v.rotation.x = -.5; g.add(v); } const stalk = tube(THREE, [[0, -1.6, 0], [.1, -2.4, -.2], [0, -3.2, 0]], .09, mat(THREE, P.dgreen)); g.add(stalk); return { group: g, anchors: [V(.9, .1, .35), V(-.6, .9, .1), V(.05, -2.6, -.1)], tick: t => { g.rotation.z = Math.sin(t * .8) * .04; } }; };
  SC["1-4"] = () => { const g = new THREE.Group(); const stem = tube(THREE, [[0, -2.4, 0], [.1, -.5, 0], [0, 1.2, 0]], .12, mat(THREE, P.dgreen)); g.add(stem); const fl = new THREE.Group(); fl.position.set(0, 1.5, 0); const disc = mesh(new THREE.CylinderGeometry(.5, .5, .14, 36), mat(THREE, P.brown, { map: noiseTex(THREE, "#5b3a1f", "#2a1808") })); disc.rotation.x = 1.5708; fl.add(disc); for (let i = 0; i < 18; i++) { const p = ell(THREE, .2, .5, 1.6, .15, mat(THREE, P.gold)); const a = i / 18 * 6.283; p.position.set(Math.cos(a) * .72, Math.sin(a) * .72, 0); p.rotation.z = a - 1.5708; fl.add(p); } g.add(fl); const leaves = [-1, 1].map((s, i) => { const l = ell(THREE, .5, 1.5, .08, .8, mat(THREE, P.green)); l.position.set(s * .75, -.6 + i * .5, 0); l.rotation.z = s * .5; g.add(l); return l; }); return { group: g, anchors: [V(0, 1.5, .2), V(.12, -.3, .1), V(.85, -.3, .3)], tick: t => { fl.rotation.z = t * .3; leaves.forEach((l, i) => { l.rotation.y = Math.sin(t + i) * .15; }); g.rotation.z = Math.sin(t * .7) * .03; } }; };
  SC["1-5"] = () => { const g = new THREE.Group(); const soil = mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.2, 40), mat(THREE, P.brown, { map: noiseTex(THREE, "#6b4423", "#2a1808"), roughness: .95, clearcoat: 0 })); soil.position.y = -1.7; g.add(soil); const stem = tube(THREE, [[0, -1.1, 0], [.1, .2, 0], [0, 1.3, 0]], .1, mat(THREE, P.dgreen)); g.add(stem); const fl = new THREE.Group(); fl.position.set(0, 1.6, 0); const disc = mesh(new THREE.CylinderGeometry(.45, .45, .12, 32), mat(THREE, P.brown)); disc.rotation.x = 1.5708; fl.add(disc); for (let i = 0; i < 16; i++) { const p = ell(THREE, .18, .5, 1.5, .12, mat(THREE, P.gold)); const a = i / 16 * 6.283; p.position.set(Math.cos(a) * .65, Math.sin(a) * .65, 0); p.rotation.z = a - 1.5708; fl.add(p); } g.add(fl); [-1, 1].forEach((s, i) => { const l = ell(THREE, .45, 1.3, .07, .7, mat(THREE, P.green)); l.position.set(s * .7, -.1 + i * .4, 0); l.rotation.z = s * .5; g.add(l); }); for (let i = 0; i < 6; i++) { const a = i / 6 * 3.14 - 1.57; g.add(tube(THREE, [[0, -1.1, 0], [Math.sin(a) * .8, -1.7, 0], [Math.sin(a) * 1.5, -2.3 - Math.cos(a) * .2, 0]], .035, mat(THREE, col(THREE, "#d9c6a3")))); } return { group: g, anchors: [V(0, 1.6, .2), V(.8, -.1, .3), V(.9, -2.1, .1)], tick: t => { fl.rotation.z = t * .25; g.rotation.y = Math.sin(t * .4) * .3; } }; };
  /* ===== human ===== */
  SC["2-0"] = () => { const g = new THREE.Group(); const m = mito(1.4); g.add(m); const e = []; for (let i = 0; i < 10; i++) { const s = mesh(new THREE.SphereGeometry(.07, 10, 8), glow(THREE, P.gold)); s.castShadow = false; g.add(s); e.push(s); } return { group: g, anchors: [V(.3, .1, .45), V(1.9, .2, .3), V(-.2, 1.5, 0)], tick: t => { m.rotation.y = t * .25; e.forEach((s, i) => { const u = (t * .35 + i / 10) % 1; s.position.set(-1 + u * 2.4, .9 + u * .9, Math.sin(i) * .4); s.material.opacity = Math.sin(u * 3.14); s.scale.setScalar(.6 + u); }); } }; };
  SC["2-1"] = () => { const g = new THREE.Group(); const c = ell(THREE, 1, 2, 1.1, 1, glass(THREE, P.pink, .26)); c.castShadow = false; g.add(c); const n = nucleus(.6); n.position.set(-.6, 0, 0); g.add(n); const ms = []; for (let i = 0; i < 4; i++) { const m = mito(.28); m.position.set(.5 + (i % 2) * .5, (i < 2 ? .35 : -.35), (i % 2) * .3 - .15); g.add(m); ms.push(m); } const fil = []; for (let i = 0; i < 5; i++) { const f = tube(THREE, [[-1.7, -.5 + i * .25, .3], [0, -.5 + i * .25, .4], [1.7, -.5 + i * .25, .3]], .018, mat(THREE, col(THREE, "#ffe0c2"))); g.add(f); fil.push(f); } return { group: g, anchors: [V(-.6, 0, .3), V(.8, .35, .3), V(1, -.5, .45)], tick: t => { ms.forEach((m, i) => { m.rotation.y = t * .5 + i; }); c.scale.x = 2 + Math.sin(t * 5) * .04; } }; };
  SC["2-2"] = () => { const g = new THREE.Group(); const cells = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const c = mesh(capsuleGeo(THREE, .28, 1.1, 8, 16), mat(THREE, P.red, { roughness: .5 })); c.rotation.z = 1.5708; c.position.set((i - 1.5) * 1.35 + (r % 2) * .3, (r - 1) * .62, 0); g.add(c); cells.push(c); } const joints = [-.7, .6, 2].map(x => { const j = mesh(new THREE.CylinderGeometry(.1, .1, .08, 16), glow(THREE, P.gold, .8)); j.rotation.z = 1.5708; j.position.set(x - .1, 0, .3); g.add(j); return j; }); return { group: g, anchors: [V(-2, 0, .35), V(-.1, 0, .4), V(1.9, .62, .3)], tick: t => { cells.forEach((c, i) => { const s = 1 + Math.sin(t * 4) * .05; c.scale.set(1 - (s - 1) * 1.6, s, s); }); joints.forEach((j, i) => j.scale.setScalar(1 + Math.sin(t * 4 + i) * .2)); } }; };
  const heartMesh = (s = 1) => { const g = new THREE.Group(); const body = ell(THREE, 1, .95 * s, 1.1 * s, .85 * s, mat(THREE, P.red, { map: noiseTex(THREE, "#c33445", "#6a0f1c"), roughness: .38, clearcoat: .6 })); g.add(body); const lobe = ell(THREE, .6, 1 * s, 1 * s, .9 * s, mat(THREE, P.dred)); lobe.position.set(-.55 * s, .55 * s, .1); g.add(lobe); g.userData.body = body; return g; };
  SC["2-3"] = () => { const g = new THREE.Group(); const h = heartMesh(1); g.add(h); const aorta = tube(THREE, [[.2, .8, 0], [.3, 1.6, 0], [-.4, 2, 0], [-.9, 1.3, 0]], .22, mat(THREE, col(THREE, "#e0525f"))); g.add(aorta); const vc = tube(THREE, [[-.7, .8, .2], [-1, 1.5, .1], [-1.5, 2.2, 0]], .2, mat(THREE, col(THREE, "#4d6fd1"))); g.add(vc); const vc2 = tube(THREE, [[-.6, -.9, .2], [-1.1, -1.6, .1], [-1.3, -2.3, 0]], .2, mat(THREE, col(THREE, "#4d6fd1"))); g.add(vc2); return { group: g, anchors: [V(.3, 1.7, .2), V(-1.1, 1.6, .2), V(.3, -.1, .85)], tick: t => { const b = 1 + Math.max(0, Math.sin(t * 5)) * .06; h.scale.setScalar(b); } }; };
  SC["2-4"] = () => { const g = new THREE.Group(); const h = heartMesh(.8); h.position.set(0, .2, 0); g.add(h); const loop = new THREE.CatmullRomCurve3([[.4, .9, 0], [1.8, 1.8, 0], [2.6, 0, 0], [1.8, -2, 0], [0, -2.4, 0], [-1.8, -2, 0], [-2.6, 0, 0], [-1.8, 1.8, 0], [-.4, .9, 0]].map(p => new THREE.Vector3(...p)), true); const vessel = mesh(new THREE.TubeGeometry(loop, 120, .11, 12, true), glass(THREE, P.pink, .45)); vessel.castShadow = false; g.add(vessel); const cells = []; for (let i = 0; i < 26; i++) { const c = mesh(new THREE.TorusGeometry(.06, .03, 8, 14), mat(THREE, col(THREE, "#e0243a"))); g.add(c); cells.push(c); } return { group: g, anchors: [V(0, .2, .8), V(2.6, 0, .1), V(1.8, -2, .1)], tick: t => { h.scale.setScalar(1 + Math.max(0, Math.sin(t * 5)) * .06); cells.forEach((c, i) => { const u = (t * .08 + i / cells.length) % 1; c.position.copy(loop.getPoint(u)); c.rotation.set(u * 9, u * 7, 0); }); } }; };
  SC["2-5"] = () => { const g = new THREE.Group(); const sk = mat(THREE, P.skin, { roughness: .6 }); const head = ell(THREE, .5, 1, 1.15, 1, sk); head.position.y = 2.3; g.add(head); const brain = ell(THREE, .3, 1.1, .8, .9, glow(THREE, P.purple, .8)); brain.position.set(0, 2.45, .05); brain.castShadow = false; g.add(brain); const torso = mesh(capsuleGeo(THREE, .55, 1.5, 8, 18), mat(THREE, col(THREE, "#4a9bff"))); torso.position.y = .7; g.add(torso); const lungs = [-1, 1].map(s => { const l = ell(THREE, .28, .8, 1.4, .6, glow(THREE, P.pink, .9)); l.position.set(s * .27, 1.1, .35); l.castShadow = false; g.add(l); return l; }); [-1, 1].forEach(s => { const arm = mesh(capsuleGeo(THREE, .14, 1.3, 6, 12), sk); arm.position.set(s * .85, .8, 0); arm.rotation.z = s * .15; g.add(arm); const leg = mesh(capsuleGeo(THREE, .2, 1.6, 8, 14), mat(THREE, col(THREE, "#2a3d66"))); leg.position.set(s * .3, -1.6, 0); g.add(leg); const mus = glow(THREE, P.red, .75), m = ell(THREE, .22, 1, 1.5, 1, mus); m.position.set(s * .3, -1.3, .12); m.castShadow = false; g.add(m); }); return { group: g, anchors: [V(.27, 1.1, .75), V(.3, -1.3, .45), V(0, 2.45, .55)], tick: t => { lungs.forEach(l => { l.scale.set(.8 + Math.sin(t * 2.2) * .07, 1.4, .6 + Math.sin(t * 2.2) * .07); }); brain.material.opacity = .65 + Math.sin(t * 3) * .25; g.rotation.y = Math.sin(t * .4) * .35; } }; };
  return SC;
}

/* Public: mount into `host` (a positioned element). api: { getScene:()=>[side,lvl], onTap:(i)=>void, isSeen:(i)=>bool, label:(i)=>string, color:()=>hex } */
export function mount3D(host, api) {
  const THREE = T3(); const SC = B(THREE);
  const ren = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.outputEncoding = THREE.sRGBEncoding; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15;
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  const cv = ren.domElement; cv.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab"; cv.setAttribute("role", "img"); host.append(cv);
  const scene = new THREE.Scene(); scene.background = col(THREE, "#050d1c"); scene.fog = new THREE.FogExp2(col(THREE, "#050d1c").getHex(), .055);
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 60);
  scene.add(new THREE.HemisphereLight(0xbfe6ff, 0x1a2640, .75));
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(4, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const sc = key.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; scene.add(key);
  const rim = new THREE.PointLight(0x5ee6d0, 1.2, 20); rim.position.set(-4, 2, -3); scene.add(rim);
  const floor = mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshStandardMaterial({ color: 0x070f20, roughness: .9 })); floor.rotation.x = -1.5708; floor.position.y = -4.2; floor.castShadow = false; scene.add(floor);
  /* drifting particles: dust motes / nutrients */
  const N = 140, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - .5) * 12; pp[i * 3 + 1] = (Math.random() - .5) * 8; pp[i * 3 + 2] = (Math.random() - .5) * 8; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); const motes = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x9fe8ff, size: .05, transparent: true, opacity: .55 })); scene.add(motes);
  const pins = document.createElement("div"); pins.className = "lv-hots"; host.append(pins);
  let cur = null, curKey = "", yaw = .4, pitch = .12, dist = 8, auto = true, drag = null, alive = true, t0 = performance.now(), zoomIn = 0;
  const reduceMo = () => document.documentElement.getAttribute("data-reduced-motion") === "on";

  function build() {
    const [side, lvl] = api.getScene(), k = side + "-" + lvl; if (k === curKey) return; curKey = k;
    if (cur) { scene.remove(cur.group); cur.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    cur = SC[k](); scene.add(cur.group); zoomIn = reduceMo() ? 1 : 0; paintPins();
    cv.setAttribute("aria-label", api.alt ? api.alt() : "3D model");
  }
  function paintPins() {
    pins.innerHTML = "";
    cur.anchors.forEach((a, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "lv-hot" + (api.isSeen(i) ? " seen" : ""); b.textContent = i + 1; b.setAttribute("aria-label", api.label(i)); b.addEventListener("click", () => api.onTap(i, b)); pins.append(b); });
  }
  function size() { const w = host.clientWidth || 600, h = host.clientHeight || 500; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .9 ? 58 : 40; cam.updateProjectionMatrix(); }
  const ro = new ResizeObserver(size); ro.observe(host); size();
  cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; auto = false; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; });
  cv.addEventListener("pointermove", e => { if (!drag) return; yaw = drag.yaw - (e.clientX - drag.x) * .008; pitch = Math.max(-.6, Math.min(.9, drag.pitch + (e.clientY - drag.y) * .006)); });
  const up = () => { drag = null; cv.style.cursor = "grab"; setTimeout(() => { if (!drag) auto = true; }, 3500); };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); dist = Math.max(4.5, Math.min(12, dist + e.deltaY * .006)); }, { passive: false });
  cv.tabIndex = 0; cv.addEventListener("keydown", e => { const m = { ArrowLeft: () => yaw -= .12, ArrowRight: () => yaw += .12, ArrowUp: () => pitch = Math.min(.9, pitch + .08), ArrowDown: () => pitch = Math.max(-.6, pitch - .08), "+": () => dist = Math.max(4.5, dist - .5), "-": () => dist = Math.min(12, dist + .5) }[e.key]; if (m) { e.preventDefault(); m(); auto = false; } });

  const v = new THREE.Vector3();
  function frame(now) {
    if (!alive) return; requestAnimationFrame(frame); build();
    const t = (now - t0) / 1000; if (auto && !reduceMo()) yaw += .0035;
    zoomIn = Math.min(1, zoomIn + .035); const d = dist * (1.9 - .9 * (1 - Math.pow(1 - zoomIn, 3)));
    cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d + .2, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(0, 0, 0);
    if (!reduceMo()) { cur.tick(t); motes.rotation.y = t * .02; }
    cur.group.updateMatrixWorld(true);
    const bs = pins.children, w = host.clientWidth, h = host.clientHeight;
    cur.anchors.forEach((a, i) => { v.copy(a).applyMatrix4(cur.group.matrixWorld).project(cam); const b = bs[i]; if (!b) return; b.style.left = ((v.x * .5 + .5) * 100) + "%"; b.style.top = ((-v.y * .5 + .5) * 100) + "%"; b.style.opacity = v.z < 1 ? 1 : 0; });
    ren.render(scene, cam);
  }
  requestAnimationFrame(frame);
  return {
    refresh() { curKey = ""; },
    repaint() { if (cur) paintPins(); },
    resetCam() { yaw = .4; pitch = .12; dist = 8; zoomIn = 0; },
    stop() { alive = false; ro.disconnect(); ren.dispose(); cv.remove(); pins.remove(); }
  };
}
