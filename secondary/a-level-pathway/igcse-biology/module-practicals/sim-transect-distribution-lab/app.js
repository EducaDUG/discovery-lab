/* Core Practical 13: Transect Distribution Lab (Pearson Edexcel IGCSE Biology, Paper 2: the organism in the environment, biodiversity and distribution).
   A 3D woodland path. The student lays a transect across it, places a 1 m quadrat every metre, reads a light meter, records the percentage cover of grass
   and the number of plant species, then plots the data against light intensity. Every count matches what is drawn. Timers use setInterval, never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench, POS, LIGHT, COVER, SPECIES, PH, KINDS, present, cells } from "./bench.js?v=2";

const RANKS = [[0, () => L("Field Helper", "Ayudante de campo")], [120, () => L("Path Explorer", "Explorador de senderos")], [300, () => L("Transect Expert", "Experto en transectos")], [520, () => L("Head Ecologist", "Ecólogo jefe")]];
const MAXXP = 900;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const kindName = id => { const k = KINDS.find(x => x.id === id); return L(k.en, k.es); };

/* a top-down drawing of one quadrat, with the same squares and plants as the 3D scene */
function drawPlan(cv, i) {
  const g = cv.getContext("2d"), W = cv.width, s = W / 10, c = cells(i);
  g.fillStyle = "#b09572"; g.fillRect(0, 0, W, W);
  c.grass.forEach(k => { const x = (k % 10) * s, y = Math.floor(k / 10) * s; g.fillStyle = "#cfe3a8"; g.fillRect(x, y, s, s); g.strokeStyle = "#2f7d24"; g.lineWidth = 2; for (let b = 0; b < 5; b++) { g.beginPath(); g.moveTo(x + s / 2 + (b - 2) * 2, y + s - 4); g.lineTo(x + s / 2 + (b - 2) * s * .18, y + 5 + Math.abs(b - 2) * 3); g.stroke(); } });
  c.others.forEach(o => { const x = (o.cell % 10 + .5) * s, y = (Math.floor(o.cell / 10) + .5) * s, k = KINDS.find(q => q.id === o.kind);
    const dot = (dx, dy, r, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x + dx, y + dy, r, r, 0, 0, 7); g.fill(); };
    if (o.kind === "moss") for (let j = 0; j < 9; j++) dot((j % 3 - 1) * s * .22, (Math.floor(j / 3) - 1) * s * .22, s * .14, k.col);
    else if (o.kind === "plantain") { for (const [dx, dy, a] of [[1, 0, 0], [-1, 0, 0], [0, 1, 1.57], [0, -1, 1.57]]) { g.fillStyle = k.col; g.beginPath(); g.ellipse(x + dx * s * .2, y + dy * s * .2, s * .27, s * .13, a, 0, 7); g.fill(); } }
    else if (o.kind === "daisy") { for (let p = 0; p < 8; p++) dot(Math.cos(p * .785) * s * .2, Math.sin(p * .785) * s * .2, s * .11, "#fff"); dot(0, 0, s * .12, "#f5b400"); }
    else if (o.kind === "buttercup") { for (let p = 0; p < 5; p++) dot(Math.cos(p * 1.256) * s * .18, Math.sin(p * 1.256) * s * .18, s * .15, k.col); dot(0, 0, s * .09, "#c98a00"); }
    else { for (const [dx, dy] of [[-.16, -.1], [.14, -.18], [.02, .14]]) { g.fillStyle = k.col; g.beginPath(); g.moveTo(x + dx * s, y + dy * s - s * .16); g.lineTo(x + dx * s + s * .14, y + dy * s + s * .14); g.lineTo(x + dx * s - s * .14, y + dy * s + s * .14); g.fill(); } } });
  g.strokeStyle = "rgba(30,30,30,.35)"; g.lineWidth = 1; for (let n = 1; n < 10; n++) { g.beginPath(); g.moveTo(n * s, 0); g.lineTo(n * s, W); g.moveTo(0, n * s); g.lineTo(W, n * s); g.stroke(); }
  g.strokeStyle = "#d8232a"; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, W - 8);
}

