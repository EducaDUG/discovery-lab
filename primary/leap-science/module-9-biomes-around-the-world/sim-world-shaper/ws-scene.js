/* World Shaper - a floating island diorama that morphs live between biomes. */
import { forestKind } from "./ws-model.js?v=1";
export async function loadThree() {
  if (window.THREE) return true;
  return new Promise(res => { const s = document.createElement("script"); s.src = "../../../../engine/vendor/three.min.js"; s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s); });
}
export function initScene(view, { reduced }) {
  const THREE = window.THREE; let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .9; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; view.prepend(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1.3, .1, 200);
  const M = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .85, ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0, p = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const ball = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 16, 12), m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const cyl = (a, b, h, m, x, y, z, p, n = 10) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const cone = (r, h, m, x, y, z, p, n = 10) => mesh(new THREE.ConeGeometry(r, h, n), m, x, y, z, p);
  const hemi = new THREE.HemisphereLight(C("#ffffff"), C("#7a6a50"), .6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(C("#fff0d0"), 2); sun.position.set(9, 16, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 50 }); sun.shadow.bias = -.0006; scene.add(sun);
  const world = new THREE.Group(); scene.add(world);
  const R = 9;
  /* island */
  const topM = M("#7cbb4a"); const top = cyl(R, R - .4, 1, topM, 0, -.5, 0, world, 48);
  cyl(R - .4, R - 3.5, 2.2, M("#9a6b3f"), 0, -2.1, 0, world, 24); cone(R - 3.5, 3, M("#6f4a2c"), 0, -4.7, 0, world, 12).rotation.x = Math.PI;
  const waterM = M("#2f9fd6", { transparent: true, opacity: .58, roughness: .15, metalness: .2 }); const water = cyl(R - .05, R - .05, 1, waterM, 0, 0, 0, world, 48); water.castShadow = false;
  /* seeded places */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spot = () => { const a = rnd() * 6.283, d = 1.5 + Math.sqrt(rnd()) * (R - 2.4); return [Math.cos(a) * d, Math.sin(a) * d]; };
  const bark = M("#7a5232");
  const PROP = {
    cactus: g => { const m = M("#3f9a55"); cyl(.22, .26, 1.6, m, 0, .8, 0, g); ball(.22, m, 0, 1.6, 0, g); for (const k of [-1, 1]) { cyl(.11, .11, .5, m, k * .34, .85 + k * .12, 0, g).rotation.z = Math.PI / 2; cyl(.12, .12, .6, m, k * .55, 1.15 + k * .12, 0, g); ball(.12, m, k * .55, 1.45 + k * .12, 0, g); } },
    dune: g => { ball(1.1, M("#e7c277"), 0, -.1, 0, g, 1.5, .38, 1); },
    rock: g => { ball(.45, M("#a99c8b"), 0, .2, 0, g, 1.3, .8, 1); },
    snow: g => { ball(.9, M("#f6fbff"), 0, -.05, 0, g, 1.4, .4, 1.1); },
    ice: g => { cone(.4, 1.1, M("#cfeaff", { roughness: .2 }), 0, .5, 0, g, 5); cone(.25, .7, M("#e8f7ff", { roughness: .2 }), .4, .33, .2, g, 5); },
    moss: g => { for (let i = 0; i < 5; i++) ball(.22, M(i % 2 ? "#8a9a52" : "#b06a4a"), Math.cos(i * 2) * .4, .06, Math.sin(i * 2) * .4, g, 1.3, .45, 1.2); },
    pine: g => { const m = M("#2f6b3f"); cyl(.16, .22, .8, bark, 0, .4, 0, g); for (let i = 0; i < 3; i++) cone(.9 - i * .22, 1, m, 0, 1.1 + i * .55, 0, g); },
    leafy: g => { cyl(.18, .26, 1.3, bark, 0, .65, 0, g); ball(.85, M("#55a63c"), 0, 1.85, 0, g, 1, .9, 1); ball(.55, M("#74bd48"), .6, 1.55, .2, g); },
    rain: g => { cyl(.14, .22, 2.4, bark, 0, 1.2, 0, g); ball(.95, M("#1f8a4a"), 0, 2.6, 0, g, 1.25, .5, 1.25); for (let i = 0; i < 5; i++) ball(.4, M("#32a857"), Math.cos(i * 1.3) * .75, 1.1 + i * .18, Math.sin(i * 1.3) * .75, g, 1.2, .3, .6); },
    grass: g => { const m = M("#cdb94a"); for (let i = 0; i < 9; i++) { const c = cone(.06, .7, m, Math.cos(i * 2.4) * .25, .32, Math.sin(i * 2.4) * .25, g, 5); c.rotation.z = Math.cos(i) * .3; } },
    acacia: g => { cyl(.12, .2, 1.8, bark, 0, .9, 0, g); ball(1.2, M("#7f9a3a"), 0, 1.95, 0, g, 1.2, .26, 1.2); },
    weed: g => { const m = M("#2e9a6a"); for (let i = 0; i < 4; i++) { const c = cone(.12, 1.3 + i * .2, m, i * .2 - .3, .6, (i % 2) * .25, g, 6); c.rotation.z = (i - 1.5) * .12; } },
    coral: g => { const m = M(["#ff7a6b", "#ffb347", "#c06be0"][Math.floor(rnd() * 3)]); for (let i = 0; i < 5; i++) { const c = cyl(.08, .13, .8, m, Math.cos(i * 1.4) * .25, .35, Math.sin(i * 1.4) * .25, g, 6); c.rotation.set(Math.sin(i) * .5, 0, Math.cos(i) * .5); ball(.12, m, Math.cos(i * 1.4) * .42, .72, Math.sin(i * 1.4) * .42, g); } },
  };
  const SETS = { desert: { cactus: 8, dune: 7, rock: 5 }, tundra: { snow: 9, ice: 6, moss: 8, rock: 4 }, pine: { pine: 24, snow: 4, rock: 3 }, leafy: { leafy: 20, grass: 5, rock: 3 }, rain: { rain: 26, leafy: 6 }, grassland: { grass: 34, acacia: 4, rock: 3 }, aquatic: { weed: 10, coral: 9, rock: 5 } };
  const GROUND = { desert: "#d99f45", tundra: "#a9c4d4", pine: "#44703a", leafy: "#579334", rain: "#2b7230", grassland: "#a89a2a", aquatic: "#c3a862" };
  const props = [];
  for (const [set, list] of Object.entries(SETS)) { seed = 11 + props.length * 7 + 1; for (const [kind, n] of Object.entries(list)) for (let i = 0; i < n; i++) { const g = new THREE.Group(); PROP[kind](g); const [x, z] = spot(); g.position.set(x, 0, z); g.rotation.y = rnd() * 6; const s = .75 + rnd() * .5; g.scale.setScalar(.001); g.visible = false; world.add(g); props.push({ set, g, s, v: 0 }); } }
  /* animals */
  const eye = M("#14100c", { roughness: .3 }), white = M("#ffffff");
  function beast(o) {
    const g = new THREE.Group(), m = M(o.c), m2 = M(o.c2 || o.c), body = new THREE.Group(); g.add(body);
    const y = o.leg + o.h * .55;
    ball(o.h, m, 0, y, 0, body, .9, .85, o.len);
    for (const x of [-1, 1]) for (const z of [-1, 1]) cyl(o.h * .2, o.h * .17, o.leg + .2, m2, x * o.h * .45, (o.leg + .2) / 2, z * o.h * o.len * .55, body, 8);
    const hy = y + o.neck, hz = o.h * o.len * .95;
    if (o.neck > .2) { const nk = cyl(o.h * .25, o.h * .34, o.neck + .3, m, 0, y + o.neck / 2, hz - .12, body, 8); nk.rotation.x = .35; }
    const head = new THREE.Group(); head.position.set(0, hy + .05, hz + .08); body.add(head);
    ball(o.head, m, 0, 0, 0, head); ball(o.head * .55, m2, 0, -o.head * .2, o.head * .75, head, 1, .8, 1.1); ball(o.head * .13, eye, 0, -o.head * .08, o.head * 1.32, head);
    for (const k of [-1, 1]) { ball(o.head * .2, eye, k * o.head * .45, o.head * .2, o.head * .78, head); ball(o.head * .07, white, k * o.head * .5, o.head * .27, o.head * .95, head); if (o.ear) cone(o.head * .28, o.ear, m, k * o.head * .55, o.head * .9, 0, head, 8).rotation.z = -k * .25; }
    cyl(.05, .09, o.tail, m2, 0, y, -o.h * o.len - .1, body, 6).rotation.x = -.9;
    o.extra && o.extra(body, head, m, m2, y, hy, hz);
    return g;
  }
  const BUILD = {
    camel: () => beast({ c: "#cf9b54", c2: "#b9833f", h: .55, len: 1.25, leg: .8, neck: .7, head: .28, ear: .2, tail: .6, extra: (b, hd, m, m2, y) => { ball(.34, m, 0, y + .45, -.25, b); ball(.3, m, 0, y + .42, .35, b); } }),
    lizard: () => beast({ c: "#7cae3a", c2: "#d9c04a", h: .34, len: 1.6, leg: .12, neck: 0, head: .27, ear: 0, tail: 1.3 }),
    bear: () => beast({ c: "#f4f4ee", c2: "#e4e4da", h: .65, len: 1.25, leg: .45, neck: .15, head: .38, ear: .2, tail: .15 }),
    fox: () => beast({ c: "#eef2f6", c2: "#c9d3dc", h: .38, len: 1.3, leg: .35, neck: .2, head: .28, ear: .34, tail: 1 }),
    deer: () => beast({ c: "#a8662e", c2: "#e6c79a", h: .45, len: 1.2, leg: .8, neck: .5, head: .28, ear: .25, tail: .25, extra: (b, hd) => { const a = M("#6b4a2c"); for (const k of [-1, 1]) { cyl(.035, .05, .6, a, k * .16, .48, -.05, hd, 6).rotation.z = -k * .35; cyl(.03, .035, .28, a, k * .36, .55, -.05, hd, 6).rotation.z = -k * 1.2; } } }),
    monkey: () => beast({ c: "#7a4a2a", c2: "#e8c39a", h: .38, len: .9, leg: .35, neck: .25, head: .34, ear: 0, tail: 1.4, extra: (b, hd, m, m2) => { for (const k of [-1, 1]) ball(.14, m2, k * .34, .05, 0, hd); ball(.22, m2, 0, -.02, .2, hd, 1.1, 1, .7); } }),
    zebra: () => beast({ c: "#f2f2f2", c2: "#d0d0d0", h: .48, len: 1.25, leg: .65, neck: .45, head: .29, ear: .28, tail: .7, extra: (b, hd, m, m2, y) => { const k = M("#22201e"); for (let i = -2; i <= 2; i++) { const t = mesh(new THREE.TorusGeometry(.415 * Math.sqrt(1 - (i * .2) ** 2) + .02, .045, 6, 20), k, 0, y, i * .22, b); t.scale.set(1.04, .99, 1); } } }),
    lion: () => beast({ c: "#dba24a", c2: "#f0d29a", h: .5, len: 1.25, leg: .5, neck: .2, head: .34, ear: .18, tail: 1.1, extra: (b, hd) => { const mn = M("#8a4a1c"); for (let i = 0; i < 12; i++) ball(.19, mn, Math.cos(i / 12 * 6.283) * .36, Math.sin(i / 12 * 6.283) * .36, -.08, hd); } }),
    fish: () => { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const m = M("#ff8a2a"); ball(.45, m, 0, .7, 0, b, .6, .9, 1.35); const t = cone(.35, .55, M("#ffd23f"), 0, .7, -.8, b, 4); t.rotation.x = Math.PI / 2; for (const k of [-1, 1]) { ball(.1, white, k * .23, .82, .36, b); ball(.055, eye, k * .3, .82, .4, b); } cone(.18, .35, M("#ffd23f"), 0, 1.15, -.05, b, 4); return g; },
    turtle: () => { const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const sk = M("#7fbf6a"); ball(.6, M("#3f7a3a"), 0, .5, 0, b, 1, .55, 1.15); ball(.63, M("#c9b25a"), 0, .42, 0, b, 1, .18, 1.15); ball(.24, sk, 0, .5, .85, b); for (const k of [-1, 1]) { ball(.05, eye, k * .14, .56, 1.04, b); ball(.3, sk, k * .65, .35, .3, b, 1.2, .2, .6); ball(.22, sk, k * .5, .32, -.55, b, 1, .2, .7); } return g; },
  };
  const live = new Map();
  function addAnimal(id) { if (live.has(id)) return; const g = BUILD[id](); const n = live.size, a = n * 2.2 + .6; g.userData = { x: Math.cos(a) * (2 + (n % 3) * 1.4), z: Math.sin(a) * (2 + (n % 3) * 1.4), mood: "happy", p: Math.random() * 6, born: performance.now() }; g.position.set(g.userData.x, 6, g.userData.z); g.rotation.y = Math.atan2(g.userData.x, g.userData.z); g.scale.setScalar(1.15);
    const c = document.createElement("canvas"); c.width = c.height = 96; const t = new THREE.CanvasTexture(c); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.position.y = 2.5; s.scale.set(.9, .9, 1); g.add(s); g.userData.cv = c; g.userData.tx = t; world.add(g); live.set(id, g); mood(id, "happy"); }
  function removeAnimal(id) { const g = live.get(id); if (g) { world.remove(g); live.delete(id); } }
  const FACE = { happy: "💚", hot: "🥵", cold: "🥶", dry: "🌵", wet: "☔", flood: "🛟", nowater: "💧" };
  function mood(id, m) { const g = live.get(id); if (!g) return; g.userData.mood = m; const x = g.userData.cv.getContext("2d"); x.clearRect(0, 0, 96, 96); x.fillStyle = m === "happy" ? "#e2ffd8" : "#fff0c8"; x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fill(); x.font = "52px system-ui"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(FACE[m], 48, 52); g.userData.tx.needsUpdate = true; }
  /* weather */
  const N = 500, pg = new THREE.BufferGeometry(), pa = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pa[i * 3] = (Math.random() - .5) * 17; pa[i * 3 + 1] = Math.random() * 10; pa[i * 3 + 2] = (Math.random() - .5) * 17; } pg.setAttribute("position", new THREE.BufferAttribute(pa, 3));
  const dc = document.createElement("canvas"); dc.width = dc.height = 32; const dg = dc.getContext("2d"); dg.fillStyle = "#fff"; dg.beginPath(); dg.arc(16, 16, 14, 0, 7); dg.fill();
  const pm = new THREE.PointsMaterial({ size: .14, map: new THREE.CanvasTexture(dc), alphaTest: .4 }); const rain = new THREE.Points(pg, pm); world.add(rain);
  const clouds = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); const m = M("#ffffff", { transparent: true, opacity: .93 }); for (let j = 0; j < 4; j++) ball(.55 + (j % 2) * .3, m, j * .65 - 1, (j % 2) * .2, 0, g).castShadow = false; g.position.set(Math.cos(i) * 6, 7 + (i % 3) * .5, Math.sin(i * 2.1) * 6); g.userData.m = m; world.add(g); clouds.push(g); }
  const sunBall = ball(1, M("#ffd23f", { emissive: C("#ffb300"), emissiveIntensity: .9 }), -10, 9, -6, scene);
  let st = { w: 50, r: 50, s: 0, b: "grassland" }, set = "grassland", yaw = .6, pitch = .5, dist = 23, drag = null, dead = false, last = performance.now(), W = 0, H = 0;
  function apply(w, r, s, b) { st = { w, r, s, b }; set = b === "forest" ? forestKind(w) : b; }
  view.addEventListener("pointerdown", e => { if (e.target.tagName !== "CANVAS") return; drag = [e.clientX, e.clientY]; view.setPointerCapture(e.pointerId); });
  view.addEventListener("pointermove", e => { if (!drag) return; yaw -= (e.clientX - drag[0]) * .008; pitch = Math.max(.2, Math.min(1.2, pitch + (e.clientY - drag[1]) * .006)); drag = [e.clientX, e.clientY]; });
  ["pointerup", "pointercancel"].forEach(v => view.addEventListener(v, () => drag = null));
  const tmp = new THREE.Color();
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced(), k = Math.min(1, dt * 4);
    const w = view.clientWidth, h = view.clientHeight; if (w !== W || h !== H) { W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    topM.color.lerp(tmp.copy(C(GROUND[set])), k);
    const depth = st.s > 60 ? 1.2 + (st.s - 60) / 40 * 1.2 : Math.max(.001, st.s / 60 * .18); water.scale.y += (depth - water.scale.y) * k; water.position.y = water.scale.y / 2 - .02; water.visible = st.s > 4;
    for (const p of props) { const goal = p.set === set ? 1 : 0; p.v += (goal - p.v) * k; p.g.visible = p.v > .02; p.g.scale.setScalar(Math.max(.001, p.v * p.s)); if (p.set === "aquatic" && !calm) p.g.rotation.z = Math.sin(t + p.g.position.x) * .08; }
    for (const g of live.values()) { const u = g.userData, sea = st.s > 60; const fishy = g === live.get("fish") || g === live.get("turtle"); const ground = sea ? (fishy ? water.scale.y - .25 : water.scale.y - .1) : 0; const happy = u.mood === "happy"; const hop = calm || !happy ? 0 : Math.abs(Math.sin(t * 3 + u.p)) * .18; g.position.y += (ground + hop - g.position.y) * Math.min(1, dt * 6); g.position.x = u.x + (happy && !calm ? Math.sin(t * .5 + u.p) * .5 : 0); g.children[0].rotation.z = !happy && !calm ? Math.sin(t * 22) * .05 : 0; }
    const wet = st.s > 60 ? 0 : st.r, snowing = st.w < 34; const n = Math.floor(wet < 34 ? 0 : (wet - 34) / 66 * N); pg.setDrawRange(0, calm ? 0 : n); pm.color.copy(C(snowing ? "#ffffff" : "#6fc3ff"));
    for (let i = 0; i < n; i++) { pa[i * 3 + 1] -= dt * (snowing ? 1.4 : 8); if (pa[i * 3 + 1] < 0) pa[i * 3 + 1] = 8; } pg.attributes.position.needsUpdate = true;
    clouds.forEach((c, i) => { c.visible = i < Math.round(st.r / 100 * 7); c.userData.m.color.lerp(tmp.copy(C(st.r > 66 ? "#b9c4d2" : "#ffffff")), k); if (!calm) c.position.x = ((c.position.x + dt * (.25 + i * .04) + 10) % 20) - 10; });
    sunBall.scale.setScalar(.5 + st.w / 100 * 1.1); sunBall.visible = st.r < 80; sun.intensity += (0.9 + st.w / 100 * 0.8 - sun.intensity) * k; sun.color.lerp(tmp.copy(C(st.w < 34 ? "#d5e6ff" : st.w > 66 ? "#ffd9a0" : "#fff2d8")), k);
    if (!drag && !calm) yaw += dt * .06; const d = dist * Math.max(1, 1.15 / camera.aspect);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); camera.lookAt(0, .3, 0);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { apply, addAnimal, removeAnimal, mood, has: id => live.has(id), view(y, p, d) { yaw = y; pitch = p; dist = d; }, turn(d) { yaw += d; }, dispose() { dead = true; renderer.dispose(); } };
}
