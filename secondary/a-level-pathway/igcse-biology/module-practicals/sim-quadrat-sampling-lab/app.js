/* Core Practical 12: Quadrat Sampling Lab (Pearson Edexcel IGCSE Biology, Paper 2: the organism in the environment, investigating population sizes).
   A 3D school playing field. The student marks out a 10 m x 10 m area, uses random coordinates to place a 1 m quadrat ten times, counts the daisies in each one,
   works out the mean per quadrat and estimates the population, at a sunny location A and a shaded location B. Every count is a true count of the daisies in the scene.
   Timers use setInterval, never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench, countIn, totalDaisies, AREA } from "./bench.js?v=2";

const RANKS = [[0, () => L("Field Helper", "Ayudante de campo")], [120, () => L("Young Ecologist", "Joven ecólogo")], [300, () => L("Survey Expert", "Experto en muestreo")], [520, () => L("Head Ecologist", "Ecólogo jefe")]];
const MAXXP = 900, QN = 10, PLOT = AREA * AREA;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const LOCN = () => ({ A: L("Location A: open and sunny", "Zona A: abierta y soleada"), B: L("Location B: shaded under trees", "Zona B: a la sombra de los árboles") });
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const r1 = v => Math.round(v * 10) / 10;

const TERMS = [
  ["quadrat", L("The quadrat", "El cuadrante"), L("A square frame, usually 1 m by 1 m, laid on the ground. You count the organisms inside it. The 10 x 10 grid of wires splits it into 100 small squares.", "Un marco cuadrado, normalmente de 1 m por 1 m, que se coloca en el suelo. Cuentas los organismos que hay dentro. La cuadrícula de 10 x 10 hilos lo divide en 100 cuadrados pequeños.")],
  ["daisies", L("Random sampling", "Muestreo aleatorio"), L("Daisies grow in clumps. If you choose your own spots you will pick the busy patches. Random coordinates give every part of the area an equal chance, so there is no bias.", "Las margaritas crecen en grupos. Si eliges tú los puntos, elegirás las zonas con más flores. Las coordenadas al azar dan a cada parte la misma oportunidad, así que no hay sesgo.")],
  ["daisies", L("Estimating a population", "Estimar una población"), L("Count the mean number per quadrat, then multiply by how many quadrat-areas fit in the whole area. 4 per m² in 100 m² is about 400 daisies.", "Calcula la media por cuadrante y multiplícala por cuántas veces cabe el cuadrante en toda el área. 4 por m² en 100 m² son unas 400 margaritas.")],
];
const NOTICE = [
  { p: "quadrat", x: .55, y: .57, t: () => L("This red and white frame is a quadrat. It marks out a fixed area of ground, so counts from different places can be compared fairly.", "Este marco rojo y blanco es un cuadrante. Marca una superficie fija de suelo, así que los recuentos de distintos sitios se pueden comparar con justicia.") },
  { p: "quadrat", x: .49, y: .34, t: () => L("Cross-wires split the frame into smaller squares. This makes it much easier to count carefully without missing or double-counting anything.", "Los hilos cruzados dividen el marco en cuadrados más pequeños. Así es mucho más fácil contar con cuidado sin olvidar ni repetir nada.") },
  { p: "quadrat", x: .27, y: .5, t: () => L("The ecologist holds the quadrat at a randomly chosen spot, not at a place she likes the look of. Choosing by eye would bias the result.", "La ecóloga sostiene el cuadrante en un punto elegido al azar, no en un sitio que le guste. Elegir a ojo sesgaría el resultado.") },
  { p: "daisies", x: .4, y: .86, t: () => L("A dense clump of daisies. They are packed together here, so a quadrat dropped on this patch would give a very high count.", "Un grupo denso de margaritas. Aquí están muy juntas, así que un cuadrante colocado en este punto daría un recuento muy alto.") },
  { p: "daisies", x: .53, y: .45, t: () => L("Here the daisies are scattered and sparse. A quadrat here would give a low count. This is why one quadrat is never enough.", "Aquí las margaritas están dispersas y son pocas. Un cuadrante aquí daría un recuento bajo. Por eso un solo cuadrante nunca basta.") },
  { p: "daisies", x: .22, y: .92, t: () => L("Bare, dry soil next to the wall has hardly any daisies. The abiotic conditions (water, light, soil) differ from the middle of the lawn.", "El suelo seco y desnudo junto al muro casi no tiene margaritas. Las condiciones abióticas (agua, luz, suelo) son distintas a las del centro del césped.") },
];

/* where the quadrat goes for survey number rep at a location */
function coords(loc, rep, i, biased) {
  if (biased) {
    const cells = []; for (let x = 0; x <= 9; x++) for (let y = 0; y <= 9; y++) cells.push([x, y, countIn(loc, x, y)]);
    cells.sort((a, b) => b[2] - a[2] || a[0] - b[0] || a[1] - b[1]); const c = cells[(i + rep * 3) % 12]; return [c[0], c[1]];
  }
  const r = rng(loc.charCodeAt(0) * 7919 + rep * 977 + i * 131 + 17); const a = Math.round(r() * 90) / 10, b = Math.round(r() * 90) / 10; return [a, b];
}

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: this is a REAL ecologist at work. Tap the quadrat.", "Comprueba en la foto: es una ecóloga REAL trabajando. Toca el cuadrante.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:480px"><img src="${img("quadrat")}" alt="${L("An ecologist holding a red and white square quadrat frame against a large rock on a mountainside", "Una ecóloga sosteniendo un marco cuadrado rojo y blanco contra una gran roca en una ladera")}">
          ${[[.55, .57, "1"], [.7, .8, "2"], [.15, .1, "3"]].map(p => `<button type="button" class="cc-pin" data-s="${p[2]}" style="left:${p[0] * 100}%;top:${p[1] * 100}%" aria-label="${p[2]}">${p[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["quadrat", "daisies"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#f4d23a", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "1") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! That red and white square frame is the quadrat. It marks out a known area to count in.", "¡Sí! Ese marco cuadrado rojo y blanco es el cuadrante. Marca una superficie conocida donde contar."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "2" ? L("That is the rock the frame is resting on. Look for the square frame itself.", "Esa es la roca sobre la que está el marco. Busca el propio marco cuadrado.") : L("That is the mountain in the background. Look for the square frame in the foreground.", "Esa es la montaña del fondo. Busca el marco cuadrado en primer plano."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt, w) => `<div><div class="cc-photo" style="max-width:${w}px"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Two REAL photos: an ecologist with a quadrat, and daisies growing on a lawn. Tap every pin. Nothing here is marked.", "Dos fotos REALES: una ecóloga con un cuadrante y margaritas creciendo en un césped. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("quadrat", L("An ecologist holding a square quadrat frame", "Una ecóloga sosteniendo un cuadrante"), 460)}${fig("daisies", L("A patch of lawn where daisies grow in clumps and some areas have none", "Un trozo de césped donde las margaritas crecen en grupos y algunas zonas no tienen ninguna"), 300)}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["quadrat", "daisies"])}</p>`;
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
        <div class="cc-cams"><button type="button" data-cam="whole">${L("The plot", "La parcela")}</button><button type="button" data-cam="top">${L("From above", "Desde arriba")}</button><button type="button" data-cam="quad">${L("The quadrat", "El cuadrante")}</button><button type="button" data-cam="field">${L("Whole field", "Todo el campo")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
        <div class="cc-panel" aria-live="polite"></div></div>
      <div class="ft-gridwrap"></div><div class="cc-fin"></div><div class="cc-bonus"></div>`;
    host.append(game);
    game.querySelector(".cc-hud").append(muteButton());
    const stage = game.querySelector(".cc-stage3d"), panel = game.querySelector(".cc-panel"), tabs = game.querySelector(".et-tabs"), gridwrap = game.querySelector(".ft-gridwrap"), fin = game.querySelector(".cc-fin"), bonus = game.querySelector(".cc-bonus");
    simulation._bench = mountBench(stage);
    const B = simulation._bench || new Proxy({}, { get: () => () => {} });
    game.querySelectorAll("[data-cam]").forEach(b => b.addEventListener("click", () => B.zone(b.dataset.cam)));
    const gog = game.querySelector(".et-goggles");
    const paintGog = () => { gog.textContent = st.safe ? L("🧢 Field safety done", "🧢 Seguridad hecha") : L("🧢 Field safety check", "🧢 Revisión de seguridad"); gog.setAttribute("aria-pressed", String(st.safe)); gog.classList.toggle("is-on", st.safe); };
    gog.addEventListener("click", () => { st.safe = !st.safe; sim.saveState(); paintGog(); sfx(st.safe ? "ok" : "tick"); if (st.safe) burstAt(gog, "#6fd6ff", 10); });
    paintGog();
    function safety(el, msg) { if (st.safe) return true; st.lapses++; sim.saveState(); shake(gog); shake(el); sfx("bad"); sim.toast(msg, "info"); return false; }

    const fair = () => st.surveys.filter(s => s.fair);
    const locFair = l => fair().filter(s => s.loc === l);
    const bothDone = () => locFair("A").length >= 1 && locFair("B").length >= 1;
    const locMean = l => mean(locFair(l).map(s => s.mean));
    const trueTotal = l => totalDaisies(l);
    const ALLTABS = ["plan", "survey", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivs", L("The location (open and sunny, or shaded under trees)", "La zona (abierta y soleada, o a la sombra de los árboles)"), "iv"], ["dvc", L("The number of daisies counted in each quadrat", "El número de margaritas contadas en cada cuadrante"), "dv"],
      ["cvq", L("The size of the quadrat (always 1 m by 1 m)", "El tamaño del cuadrante (siempre de 1 m por 1 m)"), "cv"], ["cvn", L("The number of quadrats used in each location (always 10)", "El número de cuadrantes usados en cada zona (siempre 10)"), "cv"],
      ["cva", L("The size of the area sampled (always 10 m by 10 m) and the time of year", "El tamaño del área muestreada (siempre 10 m por 10 m) y la época del año"), "cv"], ["cvm", L("The mean number of daisies per quadrat, worked out from the counts", "El número medio de margaritas por cuadrante, calculado a partir de los recuentos"), "dv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "survey") return (fair().length >= 1 ? 1 : 0) + (bothDone() ? 1 : 0) + (st.surveys.some(s => s.fair && Math.abs(s.est - trueTotal(s.loc)) <= trueTotal(s.loc) * .2) ? 1 : 0);
      if (t === "graph") return (st.plot.means && st.plot.est ? 1 : 0) + (st.rank ? 1 : 0) + (st.ev1 && st.ev2 && st.ev3 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and method", "Variables y método")], survey: [L("Survey the field", "Muestrea el campo"), L("Place and count", "Coloca y cuenta")], graph: [L("Graphs", "Gráficas"), L("Compare and evaluate", "Compara y evalúa")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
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
      const rows = st.surveys;
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Location", "Zona")}</th><th>${L("Survey", "Muestreo")}</th><th>${L("Counts in the 10 quadrats", "Recuentos en los 10 cuadrantes")}</th><th>${L("Mean per quadrat", "Media por cuadrante")}</th><th>${L("Estimate (100 m²)", "Estimación (100 m²)")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${r.loc}</td><td>${r.rep}</td><td>${r.counts.join(", ")}</td><td>${r1(r.mean)}</td><td>${Math.round(r.est)}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}
        </tbody></table></div><p class="cc-hint">${L("Every survey is also logged in your Investigation Record. Only fair surveys count towards the graphs.", "Cada muestreo también queda en tu Registro. Solo los muestreos justos cuentan para las gráficas.")}</p>` : `<p class="cc-hint">${L("No surveys yet. Go to the Survey the field station.", "Aún no hay muestreos. Ve a la estación Muestrea el campo.")}</p>`}`;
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
      panel.innerHTML = `<h3 class="cc-h">${L("Plan a fair survey", "Planifica un muestreo justo")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Method: how should the position of each quadrat be chosen?", "Método: ¿cómo debe elegirse la posición de cada cuadrante?")}</p>${quick("meth", [L("Use random coordinates from a calculator, so every part of the area has an equal chance of being sampled", "Usar coordenadas aleatorias de una calculadora, para que cada parte del área tenga la misma oportunidad de ser muestreada"), L("Choose spots that look typical of the whole area, so that the counts will be fairly close to the true population", "Elegir puntos que parezcan típicos de toda el área, para que los recuentos se acerquen bastante a la población real"), L("Place the quadrats in a straight line from the nearest corner, so that each one is easy to find again afterwards", "Colocar los cuadrantes en línea recta desde la esquina más cercana, para que cada uno sea fácil de encontrar después"), L("Throw the quadrat once at the biggest clump, then repeat the count there so the counts can be checked", "Lanzar el cuadrante una vez al grupo más grande y repetir ahí el recuento para poder comprobarlo")], 0, L("Random coordinates remove human choice, which avoids bias: you cannot unconsciously steer towards the busiest patches.", "Las coordenadas aleatorias eliminan la elección humana, lo que evita el sesgo: no puedes dirigirte sin querer a las zonas con más flores."))}
        <p class="cc-q">${L("Safety: which is the sensible precaution for the field survey?", "Seguridad: ¿cuál es la precaución sensata para el muestreo en el campo?")}</p>${quick("safe", [L("Wear a sun hat and sun cream, stay with the group, check the ground for hazards and wash your hands afterwards", "Llevar gorra y crema solar, quedarse con el grupo, revisar el suelo por si hay peligros y lavarse las manos después"), L("Spread out across the whole field so the area can be marked out quickly, and tidy the pegs up when you are done", "Dispersarse por todo el campo para marcar el área rápido y recoger las estacas cuando se haya terminado"), L("Take the quadrat apart to carry it, and then push the pegs firmly into the ground at head height for safety", "Desmontar el cuadrante para llevarlo y clavar bien las estacas en el suelo a la altura de la cabeza por seguridad"), L("Pick the daisies you have counted so you do not count them twice, and keep them to show your teacher", "Arrancar las margaritas ya contadas para no contarlas dos veces y guardarlas para enseñárselas al profesor")], 0, L("Sun protection, staying together, checking for hazards and washing hands are the sensible field precautions. Never pick the organisms you are counting.", "La protección solar, no separarse, revisar peligros y lavarse las manos son las precauciones sensatas. Nunca arranques los organismos que estás contando."))}`;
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

    /* ---- Survey the field ---- */
    const SETUP = () => [
      [["tapeok", L("Mark out a 10 m by 10 m area with tape measures and pegs", "Marcar un área de 10 m por 10 m con cintas métricas y estacas"), 1], ["tapebad", L("Walk round the field and pick a part that looks about the right size", "Dar una vuelta por el campo y elegir una parte que parezca del tamaño adecuado"), 0]],
      [["randok", L("Use the random-number function on a calculator to choose the coordinates of every quadrat", "Usar la función de números aleatorios de una calculadora para elegir las coordenadas de cada cuadrante"), 1], ["randbad", L("Choose spots by eye where the daisies look interesting", "Elegir a ojo los puntos donde las margaritas parezcan interesantes"), 0]],
      [["countok", L("Always use the same 1 m quadrat and count only the daisies growing inside it", "Usar siempre el mismo cuadrante de 1 m y contar solo las margaritas que crecen dentro"), 1], ["countbad", L("Swap to a bigger quadrat where there are few daisies and count any touching the frame", "Cambiar a un cuadrante más grande donde haya pocas margaritas y contar las que toquen el marco"), 0]],
    ];
    const SETUPMSG = () => ({ tapebad: L("the area was not measured out, so it is not a known 100 m²", "el área no se midió, así que no son 100 m² conocidos"), randbad: L("the quadrats were placed by eye, which is biased towards the busy patches", "los cuadrantes se colocaron a ojo, lo que sesga hacia las zonas con más flores"), countbad: L("the quadrat size changed and edge daisies were counted, so counts cannot be compared", "cambió el tamaño del cuadrante y se contaron margaritas del borde, así que los recuentos no se pueden comparar") });
    function newCur(loc) { return { loc: loc || st.lastLoc || "A", step: 0, flags: [], counts: [], quads: [], stage: "setup", pend: null, wrong: 0 }; }
    function repOf(c) { return st.surveys.filter(s => s.loc === c.loc).length + 1; }
    function curPlace() {
      const c = st.cur, i = c.counts.length, biased = c.flags.includes("randbad"), [x, y] = coords(c.loc, repOf(c), i, biased);
      c.pend = { x, y, ans: countIn(c.loc, x, y) }; c.wrong = 0; sim.saveState(); B.place(x, y, false); B.zone("quad");
    }
    function renderSurvey() {
      if (!st.cur) st.cur = newCur();
      const c = st.cur, LN = LOCN();
      B.setLoc(c.loc);
      if (c.pend) { B.place(c.pend.x, c.pend.y, c.wrong >= 1); B.zone("quad"); } else B.zone("whole");
      let html = `<h3 class="cc-h">${L("Survey the field", "Muestrea el campo")}</h3>`;
      if (c.stage === "setup") {
        const g = SETUP();
        html += `<p class="cc-sub">${L("Choose where to survey, then set up the survey. Choose the correct way for each step.", "Elige dónde muestrear y prepara el muestreo. Elige la forma correcta en cada paso.")}</p>
          <p class="cc-q">${L("Location", "Zona")}</p><div class="cc-steps">${["A", "B"].map(k => `<button type="button" class="cc-chip${c.loc === k ? " is-on" : ""}" data-loc="${k}" ${c.step > 0 ? "disabled" : ""}>${LN[k]}</button>`).join("")}</div>
          <div class="cc-steps et-steps">${g.map((grp, i) => grp.map((s, j) => `<button type="button" class="cc-btn${c.step > i ? " is-done" : ""}" data-setup="${s[0]}" ${c.step === i ? "" : "disabled"}>${i + 1}${String.fromCharCode(97 + j)}. ${s[1]}</button>`).join("")).join("")}</div>`;
      } else if (c.stage === "count") {
        const k = c.counts.length + 1;
        html += `<p class="cc-sub"><b>${LN[c.loc]}</b> · ${L("quadrat", "cuadrante")} ${Math.min(k, QN)} / ${QN}</p>
          <div class="cc-steps" aria-label="${L("Counts so far", "Recuentos hasta ahora")}">${c.counts.map((n, i) => `<span class="cc-chip is-on" style="pointer-events:none">${i + 1}: ${n}</span>`).join("")}</div>`;
        if (!c.pend) {
          html += `<div class="cc-row" style="margin:10px 0"><button type="button" class="cc-btn et-rand">${c.flags.includes("randbad") ? L("📍 Place the next quadrat where the daisies look best", "📍 Colocar el siguiente cuadrante donde mejor se vean las margaritas") : L("🧮 Press the calculator's random-number key", "🧮 Pulsar la tecla de números aleatorios de la calculadora")}</button>
            ${c.counts.length >= 5 ? `<button type="button" class="cc-btn et-auto">${L("Count the rest for me", "Contar el resto por mí")}</button>` : ""}</div>`;
        } else {
          html += `<div class="cc-fb good">${c.flags.includes("randbad") ? L("Quadrat placed at a busy spot", "Cuadrante colocado en un punto con muchas flores") : L("Random coordinates:", "Coordenadas aleatorias:")} <b>x = ${c.pend.x} m, y = ${c.pend.y} m</b></div>
            <p class="cc-q">${L("How many daisies are inside the quadrat? Use From above and the quadrat view; count only flowers growing inside the frame.", "¿Cuántas margaritas hay dentro del cuadrante? Usa Desde arriba y la vista del cuadrante; cuenta solo las flores que crecen dentro del marco.")}</p>
            <div class="cc-row"><label class="cc-sub" for="qn">${L("Daisies counted", "Margaritas contadas")}</label> <input id="qn" class="et-num" type="number" min="0" max="99" inputmode="numeric" style="width:90px;font-size:1.2rem;padding:6px"> <button type="button" class="cc-btn et-check">${L("Check my count", "Comprobar mi recuento")}</button> <button type="button" class="cc-chip et-hint">${L("Show me the daisies", "Muéstrame las margaritas")}</button></div>`;
        }
        html += `<div class="cc-fb" role="status"></div>`;
      } else if (c.stage === "calc") {
        const sum = c.counts.reduce((a, b) => a + b, 0);
        html += `<p class="cc-sub">${L("All 10 quadrats counted. Now work out the results for", "Los 10 cuadrantes están contados. Ahora calcula los resultados de")} <b>${LN[c.loc]}</b>.</p>
          <div class="cc-steps">${c.counts.map((n, i) => `<span class="cc-chip is-on" style="pointer-events:none">${i + 1}: ${n}</span>`).join("")}</div>
          <p class="cc-q">${L("1. What is the mean number of daisies per quadrat? (one decimal place)", "1. ¿Cuál es el número medio de margaritas por cuadrante? (un decimal)")}</p><div class="cc-row"><input class="et-mean et-num" type="number" step="0.1" inputmode="decimal" aria-label="mean" style="width:110px;font-size:1.2rem;padding:6px"></div>
          <p class="cc-q">${L("2. The area is 100 m² and each quadrat is 1 m². About how many daisies are in the whole area?", "2. El área es de 100 m² y cada cuadrante es de 1 m². ¿Cuántas margaritas hay aproximadamente en toda el área?")}</p><div class="cc-row"><input class="et-est et-num" type="number" inputmode="numeric" aria-label="estimate" style="width:110px;font-size:1.2rem;padding:6px"> <button type="button" class="cc-btn et-calc">${L("Check my answers", "Comprobar mis respuestas")}</button></div>
          <div class="cc-fb" role="status"></div>`;
      } else {
        const s = st.surveys[st.surveys.length - 1];
        html += `<div class="cc-fb ${s.fair ? "good" : "bad"}">${L("Survey complete:", "Muestreo completo:")} ${LN[s.loc]} · ${L("mean", "media")} ${r1(s.mean)} ${L("per quadrat, estimate", "por cuadrante, estimación")} ${Math.round(s.est)} ${L("daisies", "margaritas")}. ${s.fair ? L("A fair survey: it counts towards your graphs.", "Un muestreo justo: cuenta para tus gráficas.") : L("Method warning: ", "Aviso de método: ") + s.faults.join("; ") + ". " + L("This survey is not a fair test and is not used in your conclusions.", "Este muestreo no es una prueba justa y no se usa en tus conclusiones.")}</div>
          <div class="cc-row"><button type="button" class="cc-btn cc-next">${L("Start another survey", "Empezar otro muestreo")}</button></div>`;
      }
      panel.innerHTML = html;
      const fb = () => panel.querySelector(".cc-fb:last-of-type") || panel.querySelector(".cc-fb");
      const say = (m, good) => { const f = panel.querySelector(".cc-fb:last-of-type"); if (f) { f.className = "cc-fb " + (good ? "good" : "bad"); f.textContent = m; } };
      panel.querySelectorAll("[data-loc]").forEach(b => b.addEventListener("click", () => { c.loc = b.dataset.loc; st.lastLoc = c.loc; sim.saveState(); sfx("tick"); renderSurvey(); }));
      panel.querySelectorAll("[data-setup]").forEach(b => b.addEventListener("click", () => {
        if (!safety(b, L("Field safety first: sun hat, stay together, check the ground.", "Primero la seguridad en el campo: gorra, no separarse, revisar el suelo."))) return;
        const k = b.dataset.setup; if (SETUPMSG()[k]) c.flags.push(k);
        c.step++; sfx(SETUPMSG()[k] ? "bad" : "ok");
        if (c.step >= 3) { c.stage = "count"; if (!c.flags.length) { gain(15, b); sim.award("do-setup", L("Plot Marked Out", "Parcela marcada")); } }
        sim.saveState(); renderSurvey();
      }));
      const rb = panel.querySelector(".et-rand"); if (rb) rb.addEventListener("click", () => { sfx("ok"); curPlace(); renderSurvey(); });
      const ab = panel.querySelector(".et-auto"); if (ab) ab.addEventListener("click", () => {
        while (c.counts.length < QN) { const i = c.counts.length, [x, y] = coords(c.loc, repOf(c), i, c.flags.includes("randbad")); c.counts.push(countIn(c.loc, x, y)); c.quads.push([x, y]); }
        c.auto = true; c.stage = "calc"; c.pend = null; sim.saveState(); sfx("win"); B.clearQ(); renderSurvey();
      });
      const hb = panel.querySelector(".et-hint"); if (hb) hb.addEventListener("click", () => { B.highlight(c.pend.x, c.pend.y); sfx("tick"); c.wrong = Math.max(c.wrong, 1); say(L("The daisies inside the frame are now orange. Count the orange ones.", "Las margaritas dentro del marco ahora son naranjas. Cuenta las naranjas."), true); });
      const cb = panel.querySelector(".et-check"); if (cb) { const inp = panel.querySelector("#qn"); const go = () => {
        if (inp.value === "") { shake(inp); return; }
        const n = +inp.value;
        if (n === c.pend.ans) {
          c.counts.push(n); c.quads.push([c.pend.x, c.pend.y]); c.pend = null; sfx("ok"); burstAt(cb, "#f4d23a", 12); B.burst(0xffffff); gain(4, cb);
          if (c.counts.length >= QN) { c.stage = "calc"; B.clearQ(); sfx("win"); }
          sim.saveState(); renderSurvey();
        } else { c.wrong++; shake(inp); sfx("bad"); if (c.wrong === 1) { B.highlight(c.pend.x, c.pend.y); } sim.saveState();
          if (c.wrong >= 3) { c.pend.hintN = c.pend.ans; say(L(`Not quite: you typed ${n}. Count the orange daisies inside the frame, one by one. There are ${c.pend.ans}.`, `Todavía no: escribiste ${n}. Cuenta las margaritas naranjas dentro del marco, una a una. Hay ${c.pend.ans}.`), false); }
          else say(L(`Not quite: you typed ${n}. The daisies inside the frame are now orange. Only count flowers growing inside the frame, and count each one once.`, `Todavía no: escribiste ${n}. Las margaritas dentro del marco ahora son naranjas. Cuenta solo las flores que crecen dentro del marco y cada una una sola vez.`), false); }
      }; cb.addEventListener("click", go); inp.addEventListener("keydown", e => { if (e.key === "Enter") go(); }); }
      const kb = panel.querySelector(".et-calc"); if (kb) kb.addEventListener("click", () => {
        const sum = c.counts.reduce((a, b) => a + b, 0), tm = sum / QN, m = parseFloat(panel.querySelector(".et-mean").value), e = parseFloat(panel.querySelector(".et-est").value);
        if (isNaN(m) || isNaN(e)) { sfx("bad"); say(L("Type both answers first.", "Escribe primero las dos respuestas."), false); return; }
        const mOk = Math.abs(m - tm) <= .06, eOk = Math.abs(e - tm * 100) <= 6 || Math.abs(e - m * 100) <= 1;
        if (!mOk) { shake(kb); sfx("bad"); say(L(`Not quite for the mean: add up the ten counts (the total is ${sum}) and divide by 10.`, `Todavía no la media: suma los diez recuentos (el total es ${sum}) y divide entre 10.`), false); return; }
        if (!eOk) { shake(kb); sfx("bad"); say(L("The mean is right. Now multiply it by 100: the whole area is 100 m² and each quadrat covers 1 m².", "La media es correcta. Ahora multiplícala por 100: toda el área son 100 m² y cada cuadrante cubre 1 m²."), false); return; }
        finishSurvey(kb, tm);
      });
      const nb = panel.querySelector(".cc-next"); if (nb) nb.addEventListener("click", () => { st.cur = newCur(c.loc); sim.saveState(); renderSurvey(); });
    }
    function finishSurvey(el, tm) {
      const c = st.cur, rep = repOf(c), ok = !c.flags.length;
      const est = tm * PLOT, faults = c.flags.map(k => SETUPMSG()[k]);
      st.surveys.push({ loc: c.loc, rep, counts: c.counts.slice(), mean: tm, est, fair: ok, faults });
      sim.recordTrial({ exp: LOCN()[c.loc], cond: `${QN} ${L("quadrats", "cuadrantes")}`, rep, res: `${L("mean", "media")} ${r1(tm)} ${L("per quadrat; estimated", "por cuadrante; estimados")} ${Math.round(est)} ${L("daisies in 100 m²", "margaritas en 100 m²")}; ${L("counts", "recuentos")}: ${c.counts.join(", ")}`, notes: ok ? (c.auto ? L("fair test (counts filled in automatically)", "prueba justa (recuentos automáticos)") : L("fair test", "prueba justa")) : faults.join("; ") });
      sim.setResult("surveys_completed", st.surveys.length); sim.setResult("safety_lapses", st.lapses);
      c.stage = "done"; sfx(ok ? "win" : "bad"); B.burst(ok ? 0x6fe07a : 0xff8a3d);
      if (ok) gain(25, el);
      if (st.surveys.length === 1) sim.award("do-first", L("First Survey", "Primer muestreo"));
      if (bothDone()) sim.award("do-both", L("Two Habitats Compared", "Dos hábitats comparados"));
      sim.saveState(); grid(); hud(); check(); renderSurvey();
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
    function renderGraph(keepMsg) {
      B.zone("field");
      const have = bothDone();
      const ev = (key, qq, opts) => `<p class="cc-q">${qq}</p><div class="cc-steps">${opts.map(o => `<button type="button" class="cc-chip${st[key] && o[1] === "a" ? " is-on" : ""}" data-${key}="${o[1]}" ${st[key] ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>`;
      const FA = [["light", L("Light intensity", "Intensidad de la luz")], ["qs", L("The size of the quadrat", "El tamaño del cuadrante")], ["nq", L("The number of quadrats", "El número de cuadrantes")], ["ct", L("The time spent counting", "El tiempo dedicado a contar")]];
      panel.innerHTML = `<h3 class="cc-h">${L("Compare the two locations", "Compara las dos zonas")}</h3>
        <p class="cc-sub">${have ? L("Plot the mean number of daisies per quadrat and the estimated population for each location, using your fair surveys.", "Dibuja el número medio de margaritas por cuadrante y la población estimada de cada zona con tus muestreos justos.") : L("Complete a fair survey at BOTH locations first.", "Completa antes un muestreo justo en AMBAS zonas.")}</p>
        <div class="cc-steps"><button type="button" class="cc-chip${st.plot.means ? " is-on" : ""}" data-pd="means" ${have && !st.plot.means ? "" : "disabled"}>${L("Plot the means", "Dibujar las medias")}</button><button type="button" class="cc-chip${st.plot.est ? " is-on" : ""}" data-pd="est" ${have && !st.plot.est ? "" : "disabled"}>${L("Plot the estimates", "Dibujar las estimaciones")}</button></div>
        <canvas class="et-graph" data-g="m" width="640" height="300" aria-label="${L("Bar chart of the mean number of daisies per quadrat at each location", "Gráfica de barras del número medio de margaritas por cuadrante en cada zona")}"></canvas>
        <canvas class="et-graph" data-g="e" width="640" height="300" aria-label="${L("Bar chart of the estimated number of daisies in 100 square metres at each location", "Gráfica de barras del número estimado de margaritas en 100 metros cuadrados en cada zona")}"></canvas>
        ${have && st.plot.est ? `<div class="cc-fb good">${L("The real number of daisies (counting every one in the scene) was", "El número real de margaritas (contando todas las de la escena) fue")} A: <b>${trueTotal("A")}</b>, B: <b>${trueTotal("B")}</b>. ${L("Your estimates came from only 10 quadrats each, so they are close but not exact.", "Tus estimaciones salieron de solo 10 cuadrantes cada una, así que se acercan pero no son exactas.")}</div>` : ""}
        <p class="cc-q">${L("Which factor is the most likely reason there were fewer daisies in location B?", "¿Qué factor es la razón más probable de que hubiera menos margaritas en la zona B?")}</p>
        <div class="cc-steps">${FA.map(k => `<button type="button" class="cc-chip${st.rank === k[0] ? " is-on" : ""}" data-rk="${k[0]}" ${st.rank ? "disabled" : ""}>${k[1]}</button>`).join("")}</div>
        ${ev("ev1", L("Evaluate: why are the quadrats placed using random coordinates?", "Evalúa: ¿por qué se colocan los cuadrantes con coordenadas aleatorias?"), [[L("To avoid bias, because every part of the area has an equal chance of being sampled", "Para evitar el sesgo, porque cada parte del área tiene la misma oportunidad de ser muestreada"), "a"], [L("To make sure the quadrats land on the biggest clumps, because these give the most accurate counts", "Para que los cuadrantes caigan en los grupos más grandes, porque dan los recuentos más precisos"), "b"], [L("To spread the quadrats evenly in rows, because this means that all of the area is covered exactly once", "Para repartir los cuadrantes en filas, porque así toda el área queda cubierta exactamente una vez"), "c"], [L("To let the counting be done faster, because the coordinates tell you how many daisies to expect", "Para contar más rápido, porque las coordenadas indican cuántas margaritas esperar"), "d"]])}
        ${ev("ev2", L("How could the estimate of the population be made more reliable?", "¿Cómo podría hacerse más fiable la estimación de la población?"), [[L("Use many more quadrats, so that a few unusual patches have less effect on the mean", "Usar muchos más cuadrantes, para que unas pocas zonas poco habituales influyan menos en la media"), "a"], [L("Use a smaller quadrat and count it twice, so that the number of daisies in it is exact", "Usar un cuadrante más pequeño y contarlo dos veces, para que el número de margaritas sea exacto"), "b"], [L("Take every quadrat from the clump with the most daisies, so that the largest count is the one used", "Tomar todos los cuadrantes del grupo con más margaritas para usar el recuento más grande"), "c"], [L("Survey on a different day for each quadrat, so that the weather affects every count by the same amount", "Muestrear un día distinto para cada cuadrante, para que el tiempo afecte igual a cada recuento"), "d"]])}
        ${ev("ev3", L("Why do ecologists sample a small part of an area instead of counting every organism?", "¿Por qué los ecólogos muestrean una pequeña parte de un área en vez de contar todos los organismos?"), [[L("Counting every one would take far too long, so a sample is used to give an estimate", "Contarlos todos llevaría demasiado tiempo, así que se usa una muestra para obtener una estimación"), "a"], [L("Counting every one would damage the organisms, so a smaller number of them is checked instead", "Contarlos todos dañaría a los organismos, así que se revisa un número menor"), "b"], [L("A sample is always exactly right, and so the population does not need to be counted again", "Una muestra siempre es exacta, así que la población no hace falta volver a contarla"), "c"], [L("Quadrats can only be used on a few square metres, which means the rest of the field is ignored", "Los cuadrantes solo sirven para unos pocos metros cuadrados, así que se ignora el resto del campo"), "d"]])}
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb:last-of-type");
      const cats = (f, fmt) => ["A", "B"].map((l, i) => ({ label: LOCN()[l].split(":")[0] + "|" + LOCN()[l].split(":")[1].trim().slice(0, 22), val: mean(locFair(l).map(f)), color: i ? "#7aa8ff" : "#f4d23a", fmt }));
      barChart(panel.querySelector("[data-g=m]"), cats(s => s.mean, v => r1(v)), 12, L("mean daisies per quadrat", "media de margaritas por cuadrante"), st.plot.means);
      barChart(panel.querySelector("[data-g=e]"), cats(s => s.est, v => Math.round(v)), 1200, L("estimated daisies in 100 m²", "margaritas estimadas en 100 m²"), st.plot.est);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plot[b.dataset.pd] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderGraph(); hud(); check(); }));
      panel.querySelectorAll("[data-rk]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.rk === "light") { st.rank = "light"; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes. The trees cast shade, so there is less light for photosynthesis. Light is an abiotic factor. The other three are about the method, not the habitat.", "Sí. Los árboles dan sombra, así que hay menos luz para la fotosíntesis. La luz es un factor abiótico. Los otros tres son del método, no del hábitat.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("That is part of the method, and it was the same in both locations. Which abiotic (non-living) factor is different under the trees?", "Eso es parte del método y fue igual en las dos zonas. ¿Qué factor abiótico (no vivo) es distinto bajo los árboles?"); }
      }));
      const wireEv = (key, msg, hint) => panel.querySelectorAll(`[data-${key}]`).forEach(b => b.addEventListener("click", () => {
        if (b.dataset[key] === "a") { st[key] = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(msg); hud(); check(); } else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = hint; }
      }));
      wireEv("ev1", L("Yes: random coordinates remove human choice, so no part of the area is favoured. That prevents bias.", "Sí: las coordenadas aleatorias eliminan la elección humana, así que ninguna parte del área se favorece. Eso evita el sesgo."), L("Remember the daisy photo: what would happen if you picked the spots yourself?", "Recuerda la foto de las margaritas: ¿qué pasaría si eligieras tú los puntos?"));
      wireEv("ev2", L("Yes: a larger sample evens out unusual patches, so the mean is closer to the true population density.", "Sí: una muestra mayor compensa las zonas poco habituales, así que la media se acerca más a la densidad real de la población."), L("Think about how one very busy or very empty quadrat changes a mean of 10 counts compared with a mean of 50.", "Piensa cómo cambia un cuadrante muy lleno o muy vacío una media de 10 recuentos frente a una de 50."));
      wireEv("ev3", L("Yes: sampling gives a good estimate in a fraction of the time. It is practical, not exact.", "Sí: el muestreo da una buena estimación en una fracción del tiempo. Es práctico, no exacto."), L("How long would it take to count about 640 small daisies one by one?", "¿Cuánto tardarías en contar unas 640 margaritas pequeñas una a una?"));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("What is a quadrat?", "¿Qué es un cuadrante?"), o: [L("A square frame that marks out a known area to sample in", "Un marco cuadrado que delimita una superficie conocida para muestrear"), L("A long rope laid across a habitat to record what touches it", "Una cuerda larga tendida sobre un hábitat para anotar lo que la toca"), L("A tray of soil that is taken back to the laboratory to be studied", "Una bandeja de tierra que se lleva al laboratorio para estudiarla"), L("A net that is swept across a field to collect small animals in it", "Una red que se pasa por un campo para recoger pequeños animales")], a: 0, e: L("A quadrat is a square frame, often 1 m by 1 m, used to sample a known area.", "Un cuadrante es un marco cuadrado, a menudo de 1 m por 1 m, que se usa para muestrear una superficie conocida.") },
      { q: L("Why are quadrats placed at random positions?", "¿Por qué se colocan los cuadrantes en posiciones aleatorias?"), o: [L("To avoid bias, so that the sample represents the whole area", "Para evitar el sesgo y que la muestra represente toda el área"), L("To make sure the quadrat always lands where most organisms live", "Para que el cuadrante caiga siempre donde vive la mayoría de organismos"), L("To make sure every quadrat contains exactly the same number", "Para que cada cuadrante contenga exactamente el mismo número"), L("To let the survey be finished in less time than a count would take", "Para terminar el muestreo en menos tiempo del que llevaría un recuento")], a: 0, e: L("Random positions give every part of the area an equal chance, so there is no bias.", "Las posiciones aleatorias dan a cada parte del área la misma oportunidad, así que no hay sesgo.") },
      { q: L("The counts in five 1 m² quadrats were 4, 7, 3, 6 and 5. What is the mean number per quadrat?", "Los recuentos en cinco cuadrantes de 1 m² fueron 4, 7, 3, 6 y 5. ¿Cuál es la media por cuadrante?"), o: [L("5", "5"), L("25", "25"), L("4", "4"), L("7", "7")], a: 0, e: L("4 + 7 + 3 + 6 + 5 = 25, and 25 ÷ 5 = 5.", "4 + 7 + 3 + 6 + 5 = 25, y 25 ÷ 5 = 5.") },
      { q: L("The mean is 5 plants per 1 m² quadrat. About how many plants are there in an area of 200 m²?", "La media es de 5 plantas por cuadrante de 1 m². ¿Cuántas plantas hay aproximadamente en un área de 200 m²?"), o: [L("1000", "1000"), L("40", "40"), L("205", "205"), L("100", "100")], a: 0, e: L("5 per m² × 200 m² = 1000 plants.", "5 por m² × 200 m² = 1000 plantas.") },
      { q: L("How can the reliability of a population estimate be improved?", "¿Cómo puede mejorarse la fiabilidad de una estimación de población?"), o: [L("Take more quadrat samples and work out a mean", "Tomar más muestras con cuadrante y calcular una media"), L("Use only the quadrat with the highest count", "Usar solo el cuadrante con el recuento más alto"), L("Place all of the quadrats beside each other", "Colocar todos los cuadrantes uno junto a otro"), L("Count the plants in the quadrat more quickly", "Contar las plantas del cuadrante más rápido")], a: 0, e: L("A bigger sample reduces the effect of unusual patches.", "Una muestra mayor reduce el efecto de las zonas poco habituales.") },
      { q: L("Daisies are fewer in the shade of a tree. Which abiotic factor is most likely to explain this?", "Hay menos margaritas a la sombra de un árbol. ¿Qué factor abiótico es lo más probable que lo explique?"), o: [L("Lower light intensity", "Menor intensidad de la luz"), L("More daisies being eaten by predators", "Más margaritas comidas por depredadores"), L("Competition from other daisy plants", "Competencia de otras margaritas"), L("A larger quadrat being used in the shade", "Un cuadrante más grande usado en la sombra")], a: 0, e: L("Light is an abiotic (non-living) factor. Predation and competition are biotic.", "La luz es un factor abiótico (no vivo). La depredación y la competencia son bióticas.") },
      { q: L("Which of these is a biotic factor that could change the number of daisies?", "¿Cuál de estos es un factor biótico que podría cambiar el número de margaritas?"), o: [L("Grazing by rabbits", "El pastoreo de los conejos"), L("The temperature of the soil", "La temperatura del suelo"), L("The amount of rainfall", "La cantidad de lluvia"), L("The pH of the soil", "El pH del suelo")], a: 0, e: L("Biotic factors involve living things, such as grazers, predators and competitors.", "Los factores bióticos implican seres vivos, como herbívoros, depredadores y competidores.") },
      { q: L("A student chooses where to put each quadrat by looking for lots of flowers. What is wrong with this method?", "Un alumno elige dónde poner cada cuadrante buscando muchas flores. ¿Qué tiene de malo este método?"), o: [L("It is biased and will overestimate the population", "Está sesgado y sobrestimará la población"), L("It is random and so takes far too long to complete", "Es aleatorio y tarda demasiado en completarse"), L("It uses too few plants to give a mean to be worked out", "Usa muy pocas plantas para poder calcular una media"), L("It will underestimate the population in a shaded area", "Subestimará la población en una zona sombreada")], a: 0, e: L("Choosing busy patches makes the counts too high, so the estimate is too high.", "Elegir zonas con muchas flores hace que los recuentos sean demasiado altos, así que la estimación también.") },
      { q: L("Why would a 1 m² quadrat be unsuitable for estimating the number of oak trees in a wood?", "¿Por qué un cuadrante de 1 m² no sería adecuado para estimar el número de robles de un bosque?"), o: [L("It is far too small, so most quadrats would contain no trees", "Es demasiado pequeño, así que la mayoría de cuadrantes no tendrían árboles"), L("It is too large to be carried through the trees to the sites", "Es demasiado grande para llevarlo entre los árboles hasta los puntos"), L("It can only be used to count animals that are moving about", "Solo sirve para contar animales que se mueven"), L("It would damage the roots of the trees as it was placed down", "Dañaría las raíces de los árboles al colocarlo")], a: 0, e: L("Large, spaced-out organisms need a much bigger sample area.", "Los organismos grandes y espaciados necesitan una zona de muestreo mucho mayor.") },
      { q: L("A student counts 12, 0, 3, 25 and 5 daisies in five quadrats. Why should more quadrats be used?", "Un alumno cuenta 12, 0, 3, 25 y 5 margaritas en cinco cuadrantes. ¿Por qué deberían usarse más cuadrantes?"), o: [L("The counts vary a lot, so a larger sample gives a more reliable mean", "Los recuentos varían mucho, así que una muestra mayor da una media más fiable"), L("The counts are too high, so fewer plants must be being counted", "Los recuentos son demasiado altos, así que se deben estar contando menos plantas"), L("The counts are all different, so none of them can be used for a mean", "Los recuentos son todos distintos, así que ninguno sirve para calcular una media"), L("The quadrat is too small, so the daisies are being counted twice", "El cuadrante es demasiado pequeño, así que se cuentan dos veces las margaritas")], a: 0, e: L("When counts vary widely, a bigger sample is needed so the mean is more reliable.", "Cuando los recuentos varían mucho, hace falta una muestra mayor para que la media sea más fiable.") },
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
      const all = bothDone() && st.plot.means && st.plot.est && st.rank && st.ev1 && st.ev2 && st.ev3;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#d9f0c8">${L("The bonus game unlocks when you have a fair survey at both locations, both graphs and the four evaluation questions.", "El juego extra se desbloquea con un muestreo justo en ambas zonas, las dos gráficas y las cuatro preguntas de evaluación.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🌼</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You marked out the plot, placed quadrats at random, counted, worked out means and estimates, compared two locations and evaluated the method. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Marcaste la parcela, colocaste cuadrantes al azar, contaste, calculaste medias y estimaciones, comparaste dos zonas y evaluaste el método. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("surveys logged", "muestreos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Survey Expert", "Experto en muestreo")); burstAt(fin.firstElementChild, "#f4d23a", 26); }
      sim.setScienceMethod({
        observation: L("Daisies on a lawn grow in clumps: some patches are packed with flowers and others have none, so you cannot judge the population from one look.", "Las margaritas de un césped crecen en grupos: algunas zonas están llenas y otras no tienen ninguna, así que no se puede juzgar la población de un vistazo."),
        question: L("Do more daisies grow in the sunny open part of the playing field than in the shaded part, and how many are there?", "¿Crecen más margaritas en la parte soleada y abierta del campo que en la sombreada, y cuántas hay?"),
        hypothesis: L("If I sample both locations with random quadrats then location A will have more daisies per quadrat than location B, because more light means more photosynthesis and growth.", "Si muestreo las dos zonas con cuadrantes aleatorios, la zona A tendrá más margaritas por cuadrante que la B, porque más luz significa más fotosíntesis y crecimiento."),
        variables: L("Independent = the location (sunny open or shaded). Dependent = the number of daisies in each 1 m² quadrat, from which the mean and the population estimate are worked out. Controlled = quadrat size, 10 quadrats at each location, a 10 m by 10 m area and the time of year.", "Independiente = la zona (soleada abierta o sombreada). Dependiente = el número de margaritas en cada cuadrante de 1 m², del que se calculan la media y la estimación de población. Controladas = tamaño del cuadrante, 10 cuadrantes en cada zona, un área de 10 m por 10 m y la época del año."),
        results: L("See the results table and the Investigation Record: the ten quadrat counts, the mean per quadrat and the estimated population in 100 m² for each survey, with a note of whether it was a fair test.", "Ver la tabla de resultados y el Registro: los diez recuentos, la media por cuadrante y la población estimada en 100 m² de cada muestreo, con una nota de si fue una prueba justa."),
        analysis: L("The sunny location had a much higher mean number of daisies per quadrat than the shaded one, so a much larger estimated population in 100 m². The counts varied a lot between quadrats because daisies grow in clumps.", "La zona soleada tuvo una media de margaritas por cuadrante mucho mayor que la sombreada, y por tanto una población estimada mucho mayor en 100 m². Los recuentos variaron mucho entre cuadrantes porque las margaritas crecen en grupos."),
        conclusion: L("There were more daisies in the sunny open location, probably because of the higher light intensity. The hypothesis was supported by the sample.", "Había más margaritas en la zona soleada y abierta, probablemente por la mayor intensidad de luz. La muestra apoyó la hipótesis."),
        reflection: L("Random coordinates avoided bias, but only ten quadrats were used, so the estimates are not exact. More quadrats, repeats and measuring light and soil moisture would improve it.", "Las coordenadas aleatorias evitaron el sesgo, pero solo se usaron diez cuadrantes, así que las estimaciones no son exactas. Más cuadrantes, repeticiones y medir la luz y la humedad del suelo lo mejorarían."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }
    hud(); grid(); render(); check();
  },
};

