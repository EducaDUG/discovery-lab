/* Cold-Blooded Rangers - real-time PBR 3D world (vendored Three.js r13x).
   Five habitat islands around a ranger camp, five procedural reptiles, and a basking cliff.
   The scene only DISPLAYS state; all game logic lives in activity.html. */
export function loadThree() {
  if (window.THREE) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement("script");
    s.src = "../../../../engine/vendor/three.min.js"; s.onload = res; s.onerror = rej; document.head.append(s); });
}

export const HABITATS = ["river", "ocean", "forest", "desert", "jungle"];
const RING = 17, ISLAND_R = 6.2;
export const islandPos = i => { const a = i * Math.PI * 2 / 5 - Math.PI / 2; return { x: Math.cos(a) * RING, z: Math.sin(a) * RING, a }; };
export const BASK_POS = { x: 0, z: 40 };

export async function initScene(view, opts = {}) {
  try { await loadThree(); } catch (e) { return null; }
  const THREE = window.THREE; let gl = null;
  try { const c = document.createElement("canvas"); gl = c.getContext("webgl2") || c.getContext("webgl"); } catch (e) {}
  if (!gl) return null;
  const reduced = opts.reduced || (() => false);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x8fd0f0); scene.fog = new THREE.Fog(0xb7e3f5, 55, 150);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const tex = (w, h, draw, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const noiseTex = (base, specks, rep, size = 256) => tex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = specks[(Math.random() * specks.length) | 0]; g.globalAlpha = rnd(.08, .35); const r = rnd(1, 4.5); g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 7); g.fill(); }
    g.globalAlpha = 1; }, rep);
  /* reptile skin: rounded scales, tinted, used as colour + bump */
  const scaleTex = (base, dark, light, cell = 18, rep = 3) => tex(256, 256, (g, w, h) => {
    g.fillStyle = dark; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h + cell; y += cell * .8, row++) for (let x = (row % 2) * cell / 2; x < w + cell; x += cell) {
      const k = rnd(.8, 1.1); g.fillStyle = Math.random() < .5 ? base : light; g.globalAlpha = rnd(.7, 1);
      g.beginPath(); g.ellipse(x, y, cell * .46 * k, cell * .4 * k, 0, 0, 7); g.fill(); }
    g.globalAlpha = 1; }, rep);
  const glowTex = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.35, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const M = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(color), roughness: .85, metalness: 0 }, o));
  const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
  const sph = new THREE.SphereGeometry(1, 20, 14), cone = new THREE.ConeGeometry(1, 1, 8), cyl = new THREE.CylinderGeometry(1, 1, 1, 10);

  /* ---------- sky, light, sea ---------- */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false,
    map: tex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3d8fd8"); gr.addColorStop(.5, "#8fd0f0"); gr.addColorStop(.62, "#ffeccc"); gr.addColorStop(1, "#bfe8f5"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
  scene.add(sky);
  scene.add(new THREE.HemisphereLight(0xcfeaff, 0x6b8f4a, .75));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.9); sun.position.set(-26, 38, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 }); sun.shadow.bias = -.0006; scene.add(sun);
  const seaTex = noiseTex("#2a8fb8", ["#4fc3e6", "#1c6f96", "#ffffff"], 18);
  const sea = mesh(new THREE.CircleGeometry(150, 48), M(0x2a8fb8, { map: seaTex, roughness: .22, metalness: .15 }), 0, -.45, 12, false); sea.rotation.x = -Math.PI / 2; scene.add(sea);

  /* ---------- islands ---------- */
  const capGeo = (r, l) => THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(r, l, 4, 10) : new THREE.CylinderGeometry(r, r, l + 2 * r, 10);
  const islands = []; const props = { anim: [] };
  const topMat = {
    river: M(0x6b5a3a, { map: noiseTex("#6b5a3a", ["#4a3d26", "#8a7650", "#3f5a2a"], 3) }),
    ocean: M(0xe8d6a0, { map: noiseTex("#e8d6a0", ["#f6ecc8", "#cdb87c", "#fff"], 3) }),
    forest: M(0x2f5a2a, { map: noiseTex("#2f5a2a", ["#1f4220", "#4a7a35", "#6b8a3a"], 3) }),
    desert: M(0xd9884a, { map: noiseTex("#d9884a", ["#e8a468", "#b86c36", "#f2c088"], 3) }),
    jungle: M(0x2f7a2f, { map: noiseTex("#2f7a2f", ["#1d5a24", "#58a640", "#8a5a2a"], 3) }),
  };
  const rockMat = M(0x8a8a82, { map: noiseTex("#8a8a82", ["#6a6a64", "#a8a8a0", "#555"], 2), roughness: .95 });
  const leafMat = M(0x2f9a3a, { side: THREE.DoubleSide, roughness: .7 });
  const waterMat = M(0x2f8fb0, { map: noiseTex("#2f8fb0", ["#5fc4e0", "#1e6f90", "#fff"], 4), roughness: .12, metalness: .2, transparent: true, opacity: .86 });
  const mudWater = M(0x6a6a3a, { map: noiseTex("#6a6a3a", ["#8a8a50", "#4f4f2a"], 4), roughness: .2, transparent: true, opacity: .9 });
  const waters = [waterMat, mudWater, seaTex];
  const island = (i, kind) => {
    const p = islandPos(i), g = new THREE.Group(); g.position.set(p.x, 0, p.z);
    const base = mesh(new THREE.CylinderGeometry(ISLAND_R, ISLAND_R + .8, 1.5, 40), M(0x5a4a38, { map: noiseTex("#5a4a38", ["#3f3226", "#7a6650"], 2), roughness: 1 }), 0, -.1, 0); g.add(base);
    const top = mesh(new THREE.CylinderGeometry(ISLAND_R - .1, ISLAND_R, .3, 40), topMat[kind], 0, .7, 0); top.receiveShadow = true; g.add(top); base.userData.idx = top.userData.idx = i;
    const add = (m, x, y, z, s = 1, ry = 0) => { m.position.set(x, y, z); m.scale.multiplyScalar(s); m.rotation.y = ry; g.add(m); return m; };
    const rock = (x, z, s) => { const m = mesh(new THREE.DodecahedronGeometry(1, 1), rockMat); m.scale.set(s, s * .7, s * .9); m.position.set(x, .85 + s * .3, z); m.rotation.y = rnd(0, 6); g.add(m); };
    const palm = (x, z, h) => { const t = mesh(new THREE.CylinderGeometry(.12, .2, h, 8), M(0x7a5a38), x, .85 + h / 2, z); t.rotation.z = .12; g.add(t);
      for (let k = 0; k < 7; k++) { const l = mesh(new THREE.ConeGeometry(.28, 2.2, 4), leafMat); l.scale.z = .25; l.position.set(x + .3, .85 + h, z); l.rotation.set(Math.PI / 2 + .55, 0, k * .9); l.rotation.order = "YXZ"; l.rotation.y = k * Math.PI * 2 / 7; l.position.x += Math.sin(l.rotation.y) * 1; l.position.z += Math.cos(l.rotation.y) * 1; g.add(l); } };
    const tuft = (x, z, h, col) => { const gm = M(col, { side: THREE.DoubleSide }); for (let k = 0; k < 5; k++) { const b = mesh(new THREE.ConeGeometry(.07, h, 3), gm, x + rnd(-.18, .18), .85 + h / 2, z + rnd(-.18, .18), false); b.rotation.z = rnd(-.25, .25); g.add(b); } };
    if (kind === "river") {
      const w = mesh(new THREE.CircleGeometry(3.4, 32), mudWater, -.4, .88, .8, false); w.rotation.x = -Math.PI / 2; g.add(w);
      for (let k = 0; k < 14; k++) { const a = rnd(0, 6.28), r = rnd(3.5, 5.2); tuft(Math.cos(a) * r, Math.sin(a) * r, rnd(.9, 1.7), 0x6b8a2a); }
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + .5, r = 4.6; const x = Math.cos(a) * r, z = Math.sin(a) * r;
        for (let j = 0; j < 5; j++) { const rt = mesh(new THREE.CylinderGeometry(.04, .07, 1.5, 5), M(0x5a4228), x + rnd(-.5, .5), 1.4, z + rnd(-.5, .5)); rt.rotation.set(rnd(-.4, .4), 0, rnd(-.5, .5)); g.add(rt); }
        const cr = mesh(sph, leafMat, x, 2.9, z); cr.scale.set(1.5, 1, 1.5); g.add(cr); const c2 = mesh(sph, M(0x3aa545), x + .5, 3.3, z + .3); c2.scale.set(1, .8, 1); g.add(c2); }
      add(mesh(new THREE.CylinderGeometry(.28, .3, 3, 10), M(0x6a4a2a, { map: noiseTex("#6a4a2a", ["#4a3018", "#8a6a40"], 2) })), 2.4, 1, 1.2, 1, 0).rotation.z = Math.PI / 2; rock(-3.2, -2, .8);
    } else if (kind === "ocean") {
      const w = mesh(new THREE.RingGeometry(3, ISLAND_R + 2.5, 40), waterMat, 0, .62, 0, false); w.rotation.x = -Math.PI / 2; g.add(w);
      top.scale.set(.55, 1, .55);
      palm(-1.2, -1, 3.2); palm(.4, 1.2, 2.6);
      for (let k = 0; k < 8; k++) { const cm = mesh(sph, M([0xff6a7a, 0xffa23a, 0xb06aff, 0x3adfc0][k % 4], { roughness: .5 }), 0, 0, 0); const a = k * .8 + 1, r = rnd(4.3, 5.6); cm.position.set(Math.cos(a) * r, .55, Math.sin(a) * r); cm.scale.set(.45, rnd(.25, .5), .45); g.add(cm); }
      rock(2.2, -2.3, .7);
    } else if (kind === "forest") {
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + .3, r = rnd(2.4, 5), x = Math.cos(a) * r, z = Math.sin(a) * r;
        const t = mesh(new THREE.CylinderGeometry(.12, .22, rnd(1.6, 2.6), 7), M(0x4a3a2a, { map: noiseTex("#4a3a2a", ["#2a2018", "#6a5a40"], 1) }), x, 1.9, z); g.add(t);
        for (let j = 0; j < 8; j++) { const f = mesh(new THREE.ConeGeometry(.22, 2.2, 4), M(0x2f8a3a, { side: THREE.DoubleSide }), x, 3.1, z); f.scale.z = .3; const aa = j * .785; f.position.x += Math.sin(aa) * .8; f.position.z += Math.cos(aa) * .8; f.rotation.set(Math.PI / 2 - .5, aa, 0); f.rotation.order = "YXZ"; f.rotation.y = aa; g.add(f); } }
      rock(-2.6, 1.8, .9); rock(3.3, -1, .7); rock(-.5, -3.6, .6);
      const b = mesh(new THREE.CylinderGeometry(.8, .9, .6, 16, 1, false), M(0x1a1410), 1.8, .92, 3.1); b.scale.set(1, .6, .7); g.add(b);
      for (let k = 0; k < 12; k++) tuft(rnd(-5, 5), rnd(-5, 5), rnd(.4, .8), 0x3a8a30);
    } else if (kind === "desert") {
      for (let k = 0; k < 4; k++) { const a = k * 1.6, r = rnd(3.4, 5), d = mesh(sph, topMat.desert, Math.cos(a) * r, .5, Math.sin(a) * r); d.scale.set(2.2, .9, 2.2); g.add(d); }
      for (let k = 0; k < 3; k++) { const a = k * 2.2 + 1, r = rnd(3, 4.6), x = Math.cos(a) * r, z = Math.sin(a) * r, cm = M(0x3a8a4a, { roughness: .6 });
        const s = mesh(capGeo(.3, 1.6), cm, x, 1.8, z); g.add(s);
        const arm = mesh(capGeo(.2, .8), cm, x + .55, 2, z); arm.rotation.z = -.9; g.add(arm); }
      rock(-3.2, 2.4, 1.1); rock(2.6, -3.3, .8); rock(-1.8, -3.6, .5);
    } else {
      for (let k = 0; k < 5; k++) { const a = k * 1.3 + .2, r = rnd(3.2, 5), x = Math.cos(a) * r, z = Math.sin(a) * r;
        const t = mesh(new THREE.CylinderGeometry(.22, .4, 4.2, 9), M(0x5a4228, { map: noiseTex("#5a4228", ["#3a2a18", "#7a5a38"], 1) }), x, 2.8, z); g.add(t);
        const c = mesh(sph, M(0x2a8a34), x, 5.2, z); c.scale.set(1.9, 1.1, 1.9); g.add(c); const c2 = mesh(sph, M(0x46b04a), x + .4, 5.7, z - .3); c2.scale.set(1.2, .8, 1.2); g.add(c2); }
      for (let k = 0; k < 9; k++) tuft(rnd(-5, 5), rnd(-5, 5), rnd(.5, 1.1), 0x3aa83a);
      for (let k = 0; k < 5; k++) { const f = mesh(sph, M([0xff4a6a, 0xffc83a][k % 2], { roughness: .5 }), rnd(-3, 3), 1.05, rnd(-3, 3), false); f.scale.setScalar(.16); g.add(f); }
      const br = mesh(new THREE.CylinderGeometry(.16, .2, 4, 8), M(0x6a4a2a), -1.2, 1.9, 2.4); br.rotation.z = Math.PI / 2 - .2; g.add(br);
    }
    /* glow ring shown when a reptile is placed correctly */
    const ring = new THREE.Mesh(new THREE.RingGeometry(ISLAND_R + .1, ISLAND_R + .55, 48), new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: 0, side: THREE.DoubleSide, fog: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .9; g.add(ring);
    scene.add(g); islands.push({ g, ring, p, flash: 0, base, top });
  };
  HABITATS.forEach((k, i) => island(i, k));
  /* ranger camp (centre) */
  const camp = mesh(new THREE.CylinderGeometry(5.2, 5.8, 1.1, 40), M(0x9a9488, { map: noiseTex("#9a9488", ["#7a7468", "#b8b2a4"], 3) }), 0, -.1, 0); scene.add(camp);
  const campTop = mesh(new THREE.CylinderGeometry(5.1, 5.2, .25, 40), M(0xc2b890, { map: noiseTex("#c2b890", ["#a89c70", "#ddd0a8"], 4) }), 0, .55, 0); scene.add(campTop);
  const flag = mesh(new THREE.CylinderGeometry(.06, .06, 3.4, 6), M(0xeeeeee), 0, 2.3, 0); scene.add(flag);
  const cloth = mesh(new THREE.PlaneGeometry(1.5, .9, 8, 1), M(0xff6b4a, { side: THREE.DoubleSide }), .8, 3.5, 0); scene.add(cloth);
  /* basking cliff */
  const bk = new THREE.Group(); bk.position.set(BASK_POS.x, 0, BASK_POS.z);
  bk.add(mesh(new THREE.CylinderGeometry(7.5, 8.3, 1.6, 40), M(0xb06a3a, { map: noiseTex("#b06a3a", ["#8a4a24", "#d89058"], 3) }), 0, -.1, 0));
  bk.add(mesh(new THREE.CylinderGeometry(7.4, 7.5, .3, 40), topMat.desert, 0, .75, 0));
  const sunRock = mesh(new THREE.DodecahedronGeometry(1, 1), M(0xc0804a, { map: noiseTex("#c0804a", ["#a0602c", "#e0a070"], 2), roughness: .9 }), -3.4, 1.1, 0); sunRock.scale.set(2.6, .55, 2); bk.add(sunRock);
  const shade = mesh(new THREE.DodecahedronGeometry(1, 1), rockMat, 5.6, 1.7, -1.2); shade.scale.set(1.8, 1.8, 1.6); bk.add(shade);
  const shade2 = mesh(new THREE.BoxGeometry(1, 1, 1), rockMat, 3.6, 2.9, -.2); shade2.scale.set(4.4, .5, 3.2); bk.add(shade2);
  const shadeDisc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshBasicMaterial({ color: 0x0a1020, transparent: true, opacity: .5, depthWrite: false })); shadeDisc.rotation.x = -Math.PI / 2; shadeDisc.position.set(3.6, .93, .5); bk.add(shadeDisc);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 14, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  beam.position.set(-3.4, 8, 0); bk.add(beam);
  const hot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd84a, transparent: true, opacity: .6, fog: false, blending: THREE.AdditiveBlending })); hot.scale.set(7, 7, 1); hot.position.set(-3.4, 1.7, 0); bk.add(hot);
  scene.add(bk);
  const SUN_X = -3.4, SHADE_X = 3.6;

  /* ---------- floating motes ---------- */
  const N = 260, mp = new Float32Array(N * 3), mv = [];
  for (let i = 0; i < N; i++) { mp.set([rnd(-30, 30), rnd(1, 9), rnd(-26, 46)], i * 3); mv.push(rnd(0, 6.28)); }
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(mp, 3)), new THREE.PointsMaterial({ map: glowTex, size: .5, color: 0xfff6c0, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  scene.add(motes);

  /* =================== REPTILES =================== */
  const shadowDisc = () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: .35, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .02; return m; };
  function makeAnimal(id) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const mats = []; const skin = (hex, tx) => { const m = M(hex, { map: tx, bumpMap: tx, bumpScale: .7, roughness: .55, transparent: false }); m.userData.base = C(hex); mats.push(m); return m; };
    const A = { id, group: g, mats, legs: [], segs: [], tail: [], t: 0, moving: 0, cold: 0, hot: 0, lungs: new THREE.Group(), eggs: new THREE.Group(), sunSpr: null, pulseT: 0, xr: 0, lunge: 0 };
    const eye = (x, y, z, s = .05) => { const e = mesh(sph, M(0xffc83a, { roughness: .2, metalness: .3 }), x, y, z); e.scale.setScalar(s); body.add(e); const p = mesh(sph, M(0x050505, { roughness: .1 }), x, y, z + s * .5); p.scale.set(s * .35, s * .8, s * .35); body.add(p); };
    const chain = (o) => { const m = skin(o.col, o.tx); const n = o.n;
      for (let i = 0; i < n; i++) { const u = i / (n - 1), r = o.rad(u); const s = mesh(sph, m, 0, o.y + r * (o.hh || .8), (u - .5) * o.len); s.scale.set(r * (o.w || 1), r * (o.hh || .8), o.len / n * .95); s.userData.u = u; s.userData.y0 = s.position.y; body.add(s); A.segs.push(s); if (u < .45) A.tail.push(s); }
      return m; };
    const leg = (x, z, side, len, thick, m, y0) => { const p = new THREE.Group(); p.position.set(x, y0, z); const up = mesh(cyl, m, side * len * .35, 0, 0); up.scale.set(thick, len * .75, thick); up.rotation.z = side * 1.15; p.add(up);
      const ft = mesh(sph, m, side * len * .75, -len * .3, 0); ft.scale.set(thick * 1.8, thick * .6, thick * 2.6); p.add(ft); body.add(p); A.legs.push({ p, ph: A.legs.length * 1.6, side }); return p; };
    if (id === "turtle") {
      const sh = scaleTex("#8a5a2a", "#2a1a0a", "#b07a3a", 40, 2), mShell = skin(0x8a5a2a, sh); mShell.roughness = .4; const shell = mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mShell, 0, .32, 0); shell.scale.set(.95, .6, 1.25); body.add(shell);
      const mBelly = skin(0xe8d28a, noiseTex("#e8d28a", ["#c8b26a", "#fff"], 2)); const belly = mesh(sph, mBelly, 0, .3, 0); belly.scale.set(.88, .16, 1.15); body.add(belly);
      const mSkin = skin(0x6a8a4a, scaleTex("#6a8a4a", "#2a3a1a", "#8aa862", 12, 2)); const neck = mesh(cyl, mSkin, 0, .38, 1.1); neck.scale.set(.17, .5, .17); neck.rotation.x = Math.PI / 2 - .2; body.add(neck);
      const head = new THREE.Group(); head.position.set(0, .5, 1.45); const hd = mesh(sph, mSkin, 0, 0, 0); hd.scale.set(.2, .17, .28); head.add(hd); const bk2 = mesh(sph, M(0xc89a4a), 0, -.05, .22); bk2.scale.set(.1, .05, .12); head.add(bk2);
      [-1, 1].forEach(s => { const e = mesh(sph, M(0x111111, { roughness: .1 }), s * .14, .05, .13); e.scale.setScalar(.04); head.add(e); }); body.add(head); A.head = head;
      [[-1, .8], [1, .8], [-1, -.75], [1, -.75]].forEach(([s, z], i) => { const big = i < 2; const f = mesh(sph, mSkin, s * .95, .28, z); f.scale.set(big ? .62 : .36, .06, big ? .26 : .2); f.rotation.y = s * (big ? -.5 : .5); f.rotation.z = s * -.15; body.add(f); A.legs.push({ p: f, ph: i * 1.6, side: s, fin: true, z0: f.rotation.z }); });
      const lg = mesh(sph, M(0xff9aa8, { roughness: .4 }), -.3, .5, 0); lg.scale.set(.2, .15, .5); A.lungs.add(lg); const lg2 = lg.clone(); lg2.position.x = .3; A.lungs.add(lg2);
      A.len = 2.6; A.hy = .3;
    } else if (id === "snake") {
      const tx = scaleTex("#2fd04a", "#25b83a", "#6aff7a", 18, 5); const sk = chain({ col: 0x38d84e, tx, n: 40, len: 3.8, y: .02, rad: u => .035 + .09 * Math.sin(Math.min(1, u * 1.6 + .05) * 1.5) * (u > .9 ? .85 : 1), hh: 1, w: 1 });
      const head = new THREE.Group(); head.position.set(0, .22, 1.95); const hd = mesh(sph, sk, 0, 0, 0); hd.scale.set(.1, .075, .17); head.add(hd); const sn = mesh(sph, sk, 0, -.01, .13); sn.scale.set(.06, .05, .09); head.add(sn);
      [-1, 1].forEach(s => { const e = mesh(sph, M(0xffd23a, { roughness: .2 }), s * .07, .03, .08); e.scale.setScalar(.03); head.add(e); const p = mesh(sph, M(0x050505), s * .075, .03, .1); p.scale.set(.01, .028, .01); head.add(p); });
      const tg = new THREE.Group(); [-1, 1].forEach(s => { const f = mesh(cyl, M(0xe0143a), s * .02, 0, .1, false); f.scale.set(.006, .1, .006); f.rotation.x = Math.PI / 2; f.rotation.z = s * .4; tg.add(f); }); tg.position.set(0, -.02, .26); head.add(tg); A.tongue = tg; body.add(head); A.head = head;
      for (let k = 0; k < 14; k++) { const w = mesh(sph, M(0xffffff, { roughness: .4 }), 0, .1, (k / 13 - .5) * 3.3, false); w.scale.setScalar(.012); w.userData.dot = 1; }
      const lg = mesh(sph, M(0xff9aa8), 0, .1, .3); lg.scale.set(.05, .05, .6); A.lungs.add(lg);
      A.snake = true; A.len = 4; A.hy = .1;
    } else {
      const P = { croc: { col: 0x6a7a3a, tx: scaleTex("#6a7a3a", "#4a5a28", "#8a9a4a", 36, 2), n: 20, len: 3.4, rad: u => .1 + .24 * Math.sin(Math.min(1, u * 1.15) * 1.4) * (u > .8 ? .9 : 1) + (u < .12 ? -.05 : 0), hh: .75, w: 1.15, y: .1, leg: .5, th: .11, spikes: true },
        tuatara: { col: 0x8a8a3a, tx: scaleTex("#8a8a3a", "#6a6a2a", "#b8b86a", 20, 2), n: 18, len: 2.6, rad: u => .035 + .13 * Math.sin(Math.min(1, u * 1.2) * 1.45), hh: .75, w: 1.1, y: .06, leg: .38, th: .05, crest: true },
        lizard: { col: 0xb8864a, tx: scaleTex("#b8864a", "#8a6434", "#dcae70", 22, 2), n: 16, len: 2.1, rad: u => .035 + .18 * Math.sin(Math.min(1, u * 1.2) * 1.45), hh: .5, w: 1.5, y: .05, leg: .36, th: .045, beard: true } }[id];
      const sk = chain({ col: P.col, tx: P.tx, n: P.n, len: P.len, rad: P.rad, hh: P.hh, w: P.w, y: P.y });
      const head = new THREE.Group(); head.position.set(0, P.y + .11, P.len / 2 + (id === "croc" ? .15 : .05)); body.add(head); A.head = head;
      if (id === "croc") { const up = mesh(sph, sk, 0, .02, .5); up.scale.set(.2, .11, .72); head.add(up); const lo = mesh(sph, sk, 0, -.1, .46); lo.scale.set(.18, .06, .66); head.add(lo);
        A.jaw = lo; for (let k = 0; k < 9; k++) [-1, 1].forEach(s => { const t = mesh(cone, M(0xf4f0e0, { roughness: .3 }), s * .14, -.05, .12 + k * .1, false); t.scale.set(.018, .06, .018); t.rotation.x = Math.PI; head.add(t); });
        [-1, 1].forEach(s => { const e = mesh(sph, skin(0x6a7a3a, P.tx), s * .12, .13, .05); e.scale.set(.07, .06, .08); head.add(e); eye(s * .12, .16, .06, .035); });
        const nb = mesh(sph, skin(0x4a5a2a, P.tx), 0, .1, 1.18); nb.scale.set(.1, .04, .07); head.add(nb);
      } else { const hd = mesh(sph, sk, 0, 0, .05); hd.scale.set(P.leg * .6 * (id === "lizard" ? 1.25 : 1), P.leg * .42, P.leg * .85); head.add(hd); const sn = mesh(sph, sk, 0, -.01, .22); sn.scale.set(P.leg * .36, P.leg * .26, P.leg * .5); head.add(sn);
        [-1, 1].forEach(s => { eye(s * P.leg * .42, P.leg * .16, .1, .06); }); }
      if (P.spikes) for (let k = 0; k < 14; k++) { const u = .1 + k * .055, r = P.rad(u), sp = mesh(cone, M(0x4a5a28, { roughness: .8 }), 0, P.y + r * P.hh * 2 - .01, (u - .5) * P.len); sp.scale.set(.05, .1, .06); sp.userData.u = u; body.add(sp); A.segs.push(sp); }
      if (P.crest) for (let k = 0; k < 15; k++) { const u = .12 + k * .055, r = P.rad(u), sp = mesh(cone, M(0xeeeedd, { roughness: .6 }), 0, P.y + r * P.hh * 2, (u - .5) * P.len); sp.scale.set(.025, .09, .03); sp.userData.u = u; body.add(sp); A.segs.push(sp); }
      if (P.beard) for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + k * .31 - .15; const sp = mesh(cone, M(0xd8c08a), 0, 0, 0, false); sp.scale.set(.02, .1, .02); sp.position.set(Math.cos(a) * .24 * 0 + Math.sin((k - 5) * .32) * .2, -.06, .12 + Math.cos((k - 5) * .3) * .06); sp.rotation.z = (k - 5) * .3; sp.rotation.x = Math.PI + .3; head.add(sp); }
      const y0 = P.y + .06, off = P.rad(.3) * (P.w) * .9;
      leg(off, P.len * .3, 1, P.leg, P.th, sk, y0); leg(-off, P.len * .3, -1, P.leg, P.th, sk, y0); leg(off, -P.len * .22, 1, P.leg, P.th, sk, y0); leg(-off, -P.len * .22, -1, P.leg, P.th, sk, y0);
      const lg = mesh(sph, M(0xff9aa8, { roughness: .4 }), -.07, P.y + .12, .2); lg.scale.set(.1, .08, .38); A.lungs.add(lg); const lg2 = lg.clone(); lg2.position.x = .07; A.lungs.add(lg2);
      A.len = P.len; A.hy = P.y; A.bite = id === "croc";
    }
    body.add(A.lungs); A.lungs.visible = false;
    const eg = new THREE.Group(); const nest = mesh(new THREE.TorusGeometry(.5, .12, 8, 18), M(0x8a6a3a), 0, .06, 0); nest.rotation.x = Math.PI / 2; eg.add(nest);
    for (let k = 0; k < 4; k++) { const e = mesh(sph, M(0xfaf6ea, { roughness: .35 }), Math.cos(k * 1.6) * .22, .2, Math.sin(k * 1.6) * .22); e.scale.set(.15, .2, .15); eg.add(e); }
    eg.position.set(1.4, 0, .4); eg.visible = false; g.add(eg); A.eggs = eg;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe066, transparent: true, opacity: 0, fog: false, blending: THREE.AdditiveBlending })); spr.scale.set(3, 3, 1); spr.position.set(0, 1.8, 0); g.add(spr); A.sunSpr = spr;
    const sh = shadowDisc(); sh.scale.set(A.len * .55, A.len * .38, 1); g.add(sh);
    const sel = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 40), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0, side: THREE.DoubleSide, fog: false })); sel.rotation.x = -Math.PI / 2; sel.position.y = .05; sel.scale.setScalar(A.len * .6); g.add(sel); A.sel = sel;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    A.body = body; A.pos = g.position;
    A.update = (t, dt) => {
      const rd = reduced(), k = rd ? .35 : 1, slow = 1 - A.cold * .75, sp = A.moving > 0 ? 2.4 : 1;
      A.t += dt * slow * (A.moving > 0 ? 2 : 1); const T = A.t;
      body.scale.y = 1 + (A.xr > 0 ? .06 : .015) * Math.sin(T * (A.xr > 0 ? 3.2 : 1.8)) * k;
      A.segs.forEach(s => { const u = s.userData.u ?? 0; const a = A.snake ? .16 : (A.id === "turtle" ? 0 : .1); s.position.x = Math.sin(T * (A.snake ? 3 : 1.6) * (A.moving > 0 ? 1.5 : 1) - u * (A.snake ? 9 : 4)) * a * (1 - u * .45) * k; if (A.snake && u > .86) s.position.y = s.userData.y0 + (u - .86) / .14 * .3; });
      if (A.snake) { A.head.position.x = A.segs[A.segs.length - 1].position.x; A.head.position.y = .28; if (A.tongue) A.tongue.scale.z = 1 + Math.max(0, Math.sin(T * 5)) * 1.4; }
      A.legs.forEach(l => { const w = Math.sin(T * 6 * sp + l.ph); if (l.fin) { l.p.rotation.z = l.z0 + w * (A.moving > 0 ? .5 : .12) * k; } else l.p.rotation.x = A.moving > 0 ? w * .55 : 0; });
      if (A.head && !A.snake) { A.head.rotation.y = Math.sin(T * .7) * .18 * k; A.head.rotation.x = (A.id === "lizard" ? Math.max(0, Math.sin(T * 1.2)) * -.28 : 0) * k - A.lunge * .35; }
      if (A.jaw) A.jaw.rotation.x = Math.max(0, Math.sin(T * .6 + 1) - .6) * .5 * k + A.lunge * .3;
      if (A.pulseT > 0) { A.pulseT -= dt; const e = Math.max(0, A.pulseT) * .9; mats.forEach(m => { m.emissive = C(0xffee88); m.emissiveIntensity = e; }); if (A.pulseT <= 0) mats.forEach(m => m.emissiveIntensity = 0); }
      A.lunge = Math.max(0, A.lunge - dt * 2.5);
      const target = A.xr > 0 ? .3 : 1; mats.forEach(m => { m.opacity += (target - m.opacity) * Math.min(1, dt * 8); m.transparent = m.opacity < .99; m.depthWrite = m.opacity > .6; });
      if (A.xr > 0) A.xr -= dt; if (A.xr <= 0 && A.lungs.visible) A.lungs.visible = false;
      A.lungs.scale.setScalar(1 + Math.sin(T * 3.2) * .13);
      const cold = new THREE.Color(0x5b8fd8), hot = new THREE.Color(0xe0553a);
      mats.forEach(m => { if (!m.userData.base) return; m.color.copy(m.userData.base); if (A.cold > .02) m.color.lerp(C(0x5b8fd8), A.cold * .4); if (A.hot > .02) m.color.lerp(C(0xe0553a), A.hot * .35); });
      A.moving = Math.max(0, A.moving - dt);
      A.eggs.visible && (A.eggs.rotation.y = Math.sin(T) * .1);
      A.sel.material.opacity += ((A.selected ? .85 : 0) - A.sel.material.opacity) * Math.min(1, dt * 8); A.sel.rotation.z += dt * .8;
      A.sunSpr.material.opacity += ((A.sunOn ? .55 : 0) - A.sunSpr.material.opacity) * Math.min(1, dt * 5);
    };
    scene.add(g); return A;
  }
  const ids = ["croc", "turtle", "tuatara", "lizard", "snake"];
  const animals = {}; ids.forEach(id => animals[id] = makeAnimal(id));
  const campAt = i => { const a = i * Math.PI * 2 / 5 + .6; return { x: Math.cos(a) * 3.1, z: Math.sin(a) * 3.1, a }; };
  ids.forEach((id, i) => { const c = campAt(i); animals[id].pos.set(c.x, .72, c.z); animals[id].group.rotation.y = Math.atan2(-c.x, -c.z) + 0; animals[id].home = c; });
  const bask = makeAnimal("lizard"); bask.pos.set(BASK_POS.x + SUN_X, 1.7, BASK_POS.z); bask.group.rotation.y = Math.PI / 2; bask.group.scale.setScalar(1.6); scene.add(bask.group);
  bask.bx = SUN_X; bask.tx = SUN_X;
  const bug = mesh(sph, M(0x2a2a2a, { roughness: .3 }), 0, 0, 0); bug.scale.set(.1, .08, .14); bug.visible = false; scene.add(bug);

  /* ---------- camera ---------- */
  const cam = { th: .6, ph: 1.0, d: 20, tg: new THREE.Vector3(0, 1, 0), th0: .6, ph0: 1.0, d0: 20, tg0: new THREE.Vector3(0, 1, 0), drag: false, idle: 0, punch: 0 };
  const api = { animals, bask, islands, renderer, camera, scene };
  api.focus = (pos, dist = 9, ph = 1.0, th) => { cam.tg0.set(pos.x, pos.y ?? 1, pos.z); cam.d0 = dist; cam.ph0 = ph; if (th != null) cam.th0 = th; };
  api.overview = () => api.focus({ x: 0, y: 1, z: 6 }, 46, .95);
  api.snap = () => { cam.th = cam.th0; cam.ph = cam.ph0; cam.d = cam.d0; cam.tg.copy(cam.tg0); };
  api.punch = () => { cam.punch = 1; };
  let pd = null, travel = 0, last = null;
  const el = renderer.domElement;
  el.addEventListener("pointerdown", e => { pd = { x: e.clientX, y: e.clientY }; travel = 0; last = pd; cam.drag = true; el.style.cursor = "grabbing"; try { el.setPointerCapture(e.pointerId); } catch (x) {} });
  el.addEventListener("pointermove", e => { if (!pd) return; const dx = e.clientX - last.x, dy = e.clientY - last.y; travel += Math.hypot(dx, dy); last = { x: e.clientX, y: e.clientY }; cam.th0 -= dx * .006; cam.th -= dx * .006; cam.ph0 = Math.min(1.45, Math.max(.35, cam.ph0 - dy * .005)); });
  const up = () => { pd = null; cam.drag = false; cam.idle = 0; el.style.cursor = "grab"; };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  el.addEventListener("wheel", e => { e.preventDefault(); cam.d0 = Math.min(60, Math.max(4, cam.d0 + e.deltaY * .02)); }, { passive: false });
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  el.addEventListener("click", e => { if (travel > 8 || !api.onPick) return; const r = el.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(v2, camera);
    const hit = ray.intersectObjects(islands.flatMap(i => [i.base, i.top]), false)[0]; if (hit) api.onPick(hit.object.userData.idx); });

  /* ---------- actions ---------- */
  const tweens = [];
  /* tweens run on wall-clock time and a timer guarantees completion, so game state never stalls if rAF is throttled */
  const pushTween = w => { w.t0 = performance.now(); tweens.push(w); setTimeout(() => { const i = tweens.indexOf(w); if (i >= 0) { w.upd(1); w.done && w.done(); tweens.splice(i, 1); } }, w.dur * 1000 + 250); };
  api.hop = (id, to, dur = 1.6, cb) => { const A = animals[id], p0 = A.pos.clone(); const d = Math.hypot(to.x - p0.x, to.z - p0.z); const yaw0 = A.group.rotation.y, yaw1 = Math.atan2(to.x - p0.x, to.z - p0.z);
    pushTween({ dur, upd: k => { A.pos.x = p0.x + (to.x - p0.x) * k; A.pos.z = p0.z + (to.z - p0.z) * k; A.pos.y = p0.y + (to.y - p0.y) * k + Math.sin(k * Math.PI) * Math.min(5, d * .22 + 1); A.group.rotation.y = yaw0 + (yaw1 - yaw0) * Math.min(1, k * 3); A.moving = .3; }, done: () => { A.pos.y = to.y; cb && cb(); } }); };
  api.faceCamera = id => { const A = animals[id]; A.group.rotation.y = Math.atan2(camera.position.x - A.pos.x, camera.position.z - A.pos.z); };
  api.select = id => { ids.forEach(k => animals[k].selected = k === id); const A = animals[id]; if (A) api.focus({ x: A.pos.x, y: A.pos.y + .6, z: A.pos.z }, 5.2 + A.len * .5, 1.1); };
  api.xray = (id, on) => { const A = animals[id]; A.xr = on ? 3.4 : 0; A.lungs.visible = !!on; };
  api.eggs = (id, on) => { animals[id].eggs.visible = on; };
  api.pulse = id => { animals[id].pulseT = 1.6; };
  api.sunGlow = (id, on) => { animals[id].sunOn = on; };
  api.homeFlash = i => { islands[i].flash = 2.2; };
  api.wobble = (id) => { const A = animals[id]; pushTween({ dur: .9, upd: k => { A.group.rotation.z = Math.sin(k * 24) * (1 - k) * .22; }, done: () => { A.group.rotation.z = 0; } }); };
  api.setBaskX = x => { bask.tx = x; };
  api.baskState = (cold, hot) => { bask.cold = cold; bask.hot = hot; };
  api.baskSnap = () => { bask.lunge = 1; bug.visible = true; bug.position.set(BASK_POS.x + bask.bx + 1.3, bask.pos.y + .15, bask.pos.z + .2); setTimeout(() => { bug.visible = false; }, 650); };
  api.baskView = () => api.focus({ x: BASK_POS.x, y: 1.8, z: BASK_POS.z + 1.5 }, 19, 1.15, 0);
  api.worldPos = (obj, off = 1.5) => { const v = new THREE.Vector3(obj.x, (obj.y ?? 1) + off, obj.z).project(camera); const r = el.getBoundingClientRect(); return { x: (v.x * .5 + .5) * r.width, y: (-v.y * .5 + .5) * r.height }; };

  /* ---------- loop (cosmetic only; game state never depends on it) ---------- */
  let raf = 0, tprev = performance.now(), alive = true;
  const resize = () => { const w = view.clientWidth || 640, h = view.clientHeight || 400; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  api.resize = resize; addEventListener("resize", resize);
  const frame = now => {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - tprev) / 1000); tprev = now; const t = now / 1000; const rd = reduced();
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; const k = Math.min(1, (performance.now() - w.t0) / 1000 / w.dur); w.upd(k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2 * (w.dur > 1 ? 1 : 1)); if (k >= 1) { w.done && w.done(); tweens.splice(i, 1); } }
    cam.idle += dt; if (!cam.drag && !rd && cam.idle > 2.5) { cam.th0 += dt * .06; cam.th += dt * .06; }
    cam.th += (cam.th0 - cam.th) * Math.min(1, dt * 3); cam.ph += (cam.ph0 - cam.ph) * Math.min(1, dt * 3); cam.d += (cam.d0 - cam.d) * Math.min(1, dt * 2.5); cam.tg.lerp(cam.tg0, Math.min(1, dt * 2.5));
    cam.punch = Math.max(0, cam.punch - dt * 2.2); const dd = cam.d * (1 - cam.punch * .08 * Math.sin(cam.punch * 3.1));
    camera.position.set(cam.tg.x + Math.sin(cam.th) * Math.sin(cam.ph) * dd, cam.tg.y + Math.cos(cam.ph) * dd, cam.tg.z + Math.cos(cam.th) * Math.sin(cam.ph) * dd); camera.lookAt(cam.tg);
    seaTex.offset.x = t * .004; seaTex.offset.y = t * .003; waterMat.map.offset.x = t * .01; mudWater.map.offset.y = t * .006;
    const sp = motes.geometry.attributes.position; if (!rd) { for (let i = 0; i < N; i++) { sp.array[i * 3 + 1] += Math.sin(t + mv[i]) * .004; sp.array[i * 3] += Math.cos(t * .6 + mv[i]) * .004; } sp.needsUpdate = true; }
    cloth.rotation.y = Math.sin(t * 2) * .25; flag.rotation.y = 0;
    islands.forEach(i => { if (i.flash > 0) { i.flash -= dt; i.ring.material.opacity = Math.max(0, Math.min(1, i.flash)) * .9; i.ring.scale.setScalar(1 + (2.2 - i.flash) * .06); } else i.ring.material.opacity = 0; });
    ids.forEach(id => animals[id].update(t, dt));
    bask.bx += (bask.tx - bask.bx) * Math.min(1, dt * 1.6); if (Math.abs(bask.tx - bask.bx) > .05) bask.moving = .3; bask.pos.x = BASK_POS.x + bask.bx; const f = Math.max(0, Math.min(1, (bask.bx - SUN_X) / (SHADE_X - SUN_X))); bask.pos.y = 1.7 + (.95 - 1.7) * Math.min(1, f * 3); bask.pos.z = BASK_POS.z + .5 * f; bask.update(t, dt); bask.cold = bask.cold || 0;
    hot.material.opacity = .5 + Math.sin(t * 2) * .08; beam.material.opacity = .15 + Math.sin(t * 1.3) * .03;
    renderer.render(scene, camera);
  };
  resize(); new ResizeObserver(resize).observe(view); raf = requestAnimationFrame(frame);
  api.dispose = () => { alive = false; cancelAnimationFrame(raf); renderer.dispose(); };
  api.ids = ids; api.campAt = campAt; api.SUN_X = SUN_X; api.SHADE_X = SHADE_X;
  api.overview();
  return api;
}
