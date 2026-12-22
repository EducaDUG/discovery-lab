/* Core Practical 6: Energy in Food Lab (Pearson Edexcel IGCSE Biology 2.? nutrition, Paper 2).
   The student burns four foods under a boiling tube of water, reads the temperature rise, then calculates energy and energy per gram.
   Fair-test choices (water volume, flame-to-tube distance, burning completely, stirring) and a draught shield change the result.
   Results are decided here; bench.js displays them. Timers use setInterval (wall clock), never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench, FOODS } from "./bench.js?v=2";

/* ------------------------------------------------------------------ model */
const RANKS = [[0, () => L("Trainee", "Aprendiz")], [120, () => L("Lab Assistant", "Ayudante de laboratorio")], [300, () => L("Food Scientist", "Científico de alimentos")], [520, () => L("Chief Dietitian", "Dietista jefe")]];
const MAXXP = 900;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const f1 = v => (Math.round(v * 10) / 10).toString();
const f2 = v => (Math.round(v * 100) / 100).toFixed(2);
const TICK = 150;
/* true energy content (J per gram) and the typical mass of a sample for each food */
const FOOD = { nut: { E: 25000, m: .52, label: 25 }, bread: { E: 10000, m: 1.03, label: 10 }, crisp: { E: 22000, m: .61, label: 22 }, pasta: { E: 15000, m: .78, label: 15 } };
const EFF = .2;                                   /* fraction of the energy that reaches the water in a simple set-up */
const HF = { 2: 1, 6: .65, 10: .4 };               /* flame-to-tube distance (cm) */
const FNAME = () => ({ nut: L("Peanut", "Cacahuete"), bread: L("Bread cube", "Cubo de pan"), crisp: L("Potato crisp", "Patata frita de bolsa"), pasta: L("Dry pasta", "Pasta seca") });
const roundHalf = v => Math.round(v * 2) / 2;

const TERMS = [
  ["nut", L("Food stores energy", "Los alimentos almacenan energía"), L("A peanut is rich in FAT. Food holds chemical energy; when it burns, that energy is transferred to the surroundings as heat and light. We measure it in joules (J) or kilojoules (kJ).", "Un cacahuete es rico en GRASA. Los alimentos guardan energía química; al arder, esa energía se transfiere al entorno como calor y luz. Se mide en julios (J) o kilojulios (kJ).")],
  ["bread", L("Different foods, different energy", "Alimentos distintos, energía distinta"), L("Bread is mostly STARCH, a carbohydrate. Fat releases more energy per gram than carbohydrate or protein, so a gram of peanut releases more than a gram of bread.", "El pan es sobre todo ALMIDÓN, un carbohidrato. La grasa libera más energía por gramo que los carbohidratos o las proteínas, así que un gramo de cacahuete libera más que uno de pan.")],
  ["burger", L("The calorimeter idea", "La idea del calorímetro"), L("Scientists burn food in a calorimeter and measure how much the water warms up. 4.2 joules raise 1 g of water by 1 °C, so the temperature rise tells you the energy transferred.", "Los científicos queman alimentos en un calorímetro y miden cuánto se calienta el agua. 4,2 julios elevan 1 g de agua 1 °C, así que el aumento de temperatura indica la energía transferida.")],
];
const NOTICE = [
  { p: "nut", x: .38, y: .82, t: () => L("The pale kernel is the food: fat and protein. This is the part we burn, because we want to measure the food and not the shell.", "El grano pálido es el alimento: grasa y proteína. Es lo que quemamos, porque queremos medir el alimento y no la cáscara.") },
  { p: "nut", x: .8, y: .75, t: () => L("The thin red-brown skin burns too. For a fair test, use the same kind of sample each time.", "La fina piel rojiza también arde. Para una prueba justa, usa el mismo tipo de muestra cada vez.") },
  { p: "nut", x: .7, y: .3, t: () => L("The shell protects the seed. It is not food, so it is removed before the test.", "La cáscara protege la semilla. No es alimento, así que se quita antes de la prueba.") },
  { p: "bread", x: .25, y: .45, t: () => L("White bread: mostly starch, a carbohydrate. It stores energy, but less per gram than fat.", "Pan blanco: sobre todo almidón, un carbohidrato. Almacena energía, pero menos por gramo que la grasa.") },
  { p: "bread", x: .64, y: .5, t: () => L("Brown bread: more fibre. It still burns and releases energy as heat and light.", "Pan integral: más fibra. También arde y libera energía como calor y luz.") },
  { p: "burger", x: .7, y: .58, t: () => L("Chips are fried in oil, so they carry both starch and fat. Fatty foods release a lot of energy per gram.", "Las patatas fritas se fríen en aceite, así que llevan almidón y grasa. Los alimentos grasos liberan mucha energía por gramo.") },
];

