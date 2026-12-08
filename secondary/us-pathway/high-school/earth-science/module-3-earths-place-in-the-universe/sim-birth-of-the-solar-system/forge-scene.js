/* Star Forge - one hyper-real Three.js stage with four modes:
   nebula (collapse + accretion), system (structure), sun (cutaway layers + activity), fusion (core close-up).
   The scene only READS state the UI passes in; game state never depends on rendering. Timers in the UI use setTimeout. */
import { webgl, reduced, C, makeRenderer, TEX, starField, glow, sunMesh, planetMesh, orbitControls, fitRenderer, loop, canvasTex, fbm }
  from "../sim-solar-system-command/space3d.js?v=1";
const THREE = window.THREE;

/* Display radius for a distance in AU (log-compressed so inner and outer planets both fit). */
export const orbitR = au => 2 + 3 * Math.log2(1 + au);
export const PLANETS = [
  { id: "mercury", au: 0.39, e: 0.21, size: 0.17, kind: "rock", tex: () => TEX.rock([95, 90, 86], [170, 160, 150], 7, 3) },
  { id: "venus", au: 0.72, e: 0.01, size: 0.29, kind: "rock", tex: () => TEX.bands([[214, 170, 96], [236, 204, 140], [200, 150, 80]], 2, 5, 0.6) },
  { id: "earth", au: 1.0, e: 0.02, size: 0.31, kind: "rock", tex: () => TEX.earth(), atmos: 0x6fb0ff },
  { id: "mars", au: 1.52, e: 0.09, size: 0.22, kind: "rock", tex: () => TEX.rock([120, 50, 25], [205, 110, 60], 6, 8) },
  { id: "jupiter", au: 5.2, e: 0.05, size: 0.9, kind: "gas", tex: () => TEX.bands([[200, 160, 120], [240, 220, 190], [170, 110, 70], [230, 200, 160]], 4, 12, 0.3) },
  { id: "saturn", au: 9.58, e: 0.06, size: 0.76, kind: "gas", tex: () => TEX.bands([[214, 190, 140], [240, 222, 180], [190, 160, 110]], 4, 14, 0.2), ring: true },
  { id: "uranus", au: 19.2, e: 0.05, size: 0.5, kind: "ice", tex: () => TEX.bands([[150, 210, 220], [175, 228, 235]], 2, 15, 0.15) },
  { id: "neptune", au: 30.1, e: 0.01, size: 0.48, kind: "ice", tex: () => TEX.bands([[50, 90, 200], [80, 130, 230], [40, 70, 170]], 3, 16, 0.3) },
];
export const FROST_R = orbitR(3.0);

