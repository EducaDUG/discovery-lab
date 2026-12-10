/* Core Practical 4: Diffusion and Osmosis Lab (Pearson Edexcel IGCSE Biology 2.15-2.17, Paper 1).
   Station A: agar cubes (diffusion, SA:V). Station B: potato strips in sucrose (osmosis). Results decided here; bench.js displays them.
   Timers use setInterval (wall clock), never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=33";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=26";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench, SIZES } from "./bench.js?v=3";

/* ------------------------------------------------------------------ model */
const CONCS = [0, .2, .4, .6, .8];
const cubeTime = (s, noise) => [3, 11, 25][SIZES.indexOf(s)] * (1 + noise);
const pctOf = (c, noise) => 18 - 52 * c + noise * 2.4;
const RANKS = [[0, () => L("Trainee", "Aprendiz")], [120, () => L("Lab Assistant", "Ayudante de laboratorio")], [300, () => L("Lab Technician", "Técnico de laboratorio")], [520, () => L("Chief Physiologist", "Fisiólogo jefe")]];
const MAXXP = 800;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const mmss = m => String(Math.floor(m)).padStart(2, "0") + ":" + String(Math.round((m % 1) * 60)).padStart(2, "0");
const f1 = v => (Math.round(v * 10) / 10).toString();
const TICK = 150;
const SAV = { 1: "6 : 1", 2: "3 : 1", 3: "2 : 1" };

const TERMS = [
  ["phen", L("Diffusion", "Difusión"), L("The net movement of particles from where they are in HIGH concentration to where they are in LOW concentration, down a concentration gradient. It needs no energy. In the photo the pink has spread from the top.", "El movimiento neto de partículas desde donde hay ALTA concentración hasta donde hay BAJA concentración, a favor del gradiente de concentración. No necesita energía. En la foto el rosa se ha extendido desde arriba.")],
  ["pot", L("Osmosis", "Ósmosis"), L("The net movement of WATER molecules from a dilute solution to a more concentrated solution through a partially permeable membrane. In the potato, water was drawn in and filled the hollow.", "El movimiento neto de moléculas de AGUA desde una disolución diluida hasta una más concentrada a través de una membrana parcialmente permeable. En la patata, el agua entró y llenó el hueco.")],
  ["plas", L("Plasmolysis", "Plasmólisis"), L("In a strong solution a plant cell loses water by osmosis, its contents shrink and the membrane pulls away from the cell wall. In pure water the cell stays turgid.", "En una disolución fuerte una célula vegetal pierde agua por ósmosis, su contenido se encoge y la membrana se separa de la pared celular. En agua pura la célula se mantiene turgente.")],
];
const NOTICE = [
  { p: "pot", x: .5, y: .3, t: () => L("This hollow filled with liquid: water moved INTO the potato tissue by osmosis, from the dilute solution outside.", "Este hueco se llenó de líquido: el agua entró EN el tejido de la patata por ósmosis, desde la disolución diluida de fuera.") },
  { p: "pot", x: .5, y: .78, t: () => L("The potato is surrounded by liquid, but only water can pass through the cell membranes: they are partially permeable.", "La patata está rodeada de líquido, pero solo el agua pasa por las membranas celulares: son parcialmente permeables.") },
  { p: "plas", x: .55, y: .3, t: () => L("Deep pink, shrunken contents: this cell lost water and is plasmolysed.", "Contenido rosa intenso y encogido: esta célula perdió agua y está plasmolizada.") },
  { p: "plas", x: .45, y: .58, t: () => L("The cell wall keeps its shape even when the contents shrink: only plants have a rigid wall.", "La pared celular mantiene su forma aunque el contenido se encoja: solo las plantas tienen una pared rígida.") },
  { p: "phen", x: .5, y: .38, t: () => L("Most concentrated pink at the top: particles spread DOWN the concentration gradient.", "El rosa más concentrado está arriba: las partículas se extienden A FAVOR del gradiente de concentración.") },
  { p: "phen", x: .5, y: .85, t: () => L("Paler at the bottom: a lower concentration. Diffusion is faster when the gradient is steeper.", "Más pálido abajo: concentración menor. La difusión es más rápida con un gradiente más pronunciado.") },
];

