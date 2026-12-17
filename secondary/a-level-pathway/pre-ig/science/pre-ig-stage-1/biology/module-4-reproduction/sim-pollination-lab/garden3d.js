/* 3D pollination garden: two plants, three flowers, one bee. Scene only shows state. */
export function makeGarden(canvas, onPick) {
  const T = window.THREE; if (!T) return null;
  let r; try { r = new T.WebGLRenderer({ canvas, antialias: true }); } catch (e) { return null; }
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const C = h => new T.Color(h).convertSRGBToLinear();
  const M = (h, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: C(h), roughness: .65 }, o));
  const scene = new T.Scene(); scene.background = C("#9fd3f2"); scene.fog = new T.Fog(C("#9fd3f2"), 18, 40);
  const cam = new T.PerspectiveCamera(42, 1.6, .1, 80);
  scene.add(new T.HemisphereLight(C("#e8f7ff"), C("#3d5a2a"), .9));
  const sun = new T.DirectionalLight(C("#fff1cf"), 1.3); sun.position.set(5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); scene.add(sun);
  const add = (p, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const ground = add(scene, new T.CircleGeometry(30, 40), M("#4f8a3a", { roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const sph = new T.SphereGeometry(1, 24, 18), blade = new T.ConeGeometry(.05, .5, 5), bm = M("#66a844");
  for (let i = 0; i < 350; i++) { const a = i * 2.4, d = 1 + Math.sqrt(i) * .55; const b = add(scene, blade, bm, Math.cos(a) * d, .2, Math.sin(a) * d); b.rotation.z = Math.sin(i) * .3; b.castShadow = false; }
  const tube = (p, pts, rad, mat) => add(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v => new T.Vector3(...v))), 24, rad, 8), mat);
  const picks = [], flowers = {}, heads = [];
  function flower(id, x, y, z) {
    const g = new T.Group(); g.position.set(x, y, z); scene.add(g); heads.push(g);
    const pm = M("#ff5d8f", { roughness: .5 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, p = add(g, sph, pm, Math.cos(a) * .55, .02, Math.sin(a) * .55); p.scale.set(.52, .07, .3); p.rotation.y = -a; p.rotation.z = .25; }
    add(g, sph, M("#6fae3c")).scale.set(.24, .2, .24);
    tube(g, [[0, 0, 0], [0, .4, 0], [0, .75, 0]], .045, M("#b7dc6a"));
    add(g, sph, M("#8fd14f", { emissive: C("#22440a") }), 0, .8, 0).scale.set(.13, .1, .13);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .5, ax = Math.cos(a) * .33, az = Math.sin(a) * .33; tube(g, [[0, .05, 0], [ax * .7, .35, az * .7], [ax, .6, az]], .022, M("#f6efc0")); add(g, sph, M("#ffc21f", { emissive: C("#3a2500") }), ax, .63, az).scale.set(.1, .075, .07); }
    const hit = (part, sx, sy, sz, yy) => { const h = new T.Mesh(sph, new T.MeshBasicMaterial({ visible: false })); h.scale.set(sx, sy, sz); h.position.y = yy; h.userData = { id, part }; g.add(h); picks.push(h); };
    hit("anther", .75, .2, .75, .48); hit("stigma", .2, .2, .2, .95);
    const ring = add(g, new T.TorusGeometry(.95, .035, 8, 50), new T.MeshBasicMaterial({ color: C("#ffe27a") }), 0, -.05, 0); ring.rotation.x = Math.PI / 2; ring.visible = false;
    flowers[id] = { ring, top: new T.Vector3(x, y + 1.15, z) };
  }
  const stem = M("#3f7d32");
  tube(scene, [[-1.9, 0, 0], [-1.9, 1, 0], [-2.8, 1.9, .2]], .09, stem); tube(scene, [[-1.9, 1, 0], [-1.2, 1.6, -.1], [-.7, 2.3, -.1]], .08, stem);
  tube(scene, [[2.5, 0, 0], [2.35, 1.1, .1], [2.5, 2, 0]], .09, stem);
  flower("A1", -2.8, 1.9, .2); flower("A2", -.7, 2.3, -.1); flower("B1", 2.5, 2, 0);
  [-1.9, 2.5].forEach(x => add(scene, sph, M("#6b4a2b"), x, .02, 0).scale.set(.9, .16, .9));
  const label = (text, x) => { const c = document.createElement("canvas"); c.width = 256; c.height = 72; const k = c.getContext("2d"); k.fillStyle = "rgba(6,20,36,.85)"; k.fillRect(0, 0, 256, 72); k.fillStyle = "#fff"; k.font = "bold 36px system-ui"; k.textAlign = "center"; k.fillText(text, 128, 48); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const s = new T.Sprite(new T.SpriteMaterial({ map: t })); s.position.set(x, .45, 1.5); s.scale.set(1.5, .42, 1); scene.add(s); };
  const es = document.documentElement.lang === "es"; label(es ? "Planta A" : "Plant A", -1.9); label(es ? "Planta B" : "Plant B", 2.5);
  const bee = new T.Group(); scene.add(bee);
  add(bee, sph, M("#ffc21f")).scale.set(.32, .22, .22);
  for (const x of [-.1, .09]) add(bee, new T.TorusGeometry(.2, .04, 8, 24), M("#22160c"), x, 0, 0).rotation.y = Math.PI / 2;
  add(bee, sph, M("#22160c"), .36, .03, 0).scale.set(.15, .15, .15);
  const wm = M("#e8fbff", { transparent: true, opacity: .65 });
  const wings = [1, -1].map(s => { const w = add(bee, sph, wm, -.04, .26, s * .17); w.scale.set(.18, .02, .27); return w; });
  const load = []; for (let i = 0; i < 9; i++) { const d = add(bee, sph, M("#ffdd55", { emissive: C("#8a5a00") }), -.22 + (i % 5) * .1, -.2 - (i % 2) * .05, (i % 3 - 1) * .1); d.scale.setScalar(.055); d.visible = false; load.push(d); }
  bee.position.set(.6, 3.7, 1);
  let fly = null, yaw = 0, pitch = .28, dist = 10.5, down = null, travel = 0, on = true;
  const ray = new T.Raycaster(); canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, t: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
  canvas.addEventListener("pointermove", e => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down.t += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY; yaw = Math.max(-1, Math.min(1, yaw - dx * .006)); pitch = Math.max(.05, Math.min(1.1, pitch + dy * .005)); });
  canvas.addEventListener("pointerup", () => { travel = down ? down.t : 0; down = null; });
  canvas.addEventListener("click", e => { if (travel > 8) return; const b = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: -(e.clientY - b.top) / b.height * 2 + 1 }, cam); const h = ray.intersectObjects(picks)[0]; if (h) onPick(h.object.userData.id, h.object.userData.part); });
  const calm = () => document.documentElement.dataset.reducedMotion === "on";
  function frame(ms) {
    if (!on || !canvas.isConnected) { if (on) r.dispose(); return; } requestAnimationFrame(frame);
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return;
    if (canvas.width !== Math.round(w * r.getPixelRatio())) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const d = dist * Math.max(1, 1.45 / cam.aspect); cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, 1.7 + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(0, 1.7, 0);
    const t = ms / 1000; wings.forEach((g, i) => g.rotation.x = (i ? -1 : 1) * (calm() ? .3 : .3 + Math.sin(t * 40) * .6));
    if (!calm()) heads.forEach((g, i) => g.rotation.z = Math.sin(t * .9 + i) * .04);
    if (fly) { const k = Math.min(1, (performance.now() - fly.t0) / fly.ms), e = k * k * (3 - 2 * k); bee.position.lerpVectors(fly.a, fly.b, e); bee.position.y += Math.sin(Math.PI * k) * fly.lift; bee.rotation.y = -Math.atan2(fly.b.z - fly.a.z, fly.b.x - fly.a.x); if (k >= 1) fly = null; }
    r.render(scene, cam);
  }
  requestAnimationFrame(frame);
  return {
    flyTo(id) { const b = flowers[id].top.clone(); fly = { a: bee.position.clone(), b, t0: performance.now(), ms: calm() ? 1 : 1100, lift: bee.position.distanceTo(b) < .3 ? .5 : .8 }; },
    pollen(v) { load.forEach(d => d.visible = v); },
    mark(id) { Object.entries(flowers).forEach(([k, f]) => f.ring.visible = k === id); },
    turn(d) { yaw = Math.max(-1, Math.min(1, yaw + d)); },
    stop() { on = false; r.dispose(); },
  };
}
