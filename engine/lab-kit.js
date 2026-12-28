/* Discovery Lab - shared lab kit: 3D stage, HUD, effects and sound for the
   hand-built Lower Secondary labs. Game state never depends on the render
   loop: scenes only read state, controls work without WebGL. */
/* global THREE */
import { getLang } from "./i18n.js?v=10";

export const L = (en, es) => (getLang() === "es" ? es : en);
export const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on";
export let T = window.THREE;
export const C = hex => new T.Color(hex).convertSRGBToLinear();
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function loadThree() {
  if (window.THREE) { T = window.THREE; return Promise.resolve(); }
  return new Promise(res => { const s = document.createElement("script"); s.src = new URL("vendor/three.min.js", import.meta.url).href;
    s.onload = () => { T = window.THREE; res(); }; s.onerror = () => res(); document.head.append(s); });
}

/* --------------------------------------------------------------------- sfx */
let ac = null;
export const audio = {
  get muted() { try { return localStorage.getItem("lk-mute") === "1"; } catch (e) { return true; } },
  set muted(v) { try { localStorage.setItem("lk-mute", v ? "1" : "0"); } catch (e) {} },
};
const SEQ = {
  ok: [[660, .07], [880, .11]], bad: [[196, .16, "triangle"]], tick: [[540, .035]], pop: [[340, .05], [520, .06]],
  win: [[523, .09], [659, .09], [784, .09], [1047, .2]], zap: [[110, .08, "sawtooth"], [70, .2, "sawtooth"]], coin: [[988, .05], [1319, .12]],
};
export function sfx(kind) {
  if (audio.muted) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    let t = ac.currentTime;
    (SEQ[kind] || SEQ.tick).forEach(([f, d, type]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.9;
    });
  } catch (e) {}
}
export function muteButton(cls = "lk-mute") {
  const b = document.createElement("button"); b.type = "button"; b.className = cls;
  const paint = () => { b.textContent = audio.muted ? L("🔇 Sound off", "🔇 Sonido apagado") : L("🔊 Sound on", "🔊 Sonido activado"); b.setAttribute("aria-pressed", String(!audio.muted)); };
  b.addEventListener("click", () => { audio.muted = !audio.muted; paint(); if (!audio.muted) sfx("ok"); document.querySelectorAll("." + cls).forEach(x => x !== b && x.dispatchEvent(new Event("lk-repaint"))); });
  b.addEventListener("lk-repaint", paint); paint(); return b;
}

/* ------------------------------------------------------------------ DOM fx */
export function burstAt(el, color = "#7dffb4", n = 14) {
  if (reduced() || !el) return;
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i"); s.className = "lk-spark"; const a = Math.random() * 6.283, d = 30 + Math.random() * 60;
    s.style.cssText = `left:${cx}px;top:${cy}px;background:${color};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
    document.body.append(s); setTimeout(() => s.remove(), 750);
  }
}
export function floatText(el, text, color = "#7dffb4") {
  if (!el) return; const r = el.getBoundingClientRect();
  const s = document.createElement("span"); s.className = "lk-float"; s.textContent = text;
  s.style.cssText = `left:${r.left + r.width / 2 + scrollX}px;top:${r.top + scrollY - 4}px;color:${color}`;
  document.body.append(s); setTimeout(() => s.remove(), 1200);
}
export function shake(el) { if (!el) return; el.classList.remove("lk-shake"); void el.offsetWidth; el.classList.add("lk-shake"); }

/* ---------------------------------------------------------------- textures */
export function canvasTex(w, h, draw, rep) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
export function noiseTex(base, spread, n = 2600, rep, size = 256, seed = 7) {
  const r = rng(seed);
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = (r() - .5) * spread; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
      const s = 1 + r() * 5; g.beginPath(); g.arc(r() * w, r() * h, s, 0, 6.283); g.fill();
    }
  }, rep);
}
let _wool, _grass, _steel, _glow;
export const woolBump = () => _wool || (_wool = (() => { const r = rng(11); const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, s = 4 + r() * 9; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(0,0,0,.0)"); g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s); g.strokeStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.arc(x, y, s * .8, r() * 6, r() * 6 + 2.5); g.stroke(); } }, [3, 3]); t.encoding = T.LinearEncoding; return t; })());
export const grassTex = (rep = [18, 18]) => { if (!_grass) { const r = rng(5); _grass = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4c7f34"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.strokeStyle = `hsla(${84 + r() * 36},${35 + r() * 28}%,${18 + r() * 30}%,.75)`; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 5, y - 3 - r() * 7); g.stroke(); } }, rep); } return _grass; };
export const steelTex = () => _steel || (_steel = (() => { const r = rng(3); return canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#c9d2d8"; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(${r() > .5 ? 255 : 60},${r() > .5 ? 255 : 70},${r() > .5 ? 255 : 80},${.05 + r() * .09})`; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - .5) * 2); g.stroke(); } }, [2, 2]); })());
export const glowTex = () => _glow || (_glow = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.25, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, w); }));
export function glowSprite(color, size) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: C(color), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  s.scale.set(size, size, 1); return s;
}
export const glassMat = (tint = 0xffffff, op = .2) => new T.MeshPhysicalMaterial({ color: C(tint), transparent: true, opacity: op, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6, depthWrite: false, side: T.DoubleSide });
export const std = (color, rough = .7, metal = 0, extra = {}) => new T.MeshStandardMaterial(Object.assign({ color: C(color), roughness: rough, metalness: metal }, extra));
export function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = shadow; return m; }

