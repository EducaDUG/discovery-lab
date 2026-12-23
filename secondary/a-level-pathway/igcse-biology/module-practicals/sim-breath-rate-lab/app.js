/* Core Practical 9: Breath Rate Lab (Pearson Edexcel IGCSE Biology, Paper 1: exercise, breathing rate and carbon dioxide).
   A 3D sports hall. Station A: count a volunteer's breaths for one minute at rest and after jogging. Station B: breathe in through flask A
   and out through flask B (hydrogencarbonate indicator or limewater). Results are decided here; bench.js displays them. Timers use setInterval, never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench, COL } from "./bench.js?v=3";

const RANKS = [[0, () => L("Fitness Fan", "Aficionado al deporte")], [120, () => L("Sports Scientist", "Científico del deporte")], [300, () => L("Breath Expert", "Experto en respiración")], [520, () => L("Head Coach", "Entrenador jefe")]];
const MAXXP = 900;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TICK = 150, SPEED = 3; /* one real second = 3 seconds on the hall clock */
const PEOPLE = [{ n: "Alex", rest: 15, jog: 30 }, { n: "Sam", rest: 17, jog: 34 }, { n: "Jo", rest: 13, jog: 28 }];
const OFF = [0, 1, -1, 2, 0, -1];
const ACT = () => ({ rest: L("at rest", "en reposo"), jog: L("after jogging", "tras correr") });
const IND = () => ({ hc: L("hydrogencarbonate indicator", "indicador de hidrogenocarbonato"), lime: L("limewater", "agua de cal") });
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const TERMS = [
  ["xray", L("Breathing rate is breaths per minute", "El ritmo respiratorio son respiraciones por minuto"), L("One breath is one breath in and one breath out. Breathing rate is the number of breaths taken in one minute. The ribs and diaphragm move to make each breath.", "Una respiración es inspirar y espirar una vez. El ritmo respiratorio es el número de respiraciones en un minuto. Las costillas y el diafragma se mueven para cada respiración.")],
  ["jog", L("Muscles that work need more oxygen", "Los músculos que trabajan necesitan más oxígeno"), L("Working muscles respire faster. Aerobic respiration uses oxygen and glucose and releases energy, carbon dioxide and water, so exercise raises the demand for oxygen and the carbon dioxide made.", "Los músculos que trabajan respiran más rápido. La respiración aeróbica usa oxígeno y glucosa y libera energía, dióxido de carbono y agua, así que el ejercicio aumenta la demanda de oxígeno y el dióxido de carbono producido.")],
  ["xray", L("Indicators show carbon dioxide", "Los indicadores muestran el dióxido de carbono"), L("Limewater turns cloudy and hydrogencarbonate indicator turns from orange to yellow when there is more carbon dioxide. Breathed-out air has about 4% carbon dioxide; air from the room has about 0.04%.", "El agua de cal se enturbia y el indicador de hidrogenocarbonato pasa de naranja a amarillo cuando hay más dióxido de carbono. El aire espirado tiene un 4 % de dióxido de carbono; el aire de la sala tiene un 0,04 %.")],
];
const NOTICE = [
  { p: "xray", x: .22, y: .52, t: () => L("The dark areas are the lungs: they are full of air, which X-rays pass through. This is where oxygen goes in and carbon dioxide comes out.", "Las zonas oscuras son los pulmones: están llenos de aire, que los rayos X atraviesan. Aquí entra el oxígeno y sale el dióxido de carbono.") },
  { p: "xray", x: .1, y: .42, t: () => L("The curved ribs make a cage round the lungs. When you breathe in, the ribs move up and out so the chest gets bigger.", "Las costillas curvas forman una jaula alrededor de los pulmones. Al inspirar, las costillas suben y salen y el pecho se hace más grande.") },
  { p: "xray", x: .3, y: .87, t: () => L("The diaphragm is the muscle sheet under the lungs. It flattens and pulls down when you breathe in.", "El diafragma es la lámina de músculo bajo los pulmones. Se aplana y baja cuando inspiras.") },
  { p: "xray", x: .62, y: .64, t: () => L("The heart sits between the lungs. During exercise it beats faster too, to carry oxygen to the muscles.", "El corazón está entre los pulmones. Durante el ejercicio también late más rápido para llevar oxígeno a los músculos.") },
  { p: "jog", x: .5, y: .44, t: () => L("A jogger: the leg and arm muscles are working hard, so they respire faster and need more oxygen.", "Una persona corriendo: los músculos de las piernas y los brazos trabajan duro, así que respiran más rápido y necesitan más oxígeno.") },
  { p: "jog", x: .5, y: .82, t: () => L("Fresh air along the path: the oxygen in it is what the lungs take in, and the jogger breathes the carbon dioxide out.", "Aire fresco a lo largo del camino: el oxígeno que contiene es el que toman los pulmones, y la persona espira el dióxido de carbono.") },
];

