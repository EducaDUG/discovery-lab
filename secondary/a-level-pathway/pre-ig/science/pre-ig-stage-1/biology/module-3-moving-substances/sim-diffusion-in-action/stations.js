import { L, esc, burstAt, shake, ticker } from "./kit.js?v=1";
import { Chamber, Bath, Lane, SolidLane, SUBSTANCES, cellAxes, area, volume } from "./diff-engine.js?v=2";
import { makeCellScene } from "./cell3d.js?v=1";
import { makeArt } from "./kitart.js?v=1";

const PURPLE = "#d496ff", MINT = "#63ebcd", GOLD = "#ffce6b", BLUE = "#5bdfff";
export const PHOTO_CREDITS = { alveoli: { who: "Yale Rosen", lic: "CC BY-SA 2.0", url: "https://creativecommons.org/licenses/by-sa/2.0" }, rbc: { who: "Scootdive", lic: "CC BY-SA 3.0", url: "https://creativecommons.org/licenses/by-sa/3.0" } };
const raf = fn => { let on = true; const f = t => { if (!on) return; fn(t); requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = false; }; };
const chips = (items, cls = "df-chip") => items.map(([id, label]) => `<button type="button" class="${cls}" data-id="${id}">${label}</button>`).join("");

/* ---------- 2D chamber painter (shared by Observation and Station 1) ---------- */
function paintChamber(cv, ch, opts = {}) {
  const g = cv.getContext("2d"), W = cv.width, H = cv.height; g.fillStyle = "#061428"; g.fillRect(0, 0, W, H);
  const pad = 14, w = W - 2 * pad, h = H - 2 * pad, X = x => pad + x / 2 * w, Y = y => pad + y * h;
  const lc = ch.left() / ch.n, rc = 1 - lc;
  g.fillStyle = `rgba(150,70,255,${0.05 + 0.3 * lc})`; g.fillRect(pad, pad, w / 2, h); g.fillStyle = `rgba(150,70,255,${0.05 + 0.3 * rc})`; g.fillRect(pad + w / 2, pad, w / 2, h);
  g.strokeStyle = "#7eb5cd"; g.lineWidth = 2; g.strokeRect(pad, pad, w, h);
  if (!ch.open && !opts.noWall) { g.fillStyle = "#e8f4fb"; g.fillRect(pad + w / 2 - 3, pad, 6, h); } else { g.setLineDash([6, 8]); g.beginPath(); g.moveTo(pad + w / 2, pad); g.lineTo(pad + w / 2, pad + h); g.strokeStyle = "rgba(231,245,255,.55)"; g.stroke(); g.setLineDash([]); }
  const q0 = ch.p[0];
  if (q0 && q0.tr.length > 1) { g.beginPath(); q0.tr.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.strokeStyle = GOLD; g.lineWidth = 2; g.stroke(); }
  for (let i = 1; i < ch.p.length; i++) { const q = ch.p[i]; g.beginPath(); g.arc(X(q.x), Y(q.y), 6, 0, 7); g.fillStyle = PURPLE; g.fill(); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1; g.stroke(); }
  if (q0) { g.beginPath(); g.arc(X(q0.x), Y(q0.y), 9, 0, 7); g.fillStyle = GOLD; g.shadowColor = GOLD; g.shadowBlur = 14; g.fill(); g.shadowBlur = 0; }
}
const trail = ch => { const q = ch.p[0]; q.tr.push([q.x, q.y]); if (q.tr.length > 90) q.tr.shift(); };

/* ================================= ORIENT ================================= */
/* Animation theatre: the kit's seven scenes */
const loop = (cv, fn) => { let last = performance.now(), on = true; const f = now => { if (!on) return; if (cv.isConnected) fn(Math.min(100, now - last) / 1000); last = now; requestAnimationFrame(f); }; requestAnimationFrame(f); return () => { on = false; }; };
const calm = () => document.documentElement.dataset.reducedMotion === "on";
export function theatre(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s0 = lab.s0 || { seen: {}, i: 0 };
  let i = S.i || 0, t = 0, playing = !calm(), hide = false;
  box.innerHTML = `<p class="sc-lede">${L("Seven animated scenes. Watch each one to the end. Use <b>Predict</b> to hide the labels and answer first.", "Siete escenas animadas. Mira cada una hasta el final. Usa <b>Predecir</b> para ocultar las etiquetas y contestar primero.")}</p>
    <canvas class="df-cv" width="1536" height="864" role="img"></canvas>
    <p class="sc-card df-cap" aria-live="polite"></p>
    <input type="range" min="0" max="1000" value="0" style="width:100%" aria-label="${L("Scene progress", "Avance de la escena")}">
    <div class="sc-ctrl"><button type="button" class="sc-btn sc-btn--ghost" data-a="prev">◀</button><button type="button" class="sc-btn" data-a="play"></button><button type="button" class="sc-btn sc-btn--ghost" data-a="next">▶</button><button type="button" class="sc-btn sc-btn--ghost" data-a="predict"></button></div>
    <div class="sc-pills"></div>`;
  const cv = box.querySelector("canvas"), art = makeArt(cv), range = box.querySelector("input"), q = s => box.querySelector(`[data-a="${s}"]`);
  function labels() { q("play").textContent = playing ? L("Pause", "Pausa") : L("Play", "Reproducir"); q("predict").textContent = hide ? L("Reveal answer", "Ver respuesta") : L("Predict", "Predecir");
    box.querySelector(".sc-pills").innerHTML = art.scenes.map((x, k) => `<button type="button" class="sc-pill ${k === i ? "is-on" : ""} ${S.seen[k] ? "done" : ""}" data-k="${k}" aria-label="${art.tl(x[0]).replace('|', ' ')}">${k + 1}</button>`).join("");
    box.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => go(+b.dataset.k)));
    box.querySelector(".df-cap").textContent = art.tl(art.scenes[i][0]).replace('|', ' ') + ": " + art.tl(art.scenes[i][hide ? 5 : 2]) + (hide ? "" : "");
    cv.setAttribute("aria-label", art.tl(art.scenes[i][0]) + ". " + art.tl(art.scenes[i][hide ? 5 : 2])); }
  function paint() { art.setHidden(hide); art.render(i, t); range.value = t * 1000; }
  function seen() { if (S.seen[i]) return; S.seen[i] = 1; sim.saveState(); addXp(5, q("play")); sim.recordTrial({ station: L("Animation Theatre", "Teatro animado"), setting: art.tl(art.scenes[i][0]).replace('|', ' '), value: (i + 1) + " / 7", result: art.tl(art.scenes[i][2]) }); labels(); if (Object.keys(S.seen).length === 7) done("s0"); }
  function go(k) { i = (k + 7) % 7; S.i = i; sim.saveState(); t = calm() ? .7 : 0; labels(); paint(); }
  q("prev").onclick = () => go(i - 1); q("next").onclick = () => go(i + 1);
  q("play").onclick = () => { playing = !playing; if (playing && t >= 1) t = 0; labels(); };
  q("predict").onclick = () => { hide = !hide; playing = !hide && !calm(); if (hide) t = 0; labels(); paint(); };
  range.oninput = () => { t = range.value / 1000; playing = false; labels(); paint(); if (t > .9 && !hide) seen(); };
  labels(); paint();
  return loop(cv, dt => { if (playing) { t += dt / 8; if (t >= 1) { t = 1; playing = false; labels(); } if (t > .9 && !hide) seen(); } paint(); });
}