/* ------------------------------------------------------------------- stage */
export function makeStage(host, o = {}) {
  host.classList.add("lk-stage");
  if (!T) { host.classList.add("lk-nogl"); return null; }
  const canvas = document.createElement("canvas"); canvas.setAttribute("aria-hidden", "true"); host.prepend(canvas);
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: /[?&]shot/.test(location.search) }); }
  catch (e) { canvas.remove(); host.classList.add("lk-nogl"); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = o.exposure || 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(o.fov || 40, 1.6, .05, 600);

  /* procedural studio environment for PBR reflections (no HDR file needed) */
  try {
    const pm = new T.PMREMGenerator(renderer), es = new T.Scene();
    const top = o.envTop || "#dfeeff", bot = o.envBot || "#3b4652";
    es.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, map: canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(.55, "#aab9c6"); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })));
    [[0, 30, 0, 26, 1, 26], [-30, 12, 10, 1, 18, 26], [30, 14, -12, 1, 14, 18]].forEach(p => { const b = new T.Mesh(new T.BoxGeometry(p[3], p[4], p[5]), new T.MeshBasicMaterial({ color: 0xffffff })); b.position.set(p[0], p[1], p[2]); es.add(b); });
    scene.environment = pm.fromScene(es, .03).texture; pm.dispose();
  } catch (e) {}

  /* lights */
  const hemi = new T.HemisphereLight(C(o.skyLight || 0xdfeeff), C(o.groundLight || 0x48503c), o.hemi == null ? .55 : o.hemi); scene.add(hemi);
  const sun = new T.DirectionalLight(C(o.sunColor || 0xfff1d6), o.sun == null ? 2.2 : o.sun);
  sun.position.set(...(o.sunPos || [6, 10, 5])); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sr = o.shadowRange || 9; Object.assign(sun.shadow.camera, { left: -sr, right: sr, top: sr, bottom: -sr, near: .5, far: 60 }); sun.shadow.bias = -0.0004; sun.shadow.radius = 4;
  scene.add(sun); scene.add(sun.target);

  /* camera rig: spherical orbit with damped goal (so flyTo() and drag share one path) */
  const v0 = Object.assign({ theta: .6, phi: 1.1, dist: 8, target: [0, 1, 0] }, o.cam || {});
  const cur = { theta: v0.theta, phi: v0.phi, dist: v0.dist, tx: v0.target[0], ty: v0.target[1], tz: v0.target[2] }, goal = Object.assign({}, cur);
  const lim = Object.assign({ minPhi: .25, maxPhi: 1.5, minDist: 2, maxDist: 30 }, o.limits || {});
  let fit = 1, dragging = false, travel = 0, lastX = 0, lastY = 0, idleT = 0, orbitOn = o.orbit !== false;
  const st = {
    scene, camera, renderer, sun, hemi, canvas, host, t: 0, pickables: [], alive: true,
    flyTo(p, snap) { Object.assign(goal, { theta: p.theta ?? goal.theta, phi: p.phi ?? goal.phi, dist: p.dist ?? goal.dist }); if (p.target) { goal.tx = p.target[0]; goal.ty = p.target[1]; goal.tz = p.target[2]; } if (snap || reduced()) Object.assign(cur, goal); },
    setOrbit(on) { orbitOn = on; },
    punch(k = .88) { if (!reduced()) cur.dist *= k; },
    onFrame: [], tweens: [], bursts: [],
    tween(obj, to, dur = .6, opt = {}) {
      st.tweens = st.tweens.filter(tw => tw.obj !== obj);
      if (reduced() || dur <= 0) { Object.assign(obj, to); opt.done && opt.done(); return; }
      const from = {}; Object.keys(to).forEach(k => from[k] = obj[k]);
      st.tweens.push({ obj, from, to, dur, t: -(opt.delay || 0), ease: opt.ease || ease, done: opt.done });
    },
    burst(pos, color = 0x7dffb4, n = 26, speed = 2.2, size = .09) {
      if (reduced()) return;
      const geo = new T.BufferGeometry(), p = new Float32Array(n * 3), vel = [];
      for (let i = 0; i < n; i++) { p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z; const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = speed * (.4 + Math.random()); vel.push(Math.sin(b) * Math.cos(a) * s, Math.abs(Math.cos(b)) * s + .6, Math.sin(b) * Math.sin(a) * s); }
      geo.setAttribute("position", new T.BufferAttribute(p, 3));
      const pts = new T.Points(geo, new T.PointsMaterial({ color: C(color), size, map: glowTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      pts.frustumCulled = false; scene.add(pts); st.bursts.push({ pts, vel, life: 0 });
    },
    pickable(obj, fn) { obj.userData.onPick = fn; st.pickables.push(obj); return obj; },
    dispose() {
      if (!st.alive) return; st.alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      scene.traverse(x => { if (x.geometry) x.geometry.dispose(); });
      try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {}
      canvas.remove();
    },
  };

  /* pointer: orbit on drag, pick on click (cumulative-travel threshold) */
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", e => { dragging = true; travel = 0; lastX = e.clientX; lastY = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
  canvas.addEventListener("pointermove", e => {
    if (!dragging) { if (st.pickables.length) canvas.style.cursor = hit(e) ? "pointer" : (orbitOn ? "grab" : "default"); return; }
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; travel += Math.abs(dx) + Math.abs(dy);
    if (orbitOn && travel > 6) { goal.theta -= dx * .006; goal.phi = clamp(goal.phi - dy * .005, lim.minPhi, lim.maxPhi); idleT = 0; }
  });
  const end = () => { dragging = false; };
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("wheel", e => { if (!orbitOn) return; e.preventDefault(); goal.dist = clamp(goal.dist * (e.deltaY > 0 ? 1.1 : .9), lim.minDist, lim.maxDist); }, { passive: false });
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  function hit(e) {
    const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(st.pickables.filter(p => p.visible), true)[0]; if (!h) return null;
    let n = h.object; while (n && !n.userData.onPick) n = n.parent; return n ? { node: n, point: h.point } : null;
  }
  canvas.addEventListener("click", e => { if (travel > 8) return; const h = hit(e); if (h) h.node.userData.onPick(h.node, h.point); });

  let visible = true;
  const io = new IntersectionObserver(en => { visible = en[0].isIntersecting; }); io.observe(host);
  const resize = () => { const w = host.clientWidth || 600, h = host.clientHeight || 360; renderer.setSize(w, h, false); camera.aspect = w / h; fit = Math.max(1, (o.fitAspect || 1.35) / camera.aspect); camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); host.classList.add("lk-lost"); });

  let raf = 0, last = performance.now();
  function frame(now) {
    if (!st.alive) return; raf = requestAnimationFrame(frame);
    if (!host.isConnected) { st.dispose(); return; }
    const dt = clamp((now - last) / 1000, 0, .05); last = now; if (!visible || document.hidden) return;
    st.t += dt; idleT += dt;
    const k = 1 - Math.exp(-dt * 5); ["theta", "phi", "dist", "tx", "ty", "tz"].forEach(a => cur[a] = lerp(cur[a], goal[a], k));
    const sway = (!reduced() && o.sway !== false && idleT > 2) ? Math.sin(st.t * .25) * (o.swayAmp || .12) : 0;
    const d = cur.dist * fit, th = cur.theta + sway, sp = Math.sin(cur.phi);
    camera.position.set(cur.tx + d * sp * Math.sin(th), cur.ty + d * Math.cos(cur.phi), cur.tz + d * sp * Math.cos(th)); camera.lookAt(cur.tx, cur.ty, cur.tz);
    for (let i = st.tweens.length - 1; i >= 0; i--) {
      const tw = st.tweens[i]; tw.t += dt; if (tw.t < 0) continue; const q = tw.ease(clamp(tw.t / tw.dur, 0, 1));
      for (const key in tw.to) tw.obj[key] = lerp(tw.from[key], tw.to[key], q);
      if (tw.t >= tw.dur) { st.tweens.splice(st.tweens.indexOf(tw), 1); tw.done && tw.done(); }
    }
    for (let i = st.bursts.length - 1; i >= 0; i--) {
      const b = st.bursts[i]; b.life += dt; const p = b.pts.geometry.attributes.position;
      for (let j = 0; j < p.count; j++) { b.vel[j * 3 + 1] -= 4.5 * dt; p.array[j * 3] += b.vel[j * 3] * dt; p.array[j * 3 + 1] += b.vel[j * 3 + 1] * dt; p.array[j * 3 + 2] += b.vel[j * 3 + 2] * dt; }
      p.needsUpdate = true; b.pts.material.opacity = 1 - b.life / .9;
      if (b.life > .9) { scene.remove(b.pts); b.pts.geometry.dispose(); st.bursts.splice(i, 1); }
    }
    for (const f of st.onFrame) f(dt, st.t);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  return st;
}

/* -------------------------------------------------------------- world bits */

/* ---------------------------------------------------------------------- HUD */
const CSS = `
.simonly{padding:0 !important;overflow:hidden;background:transparent;border:0;box-shadow:none}
.lk{--c1:#35d0ff;--ok:#2bf0a0;--bad:#ff5468;--gold:#ffd54a;border-radius:22px;border:1px solid #243452;background:#0b1120;color:#eef4ff;overflow:hidden;box-shadow:0 20px 60px -22px rgba(30,90,200,.55)}
.lk *{box-sizing:border-box}
.lk-top{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:12px 16px;background:linear-gradient(180deg,#16203a,#0f1729)}
.lk-rank{display:flex;gap:10px;align-items:center}.lk-rank b{display:block;font-size:.78rem;text-transform:uppercase;letter-spacing:.05em;color:#a9c4ff}
.lk-bar{height:9px;width:10rem;border-radius:9px;background:#1d2944;overflow:hidden;margin-top:4px}.lk-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#35d0ff,#ffd54a);transition:width .5s}
.lk-miss{display:flex;gap:6px;flex-wrap:wrap}
.lk-m{padding:.35em .8em;border-radius:999px;font-size:.74rem;font-weight:800;background:#16203a;color:#93a7d1;border:1px solid #2b3b60}
.lk-m.done{background:rgba(43,240,160,.13);color:#2bf0a0;border-color:rgba(43,240,160,.55)}.lk-m.done::before{content:"\\2713  "}
.lk-view{position:relative;height:clamp(300px,54vh,540px);background:radial-gradient(ellipse at 50% 20%,#1c2c50,#090e1c 75%);overflow:hidden}
.lk-view canvas{display:block;width:100%;height:100%;cursor:grab}
.lk-nogl::after{content:attr(data-nogl);position:absolute;inset:0;display:grid;place-items:center;padding:2rem;text-align:center;color:#a9c4ff;font-weight:700}
.lk-msg{position:absolute;left:10px;right:10px;bottom:10px;padding:.65em 1em;border-radius:14px;font-weight:800;font-size:.9rem;background:rgba(8,12,24,.86);border:1px solid #2b3b60;pointer-events:none;z-index:2}
.lk-msg.good{border-color:var(--ok);color:var(--ok)}.lk-msg.bad{border-color:var(--bad);color:#ff98a4}
.lk-over{position:absolute;left:10px;top:10px;right:10px;display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;pointer-events:none;z-index:2}
.lk-chip{padding:.35em .8em;border-radius:12px;background:rgba(8,12,24,.82);border:1px solid #2b3b60;font-weight:800;font-size:.8rem}
.lk-chip b{font-family:var(--font-data);color:var(--gold);font-size:1.05rem;margin-left:.3em}
.lk-dock{padding:12px 14px;background:#0f1729;display:grid;gap:10px}
.lk-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.lk-row>.lk-h{flex:1 0 100%;font-weight:900;color:#a9c4ff;font-size:.78rem;text-transform:uppercase;letter-spacing:.06em}
.lk-btn{min-height:44px;padding:.45em 1em;border-radius:13px;border:1px solid #33466f;background:#18233e;color:#eef4ff;font:inherit;font-weight:800;font-size:.88rem;cursor:pointer;touch-action:manipulation}
.lk-btn:hover{border-color:#6e93e0}.lk-btn[aria-pressed=true]{border-color:var(--gold);background:linear-gradient(180deg,#3a2f16,#18233e);box-shadow:0 0 14px rgba(255,213,74,.35)}
.lk-btn:disabled{opacity:.4;cursor:default}
.lk-btn.go{border-color:var(--gold);background:linear-gradient(135deg,#ffc840,#ff7a3d);color:#1a0d00;box-shadow:0 4px 0 #8a4a10}
.lk-slide{display:grid;gap:4px;flex:1 1 14rem;font-weight:800;font-size:.84rem}.lk-slide input{width:100%;accent-color:#ffd54a;min-height:32px}
.lk-note{margin:0;padding:.6em .9em;border-radius:12px;background:#141d33;border-left:4px solid var(--c1);font-weight:700;font-size:.9rem;color:#d6e4ff}
.lk-mute{min-height:36px;border-radius:999px;border:1px solid #33466f;background:#18233e;color:#eef4ff;font:inherit;font-weight:800;font-size:.74rem;cursor:pointer;padding:0 .8em}
.lk-banner{margin:0;padding:.9em 1.1em;background:linear-gradient(90deg,#0f3a2a,#10324a);font-weight:900;color:#9fffd2}
.lk-spark{position:fixed;width:8px;height:8px;border-radius:50%;pointer-events:none;z-index:99;animation:lkspark .7s ease-out forwards}
@keyframes lkspark{to{transform:translate(var(--dx),var(--dy));opacity:0}}
.lk-float{position:absolute;transform:translateX(-50%);font-weight:900;pointer-events:none;z-index:99;animation:lkfloat 1.1s ease-out forwards}
@keyframes lkfloat{to{transform:translate(-50%,-40px);opacity:0}}
.lk-shake{animation:lkshake .35s}@keyframes lkshake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
[data-reduced-motion=on] .lk-shake,[data-reduced-motion=on] .lk-float{animation:none}`;
let cssDone = false;
export const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
export function button(label, onClick, cls = "") { const b = h("button", "lk-btn " + cls, label); b.type = "button"; b.addEventListener("click", e => { sfx("tick"); onClick(b, e); }); return b; }
export function row(title, ...kids) { const r = h("div", "lk-row"); if (title) r.append(h("span", "lk-h", title)); r.append(...kids); return r; }
export function slider(label, o, onInput) {
  const w = h("label", "lk-slide"), t = h("span"), i = document.createElement("input");
  i.type = "range"; i.min = o.min; i.max = o.max; i.step = o.step || 1; i.value = o.value;
  const paint = () => t.textContent = `${label}: ${o.fmt ? o.fmt(+i.value) : i.value}`;
  i.addEventListener("input", () => { paint(); onInput && onInput(+i.value); }); paint(); w.append(t, i); w.input = i; return w;
}
/* A radio-style group of buttons. */
export function choice(title, items, current, onPick) {
  const btns = items.map(([id, label]) => button(label, () => { btns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === id))); onPick(id); }));
  btns.forEach((b, i) => { b.dataset.id = items[i][0]; b.setAttribute("aria-pressed", String(items[i][0] === current)); });
  return row(title, ...btns);
}
/* store = a plain persisted object; save() persists it. */
export function hud(host, { missions, ranks, store, save, onAll }) {
  if (!cssDone) { cssDone = true; const s = document.createElement("style"); s.textContent = CSS; document.head.append(s); }
  store.explored = store.explored || {}; store.xp = store.xp || 0;
  const root = h("div", "lk"), top = h("div", "lk-top"), rank = h("div", "lk-rank"), rn = h("b"), bar = h("div", "lk-bar"), fill = h("i"), miss = h("div", "lk-miss");
  bar.append(fill); const rw = h("div"); rw.append(rn, bar); rank.append(rw, muteButton());
  top.append(rank, miss);
  const view = h("div", "lk-view"); view.dataset.nogl = L("3D view is not available on this device. All the controls below still work.", "La vista 3D no está disponible en este dispositivo. Todos los controles siguen funcionando.");
  const over = h("div", "lk-over"), msgEl = h("div", "lk-msg"); msgEl.setAttribute("aria-live", "polite");
  view.append(over, msgEl);
  const dock = h("div", "lk-dock"), banner = h("p", "lk-banner", L("All missions complete! Now take the quiz below.", "¡Todas las misiones completadas! Ahora haz el cuestionario de abajo."));
  root.append(top, view, dock, banner); host.append(root);
  const chips = {};
  missions.forEach(([k, label]) => { chips[k] = h("span", "lk-m" + (store.explored[k] ? " done" : ""), label); miss.append(chips[k]); });
  const paint = () => {
    const max = missions.length * 50, i = Math.min(ranks.length - 1, Math.floor(store.xp / max * ranks.length));
    rn.textContent = `${ranks[i]} · ${store.xp} XP`; fill.style.width = Math.min(100, store.xp / max * 100) + "%";
    banner.hidden = !missions.every(([k]) => store.explored[k]);
  };
  paint();
  return {
    root, view, dock, over,
    msg(text, kind) { msgEl.textContent = text; msgEl.className = "lk-msg " + (kind || ""); if (kind) sfx(kind === "good" ? "ok" : "bad"); if (kind === "bad") shake(msgEl); },
    chip(label) { const c = h("span", "lk-chip", label), b = h("b"); c.append(b); over.append(c); c.set = v => { if (b.textContent !== String(v)) b.textContent = v; }; return c; },
    done(k) {
      if (store.explored[k]) return false;
      store.explored[k] = true; store.xp += 50; save(); chips[k] && chips[k].classList.add("done"); paint();
      sfx("win"); floatText(chips[k], "+50 XP", "#ffd54a"); burstAt(chips[k]);
      if (missions.every(([m]) => store.explored[m]) && onAll) onAll();
      return true;
    },
  };
}
/* Text label floating in the 3D scene. */
export function tag(text, color = "#ffffff", scale = 1) {
  const c = document.createElement("canvas"), g0 = c.getContext("2d"); g0.font = "800 44px system-ui,sans-serif";
  const w = Math.ceil(g0.measureText(text).width) + 40; c.width = w; c.height = 68;
  const g = c.getContext("2d"); g.font = "800 44px system-ui,sans-serif"; g.fillStyle = "rgba(8,12,24,.85)";
  g.beginPath(); if (g.roundRect) g.roundRect(0, 0, w, 68, 30); else g.rect(0, 0, w, 68); g.fill();
  g.strokeStyle = color; g.lineWidth = 3; g.stroke(); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(text, 20, 36);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.minFilter = T.LinearFilter;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }));
  s.scale.set(w / 68 * .26 * scale, .26 * scale, 1); s.renderOrder = 10; return s;
}
/* A lit lab bench in a dark room with drifting motes: the default set. */
export function labSet(st, o = {}) {
  st.scene.background = canvasTex(8, 256, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, "#0a1024"); gr.addColorStop(.6, o.mid || "#1d3560"); gr.addColorStop(1, "#10182c"); g.fillStyle = gr; g.fillRect(0, 0, w, hh); });
  const bench = mesh(new T.CylinderGeometry(o.radius || 4.2, (o.radius || 4.2) + .15, .3, 64), std(o.top || 0x2b3a57, .45, .35, { map: noiseTex("#b9c4d6", .25, 1800, [2, 2]) }), 0, -.15, 0); st.scene.add(bench);
  const ring = new T.Mesh(new T.TorusGeometry((o.radius || 4.2) - .1, .025, 8, 90), new T.MeshBasicMaterial({ color: C(o.ring || 0x35d0ff) })); ring.rotation.x = Math.PI / 2; ring.position.y = .012; st.scene.add(ring);
  const n = 160, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 14; p[i * 3 + 1] = Math.random() * 6; p[i * 3 + 2] = (Math.random() - .5) * 14; }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(p, 3));
  const motes = new T.Points(geo, new T.PointsMaterial({ size: .05, map: glowTex(), transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending })); st.scene.add(motes);
  st.onFrame.push(dt => { if (!reduced()) motes.rotation.y += dt * .02; });
}

