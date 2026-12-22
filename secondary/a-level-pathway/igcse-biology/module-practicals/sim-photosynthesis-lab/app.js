/* Core Practical 5: Photosynthesis Lab (Pearson Edexcel IGCSE Biology 2.18-2.23, Paper 2).
   Station A: the starch test on five leaf treatments (light, dark, foil stencil, variegated, soda lime).
   Station B: pondweed bubble counting while the lamp moves (light intensity), with CO2 and temperature as extras.
   Results are decided here; bench.js displays them. Timers use setInterval (wall clock), never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=2";
import { mountBench, DISTS, CONDS } from "./bench.js?v=1";

/* ------------------------------------------------------------------ model */
const RANKS = [[0, () => L("Trainee", "Aprendiz")], [120, () => L("Lab Assistant", "Ayudante de laboratorio")], [300, () => L("Plant Scientist", "Científico de plantas")], [520, () => L("Chief Botanist", "Botánico jefe")]];
const MAXXP = 900;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const f1 = v => (Math.round(v * 10) / 10).toString();
const TICK = 150;
const intensity = d => 100 / ((d / 10) * (d / 10));
const rateOf = (d, co2, temp, noise) => 30 * intensity(d) / (intensity(d) + 40) * (co2 ? 1 : .3) * ({ 15: .6, 25: 1, 35: 1.35, 45: .3 }[temp] || 1) * (1 + noise * .08);

const CONDNAME = () => ({ light: L("Leaf kept in the light (control)", "Hoja en la luz (control)"), dark: L("Leaf kept in the dark (foil)", "Hoja en la oscuridad (papel de aluminio)"), stencil: L("Foil stencil (star window)", "Plantilla de aluminio (ventana en estrella)"), vari: L("Variegated leaf", "Hoja variegada"), soda: L("Leaf with soda lime (no CO₂)", "Hoja con cal sodada (sin CO₂)") });
const SHORT = () => ({ light: L("Light", "Luz"), dark: L("Dark", "Oscuridad"), stencil: L("Stencil", "Plantilla"), vari: L("Variegated", "Variegada"), soda: L("Soda lime", "Cal sodada") });
const PATTERN = () => ({
  light: L("Blue-black all over: starch is present", "Azul-negro por todas partes: hay almidón"),
  dark: L("Orange-brown all over: no starch", "Marrón anaranjado por todas partes: no hay almidón"),
  stencil: L("Blue-black only in the star that was lit; brown elsewhere", "Azul-negro solo en la estrella iluminada; marrón en el resto"),
  vari: L("Blue-black in the green centre; yellow-brown in the white edge", "Azul-negro en el centro verde; marrón amarillento en el borde blanco"),
  soda: L("Orange-brown all over: no starch", "Marrón anaranjado por todas partes: no hay almidón"),
});
const EXTRA_PATTERN = () => [L("Pale yellow with no colour change at all", "Amarillo pálido sin ningún cambio de color"), L("Bright green all over, iodine has no effect", "Verde brillante por todas partes, el yodo no hace efecto")];
const MEANING = () => ({ light: L("Starch is made in photosynthesis (the control: light, chlorophyll and CO₂ were all present)", "El almidón se produce en la fotosíntesis (el control: había luz, clorofila y CO₂)"), dark: L("Light is needed for photosynthesis", "Se necesita luz para la fotosíntesis"), stencil: L("Light is needed for photosynthesis", "Se necesita luz para la fotosíntesis"), vari: L("Chlorophyll is needed for photosynthesis", "Se necesita clorofila para la fotosíntesis"), soda: L("Carbon dioxide is needed for photosynthesis", "Se necesita dióxido de carbono para la fotosíntesis") });
const MEANINGS = () => { const m = MEANING(); return [m.light, m.dark, m.vari, m.soda]; };

const TERMS = [
  ["weed", L("Oxygen from pondweed", "Oxígeno del alga"), L("Photosynthesis makes glucose and releases OXYGEN. Underwater, Elodea gives off bubbles of oxygen: more bubbles per minute means a faster rate.", "La fotosíntesis produce glucosa y libera OXÍGENO. Bajo el agua, la Elodea desprende burbujas de oxígeno: más burbujas por minuto significa mayor velocidad.")],
  ["iod", L("Iodine finds starch", "El yodo encuentra el almidón"), L("Iodine solution turns BLUE-BLACK where there is starch. In the photo the dark areas hold the most starch. Plants store the glucose they make as starch.", "La disolución de yodo se vuelve AZUL-NEGRA donde hay almidón. En la foto las zonas oscuras tienen más almidón. Las plantas guardan la glucosa que fabrican como almidón.")],
  ["vari", L("Chlorophyll is in the green", "La clorofila está en lo verde"), L("This leaf is variegated: the white edges have NO chlorophyll. Only the green parts can absorb light for photosynthesis, so only they will make starch.", "Esta hoja es variegada: los bordes blancos NO tienen clorofila. Solo las partes verdes absorben la luz para la fotosíntesis, así que solo ellas fabrican almidón.")],
];
const NOTICE = [
  { p: "vari", x: .5, y: .45, t: () => L("The green centre of each leaf contains chlorophyll, the pigment that absorbs light energy.", "El centro verde de cada hoja contiene clorofila, el pigmento que absorbe la energía de la luz.") },
  { p: "vari", x: .78, y: .3, t: () => L("The pale edge has no chlorophyll: a natural control. It can show whether chlorophyll is needed.", "El borde pálido no tiene clorofila: un control natural. Puede mostrar si la clorofila es necesaria.") },
  { p: "iod", x: .5, y: .5, t: () => L("Pale at the core: little starch stored here.", "Pálido en el centro: aquí se guarda poco almidón.") },
  { p: "iod", x: .2, y: .5, t: () => L("Dark grey-blue: iodine reacted with starch. This is a positive starch test.", "Gris azulado oscuro: el yodo reaccionó con el almidón. Es una prueba de almidón positiva.") },
  { p: "weed", x: .3, y: .5, t: () => L("Pondweed has thin leaves, so gases pass out easily. It lives underwater, so oxygen escapes as bubbles.", "El alga tiene hojas finas, así que los gases salen con facilidad. Vive bajo el agua, así que el oxígeno sale en burbujas.") },
  { p: "weed", x: .72, y: .35, t: () => L("Green leaves are packed with chloroplasts. Count the bubbles from a cut stem to measure the rate.", "Las hojas verdes están llenas de cloroplastos. Cuenta las burbujas de un tallo cortado para medir la velocidad.") },
];

