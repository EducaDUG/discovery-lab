/* Nature Positive - the living 3D valley (Three.js). Reads the simulation state; never changes it. */
import { N, T } from "./np-data.js?v=1";
import { idx, around, nb4, riverX, habitatValue, isWild, patches } from "./np-sim.js?v=1";

const H = 0.5;                                   // height of one terrace step
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
const hash = (x, y, k = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, k) => a + (b - a) * k;

export function createScene(host, cb = {}) {
  const THREE = window.THREE;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); }
  catch (e) { return create2D(host, cb); }
  host.append(canvas);
  let low = !!cb.low;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const C = (h) => new THREE.Color(h).convertSRGBToLinear();
  const std = (h, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(h), roughness: 0.85, metalness: 0 }, o));

  const scene = new THREE.Scene();
  scene.background = C(0x9fd0e8);
  scene.fog = new THREE.Fog(C(0xb9d9e6), 62, 130);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 320);
  const hemi = new THREE.HemisphereLight(C(0xcfe8ff), C(0x50683a), 0.85); scene.add(hemi);
  const sun = new THREE.DirectionalLight(C(0xfff0d2), 2.1);
  sun.position.set(-22, 30, 14); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0xffffff, 0.12));

  const W = (i) => i % N - N / 2 + 0.5, Z = (i) => Math.floor(i / N) - N / 2 + 0.5;
  let S = null;
  const groundY = (i) => { const k = S.tiles[i]; return k.t === T.RIVER ? -0.34 : k.h * H + (k.t === T.WETLAND ? -0.12 : 0); };

  /* ---------- textures ---------- */
  const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
  const speck = (g, w, h, n, cols, s0 = 1, s1 = 3) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; const s = s0 + Math.random() * (s1 - s0); g.fillRect(Math.random() * w, Math.random() * h, s, s); } };
  const wood = tex(128, 128, (g, w, h) => { g.fillStyle = "#8a6038"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = y % 32 ? "#7a5330" : "#946a40"; g.fillRect(0, y, w, 14); g.fillStyle = "#4e331d"; g.fillRect(0, y + 14, w, 2); } speck(g, w, h, 500, ["#6b4526", "#a57a4c"]); });
  const plaster = tex(128, 128, (g, w, h) => { g.fillStyle = "#e9dcc0"; g.fillRect(0, 0, w, h); speck(g, w, h, 900, ["#ded0b0", "#f4ead3"]); g.strokeStyle = "#5e3f26"; g.lineWidth = 8; g.strokeRect(2, 2, w - 4, h - 4); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h); g.lineTo(w / 2, h / 2); g.lineTo(w, h); g.stroke(); });
  const tiles_ = (base, dark, lite) => tex(128, 128, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 14) for (let x = (y / 14) % 2 ? -8 : 0; x < w; x += 16) { g.fillStyle = Math.random() > 0.5 ? base : lite; g.fillRect(x + 1, y + 1, 14, 12); g.fillStyle = dark; g.fillRect(x, y + 12, 16, 3); } });
  const roofRed = tiles_("#b0502f", "#6e2c18", "#c4643c"), roofBrown = tiles_("#7b5534", "#43291a", "#93683f"), roofSlate = tiles_("#4f6472", "#2b3a44", "#627a89"), thatch = tex(128, 128, (g, w, h) => { g.fillStyle = "#c29c4e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.strokeStyle = ["#a98539", "#d8b566", "#8d6c2b"][i % 3]; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 3 - 1.5, y + 9); g.stroke(); } });
  const glow = tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const M = {
    wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.9 }), plaster: new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.95 }),
    red: new THREE.MeshStandardMaterial({ map: roofRed, roughness: 0.8 }), brown: new THREE.MeshStandardMaterial({ map: roofBrown, roughness: 0.85 }), slate: new THREE.MeshStandardMaterial({ map: roofSlate, roughness: 0.6 }), thatch: new THREE.MeshStandardMaterial({ map: thatch, roughness: 1 }),
    stone: std(0x9a968c), dstone: std(0x6d6a63), clay: std(0xb4603a), brick: std(0xa8503a), iron: std(0x596068, { metalness: 0.7, roughness: 0.4 }), white: std(0xf2efe6), dark: std(0x2f2a26), glass: new THREE.MeshPhysicalMaterial({ color: C(0xbfe8ff), transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, depthWrite: false }),
    win: std(0x3b4a57, { emissive: C(0xffc766), emissiveIntensity: 0.55 }), leaf: std(0x4f8a34), crop: std(0xd8b443), hay: std(0xd9b95a), red2: std(0xc23b2e), yellow: std(0xe9b737), blue: std(0x2f7bb5), green: std(0x3d8a55),
  };

  /* ---------- merged low-poly geometry ---------- */
  function merge(parts) {
    let n = 0; const list = parts.map(([g, col, m]) => { const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); n += q.attributes.position.count; return [q, col]; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
    for (const [q, c] of list) { pos.set(q.attributes.position.array, o); nor.set(q.attributes.normal.array, o); const cc = C(c); for (let i = 0; i < q.attributes.position.count; i++) { const sh = 0.86 + hash(i, o, 3) * 0.28; col.set([cc.r * sh, cc.g * sh, cc.b * sh], o + i * 3); } o += q.attributes.position.count * 3; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g;
  }
  const at = (x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), new THREE.Vector3(sx, sy, sz));
  const cyl = (a, b, h, s = 6) => new THREE.CylinderGeometry(a, b, h, s);
  const cone = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s);
  const blob = (r) => new THREE.IcosahedronGeometry(r, 0);
  const G = {
    pine: merge([[cyl(0.04, 0.06, 0.3), 0x6a4a2c, at(0, 0.15, 0)], [cone(0.3, 0.45), 0x2e6a3c, at(0, 0.42, 0)], [cone(0.23, 0.4), 0x35784a, at(0, 0.66, 0)], [cone(0.15, 0.34), 0x468a54, at(0, 0.9, 0)]]),
    oak: merge([[cyl(0.05, 0.08, 0.4), 0x6d4c2e, at(0, 0.2, 0)], [blob(0.27), 0x5a9a37, at(0, 0.56, 0)], [blob(0.2), 0x6fb043, at(0.17, 0.68, 0.05)], [blob(0.19), 0x4d8a31, at(-0.16, 0.66, -0.08)], [blob(0.15), 0x7cbc4c, at(0, 0.83, 0.06)]]),
    ancient: merge([[cyl(0.09, 0.17, 0.62, 7), 0x54391f, at(0, 0.31, 0)], [cyl(0.035, 0.05, 0.4), 0x54391f, at(0.18, 0.62, 0, 1, 1, 1, -0.8)], [cyl(0.035, 0.05, 0.4), 0x54391f, at(-0.18, 0.6, 0.05, 1, 1, 1, 0.85)], [blob(0.36), 0x2f6b2a, at(0, 0.92, 0)], [blob(0.29), 0x3d7d2f, at(0.34, 0.8, 0.12)], [blob(0.29), 0x286024, at(-0.33, 0.83, -0.1)], [blob(0.24), 0x4d8f38, at(0.08, 1.18, -0.05)], [blob(0.2), 0x3d7d2f, at(-0.06, 0.82, 0.34)]]),
    birch: merge([[cyl(0.025, 0.035, 0.5), 0xe4e0d2, at(0, 0.25, 0)], [blob(0.18), 0x93bf4d, at(0, 0.56, 0, 1, 1.4, 1)], [blob(0.11), 0xa9cd5c, at(0.06, 0.78, 0)]]),
    sapling: merge([[cyl(0.012, 0.015, 0.22, 4), 0x7a5a36, at(0, 0.11, 0)], [blob(0.09), 0x8fcf55, at(0, 0.25, 0)], [cyl(0.03, 0.03, 0.12, 5), 0xc9e0b0, at(0, 0.06, 0)]]),
    stump: merge([[cyl(0.07, 0.09, 0.12), 0x7b5a39, at(0, 0.06, 0)], [cyl(0.065, 0.065, 0.02), 0xd9b783, at(0, 0.13, 0)]]),
    grass: merge([0, 1, 2, 3, 4].map((i) => [cone(0.025, 0.17 + hash(i, 1) * 0.09, 3), i % 2 ? 0x7fae3f : 0x94be49, at((hash(i, 2) - 0.5) * 0.18, 0.08, (hash(i, 3) - 0.5) * 0.18, 1, 1, 1, (hash(i, 4) - 0.5) * 0.5)])),
    reed: merge([0, 1, 2, 3, 4, 5].map((i) => [cyl(0.008, 0.014, 0.3 + hash(i, 5) * 0.2, 4), i % 2 ? 0xa8a047 : 0x879c3a, at((hash(i, 6) - 0.5) * 0.22, 0.18, (hash(i, 7) - 0.5) * 0.22)]).concat([[cyl(0.022, 0.022, 0.1, 5), 0x6e4a2a, at(0, 0.45, 0)]])),
    flower: merge([[cyl(0.006, 0.006, 0.12, 3), 0x5e8f35, at(0, 0.06, 0)], [blob(0.035), 0xffffff, at(0, 0.13, 0)]]),
    rock: merge([[new THREE.DodecahedronGeometry(0.13, 0), 0x9b968a, at(0, 0.06, 0, 1.2, 0.7, 1)], [new THREE.DodecahedronGeometry(0.07, 0), 0x827d72, at(0.14, 0.03, 0.08)]]),
    crop: merge([[cone(0.045, 0.2, 4), 0xe2bd45, at(0, 0.1, 0)], [blob(0.035), 0xf1d76a, at(0, 0.21, 0, 0.8, 1.6, 0.8)]]),
    lily: merge([[cyl(0.11, 0.11, 0.012, 9), 0x4f9440, at(0, 0, 0)], [blob(0.035), 0xfbe9f0, at(0.02, 0.03, 0.01)]]),
  };
  const sway = { value: 0 };
  function swayMat(amount) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = sway; sh.vertexShader = "uniform float uT;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*2.3;\ntransformed.x+=sin(uT*1.6+ph)*${amount.toFixed(3)}*transformed.y*transformed.y;\n#endif`); };
    return m;
  }
  const treeMat = swayMat(0.035), grassMat = swayMat(0.55), plainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
  const MAX = { pine: 2600, oak: 1600, ancient: 500, birch: 700, sapling: 1500, stump: 200, grass: low ? 1200 : 4200, reed: 900, flower: low ? 600 : 2200, rock: 260, crop: 1600, lily: 220 };
  const inst = {};
  for (const k of Object.keys(G)) {
    const m = new THREE.InstancedMesh(G[k], k === "grass" || k === "reed" || k === "flower" || k === "crop" ? grassMat : k === "rock" || k === "stump" ? plainMat : treeMat, MAX[k]);
    m.castShadow = !["grass", "flower", "lily"].includes(k); m.receiveShadow = true; m.setColorAt(0, C(0xffffff)); m.count = 0; m.frustumCulled = false; scene.add(m); inst[k] = m;
  }
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  function place(kind, x, y, z, s, ry, col) {
    const m = inst[kind]; if (m.count >= MAX[kind]) return;
    dummy.position.set(x, y, z); dummy.scale.setScalar(s); dummy.rotation.set(0, ry, 0); dummy.updateMatrix();
    m.setMatrixAt(m.count, dummy.matrix); m.setColorAt(m.count, col ? tint.set(col).convertSRGBToLinear() : tint.setScalar(1)); m.count++;
  }

  /* ---------- terrain ---------- */
  const PX = 40, ground = document.createElement("canvas"); ground.width = ground.height = N * PX;
  const gg = ground.getContext("2d");
  const groundTex = new THREE.CanvasTexture(ground); groundTex.encoding = THREE.sRGBEncoding; groundTex.anisotropy = 8;
  const terrainMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96 });
  const cliffTex = tex(128, 128, (g, w, h) => { g.fillStyle = "#8d7757"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 10) { g.fillStyle = ["#7d6647", "#9a8462", "#6f5a3f", "#a89171"][(y / 10) % 4 | 0]; g.fillRect(0, y + Math.random() * 3, w, 6); } speck(g, w, h, 700, ["#5c4a32", "#b5a080"], 2, 5); });
  cliffTex.wrapS = cliffTex.wrapT = THREE.RepeatWrapping;
  const cliffMat = new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 1 });
  let terrain = null, cliffs = null;
  function buildTerrain() {
    if (terrain) { scene.remove(terrain, cliffs); terrain.geometry.dispose(); cliffs.geometry.dispose(); }
    const p = [], uv = [], cp = [], cuv = [];
    const quad = (a, u, list, uvl) => { [0, 1, 2, 0, 2, 3].forEach((n) => { list.push(...a[n]); uvl.push(...u[n]); }); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = idx(x, y), h = groundY(i), x0 = x - N / 2, x1 = x0 + 1, z0 = y - N / 2, z1 = z0 + 1;
      const u0 = x / N, u1 = (x + 1) / N, v0 = 1 - y / N, v1 = 1 - (y + 1) / N;
      quad([[x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0]], [[u0, v0], [u0, v1], [u1, v1], [u1, v0]], p, uv);
      const side = (nx, ny, a, b) => {
        const nh = nx < 0 || ny < 0 || nx >= N || ny >= N ? -1.6 : groundY(idx(nx, ny));
        if (nh >= h - 0.001) return;
        quad([[a[0], h, a[1]], [a[0], nh, a[1]], [b[0], nh, b[1]], [b[0], h, b[1]]], [[0, h], [0, nh], [1, nh], [1, h]], cp, cuv);
      };
      side(x - 1, y, [x0, z0], [x0, z1]); side(x + 1, y, [x1, z1], [x1, z0]); side(x, y - 1, [x1, z0], [x0, z0]); side(x, y + 1, [x0, z1], [x1, z1]);
    }
    const make = (pos, uvs, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; scene.add(m); return m; };
    terrain = make(p, uv, terrainMat); cliffs = make(cp, cuv, cliffMat);
  }
  const BASE = { [T.ANCIENT]: "#3d5f26", [T.NATIVE]: "#56792f", [T.MANAGED]: "#6d8638", [T.PLANT]: "#6b6a39", [T.MEADOW]: "#85ac43", [T.WETMEADOW]: "#5f9a4a", [T.WETLAND]: "#4f7f55", [T.RIVER]: "#6b6247", [T.FARM]: "#8a6a3c", [T.BARE]: "#a58a60", [T.QUARRY]: "#8b837a", [T.URBAN]: "#93a552" };
  function paintGround() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = idx(x, y), k = S.tiles[i];
      let col = BASE[k.t];
      if (k.t === T.QUARRY && k.b === "claypit") col = "#a45f3c";
      gg.fillStyle = col; gg.fillRect(x * PX, y * PX, PX, PX);
    }
    for (let i = 0; i < N * N; i++) {                                 // soft, irregular edges between parcel types
      const k = S.tiles[i], x = (i % N) * PX, y = Math.floor(i / N) * PX;
      for (let n = 0; n < 7; n++) { const nbs = nb4(i), j = nbs[(hash(i, n) * nbs.length) | 0], q = S.tiles[j]; if (q.t === k.t || q.t === T.FARM || k.t === T.FARM || q.t === T.RIVER) continue;
        const ex = x + PX / 2 + ((j % N) - (i % N)) * PX / 2 + (hash(i, n, 1) - 0.5) * ((j % N) === (i % N) ? PX : 8), ey = y + PX / 2 + (Math.floor(j / N) - Math.floor(i / N)) * PX / 2 + (hash(i, n, 2) - 0.5) * ((j % N) === (i % N) ? 8 : PX);
        gg.fillStyle = BASE[q.t]; gg.beginPath(); gg.arc(ex, ey, 3 + hash(i, n, 3) * 6, 0, 7); gg.fill(); }
      const dk = k.t === T.BARE || k.t === T.QUARRY ? ["#8d7450", "#bda378", "#6f5c40"] : k.t === T.FARM ? ["#6f5330", "#a58250"] : ["#39571f", "#a9c95a", "#557a2a"];
      for (let n = 0; n < 46; n++) { gg.fillStyle = dk[(hash(i, n, 4) * dk.length) | 0]; gg.globalAlpha = 0.55; gg.fillRect(x + hash(i, n, 5) * PX, y + hash(i, n, 6) * PX, 1.5 + hash(i, n, 7) * 2.5, 1.5 + hash(i, n, 8) * 3); }
      gg.globalAlpha = 1;
      if (k.t === T.FARM) { gg.fillStyle = "#6b4d2a"; for (let n = 3; n < PX - 3; n += 7) gg.fillRect(x + 3, y + n, PX - 6, 3); gg.strokeStyle = "#c9a86a"; gg.lineWidth = 2; gg.strokeRect(x + 1.5, y + 1.5, PX - 3, PX - 3); }
      if (k.t === T.BARE) { gg.strokeStyle = "#7d6645"; gg.lineWidth = 1; for (let n = 0; n < 4; n++) { gg.beginPath(); let px = x + hash(i, n, 9) * PX, py = y + hash(i, n, 10) * PX; gg.moveTo(px, py); for (let q = 0; q < 3; q++) { px += hash(i, n, q) * 14 - 7; py += hash(i, q, n) * 14 - 7; gg.lineTo(px, py); } gg.stroke(); } }
    }
    gg.lineCap = "round";
    for (let i = 0; i < N * N; i++) {                                 // roads
      const k = S.tiles[i]; if (!k.r && k.b !== "hall") continue; if (k.t === T.RIVER) continue;
      const cx = (i % N) * PX + PX / 2, cy = Math.floor(i / N) * PX + PX / 2;
      const links = nb4(i).filter((j) => S.tiles[j].r || S.tiles[j].b);
      for (const [w, c] of [[17, "#8c744c"], [12, "#cbb07c"]]) { gg.strokeStyle = c; gg.lineWidth = w; gg.beginPath(); gg.moveTo(cx, cy); gg.lineTo(cx + 0.1, cy); links.forEach((j) => { gg.moveTo(cx, cy); gg.lineTo(cx + ((j % N) - (i % N)) * PX / 2, cy + (Math.floor(j / N) - Math.floor(i / N)) * PX / 2); }); gg.stroke(); }
    }
    groundTex.needsUpdate = true;
  }

  /* ---------- water ---------- */
  const waterU = { uT: { value: 0 } };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterU, transparent: true,
    vertexShader: `attribute float q; attribute float e; varying float vq; varying float ve; varying vec3 wp; uniform float uT;
      void main(){ vq=q; ve=e; vec3 p=position; p.y+=sin(p.x*3.1+uT*1.7)*0.012+cos(p.z*2.6+uT*1.3)*0.012; wp=(modelMatrix*vec4(p,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.); }`,
    fragmentShader: `varying float vq; varying float ve; varying vec3 wp; uniform float uT;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){ vec2 p=wp.xz;
        float a=n(p*2.3+vec2(uT*.12,-uT*.55)), b=n(p*4.1+vec2(-uT*.2,-uT*.9));
        vec3 clean=mix(vec3(.01,.16,.30),vec3(.03,.42,.55),a), dirty=mix(vec3(.11,.09,.035),vec3(.24,.19,.07),a);
        vec3 c=mix(dirty,clean,clamp((vq-.4)/.5,0.,1.));
        c+=vec3(.35,.55,.62)*smoothstep(.72,.95,b*.6+a*.5)*.55;
        float spark=step(.985,n(p*11.+vec2(uT*.6,-uT*1.4))); c+=spark*.8;
        float foam=smoothstep(.62,1.,ve+b*.35-.15); c=mix(c,vec3(.82,.93,.95),foam*.75);
        gl_FragColor=vec4(c,.93); gl_FragColor=LinearTosRGB(gl_FragColor); }`,
  });
  let water = null, waterLift = 0, floodT = 0;
  function buildWater(quality) {
    if (water) { scene.remove(water); water.geometry.dispose(); }
    const p = [], q = [], e = [], n = 4;
    for (let i = 0; i < N * N; i++) {
      const k = S.tiles[i]; if (k.t !== T.RIVER && k.t !== T.WETLAND) continue;
      const x = i % N, y = Math.floor(i / N), wet = k.t === T.WETLAND;
      const bank = (dx, dy) => { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= N || b >= N) return false; const t = S.tiles[idx(a, b)].t; return t !== T.RIVER && t !== T.WETLAND; };
      const yv = wet ? k.h * H - 0.07 : -0.09, scale = wet ? 0.62 : 1, qv = wet ? 0.82 : (quality[i] || 80) / 100;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const vert = (u, v) => { const px = x - N / 2 + 0.5 + (u / n - 0.5) * scale, pz = y - N / 2 + 0.5 + (v / n - 0.5) * scale; let ed = 0;
          if ((u === 0 && bank(-1, 0)) || (u === n && bank(1, 0)) || (v === 0 && bank(0, -1)) || (v === n && bank(0, 1))) ed = 1; p.push(px, yv, pz); q.push(qv); e.push(wet ? ed * 0.3 : ed); };
        vert(a, b); vert(a, b + 1); vert(a + 1, b + 1); vert(a, b); vert(a + 1, b + 1); vert(a + 1, b);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("q", new THREE.Float32BufferAttribute(q, 1)); g.setAttribute("e", new THREE.Float32BufferAttribute(e, 1));
    water = new THREE.Mesh(g, waterMat); scene.add(water);
  }

  /* ---------- the world beyond the valley: hills, forest, mountains, sky, clouds ---------- */
  (function backdrop() {
    const g = new THREE.PlaneGeometry(240, 240, 120, 120); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, col = [];
    const hgt = (x, z) => { const d = Math.max(Math.abs(x), Math.abs(z)) - N / 2 - 0.6; if (d <= 0) return -1.6; const r = Math.min(1, d / 5); const river = Math.abs(x - (riverX(z + N / 2) - N / 2 + 0.5)) < 3 ? 0 : 1; return -1.6 + r * (1.45 + river * (Math.max(0, d - 6) * 0.1 + (Math.sin(x * 0.19) + Math.cos(z * 0.23) + 2) * Math.min(1, d / 14) * 1.7 + Math.max(0, d - 34) * 0.55 * (0.6 + 0.4 * Math.sin(x * 0.31 + z * 0.17)))); };
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = hgt(x, z); pos.setY(i, y);
      const c = C(y > 15 ? 0xeef3f6 : y > 9 ? 0x8a8f86 : y > 4 ? 0x5d7c45 : 0x6f9a3e); const n = 0.85 + hash(x, z) * 0.3; col.push(c.r * n, c.g * n, c.b * n);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true })); m.receiveShadow = true; scene.add(m);
    const farMat = swayMat(0.02);
    const far = new THREE.InstancedMesh(G.pine, farMat, low ? 1200 : 3200), far2 = new THREE.InstancedMesh(G.oak, farMat, low ? 500 : 1400);
    let a = 0, b = 0;
    for (let i = 0; i < 16000; i++) {
      const x = (hash(i, 1) - 0.5) * 110, z = (hash(i, 2) - 0.5) * 110;
      if (Math.max(Math.abs(x), Math.abs(z)) < N / 2 + 1.5 || hash(Math.floor(x / 5), Math.floor(z / 5), 9) < 0.45) continue;
      const y = hgt(x, z); if (y > 9 || y < -0.5) continue;
      dummy.position.set(x, y - 0.05, z); dummy.scale.setScalar(0.8 + hash(i, 3) * 0.7); dummy.rotation.set(0, i, 0); dummy.updateMatrix();
      if (hash(i, 4) < 0.66 && a < far.count) far.setMatrixAt(a++, dummy.matrix); else if (b < far2.count) far2.setMatrixAt(b++, dummy.matrix);
    }
    far.count = a; far2.count = b; far.frustumCulled = far2.frustumCulled = false; scene.add(far, far2);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 p; void main(){ float h=clamp(p.y/90.,0.,1.); vec3 c=mix(vec3(.55,.72,.79),vec3(.09,.28,.55),h); gl_FragColor=LinearTosRGB(vec4(c,1.)); }" }));
    scene.add(sky);
  })();
  const clouds = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    for (let n = 0; n < 6; n++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffffff, opacity: 0.42, depthWrite: false })); s.position.set(n * 1.5 - 4, hash(i, n) * 0.8, hash(n, i) * 2); s.scale.setScalar(3 + hash(i, n, 2) * 3); g.add(s); }
    g.position.set(hash(i, 1) * 90 - 45, 13 + hash(i, 2) * 6, -18 - hash(i, 3) * 40); scene.add(g); clouds.push(g);
  }

  /* ---------- buildings ---------- */
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y + h / 2, z); q.castShadow = q.receiveShadow = true; return q; };
  const tube = (rt, rb, h, m, x = 0, y = 0, z = 0, s = 10) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m); q.position.set(x, y + h / 2, z); q.castShadow = q.receiveShadow = true; return q; };
  function gable(w, h, d, m, x = 0, y = 0, z = 0) {
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
    const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q;
  }
  function cottage(g, w, h, d, roof, x = 0, z = 0, wall = M.plaster) {
    g.add(box(w, h, d, wall, x, 0, z), gable(w + 0.12, h * 0.85, d + 0.14, roof, x, h, z), box(0.08, h * 0.62, 0.02, M.wood, x, 0, z + d / 2 + 0.005));
    for (const s of [-1, 1]) g.add(box(0.09, 0.09, 0.02, M.win, x + s * w * 0.28, h * 0.45, z + d / 2 + 0.005), box(0.02, 0.09, 0.09, M.win, x + s * (w / 2 + 0.005), h * 0.45, z));
  }
  const smokers = [];
  const chimney = (g, x, y, z, big = false) => { g.add(box(big ? 0.14 : 0.08, big ? 0.6 : 0.25, big ? 0.14 : 0.08, M.brick, x, y, z)); smokers.push({ g, x, y: y + (big ? 0.62 : 0.27), z, big }); };
  const spinners = [];
  function barrel(g, x, z) { g.add(tube(0.06, 0.06, 0.13, M.wood, x, 0, z, 8)); }
  function model(type, i) {
    const g = new THREE.Group(); const r = hash(i, 3);
    if (type === "house") { cottage(g, 0.48 + r * 0.1, 0.3, 0.46, [M.red, M.brown, M.thatch][(r * 3) | 0], -0.05, -0.05); chimney(g, 0.1, 0.4, -0.12); barrel(g, 0.32, 0.18); g.add(box(0.2, 0.06, 0.12, M.leaf, -0.3, 0, 0.3), box(0.02, 0.12, 0.3, M.wood, 0.4, 0, 0.05)); }
    else if (type === "hall") { cottage(g, 0.8, 0.45, 0.55, M.slate, 0, -0.04); g.add(box(0.24, 0.95, 0.24, M.plaster, -0.28, 0, 0.14), gable(0.3, 0.3, 0.3, M.red, -0.28, 0.95, 0.14), box(0.09, 0.09, 0.02, M.white, -0.28, 0.72, 0.27), tube(0.008, 0.008, 0.55, M.dark, 0.34, 0.45, 0, 5), box(0.2, 0.11, 0.01, M.red2, 0.45, 0.86, 0)); chimney(g, 0.2, 0.62, -0.15); }
    else if (type === "farm") { cottage(g, 0.36, 0.26, 0.3, M.red, -0.24, -0.24, M.wood); g.add(tube(0.1, 0.1, 0.42, M.white, 0.26, 0, -0.26), tube(0.0, 0.11, 0.12, M.red, 0.26, 0.42, -0.26), tube(0.09, 0.09, 0.12, M.hay, 0.05, 0, -0.3)); }
    else if (type === "forester") { cottage(g, 0.44, 0.26, 0.36, M.brown, -0.14, -0.12, M.wood); for (let n = 0; n < 6; n++) { const l = tube(0.045, 0.045, 0.36, M.wood, 0, 0, 0, 7); l.rotation.z = Math.PI / 2; l.position.set(0.22, 0.05 + Math.floor(n / 3) * 0.085, 0.1 + (n % 3) * 0.095); g.add(l); } chimney(g, -0.02, 0.36, -0.2); }
    else if (type === "sawmill") { g.add(box(0.72, 0.05, 0.5, M.wood, 0, 0, 0)); for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) g.add(box(0.05, 0.36, 0.05, M.wood, x, 0, z)); g.add(gable(0.84, 0.28, 0.6, M.brown, 0, 0.36, 0)); const saw = tube(0.13, 0.13, 0.015, M.iron, 0, 0, 0, 14); saw.rotation.x = Math.PI / 2; saw.position.set(0.08, 0.17, 0.05); g.add(saw); spinners.push({ o: saw, ax: "y", v: 7 });
      for (let n = 0; n < 4; n++) g.add(box(0.3, 0.035, 0.09, M.hay, -0.2, 0.05 + n * 0.04, 0.3)); const wheel = new THREE.Group(); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 18), M.wood); wheel.add(rim); for (let n = 0; n < 8; n++) { const p = box(0.05, 0.4, 0.09, M.wood, 0, -0.2, 0); p.position.set(0, 0, 0); p.rotation.z = (n / 8) * Math.PI; wheel.add(p); } wheel.position.set(-0.44, 0.2, 0); wheel.rotation.y = Math.PI / 2; g.add(wheel); spinners.push({ o: wheel, ax: "z", v: 0.9 }); }
    else if (type === "quarry" || type === "claypit" || type === "mine") { const m = type === "claypit" ? M.clay : M.stone; for (let n = 0; n < 9; n++) { const x = (hash(i, n) - 0.5) * 0.8, z = (hash(n, i) - 0.5) * 0.8; g.add(box(0.1 + hash(i, n, 1) * 0.16, 0.05 + hash(i, n, 2) * 0.12, 0.1 + hash(i, n, 3) * 0.14, n % 3 ? m : M.dstone, x, 0, z)); }
      if (type === "mine") { g.add(box(0.06, 0.7, 0.06, M.wood, -0.14, 0, 0), box(0.06, 0.7, 0.06, M.wood, 0.14, 0, 0), box(0.4, 0.07, 0.08, M.wood, 0, 0.68, 0)); const w = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16), M.iron); w.position.set(0, 0.78, 0); g.add(w); spinners.push({ o: w, ax: "z", v: 2 }); g.add(box(0.18, 0.11, 0.12, M.iron, 0.26, 0.04, 0.26), box(0.3, 0.3, 0.06, M.dark, 0, 0, -0.34)); }
      else { g.add(box(0.05, 0.55, 0.05, M.wood, 0.3, 0, -0.3), box(0.42, 0.045, 0.045, M.wood, 0.12, 0.52, -0.3), box(0.012, 0.22, 0.012, M.dark, -0.04, 0.3, -0.3), box(0.11, 0.08, 0.1, m, -0.04, 0.24, -0.3)); } }
    else if (type === "brick") { g.add(tube(0.22, 0.28, 0.4, M.brick, -0.14, 0, -0.08), gable(0.3, 0.2, 0.44, M.brown, 0.24, 0.24, -0.1), box(0.24, 0.24, 0.4, M.wood, 0.24, 0, -0.1), box(0.12, 0.12, 0.02, M.win, -0.14, 0.02, 0.2)); chimney(g, -0.14, 0.38, -0.08, true); for (let n = 0; n < 5; n++) g.add(box(0.11, 0.05, 0.07, M.clay, -0.3 + n * 0.13, 0, 0.32)); }
    else if (type === "smithy") { cottage(g, 0.5, 0.3, 0.42, M.slate, -0.08, -0.08, M.wood); g.add(box(0.12, 0.09, 0.07, M.iron, 0.3, 0.06, 0.18), box(0.07, 0.06, 0.05, M.dark, 0.3, 0, 0.18), box(0.14, 0.1, 0.02, M.win, -0.08, 0.04, 0.14)); chimney(g, -0.26, 0.4, -0.2, true); }
    else if (type === "market") { const cols = [M.red2, M.yellow, M.blue, M.white]; [[-0.24, -0.2], [0.22, -0.14], [-0.04, 0.24]].forEach(([x, z], n) => { g.add(box(0.26, 0.1, 0.16, M.wood, x, 0, z)); for (const sx of [-0.12, 0.12]) g.add(box(0.02, 0.28, 0.02, M.wood, x + sx, 0, z)); g.add(gable(0.34, 0.11, 0.24, cols[(n + (r * 4 | 0)) % 4], x, 0.28, z)); for (let q = 0; q < 4; q++) g.add(box(0.045, 0.045, 0.045, [M.red2, M.yellow, M.leaf, M.clay][q], x - 0.08 + q * 0.055, 0.1, z)); }); barrel(g, 0.34, 0.24); barrel(g, 0.26, 0.32); }
    else if (type === "store") { g.add(box(0.74, 0.4, 0.52, M.wood), gable(0.84, 0.32, 0.6, M.thatch, 0, 0.4, 0), box(0.2, 0.28, 0.02, M.dark, 0, 0, 0.27)); for (let n = 0; n < 4; n++) g.add(box(0.1, 0.1, 0.1, M.hay, 0.24 + (n % 2) * 0.11, Math.floor(n / 2) * 0.1, 0.34)); }
    else if (type === "school") { cottage(g, 0.7, 0.38, 0.46, M.red, 0, -0.08); g.add(box(0.16, 0.3, 0.16, M.plaster, 0, 0.56, -0.08), gable(0.22, 0.16, 0.2, M.slate, 0, 0.86, -0.08), box(0.6, 0.015, 0.2, M.stone, 0, 0, 0.3)); for (let n = 0; n < 3; n++) g.add(box(0.05, 0.12, 0.05, [M.red2, M.blue, M.yellow][n], -0.2 + n * 0.2, 0, 0.32)); }
    else if (type === "nursery") { g.add(tube(0.36, 0.38, 0.1, M.white, 0, 0, 0, 16)); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.glass); dome.position.y = 0.1; g.add(dome); for (let n = 0; n < 14; n++) { const a = n * 2.4, d = 0.05 + (n % 4) * 0.065; g.add(tube(0.02, 0.035, 0.08 + (n % 3) * 0.04, M.leaf, Math.cos(a) * d, 0.1, Math.sin(a) * d, 6)); } const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.015, 6, 24), M.red2); ring.rotation.x = Math.PI / 2; ring.position.y = 0.11; g.add(ring); }
    else if (type === "reedbed") { g.add(tube(0.42, 0.44, 0.05, M.stone, 0, -0.01, 0, 14)); const pool = tube(0.37, 0.37, 0.05, std(0x2f7f8c, { roughness: 0.1 }), 0, 0, 0, 14); g.add(pool); for (let n = 0; n < 16; n++) g.add(tube(0.006, 0.012, 0.22 + hash(i, n) * 0.14, M.crop, (hash(n, i) - 0.5) * 0.55, 0.03, (hash(i, n, 4) - 0.5) * 0.55, 4)); g.add(tube(0.08, 0.08, 0.2, M.iron, 0.3, 0, 0.3), tube(0.09, 0.09, 0.03, M.red2, 0.3, 0.2, 0.3)); }
    else if (type === "lodge") { for (const x of [-0.16, 0.16]) for (const z of [-0.16, 0.16]) g.add(box(0.045, 0.6, 0.045, M.wood, x, 0, z)); g.add(box(0.48, 0.04, 0.48, M.wood, 0, 0.58, 0), box(0.34, 0.22, 0.32, M.wood, 0, 0.62, -0.02), gable(0.46, 0.22, 0.44, M.thatch, 0, 0.84, -0.02), box(0.2, 0.09, 0.02, M.win, 0, 0.68, 0.15)); for (let n = 0; n < 5; n++) g.add(box(0.14, 0.03, 0.08, M.wood, 0.3, n * 0.11, 0.3 - n * 0.09)); g.add(box(0.18, 0.12, 0.02, M.green, -0.3, 0.1, 0.34), box(0.02, 0.14, 0.02, M.wood, -0.3, 0, 0.34)); }
    g.scale.setScalar(1.06);
    return g;
  }
  const built = new Map();                         // tile index -> {type, group, t}
  const bridges = new THREE.Group(); scene.add(bridges);
  function syncBuildings(animate) {
    for (const [i, b] of built) if (S.tiles[i].b !== b.type) { scene.remove(b.group); for (const list of [smokers, spinners]) for (let n = list.length - 1; n >= 0; n--) { let o = list[n].g || list[n].o; while (o && o !== b.group) o = o.parent; if (o) list.splice(n, 1); } built.delete(i); }
    S.tiles.forEach((k, i) => {
      if (!k.b || built.has(i)) return;
      const g = model(k.b, i); g.position.set(W(i), groundY(i), Z(i));
      if (hash(i, 9) > 0.5 && k.b !== "farm") g.rotation.y = hash(i, 8) > 0.5 ? -0.25 : 0.25;
      scene.add(g); built.set(i, { type: k.b, group: g, t: animate ? 0 : 1 });
      if (animate) { g.scale.y = 0.02; puff(W(i), groundY(i) + 0.2, Z(i), 26, 0xd8c39a); }
    });
    bridges.children.slice().forEach((c) => bridges.remove(c));
    S.tiles.forEach((k, i) => {
      if (!k.r || k.t !== T.RIVER) return;
      const ew = nb4(i).some((j) => Math.abs(j - i) === 1 && (S.tiles[j].r || S.tiles[j].b));
      const g = new THREE.Group(); g.add(box(1.04, 0.07, 0.42, M.wood, 0, 0, 0)); for (const z of [-0.2, 0.2]) { g.add(box(1.04, 0.03, 0.03, M.wood, 0, 0.17, z)); for (const x of [-0.45, -0.15, 0.15, 0.45]) g.add(box(0.04, 0.2, 0.04, M.wood, x, 0, z)); }
      for (const x of [-0.3, 0.3]) g.add(box(0.09, 0.4, 0.34, M.dstone, x, -0.4, 0));
      g.position.set(W(i), 0.0, Z(i)); if (!ew) g.rotation.y = Math.PI / 2; bridges.add(g);
    });
  }

  /* ---------- vegetation from parcel state ---------- */
  function syncPlants() {
    Object.values(inst).forEach((m) => (m.count = 0));
    for (let i = 0; i < N * N; i++) {
      const k = S.tiles[i], x = W(i), z = Z(i), y = groundY(i);
      const R = (n, s = 0.94) => [x + (hash(i, n, 1) - 0.5) * s, z + (hash(i, n, 2) - 0.5) * s];
      const put = (kind, n, sc, col, span) => { const [px, pz] = R(n, span); if (k.r && Math.abs(px - x) < 0.28 && Math.abs(pz - z) < 0.28) return; place(kind, px, y, pz, sc, hash(i, n, 3) * 6.3, col); };
      if (k.r || k.t === T.URBAN) { if (!k.b && !k.r) for (let n = 0; n < 3; n++) put("grass", n, 0.7); continue; }
      if (k.b) { if (k.b === "farm") for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) place("crop", x - 0.38 + a * 0.152, y, z + 0.06 + b * 0.16, 0.8 + hash(i, a * 3 + b) * 0.3, a, null); continue; }
      const c = k.c, m = k.m;
      if (k.t === T.ANCIENT) { for (let n = 0; n < 3; n++) put("ancient", n, 0.72 + hash(i, n, 6) * 0.32 + (n === 0 ? 0.14 : 0)); put("oak", 3, 0.8); put("pine", 4, 1.1, "#c8d8c0"); put("grass", 5, 1); put("grass", 6, 1); }
      else if (k.t === T.NATIVE) {
        if (m < 0.18) for (let n = 0; n < 7; n++) put("sapling", n, 0.8 + m * 3);
        else { const cnt = 3 + Math.round(m * 2 + c); for (let n = 0; n < cnt; n++) { const s = (0.42 + m * 0.55) * (0.75 + hash(i, n, 6) * 0.45); const kd = hash(i, n, 7) < 0.55 ? "oak" : hash(i, n, 7) < 0.8 ? "pine" : "birch"; put(kd, n, s, m < 0.45 ? "#e6ffd8" : null); } if (m < 0.5) put("sapling", 9, 1); }
        put("grass", 11, 1); put("grass", 12, 0.9);
      } else if (k.t === T.MANAGED) {
        if (m < 0.2) { for (let n = 0; n < 3; n++) put("stump", n, 1); for (let n = 3; n < 8; n++) put("sapling", n, 0.9); }
        else for (let n = 0; n < 4; n++) put(n % 2 ? "birch" : "oak", n, 0.45 + m * 0.5);
        if (m >= 0.7) put("stump", 9, 0.8);
        put("grass", 12, 1);
      } else if (k.t === T.PLANT) {
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) place(m < 0.2 ? "sapling" : "pine", x - 0.3 + a * 0.3, y, z - 0.3 + b * 0.3, m < 0.2 ? 0.8 : 0.35 + m * 0.55, 0, "#a9c4ae");
      } else if (k.t === T.MEADOW || k.t === T.WETMEADOW) {
        const lush = c * (0.4 + 0.6 * m); const wet = k.t === T.WETMEADOW;
        for (let n = 0; n < 2 + Math.round(lush * 6); n++) put("grass", n, 0.7 + lush * 0.6, wet ? "#d8f0d0" : null);
        const fl = Math.round(lush * (wet ? 8 : 5)); for (let n = 0; n < fl; n++) put("flower", 20 + n, 0.9 + hash(i, n) * 0.5, (wet ? ["#b06ad8", "#7b83e6", "#ffffff", "#e889c0"] : ["#ffe45c", "#ffffff", "#ff8a5c", "#f2b63a"])[(hash(i, n, 8) * 4) | 0]);
        if (wet && hash(i, 15) > 0.55) put("reed", 30, 0.8);
        if (k.buf) { put("birch", 31, 0.3 + m * 0.6); put("oak", 32, 0.25 + m * 0.55); for (let n = 33; n < 36; n++) put("reed", n, 0.8); }
        if (!wet && hash(i, 16) > 0.9) put("oak", 40, 0.55);
      } else if (k.t === T.WETLAND) {
        const n0 = 3 + Math.round(m * c * 7); for (let n = 0; n < n0; n++) put("reed", n, 0.7 + hash(i, n) * 0.5);
        for (let n = 0; n < 3; n++) { const [px, pz] = R(50 + n, 0.55); place("lily", px, y + 0.06, pz, 0.6 + hash(i, n) * 0.5, n * 2, null); }
        if (k.a) put("birch", 60, 0.8);
      } else if (k.t === T.BARE) { if (hash(i, 1) > 0.4) put("rock", 1, 0.6 + hash(i, 2) * 0.5, "#d8c8a8"); if (hash(i, 3) > 0.7) put("stump", 2, 0.9, "#c0b0a0"); if (hash(i, 4) > 0.5) put("grass", 3, 0.5, "#e8d090"); }
      else if (k.t === T.QUARRY) { for (let n = 0; n < 5; n++) put("rock", n, 0.7 + hash(i, n) * 0.9); }
      else if (k.t === T.RIVER) { if (hash(i, 5) > 0.8) { const [px, pz] = R(1, 0.8); place("rock", px, -0.14, pz, 0.6, i, null); } }
    }
    Object.values(inst).forEach((m) => { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }

  /* ---------- markers: deposits, fertile soil, protected shields ---------- */
  const badge = (label, bg, fg = "#fff") => tex(96, 96, (g) => { g.fillStyle = "rgba(10,20,14,.35)"; g.beginPath(); g.arc(48, 51, 40, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(48, 46, 40, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 5; g.stroke(); g.fillStyle = fg; g.font = "900 34px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, 48, 48); });
  const marks = new THREE.Group(); scene.add(marks);
  const mk = { stone: badge("St", "#6f7480"), clay: badge("Cl", "#b4603a"), ore: badge("Fe", "#3d4754"), fert: badge("●", "#c99a1d", "#fff2a8"), prot: badge("✓", "#1f7a4d"), idle: badge("II", "#b5472f") };
  let showFertile = false;
  function syncMarks() {
    marks.children.slice().forEach((c) => marks.remove(c));
    const add = (t, i, dy, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, depthTest: false, transparent: true })); sp.position.set(W(i), groundY(i) + dy, Z(i)); sp.scale.setScalar(s); sp.renderOrder = 5; marks.add(sp); };
    S.tiles.forEach((k, i) => {
      if (k.dep && !k.b) add(mk[k.dep], i, 0.55, 0.5);
      if (showFertile && k.f && !k.b && !k.r && (k.t === T.MEADOW || k.t === T.BARE)) add(mk.fert, i, 0.3, 0.3);
      if (k.p) add(mk.prot, i, k.t === T.ANCIENT ? 1.35 : 0.8, 0.27);
      if (k.b && k.off) add(mk.idle, i, 1.2, 0.45);
    });
  }

  /* ---------- map overlays ---------- */
  const ov = document.createElement("canvas"); ov.width = ov.height = N * 16; const og = ov.getContext("2d");
  const ovTex = new THREE.CanvasTexture(ov); ovTex.magFilter = THREE.NearestFilter;
  let overlayName = "", overlayMesh = null, quality = [];
  function paintOverlay() {
    if (overlayMesh) { scene.remove(overlayMesh); overlayMesh.geometry.dispose(); overlayMesh = null; }
    if (!overlayName) return;
    og.clearRect(0, 0, ov.width, ov.height);
    const cell = (i, col) => { og.fillStyle = col; og.fillRect((i % N) * 16 + 1, Math.floor(i / N) * 16 + 1, 14, 14); };
    const heat = (v) => `hsla(${Math.round(v * 130)},85%,48%,.72)`;
    if (overlayName === "habitat") S.tiles.forEach((k, i) => cell(i, heat(Math.min(1, habitatValue(k) / 0.85))));
    if (overlayName === "water") S.tiles.forEach((k, i) => { if (k.t === T.RIVER) cell(i, heat(Math.max(0, (quality[i] - 45) / 50))); });
    if (overlayName === "connect") patches(S, (k) => k.t !== T.RIVER && isWild(k)).forEach((p, n) => p.forEach((i) => cell(i, n === 0 ? "rgba(46,230,160,.75)" : `hsla(${(n * 67 + 20) % 360},90%,60%,.7)`)));
    if (overlayName === "land") S.tiles.forEach((k, i) => cell(i, k.p ? "rgba(40,200,120,.8)" : k.z ? "rgba(120,220,255,.75)" : k.t === T.ANCIENT || k.a ? "rgba(255,60,120,.75)" : k.t === T.BARE || k.t === T.QUARRY ? "rgba(255,170,40,.8)" : k.f && !k.b && !k.r ? "rgba(255,230,80,.55)" : "rgba(0,0,0,0)"));
    ovTex.needsUpdate = true;
    const g = terrain.geometry.clone(); g.translate(0, 0.04, 0);
    overlayMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: ovTex, transparent: true, depthWrite: false })); overlayMesh.renderOrder = 2; scene.add(overlayMesh);
  }

  /* ---------- people, carts, birds, butterflies, animals ---------- */
  const walkers = [];
  const shirt = [0xd8552f, 0x2f7bb5, 0xe9b737, 0x3d8a55, 0x8a4fb0, 0xf2efe6];
  function person(n) {
    const g = new THREE.Group(), m = std(shirt[n % shirt.length]);
    g.add(tube(0.035, 0.05, 0.11, m, 0, 0.06, 0, 7)); const head = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0xe0b08a)); head.position.y = 0.21; g.add(head);
    const l1 = box(0.022, 0.065, 0.022, M.dark, -0.02, 0, 0), l2 = box(0.022, 0.065, 0.022, M.dark, 0.02, 0, 0); g.add(l1, l2); g.userData.legs = [l1, l2];
    if (n % 7 === 3) { const cart = new THREE.Group(); cart.add(box(0.14, 0.07, 0.2, M.wood, 0, 0.05, 0), box(0.11, 0.06, 0.14, M.hay, 0, 0.12, 0)); for (const x of [-0.085, 0.085]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), M.dark); w.rotation.y = Math.PI / 2; w.position.set(x, 0.05, 0); cart.add(w); } cart.position.z = -0.2; g.add(cart); }
    return g;
  }
  let roadList = [];
  function syncPeople() {
    roadList = S.tiles.map((k, i) => (k.r || k.b === "hall" ? i : -1)).filter((i) => i >= 0);
    const want = Math.min(low ? 14 : 44, Math.round(S.pop * 0.6));
    while (walkers.length > want) scene.remove(walkers.pop().g);
    while (walkers.length < want && roadList.length) { const i = roadList[(Math.random() * roadList.length) | 0]; const g = person(walkers.length); scene.add(g); walkers.push({ g, a: i, b: i, t: 1, off: (Math.random() - 0.5) * 0.2, v: 0.35 + Math.random() * 0.3 }); }
  }
  const birds = [], birdMat = new THREE.MeshBasicMaterial({ color: 0xf6f2e8, side: THREE.DoubleSide });
  function bird() { const g = new THREE.Group(); const wing = (s) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.05, 0, 0, -0.06, s * 0.24, 0, -0.03], 3)); q.computeVertexNormals(); return new THREE.Mesh(q, birdMat); }; const a = wing(1), b = wing(-1); g.add(a, b); g.userData.w = [a, b]; return g; }
  for (let i = 0; i < 16; i++) { const g = bird(); scene.add(g); birds.push({ g, r: 6 + hash(i, 1) * 3 + (i > 8 ? 4 : 0), h: 3.4 + hash(i, 2) * 1.4, a: (i % 9) * 0.075 + (i > 8 ? 3.2 : 0), k: i }); }
  const wild = [];                                   // clickable animals: {g, sp, i}
  function animal(sp) {
    const g = new THREE.Group();
    const ell = (r, sx, sy, sz, col, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), std(col, { roughness: 0.7 })); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    if (sp === "otter") { ell(0.11, 0.8, 0.7, 2.0, 0x5d3d24, 0, 0.06, 0); ell(0.075, 1, 0.9, 1.1, 0x6d4a2c, 0, 0.12, 0.23); ell(0.045, 0.7, 0.6, 3.2, 0x5d3d24, 0, 0.04, -0.33); ell(0.014, 1, 1, 1, 0x111111, 0.035, 0.14, 0.3); ell(0.014, 1, 1, 1, 0x111111, -0.035, 0.14, 0.3); }
    if (sp === "crayfish") { ell(0.07, 1, 0.55, 1.5, 0x8a5a32, 0, 0.04, 0); for (const s of [-1, 1]) { ell(0.035, 1, 0.5, 1.8, 0xd8c8a8, s * 0.09, 0.04, 0.12); for (let n = 0; n < 3; n++) ell(0.012, 4, 0.6, 0.6, 0xc9b48c, s * 0.09, 0.02, -0.05 + n * 0.045); } }
    if (sp === "fritillary") { for (let n = 0; n < 5; n++) { const b = new THREE.Group(); const w = (s) => { const q = new THREE.Mesh(new THREE.CircleGeometry(0.07, 7), new THREE.MeshBasicMaterial({ color: C(n % 2 ? 0xf08a1d : 0xd9621a), side: THREE.DoubleSide })); q.geometry.translate(s * 0.065, 0, 0); q.rotation.x = -Math.PI / 2; const p = new THREE.Group(); p.add(q); return p; }; const a = w(1), c = w(-1); b.add(a, c); b.userData.w = [a, c]; b.position.set((hash(n, 2) - 0.5) * 1.2, 0.25 + hash(n, 3) * 0.3, (hash(n, 4) - 0.5) * 1.2); g.add(b); } }
    if (sp === "woodpecker") { ell(0.06, 0.8, 1.4, 0.8, 0x1b1b1b, 0, 0.1, 0); ell(0.045, 1, 1, 1, 0xf4f1ea, 0, 0.2, 0.01); ell(0.028, 1, 0.8, 1, 0xd23a2a, 0, 0.24, 0.005); ell(0.035, 0.5, 1.3, 0.3, 0xf4f1ea, 0, 0.09, 0.045); const beak = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.07, 5), M.dark); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.2, 0.07); g.add(beak); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xfff1a0, opacity: 0.65, depthWrite: false })); halo.scale.setScalar(0.9); halo.position.y = 0.1; g.add(halo); g.userData.halo = halo;
    g.scale.setScalar(1.35); return g;
  }
  function syncWild() {
    wild.forEach((w) => scene.remove(w.g)); wild.length = 0;
    const pick = (pred, n, seed) => { const l = []; for (let i = 0; i < N * N; i++) if (pred(S.tiles[i], i)) l.push(i); l.sort((a, b) => hash(a, seed) - hash(b, seed)); return l.slice(0, n); };
    const count = (sp) => Math.min(3, Math.ceil((S.sp[sp].n / Math.max(1, S.sp[sp].n0)) * 1.6));
    const add = (sp, list, dy) => list.forEach((i) => { const g = animal(sp); g.position.set(W(i), groundY(i) + dy, Z(i)); scene.add(g); wild.push({ g, sp, i, y: groundY(i) + dy, ph: Math.random() * 6 }); });
    if (S.sp.otter.n) add("otter", pick((k, i) => k.t === T.RIVER && !k.r && quality[i] > 55, count("otter"), S.year), 0.22);
    if (S.sp.crayfish.n) add("crayfish", pick((k, i) => k.t === T.RIVER && !k.r && quality[i] >= 68, count("crayfish"), S.year + 1), 0.25);
    if (S.sp.fritillary.n) add("fritillary", pick((k) => k.t === T.WETMEADOW && k.c > 0.5 && !k.b, count("fritillary"), S.year + 2), 0.1);
    if (S.sp.woodpecker.n) add("woodpecker", pick((k) => k.t === T.ANCIENT, count("woodpecker"), S.year + 3), 1.45);
  }

  /* ---------- particles: smoke, dust, sparkle, rain ---------- */
  const parts = [];
  function puff(x, y, z, n, col, up = 0.5, spread = 0.9, life = 1.2, size = 0.35) {
    if (reduced()) n = Math.ceil(n / 6);
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: C(col), depthWrite: false, opacity: 0.9 })); s.position.set(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3); s.scale.setScalar(size * (0.6 + Math.random())); scene.add(s); parts.push({ s, v: [(Math.random() - 0.5) * spread, up * (0.5 + Math.random()), (Math.random() - 0.5) * spread], t: 0, life: life * (0.7 + Math.random() * 0.6) }); }
  }
  const rainGeo = new THREE.BufferGeometry(), rainN = 1400, rp = new Float32Array(rainN * 6);
  for (let i = 0; i < rainN; i++) { const x = (Math.random() - 0.5) * 34, y = Math.random() * 12, z = (Math.random() - 0.5) * 34; rp.set([x, y, z, x - 0.05, y - 0.45, z], i * 6); }
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.55 })); rain.visible = false; rain.frustumCulled = false; scene.add(rain);
  let weather = null, weatherT = 0;

  /* ---------- cursor and previews ---------- */
  const frame = (col) => { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, depthTest: false }); for (const [x, z, w, d] of [[0, -0.47, 1, 0.07], [0, 0.47, 1, 0.07], [-0.47, 0, 0.07, 1], [0.47, 0, 0.07, 1]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), m); q.position.set(x, 0, z); g.add(q); } g.renderOrder = 6; g.userData.m = m; return g; };
  const cursor = frame(0xffffff); cursor.visible = false; scene.add(cursor);
  const ghost = new THREE.Group(); scene.add(ghost);
  function setCursor(i, color = 0xffffff) { cursor.visible = i != null; if (i == null) return; cursor.position.set(W(i), groundY(i) + 0.07, Z(i)); cursor.userData.m.color.set(color); }
  function setPreview(type, i, path, ok) {
    for (const c of ghost.children.slice()) { ghost.remove(c); for (const list of [smokers, spinners]) for (let n = list.length - 1; n >= 0; n--) { let o = list[n].g || list[n].o; while (o && o !== c) o = o.parent; if (o) list.splice(n, 1); } }
    if (!type || i == null) return;
    const g = model(type, i); g.position.set(W(i), groundY(i) + 0.05, Z(i));
    g.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.6; if (o.material.emissive) { o.material.emissive = C(ok ? 0x1d8f55 : 0xc0392b); o.material.emissiveIntensity = 0.5; } o.castShadow = false; } });
    ghost.add(g);
    (path || []).forEach((j) => { const f = frame(ok ? 0xffe08a : 0xff6b57); f.scale.set(0.6, 1, 0.6); f.position.set(W(j), groundY(j) + (S.tiles[j].t === T.RIVER ? 0.45 : 0.06), Z(j)); ghost.add(f); });
  }

  /* ---------- camera ---------- */
  const view = { tx: 0.5, tz: 0.5, az: 0.62, el: 0.78, dist: 34 };
  const goal = { ...view };
  let fly = null, idle = 0;
  function applyCam() {
    const k = reduced() ? 1 : 0.16;
    for (const p of ["tx", "tz", "az", "el", "dist"]) view[p] = lerp(view[p], goal[p], k);
    const a = camera.aspect, fit = a < 1 ? Math.min(1.9, 1.15 / a) : 1;
    const d = view.dist * fit, ce = Math.cos(view.el);
    camera.position.set(view.tx + Math.sin(view.az) * ce * d, Math.sin(view.el) * d, view.tz + Math.cos(view.az) * ce * d);
    camera.lookAt(view.tx, 0.3, view.tz);
  }
  const clampView = () => { goal.tx = Math.max(-14, Math.min(14, goal.tx)); goal.tz = Math.max(-14, Math.min(14, goal.tz)); goal.dist = Math.max(7, Math.min(58, goal.dist)); goal.el = Math.max(0.36, Math.min(1.35, goal.el)); };
  function pan(dx, dy) { const s = goal.dist * 0.0017, sn = Math.sin(goal.az), cs = Math.cos(goal.az); goal.tx += (-dx * cs - dy * sn / Math.sin(goal.el)) * s; goal.tz += (dx * sn - dy * cs / Math.sin(goal.el)) * s; clampView(); idle = 0; }
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  function pickAt(cx, cy) {
    const r = canvas.getBoundingClientRect(); mouse.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(mouse, camera);
    for (const w of wild) { const v = new THREE.Vector3(); w.g.getWorldPosition(v); if (ray.ray.distanceToPoint(v) < 0.55) return { sp: w.sp, i: w.i }; }
    const hit = terrain && ray.intersectObject(terrain)[0]; if (!hit) return null;
    const x = Math.floor(hit.point.x + N / 2), y = Math.floor(hit.point.z + N / 2); if (x < 0 || y < 0 || x >= N || y >= N) return null;
    return { i: idx(x, y) };
  }
  canvas.style.touchAction = "none";
  const ptr = new Map(); let travel = 0, pinch = 0, ang = 0;
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); if (ptr.size === 1) travel = 0; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); ang = Math.atan2(b.y - a.y, b.x - a.x); travel = 99; } idle = 0; });
  canvas.addEventListener("pointermove", (e) => {
    const p = ptr.get(e.pointerId);
    if (!p) { if (e.pointerType === "mouse" && cb.onHover) { const h = pickAt(e.clientX, e.clientY); cb.onHover(h ? h.i : null, !!(h && h.sp)); } return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; travel += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x); if (d > 0 && pinch > 0) goal.dist *= pinch / d; let da = an - ang; if (Math.abs(da) < 1) goal.az -= da; goal.el += dy * 0.002; pinch = d; ang = an; clampView(); }
    else if (p.b === 2 || e.shiftKey) { goal.az -= dx * 0.006; goal.el += dy * 0.005; clampView(); }
    else if (travel > 7) pan(dx, dy);
  });
  const up = (e) => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (p && travel <= 7 && e.type === "pointerup" && p.b !== 2) { const h = pickAt(e.clientX, e.clientY); if (h) { if (h.sp) cb.onSighting?.(h.sp, h.i); else cb.onPick?.(h.i); } } };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); goal.dist *= Math.exp(e.deltaY * 0.0011); clampView(); idle = 0; }, { passive: false });

  /* ---------- loop ---------- */
  function resize() { const w = host.clientWidth || 800, h = host.clientHeight || 500; renderer.setSize(w, h, false); canvas.style.width = "100%"; canvas.style.height = "100%"; camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const ro = window.ResizeObserver ? new ResizeObserver(resize) : null; ro?.observe(host); resize();
  let raf = 0, last = performance.now(), season = 0.3, running = true;
  const sunBase = C(0xfff0d2), sunAut = C(0xffc489), sunWin = C(0xd8e6ff), sunDry = C(0xffd98a);
  function step(dt, t) {
    const still = reduced();
    if (!still) { sway.value = t; waterU.uT.value = t; idle += dt; }
    if (fly) { fly.t += dt; const k = fly.t / fly.dur; goal.az = fly.az + k * Math.PI * 2; goal.dist = 24 + Math.sin(k * Math.PI) * 16; goal.el = 0.55 + Math.sin(k * Math.PI) * 0.25; goal.tx = goal.tz = 0; view.az = goal.az; if (k >= 1) { Object.assign(goal, fly.back); view.az = fly.back.az; const f = fly.done; fly = null; f && f(); } }
    else if (idle > 25 && !still) goal.az += dt * 0.012;
    applyCam();
    for (const c of clouds) { if (!still) c.position.x += dt * 0.25; if (c.position.x > 55) c.position.x = -55; }
    for (const s of spinners) if (!still) s.o.rotation[s.ax] += s.v * dt;
    for (const s of smokers) if (!still && s.g.parent === scene && Math.random() < dt * (s.big ? 5 : 1.6)) { const v = new THREE.Vector3(s.x, s.y, s.z); s.g.localToWorld(v); puff(v.x, v.y, v.z, 1, s.big ? 0xb9b4ac : 0xe8e4da, 0.45, 0.12, 2.4, s.big ? 0.32 : 0.2); }
    for (const [i, b] of built) if (b.t < 1) { b.t = Math.min(1, b.t + dt * 0.8); const e = b.t < 1 ? b.t * (1.25 - 0.25 * b.t) : 1; b.group.scale.y = Math.max(0.02, 1.06 * e); if (!still && Math.random() < dt * 8) puff(W(i), groundY(i) + 0.1, Z(i), 1, 0xd8c39a, 0.25, 0.9, 0.8, 0.25); }
    for (const w of walkers) {
      if (w.t >= 1) { w.a = w.b; const n = nb4(w.a).filter((j) => S.tiles[j].r || S.tiles[j].b); w.b = n.length ? n[(Math.random() * n.length) | 0] : w.a; w.t = 0; if (!S.tiles[w.a].r && !S.tiles[w.a].b) { w.a = w.b = S.hall; } }
      if (!still) w.t += dt * w.v;
      const k = Math.min(1, w.t), x = lerp(W(w.a), W(w.b), k) + w.off, z = lerp(Z(w.a), Z(w.b), k) + w.off;
      const y = Math.max(0.05, lerp(groundY(w.a), groundY(w.b), k));
      w.g.position.set(x, y, z); if (w.a !== w.b) w.g.rotation.y = Math.atan2(W(w.b) - W(w.a), Z(w.b) - Z(w.a));
      const sw = still ? 0 : Math.sin(t * 9 + w.off * 30) * 0.5; w.g.userData.legs[0].rotation.x = sw; w.g.userData.legs[1].rotation.x = -sw;
    }
    for (const b of birds) { if (!still) b.a += dt * 0.16; const flap = still ? 0.2 : Math.sin(t * 6 + b.k) * 0.6; b.g.position.set(Math.cos(b.a) * b.r, b.h + Math.sin(t + b.k) * 0.15, Math.sin(b.a) * b.r); b.g.rotation.y = -b.a; b.g.userData.w[0].rotation.z = flap; b.g.userData.w[1].rotation.z = -flap; }
    for (const w of wild) {
      if (still) continue;
      if (w.sp === "otter") { w.g.position.z = Z(w.i) + Math.sin(t * 0.6 + w.ph) * 0.45; w.g.position.y = w.y + Math.sin(t * 3 + w.ph) * 0.025 - 0.14; w.g.rotation.y = Math.cos(t * 0.6 + w.ph) > 0 ? 0 : Math.PI; }
      else if (w.sp === "crayfish") { w.g.position.x = W(w.i) + Math.sin(t * 0.4 + w.ph) * 0.2; w.g.position.y = w.y - 0.3; w.g.rotation.y += dt * 0.3; }
      else if (w.sp === "fritillary") w.g.children.forEach((b, n) => { if (!b.userData.w) return; const f = Math.sin(t * 14 + n * 2) * 0.9; b.userData.w[0].rotation.z = f; b.userData.w[1].rotation.z = -f; b.position.x = Math.sin(t * 0.7 + n * 1.7 + w.ph) * 0.6; b.position.z = Math.cos(t * 0.5 + n * 2.1) * 0.6; b.position.y = 0.3 + Math.sin(t * 2 + n) * 0.1; });
      else w.g.position.y = w.y + Math.abs(Math.sin(t * 9 + w.ph)) * 0.03;
      w.g.userData.halo.material.opacity = 0.4 + Math.sin(t * 2.5 + w.ph) * 0.22;
    }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; p.s.position.x += p.v[0] * dt; p.s.position.y += p.v[1] * dt; p.s.position.z += p.v[2] * dt; p.s.material.opacity = Math.max(0, 0.75 * (1 - p.t / p.life)); p.s.scale.multiplyScalar(1 + dt * 0.35); if (p.t > p.life) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); } }
    if (weather) { weatherT -= dt; if (weatherT <= 0) { weather = null; rain.visible = false; } }
    if (rain.visible && !still) { for (let i = 0; i < rainN; i++) { let y = rp[i * 6 + 1] - dt * 11; if (y < 0) y += 12; rp[i * 6 + 1] = y; rp[i * 6 + 4] = y - 0.45; } rainGeo.attributes.position.needsUpdate = true; }
    floodT = Math.max(0, floodT - dt); waterLift = lerp(waterLift, floodT > 0 ? 0.13 : 0, 0.05); if (water) water.position.y = waterLift;
    /* seasons colour the light: spring, summer, autumn, winter */
    const s = season % 1, target = weather === "dry" ? sunDry : s > 0.55 && s < 0.78 ? sunAut : s >= 0.78 ? sunWin : sunBase;
    sun.color.lerp(target, 0.04); sun.intensity = lerp(sun.intensity, weather === "flood" || weather === "storm" ? 0.9 : s >= 0.78 ? 1.6 : 2.1, 0.04);
    hemi.intensity = lerp(hemi.intensity, weather ? 0.7 : 0.85, 0.04);
  }
  function frameLoop(now) {
    if (!running) return;
    raf = requestAnimationFrame(frameLoop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt, now / 1000); renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frameLoop);

  return {
    is3d: true, canvas,
    sync(state, q, { animate = true } = {}) {
      const first = !S || S.hall === undefined; S = state; quality = q;
      const key = state.tiles.map((k) => `${k.h}${k.t === T.RIVER || k.t === T.WETLAND ? k.t : "-"}`).join("");
      if (key !== this._tk) { buildTerrain(); this._tk = key; }
      paintGround(); buildWater(q); syncBuildings(animate && !first); syncPlants(); syncMarks(); syncPeople(); syncWild(); paintOverlay();
    },
    setOverlay(n) { overlayName = n; showFertile = n === "land"; syncMarks(); paintOverlay(); },
    setFertile(v) { if (showFertile === v) return; showFertile = v; syncMarks(); },
    setCursor, setPreview,
    setSeason(v) { season = v; },
    weather(kind, secs = 9) { weather = kind; weatherT = secs; rain.visible = kind === "flood" || kind === "storm"; if (kind === "flood") floodT = secs; },
    celebrate(i, col = 0xffe36b) { const j = i ?? S.hall; puff(W(j), groundY(j) + 0.3, Z(j), 46, col, 2.2, 2.6, 1.7, 0.26); },
    focus(i, dist) { goal.tx = W(i); goal.tz = Z(i); if (dist) goal.dist = dist; clampView(); idle = 0; },
    pan, rotate(da) { goal.az += da; idle = 0; }, tilt(d) { goal.el += d; clampView(); }, zoom(f) { goal.dist *= f; clampView(); },
    viewTarget() { return [view.tx + N / 2, view.tz + N / 2]; },
    overview() { Object.assign(goal, { tx: 0.5, tz: 0.5, az: 0.62, el: 0.78, dist: 34 }); },
    flyover(dur, done) { if (reduced()) { done && done(); return; } fly = { t: 0, dur, az: goal.az, back: { ...goal }, done }; },
    skipFly() { if (fly) fly.t = fly.dur; },
    screenshot(w = 360) { applyCam(); renderer.render(scene, camera); const c = document.createElement("canvas"); c.width = w; c.height = Math.round((w * canvas.height) / canvas.width); c.getContext("2d").drawImage(canvas, 0, 0, c.width, c.height); try { return c.toDataURL("image/jpeg", 0.72); } catch (e) { return ""; } },
    renderNow(dt = 0.016) { step(dt, performance.now() / 1000); renderer.render(scene, camera); },
    pickAt,
    dispose() { running = false; cancelAnimationFrame(raf); ro?.disconnect(); renderer.dispose(); canvas.remove(); },
  };
}

