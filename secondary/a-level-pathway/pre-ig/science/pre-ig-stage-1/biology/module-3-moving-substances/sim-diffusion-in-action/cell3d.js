/* 3D cell bath: ACES tone mapping, soft shadows, physical glass/membrane, instanced particles. Falls back to 2D canvas. */
import { BOX, area, volume } from "./diff-engine.js?v=2";
const COL = { oxygen: 0x4fd8ff, carbon: 0xffa94d, glucose: 0xffdd55, protein: 0xff6fd8 };
function noiseTex(T, size = 256, a = "#0b2238", b = "#123a5c") {
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"); g.fillStyle = a; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) { g.fillStyle = b; g.globalAlpha = Math.random() * .5; g.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 6, 2 + Math.random() * 6); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); t.encoding = T.sRGBEncoding; return t;
}
export function makeCellScene(canvas, bath) {
  const T = window.THREE; let renderer = null;
  try { if (T) renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); } catch (e) { renderer = null; }
  const st = { yaw: 0.7, pitch: 0.35, dist: 4.6, auto: true, ok: !!renderer, stop: false };
  /* camera controls: drag, arrows (canvas focused), wheel */
  let drag = null;
  canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY }; st.auto = false; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { if (!drag) return; st.yaw -= (e.clientX - drag.x) * .01; st.pitch = Math.max(-1.2, Math.min(1.2, st.pitch + (e.clientY - drag.y) * .01)); drag = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("pointerup", () => { drag = null; });
  canvas.addEventListener("wheel", e => { e.preventDefault(); st.dist = Math.max(3, Math.min(7, st.dist + e.deltaY * .004)); }, { passive: false });
  canvas.addEventListener("keydown", e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (k) { e.preventDefault(); st.auto = false; st.yaw += k[0]; st.pitch = Math.max(-1.2, Math.min(1.2, st.pitch + k[1])); } });
  st.rot = (dy, dp) => { st.auto = false; st.yaw += dy; st.pitch = Math.max(-1.2, Math.min(1.2, st.pitch + dp)); };
  const fit = () => { const w = canvas.clientWidth || 640, h = canvas.clientHeight || 420; if (renderer) { renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } else { canvas.width = w; canvas.height = h; } };
  let scene, cam, mesh, cell, glow, dust, dummy; const sc = { ent: 0 };
  if (renderer) {
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); scene.background = new T.Color(0x040d1a); scene.fog = new T.Fog(0x040d1a, 5, 12);
    cam = new T.PerspectiveCamera(42, 1.5, .1, 40);
    scene.add(new T.HemisphereLight(0x9fd8ff, 0x10203a, .75));
    const sun = new T.DirectionalLight(0xffffff, 1.3); sun.position.set(2.5, 4, 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sh = sun.shadow.camera; sh.left = sh.bottom = -3; sh.right = sh.top = 3; scene.add(sun);
    const rim = new T.PointLight(0x4fd8ff, 1.1, 9); rim.position.set(-2.5, 1, -2); scene.add(rim);
    const floor = new T.Mesh(new T.PlaneGeometry(14, 14), new T.MeshStandardMaterial({ map: noiseTex(T), roughness: .85, metalness: .1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -BOX - .25; floor.receiveShadow = true; scene.add(floor);
    const glass = new T.Mesh(new T.BoxGeometry(BOX * 2, BOX * 2, BOX * 2), new T.MeshPhysicalMaterial({ color: 0x8fdcff, transparent: true, opacity: .07, roughness: .05, side: T.DoubleSide, depthWrite: false }));
    scene.add(glass); scene.add(new T.LineSegments(new T.EdgesGeometry(glass.geometry), new T.LineBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: .55 })));
    cell = new T.Group(); scene.add(cell);
    const mem = new T.Mesh(new T.SphereGeometry(1, 56, 36), new T.MeshPhysicalMaterial({ color: 0xff9cbd, transparent: true, opacity: .26, roughness: .18, clearcoat: 1, clearcoatRoughness: .1, side: T.DoubleSide, depthWrite: false, emissive: 0x40101c, emissiveIntensity: .3 }));
    const cyto = new T.Mesh(new T.SphereGeometry(.97, 40, 24), new T.MeshStandardMaterial({ color: 0xffc4d6, transparent: true, opacity: .1, emissive: 0x552233, emissiveIntensity: .35, depthWrite: false }));
    const nuc = new T.Mesh(new T.SphereGeometry(.2, 24, 16), new T.MeshStandardMaterial({ color: 0x8e5bd6, roughness: .5, emissive: 0x2a1450, emissiveIntensity: .6 })); nuc.name = "nuc"; nuc.castShadow = true;
    cell.add(cyto, mem, nuc); cell.userData = { mem, cyto, nuc };
    mesh = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .1, emissive: 0xffffff, emissiveIntensity: .45 }), 520); mesh.castShadow = true; scene.add(mesh); dummy = new T.Object3D();
    const dg = new T.BufferGeometry(), dp = new Float32Array(180 * 3); for (let i = 0; i < dp.length; i++) dp[i] = (Math.random() * 2 - 1) * 4; dg.setAttribute("position", new T.BufferAttribute(dp, 3));
    dust = new T.Points(dg, new T.PointsMaterial({ color: 0x9fd8ff, size: .02, transparent: true, opacity: .5 })); scene.add(dust);
  }
  function draw2d() {
    const g = canvas.getContext("2d"), w = canvas.width, h = canvas.height; g.fillStyle = "#061428"; g.fillRect(0, 0, w, h);
    const s = Math.min(w, h) / (BOX * 2.6), cx = w / 2, cy = h / 2, ax = bath.ax;
    g.strokeStyle = "rgba(143,220,255,.5)"; g.strokeRect(cx - BOX * s, cy - BOX * s, 2 * BOX * s, 2 * BOX * s);
    g.fillStyle = "rgba(255,156,189,.25)"; g.strokeStyle = "#ff9cbd"; g.beginPath(); g.ellipse(cx, cy, ax[0] * s, ax[1] * s, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#" + (COL[bath.cfg.substance]).toString(16).padStart(6, "0"); const r = bath.cfg.substance === "protein" ? 6 : 3.2;
    for (let i = 0; i < bath.n; i++) { g.beginPath(); g.arc(cx + bath.pos[i * 3] * s, cy + bath.pos[i * 3 + 1] * s, r, 0, 7); g.fill(); }
  }
  function render(t) {
    if (!renderer) { draw2d(); return; }
    if (st.auto) st.yaw += .0035;
    const ax = bath.ax; cell.scale.set(ax[0], ax[1], ax[2]); cell.userData.nuc.scale.set(1 / ax[0], 1 / ax[1], 1 / ax[2]);
    const col = new T.Color(COL[bath.cfg.substance]), rad = bath.cfg.substance === "protein" ? .085 : .036;
    for (let i = 0; i < bath.n; i++) { dummy.position.set(bath.pos[i * 3], bath.pos[i * 3 + 1], bath.pos[i * 3 + 2]); dummy.scale.setScalar(rad); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
    mesh.count = bath.n; mesh.instanceMatrix.needsUpdate = true; mesh.material.color.copy(col); mesh.material.emissive.copy(col);
    cell.userData.mem.material.opacity = .24 + .06 * Math.sin(t / 500); dust.rotation.y = t / 30000;
    cam.position.set(Math.sin(st.yaw) * Math.cos(st.pitch) * st.dist, Math.sin(st.pitch) * st.dist, Math.cos(st.yaw) * Math.cos(st.pitch) * st.dist); cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
  }
  fit(); const ro = new ResizeObserver(fit); ro.observe(canvas);
  const loop = t => { if (st.stop) return; render(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  st.dispose = () => { st.stop = true; ro.disconnect(); if (renderer) renderer.dispose(); };
  st.shot = () => render(performance.now());
  return st;
}