function BONUS() {
  return [
    { q: L("What does a quadrat mark out?", "¿Qué delimita un cuadrante?"), options: [L("A known area to sample", "Una superficie conocida para muestrear"), L("A line across a habitat", "Una línea a través de un hábitat"), L("A sample of soil", "Una muestra de suelo")], answer: 0, hook: L("Quadrat = square of known area.", "Cuadrante = cuadrado de superficie conocida.") },
    { q: L("Why are quadrats placed at random?", "¿Por qué se colocan los cuadrantes al azar?"), options: [L("To avoid bias", "Para evitar el sesgo"), L("To find the busiest patch", "Para hallar la zona más llena"), L("To save time", "Para ahorrar tiempo")], answer: 0, hook: L("Random = fair to every part of the area.", "Azar = justo con cada parte del área.") },
    { q: L("Counts of 2, 4, 6 in three quadrats. The mean is...", "Recuentos de 2, 4, 6 en tres cuadrantes. La media es..."), options: [L("4", "4"), L("12", "12"), L("6", "6")], answer: 0, hook: L("Add them up, divide by 3.", "Suma y divide entre 3.") },
    { q: L("Mean of 3 per m². Estimate for 50 m²?", "Media de 3 por m². ¿Estimación para 50 m²?"), options: [L("150", "150"), L("53", "53"), L("15", "15")], answer: 0, hook: L("Mean × area.", "Media × superficie.") },
    { q: L("Light is which kind of factor?", "¿Qué tipo de factor es la luz?"), options: [L("Abiotic", "Abiótico"), L("Biotic", "Biótico"), L("Genetic", "Genético")], answer: 0, hook: L("Non-living = abiotic.", "No vivo = abiótico.") },
    { q: L("To make an estimate more reliable you should...", "Para que una estimación sea más fiable hay que..."), options: [L("use more quadrats", "usar más cuadrantes"), L("use fewer quadrats", "usar menos cuadrantes"), L("only count busy patches", "contar solo zonas llenas")], answer: 0, hook: L("Bigger sample, steadier mean.", "Más muestra, media más estable.") },
    { type: "order", topic: L("Running a quadrat survey", "Hacer un muestreo con cuadrantes"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Mark out the area with tapes", "Marcar el área con cintas"), L("Get random coordinates", "Obtener coordenadas aleatorias"), L("Count the plants in each quadrat", "Contar las plantas de cada cuadrante"), L("Work out the mean and estimate", "Calcular la media y la estimación")], hook: L("Mark, randomise, count, calculate.", "Marcar, aleatorizar, contar, calcular.") },
    { type: "match", topic: L("Match the idea", "Relaciona la idea"), q: L("What does {a} mean here?", "¿Qué significa {a} aquí?"), pairs: [[L("bias", "sesgo"), L("choosing spots by eye", "elegir los puntos a ojo")], [L("abiotic", "abiótico"), L("light or soil water", "luz o agua del suelo")], [L("reliable", "fiable"), L("a large, random sample", "una muestra grande y aleatoria")], [L("mean", "media"), L("total divided by the number of quadrats", "total dividido entre el número de cuadrantes")]], hook: L("Know the words, own the method.", "Conoce las palabras, domina el método.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
