/* Renewable Energy hubs - shared 3D + lab UI helpers.
   Vendored Three.js (window.THREE, r128). No network. Hyper-real levers: ACES tone mapping, soft shadows, fog,
   gradient sky dome, canvas-generated textures, particle systems, continuous idle motion, orbit (drag) + zoom + keyboard.
   Every lab keeps its model in plain JS (works without WebGL) and only DRAWS through a stage. */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const reduced = () => {
  const a = document.documentElement.getAttribute("data-reduced-motion");
  return a === "on" || (a !== "off" && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
};
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const webgl = () => { try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); } catch { return false; } };
export const lang = () => (document.documentElement.lang || "en").startsWith("es") ? "es" : "en";

/* ---------------------------------------------------------------- colours / materials */
export function C(hex) { const c = new THREE.Color(hex); if (c.convertSRGBToLinear) c.convertSRGBToLinear(); return c; }
export function mat(color, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color: C(color), roughness: 0.6, metalness: 0.05 }, o)); }
export function noiseTex(base = "#6a9a4a", spots = ["#5a8a3a", "#7aaa5a", "#4f7d35"], size = 256, rep = 8) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const x = cv.getContext("2d");
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 1800; i++) { x.fillStyle = spots[i % spots.length]; x.globalAlpha = 0.25 + Math.random() * 0.4; const r = 1 + Math.random() * 3; x.fillRect(Math.random() * size, Math.random() * size, r, r); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.encoding = THREE.sRGBEncoding; return t;
}
export function glowTex(rgb = "255,255,255") { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
export function labelSprite(text, color = "#fff", bg = "rgba(10,20,40,.75)", w = 256) {
  const c = document.createElement("canvas"); c.width = w; c.height = 64; const x = c.getContext("2d");
  x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(2, 2, w - 4, 60, 14) : x.rect(2, 2, w - 4, 60); x.fill();
  x.fillStyle = color; x.font = "700 28px system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, 33);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(w / 100, 0.64, 1); s.renderOrder = 10; return s;
}
export function gradientSky(top = "#3a78d8", mid = "#8cc4f0", low = "#fde9c0", r = 120) {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256; const x = c.getContext("2d"); const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  return new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }));
}
export function mesh(geo, m, x = 0, y = 0, z = 0, shadow = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o; }
export const box = (w, h, d, color, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), mat(color, o), x, y, z);
export const cyl = (rt, rb, h, color, x, y, z, seg = 20, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o), x, y, z);
export const sph = (r, color, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 24, 16), mat(color, o), x, y, z);

/* ---------------------------------------------------------------- reusable props */
export function makeTurbine(scale = 1, color = "#f4f6f8") {
  const g = new THREE.Group();
  const tower = cyl(0.05 * scale, 0.09 * scale, 2.2 * scale, color, 0, 1.1 * scale, 0, 14, { roughness: 0.35 }); g.add(tower);
  const nac = box(0.28 * scale, 0.16 * scale, 0.16 * scale, color, 0, 2.25 * scale, 0.04 * scale, { roughness: 0.35 }); g.add(nac);
  const rotor = new THREE.Group(); rotor.position.set(0, 2.25 * scale, 0.16 * scale);
  for (let i = 0; i < 3; i++) { const b = box(0.07 * scale, 0.95 * scale, 0.025 * scale, color, 0, 0.5 * scale, 0, { roughness: 0.3 }); const p = new THREE.Group(); p.rotation.z = i * Math.PI * 2 / 3; p.add(b); rotor.add(p); }
  rotor.add(sph(0.07 * scale, "#cfd6dc", 0, 0, 0.02 * scale)); g.add(rotor); g.userData.rotor = rotor; g.userData.yaw = g; return g;
}
export function makeTree(h = 1, color = "#3f8a4a") { const g = new THREE.Group(); g.add(cyl(0.05 * h, 0.07 * h, 0.4 * h, "#6b4a2b", 0, 0.2 * h, 0, 8)); const c = mesh(new THREE.ConeGeometry(0.28 * h, 0.8 * h, 8), mat(color, { roughness: 0.9 }), 0, 0.75 * h, 0); g.add(c); return g; }
export function makeHouse(wall = "#f1e4cf", roof = "#b5532f") { const g = new THREE.Group(); g.add(box(1, 0.6, 0.8, wall, 0, 0.3, 0)); const r = mesh(new THREE.ConeGeometry(0.78, 0.45, 4), mat(roof), 0, 0.82, 0); r.rotation.y = Math.PI / 4; g.add(r); g.add(box(0.18, 0.3, 0.02, "#6b4a2b", 0, 0.15, 0.41)); g.add(box(0.2, 0.2, 0.02, "#bfe3f5", 0.3, 0.38, 0.41, { emissive: C("#223344"), roughness: 0.2 })); return g; }
export function ground(size = 30, c1 = "#6a9a4a") { const m = mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: noiseTex(c1), roughness: 1 })); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; }
/* particle cloud that you animate yourself: returns {points, pos(Float32Array), n} */
export function particles(n, color = "#ffffff", size = 0.08, tex = glowTex()) {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: C(color), size, map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  p.frustumCulled = false; return { points: p, pos, n, touch() { geo.attributes.position.needsUpdate = true; } };
}

