/* Core Practical 3: Catalase pH Lab — activity logic (Pearson Edexcel IGCSE Biology 2.10-2.12, Paper 2).
   Results are decided here (pure rules); bench.js only displays them. Timers run on setInterval (wall clock), never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=33";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=26";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench, BUF } from "./bench.js?v=2";

/* ------------------------------------------------------------------ model */
const ANCH = [[2, 2], [4, 24], [7, 58], [10, 26], [12, 3]];      /* bubbles of O2 in the first minute, potato catalase at 5% H2O2 */
function bpmOf(ph) { for (let i = 0; i < ANCH.length - 1; i++) if (ph <= ANCH[i + 1][0]) { const a = ANCH[i], b = ANCH[i + 1]; return a[1] + (b[1] - a[1]) * (ph - a[0]) / (b[0] - a[0]); } return 3; }
const hex = n => "#" + n.toString(16).padStart(6, "0");
const RANKS = [[0, () => L("Trainee", "Aprendiz")], [120, () => L("Lab Assistant", "Ayudante de laboratorio")], [300, () => L("Lab Technician", "Técnico de laboratorio")], [520, () => L("Chief Enzymologist", "Enzimólogo jefe")]];
const MAXXP = 700;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const mmss = s => { s = Math.round(s); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
const TICK = 130;   /* ms of real time per simulated second of the stopwatch */

const TERMS = [
  ["react", L("Catalase", "Catalasa"), L("An ENZYME found in almost every cell, including potato. Hydrogen peroxide is a toxic waste product of cells; catalase breaks it into harmless water and oxygen. Oxygen shows as bubbles.", "Una ENZIMA presente en casi todas las células, también en la patata. El peróxido de hidrógeno es un residuo tóxico de las células; la catalasa lo rompe en agua y oxígeno inofensivos. El oxígeno se ve como burbujas.")],
  ["lens", L("Counting bubbles", "Contar burbujas"), L("The more oxygen bubbles in one minute, the faster the enzyme is working. Bubbles vary in size, so this is not very accurate: collecting the gas volume would be better.", "Cuantas más burbujas de oxígeno en un minuto, más rápido actúa la enzima. Las burbujas varían de tamaño, así que no es muy exacto: recoger el volumen de gas sería mejor.")],
  ["ph", L("Buffer solutions", "Disoluciones tampón"), L("A buffer keeps the pH steady. We use buffers at pH 2, 4, 7, 10 and 12 so that pH is the only thing that changes.", "Un tampón mantiene estable el pH. Usamos tampones de pH 2, 4, 7, 10 y 12 para que el pH sea lo único que cambie.")],
];
const NOTICE = [
  { p: "react", x: .5, y: .5, t: () => L("These bubbles are OXYGEN gas, released when catalase breaks down hydrogen peroxide.", "Estas burbujas son gas OXÍGENO, liberado cuando la catalasa descompone el peróxido de hidrógeno.") },
  { p: "react", x: .77, y: .3, t: () => L("Only a tiny drop is needed: a little catalase breaks down a lot of hydrogen peroxide, because enzymes are not used up.", "Solo hace falta una gota: un poco de catalasa descompone mucho peróxido, porque las enzimas no se gastan.") },
  { p: "lens", x: .5, y: .38, t: () => L("Bubbles come in different sizes. Counting them is quick but not very accurate: how could you measure the gas better?", "Las burbujas tienen distintos tamaños. Contarlas es rápido pero poco exacto: ¿cómo medirías mejor el gas?") },
  { p: "lens", x: .5, y: .86, t: () => L("The bubbles start where the reaction happens: where the enzyme meets hydrogen peroxide.", "Las burbujas empiezan donde ocurre la reacción: donde la enzima encuentra el peróxido de hidrógeno.") },
  { p: "ph", x: .3, y: .6, t: () => L("Universal indicator changes colour across the whole pH range, so it can show how acidic or alkaline a solution is.", "El indicador universal cambia de color en todo el rango de pH, así que muestra cuán ácida o alcalina es una disolución.") },
  { p: "ph", x: .86, y: .6, t: () => L("Always read the label: this bottle is a stain, not a pH indicator. Different chemicals do different jobs.", "Lee siempre la etiqueta: este frasco es un colorante, no un indicador de pH. Cada producto hace un trabajo distinto.") },
];

let bench = null, runTimer = null, pourTimer = null;

/* ======================================================================= */
const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key equipment and ideas. Tap each card to reveal how it works.", "Conoce el material y las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: these are REAL laboratory indicator bottles. Tap the one you would use to measure the pH of a solution.", "Comprueba en la foto: son frascos de indicador de laboratorio REALES. Toca el que usarías para medir el pH de una disolución.")}</b>
        <div class="ft-apple"><div class="cc-photo"><img src="${img("ph")}" alt="${L("Five small dropper bottles labelled Congo Red, Universal Indicator, Bromothymol Blue, Phenolphthalein and Gentian Violet", "Cinco frascos cuentagotas con las etiquetas Rojo Congo, Indicador universal, Azul de bromotimol, Fenolftaleína y Violeta de genciana")}">
          ${[[.125, "congo", "1"], [.3, "uni", "2"], [.48, "bromo", "3"], [.675, "phenol", "4"], [.86, "gentian", "5"]].map(s => `<button type="button" class="cc-pin" data-s="${s[1]}" style="left:${s[0] * 100}%;top:60%" aria-label="${s[1]}">${s[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1 to 5.", "Toca un punto del 1 al 5.")}</p></div></div>
      <p class="cc-credit">${creditLine(["react", "lens", "ph"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#7dffb4", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "uni") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! Universal indicator changes colour right across the pH scale. You will use buffers of known pH in the experiment.", "¡Sí! El indicador universal cambia de color en toda la escala de pH. En el experimento usarás tampones de pH conocido."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = L("Read the label: that one is an indicator for a narrow range or a stain. Look for the bottle called Universal Indicator.", "Lee la etiqueta: ese es un indicador de rango estrecho o un colorante. Busca el frasco llamado Indicador universal."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt) => `<div><div class="cc-photo"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Three REAL photos: oxygen foam from catalase, bubbles forming in hydrogen peroxide, and pH indicator bottles. Tap every pin. Nothing here is marked.", "Tres fotos REALES: espuma de oxígeno de la catalasa, burbujas en peróxido de hidrógeno y frascos de indicador de pH. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("react", L("A drop of foam on a glass slide, with a blue inoculating loop beside it", "Una gota de espuma sobre un portaobjetos, con un asa azul al lado"))}${fig("lens", L("A clear case full of tiny oxygen bubbles rising in hydrogen peroxide", "Un recipiente transparente lleno de pequeñas burbujas de oxígeno subiendo en peróxido de hidrógeno"))}${fig("ph", L("Five dropper bottles of indicator solutions", "Cinco frascos cuentagotas de disoluciones indicadoras"))}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["react", "lens", "ph"])}</p>`;
    const note = host.querySelector(".cc-note");
    host.querySelectorAll(".cc-pin").forEach(b => b.addEventListener("click", () => {
      const i = +b.dataset.i; note.textContent = NOTICE[i].t(); b.classList.add("seen"); burstAt(b, "#6fd6ff", 10); sfx("tick");
      if (!seen[i]) { seen[i] = 1; sim.saveState(); }
      if (Object.keys(seen).length === NOTICE.length) note.textContent += " ✔ " + L("All six noticed. Next, choose the scientific question.", "Las seis observadas. Ahora elige la pregunta científica.");
    }));
  },

  /* ============================ EXPERIMENT ============================ */
  investigate(host, sim) {
    if (bench) { bench.dispose(); bench = null; }
    clearInterval(runTimer); clearInterval(pourTimer);
    const st = sim.state;
    st.xp = st.xp || 0; st.tab = st.tab || "plan"; st.runs = st.runs || []; st.goggles = !!st.goggles; st.lapses = st.lapses || 0;
    st.plan = st.plan || {}; st.plot = st.plot || []; st.exam = st.exam || {};

    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles et-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs et-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="buffers">${L("Buffers", "Tampones")}</button><button type="button" data-cam="tube">${L("Boiling tube", "Tubo de ensayo")}</button><button type="button" data-cam="trough">${L("Bubbles", "Burbujas")}</button><button type="button" data-cam="whole">${L("Whole bench", "Toda la mesa")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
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
    const fairRuns = () => st.runs.filter(r => r.fair && !r.ctrl);
    function meanFor(ph) { const rs = fairRuns().filter(r => r.ph === ph); if (!rs.length) return null; return rs.reduce((a, r) => a + r.n, 0) / rs.length; }
    const phsDone = () => [...new Set(fairRuns().map(r => r.ph))].sort((a, b) => a - b);
    const ctrlDone = () => st.runs.some(r => r.ctrl && r.ok);
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.acc ? 1 : 0));
      if (t === "run") { const n = phsDone().length; return Math.min(3, (n >= 1 ? 1 : 0) + (n >= 3 ? 1 : 0) + (n >= 5 && ctrlDone() ? 1 : 0)); }
      if (t === "graph") return (st.plot.length >= 5 ? 1 : 0) + (st.curve ? 1 : 0) + (st.optimum && st.interp ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and safety", "Variables y seguridad")], run: [L("Run the test", "Haz la prueba"), L("Bench experiment", "Experimento en mesa")], graph: [L("Graph", "Gráfica"), L("Plot and analyse", "Dibuja y analiza")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
    function hud() {
      game.querySelector(".cc-hud__rank b").textContent = rankOf(st.xp);
      game.querySelector(".cc-hud__xp span").textContent = `${st.xp} XP`;
      game.querySelector(".cc-hud__bar i").style.width = Math.min(100, st.xp / MAXXP * 100) + "%";
      game.querySelector(".cc-hud__stars").textContent = `★ ${ALLTABS.reduce((a, t) => a + starsFor(t), 0)}/12`;
      tabs.innerHTML = ALLTABS.map((t, i) => `<button type="button" role="tab" class="cc-tab${st.tab === t ? " is-on" : ""}" aria-selected="${st.tab === t}" data-tab="${t}"><small>${L("Station", "Estación")} ${i + 1} · ${TABNAME[t][1]}</small><b>${TABNAME[t][0]}</b><i>${starStr(starsFor(t))}</i></button>`).join("");
      tabs.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { if (st.tab === b.dataset.tab) return; st.tab = b.dataset.tab; sim.saveState(); sfx("tick"); clearInterval(runTimer); clearInterval(pourTimer); run = null; render(); hud(); }));
    }
    function gain(n, el) { const before = rankOf(st.xp); st.xp += n; sim.saveState(); floatText(el, `+${n} XP`); hud(); const after = rankOf(st.xp); if (after !== before) { sfx("win"); const d = document.createElement("div"); d.className = "cc-rankup"; d.innerHTML = `<small>${L("Promoted", "Ascenso")}</small>${after}`; document.body.append(d); setTimeout(() => d.remove(), 2700); } }

    /* ---------------- results table ---------------- */
    function grid() {
      const phs = [...new Set(st.runs.filter(r => !r.ctrl).map(r => r.ph))].sort((a, b) => a - b);
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${st.runs.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>pH</th><th>${L("Repeat", "Repet.")}</th><th>${L("Bubbles in 1 min", "Burbujas en 1 min")}</th><th>${L("Fair test?", "¿Prueba justa?")}</th></tr></thead><tbody>
        ${st.runs.map(r => `<tr><td>${r.ph}${r.ctrl ? " " + L("(boiled extract)", "(extracto hervido)") : ""}</td><td>${r.rep}</td><td>${r.n}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}
        ${phs.map(p => { const m = meanFor(p); return m == null ? "" : `<tr><td><b>${p}</b></td><td><b>${L("mean", "media")}</b></td><td><b>${Math.round(m * 10) / 10}</b></td><td></td></tr>`; }).join("")}
        </tbody></table></div><p class="cc-hint">${L("Means use fair runs only. Every run is also logged in your Investigation Record.", "Las medias usan solo ensayos justos. Cada ensayo también queda en tu Registro.")}</p>` : `<p class="cc-hint">${L("No runs yet. Go to the Run the test station.", "Aún no hay ensayos. Ve a la estación Haz la prueba.")}</p>`}`;
    }

    /* ---------------- panels ---------------- */
    let run = null;
    function render() { clearInterval(runTimer); clearInterval(pourTimer); B.clearBubbles(); ({ plan: renderPlan, run: renderRun, graph: renderGraph, exam: renderExam })[st.tab](); }

    /* ---- Plan ---- */
    const VARS = [
      ["ph", L("pH of the buffer solution", "pH de la disolución tampón"), "iv"], ["bub", L("Bubbles of oxygen in the first minute", "Burbujas de oxígeno en el primer minuto"), "dv"],
      ["ve", L("Volume of potato extract", "Volumen de extracto de patata"), "cv"], ["vh", L("Volume of hydrogen peroxide", "Volumen de peróxido de hidrógeno"), "cv"],
      ["ch", L("Concentration of the hydrogen peroxide", "Concentración del peróxido de hidrógeno"), "cv"], ["tp", L("Temperature of the mixture", "Temperatura de la mezcla"), "cv"]];
    function renderPlan() {
      B.zone("whole");
      const lab = { iv: L("Independent", "Independiente"), dv: L("Dependent", "Dependiente"), cv: L("Control", "De control") };
      panel.innerHTML = `<h3 class="cc-h">${L("Plan a fair test", "Planifica una prueba justa")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Safety: which precaution matters most with hydrogen peroxide?", "Seguridad: ¿qué precaución es más importante con peróxido de hidrógeno?")}</p>${quick("safe", [L("Wear goggles: it can irritate the eyes and skin", "Llevar gafas: puede irritar ojos y piel"), L("Taste a drop to check it is safe", "Probar una gota para ver si es segura"), L("Heat it to make it safer", "Calentarlo para que sea más seguro"), L("Store it open in direct sunlight", "Guardarlo abierto a la luz del sol")], 0, L("Hydrogen peroxide can irritate eyes and skin, so wear goggles and rinse any splashes with water.", "El peróxido de hidrógeno puede irritar ojos y piel: usa gafas y enjuaga las salpicaduras con agua."))}
        <p class="cc-q">${L("Counting bubbles is not very accurate because they are different sizes. How could the accuracy be improved?", "Contar burbujas no es muy exacto porque tienen distintos tamaños. ¿Cómo se podría mejorar la exactitud?")}</p>${quick("acc", [L("Collect the oxygen and measure its volume", "Recoger el oxígeno y medir su volumen"), L("Count the bubbles with a louder stopwatch", "Contar las burbujas con un cronómetro más sonoro"), L("Use a bigger test tube", "Usar un tubo de ensayo más grande"), L("Count for ten seconds and double it", "Contar diez segundos y doblar el resultado")], 0, L("A gas syringe or upturned measuring cylinder measures the volume of oxygen, so bubble size no longer matters.", "Una jeringa de gases o una probeta invertida mide el volumen de oxígeno, así que el tamaño de las burbujas ya no importa."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#7dffb4", 12); gain(8, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME in every run so only pH can explain a difference.", "Todavía no: debe ser IGUAL en cada ensayo para que solo el pH explique las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE.", "Todavía no: la variable dependiente es la que MIDES."); }
      })));
      wireQuick();
    }
    function quick(key, opts, ans, why) {
      if (st.plan[key]) return `<div class="cc-fb good">${why}</div>`;
      const idx = opts.map((o, i) => i); const r = rng(key.length * 77 + 5); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      return `<div class="cc-steps et-qk" data-key="${key}" data-ans="${ans}">${idx.map(i => `<button type="button" class="cc-chip" data-i="${i}">${opts[i]}</button>`).join("")}</div><div class="cc-fb" role="status"></div>`;
    }
    function wireQuick() {
      panel.querySelectorAll(".et-qk").forEach(q => q.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const fb = q.nextElementSibling;
        if (+b.dataset.i === +q.dataset.ans) { st.plan[q.dataset.key] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#7dffb4", 12); gain(8, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Not quite. Think again.", "Todavía no. Piénsalo otra vez."); }
      })));
    }

    /* ---- Run the test ---- */
    const VOLS = [[5, 5, 5], [10, 5, 5], [5, 5, 10], [5, 10, 5]], CONC = [5, 10, 2.5];
    function newRun(ph, ctrl) { return { ph: ph || 7, ctrl: !!ctrl, vi: 0, ci: 0, ext: false, buf: false, bung: false, h2o2: false, bungAtStart: true, assist: false, running: false, sec: 0, n: 0, done: false, N: 0 }; }
    function renderRun() {
      B.zone("buffers");
      if (!run) run = newRun(st.lastPh, false);
      const r = run, v = VOLS[r.vi];
      const stepDone = [r.ext && r.buf, r.bung, r.h2o2, r.done];
      const dot = i => `<span class="et-dot${stepDone[i] ? " on" : ""}">${stepDone[i] ? "✓" : i + 1}</span>`;
      panel.innerHTML = `<h3 class="cc-h">${L("Run the test", "Haz la prueba")}</h3>
        <div class="cc-track et-track"><div>${dot(0)} ${L("Extract and buffer in the tube", "Extracto y tampón en el tubo")}</div><div>${dot(1)} ${L("Fit the delivery tube", "Coloca el tubo de salida")}</div><div>${dot(2)} ${L("Add H₂O₂ and count", "Añade H₂O₂ y cuenta")}</div><div>${dot(3)} ${L("Record the result", "Registra el resultado")}</div></div>
        <p class="cc-q">${L("1. Choose the pH buffer", "1. Elige el tampón de pH")}</p>
        <div class="cc-steps">${BUF.map(([ph, col]) => `<button type="button" class="cc-chip${r.ph === ph ? " is-on" : ""}" data-ph="${ph}" ${r.ext || r.ctrl && false ? "disabled" : ""} style="border-color:${hex(col)}">pH ${ph}</button>`).join("")}</div>
        <div class="cc-steps"><button type="button" class="cc-chip${r.ctrl ? " is-on" : ""}" data-act="ctrl" ${r.ext ? "disabled" : ""}>${L("Use BOILED potato extract (control)", "Usar extracto de patata HERVIDO (control)")}</button>
          <button type="button" class="cc-chip" data-act="vol" ${r.ext ? "disabled" : ""}>${L(`Volumes: extract ${v[0]} · buffer ${v[1]} · H₂O₂ ${v[2]} cm³ (tap to change)`, `Volúmenes: extracto ${v[0]} · tampón ${v[1]} · H₂O₂ ${v[2]} cm³ (toca para cambiar)`)}</button>
          <button type="button" class="cc-chip" data-act="conc" ${r.ext ? "disabled" : ""}>${L(`H₂O₂ concentration: ${CONC[r.ci]}% (tap to change)`, `Concentración de H₂O₂: ${CONC[r.ci]}% (toca para cambiar)`)}</button></div>
        <div class="cc-row"><button type="button" class="cc-btn" data-act="extract" ${r.ext ? "disabled" : ""}>${L("Add potato extract", "Añadir extracto de patata")}</button><button type="button" class="cc-btn" data-act="buffer" ${r.ext && !r.buf ? "" : "disabled"}>${L("Add the buffer", "Añadir el tampón")}</button></div>
        <p class="cc-q">${L("2. Fit the bung and delivery tube into the water", "2. Coloca el tapón y el tubo de salida en el agua")}</p>
        <div class="cc-row"><button type="button" class="cc-btn" data-act="bung" ${r.bung ? "disabled" : ""}>${L("Fit bung and delivery tube", "Colocar tapón y tubo de salida")}</button></div>
        <p class="cc-q">${L("3. Add hydrogen peroxide, start the stopwatch and STOP it at 1:00", "3. Añade peróxido, inicia el cronómetro y PÁRALO en 1:00")}</p>
        <div class="cc-steps"><button type="button" class="cc-chip${r.assist ? " is-on" : ""}" data-act="assist" ${r.running || r.done ? "disabled" : ""}>${r.assist ? L("Assist: stopwatch stops itself at 1:00", "Ayuda: el cronómetro se para solo en 1:00") : L("Assist: stop the stopwatch for me (off)", "Ayuda: parar el cronómetro por mí (desactivada)")}</button></div>
        <div class="cc-row"><button type="button" class="cc-btn" data-act="h2o2" ${r.ext && r.buf && !r.h2o2 ? "" : "disabled"}>${L("Add H₂O₂ and start", "Añadir H₂O₂ e iniciar")}</button><button type="button" class="cc-btn cc-btn--big" data-act="stop" ${r.running ? "" : "disabled"}>${L("STOP at 1:00", "PARAR en 1:00")}</button><span class="et-sw">${mmss(r.sec)}</span></div>
        <p class="cc-hint">${L("Bubbles counted so far", "Burbujas contadas hasta ahora")}: <b class="et-n">${r.n}</b></p>
        <div class="cc-fb" role="status"></div>`;
      const say = (m, good) => { const fb = panel.querySelector(".cc-fb"); fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      panel.querySelectorAll("[data-ph]").forEach(b => b.addEventListener("click", () => { r.ph = +b.dataset.ph; st.lastPh = r.ph; B.select(BUF.findIndex(x => x[0] === r.ph)); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b, say)));
      B.select(BUF.findIndex(x => x[0] === r.ph));
    }
    const mix = (c1, c2, k) => { const a = [(c1 >> 16) & 255, (c1 >> 8) & 255, c1 & 255], b = [(c2 >> 16) & 255, (c2 >> 8) & 255, c2 & 255]; return a.map((x, i) => Math.round(x + (b[i] - x) * k)).reduce((s, x) => (s << 8) | x, 0); };
    function act(a, el, say) {
      const r = run, v = VOLS[r.vi];
      if (a === "ctrl") { r.ctrl = !r.ctrl; sfx("tick"); renderRun(); return; }
      if (a === "vol") { r.vi = (r.vi + 1) % VOLS.length; sfx("tick"); renderRun(); return; }
      if (a === "conc") { r.ci = (r.ci + 1) % CONC.length; sfx("tick"); renderRun(); return; }
      if (a === "assist") { r.assist = !r.assist; sfx("tick"); renderRun(); return; }
      if (a === "extract") { if (!safety(el, L("Goggles first: you are about to work with chemicals.", "Primero las gafas: vas a trabajar con productos químicos."))) return; r.ext = true; B.zone("tube"); B.fill(.28, r.ctrl ? 0x8a7a58 : 0xe9dcb4); B.burst("tube", 0xe9dcb4); sfx("ok"); renderRun(); return; }
      if (a === "buffer") { r.buf = true; const col = BUF.find(x => x[0] === r.ph)[1]; B.fill(.55, mix(r.ctrl ? 0x8a7a58 : 0xe9dcb4, col, .55)); B.burst("tube", col); sfx("ok"); renderRun(); return; }
      if (a === "bung") { r.bung = true; if (r.h2o2) r.bungAtStart = false; B.bung(true); B.zone("tube"); sfx("ok"); renderRun(); return; }
      if (a === "h2o2") {
        if (!safety(el, L("Goggles first: hydrogen peroxide can irritate eyes and skin.", "Primero las gafas: el peróxido de hidrógeno puede irritar ojos y piel."))) return;
        r.h2o2 = true; r.bungAtStart = r.bung; r.running = true; r.sec = 0; r.n = 0; r.N = r.ctrl ? 0 : bpmOf(r.ph) * (CONC[r.ci] / 5 === 1 ? 1 : 1) * (1 + (rng(r.ph * 37 + st.runs.length * 13 + 5)() - .5) * .12); r.phase = rng(r.ph * 7 + 3)();
        B.fill(.72, mix(r.ctrl ? 0x8a7a58 : 0xe9dcb4, BUF.find(x => x[0] === r.ph)[1], .4)); B.shake(); B.stopwatch("00:00", true); B.zone(r.bung ? "trough" : "tube"); sfx("win");
        renderRun(); const sw = panel.querySelector(".et-sw"), nn = panel.querySelector(".et-n");
        clearInterval(runTimer);
        runTimer = setInterval(() => {
          r.sec++; B.stopwatch(mmss(r.sec), true); if (sw) sw.textContent = mmss(r.sec);
          const target = Math.floor(r.N * r.sec / 60 + r.phase * (r.N > 0 ? 1 : 0) * Math.min(1, r.sec / 5));
          if (target > r.n && r.N > 0) { r.n++; if (r.bung && r.bungAtStart) B.emit(); } if (nn) nn.textContent = r.n; B.foam(Math.min(1, r.n / 60));
          if ((r.assist && r.sec >= 60) || r.sec >= 90) stopRun(null, say, r.sec >= 90 && !r.assist);
        }, reducedMs(TICK));
        return;
      }
      if (a === "stop") { stopRun(el, say, false); return; }
    }
    function stopRun(el, say, over) {
      const r = run; if (!r || !r.running) return; clearInterval(runTimer); r.running = false; r.done = true;
      const fl = []; if (!r.bungAtStart) fl.push(L("bung fitted after the hydrogen peroxide, so oxygen escaped", "tapón colocado después del peróxido, así que escapó oxígeno")); if (r.vi !== 0) fl.push(L("volumes changed from 5 cm³ of each", "volúmenes distintos de 5 cm³ de cada uno")); if (r.ci !== 0) fl.push(L("hydrogen peroxide concentration changed from 5%", "concentración de peróxido distinta de 5%"));
      if (Math.abs(r.sec - 60) > 3) fl.push(over ? L("stopwatch left running well past 1:00", "cronómetro dejado correr mucho más allá de 1:00") : L(`stopped at ${mmss(r.sec)} instead of 1:00`, `parado en ${mmss(r.sec)} en lugar de 1:00`));
      const fair = !fl.length, n = r.n;
      const rep = st.runs.filter(x => x.ph === r.ph && !!x.ctrl === !!r.ctrl).length + 1;
      st.runs.push({ ph: r.ph, rep, n, fair, ctrl: r.ctrl, ok: true });
      sim.recordTrial({ ph: r.ph, rep, n: String(n), notes: (r.ctrl ? L("boiled extract control", "control extracto hervido") : "") + (r.ctrl && !fair ? "; " : "") + (fair ? (r.ctrl ? "" : L("fair test", "prueba justa")) : fl.join("; ")) });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses_goggles_off", st.lapses);
      B.burst(r.bung ? "trough" : "tube", fair ? 0x7dffb4 : 0xffd75e);
      let m = L(`${n} bubbles of oxygen in ${mmss(r.sec)}. `, `${n} burbujas de oxígeno en ${mmss(r.sec)}. `);
      if (r.ctrl) m += L("Boiled extract is the control: the catalase is denatured, so no bubbles show the oxygen came from active enzyme.", "El extracto hervido es el control: la catalasa está desnaturalizada, así que sin burbujas se demuestra que el oxígeno venía de la enzima activa.");
      else if (r.ph <= 2 || r.ph >= 12) m += L(`pH ${r.ph} is far from the optimum: the enzyme is mostly denatured, its active site has changed shape, so very little hydrogen peroxide fits it.`, `El pH ${r.ph} está lejos del óptimo: la enzima está casi desnaturalizada, su sitio activo cambió de forma y casi no encaja el peróxido.`);
      else if (r.ph === 7) m += L("Close to the optimum: lots of bubbles because the active site is the right shape.", "Cerca del óptimo: muchas burbujas porque el sitio activo tiene la forma adecuada.");
      if (!fair) m += L(` Method warning: ${fl.join(", ")}. This run is not a fair test and is left out of the means. Repeat it properly.`, ` Aviso de método: ${fl.join(", ")}. Este ensayo no es una prueba justa y se excluye de las medias. Repítelo bien.`);
      say(m, fair); sfx(fair ? "win" : "bad");
      if (fair) gain(r.ctrl ? 25 : 20, panel.querySelector(".cc-fb"));
      if (st.runs.length === 1) sim.award("ep-first", L("First Run", "Primer ensayo"));
      if (phsDone().length === 5) sim.award("ep-five", L("Five pH Values", "Cinco valores de pH"));
      sim.saveState(); grid(); hud(); check();
      panel.querySelectorAll("[data-act]").forEach(x => x.disabled = true);
      const again = document.createElement("div"); again.className = "cc-row"; again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Start another run", "Empezar otro ensayo")}</button>`;
      again.firstChild.addEventListener("click", () => { B.fill(0, null); B.foam(0); B.bung(false); B.clearBubbles(); B.stopwatch("00:00"); run = newRun(r.ph, false); renderRun(); });
      panel.querySelector(".cc-fb").after(again);
    }

    /* ---- Graph ---- */
    function renderGraph(keepMsg) {
      B.zone("whole");
      const phs = phsDone();
      const pts = st.plot.map(p => ({ p, m: meanFor(p) })).filter(p => p.m != null);
      panel.innerHTML = `<h3 class="cc-h">${L("Plot pH against bubbles per minute", "Dibuja pH frente a burbujas por minuto")}</h3>
        <p class="cc-sub">${phs.length ? L("Tap each pH to plot its mean. pH goes on the x-axis, bubbles in the first minute on the y-axis.", "Toca cada pH para dibujar su media. El pH va en el eje x y las burbujas del primer minuto en el eje y.") : L("Run at least one fair test first: you need data to plot.", "Haz antes al menos una prueba justa: necesitas datos para dibujar.")}</p>
        <div class="cc-steps">${phs.map(p => `<button type="button" class="cc-chip${st.plot.includes(p) ? " is-on" : ""}" data-p="${p}" ${st.plot.includes(p) ? "disabled" : ""}>pH ${p}</button>`).join("")}</div>
        <canvas class="et-graph" width="640" height="340" aria-label="${L("Graph of mean bubbles per minute against pH", "Gráfica de la media de burbujas por minuto frente al pH")}"></canvas>
        <div class="cc-row"><button type="button" class="cc-btn" data-g="curve" ${st.plot.length >= 5 && !st.curve ? "" : "disabled"}>${L("Draw the line of best fit", "Dibujar la línea de ajuste")}</button></div>
        <p class="cc-q">${L("Which plotted pH is the optimum (the most bubbles)?", "¿Qué pH dibujado es el óptimo (más burbujas)?")}</p>
        <div class="cc-steps">${st.plot.map(p => `<button type="button" class="cc-chip${st.optimum === p ? " is-on" : ""}" data-o="${p}" ${st.optimum ? "disabled" : ""}>pH ${p}</button>`).join("") || `<span class="cc-hint">${L("Plot points first.", "Dibuja puntos primero.")}</span>`}</div>
        <p class="cc-q">${L("Use your curve: roughly how many bubbles per minute would you expect at pH 5?", "Usa tu curva: ¿cuántas burbujas por minuto esperarías aproximadamente a pH 5?")}</p>
        <div class="cc-steps">${[[L("About 10", "Unas 10"), 0], [L("About 35", "Unas 35"), 1], [L("About 60", "Unas 60"), 2], [L("None at all", "Ninguna"), 3]].map(o => `<button type="button" class="cc-chip${st.interp && o[1] === 1 ? " is-on" : ""}" data-i="${o[1]}" ${st.interp ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const cv = panel.querySelector("canvas"), g = cv.getContext("2d"), fb = panel.querySelector(".cc-fb");
      const W = 640, H = 340, ml = 58, mb = 46, mt = 16, mr = 16, X = p => ml + p / 14 * (W - ml - mr), Y = v => H - mb - v / 70 * (H - mb - mt);
      g.fillStyle = "#0e1b24"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.fillStyle = "#9db4c4"; g.font = "13px sans-serif"; g.textAlign = "center";
      for (let p = 0; p <= 14; p += 2) { g.beginPath(); g.moveTo(X(p), mt); g.lineTo(X(p), H - mb); g.stroke(); g.fillText(p, X(p), H - mb + 16); }
      g.textAlign = "right"; for (let v = 0; v <= 70; v += 10) { g.beginPath(); g.moveTo(ml, Y(v)); g.lineTo(W - mr, Y(v)); g.stroke(); g.fillText(v, ml - 6, Y(v) + 4); }
      g.strokeStyle = "#e8f4fb"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      g.fillStyle = "#e8f4fb"; g.textAlign = "center"; g.font = "bold 14px sans-serif"; g.fillText("pH", (W + ml) / 2, H - 8); g.save(); g.translate(16, (H - mb) / 2); g.rotate(-Math.PI / 2); g.fillText(L("Mean bubbles in 1 min", "Media de burbujas en 1 min"), 0, 0); g.restore();
      const num = pts.slice().sort((a, b) => a.p - b.p);
      if (st.curve && num.length > 1) { g.strokeStyle = "#7dffb4"; g.lineWidth = 3; g.beginPath(); num.forEach((q, i) => { const x = X(q.p), y = Y(q.m); if (!i) g.moveTo(x, y); else { const o = num[i - 1], cx = (X(o.p) + x) / 2; g.bezierCurveTo(cx, Y(o.m), cx, y, x, y); } }); g.stroke(); }
      pts.forEach(q => { g.fillStyle = "#ffd75e"; g.beginPath(); g.arc(X(q.p), Y(q.m), 6, 0, 7); g.fill(); });
      panel.querySelectorAll("[data-p]").forEach(b => b.addEventListener("click", () => { st.plot.push(+b.dataset.p); sim.saveState(); sfx("ok"); burstAt(b, "#ffd75e", 12); gain(6, b); renderGraph(); hud(); }));
      panel.querySelector("[data-g=curve]").addEventListener("click", e => { st.curve = 1; sim.saveState(); sfx("win"); burstAt(e.currentTarget, "#7dffb4", 18); gain(15, e.currentTarget); renderGraph(); hud(); check(); });
      panel.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => {
        const best = pts.slice().sort((a, c) => c.m - a.m)[0];
        if (best && +b.dataset.o === best.p) { st.optimum = +b.dataset.o; sim.saveState(); sfx("win"); gain(20, b); renderGraph(L(`Yes: pH ${best.p} gave the most bubbles, so the fastest rate. This is the optimum pH of your data. Either side of it the active site changes shape and the enzyme works more slowly.`, `Sí: el pH ${best.p} dio más burbujas y por tanto la mayor velocidad. Es el pH óptimo de tus datos. A ambos lados el sitio activo cambia de forma y la enzima va más despacio.`)); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Look for the HIGHEST point: the most bubbles means the fastest reaction.", "Busca el punto MÁS ALTO: más burbujas significa reacción más rápida."); }
      }));
      panel.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        if (+b.dataset.i === 1) { st.interp = 1; sim.saveState(); sfx("win"); gain(20, b); renderGraph(L("Right: pH 5 lies between pH 4 (about 24) and pH 7 (about 58) on the curve, so about 35. Reading values between plotted points is called interpolation.", "Correcto: el pH 5 está entre el pH 4 (unas 24) y el pH 7 (unas 58) en la curva, así que unas 35. Leer valores entre puntos dibujados se llama interpolación.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Use the curve: where would pH 5 sit between your pH 4 and pH 7 points?", "Usa la curva: ¿dónde quedaría el pH 5 entre tus puntos de pH 4 y pH 7?"); }
      }));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("What is the enzyme catalase's job in cells?", "¿Cuál es el trabajo de la enzima catalasa en las células?"), o: [L("To break down toxic hydrogen peroxide into water and oxygen", "Descomponer el peróxido de hidrógeno tóxico en agua y oxígeno"), L("To build hydrogen peroxide from water and oxygen", "Fabricar peróxido de hidrógeno a partir de agua y oxígeno"), L("To digest starch into simple sugars for energy", "Digerir el almidón en azúcares sencillos para obtener energía"), L("To turn oxygen into carbon dioxide in respiration", "Convertir el oxígeno en dióxido de carbono en la respiración")], a: 0, e: L("Hydrogen peroxide is a toxic waste product. Catalase converts 2H₂O₂ into 2H₂O + O₂.", "El peróxido de hidrógeno es un residuo tóxico. La catalasa convierte 2H₂O₂ en 2H₂O + O₂.") },
      { q: L("In this investigation, which is the independent variable?", "En esta investigación, ¿cuál es la variable independiente?"), o: [L("The pH of the buffer solution", "El pH de la disolución tampón"), L("The number of bubbles in the first minute", "El número de burbujas en el primer minuto"), L("The volume of potato extract used", "El volumen de extracto de patata usado"), L("The concentration of the hydrogen peroxide", "La concentración del peróxido de hidrógeno")], a: 0, e: L("It is the variable you change on purpose. The bubbles are the dependent variable; the others are controlled.", "Es la que cambias a propósito. Las burbujas son la variable dependiente; las demás se controlan.") },
      { q: L("Why are buffer solutions used rather than adding acid or alkali drop by drop?", "¿Por qué se usan disoluciones tampón en vez de añadir ácido o álcali gota a gota?"), o: [L("A buffer keeps the pH at a steady, known value", "Un tampón mantiene el pH en un valor estable y conocido"), L("A buffer makes the enzyme work faster at every pH", "Un tampón hace que la enzima actúe más rápido a cualquier pH"), L("A buffer removes the oxygen from the mixture", "Un tampón elimina el oxígeno de la mezcla"), L("A buffer replaces the need for hydrogen peroxide", "Un tampón elimina la necesidad de peróxido de hidrógeno")], a: 0, e: L("The pH must stay at the chosen value while the reaction happens, and buffers do that.", "El pH debe mantenerse en el valor elegido mientras ocurre la reacción, y los tampones lo hacen.") },
      { q: L("The same volume of potato extract is used in every tube. Why?", "Se usa el mismo volumen de extracto de patata en cada tubo. ¿Por qué?"), o: [L("So that only pH can explain differences in the results", "Para que solo el pH pueda explicar las diferencias en los resultados"), L("So that the potato extract changes the pH of the tube", "Para que el extracto de patata cambie el pH del tubo"), L("So that more bubbles are always produced", "Para que siempre se produzcan más burbujas"), L("So that the hydrogen peroxide is used up faster", "Para que el peróxido de hidrógeno se gaste más rápido")], a: 0, e: L("It is a control variable: changing the amount of enzyme would also change the rate.", "Es una variable de control: cambiar la cantidad de enzima también cambiaría la velocidad.") },
      { q: L("The tube with boiled potato extract makes no bubbles. What does this show?", "El tubo con extracto de patata hervido no produce burbujas. ¿Qué demuestra?"), o: [L("The oxygen comes from active enzyme, not from the mixture alone", "El oxígeno viene de la enzima activa, no de la mezcla sola"), L("Boiled catalase works faster than fresh catalase", "La catalasa hervida actúa más rápido que la fresca"), L("The hydrogen peroxide has turned into water first", "El peróxido de hidrógeno se ha vuelto agua antes"), L("Potato extract never contains any enzymes at all", "El extracto de patata nunca contiene enzimas")], a: 0, e: L("Boiling denatures the enzyme. If no gas is made, the bubbles in the other tubes were made by working catalase.", "Hervir desnaturaliza la enzima. Si no hay gas, las burbujas de los otros tubos las produjo catalasa activa.") },
      { q: L("At pH 2 almost no bubbles appear. What is the best explanation?", "A pH 2 casi no aparecen burbujas. ¿Cuál es la mejor explicación?"), o: [L("The active site has changed shape so hydrogen peroxide no longer fits", "El sitio activo cambió de forma y el peróxido de hidrógeno ya no encaja"), L("The enzyme has been used up completely at the start", "La enzima se ha gastado completamente al principio"), L("The acid has turned the hydrogen peroxide into oxygen", "El ácido ha convertido el peróxido de hidrógeno en oxígeno"), L("Enzymes only work when there is no water present", "Las enzimas solo actúan cuando no hay agua")], a: 0, e: L("Extreme pH disrupts the bonds that hold the enzyme's shape, so it is denatured and the substrate no longer fits.", "Un pH extremo rompe los enlaces que mantienen la forma de la enzima: se desnaturaliza y el sustrato ya no encaja.") },
      { q: L("Counting bubbles is a weakness of the method because...", "Contar burbujas es un punto débil del método porque..."), o: [L("the bubbles are not all the same size, so the count is not a true measure of volume", "las burbujas no tienen todas el mismo tamaño, así que el recuento no mide bien el volumen"), L("bubbles can only be counted at pH 7", "las burbujas solo se pueden contar a pH 7"), L("the stopwatch cannot measure one minute", "el cronómetro no puede medir un minuto"), L("hydrogen peroxide does not make bubbles", "el peróxido de hidrógeno no produce burbujas")], a: 0, e: L("Collecting the gas in a gas syringe or measuring cylinder gives volume directly, which is more accurate.", "Recoger el gas en una jeringa o probeta da el volumen directamente, que es más exacto.") },
      { q: L("The bung is fitted AFTER the hydrogen peroxide is added. What is the problem?", "El tapón se coloca DESPUÉS de añadir el peróxido de hidrógeno. ¿Cuál es el problema?"), o: [L("Some oxygen escapes, so the count is too low", "Se escapa algo de oxígeno y el recuento es demasiado bajo"), L("More oxygen is made, so the count is too high", "Se produce más oxígeno y el recuento es demasiado alto"), L("The pH of the buffer changes completely", "El pH del tampón cambia por completo"), L("The potato extract stops being an enzyme", "El extracto de patata deja de ser una enzima")], a: 0, e: L("Gas made before the bung is in place is lost, which makes the results unreliable and not a fair test.", "El gas producido antes de colocar el tapón se pierde, lo que hace los resultados poco fiables y la prueba injusta.") },
      { q: L("Three repeats at pH 7 gave 55, 60 and 62 bubbles. What is the mean?", "Tres repeticiones a pH 7 dieron 55, 60 y 62 burbujas. ¿Cuál es la media?"), o: [L("59", "59"), L("55", "55"), L("62", "62"), L("177", "177")], a: 0, e: L("(55 + 60 + 62) ÷ 3 = 59 bubbles.", "(55 + 60 + 62) ÷ 3 = 59 burbujas.") },
      { q: L("The results are very reliable if repeats at the same pH...", "Los resultados son muy fiables si las repeticiones al mismo pH..."), o: [L("give very similar numbers of bubbles", "dan números de burbujas muy parecidos"), L("give the biggest number of bubbles possible", "dan el mayor número de burbujas posible"), L("each use a different volume of extract", "usan cada una un volumen distinto de extracto"), L("are all done in one single tube", "se hacen todas en un único tubo")], a: 0, e: L("Reliability means getting consistent results when the investigation is repeated.", "Fiabilidad es obtener resultados consistentes al repetir la investigación.") },
      { q: L("Which graph description matches the results of this practical?", "¿Qué descripción de gráfica coincide con los resultados de esta práctica?"), o: [L("A peak at about pH 7, falling at lower and higher pH", "Un máximo cerca de pH 7 que baja con pH menores y mayores"), L("A straight line rising steadily from pH 2 to pH 12", "Una recta que sube de forma constante de pH 2 a pH 12"), L("A flat line with the same count at every pH", "Una línea plana con el mismo recuento a cualquier pH"), L("A peak at pH 2 falling steadily to pH 12", "Un máximo en pH 2 que baja de forma constante hasta pH 12")], a: 0, e: L("Catalase from potato has an optimum near neutral pH. Extremes of pH denature it.", "La catalasa de patata tiene un óptimo cerca del pH neutro. Los pH extremos la desnaturalizan.") },
    ];
    function renderExam() {
      B.zone("whole");
      const Q = EXAM();
      panel.innerHTML = `<h3 class="cc-h">${L("Exam room: exam-style questions", "Sala de examen: preguntas tipo examen")}</h3><p class="cc-sub">${L("Original questions written in the style of the practical paper. They are practice: the marked questions come later.", "Preguntas originales con el estilo del examen de la práctica. Son de práctica: las preguntas calificadas vienen después.")} <b>${examScore()}/10</b></p>
        ${Q.map((x, qi) => { const idx = x.o.map((_, i) => i); const r = rng(qi * 53 + 11); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const d = st.exam[qi];
          return `<div class="et-ex" data-q="${qi}"><p class="cc-q">${qi + 1}. ${x.q}</p><div class="cc-steps">${idx.map(i => `<button type="button" class="cc-chip${d && d.pick === i ? (d.ok ? " is-on" : " et-bad") : ""}" data-i="${i}" ${d && d.ok ? "disabled" : ""}>${x.o[i]}</button>`).join("")}</div><div class="cc-fb ${d ? (d.ok ? "good" : "bad") : ""}" role="status">${d ? (d.ok ? x.e : L("Not quite. Try again.", "Todavía no. Inténtalo otra vez.")) : ""}</div></div>`; }).join("")}`;
      panel.querySelectorAll(".et-ex").forEach(box => box.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const qi = +box.dataset.q, x = Q[qi], ok = +b.dataset.i === x.a;
        if (ok) { st.exam[qi] = { pick: +b.dataset.i, ok: 1 }; sfx("ok"); burstAt(b, "#7dffb4", 12); gain(8, b); sim.saveState(); if (examScore() >= 8) sim.award("ep-exam", L("Exam Ready", "Listo para el examen")); renderExam(); hud(); check(); }
        else { st.exam[qi] = { pick: +b.dataset.i, ok: 0 }; shake(b); sfx("bad"); box.querySelector(".cc-fb").className = "cc-fb bad"; box.querySelector(".cc-fb").textContent = L("Not quite. Try again.", "Todavía no. Inténtalo otra vez."); b.classList.add("et-bad"); sim.saveState(); }
      })));
    }

    /* ---------------- finish ---------------- */
    function check() {
      const all = phsDone().length >= 5 && ctrlDone() && st.optimum && st.interp;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#9db4c4">${L("The bonus game unlocks when you have fair results at all 5 pH values, a boiled-extract control, your graph and the optimum.", "El juego extra se desbloquea con resultados justos en los 5 valores de pH, un control con extracto hervido, tu gráfica y el óptimo.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🧪</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You have a full, fair data set, a graph and the optimum pH. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Tienes un conjunto de datos justo, una gráfica y el pH óptimo. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("ep-master", L("Catalase Master", "Maestro de la catalasa")); burstAt(fin.firstElementChild, "#7dffb4", 26); }
      const opt = st.optimum;
      sim.setScienceMethod({
        observation: L("Bubbles of oxygen formed when potato catalase met hydrogen peroxide, and the number of bubbles in one minute changed with the pH of the buffer.", "Se formaron burbujas de oxígeno cuando la catalasa de patata encontró el peróxido de hidrógeno, y el número de burbujas en un minuto cambió con el pH del tampón."),
        question: L("How does pH affect the rate at which catalase breaks down hydrogen peroxide?", "¿Cómo afecta el pH a la velocidad con que la catalasa descompone el peróxido de hidrógeno?"),
        hypothesis: L("If the pH moves away from about pH 7, then catalase will produce fewer bubbles of oxygen per minute, because extreme pH changes the shape of the active site so hydrogen peroxide no longer fits.", "Si el pH se aleja de aproximadamente pH 7, la catalasa producirá menos burbujas de oxígeno por minuto, porque un pH extremo cambia la forma del sitio activo y el peróxido de hidrógeno ya no encaja."),
        variables: L("Independent = pH of the buffer (2, 4, 7, 10, 12); dependent = bubbles of oxygen in the first minute; controlled = volume of potato extract, volume and concentration of hydrogen peroxide, temperature, fitting the bung before adding peroxide, timing exactly one minute; control experiment = boiled potato extract.", "Independiente = pH del tampón (2, 4, 7, 10, 12); dependiente = burbujas de oxígeno en el primer minuto; controladas = volumen de extracto de patata, volumen y concentración del peróxido, temperatura, colocar el tapón antes de añadir el peróxido, medir exactamente un minuto; experimento de control = extracto de patata hervido."),
        results: L("See the results table and the Investigation Record: pH, repeat number, bubbles in one minute and whether each run was a fair test, with means for each pH.", "Ver la tabla de resultados y el Registro: pH, repetición, burbujas en un minuto y si cada ensayo fue justo, con las medias de cada pH."),
        analysis: L(`The number of bubbles rose to a maximum at about pH ${opt}, then fell at more acidic and more alkaline pH. The boiled-extract control gave no bubbles.`, `El número de burbujas subió hasta un máximo cerca del pH ${opt} y luego bajó con pH más ácidos y más alcalinos. El control con extracto hervido no dio burbujas.`),
        conclusion: L("pH affects enzyme activity: catalase works fastest at its optimum pH and more slowly either side of it, because extreme pH changes the shape of the active site (denaturation) so hydrogen peroxide no longer fits. The results supported the hypothesis.", "El pH afecta a la actividad enzimática: la catalasa actúa más rápido en su pH óptimo y más despacio a ambos lados, porque un pH extremo cambia la forma del sitio activo (desnaturalización) y el peróxido ya no encaja. Los resultados apoyaron la hipótesis."),
        reflection: L("Counting bubbles of different sizes limits accuracy. Collecting the oxygen in a gas syringe, repeating each pH more times and testing more pH values near the optimum would make the results more accurate and more reliable.", "Contar burbujas de distinto tamaño limita la exactitud. Recoger el oxígeno en una jeringa de gases, repetir cada pH más veces y probar más valores de pH cerca del óptimo haría los resultados más exactos y fiables."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }

    hud(); grid(); render(); check();
  },
};

function reducedMs(ms) { return document.documentElement.getAttribute("data-reduced-motion") === "on" ? 40 : ms; }

/* bonus-only questions (never the assessed Knowledge Check) */
function BONUS() {
  return [
    { q: L("What does catalase break down?", "¿Qué descompone la catalasa?"), options: [L("Hydrogen peroxide", "Peróxido de hidrógeno"), L("Starch", "Almidón"), L("Fat", "Grasa")], answer: 0, hook: L("Catalase splits H₂O₂ into water and oxygen.", "La catalasa divide el H₂O₂ en agua y oxígeno.") },
    { q: L("Which gas makes the bubbles?", "¿Qué gas forma las burbujas?"), options: [L("Oxygen", "Oxígeno"), L("Carbon dioxide", "Dióxido de carbono"), L("Hydrogen", "Hidrógeno")], answer: 0, hook: L("2H₂O₂ → 2H₂O + O₂.", "2H₂O₂ → 2H₂O + O₂.") },
    { q: L("Which pH gave the most bubbles?", "¿Qué pH dio más burbujas?"), options: [L("About pH 7", "Cerca de pH 7"), L("pH 2", "pH 2"), L("pH 12", "pH 12")], answer: 0, hook: L("Potato catalase works best near neutral.", "La catalasa de patata actúa mejor cerca del pH neutro.") },
    { q: L("At pH 12 the enzyme is...", "A pH 12 la enzima está..."), options: [L("denatured", "desnaturalizada"), L("at its optimum", "en su óptimo"), L("not made of protein", "no formada por proteína")], answer: 0, hook: L("The active site changes shape.", "El sitio activo cambia de forma.") },
    { q: L("Why use a buffer?", "¿Por qué usar un tampón?"), options: [L("To keep the pH steady", "Para mantener estable el pH"), L("To make more oxygen", "Para producir más oxígeno"), L("To heat the tube", "Para calentar el tubo")], answer: 0, hook: L("Buffers hold the pH at a known value.", "Los tampones mantienen el pH en un valor conocido.") },
    { q: L("How could you measure the gas more accurately?", "¿Cómo medirías el gas con más exactitud?"), options: [L("Collect it and measure its volume", "Recogerlo y medir su volumen"), L("Count louder", "Contar más fuerte"), L("Use a smaller tube", "Usar un tubo más pequeño")], answer: 0, hook: L("Volume beats counting bubbles of different sizes.", "El volumen es mejor que contar burbujas de distinto tamaño.") },
    { type: "order", topic: L("The practical", "La práctica"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Put extract and buffer in the tube", "Poner extracto y tampón en el tubo"), L("Fit the bung and delivery tube", "Colocar el tapón y el tubo de salida"), L("Add hydrogen peroxide and start the stopwatch", "Añadir peróxido de hidrógeno e iniciar el cronómetro"), L("Count bubbles for exactly one minute", "Contar burbujas durante exactamente un minuto")], hook: L("Bung on before the peroxide, so no oxygen escapes.", "Tapón antes del peróxido, para que no escape oxígeno.") },
    { type: "match", topic: L("Variables", "Variables"), q: L("What type of variable is {a}?", "¿Qué tipo de variable es {a}?"), pairs: [[L("pH of the buffer", "pH del tampón"), L("independent", "independiente")], [L("bubbles per minute", "burbujas por minuto"), L("dependent", "dependiente")], [L("volume of extract", "volumen de extracto"), L("control", "de control")], [L("boiled extract", "extracto hervido"), L("control experiment", "experimento de control")]], hook: L("Change one, measure one, keep the rest the same.", "Cambia una, mide una, mantén el resto igual.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
