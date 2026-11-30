/* Discovery Lab game kit - common.js
   Shared shell so a NEW mechanic module is mostly just its mechanic (obby/quest-hub/cannon-quiz
   predate this and keep their own copies; do not refactor them).
   const sh = createShell(host, opts, { doneTitle:{en,es}, aspect });   // HUD, toast, mute, summary, fallback quiz
   const st = await stage3d(sh, { fog:[near,far], skyTop:"#4a90ff" });  // renderer/scene/camera/sun/quality, or null (no WebGL)
   fitModel(THREE, model, width, centerY) / labelSprite(THREE, letter, text, color, [w,h]) helpers.
   sh.summary() shows the recap and calls opts.onFinish; sh.onReplay must be set by the mechanic. */
import { loadThree, loadModel, cloneModel, disposeTree } from "./assets.js?v=1";
import { sfx, muteButton } from "./audio.js?v=1";
import { createJuice } from "./juice.js?v=1";
import { createQuality } from "./quality.js?v=1";

export const COLORS = ["#ff5a5f", "#3ea6ff", "#ffd23f", "#7bd88f"];
export const LETTERS = ["A", "B", "C", "D"];
export const MODELS = new URL("./models/kenney-platformer/", import.meta.url).href;
export { loadModel, cloneModel, disposeTree, sfx };

