/* Life Signs field station: a meadow the player walks, with five living (and look-alike) specimens. */
import { T, C, canvasTex, rng, std, mesh, noiseTex, grassTex, glowTex, glowSprite, reduced, makeStage, tag, woolBump } from "../../../../../../../../engine/lab-kit.js?v=1";
import { makeAthlete } from "../../../../../../../../engine/lab-world.js?v=5";

export const START = { x: 0, z: 4.5 };
export const PLACES = { rabbit: { x: -8.6, z: -1 }, flower: { x: -4.9, z: -5.8 }, fire: { x: 0, z: -7.4 }, robot: { x: 4.9, z: -5.8 }, crystal: { x: 8.6, z: -1 } };
/* two hiding places for offspring (or look-alikes) round each station, in world coordinates */
/* f = towards the camera, r = screen right: keep the bushes framing the specimen, clear of the student */
export const HIDES = Object.fromEntries(Object.entries(PLACES).map(([id, p]) => {
  const n = Math.hypot(START.x - p.x, START.z - p.z), f = [(START.x - p.x) / n, (START.z - p.z) / n], r = [f[1], -f[0]];
  const at = (side, front) => ({ x: p.x + r[0] * side + f[0] * front, z: p.z + r[1] * side + f[1] * front, f });
  return [id, [at(-2.1, -1.7), at(2.5, -.5)]];
}));

const ball = (r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = mesh(new T.SphereGeometry(r, 28, 20), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
const cyl = (a, b, h, mat, x = 0, y = 0, z = 0, n = 16) => mesh(new T.CylinderGeometry(a, b, h, n), mat, x, y, z);
const group = (...kids) => { const g = new T.Group(); if (kids.length) g.add(...kids); return g; };
const lerpN = (a, b, k) => a + (b - a) * k;

function rabbit(size = 1) {
  const fur = std(0xd8c3a6, .95, 0, { bumpMap: woolBump(), bumpScale: .03 }), pale = std(0xf3e9db, .95, 0, { bumpMap: woolBump(), bumpScale: .025 }), pink = std(0xe89a92, .7), dark = std(0x17110e, .15);
  const body = group(ball(.46, fur, 0, .5, -.1, 1, .95, 1.22), ball(.3, pale, 0, .38, .2, 1, 1, .9), ball(.17, pale, 0, .58, -.68));
  const head = group(ball(.3, fur, 0, 0, 0, 1, .95, 1), ball(.16, pale, 0, -.09, .22, 1.15, .8, .8), ball(.045, pink, 0, -.04, .34));
  head.position.set(0, .98, .38);
  const ears = [-1, 1].map(s => { const e = group(ball(.1, fur, 0, .34, 0, 1, 3.6, .55), ball(.055, pink, 0, .34, .045, 1, 4.6, .35)); e.position.set(s * .13, .2, -.04); e.rotation.z = -s * .18; head.add(e); return e; });
  [-1, 1].forEach(s => { head.add(ball(.062, dark, s * .17, .05, .225), ball(.018, new T.MeshBasicMaterial({ color: 0xffffff }), s * .19, .08, .28));
    for (let i = 0; i < 3; i++) { const w = cyl(.004, .002, .34, pale, s * .24, -.07 - i * .03, .28, 5); w.rotation.z = Math.PI / 2 + s * (i - 1) * .18; head.add(w); } });
  const feet = [-1, 1].map(s => ball(.14, fur, s * .28, .1, .12, .8, .6, 2.1)), paws = [-1, 1].map(s => ball(.09, pale, s * .16, .1, .5, .9, .8, 1.4));
  const g = group(body, head, ...feet, ...paws); g.scale.setScalar(size); g.userData = { head, ears, body };
  return g;
}

function sunflower() {
  const stemMat = std(0x3f8f3a, .8), pot = group(cyl(.48, .34, .5, std(0xb1603a, .7), 0, .25, 0, 24), cyl(.52, .52, .1, std(0xc4704a, .7), 0, .52, 0, 24), cyl(.45, .45, .06, std(0x3b2617, 1), 0, .55, 0, 24));
  const stalk = group(cyl(.06, .08, 1.5, stemMat, 0, .75, 0)); stalk.position.y = .55;
  [[.45, -1], [.75, 1], [1.05, -1]].forEach(([y, s]) => { const leaf = group(ball(.24, std(0x55b347, .75), s * .3, 0, 0, 1.5, .12, .85)); leaf.position.y = y; leaf.rotation.z = s * .25; stalk.add(leaf); });
  const head = group(); head.position.y = 1.62; stalk.add(head);
  const petal = std(0xffc81f, .6, 0, { emissive: C(0x553800), emissiveIntensity: .35 });
  [[18, .46, 0, 0], [16, .38, .2, .035]].forEach(([n, r, off, z]) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + off; const p = ball(.11, petal, Math.cos(a) * r, Math.sin(a) * r, z, 2, .62, .22); p.rotation.z = a; head.add(p); } });
  head.add(ball(.3, std(0x4a2a12, .9, 0, { bumpMap: woolBump(), bumpScale: .06 }), 0, 0, .05, 1, 1, .42), ball(.34, stemMat, 0, 0, -.05, 1, 1, .35));
  const g = group(pot, stalk); g.userData = { stalk, head };
  return g;
}