let bench = null, runTimer = null, keyH = null;

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: iodine turns blue-black where there is starch. This apple slice was tested. Tap where there is the MOST starch.", "Comprueba en la foto: el yodo se vuelve azul-negro donde hay almidón. Esta rodaja de manzana se probó. Toca dónde hay MÁS almidón.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:300px"><img src="${img("iod")}" alt="${L("A slice of apple stained dark blue-grey with iodine, with a pale star-shaped core", "Una rodaja de manzana teñida de gris azulado oscuro con yodo, con un centro pálido en forma de estrella")}">
          ${[[.5, .5, "1"], [.2, .55, "2"], [.5, .94, "3"]].map(s => `<button type="button" class="cc-pin" data-s="${s[2]}" style="left:${s[0] * 100}%;top:${s[1] * 100}%" aria-label="${s[2]}">${s[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["weed", "iod", "vari"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#7dffb4", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "2") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! The dark blue-grey flesh has the most starch. Iodine is the test for starch.", "¡Sí! La pulpa gris azulada oscura tiene más almidón. El yodo es la prueba del almidón."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = L("That part is pale: iodine barely changed it there. Look for the darkest blue-grey.", "Esa parte es pálida: el yodo casi no cambió allí. Busca el gris azulado más oscuro."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt) => `<div><div class="cc-photo"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Three REAL photos: a plant with white-edged leaves, an apple slice tested with iodine, and a water plant. Tap every pin. Nothing here is marked.", "Tres fotos REALES: una planta con hojas de borde blanco, una rodaja de manzana probada con yodo y una planta acuática. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("vari", L("A bush with leaves that are green in the middle and white at the edges", "Un arbusto con hojas verdes en el centro y blancas en los bordes"))}${fig("iod", L("An apple slice stained blue-grey with iodine, pale at the core", "Una rodaja de manzana teñida de gris azulado con yodo, pálida en el centro"))}${fig("weed", L("A strand of Elodea pondweed lying on concrete", "Una hebra de alga Elodea sobre cemento"))}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["vari", "iod", "weed"])}</p>`;
    const note = host.querySelector(".cc-note");
    host.querySelectorAll(".cc-pin").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i; note.textContent = NOTICE[i].t(); b.classList.add("seen"); burstAt(b, "#6fd6ff", 10); sfx("tick");
      if (!seen[i]) { seen[i] = 1; sim.saveState(); }
      if (Object.keys(seen).length === NOTICE.length) note.textContent += " ✔ " + L("All six noticed. Next, choose the scientific question.", "Las seis observadas. Ahora elige la pregunta científica.");
    }));
  },

  investigate(host, sim) {
    if (bench) { bench.dispose(); bench = null; }
    clearInterval(runTimer); if (keyH) { document.removeEventListener("keydown", keyH); keyH = null; }
    const st = sim.state;
    st.xp = st.xp || 0; st.tab = st.tab || "plan"; st.station = st.station || "starch"; st.runs = st.runs || []; st.goggles = !!st.goggles; st.lapses = st.lapses || 0;
    st.plan = st.plan || {}; st.plotR = st.plotR || []; st.exam = st.exam || {}; st.concl = st.concl || {};

    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles et-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs et-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="starch">${L("Starch test line", "Línea de la prueba de almidón")}</button><button type="button" data-cam="weed">${L("Pondweed bench", "Mesa del alga")}</button><button type="button" data-cam="whole">${L("Whole bench", "Toda la mesa")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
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
    const fair = exp => st.runs.filter(r => r.fair && r.exp === exp);
    const mean = (exp, cond) => { const rs = fair(exp).filter(r => r.cond === cond); return rs.length ? rs.reduce((a, r) => a + r.v, 0) / rs.length : null; };
    const starchDone = () => [...new Set(fair("starch").map(r => r.cond))];
    const weedDone = () => [...new Set(fair("weed").map(r => r.cond))].sort((a, b) => a - b);
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const conclDone = () => CONDS.filter(c => st.concl[c]).length;
    const VARS = [
      ["ivw", L("Distance of the lamp from the pondweed", "Distancia de la lámpara al alga"), "iv"], ["dvw", L("Number of bubbles of oxygen per minute", "Número de burbujas de oxígeno por minuto"), "dv"],
      ["cvw", L("Water temperature, same sprig, same amount of NaHCO₃", "Temperatura del agua, el mismo tallo, la misma cantidad de NaHCO₃"), "cv"], ["ivs", L("The leaf treatment: light, foil, variegated or soda lime", "El tratamiento de la hoja: luz, aluminio, variegada o cal sodada"), "iv"],
      ["dvs", L("The colour of the leaf after the iodine test", "El color de la hoja tras la prueba del yodo"), "dv"], ["cvs", L("Time in boiling water and ethanol, and the volume of iodine", "Tiempo en agua hirviendo y etanol, y volumen de yodo"), "cv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "run") return (starchDone().length >= 1 && weedDone().length >= 1 ? 1 : 0) + (starchDone().length === 5 ? 1 : 0) + (starchDone().length === 5 && weedDone().length === 5 ? 1 : 0);
      if (t === "graph") return (st.plotR.length === 5 ? 1 : 0) + (st.inv ? 1 : 0) + (conclDone() === 5 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and safety", "Variables y seguridad")], run: [L("Run the tests", "Haz las pruebas"), L("Two bench stations", "Dos estaciones")], graph: [L("Graphs", "Gráficas"), L("Plot and conclude", "Dibuja y concluye")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
    function hud() {
      game.querySelector(".cc-hud__rank b").textContent = rankOf(st.xp);
      game.querySelector(".cc-hud__xp span").textContent = `${st.xp} XP`;
      game.querySelector(".cc-hud__bar i").style.width = Math.min(100, st.xp / MAXXP * 100) + "%";
      game.querySelector(".cc-hud__stars").textContent = `★ ${ALLTABS.reduce((a, t) => a + starsFor(t), 0)}/12`;
      tabs.innerHTML = ALLTABS.map((t, i) => `<button type="button" role="tab" class="cc-tab${st.tab === t ? " is-on" : ""}" aria-selected="${st.tab === t}" data-tab="${t}"><small>${L("Station", "Estación")} ${i + 1} · ${TABNAME[t][1]}</small><b>${TABNAME[t][0]}</b><i>${starStr(starsFor(t))}</i></button>`).join("");
      tabs.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { if (st.tab === b.dataset.tab) return; st.tab = b.dataset.tab; sim.saveState(); sfx("tick"); stopAll(); run = null; render(); hud(); }));
    }
    function stopAll() { clearInterval(runTimer); if (keyH) { document.removeEventListener("keydown", keyH); keyH = null; } }
    function gain(n, el) { const before = rankOf(st.xp); st.xp += n; sim.saveState(); floatText(el, `+${n} XP`); hud(); const after = rankOf(st.xp); if (after !== before) { sfx("win"); const d = document.createElement("div"); d.className = "cc-rankup"; d.innerHTML = `<small>${L("Promoted", "Ascenso")}</small>${after}`; document.body.append(d); setTimeout(() => d.remove(), 2700); } }

    function grid() {
      const rows = st.runs, meanRows = [];
      DISTS.forEach(d => { const m = mean("weed", d); if (m != null) meanRows.push(`<tr><td>${L("Pondweed", "Alga")}</td><td><b>${d} cm</b></td><td><b>${L("mean", "media")}</b></td><td><b>${f1(m)} ${L("bubbles/min", "burb./min")}</b></td><td></td></tr>`); });
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Test", "Prueba")}</th><th>${L("Condition", "Condición")}</th><th>${L("Repeat", "Repet.")}</th><th>${L("Result", "Resultado")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${r.exp === "starch" ? L("Starch test", "Prueba almidón") : L("Pondweed", "Alga")}</td><td>${r.exp === "starch" ? SHORT()[r.cond] : r.cond + " cm" + (r.extra ? " · " + r.extra : "")}</td><td>${r.rep}</td><td>${r.exp === "starch" ? (r.pat || "") : f1(r.v) + " " + L("bubbles/min", "burb./min")}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}${meanRows.join("")}
        </tbody></table></div><p class="cc-hint">${L("Means use fair runs only. Every run is also logged in your Investigation Record.", "Las medias usan solo ensayos justos. Cada ensayo también queda en tu Registro.")}</p>` : `<p class="cc-hint">${L("No runs yet. Go to the Run the tests station.", "Aún no hay ensayos. Ve a la estación Haz las pruebas.")}</p>`}`;
    }

    let run = null;
    function render() { stopAll(); ({ plan: renderPlan, run: renderRun, graph: renderGraph, exam: renderExam })[st.tab](); }

    /* ---- Plan ---- */
    function renderPlan() {
      B.zone("whole");
      const lab = { iv: L("Independent", "Independiente"), dv: L("Dependent", "Dependiente"), cv: L("Control", "De control") };
      panel.innerHTML = `<h3 class="cc-h">${L("Plan fair tests", "Planifica pruebas justas")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Safety: you will heat the leaf in ethanol. Which precaution is right?", "Seguridad: vas a calentar la hoja en etanol. ¿Qué precaución es correcta?")}</p>${quick("safe", [L("Turn the flame OFF and heat the ethanol in a beaker of hot water", "APAGAR la llama y calentar el etanol en un vaso de agua caliente"), L("Heat the ethanol tube directly over the Bunsen flame so it works faster", "Calentar el tubo de etanol directamente sobre la llama para que vaya más rápido"), L("Keep the flame on so the water stays boiling and the tube can be left open", "Dejar la llama encendida para que el agua siga hirviendo y dejar el tubo abierto"), L("Smell the ethanol closely to check it is hot enough before using it", "Oler el etanol de cerca para comprobar que está lo bastante caliente")], 0, L("Ethanol is flammable. Its vapour can catch fire, so the flame is switched off and a hot water bath heats it gently.", "El etanol es inflamable. Sus vapores pueden arder, así que se apaga la llama y un baño de agua caliente lo calienta con suavidad."))}
        <p class="cc-q">${L("Why is collecting the oxygen in a gas syringe better than counting bubbles?", "¿Por qué es mejor recoger el oxígeno en una jeringa de gas que contar burbujas?")}</p>${quick("meth", [L("Bubbles vary in size, so the volume of gas measures the rate more accurately", "Las burbujas varían de tamaño, así que el volumen de gas mide la velocidad con más exactitud"), L("A syringe makes the plant produce more oxygen in the same time", "Una jeringa hace que la planta produzca más oxígeno en el mismo tiempo"), L("Counting bubbles stops the plant from carrying out photosynthesis", "Contar burbujas impide que la planta realice la fotosíntesis"), L("Gas in a syringe is a different gas from the gas in the bubbles", "El gas de la jeringa es un gas distinto del de las burbujas")], 0, L("Every bubble is a different size. Measuring a volume of gas per minute removes that error.", "Cada burbuja tiene un tamaño distinto. Medir un volumen de gas por minuto elimina ese error."))}`;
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
      return station === "starch" ? { s: "starch", cond: "light", step: 0, flags: [], flameOn: true, done: false, opts: null }
        : { s: "weed", d: 20, co2: true, temp: 25, settled: false, assist: false, running: false, done: false, count: 0, shown: 0, tick: 0 };
    }
    const STEPS = () => [
      ["pick", L("1. Take the leaf off the plant (remove any foil)", "1. Corta la hoja de la planta (quita el aluminio)")],
      ["kill", L("2. Dip it in boiling water for 30 seconds", "2. Sumérgela en agua hirviendo 30 segundos")],
      ["flameoff", L("3. Turn the Bunsen flame OFF", "3. APAGA la llama del mechero")],
      ["ethanol", L("4. Heat the leaf in ethanol in the hot water, about 1 minute", "4. Calienta la hoja en etanol en el agua caliente, 1 minuto aprox.")],
      ["rinse", L("5. Rinse it in cold water", "5. Acláralo con agua fría")],
      ["iodine", L("6. Spread it on a white tile and add iodine", "6. Extiéndela en una placa blanca y añade yodo")],
    ];
    function renderRun() {
      if (!run || run.s !== st.station) run = newRun(st.station);
      const r = run;
      const stCh = `<div class="cc-steps"><button type="button" class="cc-chip${st.station === "starch" ? " is-on" : ""}" data-st="starch">${L("A · Starch test on leaves", "A · Prueba de almidón en hojas")}</button><button type="button" class="cc-chip${st.station === "weed" ? " is-on" : ""}" data-st="weed">${L("B · Pondweed bubbles", "B · Burbujas del alga")}</button></div>`;
      if (r.s === "starch") {
        B.zone("starch");
        const names = CONDNAME();
        panel.innerHTML = `<h3 class="cc-h">${L("Station A: the starch test", "Estación A: la prueba del almidón")}</h3>${stCh}
          <p class="cc-sub">${L("Each leaf was destarched first (kept in the dark for 24 hours), then given a different treatment in the light. Test it for starch. Do the steps in order.", "Cada hoja se destarchó antes (24 horas en la oscuridad) y luego recibió un tratamiento distinto en la luz. Pruébala con yodo. Haz los pasos en orden.")}</p>
          <p class="cc-q">${L("Choose a leaf", "Elige una hoja")}</p><div class="cc-steps">${CONDS.map(c => `<button type="button" class="cc-chip${r.cond === c ? " is-on" : ""}" data-cond="${c}" ${r.step ? "disabled" : ""}>${names[c]}</button>`).join("")}</div>
          <div class="cc-steps et-steps">${STEPS().map((s, i) => `<button type="button" class="cc-btn${r.step > i ? " is-done" : ""}" data-act="${s[0]}" ${r.step === i && !r.busy ? "" : "disabled"}>${s[1]}</button>`).join("")}</div>
          ${r.opts ? `<p class="cc-q">${L("7. What do you see? Choose the result", "7. ¿Qué ves? Elige el resultado")}</p><div class="cc-steps">${r.opts.map(o => `<button type="button" class="cc-chip" data-pat="${o}">${o}</button>`).join("")}</div>` : ""}
          <div class="cc-fb" role="status"></div>`;
        if (!r.painted) { B.setLeaf(r.cond, "green"); B.leafHome(); r.painted = 1; }
      } else {
        B.zone("weed"); B.weedOn(true);
        const dch = DISTS.map(d => `<button type="button" class="cc-chip${r.d === d ? " is-on" : ""}" data-d="${d}" ${r.running || r.done ? "disabled" : ""}>${d} cm</button>`).join("");
        const tch = [15, 25, 35, 45].map(t => `<button type="button" class="cc-chip${r.temp === t ? " is-on" : ""}" data-t="${t}" ${r.running || r.done ? "disabled" : ""}>${t} °C</button>`).join("");
        panel.innerHTML = `<h3 class="cc-h">${L("Station B: oxygen from pondweed", "Estación B: oxígeno del alga")}</h3>${stCh}
          <p class="cc-sub">${L("Move the lamp, let the pondweed settle, then count the bubbles of oxygen it gives off in one minute. Keep every other factor the same.", "Mueve la lámpara, deja que el alga se estabilice y cuenta las burbujas de oxígeno que desprende en un minuto. Mantén igual todo lo demás.")}</p>
          <p class="cc-q">${L("1. Distance from lamp to pondweed", "1. Distancia de la lámpara al alga")}</p><div class="cc-steps">${dch}</div>
          <p class="cc-q">${L("2. Water bath and carbon dioxide", "2. Baño de agua y dióxido de carbono")}</p><div class="cc-steps">${tch}<button type="button" class="cc-chip${r.co2 ? " is-on" : ""}" data-co2 ${r.running || r.done ? "disabled" : ""}>${r.co2 ? L("NaHCO₃ added (CO₂ source)", "NaHCO₃ añadido (fuente de CO₂)") : L("No NaHCO₃ added", "Sin NaHCO₃")}</button></div>
          <p class="cc-q">${L("3. Settle, then count", "3. Estabiliza y cuenta")}</p>
          <div class="cc-steps"><button type="button" class="cc-chip${r.assist ? " is-on" : ""}" data-act="assist" ${r.running || r.done ? "disabled" : ""}>${r.assist ? L("Assist: count the bubbles for me (on)", "Ayuda: contar burbujas por mí (activada)") : L("Assist: count the bubbles for me (off)", "Ayuda: contar burbujas por mí (desactivada)")}</button></div>
          <div class="cc-row"><button type="button" class="cc-btn" data-act="settle" ${r.settled || r.running || r.done ? "disabled" : ""}>${r.settled ? L("Settled for 2 minutes ✓", "Estabilizada 2 minutos ✓") : L("Let it settle for 2 minutes", "Dejar estabilizar 2 minutos")}</button><button type="button" class="cc-btn" data-act="start" ${!r.running && !r.done ? "" : "disabled"}>${L("Start the 1-minute count", "Iniciar el recuento de 1 minuto")}</button><button type="button" class="cc-btn cc-btn--big et-count" data-act="count" ${r.running && !r.assist ? "" : "disabled"}>${L("Count a bubble (+1)", "Contar una burbuja (+1)")}: <b>${r.count}</b></button></div>
          <p class="cc-hint">${L("Tip: press the Space bar to count each bubble as it leaves the stem.", "Consejo: pulsa la barra espaciadora para contar cada burbuja cuando sale del tallo.")}</p>
          <div class="cc-fb" role="status"></div>`;
        B.lampTo(r.d); B.thermo(r.temp);
      }
      const say = (m, good) => { const fb = panel.querySelector(".cc-fb"); fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      panel.querySelectorAll("[data-st]").forEach(b => b.addEventListener("click", () => { if (run && run.running) return; st.station = b.dataset.st; sim.saveState(); run = null; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-cond]").forEach(b => b.addEventListener("click", () => { r.cond = b.dataset.cond; B.setLeaf(r.cond, "green"); B.leafHome(); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-d]").forEach(b => b.addEventListener("click", () => { r.d = +b.dataset.d; r.settled = false; B.lampTo(r.d); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { r.temp = +b.dataset.t; B.thermo(r.temp); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-co2]").forEach(b => b.addEventListener("click", () => { r.co2 = !r.co2; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-pat]").forEach(b => b.addEventListener("click", () => decide(b.dataset.pat, b, say)));
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b, say)));
    }
    function act(a, el, say) {
      const r = run;
      if (r.s === "weed") return actWeed(a, el, say);
      if (a === "pick") { if (!safety(el, L("Goggles first: hot water and ethanol are splashing hazards.", "Primero las gafas: el agua caliente y el etanol pueden salpicar."))) return; B.setLeaf(r.cond, "soft"); B.leafTo("boil", .6); r.step = 1; sfx("ok"); renderRun(); say(L("Leaf removed (foil taken off).", "Hoja cortada (aluminio retirado)."), true); return; }
      if (a === "kill") { r.killed = true; B.leafTo("boil", .4); B.boilBurst(); sfx("win"); r.busy = true; renderRun(); say(L("Boiling water kills the leaf cells, stops chemical reactions and makes the leaf soft so ethanol and iodine can get in. 30 seconds…", "El agua hirviendo mata las células, detiene las reacciones y ablanda la hoja para que el etanol y el yodo puedan entrar. 30 segundos…"), true);
        let n = 0; runTimer = setInterval(() => { n++; if (n >= 5) { clearInterval(runTimer); r.busy = false; r.step = 2; sfx("ok"); renderRun(); say(L("30 seconds up: the leaf is soft. Now turn the flame off.", "Pasaron 30 segundos: la hoja está blanda. Ahora apaga la llama."), true); } }, reducedMs(TICK * 4)); return; }
      if (a === "flameoff") { r.flameOn = false; B.flame(false); r.step = 3; sfx("ok"); renderRun(); say(L("Flame OFF. Ethanol is flammable, so the hot water now does the heating.", "Llama APAGADA. El etanol es inflamable, así que ahora calienta el agua caliente."), true); return; }
      if (a === "ethanol") {
        if (r.flameOn) { r.flags.push(L("ethanol heated with the flame still on", "etanol calentado con la llama encendida")); st.lapses++; B.fire(); sfx("bad"); sim.toast(L("Danger! Ethanol vapour near a naked flame can ignite. Always switch the flame off first.", "¡Peligro! El vapor de etanol cerca de una llama puede arder. Apaga siempre la llama primero."), "info"); B.flame(false); r.flameOn = false; }
        if (!r.killed) r.flags.push(L("leaf not boiled first", "hoja no hervida antes"));
        B.leafTo("tube", .6); r.busy = true; sfx("win"); renderRun(); say(L("The ethanol removes the green chlorophyll so the iodine colour can be seen. About 1 minute…", "El etanol elimina la clorofila verde para ver el color del yodo. Aproximadamente 1 minuto…"), true);
        let n = 0; runTimer = setInterval(() => { n++; if (n === 3) { B.stage("pale"); B.ethanolColour(0x7cc86a); } if (n >= 7) { clearInterval(runTimer); r.busy = false; r.step = 4; sfx("ok"); renderRun(); say(L("The leaf is now pale (no chlorophyll) and the ethanol is green. Rinse it: ethanol makes leaves brittle.", "La hoja ya está pálida (sin clorofila) y el etanol es verde. Acláralo: el etanol vuelve las hojas quebradizas."), true); } }, reducedMs(TICK * 3)); return; }
      if (a === "rinse") { B.leafTo("rinse", .5); sfx("pop"); r.step = 5; renderRun(); say(L("Rinsed in cold water: the leaf is soft again and ready for iodine.", "Aclarada en agua fría: la hoja vuelve a estar blanda y lista para el yodo."), true); return; }
      if (a === "iodine") { B.leafTo("tile", .6); r.busy = true; renderRun(); setTimeout(() => B.iodine(() => { B.stage("iodine"); B.burst("starch", 0x4a2d8f); sfx("win"); r.busy = false; r.step = 6; r.opts = pickOpts(r.cond); renderRun(); say(L("Iodine added. Look at the leaf on the tile and describe what you see.", "Yodo añadido. Mira la hoja en la placa y describe lo que ves."), true); }), reducedMs(700)); return; }
    }
    function pickOpts(cond) {
      const P = PATTERN(), right = P[cond]; const pool = [...new Set([...Object.values(P), ...EXTRA_PATTERN()])].filter(x => x !== right);
      const rg = rng(CONDS.indexOf(cond) * 31 + st.runs.length * 7 + 5); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rg() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      const o = [right, ...pool.slice(0, 3)]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rg() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o;
    }
    function decide(pat, el, say) {
      const r = run; const right = PATTERN()[r.cond];
      if (pat !== right) { shake(el); sfx("bad"); say(L("Look again at the colours: blue-black means starch, orange-brown means no starch. Where on the leaf is each colour?", "Mira otra vez los colores: azul-negro significa almidón, marrón anaranjado significa que no hay. ¿Dónde está cada color en la hoja?"), false); return; }
      r.done = true; const ok = !r.flags.length, rep = st.runs.filter(x => x.exp === "starch" && x.cond === r.cond).length + 1;
      st.runs.push({ exp: "starch", cond: r.cond, rep, v: 1, fair: ok, pat: right });
      sim.recordTrial({ exp: L("Starch test", "Prueba almidón"), cond: SHORT()[r.cond], rep, res: right, notes: (ok ? L("fair test", "prueba justa") : r.flags.join("; ")) + " · " + MEANING()[r.cond] });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses", st.lapses);
      B.burst("starch", ok ? 0x7dffb4 : 0xffd75e);
      let m = MEANING()[r.cond] + ". " + L("Result: ", "Resultado: ") + right + ".";
      if (!ok) m += L(` Method warning: ${r.flags.join(", ")}. This run is not a fair test and is left out of the totals.`, ` Aviso de método: ${r.flags.join(", ")}. Este ensayo no es una prueba justa y se excluye de los totales.`);
      say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (st.runs.length === 1) sim.award("do-first", L("First Run", "Primer ensayo"));
      if (starchDone().length === 5) sim.award("do-leaves", L("Five Leaves Tested", "Cinco hojas probadas"));
      afterRun(); againBtn(() => { B.setLeaf("light", "green"); B.leafHome(); B.flame(true); B.ethanolColour(0xe8f4d0); run = newRun("starch"); renderRun(); });
    }
    function actWeed(a, el, say) {
      const r = run;
      if (a === "assist") { r.assist = !r.assist; sfx("tick"); renderRun(); return; }
      if (a === "settle") { r.settled = true; sfx("ok"); burstAt(el, "#6fd6ff", 8); renderRun(); say(L("Settled: the plant has adjusted to the new light. This avoids counting bubbles that were made under the old conditions.", "Estabilizada: la planta se adaptó a la nueva luz. Así no se cuentan burbujas hechas con las condiciones anteriores."), true); return; }
      if (a === "count") { countOne(); return; }
      if (a === "start") {
        r.running = true; r.count = 0; r.shown = 0; r.tick = 0;
        const noise = (rng(r.d * 17 + st.runs.length * 11 + 3)() - .5);
        r.rate = rateOf(r.d, r.co2, r.temp, noise); r.N = Math.max(1, Math.round(r.rate));
        const g = rng(r.d * 3 + st.runs.length + 1), sched = new Array(60).fill(0); for (let i = 0; i < r.N; i++) sched[Math.floor(g() * 60)]++;
        r.sched = sched; sfx("win"); renderRun(); say(L("Counting… watch the stem and press the button for every bubble.", "Contando… mira el tallo y pulsa el botón por cada burbuja."), true);
        keyH = e => { if (e.code === "Space" && r.running && !r.assist) { e.preventDefault(); countOne(); } }; document.addEventListener("keydown", keyH);
        const sw = () => panel.querySelector(".cc-fb");
        runTimer = setInterval(() => {
          for (let k = 0; k < r.sched[r.tick]; k++) { B.bubble(); r.shown++; if (r.assist) r.count++; }
          r.tick++; const cb = panel.querySelector(".et-count b"); if (cb) cb.textContent = r.count;
          const f = sw(); if (f && r.tick % 6 === 0) { f.className = "cc-fb good"; f.textContent = L(`Counting… ${r.tick} / 60 seconds`, `Contando… ${r.tick} / 60 segundos`); }
          if (r.tick >= 60) endWeed(say);
        }, reducedMs(TICK)); return;
      }
    }
    function countOne() { const r = run; if (!r || !r.running || r.assist) return; if (r.count < r.shown + 2) { r.count++; sfx("tick"); const cb = panel.querySelector(".et-count b"); if (cb) cb.textContent = r.count; burstAt(panel.querySelector(".et-count"), "#6fd6ff", 5); } }
    function endWeed(say) {
      const r = run; clearInterval(runTimer); if (keyH) { document.removeEventListener("keydown", keyH); keyH = null; } r.running = false; r.done = true;
      const flags = []; if (!r.co2) flags.push(L("no NaHCO₃: carbon dioxide was limiting", "sin NaHCO₃: el dióxido de carbono era limitante")); if (r.temp !== 25) flags.push(L(`water bath at ${r.temp} °C, not 25 °C`, `baño de agua a ${r.temp} °C, no 25 °C`));
      if (!r.settled) flags.push(L("plant not left to settle", "alga no estabilizada")); if (Math.abs(r.count - r.shown) > Math.max(2, r.shown * .2)) flags.push(L(`miscounted (counted ${r.count}, ${r.shown} bubbles appeared)`, `recuento erróneo (contaste ${r.count}, aparecieron ${r.shown} burbujas)`));
      const ok = !flags.length, v = r.count, rep = st.runs.filter(x => x.exp === "weed" && x.cond === r.d && x.fair === ok).length + 1;
      const extra = [!r.co2 ? "no NaHCO₃" : "", r.temp !== 25 ? r.temp + " °C" : ""].filter(Boolean).join(", ");
      st.runs.push({ exp: "weed", cond: r.d, rep, v, fair: ok, extra });
      sim.recordTrial({ exp: L("Pondweed", "Alga"), cond: r.d + " cm" + (extra ? " · " + extra : ""), rep, res: v + " " + L("bubbles/min", "burbujas/min"), notes: ok ? L("fair test", "prueba justa") : flags.join("; ") });
      sim.setResult("runs_completed", st.runs.length);
      B.burst("weed", ok ? 0x7dffb4 : 0xffd75e);
      let m = L(`${v} bubbles in one minute with the lamp ${r.d} cm away. `, `${v} burbujas en un minuto con la lámpara a ${r.d} cm. `) + (r.co2 && r.temp === 25 ? L("A closer lamp means a higher light intensity, so photosynthesis is faster and more oxygen is released.", "Una lámpara más cercana significa mayor intensidad de luz, así que la fotosíntesis es más rápida y se libera más oxígeno.") : !r.co2 ? L("With no NaHCO₃ the plant has little carbon dioxide: CO₂ is the limiting factor, so the rate stays low whatever the light.", "Sin NaHCO₃ la planta tiene poco dióxido de carbono: el CO₂ es el factor limitante, así que la velocidad es baja con cualquier luz.") : r.temp > 25 ? L("Warmer water speeds up the enzymes, but at 45 °C they begin to be denatured.", "El agua más caliente acelera las enzimas, pero a 45 °C empiezan a desnaturalizarse.") : L("Cooler water slows the enzyme-controlled reactions, so the rate falls.", "El agua más fría ralentiza las reacciones controladas por enzimas, así que la velocidad baja."));
      if (!ok) m += L(` Method warning: ${flags.join(", ")}. This run is not a fair test of light and is left out of the means.`, ` Aviso de método: ${flags.join(", ")}. Este ensayo no es una prueba justa de la luz y se excluye de las medias.`);
      renderRun(); say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (weedDone().length === 5) sim.award("do-five", L("Five Distances", "Cinco distancias"));
      afterRun(); againBtn(() => { run = newRun("weed"); renderRun(); });
    }
    function afterRun() { sim.saveState(); grid(); hud(); check(); }
    function againBtn(fn) {
      const again = document.createElement("div"); again.className = "cc-row"; again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Start another run", "Empezar otro ensayo")}</button>`;
      again.firstChild.addEventListener("click", fn); panel.querySelector(".cc-fb").after(again);
      panel.querySelectorAll("[data-act],[data-cond],[data-d],[data-t],[data-co2],[data-pat]").forEach(x => x.disabled = true);
    }

    /* ---- Graphs ---- */
    function plot(cv, pts, cfg, curve) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 58, mb = 46, mt = 16, mr = 16;
      const X = x => ml + (x - cfg.x0) / (cfg.x1 - cfg.x0) * (W - ml - mr), Y = y => H - mb - (y - cfg.y0) / (cfg.y1 - cfg.y0) * (H - mb - mt);
      g.fillStyle = "#0e1b24"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.fillStyle = "#9db4c4"; g.font = "13px sans-serif"; g.textAlign = "center";
      for (let x = cfg.x0; x <= cfg.x1 + 1e-9; x += cfg.dx) { g.beginPath(); g.moveTo(X(x), mt); g.lineTo(X(x), H - mb); g.stroke(); g.fillText(f1(x), X(x), H - mb + 16); }
      g.textAlign = "right"; for (let y = cfg.y0; y <= cfg.y1 + 1e-9; y += cfg.dy) { g.beginPath(); g.moveTo(ml, Y(y)); g.lineTo(W - mr, Y(y)); g.stroke(); g.fillText(f1(y), ml - 6, Y(y) + 4); }
      g.strokeStyle = "#e8f4fb"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      g.fillStyle = "#e8f4fb"; g.textAlign = "center"; g.font = "bold 14px sans-serif"; g.fillText(cfg.xl, (W + ml) / 2, H - 8); g.save(); g.translate(16, (H - mb) / 2); g.rotate(-Math.PI / 2); g.fillText(cfg.yl, 0, 0); g.restore();
      const s = pts.slice().sort((a, b) => a.x - b.x);
      if (curve && s.length > 1) { g.strokeStyle = "#7dffb4"; g.lineWidth = 3; g.beginPath(); s.forEach((q, i) => { const x = X(q.x), y = Y(q.y); if (!i) g.moveTo(x, y); else { const o = s[i - 1], cx = (X(o.x) + x) / 2; g.bezierCurveTo(cx, Y(o.y), cx, y, x, y); } }); g.stroke(); }
      s.forEach(q => { g.fillStyle = "#ffd75e"; g.beginPath(); g.arc(X(q.x), Y(q.y), 6, 0, 7); g.fill(); });
    }
    function renderGraph(keepMsg) {
      B.zone("whole");
      const ds = weedDone(), names = SHORT(), M = MEANING();
      const meaningOpts = [M.light, M.dark, M.vari, M.soda];
      panel.innerHTML = `<h3 class="cc-h">${L("Graph: lamp distance and rate of photosynthesis", "Gráfica: distancia de la lámpara y velocidad de fotosíntesis")}</h3>
        <p class="cc-sub">${ds.length ? L("Tap each distance to plot its mean number of bubbles per minute.", "Toca cada distancia para dibujar su número medio de burbujas por minuto.") : L("Run at least one fair pondweed test first.", "Haz antes al menos una prueba justa con el alga.")}</p>
        <div class="cc-steps">${ds.map(d => `<button type="button" class="cc-chip${st.plotR.includes(d) ? " is-on" : ""}" data-pd="${d}" ${st.plotR.includes(d) ? "disabled" : ""}>${d} cm</button>`).join("")}</div>
        <canvas class="et-graph" data-g="r" width="640" height="320" aria-label="${L("Graph of mean bubbles per minute against lamp distance", "Gráfica de burbujas medias por minuto frente a la distancia de la lámpara")}"></canvas>
        <div class="cc-row"><button type="button" class="cc-btn" data-curve ${st.plotR.length === 5 && !st.curve ? "" : "disabled"}>${L("Draw the line of best fit", "Dibujar la línea de ajuste")}</button></div>
        <p class="cc-q">${L("Light intensity falls with the SQUARE of the distance. How does the light intensity at 20 cm compare with the intensity at 10 cm?", "La intensidad de la luz cae con el CUADRADO de la distancia. ¿Cómo es la intensidad a 20 cm comparada con la de 10 cm?")}</p>
        <div class="cc-steps">${[[L("One quarter as bright", "Un cuarto de brillo"), "a"], [L("Half as bright", "La mitad de brillo"), "b"], [L("The same brightness", "El mismo brillo"), "c"], [L("Four times as bright", "Cuatro veces más brillo"), "d"]].map(o => `<button type="button" class="cc-chip${st.inv && o[1] === "a" ? " is-on" : ""}" data-inv="${o[1]}" ${st.inv ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>
        <h3 class="cc-h" style="margin-top:18px">${L("What does each leaf show?", "¿Qué demuestra cada hoja?")}</h3>
        <p class="cc-sub">${starchDone().length ? L("For each leaf you tested, choose the conclusion its result supports.", "Para cada hoja probada, elige la conclusión que apoya su resultado.") : L("Test a leaf at Station A first.", "Prueba antes una hoja en la Estación A.")}</p>
        ${CONDS.filter(c => starchDone().includes(c)).map(c => `<div class="et-var" data-c="${c}"><span><b>${names[c]}</b>: ${PATTERN()[c]}</span><span class="et-var__b">${meaningOpts.map((o, i) => `<button type="button" class="cc-chip${st.concl[c] === o ? " is-on" : ""}" data-m="${i}" ${st.concl[c] ? "disabled" : ""}>${o.replace(/ \(the control.*\)/, "").replace(/ \(el control.*\)/, "")}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb");
      plot(panel.querySelector("[data-g=r]"), st.plotR.map(d => ({ x: d, y: mean("weed", d) })).filter(p => p.y != null), { x0: 0, x1: 60, dx: 10, y0: 0, y1: 30, dy: 5, xl: L("Distance of lamp (cm)", "Distancia de la lámpara (cm)"), yl: L("Mean bubbles per minute", "Burbujas medias por minuto") }, !!st.curve);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plotR.push(+b.dataset.pd); sim.saveState(); sfx("ok"); burstAt(b, "#ffd75e", 12); gain(6, b); renderGraph(); hud(); check(); }));
      panel.querySelector("[data-curve]").addEventListener("click", e => { st.curve = 1; sim.saveState(); sfx("win"); burstAt(e.currentTarget, "#7dffb4", 18); gain(15, e.currentTarget); renderGraph(L("The curve falls steeply and then levels off: moving the lamp further away lowers the light intensity, so photosynthesis slows.", "La curva baja con fuerza y luego se aplana: alejar la lámpara reduce la intensidad de luz, así que la fotosíntesis se ralentiza.")); hud(); check(); });
      panel.querySelectorAll("[data-inv]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.inv === "a") { st.inv = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes: doubling the distance spreads the light over four times the area (2² = 4), so the intensity is one quarter. That is the inverse square law.", "Sí: duplicar la distancia reparte la luz sobre cuatro veces el área (2² = 4), así que la intensidad es una cuarta parte. Es la ley del inverso del cuadrado.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Think about the SQUARE of the distance: 20 cm is twice 10 cm, and 2 × 2 = 4.", "Piensa en el CUADRADO de la distancia: 20 cm es el doble de 10 cm, y 2 × 2 = 4."); }
      }));
      panel.querySelectorAll(".et-var[data-c]").forEach(row => row.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => {
        const c = row.dataset.c, pick = meaningOpts[+b.dataset.m];
        if (pick === M[c] || (pick === M.dark && M[c] === M.dark)) { st.concl[c] = pick; sim.saveState(); sfx("ok"); burstAt(b, "#7dffb4", 12); gain(8, b); renderGraph(); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Not quite. Ask: what was different about this leaf, and what did it fail to make?", "Todavía no. Pregúntate: ¿qué tenía de distinto esta hoja y qué no llegó a fabricar?"); }
      })));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("Which is the word equation for photosynthesis?", "¿Cuál es la ecuación en palabras de la fotosíntesis?"), o: [L("carbon dioxide + water → glucose + oxygen, using light energy", "dióxido de carbono + agua → glucosa + oxígeno, usando energía de la luz"), L("glucose + oxygen → carbon dioxide + water, releasing energy", "glucosa + oxígeno → dióxido de carbono + agua, liberando energía"), L("oxygen + water → glucose + carbon dioxide, using light energy", "oxígeno + agua → glucosa + dióxido de carbono, usando energía de la luz"), L("glucose + water → carbon dioxide + oxygen, using light energy", "glucosa + agua → dióxido de carbono + oxígeno, usando energía de la luz")], a: 0, e: L("Plants take in carbon dioxide and water and, using light energy absorbed by chlorophyll, make glucose and release oxygen.", "Las plantas toman dióxido de carbono y agua y, con la energía de la luz que absorbe la clorofila, fabrican glucosa y liberan oxígeno.") },
      { q: L("Why is the plant kept in the dark for 24 hours before a starch test experiment?", "¿Por qué se deja la planta 24 horas en la oscuridad antes de un experimento de prueba de almidón?"), o: [L("To use up the starch already stored, so any starch found was made during the experiment", "Para gastar el almidón ya almacenado, de modo que el almidón hallado se formó durante el experimento"), L("To make the leaves grow larger so they are easier to test with iodine", "Para que las hojas crezcan más y sean más fáciles de probar con yodo"), L("To make the plant produce extra chlorophyll before it is placed in the light", "Para que la planta produzca más clorofila antes de ponerla en la luz"), L("To kill the leaf cells so the ethanol can reach the inside of the leaf", "Para matar las células de la hoja y que el etanol llegue al interior")], a: 0, e: L("Destarching makes the start of the experiment a fair baseline: no starch at the beginning.", "Destarchar da un punto de partida justo: no hay almidón al principio.") },
      { q: L("Why is the leaf dipped in boiling water for 30 seconds before it goes in the ethanol?", "¿Por qué se sumerge la hoja 30 segundos en agua hirviendo antes de ponerla en etanol?"), o: [L("It kills the cells and softens the leaf so ethanol and iodine can enter", "Mata las células y ablanda la hoja para que el etanol y el yodo puedan entrar"), L("It turns the starch in the leaf into glucose so it can be seen", "Convierte el almidón de la hoja en glucosa para poder verlo"), L("It removes the chlorophyll so the leaf can be tested at once", "Elimina la clorofila para que la hoja se pueda probar enseguida"), L("It increases the rate of photosynthesis before the test begins", "Aumenta la velocidad de la fotosíntesis antes de empezar la prueba")], a: 0, e: L("Boiling water stops all reactions and breaks down the cell membranes and wax, letting liquids in. Ethanol is what removes the chlorophyll.", "El agua hirviendo detiene todas las reacciones y rompe las membranas y la cera, lo que deja entrar los líquidos. El etanol es el que elimina la clorofila.") },
      { q: L("Why is the ethanol heated in a beaker of hot water, with the Bunsen flame turned off?", "¿Por qué se calienta el etanol en un vaso de agua caliente con el mechero apagado?"), o: [L("Ethanol is flammable and its vapour could catch fire near a flame", "El etanol es inflamable y su vapor podría arder cerca de una llama"), L("Ethanol only dissolves chlorophyll when the temperature is exactly 100 °C", "El etanol solo disuelve la clorofila cuando la temperatura es exactamente 100 °C"), L("A flame would make the iodine solution turn from brown to blue-black", "Una llama haría que la disolución de yodo pasara de marrón a azul-negro"), L("The flame would add extra carbon dioxide and change the result", "La llama añadiría dióxido de carbono extra y cambiaría el resultado")], a: 0, e: L("Safety: a naked flame near ethanol is a fire hazard. Hot water gives gentle, safe heating.", "Seguridad: una llama cerca del etanol es un riesgo de incendio. El agua caliente da un calentamiento suave y seguro.") },
      { q: L("A variegated leaf (green centre, white edge) is tested for starch after being in the light. What does it look like after iodine is added?", "Una hoja variegada (centro verde, borde blanco) se prueba con yodo tras estar en la luz. ¿Cómo se ve al añadir yodo?"), o: [L("The centre is blue-black and the white edge stays yellow-brown", "El centro es azul-negro y el borde blanco sigue marrón amarillento"), L("The whole leaf turns blue-black because all of it was in the light", "Toda la hoja se vuelve azul-negra porque toda estuvo en la luz"), L("The edge is blue-black and the green centre stays yellow-brown", "El borde es azul-negro y el centro verde sigue marrón amarillento"), L("No part of the leaf changes colour because chlorophyll was removed", "Ninguna parte de la hoja cambia de color porque se quitó la clorofila")], a: 0, e: L("Only the green part has chlorophyll to absorb light, so only it makes starch. This shows chlorophyll is needed for photosynthesis.", "Solo la parte verde tiene clorofila para absorber luz, así que solo ella produce almidón. Esto demuestra que la clorofila es necesaria para la fotosíntesis.") },
      { q: L("A leaf is partly covered by a foil stencil, then tested. Only the uncovered shape turns blue-black. What does this show?", "Una hoja se cubre en parte con una plantilla de aluminio y se prueba. Solo la forma descubierta se vuelve azul-negra. ¿Qué demuestra?"), o: [L("Light is needed for photosynthesis", "Se necesita luz para la fotosíntesis"), L("Carbon dioxide is needed for photosynthesis", "Se necesita dióxido de carbono para la fotosíntesis"), L("Chlorophyll is needed for photosynthesis", "Se necesita clorofila para la fotosíntesis"), L("Water is made during photosynthesis", "Se produce agua durante la fotosíntesis")], a: 0, e: L("The foil blocked light from the covered part. No light, no photosynthesis, so no starch there.", "El aluminio bloqueó la luz en la parte cubierta. Sin luz no hay fotosíntesis, así que no hay almidón allí.") },
      { q: L("Soda lime is placed in a sealed flask with a leaf. Why does the leaf not make starch?", "Se pone cal sodada en un matraz cerrado con una hoja. ¿Por qué la hoja no produce almidón?"), o: [L("Soda lime absorbs carbon dioxide, a raw material of photosynthesis", "La cal sodada absorbe dióxido de carbono, una materia prima de la fotosíntesis"), L("Soda lime absorbs oxygen, which the leaf needs for photosynthesis", "La cal sodada absorbe oxígeno, que la hoja necesita para la fotosíntesis"), L("Soda lime blocks light from reaching the chlorophyll in the leaf", "La cal sodada impide que la luz llegue a la clorofila de la hoja"), L("Soda lime removes the water the leaf needs from the air around it", "La cal sodada quita el agua que la hoja necesita del aire que la rodea")], a: 0, e: L("With no carbon dioxide the leaf cannot make glucose, so it makes no starch.", "Sin dióxido de carbono la hoja no puede fabricar glucosa, así que no hace almidón.") },
      { q: L("Why is it better to collect the oxygen in a gas syringe than to count bubbles?", "¿Por qué es mejor recoger el oxígeno en una jeringa de gas que contar burbujas?"), o: [L("Bubbles differ in size, so a volume of gas is a more accurate measure of the rate", "Las burbujas difieren en tamaño, así que un volumen de gas mide mejor la velocidad"), L("A syringe makes the pondweed release more oxygen per minute than before", "Una jeringa hace que el alga libere más oxígeno por minuto que antes"), L("Counting bubbles changes the temperature of the water around the plant", "Contar burbujas cambia la temperatura del agua alrededor de la planta"), L("Bubbles contain carbon dioxide, which makes the count too high", "Las burbujas contienen dióxido de carbono, lo que hace el recuento demasiado alto")], a: 0, e: L("A large bubble counts the same as a tiny one. Gas volume per minute removes that error.", "Una burbuja grande cuenta igual que una diminuta. El volumen de gas por minuto elimina ese error.") },
      { q: L("In the pondweed experiment, what is the purpose of the beaker of water around the boiling tube?", "En el experimento del alga, ¿para qué sirve el vaso de agua alrededor del tubo?"), o: [L("It absorbs heat from the lamp, keeping the temperature constant", "Absorbe el calor de la lámpara y mantiene constante la temperatura"), L("It increases the light intensity reaching the plant for the whole minute", "Aumenta la intensidad de luz que llega a la planta durante el minuto"), L("It adds carbon dioxide to the water so that photosynthesis can continue", "Añade dióxido de carbono al agua para que continúe la fotosíntesis"), L("It stops oxygen escaping from the plant before the bubbles are counted", "Impide que escape el oxígeno de la planta antes de contar las burbujas")], a: 0, e: L("Temperature is a control variable. A water bath absorbs the lamp's heat so temperature does not change the rate.", "La temperatura es una variable de control. Un baño de agua absorbe el calor de la lámpara para que la temperatura no cambie la velocidad.") },
      { q: L("The lamp is moved from 10 cm to 30 cm away from the pondweed. How does the light intensity change?", "La lámpara se mueve de 10 cm a 30 cm del alga. ¿Cómo cambia la intensidad de la luz?"), o: [L("It falls to one ninth of its original value", "Cae a un noveno de su valor original"), L("It falls to one third of its original value", "Cae a un tercio de su valor original"), L("It falls to one sixth of its original value", "Cae a un sexto de su valor original"), L("It stays the same because the lamp is the same", "Se mantiene igual porque la lámpara es la misma")], a: 0, e: L("Intensity is inversely proportional to the square of the distance: 3 × the distance gives 1 ÷ 3² = 1 ÷ 9 of the light.", "La intensidad es inversamente proporcional al cuadrado de la distancia: 3 veces la distancia da 1 ÷ 3² = 1 ÷ 9 de la luz.") },
      { q: L("At 10 cm from the lamp, adding more light no longer increases the rate. Which is the most likely limiting factor if no NaHCO₃ was added?", "A 10 cm de la lámpara, más luz ya no aumenta la velocidad. ¿Cuál es el factor limitante más probable si no se añadió NaHCO₃?"), o: [L("The concentration of carbon dioxide", "La concentración de dióxido de carbono"), L("The amount of oxygen in the water", "La cantidad de oxígeno en el agua"), L("The colour of the lamp bulb", "El color de la bombilla de la lámpara"), L("The number of bubbles counted", "El número de burbujas contadas")], a: 0, e: L("If light is plentiful, the factor in shortest supply limits the rate. With no NaHCO₃ that is carbon dioxide (or temperature).", "Si hay mucha luz, el factor más escaso limita la velocidad. Sin NaHCO₃ es el dióxido de carbono (o la temperatura).") },
    ];
    function renderExam() {
      B.zone("whole");
      const Q = EXAM();
      panel.innerHTML = `<h3 class="cc-h">${L("Exam room: exam-style questions", "Sala de examen: preguntas tipo examen")}</h3><p class="cc-sub">${L("Original questions in the style of past papers: methods, results and explanations. They are practice: the marked questions come later.", "Preguntas originales al estilo de exámenes anteriores: métodos, resultados y explicaciones. Son de práctica: las preguntas calificadas vienen después.")} <b>${examScore()}/10</b></p>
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
      const all = starchDone().length === 5 && weedDone().length === 5 && st.plotR.length === 5 && st.inv && conclDone() === 5;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#9db4c4">${L("The bonus game unlocks when you have fair starch tests for all 5 leaves, fair pondweed results at all 5 distances, the graph, the light-intensity question and every leaf conclusion.", "El juego extra se desbloquea con pruebas justas de almidón de las 5 hojas, resultados justos del alga a las 5 distancias, la gráfica, la pregunta de intensidad de luz y la conclusión de cada hoja.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🌿</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You have fair data for starch in leaves and for oxygen from pondweed, the graph and every conclusion. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Tienes datos justos del almidón en las hojas y del oxígeno del alga, la gráfica y todas las conclusiones. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Photosynthesis Master", "Maestro de la fotosíntesis")); burstAt(fin.firstElementChild, "#7dffb4", 26); }
      sim.setScienceMethod({
        observation: L("A variegated plant had white and green leaf areas, an iodine-tested apple slice was dark where starch is stored, and a water plant gave off bubbles of gas.", "Una planta variegada tenía zonas blancas y verdes, una rodaja de manzana teñida con yodo estaba oscura donde hay almidón y una planta acuática desprendía burbujas de gas."),
        question: L("What do plants need for photosynthesis, and how does light intensity affect its rate?", "¿Qué necesitan las plantas para la fotosíntesis y cómo afecta la intensidad de la luz a su velocidad?"),
        hypothesis: L("If a leaf has no light, no chlorophyll or no carbon dioxide, then it will make no starch, because all three are needed for photosynthesis; and if the lamp is moved further from the pondweed, then fewer bubbles of oxygen will be released per minute, because the light intensity is lower.", "Si una hoja no tiene luz, clorofila o dióxido de carbono, no producirá almidón, porque los tres son necesarios para la fotosíntesis; y si la lámpara se aleja del alga, se liberarán menos burbujas de oxígeno por minuto, porque la intensidad de la luz es menor."),
        variables: L("Starch test: independent = leaf treatment (light, dark, foil stencil, variegated, soda lime); dependent = colour with iodine; controlled = time in boiling water and ethanol, volume of iodine. Pondweed: independent = distance of the lamp (10 to 50 cm); dependent = bubbles of oxygen per minute; controlled = water temperature (25 °C), NaHCO₃, the same sprig, settling time.", "Prueba de almidón: independiente = tratamiento de la hoja (luz, oscuridad, aluminio, variegada, cal sodada); dependiente = color con yodo; controladas = tiempo en agua hirviendo y etanol, volumen de yodo. Alga: independiente = distancia de la lámpara (10 a 50 cm); dependiente = burbujas de oxígeno por minuto; controladas = temperatura del agua (25 °C), NaHCO₃, el mismo tallo, tiempo de estabilización."),
        results: L("See the results table and the Investigation Record: leaf treatment and the colour obtained, and bubbles per minute at each lamp distance with whether each run was a fair test.", "Ver la tabla de resultados y el Registro: tratamiento de la hoja y color obtenido, y burbujas por minuto a cada distancia de lámpara y si cada ensayo fue justo."),
        analysis: L("Only the leaf in the light with chlorophyll and CO₂ turned blue-black all over. The foil-covered and soda lime leaves stayed brown, the stencil leaf was blue-black only where lit and the variegated leaf only in its green part. The bubbles per minute fell as the lamp moved away, steeply at first.", "Solo la hoja en la luz con clorofila y CO₂ se volvió azul-negra por completo. Las hojas cubiertas con aluminio y con cal sodada siguieron marrones, la de plantilla fue azul-negra solo donde recibió luz y la variegada solo en su parte verde. Las burbujas por minuto disminuyeron al alejar la lámpara, con fuerza al principio."),
        conclusion: L("Photosynthesis needs light, chlorophyll and carbon dioxide, and starch is made as a product. The rate increases with light intensity, which falls with the square of the distance from the lamp, until another factor such as carbon dioxide or temperature becomes limiting. The results supported the hypothesis.", "La fotosíntesis necesita luz, clorofila y dióxido de carbono, y el almidón se produce como resultado. La velocidad aumenta con la intensidad de la luz, que cae con el cuadrado de la distancia a la lámpara, hasta que otro factor como el dióxido de carbono o la temperatura se vuelve limitante. Los resultados apoyaron la hipótesis."),
        reflection: L("Counting bubbles of different sizes limits accuracy; a gas syringe would be better. Repeating each distance, using a water bath for temperature control and testing more leaves would make the results more reliable.", "Contar burbujas de distinto tamaño limita la exactitud; una jeringa de gas sería mejor. Repetir cada distancia, usar un baño de agua para controlar la temperatura y probar más hojas haría los resultados más fiables."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }

    hud(); grid(); render(); check();
  },
};

function reducedMs(ms) { return document.documentElement.getAttribute("data-reduced-motion") === "on" ? 40 : ms; }

function BONUS() {
  return [
    { q: L("Which gas is released by photosynthesis?", "¿Qué gas libera la fotosíntesis?"), options: [L("Oxygen", "Oxígeno"), L("Carbon dioxide", "Dióxido de carbono"), L("Nitrogen", "Nitrógeno")], answer: 0, hook: L("Plants release oxygen: the bubbles from pondweed.", "Las plantas liberan oxígeno: las burbujas del alga.") },
    { q: L("Iodine turns what colour with starch?", "¿De qué color se vuelve el yodo con el almidón?"), options: [L("Blue-black", "Azul-negro"), L("Bright red", "Rojo vivo"), L("Pale yellow", "Amarillo pálido")], answer: 0, hook: L("Blue-black means starch is present.", "Azul-negro significa que hay almidón.") },
    { q: L("Which part of a plant cell contains chlorophyll?", "¿Qué parte de la célula vegetal contiene clorofila?"), options: [L("Chloroplasts", "Cloroplastos"), L("Nucleus", "Núcleo"), L("Cell wall", "Pared celular")], answer: 0, hook: L("Chloroplasts are the light-catching factories.", "Los cloroplastos son las fábricas que atrapan la luz.") },
    { q: L("Why is the flame turned off when heating ethanol?", "¿Por qué se apaga la llama al calentar etanol?"), options: [L("Ethanol is flammable", "El etanol es inflamable"), L("The flame is too weak", "La llama es muy débil"), L("It saves gas", "Ahorra gas")], answer: 0, hook: L("Ethanol vapour can catch fire.", "El vapor de etanol puede arder.") },
    { q: L("Which two raw materials does photosynthesis use?", "¿Qué dos materias primas usa la fotosíntesis?"), options: [L("Carbon dioxide and water", "Dióxido de carbono y agua"), L("Oxygen and glucose", "Oxígeno y glucosa"), L("Starch and nitrogen", "Almidón y nitrógeno")], answer: 0, hook: L("CO₂ from the air, water from the soil.", "CO₂ del aire, agua del suelo.") },
    { q: L("Moving the lamp twice as far away makes the light intensity...", "Alejar la lámpara al doble de distancia hace que la intensidad de la luz..."), options: [L("one quarter as strong", "sea un cuarto"), L("half as strong", "sea la mitad"), L("twice as strong", "sea el doble")], answer: 0, hook: L("Inverse square: 2² = 4.", "Inverso del cuadrado: 2² = 4.") },
    { type: "order", topic: L("The starch test", "La prueba del almidón"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Dip the leaf in boiling water", "Sumergir la hoja en agua hirviendo"), L("Heat it in ethanol with the flame off", "Calentarla en etanol con la llama apagada"), L("Rinse it in cold water", "Aclararla con agua fría"), L("Add iodine on a white tile", "Añadir yodo en una placa blanca")], hook: L("Kill, remove the green, rinse, then iodine.", "Matar, quitar el verde, aclarar y luego yodo.") },
    { type: "match", topic: L("What each leaf shows", "Qué demuestra cada hoja"), q: L("What does {a} show is needed?", "¿Qué demuestra {a} que se necesita?"), pairs: [[L("covered with foil", "cubierta con aluminio"), L("light", "luz")], [L("variegated leaf", "hoja variegada"), L("chlorophyll", "clorofila")], [L("soda lime flask", "matraz con cal sodada"), L("carbon dioxide", "dióxido de carbono")], [L("NaHCO₃ in the water", "NaHCO₃ en el agua"), L("a carbon dioxide source", "una fuente de dióxido de carbono")]], hook: L("Remove one thing and see what stops.", "Quita una cosa y mira qué se detiene.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
