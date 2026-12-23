/* Bone Budget: the 3D world. It only READS state; game logic lives in bone-model.js.
   Cutaway creature (translucent flesh, real skeleton inside) built from the student's budget,
   habitats with hazards, and a herd view. Vendored Three.js r128, ACES tone mapping, soft shadows. */
import { COLORS, REGIONS, stats } from "./bone-model.js?v=1";

function loadThree() {
  if (window.THREE) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement("script");
    s.src = "../../../../../../../../engine/vendor/three.min.js"; s.onload = res; s.onerror = rej; document.head.append(s); });
}

const HAB = {
  cliffs: { sky: "#e9c79b", ground: "#a07850", fog: 0.035 },
  plains: { sky: "#bfe3f5", ground: "#86b957", fog: 0.025 },
  tundra: { sky: "#d6e6f3", ground: "#eef4fb", fog: 0.05 },
  forest: { sky: "#a9cfae", ground: "#3f7a45", fog: 0.05 },
};

export async function initScene(canvas, rt) {
  try { await loadThree(); } catch (e) { return null; }
  const T = window.THREE; let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); } catch (e) { return null; }
  const C = h => new T.Color(h).convertSRGBToLinear();
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.fog = new T.FogExp2(C("#bfe3f5"), 0.03);
  const cam = new T.PerspectiveCamera(42, 16 / 9, 0.1, 120);
  scene.add(new T.HemisphereLight(C("#fff4e0"), C("#7a8aa0"), 0.9));
  const sun = new T.DirectionalLight(C("#fff1d6"), 1.6); sun.position.set(5, 9, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 30 });
  scene.add(sun);

  /* ground with a scrolling texture so running reads as motion */
  const gc = document.createElement("canvas"); gc.width = gc.height = 256; const g2 = gc.getContext("2d");
  g2.fillStyle = "#fff"; g2.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) { const v = 200 + Math.random() * 55 | 0; g2.fillStyle = `rgb(${v},${v},${v})`; g2.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 2 + Math.random() * 3); }
  
  const gt = new T.CanvasTexture(gc); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(10, 3); gt.encoding = T.sRGBEncoding;
  const groundMat = new T.MeshStandardMaterial({ map: gt, color: C("#86b957"), roughness: 1 });
  const ground = new T.Mesh(new T.PlaneGeometry(80, 24), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  /* habitat props, built once, shown per habitat */
  const props = { cliffs: new T.Group(), plains: new T.Group(), tundra: new T.Group(), forest: new T.Group() };
  const mat = (c, r = 0.9) => new T.MeshStandardMaterial({ color: C(c), roughness: r });
  for (let i = 0; i < 14; i++) {
    const z = (i % 2 ? -1 : 1) * (4 + Math.random() * 3), x = -14 + i * 2.2;
    const rock = new T.Mesh(new T.DodecahedronGeometry(0.8 + Math.random() * 1.6), mat("#8d6b4c")); rock.position.set(x, 0.5, z); rock.rotation.set(Math.random() * 3, Math.random() * 3, 0); rock.castShadow = true; props.cliffs.add(rock);
    const tuft = new T.Mesh(new T.ConeGeometry(0.15, 0.7, 5), mat("#5a9a3a")); tuft.position.set(x, 0.35, z * 0.6); props.plains.add(tuft);
    const snow = new T.Mesh(new T.SphereGeometry(0.7 + Math.random() * 0.8, 10, 8), mat("#ffffff", 0.7)); snow.scale.y = 0.55; snow.position.set(x, 0.2, z); props.tundra.add(snow);
    const tr = new T.Group(); const trunk = new T.Mesh(new T.CylinderGeometry(0.18, 0.26, 2.6, 8), mat("#5b3a24")); trunk.position.y = 1.3;
    const crown = new T.Mesh(new T.SphereGeometry(1.2, 10, 8), mat("#2f6b3a")); crown.position.y = 3.2; trunk.castShadow = crown.castShadow = true; tr.add(trunk, crown); tr.position.set(x, 0, z); props.forest.add(tr);
  }
  Object.values(props).forEach(p => { p.visible = false; scene.add(p); }); props.plains.visible = true;

  /* snow (winter event) */
  const sn = new Float32Array(300 * 3); for (let i = 0; i < 300; i++) { sn[i * 3] = (Math.random() - .5) * 16; sn[i * 3 + 1] = Math.random() * 8; sn[i * 3 + 2] = (Math.random() - .5) * 10; }
  const snowGeo = new T.BufferGeometry(); snowGeo.setAttribute("position", new T.BufferAttribute(sn, 3));
  const snow = new T.Points(snowGeo, new T.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9 })); snow.visible = false; snow.frustumCulled = false; scene.add(snow);

  /* burst particles for every hit */
  const NB = 60, bp = new Float32Array(NB * 3), bv = new Float32Array(NB * 3);
  const burstGeo = new T.BufferGeometry(); burstGeo.setAttribute("position", new T.BufferAttribute(bp, 3));
  const burstPts = new T.Points(burstGeo, new T.PointsMaterial({ color: 0xffd36b, size: 0.14, transparent: true, opacity: 1 })); burstPts.visible = false; burstPts.frustumCulled = false; scene.add(burstPts);
  let burstT = -1;
  function burst(x, y, z, color) {
    burstPts.material.color.set(color || 0xffd36b); burstPts.visible = true; burstT = 0;
    for (let i = 0; i < NB; i++) { bp[i * 3] = x; bp[i * 3 + 1] = y; bp[i * 3 + 2] = z; bv[i * 3] = (Math.random() - .5) * 5; bv[i * 3 + 1] = Math.random() * 5; bv[i * 3 + 2] = (Math.random() - .5) * 5; }
  }

  /* ---------------- the creature ---------------- */
  const boneMat = new T.MeshStandardMaterial({ color: C("#f3ead6"), roughness: 0.5, emissive: new T.Color(0, 0, 0) });
  const fleshMat = new T.MeshPhysicalMaterial({ color: C("#f0a875"), transparent: true, opacity: 0.32, roughness: 0.5, depthWrite: false });
  const cr = new T.Group(); scene.add(cr); let parts = null;
  function build(a) {
    while (cr.children.length) { const o = cr.children.pop(); o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); }
    const s = stats(a), legLen = 0.55 + a.legs / 40 * 0.85, by = legLen + 0.45;
    const body = new T.Group(); body.position.y = by; cr.add(body);
    const flesh = new T.Mesh(new T.SphereGeometry(1, 24, 16), fleshMat); flesh.scale.set(1.35 + s.mass / 200, 0.62, 0.55); body.add(flesh);
    const neck = new T.Mesh(new T.CylinderGeometry(0.2, 0.28, 0.7, 10), fleshMat); neck.rotation.z = -1.15; neck.position.set(1.25, 0.22, 0); body.add(neck);
    /* skull: bigger, thicker shell = more budget */
    const sr = 0.14 + a.skull / 40 * 0.16;
    const skull = new T.Mesh(new T.SphereGeometry(sr, 20, 14), boneMat.clone()); skull.position.set(1.72, 0.34, 0); skull.castShadow = true; body.add(skull);
    const shell = new T.Mesh(new T.SphereGeometry(sr + 0.03 + a.skull / 40 * 0.05, 20, 14), new T.MeshStandardMaterial({ color: C("#fff7e6"), transparent: true, opacity: 0.35, roughness: 0.4 })); shell.position.copy(skull.position); body.add(shell);
    const jaw = new T.Mesh(new T.BoxGeometry(0.34, 0.1, 0.18), boneMat); jaw.position.set(1.95, 0.2, 0); body.add(jaw);
    const brain = new T.Mesh(new T.SphereGeometry(0.15, 12, 10), new T.MeshStandardMaterial({ color: C("#ff8fb5"), roughness: 0.7 })); brain.position.copy(skull.position); body.add(brain);
    /* spine + pelvis */
    const vt = 0.05 + a.spine / 40 * 0.15, vw = 0.1 + a.spine / 40 * 0.1; const spineMeshes = [];
    for (let i = 0; i < 9; i++) { const v = new T.Mesh(new T.BoxGeometry(0.2, vt, vw), boneMat.clone()); v.position.set(1.05 - i * 0.26, 0.38, 0); v.castShadow = true; body.add(v); spineMeshes.push(v); }
    const pel = new T.Mesh(new T.BoxGeometry(0.34, 0.16 + a.spine / 40 * 0.2, 0.46), boneMat.clone()); pel.position.set(-1.15, 0.12, 0); pel.castShadow = true; body.add(pel); spineMeshes.push(pel);
    /* ribs */
    const n = 3 + Math.round(a.ribs / 40 * 5), rt2 = 0.02 + a.ribs / 40 * 0.045; const ribMeshes = [];
    for (let i = 0; i < n; i++) {
      const g = new T.Group(); const m = new T.Mesh(new T.TorusGeometry(0.42, rt2, 8, 24, Math.PI * 1.4), boneMat.clone()); m.rotation.z = Math.PI * 0.8; g.add(m); g.rotation.y = Math.PI / 2;
      g.position.set(0.75 - i * (1.1 / Math.max(1, n - 1)), 0.1, 0); body.add(g); ribMeshes.push(m);
    }
    /* legs: length and thickness follow the budget, knee ball follows the joint budget */
    const lt = 0.045 + a.legs / 40 * 0.07, kr = 0.05 + a.joints / 40 * 0.09; const legs = [], legBone = [];
    [[0.85, 0.3], [0.85, -0.3], [-0.95, 0.3], [-0.95, -0.3]].forEach(([x, z], i) => {
      const hip = new T.Group(); hip.position.set(x, -0.15, z); body.add(hip);
      const up = new T.Mesh(new T.CylinderGeometry(lt, lt * 0.9, legLen / 2, 10), boneMat.clone()); up.position.y = -legLen / 4; up.castShadow = true;
      const fu = new T.Mesh(new T.CylinderGeometry(lt * 2.4, lt * 2, legLen / 2, 10), fleshMat); fu.position.y = -legLen / 4;
      const knee = new T.Group(); knee.position.y = -legLen / 2;
      const kb = new T.Mesh(new T.SphereGeometry(kr, 12, 10), new T.MeshStandardMaterial({ color: C("#c58bff"), roughness: 0.4 }));
      const lo = new T.Mesh(new T.CylinderGeometry(lt * 0.9, lt * 0.75, legLen / 2, 10), boneMat.clone()); lo.position.y = -legLen / 4; lo.castShadow = true;
      const fl = new T.Mesh(new T.CylinderGeometry(lt * 2, lt * 1.6, legLen / 2, 10), fleshMat); fl.position.y = -legLen / 4;
      const foot = new T.Mesh(new T.BoxGeometry(0.28, 0.07, 0.16), new T.MeshStandardMaterial({ color: C("#7a5a40"), roughness: 1 })); foot.position.set(0.06, -legLen / 2, 0);
      knee.add(kb, lo, fl, foot); hip.add(up, fu, knee); legs.push({ hip, knee, ph: i % 2 ? Math.PI : 0 }); legBone.push(up, lo);
    });
    parts = { body, skull, spineMeshes, ribMeshes, legs, legBone, legLen, by, brain };
  }
  function flash(list, hex, k) { const col = new T.Color(hex); list.forEach(m => m.material.emissive.copy(col).multiplyScalar(k)); }

  /* hazards */
  const rock = new T.Mesh(new T.DodecahedronGeometry(0.5), mat("#6e6a66")); rock.castShadow = true; rock.visible = false; scene.add(rock);
  const wolf = new T.Group(); {
    const wm = mat("#2d2f36", 0.7); const wb = new T.Mesh(new T.BoxGeometry(1.3, 0.5, 0.5), wm); wb.position.y = 0.8; const wh = new T.Mesh(new T.BoxGeometry(0.5, 0.4, 0.4), wm); wh.position.set(0.85, 1.0, 0);
    const eye = new T.Mesh(new T.SphereGeometry(0.05, 6, 6), new T.MeshBasicMaterial({ color: 0xffcc33 })); eye.position.set(1.08, 1.08, 0.12);
    wolf.add(wb, wh, eye); for (const [x, z] of [[.45, .18], [.45, -.18], [-.45, .18], [-.45, -.18]]) { const l = new T.Mesh(new T.BoxGeometry(.12, .7, .12), wm); l.position.set(x, .35, z); wolf.add(l); }
    wolf.children.forEach(c => c.castShadow = true); wolf.visible = false; scene.add(wolf);
  }
  const ledge = new T.Mesh(new T.BoxGeometry(1.4, 1, 3), mat("#8d6b4c")); ledge.castShadow = ledge.receiveShadow = true; ledge.visible = false; scene.add(ledge);
  const log = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 1.6, 12), mat("#6b4a2f")); log.rotation.z = Math.PI / 2; log.castShadow = true; log.visible = false; scene.add(log);

  /* herd of mini creatures */
  const herd = new T.Group(); herd.visible = false; scene.add(herd); let minis = [];
  function mini(a, hue) {
    const g = new T.Group(); const legLen = 0.3 + a.legs / 40 * 0.55;
    const flesh = new T.Mesh(new T.SphereGeometry(0.55, 14, 10), new T.MeshStandardMaterial({ color: C(hue), roughness: 0.6 })); flesh.scale.set(1.4, 0.7, 0.8); flesh.position.y = legLen + 0.35; flesh.castShadow = true;
    const head = new T.Mesh(new T.SphereGeometry(0.17 + a.skull / 40 * 0.2, 12, 10), new T.MeshStandardMaterial({ color: C("#f3ead6"), roughness: 0.5 })); head.position.set(0.85, legLen + 0.6, 0); head.castShadow = true;
    const ribs = new T.Mesh(new T.TorusGeometry(0.34, 0.015 + a.ribs / 40 * 0.05, 6, 16), new T.MeshStandardMaterial({ color: C("#ffb454") })); ribs.rotation.y = Math.PI / 2; ribs.position.set(0.2, legLen + 0.35, 0);
    g.add(flesh, head, ribs);
    for (const [x, z] of [[.5, .25], [.5, -.25], [-.5, .25], [-.5, -.25]]) { const l = new T.Mesh(new T.CylinderGeometry(0.04 + a.spine / 40 * 0.04, 0.05 + a.legs / 40 * 0.05, legLen, 8), new T.MeshStandardMaterial({ color: C("#4cc3ff") })); l.position.set(x, legLen / 2, z); l.castShadow = true; g.add(l); }
    return g;
  }

  /* camera: 3/4 view that can be dragged round (pointer), plus a punch for big moments */
  let az = 0.45, el = 0.18, dist = 6, punch = 0, shake = 0, mode = "design", target = new T.Vector3(0, 1.1, 0), drag = null;
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, az, el }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { if (!drag) return; az = drag.az - (e.clientX - drag.x) * 0.006; el = Math.max(0.02, Math.min(0.9, drag.el + (e.clientY - drag.y) * 0.004)); });
  canvas.addEventListener("pointerup", () => drag = null);
  canvas.addEventListener("pointercancel", () => drag = null);
  function resize() { const w = canvas.clientWidth || 640, h = canvas.clientHeight || 360; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();

  let habitat = "plains", alloc = null, anim = null, running = 0, scroll = 0, last = performance.now();
  function setHabitat(h) {
    habitat = h; const H = HAB[h]; scene.background = C(H.sky); scene.fog.color.copy(C(H.sky)); scene.fog.density = H.fog;
    groundMat.color.copy(C(H.ground)); Object.entries(props).forEach(([k, g]) => g.visible = k === h);
  }
  setHabitat("plains");

  const api = {
    renderer, setHabitat, burst,
    setCreature(a) { alloc = a; build(a); },
    setMode(m) { mode = m; herd.visible = m === "herd"; cr.visible = m !== "herd"; if (m === "herd") { target.set(0, 0.6, 0); dist = 13; el = 0.45; } else { target.set(0, 1.1, 0); dist = 6; el = 0.18; } },
    setHerd(pop, dead = []) {
      while (herd.children.length) herd.remove(herd.children[0]); minis = [];
      pop.forEach((a, i) => { const m = mini(a, i % 2 ? "#f0a875" : "#e8955f"); m.position.set((i % 4 - 1.5) * 3.2, 0, (Math.floor(i / 4) - 1.5) * 2.6); m.rotation.y = Math.PI * 0.15 * (i % 3 - 1); m.userData.dead = dead[i]; if (dead[i]) { m.rotation.z = 1.3; m.position.y = 0.3; m.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.35); } }); } herd.add(m); minis.push(m); });
    },
    cheer() { minis.forEach((m, i) => { if (!m.userData.dead) m.userData.hop = performance.now() + i * 40; }); },
    play(ev, res, dur) { anim = { ev, res, t0: performance.now(), dur, fired: false }; running = ev.t === "chase" || ev.t === "haul" || ev.t === "ledge" ? 1 : 0; },
    stop() { anim = null; running = 0; rock.visible = wolf.visible = ledge.visible = log.visible = snow.visible = false; if (parts) { parts.body.position.set(0, parts.by, 0); parts.body.rotation.set(0, 0, 0); cr.position.set(0, 0, 0); flash([parts.skull, ...parts.ribMeshes], 0, 0); } },
    dispose() { renderer.dispose(); },
  };

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
    const red = rt.reduced();
    if (parts && mode !== "herd") {
      /* idle breathing, so the creature is never perfectly still */
      parts.body.position.y = parts.by + (anim ? 0 : Math.sin(t * 1.6) * 0.015);
      const sp = running ? 10 : 1.2; parts.legs.forEach((l, i) => { const k = running ? 0.8 : 0.06; l.hip.rotation.z = Math.sin(t * sp + l.ph) * k; l.knee.rotation.z = Math.max(0, Math.sin(t * sp + l.ph + 1.2)) * k * 1.1; });
      parts.skull.material.emissive.multiplyScalar(0.9); parts.ribMeshes.forEach(m => m.material.emissive.multiplyScalar(0.9));
    }
    if (running) { scroll += dt * 0.6; gt.offset.x = scroll; }
    if (anim && parts) {
      const p = Math.min(1, (now - anim.t0) / anim.dur), ev = anim.ev, r = anim.res, head = new T.Vector3(1.72, parts.by + 0.34, 0);
      if (ev.t === "rock") { rock.visible = true; const fall = Math.min(1, p / 0.45); rock.position.set(1.6, 7 - (7 - head.y - 0.3) * fall * fall, 0); rock.rotation.x += dt * 5;
        if (p > 0.45 && !anim.fired) { anim.fired = true; burst(head.x, head.y, 0, 0xcfc7bb); flash([parts.skull], 0xff3030, Math.min(2, r.hp / 20 + 0.3)); punch = 0.35; shake = Math.min(0.3, r.hp / 100 + 0.05); }
        if (p > 0.45) { rock.position.x = 1.6 + (p - 0.45) * 5; rock.position.y = Math.max(0.5, head.y - 0.3 - (p - 0.45) * 3); } }
      else if (ev.t === "bite") { wolf.visible = true; const j = Math.min(1, p / 0.5); wolf.position.set(0.3, 0.9 * Math.sin(j * Math.PI), 4 - 3.3 * j); wolf.rotation.y = -Math.PI / 2 * 0.0 - 1.57; wolf.rotation.y = Math.PI; wolf.rotation.y = -Math.PI / 2 * 0 + Math.PI * 1.0 + 0;
        wolf.rotation.y = Math.PI * 1.5; if (p > 0.5 && !anim.fired) { anim.fired = true; burst(0.3, parts.by, 0.4, 0xff7b7b); flash(parts.ribMeshes, 0xff3030, Math.min(2, r.hp / 20 + 0.3)); punch = 0.3; shake = Math.min(0.3, r.hp / 100 + 0.05); } if (p > 0.6) wolf.position.z += (p - 0.6) * 6; }
      else if (ev.t === "chase") { wolf.visible = true; wolf.rotation.y = 0; const gap = r.caught ? Math.max(0.2, 7 * (1 - p * 1.1)) : 6 + p * 8; wolf.position.set(-gap - 1.5, 0, 0);
        if (r.caught && p > 0.8 && !anim.fired) { anim.fired = true; burst(-0.6, parts.by, 0, 0xff7b7b); flash(parts.ribMeshes, 0xff3030, Math.min(2, r.hp / 20 + 0.3)); punch = 0.3; shake = 0.2; } }
      else if (ev.t === "ledge") { ledge.visible = true; ledge.scale.y = ev.v; ledge.position.set(3.2, ev.v / 2, 0);
        if (r.ok) { const j = Math.max(0, Math.min(1, (p - 0.35) / 0.4)); cr.position.set(j * 3.4, Math.sin(j * Math.PI) * (ev.v + 0.6) + (j > 0.6 ? ev.v * Math.min(1, (j - 0.6) / 0.2) * 0 : 0), 0); if (p > 0.75 && !anim.fired) { anim.fired = true; burst(2.4, ev.v, 0, 0x8fe3a8); } }
        else { const j = Math.max(0, Math.min(1, (p - 0.3) / 0.5)); cr.position.set(Math.min(1.4, j * 2), 0, Math.sin(j * Math.PI) * 3.2); if (p > 0.5 && !anim.fired) { anim.fired = true; burst(1.6, 0.6, 1.5, 0xffb454); } } }
      else if (ev.t === "stumble") { rock.visible = true; rock.position.set(1.2, 0.3, 0.2); const w = Math.sin(p * 20) * (0.18 * Math.max(0.2, r.hp / 12)) * (1 - p); parts.body.rotation.z = w; parts.body.rotation.x = w * 0.6; if (p > 0.3 && !anim.fired) { anim.fired = true; burst(1.3, 0.3, 0, 0xcfc7bb); shake = 0.12; } }
      else if (ev.t === "haul") { log.visible = true; const sag = Math.max(0, (r.burden2 - 1)) * 0.35 + 0.03; log.position.set(0, parts.by + 0.8 - sag, 0); parts.body.position.y = parts.by - sag * Math.min(1, p * 4); parts.legs.forEach(l => l.knee.rotation.z += sag * 1.2);
        if (r.hp > 0) { parts.spineMeshes.forEach(m => m.material.emissive.set(0.6 * Math.sin(t * 8) * 0.5 + 0.3, 0.05, 0.05)); } else parts.spineMeshes.forEach(m => m.material.emissive.set(0, 0.25, 0.1)); }
      else if (ev.t === "winter") { snow.visible = true; const a = snowGeo.attributes.position; for (let i = 0; i < 300; i++) { a.array[i * 3 + 1] -= dt * 1.6; if (a.array[i * 3 + 1] < 0) a.array[i * 3 + 1] = 8; } a.needsUpdate = true; parts.body.position.x = Math.sin(t * 40) * 0.01 * (r.en / 20); }
      if (p >= 1) { anim = null; running = 0; }
    } else if (!anim) { rock.visible = wolf.visible = ledge.visible = log.visible = false; if (parts) { cr.position.set(0, 0, 0); parts.body.rotation.set(0, 0, 0); parts.spineMeshes.forEach(m => m.material.emissive.multiplyScalar(0.9)); } }
    if (burstT >= 0) { burstT += dt; for (let i = 0; i < NB; i++) { bv[i * 3 + 1] -= 9 * dt; bp[i * 3] += bv[i * 3] * dt; bp[i * 3 + 1] = Math.max(0.02, bp[i * 3 + 1] + bv[i * 3 + 1] * dt); bp[i * 3 + 2] += bv[i * 3 + 2] * dt; } burstGeo.attributes.position.needsUpdate = true; burstPts.material.opacity = Math.max(0, 1 - burstT / 1.1); if (burstT > 1.1) { burstT = -1; burstPts.visible = false; } }
    if (mode === "herd") minis.forEach((m, i) => { const h = m.userData.hop; if (h && now < h + 700 && now > h) m.position.y = Math.abs(Math.sin((now - h) / 700 * Math.PI * 2)) * 0.5; else if (!m.userData.dead) m.position.y = 0; });
    punch *= 0.9; shake *= red ? 0 : 0.9;
    const d = dist - (red ? 0 : punch), cx = target.x + Math.sin(az) * Math.cos(el) * d, cy = target.y + Math.sin(el) * d + 0.4, cz = target.z + Math.cos(az) * Math.cos(el) * d;
    cam.position.set(cx + (Math.random() - .5) * shake, cy + (Math.random() - .5) * shake, cz); cam.lookAt(target);
    if (!drag && !red && mode === "design" && !anim) az += dt * 0.05;
    renderer.render(scene, cam); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return api;
}
