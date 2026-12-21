/* Discovery Lab game kit - common.js
   Shared shell so a NEW mechanic module is mostly just its mechanic (obby/quest-hub/cannon-quiz
   predate this and keep their own copies; do not refactor them).
   const sh = createShell(host, opts, { doneTitle:{en,es}, aspect });   // HUD, toast, mute, summary, fallback quiz
   const st = await stage3d(sh, { fog:[near,far], skyTop:"#4a90ff" });  // renderer/scene/camera/sun/quality, or null (no WebGL)
   fitModel(THREE, model, width, centerY) / labelSprite(THREE, letter, text, color, [w,h]) helpers.
   sh.summary() shows the recap and calls opts.onFinish; sh.onReplay must be set by the mechanic. */
import { loadThree, loadModel, cloneModel, disposeTree } from "./assets.js?v=29";
import { sfx, muteButton } from "./audio.js?v=29";
import { createJuice } from "./juice.js?v=29";
import { createQuality } from "./quality.js?v=29";

export const COLORS = ["#ff5a5f", "#3ea6ff", "#ffd23f", "#7bd88f"];
export const LETTERS = ["A", "B", "C", "D"];
export const MODELS = new URL("./models/kenney-platformer/", import.meta.url).href;
export { loadModel, cloneModel, disposeTree, sfx };

const PACES = [["chill", 0.75], ["normal", 1.35], ["turbo", 1.9]];
const getPaceKey = () => { try { return localStorage.getItem("dl-gk-pace") || "normal"; } catch { return "normal"; } };
export const paceFactor = () => (PACES.find((p) => p[0] === getPaceKey()) || PACES[1])[1];

