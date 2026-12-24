/* Pip's Heat Wand - an icy diorama cabin. Aim the wand (heat or cool) at real things; each one stores heat energy and its state is derived from it (pip-model.js).
   Art direction: stylised frozen-glass realism, aurora sky shader, translucent physical ice, rippling stream, additive steam. Fixed isometric cutaway camera. */
import { Thing, meltFrac, boilFrac } from "./pip-model.js?v=1";

const load = src => new Promise((ok, no) => { if (window.THREE) return ok(); const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
export async function initScene(view, { reduced, onEvent, onTick }) {
  let THREE, renderer;
  try { await load(new URL("../../../../engine/vendor/three.min.js", import.meta.url).href); THREE = window.THREE; renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  const C = h => new THREE.Color(h).convertSRGBToLinear(), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  view.append(renderer.domElement);
  const cv = renderer.domElement; cv.tabIndex = 0; cv.setAttribute("aria-label", "3D ice cabin. Arrow keys move the wand, hold Space to use it, H for heat and C for cool."); cv.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:crosshair";
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(C(0x0b2a4a), .012);
  const cam = new THREE.PerspectiveCamera(42, 1, .1, 300);
  const tex = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const glowT = tex(64, 64, (g, w, h) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(.35, "#ffffffaa"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const M = (h, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: C(h), roughness: .7 }, o));
  const add = (geo, mat, x = 0, y = 0, z = 0, p = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  const box = (h, x, y, z, w, hh, d, p) => add(new THREE.BoxGeometry(w, hh, d), M(h), x, y, z, p), cyl = (h, x, y, z, r, hh, p, seg = 24) => add(new THREE.CylinderGeometry(r, r, hh, seg), M(h), x, y, z, p);

  /* ---- aurora sky dome (custom shader) + stars ---- */
  const skyU = { uT: { value: 0 } };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: "varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 vP;uniform float uT;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float y=clamp(vP.y,0.,1.);vec3 c=mix(vec3(.05,.16,.29),vec3(.015,.03,.12),pow(y,.6));
        float band=sin(vP.x*5.+uT*.25+n(vec2(vP.x*3.,uT*.1))*3.)*.5+.5;float a=smoothstep(.08,.5,y)*smoothstep(.95,.45,y)*(band*.6+.2)*n(vec2(vP.x*6.+uT*.05,vP.y*9.));
        c+=vec3(.1,.95,.6)*a*.9+vec3(.55,.25,.95)*pow(a,2.)*.7;gl_FragColor=vec4(c,1.);}` })));
  { const sp = new Float32Array(900); for (let i = 0; i < 300; i++) { const a = rnd(0, 6.28), b = rnd(.15, 1.4), r = 140; sp[i * 3] = Math.cos(a) * Math.cos(b) * r; sp[i * 3 + 1] = Math.sin(b) * r; sp[i * 3 + 2] = Math.sin(a) * Math.cos(b) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(sp, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.4, color: 0xffffff, fog: false, sizeAttenuation: false, transparent: true, opacity: .8 }))); }

  /* ---- light ---- */
  scene.add(new THREE.HemisphereLight(C(0x9fd0ff), C(0x2a3f66), .75));
  const moon = new THREE.DirectionalLight(C(0xcfe4ff), 1.05); moon.position.set(-9, 18, 10); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0005;
  Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 50 }); scene.add(moon);
  const warm = new THREE.PointLight(C(0xff9a4a), 0, 14, 1.6); warm.position.set(7.5, 2, -1.5); scene.add(warm);

  /* ---- island (cutaway strata), snow, rocks, trees, igloo ---- */
  const side = tex(256, 64, (g, w, h) => { ["#e8f6ff", "#bfe3ff", "#d9efff", "#9fcdf0", "#c9e8ff"].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 13, w, 13); }); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .5})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1); } });
  const snowT = tex(256, 256, (g, w, h) => { g.fillStyle = "#e9f5ff"; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? "255,255,255" : "190,220,255"},${Math.random() * .5})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 3, 0, 7); g.fill(); } }); snowT.repeat.set(5, 3);
  const sideM = () => M(0xffffff, { map: side });
  add(new THREE.BoxGeometry(26, 3, 16), [sideM(), sideM(), M(0xffffff, { map: snowT, roughness: .95 }), sideM(), sideM(), sideM()], 0, -1.5, 0);
  [[-11.5, -3.6, 1.7], [10.7, 5.2, 1.2], [-1.6, -7.2, 1.4], [11.5, -5.5, 1]].forEach(([x, z, s]) => { const r = add(new THREE.DodecahedronGeometry(s, 0), M(0x7f93ad, { roughness: .9 }), x, s * .45, z); r.rotation.set(rnd(0, 3), rnd(0, 3), 0); });
  const tree = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); cyl(0x6b4a2f, 0, .5 * s, 0, .22 * s, s, g, 8);
    [[1.3, 1.2], [1.0, 2.1], [.72, 2.8]].forEach(([r, y], i) => { add(new THREE.ConeGeometry(r * s, 1.5 * s, 10), M(i % 2 ? 0x2c6b57 : 0x1f5a4a), 0, y * s, 0, g); add(new THREE.ConeGeometry(r * s * .72, .9 * s, 10), M(0xf4faff, { roughness: .95 }), 0, y * s + .42 * s, 0, g); }); };
  [[-10, -6.4, 1.2], [-7.8, -7, .9], [9.6, -6.8, 1.3], [-11.8, 2.8, .8], [11.6, 2, .9], [4.2, -7.2, .8]].forEach(a => tree(...a));
  { const ig = new THREE.Group(); ig.position.set(-8.4, 0, -4.4); scene.add(ig); add(new THREE.SphereGeometry(2.4, 24, 12, 0, 6.29, 0, 1.57), M(0xf2fbff, { roughness: .8 }), 0, 0, 0, ig); add(new THREE.CylinderGeometry(.8, .8, 1.2, 16, 1, false, -1.57, 3.14), M(0xe6f4ff), 0, .6, 2.15, ig);
    add(new THREE.CircleGeometry(.75, 20), new THREE.MeshBasicMaterial({ color: 0x1b3558 }), 0, .6, 2.76, ig); }

  /* ---- the stream (pond): water + ice sheet that grows from the water as it freezes ---- */
  const PX = -2, PW = 3.2;
  const pondG = new THREE.Group(); pondG.position.set(PX, 0, 0); scene.add(pondG);
  [-1, 1].forEach(s => { box(0x8497ae, s * (PW / 2 + .35), .15, 0, .7, .5, 16, pondG).material.roughness = .95; });
  const wGeo = new THREE.PlaneGeometry(PW, 16, 8, 40); wGeo.rotateX(-Math.PI / 2);
  const waterM = new THREE.MeshPhysicalMaterial({ color: C(0x2f9bd8), roughness: .08, metalness: .1, clearcoat: 1, transparent: true, opacity: .86, emissive: C(0x0a3a66), emissiveIntensity: .5 });
  const water = add(wGeo, waterM, 0, .12, 0, pondG); water.castShadow = false; const wBase = Float32Array.from(wGeo.attributes.position.array);
  const iceTex = tex(256, 256, (g, w, h) => { g.fillStyle = "#cfeeff"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2; for (let i = 0; i < 26; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rnd(-40, 40); y += rnd(-40, 40); g.lineTo(x, y); } g.stroke(); } });
  const iceM = () => new THREE.MeshPhysicalMaterial({ color: C(0xbfe8ff), map: iceTex, roughness: .12, clearcoat: 1, clearcoatRoughness: .1, transparent: true, opacity: .82, emissive: C(0x4aa8e8), emissiveIntensity: .25 });
  const sheet = add(new THREE.BoxGeometry(PW, .5, 16), iceM(), 0, .22, 0, pondG);

  /* ---- fish in an ice block ---- */
  const FB = { x: 3.6, z: -3.3 };
  const mkFish = () => { const g = new THREE.Group(); const o = M(0xff8a3c, { roughness: .45, emissive: C(0xff6a1a), emissiveIntensity: .15 }); const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), o); b.scale.set(.75, .4, .32); g.add(b);
    const t = new THREE.Mesh(new THREE.ConeGeometry(.38, .6, 3), o); t.rotation.z = -Math.PI / 2; t.position.x = -.85; g.add(t); const e = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 8), M(0x101020)); e.position.set(.42, .1, .22); g.add(e); const e2 = e.clone(); e2.position.z = -.22; g.add(e2);
    const f = new THREE.Mesh(new THREE.ConeGeometry(.22, .4, 3), o); f.position.set(0, .35, 0); f.rotation.z = Math.PI; g.add(f); return g; };
  const fish = mkFish(); fish.position.set(FB.x, .95, FB.z); fish.scale.setScalar(.95); scene.add(fish);
  const block = add(new THREE.BoxGeometry(2.3, 2.1, 2.3), iceM(), FB.x, 1.05, FB.z); block.material.opacity = .62; block.material.map = null;
  const puddle = add(new THREE.CylinderGeometry(1, 1, .06, 28), waterM.clone(), FB.x, .04, FB.z); puddle.scale.set(.01, 1, .01); puddle.castShadow = false;

  /* ---- camp stove + kettle ---- */
  const KP = { x: 7.6, z: -2.4 };
  const stove = new THREE.Group(); stove.position.set(KP.x, 0, KP.z); scene.add(stove);
  box(0x2b2f3a, 0, .55, 0, 2.6, 1.1, 2.2, stove); const coals = add(new THREE.BoxGeometry(2, .1, 1.6), new THREE.MeshStandardMaterial({ color: 0x331100, emissive: C(0xff5a00), emissiveIntensity: 0 }), 0, 1.12, 0, stove);
  const kettle = new THREE.Group(); kettle.position.y = 1.15; stove.add(kettle);
  const kM = M(0xd8402f, { roughness: .3, metalness: .5 }); add(new THREE.CylinderGeometry(.85, 1.05, 1.15, 28), kM, 0, .6, 0, kettle); add(new THREE.SphereGeometry(.88, 20, 8, 0, 6.29, 0, 1.2), kM, 0, 1.1, 0, kettle).scale.y = .55;
  add(new THREE.CylinderGeometry(.14, .26, .9, 10), kM, .95, .95, 0, kettle).rotation.z = -.9; add(new THREE.TorusGeometry(.6, .07, 8, 20, Math.PI), M(0x2b2f3a), 0, 1.4, 0, kettle);
  const spout = new THREE.Vector3(KP.x + 1.35, 2.35, KP.z);
  /* ---- chocolate on a plate ---- */
  const CP = { x: 6, z: 4.4 };
  const choc = new THREE.Group(); choc.position.set(CP.x, 0, CP.z); scene.add(choc);
  cyl(0xf4f4f8, 0, .08, 0, 1.55, .16, choc, 32).material.roughness = .25;
  const grid = tex(128, 64, (g, w, h) => { g.fillStyle = "#4a2410"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a1208"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); } for (let j = 0; j <= 2; j++) { g.beginPath(); g.moveTo(0, j * 32); g.lineTo(w, j * 32); g.stroke(); } g.fillStyle = "#ffffff22"; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.fillRect(i * 32 + 5, j * 32 + 5, 14, 5); });
  const bar = add(new THREE.BoxGeometry(2, .5, 1.1), M(0xffffff, { map: grid, roughness: .5 }), 0, .42, 0, choc);
  const pool = add(new THREE.CylinderGeometry(1, 1, .08, 28), new THREE.MeshPhysicalMaterial({ color: C(0x3a1a0a), roughness: .12, clearcoat: 1 }), 0, .19, 0, choc); pool.scale.set(.01, 1, .01); pool.castShadow = false;
  /* ---- egg in a pan ---- */
  const EP = { x: 1.2, z: 4.6 };
  const pan = new THREE.Group(); pan.position.set(EP.x, 0, EP.z); scene.add(pan);
  cyl(0x23262e, 0, .14, 0, 1.4, .28, pan, 32); box(0x23262e, 1.9, .2, 0, 1.4, .12, .24, pan);
  const panGlow = add(new THREE.CylinderGeometry(1.3, 1.3, .03, 32), new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0 }), 0, .29, 0, pan); panGlow.castShadow = false;
  const eggW = add(new THREE.CylinderGeometry(.9, .9, .08, 32), new THREE.MeshPhysicalMaterial({ color: C(0xdff0ff), roughness: .1, clearcoat: 1, transparent: true, opacity: .55 }), 0, .34, 0, pan); eggW.scale.set(1, 1, .9);
  const yolk = add(new THREE.SphereGeometry(.38, 18, 12), M(0xffb800, { roughness: .2 }), .1, .45, 0, pan); yolk.scale.y = .7;

  /* ---- Pip the penguin (cute, built from primitives) ---- */
  const pip = new THREE.Group(); scene.add(pip); const pipBody = new THREE.Group(); pip.add(pipBody); const fl = {}, ft = {};
  { const S = new THREE.SphereGeometry(1, 22, 16), pm = (h, r = .6) => new THREE.MeshStandardMaterial({ color: C(h), roughness: r, emissive: C(h).multiplyScalar(.1) });
    const sph = (h, x, y, z, a, b, c, p = pipBody) => { const m = new THREE.Mesh(S, pm(h)); m.position.set(x, y, z); m.scale.set(a, b, c); m.castShadow = true; p.add(m); return m; };
    sph(0x1d2540, 0, .95, 0, .72, .95, .6); sph(0xffffff, 0, .9, .27, .52, .75, .4); sph(0x1d2540, 0, 1.78, .02, .56, .5, .5); sph(0xffffff, 0, 1.72, .26, .38, .36, .26);
    [-1, 1].forEach(s => { sph(0xffffff, s * .21, 1.86, .44, .15, .17, .08); sph(0x0b0b18, s * .21, 1.86, .5, .075, .09, .05); sph(0xffffff, s * .24, 1.9, .54, .025, .025, .02); sph(0xffa0b4, s * .38, 1.7, .42, .1, .06, .04);
      const k = s > 0 ? "R" : "L"; fl[k] = sph(0x1d2540, s * .74, 1.0, 0, .12, .5, .22); fl[k].rotation.z = s * .35; ft[k] = sph(0xff9a2a, s * .3, .08, .28, .27, .08, .36, pip); });
    sph(0xff9a2a, 0, 1.7, .56, .13, .08, .17); sph(0xffd84a, 0, 2.28, 0, .08, .2, .08).rotation.z = .3; pip.scale.setScalar(.95); }
  pip.position.set(-7, 0, 1.5); pip.rotation.y = Math.PI / 2;

  /* ---- things (physics) ---- */
  const things = {
    pond: new Thing("pond", "pond", { mat: "water", T0: 6, mass: 3.4, amb: -3, minT: -12, maxT: 30, pos: [PX, 0], r: 1.6 }),
    fish: new Thing("fish", "ice", { mat: "water", T0: -7, mass: 1.7, amb: -5, minT: -12, maxT: 40, pos: [FB.x, FB.z], r: 1.7 }),
    kettle: new Thing("kettle", "kettle", { mat: "water", T0: 18, mass: 1.15, amb: 18, minT: 5, maxT: 125, pos: [KP.x, KP.z], r: 1.7 }),
    choc: new Thing("choc", "choc", { mat: "choc", T0: 20, mass: .75, amb: 20, minT: 0, maxT: 60, pos: [CP.x, CP.z], r: 1.6 }),
    egg: new Thing("egg", "egg", { mat: "egg", T0: 15, mass: .7, amb: 15, minT: 2, maxT: 110, pos: [EP.x, EP.z], r: 1.4 }),
  };
  const lastState = {}; let fishFree = false, bridgeOK = false, fed = false, boiled = false;
  const ev = (type, o = {}) => onEvent && onEvent(Object.assign({ type }, o));
  const track = t => {
    const s = t.state; if (lastState[t.id] !== s) { lastState[t.id] = s; ev("state", { id: t.id, state: s, T: t.T }); }
    if (t.kind === "ice" || t.kind === "pond" || t.kind === "choc") {
      if (t.H > t.m.Lm) { t.latch.liquid = true; t.latch.back = false; }
      if (t.latch.liquid && t.H < -2 && !t.latch.back) { t.latch.back = true; ev("reversed", { id: t.id, back: true }); } }
    if (t.kind === "kettle") { if (s === "boiling" || s === "gas") { t.latch.hot = true; t.latch.back = false; } if (t.latch.hot && s === "liquid" && !t.latch.back) { t.latch.back = true; ev("reversed", { id: "kettle", back: true }); } }
    if (t.kind === "egg") { if (t.cook >= 1 && !t.latch.cooked) { t.latch.cooked = true; ev("cooked", { id: "egg" }); } if (t.latch.cooked && t.T < 30 && !t.latch.cold) { t.latch.cold = true; ev("reversed", { id: "egg", back: false }); } }
  };

  /* ---- wand ---- */
  const wand = { x: 0, z: 1, mode: 1, on: false }, held = new Set();
  const reticle = new THREE.Group(); scene.add(reticle);
  const ring = add(new THREE.TorusGeometry(1.25, .07, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff7a3a, transparent: true, opacity: .9 }), 0, .1, 0, reticle); ring.rotation.x = Math.PI / 2; ring.castShadow = false;
  const beam = add(new THREE.CylinderGeometry(1.2, .12, 7, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff7a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 3.6, 0, reticle); beam.castShadow = false;
  const crystal = add(new THREE.OctahedronGeometry(.45, 0), new THREE.MeshStandardMaterial({ color: 0xff7a3a, emissive: C(0xff5a1a), emissiveIntensity: 1.2, roughness: .2 }), 0, 7.4, 0, reticle); crystal.castShadow = false;
  const wl = new THREE.PointLight(0xff7a3a, 1.2, 8); wl.position.set(0, 2, 0); reticle.add(wl);
  const NP = 70, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pLife = new Float32Array(NP);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pPos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  const wandPts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .5, map: glowT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); wandPts.frustumCulled = false; scene.add(wandPts);
  const setMode = m => { wand.mode = m; const hex = m > 0 ? 0xff7a3a : 0x5ad0ff; ring.material.color.setHex(hex); beam.material.color.setHex(hex); crystal.material.color.setHex(hex); crystal.material.emissive.setHex(hex); wl.color.setHex(hex); ev("mode", { m }); };
  setMode(1);

  /* ---- steam + snow (points) ---- */
  const NS = 90, sPos = new Float32Array(NS * 3), sCol = new Float32Array(NS * 3), sV = Array.from({ length: NS }, () => ({ l: 0, v: new THREE.Vector3(), s: 1 }));
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sPos, 3)); sg.setAttribute("color", new THREE.BufferAttribute(sCol, 3));
  const steam = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3.4, map: glowT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); steam.frustumCulled = false; scene.add(steam);
  const NF = 320, fPos = new Float32Array(NF * 3); for (let i = 0; i < NF; i++) { fPos[i * 3] = rnd(-14, 14); fPos[i * 3 + 1] = rnd(0, 14); fPos[i * 3 + 2] = rnd(-10, 10); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(fPos, 3)); scene.add(new THREE.Points(fg, new THREE.PointsMaterial({ size: .16, color: 0xffffff, map: glowT, transparent: true, opacity: .9, depthWrite: false })));

  /* ---- camera ---- */
  let camFree = null; let az = .62, azT = .62; const camR = 27, camH = 12.5; let fitK = 1;
  const size = () => { const w = view.clientWidth || 600, h = view.clientHeight || 400; renderer.setSize(w, h, false); cam.aspect = w / h; fitK = w / h < 1.25 ? Math.max(.68, 1.25 / (w / h) * .62) : 1; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(view); size();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v2 = new THREE.Vector2(), hit = new THREE.Vector3();
  const aim = e => { const r = cv.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(v2, cam); if (ray.ray.intersectPlane(plane, hit)) { wand.x = clamp(hit.x, -12, 12); wand.z = clamp(hit.z, -7, 7.5); } };
  cv.addEventListener("pointermove", aim); cv.addEventListener("pointerdown", e => { cv.focus({ preventScroll: true }); aim(e); wand.on = true; try { cv.setPointerCapture(e.pointerId); } catch (_) {} ev("use"); });
  ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => { wand.on = false; }));
  const KEYS = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d", a: "l", d: "r", w: "u", s: "d" };
  cv.addEventListener("keydown", e => { const k = KEYS[e.key]; if (k) { held.add(k); e.preventDefault(); } else if (e.code === "Space" || e.key === "Enter") { e.preventDefault(); wand.on = true; ev("use"); } else if (e.key === "h" || e.key === "H") setMode(1); else if (e.key === "c" || e.key === "C") setMode(-1); });
  cv.addEventListener("keyup", e => { const k = KEYS[e.key]; if (k) held.delete(k); if (e.code === "Space" || e.key === "Enter") wand.on = false; }); cv.addEventListener("blur", () => { held.clear(); wand.on = false; });

  /* ---- physics loop on setInterval (never rAF) ---- */
  const POWER = 58, R = 2.6; let tLast = performance.now(), focusId = null, uses = 0;
  const dist = t => t.id === "pond" ? Math.max(0, Math.abs(wand.x - PX) - PW / 2) : Math.hypot(wand.x - t.pos[0], wand.z - t.pos[1]);
  const phys = setInterval(() => {
    const now = performance.now(), dt = Math.min(.1, (now - tLast) / 1000); tLast = now; let best = 9, bid = null;
    const mv = 9 * dt; if (held.has("l")) wand.x -= mv; if (held.has("r")) wand.x += mv; if (held.has("u")) wand.z -= mv; if (held.has("d")) wand.z += mv; wand.x = clamp(wand.x, -12, 12); wand.z = clamp(wand.z, -7, 7.5);
    for (const t of Object.values(things)) { const d = dist(t), f = clamp(1 - d / R, 0, 1); if (d < best) { best = d; bid = t.id; } t.step(wand.on ? wand.mode * POWER * f : 0, dt); track(t); }
    focusId = best < R + .4 ? bid : (focusId && dist(things[focusId]) < R + 2.4 ? focusId : null);
    if (wand.on) uses += dt;
    const frozen = things.pond.H < -5; if (frozen && !bridgeOK) { bridgeOK = true; ev("bridge"); } if (!frozen && things.pond.H > 4) bridgeOK = false;
    if (!fishFree && things.fish.H >= things.fish.m.Lm * .97) { fishFree = true; ev("fishfree"); }
    const k = things.kettle, g = k.state === "boiling" || k.state === "gas"; if (g && !boiled) { boiled = true; ev("boiled"); }
  }, 40);

  /* ---- Pip's story: freeze the stream -> Pip crosses -> melt the fish -> Pip eats ---- */
  const path = { stage: 0, tx: -7, tz: 1.5, walking: false, swim: false, hop: 0, fedT: 0 };
  const steer = (dt, speed = 2.6) => { const dx = path.tx - pip.position.x, dz = path.tz - pip.position.z, d = Math.hypot(dx, dz); if (d < .08) { path.walking = false; return true; } path.walking = true;
    const ang = Math.atan2(dx, dz); let da = ang - pip.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); pip.rotation.y += da * Math.min(1, dt * 8); pip.position.x += dx / d * Math.min(d, speed * dt); pip.position.z += dz / d * Math.min(d, speed * dt); return false; };
  const faceTo = (a, dt) => { let da = a - pip.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); pip.rotation.y += da * Math.min(1, dt * 3); };
  const pipStep = (dt, t) => {
    const onB = Math.abs(pip.position.x - PX) < PW / 2 + .1, solid = things.pond.H < -2;
    if (path.stage === 0) { path.walking = false; faceTo(Math.PI / 2, dt); if (bridgeOK) { path.stage = 1; path.tx = 1.2; path.tz = 1.5; } }
    else if (path.stage === 1) { if (steer(dt, onB && !solid ? 1.1 : 2.6)) { path.stage = 2; ev("pipacross"); } }
    else if (path.stage === 2) { path.walking = false; faceTo(Math.PI, dt); if (fishFree && !fed) { path.stage = 3; path.tx = FB.x - .3; path.tz = FB.z + 1.7; } }
    else if (path.stage === 3) { if (steer(dt)) { path.stage = 4; path.fedT = 0; } }
    else if (path.stage === 4) { faceTo(Math.PI, dt); path.fedT += dt; fish.scale.setScalar(Math.max(.01, .95 * (1 - path.fedT / 1.2))); if (path.fedT > 1.3) { fed = true; path.stage = 5; ev("pipfed"); } }
    else if (path.stage === 5) { path.hop += dt * 5; }
    path.swim = onB && !solid && path.walking;
    const w = path.walking ? Math.sin(t * 9) : 0; pipBody.rotation.z = w * .12;
    pipBody.position.y = path.stage === 5 ? Math.abs(Math.sin(path.hop)) * .8 : (path.swim ? -.35 : (path.walking ? Math.abs(Math.sin(t * 9)) * .09 : Math.sin(t * 2) * .02));
    ["L", "R"].forEach((s, i) => { fl[s].rotation.z = (s === "R" ? 1 : -1) * (.35 + (path.walking ? Math.sin(t * 9 + i) * .35 : 0) + (path.stage === 5 ? 1.1 : 0)); ft[s].position.z = .28 + (path.walking ? Math.sin(t * 9 + i * 3.14) * .16 : 0); });
    pip.position.y = path.swim ? -.1 : 0;
  };

  /* ---- per-frame visuals ---- */
  const proj = new THREE.Vector3(), labelPos = { id: null, x: 0, y: 0 };
  let last = performance.now(), tick = 0;
  const frame = now => {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000, calm = reduced(); skyU.uT.value = calm ? 0 : t;
    const P = things.pond, F = things.fish, K = things.kettle, Ch = things.choc, E = things.egg;
    const solidFrac = P.H < 0 ? 1 : clamp(1 - P.H / P.m.Lm, 0, 1); sheet.scale.y = Math.max(.001, solidFrac); sheet.position.y = .06 + .25 * solidFrac; sheet.visible = solidFrac > .01; water.visible = solidFrac < .999;
    waterM.color.copy(C(0x2f9bd8)).lerp(C(0x9fe0ff), solidFrac * .6);
    { const pa = wGeo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = wBase[i * 3], z = wBase[i * 3 + 2]; pa.array[i * 3 + 1] = calm ? 0 : Math.sin(x * 2.2 + t * 2 + z * .5) * .035 + Math.sin(z * 1.4 - t * 1.6) * .03; } pa.needsUpdate = true; }
    const mf = F.H >= 0 ? clamp(F.H / F.m.Lm, 0, 1) : 0; block.scale.y = Math.max(.02, 1 - .93 * mf); block.position.y = 1.05 * block.scale.y; block.visible = mf < .985; block.material.opacity = .62 - .25 * mf;
    const pr = Math.sqrt(mf) * 2.2; puddle.scale.set(Math.max(.01, pr), 1, Math.max(.01, pr)); puddle.visible = mf > .02;
    if (!fishFree) { fish.position.set(FB.x, .95 * block.scale.y + (1 - block.scale.y) * .2, FB.z); fish.rotation.y = .3; fish.rotation.z = 0; }
    else if (path.stage < 4) { const hh = Math.abs(Math.sin(t * 5)) * .4 * Math.max(0, 1 - ((t % 3) / 3)); fish.position.set(FB.x, .3 + hh, FB.z + .4); fish.rotation.z = Math.sin(t * 14) * .5; }
    const kb = K.state === "boiling" ? .4 + .6 * boilFrac(K.m, K.H) : K.state === "gas" ? 1 : clamp((K.T - 55) / 45, 0, 1) * .3;
    coals.material.emissiveIntensity = clamp(K.T / 100, 0, 1) * .7 + (wand.on && wand.mode > 0 && dist(K) < R ? .8 : 0); warm.intensity = coals.material.emissiveIntensity * 1.4;
    kettle.rotation.z = kb > .5 && !calm ? Math.sin(t * 40) * .01 : 0;
    for (let i = 0; i < NS; i++) { const p = sV[i]; if (p.l <= 0) { if (Math.random() < kb * dt * 55) { p.l = 1; p.v.set(rnd(.4, .9), rnd(1.6, 2.6), rnd(-.3, .3)); p.s = rnd(.5, 1); sPos[i * 3] = spout.x; sPos[i * 3 + 1] = spout.y; sPos[i * 3 + 2] = spout.z; } else { sCol[i * 3] = sCol[i * 3 + 1] = sCol[i * 3 + 2] = 0; continue; } }
      p.l -= dt * .45; sPos[i * 3] += (p.v.x + Math.sin(t * 2 + i) * .3) * dt; sPos[i * 3 + 1] += p.v.y * dt; sPos[i * 3 + 2] += p.v.z * dt; const a = clamp(p.l, 0, 1) * .9 * p.s; sCol[i * 3] = a; sCol[i * 3 + 1] = a; sCol[i * 3 + 2] = a * 1.05; }
    sg.attributes.position.needsUpdate = true; sg.attributes.color.needsUpdate = true;
    const cm = clamp(Ch.H / Ch.m.Lm, 0, 1); bar.scale.set(1 + .35 * cm, Math.max(.12, 1 - .8 * cm), 1 + .35 * cm); bar.position.y = .17 + .25 * bar.scale.y; bar.material.roughness = .5 - .35 * cm; const cp = Math.sqrt(cm) * 1.35; pool.scale.set(Math.max(.01, cp), 1, Math.max(.01, cp * .85)); pool.visible = cm > .03;
    const ck = E.cook; eggW.material.opacity = .5 + .5 * ck; eggW.material.color.copy(C(0xdff0ff)).lerp(C(0xffffff), ck); eggW.material.clearcoat = 1 - ck; yolk.material.color.copy(C(0xffb800)).lerp(C(0xf0a000), ck); yolk.material.roughness = .2 + .6 * ck; yolk.scale.y = .7 + .1 * ck;
    panGlow.material.opacity = E.T > 28 ? clamp((E.T - 25) / 80, 0, .6) : 0;
    reticle.position.set(wand.x, 0, wand.z); const on = wand.on; beam.material.opacity += ((on ? .32 : .07) - beam.material.opacity) * .2; ring.scale.setScalar(1 + (on ? Math.sin(t * 12) * .04 : 0)); crystal.position.y = 7.4 + (calm ? 0 : Math.sin(t * 2) * .2); crystal.rotation.y = t * 1.5;
    for (let i = 0; i < NP; i++) { if (pLife[i] <= 0) { if (on || Math.random() < .12) { pLife[i] = 1; const a = rnd(0, 6.28), r = rnd(.2, 1.2); pPos[i * 3] = wand.x + Math.cos(a) * r; pPos[i * 3 + 1] = wand.mode > 0 ? rnd(.2, 1) : rnd(2.5, 5); pPos[i * 3 + 2] = wand.z + Math.sin(a) * r; } else { pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; continue; } }
      pLife[i] -= dt * 1.1; pPos[i * 3 + 1] += (wand.mode > 0 ? 2.4 : -2.2) * dt; if (wand.mode < 0) { pPos[i * 3] += (wand.x - pPos[i * 3]) * dt * 2; pPos[i * 3 + 2] += (wand.z - pPos[i * 3 + 2]) * dt * 2; }
      const a = clamp(pLife[i], 0, 1); if (wand.mode > 0) { pCol[i * 3] = a; pCol[i * 3 + 1] = a * .45; pCol[i * 3 + 2] = a * .1; } else { pCol[i * 3] = a * .3; pCol[i * 3 + 1] = a * .8; pCol[i * 3 + 2] = a; } }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    if (!calm) { const fp = fg.attributes.position.array; for (let i = 0; i < NF; i++) { fp[i * 3 + 1] -= dt * (1 + (i % 5) * .25); fp[i * 3] += Math.sin(t + i) * dt * .3; if (fp[i * 3 + 1] < 0) { fp[i * 3 + 1] = 14; fp[i * 3] = rnd(-14, 14); } } fg.attributes.position.needsUpdate = true; }
    pipStep(dt, t);
    az += (azT - az) * Math.min(1, dt * 4); const a = az + (calm ? 0 : Math.sin(t * .3) * .03); if (camFree) { cam.position.set(...camFree.pos); cam.lookAt(...camFree.look); } else { cam.position.set(Math.sin(a) * camR * fitK, camH * fitK, Math.cos(a) * camR * fitK); cam.lookAt(0, 2.4, .5); } cam.updateMatrixWorld();
    if (focusId) { const th = things[focusId]; proj.set(th.pos[0], focusId === "pond" ? .6 : 2.9, focusId === "pond" ? wand.z : th.pos[1]).project(cam); labelPos.id = focusId; labelPos.x = (proj.x * .5 + .5) * 100; labelPos.y = (-proj.y * .5 + .5) * 100; } else labelPos.id = null;
    if (++tick % 8 === 0) onTick && onTick({ focusId, label: labelPos, things, wand, uses });
    renderer.render(scene, cam);
  };
  requestAnimationFrame(frame);

  return {
    things, wand, setMode, setCam: d => { if (d && typeof d === 'object') camFree = d; else if (d === null) camFree = null; else azT += d * .5; }, focus: () => focusId, flags: () => ({ fishFree, bridgeOK, fed, boiled }),
    reset() { things.pond.H = 72; things.fish.H = -7; things.kettle.H = 96; things.choc.H = -16.8; things.egg.H = 1 + 65 * 1.5; things.egg.cook = 0; Object.values(things).forEach(t => { t.latch = {}; }); fishFree = bridgeOK = fed = boiled = false; fish.scale.setScalar(.95); path.stage = 0; path.tx = -7; path.tz = 1.5; pip.position.set(-7, 0, 1.5); },
    place(x, z) { wand.x = x; wand.z = z; }, use(on) { wand.on = on; }, dispose() { clearInterval(phys); },
  };
}
