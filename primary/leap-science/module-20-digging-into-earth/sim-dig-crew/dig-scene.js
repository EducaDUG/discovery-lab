/* Dig Crew - 3D quarry valley + digger. The scene only shows things; dig-ui.js owns all progress.
   Built in code (no downloads). Arrows / WASD drive, Space = stop at a site sign. */
import { loadThree } from "../../../../engine/game/assets.js?v=22";

export const SITES = [
  { id: "rocks", x: -48, z: -30, col: 0xff7a2a, look: [-70, 6, -52], dist: 44 },
  { id: "soil", x: 40, z: -20, col: 0x8a5a2b, look: [56, 2, -40], dist: 40 },
  { id: "hill", x: 0, z: 46, col: 0x3fbf5a, look: [0, 10, 82], dist: 62 },
];
const COVER_COL = { bare: 0x8a5a36, grass: 0x4caf3c, wall: 0x9a9a9a, straw: 0xe8c66a };

export async function initScene(host, opts) {
  let THREE;
  try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true }); } catch { return null; }
  if (!renderer.getContext()) return null;
  host.prepend(cvs); cvs.className = "em-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D quarry");
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(C(0xf3dfc0), 110, 300);
  const camera = new THREE.PerspectiveCamera(55, 1, .5, 900);
  const sc = document.createElement("canvas"); sc.width = 8; sc.height = 256; const sx = sc.getContext("2d");
  const gr = sx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#3d8ce0"); gr.addColorStop(.6, "#a9d8ff"); gr.addColorStop(1, "#fbe7c8");
  sx.fillStyle = gr; sx.fillRect(0, 0, 8, 256); const skyT = new THREE.CanvasTexture(sc); skyT.encoding = THREE.sRGBEncoding;
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })));
  scene.add(new THREE.HemisphereLight(C(0xdcecff), C(0x7a5a3a), .75));
  const sun = new THREE.DirectionalLight(C(0xfff0d6), 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, far: 400 }); scene.add(sun, sun.target);

  // terrain: quarry bowl in the middle, cliffs with rock layers round the edge, a hill to the north
  function height(x, z) {
    let h = 1.5 + 1.2 * Math.sin(x / 19) * Math.cos(z / 23);
    const r = Math.hypot(x * .9, z + 5);
    if (r > 95) h += Math.min(38, (r - 95) * 1.4);                   // quarry walls
    const dh = Math.hypot(x, z - 88); if (dh < 55) h += 26 * Math.pow(1 - dh / 55, 1.6); // test hill
    return h;
  }
  const SZ = 320, SEG = 140, tg = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); tg.rotateX(-Math.PI / 2);
  const cols = new Float32Array(tg.attributes.position.count * 3), p = tg.attributes.position, tmp = new THREE.Color();
  const bands = [0xc9895a, 0xe0b27a, 0xb5653f, 0xd9a066, 0x9a5a3a, 0xe8c493].map(C);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = height(x, z); p.setY(i, h);
    const dh = Math.hypot(x, z - 88);
    if (h > 6 && dh > 55) tmp.copy(bands[Math.floor(h / 4.5) % bands.length]);        // striped rock layers
    else if (dh < 55 && h > 3) tmp.copy(C(0x5aa03a)).lerp(C(0x86c45a), Math.random() * .4);
    else tmp.copy(C(0xd7b38a)).lerp(C(0xc59a6e), (Math.sin(x * .2) * Math.cos(z * .25) + 1) / 2);
    cols.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  tg.setAttribute("color", new THREE.BufferAttribute(cols, 3)); tg.computeVertexNormals();
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }));
  ground.receiveShadow = true; scene.add(ground);

  // scattered boulders + trees on the rim
  const rockMat = new THREE.MeshStandardMaterial({ color: C(0xa99a88), roughness: .9, flatShading: true });
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = 20 + Math.random() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r - 5;
    if (SITES.some(s => Math.hypot(s.x - x, s.z - z) < 14) || Math.hypot(x, z - 88) < 50) continue;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.8 + Math.random() * 2.2, 0), rockMat); m.position.set(x, height(x, z) + .6, z); m.rotation.set(a, a * 2, 0); m.castShadow = true; scene.add(m); }
  const leafM = new THREE.MeshStandardMaterial({ color: C(0x2f7a3a), flatShading: true }), trunkM = new THREE.MeshStandardMaterial({ color: C(0x6b4a2b) });
  for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, r = 108 + Math.random() * 40, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(.4, .5, 3, 6), trunkM), l = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6, 7), leafM);
    t.position.y = 1.5; l.position.y = 5.5; g.add(t, l); g.position.set(x, height(x, z), z); g.traverse(o => o.castShadow = true); scene.add(g); }

  // village at the foot of the hill (what the erosion test protects)
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(), w = 4 + Math.random();
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 4, w), new THREE.MeshStandardMaterial({ color: C([0xf2d16b, 0x9fd1f2, 0xf6f1e6, 0xef8f6b, 0xb7e08a][i]) }));
    const r = new THREE.Mesh(new THREE.ConeGeometry(w * .8, 2.6, 4), new THREE.MeshStandardMaterial({ color: C(0xb7412f) })); b.position.y = 2; r.position.y = 5.3; r.rotation.y = Math.PI / 4;
    g.add(b, r); const x = -40 + i * 9 + (i > 2 ? 46 : 0), z = 50; g.position.set(x, height(x, z), z); g.traverse(o => o.castShadow = true); scene.add(g); }

  // ---- rock lab props: table, water tub, rock specimen ----
  const lab = new THREE.Group(); const L0 = SITES[0]; lab.position.set(L0.x - 14, height(L0.x - 14, L0.z - 14), L0.z - 14); scene.add(lab);
  const table = new THREE.Mesh(new THREE.BoxGeometry(10, .6, 5), new THREE.MeshStandardMaterial({ color: C(0x8a5a36) })); table.position.y = 3; lab.add(table);
  for (const [lx, lz] of [[-4.5, -2], [4.5, -2], [-4.5, 2], [4.5, 2]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.5, 3, .5), table.material); leg.position.set(lx, 1.5, lz); lab.add(leg); }
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.7, 2.2, 28, 1, true), new THREE.MeshPhysicalMaterial({ color: C(0xbfe6ff), transparent: true, opacity: .35, roughness: .05, side: THREE.DoubleSide }));
  tub.position.set(2.5, 4.4, 0); lab.add(tub);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.65, 1.7, 28), new THREE.MeshStandardMaterial({ color: C(0x2f8fd8), transparent: true, opacity: .55 })); water.position.set(2.5, 4.15, 0); lab.add(water);
  const specimen = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: C(0x999999), roughness: .9, flatShading: true }));
  specimen.position.set(-2.5, 4.2, 0); specimen.castShadow = true; lab.add(specimen);
  let specTarget = new THREE.Vector3(-2.5, 4.2, 0), specBob = false;

  // ---- soil lab: three soil heaps and three funnels with water drops ----
  const soilG = new THREE.Group(); const S0 = SITES[1]; soilG.position.set(S0.x + 14, height(S0.x + 14, S0.z - 16), S0.z - 16); scene.add(soilG);
  const SOILS = [["sand", 0xe4c58a, -6], ["clay", 0xc06a3f, 0], ["loam", 0x3a2a1c, 6]];
  const cups = {};
  SOILS.forEach(([id, col, x]) => {
    const heap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.4, 20), new THREE.MeshStandardMaterial({ color: C(col), roughness: 1 })); heap.position.set(x, 4.8, 0); heap.rotation.x = Math.PI; heap.scale.y = .8;
    const fun = new THREE.Mesh(new THREE.CylinderGeometry(2.6, .4, 2.8, 20, 1, true), new THREE.MeshStandardMaterial({ color: C(0xdddddd), side: THREE.DoubleSide, metalness: .3 })); fun.position.set(x, 5, 0);
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3, 20, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: .3, side: THREE.DoubleSide }));
    jar.position.set(x, 1.6, 0);
    const wat = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 1, 20), new THREE.MeshStandardMaterial({ color: C(0x3a9ae0), transparent: true, opacity: .7 })); wat.position.set(x, .15, 0); wat.scale.y = .01;
    heap.castShadow = fun.castShadow = true; soilG.add(heap, fun, jar, wat); cups[id] = { wat, level: 0, target: 0, x };
  });

  // ---- hill test plots ----
  const plots = [];
  const H0 = { x: 0, z: 82 };
  for (let i = 0; i < 4; i++) {
    const x = -15 + i * 10, z = H0.z - 4, y = height(x, z);
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.x = -.35; scene.add(g);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(7, .8, 10), new THREE.MeshStandardMaterial({ color: C(COVER_COL.bare), roughness: 1 })); bed.position.y = .4; bed.receiveShadow = true; g.add(bed);
    const cover = new THREE.Group(); g.add(cover);
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.1, 2.4, 18, 1, true), new THREE.MeshStandardMaterial({ color: C(0x3a7bd5), side: THREE.DoubleSide }));
    const bx = x, bz = z - 9; bucket.position.set(bx, height(bx, bz) + 1.2, bz); scene.add(bucket);
    const mud = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.1, 1, 18), new THREE.MeshStandardMaterial({ color: C(0x6b4423) })); mud.position.set(bx, height(bx, bz) + .1, bz); mud.scale.y = .01; scene.add(mud);
    plots.push({ g, bed, cover, mud, mudLevel: 0, mudTarget: 0, base: height(bx, bz), bx, bz });
  }
  function setCover(i, kind) {
    const P = plots[i]; while (P.cover.children.length) P.cover.remove(P.cover.children[0]);
    if (!kind || kind === "bare") return;
    if (kind === "grass") for (let k = 0; k < 60; k++) { const b = new THREE.Mesh(new THREE.ConeGeometry(.18, 1 + Math.random() * .6, 4), new THREE.MeshStandardMaterial({ color: C(0x3fae3a) })); b.position.set((Math.random() - .5) * 6.4, 1.1, (Math.random() - .5) * 9.4); P.cover.add(b); }
    if (kind === "straw") for (let k = 0; k < 40; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.15, .1, 1.6), new THREE.MeshStandardMaterial({ color: C(COVER_COL.straw) })); s.position.set((Math.random() - .5) * 6.4, .88, (Math.random() - .5) * 9.4); s.rotation.y = Math.random() * 3; P.cover.add(s); }
    if (kind === "wall") for (let k = 0; k < 3; k++) for (let j = 0; j < 7; j++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 0), rockMat); s.position.set(-3 + j, 1.1, -4.4 + k * .9); P.cover.add(s); }
    P.cover.traverse(o => o.castShadow = true);
  }

  // site signs
  const glow = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const pads = SITES.map(s => {
    const g = new THREE.Group(), y = height(s.x, s.z); g.position.set(s.x, y, s.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5, .35, 8, 48), new THREE.MeshBasicMaterial({ color: s.col })); ring.rotation.x = Math.PI / 2; ring.position.y = .5;
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.6, 12), new THREE.MeshStandardMaterial({ color: C(0xff6a1a) }));
    const cones = [0, 1, 2, 3].map(k => { const c = cone1.clone(); c.position.set(Math.cos(k * 1.57) * 6, .8, Math.sin(k * 1.57) * 6); return c; });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 50, 24, 1, true), new THREE.MeshBasicMaterial({ color: s.col, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 25;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: s.col, transparent: true, depthWrite: false })); halo.scale.set(12, 12, 1); halo.position.y = 2;
    g.add(ring, beam, halo, ...cones); scene.add(g); return { ...s, g, ring, beam };
  });

  // ---- the digger ----
  const dig = new THREE.Group(); scene.add(dig);
  const yel = new THREE.MeshPhysicalMaterial({ color: C(0xffc21a), roughness: .35, metalness: .2, clearcoat: .8 });
  const dark = new THREE.MeshStandardMaterial({ color: C(0x25282e), roughness: .7, metalness: .4 });
  const glass = new THREE.MeshPhysicalMaterial({ color: C(0x9fe0ff), roughness: .05, transparent: true, opacity: .5 });
  const trackL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 6), dark), trackR = trackL.clone(); trackL.position.set(-1.9, .7, 0); trackR.position.set(1.9, .7, 0);
  const upper = new THREE.Group(); upper.position.y = 1.5;
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 4), yel); body.position.y = .9;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), glass); cab.position.set(-.8, 2.6, .7);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2, .2, 2), yel); roof.position.set(-.8, 3.55, .7);
  const boom = new THREE.Group(); boom.position.set(.8, 1.6, 1.6); upper.add(body, cab, roof, boom);
  const arm1 = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, 4.5), yel); arm1.position.z = 2.2; boom.add(arm1);
  const elbow = new THREE.Group(); elbow.position.z = 4.4; boom.add(elbow);
  const arm2 = new THREE.Mesh(new THREE.BoxGeometry(.5, 3.2, .5), yel); arm2.position.y = -1.5; elbow.add(arm2);
  const bucket = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1, 1.2), dark); bucket.position.set(0, -3.2, .4); elbow.add(bucket);
  const load = new THREE.Mesh(new THREE.SphereGeometry(.7, 10, 8), new THREE.MeshStandardMaterial({ color: C(0x8a5a36), roughness: 1 })); load.position.set(0, -2.7, .4); load.visible = false; elbow.add(load);
  dig.add(trackL, trackR, upper); dig.traverse(o => { if (o.isMesh) o.castShadow = true; });
  boom.rotation.x = -.35; elbow.rotation.x = .9;
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.6, 12), new THREE.MeshBasicMaterial({ color: 0xffe14a })); arrow.rotation.x = Math.PI / 2;
  const arrowG = new THREE.Group(); arrowG.add(arrow); scene.add(arrowG);

  // particles: dust, water, rain
  const N = 900, pPos = new Float32Array(N * 3), pVel = new Float32Array(N * 3), pLife = new Float32Array(N), pCol = new Float32Array(N * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .9, map: glow, vertexColors: true, transparent: true, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  let pi = 0; const spawn = (x, y, z, vx, vy, vz, col, life) => { const i = pi++ % N; pPos.set([x, y, z], i * 3); pVel.set([vx, vy, vz], i * 3); pLife[i] = life; pCol.set([col.r, col.g, col.b], i * 3); };
  let raining = 0, digT = 0, rumble = 0;
  const pourAt = [];

  const keys = {}; const st = { x: 0, z: 10, yaw: Math.PI, speed: 0, landed: false, near: null };
  const kmap = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" };
  const onKey = (e, v) => {
    if (!api.driving || (e.target.closest && e.target.closest("input,textarea,select"))) return;
    if (kmap[e.code]) { keys[kmap[e.code]] = v; e.preventDefault(); }
    if (e.code === "Space" && v && !e.repeat) { e.preventDefault(); opts.onSpace && opts.onSpace(st.near && st.near.id); }
  };
  addEventListener("keydown", e => onKey(e, true)); addEventListener("keyup", e => onKey(e, false));
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const api = {
    driving: true, st, camera, target: null, done: {},
    hold(k, v) { keys[k] = v; },
    park(id) { const s = pads.find(q => q.id === id); if (s) { st.landed = true; st.tx = s.x; st.tz = s.z; Object.keys(keys).forEach(k => keys[k] = false); } },
    leave() { st.landed = false; },
    digUp(color) { digT = 1.6; load.material.color = C(color); rumble = .4; },
    showRock(color, rough) { specimen.material.color = C(color); specimen.material.roughness = rough ?? .9; specTarget.set(-2.5, 4.2, 0); specBob = false; specimen.scale.setScalar(1);
      for (let i = 0; i < 25; i++) spawn(lab.position.x - 2.5, lab.position.y + 4.5, lab.position.z, (Math.random() - .5) * 6, Math.random() * 6, (Math.random() - .5) * 6, C(0xd8c4a0), .8); },
    dunk(floats) { specTarget.set(2.5, floats ? 4.95 : 3.6, 0); specBob = floats;
      for (let i = 0; i < 40; i++) spawn(lab.position.x + 2.5, lab.position.y + 5, lab.position.z, (Math.random() - .5) * 5, 4 + Math.random() * 5, (Math.random() - .5) * 5, C(0x8fd0ff), .9); },
    scratch() { rumble = .25; for (let i = 0; i < 20; i++) spawn(lab.position.x - 2.5, lab.position.y + 4.5, lab.position.z + 1, (Math.random() - .5) * 4, Math.random() * 4, 2, C(0xfff2c0), .5); },
    pour(id, cupsN) { const c = cups[id]; c.target = cupsN / 10; pourAt.push({ id, t: 1.4 }); },
    resetCups() { Object.values(cups).forEach(c => { c.target = 0; }); },
    setCover, rain(amounts) { raining = 4; plots.forEach((P, i) => P.mudTarget = amounts[i] / 10); },
    resetPlots() { plots.forEach((P, i) => { P.mudTarget = 0; setCover(i, null); }); },
    resize() { const r = host.getBoundingClientRect(); const w = Math.max(200, r.width), h = Math.max(200, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
  };
  addEventListener("resize", () => api.resize()); api.resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => api.resize()).observe(host);

  const camPos = v3(0, 30, 40), camLook = v3();
  let last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; const red = opts.reduced();
    if (!st.landed && api.driving) {
      const acc = (keys.f ? 1 : 0) - (keys.b ? .6 : 0);
      st.speed += (acc * 22 - st.speed) * Math.min(1, dt * 2.5); st.yaw += ((keys.l ? 1 : 0) - (keys.r ? 1 : 0)) * dt * 1.7;
      const nx = st.x + Math.sin(st.yaw) * st.speed * dt, nz = st.z + Math.cos(st.yaw) * st.speed * dt;
      if (Math.hypot(nx * .9, nz + 5) < 92 && Math.hypot(nx, nz - 88) > 40) { st.x = nx; st.z = nz; } else st.speed *= .3;
    } else if (st.landed) { st.speed *= .8; st.x += (st.tx - st.x) * Math.min(1, dt * 3); st.z += (st.tz - st.z) * Math.min(1, dt * 3); }
    dig.position.set(st.x, height(st.x, st.z), st.z); dig.rotation.y = st.yaw;
    upper.position.y = 1.5 + (Math.abs(st.speed) > 1 && !red ? Math.sin(t * 20) * .05 : 0);
    // dig animation
    if (digT > 0) { digT -= dt; const k = 1 - digT / 1.6; boom.rotation.x = -.35 + Math.sin(k * Math.PI) * .55; elbow.rotation.x = .9 - Math.sin(k * Math.PI) * .9; load.visible = k > .45;
      if (k > .3 && k < .5 && !red) for (let i = 0; i < 4; i++) spawn(st.x + Math.sin(st.yaw) * 6, height(st.x, st.z) + .5, st.z + Math.cos(st.yaw) * 6, (Math.random() - .5) * 6, Math.random() * 5, (Math.random() - .5) * 6, C(0xc8a27a), 1); }
    else { boom.rotation.x += (-.35 - boom.rotation.x) * dt * 3; elbow.rotation.x += (.9 - elbow.rotation.x) * dt * 3; }
    // near site
    st.near = null; let best = 11;
    pads.forEach(s => { const d = Math.hypot(s.x - st.x, s.z - st.z); if (d < best) { best = d; st.near = s; } s.ring.rotation.z += dt; s.beam.material.opacity = api.done[s.id] ? .04 : .1 + (red ? 0 : .05 * Math.sin(t * 2)); });
    opts.onNear && opts.onNear(st.near ? st.near.id : null, st.landed);
    const tgt = pads.find(s => s.id === api.target); arrowG.visible = !!tgt && !st.landed;
    if (tgt) { const y = height(st.x, st.z) + 8; arrowG.position.set(st.x, y, st.z); arrowG.lookAt(tgt.x, y, tgt.z); arrow.position.z = 2 + (red ? 0 : Math.sin(t * 4) * .4); }
    // specimen + cups + mud
    specimen.position.lerp(specTarget, Math.min(1, dt * 3)); if (specBob && !red) specimen.position.y = specTarget.y + Math.sin(t * 2.5) * .12; specimen.rotation.y += dt * .5;
    Object.values(cups).forEach(c => { c.level += (c.target - c.level) * dt * .9; c.wat.scale.y = Math.max(.01, c.level * 2.6); c.wat.position.y = .15 + c.level * 1.3; });
    for (const pa of pourAt) { pa.t -= dt; const c = cups[pa.id]; if (pa.t > 0) for (let i = 0; i < (red ? 1 : 3); i++) spawn(soilG.position.x + c.x + (Math.random() - .5) * 3, soilG.position.y + 8.5, soilG.position.z + (Math.random() - .5) * 2, 0, -6, 0, C(0x7fc8ff), .6); }
    if (raining > 0) { raining -= dt; for (let i = 0; i < (red ? 4 : 18); i++) spawn((Math.random() - .5) * 46, height(0, 80) + 20, 78 + (Math.random() - .5) * 14, 0, -28, 0, C(0x9fd4ff), .8); }
    plots.forEach(P => { P.mudLevel += (P.mudTarget - P.mudLevel) * dt * (raining > 0 ? .6 : 1.2); P.mud.scale.y = Math.max(.01, P.mudLevel * 2.2); P.mud.position.y = P.base + .1 + P.mudLevel * 1.1;
      if (raining > 0 && P.mudTarget > .2 && !red && Math.random() < P.mudTarget) spawn(P.bx + (Math.random() - .5) * 4, P.base + 3, P.bz + 4, 0, -2, -4, C(0x7a4a28), 1); });
    for (let i = 0; i < N; i++) { if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue; } pLife[i] -= dt; pVel[i * 3 + 1] -= 12 * dt;
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    // camera
    const lp = st.landed && pads.find(s => Math.hypot(s.x - st.tx, s.z - st.tz) < 1);
    let want, lookAt;
    if (lp) { const Lk = v3(...lp.look), d = v3(lp.x - Lk.x, 0, lp.z - Lk.z).normalize();
      want = v3(lp.x + d.x * lp.dist * .5, height(lp.x, lp.z) + lp.dist * .42, lp.z + d.z * lp.dist * .5);
      const right = v3(-d.z, 0, d.x), wide = camera.aspect > 1.1 ? lp.dist * .3 : 0; lookAt = Lk.clone().addScaledVector(right, -wide); }
    else { const gy = height(st.x, st.z); want = v3(st.x - Math.sin(st.yaw) * 18, gy + 10, st.z - Math.cos(st.yaw) * 18); lookAt = v3(st.x + Math.sin(st.yaw) * 8, gy + 2, st.z + Math.cos(st.yaw) * 8); }
    want.y = Math.max(want.y, height(want.x, want.z) + 3);
    camPos.lerp(want, Math.min(1, dt * 2.6)); camera.position.copy(camPos);
    if (rumble > 0 && !red) { camera.position.x += (Math.random() - .5) * rumble; camera.position.y += (Math.random() - .5) * rumble; } rumble = Math.max(0, rumble - dt);
    camLook.lerp(lookAt, Math.min(1, dt * 3)); camera.lookAt(camLook);
    sun.position.set(st.x + 70, 130, st.z + 50); sun.target.position.set(st.x, 0, st.z);
    renderer.render(scene, camera); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return api;
}