export function createShell(host, opts, T = {}) {
  const es = String(opts.lang || document.documentElement.lang || "en").startsWith("es");
  const L = (a, b) => (es ? b : a);
  host.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.style.cssText = `position:relative;width:100%;aspect-ratio:${T.aspect || "16/9"};min-height:${(typeof innerWidth !== 'undefined' && innerWidth < 600) ? 'min(68vh,580px)' : '340px'};max-height:76vh;overflow:hidden;border-radius:16px;background:#7ec8ff;font-family:system-ui,sans-serif;color:#fff;`;
  host.appendChild(wrap);
  wrap.style.containerType = "inline-size"; wrap.classList.add("dlgk-wrap");
  if (!document.getElementById("dlgk-narrow-css")) { const st = document.createElement("style"); st.id = "dlgk-narrow-css"; st.textContent = "@container (max-width:560px){.dlgk-hud{font-size:12px!important;padding:6px 9px!important;top:8px!important}.dlgk-tools{top:8px!important;gap:5px!important}.dlgk-tools button{min-height:40px!important;padding:0 9px!important;font-size:12px!important}.dlgk-q{left:8px!important;right:8px!important;top:66px!important;max-width:none!important;transform:none!important;font-size:13px!important;padding:6px 10px!important}.dlgk-clock{left:8px!important;top:54px!important;width:calc(100% - 16px)!important;transform:none!important}.dlgk-twist{top:auto!important;bottom:54px!important;left:8px!important}.dlgk-hint-top{top:auto!important;bottom:100px!important;left:8px!important;right:8px!important;max-width:none!important}.dlgk-hint-l{max-width:44%!important}.dlgk-hint-hide{display:none!important}}"; document.head.appendChild(st); }
  const chip = "background:rgba(10,20,40,.72);border-radius:12px;padding:8px 12px;text-shadow:0 1px 3px #000;";
  const ui = (css, html = "", parent = wrap) => { const d = document.createElement("div"); d.style.cssText = css; d.innerHTML = html; parent.appendChild(d); return d; };
  const juice = createJuice({ host: wrap });
  const stats = { score: 0, correct: 0, answered: 0, missed: [], t0: Date.now() };
  const hud = ui("position:absolute;left:10px;top:10px;z-index:20;" + chip + "font-weight:800;font-size:15px;"); hud.className = "dlgk-hud";
  const qbox = ui("position:absolute;left:50%;top:10px;transform:translateX(-50%);max-width:min(58%,560px);text-align:center;z-index:20;" + chip + "font-weight:700;font-size:16px;"); qbox.className = "dlgk-q";
  const toast = ui("position:absolute;left:50%;top:19%;transform:translate(-50%,0);max-width:80%;text-align:center;z-index:30;font-weight:800;font-size:19px;pointer-events:none;opacity:0;transition:opacity .25s;" + chip);
  const tools = ui("position:absolute;right:10px;top:10px;z-index:25;display:flex;gap:8px;align-items:center;"); tools.className = "dlgk-tools";
  const pb = document.createElement("button"); pb.type = "button";
  pb.style.cssText = "min-height:44px;padding:0 12px;border-radius:999px;border:2px solid #fff;background:rgba(0,0,0,.35);color:#fff;font:800 13px system-ui;cursor:pointer;";
  const PN = { chill: ["Chill", "Tranquilo"], normal: ["Normal", "Normal"], turbo: ["Turbo", "Turbo"] };
  const paintPace = () => { const k = getPaceKey(); pb.textContent = (es ? "Ritmo: " : "Pace: ") + PN[k][es ? 1 : 0]; pb.setAttribute("aria-label", pb.textContent); };
  pb.onclick = () => { const i = PACES.findIndex((p) => p[0] === getPaceKey()); try { localStorage.setItem("dl-gk-pace", PACES[(i + 1) % PACES.length][0]); } catch {} paintPace(); sfx.play("click"); };
  paintPace(); tools.appendChild(pb);
  tools.appendChild(muteButton(es ? "es" : "en"));
  // ---- excitement layer (additive): TWIST of the round, speed-bonus clock (costs bonus points, never health), combo banners ----
  const TWISTS = { double: { en: "Double points!", es: "¡Puntos dobles!", mult: 2 }, speed: { en: "Speed round: bonus x2", es: "Ronda veloz: bono x2", speed: 2 }, fever: { en: "Combo fever!", es: "¡Fiebre de combos!", fever: true } };
  const tw = TWISTS[opts.twist] || null;
  if (tw) ui("position:absolute;left:10px;top:54px;z-index:20;font-size:12px;font-weight:800;color:#ffd23f;" + chip, (es ? "Giro: " : "Twist: ") + (es ? tw.es : tw.en)).className = "dlgk-twist";
  const clockBar = ui("position:absolute;left:50%;top:70px;transform:translateX(-50%);width:min(40%,280px);height:8px;border-radius:6px;background:rgba(0,0,0,.45);overflow:hidden;z-index:20;"); clockBar.className = "dlgk-clock";
  const clockFill = ui("height:100%;width:100%;background:linear-gradient(90deg,#ff7a45,#ffd23f,#7bd88f);transform-origin:left;", "", clockBar);
  let qStart = performance.now(), qFrozen = null;
  const qFrac = () => (qFrozen !== null ? qFrozen : Math.max(0, 1 - (performance.now() - qStart) / (24000 / paceFactor())));
  /* The answers are also listed under the question in full-size text, so they can always be read. */
  const legend = () => {
    const m = /^(\d+)\/\d+\s\s/.exec(qbox.textContent), q = m && (opts.questions || [])[m[1] - 1];
    if (!q || !q.options || q.order || q.match || qbox.querySelector(".dlgk-opts")) return;
    const row = document.createElement("div"); row.className = "dlgk-opts"; row.style.cssText = "display:flex;flex-wrap:wrap;gap:2px 14px;justify-content:center;margin-top:4px;font-size:.85em";
    q.options.forEach((o, k) => { const e = document.createElement("span"); e.textContent = LETTERS[k] + "  " + o; e.style.color = COLORS[k]; row.appendChild(e); });
    qbox.appendChild(row);
  };
  new MutationObserver((list) => { if (list.every((r) => [...r.addedNodes].every((n) => n.className === "dlgk-opts") && r.addedNodes.length)) return; qStart = performance.now(); qFrozen = null; legend(); }).observe(qbox, { childList: true, characterData: true, subtree: true });
  const clockT = setInterval(() => { if (!document.body.contains(wrap)) { clearInterval(clockT); return; } clockFill.style.width = qFrac() * 100 + "%"; }, 100);
  const banner = ui("position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) scale(.6);z-index:35;font:900 46px system-ui,sans-serif;color:#ffd23f;text-shadow:0 3px 0 #b3401a,0 0 18px #ff9a3c;pointer-events:none;opacity:0;transition:opacity .25s,transform .25s;white-space:nowrap;");
  let bT = 0, lastMult = 1;
  const flashBanner = (txt) => { banner.textContent = txt; const red = document.documentElement.dataset.reducedMotion === "on"; banner.style.opacity = 1; banner.style.transform = "translate(-50%,-50%) scale(" + (red ? 1 : 1.15) + ")"; clearTimeout(bT); bT = setTimeout(() => { banner.style.opacity = 0; banner.style.transform = "translate(-50%,-50%) scale(.6)"; }, 1100); };
  let tT = 0;
  const sh = {
    es, L, wrap, ui, chip, juice, stats, qbox, tools, qs: opts.questions, opts, pace: paceFactor,
    paintHud() { hud.textContent = `${L("Score", "Puntos")} ${stats.score}   ×${juice.combo.multiplier}   ${L("Streak", "Racha")} ${juice.combo.streak}`; },
    say(html, color = "#fff", ms = 2600) { toast.innerHTML = html; toast.style.color = color; toast.style.opacity = 1; clearTimeout(tT); tT = setTimeout(() => (toast.style.opacity = 0), ms); },
    /** Grade an answer. Returns {right, q}. Handles score, combo, missed list, juice, toast. */
    grade(qi, picked, goodMsg, qOverride) {
      const q = qOverride || sh.qs[qi], right = picked === q.answer; stats.answered++;
      const hook = q.hook ? `<br><span style="font-weight:600;font-size:15px">${q.hook}</span>` : "";
      if (right) {
        const c = juice.combo.hit(); stats.correct++; let mult = c.multiplier;
        if (tw && tw.fever) { mult = Math.min(5, 1 + Math.ceil(c.streak / 2)); juice.combo.multiplier = mult; }
        const frac = qFrac(); qFrozen = frac; const bonus = Math.round(60 * frac * ((tw && tw.speed) || 1));
        const pts = (100 * mult + bonus) * ((tw && tw.mult) || 1); stats.score += pts; juice.fovPunch(5);
        juice.burst(wrap.clientWidth / 2, wrap.clientHeight * 0.5, "#7bd88f", 16, 1); juice.pop("+" + pts, wrap.clientWidth / 2, wrap.clientHeight * 0.45, "#7CFC9A");
        if (mult > lastMult) flashBanner((mult >= 5 ? (es ? "¡EN LLAMAS! ×" : "ON FIRE! ×") : (es ? "¡COMBO ×" : "COMBO ×")) + mult + "!");
        else if (bonus >= 40) flashBanner(es ? "¡RÁPIDO!" : "LIGHTNING!");
        lastMult = mult;
        sh.say((goodMsg || L("Correct!", "¡Correcto!")) + (bonus > 0 ? ` <span style="color:#ffd23f">+${bonus} ${L("speed bonus", "bono de velocidad")}</span>` : "") + hook, "#9dffb0");
      } else {
        qFrozen = qFrac(); lastMult = 1; juice.combo.miss(); stats.missed.push({ q: q.q, right: q.options[q.answer], hook: q.hook }); juice.shake(0.16, 240);
        sh.say((q.wrongHtml || `${L("Not quite - the answer is", "Casi - la respuesta es")} <b>${LETTERS[q.answer]}: ${q.options[q.answer]}</b>`) + hook, "#ffd9a8", 4800);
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


/* ---- WORLDS: a world is a complete art direction (sky, fog, light colour/angle, model tint, ambient particles,
   answer-sign style). Every game built on stage3d() gets one; Mystery pairs random games with random worlds so
   the same mechanic never looks the same twice. Add a world = add one entry. ---- */
export const WORLDS = {
  meadow:  { sky: ["#4a90ff", "#a9dcff", "#ffe9b8"], fog: [0xc4e6ff, 34, 100], hemi: [0xcfe8ff, 0x6b8a4a, 0.9],  sun: [0xfff0d0, 1.5, [14, 26, 10]],  tint: [1, 1, 1],        exp: 1.0,  label: "plain",     fx: "none" },
  desert:  { sky: ["#e8833a", "#f6c98a", "#fff0c9"], fog: [0xf0cfa0, 30, 90],  hemi: [0xffe0b0, 0xb07a3c, 0.9],  sun: [0xffd29a, 1.8, [-20, 20, 8]],  tint: [1.7, 1.0, 0.35],  exp: 1.05, label: "parchment", fx: "dust" },
  snow:    { sky: ["#7fb3e8", "#d6ebfa", "#ffffff"], fog: [0xe3f0fa, 24, 80],  hemi: [0xeaf4ff, 0xb7c9d8, 1.0],  sun: [0xe8f2ff, 1.3, [10, 24, 12]],  tint: [1.3, 1.15, 1.6], exp: 1.1,  label: "stone",     fx: "snow" },
  volcano: { sky: ["#2b0a0a", "#8a1f12", "#ff7a2a"], fog: [0x4a1208, 22, 70],  hemi: [0xff9060, 0x301008, 0.55], sun: [0xff8a3a, 1.4, [-12, 18, 10]], tint: [2.2, 0.55, 0.35],  exp: 1.0,  label: "stone",     fx: "embers" },
  space:   { sky: ["#02030a", "#0a0f2a", "#1a1450"], fog: [0x0a0f2a, 40, 120], hemi: [0x8090ff, 0x201040, 0.5],  sun: [0xcfe0ff, 1.6, [16, 24, 8]],   tint: [0.9, 0.6, 1.7], exp: 1.0,  label: "neon",      fx: "stars" },
  candy:   { sky: ["#ff9ed1", "#ffd1ea", "#fff3c9"], fog: [0xffd6ec, 30, 90],  hemi: [0xffe6f6, 0xc78bd9, 1.0],  sun: [0xfff0f8, 1.4, [12, 24, 10]],  tint: [2.0, 0.7, 1.8],  exp: 1.05, label: "sign",      fx: "sparkles" },
  night:   { sky: ["#050914", "#0b1230", "#18214a"], fog: [0x0a1030, 20, 60],  hemi: [0x5060b0, 0x101830, 0.35], sun: [0x9fb4ff, 0.5, [-10, 22, 10]], tint: [0.55, 0.65, 1.3],  exp: 1.0,  label: "neon",      fx: "fireflies" },
  sunset:  { sky: ["#3a1c71", "#d76d77", "#ffaf7b"], fog: [0xe7a58f, 30, 95],  hemi: [0xffc9a0, 0x704060, 0.8],  sun: [0xffb070, 1.7, [-18, 12, 12]], tint: [1.9, 0.8, 0.7], exp: 1.05, label: "sign",      fx: "none" },
  forest:  { sky: ["#1f6b3a", "#8fd08a", "#f3f0b8"], fog: [0xb8e0a8, 26, 80],  hemi: [0xd5f0c8, 0x3f6b3a, 0.85], sun: [0xfff2c0, 1.4, [12, 24, 10]],  tint: [0.5, 0.95, 0.55],  exp: 1.0,  label: "sign",      fx: "fireflies" },
  autumn:  { sky: ["#8a4b1e", "#e9a35c", "#fff0c9"], fog: [0xf0c89a, 28, 85],  hemi: [0xffe2b8, 0x8a5a2a, 0.9],  sun: [0xffd9a0, 1.5, [14, 22, 10]],  tint: [2.0, 0.9, 0.3], exp: 1.05, label: "parchment", fx: "leaves" },
  ocean:   { sky: ["#0e9f9a", "#86e3d6", "#f6ffd9"], fog: [0xc0f0e0, 34, 95],  hemi: [0xd8fff4, 0x2a8a8a, 0.95], sun: [0xfff6d0, 1.5, [12, 26, 10]],  tint: [0.4, 1.1, 1.5],  exp: 1.05, label: "plain",     fx: "none" },
};
export const worldIds = Object.keys(WORLDS);
let LABEL_STYLE = "plain";
const STYLES = {
  plain:     { bg: "rgba(10,20,40,.86)", border: null, text: "#ffffff", glow: 0 },
  sign:      { bg: "#8b5a2b", border: "#4a2f12", text: "#fff3d0", glow: 0 },
  parchment: { bg: "#f3e3b8", border: "#7a5a2a", text: "#3a2a10", glow: 0 },
  stone:     { bg: "#1f2937", border: "#9ca3af", text: "#ffffff", glow: 0 },
  neon:      { bg: "rgba(4,6,22,.92)", border: null, text: "#ffffff", glow: 18 },
};
function softDot(THREE) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }


/* ---- SET DRESSING: floating islets around the play area carrying props from a CC0 Kenney pack that depends on the world
   (city buildings and trees, camp tents and trucks, ruins and flying critters). Fire-and-forget, never blocks the game. ---- */
const PACKS = {
  city: { dir: "kenney-city/", files: ["building-small-a", "building-small-b", "building-small-c", "building-small-d", "building-garage", "grass-trees", "grass-trees-tall", "road-straight-lightposts", "pavement-fountain"], size: [7, 9] },
  camp: { dir: "kenney-racing/", files: ["decoration-forest", "decoration-tents", "vehicle-truck-red", "vehicle-truck-green", "vehicle-truck-yellow", "vehicle-truck-purple", "vehicle-motorcycle"], size: [6, 9] },
  ruins: { dir: "kenney-fps/", files: ["wall-high", "wall-low", "enemy-flying", "wall-low"], size: [5, 7] },
};
const WORLD_PACK = { night: "city", meadow: "city", snow: "city", candy: "city", sunset: "camp", desert: "camp", forest: "camp", autumn: "camp", ocean: "camp", volcano: "ruins", space: "ruins" };
const KIT = new URL("./models/", import.meta.url).href;
async function dressWorld(st, world, o) {
  const pk = PACKS[WORLD_PACK[world]]; if (!pk) return;
  const THREE = st.THREE, [cx, cz] = o.center || [0, -3], baseY = o.y || 0, n = o.count || 8;
  const isl = await loadModel(MODELS + "platform-grass-large-round.glb");
  const models = await Promise.all(pk.files.map((f) => loadModel(KIT + pk.dir + f + ".glb")));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, r = (o.inner || 30) + Math.random() * 14, y = baseY + (Math.random() - 0.5) * 6 - 2;
    const g = new THREE.Group(); g.position.set(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
    const base = fitModel(THREE, isl, 12 + Math.random() * 4); g.add(base);
    const m = models[Math.floor(Math.random() * models.length)], prop = fitModel(THREE, m, pk.size[0] + Math.random() * (pk.size[1] - pk.size[0]));
    const hh = new THREE.Box3().setFromObject(prop).getSize(new THREE.Vector3()).y; prop.position.y = hh; prop.rotation.y = Math.random() * 6.28; g.add(prop);
    st.scene.add(g); st.decor.push({ o: g, bob: 0.5 + Math.random() * 0.5, ph: Math.random() * 6.28, y0: y });
  }
}

/** Renderer + scene + sky + lights + quality + a WORLD. Returns null when WebGL is unavailable.
    o.world (id from WORLDS) wins over the older o.skyTop/skyMid/skyLow/fog options (kept for older callers). */
export async function stage3d(sh, o = {}) {
  let THREE;
  try { THREE = await loadThree(); const t = document.createElement("canvas"); if (!(t.getContext("webgl2") || t.getContext("webgl"))) return null; } catch { return null; }
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return null; }
  const W = WORLDS[o.world] || null; LABEL_STYLE = W ? W.label : "plain";
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = W ? W.exp : 1;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
  sh.wrap.insertBefore(renderer.domElement, sh.wrap.firstChild);
  const scene = new THREE.Scene();
  const sk = W ? W.sky : [o.skyTop || "#4a90ff", o.skyMid || "#a9dcff", o.skyLow || "#ffe9b8"];
  const c = document.createElement("canvas"); c.width = 2; c.height = 256; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, sk[0]); gr.addColorStop(0.6, sk[1]); gr.addColorStop(1, sk[2]); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const sky = new THREE.CanvasTexture(c); sky.encoding = THREE.sRGBEncoding; scene.background = sky;
  const f = W ? [W.fog[1], W.fog[2]] : (o.fog || [34, 100]); scene.fog = new THREE.Fog(W ? W.fog[0] : (o.fogColor || 0xc4e6ff), f[0], f[1]);
  const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 250);
  const hemi = new THREE.HemisphereLight(W ? W.hemi[0] : 0xcfe8ff, W ? W.hemi[1] : 0x6b8a4a, W ? W.hemi[2] : 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(W ? W.sun[0] : 0xfff0d0, W ? W.sun[1] : 1.5, 0); const sp = W ? W.sun[2] : [14, 26, 10]; sun.position.set(sp[0], sp[1], sp[2]); sun.castShadow = true;
  sun.userData.dir = sp;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -0.0005; scene.add(sun, sun.target);
  const quality = createQuality(); quality.apply(renderer, { lights: [sun] });
  // world tint: every textured (Kenney) material added to the scene is cloned and multiplied by the world colour
  const tintRGB = W ? W.tint : [1, 1, 1];
  const skin = (obj) => { if (!W || (tintRGB[0] === 1 && tintRGB[1] === 1 && tintRGB[2] === 1)) return obj; obj.traverse((m) => { if (m.isMesh && m.material && !Array.isArray(m.material) && !m.userData.skinned) { const mt = m.material, emi = mt.emissive ? mt.emissive.getHex() : 0; const ok = mt.map || (mt.type === "MeshStandardMaterial" && !emi && !mt.transparent); if (ok) { m.material = mt.clone(); if (mt.map) m.material.color.setRGB(tintRGB[0], tintRGB[1], tintRGB[2]); else m.material.color.multiply(new THREE.Color(tintRGB[0], tintRGB[1], tintRGB[2])); m.userData.skinned = true; } } }); return obj; };
  const rawAdd = scene.add.bind(scene); scene.add = (...objs) => { objs.forEach(skin); return rawAdd(...objs); };
  const size = () => { const w = sh.wrap.clientWidth, h = sh.wrap.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.2 ? 72 : 58; camera.updateProjectionMatrix(); };
  size(); const ro = new ResizeObserver(size); ro.observe(sh.wrap);
  // ambient particles for the world (snow, embers, fireflies, dust, stars, sparkles, leaves)
  let fx = null; const fxType = W ? W.fx : "none";
  if (fxType !== "none") {
    const n = fxType === "stars" ? 420 : 160, pos = new Float32Array(n * 3), vel = [];
    for (let i = 0; i < n; i++) { if (fxType === "stars") { const a = Math.random() * 6.28, b = Math.random() * 1.4 - 0.2, r = 110; pos[i * 3] = Math.cos(a) * Math.cos(b) * r; pos[i * 3 + 1] = Math.sin(b) * r + 20; pos[i * 3 + 2] = Math.sin(a) * Math.cos(b) * r - 20; } else { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 24; pos[i * 3 + 2] = (Math.random() - 0.5) * 60 - 6; } vel.push([(Math.random() - 0.5), Math.random(), (Math.random() - 0.5)]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const col = { snow: 0xffffff, embers: 0xff7a2a, fireflies: 0xe8ff7a, dust: 0xf3d9a0, stars: 0xffffff, sparkles: 0xffffff, leaves: 0xd9822b }[fxType];
    const size0 = { snow: 0.35, embers: 0.3, fireflies: 0.45, dust: 0.3, stars: 1.6, sparkles: 0.4, leaves: 0.5 }[fxType];
    const mat = new THREE.PointsMaterial({ color: col, size: size0, map: softDot(THREE), transparent: true, depthWrite: false, opacity: 0.9, blending: fxType === "embers" || fxType === "fireflies" || fxType === "sparkles" ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true, fog: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; rawAdd(pts); fx = { pts, pos, vel, n, type: fxType, mat };
  }
  const st = { THREE, renderer, scene, camera, sun, hemi, quality, size, ro, decor: [], world: o.world || null, skin,
    dispose() { ro.disconnect(); disposeTree(scene); renderer.dispose(); },
    /** Clouds drifting in the sky, cheap life. */
    clouds(model, n = 22, spread = [80, 14, 60], base = [0, 2, -10]) {
      for (let i = 0; i < n; i++) { const cl = cloneModel(model).root; cl.scale.setScalar(2 + Math.random() * 3); cl.position.set(base[0] + (Math.random() - 0.5) * spread[0], base[1] + Math.random() * spread[1], base[2] - Math.random() * spread[2]); scene.add(cl); st.decor.push({ o: cl, drift: 0.12 + Math.random() * 0.3, x0: cl.position.x }); }
    },
    coinBurst(model, pos, n = 6) { for (let i = 0; i < n; i++) { const cn = cloneModel(model).root; cn.scale.setScalar(0.75); cn.position.copy(pos); scene.add(cn); st.decor.push({ o: cn, fly: { vx: (Math.random() - .5) * 6, vy: 5 + Math.random() * 4, vz: (Math.random() - .5) * 6, life: 1.1 } }); } },
    tickDecor(dt, clock) {
      for (let i = st.decor.length - 1; i >= 0; i--) { const d = st.decor[i]; if (d.drift) d.o.position.x = d.x0 + Math.sin(clock * d.drift) * 4; if (d.bob) d.o.position.y = d.y0 + Math.sin(clock * d.bob + d.ph) * 0.7; if (d.fly) { d.fly.life -= dt; d.fly.vy -= 18 * dt; d.o.position.x += d.fly.vx * dt; d.o.position.y += d.fly.vy * dt; d.o.position.z += d.fly.vz * dt; d.o.rotation.y += dt * 8; if (d.fly.life <= 0) { scene.remove(d.o); st.decor.splice(i, 1); } } }
      if (fx && document.documentElement.dataset.reducedMotion !== "on") {
        const { pos, vel, n, type } = fx, cx = camera.position.x, cz = camera.position.z;
        if (type === "stars") { fx.mat.opacity = 0.7 + Math.sin(clock * 2) * 0.2; }
        else { for (let i = 0; i < n; i++) { const v = vel[i], k = i * 3;
          if (type === "snow") { pos[k] += Math.sin(clock + i) * 0.4 * dt; pos[k + 1] -= (1.5 + v[1]) * dt; }
          else if (type === "embers") { pos[k] += v[0] * 0.8 * dt; pos[k + 1] += (1.2 + v[1] * 2) * dt; }
          else if (type === "fireflies") { pos[k] += Math.sin(clock * 0.7 + i) * 0.8 * dt; pos[k + 1] += Math.cos(clock * 0.9 + i) * 0.5 * dt; pos[k + 2] += Math.sin(clock * 0.5 + i * 2) * 0.6 * dt; }
          else if (type === "dust") { pos[k] += (1.5 + v[0]) * dt; pos[k + 1] += Math.sin(clock + i) * 0.1 * dt; }
          else if (type === "leaves") { pos[k] += (0.8 + v[0]) * dt; pos[k + 1] -= (0.9 + v[1]) * dt; pos[k + 2] += Math.sin(clock + i) * 0.5 * dt; }
          else if (type === "sparkles") { pos[k + 1] += Math.sin(clock * 2 + i) * 0.3 * dt; }
          if (pos[k + 1] < 0) pos[k + 1] = 24; if (pos[k + 1] > 25) pos[k + 1] = 0.2; if (pos[k] > cx + 32) pos[k] = cx - 32; if (pos[k] < cx - 32) pos[k] = cx + 32; if (pos[k + 2] > cz + 20) pos[k + 2] = cz - 44; if (pos[k + 2] < cz - 44) pos[k + 2] = cz + 20; }
          fx.pts.geometry.attributes.position.needsUpdate = true; if (type === "fireflies" || type === "sparkles") fx.mat.opacity = 0.55 + Math.sin(clock * 3) * 0.35; }
      }
    },
    render(dtMs) { sh.juice.beforeRender(dtMs); const restore = declutter(THREE, scene, camera); renderer.render(scene, camera); restore(); sh.juice.afterRender(); },
  };
  if (o.dress) { dressWorld(st, o.world, o.dress).catch(() => {}); }
  return st;
}

export function fitModel(THREE, model, width, centerY = false) {
  const src = cloneModel(model).root, box = new THREE.Box3().setFromObject(src), size = box.getSize(new THREE.Vector3());
  const k = width / Math.max(size.x, size.z), g = new THREE.Group(); src.scale.setScalar(k);
  const b2 = new THREE.Box3().setFromObject(src), cy = centerY ? (b2.min.y + b2.max.y) / 2 : b2.max.y;
  src.position.set(-(b2.min.x + b2.max.x) / 2, -cy, -(b2.min.z + b2.max.z) / 2); g.add(src); return g;
}

/* Answer signs never cover each other: if any two visible signs overlap on screen, all shrink together. */
function declutter(THREE, scene, camera) {
  const list = [], v = new THREE.Vector3(), shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  camera.updateMatrixWorld(); scene.updateMatrixWorld();
  scene.traverse((o) => { if (!o.isSprite || !o.userData.base || !shown(o)) return; o.getWorldPosition(v); v.applyMatrix4(camera.matrixWorldInverse); if (v.z >= -0.5) return; const d = -v.z, t = Math.tan(camera.fov * Math.PI / 360); v.applyMatrix4(camera.projectionMatrix); list.push({ o, x: v.x * camera.aspect, y: v.y, w: o.scale.x / (2 * d * t), h: o.scale.y / (2 * d * t), sx: o.scale.x, sy: o.scale.y }); });
  let f = 1;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; f = Math.min(f, Math.max(Math.abs(a.x - b.x) / ((a.w + b.w) * 1.03), Math.abs(a.y - b.y) / ((a.h + b.h) * 1.03))); }
  if (f >= 1) return () => {};
  f = Math.max(0.55, f); list.forEach((s) => s.o.scale.set(s.sx * f, s.sy * f, 1));
  return () => list.forEach((s) => s.o.scale.set(s.sx, s.sy, 1));
}

/* Draws an answer inside a 512x256 sign: every line must fit the width, long single words shrink or break. */
export function fitText(g, text, fam = "system-ui", max = 62, x = 122, maxW = 366, maxH = 216, min = 28) {
  let fs = max, lines = [];
  for (; ; fs -= 2) {
    g.font = "800 " + fs + "px " + fam; lines = []; let cur = "";
    for (let w of String(text).split(" ")) {
      if (fs <= min) while (g.measureText(w).width > maxW && w.length > 1) { let n = w.length - 1; while (n > 1 && g.measureText(w.slice(0, n)).width > maxW) n--; if (cur) { lines.push(cur); cur = ""; } lines.push(w.slice(0, n)); w = w.slice(n); }
      const t = cur ? cur + " " + w : w; if (cur && g.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
    }
    lines.push(cur);
    if (fs <= min || (lines.length * fs * 1.12 <= maxH && lines.every((l) => g.measureText(l).width <= maxW))) break;
  }
  const lh = fs * 1.12, y0 = 128 - (lines.length - 1) * lh / 2; lines.forEach((l, i) => g.fillText(l, x, y0 + i * lh, maxW));
}

export function labelSprite(THREE, letter, text, color, scale = [3.6, 1.8]) {
  const S = STYLES[LABEL_STYLE] || STYLES.plain;
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = S.bg; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 496, 240, 28) : g.rect(8, 8, 496, 240); g.fill();
  g.lineWidth = 6; g.strokeStyle = S.border || color; if (S.glow) { g.shadowColor = color; g.shadowBlur = S.glow; } g.stroke(); g.shadowBlur = 0;
  if (LABEL_STYLE === "sign") { g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 2; for (let y = 40; y < 240; y += 34) { g.beginPath(); g.moveTo(24, y); g.lineTo(488, y + 4); g.stroke(); } }
  g.fillStyle = color; g.beginPath(); g.arc(64, 128, 42, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = "#10203a"; g.stroke(); g.fillStyle = "#10203a"; g.font = "800 56px system-ui"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letter, 64, 132);
  g.fillStyle = S.text; g.textAlign = "left"; if (S.glow) { g.shadowColor = color; g.shadowBlur = 10; }
  fitText(g, text, LABEL_STYLE === "parchment" ? "Georgia, serif" : "system-ui", 62);
  const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false })); const LS = 1.35, sc = [scale[0] * LS, scale[1] * LS]; sp.scale.set(sc[0], sc[1], 1); sp.userData.base = sc; sp.renderOrder = 10; return sp;
}