function fire() {
  const g = group(), bark = std(0x5a3a22, 1, 0, { map: noiseTex("#b08a66", .5, 900, [2, 1]) });
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const s = mesh(new T.DodecahedronGeometry(.19, 0), std(0x8d939c, .95, 0, { flatShading: true }), Math.cos(a) * .78, .1, Math.sin(a) * .78); s.rotation.set(a, a * 2, 0); g.add(s); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, log = cyl(.08, .1, 1.05, bark, Math.cos(a) * .25, .28, Math.sin(a) * .25); log.lookAt(0, .95, 0); log.rotateX(Math.PI / 2); g.add(log); }
  const flames = [[0xff4a12, .4, 1.25], [0xff8a14, .29, 1.02], [0xffc83a, .19, .8], [0xfff3b0, .1, .52]].map(([c, r, h], i) => {
    const geo = new T.ConeGeometry(r, h, 20, 6, true); geo.translate(0, h / 2, 0);
    const f = mesh(geo, new T.MeshBasicMaterial({ color: C(c), transparent: true, opacity: .78, depthWrite: false, side: T.DoubleSide, blending: i > 1 ? T.AdditiveBlending : T.NormalBlending }), 0, .18, 0, false);
    f.userData.base = geo.attributes.position.array.slice(); g.add(f); return f;
  });
  const glow = glowSprite(0xff7a1e, 3); glow.position.y = .7; g.add(glow);
  const light = new T.PointLight(C(0xff8a2a), 1.4, 7, 2); light.position.y = .9; g.add(light);
  g.userData = { flames, glow, light };
  return g;
}

function robot() {
  const blue = std(0x3f86d8, .28, .55), steel = std(0xc9d6e8, .2, .85), dark = std(0x1a2030, .6), eye = new T.MeshBasicMaterial({ color: C(0x46e6ff) });
  const body = group(mesh(new T.BoxGeometry(.82, .72, .56), blue, 0, .78, 0), mesh(new T.BoxGeometry(.5, .32, .04), dark, 0, .8, .29));
  [0xff5468, 0xffd54a, 0x2bf0a0].forEach((c, i) => body.add(ball(.045, new T.MeshBasicMaterial({ color: C(c) }), -.14 + i * .14, .8, .32)));
  const head = group(mesh(new T.BoxGeometry(.62, .44, .48), steel), ball(.075, eye, -.15, .04, .24), ball(.075, eye, .15, .04, .24), cyl(.015, .015, .26, steel, 0, .34, 0), ball(.065, std(0xff5468, .3), 0, .5, 0));
  head.position.y = 1.43;
  const arms = [-1, 1].map(s => { const a = group(cyl(.065, .065, .5, steel, 0, -.24, 0), ball(.1, blue, 0, -.52, 0)); a.position.set(s * .53, 1.02, 0); return a; });
  const wheels = [-1, 1].map(s => { const w = group(cyl(.24, .24, .16, dark, 0, 0, 0, 24), cyl(.1, .1, .18, steel)); w.children.forEach(c => c.rotation.z = Math.PI / 2); w.position.set(s * .34, .24, 0); return w; });
  const key = mesh(new T.TorusGeometry(.14, .04, 10, 24), std(0xd9a520, .3, .9), 0, .85, -.42);
  const g = group(body, head, key, ...arms, ...wheels); g.userData = { head, arms, wheels, key };
  return g;
}

function crystal() {
  const mat = new T.MeshPhysicalMaterial({ color: C(0xdcf2ff), roughness: .06, metalness: .05, transparent: true, opacity: .86, clearcoat: 1, emissive: C(0x1b4a66), emissiveIntensity: .35, flatShading: true });
  const cluster = group();
  [[0, .48, 0, .72, .3], [.46, .3, .24, .46, 1.1], [-.45, .27, -.1, .42, .7], [.1, .2, .5, .28, 2], [-.2, .9, .05, .3, .5]].forEach(([x, y, z, s, a]) => { const m = mesh(new T.BoxGeometry(s, s, s), mat, x, y, z); m.rotation.set(a * .2, a, a * .1); cluster.add(m); });
  const water = mesh(new T.CircleGeometry(1.15, 40), std(0x2f9fc4, .08, .3, { transparent: true, opacity: .75 }), 0, .03, 0, false); water.rotation.x = -Math.PI / 2;
  const g = group(cluster, water);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const s = mesh(new T.DodecahedronGeometry(.22 + (i % 3) * .05, 0), std(0x9aa3ae, .95, 0, { flatShading: true }), Math.cos(a) * 1.22, .08, Math.sin(a) * 1.22); s.rotation.set(a, i, 0); g.add(s); }
  const glints = [0, 1, 2].map(i => { const s = glowSprite(0xffffff, .3); s.position.set([-.3, .34, .05][i], [.75, .62, 1.1][i], .34); g.add(s); return s; });
  g.userData = { cluster, glints };
  return g;
}