/* ---------- calm fallback without WebGL: a clear 2D map with the same controls ---------- */
function create2D(host, cb) {
  const c = document.createElement("canvas"); c.width = c.height = N * 28; c.style.cssText = "width:100%;height:100%;object-fit:contain;touch-action:none"; host.append(c);
  const g = c.getContext("2d"); let S = null, cur = null, ov = "";
  const col = ["#2f5a24", "#4d8436", "#7a9440", "#5d6b3a", "#9cc55a", "#6fb56a", "#4a9a86", "#2b86b8", "#c69a4a", "#b89b72", "#8f8a84", "#c8bda4"];
  const draw = () => {
    if (!S) return;
    S.tiles.forEach((k, i) => { const x = (i % N) * 28, y = Math.floor(i / N) * 28; g.fillStyle = col[k.t]; g.fillRect(x, y, 28, 28); g.fillStyle = "#fff"; g.font = "bold 12px system-ui"; g.textAlign = "center";
      if (k.r) { g.fillStyle = "#e9d6a8"; g.fillRect(x + 9, y + 9, 10, 10); }
      if (k.b) { g.fillStyle = "#4a2d18"; g.fillRect(x + 4, y + 4, 20, 20); g.fillStyle = "#fff"; g.fillText(k.b.slice(0, 2).toUpperCase(), x + 14, y + 19); }
      else if (k.dep) g.fillText(k.dep.slice(0, 2), x + 14, y + 19);
      if (k.p) { g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, 22, 22); }
      if (ov === "habitat") { g.fillStyle = `hsla(${Math.min(1, habitatValue(k) / 0.85) * 130},85%,45%,.75)`; g.fillRect(x, y, 28, 28); } });
    if (cur != null) { g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect((cur % N) * 28 + 1, Math.floor(cur / N) * 28 + 1, 26, 26); }
  };
  const at = (e) => { const r = c.getBoundingClientRect(), s = Math.min(r.width, r.height), x = Math.floor(((e.clientX - r.left - (r.width - s) / 2) / s) * N), y = Math.floor(((e.clientY - r.top - (r.height - s) / 2) / s) * N); return x >= 0 && y >= 0 && x < N && y < N ? idx(x, y) : null; };
  c.addEventListener("click", (e) => { const i = at(e); if (i != null) cb.onPick?.(i); });
  c.addEventListener("pointermove", (e) => cb.onHover?.(at(e)));
  const noop = () => {};
  return { is3d: false, canvas: c, sync(s) { S = s; draw(); }, setOverlay(n) { ov = n; draw(); }, setFertile: noop, setCursor(i) { cur = i; draw(); }, setPreview: noop, setSeason: noop, weather: noop, celebrate: noop, focus: noop, pan: noop, rotate: noop, tilt: noop, zoom: noop, overview: noop, flyover(d, done) { done && done(); }, skipFly: noop, screenshot: () => "", renderNow: noop, viewTarget: () => [N / 2, N / 2], dispose() { c.remove(); } };
}