export function orient(host) {
  const K = [
    ["Random motion", "Movimiento al azar", "#ffcd66", "Particles of a gas or liquid are always moving and bouncing, in every direction, with no push from outside.", "Las partículas de un gas o líquido siempre se mueven y chocan, en todas las direcciones, sin ningún empujón de fuera."],
    ["Concentration gradient", "Gradiente de concentración", "#d496ff", "A difference in how crowded the particles are between two places: a lot here, only a few there.", "Una diferencia en cuántas partículas hay entre dos lugares: muchas aquí, pocas allá."],
    ["Net movement", "Movimiento neto", "#63ebcd", "Particles cross BOTH ways. More cross from the crowded side, so overall (net) they spread from high to low concentration.", "Las partículas cruzan en AMBOS sentidos. Cruzan más desde el lado lleno, así que en total (neto) se esparcen de alta a baja concentración."],
    ["Dynamic equilibrium", "Equilibrio dinámico", "#71ceff", "Once evenly spread, there is no net movement, but the particles keep moving. Crossings in each direction are equal.", "Cuando están repartidas por igual no hay movimiento neto, pero las partículas siguen moviéndose. Los cruces en cada sentido son iguales."],
  ];
  host.innerHTML = `<p class="q__hint">${L("Diffusion is the net movement of particles from a region of higher concentration to a region of lower concentration, caused by their random motion. Tap each card to open it.", "La difusión es el movimiento neto de partículas desde una región de mayor concentración a una de menor concentración, causado por su movimiento al azar. Toca cada tarjeta para abrirla.")}</p>
    <div class="df-keys">${K.map((k, i) => `<button type="button" class="df-key" style="--c:${k[2]}" aria-expanded="false"><svg viewBox="0 0 120 60" aria-hidden="true">${[...Array(i === 1 ? 9 : 6)].map((_, j) => `<circle cx="${i === 1 ? 14 + (j % 3) * 14 : 18 + j * 17}" cy="${i === 1 ? 14 + ((j / 3) | 0) * 14 : 18 + ((j * 7) % 24)}" r="5" fill="${k[2]}"/>`).join("")}${i === 2 ? `<path d="M30 52H92" stroke="${k[2]}" stroke-width="3"/><path d="M92 52l-8-5v10z" fill="${k[2]}"/>` : ""}${i === 3 ? `<path d="M60 4V56" stroke="${k[2]}" stroke-dasharray="4 4"/>` : ""}</svg><b>${L(k[0], k[1])}</b><span>${L(k[3], k[4])}</span></button>`).join("")}</div>`;
  host.querySelectorAll(".df-key").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, b.style.getPropertyValue("--c"), 8); }));
}

