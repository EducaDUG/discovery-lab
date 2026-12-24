/* Weather Yard - a backyard station: sky, weather, instruments, a child you dress, and a 3D data chart. */
export async function loadThree() {
  if (window.THREE) return true;
  return new Promise(res => { const s = document.createElement("script"); s.src = "../../../../engine/vendor/three.min.js"; s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s); });
}
export const KIND_COL = { sunny: "#ffc928", cloudy: "#9aa9b8", rainy: "#3f9be0", windy: "#4fc28a", snowy: "#e8f4ff" };
export function initScene(view, { reduced }) {
  const THREE = window.THREE; let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; view.prepend(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1.4, .1, 200); scene.background = C("#9fd6ff");
  const M = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .8, ...o });
  const mesh = (g, m, x, y, z, p = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const ball = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 18, 14), m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const cyl = (a, b, h, m, x, y, z, p, n = 14) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const cone = (r, h, m, x, y, z, p, n = 14) => mesh(new THREE.ConeGeometry(r, h, n), m, x, y, z, p);
  const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const hemi = new THREE.HemisphereLight(C("#ffffff"), C("#5d6b3a"), .8); scene.add(hemi);
  const sun = new THREE.DirectionalLight(C("#fff2cc"), 1.3); sun.position.set(7, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 45 }); sun.shadow.bias = -.0008; scene.add(sun);
  const grass = M("#63a83f"); box(60, 1, 34, grass, 0, -.5, -4);
  /* house and tree */
  box(3.4, 2.4, 2.6, M("#f2c9a0"), -9, 1.2, -4); cone(2.8, 1.6, M("#c4503a"), -9, 3.2, -4, scene, 4).rotation.y = .785; box(.7, 1.3, .1, M("#7a4a2a"), -9, .65, -2.68);
  const leaves = new THREE.Group(); leaves.position.set(8.6, 0, -4); scene.add(leaves); cyl(.25, .35, 1.8, M("#7a5232"), 0, .9, 0, leaves); ball(1.3, M("#3f8f3a"), 0, 2.6, 0, leaves); ball(.8, M("#57a845"), .9, 2.1, .3, leaves);
  /* thermometer, rain gauge, windsock */
  const th = new THREE.Group(); th.position.set(-6, 0, .8); scene.add(th); box(.9, 3.6, .15, M("#fffaf0"), 0, 2, -.1, th); const red = M("#e0342a"); ball(.28, red, 0, .55, .08, th); const merc = cyl(.11, .11, 1, red, 0, 1, .08, th); for (let i = 0; i <= 8; i++) box(i % 2 ? .18 : .3, .04, .02, M("#333333"), .25, .9 + i * .32, .02, th);
  const rg = new THREE.Group(); rg.position.set(-4.6, 0, 1.8); scene.add(rg); cyl(.45, .45, 1.6, M("#dff4ff", { transparent: true, opacity: .4 }), 0, .8, 0, rg).castShadow = false; const water = cyl(.4, .4, 1, M("#2f8fe0"), 0, .1, 0, rg);
  const ws = new THREE.Group(); ws.position.set(5.8, 0, .2); scene.add(ws); cyl(.07, .07, 3.4, M("#8a8f96"), 0, 1.7, 0, ws); const sock = new THREE.Group(); sock.position.y = 3.3; ws.add(sock); const so = cyl(.14, .36, 1.5, M("#ff7a1f"), .75, 0, 0, sock); so.rotation.z = 1.571; const stripe = cyl(.24, .28, .3, M("#ffffff"), .75, 0, 0, sock); stripe.rotation.z = 1.571;
  /* child */
  const kid = new THREE.Group(); kid.position.set(2.6, 0, 2.4); scene.add(kid);
  const skin = M("#c98e64"), eye = M("#1c140e"); ball(.45, skin, 0, 2.05, 0, kid); ball(.47, M("#3a2416"), 0, 2.2, -.08, kid, 1, .85, 1); for (const k of [-1, 1]) { ball(.06, eye, k * .15, 2.08, .42, kid); cyl(.09, .09, .8, skin, k * .46, 1.25, 0, kid).rotation.z = k * .35; }
  const torso = cyl(.3, .42, .9, M("#ffffff"), 0, 1.2, 0, kid), legs = []; for (const k of [-1, 1]) legs.push(cyl(.14, .13, .75, skin, k * .18, .4, 0, kid));
  const wear = {}; const item = name => { const g = new THREE.Group(); kid.add(g); g.visible = false; wear[name] = g; return g; };
  let g = item("coat"); cyl(.36, .52, 1, M("#b8342e"), 0, 1.2, 0, g); for (const k of [-1, 1]) cyl(.13, .13, .85, M("#b8342e"), k * .48, 1.28, 0, g).rotation.z = k * .35;
  g = item("tshirt"); cyl(.33, .44, .85, M("#2fb4c8"), 0, 1.22, 0, g);
  g = item("shorts"); cyl(.42, .4, .4, M("#3b5bb5"), 0, .72, 0, g);
  g = item("trousers"); for (const k of [-1, 1]) cyl(.17, .16, .8, M("#33465e"), k * .18, .42, 0, g);
  g = item("boots"); for (const k of [-1, 1]) { cyl(.19, .19, .36, M("#f5c518"), k * .18, .2, 0, g); ball(.2, M("#f5c518"), k * .18, .08, .1, g, 1, .5, 1.4); }
  g = item("sunhat"); cyl(.75, .75, .07, M("#f3d37a"), 0, 2.42, 0, g); cyl(.34, .4, .3, M("#f3d37a"), 0, 2.58, 0, g);
  g = item("woolhat"); ball(.48, M("#7b4fc2"), 0, 2.33, 0, g, 1, .7, 1); ball(.15, M("#ffffff"), 0, 2.72, 0, g);
  g = item("umbrella"); cyl(.035, .035, 1.8, M("#555555"), .75, 2.2, .1, g); cone(1, .5, M("#e2457a"), .4, 3.2, .1, g, 10);
  g = item("gloves"); for (const k of [-1, 1]) ball(.17, M("#2f9a62"), k * .62, .88, 0, g);
  g = item("glasses"); for (const k of [-1, 1]) mesh(new THREE.TorusGeometry(.11, .03, 8, 16), eye, k * .15, 2.09, .46, g);
  /* chart */
  const chart = new THREE.Group(); chart.position.set(.4, 1.1, -3); scene.add(chart); let blocks = [];
  box(9, .12, 1.2, M("#8a5c33"), 0, .06, 0, chart); for (const k of [-4, 4]) box(.25, 1.1, .25, M("#8a5c33"), k, -.55, 0, chart);
  function setChart(list) { blocks.forEach(b => chart.remove(b)); blocks = []; const kinds = Object.keys(KIND_COL), n = {}; list.forEach(k => { n[k] = (n[k] || 0) + 1; const b = box(1.1, .5, .9, M(KIND_COL[k]), -3.6 + kinds.indexOf(k) * 1.8, .12 + .27 + (n[k] - 1) * .54, 0, chart); b.userData = { y: b.position.y }; b.position.y += 3; blocks.push(b); }); chart.visible = list.length > 0; }
  /* weather */
  const clouds = []; for (let i = 0; i < 7; i++) { const c = new THREE.Group(), m = M("#ffffff"); for (let j = 0; j < 4; j++) ball(.6 + (j % 2) * .3, m, j * .7 - 1, (j % 2) * .22, 0, c).castShadow = false; c.position.set(-10 + i * 3.4, 6 + (i % 3) * .5, -6 - (i % 2)); c.userData.m = m; scene.add(c); clouds.push(c); }
  const sunBall = ball(1, new THREE.MeshBasicMaterial({ color: C("#ffd23f") }), -5.5, 6.6, -8);
  const N = 420, pg = new THREE.BufferGeometry(), pa = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pa[i * 3] = Math.random() * 24 - 12; pa[i * 3 + 1] = Math.random() * 8; pa[i * 3 + 2] = Math.random() * 12 - 7; } pg.setAttribute("position", new THREE.BufferAttribute(pa, 3));
  const pm = new THREE.PointsMaterial({ size: .1, transparent: true }); scene.add(new THREE.Points(pg, pm)); pg.setDrawRange(0, 0);
  let w = { kind: "sunny", t: 20, rain: 0, wind: 0 }, W = 0, H = 0, dead = false, last = performance.now(), cam = null, hop = 0; const tmp = new THREE.Color();
  const SKY = { sunny: "#8fd0ff", cloudy: "#aebccb", rainy: "#7e92a8", windy: "#a9dcf0", snowy: "#c3d2e2" };
  function set(n) { w = n; }
  function dress(list) { for (const k in wear) wear[k].visible = list.includes(k); hop = .5; }
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced(), k = Math.min(1, dt * 3);
    const vw = view.clientWidth, vh = view.clientHeight; if (vw !== W || vh !== H) { W = vw; H = vh; renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
    scene.background.lerp(tmp.copy(C(SKY[w.kind])), k); grass.color.lerp(tmp.copy(C(w.kind === "snowy" ? "#eaf3f8" : "#63a83f")), k);
    sun.intensity += ((w.kind === "sunny" ? 1.5 : w.kind === "windy" ? 1.1 : .6) - sun.intensity) * k; sunBall.visible = w.kind === "sunny" || w.kind === "windy";
    const nc = { sunny: 1, cloudy: 7, rainy: 7, windy: 3, snowy: 6 }[w.kind]; clouds.forEach((c, i) => { c.visible = i < nc; c.userData.m.color.lerp(tmp.copy(C(w.kind === "rainy" ? "#8d9bab" : "#ffffff")), k); if (!calm) c.position.x = (c.position.x + dt * (.2 + w.wind * 1.4) + 13) % 26 - 13; });
    const hM = .2 + (Math.max(-5, Math.min(35, w.t)) + 5) / 40 * 2.6; merc.scale.y += (hM - merc.scale.y) * k; merc.position.y = .6 + merc.scale.y / 2;
    water.scale.y += (Math.max(.02, w.rain * 1.4) - water.scale.y) * k; water.position.y = water.scale.y / 2 + .02; water.visible = w.rain > 0;
    sock.rotation.z = -1.25 * (1 - w.wind) + (calm ? 0 : Math.sin(t * 7) * .08 * w.wind); leaves.rotation.z = calm ? 0 : Math.sin(t * 3) * .07 * w.wind;
    const wet = w.kind === "rainy" || w.kind === "snowy", n = wet && !calm ? N : 0; pg.setDrawRange(0, n); pm.color.copy(C(w.kind === "snowy" ? "#ffffff" : "#2f6fd0")); pm.size = w.kind === "snowy" ? .16 : .09;
    for (let i = 0; i < n; i++) { pa[i * 3 + 1] -= dt * (w.kind === "snowy" ? 1.3 : 9); pa[i * 3] += dt * w.wind * 2; if (pa[i * 3 + 1] < 0) pa[i * 3 + 1] = 8; if (pa[i * 3] > 12) pa[i * 3] = -12; } pg.attributes.position.needsUpdate = true;
    for (const b of blocks) b.position.y += (b.userData.y - b.position.y) * Math.min(1, dt * 7);
    hop = Math.max(0, hop - dt); kid.position.y = calm ? 0 : Math.sin(hop * 6.28) * .25;
    const c = cam || { x: 0, y: 1.8, z: Math.max(15, 23 / camera.aspect) };
    camera.position.x += (c.x - camera.position.x) * Math.min(1, dt * 3); camera.position.y = c.y + 1.8; camera.position.z = c.z; camera.lookAt(camera.position.x, c.y, -1);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { set, dress, setChart, camera(x, y, z) { cam = x == null ? null : { x, y, z }; if (cam) camera.position.x = x; }, dispose() { dead = true; renderer.dispose(); } };
}
