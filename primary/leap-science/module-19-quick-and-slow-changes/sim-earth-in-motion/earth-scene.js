/* Earth in Motion - 3D landscape + helicopter. The scene only shows things; earth-ui.js owns all progress.
   Terrain, volcano, river canyon, town, boulder and helicopter are built in code (no downloads).
   Controls: arrows / WASD fly, Space = land or take off at a glowing landing pad. */
import { loadThree } from "../../../../engine/game/assets.js?v=22";

export const PADS = [
  { id: "volcano", x: -60, z: -45, col: 0xff5a2a, look: [-95, 38, -85], dist: 95 },
  { id: "quake", x: -15, z: 70, col: 0xffc83a, look: [-15, 4, 92], dist: 64 },
  { id: "river", x: 30, z: 10, col: 0x3aa8ff, look: [62, -4, 26], dist: 42 },
  { id: "rock", x: 22, z: -55, col: 0xa070ff, look: [34, 4, -70], dist: 44 },
  { id: "sort", x: -20, z: 20, col: 0x3fdc7a, look: [-60, 20, -40], dist: 40 },
];
const VOL = { x: -95, z: -85 }, RIVER = z => 60 + 22 * Math.sin(z / 38);

export async function initScene(host, opts) {
  let THREE;
  try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0;
  cvs.setAttribute("aria-label", opts.label || "3D landscape");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C(0xbfe3ff), 120, 330);
  const camera = new THREE.PerspectiveCamera(55, 1, .5, 900);

  // sky dome
  const sc = document.createElement("canvas"); sc.width = 8; sc.height = 256; const sx = sc.getContext("2d");
  const gr = sx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#2b7fe0"); gr.addColorStop(.55, "#8fd0ff"); gr.addColorStop(1, "#e8f6ff");
  sx.fillStyle = gr; sx.fillRect(0, 0, 8, 256); const skyT = new THREE.CanvasTexture(sc); skyT.encoding = THREE.sRGBEncoding;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));

  scene.add(new THREE.HemisphereLight(C(0xcfe8ff), C(0x5a7a3a), .75));
  const sun = new THREE.DirectionalLight(C(0xfff1d6), 1.5); sun.position.set(80, 140, 60); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, far: 400 });
  scene.add(sun); scene.add(sun.target);

  // ---- terrain ----
  let canyon = 0; // 0..1 slow erosion
  function height(x, z) {
    let h = 4.8 + 2.2 * Math.sin(x / 23) * Math.cos(z / 29) + 1.4 * Math.sin((x + z) / 13);
    const dv = Math.hypot(x - VOL.x, z - VOL.z);              // volcano
    if (dv < 60) { const t = 1 - dv / 60; h += 52 * t * t; if (dv < 9) h -= (9 - dv) * 1.6; }
    const dm = Math.hypot(x - 110, z + 120);                  // snow mountain
    if (dm < 75) { const t = 1 - dm / 75; h += 70 * t * t; }
    const dr = Math.abs(x - RIVER(z));                         // river canyon
    const w = 9 + 10 * canyon;
    if (dr < w + 10) { const t = Math.max(0, 1 - Math.max(0, dr - w * .4) / (w * .6 + 10)); h = h * (1 - t) + (-3 - 12 * canyon) * t + (h > 6 ? 0 : 0); }
    if (z < -150 || z > 150 || x < -150 || x > 150) h += (Math.max(Math.abs(x), Math.abs(z)) - 150) * .5;
    return h;
  }
  const SZ = 340, SEG = 130;
  const tg = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); tg.rotateX(-Math.PI / 2);
  const cols = new Float32Array(tg.attributes.position.count * 3); tg.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  const cG = C(0x4f9a3a), cG2 = C(0x7cbf4a), cR = C(0x8a7f74), cS = C(0xf6f9ff), cSand = C(0xd9c08a), cLava = C(0x3a2a26), tmp = new THREE.Color();
  function shapeTerrain() {
    const p = tg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = height(x, z); p.setY(i, h);
      const dv = Math.hypot(x - VOL.x, z - VOL.z), dr = Math.abs(x - RIVER(z));
      if (dv < 9) tmp.copy(C(0xff5a10)); else if (dv < 50 && h > 9) tmp.copy(cLava).lerp(cR, Math.pow(dv / 50, 2)); else if (h > 42) tmp.copy(cS); else if (h > 20) tmp.copy(cR);
      else if (dr < 14 + 10 * canyon && h < 3) tmp.copy(cR).lerp(cSand, Math.max(0, Math.min(1, (h + 6) / 9)));
      else tmp.copy(cG).lerp(cG2, (Math.sin(x * .3) * Math.cos(z * .27) + 1) / 2);
      cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
    }
    p.needsUpdate = true; tg.attributes.color.needsUpdate = true; tg.computeVertexNormals();
  }
  shapeTerrain();
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }));
  ground.receiveShadow = true; scene.add(ground);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(SZ, SZ), new THREE.MeshStandardMaterial({ color: C(0x2f8fd8), roughness: .15, metalness: .1, transparent: true, opacity: .82 }));
  water.rotation.x = -Math.PI / 2; water.position.y = .4; scene.add(water);

  // trees (instanced)
  const trunkG = new THREE.CylinderGeometry(.35, .5, 2.4, 6), leafG = new THREE.ConeGeometry(2.2, 5.5, 7);
  const spots = [];
  for (let i = 0; i < 900 && spots.length < 220; i++) {
    const x = (Math.random() - .5) * 280, z = (Math.random() - .5) * 280, h = height(x, z);
    if (h < 2 || h > 16 || Math.abs(x - RIVER(z)) < 26 || PADS.some(p => Math.hypot(p.x - x, p.z - z) < 14) || Math.hypot(x + 15, z - 85) < 26) continue;
    spots.push([x, h, z, .7 + Math.random() * .7]);
  }
  const tr = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: C(0x6b4a2b) }), spots.length);
  const lf = new THREE.InstancedMesh(leafG, new THREE.MeshStandardMaterial({ color: C(0x2f7a3a), roughness: .8, flatShading: true }), spots.length);
  const m4 = new THREE.Matrix4();
  spots.forEach(([x, h, z, s], i) => {
    m4.compose(new THREE.Vector3(x, h + 1.2 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); tr.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(x, h + 4.8 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); lf.setMatrixAt(i, m4);
  });
  tr.castShadow = lf.castShadow = true; scene.add(tr, lf);

  // clouds
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(5 + Math.random() * 4, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 })); b.position.set(k * 6 - 9, Math.random() * 2, Math.random() * 4); g.add(b); }
    g.position.set((Math.random() - .5) * 300, 75 + Math.random() * 25, (Math.random() - .5) * 300); scene.add(g); clouds.push(g);
  }

  // town
  const houses = [];
  const hcol = [0xf2d16b, 0xef8f6b, 0x9fd1f2, 0xf6f1e6, 0xb7e08a];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(), w = 5 + Math.random() * 2, hh = 4 + Math.random() * 4;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, hh, w), new THREE.MeshStandardMaterial({ color: C(hcol[i % 5]), roughness: .7 }));
    body.position.y = hh / 2; const roof = new THREE.Mesh(new THREE.ConeGeometry(w * .8, 3, 4), new THREE.MeshStandardMaterial({ color: C(0xb7412f) }));
    roof.position.y = hh + 1.5; roof.rotation.y = Math.PI / 4; body.castShadow = roof.castShadow = true; g.add(body, roof);
    const x = -15 + (i % 3 - 1) * 11 + (Math.random() - .5) * 2, z = 92 + (Math.floor(i / 3) - 1) * 11;
    g.position.set(x, height(x, z), z); scene.add(g); houses.push({ g, base: g.position.clone(), tilt: 0 });
  }
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 40), new THREE.MeshBasicMaterial({ color: 0x1a120c, transparent: true, opacity: 0 }));
  crack.rotation.x = -Math.PI / 2; crack.rotation.z = .5; crack.position.set(-15, height(-15, 92) + .3, 92); scene.add(crack);

  // cliff house on the river edge (slow erosion prediction)
  const cliffHouse = new THREE.Group();
  { const b = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshStandardMaterial({ color: C(0xf6f1e6) })); b.position.y = 2;
    const r = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.5, 4), new THREE.MeshStandardMaterial({ color: C(0x2f6fb7) })); r.position.y = 5.2; r.rotation.y = Math.PI / 4; b.castShadow = true; cliffHouse.add(b, r); }
  const chz = 30, chx = RIVER(chz) - 26; cliffHouse.position.set(chx, height(chx, chz), chz); scene.add(cliffHouse);

  // boulder for weathering
  const rockG = new THREE.Group(); scene.add(rockG);
  const rockPos = new THREE.Vector3(34, 0, -70); rockPos.y = height(rockPos.x, rockPos.z);
  rockG.position.copy(rockPos);
  const rockMat = new THREE.MeshStandardMaterial({ color: C(0x9a948c), roughness: .9, flatShading: true });
  function setRockStage(stage) {
    while (rockG.children.length) rockG.remove(rockG.children[0]);
    const add = (m) => { m.castShadow = true; rockG.add(m); };
    if (stage === 0) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(6, 1), rockMat); m.position.y = 4.5; m.scale.set(1, .8, 1); add(m); }
    else if (stage === 1) for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 0), rockMat); m.position.set(Math.cos(i * 1.6) * 4, 2.5, Math.sin(i * 1.6) * 4); m.rotation.set(i, i * 2, 0); add(m); }
    else if (stage === 2) for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + Math.random() * .6, 0), rockMat); m.position.set((Math.random() - .5) * 11, .8, (Math.random() - .5) * 11); add(m); }
    else { const pile = new THREE.Mesh(new THREE.ConeGeometry(6, 2.6, 24), new THREE.MeshStandardMaterial({ color: C(stage === 3 ? 0xd9c08a : 0x5a3b22), roughness: 1 })); pile.position.y = 1.2; add(pile);
      if (stage >= 4) for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(.4, 1.6, 5), new THREE.MeshStandardMaterial({ color: C(0x4fc24a) })); s.position.set(Math.cos(i) * 3, 2.6, Math.sin(i) * 3); add(s); } }
  }
  setRockStage(opts.rockStage || 0);

  // landing pads + beacons
  const glow = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const pads = PADS.map(p => {
    const g = new THREE.Group(), y = Math.max(height(p.x, p.z), 1); g.position.set(p.x, y, p.z);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, .5, 40), new THREE.MeshStandardMaterial({ color: C(0x30343c), roughness: .6 }));
    disc.position.y = .25; disc.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, .3, 8, 48), new THREE.MeshBasicMaterial({ color: p.col })); ring.rotation.x = Math.PI / 2; ring.position.y = .6;
    const H = new THREE.Mesh(new THREE.BoxGeometry(1, .1, 5), new THREE.MeshBasicMaterial({ color: 0xffffff })); H.position.y = .55;
    const H2 = H.clone(); H2.rotation.y = Math.PI / 2; H2.scale.z = .5; const H3 = H.clone(); H.position.x = -1.6; H3.position.x = 1.6;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 60, 24, 1, true), new THREE.MeshBasicMaterial({ color: p.col, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 30;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: p.col, transparent: true, depthWrite: false })); halo.scale.set(14, 14, 1); halo.position.y = 3;
    g.add(disc, ring, H, H2, H3, beam, halo); scene.add(g);
    return { ...p, g, beam, ring, y };
  });

  // helicopter
  const heli = new THREE.Group(); scene.add(heli);
  const paint = new THREE.MeshPhysicalMaterial({ color: C(0xff3b4e), roughness: .3, metalness: .2, clearcoat: 1, clearcoatRoughness: .1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: C(0x9fe0ff), roughness: .05, metalness: .1, transparent: true, opacity: .55 });
  const dark = new THREE.MeshStandardMaterial({ color: C(0x22262e), roughness: .5, metalness: .6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 16), paint); body.scale.set(1, .9, 1.45);
  const cab = new THREE.Mesh(new THREE.SphereGeometry(1.7, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass); cab.position.set(0, .4, 1.4); cab.rotation.x = .9;
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(.25, .55, 6, 10), paint); tail.rotation.x = Math.PI / 2; tail.position.set(0, .5, -5);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(.2, 1.8, 1.2), paint); fin.position.set(0, 1.3, -7.6);
  const rotor = new THREE.Group(); rotor.position.y = 2.4;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .6, 10), dark); rotor.add(hub);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.35, .08, 8), dark); b.position.z = 0; b.rotation.y = i * Math.PI / 4 * 2; b.translateZ(4); rotor.add(b); }
  const trotor = new THREE.Group(); trotor.position.set(.35, 1.3, -7.6);
  for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.06, 2.2, .2), dark); b.rotation.x = i * Math.PI / 2; trotor.add(b); }
  const skid = (x) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 5, 8), dark); s.rotation.x = Math.PI / 2; s.position.set(x, -2, .3); return s; };
  heli.add(body, cab, tail, fin, rotor, trotor, skid(-1.4), skid(1.4));
  heli.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // guide arrow
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.6, 12), new THREE.MeshBasicMaterial({ color: 0xffe14a })); arrow.rotation.x = Math.PI / 2;
  const arrowG = new THREE.Group(); arrowG.add(arrow); scene.add(arrowG);

  // particles (lava + smoke + dust)
  const N = 700, pPos = new Float32Array(N * 3), pVel = new Float32Array(N * 3), pLife = new Float32Array(N), pCol = new Float32Array(N * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1.4, map: glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; scene.add(pts); let pi = 0;
  function spawn(x, y, z, vx, vy, vz, col, life) { const i = pi++ % N; pPos.set([x, y, z], i * 3); pVel.set([vx, vy, vz], i * 3); pLife[i] = life; pCol.set([col.r, col.g, col.b], i * 3); }
  const lavaLight = new THREE.PointLight(0xff5a1a, 0, 120); lavaLight.position.set(VOL.x, 60, VOL.z); scene.add(lavaLight);
  const lavaFlow = new THREE.Mesh(new THREE.ConeGeometry(30, 48, 32, 1, true), new THREE.MeshStandardMaterial({ color: C(0xff4a10), emissive: C(0xff3a00), emissiveIntensity: 1.2, roughness: .6, transparent: true, opacity: 0, side: THREE.DoubleSide }));
  lavaFlow.position.set(VOL.x, 30, VOL.z); scene.add(lavaFlow);
  let erupt = 0, rumble = 0, shakeT = 0;

  // ---- input + flight ----
  const keys = {}; const st = { x: 0, z: 30, yaw: Math.PI, alt: 14, landed: false, speed: 0, near: null };
  if (opts.start) Object.assign(st, opts.start);
  const kmap = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
  const onKey = (e, v) => {
    if (!api.flying || e.target.closest && e.target.closest("input,textarea,select")) return;
    if (kmap[e.code]) { keys[kmap[e.code]] = v; e.preventDefault(); }
    if (e.code === "Space" && v && !e.repeat) { e.preventDefault(); opts.onSpace && opts.onSpace(st.near && st.near.id); }
  };
  addEventListener("keydown", e => onKey(e, true)); addEventListener("keyup", e => onKey(e, false));
  const api = {
    flying: true, keys, st, THREE, camera,
    hold(k, v) { keys[k] = v; },
    land(id) { const p = pads.find(q => q.id === id); if (p) { st.landed = true; st.tx = p.x; st.tz = p.z; } },
    takeOff() { st.landed = false; },
    erupt() { erupt = 6; lavaFlow.material.opacity = Math.max(lavaFlow.material.opacity, .05); },
    shake(n) { rumble = Math.max(rumble, n); },
    quakeDamage(level) { houses.forEach((h, i) => { h.tilt = level >= 1 && i % 3 === 0 ? .55 : level >= 1 && i % 4 === 1 ? .2 : 0; }); crack.material.opacity = level >= 1 ? .85 : 0; },
    setCanyon(v) { canyon = v; shapeTerrain(); const h = height(chx, chz); cliffHouse.position.y = h; cliffHouse.rotation.z = v > .85 ? -.9 : 0; },
    setRock(s) { setRockStage(s); for (let i = 0; i < 40; i++) spawn(rockPos.x, rockPos.y + 4, rockPos.z, (Math.random() - .5) * 18, Math.random() * 14, (Math.random() - .5) * 18, C(0xc8bfae), 1.2); },
    rain() { for (let i = 0; i < 80; i++) spawn(rockPos.x + (Math.random() - .5) * 16, rockPos.y + 20, rockPos.z + (Math.random() - .5) * 16, 0, -30, 0, C(0x7fc8ff), .7); },
    target: null, padsDone: {},
    resize() { const r = host.getBoundingClientRect(); const w = Math.max(200, r.width), h = Math.max(200, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
  };
  addEventListener("resize", () => api.resize()); api.resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => api.resize()).observe(host);

  const camPos = new THREE.Vector3(st.x, 40, st.z + 40), camLook = new THREE.Vector3();
  let last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    const red = opts.reduced();
    // flight
    if (!st.landed && api.flying) {
      const acc = (keys.f ? 1 : 0) - (keys.b ? .6 : 0);
      st.speed += (acc * 34 - st.speed) * Math.min(1, dt * 2);
      st.yaw += ((keys.l ? 1 : 0) - (keys.r ? 1 : 0)) * dt * 1.9;
      st.x += Math.sin(st.yaw) * st.speed * dt; st.z += Math.cos(st.yaw) * st.speed * dt;
      st.x = Math.max(-140, Math.min(140, st.x)); st.z = Math.max(-140, Math.min(140, st.z));
      const ground = Math.max(height(st.x, st.z), .5); st.alt += ((ground + 14) - st.alt) * Math.min(1, dt * 2.5);
    } else if (st.landed) {
      st.speed *= .9; st.x += (st.tx - st.x) * Math.min(1, dt * 3); st.z += (st.tz - st.z) * Math.min(1, dt * 3);
      const ground = Math.max(height(st.x, st.z), 1) + 2.6; st.alt += (ground - st.alt) * Math.min(1, dt * 3);
    }
    heli.position.set(st.x, st.alt + (st.landed ? 0 : Math.sin(t * 2) * .25), st.z);
    heli.rotation.set(-st.speed * .006 * (red ? 0 : 1), st.yaw, ((keys.r ? 1 : 0) - (keys.l ? 1 : 0)) * .18 * (red ? 0 : 1), "YXZ");
    rotor.rotation.y += dt * (st.landed ? 8 : 26); trotor.rotation.x += dt * 30;
    // nearest pad
    st.near = null; let best = 12;
    pads.forEach(p => { const d = Math.hypot(p.x - st.x, p.z - st.z); if (d < best) { best = d; st.near = p; }
      p.ring.rotation.z += dt; p.beam.material.opacity = api.padsDone[p.id] ? .05 : .11 + (red ? 0 : .05 * Math.sin(t * 2)); });
    opts.onNear && opts.onNear(st.near ? st.near.id : null, st.landed);
    // guide arrow
    const tgt = pads.find(p => p.id === api.target);
    arrowG.visible = !!tgt && !st.landed;
    if (tgt) { arrowG.position.set(st.x, st.alt + 5, st.z); arrowG.lookAt(tgt.x, st.alt + 5, tgt.z); arrow.position.z = 2 + (red ? 0 : Math.sin(t * 4) * .4); }
    // camera
    const lp = st.landed && pads.find(p => Math.hypot(p.x - st.tx, p.z - st.tz) < 1);
    let want, lookAt;
    if (lp && lp.look) { const L = new THREE.Vector3(...lp.look), d = new THREE.Vector3(lp.x - L.x, 0, lp.z - L.z).normalize();
      want = new THREE.Vector3(lp.x + d.x * (lp.dist * .5), st.alt + lp.dist * .4, lp.z + d.z * (lp.dist * .5));
      const right = new THREE.Vector3(-d.z, 0, d.x), wide = camera.aspect > 1.1 ? lp.dist * .35 : 0; lookAt = L.clone().addScaledVector(right, -wide); }
    else { want = new THREE.Vector3(st.x - Math.sin(st.yaw) * 24, st.alt + 11, st.z - Math.cos(st.yaw) * 24);
      lookAt = new THREE.Vector3(st.x + Math.sin(st.yaw) * 10, st.alt, st.z + Math.cos(st.yaw) * 10); }
    want.y = Math.max(want.y, height(want.x, want.z) + 4);
    camPos.lerp(want, Math.min(1, dt * 2.6)); camera.position.copy(camPos);
    camLook.lerp(lookAt, Math.min(1, dt * 3));
    if (rumble > 0 && !red) { camera.position.x += (Math.random() - .5) * rumble; camera.position.y += (Math.random() - .5) * rumble; }
    camera.lookAt(camLook);
    rumble = Math.max(0, rumble - dt * 1.5);
    // houses wobble during rumble
    houses.forEach(h => { h.g.rotation.z += ((h.tilt) - h.g.rotation.z) * dt * 2; if (rumble > .2 && !red) { h.g.position.x = h.base.x + (Math.random() - .5) * rumble * .5; } else h.g.position.x = h.base.x; });
    // volcano
    if (erupt > 0) { erupt -= dt; lavaLight.intensity = 2.5 + Math.random();
      lavaFlow.material.opacity = Math.min(.85, lavaFlow.material.opacity + dt * .2);
      for (let i = 0; i < (red ? 2 : 8); i++) { const a = Math.random() * 6.28, s = 4 + Math.random() * 8;
        spawn(VOL.x, 46, VOL.z, Math.cos(a) * s, 22 + Math.random() * 18, Math.sin(a) * s, C(Math.random() < .7 ? 0xff6a1a : 0xffd04a), 2.2);
        if (Math.random() < .4) spawn(VOL.x, 50, VOL.z, (Math.random() - .5) * 3, 10, (Math.random() - .5) * 3, C(0x555555), 4); }
      if (!red) rumble = Math.max(rumble, .5);
    } else lavaLight.intensity *= .97;
    // particles
    for (let i = 0; i < N; i++) { if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue; }
      pLife[i] -= dt; pVel[i * 3 + 1] -= (pCol[i * 3] === pCol[i * 3 + 1] ? -2 : 25) * dt;
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; }
    pg.attributes.position.needsUpdate = true;
    clouds.forEach((c, i) => { c.position.x += dt * (1.5 + i % 3); if (c.position.x > 170) c.position.x = -170; });
    water.position.y = .4 - 12 * canyon * .9 + Math.sin(t) * .1;
    sun.position.set(st.x + 80, 140, st.z + 60); sun.target.position.set(st.x, 0, st.z);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return api;
}