/* =============================== OBSERVATION ============================== */
export function observation(host, sim) {
  sim.state.obs = sim.state.obs || {}; const seen = sim.state.obs;
  const N = [
    [L("The purple dye spreads out all by itself: nobody stirred it.", "El colorante morado se esparce solo: nadie lo removió."), L("The dye spread without stirring", "El colorante se esparció sin remover")],
    [L("It is dark where the particles started and pale where there are few.", "Está oscuro donde empezaron las partículas y pálido donde hay pocas."), L("Darker where there are more particles", "Más oscuro donde hay más partículas")],
    [L("The gold particle wanders in a zig-zag, and it keeps moving even when the colour looks even.", "La partícula dorada zigzaguea y sigue moviéndose aunque el color parezca parejo."), L("The gold particle zig-zags and never stops", "La partícula dorada zigzaguea y nunca se detiene")],
  ];
  host.innerHTML = `<p class="q__hint">${L("Press Drop the dye and watch closely. Then tap each notice once you have seen it for yourself. There are no wrong answers.", "Pulsa Echar el colorante y mira con atención. Luego toca cada observación cuando la hayas visto tú mismo. No hay respuestas incorrectas.")}</p>
    <div class="df-obs"><canvas class="df-cv" width="1000" height="360" aria-label="${L("Dye particles spreading in water", "Partículas de colorante esparciéndose en agua")}"></canvas></div>
    <div class="df-row"><button type="button" class="sc-btn" id="ob-go">${L("Drop the dye", "Echar el colorante")}</button><span class="df-pill" id="ob-t">0 s</span></div>
    <div class="df-chips" id="ob-n">${N.map((n, i) => `<button type="button" class="df-chip ${seen[i] ? "on" : ""}" data-i="${i}">${i + 1}. ${n[1]}</button>`).join("")}</div>
    <div class="sc-note df-note" role="status" aria-live="polite">${L("Tap a notice.", "Toca una observación.")}</div>`;
  const cv = host.querySelector("canvas"), note = host.querySelector(".df-note"); let ch = new Chamber(100, 0, 7); ch.open = true; let run = false, ticks = 0;
  paintChamber(cv, ch, { noWall: true });
  ticker(() => { if (!run || !host.isConnected) return; ch.step(25, 1); trail(ch); ticks++; if (ticks > 900) run = false; });
  raf(() => { if (!host.isConnected) return; paintChamber(cv, ch, { noWall: true }); host.querySelector("#ob-t").textContent = (ticks / 30).toFixed(0) + " s"; });
  host.querySelector("#ob-go").addEventListener("click", e => { ch = new Chamber(100, 0, (Math.random() * 1e6) | 0); ch.open = true; ticks = 0; run = true; burstAt(e.currentTarget, PURPLE, 14); });
  host.querySelectorAll("#ob-n .df-chip").forEach(b => b.addEventListener("click", () => {
    const i = +b.dataset.i; if (ticks < 120) { shake(b); note.textContent = L("Press Drop the dye first and watch for a few seconds.", "Primero pulsa Echar el colorante y mira unos segundos."); return; }
    note.textContent = N[i][0]; b.classList.add("on"); burstAt(b, BLUE, 8);
    if (!seen[i]) { seen[i] = 1; sim.saveState(); sim.recordTrial({ station: L("Observation", "Observación"), setting: L("Dye drop", "Gota de colorante"), value: "", result: N[i][0] }); }
  }));
}