let bench = null, runTimer = null;

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: pink dye was dropped in at the top of this flask. Tap where the pink is MOST concentrated.", "Comprueba en la foto: se dejó caer colorante rosa en la parte superior de este matraz. Toca dónde el rosa está MÁS concentrado.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:300px"><img src="${img("phen")}" alt="${L("A conical flask with pink liquid, deepest pink at the top and paler towards the bottom", "Un matraz con líquido rosa, más intenso arriba y más pálido hacia abajo")}">
          ${[[.5, .4, "1"], [.5, .68, "2"], [.5, .88, "3"]].map(s => `<button type="button" class="cc-pin" data-s="${s[2]}" style="left:${s[0] * 100}%;top:${s[1] * 100}%" aria-label="${s[2]}">${s[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["phen", "pot", "plas"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#7dffb4", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "1") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! The colour is densest where it started. Particles move from high to low concentration: that is diffusion.", "¡Sí! El color es más denso donde empezó. Las partículas van de alta a baja concentración: eso es difusión."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = L("That part is paler: the dye has already spread out there. Look for the deepest pink.", "Esa parte es más pálida: el colorante ya se ha extendido allí. Busca el rosa más intenso."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt) => `<div><div class="cc-photo"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Three REAL photos: a potato that drew in water, plant cells that lost water, and dye spreading in a flask. Tap every pin. Nothing here is marked.", "Tres fotos REALES: una patata que absorbió agua, células vegetales que perdieron agua y un colorante extendiéndose en un matraz. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("pot", L("A hollowed potato half in a dish with liquid collected in the hollow", "Media patata ahuecada en una placa con líquido recogido en el hueco"))}${fig("plas", L("Red onion cells under the microscope, some with shrunken pink contents", "Células de cebolla roja al microscopio, algunas con el contenido rosa encogido"))}${fig("phen", L("A flask where pink dye is spreading from the top", "Un matraz donde el colorante rosa se extiende desde arriba"))}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["pot", "plas", "phen"])}</p>`;
    const note = host.querySelector(".cc-note");
    host.querySelectorAll(".cc-pin").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i; note.textContent = NOTICE[i].t(); b.classList.add("seen"); burstAt(b, "#6fd6ff", 10); sfx("tick");
      if (!seen[i]) { seen[i] = 1; sim.saveState(); }
      if (Object.keys(seen).length === NOTICE.length) note.textContent += " ✔ " + L("All six noticed. Next, choose the scientific question.", "Las seis observadas. Ahora elige la pregunta científica.");
    }));
  },

  investigate(host, sim) {
    if (bench) { bench.dispose(); bench = null; }
    clearInterval(runTimer);
    const st = sim.state;
    st.xp = st.xp || 0; st.tab = st.tab || "plan"; st.station = st.station || "agar"; st.runs = st.runs || []; st.goggles = !!st.goggles; st.lapses = st.lapses || 0;
    st.plan = st.plan || {}; st.plotC = st.plotC || []; st.plotP = st.plotP || []; st.exam = st.exam || {};

    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles et-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs et-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="agar">${L("Agar cubes", "Cubos de agar")}</button><button type="button" data-cam="potato">${L("Potato tubes", "Tubos de patata")}</button><button type="button" data-cam="whole">${L("Whole bench", "Toda la mesa")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
        <div class="cc-panel" aria-live="polite"></div></div>
      <div class="ft-gridwrap"></div><div class="cc-fin"></div><div class="cc-bonus"></div>`;
    host.append(game);
    game.querySelector(".cc-hud").append(muteButton());
    const stage = game.querySelector(".cc-stage3d"), panel = game.querySelector(".cc-panel"), tabs = game.querySelector(".et-tabs"), gridwrap = game.querySelector(".ft-gridwrap"), fin = game.querySelector(".cc-fin"), bonus = game.querySelector(".cc-bonus");
    bench = mountBench(stage);
    const B = bench || new Proxy({}, { get: () => () => {} });
    game.querySelectorAll("[data-cam]").forEach(b => b.addEventListener("click", () => B.zone(b.dataset.cam)));

    const gog = game.querySelector(".et-goggles");
    const paintGog = () => { gog.textContent = st.goggles ? L("🥽 Goggles ON", "🥽 Gafas PUESTAS") : L("🥽 Put goggles on", "🥽 Ponte las gafas"); gog.setAttribute("aria-pressed", String(st.goggles)); gog.classList.toggle("is-on", st.goggles); };
    gog.addEventListener("click", () => { st.goggles = !st.goggles; sim.saveState(); paintGog(); sfx(st.goggles ? "ok" : "tick"); if (st.goggles) burstAt(gog, "#6fd6ff", 10); });
    paintGog();
    function safety(el, msg) { if (st.goggles) return true; st.lapses++; sim.saveState(); shake(gog); shake(el); sfx("bad"); sim.toast(msg, "info"); return false; }

    /* ---------------- derived data ---------------- */
    const fair = (exp) => st.runs.filter(r => r.fair && r.exp === exp);
    const mean = (exp, cond) => { const rs = fair(exp).filter(r => r.cond === cond); return rs.length ? rs.reduce((a, r) => a + r.v, 0) / rs.length : null; };
    const cubesDone = () => [...new Set(fair("cube").map(r => r.cond))].sort((a, b) => a - b);
    const potDone = () => [...new Set(fair("pot").map(r => r.cond))].sort((a, b) => a - b);
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivc", L("Side length of the agar cube", "Longitud del lado del cubo de agar"), "iv"], ["dvc", L("Time for the cube to turn colourless", "Tiempo hasta que el cubo queda incoloro"), "dv"],
      ["cvc", L("Volume and concentration of the acid", "Volumen y concentración del ácido"), "cv"], ["ivp", L("Concentration of the sucrose solution", "Concentración de la disolución de sacarosa"), "iv"],
      ["dvp", L("Percentage change in mass of the potato", "Cambio porcentual de masa de la patata"), "dv"], ["cvp", L("Length of the potato strip and time in solution", "Longitud de la tira de patata y tiempo en la disolución"), "cv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.acc ? 1 : 0));
      if (t === "run") return (cubesDone().length ? 1 : 0) + (potDone().length >= 1 && cubesDone().length === 3 ? 1 : 0) + (cubesDone().length === 3 && potDone().length === 5 ? 1 : 0);
      if (t === "graph") return (st.plotC.length === 3 && st.plotP.length === 5 ? 1 : 0) + (st.sav ? 1 : 0) + (st.iso ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and safety", "Variables y seguridad")], run: [L("Run the tests", "Haz las pruebas"), L("Two bench stations", "Dos estaciones")], graph: [L("Graphs", "Gráficas"), L("Plot and analyse", "Dibuja y analiza")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
    function hud() {
      game.querySelector(".cc-hud__rank b").textContent = rankOf(st.xp);
      game.querySelector(".cc-hud__xp span").textContent = `${st.xp} XP`;
      game.querySelector(".cc-hud__bar i").style.width = Math.min(100, st.xp / MAXXP * 100) + "%";
      game.querySelector(".cc-hud__stars").textContent = `★ ${ALLTABS.reduce((a, t) => a + starsFor(t), 0)}/12`;
      tabs.innerHTML = ALLTABS.map((t, i) => `<button type="button" role="tab" class="cc-tab${st.tab === t ? " is-on" : ""}" aria-selected="${st.tab === t}" data-tab="${t}"><small>${L("Station", "Estación")} ${i + 1} · ${TABNAME[t][1]}</small><b>${TABNAME[t][0]}</b><i>${starStr(starsFor(t))}</i></button>`).join("");
      tabs.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { if (st.tab === b.dataset.tab) return; st.tab = b.dataset.tab; sim.saveState(); sfx("tick"); clearInterval(runTimer); run = null; render(); hud(); }));
    }
    function gain(n, el) { const before = rankOf(st.xp); st.xp += n; sim.saveState(); floatText(el, `+${n} XP`); hud(); const after = rankOf(st.xp); if (after !== before) { sfx("win"); const d = document.createElement("div"); d.className = "cc-rankup"; d.innerHTML = `<small>${L("Promoted", "Ascenso")}</small>${after}`; document.body.append(d); setTimeout(() => d.remove(), 2700); } }

    function grid() {
      const rows = st.runs;
      const meanRows = [];
      [["cube", SIZES, c => c + " cm", L("time (min)", "tiempo (min)")], ["pot", CONCS, c => c + " M", "%"]].forEach(([e, list, fmt]) => list.forEach(c => { const m = mean(e, c); if (m != null) meanRows.push(`<tr><td>${e === "cube" ? L("Cube", "Cubo") : L("Potato", "Patata")}</td><td><b>${fmt(c)}</b></td><td><b>${L("mean", "media")}</b></td><td><b>${f1(m)}${e === "pot" ? " %" : " min"}</b></td><td></td></tr>`); }));
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Test", "Prueba")}</th><th>${L("Condition", "Condición")}</th><th>${L("Repeat", "Repet.")}</th><th>${L("Result", "Resultado")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${r.exp === "cube" ? L("Cube", "Cubo") : L("Potato", "Patata")}</td><td>${r.exp === "cube" ? r.cond + " cm" : r.cond + " M"}</td><td>${r.rep}</td><td>${f1(r.v)}${r.exp === "pot" ? " %" : " min"}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}${meanRows.join("")}
        </tbody></table></div><p class="cc-hint">${L("Means use fair runs only. Every run is also logged in your Investigation Record.", "Las medias usan solo ensayos justos. Cada ensayo también queda en tu Registro.")}</p>` : `<p class="cc-hint">${L("No runs yet. Go to the Run the tests station.", "Aún no hay ensayos. Ve a la estación Haz las pruebas.")}</p>`}`;
    }

    let run = null;
    function render() { clearInterval(runTimer); ({ plan: renderPlan, run: renderRun, graph: renderGraph, exam: renderExam })[st.tab](); }

    /* ---- Plan ---- */
    function renderPlan() {
      B.zone("whole");
      const lab = { iv: L("Independent", "Independiente"), dv: L("Dependent", "Dependiente"), cv: L("Control", "De control") };
      panel.innerHTML = `<h3 class="cc-h">${L("Plan fair tests", "Planifica pruebas justas")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Safety: which precaution is right when working with the hydrochloric acid and the knife?", "Seguridad: ¿qué precaución es correcta al trabajar con el ácido clorhídrico y el cuchillo?")}</p>${quick("safe", [L("Wear goggles and cut away from your body on a tile", "Llevar gafas y cortar alejándose del cuerpo sobre una placa"), L("Taste the agar to see whether it is safe", "Probar el agar para ver si es seguro"), L("Cut the cubes in your hand to hold them still", "Cortar los cubos en la mano para sujetarlos"), L("Keep the goggles on your head until you spill acid", "Dejar las gafas en la cabeza hasta que se derrame ácido")], 0, L("Goggles protect your eyes from acid, and cutting on a tile, away from your body, prevents cuts.", "Las gafas protegen los ojos del ácido y cortar sobre una placa, alejándose del cuerpo, evita cortes."))}
        <p class="cc-q">${L("Surface moisture on a potato strip would change its mass. How do you avoid this error?", "La humedad superficial de una tira de patata cambiaría su masa. ¿Cómo se evita este error?")}</p>${quick("acc", [L("Blot each strip dry with a paper towel before weighing", "Secar cada tira con papel absorbente antes de pesarla"), L("Weigh the strip while it is still dripping wet", "Pesar la tira mientras todavía gotea"), L("Leave the strips in the solution for longer", "Dejar las tiras más tiempo en la disolución"), L("Use a bigger strip so the water matters less", "Usar una tira mayor para que el agua importe menos")], 0, L("Blotting removes surface solution so the balance measures only the mass of the potato tissue.", "Secar elimina la disolución de la superficie y la balanza mide solo la masa del tejido de la patata."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#7dffb4", 12); gain(6, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME so only the variable you change can explain a difference.", "Todavía no: debe ser IGUAL para que solo la variable que cambias explique las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE.", "Todavía no: la variable dependiente es la que MIDES."); }
      })));
      wireQuick();
    }
    function quick(key, opts, ans, why) {
      if (st.plan[key]) return `<div class="cc-fb good">${why}</div>`;
      const idx = opts.map((o, i) => i); const r = rng(key.length * 77 + 9); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      return `<div class="cc-steps et-qk" data-key="${key}" data-ans="${ans}">${idx.map(i => `<button type="button" class="cc-chip" data-i="${i}">${opts[i]}</button>`).join("")}</div><div class="cc-fb" role="status"></div>`;
    }
    function wireQuick() {
      panel.querySelectorAll(".et-qk").forEach(q => q.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const fb = q.nextElementSibling;
        if (+b.dataset.i === +q.dataset.ans) { st.plan[q.dataset.key] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#7dffb4", 12); gain(8, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Not quite. Think again.", "Todavía no. Piénsalo otra vez."); }
      })));
    }

    /* ---- Run the tests ---- */
    function newRun(station) {
      return station === "agar" ? { s: "agar", size: 2, vol: 20, cut: false, ass: false, inAcid: false, prog: 0, min: 0, running: false, done: false, assist: false }
        : { s: "pot", c: .4, len: 3, cut: false, w0: false, in: false, wait: false, blot: false, w1: false, calc: false, done: false, assist: false };
    }
    function renderRun() {
      if (!run || run.s !== st.station) run = newRun(st.station);
      const r = run;
      const stCh = `<div class="cc-steps"><button type="button" class="cc-chip${st.station === "agar" ? " is-on" : ""}" data-st="agar">${L("A · Agar cubes (diffusion)", "A · Cubos de agar (difusión)")}</button><button type="button" class="cc-chip${st.station === "pot" ? " is-on" : ""}" data-st="pot">${L("B · Potato strips (osmosis)", "B · Tiras de patata (ósmosis)")}</button></div>`;
      if (r.s === "agar") {
        B.zone("agar");
        const SIZ = SIZES.map(s => `<button type="button" class="cc-chip${r.size === s ? " is-on" : ""}" data-size="${s}" ${r.cut ? "disabled" : ""}>${s} cm</button>`).join("");
        panel.innerHTML = `<h3 class="cc-h">${L("Station A: diffusion into agar cubes", "Estación A: difusión en cubos de agar")}</h3>${stCh}
          <p class="cc-sub">${L("Pink agar contains phenolphthalein. Acid diffuses in and turns it colourless. Time how long it takes.", "El agar rosa contiene fenolftaleína. El ácido se difunde y lo vuelve incoloro. Mide cuánto tarda.")}</p>
          <p class="cc-q">${L("1. Choose the cube", "1. Elige el cubo")}</p><div class="cc-steps">${SIZ}<button type="button" class="cc-chip" data-act="vol" ${r.inAcid ? "disabled" : ""}>${L(`Acid volume: ${r.vol} cm³ (tap to change)`, `Volumen de ácido: ${r.vol} cm³ (toca para cambiar)`)}</button></div>
          <div class="cc-row"><button type="button" class="cc-btn" data-act="cut" ${r.cut ? "disabled" : ""}>${L("Cut the cube on the tile", "Cortar el cubo sobre la placa")}</button></div>
          <p class="cc-q">${L("2. Place it in the acid and start the stopwatch", "2. Ponlo en el ácido e inicia el cronómetro")}</p>
          <div class="cc-steps"><button type="button" class="cc-chip${r.assist ? " is-on" : ""}" data-act="assist" ${r.running || r.done ? "disabled" : ""}>${r.assist ? L("Assist: stops itself when colourless", "Ayuda: se para solo al quedar incoloro") : L("Assist: stop the watch for me (off)", "Ayuda: parar el cronómetro por mí (desactivada)")}</button></div>
          <div class="cc-row"><button type="button" class="cc-btn" data-act="start" ${r.cut && !r.inAcid ? "" : "disabled"}>${L("Place in acid and start", "Poner en ácido e iniciar")}</button><button type="button" class="cc-btn cc-btn--big" data-act="stop" ${r.running ? "" : "disabled"}>${L("It is colourless: STOP", "Está incoloro: PARAR")}</button><span class="et-sw">${mmss(r.min)}</span></div>
          <div class="cc-fb" role="status"></div>`;
      } else {
        B.zone("potato");
        const CCH = CONCS.map(c => `<button type="button" class="cc-chip${r.c === c ? " is-on" : ""}" data-c="${c}" ${r.in ? "disabled" : ""}>${c} M</button>`).join("");
        const m0 = 1.5 * r.len / 3;
        panel.innerHTML = `<h3 class="cc-h">${L("Station B: osmosis in potato strips", "Estación B: ósmosis en tiras de patata")}</h3>${stCh}
          <p class="cc-sub">${L("Weigh a potato strip, leave it in sucrose solution, then weigh it again. Water moving in or out changes the mass.", "Pesa una tira de patata, déjala en disolución de sacarosa y vuelve a pesarla. El agua que entra o sale cambia la masa.")}</p>
          <p class="cc-q">${L("1. Choose the sucrose solution (mol/dm³)", "1. Elige la disolución de sacarosa (mol/dm³)")}</p><div class="cc-steps">${CCH}<button type="button" class="cc-chip" data-act="len" ${r.cut ? "disabled" : ""}>${L(`Strip length: ${r.len} cm (tap to change)`, `Longitud de la tira: ${r.len} cm (toca para cambiar)`)}</button></div>
          <div class="cc-row"><button type="button" class="cc-btn" data-act="cut" ${r.cut ? "disabled" : ""}>${L("Cut the strip", "Cortar la tira")}</button><button type="button" class="cc-btn" data-act="w0" ${r.cut && !r.w0 ? "" : "disabled"}>${L("Weigh it", "Pesarla")}${r.w0 ? ": " + m0.toFixed(2) + " g" : ""}</button></div>
          <p class="cc-q">${L("2. Immerse it for 30 minutes", "2. Sumérgela 30 minutos")}</p>
          <div class="cc-row"><button type="button" class="cc-btn" data-act="in" ${r.w0 && !r.in ? "" : "disabled"}>${L("Put it in the tube and wait 30 min", "Ponerla en el tubo y esperar 30 min")}</button></div>
          <p class="cc-q">${L("3. Remove, dry and weigh", "3. Sácala, sécala y pésala")}</p>
          <div class="cc-row"><button type="button" class="cc-btn" data-act="blot" ${r.wait && !r.blot ? "" : "disabled"}>${L("Blot dry with a paper towel", "Secar con papel absorbente")}</button><button type="button" class="cc-btn" data-act="w1" ${r.wait && !r.w1 ? "" : "disabled"}>${L("Weigh again", "Pesar otra vez")}${r.w1 ? ": " + r.m1.toFixed(2) + " g" : ""}</button></div>
          ${r.w1 && !r.done ? `<p class="cc-q">${L("4. Work out the percentage change in mass", "4. Calcula el cambio porcentual de masa")} = (${L("final − initial", "final − inicial")}) ÷ ${L("initial", "inicial")} × 100</p><div class="cc-steps">${r.opts.map(o => `<button type="button" class="cc-chip" data-pc="${o}">${o > 0 ? "+" : ""}${o} %</button>`).join("")}</div>` : ""}
          <div class="cc-fb" role="status"></div>`;
      }
      const say = (m, good) => { const fb = panel.querySelector(".cc-fb"); fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      panel.querySelectorAll("[data-st]").forEach(b => b.addEventListener("click", () => { if (run && (run.running || run.wait)) return; st.station = b.dataset.st; sim.saveState(); run = null; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-size]").forEach(b => b.addEventListener("click", () => { r.size = +b.dataset.size; B.cubeSelect(SIZES.indexOf(r.size)); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", () => { r.c = +b.dataset.c; B.tubeSelect(CONCS.indexOf(r.c)); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-pc]").forEach(b => b.addEventListener("click", () => decide(+b.dataset.pc, b, say)));
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b, say)));
      if (r.s === "pot") B.tubeSelect(CONCS.indexOf(r.c));
    }
    function act(a, el, say) {
      const r = run;
      if (a === "vol") { r.vol = r.vol === 20 ? 40 : 20; sfx("tick"); renderRun(); return; }
      if (a === "len") { r.len = r.len === 3 ? 5 : 3; sfx("tick"); renderRun(); return; }
      if (a === "assist") { r.assist = !r.assist; sfx("tick"); renderRun(); return; }
      if (a === "cut") { if (!safety(el, L("Goggles first: you are about to use a knife and acid.", "Primero las gafas: vas a usar un cuchillo y ácido."))) return; r.cut = true; sfx("ok"); if (r.s === "agar") { B.cubeSelect(SIZES.indexOf(r.size)); B.burst("agar", 0xffffff); } else B.burst("potato", 0xe6d79a); renderRun(); return; }
      if (a === "start") {
        r.inAcid = true; r.running = true; r.min = 0; r.prog = 0; const i = SIZES.indexOf(r.size);
        r.T = cubeTime(r.size, (rng(r.size * 19 + st.runs.length * 7 + 3)() - .5) * .1); B.cubeIn(true, i); B.stopwatch("00:00", true); sfx("win"); renderRun();
        const sw = panel.querySelector(".et-sw"); clearInterval(runTimer);
        runTimer = setInterval(() => {
          r.min += .5; r.prog = Math.min(1, r.min / r.T); B.cubeProg(i, r.prog); B.stopwatch(mmss(r.min), true); if (sw) sw.textContent = mmss(r.min);
          if ((r.assist && r.prog >= 1) || r.min >= r.T * 1.6 + 2) stopCube(null, say);
        }, reducedMs(TICK / 2));
        return;
      }
      if (a === "stop") { stopCube(el, say); return; }
      if (a === "w0") { r.w0 = true; B.scale((1.5 * r.len / 3).toFixed(2) + " g"); sfx("ok"); renderRun(); return; }
      if (a === "in") {
        r.in = true; r.m0 = 1.5 * r.len / 3; B.strip("tube", CONCS.indexOf(r.c)); sfx("win"); renderRun(); say(L("30 minutes pass…", "Pasan 30 minutos…"), true);
        let m = 0; clearInterval(runTimer); const sw = panel.querySelector(".cc-fb");
        runTimer = setInterval(() => { m += 2; B.stopwatch(mmss(m), true); if (sw) sw.textContent = L(`Waiting… ${m} / 30 min`, `Esperando… ${m} / 30 min`); if (m >= 30) { clearInterval(runTimer); r.wait = true; B.stopwatch("00:00"); B.strip("blot"); sfx("ok"); renderRun(); say(L("30 minutes are up. Remove the strip, blot it dry and weigh it.", "Pasaron los 30 minutos. Saca la tira, sécala y pésala."), true); } }, reducedMs(TICK));
        return;
      }
      if (a === "blot") { r.blot = true; sfx("ok"); burstAt(el, "#6fd6ff", 8); el.disabled = true; say(L("Surface solution removed.", "Disolución superficial eliminada."), true); return; }
      if (a === "w1") {
        const noise = (rng(Math.round(r.c * 50) + st.runs.length * 11 + 2)() - .5);
        r.pct = pctOf(r.c, noise); r.m1 = r.m0 * (1 + r.pct / 100) + (r.blot ? 0 : .13);
        r.truePct = (r.m1 - r.m0) / r.m0 * 100; const p = Math.round(r.truePct * 10) / 10;
        r.opts = [p, -p, Math.round((r.m1 - r.m0) * 100) / 100, Math.round(r.m1 / r.m0 * 1000) / 10 - 100 + (p > 0 ? 100 : 0)].map(v => Math.round(v * 10) / 10);
        r.opts = [...new Set(r.opts)]; while (r.opts.length < 4) r.opts.push(Math.round((p + r.opts.length * 3.1) * 10) / 10);
        const sh = rng(7 + st.runs.length)(); r.opts.sort((x, y) => Math.sin(x * 12.9 + sh) - Math.sin(y * 12.9 + sh)); r.correct = p;
        r.w1 = true; B.scale(r.m1.toFixed(2) + " g"); sfx("ok"); renderRun(); return;
      }
    }
    function stopCube(el, say) {
      const r = run; if (!r || !r.running) return; clearInterval(runTimer); r.running = false; r.done = true;
      const late = r.min - r.T, fl = [];
      if (r.prog < .97 && el) { r.running = true; r.done = false; shake(el); sfx("bad"); say(L("Not yet: there is still a pink core. Keep watching.", "Todavía no: aún hay un núcleo rosa. Sigue mirando."), false); runTimer = setInterval(() => { r.min += .5; r.prog = Math.min(1, r.min / r.T); B.cubeProg(SIZES.indexOf(r.size), r.prog); B.stopwatch(mmss(r.min), true); const sw = panel.querySelector(".et-sw"); if (sw) sw.textContent = mmss(r.min); if ((r.assist && r.prog >= 1) || r.min >= r.T * 1.6 + 2) stopCube(null, say); }, reducedMs(TICK / 2)); return; }
      if (late > Math.max(2, r.T * .12)) fl.push(L("stopwatch left running after the cube was colourless", "cronómetro dejado correr tras quedar el cubo incoloro"));
      if (r.vol !== 20) fl.push(L("acid volume changed from 20 cm³", "volumen de ácido distinto de 20 cm³"));
      const v = Math.round(Math.min(r.min, r.T + Math.max(0, late)) * 10) / 10, ok = !fl.length;
      const rep = st.runs.filter(x => x.exp === "cube" && x.cond === r.size).length + 1;
      st.runs.push({ exp: "cube", cond: r.size, rep, v, fair: ok });
      sim.recordTrial({ exp: L("Cube", "Cubo"), cond: r.size + " cm", rep, res: f1(v) + " min", notes: ok ? L(`fair test; SA:V ${SAV[r.size]}`, `prueba justa; SA:V ${SAV[r.size]}`) : fl.join("; ") });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses_goggles_off", st.lapses);
      B.burst("agar", ok ? 0x7dffb4 : 0xffd75e); B.cubeIn(false, SIZES.indexOf(r.size));
      let m = L(`The ${r.size} cm cube turned colourless after ${f1(v)} minutes. Surface area to volume ratio ${SAV[r.size]}: a smaller ratio means the acid has further to diffuse and the rate is slower. `, `El cubo de ${r.size} cm quedó incoloro tras ${f1(v)} minutos. Relación superficie/volumen ${SAV[r.size]}: una relación menor significa que el ácido recorre más distancia y la velocidad es menor. `);
      if (!ok) m += L(`Method warning: ${fl.join(", ")}. This run is not a fair test and is left out of the means.`, `Aviso de método: ${fl.join(", ")}. Este ensayo no es una prueba justa y se excluye de las medias.`);
      say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (st.runs.length === 1) sim.award("do-first", L("First Run", "Primer ensayo"));
      afterRun(); againBtn(() => { B.cubeReset(); B.stopwatch("00:00"); run = newRun("agar"); renderRun(); });
    }
    function decide(p, el, say) {
      const r = run;
      if (p !== r.correct) { shake(el); sfx("bad"); say(L("Check the formula: (final − initial) ÷ initial × 100. A loss of mass gives a negative percentage.", "Revisa la fórmula: (final − inicial) ÷ inicial × 100. Una pérdida de masa da un porcentaje negativo."), false); return; }
      r.done = true; const fl = []; if (!r.blot) fl.push(L("strip not blotted dry, so surface solution added mass", "tira sin secar, así que la disolución superficial añadió masa")); if (r.len !== 3) fl.push(L("strip length changed from 3 cm", "longitud de la tira distinta de 3 cm"));
      const ok = !fl.length, rep = st.runs.filter(x => x.exp === "pot" && x.cond === r.c).length + 1;
      st.runs.push({ exp: "pot", cond: r.c, rep, v: r.correct, fair: ok });
      sim.recordTrial({ exp: L("Potato", "Patata"), cond: r.c + " M", rep, res: (r.correct > 0 ? "+" : "") + r.correct + " %", notes: ok ? L("fair test", "prueba justa") : fl.join("; ") });
      sim.setResult("runs_completed", st.runs.length);
      B.burst("potato", ok ? 0x7dffb4 : 0xffd75e); B.strip("bal"); B.scale("0.00 g");
      let m = r.correct > 0 ? L(`The strip gained ${r.correct}% mass: water moved IN by osmosis, because the solution outside was more dilute than the potato cells.`, `La tira ganó ${r.correct}% de masa: el agua entró por ósmosis, porque la disolución de fuera era más diluida que las células de la patata.`) : L(`The strip lost ${Math.abs(r.correct)}% mass: water moved OUT by osmosis, because the solution was more concentrated than the potato cells.`, `La tira perdió ${Math.abs(r.correct)}% de masa: el agua salió por ósmosis, porque la disolución era más concentrada que las células de la patata.`);
      if (!ok) m += L(` Method warning: ${fl.join(", ")}. This run is not a fair test and is left out of the means.`, ` Aviso de método: ${fl.join(", ")}. Este ensayo no es una prueba justa y se excluye de las medias.`);
      say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (potDone().length === 5) sim.award("do-five", L("Five Concentrations", "Cinco concentraciones"));
      afterRun(); againBtn(() => { B.strip("bal"); run = newRun("pot"); renderRun(); });
    }
    function afterRun() { sim.saveState(); grid(); hud(); check(); }
    function againBtn(fn) {
      const again = document.createElement("div"); again.className = "cc-row"; again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Start another run", "Empezar otro ensayo")}</button>`;
      again.firstChild.addEventListener("click", fn); panel.querySelector(".cc-fb").after(again);
      panel.querySelectorAll("[data-act],[data-size],[data-c],[data-pc]").forEach(x => x.disabled = true);
    }

    /* ---- Graphs ---- */
    function plot(cv, pts, cfg, curve) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 58, mb = 46, mt = 16, mr = 16;
      const X = x => ml + (x - cfg.x0) / (cfg.x1 - cfg.x0) * (W - ml - mr), Y = y => H - mb - (y - cfg.y0) / (cfg.y1 - cfg.y0) * (H - mb - mt);
      g.fillStyle = "#0e1b24"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.fillStyle = "#9db4c4"; g.font = "13px sans-serif"; g.textAlign = "center";
      for (let x = cfg.x0; x <= cfg.x1 + 1e-9; x += cfg.dx) { g.beginPath(); g.moveTo(X(x), mt); g.lineTo(X(x), H - mb); g.stroke(); g.fillText(f1(x), X(x), H - mb + 16); }
      g.textAlign = "right"; for (let y = cfg.y0; y <= cfg.y1 + 1e-9; y += cfg.dy) { g.beginPath(); g.moveTo(ml, Y(y)); g.lineTo(W - mr, Y(y)); g.stroke(); g.fillText(f1(y), ml - 6, Y(y) + 4); }
      g.strokeStyle = "#e8f4fb"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      if (cfg.y0 < 0) { g.strokeStyle = "#ffffff88"; g.beginPath(); g.moveTo(ml, Y(0)); g.lineTo(W - mr, Y(0)); g.stroke(); }
      g.fillStyle = "#e8f4fb"; g.textAlign = "center"; g.font = "bold 14px sans-serif"; g.fillText(cfg.xl, (W + ml) / 2, H - 8); g.save(); g.translate(16, (H - mb) / 2); g.rotate(-Math.PI / 2); g.fillText(cfg.yl, 0, 0); g.restore();
      const s = pts.slice().sort((a, b) => a.x - b.x);
      if (curve && s.length > 1) { g.strokeStyle = "#7dffb4"; g.lineWidth = 3; g.beginPath(); s.forEach((q, i) => { const x = X(q.x), y = Y(q.y); if (!i) g.moveTo(x, y); else { const o = s[i - 1], cx = (X(o.x) + x) / 2; g.bezierCurveTo(cx, Y(o.y), cx, y, x, y); } }); g.stroke(); }
      s.forEach(q => { g.fillStyle = "#ffd75e"; g.beginPath(); g.arc(X(q.x), Y(q.y), 6, 0, 7); g.fill(); });
    }
    function renderGraph(keepMsg) {
      B.zone("whole");
      const cs = cubesDone(), ps = potDone();
      panel.innerHTML = `<h3 class="cc-h">${L("Graph A: cube size and diffusion time", "Gráfica A: tamaño del cubo y tiempo de difusión")}</h3>
        <p class="cc-sub">${cs.length ? L("Tap each cube size to plot its mean time.", "Toca cada tamaño de cubo para dibujar su tiempo medio.") : L("Run at least one fair cube test first.", "Haz antes al menos una prueba justa con cubos.")}</p>
        <div class="cc-steps">${cs.map(c => `<button type="button" class="cc-chip${st.plotC.includes(c) ? " is-on" : ""}" data-pc="${c}" ${st.plotC.includes(c) ? "disabled" : ""}>${c} cm</button>`).join("")}</div>
        <canvas class="et-graph" data-g="c" width="640" height="300" aria-label="${L("Graph of mean time against cube side length", "Gráfica del tiempo medio frente al lado del cubo")}"></canvas>
        <p class="cc-q">${L("What is the surface area to volume ratio of the 2 cm cube? (surface area 24 cm², volume 8 cm³)", "¿Cuál es la relación superficie/volumen del cubo de 2 cm? (superficie 24 cm², volumen 8 cm³)")}</p>
        <div class="cc-steps">${["6 : 1", "3 : 1", "2 : 1", "12 : 1"].map((o, i) => `<button type="button" class="cc-chip${st.sav && o === "3 : 1" ? " is-on" : ""}" data-sv="${o}" ${st.sav ? "disabled" : ""}>${o}</button>`).join("")}</div>
        <h3 class="cc-h" style="margin-top:18px">${L("Graph B: sucrose concentration and mass change", "Gráfica B: concentración de sacarosa y cambio de masa")}</h3>
        <p class="cc-sub">${ps.length ? L("Tap each concentration to plot its mean percentage change in mass.", "Toca cada concentración para dibujar su cambio porcentual medio de masa.") : L("Run at least one fair potato test first.", "Haz antes al menos una prueba justa con patata.")}</p>
        <div class="cc-steps">${ps.map(c => `<button type="button" class="cc-chip${st.plotP.includes(c) ? " is-on" : ""}" data-pp="${c}" ${st.plotP.includes(c) ? "disabled" : ""}>${c} M</button>`).join("")}</div>
        <canvas class="et-graph" data-g="p" width="640" height="320" aria-label="${L("Graph of percentage change in mass against sucrose concentration", "Gráfica del cambio porcentual de masa frente a la concentración de sacarosa")}"></canvas>
        <div class="cc-row"><button type="button" class="cc-btn" data-curve ${st.plotP.length === 5 && !st.curve ? "" : "disabled"}>${L("Draw the line of best fit", "Dibujar la línea de ajuste")}</button></div>
        <p class="cc-q">${L("Where the line crosses 0% the potato neither gains nor loses water. At roughly which concentration is that?", "Donde la línea cruza 0% la patata ni gana ni pierde agua. ¿Aproximadamente en qué concentración ocurre?")}</p>
        <div class="cc-steps">${[[L("About 0.35 M", "Cerca de 0,35 M"), "a"], [L("About 0.0 M", "Cerca de 0,0 M"), "b"], [L("About 0.8 M", "Cerca de 0,8 M"), "c"], [L("It never crosses 0%", "Nunca cruza 0%"), "d"]].map(o => `<button type="button" class="cc-chip${st.iso && o[1] === "a" ? " is-on" : ""}" data-iso="${o[1]}" ${st.iso ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb");
      plot(panel.querySelector("[data-g=c]"), st.plotC.map(c => ({ x: c, y: mean("cube", c) })).filter(p => p.y != null), { x0: 0, x1: 3.5, dx: .5, y0: 0, y1: 30, dy: 5, xl: L("Cube side length (cm)", "Lado del cubo (cm)"), yl: L("Mean time (min)", "Tiempo medio (min)") }, true);
      plot(panel.querySelector("[data-g=p]"), st.plotP.map(c => ({ x: c, y: mean("pot", c) })).filter(p => p.y != null), { x0: 0, x1: .8, dx: .2, y0: -30, y1: 30, dy: 10, xl: L("Sucrose concentration (mol/dm³)", "Concentración de sacarosa (mol/dm³)"), yl: L("Mean change in mass (%)", "Cambio medio de masa (%)") }, !!st.curve);
      panel.querySelectorAll("[data-pc]").forEach(b => b.addEventListener("click", () => { st.plotC.push(+b.dataset.pc); sim.saveState(); sfx("ok"); burstAt(b, "#ffd75e", 12); gain(6, b); renderGraph(); hud(); check(); }));
      panel.querySelectorAll("[data-pp]").forEach(b => b.addEventListener("click", () => { st.plotP.push(+b.dataset.pp); sim.saveState(); sfx("ok"); burstAt(b, "#ffd75e", 12); gain(6, b); renderGraph(); hud(); check(); }));
      panel.querySelector("[data-curve]").addEventListener("click", e => { st.curve = 1; sim.saveState(); sfx("win"); burstAt(e.currentTarget, "#7dffb4", 18); gain(15, e.currentTarget); renderGraph(); hud(); check(); });
      panel.querySelectorAll("[data-sv]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.sv === "3 : 1") { st.sav = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes: 24 ÷ 8 = 3, so 3 : 1. The 1 cm cube is 6 : 1 and the 3 cm cube 2 : 1. Bigger cubes have a smaller ratio, so diffusion takes longer.", "Sí: 24 ÷ 8 = 3, es decir 3 : 1. El cubo de 1 cm es 6 : 1 y el de 3 cm es 2 : 1. Los cubos mayores tienen menor relación, así que la difusión tarda más.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Divide the surface area by the volume: 24 ÷ 8.", "Divide la superficie entre el volumen: 24 ÷ 8."); }
      }));
      panel.querySelectorAll("[data-iso]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.iso === "a") { st.iso = 1; sim.saveState(); sfx("win"); gain(20, b); renderGraph(L("Right: at about 0.35 M the solution has the same water potential as the potato cells, so there is no net osmosis. Reading a value between points is interpolation.", "Correcto: a unos 0,35 M la disolución tiene el mismo potencial hídrico que las células de la patata, así que no hay ósmosis neta. Leer un valor entre puntos es interpolación.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Find where your line passes through 0% change: between the gain at low concentration and the loss at high concentration.", "Busca dónde tu línea pasa por 0% de cambio: entre la ganancia con baja concentración y la pérdida con alta concentración."); }
      }));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("Which statement correctly defines osmosis?", "¿Qué afirmación define correctamente la ósmosis?"), o: [L("The net movement of water through a partially permeable membrane from a dilute to a more concentrated solution", "El movimiento neto de agua a través de una membrana parcialmente permeable desde una disolución diluida a otra más concentrada"), L("The movement of any particles from a low to a high concentration using energy from respiration", "El movimiento de cualquier partícula de baja a alta concentración usando energía de la respiración"), L("The movement of solute particles through a membrane from high to low concentration with no water involved", "El movimiento de partículas de soluto a través de una membrana de alta a baja concentración sin agua"), L("The random movement of water molecules around inside one single cell with no net change at all", "El movimiento aleatorio de moléculas de agua dentro de una sola célula sin ningún cambio neto")], a: 0, e: L("Osmosis is a special case of diffusion for water, through a partially permeable membrane, down a water potential gradient.", "La ósmosis es un caso especial de difusión del agua, a través de una membrana parcialmente permeable, a favor de un gradiente de potencial hídrico.") },
      { q: L("In the agar cube investigation, which is the independent variable?", "En la investigación de los cubos de agar, ¿cuál es la variable independiente?"), o: [L("The side length of the cube", "La longitud del lado del cubo"), L("The time for the cube to turn colourless", "El tiempo que tarda el cubo en quedar incoloro"), L("The volume of acid in the beaker", "El volumen de ácido en el vaso"), L("The colour of the phenolphthalein indicator", "El color del indicador fenolftaleína")], a: 0, e: L("It is the variable you change on purpose. The time is the dependent variable and the acid volume is controlled.", "Es la variable que cambias a propósito. El tiempo es la dependiente y el volumen del ácido se controla.") },
      { q: L("A 3 cm cube has a surface area of 54 cm² and a volume of 27 cm³. What is its surface area to volume ratio?", "Un cubo de 3 cm tiene una superficie de 54 cm² y un volumen de 27 cm³. ¿Cuál es su relación superficie/volumen?"), o: [L("2 : 1", "2 : 1"), L("3 : 1", "3 : 1"), L("6 : 1", "6 : 1"), L("27 : 54", "27 : 54")], a: 0, e: L("54 ÷ 27 = 2, so 2 : 1.", "54 ÷ 27 = 2, es decir 2 : 1.") },
      { q: L("Why does the larger cube take longer to turn colourless?", "¿Por qué el cubo mayor tarda más en quedar incoloro?"), o: [L("It has a smaller surface area to volume ratio, so the acid has further to diffuse into the centre", "Tiene una relación superficie/volumen menor, así que el ácido recorre más distancia hasta el centro"), L("It has a larger surface area to volume ratio, so the acid cannot reach the surface", "Tiene una relación superficie/volumen mayor, así que el ácido no llega a la superficie"), L("It contains more indicator, which makes the acid react more slowly with the agar", "Contiene más indicador, lo que hace que el ácido reaccione más despacio con el agar"), L("The acid is used up by the first small cube placed in it earlier", "El ácido se gasta con el primer cubo pequeño puesto antes")], a: 0, e: L("As size increases, volume grows faster than surface area, so the ratio falls and the diffusion distance rises.", "Al aumentar el tamaño, el volumen crece más rápido que la superficie, así que la relación baja y la distancia de difusión aumenta.") },
      { q: L("A potato strip in distilled water gains mass. Why?", "Una tira de patata en agua destilada gana masa. ¿Por qué?"), o: [L("Water moves into the cells by osmosis because the cells have a lower water potential", "El agua entra en las células por ósmosis porque las células tienen menor potencial hídrico"), L("Sucrose moves into the cells by diffusion because the water contains a lot of it", "La sacarosa entra en las células por difusión porque el agua contiene mucha"), L("Water moves out of the cells by osmosis because they have a higher water potential", "El agua sale de las células por ósmosis porque tienen mayor potencial hídrico"), L("The cells make extra cytoplasm using energy taken in from the surrounding water", "Las células fabrican más citoplasma usando energía tomada del agua que las rodea")], a: 0, e: L("Pure water has the highest water potential, so water enters the potato cells down the gradient and they become turgid.", "El agua pura tiene el mayor potencial hídrico, así que el agua entra en las células de la patata a favor del gradiente y se vuelven turgentes.") },
      { q: L("A strip has an initial mass of 2.0 g and a final mass of 1.7 g. What is the percentage change in mass?", "Una tira tiene una masa inicial de 2,0 g y una final de 1,7 g. ¿Cuál es el cambio porcentual de masa?"), o: [L("−15 %", "−15 %"), L("+15 %", "+15 %"), L("−0.3 %", "−0,3 %"), L("−17.6 %", "−17,6 %")], a: 0, e: L("(1.7 − 2.0) ÷ 2.0 × 100 = −15%. A negative value means a loss of mass.", "(1,7 − 2,0) ÷ 2,0 × 100 = −15%. Un valor negativo significa pérdida de masa.") },
      { q: L("Why must each potato strip be blotted dry before it is weighed?", "¿Por qué hay que secar cada tira de patata antes de pesarla?"), o: [L("Solution on the surface would add extra mass and make the results inaccurate", "La disolución de la superficie añadiría masa y los resultados serían inexactos"), L("Dry potato absorbs water faster, so the osmosis finishes sooner", "La patata seca absorbe el agua más rápido, así que la ósmosis termina antes"), L("Water on the surface stops the cell membranes from working at all", "El agua de la superficie impide por completo que funcionen las membranas celulares"), L("The balance cannot show a mass for anything that is wet or damp", "La balanza no puede mostrar la masa de nada que esté mojado o húmedo")], a: 0, e: L("Only the water inside the tissue should be counted. Surface liquid is an error that reduces accuracy.", "Solo debe contarse el agua dentro del tejido. El líquido superficial es un error que reduce la exactitud.") },
      { q: L("Which two results would best show that the sucrose solution is isotonic with the potato cells?", "¿Qué dos resultados mostrarían mejor que la disolución de sacarosa es isotónica con las células de la patata?"), o: [L("No change in mass and the strip stays firm", "Sin cambio de masa y la tira sigue firme"), L("A large gain in mass and a very firm strip", "Gran ganancia de masa y una tira muy firme"), L("A large loss in mass and a floppy strip", "Gran pérdida de masa y una tira flácida"), L("A gain in mass and a strip that has gone soft", "Ganancia de masa y una tira que se ha ablandado")], a: 0, e: L("If there is no net movement of water, the mass stays the same: the solution and the cells have equal water potential.", "Si no hay movimiento neto de agua, la masa no cambia: la disolución y las células tienen igual potencial hídrico.") },
      { q: L("An osmosis experiment with Visking tubing: the liquid in a capillary tube rose 12 mm in 5 minutes. What is the rate of osmosis?", "En un experimento de ósmosis con tubo de Visking, el líquido de un capilar subió 12 mm en 5 minutos. ¿Cuál es la velocidad de ósmosis?"), o: [L("2.4 mm per minute", "2,4 mm por minuto"), L("60 mm per minute", "60 mm por minuto"), L("0.4 mm per minute", "0,4 mm por minuto"), L("7 mm per minute", "7 mm por minuto")], a: 0, e: L("Rate = distance ÷ time = 12 ÷ 5 = 2.4 mm per minute.", "Velocidad = distancia ÷ tiempo = 12 ÷ 5 = 2,4 mm por minuto.") },
      { q: L("Increasing the sucrose concentration outside a Visking tubing bag changes the rate of osmosis because...", "Aumentar la concentración de sacarosa fuera de una bolsa de tubo de Visking cambia la velocidad de ósmosis porque..."), o: [L("the difference in water potential across the membrane changes", "cambia la diferencia de potencial hídrico a través de la membrana"), L("the membrane becomes fully permeable to the sucrose molecules", "la membrana se vuelve totalmente permeable a las moléculas de sacarosa"), L("the temperature of the water inside the tubing falls steadily", "baja de forma constante la temperatura del agua dentro del tubo"), L("the pores in the membrane get bigger as more sucrose is added", "los poros de la membrana se agrandan al añadir más sacarosa")], a: 0, e: L("The steeper the water potential gradient, the faster the net movement of water.", "Cuanto más pronunciado es el gradiente de potencial hídrico, más rápido es el movimiento neto de agua.") },
    ];
    function renderExam() {
      B.zone("whole");
      const Q = EXAM();
      panel.innerHTML = `<h3 class="cc-h">${L("Exam room: exam-style questions", "Sala de examen: preguntas tipo examen")}</h3><p class="cc-sub">${L("Original questions in the style of past papers: definitions, calculations and explanations. They are practice: the marked questions come later.", "Preguntas originales al estilo de exámenes anteriores: definiciones, cálculos y explicaciones. Son de práctica: las preguntas calificadas vienen después.")} <b>${examScore()}/10</b></p>
        ${Q.map((x, qi) => { const idx = x.o.map((_, i) => i); const r = rng(qi * 53 + 11); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const d = st.exam[qi];
          return `<div class="et-ex" data-q="${qi}"><p class="cc-q">${qi + 1}. ${x.q}</p><div class="cc-steps">${idx.map(i => `<button type="button" class="cc-chip${d && d.pick === i ? (d.ok ? " is-on" : " et-bad") : ""}" data-i="${i}" ${d && d.ok ? "disabled" : ""}>${x.o[i]}</button>`).join("")}</div><div class="cc-fb ${d ? (d.ok ? "good" : "bad") : ""}" role="status">${d ? (d.ok ? x.e : L("Not quite. Try again.", "Todavía no. Inténtalo otra vez.")) : ""}</div></div>`; }).join("")}`;
      panel.querySelectorAll(".et-ex").forEach(box => box.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const qi = +box.dataset.q, x = Q[qi], ok = +b.dataset.i === x.a;
        if (ok) { st.exam[qi] = { pick: +b.dataset.i, ok: 1 }; sfx("ok"); burstAt(b, "#7dffb4", 12); gain(8, b); sim.saveState(); if (examScore() >= 8) sim.award("do-exam", L("Exam Ready", "Listo para el examen")); renderExam(); hud(); check(); }
        else { st.exam[qi] = { pick: +b.dataset.i, ok: 0 }; shake(b); sfx("bad"); box.querySelector(".cc-fb").className = "cc-fb bad"; box.querySelector(".cc-fb").textContent = L("Not quite. Try again.", "Todavía no. Inténtalo otra vez."); b.classList.add("et-bad"); sim.saveState(); }
      })));
    }

    /* ---------------- finish ---------------- */
    function check() {
      const all = cubesDone().length === 3 && potDone().length === 5 && st.plotC.length === 3 && st.plotP.length === 5 && st.sav && st.iso;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#9db4c4">${L("The bonus game unlocks when you have fair results for all 3 cube sizes and all 5 sucrose concentrations, both graphs, the surface area ratio and the 0% crossing point.", "El juego extra se desbloquea con resultados justos de los 3 tamaños de cubo y las 5 concentraciones de sacarosa, ambas gráficas, la relación superficie/volumen y el punto de cruce en 0%.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🧪</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You have fair data for diffusion and osmosis, both graphs and the key calculations. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Tienes datos justos de difusión y ósmosis, ambas gráficas y los cálculos clave. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Diffusion Master", "Maestro de la difusión")); burstAt(fin.firstElementChild, "#7dffb4", 26); }
      sim.setScienceMethod({
        observation: L("Agar cubes of different sizes turned colourless at different speeds in acid, and potato strips gained or lost mass in different sucrose solutions.", "Cubos de agar de distintos tamaños quedaron incoloros a distinta velocidad en ácido, y las tiras de patata ganaron o perdieron masa en distintas disoluciones de sacarosa."),
        question: L("How do cube size and sucrose concentration affect diffusion and osmosis?", "¿Cómo afectan el tamaño del cubo y la concentración de sacarosa a la difusión y a la ósmosis?"),
        hypothesis: L("If the cube is larger, then acid will take longer to diffuse to its centre, because its surface area to volume ratio is smaller; and if the sucrose solution is more concentrated, then the potato will lose more mass, because water moves out by osmosis.", "Si el cubo es mayor, el ácido tardará más en difundirse hasta su centro, porque su relación superficie/volumen es menor; y si la disolución de sacarosa es más concentrada, la patata perderá más masa, porque el agua sale por ósmosis."),
        variables: L("Cubes: independent = side length (1, 2, 3 cm); dependent = time to turn colourless; controlled = acid volume and concentration. Potato: independent = sucrose concentration (0 to 0.8 mol/dm³); dependent = percentage change in mass; controlled = strip length, 30 minutes in solution, blotting dry before weighing.", "Cubos: independiente = longitud del lado (1, 2, 3 cm); dependiente = tiempo hasta quedar incoloro; controladas = volumen y concentración del ácido. Patata: independiente = concentración de sacarosa (0 a 0,8 mol/dm³); dependiente = cambio porcentual de masa; controladas = longitud de la tira, 30 minutos en la disolución, secado antes de pesar."),
        results: L("See the results table and the Investigation Record: test, condition, repeat, result and whether each run was a fair test, with means for each condition.", "Ver la tabla de resultados y el Registro: prueba, condición, repetición, resultado y si cada ensayo fue justo, con las medias de cada condición."),
        analysis: L("The time for the cube to turn colourless rose as the cube got bigger because the surface area to volume ratio fell (6:1, 3:1, 2:1). The potato gained mass in dilute solutions and lost mass in concentrated ones, crossing 0% at about 0.35 mol/dm³.", "El tiempo hasta quedar incoloro aumentó al crecer el cubo porque la relación superficie/volumen bajó (6:1, 3:1, 2:1). La patata ganó masa en disoluciones diluidas y perdió masa en concentradas, cruzando 0% a unos 0,35 mol/dm³."),
        conclusion: L("Diffusion is slower for larger cubes because a smaller surface area to volume ratio means a longer diffusion distance. Osmosis moves water into potato cells from dilute solutions and out of them into concentrated ones; at about 0.35 mol/dm³ there is no net movement. The results supported the hypothesis.", "La difusión es más lenta en cubos mayores porque una relación superficie/volumen menor significa una mayor distancia de difusión. La ósmosis mueve agua hacia las células de la patata desde disoluciones diluidas y fuera de ellas hacia las concentradas; a unos 0,35 mol/dm³ no hay movimiento neto. Los resultados apoyaron la hipótesis."),
        reflection: L("Cutting cubes and strips by hand and reading the colour change by eye limit accuracy. Repeating each condition, measuring the length of strips with a ruler and testing more concentrations near 0.35 mol/dm³ would make the results more reliable.", "Cortar cubos y tiras a mano y leer el cambio de color a ojo limita la exactitud. Repetir cada condición, medir las tiras con regla y probar más concentraciones cerca de 0,35 mol/dm³ haría los resultados más fiables."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }

    hud(); grid(); render(); check();
  },
};

function reducedMs(ms) { return document.documentElement.getAttribute("data-reduced-motion") === "on" ? 40 : ms; }

function BONUS() {
  return [
    { q: L("Which way do particles move in diffusion?", "¿En qué sentido se mueven las partículas en la difusión?"), options: [L("High to low concentration", "De alta a baja concentración"), L("Low to high concentration", "De baja a alta concentración"), L("Only upwards", "Solo hacia arriba")], answer: 0, hook: L("Down the concentration gradient.", "A favor del gradiente de concentración.") },
    { q: L("Osmosis is the movement of...", "La ósmosis es el movimiento de..."), options: [L("water through a membrane", "agua a través de una membrana"), L("sugar through a wall", "azúcar a través de una pared"), L("oxygen through blood", "oxígeno por la sangre")], answer: 0, hook: L("Osmosis is about WATER.", "La ósmosis trata del AGUA.") },
    { q: L("A bigger cube has a ... surface area to volume ratio.", "Un cubo mayor tiene una relación superficie/volumen ..."), options: [L("smaller", "menor"), L("larger", "mayor"), L("identical", "idéntica")], answer: 0, hook: L("Volume grows faster than surface area.", "El volumen crece más rápido que la superficie.") },
    { q: L("The potato in pure water...", "La patata en agua pura..."), options: [L("gains mass", "gana masa"), L("loses mass", "pierde masa"), L("turns pink", "se vuelve rosa")], answer: 0, hook: L("Water enters by osmosis.", "El agua entra por ósmosis.") },
    { q: L("Why blot the strip dry?", "¿Por qué secar la tira?"), options: [L("Surface liquid adds mass", "El líquido de la superficie añade masa"), L("To warm it up", "Para calentarla"), L("To make it softer", "Para ablandarla")], answer: 0, hook: L("Weigh only the tissue.", "Pesa solo el tejido.") },
    { q: L("A plant cell that has lost water and shrunk is...", "Una célula vegetal que perdió agua y se encogió está..."), options: [L("plasmolysed", "plasmolizada"), L("turgid", "turgente"), L("dividing", "dividiéndose")], answer: 0, hook: L("The membrane pulls away from the wall.", "La membrana se separa de la pared.") },
    { type: "order", topic: L("The potato practical", "La práctica de la patata"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Cut strips of equal length", "Cortar tiras de igual longitud"), L("Weigh each strip", "Pesar cada tira"), L("Leave them in solutions for 30 minutes", "Dejarlas 30 minutos en las disoluciones"), L("Blot dry and weigh again", "Secar y pesar otra vez")], hook: L("Same length first, then weigh, soak, dry, weigh.", "Primero igual longitud, luego pesar, remojar, secar, pesar.") },
    { type: "match", topic: L("Variables", "Variables"), q: L("What type of variable is {a}?", "¿Qué tipo de variable es {a}?"), pairs: [[L("sucrose concentration", "concentración de sacarosa"), L("independent", "independiente")], [L("% change in mass", "% de cambio de masa"), L("dependent", "dependiente")], [L("strip length", "longitud de la tira"), L("control", "de control")], [L("time to turn colourless", "tiempo hasta quedar incoloro"), L("dependent", "dependiente")]], hook: L("Change one, measure one, keep the rest the same.", "Cambia una, mide una, mantén el resto igual.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
