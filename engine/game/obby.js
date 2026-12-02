/* Discovery Lab game kit - obby.js  ("Question Climb")
   Format: third-person obby / parkour climb with the quiz INSIDE the action (CLAUDE.md 4 + 23).
   Each question is a hub platform; its answer choices are labelled, colour-AND-letter-coded
   platforms you jump onto. Right: green glow, coin burst, rising-pitch chime, combo. Wrong: a soft
   bonk, the right platform pulses green and a one-line memory hook appears - you always keep
   climbing (no fail state; falling just returns you to the last hub). Ends with a recap, no marks.
   Real CC0 Kenney models (character with idle/walk/jump animations, platforms, coins, flag, clouds).
   Usage: const g = await mountObby(hostEl, { lang, title, questions:[{q, options:[...], answer:0, hook}], onFinish });
          g.destroy();
   Falls back to a calm button quiz when WebGL is unavailable. */
import { loadThree, loadModel, cloneModel, disposeTree } from "./assets.js?v=24";
import { sfx, muteButton } from "./audio.js?v=24";
import { createJuice } from "./juice.js?v=24";
import { createQuality } from "./quality.js?v=24";
import { createController } from "./controller.js?v=24";

const M = new URL("./models/kenney-platformer/", import.meta.url).href;
const COLORS = ["#ff5a5f", "#3ea6ff", "#ffd23f", "#7bd88f"];
const LETTERS = ["A", "B", "C", "D"];
const SP = 12.4, RISE = 0.8;