/* ============================ STATION 1: THEATRE ============================ */
export function station1(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s1 = lab.s1 || { ran: {}, snaps: 0 };
  const PRE = { drop: [100, 0, L("Dye drop 100 | 0", "Gota 100 | 0")], skew: [90, 10, "90 | 10"], even: [50, 50, "50 | 50"] };
  let key = "drop", ch, temp = 25, mult = 1, openT = 0, pred = null, resolved = false; const stops = [];
  box.innerHTML = `<p class="sc-lede">${L("Two equal tanks, one gate. Pick a start, <b>predict</b>, then open the gate. Every particle only moves at random. The gold one leaves a trail so you can follow it.", "Dos tanques iguales y una compuerta. Elige un inicio, <b>predice</b> y abre la compuerta. Cada partícula se mueve solo al azar. La dorada deja una estela para seguirla.")}</p>
    <div class="sc-pills" id="s1-pre">${Object.entries(PRE).map(([k, v]) => `<button type="button" class="sc-pill ${S.ran[k] ? "done" : ""}" data-k="${k}">${v[2]}</button>`).join("")}</div>
    <canvas class="df-cv" id="s1-cv" width="1000" height="420" aria-label="${L("Particles in two tanks", "Partículas en dos tanques")}"></canvas>
    <div class="df-stats"><span>${L("LEFT", "IZQ.")}<b id="s1-l">0</b></span><span>${L("RIGHT", "DER.")}<b id="s1-r">0</b></span><span>${L("crossings", "cruces")} →<b id="s1-lr">0</b></span><span>${L("crossings", "cruces")} ←<b id="s1-rl">0</b></span><span>${L("NET", "NETO")}<b id="s1-n">0</b></span></div>
    <div class="df-pred" id="s1-pred"><p>${L("Prediction: once the gate opens, which side gains particles overall?", "Predicción: cuando se abra la compuerta, ¿qué lado gana partículas en total?")}</p><div class="df-chips">${chips([["left", L("The left side", "El lado izquierdo")], ["right", L("The right side", "El lado derecho")], ["none", L("Neither, the sides stay equal", "Ninguno, los lados siguen iguales")]])}</div></div>
    <div class="sc-ctrl"><button type="button" class="sc-btn" id="s1-open" disabled>${L("Open the gate", "Abrir la compuerta")}</button><button type="button" class="sc-btn sc-btn--ghost" id="s1-snap">${L("Log a snapshot", "Registrar instantánea")}</button><button type="button" class="sc-btn sc-btn--ghost" id="s1-reset">${L("Restart", "Reiniciar")}</button>
      <label class="df-lab">${L("Temperature", "Temperatura")} <input type="range" id="s1-t" min="5" max="45" value="25"> <b id="s1-tv">25 °C</b></label><label class="df-lab"><input type="checkbox" id="s1-fast"> ${L("Fast ×2", "Rápido ×2")}</label></div>
    <div class="sc-card" id="s1-msg" role="status" aria-live="polite">${L("Choose a start and make your prediction.", "Elige un inicio y haz tu predicción.")}</div>`;
  const $ = s => box.querySelector(s), cv = $("#s1-cv");
  function load(k) { key = k; const p = PRE[k]; ch = new Chamber(p[0], p[1], (Math.random() * 1e6) | 0); openT = 0; pred = null; resolved = false; box.querySelectorAll("#s1-pre .sc-pill").forEach(b => b.classList.toggle("is-on", b.dataset.k === k)); box.querySelectorAll("#s1-pred .df-chip").forEach(b => b.classList.remove("on")); $("#s1-open").disabled = true; $("#s1-msg").textContent = L("Make your prediction, then open the gate.", "Haz tu predicción y abre la compuerta."); }
  load("drop");
  box.querySelectorAll("#s1-pre .sc-pill").forEach(b => b.addEventListener("click", () => load(b.dataset.k)));
  box.querySelectorAll("#s1-pred .df-chip").forEach(b => b.addEventListener("click", () => { pred = b.dataset.id; box.querySelectorAll("#s1-pred .df-chip").forEach(x => x.classList.toggle("on", x === b)); $("#s1-open").disabled = ch.open; burstAt(b, MINT, 6); }));
  $("#s1-open").addEventListener("click", e => { if (!pred) { shake($("#s1-pred")); return; } ch.open = true; $("#s1-open").disabled = true; $("#s1-msg").textContent = L("Gate open. Watch the crossings both ways.", "Compuerta abierta. Mira los cruces en ambos sentidos."); burstAt(e.currentTarget, PURPLE, 14); });
  $("#s1-reset").addEventListener("click", () => load(key));
  $("#s1-t").addEventListener("input", e => { temp = +e.target.value; $("#s1-tv").textContent = temp + " °C"; });
  $("#s1-fast").addEventListener("change", e => { mult = e.target.checked ? 2 : 1; });
  $("#s1-snap").addEventListener("click", e => {
    if (!ch.open) { shake($("#s1-snap")); $("#s1-msg").textContent = L("Open the gate first.", "Primero abre la compuerta."); return; }
    const l = ch.left(), net = ch.lr - ch.rl; sim.recordTrial({ station: L("Particle Theatre", "Teatro de partículas"), setting: `${PRE[key][2]}, ${temp} °C, ${(openT / 30).toFixed(0)} s`, value: net, result: `${L("left", "izq.")} ${l} | ${L("right", "der.")} ${ch.n - l}; → ${ch.lr}, ← ${ch.rl}` });
    S.snaps++; sim.saveState(); addXp(5, e.currentTarget); $("#s1-msg").textContent = L(`Snapshot logged: net crossings ${net}.`, `Instantánea registrada: cruces netos ${net}.`);
  });
  stops.push(ticker(() => {
    ch.step(temp, mult); trail(ch); if (!ch.open) return; openT++;
    if (!resolved && openT >= 360) {
      resolved = true; const l = ch.left(), r = ch.n - l, net = ch.lr - ch.rl; const actual = Math.abs(l - r) <= 12 ? "none" : r > l ? "right" : "left"; const ok = pred === actual;
      S.ran[key] = true; sim.saveState(); box.querySelector(`#s1-pre [data-k=${key}]`).classList.add("done");
      const why = actual === "none" ? L("The sides are about equal, yet the particles kept crossing both ways: dynamic equilibrium. No net movement, but never stopped moving.", "Los lados están casi iguales, pero las partículas siguieron cruzando en ambos sentidos: equilibrio dinámico. No hay movimiento neto, pero nunca dejaron de moverse.") : L(`More particles crossed from the crowded side, so the net movement (${net}) was towards the emptier side. Some still crossed back.`, `Cruzaron más partículas desde el lado lleno, así que el movimiento neto (${net}) fue hacia el lado vacío. Algunas aún volvieron.`);
      $("#s1-msg").innerHTML = `${ok ? "✔ " + L("Your prediction was right.", "Tu predicción fue correcta.") : "✖ " + L("Not quite: check the crossings.", "No del todo: mira los cruces.")} ${esc(why)}`;
      if (ok) addXp(15, $("#s1-msg")); if (actual === "none") addXp(10, $("#s1-msg")); if (Object.keys(S.ran).length >= 3 && S.snaps >= 1) done("s1");
    }
  }));
  let last = ""; stops.push(raf(() => {
    paintChamber(cv, ch); const l = ch.left(), v = [l, ch.n - l, ch.lr, ch.rl, ch.lr - ch.rl].join(","); if (v === last) return; last = v; ["l", "r", "lr", "rl", "n"].forEach((id, i) => { $("#s1-" + id).textContent = v.split(",")[i]; });
  }));
  return () => stops.forEach(f => f());
}

