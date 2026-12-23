/* Core Practical 10: Potometer Lab (Pearson Edexcel IGCSE Biology, Paper 2: transport in plants, transpiration).
   A 3D rooftop garden. The student sets up a potometer, then changes ONE factor (light, wind, temperature, humidity) and measures how far
   the air bubble travels in 3 minutes. Results are decided here; bench.js displays them. Timers use setInterval, never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench } from "./bench.js?v=2";

const RANKS = [[0, () => L("Garden Helper", "Ayudante de jardín")], [120, () => L("Plant Scientist", "Científico de plantas")], [300, () => L("Transpiration Expert", "Experto en transpiración")], [520, () => L("Head Botanist", "Botánico jefe")]];
const MAXXP = 900, TICK = 150, MINUTES = 3, BASE = 5; /* mm per minute with ambient conditions */
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const NOISE = [0, .4, -.3, .2, -.2, .5];
const FACT = () => ({
  light: { n: L("Light intensity", "Intensidad de luz"), lv: [[L("Lamp off (room light)", "Lámpara apagada (luz ambiente)"), 1, 0], [L("Lamp 60 cm away", "Lámpara a 60 cm"), 1.3, 60], [L("Lamp 30 cm away", "Lámpara a 30 cm"), 1.7, 30], [L("Lamp 15 cm away", "Lámpara a 15 cm"), 2.2, 15]] },
  wind: { n: L("Wind speed", "Velocidad del viento"), lv: [[L("Fan off", "Ventilador apagado"), 1, 0], [L("Fan on low", "Ventilador suave"), 1.8, 1], [L("Fan on high", "Ventilador fuerte"), 2.8, 2]] },
  temp: { n: L("Temperature", "Temperatura"), lv: [[L("Cool (15 °C)", "Fresco (15 °C)"), .7, 0], [L("Room (22 °C)", "Ambiente (22 °C)"), 1, 1], [L("Warm (32 °C)", "Cálido (32 °C)"), 1.6, 2]] },
  humid: { n: L("Humidity", "Humedad"), lv: [[L("Open air (dry)", "Aire abierto (seco)"), 1, 0], [L("Bag over the shoot (humid)", "Bolsa sobre el brote (húmedo)"), .35, 1]] },
});
const FKEYS = ["light", "wind", "temp", "humid"];
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const reducedMs = ms => document.documentElement.getAttribute("data-reduced-motion") === "on" ? 700 : ms;

const TERMS = [
  ["stomata", L("Stomata are tiny pores in the leaf", "Los estomas son pequeños poros de la hoja"), L("Water vapour leaves the leaf through stomata, mostly on the underside. Guard cells open and close each stoma.", "El vapor de agua sale de la hoja por los estomas, sobre todo en el envés. Las células oclusivas abren y cierran cada estoma.")],
  ["geranium", L("Transpiration is water loss from leaves", "La transpiración es la pérdida de agua de las hojas"), L("Water moves up the xylem, evaporates from the leaves and leaves as water vapour. This pulls more water up the plant, like a drinking straw.", "El agua sube por el xilema, se evapora de las hojas y sale como vapor de agua. Esto tira de más agua hacia arriba, como una pajita.")],
  ["stomata", L("A potometer estimates the rate", "Un potómetro estima la velocidad"), L("As the shoot takes up water, an air bubble moves along a capillary tube. Distance moved divided by time gives an estimate of the rate of transpiration.", "Al absorber agua el brote, una burbuja de aire se mueve por un tubo capilar. La distancia dividida por el tiempo da una estimación de la velocidad de transpiración.")],
];
const NOTICE = [
  { p: "geranium", x: .66, y: .5, t: () => L("A flower on a leafy shoot. Every leaf on the shoot loses water vapour to the air, so the whole plant is slowly drying out unless the roots can replace it.", "Una flor en un brote con hojas. Todas las hojas pierden vapor de agua al aire, así que la planta se va secando si las raíces no lo reponen.") },
  { p: "geranium", x: .9, y: .5, t: () => L("The leaves are broad and thin. A large surface area means more stomata and more water lost.", "Las hojas son anchas y finas. Una gran superficie significa más estomas y más agua perdida.") },
  { p: "geranium", x: .3, y: .55, t: () => L("Out of focus behind: many more leaves. A shoot with more leaves would take up water faster, so a fair test uses the same shoot each time.", "Desenfocadas detrás: muchas más hojas. Un brote con más hojas absorbería agua más rápido, así que una prueba justa usa el mismo brote.") },
  { p: "stomata", x: .51, y: .21, t: () => L("This oval is one stoma. Water vapour escapes through pores like this one.", "Este óvalo es un estoma. El vapor de agua escapa por poros como este.") },
  { p: "stomata", x: .22, y: .05, t: () => L("The scale bar shows 200 micrometres: each stoma is far too small to see without a microscope.", "La barra de escala muestra 200 micrómetros: cada estoma es demasiado pequeño para verse sin microscopio.") },
  { p: "stomata", x: .62, y: .27, t: () => L("There are lots of stomata in this tiny patch: the whole underside of a leaf has thousands.", "Hay muchos estomas en este pequeño trozo: todo el envés de una hoja tiene miles.") },
];

