/* Cocoa Cabin Lab - a mountain-cabin workbench with four stations. Art direction: warm lamplit wood vs THERMAL VISION (a heat-map view that recolours every object by its real temperature).
   Everything on the table is driven by cc-model.js temperatures passed in through scene.sync(state). */
import { surfaceT, WRAP } from "./cc-model.js?v=1";
const load = src => new Promise((ok, no) => { if (window.THREE) return ok(); const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
export async function initScene(view, { reduced, labels = {} }) {
  let THREE, renderer;
  try { await load(new URL("../../../../engine/vendor/three.min.js", import.meta.url).href); THREE = window.THREE; renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  const C = h => new THREE.Color(h).convertSRGBToLinear(), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  view.append(renderer.domElement);
  const cv = renderer.domElement; cv.tabIndex = 0; cv.setAttribute("aria-label", "3D cabin workbench with four heat experiments. Press T for thermal vision."); cv.style.cssText = "display:block;width:100%;height:100%;touch-action:none;outline:none";
  const scene = new THREE.Scene(); scene.background = C(0x2a1a0e); scene.fog = new THREE.FogExp2(C(0x2a1a0e), .008);
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 200);
  const tex = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const glowT = tex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(.4, "#ffffff99"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const heatObjs = [], others = [];
  const M = (h, o = {}, kind = "other") => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: C(h), roughness: .7 }, o)); m.userData = { base: C(h), baseE: m.emissive.clone(), baseEI: m.emissiveIntensity, rough: m.roughness }; if (kind === "other") others.push(m); return m; };
  const HM = (h, o = {}, get) => { const m = M(h, o, "heat"); heatObjs.push({ m, get }); return m; };
  const add = (geo, mat, x = 0, y = 0, z = 0, p = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  const cylG = (rt, rb, h, s = 32) => new THREE.CylinderGeometry(rt, rb, h, s);
  const S = { mugT: [85, 85, 85, 85], spoonT: 10, cupT: 60, potT: 60, cupFill: 1, thermal: false, mixTemp: 0 };
  const ramp = T => { const s = [[0, 0x1a1cff], [12, 0x1f56ff], [22, 0x17c8ff], [32, 0x20e07a], [42, 0xd6f02a], [55, 0xffb41f], [70, 0xff5a14], [90, 0xff1a2e], [110, 0xffffff]]; if (T <= s[0][0]) return C(s[0][1]); for (let i = 1; i < s.length; i++) if (T <= s[i][0]) { const a = s[i - 1], b = s[i], k = (T - a[0]) / (b[0] - a[0]); return C(a[1]).lerp(C(b[1]), k); } return C(0xffffff); };

  /* ---- cabin room ---- */
  const woodT = tex(256, 256, (g, w, h) => { g.fillStyle = "#a8743f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${30 + Math.random() * 30},${15 + Math.random() * 20},5,${.25 + Math.random() * .3})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rnd(-8, 8), w * .6, y + rnd(-8, 8), w, y + rnd(-6, 6)); g.stroke(); } for (let i = 0; i < 4; i++) { g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); } });
  woodT.repeat.set(6, 1.5);
  const table = add(new THREE.BoxGeometry(40, .8, 12), M(0xffffff, { map: woodT, roughness: .62 }), 2, -.4, 0);
  const wallT = tex(256, 256, (g, w, h) => { g.fillStyle = "#8a5a36"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = y % 64 ? "#97633c" : "#7d4f2e"; g.fillRect(0, y, w, 30); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, y + 30, w, 2); } }); wallT.repeat.set(10, 4);
  add(new THREE.BoxGeometry(60, 22, .6), M(0xffffff, { map: wallT, roughness: .9 }), 2, 10, -7);
  add(new THREE.BoxGeometry(60, .6, 30), M(0x4a2e1a, { roughness: .9 }), 2, -9, 8);
  /* window with a snowy night */
  { const sky = tex(128, 128, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, "#07143a"); r.addColorStop(1, "#27407a"); g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * w, Math.random() * h * .8, 1.6, 1.6); g.fillStyle = "#cfe0ff"; g.beginPath(); g.moveTo(0, h); g.lineTo(30, 70); g.lineTo(55, h); g.fill(); g.beginPath(); g.moveTo(40, h); g.lineTo(90, 55); g.lineTo(128, h); g.fill(); });
    add(new THREE.PlaneGeometry(9, 7), new THREE.MeshBasicMaterial({ map: sky, fog: false }), 3, 8, -6.65); const fr = M(0x2a170b, { roughness: .8 });
    add(new THREE.BoxGeometry(9.6, .4, .5), fr, 3, 11.6, -6.6); add(new THREE.BoxGeometry(9.6, .4, .5), fr, 3, 4.4, -6.6); add(new THREE.BoxGeometry(.4, 7.2, .5), fr, -1.8, 8, -6.6); add(new THREE.BoxGeometry(.4, 7.2, .5), fr, 7.8, 8, -6.6); add(new THREE.BoxGeometry(.3, 7.2, .5), fr, 3, 8, -6.6); }

  /* ---- lights ---- */
  const hemi = new THREE.HemisphereLight(C(0xffe6c4), C(0x5a3a22), 1.25); scene.add(hemi);
  const key = new THREE.DirectionalLight(C(0xffd9a8), 2.1); key.position.set(-6, 18, 12); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006;
  Object.assign(key.shadow.camera, { left: -24, right: 24, top: 12, bottom: -10, near: 1, far: 60 }); scene.add(key);
  const candleLight = new THREE.PointLight(C(0xff9a3a), 0, 9, 1.6); candleLight.position.set(-11.4, 1.6, 0); scene.add(candleLight);

  /* ---- canvas label sprites ---- */
  const label = (txt, x, y, z, sc = 2.4) => { const t = tex(256, 72, (g, w, h) => { g.fillStyle = "rgba(20,10,5,.78)"; g.beginPath(); g.roundRect ? g.roundRect(4, 6, w - 8, h - 12, 22) : g.rect(4, 6, w - 8, h - 12); g.fill(); g.fillStyle = "#fff"; g.font = "700 34px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + 2); }); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); sp.scale.set(sc * 2.2, sc * .62, 1); sp.position.set(x, y, z); sp.renderOrder = 9; scene.add(sp); return sp; };
  const labs = [];

  /* ===== STATION 1: heat makers (x = -10) ===== */
  const spoonMat = HM(0xc9ccd4, { metalness: .9, roughness: .25 }, () => S.spoonT);
  const spoon = new THREE.Group(); spoon.position.set(-10, 1.55, 0); scene.add(spoon);
  add(cylG(.07, .07, 3.4, 12), spoonMat, 0, 0, 0, spoon).rotation.z = Math.PI / 2; add(new THREE.SphereGeometry(.34, 20, 14), spoonMat, 1.9, 0, 0, spoon).scale.set(1.2, .5, .9);
  [-11.2, -8.8].forEach(x => { add(cylG(.12, .16, 1.5, 12), M(0x5b3a22), x, .75, .0); });
  const candle = add(cylG(.32, .32, 1.1, 20), M(0xf4ead2, { roughness: .5 }), -11.4, .55, 0);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffa030, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flame.scale.set(1.1, 1.8, 1); flame.position.set(-11.4, 1.65, 0); scene.add(flame);
  const flameCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffe9a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); flameCore.scale.set(.45, .9, 1); flameCore.position.set(-11.4, 1.55, 0); scene.add(flameCore);
  const cloth = add(new THREE.BoxGeometry(.9, .22, .9), M(0xb2262c, { roughness: .95 }), -10, 1.78, 0);
  const lampArm = add(cylG(.08, .08, 5, 8), M(0x2a2a2e, { metalness: .7 }), -8.2, 3.4, -1.2); const lampHead = add(new THREE.ConeGeometry(.9, 1.1, 24, 1, true), new THREE.MeshStandardMaterial({ color: C(0xe8c34a), side: THREE.DoubleSide, metalness: .4, roughness: .4 }), -9.2, 5.8, 0); lampHead.rotation.z = .25;
  const lampBulb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff1b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); lampBulb.scale.set(2.4, 2.4, 1); lampBulb.position.set(-9.2, 5.3, 0); scene.add(lampBulb);
  const sunCone = add(new THREE.ConeGeometry(1.6, 3.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), -9.6, 3.5, 0); sunCone.castShadow = false;
  const sunLight = new THREE.SpotLight(C(0xfff0b0), 0, 14, .6, .6, 1); sunLight.position.set(-9.2, 5.2, 0); sunLight.target.position.set(-10, 1.5, 0); scene.add(sunLight, sunLight.target);
  labs.push(label(labels.heat || "Make heat", -10, 7.4, 0));

  /* ===== STATION 2: small cup vs big pot (x = -4.6 / -1.6) ===== */
  const cupMat = M(0xf0e8da, { roughness: .35 }); const potMat = M(0x4a5262, { metalness: .6, roughness: .35 });
  const cupW = HM(0x6ec8ff, { roughness: .15, transparent: true, opacity: .92 }, () => S.cupT), potW = HM(0x6ec8ff, { roughness: .15, transparent: true, opacity: .92 }, () => S.potT);
  const cup = add(new THREE.CylinderGeometry(.9, .75, 1.5, 32, 1, true), cupMat, -4.6, .75, 0); cup.material.side = THREE.DoubleSide; add(cylG(.75, .75, .08, 32), cupMat, -4.6, .04, 0);
  const cupWater = add(cylG(.84, .74, 1.15, 32), cupW, -4.6, .62, 0); cupWater.castShadow = false;
  const pot = add(new THREE.CylinderGeometry(1.75, 1.7, 2.3, 40, 1, true), potMat, -1.4, 1.15, 0); pot.material.side = THREE.DoubleSide; add(cylG(1.7, 1.7, .1, 40), potMat, -1.4, .05, 0);
  const potWater = add(cylG(1.7, 1.66, 1.9, 40), potW, -1.4, .98, 0); potWater.castShadow = false;
  const cubeMat = new THREE.MeshPhysicalMaterial({ color: C(0xcfeaff), roughness: .05, transmission: .6, transparent: true, opacity: .85, clearcoat: 1 }); cubeMat.userData = { base: cubeMat.color.clone(), baseE: cubeMat.emissive.clone(), baseEI: 1 }; others.push(cubeMat);
  const bowl = add(cylG(.9, .6, .5, 24), M(0xdde3ee, { roughness: .4 }), -7.2, .25, 1.6); for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(.38, .38, .38), cubeMat, -7.2 + rnd(-.3, .3), .6 + (i > 2 ? .35 : 0), 1.6 + rnd(-.3, .3)).rotation.y = rnd(0, 3);
  const falling = [];
  labs.push(label(labels.temp || "Heat or temperature?", -3, 4.4, 0));

  /* ===== STATION 3: mixing jar (x = 4) ===== */
  const jar = new THREE.MeshPhysicalMaterial({ color: C(0xffffff), roughness: .02, transmission: .9, transparent: true, opacity: .25, thickness: .5, clearcoat: 1 }); jar.userData = { base: jar.color.clone(), baseE: jar.emissive.clone(), baseEI: 1 }; others.push(jar);
  const jarGlass = add(new THREE.CylinderGeometry(1.35, 1.25, 3.2, 40, 1, true), jar, 4, 1.6, 0); jarGlass.material.side = THREE.DoubleSide; jarGlass.castShadow = false;
  add(cylG(1.25, 1.25, .12, 40), M(0xbfd8e8, { roughness: .1 }), 4, .06, 0);
  const liq = HM(0x6ec8ff, { roughness: .1, transparent: true, opacity: .8 }, () => 22), liqM = add(cylG(1.28, 1.2, 1, 40), liq, 4, .6, 0); liqM.castShadow = false;
  const oilMat = HM(0xe8b820, { roughness: .1, transparent: true, opacity: .85 }, () => 24), oilM = add(cylG(1.3, 1.28, .5, 40), oilMat, 4, 2, 0); oilM.visible = false; oilM.castShadow = false;
  const sandMat = M(0xd9b46a, { roughness: .95 }), sandM = add(cylG(1.2, 1.2, .1, 32), sandMat, 4, .15, 0); sandM.visible = false;
  const jp = 160, jpos = new Float32Array(jp * 3), jcol = new Float32Array(jp * 3), jv = Array.from({ length: jp }, () => ({ l: 0, v: new THREE.Vector3() })); const jg = new THREE.BufferGeometry(); jg.setAttribute("position", new THREE.BufferAttribute(jpos, 3)); jg.setAttribute("color", new THREE.BufferAttribute(jcol, 3));
  const jpts = new THREE.Points(jg, new THREE.PointsMaterial({ size: .22, map: glowT, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true })); jpts.frustumCulled = false; scene.add(jpts);
  const foam = add(new THREE.SphereGeometry(1.2, 20, 12), new THREE.MeshStandardMaterial({ color: C(0xfff5e6), roughness: .9, transparent: true, opacity: .0 }), 4, 3.2, 0); foam.scale.set(1, .35, 1); foam.castShadow = false;
  const bottle = (c, x, z, n) => { add(cylG(.55, .55, 1.9, 20), M(c, { roughness: .2, transparent: true, opacity: .9 }), x, .95, z); add(cylG(.22, .3, .6, 16), M(0x222), x, 2.2, z); }; bottle(0xe8b820, 7.2, -1.6); bottle(0x7a4a22, 8.5, -1.2);
  const heap = (c, x, z) => { add(cylG(.8, .95, .35, 20), M(0xe6dcc8, { roughness: .4 }), x, .18, z); add(new THREE.ConeGeometry(.65, .55, 20), M(c, { roughness: 1 }), x, .6, z); }; heap(0xffffff, 7.0, 1.7); heap(0xf3f3ee, 8.5, 1.9); heap(0xd9b46a, 9.9, 1.4);
  labs.push(label(labels.mix || "Mix and predict", 4, 5.2, 0));
  const jarT = { run: 0, trial: null, t: 0 };

  /* ===== STATION 4: four mugs (x = 12.5 ... 21.5) ===== */
  const knit = tex(128, 128, (g, w, h) => { g.fillStyle = "#c8323c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8f1d27"; g.lineWidth = 3; for (let y = 0; y < h; y += 10) { g.beginPath(); for (let x = 0; x < w; x += 10) { g.moveTo(x, y); g.lineTo(x + 5, y + 8); g.lineTo(x + 10, y); } g.stroke(); } g.fillStyle = "#f4efe6"; for (let x = 0; x < w; x += 32) g.fillRect(x, 50, 14, 16); }); knit.repeat.set(3, 1);
  const foamT = tex(64, 64, (g, w, h) => { g.fillStyle = "#cfd6e0"; g.fillRect(0, 0, w, h); g.fillStyle = "#e8edf5"; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * h, 8, 3); });
  const kraft = tex(64, 64, (g, w, h) => { g.fillStyle = "#b98a58"; g.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(90,55,25,${Math.random() * .25})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
  const mugs = [], steamN = 4 * 26, stPos = new Float32Array(steamN * 3), stCol = new Float32Array(steamN * 3), stV = Array.from({ length: steamN }, () => ({ l: 0 }));
  WRAP.forEach((w, i) => {
    const x = 12.6 + i * 3, g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    const bodyM = HM(0xf3ece0, { roughness: .35 }, () => surfaceT(S.mugT[i], w.k)); add(cylG(.78, .62, 1.7, 36), bodyM, 0, .85, 0, g);
    const handle = add(new THREE.TorusGeometry(.38, .09, 10, 20, Math.PI), bodyM, .84, .85, 0, g); handle.rotation.z = -Math.PI / 2;
    const cocoa = HM(0x5a2f18, { roughness: .25 }, () => S.mugT[i]); add(cylG(.7, .7, .06, 32), cocoa, 0, 1.62, 0, g).castShadow = false;
    let wrap = null;
    if (i === 1) wrap = HM(0xffffff, { map: kraft, roughness: .95 }, () => surfaceT(S.mugT[i], w.k));
    if (i === 2) wrap = HM(0xffffff, { map: knit, roughness: 1 }, () => surfaceT(S.mugT[i], w.k));
    if (i === 3) wrap = HM(0xffffff, { map: foamT, metalness: .55, roughness: .3 }, () => surfaceT(S.mugT[i], w.k));
    if (wrap) { const t = i === 1 ? .05 : i === 2 ? .12 : .2; add(new THREE.CylinderGeometry(.8 + t, .64 + t, 1.05, 36, 1, true), wrap, 0, .75, 0, g).material.side = THREE.DoubleSide; }
    add(cylG(.64 + (i ? [0, .05, .12, .2][i] : 0), .64 + (i ? [0, .05, .12, .2][i] : 0), .05, 30), M(0x3a2414), 0, .03, 0, g);
    { const lb = label(labels.mugs ? labels.mugs[i] : ["Plain", "Paper", "Wool", "Foam"][i], x, 3.3, 0, 1.0); lb.userData.mug = true; labs.push(lb); }
    mugs.push({ g, cocoa, x });
  });
  const stG = new THREE.BufferGeometry(); stG.setAttribute("position", new THREE.BufferAttribute(stPos, 3)); stG.setAttribute("color", new THREE.BufferAttribute(stCol, 3));
  const steam = new THREE.Points(stG, new THREE.PointsMaterial({ size: .85, map: glowT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); steam.frustumCulled = false; scene.add(steam);

  /* ---- dust motes in the lamp light ---- */
  const nm = 90, mg = new THREE.BufferGeometry(), mp = new Float32Array(nm * 3); for (let i = 0; i < nm; i++) { mp[i * 3] = rnd(-14, 24); mp[i * 3 + 1] = rnd(.5, 8); mp[i * 3 + 2] = rnd(-4, 5); } mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  scene.add(new THREE.Points(mg, new THREE.PointsMaterial({ size: .09, color: 0xffe0b0, transparent: true, opacity: .55, depthWrite: false })));

  /* ---- camera presets ---- */
  const VIEWS = { all: { p: [5, 11, 22], l: [5, 1.4, 0] }, heat: { p: [-9, 6, 11], l: [-10, 1.6, 0] }, temp: { p: [-3, 5.8, 10], l: [-3, 1.2, 0] }, mix: { p: [5.6, 5.4, 10], l: [5.6, 1.7, 0] }, ins: { p: [17.1, 7.5, 19], l: [17.1, 1.2, 0] } };
  let view0 = VIEWS.all, cp = new THREE.Vector3(...view0.p), cl = new THREE.Vector3(...view0.l), fitK = 1, camFree = null, thermalAmt = 0;
  const size = () => { const w = view.clientWidth || 600, h = view.clientHeight || 400; renderer.setSize(w, h, false); cam.aspect = w / h; fitK = w / h < 1.4 ? Math.max(.8, 1.4 / (w / h) * .72) : 1; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(view); size();

  /* ---- scene API ---- */
  const events = []; const calm = !!reduced();
  const clock = new THREE.Clock(); let t = 0, spoonSrc = null, rubbing = 0;
  const api = {
    sync(st) { Object.assign(S, st); },
    setThermal(on) { S.thermal = !!on; },
    cam(name) { camFree = null; view0 = VIEWS[name] || VIEWS.all; const ov = !name || name === 'all'; labs.forEach(l => { l.visible = l.userData.mug ? (ov || name === 'ins') : ov; }); },
    camFree(o) { camFree = o; },
    source(s) { spoonSrc = s; },
    dropCube(which) { const x = which === "cup" ? -4.6 : -1.4; const m = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .5), cubeMat); m.position.set(x + rnd(-.1, .1), 4.5, rnd(-.1, .1)); m.castShadow = true; scene.add(m); falling.push({ m, y: 4.5, v: 0, x, which, done: false, life: 0 }); },
    pour(id) { jarT.trial = id; jarT.t = 0; jarT.run = 1; liq.color.copy(C(id === "soda" ? 0xd8c08a : 0x6ec8ff)); liqM.visible = true; liqM.scale.y = .6; oilM.visible = false; sandM.visible = false; foam.material.opacity = 0; },
    resetJar() { jarT.trial = null; jarT.run = 0; liqM.scale.y = .01; oilM.visible = false; sandM.visible = false; foam.material.opacity = 0; for (const p of jv) p.l = 0; },
    jarPhase: () => jarT.t, dispose() { renderer.dispose(); },
  };
  api.resetJar();

  const frame = () => {
    requestAnimationFrame(frame); const dt = Math.min(.05, clock.getDelta()); t += dt;
    const target = S.thermal ? 1 : 0; thermalAmt += (target - thermalAmt) * Math.min(1, dt * 6);
    /* thermal vision: heat objects take the heat-map colour, the rest of the cabin goes dark */
    others.forEach(m => { const b = m.userData.base; m.color.copy(b).multiplyScalar(1 - thermalAmt * .82); if (m.map) m.color.copy(b).multiplyScalar(1 - thermalAmt * .8); });
    heatObjs.forEach(o => { const T = o.get(), hc = ramp(T); o.m.color.copy(o.m.userData.base).lerp(hc, thermalAmt); o.m.emissive.copy(hc).multiplyScalar(thermalAmt * .8); o.m.emissiveIntensity = thermalAmt ? 1 : o.m.userData.baseEI; o.m.opacity !== undefined && (o.m.opacity = o.m.userData.opBase ?? (o.m.userData.opBase = o.m.opacity)); if (o.m.map) o.m.map.needsUpdate = false; });
    scene.background.copy(C(0x2a1a0e)).lerp(C(0x04050c), thermalAmt); scene.fog.color.copy(scene.background);
    hemi.intensity = 1.25 * (1 - thermalAmt * .85); key.intensity = 2.1 * (1 - thermalAmt * .9); renderer.toneMappingExposure = 1.3 + thermalAmt * .1;
    /* station 1 */
    const cand = spoonSrc === "candle", rub = spoonSrc === "rub", sun = spoonSrc === "sun";
    flame.visible = flameCore.visible = cand; flame.scale.set(1 + Math.sin(t * 18) * .08, 1.8 + Math.sin(t * 23) * .2, 1); candleLight.intensity = cand ? 1.6 + Math.sin(t * 15) * .3 : 0;
    cloth.position.x = -10 + (rub && !calm ? Math.sin(t * 22) * .7 : 0); cloth.position.y = rub ? 1.72 : 1.95;
    sunCone.material.opacity += ((sun ? .22 : 0) - sunCone.material.opacity) * .1; sunLight.intensity += ((sun ? 3.5 : 0) - sunLight.intensity) * .1; lampBulb.material.opacity = sun ? 1 : .35;
    spoon.rotation.z = rub && !calm ? Math.sin(t * 22) * .01 : 0;
    /* ice cubes */
    for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i]; f.v += 26 * dt; f.y -= f.v * dt; f.m.position.y = f.y; f.m.rotation.x += dt * 4; f.m.rotation.z += dt * 3;
      const surf = f.which === "cup" ? 1.2 : 1.9; if (f.y < surf) { f.life += dt; f.m.position.y = surf - Math.min(.3, f.life * .5); const s = Math.max(0, 1 - f.life * .6); f.m.scale.setScalar(s); if (!f.done) { f.done = true; events.push(f.which); } if (s <= 0) { scene.remove(f.m); falling.splice(i, 1); } } }
    /* station 3: the jar */
    if (jarT.run) { jarT.t += dt; const tt = jarT.t, id = jarT.trial; liqM.scale.y = Math.min(1.55, .6 + tt * 1.2);
      const spawn = (n, f) => { for (let k = 0; k < n; k++) { const p = jv.find(q => q.l <= 0); if (!p) break; f(p, jv.indexOf(p)); } };
      if (id === "salt" && tt > .6 && tt < 2.6) spawn(3, (p, i) => { p.l = 1; p.kind = 0; p.v.set(rnd(-.2, .2), rnd(-1.5, -.8), rnd(-.2, .2)); jpos[i * 3] = 4 + rnd(-.5, .5); jpos[i * 3 + 1] = 3.4; jpos[i * 3 + 2] = rnd(-.5, .5); });
      if (id === "sand" && tt > .6 && tt < 2.6) spawn(3, (p, i) => { p.l = 1; p.kind = 1; p.v.set(rnd(-.2, .2), rnd(-2, -1.2), rnd(-.2, .2)); jpos[i * 3] = 4 + rnd(-.5, .5); jpos[i * 3 + 1] = 3.4; jpos[i * 3 + 2] = rnd(-.5, .5); });
      if (id === "soda" && tt > .8 && tt < 5) spawn(5, (p, i) => { p.l = 1; p.kind = 2; p.v.set(rnd(-.3, .3), rnd(1.6, 3), rnd(-.3, .3)); jpos[i * 3] = 4 + rnd(-.8, .8); jpos[i * 3 + 1] = rnd(.3, 1); jpos[i * 3 + 2] = rnd(-.8, .8); });
      if (id === "oil") { oilM.visible = tt > 1; oilM.scale.y = Math.min(1, (tt - 1) * 1.2); oilM.position.y = liqM.scale.y * .6 + .1 + .25 * Math.min(1, (tt - 1) * 1.2); }
      if (id === "sand" && tt > 1.5) { sandM.visible = true; sandM.scale.y = Math.min(4, (tt - 1.5) * 2.2); sandM.position.y = .12 + sandM.scale.y * .05; }
      if (id === "soda") { foam.material.opacity = tt > 1 && tt < 5 ? Math.min(.85, (tt - 1) * .5) : Math.max(0, foam.material.opacity - dt * .4); foam.position.y = 1.9 + liqM.scale.y * .6 + Math.sin(t * 8) * .04 + (tt > 1 ? Math.min(.8, (tt - 1) * .3) : 0); foam.scale.set(1 + Math.sin(t * 9) * .03, .35 + Math.min(.4, tt * .1), 1); }
      if (tt > 6.5) jarT.run = 2; }
    for (let i = 0; i < jp; i++) { const p = jv[i]; if (p.l <= 0) { jcol[i * 3] = jcol[i * 3 + 1] = jcol[i * 3 + 2] = 0; continue; } p.l -= dt * (p.kind === 2 ? .35 : p.kind === 0 ? .5 : .55);
      jpos[i * 3] += p.v.x * dt; jpos[i * 3 + 1] += p.v.y * dt; jpos[i * 3 + 2] += p.v.z * dt; const a = clamp(p.l, 0, 1);
      if (p.kind === 0) { jcol[i * 3] = a; jcol[i * 3 + 1] = a; jcol[i * 3 + 2] = a; } else if (p.kind === 1) { jcol[i * 3] = .85 * a; jcol[i * 3 + 1] = .68 * a; jcol[i * 3 + 2] = .4 * a; if (jpos[i * 3 + 1] < .5) { p.l = 0; } } else { jcol[i * 3] = .95 * a; jcol[i * 3 + 1] = .95 * a; jcol[i * 3 + 2] = a; if (jpos[i * 3 + 1] > 3.6) p.l = 0; } }
    jg.attributes.position.needsUpdate = true; jg.attributes.color.needsUpdate = true;
    /* steam over the mugs, thicker when hotter */
    for (let m = 0; m < 4; m++) { const heat = clamp((S.mugT[m] - 38) / 50, 0, 1); for (let k = 0; k < 26; k++) { const i = m * 26 + k, p = stV[i];
      if (p.l <= 0) { if (Math.random() < heat * dt * 9) { p.l = 1; p.x = mugs[m].x + rnd(-.35, .35); p.y = 1.7; p.z = rnd(-.3, .3); p.vx = rnd(-.15, .15); } else { stCol[i * 3] = stCol[i * 3 + 1] = stCol[i * 3 + 2] = 0; continue; } }
      p.l -= dt * .5; p.y += dt * (.9 + heat * .4); p.x += (p.vx + Math.sin(t * 2 + i) * .1) * dt; stPos[i * 3] = p.x; stPos[i * 3 + 1] = p.y; stPos[i * 3 + 2] = p.z; const a = clamp(p.l, 0, 1) * .5 * heat * (1 - thermalAmt * .6); stCol[i * 3] = a; stCol[i * 3 + 1] = a; stCol[i * 3 + 2] = a; } }
    stG.attributes.position.needsUpdate = true; stG.attributes.color.needsUpdate = true;
    /* camera */
    const tv = camFree || view0, tp = new THREE.Vector3(...(camFree ? camFree.pos : tv.p)), tl = new THREE.Vector3(...(camFree ? camFree.look : tv.l));
    if (!camFree) { const f = new THREE.Vector3().subVectors(tp, tl).multiplyScalar(fitK); tp.copy(tl).add(f); tp.x += calm ? 0 : Math.sin(t * .35) * .5; }
    cp.lerp(tp, camFree ? 1 : Math.min(1, dt * 2.6)); cl.lerp(tl, camFree ? 1 : Math.min(1, dt * 2.6)); cam.position.copy(cp); cam.lookAt(cl);
    labs.forEach(l => { l.material.opacity = 1 - thermalAmt * .0; });
    while (events.length) { const e = events.shift(); api.onEvent && api.onEvent(e); }
    renderer.render(scene, cam);
  };
  requestAnimationFrame(frame);
  return api;
}