export async function mountObby(host, opts) {
  const es = String(opts.lang || document.documentElement.lang || "en").startsWith("es");
  const L = (a, b) => (es ? b : a);
  const qs = opts.questions;
  host.innerHTML = "";
  host.style.position = host.style.position || "relative";
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:relative;width:100%;aspect-ratio:16/9;min-height:340px;max-height:78vh;overflow:hidden;border-radius:16px;background:#7ec8ff;font-family:system-ui,sans-serif;color:#fff;";
  host.appendChild(wrap);

  const stats = { score: 0, correct: 0, answered: 0, missed: [], t0: Date.now() };
  const ui = (css, html = "") => { const d = document.createElement("div"); d.style.cssText = css; d.innerHTML = html; wrap.appendChild(d); return d; };
  const chip = "background:rgba(10,20,40,.72);border-radius:12px;padding:8px 12px;text-shadow:0 1px 3px #000;";

  function summary() {
    const secs = Math.round((Date.now() - stats.t0) / 1000);
    const acc = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0;
    const miss = stats.missed.map((m) => `<li><b>${m.q}</b><br><span style="opacity:.85">${m.hook || m.right}</span></li>`).join("");
    const card = ui("position:absolute;inset:0;background:rgba(8,16,36,.88);display:flex;align-items:center;justify-content:center;z-index:50;overflow:auto;padding:14px;",
      `<div style="max-width:560px;width:100%;text-align:center">
        <h2 style="margin:0 0 6px;font-size:28px">${L("You reached the summit!", "¡Llegaste a la cima!")}</h2>
        <p style="margin:0 0 12px;opacity:.9">${L("Score", "Puntos")} <b>${stats.score}</b> · ${L("Accuracy", "Precisión")} <b>${acc}%</b> · ${L("Best streak", "Mejor racha")} <b>${juice.combo.best}</b> · ${secs}s</p>
        ${miss ? `<p style="margin:0 0 4px;font-weight:700">${L("Worth another look:", "Vale la pena repasar:")}</p><ul style="text-align:left;margin:0 0 12px;padding-left:20px;font-size:14px">${miss}</ul>` : `<p>${L("Perfect climb - no misses!", "¡Escalada perfecta, sin fallos!")}</p>`}
        <p style="font-size:12px;opacity:.7;margin:0 0 10px">${L("Bonus round - it adds no marks.", "Ronda extra: no suma notas.")}</p>
        <button id="gk-replay" style="min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#ffd23f;color:#3a2a00;font-weight:800;cursor:pointer">${L("Play again", "Jugar otra vez")}</button>
      </div>`);
    card.querySelector("#gk-replay").onclick = () => { api.destroy(); (opts.replay || (() => mountObby(host, opts)))(); };
    opts.onFinish && opts.onFinish({ score: stats.score, correct: stats.correct, answered: stats.answered, accuracy: acc, bestStreak: juice.combo.best, seconds: secs });
  }

  const hud = ui("position:absolute;left:10px;top:10px;z-index:20;" + chip + "font-weight:800;font-size:15px;");
  const qbox = ui("position:absolute;left:50%;top:10px;transform:translateX(-50%);max-width:min(62%,560px);text-align:center;z-index:20;" + chip + "font-weight:700;font-size:16px;");
  const toast = ui("position:absolute;left:50%;top:19%;transform:translate(-50%,0);max-width:80%;text-align:center;z-index:30;font-weight:800;font-size:20px;pointer-events:none;opacity:0;transition:opacity .25s;" + chip);
  const tools = ui("position:absolute;right:10px;top:10px;z-index:25;display:flex;gap:8px;align-items:center;");
  tools.appendChild(muteButton(es ? "es" : "en"));
  const hint = ui("position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:20;font-size:12px;opacity:.9;" + chip, L("WASD/arrows move · Space jump (twice for a double jump) · Q/E or drag turns the camera", "WASD/flechas mover · Espacio salta (dos veces = doble salto) · Q/E o arrastrar gira la cámara"));
  setTimeout(() => { hint.style.opacity = 0; hint.style.transition = "opacity 1s"; }, 9000);
  let toastT = 0;
  const say = (html, color = "#fff", ms = 2600) => { toast.innerHTML = html; toast.style.color = color; toast.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => (toast.style.opacity = 0), ms); };
  const juiceHost = wrap;
  const juice = createJuice({ host: juiceHost });
  const paintHud = () => { hud.textContent = `${L("Score", "Puntos")} ${stats.score}   ×${juice.combo.multiplier}   ${L("Streak", "Racha")} ${juice.combo.streak}`; };
  paintHud();

  let THREE;
  try {
    THREE = await loadThree();
    const t = document.createElement("canvas");
    if (!(t.getContext("webgl2") || t.getContext("webgl"))) throw new Error("no webgl");
  } catch { return fallbackQuiz(); }

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); } catch { return fallbackQuiz(); }
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
  wrap.insertBefore(renderer.domElement, wrap.firstChild);
  const scene = new THREE.Scene();
  const sky = (() => { const c = document.createElement("canvas"); c.width = 2; c.height = 256; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#3d8bff"); gr.addColorStop(0.6, "#9fd6ff"); gr.addColorStop(1, "#fff1c9"); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; return tx; })();
  scene.background = sky; scene.fog = new THREE.Fog(0xbfe3ff, 30, 95);
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x6b8a4a, 0.85));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.5); sun.position.set(14, 26, 10); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 70 }); sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);
  const quality = createQuality(); quality.apply(renderer, { lights: [sun] });

  const [mChar, mHub, mAns, mCoin, mFlag, mCloud, mGrass] = await Promise.all(
    ["character", "platform-large", "platform-medium", "coin", "flag", "cloud", "grass-small"].map((n) => loadModel(M + n + ".glb")));

  // normalise a model to a footprint, top face at y = 0
  function fit(model, width) {
    const src = cloneModel(model).root; const box = new THREE.Box3().setFromObject(src); const size = box.getSize(new THREE.Vector3());
    const k = width / Math.max(size.x, size.z); const g = new THREE.Group(); src.scale.setScalar(k);
    const b2 = new THREE.Box3().setFromObject(src); src.position.set(-(b2.min.x + b2.max.x) / 2, -b2.max.y, -(b2.min.z + b2.max.z) / 2); g.add(src);
    return { g, hw: ((b2.max.x - b2.min.x) / 2), hd: ((b2.max.z - b2.min.z) / 2) };
  }

  const cols = [], decor = [], coins = [], answerNodes = [];
  const hubX = 0;
  function labelSprite(letter, text, color) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
    g.fillStyle = "rgba(10,20,40,.82)"; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 496, 240, 28) : g.rect(8, 8, 496, 240); g.fill();
    g.lineWidth = 6; g.strokeStyle = color; g.stroke();
    g.fillStyle = color; g.beginPath(); g.arc(64, 128, 42, 0, 7); g.fill();
    g.fillStyle = "#10203a"; g.font = "800 56px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letter, 64, 132);
    g.fillStyle = "#fff"; g.font = "700 34px system-ui"; g.textAlign = "left";
    const words = text.split(" "); const lines = []; let cur = "";
    for (const w of words) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > 380 && cur) { lines.push(cur); cur = w; } else cur = t; }
    lines.push(cur); const ls = lines.slice(0, 3); const y0 = 128 - ((ls.length - 1) * 21);
    ls.forEach((ln, i) => g.fillText(ln, 122, y0 + i * 42));
    const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); sp.scale.set(3.7, 1.85, 1); sp.renderOrder = 10; return sp;
  }
  function ringOn(group, color, r) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 8, 40), new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), emissive: new THREE.Color(color).convertSRGBToLinear(), emissiveIntensity: 0.6, roughness: 0.4 }));
    m.rotation.x = Math.PI / 2; m.position.y = 0.06; group.add(m); return m;
  }

  for (let i = 0; i <= qs.length; i++) {
    const y = i * RISE, z = -i * SP;
    const hub = fit(mHub, 4.2); hub.g.position.set(hubX, y, z); scene.add(hub.g);
    cols.push({ cx: hubX, cz: z, hw: hub.hw, hd: hub.hd, top: y, kind: "hub", q: i });
    for (let s = 0; s < 3; s++) { const gr = cloneModel(mGrass).root; gr.scale.setScalar(1.6); gr.position.set(hubX + (s - 1) * 1.3, y, z + hub.hd * 0.78); scene.add(gr); }
    if (i < qs.length) {
      const n = qs[i].options.length;
      qs[i].options.forEach((txt, k) => {
        const x = (k - (n - 1) / 2) * 4.5, az = z - 6.2;
        const p = fit(mAns, 3.5); p.g.position.set(x, y, az); scene.add(p.g);
        const ring = ringOn(p.g, COLORS[k], Math.min(p.hw, p.hd) * 0.72);
        const lab = labelSprite(LETTERS[k], txt, COLORS[k]); lab.position.set(x, y + 2.4, az); scene.add(lab);
        const col = { cx: x, cz: az, hw: p.hw, hd: p.hd, top: y, kind: "ans", q: i, k, p, ring, lab, done: false, baseY: y };
        cols.push(col); answerNodes.push(col);
      });
      for (let c = 0; c < 3; c++) { const cn = cloneModel(mCoin).root; cn.scale.setScalar(1.2); cn.position.set(hubX + (c - 1) * 1.2, y + 1.1, z - 0.4); scene.add(cn); coins.push({ o: cn, got: false, y: y + 1.1 }); }
    }
  }
  // finish flag
  { const fy = qs.length * RISE, fz = -qs.length * SP; const fl = cloneModel(mFlag).root; fl.scale.setScalar(2.2); fl.position.set(0, fy, fz); scene.add(fl); decor.push({ o: fl, spin: 0.6 }); }
  // clouds + sea
  for (let i = 0; i < 26; i++) { const c = cloneModel(mCloud).root; c.scale.setScalar(2 + Math.random() * 3); c.position.set((Math.random() - 0.5) * 70, -4 + Math.random() * (qs.length * RISE + 14), -Math.random() * (qs.length * SP + 20)); scene.add(c); decor.push({ o: c, drift: 0.15 + Math.random() * 0.3, x0: c.position.x }); }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: new THREE.Color("#2b8fd6").convertSRGBToLinear(), roughness: 0.3, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -22, -qs.length * SP / 2); sea.receiveShadow = true; scene.add(sea);

  const hero = cloneModel(mChar); hero.root.scale.setScalar(1.15); scene.add(hero.root); hero.play("idle");
  const ctl = createController({ THREE, camera, canvas: renderer.domElement, host: wrap, character: hero, colliders: cols, opts: { killY: -20, modelYaw: opts.modelYaw || 0 } });
  const cp = { x: 0, y: 0, z: 0 };
  ctl.respawn(0, 0.01, 0); ctl.snapCamera();

  let curQ = -1, locked = {}, finished = false;
  const showLabels = () => answerNodes.forEach((a) => { a.lab.visible = a.q === curQ; });
  const setQuestion = (i) => { curQ = i; showLabels(); qbox.textContent = i < qs.length ? `${i + 1}/${qs.length}  ${qs[i].q}` : L("Reach the flag!", "¡Llega a la bandera!"); };
  setQuestion(0);

  function flash(col, good) {
    col.flash = { t: 0, good };
  }
  function burst3d(x, y, z, color) {
    juice.burst(wrap.clientWidth / 2, wrap.clientHeight * 0.55, color, 16, quality.settings.particles);
    for (let i = 0; i < 6; i++) { const cn = cloneModel(mCoin).root; cn.scale.setScalar(0.7); cn.position.set(x, y + 1, z); scene.add(cn); decor.push({ o: cn, fly: { vx: (Math.random() - 0.5) * 6, vy: 6 + Math.random() * 4, vz: (Math.random() - 0.5) * 6, life: 1.1 } }); }
  }
  ctl.on.jump = () => sfx.play("click");
  ctl.on.land = (k) => {
    if (finished) return;
    if (k.kind === "hub") {
      if (k.q === qs.length) { finished = true; sfx.play("win"); juice.fovPunch(8, 600); say(L("Summit reached! 🚩", "¡Cima alcanzada! 🚩"), "#ffd23f", 1800); setTimeout(summary, 1700); return; }
      cp.x = k.cx; cp.y = k.top; cp.z = k.cz; setQuestion(k.q); sfx.play("pickup");
    } else if (k.kind === "ans" && !locked[k.q]) {
      locked[k.q] = true; stats.answered++;
      const qq = qs[k.q], right = k.k === qq.answer;
      if (right) {
        const c = juice.combo.hit(); stats.correct++; stats.score += 100 * c.multiplier;
        flash(k, true); burst3d(k.cx, k.top, k.cz, "#7bd88f"); juice.fovPunch(5); juice.pop("+" + 100 * c.multiplier, wrap.clientWidth / 2, wrap.clientHeight * 0.5, "#7CFC9A");
        say(L("Correct!", "¡Correcto!") + (qq.hook ? `<br><span style="font-weight:600;font-size:15px">${qq.hook}</span>` : ""), "#9dffb0");
      } else {
        juice.combo.miss(); stats.missed.push({ q: qq.q, right: qq.options[qq.answer], hook: qq.hook });
        flash(k, false); juice.shake(0.18, 260);
        const rk = answerNodes.find((a) => a.q === k.q && a.k === qq.answer); if (rk) flash(rk, true);
        say(`${L("Not quite - the answer is", "Casi - la respuesta es")} <b>${LETTERS[qq.answer]}: ${qq.options[qq.answer]}</b>` + (qq.hook ? `<br><span style="font-weight:600;font-size:15px">${qq.hook}</span>` : ""), "#ffd9a8", 4200);
      }
      paintHud();
    }
  };
  ctl.on.fall = () => { sfx.play("whoosh"); ctl.respawn(cp.x, cp.y + 0.01, cp.z); say(L("Back to the last hub - keep climbing!", "De vuelta al último punto: ¡sigue subiendo!"), "#fff", 1600); };

  function size() { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.2 ? 72 : 58; camera.updateProjectionMatrix(); }
  size(); const ro = new ResizeObserver(size); ro.observe(wrap);

  let last = performance.now(), raf = 0, alive = true, clock = 0;
  function frame(now) {
    if (!alive) return;
    const dtMs = now - last; last = now; const dt = dtMs / 1000; clock += dt;
    quality.frame(dtMs);
    ctl.update(dt);
    sun.position.set(ctl.pos.x + 14, ctl.pos.y + 26, ctl.pos.z + 10); sun.target.position.copy(ctl.pos);
    for (const c of coins) if (!c.got) { c.o.rotation.y += dt * 3; c.o.position.y = c.y + Math.sin(clock * 3 + c.o.position.x) * 0.12; if (c.o.position.distanceTo(new THREE.Vector3(ctl.pos.x, ctl.pos.y + 0.9, ctl.pos.z)) < 0.9) { c.got = true; c.o.visible = false; sfx.play("pickup"); stats.score += 10; paintHud(); juice.pop("+10", wrap.clientWidth / 2, wrap.clientHeight * 0.45, "#ffd23f"); } }
    for (let i = decor.length - 1; i >= 0; i--) {
      const d = decor[i];
      if (d.spin) d.o.rotation.y += dt * d.spin;
      if (d.drift) d.o.position.x = d.x0 + Math.sin(clock * d.drift) * 4;
      if (d.fly) { d.fly.life -= dt; d.fly.vy -= 18 * dt; d.o.position.x += d.fly.vx * dt; d.o.position.y += d.fly.vy * dt; d.o.position.z += d.fly.vz * dt; d.o.rotation.y += dt * 8; if (d.fly.life <= 0) { scene.remove(d.o); decor.splice(i, 1); } }
    }
    for (const a of answerNodes) if (a.flash) {
      a.flash.t += dt; const k = a.flash.t;
      const col = a.flash.good ? 0x7bd88f : 0xff5a5f;
      a.ring.material.color.setHex(col); a.ring.material.emissive.setHex(col); a.ring.material.emissiveIntensity = 0.6 + Math.abs(Math.sin(k * 6)) * 1.2;
      if (!a.flash.good) a.p.g.position.y = a.baseY - Math.min(0.25, k * 0.5) + Math.sin(k * 30) * Math.max(0, 0.06 - k * 0.1);
      if (k > 4) a.flash = null;
    }
    juice.beforeRender(dtMs); renderer.render(scene, camera); juice.afterRender();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  const api = {
    stats, ctl, scene, camera, quality, cols,
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); disposeTree(scene); renderer.dispose(); host.innerHTML = ""; },
  };
  return api;

  function fallbackQuiz() {
    wrap.style.aspectRatio = "auto"; wrap.style.background = "#14223f"; let i = 0;
    const box = ui("padding:18px;max-width:640px;margin:0 auto;");
    const next = () => {
      if (i >= qs.length) { box.remove(); return summary(); }
      const q = qs[i]; setQuestion(i);
      box.innerHTML = `<p style="font-size:18px;font-weight:700">${q.q}</p>` + q.options.map((o, k) => `<button data-k="${k}" style="display:block;width:100%;min-height:48px;margin:8px 0;border-radius:10px;border:2px solid ${COLORS[k]};background:#0b1530;color:#fff;font-weight:700;text-align:left;padding:0 12px;cursor:pointer">${LETTERS[k]}. ${o}</button>`).join("");
      box.querySelectorAll("button").forEach((b) => (b.onclick = () => {
        const right = +b.dataset.k === q.answer; stats.answered++;
        if (right) { stats.correct++; stats.score += 100 * juice.combo.hit().multiplier; } else { juice.combo.miss(); stats.missed.push({ q: q.q, right: q.options[q.answer], hook: q.hook }); }
        paintHud(); say(right ? L("Correct!", "¡Correcto!") : `${L("The answer is", "La respuesta es")} ${LETTERS[q.answer]}${q.hook ? " - " + q.hook : ""}`, right ? "#9dffb0" : "#ffd9a8", 2200);
        i++; setTimeout(next, 1500);
      }));
    };
    next();
    return { stats, destroy() { host.innerHTML = ""; } };
  }
}
export default mountObby;