export function createShell(host, opts, T = {}) {
  const es = String(opts.lang || document.documentElement.lang || "en").startsWith("es");
  const L = (a, b) => (es ? b : a);
  host.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.style.cssText = `position:relative;width:100%;aspect-ratio:${T.aspect || "16/9"};min-height:340px;max-height:76vh;overflow:hidden;border-radius:16px;background:#7ec8ff;font-family:system-ui,sans-serif;color:#fff;`;
  host.appendChild(wrap);
  const chip = "background:rgba(10,20,40,.72);border-radius:12px;padding:8px 12px;text-shadow:0 1px 3px #000;";
  const ui = (css, html = "", parent = wrap) => { const d = document.createElement("div"); d.style.cssText = css; d.innerHTML = html; parent.appendChild(d); return d; };
  const juice = createJuice({ host: wrap });
  const stats = { score: 0, correct: 0, answered: 0, missed: [], t0: Date.now() };
  const hud = ui("position:absolute;left:10px;top:10px;z-index:20;" + chip + "font-weight:800;font-size:15px;");
  const qbox = ui("position:absolute;left:50%;top:10px;transform:translateX(-50%);max-width:min(58%,560px);text-align:center;z-index:20;" + chip + "font-weight:700;font-size:16px;");
  const toast = ui("position:absolute;left:50%;top:19%;transform:translate(-50%,0);max-width:80%;text-align:center;z-index:30;font-weight:800;font-size:19px;pointer-events:none;opacity:0;transition:opacity .25s;" + chip);
  const tools = ui("position:absolute;right:10px;top:10px;z-index:25;display:flex;gap:8px;align-items:center;");
  tools.appendChild(muteButton(es ? "es" : "en"));
  let tT = 0;
  const sh = {
    es, L, wrap, ui, chip, juice, stats, qbox, tools, qs: opts.questions, opts,
    paintHud() { hud.textContent = `${L("Score", "Puntos")} ${stats.score}   ×${juice.combo.multiplier}   ${L("Streak", "Racha")} ${juice.combo.streak}`; },
    say(html, color = "#fff", ms = 2600) { toast.innerHTML = html; toast.style.color = color; toast.style.opacity = 1; clearTimeout(tT); tT = setTimeout(() => (toast.style.opacity = 0), ms); },
    /** Grade an answer. Returns {right, q}. Handles score, combo, missed list, juice, toast. */
    grade(qi, picked, goodMsg) {
      const q = sh.qs[qi], right = picked === q.answer; stats.answered++;
      const hook = q.hook ? `<br><span style="font-weight:600;font-size:15px">${q.hook}</span>` : "";
      if (right) {
        const c = juice.combo.hit(); stats.correct++; stats.score += 100 * c.multiplier; juice.fovPunch(5);
        juice.burst(wrap.clientWidth / 2, wrap.clientHeight * 0.5, "#7bd88f", 16, 1); juice.pop("+" + 100 * c.multiplier, wrap.clientWidth / 2, wrap.clientHeight * 0.45, "#7CFC9A");
        sh.say((goodMsg || L("Correct!", "¡Correcto!")) + hook, "#9dffb0");
      } else {
        juice.combo.miss(); stats.missed.push({ q: q.q, right: q.options[q.answer], hook: q.hook }); juice.shake(0.16, 240);
        sh.say(`${L("Not quite - the answer is", "Casi - la respuesta es")} <b>${LETTERS[q.answer]}: ${q.options[q.answer]}</b>${hook}`, "#ffd9a8", 4200);
      }
      sh.paintHud(); return { right, q };
    },
    summary() {
      const secs = Math.round((Date.now() - stats.t0) / 1000), acc = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0;
      const miss = stats.missed.map((m) => `<li><b>${m.q}</b><br><span style="opacity:.85">${m.hook || m.right}</span></li>`).join("");
      const dt = T.doneTitle || { en: "Round complete!", es: "¡Ronda completa!" };
      const card = ui("position:absolute;inset:0;background:rgba(8,16,36,.9);display:flex;align-items:center;justify-content:center;z-index:50;overflow:auto;padding:14px;",
        `<div style="max-width:560px;width:100%;text-align:center"><h2 style="margin:0 0 6px;font-size:28px">${L(dt.en, dt.es)}</h2>
        <p style="margin:0 0 12px;opacity:.9">${L("Score", "Puntos")} <b>${stats.score}</b> · ${L("Accuracy", "Precisión")} <b>${acc}%</b> · ${L("Best streak", "Mejor racha")} <b>${juice.combo.best}</b> · ${secs}s</p>
        ${miss ? `<p style="margin:0 0 4px;font-weight:700">${L("Worth another look:", "Vale la pena repasar:")}</p><ul style="text-align:left;margin:0 0 12px;padding-left:20px;font-size:14px">${miss}</ul>` : `<p>${L("Perfect - no misses!", "¡Perfecto, sin fallos!")}</p>`}
        <p style="font-size:12px;opacity:.7;margin:0 0 10px">${L("Bonus round - it adds no marks.", "Ronda extra: no suma notas.")}</p>
        <button id="gk-replay" style="min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#ffd23f;color:#3a2a00;font-weight:800;cursor:pointer">${L("Play again", "Jugar otra vez")}</button></div>`);
      card.querySelector("#gk-replay").onclick = () => sh.onReplay && sh.onReplay();
      opts.onFinish && opts.onFinish({ score: stats.score, correct: stats.correct, answered: stats.answered, accuracy: acc, bestStreak: juice.combo.best, seconds: secs });
    },
    fallbackQuiz() {
      wrap.style.aspectRatio = "auto"; wrap.style.background = "#14223f"; let i = 0;
      const box = ui("padding:18px;max-width:640px;margin:0 auto;");
      const next = () => {
        if (i >= sh.qs.length) { box.remove(); return sh.summary(); }
        const q = sh.qs[i]; qbox.textContent = `${i + 1}/${sh.qs.length}`;
        box.innerHTML = `<p style="font-size:18px;font-weight:700">${q.q}</p>` + q.options.map((o, k) => `<button data-k="${k}" style="display:block;width:100%;min-height:48px;margin:8px 0;border-radius:10px;border:2px solid ${COLORS[k]};background:#0b1530;color:#fff;font-weight:700;text-align:left;padding:0 12px;cursor:pointer">${LETTERS[k]}. ${o}</button>`).join("");
        box.querySelectorAll("button").forEach((b) => (b.onclick = () => { sh.grade(i, +b.dataset.k); i++; setTimeout(next, 1600); }));
      };
      next(); return { stats, destroy() { host.innerHTML = ""; } };
    },
  };
  sh.paintHud();
  return sh;
}