/* ---------------------------------------------------------------- registry (the hub mounts one lab at a time) */
const STAGES = new Set(), LABS = new Set();
export function disposeAll() { LABS.forEach(l => { clearInterval(l.timer); l.timer = 0; }); LABS.clear(); STAGES.forEach(s => { try { s.dispose(); } catch { } }); STAGES.clear(); }

/* ---------------------------------------------------------------- stage */
export function makeStage(host, { cam = [6, 4, 8], target = [0, 1, 0], fov = 45, auto = 0.12, sky = ["#3a78d8", "#8cc4f0", "#fde9c0"], fog = 0xbcdcf2, fogNear = 22, fogFar = 70, light = 1.15, onPick, hint = "Drag to orbit, scroll to zoom" } = {}) {
  const st = { ok: false, frame: [], dispose() {}, objs: [] }; STAGES.add(st);
  const wrap = el("div", "stage3d"); host.appendChild(wrap);
  if (!webgl() || typeof THREE === "undefined") { wrap.innerHTML = '<div class="stage3d__nogl">3D view is not available on this device. Everything still works with the controls and readouts.</div>'; return st; }
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const cv = renderer.domElement; cv.style.touchAction = "none"; cv.tabIndex = 0; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Interactive 3D scene. Use arrow keys to rotate, plus and minus to zoom.");
  wrap.appendChild(cv);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(C(fog), fogNear, fogFar);
  scene.add(gradientSky(sky[0], sky[1], sky[2]));
  scene.add(new THREE.HemisphereLight(C("#cfe8ff"), C("#6b5a3a"), 0.75 * light));
  const sun = new THREE.DirectionalLight(C("#fff1d6"), 1.35 * light); sun.position.set(8, 12, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536); const sc = sun.shadow.camera; sc.left = sc.bottom = -14; sc.right = sc.top = 14; sc.near = 1; sc.far = 40; sun.shadow.bias = -0.0004; scene.add(sun);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  const tgt = new THREE.Vector3(...target);
  const v = new THREE.Vector3(cam[0] - target[0], cam[1] - target[1], cam[2] - target[2]);
  const orb = { r: v.length(), th: Math.atan2(v.x, v.z), ph: Math.acos(v.y / v.length()), r0: v.length() };
  let drag = null, userT = 0, travel = 0;
  const place = () => { orb.ph = clamp(orb.ph, 0.18, 1.5); orb.r = clamp(orb.r, orb.r0 * 0.4, orb.r0 * 1.8); camera.position.set(tgt.x + orb.r * Math.sin(orb.ph) * Math.sin(orb.th), tgt.y + orb.r * Math.cos(orb.ph), tgt.z + orb.r * Math.sin(orb.ph) * Math.cos(orb.th)); camera.lookAt(tgt); };
  cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY }; travel = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; travel += Math.abs(dx) + Math.abs(dy); drag = { x: e.clientX, y: e.clientY }; orb.th -= dx * 0.008; orb.ph -= dy * 0.008; userT = performance.now(); });
  cv.addEventListener("pointerup", () => { drag = null; });
  cv.addEventListener("pointercancel", () => { drag = null; });
  cv.addEventListener("wheel", e => { e.preventDefault(); orb.r *= 1 + Math.sign(e.deltaY) * 0.08; userT = performance.now(); }, { passive: false });
  cv.addEventListener("keydown", e => { const k = e.key; if (k === "ArrowLeft") orb.th -= 0.1; else if (k === "ArrowRight") orb.th += 0.1; else if (k === "ArrowUp") orb.ph -= 0.08; else if (k === "ArrowDown") orb.ph += 0.08; else if (k === "+" || k === "=") orb.r *= 0.92; else if (k === "-") orb.r *= 1.08; else return; e.preventDefault(); userT = performance.now(); });
  const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
  cv.addEventListener("click", e => { if (!onPick || travel > 6) return; const r = cv.getBoundingClientRect(); mv.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mv, camera); const hits = ray.intersectObjects(st.objs, true); if (hits.length) onPick(hits[0].object, hits[0]); });
  const hintEl = el("div", "stage3d__hint", hint); wrap.appendChild(hintEl);
  const size = () => { const w = wrap.clientWidth || 600, h = wrap.clientHeight || 360; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(wrap); size(); place();
  let visible = true, raf = 0, last = performance.now(), t = 0;
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }); io.observe(wrap);
  function loop(now) {
    raf = 0; if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (!reduced() && now - userT > 2500 && !drag) orb.th += auto * dt;
    place(); st.frame.forEach(f => f(dt, t)); renderer.render(scene, camera); raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  Object.assign(st, { ok: true, THREE, scene, camera, renderer, sun, orb, tgt, wrap, canvas: cv, setHint: s => { hintEl.textContent = s; }, onFrame: f => st.frame.push(f), add: o => { scene.add(o); return o; },
    pickable: o => { st.objs.push(o); return o; }, punch(amt = 0.18) { orb.r *= 1 - amt; setTimeout(() => { orb.r /= 1 - amt; }, 260); },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); renderer.dispose(); wrap.remove(); } });
  return st;
}

