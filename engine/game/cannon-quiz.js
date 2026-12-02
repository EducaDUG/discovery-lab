/* Discovery Lab game kit - cannon-quiz.js  ("Crate Cannon")
   Format: aim-and-fire with REAL rigid-body physics (vendored cannon-es). No avatar: you operate a
   cannon. Each question shows answer crates on pedestals; set Aim, Angle and Power (sliders or
   keys) and fire - the first crate the ball touches is your answer and it really gets knocked
   about. A dotted preview arc shows the projectile path (gravity is a parameter, so a physics
   lesson can change it). Right: coins, chime, combo. Wrong: soft bonk, right crate pulses, memory
   hook. A shot that hits nothing is "Missed - try again" (unlimited, no penalty). Bonus only, no marks.
   Keys: Left/Right aim - Up/Down angle - Q/E power - Space or Enter fire.
   Usage: const g = await mountCrateCannon(hostEl, { lang, questions:[{q,options,answer,hook}], gravity, onFinish });
   Falls back to a calm button quiz without WebGL. */
import { loadThree, loadModel, cloneModel, disposeTree } from "./assets.js?v=24";
import { sfx, muteButton } from "./audio.js?v=24";
import { createJuice } from "./juice.js?v=24";
import { createQuality } from "./quality.js?v=24";
import { createPhysics } from "./physics.js?v=24";

const M = new URL("./models/kenney-platformer/", import.meta.url).href;
const COLORS = ["#ff5a5f", "#3ea6ff", "#ffd23f", "#7bd88f"];
const LETTERS = ["A", "B", "C", "D"];
const PED_Y = 1.1, TARGET_Z = -13;

