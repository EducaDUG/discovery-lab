// Drive a whale: a hyper-real 3D ocean (vendored Three.js) where the student picks a whale,
// picks an ocean region and swims through real-shaped profiles of temperature, salinity, oxygen,
// light, pressure and sound speed. Feeding uses the supplied classroom models.
// Game state never depends on the 3D layer; if WebGL is missing a depth-slider explorer is used.
import { REGIONS, WHALES, readings, gradient, inThermocline, preyLayer, echoMs, fmt, photicDepth, tempC, salinity, oxygen, lightPct, soundSpeed } from "./ocean.mjs?v=1";
import { expectedPrey } from "./models.mjs?v=1";

const TAU = Math.PI * 2;
const sat = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const hash = (i, k = 0) => { const s = Math.sin(i * 14.815 + k * 381.618 + 5.72) * 9273.413; return s - Math.floor(s); };
let threeP = null;
const loadThree = url => {
  if (window.THREE) return Promise.resolve(window.THREE);
  return threeP || (threeP = new Promise((res, rej) => { const s = document.createElement("script"); s.src = url; s.onload = () => window.THREE ? res(window.THREE) : rej(new Error("no THREE")); s.onerror = () => rej(new Error("three failed")); document.head.appendChild(s); }));
};
const webgl = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } };

const ARENA = 1300;                 // half-width in metres
const FLOOR = 1500;                 // open-ocean floor depth
const SPEED = { blue: [11, 22], humpback: [10, 21], sperm: [9, 19], orca: [15, 30] };
const BREATH = { blue: 130, humpback: 120, sperm: 240, orca: 110 };   // game seconds of breath-hold
const KIND_COL = { krill: "#ff9b7a", herring: "#cfe6ff", salmon: "#ff7b6b", squid: "#d7b0ff" };