let bench = null, runTimer = null;

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: this is a REAL geranium leaf under a microscope. Tap one stoma (a pore).", "Comprueba en la foto: es una hoja REAL de geranio al microscopio. Toca un estoma (un poro).")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:460px"><img src="${img("stomata")}" alt="${L("The underside of a geranium leaf under a microscope with many oval stomata and a 200 micrometre scale bar", "El envés de una hoja de geranio al microscopio con muchos estomas ovalados y una barra de escala de 200 micrómetros")}">
          ${[[.51, .21, "1"], [.62, .27, "2"], [.22, .05, "3"]].map(s => `<button type="button" class="cc-pin" data-s="${s[2]}" style="left:${s[0] * 100}%;top:${s[1] * 100}%" aria-label="${s[2]}">${s[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["stomata", "geranium"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#f4d23a", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "1") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! That oval is a stoma, a pore that lets water vapour out of the leaf.", "¡Sí! Ese óvalo es un estoma, un poro que deja salir el vapor de agua de la hoja."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "2" ? L("That green fragment is a bit of leaf tissue, not a pore. Look for an oval.", "Ese fragmento verde es un trozo de tejido de la hoja, no un poro. Busca un óvalo.") : L("That is the scale bar. It tells you the size, but it is not a stoma.", "Esa es la barra de escala. Indica el tamaño, pero no es un estoma."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt, w) => `<div><div class="cc-photo" style="max-width:${w}px"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Two REAL photos: a leafy geranium shoot and a leaf under the microscope. Tap every pin. Nothing here is marked.", "Dos fotos REALES: un brote de geranio con hojas y una hoja al microscopio. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("geranium", L("A pink geranium flower with green leaves", "Una flor rosa de geranio con hojas verdes"), 440)}${fig("stomata", L("Many oval stomata on the underside of a leaf, with a 200 micrometre scale bar", "Muchos estomas ovalados en el envés de una hoja, con una barra de escala de 200 micrómetros"), 440)}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["geranium", "stomata"])}</p>`;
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
    st.plan = st.plan || {}; st.plot = st.plot || {}; st.exam = st.exam || {}; st.setup = st.setup || null;
    const F = FACT;
    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles et-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs et-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="tube">${L("Bubble tube", "Tubo de la burbuja")}</button><button type="button" data-cam="shoot">${L("Shoot", "Brote")}</button><button type="button" data-cam="whole">${L("Whole rooftop garden", "Toda la azotea")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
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

    const fair = () => st.runs.filter(r => r.fair);
    const levelsDone = k => new Set(fair().filter(r => r.f === k).map(r => r.lv)).size;
    const lightDone = () => levelsDone("light") >= 3;
    const otherDone = () => FKEYS.filter(k => k !== "light" && levelsDone(k) >= 2).length >= 2;
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivs", L("The one factor you change on purpose (for example light intensity)", "El único factor que cambias a propósito (por ejemplo la intensidad de luz)"), "iv"], ["dvc", L("The distance the bubble moves in a given time", "La distancia que recorre la burbuja en un tiempo dado"), "dv"],
      ["cvt", L("The time each run lasts", "El tiempo que dura cada ensayo"), "cv"], ["cvs", L("The same shoot, with the same number and size of leaves", "El mismo brote, con el mismo número y tamaño de hojas"), "cv"],
      ["cvf", L("The other factors: wind speed, temperature and humidity", "Los demás factores: velocidad del viento, temperatura y humedad"), "cv"], ["cvr", L("The rate of transpiration worked out as distance divided by time", "La velocidad de transpiración calculada como distancia dividida por tiempo"), "dv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "run") return (fair().length >= 1 ? 1 : 0) + (lightDone() ? 1 : 0) + (otherDone() ? 1 : 0);
      if (t === "graph") return (st.plot.light && st.plot.other ? 1 : 0) + (st.rank ? 1 : 0) + (st.ev1 && st.ev2 && st.ev3 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and method", "Variables y método")], run: [L("Run the tests", "Haz las pruebas"), L("Set up and measure", "Monta y mide")], graph: [L("Graphs", "Gráficas"), L("Plot and evaluate", "Dibuja y evalúa")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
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
      const rows = st.runs;
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Factor", "Factor")}</th><th>${L("Condition", "Condición")}</th><th>${L("Distance (mm in 3 min)", "Distancia (mm en 3 min)")}</th><th>${L("Rate (mm/min)", "Velocidad (mm/min)")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${F()[r.f].n}</td><td>${F()[r.f].lv[r.lv][0]}</td><td>${r.dist}</td><td>${r.rate.toFixed(1)}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}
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
    function renderPlan() {
      B.zone("whole");
      const lab = { iv: L("Independent", "Independiente"), dv: L("Dependent", "Dependiente"), cv: L("Control", "De control") };
      panel.innerHTML = `<h3 class="cc-h">${L("Plan a fair test", "Planifica una prueba justa")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Method: why is the shoot cut and the apparatus put together UNDER water?", "Método: ¿por qué se corta el brote y se monta el aparato BAJO el agua?")}</p>${quick("meth", [L("So that no air gets into the xylem, which would break the water column and stop water being drawn up", "Para que no entre aire en el xilema, lo que rompería la columna de agua e impediría que suba el agua"), L("So that the leaves take in extra water through their stomata and the bubble moves faster", "Para que las hojas absorban agua extra por los estomas y la burbuja se mueva más rápido"), L("So that the cut end is sterile and bacteria cannot reach the leaves while the test is running", "Para que el extremo cortado esté estéril y las bacterias no lleguen a las hojas mientras dura la prueba"), L("So that the stem cools down and the rate of transpiration is the same at the start of each run", "Para que el tallo se enfríe y la velocidad de transpiración sea igual al empezar cada ensayo")], 0, L("Air in the xylem would break the continuous column of water, so the potometer would stop working.", "El aire en el xilema rompería la columna continua de agua y el potómetro dejaría de funcionar."))}
        <p class="cc-q">${L("Safety: which is the sensible precaution here?", "Seguridad: ¿cuál es la precaución sensata aquí?")}</p>${quick("safe", [L("Cut the stem away from your body on a tile, wipe up spills and keep the mains lamp and fan away from the water", "Cortar el tallo alejando la cuchilla del cuerpo sobre un azulejo, limpiar derrames y mantener la lámpara y el ventilador lejos del agua"), L("Cut the stem towards your hand to keep the angle steady and put the lamp right next to the beaker of water", "Cortar el tallo hacia la mano para mantener el ángulo y poner la lámpara pegada al vaso con agua"), L("Leave any spilt water on the table as it will evaporate and make the humidity of the air the same", "Dejar el agua derramada en la mesa porque se evaporará y hará que la humedad del aire sea la misma"), L("Plug the fan and the lamp into one socket and place them where they cannot be knocked over", "Enchufar el ventilador y la lámpara en un solo enchufe y colocarlos donde no se puedan volcar")], 0, L("Water and mains electricity do not mix, and a scalpel must always be cut away from the body.", "El agua y la electricidad no se mezclan, y un bisturí siempre se corta alejándolo del cuerpo."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(6, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME so only one factor can explain a difference.", "Todavía no: debe ser IGUAL para que solo un factor explique las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE or work out from it.", "Todavía no: la variable dependiente es la que MIDES o calculas a partir de ella."); }
      })));
      panel.querySelectorAll(".et-qk").forEach(q => q.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const fb = q.nextElementSibling;
        if (+b.dataset.i === +q.dataset.ans) { st.plan[q.dataset.key] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Not quite. Think again.", "Todavía no. Piénsalo otra vez."); }
      })));
    }

    /* ---- Run the tests ---- */
    const SETUP = () => [
      [["cutw", L("Cut the shoot underwater at a slant", "Cortar el brote bajo el agua en diagonal"), 1], ["cuta", L("Cut the shoot in the air, straight across", "Cortar el brote en el aire, recto"), 0]],
      [["asmw", L("Assemble the apparatus underwater", "Montar el aparato bajo el agua"), 1], ["asma", L("Assemble the apparatus in the air", "Montar el aparato en el aire"), 0]],
      [["chk", L("Check that it is watertight and airtight", "Comprobar que es hermético al agua y al aire"), 1], ["nochk", L("Skip the check, it looks fine", "Saltarse la comprobación, parece bien"), 0]],
      [["dry", L("Dry the leaves and leave the shoot to settle for a few minutes", "Secar las hojas y dejar que el brote se asiente unos minutos"), 1], ["wet", L("Start straight away with the wet leaves", "Empezar enseguida con las hojas mojadas"), 0]],
    ];
    const SETUPMSG = () => ({ cuta: L("cut in the air: air bubbles can enter the xylem", "cortado en el aire: pueden entrar burbujas en el xilema"), asma: L("assembled in the air: air in the apparatus breaks the water column", "montado en el aire: el aire rompe la columna de agua"), nochk: L("no leak check: air or water may leak", "sin comprobar fugas: puede entrar aire o salir agua"), wet: L("wet leaves: water on the leaf surface changes the rate", "hojas mojadas: el agua en la superficie cambia la velocidad") });
    function newRun() { return { f: st.runF || "light", lv: 0, step: 0, flags: [], busy: false, done: false, painted: false }; }
    const runGroups = () => [
      [["reset", L("Reset the bubble to 0 mm using the tap", "Poner la burbuja en 0 mm con el grifo"), 1], ["noreset", L("Leave the bubble where the last run ended", "Dejar la burbuja donde acabó el ensayo anterior"), 0]],
      [["one", L("Change only the one factor you are testing", "Cambiar solo el factor que estás probando"), 1], ["two", L("Change a second factor at the same time to save time", "Cambiar un segundo factor a la vez para ahorrar tiempo"), 0]],
      [["t3", L("Start the timer and run for exactly 3 minutes", "Poner en marcha el cronómetro y medir exactamente 3 minutos"), 1], ["t6", L("Run for 6 minutes on this one to see more movement", "Medir 6 minutos en este para ver más movimiento"), 0]],
    ].map((g, i) => g.map((x, j) => [x[0], `${i + 1}${String.fromCharCode(97 + j)}. ${x[1]}`, x[2]]));
    function setupHtml() {
      if (st.setup && st.setup.done) return `<div class="cc-fb ${st.setup.flags.length ? "bad" : "good"}">${st.setup.flags.length ? L("Set-up faults: ", "Fallos de montaje: ") + st.setup.flags.map(k => SETUPMSG()[k]).join("; ") + ". " + L("Every run will be marked unfair until you set up again.", "Todos los ensayos serán injustos hasta que vuelvas a montar.") : L("Potometer set up correctly: cut and assembled underwater, checked and settled.", "Potómetro montado bien: cortado y montado bajo el agua, comprobado y asentado.")}</div><div class="cc-row"><button type="button" class="cc-btn et-resetup">${L("Set up again", "Montar de nuevo")}</button></div>`;
      const cur = (st.setup && st.setup.step) || 0, g = SETUP();
      return `<p class="cc-sub">${L("First set up the potometer. Choose the correct way for each step.", "Primero monta el potómetro. Elige la forma correcta en cada paso.")}</p><div class="cc-steps et-steps">${g.map((grp, i) => grp.map((s, j) => `<button type="button" class="cc-btn${cur > i ? " is-done" : ""}" data-setup="${s[0]}" ${cur === i ? "" : "disabled"}>${i + 1}${String.fromCharCode(97 + j)}. ${s[1]}</button>`).join("")).join("")}</div>`;
    }
    function renderRun() {
      if (!run) run = newRun();
      const r = run, ready = st.setup && st.setup.done, locked = r.step > 0 || r.busy;
      B.zone("tube");
      const fk = F();
      panel.innerHTML = `<h3 class="cc-h">${L("Run the tests", "Haz las pruebas")}</h3>
        <p class="cc-sub">${L("Measure how far the air bubble moves in 3 minutes (the garden clock runs faster than real time). Change ONE factor at a time and repeat for several levels.", "Mide cuánto se mueve la burbuja de aire en 3 minutos (el reloj del jardín va más rápido que el tiempo real). Cambia UN factor cada vez y repite con varios niveles.")}</p>
        ${setupHtml()}
        ${ready ? `<p class="cc-q">${L("Factor to investigate", "Factor a investigar")}</p><div class="cc-steps">${FKEYS.map(k => `<button type="button" class="cc-chip${r.f === k ? " is-on" : ""}" data-f="${k}" ${locked ? "disabled" : ""}>${fk[k].n}</button>`).join("")}</div>
        <p class="cc-q">${L("Level", "Nivel")}</p><div class="cc-steps">${fk[r.f].lv.map((l, i) => `<button type="button" class="cc-chip${r.lv === i ? " is-on" : ""}" data-lv="${i}" ${locked ? "disabled" : ""}>${l[0]}</button>`).join("")}</div>
        <div class="cc-steps et-steps">${runGroups().map((grp, i) => grp.map(s => `<button type="button" class="cc-btn${r.step > i ? " is-done" : ""}" data-act="${s[0]}" ${r.step === i && !r.busy && !r.done ? "" : "disabled"}>${s[1]}</button>`).join("")).join("")}</div>
        ${r.busy ? `<div class="cc-row" style="margin:8px 0"><b class="et-cnt">0:00</b><span class="cc-hint" style="margin-left:8px">${L("garden clock", "reloj del jardín")}</span></div>` : ""}` : ""}
        <div class="cc-fb" role="status"></div>`;
      const say = (m, good) => { const fb = panel.querySelector(".cc-fb"); fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      paintScene(r);
      panel.querySelectorAll("[data-setup]").forEach(b => b.addEventListener("click", () => {
        if (!safety(b, L("Goggles first: they are part of the routine in every practical.", "Primero las gafas: forman parte de la rutina en toda práctica."))) return;
        st.setup = st.setup || { step: 0, flags: [], done: false }; const k = b.dataset.setup; if (SETUPMSG()[k]) st.setup.flags.push(k);
        st.setup.step++; if (st.setup.step >= 4) { st.setup.done = true; sfx(st.setup.flags.length ? "bad" : "win"); if (!st.setup.flags.length) { gain(15, b); sim.award("do-setup", L("Underwater Assembly", "Montaje bajo el agua")); } } else sfx("ok");
        sim.saveState(); renderRun();
      }));
      const rs = panel.querySelector(".et-resetup"); if (rs) rs.addEventListener("click", () => { st.setup = null; sim.saveState(); sfx("tick"); renderRun(); });
      panel.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => { r.f = b.dataset.f; st.runF = r.f; r.lv = 0; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-lv]").forEach(b => b.addEventListener("click", () => { r.lv = +b.dataset.lv; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b, say)));
    }
    function paintScene(r) {
      B.fan(r.f === "wind" ? F().wind.lv[r.lv][2] : 0); B.lamp(r.f === "light" ? F().light.lv[r.lv][2] : 0); B.temp(r.f === "temp" ? F().temp.lv[r.lv][2] : 1); B.bag(r.f === "humid" && r.lv === 1);
      B.bubble(r.done ? (r.dist || 0) / 100 : 0); B.rate(r.busy ? .6 : 0);
    }
    function act(a, el, say) {
      const r = run;
      if (a === "reset" || a === "noreset") { if (a === "noreset") r.flags.push({ k: "start", t: L("the bubble did not start at 0 mm", "la burbuja no empezó en 0 mm") }); r.step++; sfx("ok"); renderRun(); say(a === "reset" ? L("Bubble reset to the start of the scale.", "Burbuja puesta al inicio de la escala.") : L("Without a reset the starting point is different, so the distance cannot be compared.", "Sin reiniciar, el punto de partida es distinto y la distancia no se puede comparar."), a === "reset"); return; }
      if (a === "one" || a === "two") { if (a === "two") r.flags.push({ k: "two", t: L("two factors were changed at once", "se cambiaron dos factores a la vez") }); r.step++; sfx("ok"); renderRun(); say(a === "one" ? L("Only one factor is different, so any change in rate can be put down to it.", "Solo un factor es distinto, así que cualquier cambio de velocidad se debe a él.") : L("Changing two factors makes it impossible to say which one caused the change.", "Cambiar dos factores impide saber cuál causó el cambio."), a === "one"); return; }
      if (a === "t3" || a === "t6") {
        if (a === "t6") r.flags.push({ k: "time", t: L("run for 6 minutes instead of 3", "medido 6 minutos en vez de 3") });
        const mins = a === "t6" ? 6 : MINUTES, f = F()[r.f], mult = f.lv[r.lv][1] * (st.setup && st.setup.flags.length ? .5 : 1);
        const n = st.runs.filter(x => x.f === r.f && x.lv === r.lv).length, noise = NOISE[n % NOISE.length];
        r.mult = mult; r.mins = mins; r.rateTrue = BASE * mult + noise; r.busy = true; renderRun(); B.zone("tube"); B.rate(.8);
        const dur = reducedMs(6500); let tt = 0; const total = r.rateTrue * mins;
        runTimer = setInterval(() => { tt += TICK; const g = Math.min(1, tt / dur); B.bubble(Math.min(1, total * g / 100)); const c = panel.querySelector(".et-cnt"); if (c) c.textContent = mmss(g * mins * 60); if (g >= 1) { clearInterval(runTimer); r.busy = false; finish(say, total, mins); } }, TICK); return;
      }
    }
    function finish(say, total, mins) {
      const r = run; r.done = true;
      const distRaw = Math.round(total), dist = mins === MINUTES ? distRaw : Math.round(distRaw / mins * MINUTES), ok = !r.flags.length && !(st.setup && st.setup.flags.length);
      r.dist = Math.min(100, dist); const rate = r.dist / MINUTES, lvName = F()[r.f].lv[r.lv][0];
      st.runs.push({ f: r.f, lv: r.lv, dist: r.dist, rate, fair: ok });
      const rep = st.runs.filter(x => x.f === r.f && x.lv === r.lv).length;
      sim.recordTrial({ exp: F()[r.f].n, cond: lvName, rep, res: `${r.dist} mm in 3 min (${rate.toFixed(1)} mm/min)`, notes: ok ? L("fair test", "prueba justa") : [...r.flags.map(f => f.t), ...((st.setup && st.setup.flags) || []).map(k => SETUPMSG()[k])].join("; ") });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses", st.lapses);
      B.burst(ok ? 0x6fd6ff : 0xff8a3d);
      const why = { light: L("Light opens the stomata and warms the leaf, so more water evaporates and the bubble moves faster.", "La luz abre los estomas y calienta la hoja, así que se evapora más agua y la burbuja avanza más rápido."), wind: L("Wind blows away the water vapour next to the leaf, keeping a steep concentration gradient, so transpiration is faster.", "El viento se lleva el vapor de agua junto a la hoja y mantiene un gradiente de concentración pronunciado, así que la transpiración es más rápida."), temp: L("Warmer air gives water molecules more energy, so they evaporate and diffuse out faster.", "El aire más cálido da más energía a las moléculas de agua, que se evaporan y difunden más rápido."), humid: L("Humid air already holds lots of water vapour, so the concentration gradient is smaller and transpiration slows.", "El aire húmedo ya contiene mucho vapor de agua, así que el gradiente es menor y la transpiración se ralentiza.") }[r.f];
      let m = L(`The bubble moved ${r.dist} mm in 3 minutes (${rate.toFixed(1)} mm per minute) with ${lvName.toLowerCase()}. `, `La burbuja se movió ${r.dist} mm en 3 minutos (${rate.toFixed(1)} mm por minuto) con ${lvName.toLowerCase()}. `) + why;
      if (!ok) m += L(` Method warning: ${[...r.flags.map(f => f.t), ...((st.setup && st.setup.flags) || []).map(k => SETUPMSG()[k])].join(", ")}. This run is not a fair test and is not used in your conclusions.`, ` Aviso de método: ${[...r.flags.map(f => f.t), ...((st.setup && st.setup.flags) || []).map(k => SETUPMSG()[k])].join(", ")}. Este ensayo no es una prueba justa y no se usa en tus conclusiones.`);
      renderRun(); say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (st.runs.length === 1) sim.award("do-first", L("First Reading", "Primera lectura"));
      if (lightDone()) sim.award("do-light", L("Light Detective", "Detective de la luz"));
      if (otherDone()) sim.award("do-other", L("Factor Finder", "Buscador de factores"));
      sim.saveState(); grid(); hud(); check();
      const again = document.createElement("div"); again.className = "cc-row"; again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Start another run", "Empezar otro ensayo")}</button>`;
      again.firstChild.addEventListener("click", () => { run = newRun(); renderRun(); }); panel.querySelector(".cc-fb").after(again);
      panel.querySelectorAll("[data-act],[data-f],[data-lv],[data-setup],.et-resetup").forEach(x => x.disabled = true);
    }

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
    const cols = ["#6fd6ff", "#f4d23a", "#ff9a3c", "#ff5a4a"];
    const catsFor = k => F()[k].lv.map((l, i) => { const v = mean(fair().filter(r => r.f === k && r.lv === i).map(r => r.rate)); return { label: l[0].replace(/ \(|, /, "|").replace(/\)$/, "").slice(0, 28), val: v, color: cols[i % 4] }; }).filter(c => c.val != null);
    const otherKey = () => FKEYS.filter(k => k !== "light" && levelsDone(k) >= 2)[0];
    function renderGraph(keepMsg) {
      B.zone("whole");
      const haveL = lightDone(), ok = otherKey(), haveO = !!ok;
      const ev = (key, qq, opts) => `<p class="cc-q">${qq}</p><div class="cc-steps">${opts.map(o => `<button type="button" class="cc-chip${st[key] && o[1] === "a" ? " is-on" : ""}" data-${key}="${o[1]}" ${st[key] ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>`;
      panel.innerHTML = `<h3 class="cc-h">${L("Graphs: rate of transpiration", "Gráficas: velocidad de transpiración")}</h3>
        <p class="cc-sub">${haveL && haveO ? L("Plot a graph for light and one other factor from your fair runs. Each bar is the mean rate in mm per minute.", "Dibuja una gráfica de la luz y otra de otro factor con tus ensayos justos. Cada barra es la velocidad media en mm por minuto.") : L("Run fair tests first: at least three light levels and two levels of two other factors.", "Haz antes pruebas justas: al menos tres niveles de luz y dos niveles de otros dos factores.")}</p>
        <div class="cc-steps"><button type="button" class="cc-chip${st.plot.light ? " is-on" : ""}" data-pd="light" ${haveL && !st.plot.light ? "" : "disabled"}>${L("Plot light", "Dibujar luz")}</button><button type="button" class="cc-chip${st.plot.other ? " is-on" : ""}" data-pd="other" ${haveO && !st.plot.other ? "" : "disabled"}>${haveO ? L("Plot ", "Dibujar ") + F()[ok].n.toLowerCase() : L("Plot another factor", "Dibujar otro factor")}</button></div>
        <canvas class="et-graph" data-g="l" width="640" height="300" aria-label="${L("Bar chart of the mean rate of transpiration at each light level", "Gráfica de barras de la velocidad media de transpiración en cada nivel de luz")}"></canvas>
        <canvas class="et-graph" data-g="o" width="640" height="300" aria-label="${L("Bar chart of the mean rate of transpiration for a second factor", "Gráfica de barras de la velocidad media de transpiración para un segundo factor")}"></canvas>
        <p class="cc-q">${L("Which factor gave the FASTEST rate of transpiration in your fair runs?", "¿Qué factor dio la velocidad de transpiración MÁS RÁPIDA en tus ensayos justos?")}</p>
        <div class="cc-steps">${FKEYS.map(k => `<button type="button" class="cc-chip${st.rank === k ? " is-on" : ""}" data-rk="${k}" ${st.rank ? "disabled" : ""}>${F()[k].n}</button>`).join("")}</div>
        ${ev("ev1", L("Evaluate: why is the rate worked out as distance ÷ time rather than using the distance alone?", "Evalúa: ¿por qué la velocidad se calcula como distancia ÷ tiempo en vez de usar solo la distancia?"), [[L("So that runs of different lengths can be compared fairly", "Para poder comparar con justicia ensayos de distinta duración"), "a"], [L("Because the bubble always moves the same distance in every run", "Porque la burbuja siempre recorre la misma distancia en cada ensayo"), "b"], [L("Because the time is the independent variable that is changed in the investigation", "Porque el tiempo es la variable independiente que se cambia en la investigación"), "c"], [L("Because dividing by the time removes the effect of the stomata completely", "Porque dividir entre el tiempo elimina por completo el efecto de los estomas"), "d"]])}
        ${ev("ev2", L("The bubble moves because the shoot takes up water. What does the potometer really measure?", "La burbuja se mueve porque el brote absorbe agua. ¿Qué mide realmente el potómetro?"), [[L("The water taken up, which is an estimate of the water lost by transpiration", "El agua absorbida, que es una estimación del agua perdida por transpiración"), "a"], [L("The exact mass of water vapour leaving the leaves in each minute", "La masa exacta de vapor de agua que sale de las hojas cada minuto"), "b"], [L("The oxygen made by the leaves during photosynthesis in the apparatus", "El oxígeno que producen las hojas en la fotosíntesis dentro del aparato"), "c"], [L("The speed at which the roots of the shoot are growing under the water", "La velocidad a la que crecen las raíces del brote bajo el agua"), "d"]])}
        ${ev("ev3", L("Why are the results from repeated runs at the same level averaged?", "¿Por qué se promedian los resultados de ensayos repetidos en el mismo nivel?"), [[L("To reduce the effect of chance errors and make the mean more reliable", "Para reducir el efecto de los errores del azar y hacer la media más fiable"), "a"], [L("To make sure that the bubble moves faster in the later repeats of the test", "Para asegurarse de que la burbuja se mueve más rápido en las últimas repeticiones"), "b"], [L("To change the independent variable between each of the repeated readings", "Para cambiar la variable independiente entre cada una de las lecturas repetidas"), "c"], [L("To control the temperature of the air around the shoot in every run", "Para controlar la temperatura del aire alrededor del brote en cada ensayo"), "d"]])}
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb");
      barChart(panel.querySelector("[data-g=l]"), catsFor("light"), 14, L("rate (mm per minute)", "velocidad (mm por minuto)"), st.plot.light);
      barChart(panel.querySelector("[data-g=o]"), haveO ? catsFor(ok) : [], 14, L("rate (mm per minute)", "velocidad (mm por minuto)"), st.plot.other);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plot[b.dataset.pd] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderGraph(); hud(); check(); }));
      const top = FKEYS.reduce((best, k) => { const m = mean(fair().filter(r => r.f === k).map(r => r.rate)); const mx = m == null ? -1 : Math.max(...fair().filter(r => r.f === k).map(r => r.rate)); return mx > best.v ? { k, v: mx } : best; }, { k: "wind", v: -1 }).k;
      panel.querySelectorAll("[data-rk]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.rk === top || (top === "wind" && b.dataset.rk === "wind")) { st.rank = b.dataset.rk; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes. That factor gave the highest rate in your own data.", "Sí. Ese factor dio la velocidad más alta en tus propios datos.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Look at the tallest bar across your graphs and your results table.", "Mira la barra más alta en tus gráficas y en tu tabla de resultados."); }
      }));
      const wireEv = (key, msg, hint) => panel.querySelectorAll(`[data-${key}]`).forEach(b => b.addEventListener("click", () => {
        if (b.dataset[key] === "a") { st[key] = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(msg); hud(); check(); } else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = hint; }
      }));
      wireEv("ev1", L("Yes: a rate is distance per unit time, so runs of different lengths can be compared.", "Sí: una velocidad es distancia por unidad de tiempo, así que se pueden comparar ensayos de distinta duración."), L("Think about what happens if one run lasts longer than another.", "Piensa qué pasa si un ensayo dura más que otro."));
      wireEv("ev2", L("Yes: a potometer measures water uptake, which is only an ESTIMATE of transpiration because some water is used in the plant (for example in photosynthesis).", "Sí: el potómetro mide la absorción de agua, que es solo una ESTIMACIÓN de la transpiración porque la planta usa algo de agua (por ejemplo en la fotosíntesis)."), L("What moves the bubble: water entering the shoot or something else?", "¿Qué mueve la burbuja: el agua que entra en el brote u otra cosa?"));
      wireEv("ev3", L("Yes: averaging repeats reduces the effect of chance errors and anomalies.", "Sí: promediar repeticiones reduce el efecto de los errores del azar y las anomalías."), L("What does repeating do to random errors?", "¿Qué hace repetir con los errores aleatorios?"));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("What is transpiration?", "¿Qué es la transpiración?"), o: [L("The loss of water vapour from the leaves of a plant", "La pérdida de vapor de agua por las hojas de una planta"), L("The movement of sugars from the leaves to the roots", "El movimiento de azúcares de las hojas a las raíces"), L("The uptake of mineral ions by the root hair cells", "La absorción de iones minerales por las células de los pelos radiculares"), L("The release of oxygen from the leaves in the light", "La liberación de oxígeno de las hojas con luz")], a: 0, e: L("Transpiration is evaporation of water from the leaves, mostly through the stomata, and loss of the vapour to the air.", "La transpiración es la evaporación del agua de las hojas, sobre todo por los estomas, y la pérdida del vapor al aire.") },
      { q: L("Which tissue carries water up the stem?", "¿Qué tejido lleva el agua por el tallo hacia arriba?"), o: [L("Xylem", "Xilema"), L("Phloem", "Floema"), L("Epidermis", "Epidermis"), L("Palisade mesophyll", "Mesófilo en empalizada")], a: 0, e: L("Xylem vessels carry water and mineral ions up from the roots; phloem carries sugars.", "Los vasos del xilema llevan agua e iones minerales desde las raíces; el floema lleva azúcares.") },
      { q: L("What does a potometer measure directly?", "¿Qué mide directamente un potómetro?"), o: [L("The volume of water taken up by a shoot", "El volumen de agua absorbido por un brote"), L("The mass of sugars made by the leaves", "La masa de azúcares que fabrican las hojas"), L("The number of stomata on the leaves", "El número de estomas de las hojas"), L("The temperature inside the leaf tissues", "La temperatura dentro de los tejidos de la hoja")], a: 0, e: L("The bubble moves as the shoot takes up water, which estimates the rate of transpiration.", "La burbuja se mueve cuando el brote absorbe agua, lo que estima la velocidad de transpiración.") },
      { q: L("A bubble moves 24 mm in 3 minutes. What is the rate?", "Una burbuja se mueve 24 mm en 3 minutos. ¿Cuál es la velocidad?"), o: [L("8 mm per minute", "8 mm por minuto"), L("72 mm per minute", "72 mm por minuto"), L("0.125 mm per minute", "0,125 mm por minuto"), L("21 mm per minute", "21 mm por minuto")], a: 0, e: L("Rate = distance ÷ time = 24 ÷ 3 = 8 mm per minute.", "Velocidad = distancia ÷ tiempo = 24 ÷ 3 = 8 mm por minuto.") },
      { q: L("Why does increasing the wind speed increase transpiration?", "¿Por qué aumentar la velocidad del viento aumenta la transpiración?"), o: [L("It carries away water vapour from near the leaf, keeping a steep gradient", "Se lleva el vapor de agua de junto a la hoja y mantiene un gradiente pronunciado"), L("It closes the stomata so that less water is lost through the leaf", "Cierra los estomas y así se pierde menos agua por la hoja"), L("It cools the leaf so water evaporates from the leaf more slowly", "Enfría la hoja y el agua se evapora de la hoja más despacio"), L("It pushes extra water up the xylem from the roots using pressure", "Empuja agua extra por el xilema desde las raíces con presión")], a: 0, e: L("Moving air removes humid air around the leaf, so water vapour diffuses out faster.", "El aire en movimiento retira el aire húmedo alrededor de la hoja, así que el vapor de agua difunde más rápido.") },
      { q: L("Which change would DECREASE the rate of transpiration?", "¿Qué cambio DISMINUIRÍA la velocidad de transpiración?"), o: [L("Putting a clear plastic bag over the shoot", "Poner una bolsa de plástico transparente sobre el brote"), L("Moving a bright lamp closer to the shoot", "Acercar una lámpara brillante al brote"), L("Raising the air temperature by a few degrees", "Subir la temperatura del aire unos grados"), L("Switching on a fan beside the plant", "Encender un ventilador junto a la planta")], a: 0, e: L("A bag traps water vapour, raising the humidity around the leaves, so the gradient falls.", "Una bolsa atrapa el vapor de agua y aumenta la humedad junto a las hojas, así que el gradiente baja.") },
      { q: L("Why is the shoot cut under water?", "¿Por qué se corta el brote bajo el agua?"), o: [L("To stop air entering the xylem and breaking the water column", "Para evitar que entre aire en el xilema y rompa la columna de agua"), L("To make the leaves take in water through the cut end faster", "Para que las hojas absorban agua más rápido por el extremo cortado"), L("To keep the stem at the same temperature as the surrounding air", "Para mantener el tallo a la misma temperatura que el aire de alrededor"), L("To wash dirt from the stomata so that they stay open longer", "Para lavar la suciedad de los estomas y que se mantengan abiertos más tiempo")], a: 0, e: L("Air in the xylem would stop water being pulled up the shoot.", "El aire en el xilema impediría que el agua suba por el brote.") },
      { q: L("What is the independent variable if you investigate how a lamp affects the rate?", "¿Cuál es la variable independiente si investigas cómo afecta una lámpara a la velocidad?"), o: [L("The distance between the lamp and the shoot", "La distancia entre la lámpara y el brote"), L("The distance the bubble moves in three minutes", "La distancia que se mueve la burbuja en tres minutos"), L("The temperature of the room during every test", "La temperatura de la sala en cada prueba"), L("The number of leaves on the shoot you use", "El número de hojas del brote que usas")], a: 0, e: L("You change the lamp distance; the bubble distance is what you measure.", "Cambias la distancia de la lámpara; la distancia de la burbuja es lo que mides.") },
      { q: L("Why can a potometer only ESTIMATE the rate of transpiration?", "¿Por qué un potómetro solo puede ESTIMAR la velocidad de transpiración?"), o: [L("Some of the water taken up is used by the plant, for example in photosynthesis", "Parte del agua absorbida la usa la planta, por ejemplo en la fotosíntesis"), L("The bubble always moves at exactly the same speed whatever the conditions are", "La burbuja siempre se mueve a la misma velocidad sea cual sea la condición"), L("Stomata close completely as soon as the shoot is cut from the plant", "Los estomas se cierran del todo en cuanto se corta el brote de la planta"), L("Water vapour is not able to leave the leaves through the stomata in air", "El vapor de agua no puede salir de las hojas por los estomas en el aire")], a: 0, e: L("Water uptake is slightly more than water lost, because some is used up in the plant.", "La absorción de agua es algo mayor que la pérdida porque parte se usa en la planta.") },
      { q: L("Where are most stomata found in many leaves?", "¿Dónde se encuentran la mayoría de estomas en muchas hojas?"), o: [L("On the lower surface of the leaf", "En la superficie inferior de la hoja"), L("On the upper surface of the leaf", "En la superficie superior de la hoja"), L("Inside the xylem vessels of the veins", "Dentro de los vasos del xilema de las nervaduras"), L("On the surface of the root hair cells", "En la superficie de las células de los pelos radiculares")], a: 0, e: L("Most stomata are on the underside, where it is cooler and less water is lost.", "La mayoría de estomas están en el envés, donde hace más fresco y se pierde menos agua.") },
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
      const all = lightDone() && otherDone() && st.plot.light && st.plot.other && st.rank && st.ev1 && st.ev2 && st.ev3;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#d9f0c8">${L("The bonus game unlocks when you have fair runs at three light levels and two levels of two other factors, both graphs and the three evaluation questions.", "El juego extra se desbloquea con ensayos justos en tres niveles de luz y dos niveles de otros dos factores, las dos gráficas y las tres preguntas de evaluación.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🌿</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You set up a potometer correctly, tested light and two more factors fairly, plotted the graphs and evaluated the method. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Montaste bien un potómetro, probaste con justicia la luz y otros dos factores, dibujaste las gráficas y evaluaste el método. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Transpiration Expert", "Experto en transpiración")); burstAt(fin.firstElementChild, "#f4d23a", 26); }
      sim.setScienceMethod({
        observation: L("A leafy geranium shoot has thousands of tiny pores (stomata) on its leaves, so water vapour may be escaping into the air all the time.", "Un brote de geranio con hojas tiene miles de poros diminutos (estomas), así que el vapor de agua puede estar escapando al aire todo el tiempo."),
        question: L("How do light, wind speed, temperature and humidity change the rate of transpiration of a shoot?", "¿Cómo cambian la luz, la velocidad del viento, la temperatura y la humedad la velocidad de transpiración de un brote?"),
        hypothesis: L("If light intensity, wind speed or temperature increases then the rate of transpiration will increase, and if the humidity increases it will decrease, because these change how fast water vapour diffuses out of the leaves.", "Si aumenta la intensidad de luz, la velocidad del viento o la temperatura, la velocidad de transpiración aumentará, y si aumenta la humedad disminuirá, porque estos factores cambian lo rápido que difunde el vapor de agua fuera de las hojas."),
        variables: L("Independent = one factor at a time (light distance, wind speed, temperature or humidity). Dependent = distance the bubble moves in 3 minutes, from which the rate in mm per minute is worked out. Controlled = the same shoot, the time of each run, the bubble started at 0 mm, and the other three factors.", "Independiente = un factor cada vez (distancia de la luz, velocidad del viento, temperatura o humedad). Dependiente = distancia que se mueve la burbuja en 3 minutos, de la que se calcula la velocidad en mm por minuto. Controladas = el mismo brote, el tiempo de cada ensayo, la burbuja empezando en 0 mm y los otros tres factores."),
        results: L("See the results table and the Investigation Record: the bubble distance in 3 minutes and the rate for each level of each factor, with a note of whether the run was a fair test.", "Ver la tabla de resultados y el Registro: la distancia de la burbuja en 3 minutos y la velocidad en cada nivel de cada factor, con una nota de si el ensayo fue justo."),
        analysis: L("The rate rose as the lamp moved closer, as the fan speed increased and as the temperature rose, and it fell when the shoot was in a humid bag.", "La velocidad aumentó al acercar la lámpara, al subir el ventilador y al subir la temperatura, y bajó cuando el brote estaba en una bolsa húmeda."),
        conclusion: L("Transpiration is faster in brighter, windier and warmer conditions and slower in humid air, because these factors change how quickly water vapour diffuses out through the stomata. The hypothesis was supported.", "La transpiración es más rápida con más luz, más viento y más calor, y más lenta en aire húmedo, porque estos factores cambian lo rápido que el vapor de agua difunde por los estomas. La hipótesis se apoyó."),
        reflection: L("Cutting and assembling underwater, resetting the bubble, changing one factor at a time and repeating each level made the data more reliable. A potometer measures water uptake, which only estimates transpiration.", "Cortar y montar bajo el agua, reiniciar la burbuja, cambiar un factor cada vez y repetir cada nivel hizo los datos más fiables. Un potómetro mide la absorción de agua, que solo estima la transpiración."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }
    hud(); grid(); render(); check();
  },
};