const bush = seed => { const r = rng(seed), g = group(); for (let i = 0; i < 6; i++) g.add(ball(.24 + r() * .16, std([0x3f9d45, 0x55b84a, 0x2f8a52][i % 3], .9), (r() - .5) * .8, .2 + r() * .2, (r() - .5) * .6)); return g; };

function meadow(scene) {
  const r = rng(21);
  scene.background = canvasTex(8, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1f6fd6"); gr.addColorStop(.35, "#77bdf6"); gr.addColorStop(.52, "#d8efff"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new T.Fog(C(0xcfe8ff), 30, 100);
  const ground = mesh(new T.CircleGeometry(120, 64), std(0xffffff, .97, 0, { map: grassTex([70, 70]) }), 0, 0, 0, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  /* dirt paths from the start to every station, and a round clearing under each */
  const soil = std(0xffffff, 1, 0, { map: noiseTex("#c9a676", .3, 2200, [2, 2]), polygonOffset: true, polygonOffsetFactor: -2 });
  const disc = (x, z, rad, y) => { const d = mesh(new T.CircleGeometry(rad, 40), soil, x, y, z, false); d.rotation.x = -Math.PI / 2; d.receiveShadow = true; scene.add(d); };
  disc(START.x, START.z, 1.7, .012);
  Object.values(PLACES).forEach(p => { disc(p.x, p.z, 2.05, .014); const n = Math.ceil(Math.hypot(p.x - START.x, p.z - START.z) / .55); for (let i = 1; i < n; i++) disc(lerpN(START.x, p.x, i / n) + (r() - .5) * .25, lerpN(START.z, p.z, i / n) + (r() - .5) * .25, .42 + r() * .12, .008 + (i % 5) * .0007); });
  /* instanced tufts and flowers */
  const dummy = new T.Object3D(), clear = (x, z) => Object.values(PLACES).every(p => Math.hypot(x - p.x, z - p.z) > 2.3);
  const scatter = (geo, mat, n, sx, sy, colours) => {
    const m = new T.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) { let x, z; do { const a = r() * 6.283, d = 2 + Math.sqrt(r()) * 26; x = Math.cos(a) * d; z = Math.sin(a) * d - 2; } while (!clear(x, z)); const k = .6 + r() * .8; dummy.position.set(x, sy * k / 2, z); dummy.scale.set(sx * k, sy * k, sx * k); dummy.rotation.set(0, r() * 6, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, C(colours[i % colours.length])); }
    m.receiveShadow = true; scene.add(m);
  };
  scatter(new T.ConeGeometry(1, 1, 5), std(0xffffff, .9), 900, .06, .28, [0x4c9a3c, 0x66b348, 0x3d8533]);
  scatter(new T.IcosahedronGeometry(1, 0), std(0xffffff, .7), 260, .075, .15, [0xff6f91, 0xffd54a, 0xffffff, 0xb58cff, 0xff9a3d]);
  /* trees all round, hills and mountains beyond */
  const trunk = new T.CylinderGeometry(.16, .26, 1, 10), leaf = new T.IcosahedronGeometry(1, 1), cone = new T.ConeGeometry(1, 1, 10);
  for (let i = 0; i < 120; i++) {
    const a = r() * 6.283, d = 14 + r() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d - 3, s = .9 + r() * 1.1; if (z > 9 && Math.abs(x) < 9) continue;
    const t = group(mesh(trunk, std(0x74502f, .95), 0, .6, 0, false)); t.position.set(x, 0, z); t.scale.setScalar(s);
    if (i % 3) [[0, 1.75, 0, .85], [.55, 1.35, .15, .6], [-.5, 1.4, -.1, .62], [.05, 2.3, .05, .55]].forEach(([px, py, pz, pr]) => { const l = mesh(leaf, std([0x3f9d45, 0x55b84a, 0x2f8a52, 0x84c146][i % 4], .9, 0, { flatShading: true }), px, py, pz, false); l.scale.setScalar(pr); l.rotation.set(px, py, pz); t.add(l); });
    else [0, 1, 2].forEach(k => { const c = mesh(cone, std(0x2c6e49, .9, 0, { flatShading: true }), 0, 1.3 + k * .65, 0, false); c.scale.set(1.05 - k * .25, 1.2, 1.05 - k * .25); t.add(c); });
    scene.add(t);
  }
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, far = i % 2, m = mesh(far ? new T.ConeGeometry(16 + r() * 10, 16 + r() * 14, 7) : leaf, std(far ? 0x6e90b6 : 0x5aa348, 1, 0, { flatShading: true }), Math.cos(a) * (far ? 88 : 60), 0, Math.sin(a) * (far ? 88 : 60), false); if (far) m.position.y = m.geometry.parameters.height / 2 - 3; else m.scale.set(10 + r() * 7, 4 + r() * 5, 10 + r() * 7); scene.add(m); }
  /* field-station tent, fence, signpost */
  const tent = group(mesh(new T.ConeGeometry(1.9, 2.1, 4, 1, true), std(0xf08a3c, .8, 0, { side: T.DoubleSide }), 0, 1.05, 0), mesh(new T.PlaneGeometry(.8, 1), std(0x3a2314, 1), 0, .5, 1.12, false), cyl(.03, .03, .8, std(0xdddddd, .4), 0, 2.4, 0, 6), mesh(new T.BoxGeometry(.6, .34, .03), std(0x2bf0a0, .6), .3, 2.62, 0)); tent.rotation.y = .45; tent.position.set(-8.5, 0, -8.5); scene.add(tent);
  const wood = std(0xa9764a, .9, 0, { map: noiseTex("#d9b48a", .35, 700, [1, 3]) });
  for (let i = 0; i <= 26; i++) { const x = -13 + i, z = -11.4; scene.add(cyl(.09, .11, 1, wood, x, .5, z, 8)); if (i < 26) [.45, .78].forEach(y => scene.add(mesh(new T.BoxGeometry(1, .09, .07), wood, x + .5, y, z))); }
  const sign = tag("Life Signs Field Station", "#ffd54a", 2.3); sign.position.set(0, 5.4, -11.6); sign.material.depthTest = true; scene.add(sign);
  /* sky life */
  const clouds = group(); for (let i = 0; i < 16; i++) { const c = group(); for (let k = 0; k < 5; k++) c.add(mesh(leaf, std(0xffffff, 1, 0, { emissive: C(0x7d97b8), emissiveIntensity: .45, fog: false }), k * 1.4 - 2.8, Math.sin(k * 2) * .4, r(), false)); const a = r() * 6.283, d = 45 + r() * 30; c.position.set(Math.cos(a) * d, 14 + r() * 12, Math.sin(a) * d); c.scale.set(1.5, .8, 1.2); clouds.add(c); } scene.add(clouds);
  const flies = [...Array(9)].map((_, i) => {
    const wing = new T.CircleGeometry(.11, 12), mat = new T.MeshBasicMaterial({ color: C([0xffd54a, 0xff7ad9, 0x6fd6ff][i % 3]), side: T.DoubleSide });
    const a = group(mesh(wing, mat, .1, 0, 0, false)), b = group(mesh(wing, mat, -.1, 0, 0, false)); [a, b].forEach(w => w.children[0].rotation.x = -Math.PI / 2);
    const f = group(a, b); f.userData = { a, b, p: r() * 6.283, x: (r() - .5) * 18, z: -8 + r() * 11 }; scene.add(f); return f;
  });
  return { ground, animate(dt, t) { clouds.rotation.y += dt * .008; flies.forEach(f => { const u = f.userData, p = t * .5 + u.p; f.position.set(u.x + Math.sin(p) * 2.2, 1 + Math.sin(p * 2.7) * .45, u.z + Math.cos(p * .8) * 1.7); f.rotation.y = p + 1.6; u.a.rotation.z = Math.sin(t * 16 + u.p) * .9; u.b.rotation.z = -u.a.rotation.z; }); } };
}