/* ============================ STATION 2: CELL BATH ============================ */
export function station2(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s2 = lab.s2 || { runs: 0, out: {}, temp: {}, shape: {}, sub: {} };
  const SUBN = { oxygen: [L("Oxygen", "Oxígeno"), L("a small molecule the cell needs for respiration", "una molécula pequeña que la célula necesita para la respiración")], carbon: [L("Carbon dioxide", "Dióxido de carbono"), L("a waste gas made by respiration", "un gas de desecho de la respiración")], glucose: [L("Glucose", "Glucosa"), L("a sugar, a bigger molecule that crosses slowly", "un azúcar, una molécula mayor que cruza despacio")], protein: [L("Protein", "Proteína"), L("a huge molecule, too big to pass through the membrane", "una molécula enorme, demasiado grande para atravesar la membrana")] };
  let sub = "oxygen", outside = 200, temp = 25, shape = 0, running = false, ticks = 0, pred = null; const bath = new Bath(); const RUN = 300;
  box.innerHTML = `<p class="sc-lede">${L("A cell in a bath of one substance. Drag to rotate. Change ONE thing, predict, then run a 10-second experiment. At the membrane everything is random motion: no particle is ever pushed.", "Una célula en un baño de una sustancia. Arrastra para girar. Cambia UNA cosa, predice y haz un experimento de 10 segundos. En la membrana todo es movimiento al azar: ninguna partícula recibe empujones.")}</p>
    <div class="df-split"><div class="df-stage"><canvas id="s2-cv" tabindex="0" aria-label="${L("3D cell in a bath of particles. Drag or use arrow keys to rotate.", "Célula 3D en un baño de partículas. Arrastra o usa las flechas para girar.")}"></canvas><div class="df-hud"><span>${L("inside", "dentro")} <b id="s2-in">0</b></span><span>${L("entered", "entraron")} <b id="s2-e">0</b></span><span>${L("left", "salieron")} <b id="s2-x">0</b></span><span>${L("net", "neto")} <b id="s2-n">0</b></span><span id="s2-clock">—</span></div>
      <div class="df-rot"><button type="button" class="df-chip" data-r="-1" aria-label="${L("Rotate left", "Girar a la izquierda")}">⟲</button><button type="button" class="df-chip" data-r="1" aria-label="${L("Rotate right", "Girar a la derecha")}">⟳</button></div></div>
    <div class="df-panel"><p class="df-h">${L("1. Substance", "1. Sustancia")}</p><div class="df-chips" id="s2-sub">${chips(Object.entries(SUBN).map(([k, v]) => [k, v[0]]))}</div><p class="df-small" id="s2-subd"></p>
      <label class="df-lab2">${L("Amount outside the cell", "Cantidad fuera de la célula")} <b id="s2-ov">200</b><input type="range" id="s2-o" min="20" max="400" step="20" value="200"></label>
      <label class="df-lab2">${L("Temperature", "Temperatura")} <b id="s2-tv">25 °C</b><input type="range" id="s2-t" min="5" max="45" step="10" value="25"></label>
      <label class="df-lab2">${L("Cell shape", "Forma de la célula")} <b id="s2-sv"></b><input type="range" id="s2-s" min="0" max="1" step="0.5" value="0"></label>
      <p class="df-small" id="s2-geo"></p>
      <p class="df-h">${L("2. Predict the net movement", "2. Predice el movimiento neto")}</p><div class="df-chips" id="s2-pred">${chips([["in", L("Into the cell", "Hacia dentro")], ["out", L("Out of the cell", "Hacia fuera")], ["none", L("No net movement", "Sin movimiento neto")]])}</div>
      <button type="button" class="sc-btn sc-btn--big" id="s2-run" disabled>${L("Run 10 s experiment", "Hacer experimento de 10 s")}</button></div></div>
    <div class="df-checks" id="s2-chk"></div><div class="sc-card" id="s2-msg" role="status" aria-live="polite">${L("Pick settings, predict, then run.", "Elige ajustes, predice y ejecuta.")}</div>`;
  const $ = s => box.querySelector(s); const cv = $("#s2-cv");
  const cfg = () => ({ substance: sub, outside, shape, temp });
  const SHN = [L("Round", "Redonda"), L("Oval", "Ovalada"), L("Flat disc", "Disco plano")];
  function geo() { const ax = cellAxes(shape), a = area(ax), v = volume(ax); $("#s2-geo").innerHTML = `${L("Membrane area", "Área de la membrana")} <b>${a.toFixed(1)}</b> · ${L("volume", "volumen")} <b>${v.toFixed(1)}</b> · ${L("area : volume", "área : volumen")} <b>${(a / v).toFixed(1)}</b>`; $("#s2-sv").textContent = SHN[shape * 2]; }
  function chk() { const c = [[S.out, 2, L("Changed the amount outside", "Cambié la cantidad de fuera")], [S.temp, 2, L("Changed the temperature", "Cambié la temperatura")], [S.shape, 2, L("Changed the cell shape", "Cambié la forma de la célula")], [{ p: S.sub.protein }, 1, L("Tried a huge molecule", "Probé una molécula enorme")]]; const okAll = c.every(x => Object.keys(x[0]).filter(k => x[0][k]).length >= x[1]); $("#s2-chk").innerHTML = c.map(x => { const ok = Object.keys(x[0]).filter(k => x[0][k]).length >= x[1]; return `<span class="df-tick ${ok ? "ok" : ""}">${ok ? "✔" : "○"} ${x[2]}</span>`; }).join("") + `<span class="df-tick ${S.runs >= 6 ? "ok" : ""}">${S.runs >= 6 ? "✔" : "○"} ${L("6 runs", "6 ejecuciones")} (${S.runs})</span>`; if (S.runs >= 6 && okAll) done("s2"); }
  function setup() { bath.reset(cfg()); $("#s2-subd").textContent = SUBN[sub][1]; geo(); box.querySelectorAll("#s2-sub .df-chip").forEach(b => b.classList.toggle("on", b.dataset.id === sub)); }
  setup(); chk(); const scene = makeCellScene(cv, bath);
  box.querySelectorAll("#s2-sub .df-chip").forEach(b => b.addEventListener("click", () => { if (running) return; sub = b.dataset.id; if (sub === "carbon") { outside = 20; $("#s2-o").value = 20; $("#s2-ov").textContent = 20; } else if (outside < 100) { outside = 200; $("#s2-o").value = 200; $("#s2-ov").textContent = 200; } setup(); }));
  $("#s2-o").addEventListener("input", e => { if (running) return; outside = +e.target.value; $("#s2-ov").textContent = outside; setup(); });
  $("#s2-t").addEventListener("input", e => { if (running) return; temp = +e.target.value; $("#s2-tv").textContent = temp + " °C"; setup(); });
  $("#s2-s").addEventListener("input", e => { if (running) return; shape = +e.target.value; setup(); });
  box.querySelectorAll("#s2-pred .df-chip").forEach(b => b.addEventListener("click", () => { pred = b.dataset.id; box.querySelectorAll("#s2-pred .df-chip").forEach(x => x.classList.toggle("on", x === b)); $("#s2-run").disabled = running; burstAt(b, MINT, 6); }));
  box.querySelectorAll(".df-rot .df-chip").forEach(b => b.addEventListener("click", () => scene.rot(+b.dataset.r * .4, 0)));
  $("#s2-run").addEventListener("click", e => { if (!pred) { shake($("#s2-pred")); return; } bath.reset(cfg()); running = true; ticks = 0; $("#s2-run").disabled = true; burstAt(e.currentTarget, BLUE, 16); $("#s2-msg").textContent = L("Running… watch the particles cross the membrane both ways.", "En marcha… mira cómo las partículas cruzan la membrana en ambos sentidos."); });
  function finish() {
    running = false; const net = bath.entered - bath.left; const actual = SUBSTANCES[sub].perm === 0 ? "none" : Math.abs(net) <= 2 ? "none" : net > 0 ? "in" : "out"; const ok = pred === actual;
    S.runs++; S.out[outside] = 1; S.temp[temp] = 1; S.shape[shape] = 1; S.sub[sub] = 1; sim.saveState();
    sim.recordTrial({ station: L("Cell Bath", "Baño celular"), setting: `${SUBN[sub][0]}, ${L("outside", "fuera")} ${outside}, ${temp} °C, ${SHN[shape * 2]}`, value: net, result: `${L("entered", "entraron")} ${bath.entered}, ${L("left", "salieron")} ${bath.left}, ${L("net", "neto")} ${net >= 0 ? "+" : ""}${net}` });
    addXp(10 + (ok ? 10 : 0), $("#s2-run"));
    const why = SUBSTANCES[sub].perm === 0 ? L("The protein is too big to cross, so there was no movement at all.", "La proteína es demasiado grande para cruzar, así que no hubo ningún movimiento.") : actual === "none" ? L("Concentrations are close to equal, so crossings both ways balance: no net movement.", "Las concentraciones son casi iguales, así que los cruces en ambos sentidos se compensan: no hay movimiento neto.") : L(`Particles crossed both ways (${bath.entered} in, ${bath.left} out) but more came from the crowded side, so the net movement was ${actual === "in" ? "into" : "out of"} the cell.`, `Las partículas cruzaron en ambos sentidos (${bath.entered} entraron, ${bath.left} salieron) pero más venían del lado lleno, así que el movimiento neto fue ${actual === "in" ? "hacia dentro" : "hacia fuera"}.`);
    $("#s2-msg").innerHTML = `${ok ? "✔ " + L("Prediction correct.", "Predicción correcta.") : "✖ " + L("Different from your prediction.", "Distinto de tu predicción.")} ${L("Net", "Neto")}: <b>${net >= 0 ? "+" : ""}${net}</b>. ${esc(why)}`; $("#s2-run").disabled = !pred; burstAt($("#s2-msg"), ok ? MINT : GOLD, 18); chk();
  }
  const stop = ticker(() => { bath.step(running); if (running) { ticks++; if (ticks >= RUN) finish(); } });
  let last = ""; const stopR = raf(() => { const v = [bath.countIn(), bath.entered, bath.left].join(","); if (v !== last) { last = v; const a = v.split(","); $("#s2-in").textContent = a[0]; $("#s2-e").textContent = running || ticks ? a[1] : 0; $("#s2-x").textContent = running || ticks ? a[2] : 0; $("#s2-n").textContent = running || ticks ? bath.entered - bath.left : 0; } $("#s2-clock").textContent = running ? ((RUN - ticks) / 30).toFixed(1) + " s" : "—"; });
  return () => { stop(); stopR(); scene.dispose(); };
}

