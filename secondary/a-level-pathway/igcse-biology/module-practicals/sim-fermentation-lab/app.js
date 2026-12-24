/* Core Practical 14: Fermentation Lab (Pearson Edexcel IGCSE Biology, Paper 2: food production, investigating anaerobic respiration in yeast).
   A 3D bakery. Yeast and glucose sit under paraffin oil; carbon dioxide bubbles into hydrogencarbonate indicator. The student changes one variable,
   counts bubbles per minute, graphs the rate and evaluates the method. Timers use setInterval, never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench, VARIABLES, bubbleRate } from "./bench.js?v=3";

const RANKS = [[0, () => L("Bakery Helper", "Ayudante de panadería")], [120, () => L("Junior Baker", "Panadero junior")], [300, () => L("Yeast Expert", "Experto en levadura")], [520, () => L("Head of Fermentation", "Jefe de fermentación")]];
const MAXXP = 900, NEED = 4, RUN_MS = 9000;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const r1 = v => Math.round(v * 10) / 10;
const VN = () => ({ temp: L("Temperature", "Temperatura"), glucose: L("Glucose concentration", "Concentración de glucosa"), ph: "pH", yeast: L("Mass of yeast", "Masa de levadura") });
const AXIS = () => ({ temp: L("temperature (°C)", "temperatura (°C)"), glucose: L("glucose concentration (%)", "concentración de glucosa (%)"), ph: "pH", yeast: L("mass of yeast (g)", "masa de levadura (g)") });
const unitOf = v => (v === "ph" ? "" : VARIABLES[v].unit);
const tagOf = (v, val) => (v === "ph" ? `pH ${val}` : `${val} ${VARIABLES[v].unit}`);

const TERMS = [
  ["yeast", L("Yeast is alive", "La levadura está viva"), L("Yeast is a single-celled fungus. Without oxygen it respires anaerobically: glucose → ethanol + carbon dioxide, releasing a little energy.", "La levadura es un hongo unicelular. Sin oxígeno respira de forma anaeróbica: glucosa → etanol + dióxido de carbono, liberando un poco de energía.")],
  ["dough", L("Fermentation at work", "La fermentación en acción"), L("This is why bread rises: carbon dioxide made by yeast is trapped in the dough. Brewers use the same reaction to make alcohol.", "Por eso sube el pan: el dióxido de carbono que hace la levadura queda atrapado en la masa. Los cerveceros usan la misma reacción para hacer alcohol.")],
  ["yeast", L("Measuring the rate", "Medir la velocidad"), L("Count the bubbles of carbon dioxide per minute, or time how long an indicator takes to change colour. Faster respiration gives more bubbles.", "Cuenta las burbujas de dióxido de carbono por minuto, o mide cuánto tarda un indicador en cambiar de color. Más respiración, más burbujas.")],
];
const NOTICE = [
  { p: "dough", x: .45, y: .22, t: () => L("The dough has risen above the rim. Something inside has been making a gas.", "La masa ha subido por encima del borde. Algo dentro ha estado produciendo un gas.") },
  { p: "dough", x: .38, y: .73, t: () => L("Through the glass you can see small pockets of gas trapped in the dough.", "A través del cristal se ven pequeñas bolsas de gas atrapadas en la masa.") },
  { p: "dough", x: .86, y: .48, t: () => L("A warm spot in a kitchen. Bakers leave dough somewhere warm because it rises faster there.", "Un rincón cálido de la cocina. Los panaderos dejan la masa en un sitio cálido porque sube más rápido.") },
  { p: "yeast", x: .3, y: .18, t: () => L("Each oval is one yeast cell: a whole living organism, only a few thousandths of a millimetre across.", "Cada óvalo es una célula de levadura: un organismo vivo entero, de solo unas milésimas de milímetro.") },
  { p: "yeast", x: .62, y: .4, t: () => L("A small bud is growing from a larger cell. This is budding, how yeast reproduces.", "Una pequeña yema crece de una célula mayor. Es la gemación, así se reproduce la levadura.") },
  { p: "yeast", x: .52, y: .9, t: () => L("Inside each cell are enzymes. They catalyse respiration, so temperature and pH should matter.", "Dentro de cada célula hay enzimas. Catalizan la respiración, así que la temperatura y el pH deberían importar.") },
];

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: a REAL bowl of bread dough. Tap the evidence that yeast has been respiring.", "Comprueba en la foto: un cuenco REAL de masa de pan. Toca la prueba de que la levadura ha estado respirando.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:480px"><img src="${img("dough")}" alt="${L("A glass bowl with bread dough risen into a dome above the rim", "Un cuenco de cristal con masa de pan subida en forma de cúpula por encima del borde")}">
          ${[[.45, .2, "1"], [.12, .1, "2"], [.6, .93, "3"]].map(p => `<button type="button" class="cc-pin" data-s="${p[2]}" style="left:${p[0] * 100}%;top:${p[1] * 100}%" aria-label="${p[2]}">${p[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["dough", "yeast"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#f4d23a", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "1") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! The dough has swelled into a dome because carbon dioxide from the yeast is trapped inside it.", "¡Sí! La masa se ha hinchado en cúpula porque el dióxido de carbono de la levadura queda atrapado dentro."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "2" ? L("That is the wall behind the bowl.", "Eso es la pared detrás del cuenco.") : L("That is the wooden table. Look at the shape of the dough itself.", "Eso es la mesa de madera. Fíjate en la forma de la masa."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt, w) => `<div><div class="cc-photo" style="max-width:${w}px"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Two REAL photos: risen dough and yeast under a microscope. Tap every pin. Nothing here is marked.", "Dos fotos REALES: masa que ha subido y levadura al microscopio. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("dough", L("Risen bread dough in a glass bowl", "Masa de pan subida en un cuenco de cristal"), 460)}${fig("yeast", L("Yeast cells, some budding", "Células de levadura, algunas en gemación"), 340)}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["dough", "yeast"])}</p>`;
    const note = host.querySelector(".cc-note");
    host.querySelectorAll(".cc-pin").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i; note.textContent = NOTICE[i].t(); b.classList.add("seen"); burstAt(b, "#f4d23a", 10); sfx("tick");
      if (!seen[i]) { seen[i] = 1; sim.saveState(); }
      if (Object.keys(seen).length === NOTICE.length) note.textContent += " ✔ " + L("All six noticed. Next, choose the scientific question.", "Las seis observadas. Ahora elige la pregunta científica.");
    }));
  },

  investigate(host, sim) {
    if (simulation._bench) { simulation._bench.dispose(); simulation._bench = null; }
    const st = sim.state;
    st.xp = st.xp || 0; st.tab = st.tab || "plan"; st.surveys = st.surveys || []; st.safe = !!st.safe; st.lapses = st.lapses || 0;
    st.plan = st.plan || {}; st.plot = st.plot || {}; st.exam = st.exam || {}; st.cur = st.cur || null;
    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles et-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs et-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="whole">${L("The bench", "El banco")}</button><button type="button" data-cam="tube">${L("Yeast tube", "Tubo de levadura")}</button><button type="button" data-cam="ind">${L("Indicator", "Indicador")}</button><button type="button" data-cam="wide">${L("The bakery", "La panadería")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
        <div class="cc-panel" aria-live="polite"></div></div>
      <div class="ft-gridwrap"></div><div class="cc-fin"></div><div class="cc-bonus"></div>`;
    host.append(game);
    game.querySelector(".cc-hud").append(muteButton());
    const stage = game.querySelector(".cc-stage3d"), panel = game.querySelector(".cc-panel"), tabs = game.querySelector(".et-tabs"), gridwrap = game.querySelector(".ft-gridwrap"), fin = game.querySelector(".cc-fin"), bonus = game.querySelector(".cc-bonus");
    simulation._bench = mountBench(stage);
    const B = simulation._bench || new Proxy({}, { get: () => () => {} });
    game.querySelectorAll("[data-cam]").forEach(b => b.addEventListener("click", () => B.zone(b.dataset.cam)));
    const gog = game.querySelector(".et-goggles");
    const paintGog = () => { gog.textContent = st.safe ? L("🥽 Goggles on", "🥽 Gafas puestas") : L("🥽 Put your goggles on", "🥽 Ponte las gafas"); gog.setAttribute("aria-pressed", String(st.safe)); gog.classList.toggle("is-on", st.safe); };
    gog.addEventListener("click", () => { st.safe = !st.safe; sim.saveState(); paintGog(); sfx(st.safe ? "ok" : "tick"); if (st.safe) burstAt(gog, "#6fd6ff", 10); });
    paintGog();
    function safety(el, msg) { if (st.safe) return true; st.lapses++; sim.saveState(); shake(gog); shake(el); sfx("bad"); sim.toast(msg, "info"); return false; }

    const fairRuns = () => st.surveys.filter(s => s.fair);
    const series = v => { const m = {}; fairRuns().filter(s => s.v === v).forEach(s => (m[s.value] = m[s.value] || []).push(s.rate)); return Object.keys(m).map(Number).sort((a, b) => a - b).map(x => [x, m[x].reduce((a, b) => a + b, 0) / m[x].length]); };
    const bestVar = () => Object.keys(VARIABLES).sort((a, b) => series(b).length - series(a).length)[0];
    const bothDone = () => series(bestVar()).length >= NEED;
    const ALLTABS = ["plan", "survey", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivs", L("The variable you choose to change, for example temperature", "La variable que eliges cambiar, por ejemplo la temperatura"), "iv"], ["dvc", L("The number of carbon dioxide bubbles per minute", "El número de burbujas de dióxido de carbono por minuto"), "dv"],
      ["cvg", L("The volume of glucose and yeast solution in the tube", "El volumen de disolución de glucosa y levadura en el tubo"), "cv"], ["cvo", L("The layer of paraffin oil on top of the mixture", "La capa de aceite de parafina sobre la mezcla"), "cv"],
      ["cvw", L("The time the tube is left to settle before counting", "El tiempo que se deja reposar el tubo antes de contar"), "cv"], ["dvi", L("The time the indicator takes to turn yellow", "El tiempo que tarda el indicador en volverse amarillo"), "dv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "survey") return (st.surveys.length >= 1 ? 1 : 0) + (bothDone() ? 1 : 0) + (Object.keys(VARIABLES).filter(v => series(v).length >= NEED).length >= 2 || st.surveys.length >= 8 ? 1 : 0);
      if (t === "graph") return (st.plot.line ? 1 : 0) + (st.rank ? 1 : 0) + (st.ev1 && st.ev2 && st.ev3 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and method", "Variables y método")], survey: [L("Run the fermentation", "Haz la fermentación"), L("Count the bubbles", "Cuenta las burbujas")], graph: [L("Graphs", "Gráficas"), L("Rate and evaluate", "Velocidad y evaluación")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
    function hud() {
      game.querySelector(".cc-hud__rank b").textContent = rankOf(st.xp);
      game.querySelector(".cc-hud__xp span").textContent = `${st.xp} XP`;
      game.querySelector(".cc-hud__bar i").style.width = Math.min(100, st.xp / MAXXP * 100) + "%";
      game.querySelector(".cc-hud__stars").textContent = `★ ${ALLTABS.reduce((a, t) => a + starsFor(t), 0)}/12`;
      tabs.innerHTML = ALLTABS.map((t, i) => `<button type="button" role="tab" class="cc-tab${st.tab === t ? " is-on" : ""}" aria-selected="${st.tab === t}" data-tab="${t}"><small>${L("Station", "Estación")} ${i + 1} · ${TABNAME[t][1]}</small><b>${TABNAME[t][0]}</b><i>${starStr(starsFor(t))}</i></button>`).join("");
      tabs.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { if (st.tab === b.dataset.tab) return; st.tab = b.dataset.tab; sim.saveState(); sfx("tick"); render(); hud(); }));
    }
    function gain(n, el) { const before = rankOf(st.xp); st.xp += n; sim.saveState(); floatText(el, `+${n} XP`); hud(); const after = rankOf(st.xp); if (after !== before) { sfx("win"); const d = document.createElement("div"); d.className = "cc-rankup"; d.innerHTML = `<small>${L("Promoted", "Ascenso")}</small>${after}`; document.body.append(d); setTimeout(() => d.remove(), 2700); } }
    function grid() {
      const rows = st.surveys, V = VN();
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Variable", "Variable")}</th><th>${L("Value", "Valor")}</th><th>${L("Repeat", "Repetición")}</th><th>${L("Bubbles per minute", "Burbujas por minuto")}</th><th>${L("Indicator yellow (s)", "Indicador amarillo (s)")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${V[r.v]}</td><td>${tagOf(r.v, r.value)}</td><td>${r.rep}</td><td>${r.rate}</td><td>${r.secs || "-"}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}</tbody></table></div><p class="cc-hint">${L("Every run is also logged in your Investigation Record. Only fair runs count towards the graph.", "Cada prueba también queda en tu Registro. Solo las justas cuentan para la gráfica.")}</p>` : `<p class="cc-hint">${L("No runs yet. Go to the Run the fermentation station.", "Aún no hay pruebas. Ve a la estación Haz la fermentación.")}</p>`}`;
    }
    function render() { ({ plan: renderPlan, survey: renderSurvey, graph: renderGraph, exam: renderExam })[st.tab](); }

    /* ---- Plan ---- */
    function quick(key, opts, ans, why) {
      if (st.plan[key]) return `<div class="cc-fb good">${why}</div>`;
      const idx = opts.map((o, i) => i); const r = rng(key.length * 77 + 9); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      return `<div class="cc-steps et-qk" data-key="${key}" data-ans="${ans}">${idx.map(i => `<button type="button" class="cc-chip" data-i="${i}">${opts[i]}</button>`).join("")}</div><div class="cc-fb" role="status"></div>`;
    }
    function renderPlan() {
      B.zone("whole");
      const lab = { iv: L("Independent", "Independiente"), dv: L("Dependent", "Dependiente"), cv: L("Control", "De control") };
      panel.innerHTML = `<h3 class="cc-h">${L("Plan a fair test", "Planifica una prueba justa")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Method: how will you measure the rate of respiration?", "Método: ¿cómo medirás la velocidad de la respiración?")}</p>${quick("meth", [L("Count the carbon dioxide bubbles that come out of the delivery tube in one minute", "Contar las burbujas de dióxido de carbono que salen del tubo en un minuto"), L("Weigh the yeast after each minute to find how much heavier the cells have become", "Pesar la levadura tras cada minuto para ver cuánto más pesan ahora las células"), L("Measure how far the layer of paraffin oil has moved down towards the yeast", "Medir cuánto ha bajado la capa de aceite de parafina hacia la levadura"), L("Count the number of yeast cells that can be seen floating inside the tube", "Contar cuántas células de levadura se ven flotando dentro del tubo de ensayo")], 0, L("Carbon dioxide is a product of respiration, so more bubbles per minute means a faster rate.", "El dióxido de carbono es un producto de la respiración: más burbujas por minuto es más velocidad."))}
        <p class="cc-q">${L("Safety: which is the sensible precaution?", "Seguridad: ¿cuál es la precaución sensata?")}</p>${quick("safe", [L("Wear goggles, handle hot water baths with care and wipe up spills straight away", "Usar gafas, tener cuidado con los baños de agua caliente y limpiar enseguida los derrames"), L("Seal both tubes completely so that no gas at all can escape from the apparatus", "Sellar por completo los dos tubos para que no pueda escapar nada de gas del montaje"), L("Taste the mixture at the end to check that the yeast has made some ethanol", "Probar la mezcla al final para comprobar que la levadura ha fabricado etanol"), L("Heat the yeast tube directly over a flame until the mixture starts to boil", "Calentar el tubo de levadura directamente sobre una llama hasta que hierva")], 0, L("Goggles, care with hot water and clearing spills. A sealed system could burst, and nothing is tasted in a lab.", "Gafas, cuidado con el agua caliente y limpiar derrames. Un sistema sellado podría reventar y en el laboratorio no se prueba nada."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(6, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME so only the location can explain a difference.", "Todavía no: debe ser IGUAL para que solo la zona explique las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE or work out from it.", "Todavía no: la variable dependiente es la que MIDES o calculas a partir de ella."); }
      })));
      panel.querySelectorAll(".et-qk").forEach(q => q.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const fb = q.nextElementSibling;
        if (+b.dataset.i === +q.dataset.ans) { st.plan[q.dataset.key] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Not quite. Think again.", "Todavía no. Piénsalo otra vez."); }
      })));
    }

    /* ---- Run the fermentation ---- */
    const SETUP = () => [
      [["oilok", L("Boil and cool the water, mix in glucose and yeast, then add a layer of paraffin oil", "Hervir y enfriar el agua, mezclar glucosa y levadura y añadir una capa de aceite de parafina"), 1], ["oilbad", L("Stir the mixture hard in air and leave the top open so the yeast can breathe", "Agitar la mezcla con fuerza al aire y dejarla abierta para que la levadura respire"), 0]],
      [["waitok", L("Stand the tube in a water bath and wait a few minutes before counting", "Poner el tubo en un baño de agua y esperar unos minutos antes de contar"), 1], ["waitbad", L("Start counting the moment the yeast is added, to save time", "Empezar a contar en cuanto se añade la levadura para ahorrar tiempo"), 0]],
      [["ctrlok", L("Change one variable only and keep everything else the same", "Cambiar solo una variable y mantener todo lo demás igual"), 1], ["ctrlbad", L("Change the temperature and the glucose together to get results faster", "Cambiar a la vez la temperatura y la glucosa para obtener resultados antes"), 0]],
    ];
    const SETUPMSG = () => ({ oilbad: L("oxygen could reach the yeast, so this was not purely anaerobic", "el oxígeno llegaba a la levadura, así que no era solo anaeróbico"), waitbad: L("the tube had not reached its temperature or a steady rate", "el tubo no había alcanzado su temperatura ni un ritmo estable"), ctrlbad: L("two variables changed together, so the cause cannot be known", "cambiaron dos variables a la vez, así que no se sabe la causa") });
    let timer = null;
    function renderSurvey() {
      if (timer) { clearInterval(timer); timer = null; }
      if (!st.cur) st.cur = { step: 0, flags: [], v: "temp", value: null, stage: "setup" };
      const c = st.cur, V = VN();
      B.setup(c.flags); B.set(c.stage === "setup" ? null : c.v, c.value, c.value == null ? "" : unitOf(c.v)); B.zone("whole");
      if (c.stage !== "setup" && c.value != null) B.set(c.v, c.value, unitOf(c.v));
      let html = `<h3 class="cc-h">${L("Run the fermentation", "Haz la fermentación")}</h3>`;
      if (c.stage === "setup") {
        html += `<p class="cc-sub">${L("Set up the apparatus. Choose the correct way for each step.", "Prepara el montaje. Elige la forma correcta en cada paso.")}</p>
          <div class="cc-steps et-steps">${SETUP().map((grp, n) => grp.map((s, j) => `<button type="button" class="cc-btn${c.step > n ? " is-done" : ""}" data-setup="${s[0]}" ${c.step === n ? "" : "disabled"}>${n + 1}${String.fromCharCode(97 + j)}. ${s[1]}</button>`).join("")).join("")}</div>`;
      } else {
        const got = series(c.v).length;
        html += `<p class="cc-sub">${c.flags.length ? L("Method warning: this set-up is not a fair test.", "Aviso: este montaje no es una prueba justa.") : L("Fair set-up.", "Montaje justo.")} <button type="button" class="cc-chip et-redo">${L("Set up again", "Montar otra vez")}</button></p>
          <p class="cc-q">${L("1. Which variable will you change?", "1. ¿Qué variable vas a cambiar?")}</p><div class="cc-steps">${Object.keys(VARIABLES).map(k => `<button type="button" class="cc-chip${c.v === k ? " is-on" : ""}" data-v="${k}">${V[k]}</button>`).join("")}</div>
          <p class="cc-q">${L("2. Choose a value", "2. Elige un valor")} <small>(${Math.min(got, NEED)}/${NEED} ${L("fair values so far", "valores justos")})</small></p><div class="cc-steps">${VARIABLES[c.v].values.map(x => `<button type="button" class="cc-chip${c.value === x ? " is-on" : ""}" data-val="${x}">${tagOf(c.v, x)}${series(c.v).some(p => p[0] === x) ? " ✓" : ""}</button>`).join("")}</div>
          <div class="cc-row" style="margin-top:10px"><button type="button" class="cc-btn et-go" ${c.value == null ? "disabled" : ""}>${L("▶ Count bubbles for 1 minute", "▶ Contar burbujas 1 minuto")}</button></div>
          <div class="et-run"></div><div class="cc-fb" role="status"></div>`;
      }
      panel.innerHTML = html;
      const say = (m, good) => { const f = panel.querySelector(".cc-fb"); if (f) { f.className = "cc-fb " + (good ? "good" : "bad"); f.textContent = m; } };
      panel.querySelectorAll("[data-setup]").forEach(b => b.addEventListener("click", () => {
        if (!safety(b, L("Lab safety first: wear goggles, take care with hot water and wipe up spills.", "Primero la seguridad: gafas, cuidado con el agua caliente y limpiar los derrames."))) return;
        const k = b.dataset.setup; if (SETUPMSG()[k]) c.flags.push(k);
        c.step++; sfx(SETUPMSG()[k] ? "bad" : "ok");
        if (c.step >= 3) { c.stage = "run"; if (!c.flags.length) { gain(15, b); sim.award("do-setup", L("Airtight Set-up", "Montaje hermético")); } }
        sim.saveState(); renderSurvey();
      }));
      const redo = panel.querySelector(".et-redo"); if (redo) redo.addEventListener("click", () => { st.cur = { step: 0, flags: [], v: c.v, value: null, stage: "setup" }; sim.saveState(); renderSurvey(); });
      panel.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => { c.v = b.dataset.v; c.value = null; sim.saveState(); sfx("tick"); renderSurvey(); }));
      panel.querySelectorAll("[data-val]").forEach(b => b.addEventListener("click", () => { c.value = +b.dataset.val; sim.saveState(); sfx("tick"); renderSurvey(); }));
      const go = panel.querySelector(".et-go"); if (go) go.addEventListener("click", () => {
        const i = VARIABLES[c.v].values.indexOf(c.value), rep = st.surveys.filter(s => s.v === c.v && s.value === c.value).length + 1;
        const n = bubbleRate(c.v, i, rep, c.flags), box = panel.querySelector(".et-run");
        go.disabled = true; panel.querySelectorAll("[data-v],[data-val],.et-redo").forEach(x => x.disabled = true);
        B.run(n); B.zone("ind");
        box.innerHTML = `<p class="cc-q" style="font-size:1.6rem"><span aria-hidden="true" style="display:inline-block;width:.8em;height:.8em;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#7fd0ff 70%,#3a8fd0)"></span> <b class="et-n">0</b> ${L("bubbles", "burbujas")} · <b class="et-t">0</b> s / 60 s</p><button type="button" class="cc-chip et-skip">${L("Skip to 60 s", "Saltar a 60 s")}</button>`;
        let t0 = Date.now(), last = 0;
        const end = () => {
          clearInterval(timer); timer = null; B.stop();
          box.innerHTML = `<p class="cc-q" style="font-size:1.4rem"><span aria-hidden="true" style="display:inline-block;width:.8em;height:.8em;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#7fd0ff 70%,#3a8fd0)"></span> <b>${n}</b> ${L("bubbles in 60 seconds", "burbujas en 60 segundos")}</p>
            <p class="cc-q">${L("Record it: what is the rate, in bubbles per minute?", "Anótalo: ¿cuál es la velocidad, en burbujas por minuto?")}</p><div class="cc-row"><input class="et-rate et-num" type="number" min="0" inputmode="numeric" aria-label="${L("Bubbles per minute", "Burbujas por minuto")}" style="width:100px;font-size:1.2rem;padding:6px"> <button type="button" class="cc-btn et-save">${L("Record", "Anotar")}</button></div>`;
          const inp = box.querySelector(".et-rate"), save = box.querySelector(".et-save");
          const doSave = () => {
            if (inp.value === "" || +inp.value !== n) { shake(save); sfx("bad"); say(L("Check the count above: the minute gave that many bubbles, so that is the rate per minute.", "Revisa el recuento de arriba: el minuto dio esas burbujas, así que esa es la velocidad por minuto."), false); return; }
            finishRun(n, rep, save);
          };
          save.addEventListener("click", doSave); inp.addEventListener("keydown", e => { if (e.key === "Enter") doSave(); });
        };
        timer = setInterval(() => {
          if (!box.isConnected) { clearInterval(timer); timer = null; B.stop(); return; }
          const f = Math.min(1, (Date.now() - t0) / RUN_MS), k = Math.floor(n * f);
          if (k !== last) { last = k; sfx("tick"); }
          box.querySelector(".et-n").textContent = k; box.querySelector(".et-t").textContent = Math.round(f * 60);
          if (f >= 1) end();
        }, 200);
        box.querySelector(".et-skip").addEventListener("click", end);
      });
    }
    function finishRun(n, rep, el) {
      const c = st.cur, fair = !c.flags.length, secs = n ? Math.round(600 / n) : null;
      st.surveys.push({ v: c.v, value: c.value, rate: n, rep, secs, fair });
      sim.recordTrial({ exp: VN()[c.v], cond: tagOf(c.v, c.value), rep, res: `${n} ${L("bubbles per minute", "burbujas por minuto")}; ${secs ? `${L("indicator yellow after", "indicador amarillo tras")} ${secs} s` : L("indicator stays red", "el indicador sigue rojo")}`, notes: fair ? L("fair test", "prueba justa") : c.flags.map(k => SETUPMSG()[k]).join("; ") });
      sim.setResult("runs_completed", st.surveys.length); sim.setResult("safety_lapses", st.lapses);
      sfx(fair ? "ok" : "bad"); B.burst(fair ? 0xf2d024 : 0xff8a3d); if (fair) gain(12, el);
      sim.award("do-first", L("First Bubbles", "Primeras burbujas"));
      if (bothDone()) sim.award("do-series", L("Full Series", "Serie completa"));
      c.value = null; sim.saveState(); grid(); hud(); check(); renderSurvey();
    }

    /* ---- Graphs ---- */
    function barChart(cv, cats, ymax, ylab, show) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 64, mb = 56, mt = 18, mr = 16, Y = v => H - mb - v / ymax * (H - mb - mt);
      g.fillStyle = "#10230f"; g.fillRect(0, 0, W, H); g.font = "12px sans-serif"; g.textAlign = "right"; g.lineWidth = 1;
      for (let k = 0; k <= 4; k++) { const v = ymax / 4 * k; g.strokeStyle = "rgba(255,255,255,.12)"; g.beginPath(); g.moveTo(ml, Y(v)); g.lineTo(W - mr, Y(v)); g.stroke(); g.fillStyle = "#d9f0c8"; g.fillText(String(Math.round(v * 10) / 10), ml - 6, Y(v) + 4); }
      g.strokeStyle = "#f2ffe8"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      const bw = (W - ml - mr) / Math.max(1, cats.length);
      cats.forEach((c, i) => { const x = ml + i * bw + bw * .2; g.fillStyle = "#e7f6d9"; g.font = "13px sans-serif"; g.textAlign = "center"; c.label.split("|").forEach((ln, k) => g.fillText(ln, x + bw * .3, H - mb + 18 + k * 15)); if (!show || c.val == null) return; g.fillStyle = c.color; g.fillRect(x, Y(c.val), bw * .6, Math.max(1, H - mb - Y(c.val))); g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(x, Y(c.val), bw * .6, Math.max(1, H - mb - Y(c.val))); g.fillStyle = "#fff"; g.font = "bold 13px sans-serif"; g.fillText(String(c.fmt(c.val)), x + bw * .3, Y(c.val) - 6); });
      g.save(); g.fillStyle = "#f2ffe8"; g.font = "bold 12px sans-serif"; g.translate(14, (H - mb) / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText(ylab, 0, 0); g.restore();
    }
    function lineChart(cv, pts, xlab, show) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 60, mb = 52, mt = 18, mr = 20;
      const xs = pts.map(p => p[0]), x0 = Math.min(0, ...xs), x1 = Math.max(1, ...xs), X = v => ml + (v - x0) / (x1 - x0) * (W - ml - mr), Y = v => H - mb - v / 45 * (H - mb - mt);
      g.fillStyle = "#2a160c"; g.fillRect(0, 0, W, H); g.font = "12px sans-serif";
      for (let k = 0; k <= 45; k += 15) { g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.beginPath(); g.moveTo(ml, Y(k)); g.lineTo(W - mr, Y(k)); g.stroke(); g.fillStyle = "#ffe9c4"; g.textAlign = "right"; g.fillText(k, ml - 6, Y(k) + 4); }
      g.strokeStyle = "#fff3dd"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      if (show) { g.strokeStyle = "#f2b134"; g.lineWidth = 3; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke();
        pts.forEach(p => { g.fillStyle = "#fff"; g.beginPath(); g.arc(X(p[0]), Y(p[1]), 5, 0, 7); g.fill(); g.textAlign = "center"; g.fillText(r1(p[1]), X(p[0]), Y(p[1]) - 10); g.fillStyle = "#ffe9c4"; g.fillText(p[0], X(p[0]), H - mb + 18); }); }
      g.fillStyle = "#fff3dd"; g.font = "bold 12px sans-serif"; g.textAlign = "center"; g.fillText(xlab, (ml + W - mr) / 2, H - 10);
      g.save(); g.translate(14, (H - mb) / 2); g.rotate(-Math.PI / 2); g.fillText(L("bubbles per minute", "burbujas por minuto"), 0, 0); g.restore();
    }
    function renderGraph(keepMsg) {
      B.zone("wide");
      const have = bothDone(), v = bestVar(), pts = series(v);
      const ev = (key, qq, opts) => `<p class="cc-q">${qq}</p><div class="cc-steps">${opts.map(o => `<button type="button" class="cc-chip${st[key] && o[1] === "a" ? " is-on" : ""}" data-${key}="${o[1]}" ${st[key] ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>`;
      const FA = [["den", L("The enzymes in the yeast are denatured, so respiration stops", "Las enzimas de la levadura se desnaturalizan y la respiración se detiene")], ["fast", L("The yeast has used up all its glucose in under a minute", "La levadura ha gastado toda la glucosa en menos de un minuto")], ["oil", L("The paraffin oil has stopped the bubbles getting out", "El aceite de parafina ha impedido que salgan las burbujas")], ["cold", L("The yeast is too cold for its molecules to move", "La levadura está demasiado fría para que sus moléculas se muevan")]];
      panel.innerHTML = `<h3 class="cc-h">${L("Graph the rate", "Dibuja la velocidad")}</h3>
        <p class="cc-sub">${have ? L(`Plot your fair results for: ${VN()[v]}.`, `Dibuja tus resultados justos de: ${VN()[v]}.`) : L(`Record fair results at ${NEED} different values of one variable first.`, `Anota antes resultados justos con ${NEED} valores distintos de una variable.`)}</p>
        <div class="cc-steps"><button type="button" class="cc-chip${st.plot.line ? " is-on" : ""}" data-pd="line" ${have && !st.plot.line ? "" : "disabled"}>${L("Plot my graph", "Dibujar mi gráfica")}</button></div>
        <canvas class="et-graph" data-g="l" width="640" height="320" aria-label="${L("Line graph of bubbles per minute against the variable you changed", "Gráfica de burbujas por minuto frente a la variable cambiada")}"></canvas>
        <p class="cc-q">${L("In the temperature series, no bubbles appear at 60 °C. Why?", "En la serie de temperatura, a 60 °C no salen burbujas. ¿Por qué?")}</p>
        <div class="cc-steps">${FA.map(k => `<button type="button" class="cc-chip${st.rank === k[0] ? " is-on" : ""}" data-rk="${k[0]}" ${st.rank ? "disabled" : ""}>${k[1]}</button>`).join("")}</div>
        ${ev("ev1", L("Why is a layer of paraffin oil put on top of the mixture?", "¿Por qué se pone una capa de aceite de parafina sobre la mezcla?"), [[L("To stop oxygen getting to the yeast, so that it has to respire anaerobically", "Para que no llegue oxígeno a la levadura y tenga que respirar de forma anaeróbica"), "a"], [L("To give the yeast an extra supply of food for when the glucose has run out", "Para dar a la levadura más alimento cuando se acabe la glucosa de la mezcla"), "b"], [L("To keep the mixture hot for the whole minute while the bubbles are counted", "Para mantener caliente la mezcla durante el minuto en que se cuentan las burbujas"), "c"], [L("To absorb the carbon dioxide so that it cannot reach the indicator tube", "Para absorber el dióxido de carbono y que no llegue al tubo del indicador"), "d"]])}
        ${ev("ev2", L("The hydrogencarbonate indicator turns from red to yellow. What does this show?", "El indicador de hidrogenocarbonato pasa de rojo a amarillo. ¿Qué indica?"), [[L("Carbon dioxide has dissolved in it and made it more acidic", "Que se ha disuelto dióxido de carbono en él y lo ha hecho más ácido"), "a"], [L("Ethanol has boiled off the yeast and dissolved in the indicator tube", "Que el etanol se ha evaporado de la levadura y se ha disuelto en el tubo"), "b"], [L("Oxygen has been released by the yeast and has made it more alkaline", "Que la levadura ha liberado oxígeno y ha hecho el indicador más alcalino"), "c"], [L("The indicator has warmed up to the temperature of the water bath", "Que el indicador se ha calentado hasta la temperatura del baño de agua"), "d"]])}
        ${ev("ev3", L("How could the rate be measured more accurately?", "¿Cómo se podría medir la velocidad con más precisión?"), [[L("Collect the gas in a gas syringe and measure its volume, and repeat each value", "Recoger el gas en una jeringa de gases, medir su volumen y repetir cada valor"), "a"], [L("Count the bubbles for a shorter time so that fewer of them are missed", "Contar las burbujas durante menos tiempo para que se escapen menos"), "b"], [L("Use a bigger tube of indicator so that the colour change takes much longer", "Usar un tubo de indicador mayor para que el cambio de color tarde mucho más"), "c"], [L("Shake the tube throughout so that the bubbles come out all at the same time", "Agitar el tubo todo el tiempo para que las burbujas salgan a la vez"), "d"]])}
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb:last-of-type");
      lineChart(panel.querySelector("[data-g=l]"), pts.length ? pts : [[0, 0]], AXIS()[v], st.plot.line && have);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plot.line = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(10, b); renderGraph(); hud(); check(); }));
      panel.querySelectorAll("[data-rk]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.rk === "den") { st.rank = "den"; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes. At high temperatures the enzymes change shape, so the substrate no longer fits the active site.", "Sí. A temperaturas altas las enzimas cambian de forma y el sustrato ya no encaja en el centro activo.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Think about what controls respiration inside the yeast cell, and what heat does to it.", "Piensa qué controla la respiración dentro de la célula y qué le hace el calor."); }
      }));
      const wireEv = (key, msg, hint) => panel.querySelectorAll(`[data-${key}]`).forEach(b => b.addEventListener("click", () => {
        if (b.dataset[key] === "a") { st[key] = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(msg); hud(); check(); } else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = hint; }
      }));
      wireEv("ev1", L("Yes: the oil keeps oxygen out, so the respiration measured is anaerobic.", "Sí: el aceite impide que entre oxígeno, así que se mide respiración anaeróbica."), L("Think about which gas must be kept away from the yeast.", "Piensa qué gas hay que mantener lejos de la levadura."));
      wireEv("ev2", L("Yes: carbon dioxide forms a weak acid, which changes the indicator colour.", "Sí: el dióxido de carbono forma un ácido débil que cambia el color del indicador."), L("Which gas does anaerobic respiration in yeast release?", "¿Qué gas libera la respiración anaeróbica de la levadura?"));
      wireEv("ev3", L("Yes: a gas syringe measures volume, which is better than counting bubbles of different sizes, and repeats give a mean.", "Sí: una jeringa de gases mide volumen, mejor que contar burbujas de distinto tamaño, y las repeticiones dan una media."), L("Are all bubbles the same size?", "¿Son todas las burbujas del mismo tamaño?"));
    }

    /* ---- Exam room ---- */
    const EXAM = () => {
      const q = (qq, o, e) => ({ q: qq, o, a: 0, e });
      return [
        q(L("What are the products of anaerobic respiration in yeast?", "¿Cuáles son los productos de la respiración anaeróbica en la levadura?"), [L("Ethanol and carbon dioxide", "Etanol y dióxido de carbono"), L("Lactic acid and oxygen", "Ácido láctico y oxígeno"), L("Carbon dioxide and water", "Dióxido de carbono y agua"), L("Glucose and ethanol", "Glucosa y etanol")], L("Glucose → ethanol + carbon dioxide.", "Glucosa → etanol + dióxido de carbono.")),
        q(L("Why is the water boiled and then cooled before the yeast is added?", "¿Por qué se hierve y se enfría el agua antes de añadir la levadura?"), [L("To remove dissolved oxygen without harming the yeast", "Para eliminar el oxígeno disuelto sin dañar la levadura"), L("To add more dissolved oxygen for the yeast to use", "Para añadir más oxígeno disuelto para la levadura"), L("To make the glucose react with the water faster", "Para que la glucosa reaccione antes con el agua"), L("To denature the yeast enzymes before the start", "Para desnaturalizar las enzimas antes de empezar")], L("Boiling drives off oxygen; cooling protects the yeast.", "Hervir expulsa el oxígeno; enfriar protege la levadura.")),
        q(L("Which gas turns limewater cloudy?", "¿Qué gas enturbia el agua de cal?"), [L("Carbon dioxide", "Dióxido de carbono"), L("Oxygen", "Oxígeno"), L("Nitrogen", "Nitrógeno"), L("Hydrogen", "Hidrógeno")], L("Limewater is the test for carbon dioxide.", "El agua de cal es la prueba del dióxido de carbono.")),
        q(L("The rate rises from 10 °C to 40 °C. Why?", "La velocidad sube de 10 °C a 40 °C. ¿Por qué?"), [L("Molecules have more kinetic energy and collide with enzymes more often", "Las moléculas tienen más energía cinética y chocan más con las enzimas"), L("The yeast enzymes are being denatured more and more quickly", "Las enzimas de la levadura se desnaturalizan cada vez más rápido"), L("More oxygen is able to get through the layer of oil", "Entra más oxígeno a través de la capa de aceite"), L("The glucose turns into ethanol without any enzymes", "La glucosa pasa a etanol sin necesidad de enzimas")], L("More kinetic energy means more successful collisions.", "Más energía cinética significa más choques eficaces.")),
        q(L("24 bubbles were counted in 3 minutes. What is the rate?", "Se contaron 24 burbujas en 3 minutos. ¿Cuál es la velocidad?"), [L("8 bubbles per minute", "8 burbujas por minuto"), L("72 bubbles per minute", "72 burbujas por minuto"), L("21 bubbles per minute", "21 burbujas por minuto"), L("27 bubbles per minute", "27 burbujas por minuto")], L("24 ÷ 3 = 8.", "24 ÷ 3 = 8.")),
        q(L("In an experiment on glucose concentration, which must be kept the same?", "En un experimento sobre la concentración de glucosa, ¿qué debe mantenerse igual?"), [L("The temperature of the water bath", "La temperatura del baño de agua"), L("The concentration of glucose", "La concentración de glucosa"), L("The number of bubbles counted", "El número de burbujas contadas"), L("The colour of the indicator at the end", "El color final del indicador")], L("Control everything except the variable being tested.", "Controla todo menos la variable que pruebas.")),
        q(L("Why is bubble counting not very accurate?", "¿Por qué contar burbujas no es muy preciso?"), [L("Bubbles are different sizes and some may be missed", "Las burbujas tienen distintos tamaños y algunas se escapan"), L("Bubbles contain only oxygen and so cannot be counted", "Las burbujas solo tienen oxígeno y no se pueden contar"), L("Bubbles only appear when the yeast has died", "Las burbujas solo salen cuando la levadura ha muerto"), L("Bubbles are formed by the indicator, not the yeast", "Las burbujas las forma el indicador, no la levadura")], L("A gas syringe measures volume instead.", "Una jeringa de gases mide el volumen.")),
        q(L("Why does bread dough rise?", "¿Por qué sube la masa de pan?"), [L("Carbon dioxide from yeast is trapped in the dough", "El dióxido de carbono de la levadura queda atrapado en la masa"), L("Ethanol turns into a solid as the dough is baked", "El etanol se vuelve sólido al hornear la masa"), L("The yeast cells swell up by taking in flour", "Las células de levadura se hinchan al absorber harina"), L("Oxygen from the air is pushed into the dough", "El oxígeno del aire es empujado dentro de la masa")], L("Trapped carbon dioxide makes it expand.", "El dióxido de carbono atrapado la expande.")),
        q(L("At which stage is a second variable most likely to spoil a test?", "¿Cuándo es más probable que una segunda variable estropee la prueba?"), [L("When temperature and glucose are changed together", "Cuando se cambian a la vez la temperatura y la glucosa"), L("When each value of one variable is repeated", "Cuando se repite cada valor de una variable"), L("When the same volume of yeast is used each time", "Cuando se usa siempre el mismo volumen de levadura"), L("When the oil layer is added to every tube", "Cuando se añade la capa de aceite a todos los tubos")], L("Two changes means the cause is unknown.", "Con dos cambios no se sabe la causa.")),
        q(L("The mass of yeast is doubled, with plenty of glucose. What happens to the rate?", "Se duplica la masa de levadura, con mucha glucosa. ¿Qué pasa con la velocidad?"), [L("It increases, because more cells are respiring", "Aumenta, porque respiran más células"), L("It falls, because the cells stop each other working", "Baja, porque las células se estorban"), L("It stays at zero, because yeast needs oxygen", "Se queda en cero, porque la levadura necesita oxígeno"), L("It is unchanged, because glucose sets the rate", "No cambia, porque la glucosa fija la velocidad")], L("More cells, more enzymes, more carbon dioxide.", "Más células, más enzimas, más dióxido de carbono.")),
      ];
    };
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

    function check() {
      const all = bothDone() && st.plot.line && st.rank && st.ev1 && st.ev2 && st.ev3;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#ffe9c4">${L("The bonus game unlocks when you have a fair series, your graph and the four evaluation questions.", "El juego extra se desbloquea con una serie justa, tu gráfica y las cuatro preguntas de evaluación.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🍞</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You set up anaerobic yeast, measured the rate from carbon dioxide bubbles, graphed it and evaluated the method. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Montaste la levadura en condiciones anaeróbicas, mediste la velocidad con las burbujas, la dibujaste y evaluaste el método. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "pruebas")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Yeast Expert", "Experto en levadura")); burstAt(fin.firstElementChild, "#f4d23a", 26); }
      const v = bestVar(), pts = series(v), top = pts.slice().sort((a, b) => b[1] - a[1])[0];
      sim.setScienceMethod({
        observation: L("Bread dough swells into a dome when yeast is left somewhere warm, and pockets of gas show inside it.", "La masa de pan se hincha en cúpula cuando la levadura está en un sitio cálido, y se ven bolsas de gas dentro."),
        question: L(`How does ${VN()[v].toLowerCase()} affect the rate of anaerobic respiration in yeast?`, `¿Cómo afecta ${VN()[v].toLowerCase()} a la velocidad de la respiración anaeróbica de la levadura?`),
        hypothesis: L("If the temperature is raised towards about 40 °C then the yeast will produce more carbon dioxide per minute, because its enzymes and substrates collide more often; far above that the rate will fall as the enzymes denature.", "Si la temperatura sube hacia unos 40 °C, la levadura producirá más dióxido de carbono por minuto porque enzimas y sustratos chocan más; muy por encima la velocidad caerá al desnaturalizarse las enzimas."),
        variables: L(`Independent = ${VN()[v].toLowerCase()}. Dependent = carbon dioxide bubbles per minute. Controlled = volume of mixture, oil layer, settling time and every other condition.`, `Independiente = ${VN()[v].toLowerCase()}. Dependiente = burbujas de dióxido de carbono por minuto. Controladas = volumen de mezcla, capa de aceite, tiempo de reposo y las demás condiciones.`),
        results: L("See the results table and Investigation Record: each value, repeat, bubbles per minute, indicator time and whether it was fair.", "Ver la tabla y el Registro: cada valor, repetición, burbujas por minuto, tiempo del indicador y si fue justa."),
        analysis: L(`The highest mean rate measured was ${r1(top[1])} bubbles per minute at ${tagOf(v, top[0])}.`, `La velocidad media más alta fue ${r1(top[1])} burbujas por minuto con ${tagOf(v, top[0])}.`),
        conclusion: L("The variable changed the rate of carbon dioxide production, as expected for a process controlled by enzymes in living yeast.", "La variable cambió la velocidad de producción de dióxido de carbono, como se espera de un proceso controlado por enzimas en levadura viva."),
        reflection: L("Bubble counting is approximate because bubbles differ in size. A gas syringe and more repeats would improve it.", "Contar burbujas es aproximado porque su tamaño varía. Una jeringa de gases y más repeticiones lo mejorarían."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }
    hud(); grid(); render(); check();
  },
};

function BONUS() {
  const m = (q, options, hook) => ({ q, options, answer: 0, hook });
  return [
    m(L("Yeast without oxygen makes ethanol and...", "La levadura sin oxígeno produce etanol y..."), [L("carbon dioxide", "dióxido de carbono"), L("lactic acid", "ácido láctico"), L("oxygen", "oxígeno")], L("Fizz = carbon dioxide.", "Burbujas = dióxido de carbono.")),
    m(L("The oil layer keeps out...", "La capa de aceite no deja entrar..."), [L("oxygen", "oxígeno"), L("glucose", "glucosa"), L("heat", "calor")], L("No oxygen = anaerobic.", "Sin oxígeno = anaeróbica.")),
    m(L("At 60 °C the enzymes are...", "A 60 °C las enzimas están..."), [L("denatured", "desnaturalizadas"), L("asleep", "dormidas"), L("faster", "más rápidas")], L("Heat changes their shape.", "El calor cambia su forma.")),
    m(L("Hydrogencarbonate indicator goes from red to...", "El indicador de hidrogenocarbonato pasa de rojo a..."), [L("yellow", "amarillo"), L("blue", "azul"), L("black", "negro")], L("More CO₂ = yellow.", "Más CO₂ = amarillo.")),
    m(L("30 bubbles in 2 minutes is a rate of...", "30 burbujas en 2 minutos es una velocidad de..."), [L("15 per minute", "15 por minuto"), L("60 per minute", "60 por minuto"), L("28 per minute", "28 por minuto")], L("Divide by the minutes.", "Divide entre los minutos.")),
    m(L("A more accurate way to measure the gas is with a...", "Una forma más precisa de medir el gas es con una..."), [L("gas syringe", "jeringa de gases"), L("thermometer", "termómetro"), L("quadrat", "cuadrante")], L("Measure volume.", "Mide el volumen.")),
    { type: "order", topic: L("Setting up the test", "Preparar la prueba"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Boil and cool the water", "Hervir y enfriar el agua"), L("Mix in glucose and yeast", "Mezclar glucosa y levadura"), L("Add the oil layer", "Añadir la capa de aceite"), L("Count the bubbles", "Contar las burbujas")], hook: L("Boil, mix, seal, count.", "Hervir, mezclar, sellar, contar.") },
    { type: "match", topic: L("Match the idea", "Relaciona la idea"), q: L("What does {a} mean here?", "¿Qué significa {a} aquí?"), pairs: [[L("anaerobic", "anaeróbica"), L("without oxygen", "sin oxígeno")], [L("fermentation", "fermentación"), L("yeast making ethanol and CO₂", "levadura que produce etanol y CO₂")], [L("independent variable", "variable independiente"), L("the one you change", "la que cambias")], [L("denatured", "desnaturalizada"), L("enzyme shape changed", "enzima con la forma cambiada")]], hook: L("Know the words, own the method.", "Conoce las palabras, domina el método.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