/* soft particles: bubbles, snow, smoke, drops, hearts */
function particles(scene) {
  const pool = [...Array(140)].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return s; });
  let next = 0;
  return {
    emit(p, colour, v, life = 1.4, size = .2, add = false) { if (reduced()) return; const s = pool[next = (next + 1) % pool.length]; s.visible = true; s.position.set(p.x, p.y, p.z); s.material.color.copy(C(colour)); s.material.blending = add ? T.AdditiveBlending : T.NormalBlending; s.userData = { v, life, age: 0, size }; },
    step(dt) { pool.forEach(s => { if (!s.visible) return; const u = s.userData; u.age += dt; if (u.age > u.life) { s.visible = false; return; } s.position.x += u.v[0] * dt; s.position.y += u.v[1] * dt; s.position.z += u.v[2] * dt; if (s.position.y < .05) { s.position.y = .05; u.v = [0, 0, 0]; } const k = u.age / u.life; s.scale.setScalar(u.size * (1 + k * .6)); s.material.opacity = Math.min(1, (1 - k) * 2); }); },
  };
}

function items(id) {
  if (id === "rabbit") { const g = group(mesh(new T.ConeGeometry(.11, .5, 16), std(0xff7a18, .6), 0, 0, 0)); g.children[0].rotation.x = -Math.PI / 2; for (let i = 0; i < 4; i++) { const l = ball(.05, std(0x3fae3f, .8), (i - 1.5) * .05, .04 * (i % 2), -.32, .7, .7, 2.6); g.add(l); } return g; }
  if (id === "flower") { const m = std(0x35b6d9, .25, .5); const g = group(cyl(.2, .22, .3, m), cyl(.03, .05, .38, m, 0, .05, .27)); g.children[1].rotation.x = .9; return g; }
  if (id === "fire") { const l = cyl(.09, .09, .7, std(0x6b4226, 1)); l.rotation.z = Math.PI / 2; return group(l); }
  if (id === "robot") return group(cyl(.11, .11, .36, std(0x2bbf6a, .3, .6)), cyl(.04, .04, .06, std(0xdddddd, .2, .9), 0, .2, 0));
  return group(ball(.14, std(0x9ad15a, .7), 0, 0, 0, 1.6, .25, 1));
}

