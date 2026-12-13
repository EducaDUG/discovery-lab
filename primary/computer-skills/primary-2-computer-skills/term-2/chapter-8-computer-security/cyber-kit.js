/* Cyber kit: shared 3D stage + station HUD for the two Computer Security labs. */
import { sfx, muteButton } from "../../../../../engine/game/audio.js?v=25";
import { getLang } from "../../../../../engine/i18n.js?v=10";

export { sfx };
export const L = (en, es) => (getLang() === "es" ? es : en);
export const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
export const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

const CSS = `
.cy{border-radius:22px;overflow:hidden;background:#070b18;color:#eaf2ff;border:1px solid #263a66;box-shadow:0 22px 60px -22px rgba(30,70,200,.6)}
.cy *{box-sizing:border-box}
.cy-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:10px 14px;background:linear-gradient(180deg,#121d3d,#0b1228)}
.cy-rank{display:flex;gap:10px;align-items:center;font-weight:900}
.cy-xpbar{width:150px;height:9px;border-radius:9px;background:#1c2a4d;overflow:hidden;margin-top:4px}
.cy-xpbar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#35d0ff,#2bf0a0);transition:width .5s}
.cy-tabs{display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px;background:#0b1228}
.cy-tab{flex:1 1 9.5rem;min-height:48px;border-radius:14px;border:1px solid #2b3f6e;background:#131f41;color:#b7c8f2;font:inherit;font-weight:900;font-size:.88rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;touch-action:manipulation}
.cy-tab b{width:1.6em;height:1.6em;border-radius:50%;display:grid;place-items:center;background:#22356a;font-size:.8rem}
.cy-tab[aria-selected=true]{border-color:#35d0ff;color:#fff;box-shadow:0 0 18px rgba(53,208,255,.45);background:linear-gradient(180deg,#1b3a66,#131f41)}
.cy-tab.done b{background:#2bf0a0;color:#06101f}
.cy-view{position:relative;height:clamp(280px,48vh,480px);background:radial-gradient(ellipse at 50% 20%,#1b2c5c,#070b18 75%)}
.cy-view canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}
.cy-view .gk-mute{position:absolute;right:10px;top:10px;z-index:2}
.cy-hint{position:absolute;left:12px;top:12px;font-size:.72rem;font-weight:700;color:#8ea4d8;pointer-events:none;max-width:60%}
.cy-msg{position:absolute;left:10px;right:10px;bottom:10px;padding:.65em .9em;border-radius:14px;background:rgba(8,13,30,.86);border:1px solid #2e447a;font-weight:800;font-size:.9rem;pointer-events:none}
.cy-msg:empty{display:none}
.cy-msg.good{border-color:#2bf0a0;color:#7dffc6}.cy-msg.bad{border-color:#ff5d76;color:#ffaab5}
.cy-pop{position:absolute;left:50%;top:34%;font-weight:900;font-size:1.6rem;color:#2bf0a0;text-shadow:0 0 16px rgba(43,240,160,.9);pointer-events:none;animation:cypop 1.1s ease-out forwards;white-space:nowrap}
@keyframes cypop{0%{opacity:0;transform:translate(-50%,10px) scale(.7)}20%{opacity:1;transform:translate(-50%,0) scale(1.15)}100%{opacity:0;transform:translate(-50%,-50px)}}
.cy-shake{animation:cyshake .4s}@keyframes cyshake{0%,100%{transform:none}25%{transform:translateX(-9px)}75%{transform:translateX(9px)}}
[data-reduced-motion=on] .cy-shake,[data-reduced-motion=on] .cy-pop{animation:none}
.cy-dock{padding:12px 14px 16px;background:#0b1228}
.cy-dock h3{margin:0 0 6px;font-size:1.05rem;color:#fff}
.cy-dock p{margin:0 0 10px;color:#c3d2f6;font-weight:600;line-height:1.45}
.cy-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));gap:8px;margin:8px 0}
.cy-btn{min-height:48px;padding:.55em .9em;border-radius:14px;border:1px solid #31477d;background:#16244b;color:#eaf2ff;font:inherit;font-weight:800;cursor:pointer;touch-action:manipulation}
.cy-btn:hover{border-color:#6fb6ff}.cy-btn:disabled{opacity:.45;cursor:default}
.cy-btn[aria-pressed=true]{background:#2bf0a0;color:#05140e;border-color:#2bf0a0}
.cy-btn.ok{background:rgba(43,240,160,.2);border-color:#2bf0a0}.cy-btn.no{background:rgba(255,93,118,.2);border-color:#ff5d76}
.cy-go{background:linear-gradient(135deg,#ffd34d,#ff8a3d);color:#1b1000;border:0;box-shadow:0 5px 0 #8a4210}
.cy-card{border-radius:16px;border:1px solid #2b3f6e;background:linear-gradient(180deg,#142149,#0f1a39);padding:12px 14px;margin-bottom:10px}
.cy-big{font-size:1.15rem;font-weight:900;color:#fff}
.cy-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.cy-dock input[type=range]{width:100%;accent-color:#35d0ff;min-height:40px}
`;