export async function mountCrateCannon(host, opts) {
  const es = String(opts.lang || document.documentElement.lang || "en").startsWith("es");
  const L = (a, b) => (es ? b : a);
  const qs = opts.questions, G = opts.gravity || 9.81;
  host.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;width:100%;aspect-ratio:16/9;min-height:340px;max-height:74vh;overflow:hidden;border-radius:16px;background:#7ec8ff;font-family:system-ui,sans-serif;color:#fff;";
  host.appendChild(wrap);
  const stats = { score: 0, correct: 0, answered: 0, shots: 0, missed: [], t0: Date.now() };
  const ui = (css, html = "", parent = wrap) => { const d = document.createElement("div"); d.style.cssText = css; d.innerHTML = html; parent.appendChild(d); return d; };
  const chip = "background:rgba(10,20,40,.72);border-radius:12px;padding:8px 12px;text-shadow:0 1px 3px #000;";
  const juice = createJuice({ host: wrap });
  const hud = ui("position:absolute;left:10px;top:10px;z-index:20;" + chip + "font-weight:800;font-size:15px;");
  const qbox = ui("position:absolute;left:50%;top:10px;transform:translateX(-50%);max-width:min(58%,560px);text-align:center;z-index:20;" + chip + "font-weight:700;font-size:16px;");
  const toast = ui("position:absolute;left:50%;top:19%;transform:translate(-50%,0);max-width:80%;text-align:center;z-index:30;font-weight:800;font-size:19px;pointer-events:none;opacity:0;transition:opacity .25s;" + chip);
  const tools = ui("position:absolute;right:10px;top:10px;z-index:25;display:flex;gap:8px;align-items:center;");
  tools.appendChild(muteButton(es ? "es" : "en"));
  let toastT = 0, qi = -1, shotOpen = false, alive = true;
  const say = (html, color = "#fff", ms = 2600) => { toast.innerHTML = html; toast.style.color = color; toast.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => (toast.style.opacity = 0), ms); };
  const paintHud = () => { hud.textContent = `${L("Score", "Puntos")} ${stats.score}   ×${juice.combo.multiplier}   ${L("Streak", "Racha")} ${juice.combo.streak}`; };
  paintHud();

  // controls panel (real inputs: keyboard, mouse and touch operable)
  const panel = ui("position:absolute;left:0;right:0;bottom:0;z-index:22;display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:center;padding:8px 10px;background:linear-gradient(transparent,rgba(8,16,36,.85));");
  const mkSlider = (id, label, min, max, val, step, unit) => {
    const w = ui("display:flex;flex-direction:column;font-size:12px;font-weight:700;min-width:120px;", `<label for="${id}" style="display:flex;justify-content:space-between;gap:6px"><span>${label}</span><output id="${id}-o">${val}${unit}</output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}" style="width:100%;min-height:28px">`, panel);
    return w.querySelector("input");
  };
  const sYaw = mkSlider("gk-yaw", L("Aim", "Dirección"), -30, 30, 0, 1, "°");
  const sAng = mkSlider("gk-ang", L("Angle", "Ángulo"), 10, 75, 40, 1, "°");
  const sPow = mkSlider("gk-pow", L("Power", "Potencia"), 6, 24, 14, 0.5, " m/s");
  const fireBtn = document.createElement("button"); fireBtn.type = "button";
  fireBtn.style.cssText = "min-height:48px;padding:0 22px;border:0;border-radius:12px;background:#ffd23f;color:#3a2a00;font:800 17px system-ui;cursor:pointer;";
  fireBtn.textContent = L("FIRE!", "¡FUEGO!"); panel.appendChild(fireBtn);
  const upd = (s, unit) => { const o = panel.querySelector("#" + s.id + "-o"); o.textContent = s.value + unit; };

  function summary() {
    const secs = Math.round((Date.now() - stats.t0) / 1000), acc = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0;
    const miss = stats.missed.map((m) => `<li><b>${m.q}</b><br><span style="opacity:.85">${m.hook || m.right}</span></li>`).join("");
    const card = ui("position:absolute;inset:0;background:rgba(8,16,36,.9);display:flex;align-items:center;justify-content:center;z-index:50;overflow:auto;padding:14px;",
      `<div style="max-width:560px;width:100%;text-align:center"><h2 style="margin:0 0 6px;font-size:28px">${L("Sharpshooter!", "¡Gran puntería!")}</h2>
      <p style="margin:0 0 12px;opacity:.9">${L("Score", "Puntos")} <b>${stats.score}</b> · ${L("Accuracy", "Precisión")} <b>${acc}%</b> · ${L("Best streak", "Mejor racha")} <b>${juice.combo.best}</b> · ${L("Shots", "Disparos")} ${stats.shots} · ${secs}s</p>
      ${miss ? `<p style="margin:0 0 4px;font-weight:700">${L("Worth another look:", "Vale la pena repasar:")}</p><ul style="text-align:left;margin:0 0 12px;padding-left:20px;font-size:14px">${miss}</ul>` : `<p>${L("Perfect aim - no misses!", "¡Puntería perfecta, sin fallos!")}</p>`}
      <p style="font-size:12px;opacity:.7;margin:0 0 10px">${L("Bonus round - it adds no marks.", "Ronda extra: no suma notas.")}</p>
      <button id="gk-replay" style="min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#ffd23f;color:#3a2a00;font-weight:800;cursor:pointer">${L("Play again", "Jugar otra vez")}</button></div>`);
    card.querySelector("#gk-replay").onclick = () => { api.destroy(); (opts.replay || (() => mountCrateCannon(host, opts)))(); };
    opts.onFinish && opts.onFinish({ score: stats.score, correct: stats.correct, answered: stats.answered, accuracy: acc, bestStreak: juice.combo.best, seconds: secs });
  }

  let THREE;
  try { THREE = await loadThree(); const t = document.createElement("canvas"); if (!(t.getContext("webgl2") || t.getContext("webgl"))) throw 0; } catch { return fallbackQuiz(); }
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return fallbackQuiz(); }
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
  wrap.insertBefore(renderer.domElement, wrap.firstChild);
  const scene = new THREE.Scene();
  const sky = (() => { const c = document.createElement("canvas"); c.width = 2; c.height = 256; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#3a7dff"); gr.addColorStop(0.55, "#9fd6ff"); gr.addColorStop(1, "#ffe6b0"); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; return tx; })();
  scene.background = sky; scene.fog = new THREE.Fog(0xbfe3ff, 30, 90);
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 200);
  camera.position.set(0, 7.2, 17); camera.lookAt(0, 2.6, -4);
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x6b8a4a, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.6); sun.position.set(10, 22, 12); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 }); sun.shadow.bias = -0.0005; scene.add(sun);
  const quality = createQuality(); quality.apply(renderer, { lights: [sun] });

  const [mChar, mBrick, mPed, mCoin, mIsland, mCloud, mGrass] = await Promise.all(["character", "brick", "platform-medium", "coin", "platform-grass-large-round", "cloud", "grass"].map((n) => loadModel(M + n + ".glb")));
  function fit(model, width, center) {
    const src = cloneModel(model).root, box = new THREE.Box3().setFromObject(src), size = box.getSize(new THREE.Vector3());
    const k = width / Math.max(size.x, size.z), g = new THREE.Group(); src.scale.setScalar(k);
    const b2 = new THREE.Box3().setFromObject(src), cy = center ? (b2.min.y + b2.max.y) / 2 : b2.max.y;
    src.position.set(-(b2.min.x + b2.max.x) / 2, -cy, -(b2.min.z + b2.max.z) / 2); g.add(src); g.userData.h = (b2.max.y - b2.min.y); return g;
  }
  function label(letter, text, color) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
    g.fillStyle = "rgba(10,20,40,.85)"; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 496, 240, 28) : g.rect(8, 8, 496, 240); g.fill(); g.lineWidth = 6; g.strokeStyle = color; g.stroke();
    g.fillStyle = color; g.beginPath(); g.arc(64, 128, 42, 0, 7); g.fill(); g.fillStyle = "#10203a"; g.font = "800 56px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letter, 64, 132);
    g.fillStyle = "#fff"; g.font = "700 34px system-ui"; g.textAlign = "left";
    const words = text.split(" "), lines = []; let cur = ""; for (const w of words) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > 380 && cur) { lines.push(cur); cur = w; } else cur = t; } lines.push(cur);
    const ls = lines.slice(0, 3), y0 = 128 - (ls.length - 1) * 21; ls.forEach((ln, i) => g.fillText(ln, 122, y0 + i * 42));
    const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); sp.scale.set(5.2, 2.6, 1); sp.renderOrder = 10; return sp;
  }

  const phys = await createPhysics({ gravity: -G }); phys.floor(0);
  const CANNON = phys.CANNON;
  const island = fit(mIsland, 46); island.position.set(0, 0, -4); scene.add(island);
  const decor = [];
  for (let i = 0; i < 26; i++) { const c = cloneModel(mCloud).root; c.scale.setScalar(2 + Math.random() * 3); c.position.set((Math.random() - 0.5) * 90, 6 + Math.random() * 14, -10 - Math.random() * 50); scene.add(c); decor.push({ o: c, drift: 0.1 + Math.random() * 0.25, x0: c.position.x }); }
  for (let i = 0; i < 24; i++) { const gr = cloneModel(mGrass).root; gr.scale.setScalar(1.3 + Math.random()); gr.position.set((Math.random() - 0.5) * 30, 0, -2 + (Math.random() - 0.5) * 22); scene.add(gr); }

  // the cannon (PBR primitives) at the camera end, plus the hero cheering beside it
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a4660, metalness: 0.8, roughness: 0.35 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.7 });
  const cannon = new THREE.Group(); cannon.position.set(0, 0, 6);
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 2.6), wood); base.position.y = 0.25; base.castShadow = true; cannon.add(base);
  [-1.2, 1.2].forEach((x) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 24), wood); w.rotation.z = Math.PI / 2; w.position.set(x, 0.6, 0); w.castShadow = true; cannon.add(w); });
  const barrelPivot = new THREE.Group(); barrelPivot.position.y = 1.0; cannon.add(barrelPivot);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 2.6, 28), metal); barrel.rotation.x = Math.PI / 2; barrel.position.z = -1.2; barrel.castShadow = true; barrelPivot.add(barrel);
  scene.add(cannon);
  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.2); hero.root.position.set(-3, 0, 6.5); hero.root.rotation.y = Math.PI * 0.9; scene.add(hero.root); hero.play("idle");
  let heroT = 0;

  const ballMat = new THREE.MeshStandardMaterial({ color: 0x22262e, metalness: 0.9, roughness: 0.25 });
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), ballMat); ballMesh.castShadow = true; ballMesh.visible = false; scene.add(ballMesh);
  const ball = new CANNON.Body({ mass: 4, shape: new CANNON.Sphere(0.4), material: new CANNON.Material("ball") });
  ball.linearDamping = 0.01;
  // dotted preview arc
  const dots = []; const dotGeo = new THREE.SphereGeometry(0.1, 8, 6), dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 28; i++) { const d = new THREE.Mesh(dotGeo, dotMat); scene.add(d); dots.push(d); }

  const aimVec = () => {
    const yaw = (+sYaw.value * Math.PI) / 180, ang = (+sAng.value * Math.PI) / 180, v = +sPow.value;
    return { dir: new THREE.Vector3(Math.sin(yaw) * Math.cos(ang), Math.sin(ang), -Math.cos(yaw) * Math.cos(ang)), v };
  };
  const muzzle = () => { const { dir } = aimVec(); return new THREE.Vector3(cannon.position.x, cannon.position.y + 1.0, cannon.position.z).addScaledVector(dir, 2.4); };
  function aimUpdate() {
    upd(sYaw, "°"); upd(sAng, "°"); upd(sPow, " m/s");
    const { dir, v } = aimVec(); barrelPivot.rotation.set(0, 0, 0);
    barrelPivot.rotation.y = -((+sYaw.value * Math.PI) / 180); barrelPivot.rotation.x = (+sAng.value * Math.PI) / 180;
    const p0 = muzzle(); const vel = dir.clone().multiplyScalar(v);
    dots.forEach((d, i) => { const t = i * 0.085; d.position.set(p0.x + vel.x * t, p0.y + vel.y * t - 0.5 * G * t * t, p0.z + vel.z * t); d.visible = !shotOpen && d.position.y > 0.1; });
  }
  [sYaw, sAng, sPow].forEach((s) => s.addEventListener("input", aimUpdate));

  let crates = [], peds = [], labels = [], shot = null;
  function clearTargets() {
    crates.forEach((c) => { phys.remove(c.body); scene.remove(c.g); }); peds.forEach((p) => { phys.world.removeBody(p.body); scene.remove(p.g); }); labels.forEach((l) => scene.remove(l));
    crates = []; peds = []; labels = [];
  }
  function build(i) {
    clearTargets(); const q = qs[i], n = q.options.length, gap = 4.2;
    q.options.forEach((txt, k) => {
      const x = (k - (n - 1) / 2) * gap;
      const pg = fit(mPed, 3, false); pg.position.set(x, PED_Y, TARGET_Z); scene.add(pg);
      const pb = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(1.4, PED_Y / 2, 1.4)) }); pb.position.set(x, PED_Y / 2, TARGET_Z); phys.world.addBody(pb); peds.push({ g: pg, body: pb });
      const cg = fit(mBrick, 1.7, true); cg.position.set(x, PED_Y + 0.85, TARGET_Z); scene.add(cg);
      const cb = phys.box(cg, { size: [1.7, 1.7, 1.7], mass: 1.5, position: cg.position }); cb.userData = { k }; cb.linearDamping = 0.1; cb.angularDamping = 0.2; crates.push({ g: cg, body: cb, k, glow: 0 });
      const lab = label(LETTERS[k], txt, COLORS[k]); lab.position.set(x, PED_Y + 3.8, TARGET_Z); scene.add(lab); labels.push(lab);
    });
    qbox.textContent = `${i + 1}/${qs.length}  ${q.q}`; shotOpen = false; aimUpdate();
  }

  function firedHit(k, body) {
    if (!shot || shot.done) return; shot.done = true; shotOpen = false;
    const q = qs[qi], right = k === q.answer; stats.answered++; sfx.play("thud"); juice.shake(0.22, 260);
    if (right) {
      const c = juice.combo.hit(); stats.correct++; stats.score += 100 * c.multiplier; juice.fovPunch(5);
      juice.burst(wrap.clientWidth / 2, wrap.clientHeight * 0.4, "#7bd88f", 16, quality.settings.particles); juice.pop("+" + 100 * c.multiplier, wrap.clientWidth / 2, wrap.clientHeight * 0.35, "#7CFC9A");
      say(L("Bullseye!", "¡Diana!") + (q.hook ? `<br><span style="font-weight:600;font-size:15px">${q.hook}</span>` : ""), "#9dffb0");
      for (let i = 0; i < 6; i++) { const cn = cloneModel(mCoin).root; cn.scale.setScalar(0.8); cn.position.copy(body.position); scene.add(cn); decor.push({ o: cn, fly: { vx: (Math.random() - .5) * 6, vy: 5 + Math.random() * 4, vz: (Math.random() - .5) * 6, life: 1.1 } }); }
      hero.play("jump"); heroT = 1.4;
    } else {
      juice.combo.miss(); stats.missed.push({ q: q.q, right: q.options[q.answer], hook: q.hook });
      const rc = crates.find((c) => c.k === q.answer); if (rc) rc.glow = 3.5;
      say(`${L("Not quite - the answer is", "Casi - la respuesta es")} <b>${LETTERS[q.answer]}: ${q.options[q.answer]}</b>` + (q.hook ? `<br><span style="font-weight:600;font-size:15px">${q.hook}</span>` : ""), "#ffd9a8", 4200);
    }
    paintHud(); lockUI(true);
    const wait = right ? 2300 : 4200;
    setTimeout(() => { if (!alive) return; retire(); if (qi + 1 >= qs.length) { sfx.play("win"); say(L("All targets done!", "¡Todos los blancos!"), "#ffd23f", 1500); setTimeout(() => alive && summary(), 1500); } else { qi++; build(qi); lockUI(false); } }, wait);
  }
  function retire() { if (shot) { try { phys.world.removeBody(ball); } catch {} ballMesh.visible = false; shot = null; } }
  function lockUI(v) { fireBtn.disabled = v; fireBtn.style.opacity = v ? 0.5 : 1; }
  function shoot() {
    if (shot || !alive || fireBtn.disabled) return;
    const { dir, v } = aimVec(), p0 = muzzle(); stats.shots++; sfx.play("whoosh"); juice.shake(0.12, 160);
    ball.position.set(p0.x, p0.y, p0.z); ball.velocity.set(dir.x * v, dir.y * v, dir.z * v); ball.angularVelocity.set(0, 0, 0);
    phys.world.addBody(ball); ballMesh.visible = true; shot = { t0: Date.now(), done: false }; shotOpen = true; dots.forEach((d) => (d.visible = false));
    const onC = (e) => { const k = e.body.userData && e.body.userData.k; if (k !== undefined && shot && !shot.done) { ball.removeEventListener("collide", onC); firedHit(k, e.body); } };
    ball.addEventListener("collide", onC); shot.off = () => ball.removeEventListener("collide", onC);
  }
  fireBtn.addEventListener("click", shoot);
  const miss = setInterval(() => { // wall-clock miss detection (no rAF dependence)
    if (!shot || shot.done) return; const slow = ball.position.y < 0.6 && ball.velocity.length() < 1.5;
    if (slow || Date.now() - shot.t0 > 7000 || ball.position.z < TARGET_Z - 12) { shot.off && shot.off(); retire(); shotOpen = false; sfx.play("wrong"); say(L("Missed - adjust and try again!", "¡Fallaste! Ajusta e inténtalo otra vez."), "#fff", 1800); aimUpdate(); }
  }, 120);
  const kd = (e) => {
    const tg = e.target && e.target.tagName;
    if (tg === "TEXTAREA" || tg === "SELECT") return;
    const onRange = tg === "INPUT";
    const bump = (s, d) => { s.value = Math.max(+s.min, Math.min(+s.max, +s.value + d)); aimUpdate(); };
    if (e.code === "Space" || e.code === "Enter") { if (tg === "BUTTON") return; e.preventDefault(); shoot(); return; }
    if (onRange) return; // arrows adjust the focused slider natively
    if (e.code === "ArrowLeft") { bump(sYaw, -1); e.preventDefault(); } else if (e.code === "ArrowRight") { bump(sYaw, 1); e.preventDefault(); }
    else if (e.code === "ArrowUp") { bump(sAng, 1); e.preventDefault(); } else if (e.code === "ArrowDown") { bump(sAng, -1); e.preventDefault(); }
    else if (e.code === "KeyE") bump(sPow, 0.5); else if (e.code === "KeyQ") bump(sPow, -0.5);
  };
  addEventListener("keydown", kd);

  function size() { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.2 ? 70 : 55; camera.updateProjectionMatrix(); }
  size(); const ro = new ResizeObserver(size); ro.observe(wrap);

  let last = performance.now(), raf = 0, clock = 0;
  function tick(dtMs) {
    const dt = Math.min(dtMs, 50) / 1000; clock += dt; quality.frame(dtMs); phys.step(dt); hero.update(dt);
    if (heroT > 0) { heroT -= dt; if (heroT <= 0) hero.play("idle"); }
    if (shot) ballMesh.position.copy(ball.position);
    crates.forEach((c) => { if (c.glow > 0) { c.glow -= dt; c.g.scale.setScalar(1 + Math.abs(Math.sin(clock * 8)) * 0.18); } });
    for (let i = decor.length - 1; i >= 0; i--) { const d = decor[i]; if (d.drift) d.o.position.x = d.x0 + Math.sin(clock * d.drift) * 4; if (d.fly) { d.fly.life -= dt; d.fly.vy -= 18 * dt; d.o.position.x += d.fly.vx * dt; d.o.position.y += d.fly.vy * dt; d.o.position.z += d.fly.vz * dt; d.o.rotation.y += dt * 8; if (d.fly.life <= 0) { scene.remove(d.o); decor.splice(i, 1); } } }
    const fx = shot ? Math.max(-3, Math.min(3, ball.position.x * 0.3)) : 0; camera.position.x += (fx - camera.position.x) * Math.min(1, dt * 3);
  }
  function frame(now) { if (!alive) return; const dtMs = now - last; last = now; tick(dtMs); juice.beforeRender(dtMs); renderer.render(scene, camera); juice.afterRender(); raf = requestAnimationFrame(frame); }
  qi = 0; build(0); raf = requestAnimationFrame(frame);
  say(L("Set Aim, Angle and Power, then FIRE! The dotted line shows your shot.", "Ajusta dirección, ángulo y potencia y ¡FUEGO! La línea punteada muestra tu tiro."), "#fff", 5000);

  const api = { tick, stats, scene, camera, quality, phys, ball, sliders: { sYaw, sAng, sPow }, shoot, aimUpdate, get crates() { return crates; },
    destroy() { alive = false; clearInterval(miss); cancelAnimationFrame(raf); removeEventListener("keydown", kd); ro.disconnect(); disposeTree(scene); renderer.dispose(); host.innerHTML = ""; } };
  return api;

  function fallbackQuiz() {
    wrap.style.aspectRatio = "auto"; wrap.style.background = "#14223f"; panel.remove(); let i = 0;
    const box = ui("padding:18px;max-width:640px;margin:0 auto;");
    const next = () => {
      if (i >= qs.length) { box.remove(); return summary(); }
      const q = qs[i]; qbox.textContent = `${i + 1}/${qs.length}`;
      box.innerHTML = `<p style="font-size:18px;font-weight:700">${q.q}</p>` + q.options.map((o, k) => `<button data-k="${k}" style="display:block;width:100%;min-height:48px;margin:8px 0;border-radius:10px;border:2px solid ${COLORS[k]};background:#0b1530;color:#fff;font-weight:700;text-align:left;padding:0 12px;cursor:pointer">${LETTERS[k]}. ${o}</button>`).join("");
      box.querySelectorAll("button").forEach((b) => (b.onclick = () => {
        const right = +b.dataset.k === q.answer; stats.answered++;
        if (right) { stats.correct++; stats.score += 100 * juice.combo.hit().multiplier; } else { juice.combo.miss(); stats.missed.push({ q: q.q, right: q.options[q.answer], hook: q.hook }); }
        paintHud(); say(right ? L("Bullseye!", "¡Diana!") : `${L("The answer is", "La respuesta es")} ${LETTERS[q.answer]}${q.hook ? " - " + q.hook : ""}`, right ? "#9dffb0" : "#ffd9a8", 2200); i++; setTimeout(next, 1500);
      }));
    };
    next(); return { stats, destroy() { host.innerHTML = ""; } };
  }
}
export default mountCrateCannon;