function BONUS() {
  return [
    { q: L("What is transpiration?", "¿Qué es la transpiración?"), options: [L("Water vapour lost from leaves", "Vapor de agua perdido por las hojas"), L("Sugar moved to the roots", "Azúcar llevado a las raíces"), L("Minerals taken up by roots", "Minerales absorbidos por las raíces")], answer: 0, hook: L("Water evaporates and escapes through the stomata.", "El agua se evapora y escapa por los estomas.") },
    { q: L("Which tissue carries water up the stem?", "¿Qué tejido lleva agua por el tallo?"), options: [L("Xylem", "Xilema"), L("Phloem", "Floema"), L("Epidermis", "Epidermis")], answer: 0, hook: L("Xylem = water up. Phloem = sugars around.", "Xilema = agua hacia arriba. Floema = azúcares por la planta.") },
    { q: L("A fan on the shoot makes transpiration...", "Un ventilador sobre el brote hace que la transpiración..."), options: [L("faster", "sea más rápida"), L("slower", "sea más lenta"), L("stop", "se detenga")], answer: 0, hook: L("Wind carries the humid air away.", "El viento se lleva el aire húmedo.") },
    { q: L("A bag over the shoot makes transpiration...", "Una bolsa sobre el brote hace que la transpiración..."), options: [L("slower", "sea más lenta"), L("faster", "sea más rápida"), L("exactly the same", "sea igual")], answer: 0, hook: L("Humid air means a smaller gradient.", "El aire húmedo significa un gradiente menor.") },
    { q: L("What does the potometer bubble show?", "¿Qué muestra la burbuja del potómetro?"), options: [L("Water uptake by the shoot", "El agua que absorbe el brote"), L("Oxygen made by the leaves", "El oxígeno que hacen las hojas"), L("The age of the plant", "La edad de la planta")], answer: 0, hook: L("The bubble moves as the shoot drinks.", "La burbuja se mueve cuando el brote bebe.") },
    { q: L("24 mm in 3 minutes is a rate of...", "24 mm en 3 minutos es una velocidad de..."), options: [L("8 mm per minute", "8 mm por minuto"), L("72 mm per minute", "72 mm por minuto"), L("21 mm per minute", "21 mm por minuto")], answer: 0, hook: L("Distance ÷ time.", "Distancia ÷ tiempo.") },
    { type: "order", topic: L("Setting up the potometer", "Montar el potómetro"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Cut the shoot underwater at a slant", "Cortar el brote bajo el agua en diagonal"), L("Assemble the apparatus underwater", "Montar el aparato bajo el agua"), L("Check it is watertight and airtight", "Comprobar que es hermético"), L("Dry the leaves and let the shoot settle", "Secar las hojas y dejar que el brote se asiente")], hook: L("Cut, assemble, check, dry.", "Cortar, montar, comprobar, secar.") },
    { type: "match", topic: L("Match the factor", "Relaciona el factor"), q: L("What happens to transpiration with {a}?", "¿Qué pasa con la transpiración con {a}?"), pairs: [[L("brighter light", "más luz"), L("opens the stomata", "abre los estomas")], [L("stronger wind", "más viento"), L("removes humid air", "retira aire húmedo")], [L("warmer air", "aire más cálido"), L("more evaporation", "más evaporación")], [L("more humid air", "aire más húmedo"), L("smaller gradient", "gradiente menor")]], hook: L("Each factor changes how fast vapour diffuses out.", "Cada factor cambia lo rápido que difunde el vapor.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