export function injectCSS() {
  if (document.getElementById("cy-css")) return;
  const s = document.createElement("style"); s.id = "cy-css"; s.textContent = CSS; document.head.append(s);
}

/* ---------------------------------------------------------------- 3D */
export function makeStage(view) {
  const THREE = window.THREE;
  if (!THREE) return null;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return null; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0a1126, 22, 55);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const C = (c) => new THREE.Color(c).convertSRGBToLinear();
  scene.add(new THREE.HemisphereLight(C(0xbfd4ff), C(0x1a1030), 0.95));
  const sun = new THREE.DirectionalLight(C(0xfff2dd), 1.35);
  sun.position.set(6, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 });
  scene.add(sun);
  const rim = new THREE.PointLight(C(0x35d0ff), 0.9, 30); rim.position.set(-7, 4, -5); scene.add(rim);

  const tex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
  const glow = tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  /* stars + data dust */
  const n = 420, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 14 + Math.random() * 30; pos.set([Math.cos(a) * r, Math.random() * 22 - 2, Math.sin(a) * r], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.28, map: glow, color: C(0x9fc4ff), transparent: true, depthWrite: false }));
  scene.add(stars);
  /* floor: circuit board */
  const floorTex = tex(1024, 1024, (g, w) => {
    g.fillStyle = "#0e1a38"; g.fillRect(0, 0, w, w);
    g.strokeStyle = "#1f4e7a"; g.lineWidth = 3;
    for (let i = 0; i < 140; i++) { let x = Math.floor(Math.random() * 32) * 32, y = Math.floor(Math.random() * 32) * 32; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (Math.random() < .5) x += (Math.random() < .5 ? -1 : 1) * 96; else y += (Math.random() < .5 ? -1 : 1) * 96; g.lineTo(x, y); } g.stroke(); g.fillStyle = "#3fa9d9"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(15, 64), new THREE.MeshStandardMaterial({ map: floorTex, roughness: .75, metalness: .2 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  let group = new THREE.Group(); scene.add(group);
  const tweens = [], frames = [], bursts = [];
  let yaw = 0.35, pitch = 0.42, dist = 15, target = new THREE.Vector3(0, 1.6, 0), punch = 0, pickCb = null;

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color: C(color), roughness: o.rough ?? .45, metalness: o.metal ?? .25, emissive: C(o.glow ?? 0x000000), emissiveIntensity: o.gi ?? 1, transparent: o.opacity != null, opacity: o.opacity ?? 1 });
  const mesh = (geo, color, o = {}) => { const m = new THREE.Mesh(geo, mat(color, o)); m.castShadow = m.receiveShadow = true; if (o.at) m.position.set(...o.at); (o.to || group).add(m); return m; };
  const box = (w, h, d, c, o) => mesh(new THREE.BoxGeometry(w, h, d), c, o);
  const cyl = (rt, rb, h, c, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, 36), c, o);
  const ball = (r, c, o) => mesh(new THREE.SphereGeometry(r, 36, 24), c, o);
  const torus = (r, t, c, o) => mesh(new THREE.TorusGeometry(r, t, 20, 60), c, o);
  const grp = (at, to) => { const g = new THREE.Group(); if (at) g.position.set(...at); (to || group).add(g); return g; };
  /* text / icon card sprite */
  function label(text, o = {}) {
    const lines = String(text).split("\n");
    const t = tex(512, o.h || 160, (g, w, h) => {
      g.fillStyle = o.bg || "rgba(10,18,44,.92)"; const r = 30; g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.fill();
      g.strokeStyle = o.edge || "#35d0ff"; g.lineWidth = 8; g.stroke();
      g.fillStyle = o.color || "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
      let size = o.size || 56;
      do { g.font = `900 ${size}px system-ui, sans-serif`; size -= 3; } while (lines.some((l) => g.measureText(l).width > w - 36) && size > 18);
      lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (size + 10)));
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
    const sc = o.scale || 3; s.scale.set(sc, sc * (o.h || 160) / 512, 1); s.renderOrder = 5;
    if (o.at) s.position.set(...o.at); (o.to || group).add(s); return s;
  }
  function burst(at, color = 0x2bf0a0, count = 46) {
    if (reduced()) return;
    const p = new Float32Array(count * 3), v = [];
    for (let i = 0; i < count; i++) { p.set(at, i * 3); v.push([(Math.random() - .5) * 6, Math.random() * 6, (Math.random() - .5) * 6]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .45, map: glow, color: C(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(pts); bursts.push({ pts, v, life: 1.1 });
  }
  /* tween object position/scale; one running tween per object+prop */
  function tween(obj, prop, to, ms = 700, done, arc = 0) {
    for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].obj === obj && tweens[i].prop === prop) tweens.splice(i, 1);
    tweens.push({ obj, prop, from: obj[prop].clone(), to: new THREE.Vector3(...to), t: 0, ms: reduced() ? 1 : ms, done, arc });
  }
  const clear = () => { scene.remove(group); group.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); group = new THREE.Group(); scene.add(group); frames.length = 0; tweens.length = 0; pickCb = null; };

  /* orbit: cumulative travel tells a tap from a drag */
  const cv = renderer.domElement;
  let down = null, travel = 0;
  cv.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; travel = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - down[0], dy = e.clientY - down[1]; travel += Math.abs(dx) + Math.abs(dy); down = [e.clientX, e.clientY]; yaw -= dx * .006; pitch = Math.min(1.2, Math.max(.1, pitch + dy * .004)); idle = 0; });
  cv.addEventListener("pointerup", () => { down = null; });
  cv.addEventListener("wheel", (e) => { e.preventDefault(); dist = Math.min(26, Math.max(8, dist + e.deltaY * .012)); }, { passive: false });
  const ray = new THREE.Raycaster();
  cv.addEventListener("click", (e) => {
    if (travel > 8 || !pickCb) return;
    const r = cv.getBoundingClientRect();
    ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, camera);
    for (const hit of ray.intersectObjects(group.children, true)) { let o = hit.object; while (o && !o.userData.pick) o = o.parent; if (o) { pickCb(o.userData.pick); return; } }
  });

  let last = performance.now(), idle = 0, raf = 0;
  function loop(now) {
    if (!cv.isConnected) { renderer.dispose(); return; }
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now; const tsec = now / 1000;
    const w = view.clientWidth, h = view.clientHeight;
    if (!w) return;
    if (cv.width !== Math.round(w * renderer.getPixelRatio()) || cv.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    idle += dt;
    const sway = reduced() || idle < 4 ? 0 : Math.sin(tsec * .25) * .14;
    const fit = Math.max(1, 1.35 / camera.aspect);
    punch = Math.max(0, punch - dt * 2.5);
    const d = dist * fit - punch * 1.6, a = yaw + sway;
    camera.position.set(target.x + Math.sin(a) * Math.cos(pitch) * d, target.y + Math.sin(pitch) * d, target.z + Math.cos(a) * Math.cos(pitch) * d);
    camera.lookAt(target);
    if (!reduced()) stars.rotation.y += dt * .015;
    for (let i = tweens.length - 1; i >= 0; i--) { const k = tweens[i]; k.t = Math.min(1, k.t + dt * 1000 / k.ms); const e = 1 - Math.pow(1 - k.t, 3); k.obj[k.prop].lerpVectors(k.from, k.to, e); if (k.arc) k.obj[k.prop].y += Math.sin(e * Math.PI) * k.arc; if (k.t >= 1) { tweens.splice(i, 1); k.done?.(); } }
    if (!reduced()) frames.forEach((f) => f(tsec, dt));
    for (let i = bursts.length - 1; i >= 0; i--) { const b = bursts[i]; b.life -= dt; const p = b.pts.geometry.attributes.position; b.v.forEach((v, j) => { v[1] -= 9 * dt; p.setXYZ(j, p.getX(j) + v[0] * dt, p.getY(j) + v[1] * dt, p.getZ(j) + v[2] * dt); }); p.needsUpdate = true; b.pts.material.opacity = Math.max(0, b.life); if (b.life <= 0) { scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); bursts.splice(i, 1); } }
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(loop);
  return {
    THREE, C, box, cyl, ball, torus, grp, mesh, label, burst, tween, clear, tex,
    get root() { return group; },
    frame: (f) => frames.push(f),
    onPick: (f) => { pickCb = f; },
    punch: () => { if (!reduced()) punch = 1; },
    view3: (y, p, d, t) => { yaw = y; pitch = p; dist = d; if (t) target.set(...t); },
    destroy: () => { cancelAnimationFrame(raf); clear(); renderer.dispose(); renderer.domElement.remove(); },
  };
}