let bench = null, runTimer = null, countTimer = null;

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: this is a real chest X-ray. Tap the diaphragm, the muscle under the lungs.", "Comprueba en la foto: es una radiografía de tórax real. Toca el diafragma, el músculo bajo los pulmones.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:360px"><img src="${img("xray")}" alt="${L("A chest X-ray showing the ribs, two dark lungs, the heart and the diaphragm", "Una radiografía de tórax con las costillas, dos pulmones oscuros, el corazón y el diafragma")}">
          ${[[.22, .52, "1"], [.62, .64, "2"], [.3, .87, "3"]].map(s => `<button type="button" class="cc-pin" data-s="${s[2]}" style="left:${s[0] * 100}%;top:${s[1] * 100}%" aria-label="${s[2]}">${s[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["xray", "jog"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#f4d23a", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "3") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! The diaphragm flattens and pulls down to draw air into the lungs.", "¡Sí! El diafragma se aplana y baja para meter aire en los pulmones."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "1" ? L("That is a lung, full of air. Look underneath it for the muscle sheet.", "Eso es un pulmón, lleno de aire. Mira debajo para ver la lámina de músculo.") : L("That is the heart. The diaphragm is lower, under the lungs.", "Ese es el corazón. El diafragma está más abajo, bajo los pulmones."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt, w) => `<div><div class="cc-photo" style="max-width:${w}px"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Two REAL photos: a chest X-ray and a jogger. Tap every pin. Nothing here is marked.", "Dos fotos REALES: una radiografía de tórax y una persona corriendo. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("xray", L("A chest X-ray showing the ribs, two dark lungs, the heart and the diaphragm", "Una radiografía de tórax con las costillas, dos pulmones oscuros, el corazón y el diafragma"), 340)}${fig("jog", L("A jogger in a red top running along a tree-lined park path", "Una persona con camiseta roja corriendo por un camino de parque con árboles"), 440)}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["xray", "jog"])}</p>`;
    const note = host.querySelector(".cc-note");
    host.querySelectorAll(".cc-pin").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i; note.textContent = NOTICE[i].t(); b.classList.add("seen"); burstAt(b, "#f4d23a", 10); sfx("tick");
      if (!seen[i]) { seen[i] = 1; sim.saveState(); }
      if (Object.keys(seen).length === NOTICE.length) note.textContent += " ✔ " + L("All six noticed. Next, choose the scientific question.", "Las seis observadas. Ahora elige la pregunta científica.");
    }));
  },

  investigate(host, sim) {
    if (bench) { bench.dispose(); bench = null; }
    clearInterval(runTimer); clearInterval(countTimer);
    const st = sim.state;
    st.xp = st.xp || 0; st.tab = st.tab || "plan"; st.runs = st.runs || []; st.goggles = !!st.goggles; st.lapses = st.lapses || 0;
    st.plan = st.plan || {}; st.plot = st.plot || {}; st.exam = st.exam || {};

    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles et-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs et-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="person">${L("Volunteer", "Voluntario")}</button><button type="button" data-cam="flasks">${L("Flasks", "Matraces")}</button><button type="button" data-cam="whole">${L("Whole sports hall", "Todo el polideportivo")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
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
    const rateRuns = () => st.runs.filter(r => r.kind === "rate" && r.fair), flaskRuns = () => st.runs.filter(r => r.kind === "flask" && r.fair);
    const nRate = (p, a) => rateRuns().filter(r => r.p === p && r.act === a).length;
    const rateDone = () => PEOPLE.some((_, p) => nRate(p, "rest") >= 3 && nRate(p, "jog") >= 3);
    const flaskDone = () => flaskRuns().some(r => r.pre === "rest") && flaskRuns().some(r => r.pre === "jog");
    const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivs", L("Whether the volunteer is resting or has been exercising", "Si el voluntario está en reposo o ha hecho ejercicio"), "iv"], ["dvc", L("The number of breaths taken in one minute", "El número de respiraciones en un minuto"), "dv"],
      ["cvt", L("The time spent exercising before each count", "El tiempo de ejercicio antes de cada recuento"), "cv"], ["cve", L("The type of exercise (jogging on the spot every time)", "El tipo de ejercicio (correr en el sitio siempre)"), "cv"],
      ["cvp", L("The age and sex of the volunteer, and the room temperature", "La edad y el sexo del voluntario, y la temperatura de la sala"), "cv"], ["cvf", L("What the volunteer ate and drank beforehand", "Lo que el voluntario comió y bebió antes"), "cv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "run") return (rateRuns().length + flaskRuns().length >= 1 ? 1 : 0) + (rateDone() ? 1 : 0) + (flaskDone() ? 1 : 0);
      if (t === "graph") return (st.plot.rate && st.plot.flask ? 1 : 0) + (st.rank ? 1 : 0) + (st.ev1 && st.ev2 && st.ev3 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and safety", "Variables y seguridad")], run: [L("Run the tests", "Haz las pruebas"), L("Count and breathe out", "Cuenta y espira")], graph: [L("Graphs", "Gráficas"), L("Plot and evaluate", "Dibuja y evalúa")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
    function hud() {
      game.querySelector(".cc-hud__rank b").textContent = rankOf(st.xp);
      game.querySelector(".cc-hud__xp span").textContent = `${st.xp} XP`;
      game.querySelector(".cc-hud__bar i").style.width = Math.min(100, st.xp / MAXXP * 100) + "%";
      game.querySelector(".cc-hud__stars").textContent = `★ ${ALLTABS.reduce((a, t) => a + starsFor(t), 0)}/12`;
      tabs.innerHTML = ALLTABS.map((t, i) => `<button type="button" role="tab" class="cc-tab${st.tab === t ? " is-on" : ""}" aria-selected="${st.tab === t}" data-tab="${t}"><small>${L("Station", "Estación")} ${i + 1} · ${TABNAME[t][1]}</small><b>${TABNAME[t][0]}</b><i>${starStr(starsFor(t))}</i></button>`).join("");
      tabs.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { if (st.tab === b.dataset.tab) return; st.tab = b.dataset.tab; sim.saveState(); sfx("tick"); stopAll(); run = null; render(); hud(); }));
    }
    function stopAll() { clearInterval(runTimer); clearInterval(countTimer); B.act("rest"); }
    function gain(n, el) { const before = rankOf(st.xp); st.xp += n; sim.saveState(); floatText(el, `+${n} XP`); hud(); const after = rankOf(st.xp); if (after !== before) { sfx("win"); const d = document.createElement("div"); d.className = "cc-rankup"; d.innerHTML = `<small>${L("Promoted", "Ascenso")}</small>${after}`; document.body.append(d); setTimeout(() => d.remove(), 2700); } }

    function grid() {
      const rows = st.runs;
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Test", "Prueba")}</th><th>${L("Set-up", "Montaje")}</th><th>${L("Repeat", "Repet.")}</th><th>${L("Result", "Resultado")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${r.kind === "rate" ? L("Breathing rate", "Ritmo respiratorio") : L("Breaths to change", "Respiraciones hasta el cambio")}</td><td>${r.cond}</td><td>${r.rep}</td><td>${r.res}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}
        </tbody></table></div><p class="cc-hint">${L("Every run is also logged in your Investigation Record. Only fair runs count towards the graphs.", "Cada ensayo también queda en tu Registro. Solo los ensayos justos cuentan para las gráficas.")}</p>` : `<p class="cc-hint">${L("No runs yet. Go to the Run the tests station.", "Aún no hay ensayos. Ve a la estación Haz las pruebas.")}</p>`}`;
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
        <p class="cc-q">${L("Safety: which set of precautions is right for this practical?", "Seguridad: ¿qué conjunto de precauciones es correcto para esta práctica?")}</p>${quick("safe", [L("Only fit volunteers exercise, stop at once if dizzy, wear goggles for limewater and use a clean mouthpiece", "Solo hacen ejercicio voluntarios sanos, parar de inmediato si hay mareo, gafas con el agua de cal y boquilla limpia"), L("Ask every volunteer to keep jogging until they are tired so the difference in breathing is clearer", "Pedir a cada voluntario que siga corriendo hasta cansarse para que la diferencia en la respiración sea más clara"), L("Breathe in through the limewater flask so that the air breathed in is tested as well as the air out", "Inspirar por el matraz con agua de cal para que se pruebe tanto el aire que entra como el que sale"), L("Share one mouthpiece between all volunteers to keep the apparatus exactly the same for each run", "Compartir una sola boquilla entre todos los voluntarios para que el aparato sea idéntico en cada ensayo")], 0, L("Exercise should be safe for the volunteer, and limewater is an irritant: never breathe in through it, wear goggles and use a clean mouthpiece.", "El ejercicio debe ser seguro para el voluntario y el agua de cal es irritante: nunca inspires por ella, usa gafas y una boquilla limpia."))}
        <p class="cc-q">${L("Why is each breathing rate counted three times and a mean calculated?", "¿Por qué se cuenta tres veces cada ritmo respiratorio y se calcula la media?")}</p>${quick("meth", [L("It makes the results more reliable by reducing the effect of chance errors and anomalies", "Hace los resultados más fiables al reducir el efecto de los errores del azar y las anomalías"), L("It makes the results more valid by changing the independent variable in the second run", "Hace los resultados más válidos al cambiar la variable independiente en la segunda repetición"), L("It makes the volunteer breathe faster so that the difference at rest is easier to see", "Hace que el voluntario respire más rápido para que se vea mejor la diferencia en reposo"), L("It makes the test fairer by letting the volunteer choose the exercise in each of the runs", "Hace la prueba más justa al dejar que el voluntario elija el ejercicio en cada ensayo")], 0, L("Repeating and averaging makes the data more reliable because chance errors tend to cancel out.", "Repetir y promediar hace los datos más fiables porque los errores del azar tienden a compensarse."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(6, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME so only exercise can explain a difference.", "Todavía no: debe ser IGUAL para que solo el ejercicio explique las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE or count.", "Todavía no: la variable dependiente es la que MIDES o cuentas."); }
      })));
      wireQuick();
    }

    /* ---- Run the tests ---- */
    function newRun(kind) { return kind === "rate" ? { kind, p: 0, act: "rest", assist: false, step: 0, flags: [], busy: false, done: false, counting: false, taps: 0, painted: false } : { kind, ind: "hc", pre: "rest", step: 0, flags: [], busy: false, done: false, counting: false, taps: 0, painted: false }; }
    const prevJog = r => st.runs.length && st.runs[st.runs.length - 1].kind === "rate" && st.runs[st.runs.length - 1].p === r.p && st.runs[st.runs.length - 1].act === "jog";
    function groupsFor(r) {
      const g = [];
      if (r.kind === "rate") {
        if (r.act === "rest") g.push([["settle", L("Sit quietly for one minute so that the breathing settles", "Sentarse en silencio un minuto para que la respiración se calme")]]);
        else { if (prevJog(r)) g.push([["rest1", L("Rest quietly for one minute first", "Descansar en silencio un minuto antes")], ["norest", L("Start jogging again straight away", "Volver a correr de inmediato")]]); g.push([["jog1", L("Jog on the spot for one minute", "Correr en el sitio un minuto")], ["jog3", L("Jog on the spot for three minutes", "Correr en el sitio tres minutos")]]); }
        g.push([["count", L("Start the one-minute count", "Empezar el recuento de un minuto")]]);
      } else {
        g.push([["fill2", L("Pour the same volume of indicator into flasks A and B", "Verter el mismo volumen de indicador en los matraces A y B")], ["fillu", L("Pour more indicator into flask B than into flask A", "Verter más indicador en el matraz B que en el A")]]);
        g.push([["conn", L("Connect the tubes: breathe in through A and out through B", "Conectar los tubos: inspirar por A y espirar por B")], ["connbad", L("Connect the tubes: breathe in and out through flask B", "Conectar los tubos: inspirar y espirar por el matraz B")]]);
        if (r.pre === "jog") g.push([["jogf", L("Jog on the spot for one minute first", "Correr en el sitio un minuto antes")]]);
        g.push([["go", L("Start breathing through the flasks", "Empezar a respirar por los matraces")]]);
      }
      return g.map((grp, i) => grp.map((x, j) => [x[0], `${i + 1}${grp.length > 1 ? String.fromCharCode(97 + j) : ""}. ${x[1]}`]));
    }
    const trueRate = r => { const P = PEOPLE[r.p]; const n = st.runs.filter(x => x.kind === "rate" && x.p === r.p && x.act === r.act).length; return (r.act === "rest" ? P.rest : P.jog) + OFF[n % OFF.length]; };
    const breathsNeeded = r => { const n = st.runs.filter(x => x.kind === "flask" && x.ind === r.ind && x.pre === r.pre).length; let v = (r.ind === "hc" ? { rest: 14, jog: 8 } : { rest: 12, jog: 7 })[r.pre] + [0, 1, -1][n % 3]; if (r.flags.some(f => f.k === "vol")) v += 3; if (r.flags.some(f => f.k === "conn")) v += 4; return v; };
    function renderRun() {
      if (!run) run = st.runKind ? newRun(st.runKind) : newRun("rate");
      const r = run, rate = r.kind === "rate", locked = r.step > 0 || r.busy || r.counting;
      B.zone(rate ? "person" : "flasks");
      const kinds = `<div class="cc-steps"><button type="button" class="cc-chip${rate ? " is-on" : ""}" data-kind="rate" ${locked ? "disabled" : ""}>${L("A: Breathing rate", "A: Ritmo respiratorio")}</button><button type="button" class="cc-chip${!rate ? " is-on" : ""}" data-kind="flask" ${locked ? "disabled" : ""}>${L("B: Breathing out", "B: Espirar")}</button></div>`;
      const opts = rate
        ? `<p class="cc-q">${L("Volunteer", "Voluntario")}</p><div class="cc-steps">${PEOPLE.map((p, i) => `<button type="button" class="cc-chip${r.p === i ? " is-on" : ""}" data-p="${i}" ${locked ? "disabled" : ""}>${p.n}</button>`).join("")}</div>
           <p class="cc-q">${L("Activity before the count", "Actividad antes del recuento")}</p><div class="cc-steps">${["rest", "jog"].map(a => `<button type="button" class="cc-chip${r.act === a ? " is-on" : ""}" data-act2="${a}" ${locked ? "disabled" : ""}>${a === "rest" ? L("At rest", "En reposo") : L("After jogging", "Tras correr")}</button>`).join("")}</div>
           <label class="cc-hint" style="display:block;margin:8px 0"><input type="checkbox" class="et-assist" ${r.assist ? "checked" : ""} ${locked ? "disabled" : ""}> ${L("Assisted counting: the computer counts the breaths for me (no marks lost)", "Recuento asistido: el ordenador cuenta las respiraciones por mí (no se pierden puntos)")}</label>`
        : `<p class="cc-q">${L("Test for carbon dioxide with", "Prueba del dióxido de carbono con")}</p><div class="cc-steps">${["hc", "lime"].map(k => `<button type="button" class="cc-chip${r.ind === k ? " is-on" : ""}" data-ind="${k}" ${locked ? "disabled" : ""}>${IND()[k]}</button>`).join("")}</div>
           <p class="cc-q">${L("Before breathing through the flasks", "Antes de respirar por los matraces")}</p><div class="cc-steps">${["rest", "jog"].map(a => `<button type="button" class="cc-chip${r.pre === a ? " is-on" : ""}" data-pre="${a}" ${locked ? "disabled" : ""}>${a === "rest" ? L("At rest", "En reposo") : L("After jogging", "Tras correr")}</button>`).join("")}</div>`;
      const steps = groupsFor(r);
      panel.innerHTML = `<h3 class="cc-h">${L("Run the tests", "Haz las pruebas")}</h3>
        <p class="cc-sub">${rate ? L("Count the breaths a volunteer takes in one minute. The hall clock runs three times faster than real time. Press Count a breath each time the chest rises. Test at rest and after jogging, three times each.", "Cuenta las respiraciones que hace un voluntario en un minuto. El reloj del polideportivo va tres veces más rápido que el tiempo real. Pulsa Contar una respiración cada vez que el pecho sube. Prueba en reposo y tras correr, tres veces cada una.") : L("Breathe in through flask A (air from the room) and out through flask B (air from your lungs). Each breath changes the indicator in B. Count how many breaths it takes, at rest and after jogging.", "Inspira por el matraz A (aire de la sala) y espira por el matraz B (aire de tus pulmones). Cada respiración cambia el indicador de B. Cuenta cuántas respiraciones hacen falta, en reposo y tras correr.")}</p>
        ${kinds}${opts}
        <div class="cc-steps et-steps">${steps.map((grp, i) => grp.map(s => `<button type="button" class="cc-btn${r.step > i ? " is-done" : ""}" data-act="${s[0]}" ${r.step === i && !r.busy && !r.counting && !r.done ? "" : "disabled"}>${s[1]}</button>`).join("")).join("")}</div>
        ${r.counting ? `<div class="cc-row" style="margin:10px 0"><button type="button" class="cc-btn et-tap" ${r.assist ? "disabled" : ""}>${rate ? L("Count a breath (Space)", "Contar una respiración (Espacio)") : L("Take a breath: in through A, out through B (Space)", "Respirar: inspirar por A, espirar por B (Espacio)")}</button><b class="et-cnt" style="margin-left:12px;font-size:1.3rem">${r.taps}</b><span class="cc-hint" style="margin-left:8px">${rate ? L("breaths counted", "respiraciones contadas") : L("breaths", "respiraciones")}</span></div>` : ""}
        <div class="cc-fb" role="status"></div>`;
      if (!r.painted) { r.painted = 1; B.act("rest"); B.shirt(rate ? r.p : 0); B.rate(.25); B.clock("0:00", false); B.flasksReset(); }
      const say = (m, good) => { const fb = panel.querySelector(".cc-fb"); fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      panel.querySelectorAll("[data-kind]").forEach(b => b.addEventListener("click", () => { st.runKind = b.dataset.kind; run = newRun(b.dataset.kind); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-p]").forEach(b => b.addEventListener("click", () => { r.p = +b.dataset.p; r.painted = 0; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-act2]").forEach(b => b.addEventListener("click", () => { r.act = b.dataset.act2; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-ind]").forEach(b => b.addEventListener("click", () => { r.ind = b.dataset.ind; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-pre]").forEach(b => b.addEventListener("click", () => { r.pre = b.dataset.pre; sfx("tick"); renderRun(); }));
      const as = panel.querySelector(".et-assist"); if (as) as.addEventListener("change", () => { r.assist = as.checked; });
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b, say)));
      const tap = panel.querySelector(".et-tap");
      if (tap) { tap.addEventListener("click", () => tapBreath(say)); tap.focus({ preventScroll: true }); }
    }
    function advance(r, say, m, good) { r.step++; sfx("ok"); renderRun(); say(m, good); }
    function act(a, el, say) {
      const r = run;
      if (r.kind === "rate") {
        if (a === "settle") { if (!safety(el, L("Goggles first: they are part of the routine in every practical.", "Primero las gafas: forman parte de la rutina en toda práctica."))) return; B.rate(r.p === 0 ? .25 : .27); advance(r, say, L("The volunteer sits quietly and the breathing settles to a steady, resting rate.", "El voluntario se sienta en silencio y la respiración se calma a un ritmo estable de reposo."), true); return; }
        if (a === "rest1") { advance(r, say, L("A minute of rest brings the breathing rate back down, so this run starts fairly.", "Un minuto de descanso baja otra vez el ritmo respiratorio, así que este ensayo empieza de forma justa."), true); return; }
        if (a === "norest") { r.flags.push({ k: "rest", t: L("no rest after the previous jog", "sin descansar tras la carrera anterior") }); advance(r, say, L("Without a rest the breathing rate is still raised from the last jog, so the starting point is not the same.", "Sin descanso el ritmo respiratorio sigue alto por la carrera anterior, así que el punto de partida no es el mismo."), false); return; }
        if (a === "jog1" || a === "jog3") {
          if (!safety(el, L("Goggles first: they are part of the routine in every practical.", "Primero las gafas: forman parte de la rutina en toda práctica."))) return;
          if (a === "jog3") r.flags.push({ k: "time", t: L("jogged for three minutes, not one", "corrió tres minutos, no uno") });
          r.busy = true; B.act("jog"); B.rate(.8); const total = a === "jog3" ? 3 : 1, T0 = performance.now(); renderRun(); B.act("jog"); say(L("Jogging on the spot…", "Corriendo en el sitio…"), true);
          const dur = reducedMs(a === "jog3" ? 7000 : 3000); let tt = 0;
          runTimer = setInterval(() => { tt += TICK; const f = Math.min(1, tt / dur); B.clock(mmss(f * total * 60), true); if (f >= 1) { clearInterval(runTimer); B.act("rest"); r.busy = false; r.step++; sfx("ok"); renderRun(); say(a === "jog3" ? L("Three minutes is longer than the other runs, so this will not be a fair comparison.", "Tres minutos es más que en los demás ensayos, así que no será una comparación justa.") : L("One minute of jogging done. The volunteer is breathing hard: start counting now.", "Un minuto de carrera hecho. El voluntario respira con fuerza: empieza a contar ya."), a !== "jog3"); } }, TICK); return;
        }
        if (a === "count") { const tr = trueRate(r); r.tr = tr; r.counting = true; r.taps = 0; r.el = 0; r.last = performance.now(); B.rate(tr / 60 * SPEED); B.act("rest"); renderRun(); say(L("Counting! Press Count a breath each time the chest rises.", "¡Contando! Pulsa Contar una respiración cada vez que el pecho sube."), true);
          countTimer = setInterval(() => { const now = performance.now(), dtm = Math.min(2000, now - r.last) / 1000; r.last = now; r.el += dtm * SPEED; B.clock(mmss(Math.min(60, r.el)), false); if (r.assist) { r.taps = Math.floor(Math.min(60, r.el) / 60 * r.tr); const c = panel.querySelector(".et-cnt"); if (c) c.textContent = r.taps; }
            if (r.el >= 60) { clearInterval(countTimer); r.counting = false; finishRate(say); } }, TICK); return; }
      } else {
        if (a === "fill2" || a === "fillu") { if (!safety(el, L("Goggles first: limewater and indicator can irritate eyes.", "Primero las gafas: el agua de cal y el indicador pueden irritar los ojos."))) return; if (a === "fillu") r.flags.push({ k: "vol", t: L("unequal volumes of indicator in flasks A and B", "volúmenes de indicador distintos en los matraces A y B") }); B.fill(r.ind); advance(r, say, a === "fill2" ? L("Equal volumes of indicator in both flasks, so the two can be compared fairly.", "Volúmenes iguales de indicador en ambos matraces, así que se pueden comparar con justicia.") : L("Unequal volumes: the colour in B will take longer to change, which is not a fair comparison with A.", "Volúmenes distintos: el color de B tardará más en cambiar, lo que no es una comparación justa con A."), a === "fill2"); return; }
        if (a === "conn" || a === "connbad") { if (a === "connbad") r.flags.push({ k: "conn", t: L("breathed in and out through the same flask, so A was not a control for the air breathed in", "se inspiró y espiró por el mismo matraz, así que A no fue control del aire inspirado") }); advance(r, say, a === "conn" ? L("Breathing in through A and out through B: A tests the air going in, B the air coming out.", "Inspirando por A y espirando por B: A prueba el aire que entra y B el aire que sale.") : L("Breathing in and out through the same flask mixes the two airs, so flask A no longer checks the air breathed in.", "Inspirar y espirar por el mismo matraz mezcla los dos aires, así que el matraz A ya no comprueba el aire inspirado."), a === "conn"); return; }
        if (a === "jogf") { r.busy = true; B.act("jog"); B.rate(.8); renderRun(); B.act("jog"); say(L("Jogging on the spot for one minute…", "Corriendo en el sitio un minuto…"), true); let tt = 0; const dur = reducedMs(3000);
          runTimer = setInterval(() => { tt += TICK; B.clock(mmss(Math.min(1, tt / dur) * 60), true); if (tt >= dur) { clearInterval(runTimer); B.act("rest"); r.busy = false; r.step++; sfx("ok"); renderRun(); say(L("One minute of jogging done and the volunteer is breathing hard. Start breathing through the flasks.", "Un minuto de carrera hecho y el voluntario respira con fuerza. Empieza a respirar por los matraces."), true); } }, TICK); return; }
        if (a === "go") { r.need = breathsNeeded(r); r.counting = true; r.taps = 0; B.zone("flasks"); renderRun(); say(L("Press the button for each breath: in through A, out through B.", "Pulsa el botón en cada respiración: inspirar por A, espirar por B."), true); return; }
      }
    }
    function tapBreath(say) {
      const r = run; if (!r || !r.counting) return;
      if (r.kind === "rate") { r.taps++; sfx("tick"); const c = panel.querySelector(".et-cnt"); if (c) c.textContent = r.taps; return; }
      r.taps++; B.breathe("A"); B.breathe("B"); sfx("pop"); const f = Math.min(1, r.taps / r.need); B.mix(r.ind, f); const c = panel.querySelector(".et-cnt"); if (c) c.textContent = r.taps;
      if (r.taps >= r.need) { r.counting = false; finishFlask(say); }
    }
    function finishRate(say) {
      const r = run, P = PEOPLE[r.p]; r.done = true; const tr = r.tr, val = r.assist ? tr : r.taps; B.rate(tr / 60 * 1);
      if (!r.assist && Math.abs(r.taps - tr) > 3) r.flags.push({ k: "count", t: L(`miscounted: ${r.taps} counted, about ${tr} breaths in the minute`, `recuento erróneo: ${r.taps} contadas, unas ${tr} respiraciones en el minuto`) });
      const ok = !r.flags.length, rep = st.runs.filter(x => x.kind === "rate" && x.p === r.p && x.act === r.act).length + 1, cond = `${P.n}, ${ACT()[r.act]}`;
      st.runs.push({ kind: "rate", p: r.p, act: r.act, rep, cond, fair: ok, val, res: `${val} ${L("breaths per minute", "respiraciones por minuto")}` });
      sim.recordTrial({ exp: L("Breathing rate", "Ritmo respiratorio"), cond, rep, res: `${val} ${L("breaths per minute", "respiraciones por minuto")}`, notes: ok ? L("fair test", "prueba justa") : r.flags.map(f => f.t).join("; ") });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses", st.lapses);
      B.burstPerson(ok ? (r.act === "jog" ? 0xff7a3c : 0x6fd6ff) : 0xff8a3d);
      let m = r.act === "rest" ? L(`${P.n} took ${val} breaths in the minute at rest: a steady, resting breathing rate.`, `${P.n} hizo ${val} respiraciones en el minuto en reposo: un ritmo respiratorio estable.`) : L(`${P.n} took ${val} breaths in the minute after jogging: the muscles are respiring faster, needing more oxygen and making more carbon dioxide, so the breathing rate is higher.`, `${P.n} hizo ${val} respiraciones en el minuto tras correr: los músculos respiran más rápido, necesitan más oxígeno y producen más dióxido de carbono, así que el ritmo respiratorio es mayor.`);
      if (!ok) m += L(` Method warning: ${r.flags.map(f => f.t).join(", ")}. This run is not a fair test and is not used in your conclusions.`, ` Aviso de método: ${r.flags.map(f => f.t).join(", ")}. Este ensayo no es una prueba justa y no se usa en tus conclusiones.`);
      afterRun(say, m, ok);
    }
    function finishFlask(say) {
      const r = run; r.done = true; const ok = !r.flags.length, rep = st.runs.filter(x => x.kind === "flask" && x.ind === r.ind && x.pre === r.pre).length + 1, cond = `${IND()[r.ind]}, ${ACT()[r.pre]}`;
      const col = r.ind === "hc" ? L("yellow", "amarillo") : L("cloudy", "turbio");
      st.runs.push({ kind: "flask", ind: r.ind, pre: r.pre, rep, cond, fair: ok, val: r.taps, res: `${r.taps} ${L("breaths", "respiraciones")}` });
      sim.recordTrial({ exp: L("Breaths to change", "Respiraciones hasta el cambio"), cond, rep, res: `${r.taps} ${L("breaths until flask B turned", "respiraciones hasta que B se volvió")} ${col}`, notes: ok ? L("fair test", "prueba justa") : r.flags.map(f => f.t).join("; ") });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses", st.lapses);
      B.burst(r.ind === "hc" ? COL.yellow : COL.milky);
      let m = L(`Flask B turned ${col} after ${r.taps} breaths while flask A stayed the same: breathed-out air holds much more carbon dioxide than air from the room.`, `El matraz B se volvió ${col} tras ${r.taps} respiraciones mientras el matraz A no cambió: el aire espirado tiene mucho más dióxido de carbono que el aire de la sala.`);
      if (r.pre === "jog") m += " " + L("After jogging it took fewer breaths because the muscles were making more carbon dioxide.", "Tras correr hicieron falta menos respiraciones porque los músculos producían más dióxido de carbono.");
      if (!ok) m += L(` Method warning: ${r.flags.map(f => f.t).join(", ")}. This run is not a fair test and is not used in your conclusions.`, ` Aviso de método: ${r.flags.map(f => f.t).join(", ")}. Este ensayo no es una prueba justa y no se usa en tus conclusiones.`);
      afterRun(say, m, ok);
    }
    function afterRun(say, m, ok) {
      renderRun(); say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (st.runs.length === 1) sim.award("do-first", L("First Reading", "Primera lectura"));
      if (rateDone()) sim.award("do-rate", L("Mean Machine", "Máquina de medias"));
      if (flaskDone()) sim.award("do-flask", L("Carbon Dioxide Detective", "Detective del dióxido de carbono"));
      sim.saveState(); grid(); hud(); check();
      const again = document.createElement("div"); again.className = "cc-row"; again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Start another run", "Empezar otro ensayo")}</button>`;
      again.firstChild.addEventListener("click", () => { run = newRun(run.kind); renderRun(); }); panel.querySelector(".cc-fb").after(again);
      panel.querySelectorAll("[data-act],[data-kind],[data-p],[data-act2],[data-ind],[data-pre],.et-assist").forEach(x => x.disabled = true);
    }
    document.addEventListener("keydown", e => { if (e.code === "Space" && run && run.counting && st.tab === "run" && !(e.target && /^(BUTTON|INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) && !run.assist) { e.preventDefault(); tapBreath(msg => { const fb = panel.querySelector(".cc-fb"); if (fb) fb.textContent = msg; }); } });

    /* ---- Graphs ---- */
    function barChart(cv, cats, ymax, ylab, show) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 64, mb = 66, mt = 18, mr = 16, Y = v => H - mb - v / ymax * (H - mb - mt);
      g.fillStyle = "#10230f"; g.fillRect(0, 0, W, H); g.font = "12px sans-serif"; g.textAlign = "right"; g.lineWidth = 1;
      for (let k = 0; k <= 4; k++) { const v = ymax / 4 * k; g.strokeStyle = "rgba(255,255,255,.12)"; g.beginPath(); g.moveTo(ml, Y(v)); g.lineTo(W - mr, Y(v)); g.stroke(); g.fillStyle = "#d9f0c8"; g.fillText(String(Math.round(v)), ml - 6, Y(v) + 4); }
      g.strokeStyle = "#f2ffe8"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      const bw = (W - ml - mr) / Math.max(1, cats.length);
      cats.forEach((c, i) => { const x = ml + i * bw + bw * .2; g.fillStyle = "#e7f6d9"; g.font = "12px sans-serif"; g.textAlign = "center"; c.label.split("|").forEach((ln, k) => g.fillText(ln, x + bw * .3, H - mb + 18 + k * 15)); if (!show || c.val == null) return; g.fillStyle = c.color; g.fillRect(x, Y(c.val), bw * .6, H - mb - Y(c.val)); g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(x, Y(c.val), bw * .6, H - mb - Y(c.val)); g.fillStyle = "#fff"; g.font = "bold 13px sans-serif"; g.fillText(c.val.toFixed(1), x + bw * .3, Y(c.val) - 6); });
      g.save(); g.fillStyle = "#f2ffe8"; g.font = "bold 12px sans-serif"; g.translate(14, (H - mb) / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText(ylab, 0, 0); g.restore();
    }
    function rateCats() { const out = []; PEOPLE.forEach((P, p) => { for (const a of ["rest", "jog"]) { const v = mean(rateRuns().filter(r => r.p === p && r.act === a).map(r => r.val)); if (v != null) out.push({ label: `${P.n}|${a === "rest" ? L("rest", "reposo") : L("jogging", "correr")}`, val: v, color: a === "rest" ? "#4aa8ff" : "#ff7a3c" }); } }); return out; }
    function flaskCats() { const out = []; for (const k of ["hc", "lime"]) for (const a of ["rest", "jog"]) { const v = mean(flaskRuns().filter(r => r.ind === k && r.pre === a).map(r => r.val)); if (v != null) out.push({ label: `${k === "hc" ? L("indicator", "indicador") : L("limewater", "agua de cal")}|${a === "rest" ? L("at rest", "en reposo") : L("after jog", "tras correr")}`, val: v, color: a === "rest" ? "#4aa8ff" : "#ff7a3c" }); } return out; }
    function renderGraph(keepMsg) {
      B.zone("whole");
      const haveR = rateRuns().some(r => r.act === "rest") && rateRuns().some(r => r.act === "jog"), haveF = flaskDone();
      const ev = (key, qq, opts) => `<p class="cc-q">${qq}</p><div class="cc-steps">${opts.map(o => `<button type="button" class="cc-chip${st[key] && o[1] === "a" ? " is-on" : ""}" data-${key}="${o[1]}" ${st[key] ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>`;
      panel.innerHTML = `<h3 class="cc-h">${L("Graphs: breathing rate and breaths to change", "Gráficas: ritmo respiratorio y respiraciones hasta el cambio")}</h3>
        <p class="cc-sub">${haveR && haveF ? L("Plot each graph from your fair runs. Each bar is the mean of your repeats.", "Dibuja cada gráfica con tus ensayos justos. Cada barra es la media de tus repeticiones.") : L("Run fair tests at rest and after jogging for both stations first.", "Haz antes pruebas justas en reposo y tras correr en las dos estaciones.")}</p>
        <div class="cc-steps"><button type="button" class="cc-chip${st.plot.rate ? " is-on" : ""}" data-pd="rate" ${haveR && !st.plot.rate ? "" : "disabled"}>${L("Plot breathing rate", "Dibujar ritmo respiratorio")}</button><button type="button" class="cc-chip${st.plot.flask ? " is-on" : ""}" data-pd="flask" ${haveF && !st.plot.flask ? "" : "disabled"}>${L("Plot breaths to change", "Dibujar respiraciones hasta el cambio")}</button></div>
        <canvas class="et-graph" data-g="r" width="640" height="300" aria-label="${L("Bar chart of mean breathing rate at rest and after jogging", "Gráfica de barras del ritmo respiratorio medio en reposo y tras correr")}"></canvas>
        <canvas class="et-graph" data-g="f" width="640" height="300" aria-label="${L("Bar chart of the breaths needed to change flask B at rest and after jogging", "Gráfica de barras de las respiraciones necesarias para cambiar el matraz B en reposo y tras correr")}"></canvas>
        <p class="cc-q">${L("Which condition changed flask B in the FEWEST breaths?", "¿Qué condición cambió el matraz B con MENOS respiraciones?")}</p>
        <div class="cc-steps">${["rest", "jog"].map(m => `<button type="button" class="cc-chip${st.rank === m ? " is-on" : ""}" data-rk="${m}" ${st.rank ? "disabled" : ""}>${m === "rest" ? L("At rest", "En reposo") : L("After jogging", "Tras correr")}</button>`).join("")}</div>
        ${ev("ev1", L("Evaluate: what did flask A show?", "Evalúa: ¿qué mostró el matraz A?"), [[L("That air from the room has very little carbon dioxide, so it acts as a comparison for the air breathed out", "Que el aire de la sala tiene muy poco dióxido de carbono, así que sirve de comparación con el aire espirado"), "a"], [L("That breathing in makes the indicator change faster than breathing out does in flask B", "Que inspirar cambia el indicador más rápido que espirar en el matraz B"), "b"], [L("That the apparatus gives out carbon dioxide itself whenever the tubes are joined to flasks", "Que el aparato desprende dióxido de carbono por sí mismo al unir los tubos a los matraces"), "c"], [L("That the volunteer must have been breathing more slowly during the run with flask A", "Que el voluntario debió de respirar más despacio durante el ensayo con el matraz A"), "d"]])}
        ${ev("ev2", L("Why is the same volunteer used in every run?", "¿Por qué se usa el mismo voluntario en todos los ensayos?"), [[L("Age, sex and fitness affect breathing rate, so they are controlled and only exercise changes", "La edad, el sexo y la forma física afectan al ritmo respiratorio, así que se controlan y solo cambia el ejercicio"), "a"], [L("A different volunteer each time would make the breathing rate lower, so the data would be smaller", "Un voluntario distinto cada vez bajaría el ritmo respiratorio, así que los datos serían más pequeños"), "b"], [L("The same volunteer cannot get tired, so the breathing rate after jogging stays about the same", "El mismo voluntario no se cansa, así que el ritmo respiratorio tras correr se mantiene parecido"), "c"], [L("The investigation only works if one person breathes through both of the flasks at once", "La investigación solo funciona si una persona respira por los dos matraces a la vez"), "d"]])}
        ${ev("ev3", L("Why is a rest taken between jogging runs?", "¿Por qué se descansa entre carreras?"), [[L("So the breathing rate returns to its resting value and every run starts from the same point", "Para que el ritmo respiratorio vuelva al de reposo y cada ensayo empiece desde el mismo punto"), "a"], [L("So the volunteer can cool down and the temperature of the room can be changed again", "Para que el voluntario se enfríe y se pueda volver a cambiar la temperatura de la sala"), "b"], [L("So the mean can be worked out before the following run begins on the next volunteer", "Para poder calcular la media antes de que empiece el siguiente ensayo con otro voluntario"), "c"], [L("So the muscles can respire anaerobically and produce a larger amount of carbon dioxide", "Para que los músculos respiren sin oxígeno y produzcan una mayor cantidad de dióxido de carbono"), "d"]])}
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb");
      barChart(panel.querySelector("[data-g=r]"), rateCats(), 40, L("breaths per minute", "respiraciones por minuto"), st.plot.rate);
      barChart(panel.querySelector("[data-g=f]"), flaskCats(), 20, L("breaths until change", "respiraciones hasta el cambio"), st.plot.flask);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plot[b.dataset.pd] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderGraph(); hud(); check(); }));
      panel.querySelectorAll("[data-rk]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.rk === "jog") { st.rank = "jog"; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes. After jogging the muscles make more carbon dioxide, so flask B changed in fewer breaths.", "Sí. Tras correr los músculos producen más dióxido de carbono, así que el matraz B cambió con menos respiraciones.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Compare the two bars on your second graph: which one is shorter?", "Compara las dos barras de tu segunda gráfica: ¿cuál es más corta?"); }
      }));
      const wireEv = (key, msg, hint) => panel.querySelectorAll(`[data-${key}]`).forEach(b => b.addEventListener("click", () => {
        if (b.dataset[key] === "a") { st[key] = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(msg); hud(); check(); } else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = hint; }
      }));
      wireEv("ev1", L("Yes: flask A tests the air breathed in. It stays almost unchanged because room air has about 0.04% carbon dioxide, while breathed-out air has about 4%.", "Sí: el matraz A prueba el aire inspirado. Casi no cambia porque el aire de la sala tiene un 0,04 % de dióxido de carbono y el aire espirado un 4 %."), L("Think about which air goes through flask A.", "Piensa qué aire pasa por el matraz A."));
      wireEv("ev2", L("Yes: age, sex and fitness all affect breathing rate. Using the same volunteer controls them, so any difference is due to the exercise.", "Sí: la edad, el sexo y la forma física afectan al ritmo respiratorio. Usar el mismo voluntario los controla, así que cualquier diferencia se debe al ejercicio."), L("Which variables does using one volunteer keep the same?", "¿Qué variables mantiene iguales usar un solo voluntario?"));
      wireEv("ev3", L("Yes: without a rest the breathing rate is still raised, so the next run would not start from the same point.", "Sí: sin descanso el ritmo respiratorio sigue alto, así que el siguiente ensayo no empezaría desde el mismo punto."), L("What would the breathing rate be at the start of a run with no rest?", "¿Cuál sería el ritmo respiratorio al empezar un ensayo sin descanso?"));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("Which gas do muscle cells use in aerobic respiration?", "¿Qué gas usan las células musculares en la respiración aeróbica?"), o: [L("Oxygen", "Oxígeno"), L("Nitrogen", "Nitrógeno"), L("Hydrogen", "Hidrógeno"), L("Methane", "Metano")], a: 0, e: L("Aerobic respiration uses oxygen and glucose and releases carbon dioxide, water and energy.", "La respiración aeróbica usa oxígeno y glucosa y libera dióxido de carbono, agua y energía.") },
      { q: L("Which gas turns limewater cloudy?", "¿Qué gas enturbia el agua de cal?"), o: [L("Carbon dioxide", "Dióxido de carbono"), L("Oxygen", "Oxígeno"), L("Nitrogen", "Nitrógeno"), L("Water vapour", "Vapor de agua")], a: 0, e: L("Carbon dioxide reacts with limewater to make calcium carbonate, which makes it cloudy.", "El dióxido de carbono reacciona con el agua de cal y forma carbonato de calcio, que la enturbia.") },
      { q: L("In what units is breathing rate usually measured?", "¿En qué unidades se mide normalmente el ritmo respiratorio?"), o: [L("Breaths per minute", "Respiraciones por minuto"), L("Litres per breath", "Litros por respiración"), L("Beats per minute", "Latidos por minuto"), L("Metres per second", "Metros por segundo")], a: 0, e: L("Breathing rate is the number of breaths taken in one minute.", "El ritmo respiratorio es el número de respiraciones en un minuto.") },
      { q: L("Why does a person's breathing rate stay high for a short time after they stop exercising?", "¿Por qué el ritmo respiratorio de una persona sigue alto un rato tras dejar de hacer ejercicio?"), o: [L("The body is still removing extra carbon dioxide and restoring oxygen", "El cuerpo sigue eliminando el dióxido de carbono sobrante y recuperando oxígeno"), L("The lungs have shrunk and need time to fill with air again", "Los pulmones se han encogido y necesitan tiempo para llenarse de aire otra vez"), L("The heart has stopped and breathing has to do its job for a while", "El corazón se ha parado y la respiración tiene que hacer su trabajo un rato"), L("The muscles stop respiring completely and the blood becomes more acidic", "Los músculos dejan de respirar del todo y la sangre se vuelve más ácida")], a: 0, e: L("Muscles are still respiring faster for a while, so extra carbon dioxide must be removed and oxygen taken in.", "Los músculos siguen respirando más rápido un rato, así que hay que eliminar el dióxido de carbono sobrante y tomar oxígeno.") },
      { q: L("What is the purpose of flask A in the breathing-out apparatus?", "¿Para qué sirve el matraz A en el aparato de espiración?"), o: [L("It tests the air breathed in, so it can be compared with the air breathed out", "Prueba el aire inspirado, para compararlo con el aire espirado"), L("It stores the air breathed out so that it can be measured later on", "Guarda el aire espirado para poder medirlo más tarde"), L("It adds extra carbon dioxide to the air that the volunteer breathes in", "Añade dióxido de carbono extra al aire que inspira el voluntario"), L("It cools the air that has been breathed out before it reaches flask B", "Enfría el aire espirado antes de que llegue al matraz B")], a: 0, e: L("Air breathed in through flask A shows how little carbon dioxide is in room air, giving a comparison for flask B.", "El aire que se inspira por el matraz A muestra lo poco dióxido de carbono que hay en el aire de la sala, y sirve de comparación con el matraz B.") },
      { q: L("About what percentage of breathed-out air is carbon dioxide?", "¿Qué porcentaje aproximado del aire espirado es dióxido de carbono?"), o: [L("4%", "4 %"), L("0.04%", "0,04 %"), L("21%", "21 %"), L("78%", "78 %")], a: 0, e: L("Breathed-out air is about 4% carbon dioxide, around 100 times more than air from the room (0.04%).", "El aire espirado tiene un 4 % de dióxido de carbono, unas 100 veces más que el aire de la sala (0,04 %).") },
      { q: L("Which change would make the breathing rate data MORE reliable?", "¿Qué cambio haría los datos del ritmo respiratorio MÁS fiables?"), o: [L("Repeat each count several times and calculate a mean", "Repetir cada recuento varias veces y calcular la media"), L("Count the breaths for only thirty seconds each time", "Contar las respiraciones solo durante treinta segundos cada vez"), L("Let the volunteer choose a different exercise each run", "Dejar que el voluntario elija un ejercicio distinto en cada ensayo"), L("Use a different volunteer for the run after exercise", "Usar un voluntario distinto en el ensayo tras el ejercicio")], a: 0, e: L("Repeating and averaging reduces the effect of chance errors, which improves reliability.", "Repetir y promediar reduce el efecto de los errores del azar, lo que mejora la fiabilidad.") },
      { q: L("Which of these would make the investigation an UNFAIR test?", "¿Cuál de estas cosas haría la investigación una prueba INJUSTA?"), o: [L("Jogging for one minute in one run and three minutes in another", "Correr un minuto en un ensayo y tres minutos en otro"), L("Using the same volunteer for every one of the runs", "Usar el mismo voluntario en todos los ensayos"), L("Counting the breaths with a stopwatch in each of the runs", "Contar las respiraciones con un cronómetro en cada ensayo"), L("Keeping the room at the same temperature for the whole practical", "Mantener la sala a la misma temperatura durante toda la práctica")], a: 0, e: L("The time spent exercising is a control variable: if it changes, you cannot tell what caused the difference.", "El tiempo de ejercicio es una variable de control: si cambia, no se sabe qué causó la diferencia.") },
      { q: L("What happens when you breathe in?", "¿Qué ocurre cuando inspiras?"), o: [L("The diaphragm contracts and flattens, and the ribs move up and out", "El diafragma se contrae y se aplana, y las costillas suben y salen"), L("The diaphragm relaxes and moves up, and the ribs move down and in", "El diafragma se relaja y sube, y las costillas bajan y entran"), L("The lungs push themselves open and pull air in through the trachea", "Los pulmones se abren solos y tiran del aire por la tráquea"), L("The diaphragm contracts and the ribs move down so the chest gets smaller", "El diafragma se contrae y las costillas bajan, así que el pecho se hace más pequeño")], a: 0, e: L("Breathing in: the diaphragm contracts and flattens, the ribs move up and out, the chest volume increases and air is drawn in.", "Al inspirar: el diafragma se contrae y se aplana, las costillas suben y salen, el volumen del pecho aumenta y entra aire.") },
      { q: L("Which word equation shows aerobic respiration?", "¿Qué ecuación en palabras muestra la respiración aeróbica?"), o: [L("glucose + oxygen → carbon dioxide + water (+ energy)", "glucosa + oxígeno → dióxido de carbono + agua (+ energía)"), L("carbon dioxide + water → glucose + oxygen (using light)", "dióxido de carbono + agua → glucosa + oxígeno (con luz)"), L("glucose + carbon dioxide → oxygen + water (+ energy)", "glucosa + dióxido de carbono → oxígeno + agua (+ energía)"), L("oxygen + water → glucose + carbon dioxide (using light)", "oxígeno + agua → glucosa + dióxido de carbono (con luz)")], a: 0, e: L("Aerobic respiration: glucose + oxygen → carbon dioxide + water, releasing energy.", "Respiración aeróbica: glucosa + oxígeno → dióxido de carbono + agua, liberando energía.") },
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
      const all = rateDone() && flaskDone() && st.plot.rate && st.plot.flask && st.rank && st.ev1 && st.ev2 && st.ev3;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#d9f0c8">${L("The bonus game unlocks when you have three fair rest and three fair jogging counts for one volunteer, fair flask runs at rest and after jogging, both graphs and the three evaluation questions.", "El juego extra se desbloquea con tres recuentos justos en reposo y tres tras correr de un voluntario, ensayos justos con matraces en reposo y tras correr, las dos gráficas y las tres preguntas de evaluación.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🏃</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You have fair breathing-rate counts at rest and after jogging, flask runs at rest and after jogging, both graphs and the evaluation. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Tienes recuentos justos del ritmo respiratorio en reposo y tras correr, ensayos con matraces en reposo y tras correr, las dos gráficas y la evaluación. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Breath Expert", "Experto en respiración")); burstAt(fin.firstElementChild, "#f4d23a", 26); }
      sim.setScienceMethod({
        observation: L("A chest X-ray shows air-filled lungs inside a rib cage, and a jogger's muscles are clearly working hard, so breathing may change when the body is more active.", "Una radiografía muestra pulmones llenos de aire dentro de la caja torácica y los músculos de una persona corriendo trabajan claramente, así que la respiración puede cambiar cuando el cuerpo está más activo."),
        question: L("How does exercise change a person's breathing rate and the carbon dioxide they breathe out?", "¿Cómo cambia el ejercicio el ritmo respiratorio de una persona y el dióxido de carbono que espira?"),
        hypothesis: L("If a person exercises, then their breathing rate will increase and they will breathe out more carbon dioxide, because their muscles respire faster and need more oxygen.", "Si una persona hace ejercicio, entonces su ritmo respiratorio aumentará y espirará más dióxido de carbono, porque sus músculos respiran más rápido y necesitan más oxígeno."),
        variables: L("Independent = rest or jogging. Dependent = breaths per minute, and the number of breaths for flask B to change colour. Controlled = time spent exercising, type of exercise, the volunteer (age, sex, fitness), room temperature, food and drink beforehand, and the volume of indicator. Flask A is the comparison for air breathed in.", "Independiente = reposo o correr. Dependiente = respiraciones por minuto y número de respiraciones hasta que el matraz B cambia de color. Controladas = tiempo de ejercicio, tipo de ejercicio, el voluntario (edad, sexo, forma física), temperatura de la sala, comida y bebida previas y volumen de indicador. El matraz A es la comparación del aire inspirado."),
        results: L("See the results table and the Investigation Record: the breaths per minute for each volunteer at rest and after jogging, and the breaths needed to change flask B, each with a note of whether the run was a fair test.", "Ver la tabla de resultados y el Registro: las respiraciones por minuto de cada voluntario en reposo y tras correr, y las respiraciones necesarias para cambiar el matraz B, cada una con una nota de si el ensayo fue justo."),
        analysis: L("Breathing rate was higher after jogging than at rest for every volunteer, and flask B changed in fewer breaths after jogging, while flask A stayed almost unchanged.", "El ritmo respiratorio fue mayor tras correr que en reposo en todos los voluntarios y el matraz B cambió con menos respiraciones tras correr, mientras el matraz A casi no cambió."),
        conclusion: L("Exercise increases breathing rate because working muscles respire faster, needing more oxygen and making more carbon dioxide; breathed-out air contains much more carbon dioxide than air breathed in. The hypothesis was supported.", "El ejercicio aumenta el ritmo respiratorio porque los músculos que trabajan respiran más rápido, necesitan más oxígeno y producen más dióxido de carbono; el aire espirado contiene mucho más dióxido de carbono que el inspirado. La hipótesis se apoyó."),
        reflection: L("Counting three times and finding a mean, controlling the exercise time and resting between runs made the data more reliable. A sensor or a data logger would count breaths more accurately than counting by eye.", "Contar tres veces y calcular la media, controlar el tiempo de ejercicio y descansar entre ensayos hizo los datos más fiables. Un sensor o un registrador de datos contaría las respiraciones con más precisión que contarlas a ojo."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }

    hud(); grid(); render(); check();
  },
};