/** Renderer + scene + sky + lights + quality. Returns null when WebGL is unavailable. */
export async function stage3d(sh, o = {}) {
  let THREE;
  try { THREE = await loadThree(); const t = document.createElement("canvas"); if (!(t.getContext("webgl2") || t.getContext("webgl"))) return null; } catch { return null; }
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return null; }
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
  sh.wrap.insertBefore(renderer.domElement, sh.wrap.firstChild);
  const scene = new THREE.Scene();
  const c = document.createElement("canvas"); c.width = 2; c.height = 256; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, o.skyTop || "#4a90ff"); gr.addColorStop(0.6, o.skyMid || "#a9dcff"); gr.addColorStop(1, o.skyLow || "#ffe9b8"); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const sky = new THREE.CanvasTexture(c); sky.encoding = THREE.sRGBEncoding; scene.background = sky;
  const f = o.fog || [34, 100]; scene.fog = new THREE.Fog(o.fogColor || 0xc4e6ff, f[0], f[1]);
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 250);
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x6b8a4a, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.5); sun.position.set(14, 26, 10); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -0.0005; scene.add(sun, sun.target);
  const quality = createQuality(); quality.apply(renderer, { lights: [sun] });
  const size = () => { const w = sh.wrap.clientWidth, h = sh.wrap.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.2 ? 72 : 58; camera.updateProjectionMatrix(); };
  size(); const ro = new ResizeObserver(size); ro.observe(sh.wrap);
  const st = { THREE, renderer, scene, camera, sun, quality, size, ro, decor: [],
    dispose() { ro.disconnect(); disposeTree(scene); renderer.dispose(); },
    /** Clouds drifting in the sky, cheap life. */
    clouds(model, n = 22, spread = [80, 14, 60], base = [0, 2, -10]) {
      for (let i = 0; i < n; i++) { const cl = cloneModel(model).root; cl.scale.setScalar(2 + Math.random() * 3); cl.position.set(base[0] + (Math.random() - 0.5) * spread[0], base[1] + Math.random() * spread[1], base[2] - Math.random() * spread[2]); scene.add(cl); st.decor.push({ o: cl, drift: 0.12 + Math.random() * 0.3, x0: cl.position.x }); }
    },
    coinBurst(model, pos, n = 6) { for (let i = 0; i < n; i++) { const cn = cloneModel(model).root; cn.scale.setScalar(0.75); cn.position.copy(pos); scene.add(cn); st.decor.push({ o: cn, fly: { vx: (Math.random() - .5) * 6, vy: 5 + Math.random() * 4, vz: (Math.random() - .5) * 6, life: 1.1 } }); } },
    tickDecor(dt, clock) {
      for (let i = st.decor.length - 1; i >= 0; i--) { const d = st.decor[i]; if (d.drift) d.o.position.x = d.x0 + Math.sin(clock * d.drift) * 4; if (d.fly) { d.fly.life -= dt; d.fly.vy -= 18 * dt; d.o.position.x += d.fly.vx * dt; d.o.position.y += d.fly.vy * dt; d.o.position.z += d.fly.vz * dt; d.o.rotation.y += dt * 8; if (d.fly.life <= 0) { scene.remove(d.o); st.decor.splice(i, 1); } } }
    },
    render(dtMs) { sh.juice.beforeRender(dtMs); renderer.render(scene, camera); sh.juice.afterRender(); },
  };
  return st;
}

export function fitModel(THREE, model, width, centerY = false) {
  const src = cloneModel(model).root, box = new THREE.Box3().setFromObject(src), size = box.getSize(new THREE.Vector3());
  const k = width / Math.max(size.x, size.z), g = new THREE.Group(); src.scale.setScalar(k);
  const b2 = new THREE.Box3().setFromObject(src), cy = centerY ? (b2.min.y + b2.max.y) / 2 : b2.max.y;
  src.position.set(-(b2.min.x + b2.max.x) / 2, -cy, -(b2.min.z + b2.max.z) / 2); g.add(src); return g;
}

export function labelSprite(THREE, letter, text, color, scale = [3.6, 1.8]) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "rgba(10,20,40,.86)"; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 496, 240, 28) : g.rect(8, 8, 496, 240); g.fill(); g.lineWidth = 6; g.strokeStyle = color; g.stroke();
  g.fillStyle = color; g.beginPath(); g.arc(64, 128, 42, 0, 7); g.fill(); g.fillStyle = "#10203a"; g.font = "800 56px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letter, 64, 132);
  g.fillStyle = "#fff"; g.font = "700 34px system-ui"; g.textAlign = "left";
  const words = text.split(" "), lines = []; let cur = ""; for (const w of words) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > 380 && cur) { lines.push(cur); cur = w; } else cur = t; } lines.push(cur);
  const ls = lines.slice(0, 3), y0 = 128 - (ls.length - 1) * 21; ls.forEach((ln, i) => g.fillText(ln, 122, y0 + i * 42));
  const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); sp.scale.set(scale[0], scale[1], 1); sp.userData.base = scale; sp.renderOrder = 10; return sp;
}