/* ---------------------------------------------------------------- HUD */
let live = null;
export function mountHQ(host, sim, { stations, ranks, title }) {
  injectCSS();
  live?.destroy(); live = null;
  host.innerHTML = "";
  const st = sim.state;
  st.done = st.done || {}; st.xp = st.xp || 0; st.p = st.p || {};
  const root = el("div", "cy");
  root.innerHTML = `<div class="cy-top"><div class="cy-rank"><div><div id="cy-rank"></div><div class="cy-xpbar"><i></i></div></div></div><div id="cy-xp" style="font-weight:900"></div></div>
  <div class="cy-tabs" role="tablist" aria-label="${title}"></div>
  <div class="cy-view"><div class="cy-hint">${L("Drag to look around · scroll to zoom", "Arrastra para mirar · rueda para acercar")}</div><div class="cy-msg" role="status" aria-live="polite"></div></div>
  <div class="cy-dock"></div>`;
  host.append(root);
  const view = root.querySelector(".cy-view"), dock = root.querySelector(".cy-dock"), msg = root.querySelector(".cy-msg");
  view.append(muteButton(getLang()));
  const stage = makeStage(view);
  live = stage;
  if (!stage) view.append(el("p", "cy-hint", "")), view.style.height = "90px";

  function hud() {
    const r = [...ranks].reverse().find(([x]) => st.xp >= x);
    root.querySelector("#cy-rank").textContent = r[1];
    root.querySelector("#cy-xp").textContent = `${st.xp} XP · ${Object.keys(st.done).length}/${stations.length}`;
    root.querySelector(".cy-xpbar i").style.width = Math.min(100, st.xp / (ranks[ranks.length - 1][0]) * 100) + "%";
    [...root.querySelectorAll(".cy-tab")].forEach((b, i) => { b.classList.toggle("done", !!st.done[stations[i].id]); b.querySelector("b").textContent = st.done[stations[i].id] ? "✓" : i + 1; });
  }
  let token = 0;
  const api = {
    stage, dock, st, sim,
    save: () => sim.saveState(),
    say(text, kind = "") { msg.className = "cy-msg " + kind; msg.textContent = text; },
    xp(n, at) { st.xp += n; const p = el("div", "cy-pop", "+" + n + " XP"); view.append(p); setTimeout(() => p.remove(), 1100); if (at) stage?.burst(at); sim.saveState(); hud(); },
    good(text, at, n = 10) { sfx.play("correct"); api.say(text, "good"); api.xp(n, at); },
    bad(text) { sfx.play("wrong"); api.say(text, "bad"); view.classList.remove("cy-shake"); void view.offsetWidth; view.classList.add("cy-shake"); },
    log(station, test, choice, result) { sim.recordTrial({ station, test, choice, result }); },
    /* a timeout that dies when the student leaves the station */
    later(fn, ms) { const t = token; setTimeout(() => { if (t === token && root.isConnected) fn(); }, ms); },
    finish(id) {
      if (!st.done[id]) { st.done[id] = true; sfx.play("levelup"); sim.saveState(); }
      hud();
      const all = stations.every((s) => st.done[s.id]);
      const i = stations.findIndex((s) => s.id === id);
      const next = stations.find((s, k) => k > i && !st.done[s.id]) || stations.find((s) => !st.done[s.id]);
      const card = el("div", "cy-card", `<div class="cy-big">${all ? L("Mission complete!", "¡Misión completada!") : L("Station cleared!", "¡Estación superada!")}</div><p>${all ? L(`Final rank: ${ranks.filter(([x]) => st.xp >= x).pop()[1]} with ${st.xp} XP. Open the Record stage to see your evidence.`, `Rango final: ${ranks.filter(([x]) => st.xp >= x).pop()[1]} con ${st.xp} XP. Abre Registro para ver tus pruebas.`) : L("On to the next one.", "A por la siguiente.")}</p>`);
      const row = el("div", "cy-row");
      if (next) { const b = el("button", "cy-btn cy-go", L("Next station →", "Siguiente estación →")); b.type = "button"; b.onclick = () => open(next.id); row.append(b); }
      const again = el("button", "cy-btn", L("Play this station again", "Repetir esta estación")); again.type = "button"; again.onclick = () => { delete st.p[id]; open(id); }; row.append(again);
      card.append(row); dock.prepend(card);
      if (all) stage?.burst([0, 4, 0], 0xffd34d, 120);
    },
    /* shuffled multiple choice; wrong picks can be retried */
    ask({ prompt, options, onRight, onWrong }) {
      dock.querySelectorAll(".cy-ask.solved").forEach((x) => x.remove());
      const card = el("div", "cy-card cy-ask", `<p class="cy-big">${prompt}</p>`), grid = el("div", "cy-opts");
      let solved = false;
      shuffle(options).forEach((o) => {
        const b = el("button", "cy-btn", o.label); b.type = "button";
        b.onclick = () => {
          if (solved) return;
          if (o.ok) { solved = true; card.classList.add("solved"); b.classList.add("ok"); grid.querySelectorAll("button").forEach((x) => x !== b && (x.disabled = true)); onRight?.(o); }
          else { b.classList.add("no"); b.disabled = true; if (onWrong) onWrong(o); else api.bad(o.why || L("Not that one. Try again.", "Esa no. Inténtalo otra vez.")); }
        };
        grid.append(b);
      });
      card.append(grid); dock.append(card); return card;
    },
  };
  function open(id) {
    token++;
    const s = stations.find((x) => x.id === id);
    st.tab = id; sim.saveState();
    root.querySelectorAll(".cy-tab").forEach((b) => b.setAttribute("aria-selected", b.dataset.id === id));
    dock.innerHTML = `<h3>${s.name}</h3><p>${s.brief}</p>`;
    api.say("");
    stage?.clear();
    s.mount(api);
    hud();
  }
  stations.forEach((s) => { const b = el("button", "cy-tab", `<b></b><span>${s.name}</span>`); b.type = "button"; b.dataset.id = s.id; b.setAttribute("role", "tab"); b.onclick = () => open(s.id); root.querySelector(".cy-tabs").append(b); });
  open(stations.some((s) => s.id === st.tab) ? st.tab : stations[0].id);
  return api;
}