/* Observation stage: real photos, tap to reveal what there is to notice. */
export function photoNotes(host, sim, items, credit) {
  if (!cssDone) { cssDone = true; const s = document.createElement("style"); s.textContent = CSS; document.head.append(s); }
  host.innerHTML = "";
  const grid = h("div"); grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:12px";
  items.forEach(it => {
    const fig = h("button"); fig.type = "button"; fig.style.cssText = "padding:0;border:2px solid var(--line);border-radius:16px;overflow:hidden;background:#0f1729;color:#eef4ff;cursor:pointer;font:inherit;text-align:left";
    const im = new Image(); im.src = it.src; im.alt = it.alt; im.style.cssText = "width:100%;height:170px;object-fit:cover;display:block";
    const p = h("p", null, L("Tap to notice something", "Toca para observar algo")); p.style.cssText = "margin:0;padding:.7em .9em;font-weight:800";
    fig.append(im, p);
    fig.addEventListener("click", () => { p.textContent = it.note; fig.style.borderColor = "#2bf0a0"; sim.mark("observed_" + it.id); });
    grid.append(fig);
  });
  const c = h("p", "q__hint"); c.innerHTML = credit; host.append(grid, c);
}
export function creditsHTML(list) {
  return L("Photos (Wikimedia Commons): ", "Fotos (Wikimedia Commons): ") + list.map(([what, who, lic, url]) => `${esc(what)}: ${esc(who)}, ${url ? `<a href="${url}" target="_blank" rel="noopener">${esc(lic)}</a>` : esc(lic)}`).join(" · ");
}

