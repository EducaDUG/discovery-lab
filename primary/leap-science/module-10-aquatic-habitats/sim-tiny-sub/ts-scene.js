/* Tiny Sub - side-on underwater cross-section: a salt-water reef, a fresh-water wetland and a glass tank you build. */
export async function loadThree() {
  if (window.THREE) return true;
  return new Promise(res => { const s = document.createElement("script"); s.src = "../../../../engine/vendor/three.min.js"; s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s); });
}
export function initScene(view, { reduced, onFrame }) {
  const THREE = window.THREE; let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; view.prepend(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1.4, .1, 200);
  const M = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .7, ...o });
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const ball = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 18, 14), m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const cyl = (a, b, h, m, x, y, z, p, n = 10) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const cone = (r, h, m, x, y, z, p, n = 10) => mesh(new THREE.ConeGeometry(r, h, n), m, x, y, z, p);
  scene.add(new THREE.HemisphereLight(C("#cdeeff"), C("#4a3a20"), .85));
  const sun = new THREE.DirectionalLight(C("#fff4d8"), 1.4); sun.position.set(5, 14, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, far: 45 }); sun.shadow.bias = -.0008; scene.add(sun);
  const eye = M("#10161c", { roughness: .2 }), white = M("#ffffff");
  const eyes = (g, x, y, z, r) => { for (const k of [-1, 1]) { ball(r, white, x, y, k * z, g); ball(r * .55, eye, x + r * .55, y, k * (z + r * .5), g); } };
  const fish = (col, col2, s = 1) => { const g = new THREE.Group(), m = M(col, { roughness: .4 }), m2 = M(col2); ball(.5, m, 0, 0, 0, g, 1.35, .85, .5); cone(.38, .55, m2, -.85, 0, 0, g, 4).rotation.z = -Math.PI / 2; cone(.2, .35, m2, 0, .48, 0, g, 4); ball(.1, m2, 0, 0, 0, g, .5, 3.6, 2.6); eyes(g, .38, .1, .2, .1); g.scale.setScalar(s); return g; };
  const reeds = (col, n, h) => { const g = new THREE.Group(), m = M(col); for (let i = 0; i < n; i++) { const c = cyl(.03, .07, h * (.7 + (i % 3) * .2), m, (i - n / 2) * .22, h * .4, (i % 2) * .3 - .15, g, 6); c.rotation.z = Math.sin(i * 3) * .14; } return g; };
  const rock = () => { const g = new THREE.Group(), m = M("#8d8478", { flatShading: true }); mesh(new THREE.IcosahedronGeometry(.75, 0), m, 0, .35, 0, g).scale.set(1.25, .8, 1); mesh(new THREE.IcosahedronGeometry(.45, 0), m, .9, .2, .3, g); return g; };
  const MAKE = {
    clownfish: () => { const g = fish("#ff7a1f", "#ff9c4a"); const w = M("#ffffff"); for (const x of [.14, -.28]) ball(.5, w, x, 0, 0, g, .14, .87, .53); return g; },
    turtle: () => { const g = new THREE.Group(), sk = M("#86c46c"); ball(.75, M("#3f7a3a"), 0, 0, 0, g, 1.15, .55, .9); ball(.78, M("#cbb25a"), 0, -.1, 0, g, 1.15, .2, .9); ball(.3, sk, 1.05, .08, 0, g); eyes(g, 1.18, .16, .18, .07); for (const k of [-1, 1]) { ball(.38, sk, .45, -.18, k * .75, g, 1.1, .2, .9); ball(.26, sk, -.7, -.18, k * .55, g, 1, .2, .7); } return g; },
    octopus: () => { const g = new THREE.Group(), m = M("#e0607a"); ball(.55, m, 0, .75, 0, g, 1, 1.15, 1); eyes(g, .35, .7, .3, .12); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; for (let j = 0; j < 4; j++) ball(.14 - j * .022, m, Math.cos(a) * (.35 + j * .22), .28 - j * .06 + (j === 3 ? .1 : 0), Math.sin(a) * (.35 + j * .22), g); } return g; },
    coral: () => { const g = new THREE.Group(); ["#ff8f6b", "#c56be0", "#ffb347"].forEach((c, k) => { const m = M(c); for (let i = 0; i < 4; i++) { const b = cyl(.07, .12, .9, m, (k - 1) * .5 + (i - 1.5) * .12, .5, (i % 2) * .25, g, 6); b.rotation.z = (i - 1.5) * .35; ball(.11, m, (k - 1) * .5 + (i - 1.5) * .27, .93, (i % 2) * .25, g); } }); return g; },
    seaweed: () => reeds("#2f9a62", 7, 2.4),
    crab: () => { const g = new THREE.Group(), m = M("#e2452f"); ball(.45, m, 0, .35, 0, g, 1.3, .7, 1); for (const k of [-1, 1]) { ball(.2, m, k * .72, .55, .25, g, 1, .8, 1); cyl(.05, .05, .3, m, k * .2, .72, .25, g); ball(.08, eye, k * .2, .9, .25, g); for (let i = 0; i < 3; i++) cyl(.05, .04, .55, m, k * (.55 + i * .08), .18, -.25 + i * .25, g, 6).rotation.z = k * .9; } return g; },
    frog: () => { const g = new THREE.Group(), m = M("#5fb83a"); ball(.45, m, 0, .4, 0, g, 1, .8, 1); for (const k of [-1, 1]) { ball(.17, m, .22, .75, k * .22, g); ball(.09, eye, .34, .78, k * .24, g); ball(.22, m, -.25, .18, k * .42, g, 1.4, .7, .7); } return g; },
    duck: () => { const g = new THREE.Group(), m = M("#f2e9d0"), o = M("#f39a1d"); ball(.55, m, 0, 0, 0, g, 1.35, .8, .9); ball(.32, M("#2f7a4a"), .62, .55, 0, g); cone(.13, .38, o, 1.02, .5, 0, g).rotation.z = -Math.PI / 2; eyes(g, .72, .65, .24, .06); cone(.25, .5, m, -.8, .2, 0, g).rotation.z = 1.1; for (const k of [-1, 1]) cyl(.05, .05, .35, o, 0, -.55, k * .2, g); return g; },
    dragonfly: () => { const g = new THREE.Group(), m = M("#2aa7d8", { roughness: .3 }), w = M("#ffffff", { transparent: true, opacity: .6 }); for (let i = 0; i < 6; i++) ball(.12 - i * .01, m, -i * .18, 0, 0, g); ball(.18, m, .2, 0, 0, g); eyes(g, .28, .05, .1, .07); for (const k of [-1, 1]) for (const x of [0, -.3]) ball(.5, w, x, .1, k * .5, g, .3, .04, 1); return g; },
    minnow: () => fish("#9fb7c6", "#7a93a6", .8),
    lily: () => { const g = new THREE.Group(), m = M("#3f9a3f"); for (const [x, z, r] of [[0, 0, .8], [1.1, .3, .55], [-1, -.2, .5]]) cyl(r, r, .08, m, x, 0, z, g, 20); for (let i = 0; i < 8; i++) { const p = ball(.2, M("#ff9ec4"), Math.cos(i * .785) * .22, .2, Math.sin(i * .785) * .22, g, 1, .5, .55); p.rotation.y = -i * .785; } ball(.13, M("#ffd23f"), 0, .28, 0, g); return g; },
    cattail: () => { const g = reeds("#6f9a3a", 6, 3), m = M("#7a4a22"); for (let i = 0; i < 3; i++) cyl(.11, .11, .55, m, i * .4 - .4, 2.4 + i * .15, 0, g); return g; },
    rock, sand: () => { const g = new THREE.Group(); ball(1.1, M("#e8cd8a"), 0, 0, 0, g, 1.4, .34, 1); for (let i = 0; i < 5; i++) ball(.09, M("#fff2da"), i * .35 - .7, .34, (i % 2) * .5, g); return g; },
    mud: () => { const g = new THREE.Group(), m = M("#6b4a2e", { roughness: .95 }); ball(1.1, m, 0, 0, 0, g, 1.4, .34, 1); ball(.5, m, .9, .15, .3, g, 1, .5, 1); return g; },
    shell: () => { const g = new THREE.Group(), m = M("#ffd9c2"); for (let i = -3; i <= 3; i++) { const r = ball(.55, m, i * .1, .2 + .02 * (3 - Math.abs(i)), 0, g, .14, .35, 1); r.rotation.y = i * .25; } return g; },
    bubbles: () => { const g = new THREE.Group(), m = M("#dff7ff", { transparent: true, opacity: .55, roughness: .05 }); for (let i = 0; i < 9; i++) ball(.1 + (i % 3) * .06, m, Math.sin(i * 2) * .25, i * .28, 0, g); return g; },
    log: () => { const g = new THREE.Group(); cyl(.3, .36, 2.2, M("#8a5c33"), 0, .3, 0, g, 12).rotation.z = 1.5; cyl(.28, .28, .06, M("#d9ae74"), 1.1, .39, 0, g, 12).rotation.z = 1.5; return g; },
  };
  /* sky, water, floor */
  const WATER = 3.6, FLOOR = -5;
  const skyM = new THREE.MeshBasicMaterial({ color: C("#a9dcff"), toneMapped: false }); mesh(new THREE.PlaneGeometry(90, 30), skyM, 0, WATER + 15, -9, scene);
  const deepC = document.createElement("canvas"); deepC.width = 4; deepC.height = 256; const dx = deepC.getContext("2d"), deepT = new THREE.CanvasTexture(deepC); deepT.encoding = THREE.sRGBEncoding;
  const back = mesh(new THREE.PlaneGeometry(90, 20), new THREE.MeshBasicMaterial({ map: deepT }), 0, WATER - 10, -8.9, scene); back.castShadow = back.receiveShadow = false;
  const floorM = M("#d9bd7e", { roughness: 1 }); const floor = mesh(new THREE.BoxGeometry(60, 4, 14), floorM, 0, FLOOR - 2, -2, scene);
  const surfG = new THREE.PlaneGeometry(60, 14, 90, 14); surfG.rotateX(-Math.PI / 2);
  const surf = mesh(surfG, new THREE.MeshBasicMaterial({ color: C("#d6f4ff"), transparent: true, opacity: .4, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), 0, WATER, -2, scene); surf.castShadow = surf.receiveShadow = false;
  const rays = []; for (let i = 0; i < 7; i++) { const r = mesh(new THREE.PlaneGeometry(.9 + (i % 3) * .5, 11), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .07, depthWrite: false, blending: THREE.AdditiveBlending }), i * 3.6 - 11, -1.5, -5, scene); r.rotation.z = .25; r.castShadow = r.receiveShadow = false; rays.push(r); }
  const bub = []; const bm = M("#e8fbff", { transparent: true, opacity: .45 }); for (let i = 0; i < 40; i++) { const b = ball(.04 + Math.random() * .08, bm, Math.random() * 26 - 13, FLOOR + Math.random() * 8, Math.random() * 6 - 5, scene); b.castShadow = false; bub.push(b); }
  /* the sub */
  const sub = new THREE.Group(), subIn = new THREE.Group(); sub.add(subIn); scene.add(sub);
  const yel = M("#ffc81f", { roughness: .35, metalness: .2 }); ball(.62, yel, 0, 0, 0, subIn, 1.4, .95, .9); ball(.34, M("#8fe0ff", { roughness: .05, metalness: .4 }), .48, .1, .42, subIn); mesh(new THREE.TorusGeometry(.34, .06, 8, 24), M("#c4571a"), .48, .1, .45, subIn);
  cyl(.2, .26, .4, yel, -.15, .68, 0, subIn); cyl(.04, .04, .35, M("#777f88"), -.15, 1.02, 0, subIn); cyl(.04, .04, .22, M("#777f88"), -.05, 1.18, 0, subIn).rotation.z = 1.57;
  const prop = new THREE.Group(); prop.position.set(-1.05, 0, 0); subIn.add(prop); for (let i = 0; i < 3; i++) { const b = ball(.22, M("#c4571a"), 0, 0, 0, prop, .15, 1, .35); b.rotation.x = i * 2.09; b.position.set(0, Math.cos(i * 2.09) * .2, Math.sin(i * 2.09) * .2); }
  const lamp = new THREE.PointLight(C("#fff3b0"), .7, 6); lamp.position.set(1.2, 0, .8); subIn.add(lamp);
  const scan = mesh(new THREE.TorusGeometry(1, .05, 8, 40), new THREE.MeshBasicMaterial({ color: 0x7dffb0, transparent: true }), 0, 0, 0, scene); scan.visible = false;
  /* worlds */
  const things = new Map(); const group = new THREE.Group(); scene.add(group);
  const LOOK = { salt: ["#bfe4ff", "#2aa3d6", "#062a55", "#d9bd7e"], fresh: ["#cfeecb", "#5aa58a", "#173d2c", "#7a5a38"] };
  function water(kind) {
    const [sky, top, deep, fl] = LOOK[kind]; skyM.color.copy(C(sky)); floorM.color.copy(C(fl));
    const gr = dx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(.7, deep); dx.fillStyle = gr; dx.fillRect(0, 0, 4, 256); deepT.needsUpdate = true;
  }
  /* list: [key, id, x, y, z, scale] ; y null = sits on the floor */
  function load(kind, list) { water(kind); while (group.children.length) group.remove(group.children[0]); things.clear(); list.forEach(add); }
  function add([key, id, x, y, z = 0, s = 1]) {
    const g = new THREE.Group(), m = MAKE[id](); g.add(m); const floorish = y == null; g.position.set(x, floorish ? FLOOR + .05 : y, z); m.scale.multiplyScalar(s); group.add(g);
    const c = document.createElement("canvas"); c.width = c.height = 64; const t = new THREE.CanvasTexture(c), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); sp.scale.set(.7, .7, 1); sp.position.y = floorish ? 2.2 : 1.1; sp.visible = false; g.add(sp);
    things.set(key, { g, m, sp, c, t, x, y: g.position.y, floorish, id });
  }
  function remove(key) { const o = things.get(key); if (o) { group.remove(o.g); things.delete(key); } }
  function mark(key, emoji) { const o = things.get(key); if (!o) return; const x = o.c.getContext("2d"); x.clearRect(0, 0, 64, 64); x.fillStyle = "#fff"; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.font = "36px system-ui"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(emoji, 32, 35); o.t.needsUpdate = true; o.sp.visible = true; }
  let W = 0, H = 0, dead = false, last = performance.now(), target = null, ping = 0, cam = null; const pos = { x: 0, y: 1, vx: 0 }, ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), v3 = new THREE.Vector3();
  function goTo(x, y) { target = { x, y }; }
  view.addEventListener("pointerdown", e => { if (e.target.tagName !== "CANVAS") return; const r = e.target.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera); if (ray.ray.intersectPlane(plane, v3)) goTo(v3.x, v3.y); });
  function near() { let best = null, d = 2.3; for (const [k, o] of things) { const cy = o.floorish ? o.y + .8 : o.y; const dd = Math.hypot(o.g.position.x - pos.x, cy - pos.y); if (dd < d) { d = dd; best = k; } } return best; }
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced();
    const w = view.clientWidth, h = view.clientHeight; if (w !== W || h !== H) { W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const k = onFrame() || { x: 0, y: 0 }; if (k.x || k.y) target = null;
    let mx = k.x, my = k.y; if (target) { const ex = target.x - pos.x, ey = target.y - pos.y, d = Math.hypot(ex, ey); if (d < .15) target = null; else { mx = ex / d; my = ey / d; } }
    pos.x = Math.max(-11, Math.min(11, pos.x + mx * dt * 5.5)); pos.y = Math.max(FLOOR + 1, Math.min(WATER - .3, pos.y + my * dt * 4.5)); if (mx) pos.vx = Math.sign(mx);
    sub.position.set(pos.x, pos.y + (calm ? 0 : Math.sin(t * 2) * .05), .6); subIn.rotation.y += ((pos.vx < 0 ? Math.PI : 0) - subIn.rotation.y) * Math.min(1, dt * 7); subIn.rotation.z = my * .15; lamp.position.z = pos.vx < 0 ? -.8 : .8; prop.rotation.x += dt * (mx || my ? 22 : 4);
    if (ping > 0) { ping -= dt; scan.visible = true; scan.position.copy(sub.position); scan.scale.setScalar(.6 + (1 - ping) * 2.4); scan.material.opacity = Math.max(0, ping); } else scan.visible = false;
    let i = 0; for (const o of things.values()) { i++; if (calm) continue; if (!o.floorish && o.id !== "lily") { o.g.position.x = o.x + Math.sin(t * .7 + i) * .45; o.g.position.y = o.y + Math.sin(t * 1.3 + i * 2) * .18; o.m.rotation.y = Math.cos(t * .7 + i) > 0 ? 0 : Math.PI; } else if (["seaweed", "cattail"].includes(o.id)) o.m.rotation.z = Math.sin(t * 1.1 + i) * .08; else if (o.id === "bubbles") o.m.position.y = (t * .6 % 1) * .5; }
    if (!calm) { const p = surfG.attributes.position; for (let j = 0; j < p.count; j++) p.setY(j, Math.sin(p.getX(j) * 1.3 + t * 2) * .09 + Math.cos(p.getZ(j) + t) * .06); p.needsUpdate = true; bub.forEach((b, j) => { b.position.y += dt * (.4 + j % 5 * .12); if (b.position.y > WATER - .2) b.position.y = FLOOR; }); rays.forEach((r, j) => r.material.opacity = .05 + .035 * Math.sin(t * .8 + j)); }
    const narrow = camera.aspect < 1.2, c = cam || { x: narrow ? Math.max(-6, Math.min(6, pos.x)) : 0, y: -.4, z: narrow ? 19 : Math.max(15, 24 / camera.aspect) };
    camera.position.x += (c.x - camera.position.x) * Math.min(1, dt * 3); camera.position.y += (c.y + 1 - camera.position.y) * Math.min(1, dt * 3); camera.position.z = cam ? c.z : c.z; camera.lookAt(camera.position.x, c.y, 0);
    renderer.render(scene, camera);
  }
  water("salt"); camera.position.set(0, .6, 18); requestAnimationFrame(frame);
  return { load, add, remove, mark, near, goTo, pos, things, ping() { ping = 1; }, camera(x, y, z) { cam = x == null ? null : { x, y, z }; if (cam) camera.position.set(x, y + 1, z); }, dispose() { dead = true; renderer.dispose(); } };
}