/* ---------------------------------------------------------------- lab UI building blocks */
export function labShell(host, { id, title, blurb, missions = [], ctx, mission2 }) {
  const root = el("div", "lab"); root.dataset.lab = id; let touched = false; ["click", "input", "keydown", "pointerdown"].forEach(ev => root.addEventListener(ev, () => { touched = true; }, true));
  root.innerHTML = `<div class="lab__head"><h3>${title}</h3><p>${blurb}</p></div>
    <div class="lab__grid"><div class="lab__stage"></div><div class="lab__side"><div class="lab__readouts"></div><div class="lab__controls"></div>
    <div class="lab__missions"><h4>Missions</h4><ul></ul></div><div class="lab__note" role="status" aria-live="polite"></div></div></div>`;
  host.appendChild(root);
  const ul = $(".lab__missions ul", root), done = new Set((ctx.progress.labs[id] || {}).missions || []);
  const ms = missions.map(m => { const li = el("li", "", `<span class="tick" aria-hidden="true"></span><span>${m.text}</span>`); ul.appendChild(li); if (done.has(m.id)) li.classList.add("ok"); return { ...m, li }; });
  const api = {
    root, stageHost: $(".lab__stage", root), controls: $(".lab__controls", root), readouts: $(".lab__readouts", root), note: $(".lab__note", root),
    say(txt, kind = "") { api.note.className = "lab__note " + kind; api.note.textContent = txt; },
    check(state) { if (!touched) return; ms.forEach(m => { if (done.has(m.id)) return; if (m.test(state)) { done.add(m.id); m.li.classList.add("ok"); ctx.burst(m.li); ctx.xp(25, "Mission: " + m.text); ctx.saveLab(id, [...done], done.size === ms.length); if (done.size === ms.length) ctx.toast("Lab complete: " + title); } }); },
    slider(label, min, max, val, step, fmt, cb, hid) {
      const w = el("label", "ctl"); const out = el("output", "", fmt(val)); w.innerHTML = `<span>${label}</span>`; const i = el("input"); i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = val; if (hid) i.id = hid;
      i.addEventListener("input", () => { out.textContent = fmt(+i.value); cb(+i.value); }); w.append(i, out); api.controls.appendChild(w); return { input: i, set(v) { i.value = v; out.textContent = fmt(v); } };
    },
    button(label, cb, cls = "") { const b = el("button", "btn " + cls, label); b.type = "button"; b.addEventListener("click", cb); api.controls.appendChild(b); return b; },
    select(label, opts, val, cb) { const w = el("label", "ctl"); w.innerHTML = `<span>${label}</span>`; const s = el("select"); opts.forEach(([v, t]) => { const o = el("option", "", t); o.value = v; s.appendChild(o); }); s.value = val; s.addEventListener("change", () => cb(s.value)); w.appendChild(s); api.controls.appendChild(w); return s; },
    readout(label, unit = "") { const r = el("div", "ro", `<span>${label}</span><b>-</b>${unit ? `<i>${unit}</i>` : ""}`); api.readouts.appendChild(r); const b = r.querySelector("b"); return { set(t, tone) { b.textContent = t; r.dataset.tone = tone || ""; } }; },
  };
  LABS.add(api); return api;
}
export function at(o, x, y, z) { o.position.set(x, y, z); return o; }
