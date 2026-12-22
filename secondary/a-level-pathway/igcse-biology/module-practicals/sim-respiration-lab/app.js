/* Core Practical 7: Respiration Lab (Pearson Edexcel IGCSE Biology 2.? respiration, Paper 1).
   A potting shed at dusk. Station A: hydrogencarbonate indicator tubes (red -> yellow as CO2 builds). Station B: vacuum flasks
   (germinating versus boiled seeds, temperature over three days). Results are decided here; bench.js displays them.
   Timers use setInterval (wall clock), never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench, COL } from "./bench.js?v=2";

const RANKS = [[0, () => L("Seed Sitter", "Cuidador de semillas")], [120, () => L("Shed Scientist", "Científico del cobertizo")], [300, () => L("Respiration Expert", "Experto en respiración")], [520, () => L("Head Gardener", "Jardinero jefe")]];
const MAXXP = 900;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
const TICK = 150;
const MATS = ["germ", "boiled", "beads"];
const MNAME = () => ({ germ: L("Germinating peas", "Guisantes germinando"), boiled: L("Boiled peas", "Guisantes hervidos"), beads: L("Glass beads", "Bolitas de vidrio") });
const COLNAME = () => ["red", "orange", "yellow"].map((k, i) => [L(["Red", "Orange", "Yellow"][i], ["Rojo", "Naranja", "Amarillo"][i]), [COL.red, COL.orange, COL.yellow][i]]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const TERMS = [
  ["pea", L("Respiration in living cells", "Respiración en células vivas"), L("Every living cell respires. Aerobic respiration releases energy from glucose using oxygen, and makes carbon dioxide and water: glucose + oxygen → carbon dioxide + water (+ energy).", "Todas las células vivas respiran. La respiración aeróbica libera energía de la glucosa usando oxígeno y produce dióxido de carbono y agua: glucosa + oxígeno → dióxido de carbono + agua (+ energía).")],
  ["flask", L("Some energy is released as heat", "Parte de la energía se libera como calor"), L("Not all the energy from respiration is used by the cell: some is released as heat. A vacuum flask traps that heat, so a thermometer can show a small temperature rise.", "No toda la energía de la respiración la usa la célula: parte se libera como calor. Un frasco de vacío atrapa ese calor, así un termómetro puede mostrar un pequeño aumento de temperatura.")],
  ["pea", L("Boiled seeds are the control", "Las semillas hervidas son el control"), L("Boiling kills the seeds, so their enzymes stop working and they cannot respire. Comparing boiled with living seeds shows that the changes come from the living seeds.", "Hervir mata las semillas, así que sus enzimas dejan de funcionar y no pueden respirar. Comparar semillas hervidas con vivas demuestra que los cambios vienen de las semillas vivas.")],
];
const NOTICE = [
  { p: "pea", x: .22, y: .26, t: () => L("Green seed leaves and a young shoot: the seed has woken up and is growing, using energy released by respiration.", "Hojas verdes y un brote joven: la semilla se ha despertado y crece, usando la energía que libera la respiración.") },
  { p: "pea", x: .6, y: .55, t: () => L("Thin white roots: a germinating seed is a mass of living, actively respiring cells.", "Raíces blancas y finas: una semilla germinando es un conjunto de células vivas que respiran activamente.") },
  { p: "pea", x: .45, y: .72, t: () => L("The swollen seed itself: it holds stored food (starch) that is broken down by respiration to release energy.", "La propia semilla hinchada: guarda alimento almacenado (almidón) que la respiración descompone para liberar energía.") },
  { p: "flask", x: .5, y: .26, t: () => L("The stopper at the top: a bung or cotton wool stops heat escaping upwards through the opening.", "El tapón de arriba: un tapón o algodón evita que el calor escape hacia arriba por la abertura.") },
  { p: "flask", x: .36, y: .55, t: () => L("Double glass walls with a vacuum between them: heat cannot easily pass through a vacuum, so the contents stay warm.", "Paredes de vidrio dobles con vacío entre ellas: el calor no atraviesa fácilmente el vacío, así que el contenido se mantiene caliente.") },
  { p: "flask", x: .52, y: .8, t: () => L("The rounded inner container holds the seeds. Any heat made in here stays inside, so a thermometer can detect it.", "El recipiente interior redondeado contiene las semillas. El calor que se produce aquí se queda dentro, así que un termómetro puede detectarlo.") },
];

let bench = null, runTimer = null;

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: a vacuum flask keeps heat in with double glass walls. Tap the part that stops the heat escaping.", "Comprueba en la foto: un frasco de vacío retiene el calor con paredes de vidrio dobles. Toca la parte que evita que escape el calor.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:260px"><img src="${img("flask")}" alt="${L("An old glass vacuum flask with a double wall, standing on an orange shelf", "Un antiguo frasco de vacío de vidrio con doble pared sobre una estantería naranja")}">
          ${[[.5, .26, "1"], [.355, .55, "2"], [.7, .88, "3"]].map(s => `<button type="button" class="cc-pin" data-s="${s[2]}" style="left:${s[0] * 100}%;top:${s[1] * 100}%" aria-label="${s[2]}">${s[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["pea", "flask"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#f4d23a", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "2") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! The vacuum between the glass walls slows heat flow, so respiration heat stays inside.", "¡Sí! El vacío entre las paredes de vidrio frena el flujo de calor, así que el calor de la respiración se queda dentro."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "1" ? L("The stopper helps, but the main insulation is the double wall with a vacuum.", "El tapón ayuda, pero el principal aislamiento es la doble pared con vacío.") : L("That is the shelf the flask stands on, not part of the flask. Look at the glass walls.", "Eso es la estantería donde está el frasco, no parte del frasco. Mira las paredes de vidrio."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt, w) => `<div><div class="cc-photo" style="max-width:${w}px"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Two REAL photos: peas waking up, and an old vacuum flask. Tap every pin. Nothing here is marked.", "Dos fotos REALES: guisantes que despiertan y un antiguo frasco de vacío. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("pea", L("Germinating pea seeds with green shoots in a small metal dish", "Semillas de guisante germinando con brotes verdes en un pequeño plato metálico"), 420)}${fig("flask", L("An old double-walled glass vacuum flask", "Un antiguo frasco de vacío de vidrio de doble pared"), 260)}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["pea", "flask"])}</p>`;
    const note = host.querySelector(".cc-note");
    host.querySelectorAll(".cc-pin").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i; note.textContent = NOTICE[i].t(); b.classList.add("seen"); burstAt(b, "#f4d23a", 10); sfx("tick");
      if (!seen[i]) { seen[i] = 1; sim.saveState(); }
      if (Object.keys(seen).length === NOTICE.length) note.textContent += " ✔ " + L("All six noticed. Next, choose the scientific question.", "Las seis observadas. Ahora elige la pregunta científica.");
    }));
  },

  investigate(host, sim) {
    if (bench) { bench.dispose(); bench = null; }
    clearInterval(runTimer);
    const st = sim.state;
    st.xp = st.xp || 0; st.tab = st.tab || "plan"; st.runs = st.runs || []; st.goggles = !!st.goggles; st.lapses = st.lapses || 0;
    st.plan = st.plan || {}; st.plotR = st.plotR || []; st.exam = st.exam || {};

    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles et-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs et-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="tube">${L("Indicator tube", "Tubo con indicador")}</button><button type="button" data-cam="flask">${L("Vacuum flask", "Frasco de vacío")}</button><button type="button" data-cam="whole">${L("Whole shed", "Todo el cobertizo")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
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
    const fairT = () => st.runs.filter(r => r.kind === "tube" && r.fair), fairF = () => st.runs.filter(r => r.kind === "flask" && r.fair);
    const tubeKey = r => r.mat + (r.cold ? "-cold" : "");
    const TUBES = ["germ", "boiled", "beads", "germ-cold"];
    const tubesDone = () => TUBES.filter(k => fairT().some(r => tubeKey(r) === k));
    const flaskDone = m => fairF().some(r => r.mat === m);
    const flaskMean = (m, i) => { const rs = fairF().filter(r => r.mat === m); return rs.length ? rs.reduce((a, r) => a + r.series[i], 0) / rs.length : null; };
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivs", L("The type of seed (germinating, boiled or glass beads)", "El tipo de semilla (germinando, hervida o bolitas de vidrio)"), "iv"], ["dvc", L("The colour of the indicator after 30 minutes", "El color del indicador tras 30 minutos"), "dv"],
      ["dvt", L("The temperature of the flask each day (°C)", "La temperatura del frasco cada día (°C)"), "dv"], ["cvv", L("The volume of indicator in each tube", "El volumen de indicador en cada tubo"), "cv"],
      ["cvn", L("The number of seeds in each tube or flask", "El número de semillas en cada tubo o frasco"), "cv"], ["cvs", L("The starting temperature of each flask", "La temperatura inicial de cada frasco"), "cv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "run") return (fairT().length >= 1 ? 1 : 0) + (tubesDone().length === 4 ? 1 : 0) + (flaskDone("germ") && flaskDone("boiled") ? 1 : 0);
      if (t === "graph") return (st.plotR.length === 2 ? 1 : 0) + (st.rank ? 1 : 0) + (st.ev1 && st.ev2 && st.ev3 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and safety", "Variables y seguridad")], run: [L("Run the tests", "Haz las pruebas"), L("Tubes and flasks", "Tubos y frascos")], graph: [L("Graphs", "Gráficas"), L("Plot and evaluate", "Dibuja y evalúa")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
    function hud() {
      game.querySelector(".cc-hud__rank b").textContent = rankOf(st.xp);
      game.querySelector(".cc-hud__xp span").textContent = `${st.xp} XP`;
      game.querySelector(".cc-hud__bar i").style.width = Math.min(100, st.xp / MAXXP * 100) + "%";
      game.querySelector(".cc-hud__stars").textContent = `★ ${ALLTABS.reduce((a, t) => a + starsFor(t), 0)}/12`;
      tabs.innerHTML = ALLTABS.map((t, i) => `<button type="button" role="tab" class="cc-tab${st.tab === t ? " is-on" : ""}" aria-selected="${st.tab === t}" data-tab="${t}"><small>${L("Station", "Estación")} ${i + 1} · ${TABNAME[t][1]}</small><b>${TABNAME[t][0]}</b><i>${starStr(starsFor(t))}</i></button>`).join("");
      tabs.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { if (st.tab === b.dataset.tab) return; st.tab = b.dataset.tab; sim.saveState(); sfx("tick"); stopAll(); run = null; render(); hud(); }));
    }
    function stopAll() { clearInterval(runTimer); }
    function gain(n, el) { const before = rankOf(st.xp); st.xp += n; sim.saveState(); floatText(el, `+${n} XP`); hud(); const after = rankOf(st.xp); if (after !== before) { sfx("win"); const d = document.createElement("div"); d.className = "cc-rankup"; d.innerHTML = `<small>${L("Promoted", "Ascenso")}</small>${after}`; document.body.append(d); setTimeout(() => d.remove(), 2700); } }

    function grid() {
      const N = MNAME(), rows = st.runs;
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Test", "Prueba")}</th><th>${L("Material", "Material")}</th><th>${L("Repeat", "Repet.")}</th><th>${L("Result", "Resultado")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${r.kind === "tube" ? L("Indicator tube", "Tubo indicador") : L("Vacuum flask", "Frasco de vacío")}</td><td>${N[r.mat]}${r.cold ? " · 5 °C" : ""}</td><td>${r.rep}</td><td>${r.res}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}
        </tbody></table></div><p class="cc-hint">${L("Every run is also logged in your Investigation Record. Only fair runs count towards the graph.", "Cada ensayo también queda en tu Registro. Solo los ensayos justos cuentan para la gráfica.")}</p>` : `<p class="cc-hint">${L("No runs yet. Go to the Run the tests station.", "Aún no hay ensayos. Ve a la estación Haz las pruebas.")}</p>`}`;
    }

    let run = null;
    function render() { stopAll(); ({ plan: renderPlan, run: renderRun, graph: renderGraph, exam: renderExam })[st.tab](); }

    /* ---- Plan ---- */
    function quick(key, opts, ans, why) {
      if (st.plan[key]) return `<div class="cc-fb good">${why}</div>`;
      const idx = opts.map((o, i) => i); const r = rng(key.length * 77 + 9); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      return `<div class="cc-steps et-qk" data-key="${key}" data-ans="${ans}">${idx.map(i => `<button type="button" class="cc-chip" data-i="${i}">${opts[i]}</button>`).join("")}</div><div class="cc-fb" role="status"></div>`;
    }
    function wireQuick() {
      panel.querySelectorAll(".et-qk").forEach(q => q.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const fb = q.nextElementSibling;
        if (+b.dataset.i === +q.dataset.ans) { st.plan[q.dataset.key] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Not quite. Think again.", "Todavía no. Piénsalo otra vez."); }
      })));
    }
    function renderPlan() {
      B.zone("whole");
      const lab = { iv: L("Independent", "Independiente"), dv: L("Dependent", "Dependiente"), cv: L("Control", "De control") };
      panel.innerHTML = `<h3 class="cc-h">${L("Plan a fair test", "Planifica una prueba justa")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Safety: which set of precautions is right for this practical?", "Seguridad: ¿qué conjunto de precauciones es correcto para esta práctica?")}</p>${quick("safe", [L("Wear goggles, wash your hands after handling seeds and disinfectant, and never taste the seeds", "Llevar gafas, lavarse las manos tras manipular semillas y desinfectante y no probar nunca las semillas"), L("Sniff the indicator to check it has changed colour, as it gives off a gentle smell", "Oler el indicador para comprobar que ha cambiado de color, ya que desprende un olor suave"), L("Taste one germinating pea to be sure that it is alive before it goes in the tube", "Probar un guisante germinando para estar seguro de que está vivo antes de ponerlo en el tubo"), L("Pour used disinfectant straight into the flask so the seeds stay clean for longer", "Verter el desinfectante usado directamente en el frasco para que las semillas sigan limpias más tiempo")], 0, L("Disinfectant and indicator can irritate eyes and skin, and microbes can be on seeds. Goggles and hand washing keep you safe.", "El desinfectante y el indicador pueden irritar ojos y piel, y las semillas pueden tener microbios. Las gafas y lavarse las manos te protegen."))}
        <p class="cc-q">${L("Why are glass beads included as one of the tubes?", "¿Por qué se incluyen bolitas de vidrio como uno de los tubos?")}</p>${quick("meth", [L("As a control: they are not alive, so any change must come from living seeds", "Como control: no están vivas, así que cualquier cambio debe venir de las semillas vivas"), L("To give the seeds something to push against so that they can respire faster", "Para dar a las semillas algo contra lo que empujar y que respiren más deprisa"), L("To keep the indicator cool by absorbing the heat of respiration from the peas", "Para mantener fresco el indicador absorbiendo el calor de la respiración de los guisantes"), L("To make the tube heavier so it does not fall over in the rack during the test", "Para que el tubo pese más y no se caiga de la gradilla durante la prueba")], 0, L("Glass beads are not alive, so they are a control showing the indicator does not change on its own.", "Las bolitas de vidrio no están vivas, así que son un control que muestra que el indicador no cambia por sí solo."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(6, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME so only the seeds can explain a difference.", "Todavía no: debe ser IGUAL para que solo las semillas expliquen las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE or observe.", "Todavía no: la variable dependiente es la que MIDES u observas."); }
      })));
      wireQuick();
    }

    /* ---- Run the tests ---- */
    function newRun(kind) { return kind === "tube" ? { kind, mat: "germ", cold: false, vol: 2, step: 0, flags: [], busy: false, done: false, painted: false } : { kind, mat: "germ", n: 40, step: 0, flags: [], busy: false, done: false, painted: false }; }
    const TSTEPS = () => [
      [["ind", L("1. Pour the hydrogencarbonate indicator into the tube", "1. Vierte el indicador de hidrogenocarbonato en el tubo")]],
      [["gauze", L("2a. Add a gauze platform, then put the 10 seeds on it above the indicator", "2a. Pon una rejilla de gasa y coloca las 10 semillas encima, sobre el indicador")], ["dip", L("2b. Drop the 10 seeds straight into the indicator", "2b. Echa las 10 semillas directamente en el indicador")]],
      [["seal", L("3a. Push the bung in tightly", "3a. Mete el tapón bien apretado")], ["loose", L("3b. Rest the bung loosely on top", "3b. Apoya el tapón sin apretar")]],
      [["wait", L("4. Leave the tube for 30 minutes", "4. Deja el tubo 30 minutos")]],
    ];
    const FSTEPS = () => [
      [["rinse", L("1a. Rinse the seeds in disinfectant, then in water", "1a. Enjuaga las semillas con desinfectante y luego con agua")], ["norinse", L("1b. Skip the disinfectant and use the seeds as they are", "1b. Omite el desinfectante y usa las semillas tal cual")]],
      [["fill", L("2. Fill the flask with the seeds", "2. Llena el frasco con las semillas")]],
      [["plug", L("3a. Plug with cotton wool and push the thermometer in", "3a. Tapa con algodón y mete el termómetro")], ["open", L("3b. Leave the flask open to the air", "3b. Deja el frasco abierto al aire")]],
      [["t0", L("4. Read the starting temperature", "4. Lee la temperatura inicial")]],
      [["wait", L("5. Leave for three days, reading each day", "5. Deja pasar tres días y lee cada día")]],
    ];
    function renderRun() {
      if (!run) run = st.runKind ? newRun(st.runKind) : newRun("tube");
      const r = run, N = MNAME(), tube = r.kind === "tube";
      B.zone(tube ? "tube" : "flask");
      const kinds = `<div class="cc-steps"><button type="button" class="cc-chip${tube ? " is-on" : ""}" data-kind="tube" ${r.step > 0 ? "disabled" : ""}>${L("A: Indicator tube", "A: Tubo con indicador")}</button><button type="button" class="cc-chip${!tube ? " is-on" : ""}" data-kind="flask" ${r.step > 0 ? "disabled" : ""}>${L("B: Vacuum flask", "B: Frasco de vacío")}</button></div>`;
      const mats = (tube ? MATS : ["germ", "boiled"]).map(m => `<button type="button" class="cc-chip${r.mat === m ? " is-on" : ""}" data-mat="${m}" ${r.step > 0 ? "disabled" : ""}>${N[m]}</button>`).join("");
      const opts = tube
        ? `<p class="cc-q">${L("Temperature", "Temperatura")}</p><div class="cc-steps"><button type="button" class="cc-chip${!r.cold ? " is-on" : ""}" data-cold="0" ${r.step > 0 ? "disabled" : ""}>${L("Warm room (20 °C)", "Habitación templada (20 °C)")}</button><button type="button" class="cc-chip${r.cold ? " is-on" : ""}" data-cold="1" ${r.step > 0 ? "disabled" : ""}>${L("Fridge (5 °C)", "Nevera (5 °C)")}</button></div>
           <p class="cc-q">${L("Volume of indicator in the tube", "Volumen de indicador en el tubo")}</p><div class="cc-steps">${[1, 2, 4].map(v => `<button type="button" class="cc-chip${r.vol === v ? " is-on" : ""}" data-vol="${v}" ${r.step > 0 ? "disabled" : ""}>${v} cm³</button>`).join("")}</div>`
        : `<p class="cc-q">${L("Number of seeds in the flask", "Número de semillas en el frasco")}</p><div class="cc-steps">${[20, 40, 60].map(v => `<button type="button" class="cc-chip${r.n === v ? " is-on" : ""}" data-n="${v}" ${r.step > 1 ? "disabled" : ""}>${v}</button>`).join("")}</div>`;
      const steps = tube ? TSTEPS() : FSTEPS();
      panel.innerHTML = `<h3 class="cc-h">${L("Run the tests", "Haz las pruebas")}</h3>
        <p class="cc-sub">${tube ? L("Living seeds respire and release carbon dioxide, which turns hydrogencarbonate indicator from red to orange to yellow. Choose the setup, then work through the steps.", "Las semillas vivas respiran y liberan dióxido de carbono, que cambia el indicador de hidrogenocarbonato de rojo a naranja a amarillo. Elige el montaje y sigue los pasos.") : L("Respiration also releases heat. Compare germinating and boiled seeds in a vacuum flask and read the temperature each day.", "La respiración también libera calor. Compara semillas germinando y hervidas en un frasco de vacío y lee la temperatura cada día.")}</p>
        ${kinds}<p class="cc-q">${L("Material", "Material")}</p><div class="cc-steps">${mats}</div>${opts}
        <div class="cc-steps et-steps">${steps.map((grp, i) => grp.map(s => `<button type="button" class="cc-btn${r.step > i ? " is-done" : ""}" data-act="${s[0]}" ${r.step === i && !r.busy && !r.done ? "" : "disabled"}>${s[1]}</button>`).join("")).join("")}</div>
        ${r.reading ? readBlock() : ""}<div class="cc-fb" role="status"></div>`;
      if (!r.painted) { r.painted = 1; if (tube) { B.tubeReset(r.mat); B.thermo("--.- °C"); } else { B.flaskReset(); B.flaskSeeds(r.mat); B.thermo("--.- °C"); } }
      const say = (m, good) => { const fb = panel.querySelector(".cc-fb"); fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      panel.querySelectorAll("[data-kind]").forEach(b => b.addEventListener("click", () => { st.runKind = b.dataset.kind; run = newRun(b.dataset.kind); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-mat]").forEach(b => b.addEventListener("click", () => { r.mat = b.dataset.mat; r.painted = 0; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-cold]").forEach(b => b.addEventListener("click", () => { r.cold = b.dataset.cold === "1"; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-vol]").forEach(b => b.addEventListener("click", () => { r.vol = +b.dataset.vol; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-n]").forEach(b => b.addEventListener("click", () => { r.n = +b.dataset.n; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => (tube ? actT : actF)(b.dataset.act, b, say)));
      panel.querySelectorAll("[data-read]").forEach(b => b.addEventListener("click", () => readChoice(+b.dataset.read, b, say)));
    }
    /* tube */
    function tubeColourIdx(r) {
      let i = r.mat === "germ" ? (r.cold ? 1 : 2) : 0;
      if (r.flags.some(f => f.k === "vol")) i += r.vol === 1 ? 1 : -1;
      if (r.flags.some(f => f.k === "loose")) i -= 1;
      return clamp(i, 0, 2);
    }
    function actT(a, el, say) {
      const r = run;
      if (a === "ind") { if (!safety(el, L("Goggles first: indicator and disinfectant can irritate eyes.", "Primero las gafas: el indicador y el desinfectante pueden irritar los ojos."))) return;
        if (r.vol !== 2) r.flags.push({ k: "vol", t: L(`${r.vol} cm³ of indicator, not 2 cm³`, `${r.vol} cm³ de indicador, no 2 cm³`) });
        B.tubeIndicator(r.vol); r.step = 1; sfx("pop"); renderRun(); say(L(`${r.vol} cm³ of red indicator is in the tube. Now add the seeds.`, `Hay ${r.vol} cm³ de indicador rojo en el tubo. Ahora añade las semillas.`), true); return; }
      if (a === "gauze" || a === "dip") { const dip = a === "dip"; if (dip) r.flags.push({ k: "dip", t: L("seeds dropped into the indicator instead of resting above it", "semillas echadas en el indicador en lugar de estar encima") });
        if (!dip) B.tubeGauze(true); B.tubeSeeds(dip); r.step = 2; sfx("ok"); renderRun(); say(dip ? L("The seeds sit in the liquid. The indicator could change for other reasons now.", "Las semillas están en el líquido. Ahora el indicador podría cambiar por otras razones.") : L("The seeds rest on the gauze, above the indicator, so only the gas can reach it.", "Las semillas están sobre la gasa, encima del indicador, así que solo el gas puede llegar a él."), !dip); return; }
      if (a === "seal" || a === "loose") { const loose = a === "loose"; if (loose) r.flags.push({ k: "loose", t: L("bung not pushed in tightly, so gas could escape or enter", "tapón sin apretar, así que el gas podía entrar o salir") }); B.tubeSeal(!loose); r.step = 3; sfx("ok"); renderRun(); say(loose ? L("A loose bung lets carbon dioxide leak out and room air in.", "Un tapón flojo deja escapar dióxido de carbono y entrar aire de la habitación.") : L("Sealed. Any carbon dioxide stays in the tube with the indicator.", "Cerrado. El dióxido de carbono se queda en el tubo con el indicador."), !loose); return; }
      if (a === "wait") { r.busy = true; renderRun(); const idx = tubeColourIdx(r), live = r.mat === "germ"; B.co2(live, 1.2); let n = 0; const T = 22; const cols = [COL.red, COL.orange, COL.yellow];
        say(L("Thirty minutes pass (sped up)… watch the indicator.", "Pasan treinta minutos (acelerado)… observa el indicador."), true);
        runTimer = setInterval(() => { n++; const k = n / T; if (idx > 0) { const pos = k * idx; const c = pos < 1 ? [COL.red, COL.orange, pos] : [COL.orange, COL.yellow, pos - 1]; B.tubeColorMix(c[0], c[1], clamp(c[2], 0, 1)); }
          if (n >= T) { clearInterval(runTimer); B.co2(false); B.tubeColor(cols[idx], .3); r.busy = false; r.step = 4; r.reading = 1; sfx("ok"); renderRun(); say(L("Thirty minutes are up. What colour is the indicator now?", "Han pasado treinta minutos. ¿De qué color está ahora el indicador?"), true); } }, reducedMs(TICK)); return; }
    }
    function readBlock() {
      return `<p class="cc-q"><b>${L("What colour is the indicator?", "¿De qué color está el indicador?")}</b></p><div class="cc-steps">${COLNAME().map((c, i) => `<button type="button" class="cc-chip" data-read="${i}"><span style="display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:6px;vertical-align:middle;background:#${c[1].toString(16).padStart(6, "0")}"></span>${c[0]}</button>`).join("")}</div>`;
    }
    function readChoice(i, el, say) {
      const r = run, idx = tubeColourIdx(r);
      if (i !== idx) { shake(el); sfx("bad"); say(L("Look at the tube again and match the colour.", "Mira otra vez el tubo y relaciona el color."), false); return; }
      sfx("ok"); burstAt(el, "#f4d23a", 12); gain(6, el); finishTube(say, idx);
    }
    function finishTube(say, idx) {
      const r = run, N = MNAME(); r.done = true; r.reading = 0; const ok = !r.flags.length, rep = st.runs.filter(x => x.kind === "tube" && tubeKey(x) === tubeKey(r)).length + 1, cname = COLNAME()[idx][0];
      st.runs.push({ kind: "tube", mat: r.mat, cold: r.cold, rep, fair: ok, idx, res: cname });
      sim.recordTrial({ exp: L("Indicator tube", "Tubo con indicador"), cond: N[r.mat] + (r.cold ? " · 5 °C" : " · 20 °C"), rep, res: `${L("indicator", "indicador")}: ${cname}`, notes: ok ? L("fair test", "prueba justa") : r.flags.map(f => f.t).join("; ") });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses", st.lapses);
      B.burst(ok ? COL.yellow : 0xff8a3d, B.X1);
      let m = r.mat === "germ" ? L(`Living peas respire and release carbon dioxide, so the indicator is ${cname.toLowerCase()}.${r.cold ? " It is cooler at 5 °C, so respiration is slower and less carbon dioxide has been made." : ""}`, `Los guisantes vivos respiran y liberan dióxido de carbono, así que el indicador está ${cname.toLowerCase()}.${r.cold ? " A 5 °C hace más frío, así que la respiración es más lenta y se ha producido menos dióxido de carbono." : ""}`)
        : r.mat === "boiled" ? L("Boiled peas are dead, so they cannot respire. No extra carbon dioxide, so the indicator stays red: this is the control.", "Los guisantes hervidos están muertos y no pueden respirar. No hay dióxido de carbono extra, así que el indicador sigue rojo: es el control.")
        : L("Glass beads are not alive, so nothing respires and the indicator stays red. They show the tube itself causes no change.", "Las bolitas de vidrio no están vivas, así que nada respira y el indicador sigue rojo. Muestran que el tubo no causa ningún cambio.");
      if (!ok) m += L(` Method warning: ${r.flags.map(f => f.t).join(", ")}. This run is not a fair test and is not used in your conclusions.`, ` Aviso de método: ${r.flags.map(f => f.t).join(", ")}. Este ensayo no es una prueba justa y no se usa en tus conclusiones.`);
      renderRun(); say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (st.runs.length === 1) sim.award("do-first", L("First Reading", "Primera lectura"));
      if (tubesDone().length === 4) sim.award("do-four", L("Four Tubes Tested", "Cuatro tubos probados"));
      sim.saveState(); grid(); hud(); check(); againBtn();
    }
    /* flask */
    function flaskSeries(r) {
      const base = r.mat === "germ" ? [2.6, 5.2, 7.4] : [.2, .3, .3]; const rinsed = !r.flags.some(f => f.k === "norinse");
      let k = r.n / 40; if (!rinsed) k *= 1; let ser = base.map(v => v * k);
      if (!rinsed) ser = r.mat === "germ" ? base.map((v, i) => v * k * 1.12) : [1.5, 4, 6].map(v => v);
      if (r.flags.some(f => f.k === "open")) ser = ser.map(v => v * .35);
      return ser.map(v => Math.round(v * 10) / 10);
    }
    function actF(a, el, say) {
      const r = run;
      if (a === "rinse" || a === "norinse") { if (!safety(el, L("Goggles first: disinfectant can irritate eyes.", "Primero las gafas: el desinfectante puede irritar los ojos."))) return;
        if (a === "norinse") r.flags.push({ k: "norinse", t: L("seeds not rinsed in disinfectant, so microbes on them also respire", "semillas sin enjuagar con desinfectante, así que los microbios que llevan también respiran") });
        r.step = 1; sfx("pop"); renderRun(); say(a === "rinse" ? L("Rinsed. Disinfectant kills microbes on the seed coats so only the seeds are measured.", "Enjuagadas. El desinfectante mata los microbios de la cubierta de las semillas, así solo se miden las semillas.") : L("Microbes on the seeds will respire too, and may warm the flask on their own.", "Los microbios de las semillas también respirarán y podrían calentar el frasco por sí solos."), a === "rinse"); return; }
      if (a === "fill") { if (r.n !== 40) r.flags.push({ k: "n", t: L(`${r.n} seeds, not 40`, `${r.n} semillas, no 40`) }); B.flaskSeeds(r.mat); r.step = 2; sfx("ok"); renderRun(); say(L(`${r.n} ${MNAME()[r.mat].toLowerCase()} are in the flask.`, `${r.n} ${MNAME()[r.mat].toLowerCase()} están en el frasco.`), true); return; }
      if (a === "plug" || a === "open") { const open = a === "open"; if (open) r.flags.push({ k: "open", t: L("flask left open, so warm air escaped", "frasco abierto, así que el aire caliente escapó") }); if (!open) B.flaskBung(); r.step = 3; sfx("ok"); renderRun(); say(open ? L("Heat will escape through the opening.", "El calor escapará por la abertura.") : L("Plugged with cotton wool: heat stays in, but air can still get in.", "Tapado con algodón: el calor se queda dentro, pero el aire aún puede entrar."), !open); return; }
      if (a === "t0") { r.t0 = [19.5, 20, 20.5][(st.runs.length + 1) % 3]; if (!r.flags.some(f => f.k === "open")) { /* thermometer shown only if plugged */ } B.flaskBung(); B.thermo(f1(r.t0) + " °C"); r.step = 4; sfx("ok"); renderRun(); say(L(`Starting temperature: ${f1(r.t0)} °C.`, `Temperatura inicial: ${f1(r.t0)} °C.`), true); return; }
      if (a === "wait") { r.busy = true; renderRun(); r.series = [r.t0].concat(flaskSeries(r).map(d => r.t0 + d)); const per = Math.max(r.series[3] - r.t0, 0); let n = 0; const T = 30;
        say(L("Day 1…", "Día 1…"), true);
        runTimer = setInterval(() => { n++; const k = n / T, day = Math.min(3, Math.floor(k * 3) + 1); const f = k * 3, i = Math.min(2, Math.floor(f)), fr = f - i; const v = r.series[i] + (r.series[i + 1] - r.series[i]) * fr; B.thermo(f1(v) + " °C"); B.heat(clamp((v - r.t0) / 8, 0, 1));
          if (n % 10 === 0 && n < T) say(L(`Day ${day + 0}: ${f1(r.series[Math.min(3, day)])} °C`, `Día ${day + 0}: ${f1(r.series[Math.min(3, day)])} °C`), true);
          if (n >= T) { clearInterval(runTimer); B.thermo(f1(r.series[3]) + " °C"); finishFlask(say); } }, reducedMs(TICK)); return; }
    }
    function finishFlask(say) {
      const r = run, N = MNAME(); r.busy = false; r.done = true; const ok = !r.flags.length, rep = st.runs.filter(x => x.kind === "flask" && x.mat === r.mat).length + 1, rise = r.series[3] - r.series[0];
      const res = `${L("day 0 to 3", "día 0 a 3")}: ${r.series.map(f1).join(" → ")} °C (+${f1(rise)})`;
      st.runs.push({ kind: "flask", mat: r.mat, cold: false, rep, fair: ok, series: r.series, res });
      sim.recordTrial({ exp: L("Vacuum flask", "Frasco de vacío"), cond: N[r.mat], rep, res, notes: ok ? L("fair test", "prueba justa") : r.flags.map(f => f.t).join("; ") });
      sim.setResult("runs_completed", st.runs.length);
      B.burst(ok ? 0xff7a3a : 0xff8a3d, B.X2); B.heat(r.mat === "germ" ? .6 : 0);
      let m = r.mat === "germ" ? L(`The germinating peas warmed the flask by ${f1(rise)} °C: respiration released energy as heat, and the vacuum flask kept it in.`, `Los guisantes germinando calentaron el frasco ${f1(rise)} °C: la respiración liberó energía como calor y el frasco de vacío lo conservó.`)
        : L(`The boiled peas warmed the flask by only ${f1(rise)} °C: they are dead and cannot respire.`, `Los guisantes hervidos calentaron el frasco solo ${f1(rise)} °C: están muertos y no pueden respirar.`);
      if (!ok) m += L(` Method warning: ${r.flags.map(f => f.t).join(", ")}. This run is not a fair test and is not used in your conclusions.`, ` Aviso de método: ${r.flags.map(f => f.t).join(", ")}. Este ensayo no es una prueba justa y no se usa en tus conclusiones.`);
      renderRun(); say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (flaskDone("germ") && flaskDone("boiled")) sim.award("do-flask", L("Flask Detective", "Detective del frasco"));
      sim.saveState(); grid(); hud(); check(); againBtn();
    }
    function againBtn() {
      const again = document.createElement("div"); again.className = "cc-row"; again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Start another run", "Empezar otro ensayo")}</button>`;
      again.firstChild.addEventListener("click", () => { B.heat(0); run = newRun(run.kind); renderRun(); }); panel.querySelector(".cc-fb").after(again);
      panel.querySelectorAll("[data-act],[data-kind],[data-mat],[data-cold],[data-vol],[data-n],[data-read]").forEach(x => x.disabled = true);
    }

    /* ---- Graphs ---- */
    function lineGraph(cv, show) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 66, mb = 52, mt = 16, mr = 20, ymin = 18, ymax = 30;
      g.fillStyle = "#1c140c"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.fillStyle = "#e3c9a2"; g.font = "13px sans-serif"; g.textAlign = "right";
      const Y = y => H - mb - (y - ymin) / (ymax - ymin) * (H - mb - mt), X = d => ml + d / 3 * (W - ml - mr);
      for (let y = ymin; y <= ymax; y += 2) { g.beginPath(); g.moveTo(ml, Y(y)); g.lineTo(W - mr, Y(y)); g.stroke(); g.fillText(String(y), ml - 6, Y(y) + 4); }
      g.strokeStyle = "#fff4e0"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      g.textAlign = "center"; g.fillStyle = "#e3c9a2"; for (let d = 0; d <= 3; d++) g.fillText(String(d), X(d), H - mb + 20);
      g.fillStyle = "#fff4e0"; g.font = "bold 14px sans-serif"; g.fillText(L("Time (days)", "Tiempo (días)"), (W + ml) / 2, H - 10); g.save(); g.translate(16, (H - mb) / 2); g.rotate(-Math.PI / 2); g.fillText(L("Temperature (°C)", "Temperatura (°C)"), 0, 0); g.restore();
      [["germ", "#ffb04a", L("germinating", "germinando")], ["boiled", "#7ecbff", L("boiled", "hervidas")]].forEach(([m, col, nm], li) => {
        if (!show.includes(m)) return; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 3; g.beginPath();
        for (let i = 0; i <= 3; i++) { const v = flaskMean(m, i); i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)); } g.stroke();
        for (let i = 0; i <= 3; i++) { g.beginPath(); g.arc(X(i), Y(flaskMean(m, i)), 5, 0, 6.3); g.fill(); }
        g.textAlign = "left"; g.font = "bold 13px sans-serif"; g.fillText(nm, X(3) - 90, Y(flaskMean(m, 3)) - 10 + (li ? 22 : 0));
      });
    }
    function renderGraph(keepMsg) {
      B.zone("whole");
      const have = ["germ", "boiled"].filter(flaskDone), N = MNAME();
      panel.innerHTML = `<h3 class="cc-h">${L("Graph: flask temperature over three days", "Gráfica: temperatura del frasco en tres días")}</h3>
        <p class="cc-sub">${have.length === 2 ? L("Tap each set of seeds to plot its mean temperature each day.", "Toca cada tipo de semilla para dibujar su temperatura media de cada día.") : L("Run a fair vacuum-flask test with germinating AND boiled peas first.", "Haz antes una prueba justa en el frasco de vacío con guisantes germinando Y hervidos.")}</p>
        <div class="cc-steps">${have.map(m => `<button type="button" class="cc-chip${st.plotR.includes(m) ? " is-on" : ""}" data-pd="${m}" ${st.plotR.includes(m) ? "disabled" : ""}>${N[m]}</button>`).join("")}</div>
        <canvas class="et-graph" data-g="r" width="640" height="320" aria-label="${L("Line graph of flask temperature over three days for germinating and boiled peas", "Gráfica de líneas de la temperatura del frasco en tres días con guisantes germinando y hervidos")}"></canvas>
        <p class="cc-q">${L("Which flask became warmer?", "¿Qué frasco se calentó más?")}</p>
        <div class="cc-steps">${have.map(m => `<button type="button" class="cc-chip${st.rank === m ? " is-on" : ""}" data-rk="${m}" ${st.rank ? "disabled" : ""}>${N[m]}</button>`).join("")}</div>
        <p class="cc-q">${L("Evaluate: why are boiled peas used in a second flask?", "Evalúa: ¿por qué se usan guisantes hervidos en un segundo frasco?")}</p>
        <div class="cc-steps">${[[L("They are dead, so any warming of the first flask must come from living seeds respiring", "Están muertos, así que cualquier calentamiento del primer frasco debe venir de semillas vivas que respiran"), "a"], [L("They make the second flask heavier so that it stays upright during the three days", "Hacen el segundo frasco más pesado para que se mantenga derecho durante los tres días"), "b"], [L("They absorb heat from the first flask, which stops the thermometer reading too high", "Absorben calor del primer frasco, lo que evita que el termómetro marque demasiado"), "c"], [L("They respire faster than living peas, which shows how fast respiration can happen", "Respiran más rápido que los guisantes vivos, lo que muestra lo rápido que puede ser la respiración"), "d"]].map(o => `<button type="button" class="cc-chip${st.ev1 && o[1] === "a" ? " is-on" : ""}" data-ev1="${o[1]}" ${st.ev1 ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>
        <p class="cc-q">${L("Why are the seeds rinsed in disinfectant before they go in the flask?", "¿Por qué se enjuagan las semillas con desinfectante antes de ponerlas en el frasco?")}</p>
        <div class="cc-steps">${[[L("To kill microbes on the seeds, which would also respire and release heat", "Para matar los microbios de las semillas, que también respirarían y liberarían calor"), "a"], [L("To warm the seeds up to the starting temperature before the test begins", "Para calentar las semillas hasta la temperatura inicial antes de que empiece la prueba"), "b"], [L("To make the seeds respire faster so that the results show more clearly", "Para que las semillas respiren más rápido y los resultados se vean con más claridad"), "c"], [L("To remove the oxygen from the seeds so they respire without it", "Para quitar el oxígeno de las semillas y que respiren sin él"), "d"]].map(o => `<button type="button" class="cc-chip${st.ev2 && o[1] === "a" ? " is-on" : ""}" data-ev2="${o[1]}" ${st.ev2 ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>
        <p class="cc-q">${L("In the tube, the indicator turned yellow. Which gas caused this?", "En el tubo, el indicador se volvió amarillo. ¿Qué gas lo causó?")}</p>
        <div class="cc-steps">${[[L("Carbon dioxide, released by the respiring seeds", "Dióxido de carbono, liberado por las semillas que respiran"), "a"], [L("Oxygen, released by the seeds as they grow", "Oxígeno, liberado por las semillas al crecer"), "b"], [L("Nitrogen, which is taken in from the air by the seeds", "Nitrógeno, que las semillas toman del aire"), "c"], [L("Water vapour, released when the seeds dry out", "Vapor de agua, liberado cuando las semillas se secan"), "d"]].map(o => `<button type="button" class="cc-chip${st.ev3 && o[1] === "a" ? " is-on" : ""}" data-ev3="${o[1]}" ${st.ev3 ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb");
      lineGraph(panel.querySelector("[data-g=r]"), st.plotR);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plotR.push(b.dataset.pd); sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderGraph(); hud(); check(); }));
      panel.querySelectorAll("[data-rk]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.rk === "germ") { st.rank = "germ"; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes. Germinating peas respire and release heat; boiled peas are dead and stay at room temperature.", "Sí. Los guisantes germinando respiran y liberan calor; los hervidos están muertos y se quedan a temperatura ambiente.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Look at which line rises more on your graph.", "Mira qué línea sube más en tu gráfica."); }
      }));
      const wireEv = (key, hit, msg, hint) => panel.querySelectorAll(`[data-${key}]`).forEach(b => b.addEventListener("click", () => {
        if (b.dataset[key] === hit) { st[key] = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(msg); hud(); check(); } else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = hint; }
      }));
      wireEv("ev1", "a", L("Yes: the boiled peas are the control. Dead seeds cannot respire, so they show that the warming comes from the living seeds and not from the flask or the room.", "Sí: los guisantes hervidos son el control. Las semillas muertas no pueden respirar, así que demuestran que el calentamiento viene de las semillas vivas y no del frasco o la habitación."), L("Think about what boiling does to the seeds.", "Piensa qué le hace hervir a las semillas."));
      wireEv("ev2", "a", L("Yes: microbes also respire. Without the rinse, even the boiled flask can warm up, which would hide the difference.", "Sí: los microbios también respiran. Sin el enjuague, incluso el frasco con semillas hervidas puede calentarse, lo que ocultaría la diferencia."), L("What else on the seeds could be alive and respiring?", "¿Qué más en las semillas podría estar vivo y respirando?"));
      wireEv("ev3", "a", L("Yes: carbon dioxide dissolves to make the indicator more acidic, changing it from red to yellow. Respiration produces carbon dioxide.", "Sí: el dióxido de carbono se disuelve y hace el indicador más ácido, cambiándolo de rojo a amarillo. La respiración produce dióxido de carbono."), L("Which gas is a PRODUCT of respiration?", "¿Qué gas es un PRODUCTO de la respiración?"));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("Which word equation correctly shows aerobic respiration?", "¿Qué ecuación en palabras muestra correctamente la respiración aeróbica?"), o: [L("glucose + oxygen → carbon dioxide + water (+ energy)", "glucosa + oxígeno → dióxido de carbono + agua (+ energía)"), L("carbon dioxide + water → glucose + oxygen (using light energy)", "dióxido de carbono + agua → glucosa + oxígeno (usando energía de la luz)"), L("glucose + carbon dioxide → oxygen + water (+ energy released)", "glucosa + dióxido de carbono → oxígeno + agua (+ energía liberada)"), L("oxygen + water → glucose + carbon dioxide (+ energy taken in)", "oxígeno + agua → glucosa + dióxido de carbono (+ energía absorbida)")], a: 0, e: L("Aerobic respiration uses glucose and oxygen and releases carbon dioxide, water and energy.", "La respiración aeróbica usa glucosa y oxígeno y libera dióxido de carbono, agua y energía.") },
      { q: L("Hydrogencarbonate indicator is red in air. What colour does it turn when the carbon dioxide concentration rises?", "El indicador de hidrogenocarbonato es rojo en aire. ¿De qué color se vuelve cuando sube la concentración de dióxido de carbono?"), o: [L("Yellow", "Amarillo"), L("Purple", "Morado"), L("Blue-black", "Azul-negro"), L("Colourless", "Incoloro")], a: 0, e: L("More carbon dioxide makes the indicator yellow; less makes it purple.", "Más dióxido de carbono vuelve el indicador amarillo; menos lo vuelve morado.") },
      { q: L("Why are the seeds placed on a gauze platform above the indicator rather than in it?", "¿Por qué se colocan las semillas en una rejilla de gasa sobre el indicador y no dentro de él?"), o: [L("So that only the gas given off can reach the indicator", "Para que solo el gas desprendido llegue al indicador"), L("So the seeds get enough oxygen to be able to grow into seedlings", "Para que las semillas reciban suficiente oxígeno y puedan crecer como plántulas"), L("So that the indicator stays cool while the seeds are warming up", "Para que el indicador se mantenga frío mientras las semillas se calientan"), L("So the seeds can be counted through the side of the glass tube", "Para poder contar las semillas a través del lado del tubo de vidrio")], a: 0, e: L("If the seeds touched the liquid they could change it in other ways. The gauze lets only carbon dioxide reach it.", "Si las semillas tocaran el líquido podrían cambiarlo de otras formas. La gasa deja que solo llegue dióxido de carbono.") },
      { q: L("What is the purpose of the tube containing glass beads?", "¿Cuál es el propósito del tubo con bolitas de vidrio?"), o: [L("It is a control, showing the indicator does not change without living material", "Es un control: muestra que el indicador no cambia sin material vivo"), L("It provides extra carbon dioxide so the indicator changes colour faster", "Aporta dióxido de carbono extra para que el indicador cambie de color más rápido"), L("It measures how much heat the other tubes lose to the air around them", "Mide cuánto calor pierden los otros tubos al aire que los rodea"), L("It replaces the seeds if they are not germinating by the end of the test", "Sustituye a las semillas si no germinan al final de la prueba")], a: 0, e: L("Beads are not alive, so they show what the indicator does when nothing is respiring.", "Las bolitas no están vivas, así que muestran lo que hace el indicador cuando nada respira.") },
      { q: L("A tube of germinating peas turns the indicator yellow in 30 minutes. A matching tube of boiled peas stays red. What does this show?", "Un tubo con guisantes germinando vuelve amarillo el indicador en 30 minutos. Un tubo igual con guisantes hervidos sigue rojo. ¿Qué demuestra?"), o: [L("Living seeds respire and release carbon dioxide", "Las semillas vivas respiran y liberan dióxido de carbono"), L("Boiled seeds respire faster than living seeds do", "Las semillas hervidas respiran más rápido que las vivas"), L("Both kinds of seed give off oxygen during the thirty minutes", "Ambos tipos de semilla desprenden oxígeno durante los treinta minutos"), L("The indicator turns yellow whenever it is left standing in a warm room", "El indicador se vuelve amarillo siempre que se deja en una habitación templada")], a: 0, e: L("Only the living seeds respired, producing the carbon dioxide that changed the colour.", "Solo las semillas vivas respiraron, produciendo el dióxido de carbono que cambió el color.") },
      { q: L("Why is a vacuum flask used to show that respiration releases heat?", "¿Por qué se usa un frasco de vacío para mostrar que la respiración libera calor?"), o: [L("It reduces heat loss, so a small temperature rise can be detected", "Reduce la pérdida de calor, así se puede detectar un pequeño aumento de temperatura"), L("It supplies the oxygen that the respiring seeds need in order to live", "Aporta el oxígeno que las semillas que respiran necesitan para vivir"), L("It makes the seeds respire faster by keeping them in the dark all day", "Hace que las semillas respiren más rápido al mantenerlas a oscuras todo el día"), L("It cools the seeds down so that they do not get damaged by the heat", "Enfría las semillas para que el calor no las dañe")], a: 0, e: L("The vacuum between the glass walls slows heat transfer, so the heat from respiration stays in the flask.", "El vacío entre las paredes de vidrio frena la transferencia de calor, así el calor de la respiración se queda en el frasco.") },
      { q: L("The boiled seeds are rinsed in disinfectant. Which statement explains why?", "Las semillas hervidas se enjuagan con desinfectante. ¿Qué afirmación explica por qué?"), o: [L("It kills microbes that would respire and release heat", "Mata los microbios que respirarían y liberarían calor"), L("It makes the seeds germinate so that they can respire as well", "Hace germinar las semillas para que también puedan respirar"), L("It dissolves the seed coat so oxygen reaches the cells inside", "Disuelve la cubierta de la semilla para que el oxígeno llegue a las células"), L("It warms the seeds so they start at the same temperature each time", "Calienta las semillas para que empiecen a la misma temperatura cada vez")], a: 0, e: L("Microbes respire too. Killing them makes sure any temperature change is due to the seeds only.", "Los microbios también respiran. Matarlos asegura que cualquier cambio de temperatura se deba solo a las semillas.") },
      { q: L("Which two variables should be kept the same in the vacuum flask experiment?", "¿Qué dos variables deben mantenerse iguales en el experimento del frasco de vacío?"), o: [L("The number of seeds and the starting temperature", "El número de semillas y la temperatura inicial"), L("The type of seed and the number of days of the test", "El tipo de semilla y el número de días de la prueba"), L("The temperature reading and the type of seed used", "La lectura de temperatura y el tipo de semilla usada"), L("The final temperature and the number of seeds used", "La temperatura final y el número de semillas usadas")], a: 0, e: L("The type of seed is the independent variable and the temperature is the dependent variable. The others are controls.", "El tipo de semilla es la variable independiente y la temperatura la dependiente. Las demás son controles.") },
      { q: L("Germinating peas at 5 °C turn the indicator orange, but at 20 °C they turn it yellow. What is the best explanation?", "Los guisantes germinando a 5 °C vuelven el indicador naranja, pero a 20 °C lo vuelven amarillo. ¿Cuál es la mejor explicación?"), o: [L("Enzymes work more slowly in the cold, so respiration makes less carbon dioxide", "Las enzimas trabajan más despacio con frío, así que la respiración produce menos dióxido de carbono"), L("The peas make oxygen instead of carbon dioxide when it is cold", "Los guisantes producen oxígeno en lugar de dióxido de carbono cuando hace frío"), L("Cold peas stop being alive straight away, so they cannot respire", "Los guisantes fríos dejan de estar vivos de inmediato, así que no pueden respirar"), L("The indicator reacts to the temperature and not to carbon dioxide", "El indicador reacciona a la temperatura y no al dióxido de carbono")], a: 0, e: L("Respiration is controlled by enzymes. Low temperatures slow them, so less carbon dioxide is produced.", "La respiración está controlada por enzimas. Las bajas temperaturas las frenan, así que se produce menos dióxido de carbono.") },
      { q: L("A student says: 'Only germinating seeds respire.' Which statement best corrects this?", "Un estudiante dice: «Solo las semillas germinando respiran». ¿Qué afirmación lo corrige mejor?"), o: [L("All living cells respire all the time, including cells in seeds, plants and animals", "Todas las células vivas respiran todo el tiempo, incluidas las de semillas, plantas y animales"), L("Only animals respire, while plants make food but never release any energy", "Solo los animales respiran, mientras que las plantas fabrican alimento pero nunca liberan energía"), L("Seeds respire only in daylight, so the experiment must be done in the sun", "Las semillas respiran solo con luz del día, así que el experimento debe hacerse al sol"), L("Respiration happens only in the leaves of plants that have chlorophyll", "La respiración solo ocurre en las hojas de plantas que tienen clorofila")], a: 0, e: L("Respiration happens in every living cell, all day and all night. Dormant seeds respire very slowly; germinating seeds respire quickly.", "La respiración ocurre en todas las células vivas, de día y de noche. Las semillas latentes respiran muy despacio; las germinando respiran rápido.") },
    ];
    function renderExam() {
      B.zone("whole");
      const Q = EXAM();
      panel.innerHTML = `<h3 class="cc-h">${L("Exam room: exam-style questions", "Sala de examen: preguntas tipo examen")}</h3><p class="cc-sub">${L("Original questions in the style of past papers. They are practice: the marked questions come later.", "Preguntas originales al estilo de exámenes anteriores. Son de práctica: las preguntas calificadas vienen después.")} <b>${examScore()}/10</b></p>
        ${Q.map((x, qi) => { const idx = x.o.map((_, i) => i); const r = rng(qi * 53 + 11); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const d = st.exam[qi];
          return `<div class="et-ex" data-q="${qi}"><p class="cc-q">${qi + 1}. ${x.q}</p><div class="cc-steps">${idx.map(i => `<button type="button" class="cc-chip${d && d.pick === i ? (d.ok ? " is-on" : " et-bad") : ""}" data-i="${i}" ${d && d.ok ? "disabled" : ""}>${x.o[i]}</button>`).join("")}</div><div class="cc-fb ${d ? (d.ok ? "good" : "bad") : ""}" role="status">${d ? (d.ok ? x.e : L("Not quite. Try again.", "Todavía no. Inténtalo otra vez.")) : ""}</div></div>`; }).join("")}`;
      panel.querySelectorAll(".et-ex").forEach(box => box.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const qi = +box.dataset.q, x = Q[qi], ok = +b.dataset.i === x.a;
        if (ok) { st.exam[qi] = { pick: +b.dataset.i, ok: 1 }; sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); sim.saveState(); if (examScore() >= 8) sim.award("do-exam", L("Exam Ready", "Listo para el examen")); renderExam(); hud(); check(); }
        else { st.exam[qi] = { pick: +b.dataset.i, ok: 0 }; shake(b); sfx("bad"); box.querySelector(".cc-fb").className = "cc-fb bad"; box.querySelector(".cc-fb").textContent = L("Not quite. Try again.", "Todavía no. Inténtalo otra vez."); b.classList.add("et-bad"); sim.saveState(); }
      })));
    }

    /* ---------------- finish ---------------- */
    function check() {
      const all = tubesDone().length === 4 && flaskDone("germ") && flaskDone("boiled") && st.plotR.length === 2 && st.rank && st.ev1 && st.ev2 && st.ev3;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#e3c9a2">${L("The bonus game unlocks when you have fair results for all 4 tubes and both flasks, the graph and the three evaluation questions.", "El juego extra se desbloquea con resultados justos de los 4 tubos y los 2 frascos, la gráfica y las tres preguntas de evaluación.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🌱</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You have fair results for four indicator tubes and two vacuum flasks, the graph and the evaluation. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Tienes resultados justos de cuatro tubos con indicador y dos frascos de vacío, la gráfica y la evaluación. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Respiration Expert", "Experto en respiración")); burstAt(fin.firstElementChild, "#f4d23a", 26); }
      sim.setScienceMethod({
        observation: L("Germinating peas are a mass of living cells, and a vacuum flask keeps heat in, so any heat released by respiration in the seeds could be detected.", "Los guisantes germinando son un conjunto de células vivas y un frasco de vacío retiene el calor, así que el calor liberado por la respiración de las semillas podría detectarse."),
        question: L("Do living seeds release carbon dioxide and heat when they respire, and how can we show it?", "¿Liberan las semillas vivas dióxido de carbono y calor al respirar y cómo podemos demostrarlo?"),
        hypothesis: L("If seeds are alive and germinating, then they will turn the indicator yellow and warm the flask more than boiled seeds will, because they are respiring and releasing carbon dioxide and heat.", "Si las semillas están vivas y germinando, volverán el indicador amarillo y calentarán el frasco más que las hervidas, porque respiran y liberan dióxido de carbono y calor."),
        variables: L("Independent = type of seed (germinating, boiled, glass beads) and temperature of the tube. Dependent = colour of the indicator and the temperature of the flask each day. Controlled = volume of indicator, number of seeds, starting temperature, disinfecting the seeds, sealing the tubes.", "Independiente = tipo de semilla (germinando, hervida, bolitas de vidrio) y temperatura del tubo. Dependiente = color del indicador y temperatura del frasco cada día. Controladas = volumen de indicador, número de semillas, temperatura inicial, desinfectar las semillas, cerrar los tubos."),
        results: L("See the results table and the Investigation Record: indicator colours for each tube and the daily flask temperatures for germinating and boiled peas, with a note of whether each run was a fair test.", "Ver la tabla de resultados y el Registro: colores del indicador de cada tubo y temperaturas diarias del frasco con guisantes germinando y hervidos, con una nota de si cada ensayo fue justo."),
        analysis: L("Only the germinating peas turned the indicator yellow, more quickly at 20 °C than at 5 °C, and only their flask warmed up over three days. Boiled peas and glass beads stayed red and flat.", "Solo los guisantes germinando volvieron amarillo el indicador, más rápido a 20 °C que a 5 °C, y solo su frasco se calentó en tres días. Los guisantes hervidos y las bolitas de vidrio se mantuvieron rojos y sin cambios."),
        conclusion: L("Living seeds respire, releasing carbon dioxide and heat, and the rate is slower at low temperature. The hypothesis was supported.", "Las semillas vivas respiran, liberando dióxido de carbono y calor, y la velocidad es menor a baja temperatura. La hipótesis se apoyó."),
        reflection: L("Disinfecting the seeds, using the same number of seeds, sealing the tubes and repeating each test make the evidence more reliable. A data logger would give readings more often than once a day.", "Desinfectar las semillas, usar el mismo número de semillas, cerrar los tubos y repetir cada prueba hace la evidencia más fiable. Un registrador de datos daría lecturas con más frecuencia que una al día."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }

    hud(); grid(); render(); check();
  },
};

function reducedMs(ms) { return document.documentElement.getAttribute("data-reduced-motion") === "on" ? 40 : ms; }

function BONUS() {
  return [
    { q: L("Which gas turns hydrogencarbonate indicator yellow?", "¿Qué gas vuelve amarillo el indicador de hidrogenocarbonato?"), options: [L("Carbon dioxide", "Dióxido de carbono"), L("Oxygen", "Oxígeno"), L("Nitrogen", "Nitrógeno")], answer: 0, hook: L("More CO2 makes it yellow; less makes it purple.", "Más CO2 lo vuelve amarillo; menos lo vuelve morado.") },
    { q: L("Which seeds are the control because they cannot respire?", "¿Qué semillas son el control porque no pueden respirar?"), options: [L("Boiled seeds", "Semillas hervidas"), L("Germinating seeds", "Semillas germinando"), L("Seeds in a fridge", "Semillas en la nevera")], answer: 0, hook: L("Boiling kills the seeds and their enzymes.", "Hervir mata las semillas y sus enzimas.") },
    { q: L("What does respiration release besides carbon dioxide and water?", "¿Qué libera la respiración además de dióxido de carbono y agua?"), options: [L("Energy", "Energía"), L("Starch", "Almidón"), L("Light", "Luz")], answer: 0, hook: L("Some of it is released as heat.", "Parte se libera como calor.") },
    { q: L("Why is a vacuum flask used?", "¿Por qué se usa un frasco de vacío?"), options: [L("To reduce heat loss", "Para reducir la pérdida de calor"), L("To add oxygen", "Para añadir oxígeno"), L("To kill microbes", "Para matar microbios")], answer: 0, hook: L("A vacuum slows heat flow.", "El vacío frena el flujo de calor.") },
    { q: L("Why are seeds rinsed in disinfectant?", "¿Por qué se enjuagan las semillas con desinfectante?"), options: [L("Microbes would respire too", "Los microbios también respirarían"), L("To make them germinate", "Para que germinen"), L("To make them heavier", "Para que pesen más")], answer: 0, hook: L("Only the seeds should be measured.", "Solo deben medirse las semillas.") },
    { q: L("Respiration is slower at 5 °C because...", "La respiración es más lenta a 5 °C porque..."), options: [L("enzymes work more slowly", "las enzimas trabajan más despacio"), L("seeds stop being alive", "las semillas dejan de estar vivas"), L("oxygen disappears", "el oxígeno desaparece")], answer: 0, hook: L("Cold slows enzyme action.", "El frío frena la acción de las enzimas.") },
    { type: "order", topic: L("The indicator tube method", "El método del tubo con indicador"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Pour 2 cm³ of indicator into the tube", "Verter 2 cm³ de indicador en el tubo"), L("Rest the seeds on gauze above it", "Apoyar las semillas sobre gasa encima"), L("Push the bung in tightly", "Meter el tapón bien apretado"), L("Wait 30 minutes and read the colour", "Esperar 30 minutos y leer el color")], hook: L("Indicator, seeds on gauze, seal, then wait.", "Indicador, semillas sobre gasa, cerrar y esperar.") },
    { type: "match", topic: L("Match the idea", "Relaciona la idea"), q: L("What goes with {a}?", "¿Qué va con {a}?"), pairs: [[L("glass beads", "bolitas de vidrio"), L("not alive: a control", "no están vivas: un control")], [L("yellow indicator", "indicador amarillo"), L("more carbon dioxide", "más dióxido de carbono")], [L("vacuum flask", "frasco de vacío"), L("keeps heat in", "retiene el calor")], [L("disinfectant", "desinfectante"), L("kills microbes", "mata microbios")]], hook: L("Living cells respire; the controls do not.", "Las células vivas respiran; los controles no.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
