/* Critter Island - build a critter, change its world, look after turtles, compare a dinosaur and a bird, snap camera-trap photos. */
export async function loadThree() {
  if (window.THREE) return true;
  return new Promise(res => { const s = document.createElement("script"); s.src = "../../../../engine/vendor/three.min.js"; s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s); });
}
export function initScene(view, { reduced }) {
  const THREE = window.THREE; let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene(); scene.background = C("#a8dcf5");
  const camera = new THREE.PerspectiveCamera(40, 1.4, .1, 100);
  scene.add(new THREE.HemisphereLight(C("#ffffff"), C("#6a5a3a"), .7));
  const sl = new THREE.DirectionalLight(C("#fff0d0"), 1.1); sl.position.set(6, 10, 7); sl.castShadow = true; sl.shadow.mapSize.set(1024, 1024); Object.assign(sl.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 }); sl.shadow.bias = -.001; scene.add(sl);
  const mats = {}; const M = h => mats[h] || (mats[h] = new THREE.MeshStandardMaterial({ color: C(h), roughness: .75 }));
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const ball = (r, c, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 20, 14), M(c), x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const cyl = (a, b, h, c, x, y, z, p, n = 16) => mesh(new THREE.CylinderGeometry(a, b, h, n), M(c), x, y, z, p);
  const box = (w, h, d, c, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), M(c), x, y, z, p);
  const cone = (r, h, c, x, y, z, p) => mesh(new THREE.ConeGeometry(r, h, 12), M(c), x, y, z, p);
  const G = () => { const g = new THREE.Group(); scene.add(g); return g; };
  const eye = (x, y, z, p) => { ball(.09, "#ffffff", x, y, z, p); ball(.05, "#14213d", x + .03, y, z + .06, p); };
  /* ground */
  const groundM = new THREE.MeshStandardMaterial({ color: C("#63a83f"), roughness: .9 });
  const isle = mesh(new THREE.CylinderGeometry(7, 6, .8, 48), groundM, 0, -.4, 0, scene);
  const sea = mesh(new THREE.CylinderGeometry(30, 30, .2, 48), M("#2f86c8"), 0, -.9, 0, scene);
  /* environments */
  const snow = G(), desert = G(), forest = G();
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 4.6 + (i % 3) * .5, x = Math.cos(a) * r, z = Math.sin(a) * r * .8 - 1.5;
    cone(.6, 1.4, "#e8f6ff", x, .7, z, snow); cyl(.18, .2, 1.3, "#3f8f4a", x, .65, z, desert); cyl(.09, .09, .5, "#3f8f4a", x + .3, .8, z, desert);
    cyl(.14, .18, .9, "#6d4a2c", x, .45, z, forest); ball(.7, "#2f7d3a", x, 1.3, z, forest); }
  const ENV = { snow: ["#eef6fb", "#cfe6f5", snow], desert: ["#e3bf74", "#f6d9a6", desert], forest: ["#5f9e3c", "#a8dcf5", forest] };
  /* critters */
  const herd = G(); let built = "";
  const COATS = { white: "#f4f4f4", sand: "#d9b36c", green: "#3f8f3a" };
  function critter(o) {
    const g = new THREE.Group(); const col = COATS[o.colour] || COATS.sand, thick = o.coat === "thick", r = thick ? .55 : .4;
    ball(r, col, 0, .75, 0, g, 1, .9, 1.25); ball(.33, col, 0, 1.15, .55, g);
    const ear = o.coat === "thick" ? .1 : .3; for (const s of [-1, 1]) { cone(ear * .6, ear * 1.6, col, s * .2, 1.45 + ear / 2, .5, g); eye(s * .12, 1.22, .83, g); cyl(.09, .09, .5, col, s * .25, .25, .3, g); cyl(.09, .09, .5, col, s * .25, .25, -.3, g);
      for (const z of [.3, -.3]) { if (o.feet === "wide") ball(.18, col, s * .25, .05, z + .05, g, 1.2, .35, 1.4); else if (o.feet === "webbed") box(.34, .05, .34, "#e8711a", s * .25, .03, z + .08, g); else ball(.1, "#4a3420", s * .25, .05, z, g, 1, .5, 1); } }
    ball(.07, "#14213d", 0, 1.12, .88, g);
    return g;
  }
  /* turtles and reserve */
  const reserve = G();
  const turtle = (p, x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); ball(.45, "#5a7a2f", 0, .28, 0, g, 1.15, .6, 1.3); ball(.2, "#8fb04a", 0, .3, .68, g); eye(.08, .36, .84, g); eye(-.08, .36, .84, g); for (const [a, b] of [[-.45, .35], [.45, .35], [-.45, -.35], [.45, -.35]]) ball(.17, "#8fb04a", a, .1, b, g, 1.2, .4, 1); return g; };
  const needs = { food: new THREE.Group(), water: new THREE.Group(), shelter: new THREE.Group(), space: new THREE.Group() }; Object.values(needs).forEach(g => reserve.add(g));
  for (let i = 0; i < 16; i++) cone(.09, .45, "#2f9a44", -4 + Math.cos(i * 2.4) * .9, .22, 1.5 + Math.sin(i * 2.4) * .9, needs.food);
  cyl(1.7, 1.7, .08, "#1f8fe0", 3.6, .05, 1.2, needs.water, 32);
  for (const x of [-1, 0, 1]) ball(.8, "#8a8f96", x * 1.1, .2, -3.6 - Math.abs(x) * .2, needs.shelter, 1, .8, .9);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; box(.15, .9, .15, "#c0392b", Math.cos(a) * 2.7, .45, Math.sin(a) * 2.2, needs.space); box(1.3, .12, .08, "#c0392b", Math.cos(a) * 2.7, .65, Math.sin(a) * 2.2, needs.space).rotation.y = -a + 1.571; }
  const turtles = []; for (let i = 0; i < 8; i++) turtles.push(turtle(reserve, Math.cos(i * 2.4) * (.5 + i * .2), Math.sin(i * 2.4) * (.4 + i * .17)));
  /* dinosaur and bird */
  const dig = G();
  const dino = new THREE.Group(); dino.position.set(-2.6, 0, 0); dig.add(dino);
  ball(1, "#b5652f", 0, 1.9, 0, dino, 1.3, .85, .8); ball(.55, "#b5652f", 1.45, 2.75, 0, dino, 1.3, .8, .8); for (let i = 0; i < 4; i++) cone(.05, .22, "#ffffff", 1.6 + i * .18, 2.42, .28, dino).rotation.z = Math.PI;
  eye(1.6, 2.92, .38, dino); cone(.45, 2.4, "#b5652f", -1.9, 1.8, 0, dino).rotation.z = 1.45; for (const z of [-.45, .45]) { cyl(.24, .16, 1.4, "#9a5326", .1, .75, z, dino); ball(.28, "#9a5326", .35, .1, z, dino, 1.6, .4, 1); cyl(.07, .07, .5, "#9a5326", 1.1, 1.75, z, dino).rotation.z = .8; }
  const bird = new THREE.Group(); bird.position.set(2.9, 0, .5); dig.add(bird);
  ball(.6, "#e8b13a", 0, 1, 0, bird, 1.2, .95, .9); ball(.34, "#e8b13a", .55, 1.6, 0, bird); cone(.12, .35, "#e8711a", .98, 1.57, 0, bird).rotation.z = -1.571; eye(.68, 1.7, .26, bird); cone(.25, .9, "#c98a20", -1, 1.05, 0, bird).rotation.z = 1.3;
  const wings = [-1, 1].map(s => ball(.4, "#c98a20", -.05, 1.1, s * .55, bird, 1.3, .7, .25)); for (const z of [-.22, .22]) { cyl(.05, .05, .5, "#e8711a", 0, .3, z, bird); box(.3, .05, .2, "#e8711a", .1, .03, z, bird); }
  /* camera trap */
  const trap = G(); cyl(.12, .14, 1.4, "#6d4a2c", -3.2, .7, 2.4, trap); box(.8, .55, .4, "#3a4a2a", -3.2, 1.55, 2.4, trap); cyl(.16, .16, .15, "#111111", -3.2, 1.55, 2.15, trap).rotation.x = 1.571;
  for (const x of [-1.6, 1.6]) box(.12, .06, 2.6, "#ffd23f", x, .04, .2, trap);
  for (let i = 0; i < 9; i++) { const x = -6 + i * 1.5, z = -2.6 - (i % 3) * .8; cyl(.14, .18, .9, "#6d4a2c", x, .45, z, trap); ball(.7, "#2f7d3a", x, 1.3, z, trap); }
  const walker = new THREE.Group(); trap.add(walker); const wt = turtle(walker, 0, 0); wt.rotation.y = 1.571;
  let st = { view: "build", env: "snow", parts: { coat: "thin", colour: "green", feet: "hoof" }, herd: 4, need: {}, turtles: 8, walk: 0 }, W = 0, H = 0, dead = false, last = performance.now(), cam = null, pos = 0;
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced(), k = Math.min(1, dt * 4);
    const vw = view.clientWidth, vh = view.clientHeight; if (vw !== W || vh !== H) { W = vw; H = vh; renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
    const env = ENV[st.view === "build" ? st.env : "forest"]; groundM.color.lerp(C(st.view === "needs" ? "#e8d09a" : st.view === "dig" ? "#cfa86a" : env[0]), k); scene.background.lerp(C(env[1]), k);
    snow.visible = st.view === "build" && st.env === "snow"; desert.visible = (st.view === "build" && st.env === "desert") || st.view === "dig"; forest.visible = (st.view === "build" && st.env === "forest");
    herd.visible = st.view === "build"; reserve.visible = st.view === "needs"; dig.visible = st.view === "dig"; trap.visible = st.view === "trap";
    const key = JSON.stringify([st.parts, st.herd]); if (key !== built) { built = key; herd.clear(); for (let i = 0; i < st.herd; i++) { const c = critter(st.parts); c.position.set(i ? Math.cos(i * 2.4) * (1 + i * .35) : 0, 0, i ? Math.sin(i * 2.4) * (.8 + i * .28) : 1); c.rotation.y = i ? Math.sin(i * 5) * .9 : .35; c.scale.setScalar(i ? .8 : 1.35); herd.add(c); } }
    herd.children.forEach((c, i) => c.position.y = calm ? 0 : Math.abs(Math.sin(t * 2.4 + i * 1.7)) * .14);
    Object.entries(needs).forEach(([n, g]) => g.visible = st.need[n] !== false);
    turtles.forEach((m, i) => { m.visible = i < st.turtles; m.rotation.y = i * 1.3 + (calm ? 0 : Math.sin(t * .5 + i) * .5); });
    wings.forEach((w, i) => w.rotation.x = calm ? 0 : Math.sin(t * 6) * .5 * (i ? 1 : -1)); if (!calm) { dino.rotation.y = Math.sin(t * .4) * .12; bird.position.y = Math.abs(Math.sin(t * 2)) * .2; }
    walker.position.set(-6 + st.walk * 12, 0, .4);
    const fit = Math.max(1, 1.35 / camera.aspect), H0 = { build: [4.6, 10], needs: [7.5, 11], dig: [3.6, 11], trap: [3.4, 10.5] }[st.view];
    const c = cam || [calm ? 0 : Math.sin(t * .2) * .6, H0[0] * fit, H0[1] * fit];
    camera.position.set(c[0], c[1], c[2]); camera.lookAt(0, st.view === "dig" ? 1.4 : .6, 0);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { set(n) { Object.assign(st, n); }, camera(x, y, z) { cam = x == null ? null : [x, y, z]; }, dispose() { dead = true; renderer.dispose(); } };
}