function reducedMs(ms) { return document.documentElement.getAttribute("data-reduced-motion") === "on" ? 600 : ms; }

function BONUS() {
  return [
    { q: L("What is breathing rate?", "¿Qué es el ritmo respiratorio?"), options: [L("Breaths per minute", "Respiraciones por minuto"), L("Litres of air per breath", "Litros de aire por respiración"), L("Heartbeats per minute", "Latidos por minuto")], answer: 0, hook: L("Count the breaths in one minute.", "Cuenta las respiraciones en un minuto.") },
    { q: L("Exercise makes breathing rate...", "El ejercicio hace que el ritmo respiratorio..."), options: [L("increase", "aumente"), L("decrease", "disminuya"), L("stay exactly the same", "se quede igual")], answer: 0, hook: L("Muscles need more oxygen, so you breathe faster.", "Los músculos necesitan más oxígeno, así que respiras más rápido.") },
    { q: L("Which gas turns limewater cloudy?", "¿Qué gas enturbia el agua de cal?"), options: [L("Carbon dioxide", "Dióxido de carbono"), L("Oxygen", "Oxígeno"), L("Nitrogen", "Nitrógeno")], answer: 0, hook: L("Carbon dioxide makes limewater milky.", "El dióxido de carbono vuelve lechosa el agua de cal.") },
    { q: L("Why is the breathing rate counted three times?", "¿Por qué se cuenta el ritmo respiratorio tres veces?"), options: [L("To find a reliable mean", "Para obtener una media fiable"), L("To tire the volunteer", "Para cansar al voluntario"), L("To change the variable", "Para cambiar la variable")], answer: 0, hook: L("Repeating makes the data more reliable.", "Repetir hace los datos más fiables.") },
    { q: L("Breathed-out air has about how much carbon dioxide?", "¿Cuánto dióxido de carbono tiene aproximadamente el aire espirado?"), options: [L("4%", "4 %"), L("0.04%", "0,04 %"), L("21%", "21 %")], answer: 0, hook: L("About 100 times more than room air.", "Unas 100 veces más que el aire de la sala.") },
    { q: L("Which muscle flattens when you breathe in?", "¿Qué músculo se aplana cuando inspiras?"), options: [L("The diaphragm", "El diafragma"), L("The heart", "El corazón"), L("The biceps", "El bíceps")], answer: 0, hook: L("Diaphragm down, ribs up and out.", "Diafragma abajo, costillas arriba y afuera.") },
    { type: "order", topic: L("The breathing-rate method", "El método del ritmo respiratorio"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Sit quietly so the breathing settles", "Sentarse en silencio para que la respiración se calme"), L("Count the breaths for one minute", "Contar las respiraciones durante un minuto"), L("Jog on the spot for one minute", "Correr en el sitio un minuto"), L("Count the breaths again for one minute", "Contar otra vez las respiraciones durante un minuto")], hook: L("Rest, count, jog, count again.", "Reposo, contar, correr, contar otra vez.") },
    { type: "match", topic: L("Match the idea", "Relaciona la idea"), q: L("What goes with {a}?", "¿Qué va con {a}?"), pairs: [[L("flask A", "matraz A"), L("air breathed in", "aire inspirado")], [L("flask B", "matraz B"), L("air breathed out", "aire espirado")], [L("limewater", "agua de cal"), L("turns cloudy", "se enturbia")], [L("hydrogencarbonate indicator", "indicador de hidrogenocarbonato"), L("turns yellow", "se vuelve amarillo")]], hook: L("Breathed-out air has far more carbon dioxide.", "El aire espirado tiene mucho más dióxido de carbono.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