export function makeField(host) {
  const st = makeStage(host, { orbit: false, sway: false, fov: 50, shadowRange: 13, hemi: .62, sun: 1.55, sunColor: 0xfff0d0, skyLight: 0xcfe8ff, groundLight: 0x5c7a3c, exposure: .9, sunPos: [7, 12, 8] });
  if (!st) return null;
  st.scene.environment = null; st.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const world = meadow(st.scene), fx = particles(st.scene);
  const hero = makeAthlete(0x2f7ae0); hero.scale.setScalar(.95); st.scene.add(hero);
  const reach = group(cyl(.016, .016, 1, std(0xc99a5b, .8), 0, 0, 0, 8)); reach.visible = false; st.scene.add(reach);

  const spec = {};
  const build = { rabbit, flower: sunflower, fire, robot, crystal };
  Object.entries(PLACES).forEach(([id, p], i) => {
    const holder = group(); holder.position.set(p.x, 0, p.z); holder.rotation.y = Math.atan2(START.x - p.x, START.z - p.z) * .7; st.scene.add(holder);
    const obj = build[id](); obj.scale.setScalar(1.15); holder.add(obj);
    const ring = mesh(new T.TorusGeometry(1.75, .05, 8, 72), new T.MeshBasicMaterial({ color: C(0xffffff), transparent: true, opacity: .8 }), 0, .06, 0, false); ring.rotation.x = Math.PI / 2; holder.add(ring);
    const food = items(id); food.visible = false; st.scene.add(food);
    const hides = HIDES[id].map((h, k) => { const b = bush(30 + i * 2 + k); b.position.set(h.x, 0, h.z); st.scene.add(b);
      let kid = null; if (id === "rabbit") kid = rabbit(.42); if (id === "flower") { kid = sunflower(); kid.scale.setScalar(.36); } if (id === "fire") { kid = fire(); kid.scale.setScalar(.4); } if (id === "robot") kid = group(mesh(new T.BoxGeometry(.5, .35, .4), std(0xb98a54, .9), 0, .18, 0)); if (id === "crystal") kid = group(mesh(new T.DodecahedronGeometry(.2, 0), std(0x8d939c, .9, 0, { flatShading: true }), 0, .2, 0));
      kid.visible = false; st.scene.add(kid); return { bush: b, kid, at: h }; });
    spec[id] = { id, holder, obj, ring, food, hides, wander: { x: 0, z: 0, tx: 0, tz: 0, hop: 0, wait: 1 }, label: null, stamp: null };
    st.pickable(holder, () => st.onSpecimen && st.onSpecimen(id));
  });
  st.pickable(world.ground, (n, p) => st.onGround && st.onGround(p));

  const sprite = (text, colour, scale, y, id) => { const s = tag(text, colour, scale); s.position.set(PLACES[id].x, y, PLACES[id].z); st.scene.add(s); return s; };
  const arrow = group(mesh(new T.ConeGeometry(.32, .62, 4), new T.MeshBasicMaterial({ color: C(0xffd54a) }), 0, 0, 0, false)); arrow.children[0].rotation.x = Math.PI; st.scene.add(arrow);

  const api = {
    st, spec, hero, fx,
    name(id, text) { spec[id].label = sprite(text, "#ffffff", 1.25, 3.05, id); },
    stamp(id, text, colour) { if (spec[id].stamp) st.scene.remove(spec[id].stamp); spec[id].stamp = sprite(text, colour, 1.4, 2.85, id); },
    celebrate(id) { const p = PLACES[id]; [0x2bf0a0, 0xffd54a, 0x35d0ff, 0xff7ad9].forEach((c, i) => st.burst({ x: p.x + (i - 1.5) * .5, y: 2, z: p.z }, c, 36, 3, .18)); },
    /* everything visual, read from the game state every frame */
    frame(S, dt, t) {
      const move = reduced() ? 0 : 1;
      world.animate(dt * move, t * move);
      /* the student */
      hero.position.set(S.pos.x, 0, S.pos.z);
      let d = S.face - hero.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); hero.rotation.y += d * Math.min(1, dt * 12);
      hero.userData.pose(S.moving ? "walk" : "idle", 2, dt, t);
      const sp = S.near && spec[S.near], act = sp ? S.act : null, k = S.k;
      reach.visible = act === "S" && k < 1;
      if (reach.visible) { const a = new T.Vector3(S.pos.x, 1.15, S.pos.z), b = new T.Vector3(sp.holder.position.x, .9, sp.holder.position.z), dir = b.clone().sub(a), len = dir.length() * Math.min(.8, .35 + Math.abs(Math.sin(t * 6)) * .45); dir.normalize(); reach.position.copy(a).addScaledVector(dir, len / 2); reach.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); reach.scale.y = len; }
      arrow.visible = !!S.target && S.near !== S.target;
      if (arrow.visible) { const p = PLACES[S.target]; arrow.position.set(p.x, 3.75 + Math.sin(t * 4) * .2 * move, p.z); arrow.rotation.y = t * 2 * move; }
      Object.values(spec).forEach(s => {
        const on = S.near === s.id ? act : null, q = on ? k : 0, got = S.got[s.id] || {}, o = s.obj, u = o.userData, P = s.holder.position;
        s.ring.material.color.copy(C(S.near === s.id ? 0xffd54a : 0xffffff));
        if (s.label) s.label.visible = !s.stamp;
        const grow = on === "G" && (s.id !== "robot") ? 1 + .34 * q : 1;
        o.scale.setScalar(1.15 * grow); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0);
        const top = { x: P.x, y: 1.3, z: P.z };
        if (s.id === "rabbit") {
          const w = s.wander; let speed = 1.3;
          if (on === "M") { speed = 3.6; if (w.wait > 0 || Math.hypot(w.tx - w.x, w.tz - w.z) < .1) { const a = t * 2.3; w.tx = Math.cos(a) * 1.25; w.tz = Math.sin(a) * .95; w.wait = 0; } }
          else if (on === "S" && q > .12) { w.tx = -1.1; w.tz = -.8; w.wait = 0; speed = 4.5; }
          else if (on === "N") { w.tx = .1; w.tz = .75; w.wait = 0; speed = q > .3 ? 2.6 : 0; }
          else if (on) { w.tx = w.x; w.tz = w.z; w.wait = 0; }
          else { w.wait -= dt; if (w.wait < 0) { w.tx = (Math.random() - .5) * 1.7; w.tz = (Math.random() - .5) * 1.3; w.wait = 1.6 + Math.random() * 2; } }
          const dx = w.tx - w.x, dz = w.tz - w.z, dist = Math.hypot(dx, dz), step = Math.min(dist, speed * dt * move);
          if (dist > .02 && step > 0) { w.x += dx / dist * step; w.z += dz / dist * step; w.dir = Math.atan2(dx, dz); w.hop += step * 5.5; }
          const air = dist > .05 ? Math.abs(Math.sin(w.hop)) : 0;
          o.position.set(w.x, air * .38, w.z); o.rotation.y = on === "N" && q > .55 ? 0 : (w.dir || 0); o.rotation.x = -air * .18;
          u.body.scale.y = 1 + Math.sin(t * (on === "R" ? 11 : 3)) * (on === "R" ? .06 : .015) * move;
          u.ears.forEach((e, i) => e.rotation.x = on === "S" && q > .1 ? -.02 : -air * .7 - .08 + Math.max(0, Math.sin(t * .9 + i * 2.6) - .93) * 5);
          u.head.rotation.x = on === "N" && q > .55 ? .5 + Math.sin(t * 16) * .08 : 0;
          if (on === "C") { o.position.x += Math.sin(t * 40) * .015 * move; o.scale.multiplyScalar(1 + .1 * q); }
        } else if (s.id === "flower") {
          const want = Math.max(-1.1, Math.min(1.1, Math.atan2(S.pos.x - P.x, S.pos.z - P.z) - s.holder.rotation.y));
          const face = on === "S" || on === "M" ? want : Math.sin(t * .25) * .3; u.head.rotation.y += (face - u.head.rotation.y) * Math.min(1, dt * (on ? 2.5 : 1));
          u.head.rotation.x = -.08; u.stalk.rotation.z = Math.sin(t * 1.3) * .035 * move + (on === "S" ? (S.pos.x > P.x ? -.22 : .22) * q : 0);
          if (on === "C") u.stalk.rotation.x = .18 * q; else u.stalk.rotation.x = 0;
        } else if (s.id === "fire") {
          const size = on === "C" ? 1 - .55 * q : on === "G" ? 1 + .6 * q : on === "N" && q > .5 ? 1 + .7 * Math.sin((q - .5) * 6.283) : 1;
          u.flames.forEach((f, i) => { const base = f.userData.base, a = f.geometry.attributes.position; if (move) { for (let j = 0; j < a.count; j++) { const y = base[j * 3 + 1], w = y * y * .22; a.array[j * 3] = base[j * 3] + Math.sin(t * 9 + y * 6 + i) * w * .5 + (on === "S" ? y * .45 * Math.sin(q * 9) : 0); a.array[j * 3 + 2] = base[j * 3 + 2] + Math.cos(t * 7 + y * 5 + i * 2) * w * .45; } a.needsUpdate = true; } f.scale.set(size, size * (1 + Math.sin(t * (8 + i * 3)) * .1 * move), size); });
          u.glow.scale.setScalar(3 * size); u.light.intensity = 1.4 * size + Math.sin(t * 17) * .15 * move;
          if (Math.random() < dt * (on === "E" ? 26 : 7)) fx.emit({ x: P.x + (Math.random() - .5) * .3, y: 1.3 * size, z: P.z }, on === "E" ? 0x55585e : 0xaab0b8, [(Math.random() - .5) * .3, .9, (Math.random() - .5) * .3], 2.4, .45);
          if (Math.random() < dt * 8) fx.emit({ x: P.x, y: .7, z: P.z }, 0xffa022, [(Math.random() - .5), 1.6 + Math.random(), (Math.random() - .5)], 1, .08, true);
        } else if (s.id === "robot") {
          if (on === "M") { const a = q * 6.283; o.position.set(Math.sin(a) * 1.1, 0, Math.cos(a) * .7 - .7); o.rotation.y = a + 1.57; u.wheels.forEach(w => w.rotation.x += dt * 9); }
          u.key.rotation.z = on === "M" ? t * 5 : 0; u.head.rotation.y = on ? Math.sin(t * 3) * .1 : Math.sin(t * .6) * .35 * move;
          u.arms.forEach((a, i) => a.rotation.z = on === "S" && q > .15 ? (i ? 1 : -1) * (1.7 + Math.sin(t * 14) * .25) : 0);
          if (on === "S" && Math.random() < dt * 7) fx.emit({ x: P.x, y: 2, z: P.z }, [0xffd54a, 0x46e6ff][Math.random() * 2 | 0], [(Math.random() - .5) * 1.4, .7, .2], .8, .18, true);
        } else {
          u.glints.forEach((g, i) => g.scale.setScalar(.12 + Math.max(0, Math.sin(t * 1.6 + i * 2.1)) * .28 * move));
          if (on === "G") u.cluster.scale.setScalar(1 + .12 * q); else u.cluster.scale.setScalar(1);
          if (on === "G" && Math.random() < dt * 14) { const a = Math.random() * 6.283; fx.emit({ x: P.x + Math.cos(a) * .9, y: .12, z: P.z + Math.sin(a) * .9 }, 0xffffff, [-Math.cos(a) * .7, .25, -Math.sin(a) * .7], 1, .1); }
        }
        /* effects shared by every specimen */
        if (on && move && Math.random() < dt * 16) {
          const rx = () => (Math.random() - .5);
          if (on === "R" && s.id !== "crystal" && s.id !== "robot") fx.emit({ x: P.x + rx() * .5, y: 1.2, z: P.z + .3 }, 0xbfe9ff, [rx() * .2, .8, 0], 1.6, .16);
          if (on === "C") { if (s.id === "flower") fx.emit({ x: P.x - 2, y: 1 + Math.random() * 1.4, z: P.z + rx() }, 0xffb257, [3, 0, 0], 1.2, .12, true); else for (let i = 0; i < 4; i++) fx.emit({ x: P.x + rx() * 3, y: 2.8 + Math.random(), z: P.z + rx() * 3 }, 0xffffff, [rx() * .3, -1.4, 0], 2.4, .11); }
          if (on === "E" && s.id === "rabbit") fx.emit({ x: P.x + o.position.x, y: .35, z: P.z + o.position.z - .5 }, 0xf2d21f, [rx() * .2, -.6, -.3], 1.4, .13);
          if (on === "E" && s.id === "flower") fx.emit({ x: P.x + rx(), y: 1.2 + Math.random() * .5, z: P.z + .2 }, 0x9be8ff, [rx() * .3, .65, 0], 1.6, .15, true);
          if (on === "N" && s.id === "flower" && q > .35) fx.emit({ x: P.x + rx() * .25, y: 1.5, z: P.z + .45 }, 0x39a8ff, [0, -1.5, 0], .75, .12);
          if (on === "G") fx.emit({ x: P.x + rx() * 2, y: .2, z: P.z + rx() * 2 }, 0x8dffb0, [0, .9, 0], 1.2, .13, true);
        }
        /* food, water, fuel or battery thrown from the student's hands */
        s.food.visible = on === "N";
        if (s.food.visible) {
          const a = { x: S.pos.x, y: 1.25, z: S.pos.z }, toward = Math.atan2(S.pos.x - P.x, S.pos.z - P.z), end = s.id === "flower" ? { x: P.x, y: 2.15, z: P.z + .7 } : s.id === "rabbit" ? { x: P.x + .12, y: .14, z: P.z + 1.35 } : s.id === "fire" ? { x: P.x, y: .4, z: P.z } : { x: P.x + Math.sin(toward) * 1.3, y: .14, z: P.z + Math.cos(toward) * 1.3 };
          const e = Math.min(1, q / .35);
          s.food.position.set(lerpN(a.x, end.x, e), lerpN(a.y, end.y, e) + Math.sin(e * Math.PI) * 1.3, lerpN(a.z, end.z, e));
          s.food.rotation.set(s.id === "flower" ? -.5 * e : 0, s.id === "flower" ? Math.PI : e * 6, 0);
          s.food.scale.setScalar(s.id === "rabbit" && q > .6 ? Math.max(.05, 1 - (q - .6) * 2.4) : 1);
        }
        /* offspring hiding places */
        s.hides.forEach((h, i) => {
          const found = !!S.found[s.id]?.[i];
          h.bush.rotation.z = on === "Rp" && !found ? Math.sin(t * 14 + i) * .1 * move : 0; h.bush.scale.setScalar(found ? .65 : 1);
          h.kid.visible = found; if (found) { h.kid.position.set(h.at.x + h.at.f[0] * .9, s.id === "rabbit" ? Math.abs(Math.sin(t * 3 + i * 2)) * .14 * move : 0, h.at.z + h.at.f[1] * .9); h.kid.rotation.y = Math.atan2(S.pos.x - h.at.x, S.pos.z - h.at.z); if (s.id === "fire") h.kid.userData.flames.forEach((f, j) => f.scale.y = 1 + Math.sin(t * (9 + j * 3)) * .14 * move); }
        });
      });
      fx.step(dt);
      /* camera: behind the student while walking, close and framed on the specimen at a station */
      const narrow = Math.max(1, 1.15 / st.camera.aspect);
      let pos, look;
      if (sp) { const P = sp.holder.position; let vx = START.x - P.x, vz = START.z - P.z; const n = Math.hypot(vx, vz); vx /= n; vz /= n; const far = (S.act === "Rp" ? 7.4 : 5.6) * narrow; pos = new T.Vector3(P.x + vx * far, 2.9 * (.5 + narrow * .5), P.z + vz * far); look = new T.Vector3(P.x, .95, P.z); }
      else { const w = Math.min(narrow, 1.55); pos = new T.Vector3(S.pos.x * .75, 3.6 * w, S.pos.z + 6.4 * w); look = new T.Vector3(S.pos.x * .9, 1, S.pos.z - 3);
        /* tall phone screens: turn towards the next specimen so it is not cropped off */
        if (st.camera.aspect < 1 && S.target) { const x = PLACES[S.target].x; pos.x += (x - S.pos.x) * .2; look.x += (x - S.pos.x) * .4; } }
      const fov = st.camera.aspect < 1 ? 62 : 50; if (st.camera.fov !== fov) { st.camera.fov = fov; st.camera.updateProjectionMatrix(); }
      const a = reduced() || !this.looked ? 1 : 1 - Math.exp(-dt * 3.2);
      (this.camPos = this.camPos || pos.clone()).lerp(pos, a); (this.looked = this.looked || look.clone()).lerp(look, a);
      st.camera.position.copy(this.camPos); st.camera.lookAt(this.looked);
      st.sun.position.set(S.pos.x + 7, 12, S.pos.z + 8); st.sun.target.position.set(S.pos.x, 0, S.pos.z - 2);
    },
  };
  return api;
}
