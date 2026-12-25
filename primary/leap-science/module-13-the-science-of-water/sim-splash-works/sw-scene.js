/* Splash Works - one water bench: 100 drops of Earth's water, a freeze-and-boil beaker, pouring jars, a bucket chart. */
export async function loadThree() {
  if (window.THREE) return true;
  return new Promise(res => { const s = document.createElement("script"); s.src = "../../../../engine/vendor/three.min.js"; s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s); });
}
export const JARS = [[.62, 3.2, 6], [1.35, 1.0, 8], [.95, 1.5, 6]]; /* radius, height, cups it holds */
export function initScene(view, { reduced }) {
  const THREE = window.THREE; let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene(); scene.background = C("#bfe6f2");
  const camera = new THREE.PerspectiveCamera(40, 1.4, .1, 100);
  scene.add(new THREE.HemisphereLight(C("#ffffff"), C("#8a6a4a"), .75));
  const L1 = new THREE.DirectionalLight(C("#fff3da"), 1.1); L1.position.set(5, 9, 7); L1.castShadow = true; L1.shadow.mapSize.set(1024, 1024); Object.assign(L1.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); L1.shadow.bias = -.0008; scene.add(L1);
  const M = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .65, ...o });
  const mesh = (g, m, x, y, z, p = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const cyl = (a, b, h, m, x, y, z, p, n = 40, open = false) => mesh(new THREE.CylinderGeometry(a, b, h, n, 1, open), m, x, y, z, p);
  const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const ball = (r, m, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 20, 14), m, x, y, z, p);
  box(30, .5, 9, M("#c98d52"), 0, -.25, 0);
  for (let x = -9; x <= 9; x += 1.5) for (let y = 0; y < 6; y += 1.5) box(1.46, 1.46, .1, M((x * 2 + y * 2) % 3 ? "#e9f4f6" : "#d6ebf0"), x, y + .75, -4.5);
  const glass = new THREE.MeshStandardMaterial({ color: C("#e8fbff"), transparent: true, opacity: .22, roughness: .05, side: THREE.DoubleSide, depthWrite: false });
  const water = M("#1f8fe0", { transparent: true, opacity: .82, roughness: .1 });
  const rim = (r, y, p) => { const o = mesh(new THREE.TorusGeometry(r, .035, 8, 48), M("#8fb8c4"), 0, y, 0, p); o.rotation.x = Math.PI / 2; };
  const jar = (r, h, x, p) => { const g = new THREE.Group(); g.position.set(x, 0, 0); p.add(g); const gl = cyl(r, r, h, glass, 0, h / 2, 0, g, 40, true); gl.castShadow = false; rim(r, h, g); rim(r, .02, g);
    const w = cyl(r * .95, r * .95, 1, water, 0, 0, 0, g); w.visible = false; g.userData = { w, h: 0, want: 0, max: h }; return g; };
  const fill = (g, k) => g.userData.want = g.userData.max * .95 * k;
  const groups = {}; for (const n of ["drops", "states", "pour", "save"]) { groups[n] = new THREE.Group(); scene.add(groups[n]); }
  /* 100 drops */
  const drops = []; const dg = new THREE.SphereGeometry(.2, 16, 12); const tail = new THREE.ConeGeometry(.17, .26, 16);
  for (let i = 0; i < 100; i++) { const m = M("#9fb4bd", { roughness: .2 }), d = new THREE.Group(); d.position.set((i % 10 - 4.5) * .62, 4.9 - Math.floor(i / 10) * .5, 0); mesh(dg, m, 0, 0, 0, d); mesh(tail, m, 0, .23, 0, d); d.scale.setScalar(.85); d.userData.m = m; groups.drops.add(d); drops.push(d); }
  /* freeze / boil beaker */
  const plate = cyl(1.9, 2.1, .3, M("#5b6570", { metalness: .5 }), 0, .15, 0, groups.states), beaker = jar(1.3, 2.6, 0, groups.states); beaker.position.y = .3;
  const iceM = M("#e4f7ff", { roughness: .08, transparent: true, opacity: .9, emissive: C("#2a4a5a") });
  const ice = []; for (let i = 0; i < 9; i++) ice.push(box(.62, .6, .62, iceM, Math.cos(i * 2.4) * (i ? .65 : 0), .35 + Math.floor(i / 3) * .5, Math.sin(i * 2.4) * .65, beaker));
  const steam = []; const sm = new THREE.MeshBasicMaterial({ color: C("#ffffff"), transparent: true, opacity: .7 }); for (let i = 0; i < 40; i++) { const s = ball(.14, sm, 0, 0, 0, groups.states); s.castShadow = false; s.userData.k = i / 40; steam.push(s); }
  /* pouring jars */
  const jars = JARS.map(([r, h], i) => jar(r, h, (i - 1) * 2.9, groups.pour));
  const jug = new THREE.Group(); groups.pour.add(jug); cyl(.45, .38, .9, M("#ff7a45"), 0, 0, 0, jug); const spout = cyl(.1, .14, .5, M("#ff7a45"), -.5, .35, 0, jug); spout.rotation.z = 1.1;
  const stream = cyl(.07, .1, 1, water, 0, 0, 0, groups.pour); stream.visible = false;
  /* bucket chart */
  const BCOL = ["#1f8fe0", "#7a55d0", "#1aa37a", "#e8711a"], stacks = BCOL.map((c, i) => { const g = new THREE.Group(); g.position.set((i - 1.5) * 2.1, 0, 0); groups.save.add(g); box(1.5, .12, 1.3, M(c), 0, .06, 0, g); g.userData = { n: 0, c }; return g; });
  const bucket = (g, k) => { const b = new THREE.Group(); b.position.y = .12 + k * .5; g.add(b); cyl(.42, .34, .42, M(g.userData.c), 0, .21, 0, b); cyl(.38, .38, .05, water, 0, .43, 0, b); return b; };
  const CAM = { drops: [0, 2.7, 0, 9.6], states: [0, 2.0, 0, 9.5], pour: [0, 2.2, 0, 12], save: [0, 2.1, 0, 12] };
  let st = { view: "drops", colours: [], temp: 1, jar: -1, levels: [0, 0, 0], pouring: false, buckets: [0, 0, 0, 0] }, W = 0, H = 0, dead = false, last = performance.now(), cam = null;
  const DC = { none: "#9fb4bd", salt: "#155fa8", ice: "#f4fbff", fresh: "#38d9a0" };
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced(), k = Math.min(1, dt * 5);
    const vw = view.clientWidth, vh = view.clientHeight; if (vw !== W || vh !== H) { W = vw; H = vh; renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
    for (const n in groups) groups[n].visible = n === st.view;
    drops.forEach((d, i) => { d.userData.m.color.lerp(C(DC[st.colours[i] || "none"]), k); d.position.z = calm ? 0 : Math.sin(t * 1.5 + i * .5) * .06; });
    const frozen = st.temp === 0, gas = st.temp === 2; beaker.userData.want = frozen ? 0 : gas ? .7 : 1.45;
    ice.forEach(c => { const s = frozen ? 1 : .001; c.scale.lerp(new THREE.Vector3(s, s, s), k); c.visible = c.scale.x > .03; });
    plate.material.emissive.lerp(C(gas ? "#c03010" : frozen ? "#10406a" : "#000000"), k);
    steam.forEach((s, i) => { s.visible = gas; if (!gas) return; const p = (s.userData.k + (calm ? 0 : t * .22)) % 1; s.position.set(Math.sin(i * 7 + p * 4) * (.3 + p), 1.3 + p * 3.4, Math.cos(i * 5) * .5); s.scale.setScalar(.5 + p * 1.6); });
    jars.forEach((j, i) => { fill(j, st.levels[i] / JARS[i][2]); });
    [beaker, ...jars].forEach(g => { const u = g.userData; u.h += (u.want - u.h) * k; u.w.visible = u.h > .03; u.w.scale.y = Math.max(.01, u.h); u.w.position.y = u.h / 2 + .02; });
    const j = st.jar < 0 ? 1 : st.jar, jx = (j - 1) * 2.9, top = 4.3; jug.position.set(jx + .75, top, 0); jug.rotation.z += ((st.pouring ? .75 : 0) - jug.rotation.z) * k * 2;
    stream.visible = st.view === "pour" && st.pouring; if (stream.visible) { const len = top + .2 - jars[j].userData.h; stream.scale.y = len; stream.position.set(jx + .02, jars[j].userData.h + len / 2, 0); }
    stacks.forEach((g, i) => { while (g.userData.n < st.buckets[i]) { const b = bucket(g, g.userData.n++); b.userData.drop = calm ? 0 : 3; }
      g.children.slice(1).forEach((b, n) => { const y = .12 + n * .5; if (b.userData.drop > 0) b.userData.drop = Math.max(0, b.userData.drop - dt * 9); b.position.y = y + (b.userData.drop || 0); }); });
    const c = cam || [CAM[st.view][0], CAM[st.view][1] + 1.3, Math.max(CAM[st.view][3], CAM[st.view][3] * 1.25 / camera.aspect)];
    camera.position.set(c[0] + (calm || cam ? 0 : Math.sin(t * .3) * .35), c[1], c[2]); camera.lookAt(c[0] * .4, CAM[st.view][1], 0);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { set(n) { Object.assign(st, n); }, camera(x, y, z) { cam = x == null ? null : [x, y, z]; }, dispose() { dead = true; renderer.dispose(); } };
}