/* ------------------------------------------------- photo widgets */
export function photoNotice(host, shots, intro) {
  injectCSS();
  host.innerHTML = `<p>${intro}</p>`;
  const wrap = el("div"); wrap.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(16rem,1fr));gap:14px";
  shots.forEach((s) => {
    const c = el("div", "card", `<img src="${s.src}" alt="${s.alt}" style="width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:10px"><p style="margin:8px 0">${s.q}</p>`);
    const out = el("p", "q__hint"); out.setAttribute("aria-live", "polite");
    s.notes.forEach(([lab, text]) => { const b = el("button", "btn", lab); b.type = "button"; b.style.margin = "0 6px 6px 0"; b.onclick = () => { out.textContent = text; b.style.borderColor = "var(--accent)"; sfx.play("click"); }; c.append(b); });
    c.append(out, el("p", "q__hint", s.credit)); wrap.append(c);
  });
  host.append(wrap);
}
/* tap a number on a real photo, then choose what it stands for */
export function photoLabel(host, { src, alt, spots, intro, credit }) {
  injectCSS();
  host.innerHTML = `<p>${intro}</p>`;
  const fig = el("div", null, `<img src="${src}" alt="${alt}" style="width:100%;display:block;border-radius:12px">`); fig.style.position = "relative";
  const panel = el("div"); panel.setAttribute("aria-live", "polite"); panel.style.marginTop = "8px";
  let solved = 0;
  spots.forEach((s, i) => {
    const b = el("button", null, String(i + 1)); b.type = "button";
    b.setAttribute("aria-label", L("Part ", "Parte ") + (i + 1));
    b.style.cssText = `position:absolute;left:${s.x}%;top:${s.y}%;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;border:3px solid #fff;background:#d8423c;color:#fff;font-weight:900;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.6)`;
    b.onclick = () => {
      panel.innerHTML = `<p><strong>${L("Number", "Número")} ${i + 1}: ${s.what}</strong> ${L("In computer security, what is it like?", "En seguridad informática, ¿a qué se parece?")}</p>`;
      shuffle(spots).forEach((o) => {
        const c = el("button", "btn", o.like); c.type = "button"; c.style.margin = "0 6px 6px 0";
        c.onclick = () => {
          if (o === s) { if (b.dataset.ok !== "1") solved++; b.dataset.ok = "1"; b.style.background = "#178a5c"; panel.innerHTML = `<p><strong>${s.like}.</strong> ${s.why}${solved === spots.length ? " " + L("All labelled!", "¡Todo etiquetado!") : ""}</p>`; sfx.play("correct"); }
          else { c.disabled = true; c.textContent = "✕ " + o.like; sfx.play("wrong"); }
        };
        panel.append(c);
      });
    };
    fig.append(b);
  });
  host.append(fig, panel, el("p", "q__hint", credit));
}
export function credit(c) { return `${L("Photo", "Foto")}: ${c[0]}, ${c[1]}, Wikimedia Commons`; }
