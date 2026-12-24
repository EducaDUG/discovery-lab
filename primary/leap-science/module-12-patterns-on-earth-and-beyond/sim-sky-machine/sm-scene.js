/* Sky Machine - two 3D stages: the garden (where the Sun seems to go) and space (what really moves). */
export async function loadThree() {
  if (window.THREE) return true;
  return new Promise(res => { const s = document.createElement("script"); s.src = "../../../../engine/vendor/three.min.js"; s.onload = () => res(true); s.onerror = () => res(false); document.head.append(s); });
}
export function initScene(view, { reduced, south }) {
  const THREE = window.THREE; let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true");
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const camera = new THREE.PerspectiveCamera(40, 1.4, .1, 300), ground = new THREE.Scene(), space = new THREE.Scene();
  const M = (h, o = {}) => new THREE.MeshStandardMaterial({ color: C(h), roughness: .8, ...o });
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const ball = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const o = mesh(new THREE.SphereGeometry(r, 32, 24), m, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const cyl = (a, b, h, m, x, y, z, p, n = 16) => mesh(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const cone = (r, h, m, x, y, z, p, n = 16) => mesh(new THREE.ConeGeometry(r, h, n), m, x, y, z, p);
  /* ---- garden ---- */
  ground.background = C("#8fd0ff");
  const hemi = new THREE.HemisphereLight(C("#ffffff"), C("#4a5a30"), .6); ground.add(hemi);
  const sunL = new THREE.DirectionalLight(C("#fff0c8"), 1.5); sunL.castShadow = true; sunL.shadow.mapSize.set(1024, 1024); Object.assign(sunL.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 60 }); sunL.shadow.bias = -.0008; ground.add(sunL);
  const grass = M("#63a83f"); mesh(new THREE.BoxGeometry(60, 1, 36), grass, 0, -.5, -4, ground);
  const sunG = ball(.9, new THREE.MeshBasicMaterial({ color: C("#ffd23f") }), 0, 0, -6, ground); sunG.castShadow = false;
  for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24, d = ball(.06, new THREE.MeshBasicMaterial({ color: C("#ffffff") }), -Math.cos(a) * 9, Math.sin(a) * 6.5, -6.2, ground); d.castShadow = false; d.userData.arc = i; }
  const arc = ground.children.filter(c => c.userData.arc != null);
  cyl(.12, .15, 1.9, M("#8a5c33"), 0, .95, 1.4, ground); ball(.22, M("#e0342a"), 0, 2, 1.4, ground);
  const house = new THREE.Group(); house.position.set(-6.5, 0, -3); ground.add(house); mesh(new THREE.BoxGeometry(2.8, 2, 2.2), M("#f2c9a0"), 0, 1, 0, house); cone(2.4, 1.4, M("#c4503a"), 0, 2.7, 0, house, 4).rotation.y = .785;
  const tree = new THREE.Group(); tree.position.set(5.5, 0, -1.5); ground.add(tree); cyl(.25, .35, 1.8, M("#7a5232"), 0, .9, 0, tree);
  const leafM = M("#3f9a3a"), crown = new THREE.Group(); tree.add(crown); [[0, 2.6, 0, 1.2], [.9, 2.1, .2, .75], [-.85, 2.2, .2, .7]].forEach(([x, y, z, r]) => ball(r, leafM, x, y, z, crown));
  const bare = new THREE.Group(); tree.add(bare); for (const [a, h] of [[-.8, 2], [.7, 2.2], [0, 2.6], [-.4, 2.5]]) cyl(.05, .09, 1.2, M("#7a5232"), Math.sin(a) * .5, h, 0, bare).rotation.z = -a;
  const blossom = new THREE.Group(); tree.add(blossom); for (let i = 0; i < 26; i++) ball(.11, M(i % 3 ? "#ffb4d4" : "#ffffff"), Math.cos(i * 2.4) * (.5 + i % 4 * .3), 2.1 + Math.sin(i * 1.7) * .9, .9 + Math.sin(i) * .2, blossom);
  const flakes = new THREE.Group(); ground.add(flakes); for (let i = 0; i < 80; i++) ball(.06, M("#ffffff"), Math.random() * 22 - 11, Math.random() * 7, Math.random() * 8 - 4, flakes).castShadow = false;
  /* ---- space ---- */
  space.background = C("#0b1030");
  space.add(new THREE.AmbientLight(C("#6a7ab0"), .35)); const sl = new THREE.DirectionalLight(C("#fff5dd"), 1.8); sl.position.set(-10, 0, 0); space.add(sl);
  const star = new Float32Array(900); for (let i = 0; i < 900; i += 3) { star[i] = Math.random() * 80 - 40; star[i + 1] = Math.random() * 40 - 25; star[i + 2] = -15 - Math.random() * 20; } const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(star, 3)); space.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: .12 })));
  ball(2.2, new THREE.MeshBasicMaterial({ color: C("#ffcf3a") }), -9, 0, 0, space);
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const g = cv.getContext("2d"); g.fillStyle = "#1f6fc9"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#4aa84a";
  for (const [x, y, rx, ry] of [[80, 80, 55, 38], [120, 165, 28, 45], [270, 70, 48, 30], [300, 140, 40, 52], [420, 90, 70, 40], [450, 185, 30, 18]]) { g.beginPath(); g.ellipse(x, y, rx, ry, .4, 0, 7); g.fill(); }
  g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 14); g.fillRect(0, 242, 512, 14); const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
  const earth = new THREE.Group(); space.add(earth); const spin = new THREE.Group(); earth.add(spin); ball(2, new THREE.MeshStandardMaterial({ map: tex, roughness: .7 }), 0, 0, 0, spin);
  const me = new THREE.Group(); spin.add(me); cyl(.09, .14, .5, M("#e0342a", { emissive: C("#5a100c") }), 0, 0, 2.25, me).rotation.x = 1.57; ball(.17, M("#ffd9b0", { emissive: C("#5a3a20") }), 0, 0, 2.62, me);
  const ring = mesh(new THREE.TorusGeometry(5, .025, 6, 90), new THREE.MeshBasicMaterial({ color: C("#4a5a99") }), 0, 0, 0, space); ring.rotation.x = Math.PI / 2;
  const moon = ball(.6, M("#c9c9cf", { roughness: 1 }), 0, 0, 0, space); for (const [x, y, z] of [[.2, .3, .5], [-.3, -.1, .5], [.1, -.35, .46]]) ball(.12, M("#9a9aa4"), x, y, z, moon, 1, 1, .4);
  let st = { view: "ground", hour: 9, season: "summer", spin: 0, moon: 90, moonOn: false }, W = 0, H = 0, dead = false, last = performance.now(), drag = null, onDrag = null, cam = null; const tmp = new THREE.Color();
  view.addEventListener("pointerdown", e => { if (e.target.tagName !== "CANVAS") return; drag = e.clientX; view.setPointerCapture(e.pointerId); });
  view.addEventListener("pointermove", e => { if (drag == null || !onDrag) return; onDrag((e.clientX - drag) / view.clientWidth); drag = e.clientX; });
  ["pointerup", "pointercancel"].forEach(v => view.addEventListener(v, () => drag = null));
  const SEASON = { spring: ["#57b84a", "#7ac05a", .85], summer: ["#2f8a2f", "#63a83f", 1], autumn: ["#e0801e", "#9aa03c", .82], winter: ["#3f9a3a", "#eaf3f8", .5] };
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced(), k = Math.min(1, dt * 6);
    const vw = view.clientWidth, vh = view.clientHeight; if (vw !== W || vh !== H) { W = vw; H = vh; renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); }
    let sc;
    if (st.view === "ground") {
      sc = ground; const [leaf, gr, high] = SEASON[st.season];
      const f = (st.hour - 6) / 12, a = Math.PI * f, dir = south() ? -1 : 1, x = -Math.cos(a) * 9 * dir, y = Math.sin(a) * 6.5 * high; const up = f >= 0 && f <= 1;
      sunG.position.lerp(new THREE.Vector3(x, up ? y : -3, -6), k); arc.forEach(d => { const aa = Math.PI * d.userData.arc / 24; d.position.y += (Math.sin(aa) * 6.5 * high - d.position.y) * k; });
      sunL.position.set(sunG.position.x, Math.max(.6, sunG.position.y), 5); sunL.intensity = up ? .5 + Math.max(0, Math.sin(a)) * 1.1 : .05; hemi.intensity = up ? .35 + Math.max(0, Math.sin(a)) * .35 : .2;
      const sky = !up ? "#141c44" : Math.sin(a) < .3 ? "#f6a861" : "#8fd0ff"; ground.background.lerp(tmp.copy(C(sky)), k);
      grass.color.lerp(tmp.copy(C(gr)), k); leafM.color.lerp(tmp.copy(C(leaf)), k); crown.visible = st.season !== "winter"; bare.visible = st.season === "winter"; blossom.visible = st.season === "spring"; flakes.visible = st.season === "winter";
      if (flakes.visible && !calm) flakes.children.forEach(s => { s.position.y -= dt * 1.1; if (s.position.y < 0) s.position.y = 7; });
      const c = cam || { x: 0, y: 2.6, z: Math.max(17, 24 / camera.aspect) }; camera.position.set(c.x, c.y + 1.2, c.z); camera.lookAt(c.x * .5, c.y, -3);
    } else {
      sc = space; moon.visible = ring.visible = st.moonOn;
      /* Sun is at -x. spin 0 = the red person faces away from the Sun (midnight). */
      const want = st.spin * Math.PI * 2 + Math.PI / 2; spin.rotation.y += Math.atan2(Math.sin(want - spin.rotation.y), Math.cos(want - spin.rotation.y)) * k;
      const m = st.moon * Math.PI / 180; moon.position.set(-Math.cos(m) * 5, 0, Math.sin(m) * 5); moon.rotation.y = m;
      const c = cam || { x: -1.5, y: 8, z: Math.max(16, 23 / camera.aspect) }; camera.position.set(c.x, c.y, c.z); camera.lookAt(-1.5, 0, 0);
      if (!calm) moon.rotation.x = Math.sin(t) * .03;
    }
    renderer.render(sc, camera);
  }
  requestAnimationFrame(frame);
  return { set(n) { Object.assign(st, n); }, onDrag(f) { onDrag = f; }, camera(x, y, z) { cam = x == null ? null : { x, y, z }; }, dispose() { dead = true; renderer.dispose(); } };
}