/* ============================ STATION 3: REAL PHOTOS ============================ */
export function station3(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s3 = lab.s3 || {};
  const FACT = [["dist", L("Shorter distance", "Distancia más corta")], ["area", L("Larger surface area", "Mayor superficie")], ["grad", L("Steeper gradient", "Gradiente más pronunciado")]];
  const PH = {
    alveoli: { name: L("Real lung tissue (light microscope)", "Tejido pulmonar real (microscopio óptico)"), pins: [
      { k: "sac", x: .16, y: .26, n: [L("An air sac (alveolus)", "Un saco de aire (alvéolo)"), L("A muscle fibre", "Una fibra muscular"), L("A blood vessel", "Un vaso sanguíneo")], a: 0, f: "area", t: L("Millions of tiny air sacs give oxygen a huge surface to diffuse across.", "Millones de sacos de aire diminutos dan al oxígeno una superficie enorme para difundir.") },
      { k: "wall", x: .41, y: .185, n: [L("A bronchiole", "Un bronquiolo"), L("A very thin wall, one cell thick", "Una pared finísima, de una célula de grosor"), L("A fat cell", "Una célula de grasa")], a: 1, f: "dist", t: L("The wall is so thin that oxygen has only a tiny distance to diffuse.", "La pared es tan fina que el oxígeno solo tiene una distancia mínima que difundir.") },
      { k: "bron", x: .5, y: .54, n: [L("A blood vessel", "Un vaso sanguíneo"), L("An air sac", "Un saco de aire"), L("A small airway (bronchiole)", "Una vía aérea pequeña (bronquiolo)")], a: 2, f: "grad", t: L("Breathing keeps bringing fresh air full of oxygen, so the gradient stays steep.", "Respirar trae aire fresco lleno de oxígeno, así que el gradiente se mantiene pronunciado.") },
      { k: "ves", x: .935, y: .19, n: [L("A bronchiole", "Un bronquiolo"), L("A blood vessel", "Un vaso sanguíneo"), L("An air sac", "Un saco de aire")], a: 1, f: "grad", t: L("Flowing blood carries the oxygen away, keeping the gradient steep.", "La sangre circulando se lleva el oxígeno y mantiene el gradiente pronunciado.") }] },
    rbc: { name: L("Real red blood cells (electron microscope)", "Glóbulos rojos reales (microscopio electrónico)"), pins: [
      { k: "disc", x: .39, y: .56, n: [L("A flat disc face", "La cara plana de un disco"), L("A nucleus", "Un núcleo"), L("A cell wall", "Una pared celular")], a: 0, f: "area", t: L("A flat disc has a large surface area for its volume, so oxygen can diffuse in and out quickly.", "Un disco plano tiene mucha superficie para su volumen, así que el oxígeno puede difundir rápido.") },
      { k: "dip", x: .62, y: .36, n: [L("The dip in the middle", "El hueco del centro"), L("A tail", "Una cola"), L("A chloroplast", "Un cloroplasto")], a: 0, f: "dist", t: L("The dip makes the cell thinner in the middle: oxygen has less distance to reach the haemoglobin.", "El hueco hace la célula más fina en el centro: el oxígeno recorre menos distancia hasta la hemoglobina.") }] },
  };
  box.innerHTML = `<p class="sc-lede">${L("Real photos of real tissue. Tap a numbered dot, name what you see, then decide which factor it speeds diffusion up.", "Fotos reales de tejido real. Toca un punto numerado, nombra lo que ves y decide qué factor acelera la difusión.")}</p>
    ${Object.entries(PH).map(([id, p]) => `<p class="sc-lbl">${p.name}</p><div class="sc-photo" data-id="${id}"><img src="photos/${id}.jpg" alt="${esc(p.name)}" draggable="false"></div>`).join("")}
    <div class="sc-card df-q" id="s3-q" role="status" aria-live="polite">${L("Tap a dot.", "Toca un punto.")}</div>
    <p class="sc-credit">${Object.keys(PH).map(id => `${esc(PH[id].name)}: ${PHOTO_CREDITS[id].who}, <a href="${PHOTO_CREDITS[id].url}" target="_blank" rel="noopener">${PHOTO_CREDITS[id].lic}</a>`).join(" · ")} (Wikimedia Commons)</p>`;
  const q = box.querySelector("#s3-q"), total = Object.values(PH).reduce((n, p) => n + p.pins.length, 0);
  const progress = () => Object.keys(S).filter(k => S[k] === 2).length;
  box.querySelectorAll(".sc-photo").forEach(w => PH[w.dataset.id].pins.forEach((p, i) => {
    const key = w.dataset.id + p.k, b = document.createElement("button"); b.type = "button"; b.className = "sc-pin" + (S[key] === 2 ? " seen" : ""); b.style.left = p.x * 100 + "%"; b.style.top = p.y * 100 + "%"; b.textContent = i + 1; b.setAttribute("aria-label", `${L("Dot", "Punto")} ${i + 1}`);
    b.addEventListener("click", () => {
      const ask1 = () => { q.innerHTML = `<b>${L("What is this?", "¿Qué es esto?")}</b><div class="df-chips">${chips(p.n.map((x, j) => [j, x]))}</div>`; q.querySelectorAll(".df-chip").forEach(c => c.addEventListener("click", () => { if (+c.dataset.id === p.a) { burstAt(c, MINT, 8); ask2(); } else { shake(c); c.classList.add("bad"); if (!q.querySelector(".df-hintx")) q.insertAdjacentHTML("beforeend", `<p class="df-small df-hintx">${L("Look again at where the dot is.", "Mira otra vez dónde está el punto.")}</p>`); } })); };
      const ask2 = () => { q.innerHTML = `<b>${L("Which factor does it speed up?", "¿Qué factor acelera?")}</b><div class="df-chips">${chips(FACT)}</div>`; q.querySelectorAll(".df-chip").forEach(c => c.addEventListener("click", () => { if (c.dataset.id === p.f) { q.innerHTML = `✔ <b>${FACT.find(f => f[0] === p.f)[1]}.</b> ${esc(p.t)}`; b.classList.add("seen"); burstAt(b, GOLD, 12); if (S[key] !== 2) { S[key] = 2; sim.saveState(); addXp(12, b); sim.recordTrial({ station: L("Photo Lab", "Laboratorio de fotos"), setting: p.n[p.a], value: "", result: FACT.find(f => f[0] === p.f)[1] }); if (progress() >= total) done("s3"); } } else { shake(c); c.classList.add("bad"); } })); };
      ask1();
    });
    w.append(b);
  }));
  return () => {};
}