/* Bonus round shell: 90 seconds on a wall clock, no fail state, always a mute button.
   make(api) returns { key(k), tap(x,y), step(dt), draw(g,w,h) }. */
export function miniGame(host, { title, how, make, keys = [] }) {
  if (!cssDone) { cssDone = true; const s = document.createElement("style"); s.textContent = CSS; document.head.append(s); }
  const box = h("div", "lk"), top = h("div", "lk-top"), view = h("div", "lk-view"), dock = h("div", "lk-dock");
  const t = h("b", null, L("Bonus game: ", "Juego extra: ") + title), info = h("span", "lk-chip");
  top.append(t, info, muteButton());
  const cv = document.createElement("canvas"); view.append(cv);
  const msg = h("div", "lk-msg", how); view.append(msg);
  let game = null, timer = null, left = 0, score = 0, streak = 0, best = 0;
  const api = {
    good(text, pts = 10) { streak++; best = Math.max(best, streak); score += pts + Math.min(10, streak); sfx("coin"); msg.textContent = text; msg.className = "lk-msg good"; },
    bad(text) { streak = 0; sfx("bad"); msg.textContent = text; msg.className = "lk-msg bad"; shake(msg); },
  };
  const start = button(L("Play (90 seconds)", "Jugar (90 segundos)"), () => run(), "go"); start.setAttribute("data-game-play", "");
  const pads = keys.map(([k, label]) => { const b = button(label, () => game && game.key(k)); return b; });
  dock.append(row(null, start, ...pads));
  box.append(top, view, dock); host.append(box);
  const size = () => { const r = Math.min(2, devicePixelRatio || 1); cv.width = view.clientWidth * r; cv.height = view.clientHeight * r; };
  function paint() { const g = cv.getContext("2d"); if (!g || !cv.width) return; const r = cv.width / view.clientWidth; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, view.clientWidth, view.clientHeight); game && game.draw(g, view.clientWidth, view.clientHeight); }
  function run() {
    clearInterval(timer); size(); score = 0; streak = 0; best = 0; left = 90; game = make(api); msg.textContent = how; msg.className = "lk-msg"; start.textContent = L("Playing...", "Jugando..."); start.disabled = true;
    let last = performance.now();
    timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
      if (!box.isConnected) { clearInterval(timer); return; }
      if (!box.offsetParent) return;
      left -= dt; game.step(dt, view.clientWidth, view.clientHeight); paint();
      info.textContent = `${Math.ceil(Math.max(0, left))} s · ${score} ${L("points", "puntos")} · x${streak}`;
      if (left <= 0) { clearInterval(timer); game = null; start.disabled = false; start.textContent = L("Play again", "Jugar otra vez"); msg.className = "lk-msg good"; msg.textContent = L(`Time! ${score} points, best streak ${best}.`, `¡Tiempo! ${score} puntos, mejor racha ${best}.`); }
    }, 33);
  }
  cv.addEventListener("pointerdown", e => { if (!game || !game.tap) return; const r = cv.getBoundingClientRect(); game.tap(e.clientX - r.left, e.clientY - r.top); });
  box.tabIndex = 0;
  box.addEventListener("keydown", e => { if (!game) return; const hit = keys.find(([k]) => k === e.key); if (hit) { e.preventDefault(); game.key(e.key); } });
}
