/* Lantern Street Run - the night street, the van and the cameras.
   The scene only SHOWS things; drive-ui.js owns position, speed, velocity and progress.
   World: metres. North = -z. Main street runs north from z=+30 to z=-215; a cross street runs east-west at z=-100.
   Everything static is merged into one mesh per material, then mirrored under a see-through wet road. */
import { loadThree } from "../../../../../../engine/game/assets.js?v=29";

export async function initScene(host, opts = {}) {
  let THREE;
  try { THREE = await loadThree(); } catch { return null; }
  const cvs = document.createElement("canvas");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, powerPreference: "high-performance" }); } catch { return null; }
  host.prepend(cvs);
  cvs.className = "ls-canvas"; cvs.tabIndex = 0; cvs.setAttribute("aria-label", opts.label || "3D street");

  const small = Math.min(innerWidth, innerHeight) < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const scene = new THREE.Scene();
  scene.background = C(0x0d1830);
  scene.fog = new THREE.FogExp2(C(0x151c30), 0.0085);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 700);

  /* ---------- seeded random so the street is the same every visit ---------- */
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- canvas textures ---------- */
  function tex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  const speckle = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() < .5 ? "0,0,0" : "255,230,190"},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } };
  const woodT = tex(256, 256, (g, w, h) => {
    for (let x = 0; x < w; x += 32) {
      const l = 20 + rnd() * 12; g.fillStyle = `hsl(22,48%,${l}%)`; g.fillRect(x, 0, 32, h);
      for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(20,8,2,${rnd() * .5})`; g.beginPath(); const xx = x + rnd() * 30; g.moveTo(xx, 0); g.bezierCurveTo(xx + rnd() * 6 - 3, h * .3, xx + rnd() * 6 - 3, h * .7, xx, h); g.stroke(); }
      g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(x, 0, 2, h);
    }
    speckle(g, w, h, 900, .25);
  });
  const plasterT = tex(256, 256, (g, w, h) => { g.fillStyle = "#a88a66"; g.fillRect(0, 0, w, h); speckle(g, w, h, 5000, .12); });
  const tileT = tex(128, 128, (g, w, h) => {
    g.fillStyle = "#3a404c"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, "#1c2028"); gr.addColorStop(.5, "#5b6474"); gr.addColorStop(1, "#1c2028"); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
    for (let y = 0; y < h; y += 32) { g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, y, w, 4); }
  });
  const shojiT = tex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 80, 8, 64, 70, 90); gr.addColorStop(0, "#ffd58a"); gr.addColorStop(1, "#8a4a16");
    g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#3a1c0a";
    for (let x = 0; x <= w; x += 21) g.fillRect(x, 0, 4, h);
    for (let y = 0; y <= h; y += 32) g.fillRect(0, y, w, 4);
  });
  const stoneT = tex(512, 512, (g, w, h) => {
    g.fillStyle = "#14100d"; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 42.6, row++) for (let x = -64 + (row % 2) * 40; x < w; x += 85.3) {
      const l = 30 + rnd() * 18; g.fillStyle = `hsl(${22 + rnd() * 14},${10 + rnd() * 12}%,${l}%)`;
      g.beginPath(); const rx = x + 3, ry = y + 3, rw = 79, rh = 37, r = 7;
      g.moveTo(rx + r, ry); g.arcTo(rx + rw, ry, rx + rw, ry + rh, r); g.arcTo(rx + rw, ry + rh, rx, ry + rh, r); g.arcTo(rx, ry + rh, rx, ry, r); g.arcTo(rx, ry, rx + rw, ry, r); g.fill();
      g.fillStyle = "rgba(255,240,210,.10)"; g.fillRect(rx + 6, ry + 2, rw - 12, 3);
    }
    speckle(g, w, h, 9000, .22);
  });
  const lanternT = tex(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ff7a1e"); gr.addColorStop(.5, "#ffe39a"); gr.addColorStop(1, "#ff6a14");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(130,50,0,.55)"; g.lineWidth = 2; for (let y = 8; y < h; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = "#4a1200"; g.font = "bold 44px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("祭", 64, 64); g.fillText("灯", 192, 64);
  });
  const clothT = tex(128, 128, (g, w, h) => { g.fillStyle = "#e7d7b4"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(90,50,20,.25)"; for (let x = 0; x < w; x += 42) g.fillRect(x, 0, 3, h); speckle(g, w, h, 700, .12); g.fillStyle = "#7a1d12"; g.beginPath(); g.arc(64, 58, 22, 0, 7); g.fill(); });
  const glowT = tex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,190,90,.95)"); gr.addColorStop(.3, "rgba(255,120,30,.35)"); gr.addColorStop(1, "rgba(255,90,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });

  /* ---------- materials ---------- */
  const std = o => new THREE.MeshStandardMaterial(o);
  const M = {
    wood: std({ map: woodT, roughness: .7, color: C(0xffffff) }),
    dark: std({ map: woodT, roughness: .65, color: C(0x7a5540) }),
    plaster: std({ map: plasterT, roughness: .95 }),
    tile: std({ map: tileT, roughness: .45, metalness: .25 }),
    stone: std({ map: stoneT, roughness: .8, color: C(0x9a9488) }),
    shoji: new THREE.MeshBasicMaterial({ map: shojiT }),
    lantern: new THREE.MeshBasicMaterial({ map: lanternT, color: new THREE.Color(1.5, 1.35, 1.2) }),
    cloth: std({ map: clothT, roughness: .9, side: THREE.DoubleSide, emissive: C(0x3a1c08) }),
    red: std({ color: C(0xc62f16), roughness: .45, emissive: C(0x3a0800) }),
    black: std({ color: C(0x14100e), roughness: .5, metalness: .4 }),
    leaf: std({ color: C(0x2f5a2a), roughness: .9, flatShading: true }),
    pot: std({ color: C(0x8a4a2e), roughness: .8 }),
  };

  /* ---------- batching: collect placed geometry, merge one mesh per material ---------- */
  let bins = {}; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let frame = new THREE.Matrix4();
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(.5, .5, 1, 8),
    ball: new THREE.SphereGeometry(.5, 16, 12),
    bush: new THREE.IcosahedronGeometry(.5, 0),
    plane: new THREE.PlaneGeometry(1, 1),
    torus: new THREE.TorusGeometry(.5, .045, 6, 20),
  };
  function add(geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, uvx = 1, uvy = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (uvx !== 1 || uvy !== 1) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvx, uv.getY(i) * uvy); }
    m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz));
    g.applyMatrix4(m4.premultiply(frame));
    (bins[mat] || (bins[mat] = [])).push(g);
  }
  const lanternSpots = [], balconies = [];
  let pseed = 11;
  const prnd = () => (pseed = (pseed * 16807) % 2147483647) / 2147483647;

  /* ---------- one machiya house. Local frame: +x = into the street, z = along the street ---------- */
  function house(w) {
    const h1 = 3.5 + rnd() * .5, h2 = 2.7 + rnd() * .8, wm = rnd() < .5 ? "wood" : "dark";
    add(G.box, wm, -2.6, h1 / 2, 0, 5, h1, w - .12, 0, 0, 0, w / 3, h1 / 3);
    add(G.box, "stone", -.02, .2, 0, .24, .4, w, 0, 0, 0, w / 2, .2);
    // glowing sliding doors behind a timber lattice
    const open = rnd() * (w - 3) - (w - 3) / 2;
    add(G.plane, "shoji", -.085, 1.6, open, 2.3, 2.5, 1, 0, Math.PI / 2, 0, 2, 2);
    for (let z = -w / 2 + .25; z < w / 2 - .2; z += .19) add(G.box, "dark", .02, 1.72, z, .07, Math.abs(z - open) < 1.1 ? .5 : 2.7, .06);
    for (const y of [.42, 1.05, 2.5, 3.08]) add(G.box, "dark", .05, y, 0, .08, .09, w - .2);
    for (const z of [-w / 2 + .1, w / 2 - .1, open - 1.2, open + 1.2]) add(G.box, "dark", .08, h1 / 2, z, .16, h1, .16);
    // noren curtain
    if (rnd() < .55) for (let i = 0; i < 3; i++) add(G.plane, "cloth", .28, 2.45, open - .7 + i * .7, .66, .95, 1, 0, Math.PI / 2, 0);
    // tiled eave with rows of tiles
    add(G.box, "tile", .42, h1 + .12, 0, 1.75, .16, w + .1, 0, 0, -.33, 1, w);
    for (let z = -w / 2 + .15; z < w / 2; z += .34) {
      add(G.cyl, "tile", .42, h1 + .24, z, .15, 1.8, .15, 0, 0, Math.PI / 2 - .33);
      add(G.cyl, "black", 1.26, h1 - .05, z, .19, .08, .19, 0, 0, Math.PI / 2 - .33);
    }
    for (let z = -w / 2 + .4; z < w / 2; z += .7) add(G.box, "dark", .38, h1 - .12, z, 1.4, .1, .1, 0, 0, -.33);
    // upper floor, windows, balcony
    add(G.box, "plaster", -2.9, h1 + h2 / 2 + .2, 0, 4.9, h2, w - .14, 0, 0, 0, w / 4, 1);
    for (const z of [-w / 4, w / 4]) {
      add(G.plane, rnd() < .6 ? "shoji" : "dark", -.43, h1 + 1.6, z, w / 2.8, 1.3, 1, 0, Math.PI / 2, 0, 2, 1);
      for (let k = -3; k <= 3; k++) add(G.box, "dark", -.38, h1 + 1.6, z + k * w / 19, .05, 1.35, .045);
    }
    for (const z of [-w / 2 + .1, 0, w / 2 - .1]) add(G.box, "dark", -.4, h1 + h2 / 2 + .2, z, .14, h2, .14);
    if (rnd() < .8) {
      if (prnd() < .75) balconies.push({ frame: frame.clone(), y: h1 + .75, z: (prnd() - .5) * (w - 2) });
      add(G.box, "dark", -.15, h1 + .7, 0, .65, .1, w - .4);
      add(G.box, "dark", .15, h1 + 1.45, 0, .08, .08, w - .4);
      for (let z = -w / 2 + .3; z < w / 2 - .2; z += .24) add(G.box, "dark", .15, h1 + 1.08, z, .05, .72, .05);
    }
    const top = h1 + h2 + .3;
    add(G.box, "tile", -.15, top, 0, 1.6, .18, w + .15, 0, 0, -.3, 1, w);
    for (let z = -w / 2 + .15; z < w / 2; z += .34) add(G.cyl, "tile", -.15, top + .11, z, .14, 1.65, .14, 0, 0, Math.PI / 2 - .3);
    add(G.box, "tile", -2.7, top + .75, 0, 4.3, .16, w + .15, 0, 0, .22, 2, w);
    // paper lantern on a bracket
    if (rnd() < .82) {
      const z = (rnd() - .5) * (w - 1.4), y = 2.55 + rnd() * .25;
      add(G.box, "black", .4, y + .46, z, .9, .05, .05);
      add(G.ball, "lantern", .8, y, z, .58, .72, .58, 0, rnd() * 6, 0, 1, 1);
      add(G.cyl, "black", .8, y + .37, z, .3, .09, .3); add(G.cyl, "black", .8, y - .37, z, .3, .09, .3);
      lanternSpots.push(v.set(.8, y, z).applyMatrix4(frame).clone());
    }
    // plants, bench or bicycle by the wall
    const r = rnd(), pz = (rnd() - .5) * (w - 1.6);
    if (r < .45) for (let i = 0; i < 3; i++) { add(G.cyl, "pot", .42, .24, pz + i * .48, .36, .45, .36); add(G.bush, "leaf", .42, .68 + rnd() * .15, pz + i * .48, .55, .7, .55, rnd(), rnd(), rnd()); }
    else if (r < .7) bicycle(.62, pz);
  }
  function bicycle(x, z) {
    for (const d of [-.62, .62]) { add(G.torus, "black", x, .44, z + d, .86, .86, .86, 0, Math.PI / 2, 0); for (let a = 0; a < 3.1; a += .52) add(G.box, "black", x, .44, z + d, .012, .82, .012, a, 0, 0); }
    add(G.box, "black", x, .62, z - .16, .05, .05, .9, .42, 0, 0); add(G.box, "black", x, .62, z + .2, .05, .7, .05, -.35, 0, 0);
    add(G.box, "black", x, .78, z, .05, .05, .9); add(G.box, "black", x, .72, z - .6, .05, .62, .05, .25, 0, 0);
    add(G.box, "black", x, 1.05, z - .68, .5, .04, .05); add(G.box, "black", x, 1.02, z + .34, .12, .07, .34);
    add(G.box, "dark", x, .86, z - .9, .34, .28, .32);
  }

  /* ---------- lay out the streets ---------- */
  const W = 6.4; // distance from the centre line to the house fronts
  function row(from, to, place) {
    for (let a = from; a < to - 2.5;) { const w = Math.min(4.6 + rnd() * 2.4, to - a); place(a + w / 2); house(w); a += w; }
  }
  for (const side of [-1, 1]) {
    const main = z => { frame.makeRotationY(side < 0 ? 0 : Math.PI).setPosition(side * W, 0, z); };
    row(-93.6, 34, main);
    // cross street: fronts face the road at z = -100
    const cross = x => { frame.makeRotationY(side < 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(x, 0, -100 - side * W); };
    row(-92, -W, cross); row(W, 92, cross);
  }
  // the long north street: one 107.6 m block of houses, repeated (shared geometry keeps it light)
  const TL = 107.6, NT = 19, END = -214 - (NT - 1) * TL;
  const base = bins, ls0 = lanternSpots.length, b0 = balconies.length; bins = {};
  for (const side of [-1, 1]) row(-214, -106.4, z => frame.makeRotationY(side < 0 ? 0 : Math.PI).setPosition(side * W, 0, z));
  const tileBins = bins; bins = base;
  const tileSpots = lanternSpots.slice(ls0), tileBalc = balconies.slice(b0);
  for (let k = 1; k < NT; k++) {
    tileSpots.forEach(p => lanternSpots.push(p.clone().setZ(p.z - k * TL)));
    tileBalc.forEach((b, i) => { if ((i + k) % 2) balconies.push({ ...b, frame: new THREE.Matrix4().makeTranslation(0, 0, -k * TL).multiply(b.frame) }); });
  }
  frame.identity();
  // torii gates at the far end, telephone poles and wires
  for (const z of [END - 8, END - 18]) {
    for (const x of [-4.3, 4.3]) { add(G.cyl, "red", x, 3.3, z, .62, 6.6, .62); add(G.cyl, "black", x, .3, z, .78, .6, .78); }
    add(G.box, "red", 0, 5.55, z, 10.2, .42, .42); add(G.box, "red", 0, 6.65, z, 11.4, .5, .6); add(G.box, "black", 0, 7.02, z, 12, .26, .8); add(G.box, "red", 0, 6.1, z, .5, .7, .3);
  }
  for (let z = 14; z > -200; z -= 34) { add(G.cyl, "black", 5.25, 4.6, z, .24, 9.2, .24); add(G.box, "black", 5.25, 8.6, z, 1.4, .08, .08); for (const dx of [-.5, .5]) add(G.box, "black", 5.25 + dx, 8.7, z - 17, .02, .02, 34); }

  function merge(list) {
    let n = 0; list.forEach(g => n += g.attributes.position.count);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    list.forEach(g => { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); uv.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); });
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere(); return out;
  }
  const mirror = new THREE.Group(); mirror.scale.y = -1; scene.add(mirror);
  for (const k in bins) { const geo = merge(bins[k]); scene.add(new THREE.Mesh(geo, M[k])); if (!small) mirror.add(new THREE.Mesh(geo, M[k])); }

  const tiles = [];
  { const geos = Object.entries(tileBins).map(([k, list]) => [k, merge(list)]);
    for (let k = 0; k < NT; k++) {
      const a = new THREE.Group(), b = new THREE.Group(); a.position.z = b.position.z = -k * TL;
      geos.forEach(([m, g]) => { a.add(new THREE.Mesh(g, M[m])); if (!small) b.add(new THREE.Mesh(g, M[m])); });
      scene.add(a); mirror.add(b); tiles.push({ a, b, z: -160.2 - k * TL });
    } }

  /* ---------- wet cobbled road: slightly see-through, so the mirrored street shows as reflections ---------- */
  stoneT.repeat.set(1, 1);
  const road = (w, d, x, z, y) => {
    const t = stoneT.clone(); t.needsUpdate = true; t.repeat.set(w / 5, d / 5);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std({ map: t, bumpMap: t, bumpScale: .05, roughness: .28, metalness: .15, transparent: !small, opacity: small ? 1 : .8 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; scene.add(m);
  };
  road(13, 36 - (END - 24), 0, (36 + END - 24) / 2, 0); road(85.5, 13, -49.25, -100, 0); road(85.5, 13, 49.25, -100, 0);
  const curb = std({ color: C(0x6d6358), roughness: .6 });
  for (const x of [-4.7, 4.7]) for (const [a, b] of [[-95, 34], [END, -105]]) { const c = new THREE.Mesh(G.box, curb); c.scale.set(.28, .1, b - a); c.position.set(x, .05, (a + b) / 2); scene.add(c); }

  /* ---------- distance markers (position = metres north of the start line) ---------- */
  function sign(text, x, z, color = "#ffd23f", w = 2.2) {
    const t = tex(256, 128, g => { g.fillStyle = "rgba(10,14,30,.88)"; g.fillRect(4, 24, 248, 80); g.strokeStyle = color; g.lineWidth = 6; g.strokeRect(4, 24, 248, 80); g.fillStyle = color; g.font = "bold 52px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 66); });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
    sp.scale.set(w, w / 2, 1); sp.position.set(x, 1.5, z); scene.add(sp); return sp;
  }
  const line = (z, color, x = 0, w = 9, d = .22) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: C(color), transparent: true, opacity: .75 })); m.rotation.x = -Math.PI / 2; m.position.set(x, .02, z); m.renderOrder = 2; scene.add(m); return m; };
  for (let m = -20; m <= -END - 40; m += m < 180 ? 20 : m === 180 ? 20 : 100) { line(-m, m === 0 ? 0x5dffb0 : 0xffd23f, 0, 9, m === 0 ? .5 : .16); sign(`${m} m`, -3.7, -m, m === 0 ? "#5dffb0" : "#ffd23f", 1.6); }

  /* ---------- target beacon (steady, no flashing) ---------- */
  const beacon = new THREE.Group(); scene.add(beacon); beacon.visible = false;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 9, 28, 1, true), new THREE.MeshBasicMaterial({ color: C(0x39f0ff), transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 4.5; beacon.add(beam);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, .12, 8, 40), new THREE.MeshBasicMaterial({ color: C(0x7dfcff) })); ring.rotation.x = Math.PI / 2; ring.position.y = .12; beacon.add(ring);

  /* ---------- glows, sky, moon, stars, hills ---------- */
  const glowMat = new THREE.SpriteMaterial({ map: glowT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 });
  const glows = lanternSpots.map(p => { const g = new THREE.Sprite(glowMat); g.position.copy(p); g.scale.set(2.6, 2.6, 1); scene.add(g); return g; });
  const sky = new THREE.Group(); scene.add(sky);   // stars, moon and hills travel with the van
  { const n = 700, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = rnd() * 6.28, ph = rnd() * 1.3, r = 450; a.set([Math.cos(th) * Math.cos(ph) * r, Math.sin(ph) * r + 30, Math.sin(th) * Math.cos(ph) * r - 90], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); sky.add(new THREE.Points(g, new THREE.PointsMaterial({ color: C(0xdfe8ff), size: 1.6, sizeAttenuation: false, fog: false }))); }
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: C(0xfff1c9), fog: false })); moon.position.set(-70, 130, -380); sky.add(moon);
  const hillMat = new THREE.MeshBasicMaterial({ color: C(0x0a1424) });
  for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.ConeGeometry(50 + rnd() * 40, 45 + rnd() * 35, 7), hillMat); h.position.set(-200 + i * 50 + rnd() * 20, 8, -285 - rnd() * 30); sky.add(h); }

  /* ---------- lights: moonlight plus a pool of warm lights that follow the nearest lanterns ---------- */
  scene.add(new THREE.HemisphereLight(C(0x6b82c8), C(0x4a2a14), .55));
  const moonLight = new THREE.DirectionalLight(C(0x9db4ff), .35); moonLight.position.set(-40, 80, -30); scene.add(moonLight);
  const pool = Array.from({ length: small ? 5 : 9 }, () => { const l = new THREE.PointLight(C(0xff8a2a), 1.6, 15, 1.7); scene.add(l); return l; });

  /* ---------- neighbours on the balconies: they wave and say hello as the van goes by ---------- */
  const solid = h => std({ color: C(h), roughness: .75, emissive: C(h).multiplyScalar(.22) });
  const robes = [0xd9486b, 0x2e86c8, 0x8a5bd1, 0x2f9e6f, 0xe0912a, 0xc8432f].map(solid);
  const skins = [0xf1c9a0, 0xc98e62, 0x8d5a3b, 0xf6d7b8].map(solid);
  const hairs = [0x1a1210, 0x3b2412, 0xb9b4ae, 0x8a3b12].map(h => std({ color: C(h), roughness: .6 }));
  const eyeMat = new THREE.MeshBasicMaterial({ color: C(0x140c08) });
  const robeGeo = new THREE.CylinderGeometry(.19, .34, .86, 10), ball = G.ball;
  const hello = (opts.hello || ["Hello!"]).map(text => tex(256, 128, g => {
    g.fillStyle = "#fff8e8"; g.beginPath(); g.moveTo(20, 16); g.arcTo(244, 16, 244, 92, 24); g.arcTo(244, 92, 12, 92, 24); g.lineTo(140, 92); g.lineTo(112, 122); g.lineTo(104, 92); g.arcTo(12, 92, 12, 16, 24); g.arcTo(12, 16, 244, 16, 24); g.fill();
    g.fillStyle = "#3a1c0a"; g.font = `bold ${text.length > 11 ? 30 : 42}px system-ui,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 55);
  }));
  const people = balconies.map((b, i) => {
    const root = new THREE.Group(); root.matrixAutoUpdate = false; root.matrix.copy(b.frame); scene.add(root);
    const g = new THREE.Group(); g.position.set(-.05, b.y, b.z); g.scale.setScalar(1.3); root.add(g);
    const robe = robes[i % robes.length], skin = skins[(i * 3) % skins.length], hair = hairs[(i * 5) % hairs.length];
    const mk = (geo, mat, x, y, z, sx, sy, sz, to = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); to.add(m); return m; };
    mk(robeGeo, robe, 0, .46, 0, 1, 1, 1);
    mk(ball, skin, 0, 1.1, 0, .36, .38, .36); mk(ball, hair, -.04, 1.19, 0, .39, .31, .4);
    for (const z of [-.07, .07]) mk(ball, eyeMat, .17, 1.11, z, .045, .06, .045);
    const arms = [-1, 1].map(side => {
      const a = new THREE.Group(); a.position.set(.02, .8, side * .23); g.add(a);
      mk(G.cyl, robe, 0, -.2, 0, .13, .42, .13, a); mk(ball, skin, 0, -.45, 0, .14, .14, .14, a);
      a.rotation.x = -side * .25; return a;
    });
    const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: hello[i % hello.length], transparent: true, depthWrite: false }));
    bubble.position.set(.3, 1.72, 0); bubble.scale.set(2.3, 1.15, 1); bubble.visible = false; g.add(bubble);
    root.updateMatrixWorld(true);
    return { root, g, arms, bubble, at: g.getWorldPosition(new THREE.Vector3()), met: false, honk: 0, phase: i * 1.7 };
  });

  /* ---------- lantern coins to collect (drive-ui decides when one is picked up) ---------- */
  const coinMat = new THREE.MeshStandardMaterial({ color: C(0xffc93a), metalness: .85, roughness: .25, emissive: C(0x7a4a00) });
  const coinGeo = new THREE.CylinderGeometry(.42, .42, .09, 24);
  let coins = [];

  /* ---------- things in the road to steer round (drive-ui decides when the van bumps one) ---------- */
  const orange = std({ color: C(0xff6a14), roughness: .5, emissive: C(0x6a2400) }), white = std({ color: C(0xf6f1e4), roughness: .5, emissive: C(0x555044) });
  const catMat = std({ color: C(0xe8a24a), roughness: .8, emissive: C(0x4a2c0a) });
  const coneGeo = new THREE.ConeGeometry(.5, 1, 16);
  let blocks = [];
  function obstacle(type) {
    const g = new THREE.Group();
    const mk = (geo, mat, x, y, z, sx, sy, sz, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz; g.add(m); return m; };
    if (type === 0) { mk(G.box, M.wood, 0, .55, 0, 1.1, 1.1, 1.1); mk(G.box, white, 0, .55, .57, .7, .12, .02); mk(G.box, M.lantern, 0, 1.25, 0, .24, .24, .24); }
    else if (type === 1) { mk(coneGeo, orange, 0, .75, 0, 1.1, 1.5, 1.1); mk(G.cyl, white, 0, .7, 0, .66, .18, .66); mk(G.box, M.black, 0, .05, 0, 1.2, .1, 1.2); }
    else if (type === 2) { mk(G.cyl, M.red, 0, .6, 0, 1.15, 1.2, 1.15, Math.PI / 2); for (const x of [-.4, .4]) mk(G.cyl, M.black, x, .6, 0, 1.2, .09, 1.2, Math.PI / 2); }
    else { mk(G.ball, catMat, 0, .45, 0, 1, .55, .55); mk(G.ball, catMat, .55, .72, 0, .5, .48, .5); for (const z of [-.14, .14]) { mk(coneGeo, catMat, .55, 1.02, z, .16, .22, .16); mk(G.ball, M.lantern, .78, .76, z, .1, .1, .1); } mk(G.cyl, catMat, -.55, .75, 0, .13, .7, .13, .6); }
    scene.add(g); return g;
  }

  /* ---------- blossom petals and celebration fireworks ---------- */
  const PN = 170, petals = new Float32Array(PN * 3);
  for (let i = 0; i < PN; i++) petals.set([(prnd() - .5) * 14, prnd() * 7, (prnd() - .5) * 44], i * 3);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(petals, 3));
  const blossom = new THREE.Points(pg, new THREE.PointsMaterial({ color: C(0xff9fc0), size: .13, transparent: true, opacity: .85, depthWrite: false })); scene.add(blossom);
  const fireworks = [];
  function firework(x, z, colour) {
    const n = 90, pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) { const a = prnd() * 6.283, c = prnd() * 2 - 1, r = Math.sqrt(1 - c * c), sp = 3 + prnd() * 3; vel.push([Math.cos(a) * r * sp, c * sp, Math.sin(a) * r * sp]); pos.set([x, 7, z], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: C(colour), size: .24, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    scene.add(p); fireworks.push({ p, vel, t: 0 });
  }

  /* ---------- the delivery van ---------- */
  const van = new THREE.Group(); scene.add(van);
  const body = new THREE.Group(); van.add(body);
  const paint = new THREE.MeshStandardMaterial({ color: C(0x1f9fb8), roughness: .22, metalness: .55, emissive: C(0x052a33) });
  const glass = std({ color: C(0x0b1b2e), roughness: .05, metalness: .9 });
  const cream = std({ color: C(0xf3ead6), roughness: .3, metalness: .3, emissive: C(0x241c10) });
  const part = (geo, mat, x, y, z, sx, sy, sz, rx = 0, rz = 0, to = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz); to.add(m); return m; };
  // van faces -z (north) when heading = 0
  part(G.box, paint, 0, .82, .1, 1.7, .72, 3.2);
  part(G.box, cream, 0, 1.55, .35, 1.62, .8, 2.45);
  part(G.box, paint, 0, 2.0, .35, 1.7, .14, 2.55);
  part(G.box, glass, 0, 1.52, -.9, 1.5, .66, .08, .18);
  for (const x of [-.82, .82]) part(G.box, glass, x, 1.55, -.3, .03, .55, .9);
  part(G.box, glass, 0, 1.6, 1.59, 1.3, .48, .03);
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.7) }), tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.5, .01, .01) });
  for (const x of [-.58, .58]) { part(G.ball, headMat, x, .88, -1.51, .3, .24, .08); part(G.box, tailMat, x, .9, 1.72, .32, .18, .05); }
  part(G.box, M.black, 0, .5, -1.55, 1.74, .2, .16); part(G.box, M.black, 0, .5, 1.75, 1.74, .2, .16);
  part(G.ball, M.lantern, 0, 2.36, .9, .55, .55, .55);
  const wheels = [];
  for (const x of [-.86, .86]) for (const z of [-1.0, 1.15]) {
    const w = new THREE.Group(); w.position.set(x, .42, z); van.add(w);
    part(G.cyl, M.black, 0, 0, 0, .82, .3, .82, 0, Math.PI / 2, w); part(G.cyl, cream, 0, 0, 0, .42, .32, .42, 0, Math.PI / 2, w);
    part(G.box, M.black, x > 0 ? .17 : -.17, 0, 0, .02, .36, .07, 0, 0, w);
    wheels.push(w);
  }
  const head = new THREE.SpotLight(C(0xfff0cc), 2.4, 34, .55, .6, 1.2); head.position.set(0, 1.1, -1.5); head.target.position.set(0, 0, -12); van.add(head, head.target);
  // velocity arrow: length = speed, direction = direction of travel
  const arrow = new THREE.Group(); scene.add(arrow);
  const am = new THREE.MeshBasicMaterial({ color: new THREE.Color(.1, 1.5, .5), depthTest: false, transparent: true, opacity: .9 });
  const shaft = new THREE.Mesh(G.box, am), tip = new THREE.Mesh(new THREE.ConeGeometry(.42, .9, 4), am);
  tip.rotation.x = -Math.PI / 2; arrow.add(shaft, tip); shaft.renderOrder = tip.renderOrder = 9;

  /* ---------- rain mist: slow drifting fireflies of dust in the lantern light ---------- */
  const DN = 260, dust = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) dust.set([(rnd() - .5) * 16, rnd() * 7, (rnd() - .5) * 50], i * 3);
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const motes = new THREE.Points(dg, new THREE.PointsMaterial({ color: C(0xffc98a), size: .07, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(motes);

  /* ---------- cheap bloom + vignette ---------- */
  const rtOpts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
  const main = renderer.capabilities.isWebGL2 && !small ? new THREE.WebGLMultisampleRenderTarget(4, 4, rtOpts) : new THREE.WebGLRenderTarget(4, 4, rtOpts);
  main.texture.encoding = THREE.sRGBEncoding;
  const bA = new THREE.WebGLRenderTarget(4, 4, rtOpts), bB = bA.clone();
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); fsScene.add(quad);
  const VS = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}";
  const blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, cut: { value: 0 } }, vertexShader: VS, depthTest: false,
    fragmentShader: "uniform sampler2D t;uniform vec2 d;uniform float cut;varying vec2 u;vec3 s(vec2 p){vec3 c=texture2D(t,p).rgb;return cut>0.?max(c-cut,0.)/(1.-cut):c;}void main(){vec3 c=s(u)*.227;c+=(s(u+d*1.385)+s(u-d*1.385))*.316;c+=(s(u+d*3.231)+s(u-d*3.231))*.070;gl_FragColor=vec4(c,1.);}" });
  const comp = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b: { value: null } }, vertexShader: VS, depthTest: false,
    fragmentShader: "uniform sampler2D t;uniform sampler2D b;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb+texture2D(b,u).rgb*.85;vec2 q=u-.5;c*=1.-dot(q,q)*.55;c=pow(c,vec3(1.04,1.06,1.1));gl_FragColor=vec4(c,1.);}" });
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };

  let W2 = 4, H2 = 4;
  function resize() {
    const w = host.clientWidth || 800, h = host.clientHeight || 500;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(); main.setSize(w * pr | 0, h * pr | 0);
    W2 = Math.max(2, w / 3 | 0); H2 = Math.max(2, h / 3 | 0); bA.setSize(W2, H2); bB.setSize(W2, H2);
  }
  new ResizeObserver(resize).observe(host); resize();

  /* ---------- state pushed in by the UI, drawn here ---------- */
  const car = { x: 0, z: 0, yaw: 0, yawRate: 0, speed: 0, braking: false, accel: 0, steer: 0, pivot: false };
  const trail = [];      // where the van has been: the chase camera follows this path, so it takes corners like a car
  let camYaw = 0, roll = 0, dive = 0, steerNow = 0;
  let view = "chase", orbit = 0, pitch = 0, drag = null, shown = { x: 0, z: 0, yaw: 0 }, first = true;
  cvs.addEventListener("pointerdown", ev => { drag = [ev.clientX, ev.clientY]; cvs.setPointerCapture(ev.pointerId); cvs.focus({ preventScroll: true }); });
  cvs.addEventListener("pointermove", ev => { if (!drag) return; orbit -= (ev.clientX - drag[0]) * .006; pitch = Math.max(-.15, Math.min(.5, pitch + (ev.clientY - drag[1]) * .003)); drag = [ev.clientX, ev.clientY]; });
  ["pointerup", "pointercancel"].forEach(n => cvs.addEventListener(n, () => drag = null));

  const camPos = new THREE.Vector3(), camAt = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantAt = new THREE.Vector3();
  const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
  let last = performance.now(), lightT = 1;
  function tick(now) {
    requestAnimationFrame(tick);
    if (!cvs.isConnected) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = 1 - Math.exp(-dt * 16);
    shown.x += (car.x - shown.x) * k; shown.z += (car.z - shown.z) * k;
    shown.yaw += Math.atan2(Math.sin(car.yaw - shown.yaw), Math.cos(car.yaw - shown.yaw)) * (1 - Math.exp(-dt * 14));
    camYaw += Math.atan2(Math.sin(shown.yaw - camYaw), Math.cos(shown.yaw - camYaw)) * (1 - Math.exp(-dt * 4));
    van.position.set(shown.x, 0, shown.z); van.rotation.y = shown.yaw;
    body.position.y = reduced() ? 0 : Math.sin(now / 90) * .008 * Math.min(1, car.speed / 4) + Math.sin(now / 600) * .006;
    const ease = 1 - Math.exp(-dt * 6), calm = reduced() ? 0 : 1;
    roll += (-car.yawRate * Math.min(12, car.speed) * .007 * calm - roll) * ease;
    dive += (Math.max(-1, Math.min(1, car.accel / 5)) * .035 * calm - dive) * ease;
    body.rotation.set(dive, 0, Math.max(-.11, Math.min(.11, roll)));
    steerNow += (car.steer * .42 - steerNow) * (1 - Math.exp(-dt * 10));
    wheels.forEach((w, i) => { w.rotation.order = "YXZ"; w.rotation.x -= car.speed * dt / .41; w.rotation.y = i % 2 === 0 ? steerNow : 0; });
    tailMat.color.setRGB(car.braking ? 3 : .5, .01, .01);

    const fx = -Math.sin(shown.yaw), fz = -Math.cos(shown.yaw);
    const len = car.speed * .42;
    arrow.visible = car.speed > .2;
    arrow.position.set(shown.x, 2.95, shown.z); arrow.rotation.y = shown.yaw;
    shaft.scale.set(.16, .08, len); shaft.position.z = -len / 2; tip.position.z = -len - .4;

    const a = camYaw + orbit;
    if (car.pivot) trail.length = 0;
    else if (!trail.length || Math.hypot(shown.x - trail[0].x, shown.z - trail[0].z) > .4) { trail.unshift({ x: shown.x, z: shown.z }); if (trail.length > 60) trail.pop(); }
    const bx = Math.sin(a), bz = Math.cos(a);
    if (view === "drone") { wantPos.set(shown.x + bx * 9, 42 + pitch * 30, shown.z + bz * 9); wantAt.set(shown.x, 0, shown.z - 2 * (shown.yaw === 0 ? 1 : 0)); }
    else if (view === "driver") { wantPos.set(shown.x + fx * .3, 2.35, shown.z + fz * .3); wantAt.set(shown.x - bx * 14, 2 - pitch * 8, shown.z - bz * 14); }
    else {
      const far = camera.aspect < 1 ? 13 : 12;
      let px = shown.x, pz = shown.z, left = far, found = false;
      if (!orbit) for (const p of trail) {
        const d = Math.hypot(p.x - px, p.z - pz);
        if (d >= left) { px += (p.x - px) * left / d; pz += (p.z - pz) * left / d; found = true; break; }
        left -= d; px = p.x; pz = p.z;
      }
      if (!found) { px = shown.x + bx * far; pz = shown.z + bz * far; if (Math.abs(pz + 100) > W) px = Math.max(-5.2, Math.min(5.2, px)); }
      // stay mostly behind the van sideways too, so it never slides off a narrow screen
      const tall = camera.aspect < 1, mix = tall ? .65 : .3;
      px += (shown.x + bx * far - px) * mix; pz += (shown.z + bz * far - pz) * mix;
      wantPos.set(px, 6.5 + pitch * 7, pz); wantAt.set(shown.x - bx * 8, tall ? -1 : 0, shown.z - bz * 8);
    }
    const ck = first ? 1 : 1 - Math.exp(-dt * (view === "driver" ? 20 : 5)); first = false;
    camPos.lerp(wantPos, ck); camAt.lerp(wantAt, ck);
    camera.position.copy(camPos); camera.lookAt(camAt);
    van.visible = view !== "driver";
    const fov = 60 + (reduced() ? 0 : car.speed * .55);
    if (Math.abs(camera.fov - fov) > .1) { camera.fov = fov; camera.updateProjectionMatrix(); }

    sky.position.z = shown.z;
    blocks.forEach(b => { b.visible = !b.userData.hit && Math.abs(b.position.z - shown.z) < 140; });
    if ((lightT += dt) > .25) {
      lightT = 0;
      tiles.forEach(t => { t.a.visible = t.b.visible = Math.abs(t.z - shown.z) < 300; });
      glows.forEach(g => { g.visible = Math.abs(g.position.z - shown.z) < 220; });
      const ahead = v.set(shown.x + fx * 12, 2.5, shown.z + fz * 12);
      lanternSpots.sort((p, r) => p.distanceToSquared(ahead) - r.distanceToSquared(ahead));
      pool.forEach((l, i) => { const p = lanternSpots[i]; if (p) l.position.set(p.x * (Math.abs(p.x) < 8 ? .9 : 1), p.y - .1, p.z); });
    }
    const still = reduced();
    people.forEach(p => {
      const d = Math.hypot(p.at.x - shown.x, p.at.z - shown.z);
      p.root.visible = d < 75; p.honk = Math.max(0, p.honk - dt);
      if (!p.root.visible) return;
      const waving = d < 45 || p.honk > 0, t = now / 1000 + p.phase;
      p.arms[1].rotation.x = waving ? -2.6 + (still ? 0 : Math.sin(t * (p.honk ? 14 : 8)) * .45) : -.25;
      p.arms[0].rotation.x = p.honk ? 2.6 + (still ? 0 : Math.sin(t * 14) * .4) : .25;
      p.g.position.y = p.g.userData.y ??= p.g.position.y;
      if (p.honk && !still) p.g.position.y += Math.abs(Math.sin(t * 9)) * .16;
      const ahead = (p.at.x - shown.x) * fx + (p.at.z - shown.z) * fz;
      p.bubble.visible = p.honk > 0 || (d < 36 && ahead > 4);
      if (!p.met && d < 17) { p.met = true; opts.onGreet?.(); }
    });
    coins.forEach((c, i) => { if (!still) { c.rotation.y = now / 420 + i; c.position.y = .95 + Math.sin(now / 380 + i) * .1; } });
    if (!still) for (let i = 0; i < PN; i++) { petals[i * 3 + 1] -= dt * .55; petals[i * 3] += Math.sin(now / 900 + i) * dt * .35; if (petals[i * 3 + 1] < 0) petals[i * 3 + 1] = 7; }
    pg.attributes.position.needsUpdate = true; blossom.position.set(shown.x, 0, shown.z);
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i], a = f.p.geometry.attributes.position; f.t += dt;
      f.vel.forEach((u, j) => { u[1] -= dt * 2.6; a.setXYZ(j, a.getX(j) + u[0] * dt, a.getY(j) + u[1] * dt, a.getZ(j) + u[2] * dt); });
      a.needsUpdate = true; f.p.material.opacity = Math.max(0, 1 - f.t / 1.8);
      if (f.t > 1.8) { scene.remove(f.p); f.p.geometry.dispose(); f.p.material.dispose(); fireworks.splice(i, 1); }
    }
    if (beacon.visible && !reduced()) { ring.scale.setScalar(1 + Math.sin(now / 500) * .06); beam.rotation.y += dt * .5; }
    motes.position.set(shown.x, 0, shown.z);
    if (!reduced()) { for (let i = 0; i < DN; i++) { dust[i * 3 + 1] -= dt * .25; if (dust[i * 3 + 1] < 0) dust[i * 3 + 1] = 7; } dg.attributes.position.needsUpdate = true; }

    renderer.setRenderTarget(main); renderer.render(scene, camera);
    blur.uniforms.t.value = main.texture; blur.uniforms.cut.value = .62; blur.uniforms.d.value.set(1 / W2, 0); pass(blur, bA);
    blur.uniforms.cut.value = 0; blur.uniforms.t.value = bA.texture; blur.uniforms.d.value.set(0, 1.6 / H2); pass(blur, bB);
    blur.uniforms.t.value = bB.texture; blur.uniforms.d.value.set(2.2 / W2, 0); pass(blur, bA);
    blur.uniforms.t.value = bA.texture; blur.uniforms.d.value.set(0, 2.2 / H2); pass(blur, bB);
    comp.uniforms.t.value = main.texture; comp.uniforms.b.value = bB.texture; pass(comp, null);
  }
  requestAnimationFrame(tick);

  return {
    canvas: cvs,
    set(state) { Object.assign(car, state); },
    honk() { people.forEach(p => { if (Math.hypot(p.at.x - shown.x, p.at.z - shown.z) < 35) { p.honk = 3; if (!p.met) { p.met = true; opts.onGreet?.(); } } }); },
    setCoins(list) { coins.forEach(c => scene.remove(c)); coins = list.map(([x, z]) => { const m = new THREE.Mesh(coinGeo, coinMat); m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); g.position.set(x, .95, z); scene.add(g); return g; }); },
    setObstacles(list) { blocks.forEach(b => scene.remove(b)); blocks = list.map(o => { const g = obstacle(o.type); g.position.set(o.x, 0, o.z); return g; }); },
    moveObstacle(i, x, hit) { const b = blocks[i]; if (!b) return; b.position.x = x; b.userData.hit = hit; },
    takeCoin(i) { if (coins[i]) coins[i].visible = false; },
    showCoin(i) { if (coins[i]) coins[i].visible = true; },
    celebrate() { if (reduced()) return; const fx = -Math.sin(shown.yaw), fz = -Math.cos(shown.yaw); [[0xff5a7a, -4, 16], [0x58e0ff, 4, 22], [0xffd23f, 0, 28]].forEach(([col, side, far], i) => setTimeout(() => firework(shown.x + fx * far - fz * side, shown.z + fz * far + fx * side, col), i * 260)); },
    setView(n) { view = n; orbit = 0; pitch = 0; },
    resetView() { first = true; trail.length = 0; camYaw = car.yaw; shown = { x: car.x, z: car.z, yaw: car.yaw }; orbit = 0; },
    target(p) { beacon.visible = !!p; if (p) beacon.position.set(p.x, 0, p.z); },
  };
}