export function mountDrive({ stage, panel, st, L, THREEURL, api, sfx, muteButton, reduced, hooks }) {
  const D = st.drive;                        // persisted: whale, region, rows, goals, fed, regions
  let disposed = false, three = null, raf = 0;
  const regionOf = () => REGIONS[D.region];
  const $ = h => { const d = document.createElement("div"); d.innerHTML = h.trim(); return d.firstElementChild; };
  const WN = { blue: L("Blue whale", "Ballena azul"), humpback: L("Humpback whale", "Ballena jorobada"), sperm: L("Sperm whale", "Cachalote"), orca: L("Orca", "Orca") };
  const RN = { tropical: L("Tropical", "Tropical"), temperate: L("Temperate", "Templada"), polar: L("Polar", "Polar") };
  const ACT = {
    blue: L("Lunge-feed on krill (Space)", "Embestida sobre el krill (Espacio)"),
    humpback: L("Blow a bubble net (Q), then lunge (Space)", "Red de burbujas (Q) y embestida (Espacio)"),
    sperm: L("Send a click (Q), follow the echo, bite a squid (Space)", "Envía un clic (Q), sigue el eco y atrapa un calamar (Espacio)"),
    orca: L("Chase a salmon and bite it (Space)", "Persigue un salmón y atrápalo (Espacio)")
  };
  D.rows ??= []; D.goals ??= {}; D.fed ??= 0; D.regions ??= {}; D.whalesUsed ??= {}; D.whale ??= ""; D.region ??= "temperate";

  /* ------------------------------------------------------------------ panel */
  panel.innerHTML = `
    <div class="ob-headrow"><img class="ob-av" src="art/portraits/blue.jpg" alt=""><div><div class="ob-kicker">${L("Mission", "Misión")} 6 / 6</div><h3>${L("Drive a whale", "Conduce una ballena")}</h3></div></div>
    <p>${L("Pick a whale and an ocean, then swim through it. Watch how temperature, light, pressure, oxygen and the speed of sound change with depth, and find where your whale's food is.", "Elige una ballena y un océano y nada por él. Observa cómo cambian la temperatura, la luz, la presión, el oxígeno y la velocidad del sonido con la profundidad, y encuentra dónde está la comida de tu ballena.")}</p>
    <div class="ob-label">${L("1 · Choose your whale", "1 · Elige tu ballena")}</div>
    <div class="dr-whales" role="group">${Object.keys(WHALES).map(k => `<button type="button" class="dr-wcard" data-w="${k}" aria-pressed="false"><img src="art/portraits/${k}.jpg" alt=""><span>${WN[k]}</span></button>`).join("")}</div>
    <div class="ob-label">${L("2 · Choose an ocean", "2 · Elige un océano")}</div>
    <div class="ob-row" role="group">${Object.keys(REGIONS).map(k => `<button type="button" class="ob-btn" data-r="${k}" aria-pressed="false">${RN[k]}</button>`).join("")}</div>
    <div class="ob-goal" id="dr-g1" data-g="d1"><i></i><span>${L("Log readings at 3 depths at least 50 m apart", "Anota lecturas a 3 profundidades separadas al menos 50 m")}</span></div>
    <div class="ob-goal" id="dr-g2" data-g="d2"><i></i><span>${L("Log a reading inside the thermocline, where temperature falls fastest", "Anota una lectura dentro de la termoclina, donde la temperatura baja más deprisa")}</span></div>
    <div class="ob-goal" id="dr-g3" data-g="d3"><i></i><span id="dr-g3t"></span></div>
    <div class="ob-goal" id="dr-g4" data-g="d4"><i></i><span>${L("Log a reading in two different oceans", "Anota una lectura en dos océanos distintos")}</span></div>
    <div class="ob-label">${L("Live readings", "Lecturas en vivo")}<span class="dr-q"></span></div>
    <div class="ob-read" id="dr-read"></div>
    <div class="ob-row"><button type="button" class="ob-btn ob-btn--go" id="dr-log">${L("Log reading (E)", "Anotar lectura (E)")}</button></div>
    <div class="ob-label">${L("Your depth profile", "Tu perfil de profundidad")}</div>
    <div class="ob-row" id="dr-vars" role="group"></div>
    <svg id="dr-prof" class="dr-prof" viewBox="0 0 300 220" role="img" aria-label="${L("Depth profile of the readings you logged", "Perfil de profundidad de las lecturas anotadas")}"></svg>
    <p class="ob-label" id="dr-tip"></p>`;
  const byId = id => panel.querySelector("#" + id);
  const VARS = [
    { k: "temp", n: () => L("Temperature °C", "Temperatura °C"), i: 2, f: z => tempC(regionOf(), z), c: "#ff946a" },
    { k: "sal", n: () => L("Salinity", "Salinidad"), i: 3, f: z => salinity(regionOf(), z), c: "#71f4c0" },
    { k: "o2", n: () => L("Oxygen mL/L", "Oxígeno mL/L"), i: 4, f: z => oxygen(regionOf(), z), c: "#9fb4ff" },
    { k: "light", n: () => L("Light %", "Luz %"), i: 5, f: z => lightPct(regionOf(), z), c: "#ffd070" },
    { k: "sound", n: () => L("Sound m/s", "Sonido m/s"), i: 6, f: z => { const r = regionOf(); return soundSpeed(tempC(r, z), salinity(r, z), z); }, c: "#62e7f4" }
  ];
  D.pv ??= "temp";
  byId("dr-vars").innerHTML = VARS.map(v => `<button type="button" class="ob-btn" data-v="${v.k}" aria-pressed="${D.pv === v.k}" style="min-height:40px;flex:1 1 5rem;font-size:.78rem">${v.n()}</button>`).join("");
  byId("dr-g3t").textContent = L("Feed like your whale 3 times", "Come como tu ballena 3 veces");

  const goalDone = (k, ok) => { byId("dr-g" + k.slice(1))?.classList.toggle("done", !!ok); };
  const refreshGoals = () => { ["d1", "d2", "d3", "d4"].forEach(k => goalDone(k, D.goals[k])); };
  function checkGoals() {
    const rows = D.rows, depths = rows.map(r => r[1]).sort((a, b) => a - b);
    let spread = 0; for (let i = 0; i < depths.length; i++) for (let j = i + 1; j < depths.length; j++) for (let k = j + 1; k < depths.length; k++) if (depths[k] - depths[i] >= 100 && depths[j] - depths[i] >= 50 && depths[k] - depths[j] >= 50) spread = 1;
    D.goals.d1 = D.goals.d1 || !!spread;
    D.goals.d3 = D.goals.d3 || D.fed >= 3;
    D.goals.d4 = D.goals.d4 || Object.keys(D.regions).length >= 2;
    refreshGoals();
    if (["d1", "d2", "d3", "d4"].every(k => D.goals[k])) hooks.complete();
  }

  /* ---------------------------------------------------------------- profile graph */
  function drawProfile() {
    const v = VARS.find(x => x.k === D.pv), r = regionOf(), svg = byId("dr-prof"), W = 300, H = 220, pl = 34, pt = 14, pb = 12;
    const mine = D.rows.filter(x => x[0] === D.region);
    const zmax = 1500, py = z => pt + z / zmax * (H - pt - pb);
    const vals = []; for (let z = 0; z <= zmax; z += 50) vals.push(v.f(z));
    mine.forEach(x => vals.push(x[v.i]));
    const lo = Math.min(...vals), hi = Math.max(...vals), span = (hi - lo) || 1, px = val => pl + (val - lo) / span * (W - pl - 12);
    const ghost = mine.length >= 3 ? `<polyline fill="none" stroke="${v.c}" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 3" points="${vals.slice(0, 31).map((q, i) => px(q).toFixed(1) + "," + py(i * 50).toFixed(1)).join(" ")}"/>` : "";
    const sorted = [...mine].sort((a, b) => a[1] - b[1]);
    const line = sorted.length > 1 ? `<polyline fill="none" stroke="${v.c}" stroke-width="2" points="${sorted.map(x => px(x[v.i]).toFixed(1) + "," + py(x[1]).toFixed(1)).join(" ")}"/>` : "";
    const dots = sorted.map(x => `<circle cx="${px(x[v.i]).toFixed(1)}" cy="${py(x[1]).toFixed(1)}" r="4.5" fill="#ffd27a" stroke="#04122b"/>`).join("");
    const now = D.live ? `<circle cx="${px(v.f(D.live.depth)).toFixed(1)}" cy="${py(D.live.depth).toFixed(1)}" r="6" fill="none" stroke="#fff" stroke-width="2"/>` : "";
    let ticks = ""; for (let z = 0; z <= 1500; z += 500) ticks += `<text x="${pl - 4}" y="${py(z) + 3}" font-size="10" fill="#9fc3ea" text-anchor="end">${z}</text><line x1="${pl}" x2="${W - 6}" y1="${py(z)}" y2="${py(z)}" stroke="#18385a"/>`;
    svg.innerHTML = `${ticks}<line x1="${pl}" y1="${pt}" x2="${pl}" y2="${H - pb}" stroke="#4c78a8"/>${ghost}${line}${dots}${now}
      <text x="${W / 2}" y="9" font-size="10.5" fill="#cfe4fb" text-anchor="middle">${v.n()} → ${L("depth (m) downwards", "profundidad (m) hacia abajo")}</text>
      <text x="${pl}" y="${H - 1}" font-size="9.5" fill="#9fc3ea">${fmt(lo, 1)}</text><text x="${W - 8}" y="${H - 1}" font-size="9.5" fill="#9fc3ea" text-anchor="end">${fmt(hi, 1)}</text>`;
    byId("dr-tip").textContent = mine.length < 3 ? L("Log at least 3 readings in this ocean to see your profile and the model curve (dashed).", "Anota al menos 3 lecturas en este océano para ver tu perfil y la curva del modelo (a trazos).") : L("Your points follow the model curve. Look for where the line bends fastest: that is the thermocline for temperature.", "Tus puntos siguen la curva del modelo. Busca dónde se curva más deprisa la línea: esa es la termoclina en la temperatura.");
  }
  panel.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { D.pv = b.dataset.v; panel.querySelectorAll("[data-v]").forEach(x => x.setAttribute("aria-pressed", x.dataset.v === D.pv)); sfx.play("click"); drawProfile(); });

  function readoutHTML(q) {
    const cells = [
      [L("Depth", "Profundidad"), fmt(q.depth, 0) + " m", ""], [L("Pressure", "Presión"), fmt(q.pressure, 1) + " atm", ""],
      [L("Temperature", "Temperatura"), fmt(q.temp, 1) + " °C", "e"], [L("Salinity", "Salinidad"), fmt(q.salinity, 2), ""],
      [L("Oxygen", "Oxígeno"), fmt(q.oxygen, 1) + " mL/L", ""], [L("Light", "Luz"), fmt(q.light, q.light < 1 ? 2 : 0) + " %", "g"],
      [L("Sound speed", "Vel. del sonido"), fmt(q.sound, 0) + " m/s", ""], [L("Plankton", "Plancton"), fmt(q.chl, 2) + " mg/m³", ""]];
    return cells.map(c => `<div><small>${c[0]}</small><b class="${c[2]}">${c[1]}</b></div>`).join("");
  }
  function setLive(q) { D.live = q; byId("dr-read").innerHTML = readoutHTML(q); }

  function logReading(auto) {
    if (!D.live) { hooks.say(L("Pick a whale and an ocean first, then swim and press E.", "Elige primero una ballena y un océano, nada y pulsa E."), "bad"); return; }
    const q = D.live;
    const row = [D.region, Math.round(q.depth), +fmt(q.temp, 1), +fmt(q.salinity, 2), +fmt(q.oxygen, 1), +fmt(q.light, q.light < 1 ? 2 : 0), Math.round(q.sound)];
    if (D.rows.some(r => r[0] === row[0] && Math.abs(r[1] - row[1]) < 8)) { hooks.say(L("You already have a reading near this depth. Swim to a new depth.", "Ya tienes una lectura cerca de esta profundidad. Nada a otra."), "bad"); return; }
    D.rows.push(row); if (D.rows.length > 40) D.rows.shift();
    D.regions[D.region] = true;
    if (inThermocline(regionOf(), q.depth)) D.goals.d2 = true;
    sfx.play("correct"); hooks.gain(10); hooks.sync(); hooks.save();
    hooks.say(L(`Logged: ${row[1]} m, ${row[2]} °C, sound ${row[6]} m/s.`, `Anotado: ${row[1]} m, ${row[2]} °C, sonido ${row[6]} m/s.`) + (D.goals.d2 && inThermocline(regionOf(), q.depth) ? " " + L("That is in the thermocline!", "¡Eso es la termoclina!") : ""), "good");
    toast(L("Reading logged", "Lectura anotada")); drawProfile(); checkGoals();
  }
  byId("dr-log").onclick = () => logReading();

  /* ------------------------------------------------------------------ stage DOM */
  stage.innerHTML = `<div class="dr-view"><canvas class="dr-cv" aria-label="${L("3D ocean. Use the arrow keys or the on-screen pad to swim.", "Océano en 3D. Usa las flechas o el panel táctil para nadar.")}" tabindex="0"></canvas>
    <div class="dr-hud"><div class="dr-top"><b id="dr-ttl"></b><span id="dr-reg"></span></div>
      <div class="dr-depth"><i id="dr-dbar"></i><span id="dr-dlab"></span></div>
      <div class="dr-meters"><div><small>${L("Breath", "Aliento")}</small><u id="dr-br"><i></i></u></div><div><small>${L("Prey caught", "Presas")}</small><b id="dr-fed">0</b></div></div>
      <div class="dr-act" id="dr-act"></div><div class="dr-echo" id="dr-echo" hidden></div></div>
    <div class="dr-toast" id="dr-toast" aria-live="polite"></div>
    <div class="dr-pick" id="dr-pick"><div><h4>${L("Choose your whale and ocean", "Elige tu ballena y tu océano")}</h4><p>${L("Pick a whale and an ocean on the right, then press Dive in.", "Elige una ballena y un océano a la derecha y pulsa Sumergirse.")}</p><button type="button" class="ob-btn ob-btn--go" id="dr-go" disabled>${L("Dive in", "Sumergirse")}</button></div></div>
    <div class="dr-ctl" id="dr-ctl"><div class="dr-joy" id="dr-joy" aria-hidden="true"><i></i></div>
      <div class="dr-btns"><button type="button" id="dr-bu">${L("Rise ↑", "Subir ↑")}</button><button type="button" id="dr-bd">${L("Dive ↓", "Bajar ↓")}</button><button type="button" id="dr-bs">${L("Boost", "Impulso")}</button><button type="button" id="dr-ba">${L("Feed", "Comer")}</button><button type="button" id="dr-bq">Q</button><button type="button" id="dr-be">${L("Log", "Anotar")} E</button></div></div>
    <p class="dr-keys">${L("← → turn · ↑ rise · ↓ dive · Shift boost · Space feed · Q special · E log a reading · V camera", "← → girar · ↑ subir · ↓ bajar · Mayús impulso · Espacio comer · Q especial · E anotar · V cámara")}</p></div>`;
  const view = stage.querySelector(".dr-view"), cv = stage.querySelector("canvas");
  const hudTitle = stage.querySelector("#dr-ttl"), hudReg = stage.querySelector("#dr-reg");
  const toastEl = stage.querySelector("#dr-toast"); let toastT = 0;
  function toast(t) { toastEl.textContent = t; toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 2600); }
  stage.querySelector(".ob-btn--go,#dr-go");
  const goBtn = stage.querySelector("#dr-go"), pick = stage.querySelector("#dr-pick");

  const syncPick = () => {
    panel.querySelectorAll("[data-w]").forEach(b => b.setAttribute("aria-pressed", b.dataset.w === D.whale));
    panel.querySelectorAll("[data-r]").forEach(b => b.setAttribute("aria-pressed", b.dataset.r === D.region));
    goBtn.disabled = !D.whale; hudTitle.textContent = D.whale ? WN[D.whale] : ""; hudReg.textContent = RN[D.region];
    stage.querySelector("#dr-act").textContent = D.whale ? ACT[D.whale] : "";
    if (D.whale) panel.querySelector(".ob-av").src = `art/portraits/${D.whale}.jpg`;
  };
  panel.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { D.whale = b.dataset.w; sfx.play("click"); syncPick(); hooks.save(); if (running) rebuildWorld(); });
  panel.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { D.region = b.dataset.r; sfx.play("click"); syncPick(); hooks.save(); drawProfile(); if (running) rebuildWorld(); });
  goBtn.onclick = () => { pick.hidden = true; startRun(); cv.focus({ preventScroll: true }); };
  const dbgFed = () => { stage.querySelector("#dr-fed").textContent = D.fed; byId("dr-g3t").textContent = L(`Feed like your whale 3 times (${Math.min(D.fed, 3)}/3)`, `Come como tu ballena 3 veces (${Math.min(D.fed, 3)}/3)`); };
  syncPick(); refreshGoals(); drawProfile(); dbgFed();
  if (D.whale) setLive(readings(regionOf(), 20)); else setLive(readings(regionOf(), 0));
  stage.querySelector("#dr-ctl").hidden = true;

  /* --------------------------------------------------------------- 3D world */
  let running = false, W = null;      // W = world objects
  const keys = {}, joy = { x: 0, y: 0 };
  let camMode = 0;
  const kd = e => { if (!running) return; const k = e.key; if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(k)) e.preventDefault(); keys[k.toLowerCase()] = true; if (k === " ") act(); if (k.toLowerCase() === "q") special(); if (k.toLowerCase() === "e") logReading(); if (k.toLowerCase() === "v") camMode = (camMode + 1) % 3; };
  const ku = e => { keys[e.key.toLowerCase()] = false; };
  cv.addEventListener("keydown", kd); cv.addEventListener("keyup", ku);
  window.addEventListener("keydown", e => { if (running && document.activeElement === document.body && ["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) kd(e); });
  window.addEventListener("keyup", ku);
  const joyEl = stage.querySelector("#dr-joy"), knob = joyEl.firstElementChild;
  const jpos = e => { const r = joyEl.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), m = Math.hypot(x, y) || 1, k = Math.min(1, m) / m; joy.x = x * k; joy.y = y * k; knob.style.transform = `translate(${joy.x * 30}px,${joy.y * 30}px)`; };
  joyEl.addEventListener("pointerdown", e => { joyEl.setPointerCapture(e.pointerId); jpos(e); });
  joyEl.addEventListener("pointermove", e => { if (joyEl.hasPointerCapture(e.pointerId)) jpos(e); });
  const jend = () => { joy.x = joy.y = 0; knob.style.transform = ""; };
  joyEl.addEventListener("pointerup", jend); joyEl.addEventListener("pointercancel", jend);
  const hold = (id, key) => { const b = stage.querySelector(id); b.addEventListener("pointerdown", e => { e.preventDefault(); keys[key] = true; }); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => { keys[key] = false; })); };
  hold("#dr-bu", "arrowup"); hold("#dr-bd", "arrowdown"); hold("#dr-bs", "shift");
  stage.querySelector("#dr-ba").onclick = () => act(); stage.querySelector("#dr-bq").onclick = () => special(); stage.querySelector("#dr-be").onclick = () => logReading();

  const S = { pos: null, yaw: 0, pitch: 0, speed: 0, t: 0, breath: 1, jaw: 0, lunge: 0, tailPh: 0, surfaceT: 0, rising: false, echo: null, clicks: [], bubbles: [], cam: null, lastReadout: 0, sensorHit: {}, camShake: 0 };
  const ex = {};                       // exposed to tests

  function disposeWorld() {
    if (!W) return; cancelAnimationFrame(raf);
    W.renderer?.dispose(); W.scene?.traverse(o => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose?.(); m.dispose?.(); }); }); W = null;
  }
  function rebuildWorld() { disposeWorld(); startRun(true); }
  function startRun(keep) {
    if (disposed) return;
    if (!D.whale) return;
    D.whalesUsed[D.whale] = true; if (Object.keys(D.whalesUsed).length === 2 && !D.bonus2) { D.bonus2 = true; hooks.gain(40); toast(L("+40 XP: you drove a second whale!", "+40 XP: ¡condujiste una segunda ballena!")); }
    hooks.save(); drawProfile(); stage.querySelector("#dr-ctl").hidden = false; stage.querySelector("#dr-pick").hidden = true;
    if (!webgl()) { fallback(); return; }
    loadThree(THREEURL).then(T => { if (disposed) return; three = T; build3D(T); }).catch(e => { console.warn("3D unavailable", e); fallback(); });
  }

  function fallback() {
    running = false; stage.querySelector(".dr-view").insertAdjacentHTML("beforeend", `<div class="dr-fb"><h4>${L("2D depth explorer", "Explorador de profundidad en 2D")}</h4><p>${L("3D is not available on this device, so move the slider instead.", "El 3D no está disponible en este dispositivo; mueve el deslizador.")}</p><label for="dr-fbs">${L("Depth (m)", "Profundidad (m)")}</label><input id="dr-fbs" type="range" min="0" max="1400" step="10" value="20"></div>`);
    const s = stage.querySelector("#dr-fbs"); s.oninput = () => setLive(readings(regionOf(), +s.value)); s.oninput();
  }

  const C = (T, hex) => new T.Color(hex).convertSRGBToLinear();

  /* --- procedural textures --- */
  function canvasTex(T, size, fn, repeat) {
    const c = document.createElement("canvas"); c.width = c.height = size; fn(c.getContext("2d"), size);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; if (repeat) t.repeat.set(repeat, repeat); t.anisotropy = 4; return t;
  }
  const sprite = (T, soft = .5) => canvasTex(T, 64, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(soft, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, s, s); });

  function build3D(T) {
    const R = regionOf(), whale = WHALES[D.whale], q = webglQuality();
    const renderer = new T.WebGLRenderer({ canvas: cv, antialias: q > 0, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q > 1 ? 1.75 : 1.25));
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 16 / 9, .3, 4200);
    scene.fog = new T.FogExp2(C(T, "#1c8fb3"), .004); scene.background = C(T, "#1c8fb3").clone();
    const hemi = new T.HemisphereLight(C(T, "#9fe6ff"), C(T, "#0b2f45"), 1), sun = new T.DirectionalLight(C(T, "#fff3d6"), 1.2);
    sun.position.set(80, 400, 40); const fill = new T.PointLight(C(T, "#cdf6ff"), 1.1, 160, 1.5); scene.add(hemi, sun, fill);
    W = { renderer, scene, cam, T, hemi, sun, fill, R, whale, q };
    W.spr = sprite(T); W.sprHard = sprite(T, .8);

    /* whale */
    W.w = buildWhale(T, D.whale); scene.add(W.w.group);
    S.pos = new T.Vector3(0, -(D.whale === "sperm" ? 18 : 10), 0); S.yaw = 0; S.pitch = 0; S.speed = SPEED[D.whale][0] * .6; S.breath = 1; S.rising = false;
    S.cam = new T.Vector3(); S.camInit = false;

    /* surface, rays, snow, floor, landmarks, prey */
    buildSurface(T); buildRays(T); buildSnow(T); buildFloor(T); buildMooring(T); buildPrey(T, R);
    resize(); new ResizeObserver(resize).observe(view); ex.W = W;
    last = performance.now(); running = true;
    (function loop(now) { if (disposed || !W) return; raf = requestAnimationFrame(loop); const dt = Math.min(.05, ((now || last) - last) / 1000); last = now || last; step(dt); renderer.render(scene, cam); })(performance.now());
  }
  let last = 0;
  const webglQuality = () => (matchMedia("(max-width:860px)").matches ? 0 : (navigator.hardwareConcurrency || 4) >= 6 ? 2 : 1);
  function resize() { if (!W) return; const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; W.renderer.setSize(w, h, false); W.cam.aspect = w / h; W.cam.updateProjectionMatrix(); }

  function buildSurface(T) {
    const tex = canvasTex(T, 256, (g, s) => { g.fillStyle = "#79d4f0"; g.fillRect(0, 0, s, s); for (let i = 0; i < 260; i++) { const x = hash(i, 1) * s, y = hash(i, 2) * s, r = 5 + hash(i, 3) * 18, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.65)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }, 14);
    const m = new T.Mesh(new T.PlaneGeometry(7000, 7000), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: .55, side: T.BackSide, depthWrite: false, fog: false }));
    m.rotation.x = Math.PI / 2; m.position.y = 0; W.scene.add(m); W.surface = { m, tex };
  }
  function buildRays(T) {
    const g = new T.Group(); const mat = new T.MeshBasicMaterial({ map: canvasTex(T, 64, (c, s) => { const gr = c.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, s, s); }), transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    for (let i = 0; i < 16; i++) { const p = new T.Mesh(new T.PlaneGeometry(8 + hash(i, 7) * 22, 420), mat.clone()); p.position.set((hash(i, 1) - .5) * 900, -200, (hash(i, 2) - .5) * 900); p.rotation.y = hash(i, 3) * Math.PI; p.rotation.z = .08 + hash(i, 4) * .1; p.userData.s = .6 + hash(i, 5); g.add(p); }
    W.scene.add(g); W.rays = g;
  }
  function buildSnow(T) {
    const n = W.q ? 900 : 450, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 200; pos[i * 3 + 1] = (Math.random() - .5) * 120; pos[i * 3 + 2] = (Math.random() - .5) * 200; }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ size: .5, map: W.spr, transparent: true, opacity: .7, depthWrite: false, color: C(T, "#e6f6ff") })); pts.frustumCulled = false; W.scene.add(pts); W.snow = pts;
  }
  const floorH = (x, z) => {
    const shelf = sat((-x - 500) / 500);                         // coast on the west side
    let h = -FLOOR + shelf * (FLOOR - 70);
    h += (Math.sin(x * .0042) * Math.cos(z * .0036) * 38 + Math.sin(x * .013 + z * .009) * 12) * (1 - shelf * .6);
    const d = Math.hypot(x - 520, z + 320); h += Math.exp(-((d / 230) ** 2)) * 1050;   // seamount
    return h;
  };
  function buildFloor(T) {
    const seg = W.q ? 150 : 90, geo = new T.PlaneGeometry(4000, 4000, seg, seg); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = floorH(x, z); p.setY(i, h); const d = sat((-h) / 1500), n = hash(i, 9) * .1; const c = C(T, "#c9b98a").lerp(C(T, "#2a3b4a"), d * .9); col[i * 3] = c.r + n * .1; col[i * 3 + 1] = c.g + n * .1; col[i * 3 + 2] = c.b + n * .1; }
    geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const tex = canvasTex(T, 128, (g, s) => { g.fillStyle = "#cfcfcf"; g.fillRect(0, 0, s, s); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${hash(i, 1) > .5 ? 255 : 60},${hash(i, 1) > .5 ? 255 : 60},${hash(i, 1) > .5 ? 255 : 60},.09)`; g.fillRect(hash(i, 2) * s, hash(i, 3) * s, 2 + hash(i, 4) * 4, 2); } }, 50);
    W.floor = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: 1, metalness: 0 })); W.scene.add(W.floor);
    // kelp forest on the shelf (temperate and polar coasts have it) and rock stacks as landmarks
    const kelpN = W.R.id === "tropical" ? 80 : 260, kg = new T.PlaneGeometry(1.6, 30, 1, 5); kg.translate(0, 15, 0);
    const km = new T.InstancedMesh(kg, new T.MeshStandardMaterial({ color: C(T, "#3f7a2c"), side: T.DoubleSide, roughness: .8 }), kelpN), o = new T.Object3D();
    for (let i = 0; i < kelpN; i++) { const x = -1050 - hash(i, 1) * 220, z = (hash(i, 2) - .5) * 1100; o.position.set(x, floorH(x, z), z); o.rotation.set(0, hash(i, 3) * 6.3, (hash(i, 4) - .5) * .2); o.scale.set(1, .6 + hash(i, 5) * .9, 1); o.updateMatrix(); km.setMatrixAt(i, o.matrix); }
    W.scene.add(km); W.kelp = km;
    for (let i = 0; i < 7; i++) { const x = 380 + (hash(i, 1) - .5) * 320, z = -320 + (hash(i, 2) - .5) * 320, rk = new T.Mesh(new T.DodecahedronGeometry(14 + hash(i, 3) * 20, 1), new T.MeshStandardMaterial({ color: C(T, "#59606a"), roughness: .95, flatShading: true })); rk.position.set(x, floorH(x, z) + 6, z); rk.scale.set(1, .7, 1); W.scene.add(rk); }
  }
  function buildMooring(T) {      // a research buoy with a line of sensors: a landmark and a data station
    const g = new T.Group(), px = 0, pz = -250; g.position.set(px, 0, pz);
    const buoy = new T.Mesh(new T.SphereGeometry(3, 24, 16), new T.MeshStandardMaterial({ color: C(T, "#ffcc33"), roughness: .4 })); buoy.position.y = -.6; g.add(buoy);
    const mast = new T.Mesh(new T.CylinderGeometry(.18, .18, 6, 8), new T.MeshStandardMaterial({ color: C(T, "#e9eef2") })); mast.position.y = 3; g.add(mast);
    const line = new T.Mesh(new T.CylinderGeometry(.14, .14, 300, 6), new T.MeshStandardMaterial({ color: C(T, "#cfd6dc") })); line.position.y = -150; g.add(line);
    W.sensors = [25, 100, 200, 300].map(z => { const s = new T.Mesh(new T.SphereGeometry(2, 14, 10), new T.MeshStandardMaterial({ color: C(T, "#2a5a6a"), emissive: C(T, "#35f0e0"), emissiveIntensity: 1.2 })); s.position.set(0, -z, 0); g.add(s); return { m: s, z, px, pz }; });
    W.scene.add(g);
  }

  /* --- prey --- */
  function buildPrey(T, R) {
    const whaleId = D.whale, rich = k => WHALES[k].richness[R.id];
    W.prey = []; W.fishBody = []; W.fishTail = [];
    const fishGeo = new T.SphereGeometry(1, 10, 8); fishGeo.scale(.28, .26, 1);
    const tailGeo = new T.ConeGeometry(.3, .6, 4); tailGeo.rotateX(-Math.PI / 2); tailGeo.translate(0, 0, -1.1);
    const mkFish = (kind, n, scale, color) => {
      const bm = new T.InstancedMesh(fishGeo, new T.MeshStandardMaterial({ color: C(T, color), roughness: .3, metalness: .5 }), n), tm = new T.InstancedMesh(tailGeo, bm.material, n);
      bm.frustumCulled = tm.frustumCulled = false; W.scene.add(bm, tm); return { bm, tm, n, scale };
    };
    const clusters = [];
    ["blue", "humpback", "sperm", "orca"].forEach((k, ix) => {
      const wi = WHALES[k], kind = wi.prey, [z0, z1] = wi.rng[R.id], nClusters = k === whaleId ? 4 : Math.max(1, Math.round(rich(k) * 2));
      for (let c = 0; c < nClusters; c++) clusters.push(spawn(kind, k, z0, z1, ix * 10 + c, k === whaleId));
    });
    function spawn(kind, owner, z0, z1, seed, mine) {
      const coastal = kind === "salmon" || kind === "herring";
      const x = coastal ? -(300 + hash(seed, 1) * 700) : (hash(seed, 1) - .5) * 2 * (ARENA - 200), z = (hash(seed, 2) - .5) * 2 * (ARENA - 200);
      const y = -(z0 + hash(seed, 3) * (z1 - z0));
      return { kind, owner, mine, x, y, z, n: kind === "squid" ? 5 : kind === "krill" ? 60 : kind === "herring" ? 60 : 24, area: kind === "herring" ? 12 : 12, r: kind === "krill" ? 38 : kind === "herring" ? 24 : kind === "salmon" ? 30 : 12, seed, alive: true, respawn: 0, net: 0, flee: 0, fx: 0 };
    }
    W.spawn = spawn; W.clusters = clusters;
    // krill (Points), herring and salmon (instanced fish), squid (meshes)
    const kr = clusters.filter(c => c.kind === "krill"); const KN = 520;
    const kgeo = new T.BufferGeometry(), kp = new Float32Array(kr.length * KN * 3); kgeo.setAttribute("position", new T.BufferAttribute(kp, 3));
    W.krill = { pts: new T.Points(kgeo, new T.PointsMaterial({ size: 1.3, map: W.sprHard, transparent: true, color: C(T, "#ff9b7a"), depthWrite: false, blending: T.AdditiveBlending })), list: kr, N: KN }; W.krill.pts.frustumCulled = false; W.scene.add(W.krill.pts);
    const hr = clusters.filter(c => c.kind === "herring"), sa = clusters.filter(c => c.kind === "salmon");
    W.herring = { list: hr, f: mkFish("herring", Math.max(1, hr.length) * 90, 1.1, "#cfe6ff"), N: 90 }; W.salmon = { list: sa, f: mkFish("salmon", Math.max(1, sa.length) * 26, 2.4, "#ff8a7a"), N: 26 };
    const sq = clusters.filter(c => c.kind === "squid"); W.squid = { list: sq, objs: [] };
    sq.forEach(c => { for (let i = 0; i < 5; i++) { const g = new T.Group(), body = new T.Mesh(new T.ConeGeometry(.9, 3.6, 10), new T.MeshStandardMaterial({ color: C(T, "#e7b9ff"), emissive: C(T, "#9a5bff"), emissiveIntensity: .8, roughness: .5, transparent: true, opacity: .92 })); body.rotation.x = Math.PI / 2; const arms = new T.Mesh(new T.ConeGeometry(.7, 2.4, 8), body.material); arms.rotation.x = -Math.PI / 2; arms.position.z = -2.6; const eye = new T.Mesh(new T.SphereGeometry(.25, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff })); eye.position.set(.5, .3, 1); const eye2 = eye.clone(); eye2.position.x = -.5; g.add(body, arms, eye, eye2); g.scale.setScalar(2); W.scene.add(g); W.squid.objs.push({ g, c, i }); } });
    // krill swarms the whales do not eat glow dimly so students still see the ecosystem; every kind is a visible layer
  }

  /* --- whale model --- */
  function buildWhale(T, id) {
    const L0 = WHALES[id].len, grp = new T.Group(), body = new T.Group(); grp.add(body);
    const prof = {
      blue: [[0, .004], [.08, .02], [.25, .052], [.5, .072], [.75, .068], [.9, .05], [.97, .03], [1, .004]],
      humpback: [[0, .006], [.1, .03], [.3, .08], [.55, .112], [.8, .1], [.93, .07], [1, .008]],
      sperm: [[0, .006], [.1, .03], [.3, .068], [.55, .094], [.72, .112], [.9, .132], [.985, .122], [1, .08]],
      orca: [[0, .01], [.1, .04], [.3, .1], [.5, .125], [.75, .11], [.92, .07], [1, .008]]
    }[id];
    const rAt = t => { for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) { const a = prof[i - 1], b = prof[i], u = (t - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], u * u * (3 - 2 * u)); } return prof[prof.length - 1][1]; };
    const pts = []; for (let i = 0; i <= 70; i++) { const t = i / 70; pts.push(new T.Vector2(rAt(t) * L0, t * L0 - L0 / 2)); }
    const geo = new T.LatheGeometry(pts, 40); geo.rotateX(Math.PI / 2);
    const p = geo.attributes.position, col = new Float32Array(p.count * 3), tint = { blue: ["#6a93b4", "#bcd3e1"], humpback: ["#46586c", "#e6ebf0"], sperm: ["#666c78", "#a4aab3"], orca: ["#1f242d", "#f6f8fb"] }[id];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = (z + L0 / 2) / L0, rr = rAt(s) * L0 || 1, up = y / rr, c = C(T, tint[0]);
      let belly = sat((-up - .1) * 1.4); if (id === "orca") belly = sat((-up - .05) * 6); if (id === "humpback") belly = sat((-up - .35) * 2) * (s > .45 ? 1 : .3);
      c.lerp(C(T, tint[1]), id === "sperm" ? belly * .4 : belly);
      if (id === "orca") { const eyeP = Math.hypot(x - (x > 0 ? 1 : -1) * rr * .7, y - rr * .22, z - L0 * .31) < L0 * .06; if (eyeP) c.set(C(T, "#ffffff")); const sad = (s > .38 && s < .5 && up > .2); if (sad) c.lerp(C(T, "#9aa1a9"), .85); }
      if (id === "blue") c.lerp(C(T, "#7fa3bd"), hash(i, 3) * .18);
      if (id === "sperm" && s > .8) c.lerp(C(T, "#3d424a"), .3);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new T.BufferAttribute(col, 3));
    const skin = canvasTex(T, 128, (g, s) => { g.fillStyle = "#bbb"; g.fillRect(0, 0, s, s); for (let i = 0; i < 1100; i++) { const v = hash(i, 5) > .5 ? 255 : 70; g.fillStyle = `rgba(${v},${v},${v},${.07 + hash(i, 6) * .12})`; g.fillRect(hash(i, 7) * s, hash(i, 8) * s, 1 + hash(i, 9) * 5, 1 + hash(i, 10) * 3); } }, 6);
    const mat = new T.MeshStandardMaterial({ vertexColors: true, map: skin, roughness: .5, metalness: .02 });
    const mesh = new T.Mesh(geo, mat); body.add(mesh); const base = new Float32Array(p.array);
    const dark = new T.MeshStandardMaterial({ color: C(T, tint[0]), roughness: .55 }), light = new T.MeshStandardMaterial({ color: C(T, tint[1]), roughness: .5 });
    // dorsal fin
    const dfs = new T.Shape(); const dh = { blue: .022, humpback: .03, sperm: .02, orca: .1 }[id] * L0, dl = { blue: .04, humpback: .055, sperm: .06, orca: .09 }[id] * L0;
    dfs.moveTo(0, 0); dfs.quadraticCurveTo(dl * .15, dh * .8, dl * .02, dh); dfs.quadraticCurveTo(-dl * .45, dh * .35, -dl, 0); dfs.lineTo(0, 0);
    const dfin = new T.Mesh(new T.ExtrudeGeometry(dfs, { depth: .01 * L0, bevelEnabled: false }), dark); dfin.rotation.y = -Math.PI / 2; dfin.position.set(-.005 * L0, rAt(id === "blue" ? .22 : id === "orca" ? .5 : .28) * L0 * .96, (id === "blue" ? .22 : id === "orca" ? .5 : .28) * L0 - L0 / 2 + dl * .1); dfin.position.z = (id === "blue" ? .16 : id === "orca" ? .5 : .24) * L0 - L0 / 2; body.add(dfin);
    // pectoral flippers
    const fl = { blue: .12, humpback: .28, sperm: .09, orca: .17 }[id] * L0, flw = { blue: .018, humpback: .03, sperm: .03, orca: .05 }[id] * L0;
    W && 0; const flips = [-1, 1].map(sg => { const f = new T.Mesh(new T.SphereGeometry(1, 14, 10), id === "humpback" ? light : dark); f.scale.set(fl, flw * .45, flw * 1.2); f.geometry.translate(0, 0, 0); const holder = new T.Group(); f.position.set(sg * fl * .9, -fl * .12, 0); f.rotation.z = sg * -.45; holder.add(f); holder.position.set(sg * rAt(.7) * L0 * .8, -rAt(.7) * L0 * .35, .7 * L0 - L0 / 2); body.add(holder); return holder; });
    // flukes
    const fg = new T.Shape(), fw = { blue: .13, humpback: .17, sperm: .1, orca: .12 }[id] * L0, fd = fw * .32;
    fg.moveTo(0, 0); fg.quadraticCurveTo(fw * .55, fd * .2, fw, fd * .9); fg.quadraticCurveTo(fw * .55, fd * 1.05, fw * .08, fd * .55); fg.lineTo(0, fd * .3); fg.lineTo(-fw * .08, fd * .55); fg.quadraticCurveTo(-fw * .55, fd * 1.05, -fw, fd * .9); fg.quadraticCurveTo(-fw * .55, fd * .2, 0, 0);
    const fluke = new T.Mesh(new T.ExtrudeGeometry(fg, { depth: .012 * L0, bevelEnabled: false }), dark); fluke.rotation.x = Math.PI / 2; fluke.position.set(0, 0, 0);
    const fholder = new T.Group(); fholder.add(fluke); fholder.position.z = -L0 / 2 + .01 * L0; fluke.rotation.set(Math.PI / 2, 0, 0); fluke.rotation.order = "XYZ"; fluke.scale.y = -1; body.add(fholder);
    // jaw and throat pouch
    const jawMat = id === "sperm" ? light : new T.MeshStandardMaterial({ color: C(T, id === "orca" ? "#f2f4f7" : "#d9c6c0"), roughness: .6 });
    const jaw = new T.Mesh(new T.SphereGeometry(1, 16, 12), jawMat), jh = new T.Group();
    const jl = { blue: .2, humpback: .2, sperm: .22, orca: .09 }[id] * L0, jr = { blue: .05, humpback: .075, sperm: .035, orca: .04 }[id] * L0;
    jaw.scale.set(jr, jr * .55, jl); jaw.position.set(0, -jr * .55, jl * .8); jh.add(jaw); jh.position.set(0, -rAt(.92) * L0 * .6, .78 * L0 - L0 / 2 - jl * .2); body.add(jh);
    const pouch = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshStandardMaterial({ color: C(T, "#e3b8b0"), roughness: .6 })); pouch.scale.set(.001, .001, .001); pouch.position.set(0, -rAt(.7) * L0 * .5, .66 * L0 - L0 / 2); body.add(pouch);
    // eyes
    [-1, 1].forEach(sg => { const e = new T.Mesh(new T.SphereGeometry(.012 * L0, 8, 6), new T.MeshStandardMaterial({ color: 0x050505, roughness: .1 })); e.position.set(sg * rAt(.93) * L0 * .93, -rAt(.93) * L0 * .08, .93 * L0 - L0 / 2 - .04 * L0); body.add(e); });
    const upd = (t, sp, lunge, open) => {
      const A = .028 * L0 * (.35 + sp), ph = t * (2 + sp * 2.4); const arr = geo.attributes.position.array;
      for (let i = 0; i < p.count; i++) { const z = base[i * 3 + 2], s = sat((L0 / 2 - z) / L0); arr[i * 3 + 1] = base[i * 3 + 1] + A * Math.sin(ph - 5 * s) * s * s; }
      geo.attributes.position.needsUpdate = true;
      const sl = A * (2 * Math.sin(ph - 5) - 5 * Math.cos(ph - 5)) * (-1 / L0); fholder.position.y = A * Math.sin(ph - 5); fholder.rotation.x = -Math.atan(sl * 1.3);
      flips.forEach((f, i) => { f.rotation.z = Math.sin(ph * .5 + i * 2) * .16; });
      jh.rotation.x = open * (id === "orca" ? .5 : id === "sperm" ? .75 : .55);
      if (id === "blue" || id === "humpback") { const k = open * 1.0; pouch.scale.set(k * .09 * L0 + .001, k * .08 * L0 + .001, k * .22 * L0 + .001); }
    };
    return { group: grp, body, upd, len: L0 };
  }

  /* --- game logic: feeding and special moves --- */
  function nearestCluster(kind, maxD) {
    let b = null, bd = maxD ?? 1e9; for (const c of W.clusters) { if (kind && c.kind !== kind || !c.alive) continue; const d = Math.hypot(S.pos.x - c.x, S.pos.y - c.y, S.pos.z - c.z); if (d < bd) { bd = d; b = c; } } return b ? { c: b, d: bd } : null;
  }
  const POPS = [];
  function gotFood(n, msg) { D.fed += 1; hooks.gain(25); stage.querySelector("#dr-fed").textContent = D.fed; dbgFed(); sfx.play("levelup"); toast(msg); hooks.say(msg, "good"); S.camShake = reduced() ? 0 : .5; hooks.save(); checkGoals(); }
  function act() {
    if (!running || !W || S.rising) return; const id = D.whale, wl = WHALES[id];
    S.lunge = 1.2; setTimeout(() => { }, 0);
    if (id === "blue") {
      const n = nearestCluster("krill", 70); if (!n) { wrongPrey(); return; }
      const c = n.c, take = Math.max(8, Math.round(c.n * .45)); c.n -= take; S.jawT = 1.3;
      gotFood(take, L(`Lunge! About ${take} krill (and a mouthful of seawater). Swarm left: ${Math.max(0, c.n)}.`, `¡Embestida! Unos ${take} krill (y un buche de agua). Quedan ${Math.max(0, c.n)}.`)); if (c.n <= 6) removeCluster(c);
    } else if (id === "humpback") {
      const n = nearestCluster("herring", 70); if (!n) { wrongPrey(); return; }
      const c = n.c, per = Math.min(c.n, Math.round(expectedPrey(c.n, c.area, 3))); c.n -= per; S.jawT = 1.3;
      gotFood(per, L(`Lunge! ${per} fish in one gulp (patch ${c.area} sq units, mouth 3).` + (c.area > 6 ? " Try a bubble net (Q) first to squeeze the school." : " The bubble net doubled your catch!"), `¡Embestida! ${per} peces de un bocado (banco ${c.area} u², boca 3).` + (c.area > 6 ? " Prueba antes una red de burbujas (Q) para apretar el banco." : " ¡La red de burbujas duplicó la captura!"))); if (c.n <= 5) removeCluster(c); else c.area = Math.max(6, c.area);
    } else if (id === "sperm") {
      const n = nearestCluster("squid", 40); if (!n) { wrongPrey(); return; }
      const c = n.c; c.n -= 1; S.jawT = 1; gotFood(1, L("Snap! A squid caught after following its echo.", "¡Mordisco! Un calamar atrapado siguiendo su eco.")); if (c.n <= 0) removeCluster(c);
    } else {
      const n = nearestCluster("salmon", 28); if (!n) { wrongPrey(); return; }
      const c = n.c; c.n -= 1; S.jawT = 1; gotFood(1, L("Caught a salmon! Southern Resident orcas favour Chinook salmon; other orca groups eat other prey.", "¡Un salmón! Las orcas Residentes del Sur prefieren el salmón Chinook; otros grupos comen otras presas.")); if (c.n <= 3) removeCluster(c);
    }
  }
  function wrongPrey() {
    const o = nearestCluster(null, 60);
    const nm = { krill: L("krill", "krill"), herring: L("herring", "arenques"), salmon: L("salmon", "salmones"), squid: L("squid", "calamares") };
    if (o && o.c.kind !== WHALES[D.whale].prey) { const m = L(`${WN[D.whale]}s do not hunt ${nm[o.c.kind]}. Find ${nm[WHALES[D.whale].prey]}.`, `La especie ${WN[D.whale]} no caza ${nm[o.c.kind]}. Busca ${nm[WHALES[D.whale].prey]}.`); toast(m); hooks.say(m, "bad"); }
    else { const lay = preyLayer(D.whale, D.region); const m = L(`No ${nm[WHALES[D.whale].prey]} within reach. In this ocean they are mostly between ${lay[0]} and ${lay[1]} m deep.`, `No hay ${nm[WHALES[D.whale].prey]} a mano. En este océano suelen estar entre ${lay[0]} y ${lay[1]} m.`); toast(m); hooks.say(m, "bad"); }
    sfx.play("wrong");
  }
  function removeCluster(c) { c.alive = false; c.respawn = 12; }
  function special() {
    if (!running || !W) return; const id = D.whale;
    if (id === "humpback") {
      const n = nearestCluster("herring", 60); if (!n) { toast(L("Swim closer to a school of herring first.", "Acércate primero a un banco de arenques.")); sfx.play("wrong"); return; }
      n.c.net = 4; n.c.area = 6; sfx.play("levelup"); toast(L("Bubble net! The school is squeezed from 12 to 6 square units. Now lunge (Space).", "¡Red de burbujas! El banco se aprieta de 12 a 6 unidades cuadradas. Ahora embiste (Espacio).")); hooks.say(L("Half the area, twice the fish per gulp.", "La mitad de área, el doble de peces por bocado."), "good");
      for (let i = 0; i < 90; i++) S.bubbles.push({ a: i / 90 * TAU * 2, r: 12, y: 0, t: i * .02, c: n.c, age: 0 });
    } else if (id === "sperm") {
      S.clicks.push({ t: 0, pos: S.pos.clone() });
      const n = nearestCluster("squid", 700); const r = regionOf(), q = readings(r, -S.pos.y), box = stage.querySelector("#dr-echo");
      if (!n) { box.hidden = false; box.textContent = L("Click sent. No echo within 700 m. Try another depth.", "Clic enviado. Sin eco en 700 m. Prueba otra profundidad."); return; }
      const rangeM = n.d, delay = echoMs(rangeM, q.temp, q.salinity, q.depth), cs = q.sound;
      const yaw = Math.atan2(n.c.x - S.pos.x, n.c.z - S.pos.z), rel = ((yaw - S.yaw + Math.PI * 3) % TAU) - Math.PI, side = rel > .2 ? L("to your right", "a tu derecha") : rel < -.2 ? L("to your left", "a tu izquierda") : L("ahead", "de frente");
      const dy = n.c.y - S.pos.y, vert = dy > 20 ? L("above", "arriba") : dy < -20 ? L("below", "abajo") : L("level", "a tu nivel");
      box.hidden = false; box.innerHTML = `<b>${L("Echo", "Eco")} ${fmt(delay, 0)} ms</b> · ${L("sound here", "sonido aquí")} ${fmt(cs, 0)} m/s<br>${L("range = ½ × time × speed =", "distancia = ½ × tiempo × velocidad =")} <b>${fmt(rangeM, 0)} m</b> · ${side}, ${vert}`;
      D.echoRows ??= []; D.echoRows.push([Math.round(rangeM), Math.round(delay), Math.round(cs)]); if (D.echoRows.length > 12) D.echoRows.shift(); hooks.sync(); sfx.play("click");
    }
  }

  /* --- per-frame update --- */
  function step(dt) {
    const T = W.T, wl = WHALES[D.whale], R = W.R; S.t += dt;
    // input
    let turn = 0, pit = 0, boost = !!keys.shift;
    if (keys.arrowleft || keys.a) turn += 1; if (keys.arrowright || keys.d) turn -= 1; if (keys.arrowup || keys.w) pit += 1; if (keys.arrowdown || keys.s) pit -= 1;
    turn += -joy.x; pit += -joy.y;
    if (S.rising) { pit = 1; turn *= .3; if (S.pos.y > -4) S.rising = false; }
    const [cr, bo] = SPEED[D.whale], target = (boost ? bo : cr) * (S.rising ? .8 : 1);
    S.speed += (target - S.speed) * Math.min(1, dt * 1.4);
    S.yaw += turn * (.55 + .5 / (1 + S.speed * .1)) * dt;
    S.pitch += (pit * .8 - S.pitch) * Math.min(1, dt * 2.2); S.pitch = Math.max(-.95, Math.min(.95, S.pitch));
    const cp = Math.cos(S.pitch), fwd = new T.Vector3(Math.sin(S.yaw) * cp, Math.sin(S.pitch), Math.cos(S.yaw) * cp);
    S.pos.addScaledVector(fwd, S.speed * dt);
    // arena edges: gentle push back
    const lim = ARENA; if (Math.abs(S.pos.x) > lim) { S.pos.x -= Math.sign(S.pos.x) * (Math.abs(S.pos.x) - lim) * .08; } if (Math.abs(S.pos.z) > lim) { S.pos.z -= Math.sign(S.pos.z) * (Math.abs(S.pos.z) - lim) * .08; }
    const fl = floorH(S.pos.x, S.pos.z) + wl.len * .3; if (S.pos.y < fl) S.pos.y = fl;
    // breath
    const depth = Math.max(0, -S.pos.y), atSurface = depth < 6;
    if (atSurface) { S.breath = Math.min(1, S.breath + dt / 3); if (!S.wasSurf) { burstBlow(); S.wasSurf = true; } } else { S.wasSurf = false; S.breath = Math.max(0, S.breath - dt / BREATH[D.whale]); }
    if (S.pos.y > 0) S.pos.y = 0 - .01 * 0;
    if (S.breath <= 0 && !S.rising) { S.rising = true; toast(L("Time to breathe! Your whale rises to the surface by itself.", "¡Hora de respirar! Tu ballena sube sola a la superficie.")); hooks.say(L("Whales breathe air. Take a breath, then dive again.", "Las ballenas respiran aire. Respira y vuelve a bucear."), "good"); }
    if (S.breath > .7 && S.rising) S.rising = false;
    // whale model
    const g = W.w.group; g.position.copy(S.pos); g.rotation.set(0, 0, 0); g.rotation.order = "YXZ"; g.rotation.y = S.yaw; g.rotation.x = -S.pitch; g.rotation.z = -turn * .25;
    S.jawT = Math.max(0, (S.jawT || 0) - dt); const open = S.jawT > 0 ? Math.sin(Math.min(1, S.jawT / 1.3) * Math.PI) : 0;
    W.w.upd(S.t, sat(S.speed / bo), 0, open);
    // camera
    const L0 = wl.len, offs = [new T.Vector3(0, L0 * .3 + 3, -L0 * 1.25 - 3), new T.Vector3(0, L0 * .75 + 6, -L0 * 1.1), new T.Vector3(L0 * .9, L0 * .1, -L0 * .5)][camMode];
    const ym = new T.Matrix4().makeRotationY(S.yaw), want = offs.clone().applyMatrix4(ym).add(S.pos);
    if (!S.camInit) { S.cam.copy(want); S.camInit = true; } S.cam.lerp(want, Math.min(1, dt * 3.2));
    if (S.cam.y > -1.2) S.cam.y = -1.2;
    const sh = S.camShake > 0 ? (Math.random() - .5) * S.camShake * 2 : 0; S.camShake = Math.max(0, S.camShake - dt * 1.6);
    W.cam.position.set(S.cam.x + sh, S.cam.y + sh, S.cam.z); W.cam.lookAt(S.pos.x + fwd.x * L0 * .6, S.pos.y + fwd.y * L0 * .6 + L0 * .05, S.pos.z + fwd.z * L0 * .6);
    W.cam.fov = lerp(W.cam.fov, boost ? 72 : 62, dt * 4); W.cam.updateProjectionMatrix();
    // light, fog and colour follow the real light profile
    const camDepth = Math.max(0, -W.cam.position.y), lf = Math.pow(Math.exp(-R.K * camDepth), .65);
    const tint = { tropical: ["#27b7d6", "#021524"], temperate: ["#1f8fb3", "#020d18"], polar: ["#3a8a9e", "#030f19"] }[R.id];
    const col = C(T, tint[1]).lerp(C(T, tint[0]), Math.pow(lf, .7)); W.scene.fog.color.copy(col); W.scene.background.copy(col);
    W.scene.fog.density = lerp(.0052, .0021, Math.pow(lf, .5)) * (D.whale === "sperm" ? .95 : 1);
    W.fill.position.copy(W.cam.position).add(new T.Vector3(0, 8, 0)); W.hemi.intensity = .34 + .95 * lf; W.sun.intensity = .16 + 1.4 * lf;
    W.surface.tex.offset.x += dt * .02; W.surface.tex.offset.y += dt * .013; W.surface.m.material.opacity = .15 + .5 * Math.pow(lf, .6);
    W.surface.m.position.set(W.cam.position.x, 0, W.cam.position.z);
    W.rays.position.set(Math.round(W.cam.position.x / 450) * 450, 0, Math.round(W.cam.position.z / 450) * 450); W.rays.children.forEach(r => { r.material.opacity = .22 * Math.pow(lf, 1.4); r.rotation.z += dt * .015 * r.userData.s; });
    // marine snow follows the camera, falls slowly, glows a little deeper
    const sp = W.snow.geometry.attributes.position.array, cp0 = W.cam.position; for (let i = 0; i < sp.length; i += 3) { sp[i + 1] -= dt * .35; if (sp[i + 1] < -60) sp[i + 1] += 120; } W.snow.position.copy(cp0); W.snow.geometry.attributes.position.needsUpdate = true;
    // prey
    updatePrey(dt, T); updateFX(dt, T);
    // readouts (5 per second)
    S.lastReadout += dt; if (S.lastReadout > .2) { S.lastReadout = 0; const q = readings(R, depth); setLive(q); stage.querySelector("#dr-dlab").textContent = fmt(depth, 0) + " m"; stage.querySelector("#dr-dbar").style.height = sat(depth / 1500) * 100 + "%"; stage.querySelector("#dr-br i").style.width = S.breath * 100 + "%"; sensorCheck(depth); }
    if (!reduced()) { W.cam.rotation.z += Math.sin(S.t * .6) * .0007; }
  }
  let pw = 0;
  function burstBlow() { for (let i = 0; i < 24; i++) S.bubbles.push({ blow: true, x: S.pos.x + (Math.random() - .5) * 2, y: S.pos.y, z: S.pos.z + (Math.random() - .5) * 2, vy: 6 + Math.random() * 5, vx: (Math.random() - .5) * 3, vz: (Math.random() - .5) * 3, age: 0, life: 1.5 }); }
  function sensorCheck(depth) {
    for (const s of W.sensors) { const d = Math.hypot(S.pos.x - s.px, S.pos.y + s.z, S.pos.z - s.pz); if (d < 22 && !S.sensorHit[s.z]) { S.sensorHit[s.z] = 1; const q = readings(W.R, s.z); const m = L(`Research buoy sensor at ${s.z} m: ${fmt(q.temp, 1)} °C, salinity ${fmt(q.salinity, 2)}.`, `Sensor de la boya a ${s.z} m: ${fmt(q.temp, 1)} °C, salinidad ${fmt(q.salinity, 2)}.`); toast(m); sfx.play("click"); hooks.gain(5); } if (d > 60) S.sensorHit[s.z] = 0; }
  }

  /* --- prey animation --- */
  const dummy = () => (W._d ||= new W.T.Object3D());
  function updatePrey(dt, T) {
    for (const c of W.clusters) { if (!c.alive) { c.respawn -= dt; if (c.respawn <= 0) { const wl = WHALES[c.owner], [z0, z1] = wl.rng[W.R.id], nc = W.spawn(c.kind, c.owner, z0, z1, Math.floor(Math.random() * 999), c.mine); Object.assign(c, nc); } } else if (c.net > 0) c.net -= dt; }
    // krill points
    const kr = W.krill, ka = kr.pts.geometry.attributes.position.array; let ki = 0;
    kr.list.forEach(c => { for (let i = 0; i < kr.N; i++) { const sc = c.alive ? sat(c.n / 60) : 0, a = hash(i, c.seed) * TAU + S.t * .15 * (.5 + hash(i, 2)), r = c.r * Math.cbrt(hash(i, c.seed + 3)) * (.5 + .5 * sc), h = (hash(i, c.seed + 4) - .5) * c.r * .5; ka[ki++] = c.x + Math.cos(a) * r; ka[ki++] = c.y + h + Math.sin(S.t + i) * .3; ka[ki++] = c.z + Math.sin(a) * r; if (!c.alive || i > kr.N * sc) { ka[ki - 3] = 1e5; } } });
    kr.pts.geometry.attributes.position.needsUpdate = true;
    // fish schools
    const o = dummy();
    for (const set of [W.herring, W.salmon]) {
      let i = 0; set.list.forEach(c => { c.fx = Math.max(0, c.fx - dt);
        let flee = 0; if (c.alive && c.kind === "salmon") { const d = Math.hypot(S.pos.x - c.x, S.pos.y - c.y, S.pos.z - c.z); if (d < 60 && D.whale === "orca") { const dir = new T.Vector3(c.x - S.pos.x, c.y - S.pos.y, c.z - S.pos.z).normalize(); c.x += dir.x * 9 * dt; c.z += dir.z * 9 * dt; c.y += dir.y * 5 * dt; c.y = Math.min(-6, c.y); flee = 1; } }
        const rad = c.kind === "herring" ? c.r * (c.area / 12) ** .5 : c.r, nn = set.N;
        for (let k = 0; k < nn; k++, i++) { const live = c.alive && k < (c.kind === "herring" ? Math.max(8, c.n * 1.4) : Math.max(3, c.n)); const a = hash(k, c.seed) * TAU + S.t * (flee ? .9 : .35) * (.6 + hash(k, 3)), rr = rad * Math.cbrt(hash(k, c.seed + 2)), yy = (hash(k, c.seed + 4) - .5) * rad * .7;
          const px = c.x + Math.cos(a) * rr, py = c.y + yy + Math.sin(S.t * 1.7 + k) * .5, pz = c.z + Math.sin(a) * rr; o.position.set(px, py, pz); o.rotation.set(0, -a + Math.PI / 2 * (a > 0 ? 1 : 1), 0); o.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI / 2; o.scale.setScalar(live ? set.f.scale : 0.0001); o.updateMatrix(); set.f.bm.setMatrixAt(i, o.matrix); const ts = Math.sin(S.t * 14 + k) * .4; o.rotateY(ts); o.updateMatrix(); set.f.tm.setMatrixAt(i, o.matrix); }
      }); set.f.bm.count = set.f.tm.count = Math.max(1, i); set.f.bm.instanceMatrix.needsUpdate = set.f.tm.instanceMatrix.needsUpdate = true;
    }
    // squid
    for (const q of W.squid.objs) { const c = q.c, a = hash(q.i, c.seed) * TAU + S.t * .08 * (1 + q.i * .1); q.g.visible = c.alive && q.i < c.n; q.g.position.set(c.x + Math.cos(a) * 14 * (1 + q.i * .2), c.y + Math.sin(S.t * .5 + q.i) * 4, c.z + Math.sin(a) * 14 * (1 + q.i * .2)); q.g.rotation.y = -a; q.g.children[0].material.emissiveIntensity = .5 + .5 * Math.sin(S.t * 2 + q.i); }
  }
  function updateFX(dt, T) {
    // sperm whale click rings and bubble net spirals; blow puffs at the surface
    if (!W.fx) { W.fx = { g: new T.Group() }; W.scene.add(W.fx.g); W.fx.pts = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ size: 1.1, map: W.sprHard, transparent: true, color: C(T, "#eaffff"), depthWrite: false, opacity: .8 })); W.fx.pts.frustumCulled = false; W.fx.g.add(W.fx.pts); W.fx.rings = []; }
    S.bubbles = S.bubbles.filter(b => (b.age += dt) < (b.life || 3));
    const pos = []; for (const b of S.bubbles) { if (b.blow) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= 3 * dt; pos.push(b.x, b.y, b.z); } else { const c = b.c, r = 16 * (1 - Math.min(1, b.age / 3)) + 6, a = b.a + b.age * 1.6; pos.push(c.x + Math.cos(a) * r, c.y - 12 + (b.age + b.t) * 9, c.z + Math.sin(a) * r); } }
    W.fx.pts.geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); W.fx.pts.visible = pos.length > 0;
    for (const ck of S.clicks) { ck.t += dt; if (!ck.mesh) { ck.mesh = new T.Mesh(new T.RingGeometry(.96, 1, 48), new T.MeshBasicMaterial({ color: C(T, "#7ef5ed"), transparent: true, side: T.DoubleSide, depthWrite: false })); ck.mesh.position.copy(ck.pos); ck.mesh.lookAt(S.pos.x + Math.sin(S.yaw) * 10, S.pos.y, S.pos.z + Math.cos(S.yaw) * 10); W.scene.add(ck.mesh); } const s = ck.t * 260; ck.mesh.scale.setScalar(s); ck.mesh.material.opacity = Math.max(0, .8 - ck.t * .9); }
    S.clicks = S.clicks.filter(ck => { if (ck.t > .9) { W.scene.remove(ck.mesh); ck.mesh.geometry.dispose(); return false; } return true; });
  }

  /* --- test hook --- */
  ex.step = dt => { if (W) { step(dt); W.renderer.render(W.scene, W.cam); } };
  ex.S = S; ex.D = D; ex.act = act; ex.special = special; ex.log = logReading; ex.floorH = floorH; ex.W = () => W; ex.start = startRun;
  window.__whaleDrive = ex;

  return { dispose() { disposed = true; running = false; disposeWorld(); delete window.__whaleDrive; window.removeEventListener("keyup", ku); } };
}