function textSprite(text, color = "#cfe8ff", scale = 1) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 96; const g = c.getContext("2d");
  g.font = "600 44px system-ui, sans-serif"; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "#000"; g.shadowBlur = 10; g.fillText(text, 256, 48);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(4 * scale, 0.75 * scale, 1); return s;
}
function ellipse(a, e, color, opacity = 0.35, dashed = false) {
  const pts = []; const b = a * Math.sqrt(1 - e * e), c = a * e;
  for (let i = 0; i <= 160; i++) { const t = i / 160 * 6.2832; pts.push(new THREE.Vector3(Math.cos(t) * a - c, 0, Math.sin(t) * b)); }
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  const m = dashed ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.4, gapSize: 0.3 }) : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const l = new THREE.Line(g, m); if (dashed) l.computeLineDistances(); return l;
}
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export async function initForge(host) {
  if (!THREE || !webgl()) return null;
  const canvas = document.createElement("canvas"); canvas.className = "sf-canvas";
  canvas.setAttribute("aria-label", "3D view. Drag or use arrow keys to orbit, + and - to zoom.");
  host.prepend(canvas);
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 400);
  const target = new THREE.Vector3();
  const ctl = orbitControls(canvas, camera, target, { th: 0.7, ph: 1.05, r: 30 }, { rmin: 2.5, rmax: 60 });
  fitRenderer(renderer, camera, host);
  starField(scene, 2200, 90, 170);
  const skyTex = canvasTex(1024, 512, (u, v) => {
    const band = Math.exp(-Math.pow((v - 0.5 - 0.12 * Math.sin(u * 6.283)) / 0.09, 2));
    const n = fbm(u * 9, v * 6, 41, 4), m = fbm(u * 4 + 3, v * 3, 57, 3), d = fbm(u * 22, v * 14, 13, 3);
    const dust = Math.max(0, d - 0.55) * 2.2 * band;
    const k = Math.max(0, band * (0.35 + n) - dust);
    const neb = Math.pow(Math.max(0, m - 0.5) * 2, 2);
    return [Math.min(255, 2 + k * 55 + neb * 70), Math.min(255, 3 + k * 45 + neb * 14), Math.min(255, 8 + k * 65 + neb * 75)];
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 48, 32), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, toneMapped: false, depthWrite: false, fog: false }));
  sky.rotation.z = 0.5; scene.add(sky);
  scene.add(new THREE.AmbientLight(0x404a66, 0.35));
  const sunLight = new THREE.PointLight(0xfff1d6, 2.4, 0, 1.2); scene.add(sunLight);

  /* ================= NEBULA ================= */
  const neb = new THREE.Group(); scene.add(neb);
  const N = 7000, sph = new Float32Array(N * 3), dsk = new Float32Array(N * 4), ph = new Float32Array(N), alive = new Uint8Array(N).fill(1);
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), base = new Float32Array(N * 3), nc = new Float32Array(N * 3);
  const NPAL = [[1, 0.3, 0.55], [0.35, 0.5, 1], [1, 0.5, 0.2], [0.6, 0.35, 1]];
  for (let i = 0; i < N; i++) {
    const r = 9 + Math.random() * 11, th = Math.random() * 6.2832, p = Math.acos(2 * Math.random() - 1);
    sph[i * 3] = r * Math.sin(p) * Math.cos(th); sph[i * 3 + 1] = r * Math.cos(p) * 0.8; sph[i * 3 + 2] = r * Math.sin(p) * Math.sin(th);
    const rd = 1.4 + 18 * Math.pow(Math.random(), 0.85), a = Math.random() * 6.2832, g = (Math.random() + Math.random() + Math.random() - 1.5);
    dsk[i * 4] = rd; dsk[i * 4 + 1] = a; dsk[i * 4 + 2] = g * 0.12 * (1 + rd * 0.06); ph[i] = 0;
    const pk = NPAL[Math.floor(fbm(sph[i * 3] * 0.08 + 5, sph[i * 3 + 2] * 0.08 + sph[i * 3 + 1] * 0.05, 3, 2) * 4.99) % 4]; nc[i * 3] = pk[0]; nc[i * 3 + 1] = pk[1]; nc[i * 3 + 2] = pk[2];
    const k = Math.random(); const hot = Math.max(0, 1 - rd / 9);
    base[i * 3] = 0.75 + 0.25 * k; base[i * 3 + 1] = 0.28 + 0.45 * hot + 0.15 * k; base[i * 3 + 2] = 0.12 + 0.35 * hot * k + (rd > FROST_R ? 0.25 : 0);
  }
  const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(pos, 3)); ng.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const nPts = new THREE.Points(ng, new THREE.PointsMaterial({ size: 0.42, map: TEX.star(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  neb.add(nPts);
  const dPts = new THREE.Points(ng, new THREE.PointsMaterial({ size: 1.6, map: TEX.star(), vertexColors: true, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending }));
  neb.add(dPts);
  /* soft volumetric haze: a few big tinted sprites */
  const haze = [];
  for (let i = 0; i < 22; i++) { const s = glow([0xb0306a, 0xd0601a, 0x4a4ac0, 0x2a8a9a][i % 4], 9 + Math.random() * 8); s.material.opacity = 0.4; const ha = Math.random() * 6.283, hr = 4 + Math.random() * 9; s.position.set(Math.cos(ha) * hr, (Math.random() - .5) * 8, Math.sin(ha) * hr); neb.add(s); haze.push(s); }
  const proto = glow(0xffc46b, 1); neb.add(proto); const proto2 = glow(0xff7a2a, 1); neb.add(proto2);
  const nebSun = sunMesh(1.1); nebSun.scale.setScalar(0.001); neb.add(nebSun);
  const frost = ellipse(FROST_R, 0, 0x8fd3ff, 0.0, true); neb.add(frost);
  const frostLbl = textSprite("frost line", "#9fdcff", 0.8); frostLbl.position.set(FROST_R, 0.6, 0); frostLbl.material.opacity = 0; neb.add(frostLbl);
  const seeds = PLANETS.map((p, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshStandardMaterial({ color: C(p.kind === "rock" ? "#b98a6a" : "#9fc4ff"), emissive: C(p.kind === "rock" ? "#3a1a08" : "#0a2a55"), roughness: 0.8 }));
    m.scale.setScalar(0.12); m.visible = false; m.userData = { i, r: orbitR(p.au), a: i * 2.1 + 0.4, grown: 0, target: 0.12 };
    const hal = glow(0xfff0c0, 1.2); m.add(hal); m.userData.halo = hal; neb.add(m); return m;
  });
  const nebState = { c: 0, ignite: 0, ignited: false, seedsOn: false };

  /* ================= SYSTEM ================= */
  const sys = new THREE.Group(); scene.add(sys); sys.visible = false;
  const sysSun = sunMesh(1.25); sys.add(sysSun);
  const ringLines = [], placed = {}, slotLbls = [];
  PLANETS.forEach((p, i) => { const l = ellipse(orbitR(p.au), p.e, 0x9ab6ff, 0.28); sys.add(l); ringLines.push(l);
    const lb = textSprite(`${i + 1}`, "#ffe08a", 0.55); lb.position.set(orbitR(p.au) * (1 - p.e), 0.5, 0); sys.add(lb); slotLbls.push(lb); });
  const belt = (n, r0, r1, colr, size) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = r0 + Math.random() * (r1 - r0), t = Math.random() * 6.2832; a[i * 3] = Math.cos(t) * r; a[i * 3 + 1] = (Math.random() - .5) * 0.35; a[i * 3 + 2] = Math.sin(t) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: colr, size, map: TEX.star(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sys.add(pts); return pts; };
  const asteroid = belt(1400, orbitR(2.1), orbitR(3.3), 0xc9a57a, 0.22);
  const kuiper = belt(1800, orbitR(30), orbitR(50), 0x9fc8ff, 0.25);
  const sysPlan = PLANETS.map(p => { const m = planetMesh(p.size, p.tex(), { atmos: p.atmos });
    if (p.ring) { const rg = new THREE.Mesh(new THREE.RingGeometry(p.size * 1.35, p.size * 2.3, 64), new THREE.MeshBasicMaterial({ color: C("#e6d3a3"), side: THREE.DoubleSide, transparent: true, opacity: 0.7 })); rg.rotation.x = -1.2; m.add(rg); }
    m.visible = false; m.userData = { M: Math.random() * 6.28 }; sys.add(m); return m; });
  let eccBoost = 1;

  /* ================= SUN (cutaway) ================= */
  const sunG = new THREE.Group(); scene.add(sunG); sunG.visible = false;
  const R = 2.2;
  const LAY = [
    { id: "core", r: 0.25, c: "#fff6d0" }, { id: "radiative", r: 0.7, c: "#ffc766" }, { id: "convective", r: 0.985, c: "#ff8a2a" },
    { id: "photosphere", r: 1.0, c: "#ff6a1a" }, { id: "chromosphere", r: 1.07, c: "#ff3b5c" }, { id: "corona", r: 1.45, c: "#cfe0ff" }];
  const convTex = canvasTex(256, 128, (u, v) => { const n = fbm(u * 18, v * 9, 7, 4); const k = Math.min(1, n * 1.3); return [255, 120 + 100 * k, 30 + 60 * k]; });
  convTex.wrapS = convTex.wrapT = THREE.RepeatWrapping;
  const photoTex = TEX.sun();
  const coreTex = canvasTex(256, 128, (u, v) => { const n = fbm(u * 10, v * 6, 3, 4); return [255, 245, 200 + 55 * n]; });
  const radTex = canvasTex(256, 128, (u, v) => { const n = fbm(u * 30, v * 4, 5, 4); return [255, 190 + 50 * n, 70 + 60 * n]; });
  const chrTex = canvasTex(256, 128, (u, v) => { const n = fbm(u * 26, v * 26, 9, 4); return [255, 70 + 80 * n, 110 + 60 * n]; });
  const LTEX = [coreTex, radTex, convTex, photoTex, chrTex, null];
  const LCOL = ["#ffffff", "#ffe2a0", "#ffb070", "#ffffff", "#ff7090", "#bcd4ff"];
  const layers = LAY.map((l, i) => {
    const geo = new THREE.SphereGeometry(R * l.r, 72, 54, 0.0, Math.PI * 1.5);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(LCOL[i]), map: LTEX[i], side: THREE.DoubleSide, toneMapped: false,
      transparent: i >= 4, opacity: i === 4 ? 0.28 : i === 5 ? 0.035 : 1, depthWrite: i < 4, blending: i >= 4 ? THREE.AdditiveBlending : THREE.NormalBlending });
    const m = new THREE.Mesh(geo, mat); m.userData = { id: l.id, i, col: mat.color.clone() }; sunG.add(m); return m;
  });
  const coreGlow = glow(0xfff4c0, R * 0.9); sunG.add(coreGlow);
  const rim = glow(0xff8a3a, R * 3.0); rim.material.opacity = 0.5; sunG.add(rim);
  const coronaGlow = glow(0xbcd4ff, R * 5); coronaGlow.material.opacity = 0.12; sunG.add(coronaGlow);
  
  /* solar activity features on the solid side */
  const onSurf = (lat, lon, rr = R * 1.002) => new THREE.Vector3(rr * Math.cos(lat) * Math.cos(lon), rr * Math.sin(lat), rr * Math.cos(lat) * Math.sin(lon));
  const feat = {};
  { const g = new THREE.Group(); [[0.25, 2.2, 0.16], [0.3, 2.35, 0.1], [0.18, 2.32, 0.07]].forEach(([la, lo, s]) => { const d = new THREE.Mesh(new THREE.CircleGeometry(s, 24), new THREE.MeshBasicMaterial({ color: 0x2a0a00 })); const p = onSurf(la, lo); d.position.copy(p); d.lookAt(p.clone().multiplyScalar(2)); g.add(d); }); sunG.add(g); feat.sunspot = { obj: g, dir: onSurf(0.25, 2.25) }; }
  { const t = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 12, 48, Math.PI), new THREE.MeshBasicMaterial({ color: C("#ff4a6a"), transparent: true, opacity: 0.9 }));
    const p = onSurf(-0.35, 3.3); t.position.copy(p); t.lookAt(p.clone().multiplyScalar(2)); t.rotateX(Math.PI / 2); t.add(glow(0xff4a6a, 1.6)); sunG.add(t); feat.prominence = { obj: t, dir: p };
    [[0.5, 1.9, 0.4], [-0.1, 2.6, 0.3], [0.9, 3.6, 0.35]].forEach(([la, lo, rr]) => { const x = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.035, 10, 40, Math.PI), t.material); const q2 = onSurf(la, lo); x.position.copy(q2); x.lookAt(q2.clone().multiplyScalar(2)); x.rotateX(Math.PI / 2); sunG.add(x); }); }
  { const f = glow(0xffffff, 1.2); const p = onSurf(0.7, 2.8, R * 1.05); f.position.copy(p); sunG.add(f); feat.flare = { obj: f, dir: p }; }
  const WN = 500, wp = new Float32Array(WN * 3), wd = new Float32Array(WN * 4);
  for (let i = 0; i < WN; i++) { const th = 1.9 + Math.random() * 1.8, la = (Math.random() - .5) * 1.6; wd[i * 4] = th; wd[i * 4 + 1] = la; wd[i * 4 + 2] = R * (1.1 + Math.random() * 3); wd[i * 4 + 3] = 0.6 + Math.random(); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.BufferAttribute(wp, 3));
  const wind = new THREE.Points(wg, new THREE.PointsMaterial({ color: 0xbfe0ff, size: 0.09, map: TEX.star(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sunG.add(wind);
  feat.wind = { obj: wind, dir: onSurf(0, 2.85, R * 2.6) };
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.66, 48), new THREE.MeshBasicMaterial({ color: 0x7dfcff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false }));
  marker.visible = false; marker.renderOrder = 10; sunG.add(marker);
  let hiLayer = null, hiT = 0, featOn = null;

  /* ================= FUSION core close-up ================= */
  const fus = new THREE.Group(); scene.add(fus); fus.visible = false;
  const plasmaTex = canvasTex(256, 128, (u, v) => { const n = fbm(Math.cos(u * 6.283) * 3 + 5, v * 6 + Math.sin(u * 6.283) * 3, 21, 5); return [255, 90 + 130 * n, 20 + 60 * n * n]; });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.MeshBasicMaterial({ map: plasmaTex, side: THREE.BackSide, transparent: true, opacity: 0.55, toneMapped: false })); fus.add(dome);
  const SW = 700, swp = new Float32Array(SW * 3), swv = new Float32Array(SW * 3);
  for (let i = 0; i < SW * 3; i++) { swp[i] = (Math.random() - .5) * 14; swv[i] = (Math.random() - .5); }
  const swg = new THREE.BufferGeometry(); swg.setAttribute("position", new THREE.BufferAttribute(swp, 3));
  const swarm = new THREE.Points(swg, new THREE.PointsMaterial({ color: 0xffd0a0, size: 0.16, map: TEX.star(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fus.add(swarm);
  const nucMat = { p: new THREE.MeshPhysicalMaterial({ color: C("#ff4a3a"), emissive: C("#c02010"), emissiveIntensity: 0.6, roughness: 0.25, clearcoat: 1 }), n: new THREE.MeshPhysicalMaterial({ color: C("#c9d2e0"), emissive: C("#4a5a7a"), emissiveIntensity: 0.5, roughness: 0.25, clearcoat: 1 }) };
  const fusLight = new THREE.PointLight(0xffd0a0, 2.2, 30); fusLight.position.set(3, 4, 5); fus.add(fusLight); fus.add(new THREE.HemisphereLight(0xffc080, 0x401000, 0.8));
  function nucleus(p, n) {
    const g = new THREE.Group(); const k = p + n, s = 0.42;
    for (let i = 0; i < k; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 18), i < p ? nucMat.p : nucMat.n);
      if (k > 1) { const a = i / k * 6.283; m.position.set(Math.cos(a) * s * 0.75, (i % 2 ? 1 : -1) * s * 0.35, Math.sin(a) * s * 0.75); } g.add(m); }
    g.add(glow(0xffb070, 2.2)); return g;
  }
  let fusA = null, fusB = null, fusP = null, fusAnim = null, temp = 5, streaks = [];
  const clearNuc = () => { [fusA, fusB, fusP].forEach(o => o && fus.remove(o)); fusA = fusB = fusP = null; };
  function streak(color, len = 9) { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 }));
    const d = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); l.userData = { d, t: 0, len }; fus.add(l); streaks.push(l); }

  /* ================= modes / camera ================= */
  let mode = "nebula";
  const CAM = { nebula: { th: 0.7, ph: 1.05, r: 30 }, system: { th: 0.9, ph: 1.0, r: 34 }, sun: { th: -2.2, ph: 1.15, r: 11 }, fusion: { th: 0.3, ph: 1.3, r: 8 } };
  function setMode(m) {
    mode = m; neb.visible = m === "nebula"; sys.visible = m === "system"; sunG.visible = m === "sun"; fus.visible = m === "fusion";
    sunLight.intensity = m === "fusion" ? 0 : 2.4; sky.visible = m !== "fusion"; ctl.set({ ...CAM[m], auto: true }); target.set(0, 0, 0); scene.fog = m === "fusion" ? new THREE.FogExp2(0x7a2a08, 0.028) : null; ctl.apply();
  }
  /* tap picking (only taps, not drags) */
  let down = null; const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let onPick = null;
  canvas.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, travel: 0 }; });
  canvas.addEventListener("pointermove", e => { if (down) down.travel += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); });
  canvas.addEventListener("click", e => {
    if (!down || down.travel > 8 || !onPick) return; const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera);
    const list = mode === "nebula" ? seeds.filter(s => s.visible) : mode === "sun" ? layers : [];
    const hit = ray.intersectObjects(list, false)[0]; if (hit) onPick(mode, hit.object.userData, e.clientX - r.left, e.clientY - r.top);
  });
  const toScreen = v => { const p = v.clone().project(camera); const r = canvas.getBoundingClientRect(); return { x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height }; };

  let tt = 0;
  loop(host, (dt, t) => {
    tt += dt; const rm = reduced(); const spin = rm ? 0.2 : 1;
    if (ctl.auto && !rm) { ctl.th += dt * (mode === "fusion" ? 0.05 : 0.04); }
    ctl.apply();
    if (mode === "nebula") {
      const c = nebState.c, e = ease(c), w = (0.04 + 2.0 * c * c) * spin;
      for (let i = 0; i < N; i++) {
        const rd = dsk[i * 4]; ph[i] += dt * w * 3 / Math.sqrt(Math.max(1, rd));
        const dx = Math.cos(dsk[i * 4 + 1]) * rd, dz = Math.sin(dsk[i * 4 + 1]) * rd, dy = dsk[i * 4 + 2];
        const x = sph[i * 3] + (dx - sph[i * 3]) * e, y = sph[i * 3 + 1] + (dy - sph[i * 3 + 1]) * e, z = sph[i * 3 + 2] + (dz - sph[i * 3 + 2]) * e;
        const cs = Math.cos(ph[i]), sn = Math.sin(ph[i]);
        pos[i * 3] = x * cs - z * sn; pos[i * 3 + 1] = y; pos[i * 3 + 2] = x * sn + z * cs;
        const b = alive[i] ? 0.32 + 0.6 * e : 0; for (let j = 0; j < 3; j++) col[i * 3 + j] = (nc[i * 3 + j] + (base[i * 3 + j] - nc[i * 3 + j]) * e) * b;
      }
      ng.attributes.position.needsUpdate = true; ng.attributes.color.needsUpdate = true;
      haze.forEach((s, i) => { s.material.opacity = 0.3 * (1 - e) + 0.03; s.position.y *= 1 - dt * c * 0.5; });
      proto.scale.setScalar(0.5 + 7 * c * c + Math.sin(t * 2) * 0.15 * c); proto2.scale.setScalar(1 + 12 * c * c);
      proto.material.opacity = proto2.material.opacity = 0.35 + 0.65 * c;
      nebState.ignite += ((nebState.ignited ? 1 : 0) - nebState.ignite) * Math.min(1, dt * 2);
      nebSun.scale.setScalar(Math.max(0.001, nebState.ignite)); nebSun.rotation.y += dt * 0.1;
      frost.material.opacity = frostLbl.material.opacity = nebState.seedsOn ? 0.7 : 0;
      seeds.forEach((s, i) => { const u = s.userData; s.visible = nebState.seedsOn; u.a += dt * spin * 0.9 / Math.pow(u.r, 1.5) * 6;
        s.position.set(Math.cos(u.a) * u.r, 0, Math.sin(u.a) * u.r); const cur = s.scale.x; s.scale.setScalar(cur + (u.target - cur) * Math.min(1, dt * 3)); s.rotation.y += dt;
        u.halo.material.opacity = u.grown ? 0.15 : 0.55 + 0.35 * Math.sin(t * 3 + i); });
    } else if (mode === "system") {
      sysSun.rotation.y += dt * 0.08; asteroid.rotation.y += dt * 0.02 * spin; kuiper.rotation.y += dt * 0.004 * spin;
      PLANETS.forEach((p, i) => { const m = sysPlan[i]; if (!m.visible) return; const a = orbitR(p.au), e = Math.min(0.6, p.e * eccBoost), b = a * Math.sqrt(1 - e * e);
        m.userData.M += dt * spin * 1.2 / Math.pow(p.au, 1.5) * 0.6 + dt * 0.02; const E = m.userData.M; m.position.set(Math.cos(E) * a - a * e, 0, Math.sin(E) * b); m.rotation.y += dt * 0.6; });
    } else if (mode === "sun") {
      convTex.offset.y = (tt * 0.03) % 1; photoTex.offset.x = (tt * 0.004) % 1; layers[0].rotation.y = 0;
      layers.forEach(m => { const on = hiLayer && m.userData.id === hiLayer; m.material.color.copy(m.userData.col); if (on) m.material.color.lerp(new THREE.Color(0x7dfcff), 0.35 + 0.25 * Math.sin(t * 4)); });
      radTex.offset.x = (tt * 0.01) % 1; chrTex.offset.x = (-tt * 0.006) % 1; coreGlow.scale.setScalar(R * (0.9 + 0.06 * Math.sin(t * 2)));
      for (let i = 0; i < WN; i++) { wd[i * 4 + 2] += dt * wd[i * 4 + 3] * 1.4 * spin; if (wd[i * 4 + 2] > R * 4.5) wd[i * 4 + 2] = R * 1.05; const r = wd[i * 4 + 2];
        wp[i * 3] = r * Math.cos(wd[i * 4 + 1]) * Math.cos(wd[i * 4]); wp[i * 3 + 1] = r * Math.sin(wd[i * 4 + 1]); wp[i * 3 + 2] = r * Math.cos(wd[i * 4 + 1]) * Math.sin(wd[i * 4]); }
      wg.attributes.position.needsUpdate = true;
      feat.flare.obj.material.opacity = 0.55 + 0.35 * Math.sin(t * 1.3); feat.flare.obj.scale.setScalar(1.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.3)));
      if (featOn) { marker.visible = true; marker.position.copy(feat[featOn].dir.clone().multiplyScalar(featOn === "wind" ? 1 : 1.04)); marker.lookAt(camera.position); marker.scale.setScalar(1 + 0.12 * Math.sin(t * 3)); } else marker.visible = false;
    } else if (mode === "fusion") {
      const v = (0.4 + temp * 0.28) * spin;
      for (let i = 0; i < SW * 3; i++) { swp[i] += swv[i] * v * dt * 4 + (Math.random() - .5) * v * dt; if (swp[i] > 7 || swp[i] < -7) swv[i] *= -1; }
      swg.attributes.position.needsUpdate = true;
      dome.material.opacity = 0.45 + temp / 45; dome.rotation.y += dt * 0.02;
      if (fusAnim) { const a = fusAnim; a.t += dt / (rm ? 0.5 : 1);
        const k = Math.min(1, a.t); const gap = a.fuse ? 3 * (1 - ease(k)) : 3 * (k < 0.5 ? 1 - ease(k * 2) * 0.7 : 0.3 + ease((k - 0.5) * 2) * 0.9);
        if (fusA) { fusA.position.set(-gap, 0, 0); fusA.rotation.y += dt * 3; } if (fusB) { fusB.position.set(gap, 0, 0); fusB.rotation.y -= dt * 3; }
        if (a.fuse && k >= 1 && !fusP) { fus.remove(fusA); fus.remove(fusB); fusA = fusB = null; fusP = nucleus(a.prod[0], a.prod[1]); fus.add(fusP); fusP.scale.setScalar(0.2);
          a.emit.forEach(c => streak(c)); ctl.set({ r: ctl.r * 0.82 }); setTimeout(() => ctl.set({ r: CAM.fusion.r }), 260); }
        if (fusP) { fusP.scale.setScalar(Math.min(1, fusP.scale.x + dt * 3)); fusP.rotation.y += dt; }
        if (k >= 1 && !a.fuse) fusAnim = null; }
      streaks = streaks.filter(l => { l.userData.t += dt * 1.6; const k = l.userData.t; const p = l.geometry.attributes.position.array; const d = l.userData.d;
        const h = k * l.userData.len, tl = Math.max(0, h - 3); p[0] = d.x * tl; p[1] = d.y * tl; p[2] = d.z * tl; p[3] = d.x * h; p[4] = d.y * h; p[5] = d.z * h; l.geometry.attributes.position.needsUpdate = true;
        l.material.opacity = Math.max(0, 1 - k); if (k >= 1) { fus.remove(l); return false; } return true; });
    }
    renderer.render(scene, camera);
  });

  setMode("nebula");
  return {
    setMode, toScreen, canvas,
    onPick(fn) { onPick = fn; },
    nebula: {
      setCollapse(c) { nebState.c = c; }, ignite(on) { nebState.ignited = on; }, showSeeds(on) { nebState.seedsOn = on; },
      grow(i) { const s = seeds[i], p = PLANETS[i]; s.userData.grown = 1; s.userData.target = p.size * 1.2;
        s.material.map = p.tex(); s.material.color = new THREE.Color(1, 1, 1); s.material.emissive = new THREE.Color(0, 0, 0); s.material.needsUpdate = true;
        const r = s.userData.r; for (let k = 0; k < N; k++) if (Math.abs(dsk[k * 4] - r) < (p.kind === "rock" ? 0.45 : 1.1)) alive[k] = 0; },
      seedScreen(i) { return toScreen(seeds[i].getWorldPosition(new THREE.Vector3())); },
      focusSeed(i) { const s = seeds[i]; s.userData.halo.scale.setScalar(3); setTimeout(() => s.userData.halo.scale.setScalar(1.2), 700); },
    },
    system: {
      place(i) { sysPlan[i].visible = true; slotLbls[i].visible = false; },
      planetScreen(i) { return toScreen(sysPlan[i].getWorldPosition(new THREE.Vector3())); },
      slotScreen(i) { return toScreen(slotLbls[i].getWorldPosition(new THREE.Vector3())); },
      setEcc(k) { eccBoost = k; ringLines.forEach((l, i) => { sys.remove(l); const p = PLANETS[i]; const nl = ellipse(orbitR(p.au), Math.min(0.6, p.e * k), 0x9ab6ff, 0.28); sys.add(nl); ringLines[i] = nl; }); },
    },
    sun: {
      highlight(id) { hiLayer = id; },
      feature(id) { featOn = id; if (id) { const d = feat[id].dir.clone().normalize(); ctl.set({ th: Math.atan2(d.z, d.x), ph: Math.acos(Math.max(-0.9, Math.min(0.9, d.y))), r: 12, auto: false }); } else ctl.set({ ...CAM.sun, auto: true }); },
      layerScreen(id) { const m = layers.find(x => x.userData.id === id); const r = R * LAY[m.userData.i].r; return toScreen(new THREE.Vector3(r * 0.7, r * 0.5, -r * 0.5)); },
    },
    fusion: {
      setTemp(T) { temp = T; },
      ready(a, b) { clearNuc(); fusAnim = null; fusA = nucleus(a[0], a[1]); fusB = nucleus(b[0], b[1]); fusA.position.x = -3; fusB.position.x = 3; fus.add(fusA, fusB); },
      smash(fuse, prod, emit) { fusAnim = { t: 0, fuse, prod, emit: emit || [] }; },
      clear: clearNuc,
      centre() { return toScreen(new THREE.Vector3(0, 0, 0)); },
    },
  };
}