let bench = null, runTimer = null;

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: to measure a peanut's energy you burn the edible kernel, not the shell. Tap the shelled kernel.", "Comprueba en la foto: para medir la energía de un cacahuete se quema el grano comestible, no la cáscara. Toca el grano sin cáscara.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:340px"><img src="${img("nut")}" alt="${L("Peanuts: one in its shell, one open showing two kernels with red skins, and loose shelled kernels", "Cacahuetes: uno con cáscara, uno abierto con dos granos de piel roja y granos sueltos sin cáscara")}">
          ${[[.7, .3, "1"], [.38, .82, "2"], [.2, .6, "3"]].map(s => `<button type="button" class="cc-pin" data-s="${s[2]}" style="left:${s[0] * 100}%;top:${s[1] * 100}%" aria-label="${s[2]}">${s[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["nut", "bread", "burger"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#ffb04a", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "2") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! The pale kernel is the food. It is mostly fat, so it stores a lot of energy.", "¡Sí! El grano pálido es el alimento. Es sobre todo grasa, así que almacena mucha energía."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "1" ? L("That is the whole shell: it is not food, so we would not burn it.", "Esa es la cáscara entera: no es alimento, así que no la quemaríamos.") : L("That is the empty half-shell, not the kernel. Look for the pale shelled kernel.", "Esa es media cáscara vacía, no el grano. Busca el grano pálido sin cáscara."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt) => `<div><div class="cc-photo"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Three REAL photos of foods that store energy: peanuts, bread and a burger with chips. Tap every pin. Nothing here is marked.", "Tres fotos REALES de alimentos que almacenan energía: cacahuetes, pan y una hamburguesa con patatas. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("nut", L("Peanuts in the shell, shelled and peeled", "Cacahuetes con cáscara, sin cáscara y sin piel"))}${fig("bread", L("A slice of white bread and a slice of brown bread on a plate", "Una rebanada de pan blanco y una de pan integral en un plato"))}${fig("burger", L("A burger with a portion of chips", "Una hamburguesa con una ración de patatas fritas"))}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["nut", "bread", "burger"])}</p>`;
    const note = host.querySelector(".cc-note");
    host.querySelectorAll(".cc-pin").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i; note.textContent = NOTICE[i].t(); b.classList.add("seen"); burstAt(b, "#ffb04a", 10); sfx("tick");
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
        <div class="cc-cams"><button type="button" data-cam="tube">${L("Burning food and tube", "Alimento ardiendo y tubo")}</button><button type="button" data-cam="balance">${L("Balance", "Balanza")}</button><button type="button" data-cam="whole">${L("Whole bench", "Toda la mesa")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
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
    const fair = () => st.runs.filter(r => r.fair);
    const mean = food => { const rs = fair().filter(r => r.food === food); return rs.length ? rs.reduce((a, r) => a + r.jg, 0) / rs.length : null; };
    const foodsDone = () => FOODS.filter(f => mean(f) != null);
    const best = () => FOODS.filter(f => mean(f) != null).sort((a, b) => mean(b) - mean(a))[0];
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivf", L("The type of food that is burned", "El tipo de alimento que se quema"), "iv"], ["dvt", L("The temperature rise of the water (°C)", "El aumento de temperatura del agua (°C)"), "dv"],
      ["cvv", L("The volume of water in the boiling tube (20 cm³)", "El volumen de agua en el tubo (20 cm³)"), "cv"], ["cvd", L("The distance between the flame and the bottom of the tube", "La distancia entre la llama y el fondo del tubo"), "cv"],
      ["cvs", L("The starting temperature of the water", "La temperatura inicial del agua"), "cv"], ["dve", L("The energy released per gram of food (calculated)", "La energía liberada por gramo de alimento (calculada)"), "dv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "run") return (fair().length >= 1 ? 1 : 0) + (foodsDone().length === 4 ? 1 : 0) + (foodsDone().length === 4 && st.runs.some(r => r.fair && r.shield) ? 1 : 0);
      if (t === "graph") return (st.plotR.length === 4 ? 1 : 0) + (st.rank ? 1 : 0) + (st.ev1 && st.ev2 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and safety", "Variables y seguridad")], run: [L("Burn the food", "Quema el alimento"), L("Calorimeter bench", "Mesa del calorímetro")], graph: [L("Graphs", "Gráficas"), L("Plot and evaluate", "Dibuja y evalúa")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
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
      const rows = st.runs, meanRows = [], N = FNAME();
      FOODS.forEach(f => { const m = mean(f); if (m != null) meanRows.push(`<tr><td>${N[f]}</td><td></td><td><b>${L("mean", "media")}</b></td><td><b>${Math.round(m)} J/g</b></td><td></td></tr>`); });
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Food", "Alimento")}</th><th>${L("Temp. rise", "Subida °C")}</th><th>${L("Repeat", "Repet.")}</th><th>${L("Energy per gram", "Energía por gramo")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${N[r.food]}${r.shield ? " · " + L("shield", "pantalla") : ""}</td><td>${f1(r.dT)} °C</td><td>${r.rep}</td><td>${Math.round(r.jg)} J/g</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}${meanRows.join("")}
        </tbody></table></div><p class="cc-hint">${L("Means use fair runs only. Every run is also logged in your Investigation Record.", "Las medias usan solo ensayos justos. Cada ensayo también queda en tu Registro.")}</p>` : `<p class="cc-hint">${L("No runs yet. Go to the Burn the food station.", "Aún no hay ensayos. Ve a la estación Quema el alimento.")}</p>`}`;
    }

    let run = null;
    function render() { stopAll(); ({ plan: renderPlan, run: renderRun, graph: renderGraph, exam: renderExam })[st.tab](); }

    /* ---- Plan ---- */
    function renderPlan() {
      B.zone("whole");
      const lab = { iv: L("Independent", "Independiente"), dv: L("Dependent", "Dependiente"), cv: L("Control", "De control") };
      panel.innerHTML = `<h3 class="cc-h">${L("Plan a fair test", "Planifica una prueba justa")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE or CALCULATE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES o CALCULAS (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Safety: which set of precautions is right when burning food under a tube of water?", "Seguridad: ¿qué conjunto de precauciones es correcto al quemar alimentos bajo un tubo con agua?")}</p>${quick("safe", [L("Wear goggles, tie long hair back and keep the tube clamped so hot glass is never held", "Llevar gafas, recoger el pelo largo y mantener el tubo sujeto para no sostener vidrio caliente"), L("Hold the tube in your hand so you can move it quickly if the food flares up", "Sostener el tubo con la mano para moverlo rápido si el alimento se aviva"), L("Light the food with a match held close to your face so the flame is easy to see", "Encender el alimento con una cerilla cerca de la cara para ver bien la llama"), L("Pick the burnt food up with your fingers to check it has stopped burning", "Coger con los dedos el alimento quemado para comprobar que ya no arde")], 0, L("Burning food is a fire and burn hazard. Goggles, hair tied back and a clamped tube keep you safe.", "Quemar alimentos es un riesgo de fuego y quemaduras. Las gafas, el pelo recogido y el tubo sujeto te protegen."))}
        <p class="cc-q">${L("Why is the water measured with a measuring cylinder to exactly 20 cm³ each time?", "¿Por qué se mide el agua con una probeta exactamente 20 cm³ cada vez?")}</p>${quick("meth", [L("So the same amount of water is heated each time, making the comparison fair", "Para calentar la misma cantidad de agua cada vez y que la comparación sea justa"), L("So the water boils sooner and the food burns for a longer time", "Para que el agua hierva antes y el alimento arda durante más tiempo"), L("So the food releases more energy when more water is above it", "Para que el alimento libere más energía cuando hay más agua encima"), L("So the thermometer touches the bottom of the tube without bending", "Para que el termómetro toque el fondo del tubo sin doblarse")], 0, L("Water volume is a control variable. A different volume would warm by a different amount for the same energy.", "El volumen de agua es una variable de control. Con otro volumen el agua se calentaría de otra forma con la misma energía."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#ffb04a", 12); gain(6, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME so only the food can explain a difference.", "Todavía no: debe ser IGUAL para que solo el alimento explique las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE or work out from your measurements.", "Todavía no: la variable dependiente es la que MIDES o calculas con tus medidas."); }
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
        if (+b.dataset.i === +q.dataset.ans) { st.plan[q.dataset.key] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#ffb04a", 12); gain(8, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Not quite. Think again.", "Todavía no. Piénsalo otra vez."); }
      })));
    }

    /* ---- Burn the food ---- */
    function newRun() { return { food: "nut", vol: 20, h: 2, shield: false, step: 0, flags: [], busy: false, done: false, calc: 0 }; }
    const STEPS = () => [
      [["weigh", L("1. Weigh the food sample on the balance", "1. Pesa la muestra de alimento en la balanza")]],
      [["fill", L("2. Measure the water into the boiling tube", "2. Mide el agua y échala en el tubo")]],
      [["start", L("3. Read the starting temperature of the water", "3. Lee la temperatura inicial del agua")]],
      [["light", L("4. Light the food with the Bunsen flame", "4. Enciende el alimento con la llama del mechero")]],
      [["burn", L("5a. Hold it under the tube until it stops burning", "5a. Sostenlo bajo el tubo hasta que deje de arder")], ["early", L("5b. Take it away now, while it is still burning", "5b. Retíralo ahora, mientras sigue ardiendo")]],
      [["stir", L("6a. Stir the water, then read the highest temperature", "6a. Remueve el agua y lee la temperatura más alta")], ["nostir", L("6b. Read the thermometer without stirring", "6b. Lee el termómetro sin remover")]],
    ];
    function renderRun() {
      if (!run) run = newRun();
      const r = run, N = FNAME();
      B.zone(r.step >= 3 ? "tube" : "whole");
      const busyOrDone = r.step > 0 || r.done;
      const fch = FOODS.map(f => `<button type="button" class="cc-chip${r.food === f ? " is-on" : ""}" data-food="${f}" ${busyOrDone ? "disabled" : ""}>${N[f]}</button>`).join("");
      const vch = [10, 20, 30].map(v => `<button type="button" class="cc-chip${r.vol === v ? " is-on" : ""}" data-vol="${v}" ${r.step > 1 || r.done ? "disabled" : ""}>${v} cm³</button>`).join("");
      const hch = [2, 6, 10].map(h => `<button type="button" class="cc-chip${r.h === h ? " is-on" : ""}" data-h="${h}" ${r.step > 3 || r.done ? "disabled" : ""}>${h} cm</button>`).join("");
      panel.innerHTML = `<h3 class="cc-h">${L("Burn the food: the calorimeter bench", "Quema el alimento: la mesa del calorímetro")}</h3>
        <p class="cc-sub">${L("Pick a food and set up the equipment, then work through the steps in order. A burning food heats the water in the boiling tube.", "Elige un alimento y monta el equipo; luego sigue los pasos en orden. El alimento ardiendo calienta el agua del tubo.")}</p>
        <p class="cc-q">${L("Food", "Alimento")}</p><div class="cc-steps">${fch}</div>
        <p class="cc-q">${L("Volume of water in the tube", "Volumen de agua en el tubo")}</p><div class="cc-steps">${vch}</div>
        <p class="cc-q">${L("Distance from the flame to the bottom of the tube", "Distancia de la llama al fondo del tubo")}</p><div class="cc-steps">${hch}<button type="button" class="cc-chip${r.shield ? " is-on" : ""}" data-shield ${r.step > 3 || r.done ? "disabled" : ""}>${r.shield ? L("Draught shield ON", "Pantalla contra corrientes PUESTA") : L("Draught shield off", "Sin pantalla contra corrientes")}</button></div>
        <div class="cc-steps et-steps">${STEPS().map((grp, i) => grp.map(s => `<button type="button" class="cc-btn${r.step > i ? " is-done" : ""}" data-act="${s[0]}" ${r.step === i && !r.busy && !r.done ? "" : "disabled"}>${s[1]}</button>`).join("")).join("")}</div>
        ${r.calc > 0 && r.calc <= 3 ? calcBlock() : ""}
        <div class="cc-fb" role="status"></div>`;
      if (!r.painted) { B.setFood(r.food); B.toBalance(); B.balance("0.00 g"); B.thermo("20.0 °C"); B.tubeHeight(r.h); B.waterVol(r.vol); B.shield(r.shield); B.hot(0); r.painted = 1; }
      const say = (m, good) => { const fb = panel.querySelector(".cc-fb"); fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      panel.querySelectorAll("[data-food]").forEach(b => b.addEventListener("click", () => { r.food = b.dataset.food; B.setFood(r.food); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-vol]").forEach(b => b.addEventListener("click", () => { r.vol = +b.dataset.vol; B.waterVol(r.vol); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-h]").forEach(b => b.addEventListener("click", () => { r.h = +b.dataset.h; B.tubeHeight(r.h); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-shield]").forEach(b => b.addEventListener("click", () => { r.shield = !r.shield; B.shield(r.shield); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b, say)));
      panel.querySelectorAll("[data-calc]").forEach(b => b.addEventListener("click", () => decide(+b.dataset.calc, b, say)));
    }
    function startTemp() { return [19.5, 20, 20.5, 21][(st.runs.length * 3 + 1) % 4]; }
    function act(a, el, say) {
      const r = run;
      if (a === "weigh") { if (!safety(el, L("Goggles first: burning food and hot glass are hazards.", "Primero las gafas: el alimento ardiendo y el vidrio caliente son peligrosos."))) return;
        const rep = st.runs.filter(x => x.food === r.food).length; r.mass = Math.round((FOOD[r.food].m + [0, .02, -.02, .03][rep % 4]) * 100) / 100; B.balance(f2(r.mass) + " g"); r.step = 1; sfx("ok"); renderRun(); say(L(`The food has a mass of ${f2(r.mass)} g. Write it down: you will divide by it later.`, `El alimento tiene una masa de ${f2(r.mass)} g. Anótala: luego dividirás entre ella.`), true); return; }
      if (a === "fill") { B.toShelf(); if (r.vol !== 20) r.flags.push(L(`${r.vol} cm³ of water, not 20 cm³`, `${r.vol} cm³ de agua, no 20 cm³`)); r.t0 = startTemp(); r.step = 2; sfx("pop"); renderRun(); say(L(`${r.vol} cm³ of water is in the tube. Now read the thermometer.`, `Hay ${r.vol} cm³ de agua en el tubo. Ahora lee el termómetro.`), true); return; }
      if (a === "start") { B.thermo(f1(r.t0) + " °C"); r.step = 3; sfx("ok"); renderRun(); say(L(`Starting temperature: ${f1(r.t0)} °C. Check the distance from the flame to the tube is set, then light the food.`, `Temperatura inicial: ${f1(r.t0)} °C. Comprueba la distancia de la llama al tubo y enciende el alimento.`), true); return; }
      if (a === "light") { B.toNeedle(); r.busy = true; renderRun(); setTimeout(() => { B.light(); sfx("win"); r.busy = false; r.step = 4; renderRun(); say(L("The food is alight and sits under the tube. Keep it there until the flame goes out.", "El alimento arde bajo el tubo. Mantenlo ahí hasta que se apague la llama."), true); }, reducedMs(900)); return; }
      if (a === "burn" || a === "early") {
        const early = a === "early"; if (early) r.flags.push(L("food removed before it stopped burning", "alimento retirado antes de que dejara de arder"));
        const heat = FOOD[r.food].E * r.mass * EFF * HF[r.h] * (r.shield ? 1.35 : 1) * (early ? .45 : 1) * (1 + (rng(st.runs.length * 13 + 7)() - .5) * .08);
        r.dT = Math.max(.5, heat / (r.vol * 4.2)); r.dT = Math.min(r.dT, 78);
        r.busy = true; renderRun(); B.hot(1); const T = early ? 9 : 22; let n = 0;
        say(early ? L("You pull the food away while it is still releasing energy. Part of the energy is wasted…", "Retiras el alimento mientras aún libera energía. Parte de la energía se desperdicia…") : L("Burning… energy is transferred to the water as heat.", "Ardiendo… la energía se transfiere al agua en forma de calor."), true);
        runTimer = setInterval(() => { n++; const k = n / T; B.burnLevel(Math.max(.15, 1 - k)); B.thermo(f1(r.t0 + r.dT * k * (early ? 1 : 1) * .85) + " °C");
          if (n >= T) { clearInterval(runTimer); if (early) { B.out(); } else B.out(); r.busy = false; r.step = 5; sfx("ok"); B.thermo(f1(r.t0 + r.dT * .9) + " °C"); renderRun(); say(early ? L("The flame is taken away. Now read the temperature.", "Se retira la llama. Ahora lee la temperatura.") : L("The food has stopped burning. Now stir and read the temperature.", "El alimento dejó de arder. Ahora remueve y lee la temperatura."), true); } }, reducedMs(TICK)); return; }
      if (a === "stir" || a === "nostir") {
        const stirred = a === "stir"; if (!stirred) r.flags.push(L("water not stirred before the final reading", "agua sin remover antes de la lectura final"));
        if (stirred) B.stir();
        r.tf = roundHalf(r.t0 + (stirred ? r.dT : r.dT * 1.18)); r.t0r = roundHalf(r.t0); r.dTm = r.tf - r.t0r; B.thermo(f1(r.tf) + " °C"); B.hot(r.tf > 40 ? 1 : 0);
        r.step = 6; r.calc = 1; sfx("win"); renderRun(); say(L(`Final temperature: ${f1(r.tf)} °C. Now do the calculation, step by step.`, `Temperatura final: ${f1(r.tf)} °C. Ahora haz el cálculo, paso a paso.`), true); return; }
    }
    /* calculation: temperature rise, then energy in J, then energy per gram */
    function calcOptions() {
      const r = run, dT = r.dTm, E = r.vol * 4.2 * dT, jg = E / r.mass; const rg = rng(st.runs.length * 5 + r.calc * 3 + 1);
      const sh = o => { for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rg() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
      if (r.calc === 1) return { q: L(`The water started at ${f1(r.t0r)} °C and finished at ${f1(r.tf)} °C. What is the temperature rise?`, `El agua empezó a ${f1(r.t0r)} °C y terminó a ${f1(r.tf)} °C. ¿Cuál es el aumento de temperatura?`), ans: dT, o: sh([[dT, "°C"], [r.tf + r.t0r, "°C"], [r.tf, "°C"], [dT / 2, "°C"]]), u: "°C", hint: L("Temperature rise = final temperature − start temperature.", "Aumento de temperatura = temperatura final − temperatura inicial.") };
      if (r.calc === 2) return { q: L(`Energy transferred (J) = ${r.vol} g × 4.2 × ${f1(dT)}. How much energy went into the water?`, `Energía transferida (J) = ${r.vol} g × 4,2 × ${f1(dT)}. ¿Cuánta energía pasó al agua?`), ans: E, o: sh([[E, "J"], [r.vol * dT, "J"], [E * 10, "J"], [r.vol * 4.2, "J"]]), u: "J", hint: L("Multiply the mass of water (1 cm³ = 1 g) by 4.2 and by the temperature rise.", "Multiplica la masa de agua (1 cm³ = 1 g) por 4,2 y por el aumento de temperatura.") };
      return { q: L(`The food had a mass of ${f2(r.mass)} g and released ${Math.round(E)} J. What is the energy per gram?`, `El alimento tenía una masa de ${f2(r.mass)} g y liberó ${Math.round(E)} J. ¿Cuál es la energía por gramo?`), ans: jg, o: sh([[jg, "J/g"], [E * r.mass, "J/g"], [E, "J/g"], [E / (r.mass * 10), "J/g"]]), u: "J/g", hint: L("Energy per gram = energy (J) ÷ mass of food (g). Divide; do not multiply.", "Energía por gramo = energía (J) ÷ masa del alimento (g). Divide, no multipliques.") };
    }
    const fmtN = (v, u) => (u === "°C" ? f1(v) : Math.round(v)) + " " + u;
    function calcBlock() {
      const c = calcOptions(), titles = [L("Step 1: temperature rise", "Paso 1: aumento de temperatura"), L("Step 2: energy transferred", "Paso 2: energía transferida"), L("Step 3: energy per gram", "Paso 3: energía por gramo")];
      return `<p class="cc-q"><b>${titles[run.calc - 1]}</b> · ${c.q}</p><div class="cc-steps">${c.o.map((o, i) => `<button type="button" class="cc-chip" data-calc="${i}">${fmtN(o[0], o[1])}</button>`).join("")}</div>`;
    }
    function decide(i, el, say) {
      const r = run, c = calcOptions();
      if (Math.abs(c.o[i][0] - c.ans) > 1e-6) { shake(el); sfx("bad"); say(c.hint, false); return; }
      sfx("ok"); burstAt(el, "#ffb04a", 12); gain(6, el);
      if (r.calc < 3) { r.calc++; renderRun(); say(L("Correct. Next step of the calculation.", "Correcto. Siguiente paso del cálculo."), true); return; }
      finish(say);
    }
    function finish(say) {
      const r = run; r.calc = 4; r.done = true; const jg = r.vol * 4.2 * r.dTm / r.mass, ok = !r.flags.length, rep = st.runs.filter(x => x.food === r.food).length + 1, N = FNAME();
      st.runs.push({ food: r.food, rep, dT: r.dTm, jg, fair: ok, shield: r.shield });
      sim.recordTrial({ exp: L("Calorimeter", "Calorímetro"), cond: N[r.food] + (r.shield ? " · " + L("draught shield", "pantalla") : ""), rep, res: `${f1(r.dTm)} °C → ${Math.round(jg)} J/g (${L("label", "etiqueta")} ${FOOD[r.food].label * 1000} J/g)`, notes: ok ? L("fair test", "prueba justa") : r.flags.join("; ") });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses", st.lapses);
      B.burst(ok ? 0xffd75e : 0xff8a3d);
      let m = L(`${N[r.food]}: ${f1(r.dTm)} °C rise gives ${Math.round(r.vol * 4.2 * r.dTm)} J, so ${Math.round(jg)} J/g. The label value is about ${FOOD[r.food].label * 1000} J/g: your result is lower because most of the heat was lost to the air and the tube, not the water.`, `${N[r.food]}: una subida de ${f1(r.dTm)} °C da ${Math.round(r.vol * 4.2 * r.dTm)} J, es decir ${Math.round(jg)} J/g. El valor de la etiqueta es de unos ${FOOD[r.food].label * 1000} J/g: tu resultado es menor porque se perdió mucho calor en el aire y el tubo, no en el agua.`);
      if (!ok) m += L(` Method warning: ${r.flags.join(", ")}. This run is not a fair test and is left out of the means.`, ` Aviso de método: ${r.flags.join(", ")}. Este ensayo no es una prueba justa y se excluye de las medias.`);
      renderRun(); say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (st.runs.length === 1) sim.award("do-first", L("First Burn", "Primera combustión"));
      if (foodsDone().length === 4) sim.award("do-four", L("Four Foods Tested", "Cuatro alimentos probados"));
      sim.saveState(); grid(); hud(); check();
      const again = document.createElement("div"); again.className = "cc-row"; again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Start another run", "Empezar otro ensayo")}</button>`;
      again.firstChild.addEventListener("click", () => { B.setFood(null); B.hot(0); B.burnLevel(1); run = newRun(); renderRun(); }); panel.querySelector(".cc-fb").after(again);
      panel.querySelectorAll("[data-act],[data-food],[data-vol],[data-h],[data-shield],[data-calc]").forEach(x => x.disabled = true);
    }

    /* ---- Graphs ---- */
    function bars(cv, vals) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 70, mb = 54, mt = 16, mr = 16, ymax = 28000, N = FNAME();
      g.fillStyle = "#1a1210"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.fillStyle = "#d8b9a4"; g.font = "13px sans-serif"; g.textAlign = "right";
      const Y = y => H - mb - y / ymax * (H - mb - mt);
      for (let y = 0; y <= ymax; y += 5000) { g.beginPath(); g.moveTo(ml, Y(y)); g.lineTo(W - mr, Y(y)); g.stroke(); g.fillText(String(y / 1000), ml - 6, Y(y) + 4); }
      g.strokeStyle = "#fff4e0"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      g.fillStyle = "#fff4e0"; g.textAlign = "center"; g.font = "bold 14px sans-serif"; g.save(); g.translate(16, (H - mb) / 2); g.rotate(-Math.PI / 2); g.fillText(L("Energy per gram (kJ/g)", "Energía por gramo (kJ/g)"), 0, 0); g.restore();
      const bw = (W - ml - mr) / FOODS.length;
      FOODS.forEach((f, i) => { const x = ml + i * bw + bw * .2; g.fillStyle = "#d8b9a4"; g.font = "13px sans-serif"; g.textAlign = "center"; g.fillText(N[f], x + bw * .3, H - mb + 20);
        if (vals[f] != null) { g.fillStyle = "#ffb04a"; g.fillRect(x, Y(vals[f]), bw * .6, H - mb - Y(vals[f])); g.fillStyle = "#fff4e0"; g.fillText(f1(vals[f] / 1000), x + bw * .3, Y(vals[f]) - 6);
          if (vals.label) { g.strokeStyle = "#7dffb4"; g.lineWidth = 3; const ly = Y(FOOD[f].label * 1000); g.beginPath(); g.moveTo(x - 4, ly); g.lineTo(x + bw * .6 + 4, ly); g.stroke(); } } });
    }
    function renderGraph(keepMsg) {
      B.zone("whole");
      const ds = foodsDone(), N = FNAME(), vals = {}; st.plotR.forEach(f => vals[f] = mean(f)); if (st.rank) vals.label = 1;
      panel.innerHTML = `<h3 class="cc-h">${L("Graph: energy per gram of each food", "Gráfica: energía por gramo de cada alimento")}</h3>
        <p class="cc-sub">${ds.length ? L("Tap each food to plot its mean energy per gram.", "Toca cada alimento para dibujar su energía media por gramo.") : L("Run at least one fair test first.", "Haz antes al menos una prueba justa.")}</p>
        <div class="cc-steps">${ds.map(f => `<button type="button" class="cc-chip${st.plotR.includes(f) ? " is-on" : ""}" data-pd="${f}" ${st.plotR.includes(f) ? "disabled" : ""}>${N[f]}</button>`).join("")}</div>
        <canvas class="et-graph" data-g="r" width="640" height="320" aria-label="${L("Bar chart of mean energy per gram for each food", "Gráfico de barras de la energía media por gramo de cada alimento")}"></canvas>
        <p class="cc-q">${L("Which food gave the MOST energy per gram in your results?", "¿Qué alimento dio MÁS energía por gramo en tus resultados?")}</p>
        <div class="cc-steps">${ds.map(f => `<button type="button" class="cc-chip${st.rank === f ? " is-on" : ""}" data-rk="${f}" ${st.rank ? "disabled" : ""}>${N[f]}</button>`).join("")}</div>
        <p class="cc-q">${L("Evaluate: your values are lower than the label values (the green lines). What is the main reason?", "Evalúa: tus valores son menores que los de la etiqueta (las líneas verdes). ¿Cuál es la razón principal?")}</p>
        <div class="cc-steps">${[[L("Much of the heat escapes to the air and apparatus instead of warming the water", "Gran parte del calor escapa al aire y al material en lugar de calentar el agua"), "a"], [L("The food contains less chemical energy once it has been weighed", "El alimento tiene menos energía química una vez pesado"), "b"], [L("Water cannot absorb energy from burning food in a boiling tube", "El agua no puede absorber energía del alimento ardiendo en un tubo"), "c"], [L("The thermometer adds energy to the water when it is stirred", "El termómetro añade energía al agua cuando se remueve"), "d"]].map(o => `<button type="button" class="cc-chip${st.ev1 && o[1] === "a" ? " is-on" : ""}" data-ev1="${o[1]}" ${st.ev1 ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>
        <p class="cc-q">${L("Which change would give a result closer to the true value?", "¿Qué cambio daría un resultado más cercano al valor real?")}</p>
        <div class="cc-steps">${[[L("Surround the flame and tube with a draught shield and keep them close together", "Rodear la llama y el tubo con una pantalla contra corrientes y mantenerlos cerca"), "a"], [L("Use a larger volume of water so that its temperature rises more", "Usar un volumen mayor de agua para que su temperatura suba más"), "b"], [L("Burn a bigger piece of food and stop it burning before it is used up", "Quemar un trozo más grande de alimento y apagarlo antes de que se consuma"), "c"], [L("Hold the tube higher above the flame to avoid breaking the glass", "Sostener el tubo más alto sobre la llama para no romper el vidrio"), "d"]].map(o => `<button type="button" class="cc-chip${st.ev2 && o[1] === "a" ? " is-on" : ""}" data-ev2="${o[1]}" ${st.ev2 ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb");
      bars(panel.querySelector("[data-g=r]"), vals);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plotR.push(b.dataset.pd); sim.saveState(); sfx("ok"); burstAt(b, "#ffb04a", 12); gain(6, b); renderGraph(); hud(); check(); }));
      panel.querySelectorAll("[data-rk]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.rk === best()) { st.rank = b.dataset.rk; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes. Fat-rich foods such as peanuts release the most energy per gram. The green lines show the label values: yours are lower.", "Sí. Los alimentos ricos en grasa, como los cacahuetes, liberan más energía por gramo. Las líneas verdes muestran los valores de la etiqueta: los tuyos son menores.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Look at the tallest bar on your graph. Which food does it belong to?", "Mira la barra más alta de tu gráfica. ¿A qué alimento pertenece?"); }
      }));
      panel.querySelectorAll("[data-ev1]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.ev1 === "a") { st.ev1 = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes: heat is lost to the surroundings, the tube and the air, so only part of the energy warms the water. The measured value is always an underestimate.", "Sí: el calor se pierde al entorno, al tubo y al aire, así que solo una parte de la energía calienta el agua. El valor medido siempre es una subestimación.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Think about where else the heat from the flame can go besides the water.", "Piensa adónde más puede ir el calor de la llama además del agua."); }
      }));
      panel.querySelectorAll("[data-ev2]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.ev2 === "a") { st.ev2 = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes: a shield stops draughts carrying heat away, and a short distance means more heat reaches the tube. Try a run with the shield on.", "Sí: una pantalla evita que las corrientes se lleven el calor, y una distancia corta hace que llegue más calor al tubo. Prueba un ensayo con la pantalla puesta.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Which option keeps more of the heat where the thermometer can measure it?", "¿Qué opción mantiene más calor donde el termómetro puede medirlo?"); }
      }));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("Food is burned under a boiling tube of water. Which measurement tells you how much energy the food released?", "Se quema un alimento bajo un tubo con agua. ¿Qué medida indica cuánta energía liberó el alimento?"), o: [L("The rise in temperature of the water", "El aumento de temperatura del agua"), L("The time the food takes to burn", "El tiempo que tarda el alimento en arder"), L("The height of the flame above the food", "La altura de la llama sobre el alimento"), L("The volume of smoke that is given off", "El volumen de humo que se desprende")], a: 0, e: L("The energy released warms the water. The bigger the temperature rise, the more energy was transferred.", "La energía liberada calienta el agua. Cuanto mayor es la subida de temperatura, más energía se transfirió.") },
      { q: L("Which equation gives the energy transferred to the water in this experiment?", "¿Qué ecuación da la energía transferida al agua en este experimento?"), o: [L("energy (J) = mass of water × 4.2 × temperature rise", "energía (J) = masa de agua × 4,2 × aumento de temperatura"), L("energy (J) = mass of food × 4.2 × temperature rise", "energía (J) = masa de alimento × 4,2 × aumento de temperatura"), L("energy (J) = mass of water ÷ 4.2 × temperature rise", "energía (J) = masa de agua ÷ 4,2 × aumento de temperatura"), L("energy (J) = mass of water + 4.2 + temperature rise", "energía (J) = masa de agua + 4,2 + aumento de temperatura")], a: 0, e: L("4.2 J raises 1 g of water by 1 °C, so multiply the mass of WATER by 4.2 and by the temperature rise.", "4,2 J elevan 1 g de agua 1 °C, así que multiplica la masa de AGUA por 4,2 y por el aumento de temperatura.") },
      { q: L("20 cm³ of water rises in temperature by 15 °C. How much energy was transferred to the water? (1 cm³ of water has a mass of 1 g.)", "20 cm³ de agua suben 15 °C. ¿Cuánta energía se transfirió al agua? (1 cm³ de agua tiene una masa de 1 g.)"), o: [L("1260 J", "1260 J"), L("300 J", "300 J"), L("84 J", "84 J"), L("12 600 J", "12 600 J")], a: 0, e: L("20 × 4.2 × 15 = 1260 J.", "20 × 4,2 × 15 = 1260 J.") },
      { q: L("A 0.50 g sample of food transfers 1260 J to water. What is its energy per gram?", "Una muestra de 0,50 g de alimento transfiere 1260 J al agua. ¿Cuál es su energía por gramo?"), o: [L("2520 J/g", "2520 J/g"), L("630 J/g", "630 J/g"), L("1260 J/g", "1260 J/g"), L("5040 J/g", "5040 J/g")], a: 0, e: L("Energy per gram = 1260 ÷ 0.50 = 2520 J/g. Dividing by a number less than 1 gives a bigger answer.", "Energía por gramo = 1260 ÷ 0,50 = 2520 J/g. Dividir entre un número menor que 1 da un resultado mayor.") },
      { q: L("Why is the result from this experiment lower than the energy value printed on the food label?", "¿Por qué el resultado de este experimento es menor que el valor de energía impreso en la etiqueta del alimento?"), o: [L("Some of the energy heats the air and the apparatus instead of the water", "Parte de la energía calienta el aire y el material en lugar del agua"), L("The food loses all of its energy as soon as it has been weighed", "El alimento pierde toda su energía en cuanto se pesa"), L("Water cannot take in more than half the energy that is given out", "El agua no puede absorber más de la mitad de la energía liberada"), L("The label values are always about ten times too high to be useful", "Los valores de la etiqueta siempre son unas diez veces demasiado altos")], a: 0, e: L("Heat loss to the surroundings means the water gains only part of the energy released.", "La pérdida de calor al entorno hace que el agua gane solo una parte de la energía liberada.") },
      { q: L("Why should the water be stirred before the final temperature is read?", "¿Por qué hay que remover el agua antes de leer la temperatura final?"), o: [L("So the heat is spread evenly and the thermometer shows the true temperature", "Para repartir el calor por igual y que el termómetro muestre la temperatura real"), L("So the water takes in more energy from the flame than before", "Para que el agua absorba más energía de la llama que antes"), L("So the food keeps burning for longer than it otherwise would", "Para que el alimento siga ardiendo más tiempo del que ardería"), L("So the thermometer reaches the same temperature as the flame", "Para que el termómetro alcance la misma temperatura que la llama")], a: 0, e: L("Water near the bottom is hotter than water at the top. Stirring gives one consistent reading.", "El agua del fondo está más caliente que la de arriba. Al remover se obtiene una lectura uniforme.") },
      { q: L("Why must the food be held at the same distance below the tube each time?", "¿Por qué hay que mantener el alimento a la misma distancia bajo el tubo cada vez?"), o: [L("It is a control variable: the same fraction of heat should reach the tube", "Es una variable de control: debe llegar al tubo la misma fracción de calor"), L("It is the independent variable, so it needs a different value each time", "Es la variable independiente, así que necesita un valor distinto cada vez"), L("It stops the food from burning more than once during the test", "Evita que el alimento arda más de una vez durante la prueba"), L("It makes the thermometer touch the bottom of the boiling tube", "Hace que el termómetro toque el fondo del tubo de ensayo")], a: 0, e: L("A greater distance loses more heat to the air, so the distance has to be kept the same for a fair comparison.", "Una mayor distancia pierde más calor al aire, así que la distancia debe ser la misma para comparar con justicia.") },
      { q: L("Which change to the apparatus would make the result closer to the true energy value of the food?", "¿Qué cambio en el montaje daría un resultado más cercano al valor real de energía del alimento?"), o: [L("A draught shield round the flame, and the tube lowered close to the food", "Una pantalla contra corrientes alrededor de la llama y el tubo bajado cerca del alimento"), L("A bigger flame placed further from the tube so it heats a wider area", "Una llama mayor más lejos del tubo para calentar una zona más amplia"), L("A thermometer left out of the tube so that it does not absorb heat", "Un termómetro fuera del tubo para que no absorba calor"), L("A thicker boiling tube that holds twice as much water as before", "Un tubo de ensayo más grueso que contenga el doble de agua que antes")], a: 0, e: L("Shielding and a short distance reduce heat lost to the air, so more of the energy reaches the water.", "La pantalla y una distancia corta reducen el calor perdido al aire, así que llega más energía al agua.") },
      { q: L("The energy transferred to the water is 1260 J. How many kilojoules is this?", "La energía transferida al agua es de 1260 J. ¿Cuántos kilojulios son?"), o: [L("1.26 kJ", "1,26 kJ"), L("12.6 kJ", "12,6 kJ"), L("126 kJ", "126 kJ"), L("1260 kJ", "1260 kJ")], a: 0, e: L("1 kJ = 1000 J, so 1260 J = 1.26 kJ.", "1 kJ = 1000 J, así que 1260 J = 1,26 kJ.") },
      { q: L("Which food would you expect to release the most energy per gram when burned?", "¿Qué alimento esperarías que liberara más energía por gramo al quemarlo?"), o: [L("A peanut, because it is rich in fat", "Un cacahuete, porque es rico en grasa"), L("A cube of bread, because it contains a lot of water", "Un cubo de pan, porque contiene mucha agua"), L("A boiled potato, because it has been cooked already", "Una patata hervida, porque ya está cocinada"), L("A lettuce leaf, because it is green and full of fibre", "Una hoja de lechuga, porque es verde y rica en fibra")], a: 0, e: L("Fat stores about twice as much energy per gram as carbohydrate or protein.", "La grasa almacena aproximadamente el doble de energía por gramo que los carbohidratos o las proteínas.") },
      { q: L("A student burns a food and removes it while it is still burning. How does this affect the result?", "Un estudiante quema un alimento y lo retira mientras aún arde. ¿Cómo afecta esto al resultado?"), o: [L("The energy is too low because not all of the food's energy was released", "La energía sale demasiado baja porque no se liberó toda la energía del alimento"), L("The energy is too high because the food was heated for less time", "La energía sale demasiado alta porque el alimento se calentó menos tiempo"), L("There is no effect because the water temperature is measured later", "No hay efecto porque la temperatura del agua se mide más tarde"), L("The mass of the food is measured incorrectly before it was burned", "La masa del alimento se mide mal antes de quemarlo")], a: 0, e: L("Burn the food completely. Otherwise some energy stays in the unburnt food and the result is an underestimate.", "Hay que quemar el alimento por completo. Si no, parte de la energía queda en el alimento sin quemar y el resultado es una subestimación.") },
    ];
    function renderExam() {
      B.zone("whole");
      const Q = EXAM();
      panel.innerHTML = `<h3 class="cc-h">${L("Exam room: exam-style questions", "Sala de examen: preguntas tipo examen")}</h3><p class="cc-sub">${L("Original questions in the style of past papers: methods, calculations and evaluation. They are practice: the marked questions come later.", "Preguntas originales al estilo de exámenes anteriores: métodos, cálculos y evaluación. Son de práctica: las preguntas calificadas vienen después.")} <b>${examScore()}/10</b></p>
        ${Q.map((x, qi) => { const idx = x.o.map((_, i) => i); const r = rng(qi * 53 + 11); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const d = st.exam[qi];
          return `<div class="et-ex" data-q="${qi}"><p class="cc-q">${qi + 1}. ${x.q}</p><div class="cc-steps">${idx.map(i => `<button type="button" class="cc-chip${d && d.pick === i ? (d.ok ? " is-on" : " et-bad") : ""}" data-i="${i}" ${d && d.ok ? "disabled" : ""}>${x.o[i]}</button>`).join("")}</div><div class="cc-fb ${d ? (d.ok ? "good" : "bad") : ""}" role="status">${d ? (d.ok ? x.e : L("Not quite. Try again.", "Todavía no. Inténtalo otra vez.")) : ""}</div></div>`; }).join("")}`;
      panel.querySelectorAll(".et-ex").forEach(box => box.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const qi = +box.dataset.q, x = Q[qi], ok = +b.dataset.i === x.a;
        if (ok) { st.exam[qi] = { pick: +b.dataset.i, ok: 1 }; sfx("ok"); burstAt(b, "#ffb04a", 12); gain(8, b); sim.saveState(); if (examScore() >= 8) sim.award("do-exam", L("Exam Ready", "Listo para el examen")); renderExam(); hud(); check(); }
        else { st.exam[qi] = { pick: +b.dataset.i, ok: 0 }; shake(b); sfx("bad"); box.querySelector(".cc-fb").className = "cc-fb bad"; box.querySelector(".cc-fb").textContent = L("Not quite. Try again.", "Todavía no. Inténtalo otra vez."); b.classList.add("et-bad"); sim.saveState(); }
      })));
    }

    /* ---------------- finish ---------------- */
    function check() {
      const all = foodsDone().length === 4 && st.plotR.length === 4 && st.rank && st.ev1 && st.ev2;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#d8b9a4">${L("The bonus game unlocks when you have fair results for all 4 foods, the graph, the most-energy question and both evaluation questions.", "El juego extra se desbloquea con resultados justos de los 4 alimentos, la gráfica, la pregunta de más energía y las dos preguntas de evaluación.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🔥</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You have fair energy results for four foods, the graph and the evaluation. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Tienes resultados justos de energía de cuatro alimentos, la gráfica y la evaluación. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Energy Expert", "Experto en energía")); burstAt(fin.firstElementChild, "#ffb04a", 26); }
      sim.setScienceMethod({
        observation: L("Peanuts, bread and a burger with chips all store energy, and foods rich in fat looked like they would hold more energy per gram than bread.", "Los cacahuetes, el pan y una hamburguesa con patatas almacenan energía, y los alimentos ricos en grasa parecían guardar más energía por gramo que el pan."),
        question: L("Which food releases the most energy per gram when it burns, and how can we measure it?", "¿Qué alimento libera más energía por gramo al arder y cómo podemos medirlo?"),
        hypothesis: L("If a food is rich in fat, then it will heat the water by more per gram than a food that is mostly starch, because fat stores more chemical energy per gram.", "Si un alimento es rico en grasa, calentará el agua más por gramo que uno que es sobre todo almidón, porque la grasa almacena más energía química por gramo."),
        variables: L("Independent = type of food. Dependent = temperature rise of the water, and the energy per gram calculated from it. Controlled = 20 cm³ of water, distance from flame to tube, starting temperature, burning each food completely, stirring before reading.", "Independiente = tipo de alimento. Dependiente = aumento de temperatura del agua y la energía por gramo calculada con él. Controladas = 20 cm³ de agua, distancia de la llama al tubo, temperatura inicial, quemar cada alimento por completo, remover antes de leer."),
        results: L("See the results table and the Investigation Record: for each food the temperature rise, the energy per gram and whether the run was a fair test.", "Ver la tabla de resultados y el Registro: para cada alimento el aumento de temperatura, la energía por gramo y si el ensayo fue justo."),
        analysis: L("The fatty food (peanut) produced the biggest temperature rise per gram and the highest energy per gram; bread gave the lowest. Every value was well below the label value because much of the heat was lost to the air and the tube.", "El alimento graso (cacahuete) produjo la mayor subida de temperatura por gramo y la mayor energía por gramo; el pan dio la menor. Todos los valores quedaron muy por debajo del valor de la etiqueta porque gran parte del calor se perdió al aire y al tubo."),
        conclusion: L("Fat-rich foods release more energy per gram than starchy foods. The measured values underestimate the true energy because of heat loss, so the hypothesis was supported but the numbers are only comparative.", "Los alimentos ricos en grasa liberan más energía por gramo que los almidonados. Los valores medidos subestiman la energía real por la pérdida de calor, así que la hipótesis se apoyó pero los números solo sirven para comparar."),
        reflection: L("A draught shield, insulation, a smaller distance and repeating each food would make the results more accurate and reliable. A real calorimeter wastes far less heat.", "Una pantalla contra corrientes, aislamiento, una distancia menor y repetir cada alimento harían los resultados más exactos y fiables. Un calorímetro real desperdicia mucho menos calor."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }

    hud(); grid(); render(); check();
  },
};

function reducedMs(ms) { return document.documentElement.getAttribute("data-reduced-motion") === "on" ? 40 : ms; }

function BONUS() {
  return [
    { q: L("Which unit is used for the energy in food?", "¿Qué unidad se usa para la energía de los alimentos?"), options: [L("Joules", "Julios"), L("Newtons", "Newtons"), L("Litres", "Litros")], answer: 0, hook: L("Energy is measured in joules (J) or kilojoules (kJ).", "La energía se mide en julios (J) o kilojulios (kJ).") },
    { q: L("How much energy warms 1 g of water by 1 °C?", "¿Cuánta energía calienta 1 g de agua 1 °C?"), options: [L("4.2 J", "4,2 J"), L("42 J", "42 J"), L("0.42 J", "0,42 J")], answer: 0, hook: L("4.2 J per gram per degree.", "4,2 J por gramo y por grado.") },
    { q: L("Which nutrient releases the most energy per gram?", "¿Qué nutriente libera más energía por gramo?"), options: [L("Fat", "Grasa"), L("Starch", "Almidón"), L("Water", "Agua")], answer: 0, hook: L("Fat stores about twice as much as carbohydrate.", "La grasa almacena casi el doble que los carbohidratos.") },
    { q: L("Why is the water stirred before the last reading?", "¿Por qué se remueve el agua antes de la última lectura?"), options: [L("To spread the heat evenly", "Para repartir el calor por igual"), L("To cool the flame", "Para enfriar la llama"), L("To add more water", "Para añadir más agua")], answer: 0, hook: L("One even temperature gives a reliable reading.", "Una temperatura uniforme da una lectura fiable.") },
    { q: L("What does a draught shield do?", "¿Qué hace una pantalla contra corrientes?"), options: [L("Reduces heat lost to the air", "Reduce el calor perdido al aire"), L("Makes the food burn hotter", "Hace que el alimento arda más caliente"), L("Cools the water down", "Enfría el agua")], answer: 0, hook: L("Less heat lost means a result closer to the truth.", "Menos pérdida de calor da un resultado más cercano a la realidad.") },
    { q: L("Energy per gram is found by...", "La energía por gramo se calcula..."), options: [L("dividing energy by mass", "dividiendo la energía entre la masa"), L("multiplying energy by mass", "multiplicando la energía por la masa"), L("adding the mass to the energy", "sumando la masa a la energía")], answer: 0, hook: L("J ÷ g = J/g.", "J ÷ g = J/g.") },
    { type: "order", topic: L("The calorimeter method", "El método del calorímetro"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Weigh the food sample", "Pesar la muestra de alimento"), L("Put 20 cm³ of water in the tube and read its temperature", "Poner 20 cm³ de agua en el tubo y leer su temperatura"), L("Light the food and hold it under the tube", "Encender el alimento y sostenerlo bajo el tubo"), L("Stir and read the final temperature", "Remover y leer la temperatura final")], hook: L("Weigh, measure the water, burn, then read.", "Pesar, medir el agua, quemar y leer.") },
    { type: "match", topic: L("Match the idea", "Relaciona la idea"), q: L("What goes with {a}?", "¿Qué va con {a}?"), pairs: [[L("peanut", "cacahuete"), L("rich in fat", "rico en grasa")], [L("bread", "pan"), L("mostly starch", "sobre todo almidón")], [L("draught shield", "pantalla contra corrientes"), L("less heat lost", "menos calor perdido")], [L("kilojoule", "kilojulio"), L("1000 joules", "1000 julios")]], hook: L("Fat stores most energy per gram.", "La grasa almacena más energía por gramo.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