/* ================================ STATION 4: RACE ================================ */
export function station4(box, ctx) {
  const { sim, lab, addXp, done } = ctx; const S = lab.s4 = lab.s4 || { races: 0, warm: 0 };
  const KINDS = [["gas", L("Gas (scent in air)", "Gas (olor en el aire)"), "#ffb759"], ["liquid", L("Liquid (dye in water)", "Líquido (colorante en agua)"), PURPLE], ["solid", L("Solid (metal crystal)", "Sólido (cristal de metal)"), GOLD]];
  let lanes, running = false, ticks = 0, pred = null, warm = false; const RACE = 600;
  box.innerHTML = `<p class="sc-lede">${L("The same kind of dye particles start at the left of three materials. After 20 seconds, how far across has each one spread? Can particles diffuse through a solid at all?", "Partículas del mismo colorante empiezan a la izquierda de tres materiales. Tras 20 segundos, ¿hasta dónde se ha esparcido cada una? ¿Pueden difundir las partículas en un sólido?")}</p>
    ${KINDS.map(k => `<div class="df-lane"><span style="color:${k[2]}">${k[1]}</span><canvas id="s4-${k[0]}" width="800" height="${k[0] === "solid" ? 200 : 120}"></canvas><b id="s4-p-${k[0]}">0%</b></div>`).join("")}
    <div class="df-pred"><p>${L("Prediction: which material will have the most particles past the halfway line after 20 s?", "Predicción: ¿qué material tendrá más partículas pasada la línea de la mitad tras 20 s?")}</p><div class="df-chips" id="s4-pred">${chips(KINDS.map(k => [k[0], k[1]]))}</div></div>
    <div class="sc-ctrl"><button type="button" class="sc-btn" id="s4-go" disabled>${L("Start the race", "Empezar la carrera")}</button><label class="df-lab"><input type="checkbox" id="s4-warm"> ${L("Warm it up (45 °C)", "Calentar (45 °C)")}</label><span class="df-pill" id="s4-clock">20.0 s</span></div>
    <div class="sc-card" id="s4-msg" role="status" aria-live="polite">${L("Predict, then start.", "Predice y empieza.")}</div>`;
  const $ = s => box.querySelector(s);
  function reset() { lanes = { gas: new Lane("gas", 11), liquid: new Lane("liquid", 12), solid: new SolidLane(13) }; ticks = 0; }
  reset();
  box.querySelectorAll("#s4-pred .df-chip").forEach(b => b.addEventListener("click", () => { pred = b.dataset.id; box.querySelectorAll("#s4-pred .df-chip").forEach(x => x.classList.toggle("on", x === b)); $("#s4-go").disabled = running; }));
  $("#s4-go").addEventListener("click", e => { warm = $("#s4-warm").checked; reset(); running = true; $("#s4-go").disabled = true; burstAt(e.currentTarget, GOLD, 16); });
  const stop = ticker(() => {
    if (!running) return; const T = warm ? 45 : 25; for (const k in lanes) lanes[k].step(T); ticks++;
    if (ticks >= RACE) {
      running = false; const r = { gas: lanes.gas.past(), liquid: lanes.liquid.past(), solid: lanes.solid.past() }; const best = Object.keys(r).sort((a, b) => r[b] - r[a])[0]; const ok = pred === best;
      S.races++; if (warm) S.warm++; sim.saveState(); addXp(15 + (ok ? 10 : 0), $("#s4-go"));
      sim.recordTrial({ station: L("Diffusion Race", "Carrera de difusión"), setting: warm ? "45 °C" : "25 °C", value: r.gas, result: `${L("gas", "gas")} ${r.gas}%, ${L("liquid", "líquido")} ${r.liquid}%, ${L("solid", "sólido")} ${r.solid}%` });
      $("#s4-msg").innerHTML = `${ok ? "✔ " + L("Prediction correct.", "Predicción correcta.") : "✖ " + L("The gas won.", "Ganó el gas.")} ${L(`Past halfway: gas ${r.gas}%, liquid ${r.liquid}%, solid ${r.solid}%. Gas particles are far apart and move freely, so they spread fastest. Liquid particles keep bumping into each other. In a solid, particles are locked in a lattice: they only move when an atom jumps into an empty site (the dashed gap), so diffusion is real but extremely slow.`, `Pasada la mitad: gas ${r.gas}%, líquido ${r.liquid}%, sólido ${r.solid}%. Las partículas de gas están muy separadas y se mueven libres, así que se esparcen más rápido. Las del líquido chocan constantemente. En un sólido las partículas están fijas en una red: solo se mueven cuando un átomo salta a un hueco vacío (el círculo discontinuo), así que la difusión existe pero es muy lenta.`)}`;
      $("#s4-go").disabled = !pred; burstAt($("#s4-msg"), ok ? MINT : GOLD, 16); if (S.races >= 2 && S.warm >= 1) done("s4");
    }
  });
  const stopR = raf(() => {
    $("#s4-clock").textContent = ((RACE - ticks) / 30).toFixed(1) + " s";
    for (const [k, , col] of KINDS) { const cv = $("#s4-" + k), g = cv.getContext("2d"), W = cv.width, H = cv.height, ln = lanes[k]; g.fillStyle = "#061428"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(231,245,255,.5)"; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]);
      if (k === "solid") { const cw = W / ln.cols, ch = H / ln.rows; for (const a of ln.g) { const x = (a.c + .5) * cw, y = (a.w + .5) * ch; if (a.hole) { g.setLineDash([4, 4]); g.strokeStyle = GOLD; g.beginPath(); g.arc(x, y, 13, 0, 7); g.stroke(); g.setLineDash([]); continue; } const jx = Math.sin(a.c * 7 + a.w * 3 + performance.now() / 90) * 1.6, jy = Math.cos(a.c * 5 + a.w * 11 + performance.now() / 110) * 1.6; g.beginPath(); g.arc(x + jx, y + jy, 13, 0, 7); g.fillStyle = a.dye ? PURPLE : "#5a86b0"; g.fill(); g.strokeStyle = "rgba(255,255,255,.4)"; g.stroke(); } }
      else for (const q of ln.p) { g.beginPath(); g.arc(q.x * (W - 20) + 10, q.y * (H - 20) + 10, 5, 0, 7); g.fillStyle = col; g.fill(); }
      $("#s4-p-" + k).textContent = ln.past() + "%"; }
  });
  return () => { stop(); stopR(); };
}