const TERMS = [
  ["woodland", L("The transect", "El transecto"), L("A straight line, often a long tape measure, laid across a habitat. Readings are taken at set points along it, so you can see how things change from one side to the other.", "Una línea recta, a menudo una cinta métrica larga, tendida a través de un hábitat. Se toman lecturas en puntos fijos para ver cómo cambian las cosas de un lado a otro.")],
  ["quadrat", L("Systematic sampling", "Muestreo sistemático"), L("The quadrat is NOT placed at random. It goes at regular intervals, for example every metre along the tape, so the whole change is covered.", "El cuadrante NO se coloca al azar. Se pone a intervalos regulares, por ejemplo cada metro de la cinta, para cubrir todo el cambio.")],
  ["luxmeter", L("Abiotic readings", "Lecturas abióticas"), L("At every quadrat you also measure a non-living factor, such as light intensity (in lux), temperature or soil pH. Then you can look for a correlation.", "En cada cuadrante también mides un factor no vivo, como la intensidad de luz (en lux), la temperatura o el pH del suelo. Así puedes buscar una correlación.")],
];
const NOTICE = [
  { p: "woodland", x: .55, y: .72, t: () => L("Grass grows in a strip down the middle of the track, but the bare earth on either side is where feet and wheels press down.", "La hierba crece en una franja en el centro del camino, pero la tierra desnuda a los lados es donde pisan los pies y las ruedas.") },
  { p: "woodland", x: .12, y: .6, t: () => L("Tall ferns and bushes grow at the edges. The kinds of plants change as you move away from the path.", "En los bordes crecen helechos altos y arbustos. Los tipos de plantas cambian al alejarte del sendero.") },
  { p: "woodland", x: .8, y: .12, t: () => L("The tree canopy covers the sides. Less light reaches the ground there than over the open track.", "Las copas de los árboles cubren los lados. Allí llega menos luz al suelo que sobre el camino abierto.") },
  { p: "woodland", x: .46, y: .52, t: () => L("Compacted, trampled soil: few plants survive here even though the light is good.", "Suelo pisado y compactado: aquí sobreviven pocas plantas aunque haya buena luz.") },
  { p: "luxmeter", x: .25, y: .3, t: () => L("The white dome is the sensor. Point it the same way, at the same height, for every reading.", "La cúpula blanca es el sensor. Oriéntala igual y a la misma altura en cada lectura.") },
  { p: "luxmeter", x: .73, y: .2, t: () => L("The screen shows light intensity in lux. A number is better evidence than saying a place looks bright.", "La pantalla muestra la intensidad de luz en lux. Un número es mejor evidencia que decir que un sitio parece luminoso.") },
];

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: a REAL woodland track. Tap the best place to lay a transect to study how plants change across the path.", "Comprueba en la foto: un camino de bosque REAL. Toca el mejor lugar para tender un transecto y estudiar cómo cambian las plantas a través del sendero.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:520px"><img src="${img("woodland")}" alt="${L("A track through a wood with bare trampled earth, a grass strip, ferns and trees", "Un camino en un bosque con tierra pisada, una franja de hierba, helechos y árboles")}">
          ${[[.55, .85, "1"], [.5, .1, "2"], [.9, .5, "3"]].map(p => `<button type="button" class="cc-pin" data-s="${p[2]}" style="left:${p[0] * 100}%;top:${p[1] * 100}%" aria-label="${p[2]}">${p[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["woodland", "quadrat", "luxmeter"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#f4d23a", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "1") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! Lay the tape from one side, across the trampled path, to the other side. It then crosses every change.", "¡Sí! Tiende la cinta de un lado, a través del sendero pisado, hasta el otro lado. Así cruza todos los cambios."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "2" ? L("That is the canopy high above. A transect is laid on the ground.", "Eso son las copas, muy arriba. Un transecto se tiende en el suelo.") : L("That is a bush at one edge only. A line there would not cross the path, so you would miss the change.", "Eso es un arbusto en un solo borde. Una línea ahí no cruzaría el sendero y no verías el cambio."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt, w) => `<div><div class="cc-photo" style="max-width:${w}px"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Two REAL photos: a woodland track and a light meter. Tap every pin. Nothing here is marked.", "Dos fotos REALES: un camino de bosque y un luxómetro. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("woodland", L("A woodland track with a trampled path", "Un camino de bosque con un sendero pisado"), 520)}${fig("luxmeter", L("A digital lux meter and its sensor", "Un luxómetro digital y su sensor"), 320)}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["woodland", "luxmeter"])}</p>`;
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
        <div class="cc-cams"><button type="button" data-cam="whole">${L("The transect", "El transecto")}</button><button type="button" data-cam="top">${L("From above", "Desde arriba")}</button><button type="button" data-cam="quad">${L("The quadrat", "El cuadrante")}</button><button type="button" data-cam="wood">${L("The woodland", "El bosque")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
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

    const runs = () => st.surveys;
    const fairRuns = () => st.surveys.filter(s => s.fair);
    const bothDone = () => fairRuns().length >= 1;
    const ALLTABS = ["plan", "survey", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivs", L("The distance along the transect (0 m to 10 m)", "La distancia a lo largo del transecto (0 m a 10 m)"), "iv"], ["dvc", L("The percentage cover of grass in each quadrat", "El porcentaje de cobertura de hierba en cada cuadrante"), "dv"],
      ["dvs", L("The number of different plant species in each quadrat", "El número de especies de plantas distintas en cada cuadrante"), "dv"], ["cvq", L("The size of the quadrat (always 1 m by 1 m)", "El tamaño del cuadrante (siempre de 1 m por 1 m)"), "cv"],
      ["cvn", L("The gap between quadrats (always every 1 m, on the same side of the tape)", "La separación entre cuadrantes (siempre cada 1 m, del mismo lado de la cinta)"), "cv"], ["cva", L("The time of day when all the light readings are taken", "La hora del día en que se toman todas las lecturas de luz"), "cv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "survey") return (runs().length >= 1 ? 1 : 0) + (bothDone() ? 1 : 0) + (fairRuns().some(s => !s.auto) || fairRuns().length >= 2 ? 1 : 0);
      if (t === "graph") return (st.plot.cover && st.plot.light ? 1 : 0) + (st.rank ? 1 : 0) + (st.ev1 && st.ev2 && st.ev3 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and method", "Variables y método")], survey: [L("Run the transect", "Recorre el transecto"), L("Every metre", "Cada metro")], graph: [L("Graphs", "Gráficas"), L("Find the pattern", "Busca el patrón")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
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
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? rows.map(s => `<p class="cc-sub">${L("Transect", "Transecto")} ${s.rep} ${s.fair ? "✓" : "✗"}</p><div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Distance (m)", "Distancia (m)")}</th><th>${L("Light (lux)", "Luz (lux)")}</th><th>${L("Grass cover (%)", "Hierba (%)")}</th><th>${L("Species", "Especies")}</th></tr></thead><tbody>${s.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("")}</tbody></table></div>`).join("") + `<p class="cc-hint">${L("Every quadrat is also logged in your Investigation Record. Only fair transects count towards the graphs.", "Cada cuadrante también queda en tu Registro. Solo los transectos justos cuentan para las gráficas.")}</p>` : `<p class="cc-hint">${L("No transects yet. Go to the Run the transect station.", "Aún no hay transectos. Ve a la estación Recorre el transecto.")}</p>`}`;
    }
    function render() { ({ plan: renderPlan, survey: renderSurvey, graph: renderGraph, exam: renderExam })[st.tab](); }

    /* ---- Plan ---- */
    function quick(key, opts, ans, why) {
      if (st.plan[key]) return `<div class="cc-fb good">${why}</div>`;
      const idx = opts.map((o, i) => i); const r = rng(key.length * 77 + 9); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      return `<div class="cc-steps et-qk" data-key="${key}" data-ans="${ans}">${idx.map(i => `<button type="button" class="cc-chip" data-i="${i}">${opts[i]}</button>`).join("")}</div><div class="cc-fb" role="status"></div>`;
    }
    function renderPlan() {
      B.zone("whole"); B.clearQ();
      const lab = { iv: L("Independent", "Independiente"), dv: L("Dependent", "Dependiente"), cv: L("Control", "De control") };
      panel.innerHTML = `<h3 class="cc-h">${L("Plan a fair survey", "Planifica un muestreo justo")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Method: how should the quadrats be placed for this question?", "Método: ¿cómo deben colocarse los cuadrantes para esta pregunta?")}</p>${quick("meth", [L("Systematically, at every metre along a tape laid straight across the path from side to side", "De forma sistemática, cada metro de una cinta tendida recta a través del sendero de lado a lado"), L("At random coordinates anywhere in the wood, so that every part has an equal chance of being picked", "En coordenadas al azar en cualquier parte del bosque, para que todas tengan la misma oportunidad"), L("Only in the places where the largest number of different plants can be seen from the path", "Solo en los sitios donde desde el sendero se ve el mayor número de plantas distintas"), L("In a single spot beside the path, which is then measured eleven times to check the counting", "En un único punto junto al sendero, medido once veces para comprobar el recuento")], 0, L("A transect with regular intervals shows how distribution changes across the habitat.", "Un transecto con intervalos regulares muestra cómo cambia la distribución a través del hábitat."))}
        <p class="cc-q">${L("Safety: which is the sensible precaution in the wood?", "Seguridad: ¿cuál es la precaución sensata en el bosque?")}</p>${quick("safe", [L("Stay with the group, watch for trip hazards, avoid touching unknown plants and wash your hands", "No separarse del grupo, cuidado con tropezar, no tocar plantas desconocidas y lavarse las manos"), L("Spread out along different paths so that several transects can be finished much more quickly", "Dispersarse por distintos senderos para terminar varios transectos mucho más rápido"), L("Pick a sample of every plant in each quadrat and taste any berries to help to identify them", "Recoger una muestra de cada planta y probar las bayas para ayudar a identificarlas"), L("Leave the tape stretched tight at knee height across the path until the lesson is over", "Dejar la cinta tensa a la altura de la rodilla a través del sendero hasta acabar la clase")], 0, L("Group safety, care with trip hazards, no touching or eating unknown plants and washing hands.", "Seguridad en grupo, cuidado con tropezar, no tocar ni comer plantas desconocidas y lavarse las manos."))}`;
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

    /* ---- Run the transect ---- */
    const SETUP = () => [
      [["tapeok", L("Lay an 11 m tape in a straight line from one side, across the path, to the other", "Tender una cinta de 11 m en línea recta desde un lado, a través del sendero, hasta el otro"), 1], ["tapebad", L("Walk about and choose some interesting places near the path to look at", "Caminar y elegir algunos sitios interesantes cerca del sendero para mirar"), 0]],
      [["sysok", L("Place the quadrat every metre along the tape, always on the same side", "Colocar el cuadrante cada metro de la cinta, siempre del mismo lado"), 1], ["sysbad", L("Place quadrats only where the plants look thick and green", "Colocar cuadrantes solo donde las plantas se ven densas y verdes"), 0]],
      [["timeok", L("Take every light reading at the same height, one straight after another", "Tomar todas las lecturas de luz a la misma altura, una tras otra"), 1], ["timebad", L("Take some readings now and the rest this evening when it is convenient", "Tomar unas lecturas ahora y el resto por la tarde cuando convenga"), 0]],
    ];
    const SETUPMSG = () => ({ tapebad: L("no tape was laid, so the positions are not known", "no se tendió la cinta, así que no se conocen las posiciones"), sysbad: L("the quadrats were placed by eye, which is biased", "los cuadrantes se colocaron a ojo, lo que sesga"), timebad: L("light readings taken at different times cannot be compared", "las lecturas de luz tomadas a horas distintas no se pueden comparar") });
    function newCur() { return { step: 0, flags: [], rows: [], stage: "setup", lux: null, wrong: 0, auto: false }; }
    const repOf = () => st.surveys.length + 1;
    const lux = i => LIGHT[i];
    function record(c, i) {
      const rep = repOf(), sp = SPECIES[i];
      c.rows.push([i, LIGHT[i], COVER[i], sp]);
      sim.recordTrial({ exp: `${L("Transect", "Transecto")} ${rep}`, cond: `${i} m`, rep, res: `${L("light", "luz")} ${LIGHT[i]} lux; ${L("grass cover", "cobertura de hierba")} ${COVER[i]}%; ${sp} ${L("species", "especies")}; pH ${PH[i]}`, notes: c.flags.length ? c.flags.map(k => SETUPMSG()[k]).join("; ") : (c.auto ? L("fair test (filled in automatically)", "prueba justa (automática)") : L("fair test", "prueba justa")) });
    }
    function renderSurvey() {
      if (!st.cur) st.cur = newCur();
      const c = st.cur, i = c.rows.length;
      if (c.stage === "count" && i < POS) { B.place(i); if (c.lux != null) B.meter(c.lux); B.zone("quad"); } else B.zone("whole");
      let html = `<h3 class="cc-h">${L("Run the transect", "Recorre el transecto")}</h3>`;
      if (c.stage === "setup") {
        const g = SETUP();
        html += `<p class="cc-sub">${L("Set up the transect. Choose the correct way for each step.", "Prepara el transecto. Elige la forma correcta en cada paso.")}</p>
          <div class="cc-steps et-steps">${g.map((grp, n) => grp.map((s, j) => `<button type="button" class="cc-btn${c.step > n ? " is-done" : ""}" data-setup="${s[0]}" ${c.step === n ? "" : "disabled"}>${n + 1}${String.fromCharCode(97 + j)}. ${s[1]}</button>`).join("")).join("")}</div>`;
      } else if (c.stage === "count") {
        html += `<p class="cc-sub">${L("Quadrat at", "Cuadrante en")} <b>${i} m</b> · ${i + 1} / ${POS}</p>`;
        if (c.lux == null) html += `<div class="cc-row" style="margin:10px 0"><button type="button" class="cc-btn et-lux">${L("🔆 Take the light meter reading", "🔆 Tomar la lectura del luxómetro")}</button>${i >= 4 ? `<button type="button" class="cc-btn et-auto">${L("Finish the transect for me", "Terminar el transecto por mí")}</button>` : ""}</div>`;
        else html += `<div class="cc-fb good">${L("Light meter:", "Luxómetro:")} <b>${c.lux} lux</b></div>
          <div class="cc-row" style="align-items:flex-start;gap:12px;flex-wrap:wrap"><canvas class="et-plan" width="300" height="300" style="width:min(300px,100%);height:auto;border-radius:8px" aria-label="${L(`Top view of the quadrat: ${COVER[i]} of 100 squares contain grass, ${SPECIES[i]} species`, `Vista superior del cuadrante: ${COVER[i]} de 100 cuadrados tienen hierba, ${SPECIES[i]} especies`)}"></canvas>
          <p class="cc-sub" style="flex:1;min-width:150px">${L("Key", "Clave")}: ${KINDS.map(k => `<span style="display:inline-block;margin:2px 6px 2px 0"><i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${k.col};border:1px solid #888;vertical-align:-1px"></i> ${L(k.en, k.es)}</span>`).join("")}</p></div>
          <p class="cc-q">${L("Percentage cover of grass: each small square is 1%. Estimate it (within 5% is accepted).", "Cobertura de hierba: cada cuadrado pequeño es un 1%. Estímala (se acepta con un 5% de margen).")}</p>
          <div class="cc-row"><input class="et-cov et-num" type="number" min="0" max="100" inputmode="numeric" aria-label="${L("Grass cover percent", "Porcentaje de hierba")}" style="width:90px;font-size:1.2rem;padding:6px"> %</div>
          <p class="cc-q">${L("How many different species are in the quadrat (grass counts as one)?", "¿Cuántas especies distintas hay en el cuadrante (la hierba cuenta como una)?")}</p>
          <div class="cc-row"><input class="et-spp et-num" type="number" min="0" max="10" inputmode="numeric" aria-label="${L("Number of species", "Número de especies")}" style="width:90px;font-size:1.2rem;padding:6px"> <button type="button" class="cc-btn et-check">${L("Record this quadrat", "Anotar este cuadrante")}</button></div>`;
        html += `<div class="cc-fb" role="status"></div>`;
      } else {
        const s = st.surveys[st.surveys.length - 1];
        html += `<div class="cc-fb ${s.fair ? "good" : "bad"}">${L("Transect complete: 11 quadrats recorded.", "Transecto completo: 11 cuadrantes anotados.")} ${s.fair ? L("A fair test: it counts towards your graphs.", "Una prueba justa: cuenta para tus gráficas.") : L("Method warning: ", "Aviso de método: ") + s.faults.join("; ") + ". " + L("This run is not a fair test and is not used in your conclusions.", "Este recorrido no es una prueba justa y no se usa en tus conclusiones.")}</div>
          <div class="cc-row"><button type="button" class="cc-btn cc-next">${L("Repeat the transect", "Repetir el transecto")}</button></div>`;
      }
      panel.innerHTML = html;
      const say = (m, good) => { const f = panel.querySelector(".cc-fb:last-of-type"); if (f) { f.className = "cc-fb " + (good ? "good" : "bad"); f.textContent = m; } };
      const cv = panel.querySelector(".et-plan"); if (cv) drawPlan(cv, i);
      panel.querySelectorAll("[data-setup]").forEach(b => b.addEventListener("click", () => {
        if (!safety(b, L("Field safety first: stay together, watch for trip hazards and do not touch unknown plants.", "Primero la seguridad: no separarse, cuidado con tropezar y no tocar plantas desconocidas."))) return;
        const k = b.dataset.setup; if (SETUPMSG()[k]) c.flags.push(k);
        c.step++; sfx(SETUPMSG()[k] ? "bad" : "ok");
        if (c.step >= 3) { c.stage = "count"; if (!c.flags.length) { gain(15, b); sim.award("do-setup", L("Transect Laid", "Transecto tendido")); } }
        sim.saveState(); renderSurvey();
      }));
      const lb = panel.querySelector(".et-lux"); if (lb) lb.addEventListener("click", () => { c.lux = lux(i); c.wrong = 0; sim.saveState(); sfx("ok"); renderSurvey(); });
      const ab = panel.querySelector(".et-auto"); if (ab) ab.addEventListener("click", () => { c.auto = true; while (c.rows.length < POS) record(c, c.rows.length); finish(ab); });
      const cb = panel.querySelector(".et-check"); if (cb) {
        const cov = panel.querySelector(".et-cov"), spp = panel.querySelector(".et-spp");
        const go = () => {
          if (cov.value === "" || spp.value === "") { shake(cb); say(L("Type both answers first.", "Escribe primero las dos respuestas."), false); return; }
          const okC = Math.abs(+cov.value - COVER[i]) <= 5, okS = +spp.value === SPECIES[i];
          if (okC && okS) { record(c, i); c.lux = null; sfx("ok"); burstAt(cb, "#f4d23a", 12); B.burst(0x9ff06a); gain(5, cb); if (c.rows.length >= POS) return finish(cb); sim.saveState(); renderSurvey(); return; }
          c.wrong++; shake(cb); sfx("bad"); sim.saveState();
          const names = present(i).map(kindName).join(", ");
          if (!okC) say(c.wrong >= 3 ? L(`Grass fills ${COVER[i]} of the 100 squares.`, `La hierba ocupa ${COVER[i]} de los 100 cuadrados.`) : L("Look again at the cover: count the grass squares row by row, or count the bare ones and subtract from 100.", "Mira otra vez la cobertura: cuenta los cuadrados con hierba fila por fila, o cuenta los desnudos y réstalos de 100."), false);
          else say(c.wrong >= 3 ? L(`The species here are: ${names}.`, `Las especies aquí son: ${names}.`) : L("Look again at the species: use the key and count each different kind once.", "Mira otra vez las especies: usa la clave y cuenta cada tipo una sola vez."), false);
        };
        cb.addEventListener("click", go); [cov, spp].forEach(x => x.addEventListener("keydown", e => { if (e.key === "Enter") go(); }));
      }
      const nb = panel.querySelector(".cc-next"); if (nb) nb.addEventListener("click", () => { st.cur = newCur(); sim.saveState(); renderSurvey(); });
    }
    function finish(el) {
      const c = st.cur, ok = !c.flags.length;
      st.surveys.push({ rep: repOf(), rows: c.rows.slice(), fair: ok, auto: c.auto, faults: c.flags.map(k => SETUPMSG()[k]) });
      sim.setResult("transects_completed", st.surveys.length); sim.setResult("safety_lapses", st.lapses);
      c.stage = "done"; c.lux = null; sfx(ok ? "win" : "bad"); B.clearQ();
      if (ok) gain(25, el);
      sim.award("do-first", L("First Transect", "Primer transecto"));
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
      B.zone("wood");
      const have = bothDone(), rows = have ? fairRuns()[fairRuns().length - 1].rows : null;
      const ev = (key, qq, opts) => `<p class="cc-q">${qq}</p><div class="cc-steps">${opts.map(o => `<button type="button" class="cc-chip${st[key] && o[1] === "a" ? " is-on" : ""}" data-${key}="${o[1]}" ${st[key] ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>`;
      const FA = [["tramp", L("Trampling: feet compact the soil and damage the plants", "Pisoteo: los pies compactan el suelo y dañan las plantas")], ["dark", L("It is too dark there for any plant to photosynthesise", "Está demasiado oscuro para que cualquier planta haga fotosíntesis")], ["quad", L("The quadrat was a smaller size at that point", "En ese punto el cuadrante era más pequeño")], ["rand", L("The quadrat was placed there at random", "El cuadrante se colocó ahí al azar")]];
      panel.innerHTML = `<h3 class="cc-h">${L("Look for a pattern", "Busca un patrón")}</h3>
        <p class="cc-sub">${have ? L("Plot your fair transect: grass cover and light intensity at every metre. The scatter graph then tests for a correlation.", "Dibuja tu transecto justo: cobertura de hierba y luz en cada metro. El gráfico de dispersión busca después una correlación.") : L("Complete a fair transect first.", "Completa antes un transecto justo.")}</p>
        <div class="cc-steps"><button type="button" class="cc-chip${st.plot.cover ? " is-on" : ""}" data-pd="cover" ${have && !st.plot.cover ? "" : "disabled"}>${L("Plot grass cover", "Dibujar la hierba")}</button><button type="button" class="cc-chip${st.plot.light ? " is-on" : ""}" data-pd="light" ${have && !st.plot.light ? "" : "disabled"}>${L("Plot light intensity", "Dibujar la luz")}</button></div>
        <canvas class="et-graph" data-g="c" width="640" height="300" aria-label="${L("Bar chart of grass cover at each metre", "Gráfica de barras de la cobertura de hierba en cada metro")}"></canvas>
        <canvas class="et-graph" data-g="l" width="640" height="300" aria-label="${L("Bar chart of light intensity at each metre", "Gráfica de barras de la luz en cada metro")}"></canvas>
        <canvas class="et-graph" data-g="s" width="640" height="300" aria-label="${L("Scatter graph of grass cover against light intensity", "Gráfico de dispersión de la hierba frente a la luz")}"></canvas>
        <p class="cc-q">${L("At 5 m the light is brightest, but grass cover is low. What is the most likely reason?", "A 5 m la luz es máxima, pero hay poca hierba. ¿Cuál es la razón más probable?")}</p>
        <div class="cc-steps">${FA.map(k => `<button type="button" class="cc-chip${st.rank === k[0] ? " is-on" : ""}" data-rk="${k[0]}" ${st.rank ? "disabled" : ""}>${k[1]}</button>`).join("")}</div>
        ${ev("ev1", L("Away from the trampled centre, what does the scatter graph show?", "Lejos del centro pisado, ¿qué muestra el gráfico de dispersión?"), [[L("A positive correlation: where light intensity is higher, grass cover tends to be higher", "Una correlación positiva: donde hay más luz, la cobertura de hierba tiende a ser mayor"), "a"], [L("A negative correlation: where light intensity is higher, grass cover tends to be lower", "Una correlación negativa: donde hay más luz, la cobertura de hierba tiende a ser menor"), "b"], [L("No correlation: the grass cover changes without any link to the light intensity", "Sin correlación: la cobertura de hierba cambia sin ninguna relación con la luz"), "c"], [L("A proof that light is the only factor that controls where the grass is able to grow", "Una prueba de que la luz es el único factor que controla dónde puede crecer la hierba"), "d"]])}
        ${ev("ev2", L("Why was the quadrat placed systematically along a transect instead of at random?", "¿Por qué se colocó el cuadrante de forma sistemática en un transecto y no al azar?"), [[L("To show how the distribution changes from one side of the habitat to the other", "Para mostrar cómo cambia la distribución de un lado del hábitat al otro"), "a"], [L("To estimate the total number of plants in the whole wood from only one straight line", "Para estimar el número total de plantas de todo el bosque con una sola línea"), "b"], [L("To remove the effect of every abiotic factor apart from the one that is being measured", "Para eliminar el efecto de todos los factores abióticos menos el que se mide"), "c"], [L("To make sure that each quadrat contains the same number of different plant species", "Para asegurar que cada cuadrante tenga el mismo número de especies distintas"), "d"]])}
        ${ev("ev3", L("How could the conclusion be made more reliable?", "¿Cómo podría hacerse más fiable la conclusión?"), [[L("Repeat with several transects across different parts of the path and average them", "Repetir con varios transectos en distintas partes del sendero y hacer la media"), "a"], [L("Use only the quadrats whose results fit the pattern that was predicted beforehand", "Usar solo los cuadrantes cuyos resultados encajan con el patrón predicho"), "b"], [L("Measure the light on a different day for each quadrat along the same transect line", "Medir la luz un día distinto en cada cuadrante de la misma línea"), "c"], [L("Move the quadrats closer to the plants so that every one of them looks much fuller", "Acercar los cuadrantes a las plantas para que todos parezcan mucho más llenos"), "d"]])}
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb:last-of-type");
      const cats = (f, color) => (rows || LIGHT.map((_, i) => [i, 0, 0, 0])).map(r => ({ label: String(r[0]), val: f(r), color: r[0] === 5 ? "#ff8a5c" : color, fmt: v => v }));
      barChart(panel.querySelector("[data-g=c]"), cats(r => r[2], "#8fe05a"), 100, L("grass cover (%)", "hierba (%)"), st.plot.cover);
      barChart(panel.querySelector("[data-g=l]"), cats(r => r[1], "#f4d23a"), 12000, L("light intensity (lux)", "intensidad de luz (lux)"), st.plot.light);
      scatter(panel.querySelector("[data-g=s]"), st.plot.cover && st.plot.light ? rows : null);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plot[b.dataset.pd] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderGraph(); hud(); check(); }));
      panel.querySelectorAll("[data-rk]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.rk === "tramp") { st.rank = "tramp"; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes. Trampling is a second factor that acts at the centre of the path, so light alone cannot explain the grass cover there.", "Sí. El pisoteo es un segundo factor que actúa en el centro del sendero, así que la luz sola no explica la hierba ahí.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Check your data: the light reading at 5 m, and the size of the quadrat. What happens to the ground in the middle of a path?", "Revisa tus datos: la luz a 5 m y el tamaño del cuadrante. ¿Qué le pasa al suelo en el centro de un sendero?"); }
      }));
      const wireEv = (key, msg, hint) => panel.querySelectorAll(`[data-${key}]`).forEach(b => b.addEventListener("click", () => {
        if (b.dataset[key] === "a") { st[key] = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(msg); hud(); check(); } else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = hint; }
      }));
      wireEv("ev1", L("Yes. Remember that a correlation shows two things change together; it does not by itself prove one causes the other.", "Sí. Recuerda que una correlación muestra que dos cosas cambian juntas; por sí sola no demuestra que una cause la otra."), L("Follow the green points from the dim end to the bright end.", "Sigue los puntos verdes desde el extremo oscuro hasta el luminoso."));
      wireEv("ev2", L("Yes: a transect shows change across a habitat. Random quadrats are for estimating a population.", "Sí: un transecto muestra el cambio a través de un hábitat. Los cuadrantes aleatorios sirven para estimar una población."), L("Think about what the line across the path lets you see that scattered quadrats would not.", "Piensa qué permite ver la línea a través del sendero que no verías con cuadrantes dispersos."));
      wireEv("ev3", L("Yes: repeat transects show whether the pattern is typical, and averaging reduces the effect of unusual patches.", "Sí: repetir transectos muestra si el patrón es típico, y la media reduce el efecto de zonas raras."), L("A reliable result is one you get again with more, fairly collected, data.", "Un resultado fiable es el que vuelves a obtener con más datos recogidos con justicia."));
    }
    function scatter(cv, rows) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 64, mb = 50, mt = 16, mr = 20, X = v => ml + v / 12000 * (W - ml - mr), Y = v => H - mb - v / 100 * (H - mb - mt);
      g.fillStyle = "#10230f"; g.fillRect(0, 0, W, H); g.font = "12px sans-serif";
      for (let k = 0; k <= 4; k++) { g.strokeStyle = "rgba(255,255,255,.12)"; g.beginPath(); g.moveTo(ml, Y(k * 25)); g.lineTo(W - mr, Y(k * 25)); g.stroke(); g.fillStyle = "#d9f0c8"; g.textAlign = "right"; g.fillText(k * 25, ml - 6, Y(k * 25) + 4); g.textAlign = "center"; g.fillText(k * 3000, X(k * 3000), H - mb + 18); }
      g.strokeStyle = "#f2ffe8"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      (rows || []).forEach(r => { const odd = r[0] === 5; g.fillStyle = odd ? "#ff8a5c" : "#8fe05a"; g.beginPath(); g.arc(X(r[1]), Y(r[2]), 6, 0, 7); g.fill(); if (odd) { g.fillStyle = "#ffd2c0"; g.textAlign = "right"; g.fillText("5 m", X(r[1]) - 10, Y(r[2]) + 4); } });
      g.fillStyle = "#f2ffe8"; g.font = "bold 12px sans-serif"; g.textAlign = "center"; g.fillText(L("light intensity (lux)", "intensidad de luz (lux)"), (ml + W - mr) / 2, H - 10);
      g.save(); g.translate(14, (H - mb) / 2); g.rotate(-Math.PI / 2); g.fillText(L("grass cover (%)", "hierba (%)"), 0, 0); g.restore();
    }

    /* ---- Exam room ---- */
    const EXAM = () => {
      const q = (qq, o, e) => ({ q: qq, o, a: 0, e });
      return [
        q(L("What is a transect?", "¿Qué es un transecto?"), [L("A line across a habitat along which samples are taken", "Una línea a través de un hábitat a lo largo de la cual se muestrea"), L("A square frame that marks out a known area of ground", "Un marco cuadrado que delimita una superficie de suelo"), L("A meter that measures how much light reaches the ground", "Un medidor de cuánta luz llega al suelo"), L("A list of the species that were found in a habitat", "Una lista de las especies encontradas en un hábitat")], L("A transect is a line, often a tape, along which you sample.", "Un transecto es una línea, a menudo una cinta, a lo largo de la cual muestreas.")),
        q(L("In systematic sampling along a transect, where are the quadrats placed?", "En el muestreo sistemático de un transecto, ¿dónde se colocan los cuadrantes?"), [L("At regular intervals along the line", "A intervalos regulares a lo largo de la línea"), L("At random coordinates anywhere nearby", "En coordenadas aleatorias cerca de allí"), L("Only where the rarest plants are growing", "Solo donde crecen las plantas más raras"), L("Where the student finds it easiest to kneel", "Donde sea más cómodo arrodillarse")], L("Regular spacing shows the change along the line.", "La separación regular muestra el cambio a lo largo de la línea.")),
        q(L("Why is percentage cover often used for grass instead of counting plants?", "¿Por qué se usa a menudo el porcentaje de cobertura para la hierba en vez de contar plantas?"), [L("Individual grass plants are hard to tell apart and count", "Las plantas de hierba son difíciles de distinguir y contar"), L("Grass is too tall to fit inside an ordinary quadrat frame", "La hierba es demasiado alta para caber en un cuadrante normal"), L("Counting plants would always give a negative result", "Contar plantas daría siempre un resultado negativo"), L("Grass does not photosynthesise and so is not counted", "La hierba no hace fotosíntesis y por eso no se cuenta")], L("Grass spreads and tangles, so the area it covers is more practical.", "La hierba se extiende y se enreda, así que es más práctico medir la superficie que cubre.")),
        q(L("A quadrat has 100 small squares and grass fills 35 of them. What is the percentage cover?", "Un cuadrante tiene 100 cuadrados pequeños y la hierba ocupa 35. ¿Cuál es la cobertura?"), [L("35%", "35%"), L("65%", "65%"), L("3.5%", "3,5%"), L("135%", "135%")], L("Each square is 1%.", "Cada cuadrado es un 1%.")),
        q(L("Which of these is an abiotic factor you could measure along a transect?", "¿Cuál de estos es un factor abiótico que podrías medir a lo largo de un transecto?"), [L("Soil pH", "El pH del suelo"), L("Number of rabbits", "El número de conejos"), L("Disease in the grass", "Una enfermedad de la hierba"), L("Competing plants", "Plantas competidoras")], L("Abiotic means non-living.", "Abiótico significa no vivo.")),
        q(L("Why should all the light readings be taken at about the same time?", "¿Por qué deben tomarse todas las lecturas de luz más o menos a la misma hora?"), [L("Light changes during the day, so the readings could not be compared", "La luz cambia durante el día y no se podrían comparar las lecturas"), L("A lux meter only works for a few minutes after it is switched on", "El luxómetro solo funciona unos minutos tras encenderlo"), L("The plants move across the transect as the sun goes down", "Las plantas se mueven por el transecto al bajar el sol"), L("The quadrat becomes smaller when the temperature falls", "El cuadrante se hace más pequeño cuando baja la temperatura")], L("Keep other variables the same so comparisons are fair.", "Mantén las demás variables iguales para comparar con justicia.")),
        q(L("A graph shows soil moisture and moss cover rising together. What does this show?", "Una gráfica muestra que la humedad del suelo y el musgo suben juntos. ¿Qué indica?"), [L("A positive correlation between the two", "Una correlación positiva entre ambos"), L("A negative correlation between the two", "Una correlación negativa entre ambos"), L("Proof that moss makes the soil wet", "Una prueba de que el musgo moja el suelo"), L("That there is no link between them", "Que no hay ninguna relación")], L("Both rise together: positive correlation. It is not proof of cause.", "Ambos suben juntos: correlación positiva. No prueba la causa.")),
        q(L("Few plants grow in the middle of a footpath. What is the most likely reason?", "Crecen pocas plantas en el centro de un sendero. ¿Cuál es la razón más probable?"), [L("Trampling damages plants and compacts the soil", "El pisoteo daña las plantas y compacta el suelo"), L("The path receives far too little sunlight to support them", "El sendero recibe demasiada poca luz para mantenerlas"), L("The quadrat cannot be placed flat on a footpath", "El cuadrante no puede apoyarse plano en un sendero"), L("Plants avoid growing where a tape has been laid", "Las plantas evitan crecer donde se ha puesto una cinta")], L("Trampling is a factor that acts along paths.", "El pisoteo es un factor que actúa en los senderos.")),
        q(L("What does biodiversity of plants in a quadrat refer to?", "¿A qué se refiere la biodiversidad de plantas en un cuadrante?"), [L("The number of different species present", "El número de especies distintas presentes"), L("The height of the tallest plant present", "La altura de la planta más alta"), L("The total area of bare soil present", "La superficie total de suelo desnudo"), L("The colour of the most common plant", "El color de la planta más común")], L("More species means greater diversity.", "Más especies significa más diversidad.")),
        q(L("How could a student check that a transect result is reliable?", "¿Cómo puede un alumno comprobar que el resultado de un transecto es fiable?"), [L("Repeat with more transects and compare the patterns", "Repetir con más transectos y comparar los patrones"), L("Copy the first set of results into a second table", "Copiar los primeros resultados en otra tabla"), L("Remove any result that does not fit the prediction", "Quitar los resultados que no encajen con la predicción"), L("Use a different quadrat size for every position", "Usar un tamaño de cuadrante distinto en cada posición")], L("Repeats show whether the pattern holds.", "Las repeticiones muestran si el patrón se mantiene.")),
      ];
    };
    function renderExam() {
      B.zone("whole"); B.clearQ();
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
      const all = bothDone() && st.plot.cover && st.plot.light && st.rank && st.ev1 && st.ev2 && st.ev3;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#d9f0c8">${L("The bonus game unlocks when you have a fair transect, both graphs and the four evaluation questions.", "El juego extra se desbloquea con un transecto justo, las dos gráficas y las cuatro preguntas de evaluación.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🌿</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You laid a transect, sampled systematically, measured light, recorded cover and species, graphed the data and judged the pattern. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Tendiste un transecto, muestreaste de forma sistemática, mediste la luz, anotaste cobertura y especies, dibujaste los datos y juzgaste el patrón. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("quadrats logged", "cuadrantes")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Transect Expert", "Experto en transectos")); burstAt(fin.firstElementChild, "#f4d23a", 26); }
      sim.setScienceMethod({
        observation: L("On a woodland track the ground changes from shaded undergrowth at the sides to an open, trampled path in the middle, and the plants look different along the way.", "En un camino de bosque el suelo cambia de maleza sombreada en los lados a un sendero abierto y pisado en el centro, y las plantas se ven distintas a lo largo del recorrido."),
        question: L("How does the distribution of plants change across a woodland path, and is it related to light intensity?", "¿Cómo cambia la distribución de las plantas a través de un sendero del bosque y se relaciona con la intensidad de la luz?"),
        hypothesis: L("If light intensity is higher then grass cover and the number of species will be greater, because more light allows more photosynthesis.", "Si la intensidad de la luz es mayor, la cobertura de hierba y el número de especies serán mayores, porque más luz permite más fotosíntesis."),
        variables: L("Independent = distance along the transect (and the light intensity there). Dependent = percentage cover of grass and number of species. Controlled = 1 m quadrat, every 1 m on the same side of the tape, readings at the same height and time.", "Independiente = la distancia en el transecto (y la luz allí). Dependientes = cobertura de hierba y número de especies. Controladas = cuadrante de 1 m, cada 1 m del mismo lado de la cinta, lecturas a la misma altura y hora."),
        results: L("See the results table and Investigation Record: light intensity, grass cover, number of species and soil pH at each metre.", "Ver la tabla de resultados y el Registro: luz, cobertura de hierba, número de especies y pH del suelo en cada metro."),
        analysis: L("Away from the centre, grass cover and species number rose as light intensity rose. At 5 m the light was highest but cover and species were low, because of trampling.", "Lejos del centro, la hierba y las especies aumentaron con la luz. A 5 m la luz era máxima pero había poca cobertura y pocas especies, por el pisoteo."),
        conclusion: L("There is a positive correlation between light intensity and plant cover except on the trampled path, so light is important but is not the only factor.", "Hay una correlación positiva entre la luz y la cobertura de plantas salvo en el sendero pisado: la luz es importante pero no es el único factor."),
        reflection: L("One transect is a small sample and correlation does not prove cause. More transects and measuring soil compaction and moisture would improve it.", "Un transecto es una muestra pequeña y la correlación no demuestra la causa. Más transectos y medir la compactación y la humedad del suelo lo mejorarían."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }
    hud(); grid(); render(); check();
  },
};

function BONUS() {
  const m = (q, options, hook) => ({ q, options, answer: 0, hook });
  return [
    m(L("A line across a habitat used for sampling is a...", "Una línea a través de un hábitat para muestrear es un..."), [L("transect", "transecto"), L("quadrat", "cuadrante"), L("meter", "medidor")], L("Transect = a line across.", "Transecto = una línea que cruza.")),
    m(L("Placing quadrats every metre is called...", "Colocar cuadrantes cada metro se llama..."), [L("systematic sampling", "muestreo sistemático"), L("random sampling", "muestreo aleatorio"), L("biased sampling", "muestreo sesgado")], L("Regular steps = systematic.", "Pasos regulares = sistemático.")),
    m(L("Light intensity is measured in...", "La intensidad de la luz se mide en..."), [L("lux", "lux"), L("pH", "pH"), L("metres", "metros")], L("Lux = light.", "Lux = luz.")),
    m(L("Grass fills 20 of 100 squares. Cover is...", "La hierba ocupa 20 de 100 cuadrados. La cobertura es..."), [L("20%", "20%"), L("80%", "80%"), L("2%", "2%")], L("One square = 1%.", "Un cuadrado = 1%.")),
    m(L("Both values rise together. That is a...", "Los dos valores suben juntos. Eso es una..."), [L("positive correlation", "correlación positiva"), L("negative correlation", "correlación negativa"), L("fair test", "prueba justa")], L("Up together = positive.", "Suben juntos = positiva.")),
    m(L("A factor that acts in the middle of a path is...", "Un factor que actúa en el centro de un sendero es..."), [L("trampling", "el pisoteo"), L("shade only", "solo la sombra"), L("predation", "la depredación")], L("Feet compact the soil.", "Los pies compactan el suelo.")),
    { type: "order", topic: L("Running a transect", "Hacer un transecto"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Lay the tape across the habitat", "Tender la cinta a través del hábitat"), L("Place the quadrat at 0 m", "Colocar el cuadrante en 0 m"), L("Record plants and light", "Anotar plantas y luz"), L("Plot the results", "Dibujar los resultados")], hook: L("Tape, place, record, plot.", "Cinta, colocar, anotar, dibujar.") },
    { type: "match", topic: L("Match the idea", "Relaciona la idea"), q: L("What does {a} mean here?", "¿Qué significa {a} aquí?"), pairs: [[L("abiotic", "abiótico"), L("light or soil pH", "luz o pH del suelo")], [L("distribution", "distribución"), L("where organisms are found", "dónde están los organismos")], [L("percentage cover", "cobertura"), L("share of squares covered", "proporción de cuadrados cubiertos")], [L("biodiversity", "biodiversidad"), L("number of different species", "número de especies distintas")]], hook: L("Know the words, own the method.", "Conoce las palabras, domina el método.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
