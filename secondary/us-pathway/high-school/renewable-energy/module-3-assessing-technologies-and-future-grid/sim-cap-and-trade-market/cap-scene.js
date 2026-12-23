/* Cap & Trade Market: the 3D world. It only READS state (via setMarket); all rules live in cap-model.js.
   Four factories in a valley. Next to each, a glass tower shows its emissions, a glowing ring marks its permit
   allowance (the "cap"), pale-blue = spare permits (seller), pink = needs permits (buyer). Gold permit orbs fly
   from sellers to buyers. Wind turbines grow on the hills as clean technology gets cheaper. Vendored Three.js r128. */
import { FIRMS } from "./cap-model.js?v=1";

function loadThree() {
  if (window.THREE) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement("script");
    s.src = "../../../../../../engine/vendor/three.min.js"; s.onload = res; s.onerror = rej; document.head.append(s); });
}
const TX = 2.15;
const SC = 0.115;                 // world height per Mt
const XS = [-7.2, -2.4, 2.4, 7.2];

export async function initScene(canvas, rt) {
  try { await loadThree(); } catch (e) { return null; }
  const T = window.THREE; let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); } catch (e) { return null; }
  const C = h => new T.Color(h).convertSRGBToLinear();
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.background = C("#cfe3f2"); scene.fog = new T.FogExp2(C("#cfe3f2"), 0.022);
  const cam = new T.PerspectiveCamera(40, 16 / 9, 0.1, 160);
  scene.add(new T.HemisphereLight(C("#fff4e0"), C("#6d7f96"), 0.95));
  const sun = new T.DirectionalLight(C("#fff0d0"), 1.7); sun.position.set(-8, 14, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 10, bottom: -8, near: 1, far: 44 }); scene.add(sun);
  const mat = (c, r = 0.85, m = 0) => new T.MeshStandardMaterial({ color: C(c), roughness: r, metalness: m });

  /* ---------- ground with noise texture, hills, sky disc ---------- */
  const tex = (draw, w = 256) => { const c = document.createElement("canvas"); c.width = c.height = w; draw(c.getContext("2d"), w); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t; };
  const gt = tex((g, w) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, w); for (let i = 0; i < 1800; i++) { const v = 190 + Math.random() * 65 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * w, Math.random() * w, 2 + Math.random() * 5, 2 + Math.random() * 4); } });
  gt.repeat.set(9, 5);
  const ground = new T.Mesh(new T.PlaneGeometry(90, 40), new T.MeshStandardMaterial({ map: gt, color: C("#8ab76a"), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const road = new T.Mesh(new T.PlaneGeometry(40, 2.2), mat("#585f6b", 0.95)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, 5.2); road.receiveShadow = true; scene.add(road);
  const hills = new T.Group(); scene.add(hills);
  [[-22, -16, 9, 5], [-9, -20, 11, 6.5], [8, -19, 10, 5.5], [21, -15, 9, 4.5], [0, -26, 16, 8]].forEach(([x, z, r, h]) => {
    const m = new T.Mesh(new T.SphereGeometry(r, 24, 16), mat("#7dae62", 1)); m.scale.y = h / r; m.position.set(x, -0.4, z); m.receiveShadow = true; hills.add(m); });

  /* ---------- wind turbines on the hills: appear as clean tech gets cheaper ---------- */
  const turbines = [];
  [[-14, -12.5, 3.6], [-6.5, -14, 5.2], [4, -14.2, 5.4], [11.5, -12.6, 4.2], [17, -10.5, 3.2], [-19, -9.5, 2.6]].forEach(([x, z, y]) => {
    const g = new T.Group(); g.position.set(x, y - 0.6, z); const tw = new T.Mesh(new T.CylinderGeometry(0.07, 0.13, 3.2, 8), mat("#f4f6f8", 0.5)); tw.position.y = 1.6; tw.castShadow = true; g.add(tw);
    const hub = new T.Group(); hub.position.set(0, 3.2, 0.12); g.add(hub);
    for (let i = 0; i < 3; i++) { const b = new T.Mesh(new T.BoxGeometry(0.1, 1.5, 0.03), mat("#ffffff", 0.4)); b.position.y = 0.75; const pv = new T.Group(); pv.rotation.z = i * Math.PI * 2 / 3; pv.add(b); hub.add(pv); }
    g.scale.setScalar(0.001); g.visible = false; scene.add(g); turbines.push({ g, hub, s: 0, want: 0 }); });

  /* ---------- text sprites ---------- */
  function label(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); sp.userData = { c, t, w, h }; return sp; }
  function paint(sp, lines, accent) { const { c, t, w, h } = sp.userData, g = c.getContext("2d"); g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(10,18,36,.82)"; g.beginPath(); g.roundRect ? g.roundRect(2, 2, w - 4, h - 4, 16) : g.rect(2, 2, w - 4, h - 4); g.fill(); g.strokeStyle = accent; g.lineWidth = 4; g.stroke();
    g.textAlign = "center"; lines.forEach((l, i) => { g.font = (i ? "600 " : "800 ") + (i ? 27 : 31) + "px system-ui,Segoe UI,sans-serif"; g.fillStyle = i ? "#cfe0ff" : "#fff"; g.fillText(l, w / 2, 40 + i * 36); }); t.needsUpdate = true; }

  /* ---------- the four factories ---------- */
  const glow = (() => { const t = tex((g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }, 64); return t; })();
  const fac = FIRMS.map((f, i) => {
    const g = new T.Group(); g.position.set(XS[i], 0, 0); scene.add(g);
    const body = new T.Mesh(new T.BoxGeometry(3.2, 1.7 + f.E0 / 40, 2.2), mat("#d9dee6", 0.7)); body.position.set(0, (1.7 + f.E0 / 40) / 2, -0.4); body.castShadow = body.receiveShadow = true; g.add(body);
    const roof = new T.Mesh(new T.BoxGeometry(3.3, 0.18, 2.3), mat(f.color, 0.6)); roof.position.set(0, 1.7 + f.E0 / 40 + 0.08, -0.4); roof.castShadow = true; g.add(roof);
    for (let k = 0; k < 3; k++) { const w = new T.Mesh(new T.BoxGeometry(0.55, 0.38, 0.05), mat("#2c3e57", 0.3, 0.2)); w.position.set(-1 + k, 1.0, 0.72); g.add(w); }
    const ch = new T.Mesh(new T.CylinderGeometry(0.28, 0.38, 2.4, 14), mat("#a9524a", 0.8)); ch.position.set(-1.0, 1.7 + f.E0 / 40 + 1.1, -1.0); ch.castShadow = true; g.add(ch);
    const chTop = ch.position.y + 1.2;
    /* glass tower: height = emissions */
    const tm = new T.MeshPhysicalMaterial({ color: C("#9ab0ff"), transparent: true, opacity: 0.72, roughness: 0.1, metalness: 0, clearcoat: 1, emissive: C("#5a6cff"), emissiveIntensity: 0.35, depthWrite: false });
    const tower = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 1, 28, 1, true), tm); tower.position.set(TX, 0, 1.55); g.add(tower);
    const tcap = new T.Mesh(new T.CircleGeometry(0.62, 28), tm); tcap.rotation.x = -Math.PI / 2; g.add(tcap);
    const base = new T.Mesh(new T.CylinderGeometry(0.72, 0.8, 0.14, 28), mat("#3b4660", 0.5, 0.3)); base.position.set(TX, 0.07, 1.55); g.add(base);
    /* allowance ring: the permits this firm holds */
    const ring = new T.Mesh(new T.TorusGeometry(0.78, 0.045, 10, 48), new T.MeshBasicMaterial({ color: C("#ffe27a") })); ring.rotation.x = Math.PI / 2; g.add(ring);
    const ringHalo = new T.Mesh(new T.CylinderGeometry(0.78, 0.78, 0.05, 40, 1, true), new T.MeshBasicMaterial({ color: C("#ffe27a"), transparent: true, opacity: 0.25, side: T.DoubleSide, depthWrite: false })); g.add(ringHalo);
    /* a cloud of puffs above the tower */
    const cloud = new T.Group(); g.add(cloud); const puffs = [];
    for (let k = 0; k < 7; k++) { const p = new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({ color: C("#ffffff"), roughness: 1, transparent: true, opacity: 0.92 })); p.userData = { a: k * 0.9, r: 0.2 + (k % 3) * 0.14, y: (k % 2) * 0.12 }; cloud.add(p); puffs.push(p); }
    /* smoke from the chimney */
    const N = 46, pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => Math.random()), sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(pos, 3));
    const smoke = new T.Points(sg, new T.PointsMaterial({ map: glow, color: C("#7b8494"), size: 1.1, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true })); smoke.frustumCulled = false; g.add(smoke);
    const nameSp = label(360, 120); nameSp.scale.set(3.4, 1.13, 1); nameSp.position.set(0, -0.0, 2.6); g.add(nameSp); nameSp.position.y = 0.55;
    const tag = label(300, 84); tag.scale.set(2.5, 0.7, 1); g.add(tag);
    return { f, g, tower, tcap, tm, ring, ringHalo, cloud, puffs, smoke, pos, seed, chTop, chX: -1.0, chZ: -1.0, nameSp, tag, em: 0, allow: 0, tEm: 0, tAl: 0, buyer: 0 };
  });

  /* ---------- permit orbs ---------- */
  const orbs = []; const orbGeo = new T.SphereGeometry(0.17, 12, 10), orbMat = new T.MeshStandardMaterial({ color: C("#ffd54a"), emissive: C("#ffae00"), emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.5 });
  const trail = new T.Group(); scene.add(trail);
  let flows = [], spawnT = 0;
  function spawn(a, b) { const o = new T.Mesh(orbGeo, orbMat); o.userData = { a, b, t: 0, sp: 0.5 + Math.random() * 0.25 }; trail.add(o); orbs.push(o); }

  /* ---------- state in, pictures out ---------- */
  let names = FIRMS.map(f => f.id), ready = false, trading = false;
  const api = {
    setNames(ns) { names = ns; fac.forEach((o, i) => paint(o.nameSp, [ns[i]], o.f.color)); },
    setMarket(rows, on) {
      trading = !!on; flows = [];
      rows.forEach((r, i) => { const o = fac[i]; o.tEm = r.em; o.tAl = r.allow; o.buyer = r.net > 0.05 ? 1 : r.net < -0.05 ? -1 : 0;
        if (!ready) { o.em = r.em; o.allow = r.allow; } });
      ready = true;
      if (on) { const sel = rows.map((r, i) => ({ i, n: -r.net })).filter(x => x.n > 0.05), buy = rows.map((r, i) => ({ i, n: r.net })).filter(x => x.n > 0.05);
        sel.forEach(s => buy.forEach(b => flows.push({ a: s.i, b: b.i, w: Math.min(s.n, b.n) + 0.3 }))); }
    },
    resetCam() { azim = 0; polar = 0.4; dist = 21; },
    setTurbines(n) { turbines.forEach((t, i) => { t.want = i < n ? 1 : 0; if (t.want) t.g.visible = true; }); },
    celebrate() { punch = 1; },
    stop() { alive = false; }, setSize
  };

  /* ---------- camera ---------- */
  let azim = 0, polar = 0.32, dist = 21, punch = 0, alive = true, drag = null, idle = 0, userT = 0;
  const lookY = 2.2;
  function placeCam() { const a = azim + (rt.reduced() ? 0 : Math.sin(idle * 0.18) * 0.07), d = dist - punch * 1.6; cam.position.set(Math.sin(a) * Math.cos(polar) * d, lookY + Math.sin(polar) * d, Math.cos(a) * Math.cos(polar) * d); cam.lookAt(0, lookY, 0); }
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY }; userT = idle; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
  canvas.addEventListener("pointermove", e => { if (!drag) return; azim = Math.max(-1.1, Math.min(1.1, azim - (e.clientX - drag.x) * 0.006)); polar = Math.max(0.08, Math.min(0.9, polar + (e.clientY - drag.y) * 0.004)); drag = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("pointerup", () => { drag = null; }); canvas.addEventListener("pointercancel", () => { drag = null; });
  canvas.addEventListener("wheel", e => { e.preventDefault(); dist = Math.max(12, Math.min(30, dist + e.deltaY * 0.01)); }, { passive: false });
  canvas.tabIndex = 0;
  canvas.addEventListener("keydown", e => { const k = e.key; if (k === "ArrowLeft") azim = Math.max(-1.1, azim - 0.08); else if (k === "ArrowRight") azim = Math.min(1.1, azim + 0.08); else if (k === "ArrowUp") polar = Math.min(0.9, polar + 0.05); else if (k === "ArrowDown") polar = Math.max(0.08, polar - 0.05); else if (k === "+" || k === "=") dist = Math.max(12, dist - 1); else if (k === "-") dist = Math.min(30, dist + 1); else return; e.preventDefault(); });

  function setSize() { const w = canvas.clientWidth || 640, h = canvas.clientHeight || 360; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; dist = Math.max(dist, w / h < 1.2 ? 27 : 0); cam.fov = w / h < 1.2 ? 52 : 40; cam.updateProjectionMatrix(); }
  new ResizeObserver(setSize).observe(canvas); setSize(); api.setNames(names); api.resetCam(); if (canvas.clientWidth / canvas.clientHeight < 1.2) dist = 27;

  /* ---------- frame ---------- */
  const tmp = new T.Vector3(); let last = performance.now();
  function frame(now) {
    if (!alive) return; requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; idle += dt; const calm = rt.reduced();
    if (!drag && idle - userT > 6 && !calm) azim += (0 - azim) * 0.01;      // drift back to the centre if untouched
    punch *= 0.9;
    fac.forEach((o, i) => {
      const e = 1 - Math.pow(0.001, dt);                                      // smooth towards target (about 1 s)
      o.em += (o.tEm - o.em) * e; o.allow += (o.tAl - o.allow) * e;
      const h = Math.max(0.05, o.em * SC), ah = Math.max(0.05, o.allow * SC);
      o.tower.scale.y = h; o.tower.position.y = h / 2 + 0.14; o.tcap.position.set(TX, h + 0.14, 1.55);
      o.ring.position.set(TX, ah + 0.14, 1.55); o.ringHalo.position.set(TX, ah / 2 + 0.14, 1.55); o.ringHalo.scale.y = ah * 20; 
      const buy = o.buyer, col = buy > 0 ? "#ff5da2" : buy < 0 ? "#7b8cff" : "#9ab0ff";
      o.tm.color.copy(C(col)); o.tm.emissive.copy(C(buy > 0 ? "#ff2d86" : "#4a5cff")); o.tm.emissiveIntensity = 0.2 + (trading ? 0.25 * (0.5 + 0.5 * Math.sin(idle * 3)) : 0);
      const cs = 0.5 + Math.sqrt(o.em) * 0.17;
      o.cloud.position.set(TX, h + 0.14 + 0.5 + cs * 0.3, 1.55);
      o.puffs.forEach((p, k) => { const u = p.userData; p.position.set(Math.cos(u.a + idle * 0.2) * u.r * cs * 2.2, u.y + Math.sin(idle * 0.7 + k) * 0.05, Math.sin(u.a + idle * 0.2) * u.r * cs * 2.2); p.scale.setScalar(cs * (0.46 + (k % 3) * 0.1));
        p.material.color.copy(C(buy > 0 ? "#ffc4de" : buy < 0 ? "#d6dcff" : "#f4f7fb")); });
      /* smoke */
      const rate = 0.35 + o.em / 40 * 0.9;
      for (let s = 0; s < o.seed.length; s++) { const life = ((idle * rate * 0.35 + o.seed[s]) % 1); o.pos[s * 3] = o.chX + Math.sin(life * 6 + s) * 0.18 * life + life * 0.9; o.pos[s * 3 + 1] = o.chTop + life * (1.8 + o.em * 0.05); o.pos[s * 3 + 2] = o.chZ + Math.cos(life * 5 + s) * 0.15 * life; }
      o.smoke.geometry.attributes.position.needsUpdate = true; o.smoke.material.opacity = 0.18 + Math.min(0.55, o.em / 40 * 0.45); o.smoke.material.size = 0.8 + o.em / 40 * 1.3;
      o.tag.position.set(TX, h + 0.14 + 0.5 + cs * 1.3 + 0.9, 1.55);
      o.tag.userData.k = o.tag.userData.k || ""; const txt = `${o.em.toFixed(1)} / ${o.allow.toFixed(1)} Mt`;
      if (o.tag.userData.k !== txt + col) { o.tag.userData.k = txt + col; paint(o.tag, [txt, buy > 0 ? "needs permits" : buy < 0 ? "spare permits" : "balanced"], col); }
    });
    /* orbs */
    if (trading && flows.length && !calm) { spawnT -= dt; if (spawnT <= 0) { const f = flows[Math.random() * flows.length | 0]; spawn(f.a, f.b); spawnT = 0.28 / (0.5 + Math.min(2, flows.reduce((s, x) => s + x.w, 0) / 8)); } }
    for (let k = orbs.length - 1; k >= 0; k--) { const o = orbs[k], u = o.userData; u.t += dt * u.sp;
      if (u.t >= 1) { trail.remove(o); orbs.splice(k, 1); const b = fac[u.b]; b.cloud.scale.setScalar(1.08); continue; }
      const A = fac[u.a], B = fac[u.b], ax = XS[u.a] + TX, bx = XS[u.b] + TX, ay = A.em * SC + 1.6, by = B.em * SC + 1.6, e = u.t * u.t * (3 - 2 * u.t);
      o.position.set(ax + (bx - ax) * e, ay + (by - ay) * e + Math.sin(e * Math.PI) * 2.6, 1.55 + Math.sin(e * Math.PI) * 0.8); o.scale.setScalar(0.8 + Math.sin(e * Math.PI) * 0.5); }
    fac.forEach(o => { const s = o.cloud.scale.x; if (s > 1.001) o.cloud.scale.setScalar(s - (s - 1) * 0.15); });
    turbines.forEach(t => { t.s += (t.want - t.s) * (1 - Math.pow(0.005, dt)); t.g.scale.setScalar(Math.max(0.001, t.s)); if (t.s < 0.01 && !t.want) t.g.visible = false; t.hub.rotation.z -= dt * (calm ? 0.3 : 1.7); });
    placeCam(); renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
  return api;
}
