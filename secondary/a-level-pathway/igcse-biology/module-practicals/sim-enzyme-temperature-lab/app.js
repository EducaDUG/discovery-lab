/* Core Practical 2: Amylase Temperature Lab — activity logic (Pearson Edexcel IGCSE Biology 2.10-2.12).
   Results are decided here (pure rules); bench.js only displays them. Waits run on setInterval (wall clock), never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=33";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=26";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench } from "./bench.js?v=5";

/* ------------------------------------------------------------------ model */
const ANCH = [[10, 9.5], [20, 5.5], [30, 3.2], [40, 1.8], [50, 3.0], [60, 8.0]];
function tcOf(T) {            /* minutes until no starch is left; null = never (enzyme denatured) */
  if (T >= 65) return null;
  for (let i = 0; i < ANCH.length - 1; i++) if (T <= ANCH[i + 1][0]) { const a = ANCH[i], b = ANCH[i + 1]; return a[1] + (b[1] - a[1]) * (T - a[0]) / (b[0] - a[0]); }
  return 8 + (T - 60) * 1.2;
}
const BLUE = 0x1a1530, DARK = 0x5a3b44, ORANGE = 0xc98a2a;
const colName = c => c === BLUE ? L("Blue-black", "Negro azulado") : c === DARK ? L("Dark brown", "Marrón oscuro") : L("Orange-brown", "Naranja pardo");
const hex = n => "#" + n.toString(16).padStart(6, "0");
const RANKS = [[0, () => L("Trainee", "Aprendiz")], [120, () => L("Lab Assistant", "Ayudante de laboratorio")], [300, () => L("Lab Technician", "Técnico de laboratorio")], [520, () => L("Chief Enzymologist", "Enzimólogo jefe")]];
const MAXXP = 700;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const fmt = n => (Math.round(n * 10) / 10).toString();
const mmss = m => { const s = Math.round(m * 60); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };

const TERMS = [
  ["digest", L("Amylase", "Amilasa"), L("An ENZYME in saliva. Its active site fits starch and breaks it into sugars. Enzymes are biological catalysts: they speed up reactions and are not used up.", "Una ENZIMA de la saliva. Su sitio activo encaja con el almidón y lo rompe en azúcares. Las enzimas son catalizadores biológicos: aceleran reacciones y no se gastan.")],
  ["spot", L("Iodine on a spotting tile", "Yodo en una placa de toque"), L("A drop of the mixture on iodine turns BLUE-BLACK while starch is present and stays ORANGE-BROWN once all the starch has gone.", "Una gota de la mezcla sobre yodo se pone NEGRO AZULADO mientras hay almidón y se queda NARANJA PARDO cuando ya no queda.")],
  ["bath", L("Water bath", "Baño maría"), L("Keeps liquids at ONE steady temperature. Tubes need about 10 minutes inside so the contents reach the bath temperature.", "Mantiene los líquidos a UNA temperatura estable. Los tubos necesitan unos 10 minutos dentro para alcanzar la temperatura del baño.")],
];
/* pins are checked against the real photos with a debug overlay */
const NOTICE = [
  { p: "spot", x: .52, y: .19, t: () => L("One well holds ONE drop of the mixture. Twelve wells give twelve snapshots in time.", "Un pocillo guarda UNA gota de la mezcla. Doce pocillos dan doce instantáneas en el tiempo.") },
  { p: "spot", x: .84, y: .55, t: () => L("A white tile makes colour changes easy to see: blue-black against white is unmistakable.", "Una placa blanca hace fáciles de ver los cambios de color: el negro azulado sobre blanco no se confunde.") },
  { p: "bath", x: .85, y: .46, t: () => L("The digital display shows the temperature the bath is set to and the actual water temperature.", "La pantalla digital muestra la temperatura fijada del baño y la temperatura real del agua.") },
  { p: "bath", x: .32, y: .16, t: () => L("The tubes stand in the water here. The water around them keeps them at the SAME temperature.", "Los tubos están aquí en el agua. El agua que los rodea los mantiene a la MISMA temperatura.") },
  { p: "digest", x: .5, y: .51, t: () => L("A beaker of water works as a simple water bath, with tubes standing in it.", "Un vaso de agua funciona como un baño maría sencillo, con tubos dentro.") },
  { p: "digest", x: .42, y: .71, t: () => L("A hot plate heats the water. A thermometer would show when it is at the right temperature.", "Una placa calefactora calienta el agua. Un termómetro indicaría cuándo llega a la temperatura correcta.") },
];

let bench = null, bathTimer = null, waitTimer = null;

/* ======================================================================= */
const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key equipment and ideas. Tap each card to reveal how it works.", "Conoce el material y las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: this is a REAL laboratory water bath. Tap the part that shows the temperature.", "Comprueba en la foto: este es un baño maría de laboratorio REAL. Toca la parte que muestra la temperatura.")}</b>
        <div class="ft-apple"><div class="cc-photo"><img src="${img("bath")}" alt="${L("A cream-coloured laboratory water bath with a digital display, buttons, a power switch and an open steel tank on top", "Un baño maría de laboratorio color crema con pantalla digital, botones, interruptor y un depósito de acero abierto arriba")}">
          ${[[.85, .46, "display"], [.85, .78, "switch"], [.32, .16, "tank"]].map(s => `<button type="button" class="cc-pin" data-s="${s[2]}" style="left:${s[0] * 100}%;top:${s[1] * 100}%" aria-label="${s[2]}">${s[2] === "display" ? "1" : s[2] === "switch" ? "2" : "3"}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["digest", "spot", "bath"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#7dffb4", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "display") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! The digital display shows the bath temperature. You will set it from the bench in the experiment.", "¡Sí! La pantalla digital muestra la temperatura del baño. La fijarás desde la mesa en el experimento."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "switch" ? L("That is the power switch: it turns the heater on or off, but it does not show a temperature. Try again.", "Ese es el interruptor: enciende o apaga el calentador, pero no muestra temperatura. Inténtalo otra vez.") : L("That is the tank that holds the water. Look for the screen with numbers.", "Ese es el depósito del agua. Busca la pantalla con números."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt) => `<div><div class="cc-photo"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Three REAL photos from school labs: a spotting tile, a thermostatic water bath and tubes in a beaker bath. Tap every pin. Nothing here is marked.", "Tres fotos REALES de laboratorios escolares: una placa de toque, un baño maría termostático y tubos en un vaso con agua. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("spot", L("A white ceramic spotting tile with twelve shallow round wells", "Una placa de toque de cerámica blanca con doce pocillos redondos poco profundos"))}${fig("bath", L("A laboratory water bath with a digital temperature display", "Un baño maría de laboratorio con pantalla digital de temperatura"))}${fig("digest", L("Two test tubes standing in a beaker of water on a hot plate", "Dos tubos de ensayo dentro de un vaso de agua sobre una placa calefactora"))}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["spot", "bath", "digest"])}</p>`;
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
    clearInterval(bathTimer); clearInterval(waitTimer);
    const st = sim.state;
    st.xp = st.xp || 0; st.tab = st.tab || "plan"; st.runs = st.runs || []; st.goggles = !!st.goggles; st.lapses = st.lapses || 0;
    st.plan = st.plan || {}; st.plot = st.plot || []; st.exam = st.exam || {}; st.bathT = st.bathT == null ? 20 : st.bathT;

    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles et-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs et-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="setup">${L("Water bath", "Baño maría")}</button><button type="button" data-cam="tile">${L("Spotting tile", "Placa de toque")}</button><button type="button" data-cam="syringe">${L("Syringe", "Jeringa")}</button><button type="button" data-cam="whole">${L("Whole bench", "Toda la mesa")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
        <div class="cc-panel" aria-live="polite"></div></div>
      <div class="ft-gridwrap"></div><div class="cc-fin"></div><div class="cc-bonus"></div>`;
    host.append(game);
    game.querySelector(".cc-hud").append(muteButton());
    const stage = game.querySelector(".cc-stage3d"), panel = game.querySelector(".cc-panel"), tabs = game.querySelector(".et-tabs"), gridwrap = game.querySelector(".ft-gridwrap"), fin = game.querySelector(".cc-fin"), bonus = game.querySelector(".cc-bonus");
    bench = mountBench(stage);
    const B = bench || new Proxy({}, { get: () => () => {} });
    game.querySelectorAll("[data-cam]").forEach(b => b.addEventListener("click", () => B.zone(b.dataset.cam)));
    B.display(st.bathT);

    const gog = game.querySelector(".et-goggles");
    const paintGog = () => { gog.textContent = st.goggles ? L("🥽 Goggles ON", "🥽 Gafas PUESTAS") : L("🥽 Put goggles on", "🥽 Ponte las gafas"); gog.setAttribute("aria-pressed", String(st.goggles)); gog.classList.toggle("is-on", st.goggles); };
    gog.addEventListener("click", () => { st.goggles = !st.goggles; sim.saveState(); paintGog(); sfx(st.goggles ? "ok" : "tick"); if (st.goggles) burstAt(gog, "#6fd6ff", 10); });
    paintGog();
    function safety(el, msg) { if (st.goggles) return true; st.lapses++; sim.saveState(); shake(gog); shake(el); sfx("bad"); sim.toast(msg, "info"); return false; }

    /* ---------------- derived data ---------------- */
    const fairRuns = () => st.runs.filter(r => r.fair && !r.ctrl);
    function meanFor(T) { const rs = fairRuns().filter(r => r.temp === T); if (!rs.length) return null; if (rs.some(r => r.time == null)) return "none"; return rs.reduce((a, r) => a + r.time, 0) / rs.length; }
    const tempsDone = () => [...new Set(fairRuns().map(r => r.temp))].sort((a, b) => a - b);
    const ctrlDone = () => st.runs.some(r => r.ctrl && r.ok);
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 2 : 0) + (st.plan.safe && st.plan.rate ? 1 : 0));
      if (t === "run") { const n = tempsDone().length; return Math.min(3, (n >= 1 ? 1 : 0) + (n >= 3 ? 1 : 0) + (n >= 5 && ctrlDone() ? 1 : 0)); }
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
      tabs.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { if (st.tab === b.dataset.tab) return; st.tab = b.dataset.tab; sim.saveState(); sfx("tick"); clearInterval(bathTimer); clearInterval(waitTimer); B.heat(0); B.steam(0); run = null; render(); hud(); }));
    }
    function gain(n, el) { const before = rankOf(st.xp); st.xp += n; sim.saveState(); floatText(el, `+${n} XP`); hud(); const after = rankOf(st.xp); if (after !== before) { sfx("win"); const d = document.createElement("div"); d.className = "cc-rankup"; d.innerHTML = `<small>${L("Promoted", "Ascenso")}</small>${after}`; document.body.append(d); setTimeout(() => d.remove(), 2700); } }

    /* ---------------- results table ---------------- */
    function grid() {
      const temps = [...new Set(st.runs.filter(r => !r.ctrl).map(r => r.temp))].sort((a, b) => a - b);
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${st.runs.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Temp (°C)", "Temp (°C)")}</th><th>${L("Repeat", "Repet.")}</th><th>${L("Time (min)", "Tiempo (min)")}</th><th>${L("Rate (1 ÷ time)", "Veloc. (1 ÷ tiempo)")}</th><th>${L("Fair test?", "¿Prueba justa?")}</th></tr></thead><tbody>
        ${st.runs.map(r => `<tr><td>${r.temp}${r.ctrl ? " " + L("(boiled amylase)", "(amilasa hervida)") : ""}</td><td>${r.rep}</td><td>${r.time == null ? L("no digestion", "sin digestión") : fmt(r.time)}</td><td>${r.time == null ? "0" : (1 / r.time).toFixed(2)}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}
        ${temps.map(T => { const m = meanFor(T); return m == null ? "" : `<tr><td><b>${T}</b></td><td><b>${L("mean", "media")}</b></td><td><b>${m === "none" ? L("no digestion", "sin digestión") : fmt(m)}</b></td><td><b>${m === "none" ? "0" : (1 / m).toFixed(2)}</b></td><td></td></tr>`; }).join("")}
        </tbody></table></div><p class="cc-hint">${L("Means use fair runs only. Every run is also logged in your Investigation Record.", "Las medias usan solo ensayos justos. Cada ensayo también queda en tu Registro.")}</p>` : `<p class="cc-hint">${L("No runs yet. Go to the Run the test station.", "Aún no hay ensayos. Ve a la estación Haz la prueba.")}</p>`}`;
    }

    /* ---------------- panels ---------------- */
    let run = null;
    function render() {
      clearInterval(bathTimer); clearInterval(waitTimer); B.heat(0); B.steam(0);
      ({ plan: renderPlan, run: renderRun, graph: renderGraph, exam: renderExam })[st.tab]();
    }

    /* ---- Plan: classify variables + quick checks ---- */
    const VARS = [
      ["tm", L("Temperature of the water bath", "Temperatura del baño maría"), "iv"], ["tt", L("Time for the starch to disappear", "Tiempo hasta que desaparece el almidón"), "dv"],
      ["vs", L("Volume of starch suspension", "Volumen de suspensión de almidón"), "cv"], ["ca", L("Concentration of the amylase", "Concentración de la amilasa"), "cv"],
      ["id", L("Number of iodine drops per well", "Número de gotas de yodo por pocillo"), "cv"], ["rk", L("How long the tubes sit in the bath first", "Cuánto tiempo están antes los tubos en el baño"), "cv"]];
    function renderPlan() {
      B.zone("whole");
      const lab = { iv: L("Independent", "Independiente"), dv: L("Dependent", "Dependiente"), cv: L("Control", "De control") };
      panel.innerHTML = `<h3 class="cc-h">${L("Plan a fair test", "Planifica una prueba justa")}</h3><p class="cc-sub">${L("Sort each item: what do you CHANGE (independent), MEASURE (dependent) or keep THE SAME (control)?", "Clasifica cada elemento: ¿qué CAMBIAS (independiente), qué MIDES (dependiente) o qué mantienes IGUAL (de control)?")}</p>
        ${VARS.map(v => `<div class="et-var" data-k="${v[0]}"><span>${v[1]}</span><span class="et-var__b">${["iv", "dv", "cv"].map(k => `<button type="button" class="cc-chip${st.plan[v[0]] === k ? " is-on" : ""}" data-v="${k}" ${st.plan[v[0]] ? "disabled" : ""}>${lab[k]}</button>`).join("")}</span></div>`).join("")}
        <div class="cc-fb" role="status"></div>
        <p class="cc-q">${L("Safety: which precaution matters most at this bench?", "Seguridad: ¿qué precaución es la más importante en esta mesa?")}</p>${quick("safe", [L("Wear goggles and handle hot tubes with care", "Llevar gafas y manejar con cuidado los tubos calientes"), L("Taste a drop of iodine to check it is safe", "Probar una gota de yodo para ver si es segura"), L("Keep the water bath lid tightly shut at all times", "Mantener la tapa del baño muy cerrada todo el tiempo"), L("Store the amylase on the hot plate overnight", "Guardar la amilasa sobre la placa calefactora de noche")], 0, L("Hot water and chemicals can hurt your eyes and skin, so goggles on and careful handling.", "El agua caliente y los productos químicos pueden dañar ojos y piel: gafas puestas y manejo cuidadoso."))}
        <p class="cc-q">${L("Rate: the starch is gone in 2 minutes. What is the rate in 1 per minute?", "Velocidad: el almidón desaparece en 2 minutos. ¿Cuál es la velocidad en 1 por minuto?")}</p>${quick("rate", ["0.5", "2", "1.5", "4"], 0, L("Rate = 1 ÷ time = 1 ÷ 2 = 0.5 per minute. A shorter time means a faster reaction.", "Velocidad = 1 ÷ tiempo = 1 ÷ 2 = 0,5 por minuto. Menos tiempo significa reacción más rápida."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#7dffb4", 12); gain(8, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME in every run so only temperature can explain a difference.", "Todavía no: debe ser IGUAL en cada ensayo para que solo la temperatura explique las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE.", "Todavía no: la variable dependiente es la que MIDES."); }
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
    function newRun(T, ctrl) { return { T, ctrl, vS: 10, vA: 5, inBath: false, eq: false, bathOk: false, iodine: false, starch0: false, mixed: false, rocks: 0, where: "bath", interval: 1, i: 0, cols: [BLUE], busy: false, tcRun: null, done: false }; }
    function renderRun() {
      B.zone("setup");
      if (!run) run = newRun(st.lastT || 20, false);
      const r = run;
      const winMin = 11 * r.interval;
      const stepDone = [r.inBath && r.eq, r.iodine && r.starch0, r.mixed, r.i > 0];
      const dot = i => `<span class="et-dot${stepDone[i] ? " on" : ""}">${stepDone[i] ? "✓" : i + 1}</span>`;
      panel.innerHTML = `<h3 class="cc-h">${L("Run the test", "Haz la prueba")}</h3>
        <div class="cc-track et-track"><div>${dot(0)} ${L("Set up the bath", "Prepara el baño")}</div><div>${dot(1)} ${L("Iodine in the wells", "Yodo en los pocillos")}</div><div>${dot(2)} ${L("Mix and start", "Mezcla y empieza")}</div><div>${dot(3)} ${L("Sample and read", "Muestrea y lee")}</div></div>
        <p class="cc-q">${L("1. Choose the temperature and set up the bath", "1. Elige la temperatura y prepara el baño")}</p>
        <label class="cc-range">${L("Bath temperature", "Temperatura del baño")}: <b data-v="T">${r.T}</b> °C<input type="range" min="10" max="80" step="5" value="${r.T}" data-r="T" aria-label="${L("Bath temperature", "Temperatura del baño")}" ${r.inBath || r.i ? "disabled" : ""}></label>
        <div class="cc-steps"><button type="button" class="cc-chip${r.ctrl ? " is-on" : ""}" data-act="ctrl" ${r.i || r.inBath ? "disabled" : ""}>${L("Use BOILED amylase (control)", "Usar amilasa HERVIDA (control)")}</button>
          <button type="button" class="cc-chip" data-act="vol" ${r.inBath || r.i ? "disabled" : ""}>${L(`Volumes: starch ${r.vS} cm³, amylase ${r.vA} cm³ (tap to change)`, `Volúmenes: almidón ${r.vS} cm³, amilasa ${r.vA} cm³ (toca para cambiar)`)}</button></div>
        <div class="cc-row"><button type="button" class="cc-btn" data-act="bath" ${r.inBath ? "disabled" : ""}>${L("Heat or cool the bath", "Calentar o enfriar el baño")}</button>
          <button type="button" class="cc-btn" data-act="tubes" ${r.inBath ? "disabled" : ""}>${L("Put the tubes in the bath", "Poner los tubos en el baño")}</button>
          <button type="button" class="cc-btn" data-act="wait" ${r.inBath && !r.eq ? "" : "disabled"}>${L("Wait 10 minutes", "Esperar 10 minutos")}</button></div>
        <p class="cc-q">${L("2. Add iodine to all 12 wells, then test the starch alone", "2. Añade yodo a los 12 pocillos y prueba el almidón solo")}</p>
        <div class="cc-row"><button type="button" class="cc-btn" data-act="iodine" ${r.iodine ? "disabled" : ""}>${L("Iodine into every well", "Yodo en cada pocillo")}</button><button type="button" class="cc-btn" data-act="starch0" ${r.iodine && !r.starch0 ? "" : "disabled"}>${L("Test starch alone (well 0)", "Probar almidón solo (pocillo 0)")}</button></div>
        <p class="cc-q">${L("3. Mix the starch and amylase", "3. Mezcla el almidón y la amilasa")}</p>
        <div class="cc-steps">${[[.5, L("Drop every 30 s", "Gota cada 30 s")], [1, L("Drop every 1 min", "Gota cada 1 min")]].map(o => `<button type="button" class="cc-chip${r.interval === o[0] ? " is-on" : ""}" data-iv="${o[0]}" ${r.mixed ? "disabled" : ""}>${o[1]}</button>`).join("")}
          <button type="button" class="cc-chip${r.where === "bath" ? " is-on" : ""}" data-act="where" ${r.mixed ? "disabled" : ""}>${r.where === "bath" ? L("Syringe waits IN the bath", "La jeringa espera EN el baño") : L("Syringe waits on the bench", "La jeringa espera en la mesa")}</button></div>
        <div class="cc-row"><button type="button" class="cc-btn" data-act="mix" ${!r.mixed && r.starch0 ? "" : "disabled"}>${L("Add amylase, start stopwatch", "Añadir amilasa, iniciar cronómetro")}</button><button type="button" class="cc-btn" data-act="rock" ${r.mixed && !r.done ? "" : "disabled"}>${L("Rock the syringe gently", "Balancear la jeringa con suavidad")}${r.rocks ? " ×" + r.rocks : ""}</button></div>
        <p class="cc-q">${L(`4. Take a drop every ${r.interval === .5 ? "30 seconds" : "minute"} (the tile covers ${fmt(winMin)} min) and read each colour`, `4. Toma una gota cada ${r.interval === .5 ? "30 segundos" : "minuto"} (la placa cubre ${fmt(winMin)} min) y lee cada color`)}</p>
        <div class="cc-row"><button type="button" class="cc-btn cc-btn--big" data-act="drop" ${r.mixed && !r.done && r.i < 11 && !r.busy ? "" : "disabled"}>${L("Take next drop", "Tomar la siguiente gota")}</button><span class="et-sw">${mmss(r.i * r.interval)}</span></div>
        <div class="et-wells" role="group" aria-label="${L("The 12 wells", "Los 12 pocillos")}">${Array.from({ length: 12 }, (_, k) => `<button type="button" class="et-w" data-w="${k}" ${k < r.cols.length && k > 0 && !r.done ? "" : "disabled"} style="${k < r.cols.length ? "background:" + hex(r.cols[k]) : ""}"><small>${k}</small>${k < r.cols.length ? `<i>${mmss(k * r.interval)}</i>` : ""}</button>`).join("")}</div>
        <p class="cc-hint">${L("Tap the FIRST well that is orange-brown (no blue-black at all).", "Toca el PRIMER pocillo que sea naranja pardo (sin nada de negro azulado).")}</p>
        <div class="cc-row"><button type="button" class="cc-btn" data-act="none" ${r.i >= 11 && !r.done ? "" : "disabled"}>${L("Still blue-black in every well", "Sigue negro azulado en todos los pocillos")}</button></div>
        <div class="cc-fb" role="status"></div>`;
      const fb = panel.querySelector(".cc-fb");
      const say = (m, good) => { fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      const t = panel.querySelector("[data-r=T]");
      t.addEventListener("input", () => { r.T = +t.value; st.lastT = r.T; panel.querySelector("[data-v=T]").textContent = r.T; });
      panel.querySelectorAll("[data-iv]").forEach(b => b.addEventListener("click", () => { r.interval = +b.dataset.iv; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b, say)));
      panel.querySelectorAll("[data-w]").forEach(b => b.addEventListener("click", () => decide(+b.dataset.w, b, say)));
      B.display(st.bathT); B.ice(st.bathT <= 15);
    }
    function act(a, el, say) {
      const r = run;
      if (a === "ctrl") { r.ctrl = !r.ctrl; sfx("tick"); renderRun(); return; }
      if (a === "vol") { const sv = [10, 5, 15], av = [5, 2.5, 10]; r.vS = sv[(sv.indexOf(r.vS) + 1) % 3]; r.vA = av[(av.indexOf(r.vA) + 1) % 3]; sfx("tick"); renderRun(); return; }
      if (a === "where") { r.where = r.where === "bath" ? "bench" : "bath"; sfx("tick"); renderRun(); return; }
      if (!safety(el, L("Goggles first: you are about to work with hot water and chemicals.", "Primero las gafas: vas a trabajar con agua caliente y productos químicos."))) return;
      if (a === "bath") {
        const target = r.T; clearInterval(bathTimer); B.heat(1);
        bathTimer = setInterval(() => {
          const d = target - st.bathT; st.bathT += Math.sign(d) * Math.min(Math.abs(d), 5); B.display(st.bathT, target + "°"); B.ice(target <= 15 && st.bathT <= 20);
          B.steam(st.bathT >= 70 ? Math.min(1, (st.bathT - 65) / 15) : 0); B.heat(Math.abs(target - st.bathT) > 0 ? 1 : 0);
          if (target === st.bathT) { clearInterval(bathTimer); B.heat(0); sfx("ok"); sim.saveState(); say(L(`The bath is at ${target} °C. Now put the tubes in.`, `El baño está a ${target} °C. Ahora mete los tubos.`), true); }
        }, reducedMs(380));
        sfx("tick"); return;
      }
      if (a === "tubes") { r.bathOk = Math.abs(st.bathT - r.T) <= 1.5; r.inBath = true; B.tubesIn(true); B.zone("setup"); sfx("ok"); renderRun(); if (!r.bathOk) { const f = panel.querySelector(".cc-fb"); f.className = "cc-fb bad"; f.textContent = L(`Careful: the bath reads ${Math.round(st.bathT)} °C, not ${r.T} °C. The tubes will not be at the test temperature.`, `Cuidado: el baño marca ${Math.round(st.bathT)} °C, no ${r.T} °C. Los tubos no estarán a la temperatura de prueba.`); } return; }
      if (a === "wait") {
        let m = 0; el.disabled = true; clearInterval(waitTimer);
        waitTimer = setInterval(() => { m++; B.stopwatch(mmss(m), false); B.display(st.bathT, m + " min"); el.textContent = L(`Waiting… ${m} / 10 min`, `Esperando… ${m} / 10 min`); if (m >= 10) { clearInterval(waitTimer); r.eq = true; sfx("ok"); burstAt(el, "#7dffb4", 14); B.stopwatch("00:00"); B.display(st.bathT, ""); renderRun(); const f = panel.querySelector(".cc-fb"); f.className = "cc-fb good"; f.textContent = L("Starch and amylase are now at the test temperature.", "El almidón y la amilasa ya están a la temperatura de prueba."); } }, reducedMs(220));
        return;
      }
      if (a === "iodine") { B.zone("tile"); let k = 0; el.disabled = true; clearInterval(waitTimer); waitTimer = setInterval(() => { B.prefillIodine(k, null); k++; if (k >= 12) { clearInterval(waitTimer); B.dropperHome(); r.iodine = true; sfx("ok"); renderRun(); } }, reducedMs(150)); sfx("tick"); return; }
      if (a === "starch0") { B.sampleDrop(0, BLUE, () => { r.starch0 = true; sfx("ok"); renderRun(); const f = panel.querySelector(".cc-fb"); f.className = "cc-fb good"; f.textContent = L("Well 0 turns blue-black: starch is present at the start. This is your reference.", "El pocillo 0 se pone negro azulado: al principio hay almidón. Es tu referencia."); }); el.disabled = true; return; }
      if (a === "mix") {
        const base = r.ctrl ? null : tcOf(r.T), fl = flagsOf(r);
        r.tcRun = base == null ? null : base * (1 + .25 * fl.length) * (1 + (rng(r.T * 31 + st.runs.length * 17 + 7)() - .5) * .1);
        r.mixed = true; B.zone("syringe"); B.syringeColour(0xf0e2b4); B.stopwatch("00:00", true); B.burst("syringe", 0xffd75e); sfx("win"); renderRun(); return;
      }
      if (a === "rock") { r.rocks++; B.rock(); sfx("tick"); burstAt(el, "#6fd6ff", 8); el.textContent = L("Rock the syringe gently", "Balancear la jeringa con suavidad") + " ×" + r.rocks; return; }
      if (a === "drop") {
        const i = r.i + 1, tm = i * r.interval; r.busy = true; B.zone("tile"); el.disabled = true;
        const col = r.tcRun == null || tm < r.tcRun * .75 ? BLUE : tm < r.tcRun ? DARK : ORANGE;
        B.stopwatch(mmss(tm), true);
        B.sampleDrop(i, col, () => { r.cols.push(col); r.i = i; r.busy = false; sfx(col === ORANGE ? "ok" : "tick"); renderRun(); if (col === ORANGE) { const f = panel.querySelector(".cc-fb"); f.className = "cc-fb good"; f.textContent = L("A well just stayed orange-brown! Tap the first one that did.", "¡Un pocillo se quedó naranja pardo! Toca el primero que lo hizo."); } });
        return;
      }
      if (a === "none") {
        const winMin = 11 * r.interval;
        if (r.tcRun == null) { finishRun(null, el, say); }
        else if (r.cols.includes(ORANGE)) { shake(el); sfx("bad"); say(L("Look again: some wells are orange-brown. Find the first one.", "Mira otra vez: algunos pocillos son naranja pardo. Busca el primero."), false); }
        else { shake(el); sfx("bad"); say(L(`Not so fast: the starch may still be digested later. The tile only covers ${fmt(winMin)} minutes, so restart with a longer interval.`, `No tan rápido: el almidón podría digerirse más tarde. La placa solo cubre ${fmt(winMin)} minutos, así que reinicia con un intervalo más largo.`), false); setTimeout(() => { const t = r.T, c = r.ctrl; B.clearWells(); B.tubesIn(false); B.syringeColour(0xf4f1e6); run = newRun(t, c); run.interval = 1; renderRun(); }, 2200); }
      }
    }
    function flagsOf(r) {
      const f = [];
      if (!r.bathOk) f.push(L("bath not at the test temperature", "baño no a la temperatura de prueba"));
      if (!r.eq) f.push(L("tubes not left 10 minutes in the bath", "tubos no dejados 10 minutos en el baño"));
      if (r.vS !== 10 || r.vA !== 5) f.push(L("volumes changed from 10 cm³ starch and 5 cm³ amylase", "volúmenes distintos de 10 cm³ de almidón y 5 cm³ de amilasa"));
      return f;
    }
    function allFlags(r) { const f = flagsOf(r); if (!r.rocks) f.push(L("syringe not rocked to mix", "jeringa sin balancear para mezclar")); if (r.where !== "bath") f.push(L("syringe left out of the bath between drops", "jeringa fuera del baño entre gotas")); return f; }
    function decide(k, el, say) {
      const r = run, first = r.cols.findIndex((c, i) => i > 0 && c === ORANGE);
      if (r.cols[k] !== ORANGE) { shake(el); sfx("bad"); say(L(`Well ${k} is ${colName(r.cols[k]).toLowerCase()}: there is still starch. Keep sampling or look further along.`, `El pocillo ${k} es ${colName(r.cols[k]).toLowerCase()}: aún hay almidón. Sigue muestreando o mira más adelante.`), false); return; }
      if (k !== first) { shake(el); sfx("bad"); say(L(`Well ${first} was the first orange-brown one. The time is when the starch FIRST disappeared.`, `El pocillo ${first} fue el primero naranja pardo. El tiempo es cuando el almidón desapareció POR PRIMERA VEZ.`), false); return; }
      finishRun(k * r.interval, el, say);
    }
    function finishRun(time, el, say) {
      const r = run, fl = allFlags(r), fair = !fl.length; r.done = true;
      const rep = st.runs.filter(x => x.temp === r.T && !!x.ctrl === !!r.ctrl).length + 1;
      st.runs.push({ temp: r.T, rep, time, fair, ctrl: !!r.ctrl, ok: true });
      sim.recordTrial({ temp: r.T, rep, time: time == null ? L("none", "ninguno") : fmt(time), rate: time == null ? "0" : (1 / time).toFixed(2), notes: (r.ctrl ? L("boiled amylase control", "control amilasa hervida") : "") + (r.ctrl && !fair ? "; " : "") + (fair ? (r.ctrl ? "" : L("fair test", "prueba justa")) : fl.join("; ")) });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses_goggles_off", st.lapses);
      B.burst("tile", fair ? 0x7dffb4 : 0xffd75e);
      let m = time == null ? L("No digestion in any well: the starch stayed blue-black. ", "Sin digestión en ningún pocillo: el almidón siguió negro azulado. ") : L(`Starch gone at ${fmt(time)} min, so the rate is ${(1 / time).toFixed(2)} per minute. `, `Almidón desaparecido a los ${fmt(time)} min, así que la velocidad es ${(1 / time).toFixed(2)} por minuto. `);
      if (r.ctrl) m += L("Boiled amylase is the control: the enzyme is denatured, so it proves the starch does not disappear by itself.", "La amilasa hervida es el control: la enzima está desnaturalizada, así que demuestra que el almidón no desaparece solo.");
      else if (time == null) m += L(`${r.T} °C is above the optimum: the enzyme is denatured, its active site has changed shape, and the starch no longer fits.`, `${r.T} °C está por encima del óptimo: la enzima está desnaturalizada, su sitio activo cambió de forma y el almidón ya no encaja.`);
      if (!fair) m += L(` Method warning: ${fl.join(", ")}. This run is not a fair test and is left out of the means. Repeat it properly.`, ` Aviso de método: ${fl.join(", ")}. Este ensayo no es una prueba justa y se excluye de las medias. Repítelo bien.`);
      say(m, fair); sfx(fair ? "win" : "bad");
      if (fair) gain(r.ctrl ? 25 : 20, el);
      if (st.runs.length === 1) sim.award("et-first", L("First Run", "Primer ensayo"));
      if (tempsDone().length === 5) sim.award("et-five", L("Five Temperatures", "Cinco temperaturas"));
      sim.saveState(); grid(); hud(); check();
      const again = document.createElement("div"); again.className = "cc-row"; again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Start another run", "Empezar otro ensayo")}</button>`;
      again.firstChild.addEventListener("click", () => { B.clearWells(); B.tubesIn(false); B.syringeColour(0xf4f1e6); B.stopwatch("00:00"); run = newRun(r.T, false); renderRun(); });
      panel.querySelector(".cc-fb").after(again);
      panel.querySelectorAll("[data-w]").forEach(x => x.disabled = true);
    }

    /* ---- Graph ---- */
    function renderGraph(keepMsg) {
      B.zone("whole");
      const temps = tempsDone();
      const pts = st.plot.map(T => ({ T, m: meanFor(T) })).filter(p => p.m != null);
      panel.innerHTML = `<h3 class="cc-h">${L("Plot temperature against time", "Dibuja temperatura frente a tiempo")}</h3>
        <p class="cc-sub">${temps.length ? L("Tap each temperature to plot its mean time. Temperature goes on the x-axis, time on the y-axis. A cross at the top means no digestion.", "Toca cada temperatura para dibujar su tiempo medio. La temperatura va en el eje x y el tiempo en el eje y. Una cruz arriba significa que no hubo digestión.") : L("Run at least one fair test first: you need data to plot.", "Haz antes al menos una prueba justa: necesitas datos para dibujar.")}</p>
        <div class="cc-steps">${temps.map(T => `<button type="button" class="cc-chip${st.plot.includes(T) ? " is-on" : ""}" data-p="${T}" ${st.plot.includes(T) ? "disabled" : ""}>${T} °C</button>`).join("")}</div>
        <canvas class="et-graph" width="640" height="340" aria-label="${L("Graph of mean time for starch digestion against temperature", "Gráfica del tiempo medio de digestión del almidón frente a la temperatura")}"></canvas>
        <div class="cc-row"><button type="button" class="cc-btn" data-g="curve" ${st.plot.length >= 5 && !st.curve ? "" : "disabled"}>${L("Draw the line of best fit", "Dibujar la línea de ajuste")}</button></div>
        <p class="cc-q">${L("Which plotted temperature is the optimum (fastest digestion)?", "¿Qué temperatura dibujada es el óptimo (digestión más rápida)?")}</p>
        <div class="cc-steps">${st.plot.map(T => `<button type="button" class="cc-chip${st.optimum === T ? " is-on" : ""}" data-o="${T}" ${st.optimum ? "disabled" : ""}>${T} °C</button>`).join("") || `<span class="cc-hint">${L("Plot points first.", "Dibuja puntos primero.")}</span>`}</div>
        <p class="cc-q">${L("Use your curve: the bath reads 35 °C. About how long would the starch take?", "Usa tu curva: el baño marca 35 °C. ¿Cuánto tardaría aproximadamente el almidón?")}</p>
        <div class="cc-steps">${[[L("About 1 minute", "Aprox. 1 minuto"), 0], [L("About 2.5 minutes", "Aprox. 2,5 minutos"), 1], [L("About 5 minutes", "Aprox. 5 minutos"), 2], [L("It would never finish", "Nunca terminaría"), 3]].map(o => `<button type="button" class="cc-chip${st.interp && o[1] === 1 ? " is-on" : ""}" data-i="${o[1]}" ${st.interp ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const cv = panel.querySelector("canvas"), g = cv.getContext("2d"), fb = panel.querySelector(".cc-fb");
      const W = 640, H = 340, ml = 58, mb = 46, mt = 16, mr = 16, X = T => ml + T / 90 * (W - ml - mr), Y = v => H - mb - v / 12 * (H - mb - mt);
      g.fillStyle = "#0e1b24"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.fillStyle = "#9db4c4"; g.font = "13px sans-serif"; g.textAlign = "center";
      for (let T = 0; T <= 90; T += 10) { g.beginPath(); g.moveTo(X(T), mt); g.lineTo(X(T), H - mb); g.stroke(); g.fillText(T, X(T), H - mb + 16); }
      g.textAlign = "right"; for (let v = 0; v <= 12; v += 2) { g.beginPath(); g.moveTo(ml, Y(v)); g.lineTo(W - mr, Y(v)); g.stroke(); g.fillText(v, ml - 6, Y(v) + 4); }
      g.strokeStyle = "#e8f4fb"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      g.fillStyle = "#e8f4fb"; g.textAlign = "center"; g.font = "bold 14px sans-serif"; g.fillText(L("Temperature (°C)", "Temperatura (°C)"), (W + ml) / 2, H - 8); g.save(); g.translate(16, (H - mb) / 2); g.rotate(-Math.PI / 2); g.fillText(L("Mean time (min)", "Tiempo medio (min)"), 0, 0); g.restore();
      const num = pts.filter(p => p.m !== "none").sort((a, b) => a.T - b.T);
      if (st.curve && num.length > 1) { g.strokeStyle = "#7dffb4"; g.lineWidth = 3; g.beginPath(); num.forEach((p, i) => { const x = X(p.T), y = Y(p.m); if (!i) g.moveTo(x, y); else { const q = num[i - 1], cx = (X(q.T) + x) / 2; g.bezierCurveTo(cx, Y(q.m), cx, y, x, y); } }); g.stroke(); }
      pts.forEach(p => { if (p.m === "none") { g.strokeStyle = "#ff9fb0"; g.lineWidth = 3; const x = X(p.T), y = Y(12) + 6; g.beginPath(); g.moveTo(x - 7, y - 7); g.lineTo(x + 7, y + 7); g.moveTo(x + 7, y - 7); g.lineTo(x - 7, y + 7); g.stroke(); } else { g.fillStyle = "#ffd75e"; g.beginPath(); g.arc(X(p.T), Y(p.m), 6, 0, 7); g.fill(); } });
      panel.querySelectorAll("[data-p]").forEach(b => b.addEventListener("click", () => { st.plot.push(+b.dataset.p); sim.saveState(); sfx("ok"); burstAt(b, "#ffd75e", 12); gain(6, b); renderGraph(); hud(); }));
      panel.querySelector("[data-g=curve]").addEventListener("click", e => { st.curve = 1; sim.saveState(); sfx("win"); burstAt(e.currentTarget, "#7dffb4", 18); gain(15, e.currentTarget); renderGraph(); hud(); check(); });
      panel.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => {
        const best = pts.filter(p => p.m !== "none").sort((a, c) => a.m - c.m)[0];
        if (best && +b.dataset.o === best.T) { st.optimum = +b.dataset.o; sim.saveState(); sfx("win"); gain(20, b); renderGraph(L(`Yes: ${best.T} °C has the shortest time, so the fastest rate. This is the optimum of your data. Above it the enzyme starts to denature.`, `Sí: ${best.T} °C tiene el menor tiempo y por tanto la mayor velocidad. Es el óptimo de tus datos. Por encima, la enzima empieza a desnaturalizarse.`)); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Look for the LOWEST point: the shortest time means the fastest reaction.", "Busca el punto MÁS BAJO: el menor tiempo significa la reacción más rápida."); }
      }));
      panel.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        if (+b.dataset.i === 1) { st.interp = 1; sim.saveState(); sfx("win"); gain(20, b); renderGraph(L("Right: 35 °C lies between 30 °C (about 3 min) and 40 °C (about 2 min) on the curve. Reading values between points is called interpolation.", "Correcto: 35 °C está entre 30 °C (unos 3 min) y 40 °C (unos 2 min) en la curva. Leer valores entre puntos se llama interpolación.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Use the curve: where would 35 °C sit between your 30 °C and 40 °C points?", "Usa la curva: ¿dónde quedaría 35 °C entre tus puntos de 30 °C y 40 °C?"); }
      }));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("A 12-well spotting tile is used. One drop of mixture goes onto iodine at minute 0 and then every minute. How many minutes does the tile cover?", "Se usa una placa de 12 pocillos. Una gota de mezcla cae sobre yodo en el minuto 0 y luego cada minuto. ¿Cuántos minutos cubre la placa?"), o: [L("11 minutes", "11 minutos"), L("12 minutes", "12 minutos"), L("10 minutes", "10 minutos"), L("13 minutes", "13 minutos")], a: 0, e: L("The first well is minute 0, so twelve wells reach minute 11.", "El primer pocillo es el minuto 0, así que doce pocillos llegan al minuto 11.") },
      { q: L("Which is the independent variable in this investigation?", "¿Cuál es la variable independiente de esta investigación?"), o: [L("The temperature of the water bath", "La temperatura del baño maría"), L("The volume of amylase solution used", "El volumen de disolución de amilasa usado"), L("The concentration of the starch used", "La concentración del almidón usado"), L("The number of iodine drops in a well", "El número de gotas de yodo en un pocillo")], a: 0, e: L("It is the variable you change on purpose. The others are controlled and kept the same.", "Es la variable que cambias a propósito. Las otras se controlan y se mantienen iguales.") },
      { q: L("The outside of the syringe is rinsed before the amylase is drawn in. Why?", "Se enjuaga el exterior de la jeringa antes de aspirar la amilasa. ¿Por qué?"), o: [L("To remove starch that could drip into the first wells", "Para quitar almidón que podría gotear en los primeros pocillos"), L("To warm the syringe up to the test temperature", "Para calentar la jeringa hasta la temperatura de prueba"), L("To dilute the amylase so that it works more slowly", "Para diluir la amilasa y que actúe más despacio"), L("To make the iodine turn blue-black more quickly", "Para que el yodo se ponga negro azulado más rápido")], a: 0, e: L("Starch left on the outside would contaminate the samples and give a false starch reading.", "El almidón del exterior contaminaría las muestras y daría una lectura falsa de almidón.") },
      { q: L("Why is the syringe rocked gently while the mixture reacts?", "¿Por qué se balancea con suavidad la jeringa mientras reacciona la mezcla?"), o: [L("To mix the contents so every sample is the same", "Para mezclar el contenido y que cada muestra sea igual"), L("To heat the contents up through the friction", "Para calentar el contenido por el rozamiento"), L("To stop the amylase from being used up quickly", "Para evitar que la amilasa se gaste rápidamente"), L("To keep the starch from turning blue-black", "Para evitar que el almidón se ponga negro azulado")], a: 0, e: L("Mixing makes the enzyme meet all the substrate, so each drop represents the whole mixture.", "Mezclar hace que la enzima encuentre todo el sustrato, así cada gota representa toda la mezcla.") },
      { q: L("At 20 °C the starch is gone after about 5.5 minutes but at 40 °C after about 1.5 minutes. What is the best explanation?", "A 20 °C el almidón desaparece a los 5,5 minutos, pero a 40 °C a los 1,5 minutos. ¿Cuál es la mejor explicación?"), o: [L("At 40 °C the molecules move faster and collide more often", "A 40 °C las moléculas se mueven más y chocan más a menudo"), L("At 40 °C there is more amylase in the mixture than at 20 °C", "A 40 °C hay más amilasa en la mezcla que a 20 °C"), L("At 40 °C the starch changes shape and fits the active site", "A 40 °C el almidón cambia de forma y encaja en el sitio activo"), L("At 20 °C the enzyme is denatured and cannot work at all", "A 20 °C la enzima está desnaturalizada y no puede actuar")], a: 0, e: L("More kinetic energy gives faster molecules, more collisions and more enzyme-substrate complexes per second.", "Más energía cinética da moléculas más rápidas, más choques y más complejos enzima-sustrato por segundo.") },
      { q: L("On a graph of time against temperature, the lowest point of the curve shows...", "En una gráfica de tiempo frente a temperatura, el punto más bajo de la curva muestra..."), o: [L("the optimum temperature for the enzyme", "la temperatura óptima de la enzima"), L("the temperature at which the enzyme is denatured", "la temperatura a la que la enzima se desnaturaliza"), L("the temperature where the reaction stops", "la temperatura a la que se detiene la reacción"), L("the starting temperature of the investigation", "la temperatura inicial de la investigación")], a: 0, e: L("The shortest time means the fastest rate, which happens at the optimum temperature.", "El menor tiempo significa la mayor velocidad, que ocurre a la temperatura óptima.") },
      { q: L("Why is a tube with boiled amylase included as a control?", "¿Por qué se incluye un tubo con amilasa hervida como control?"), o: [L("To show the starch does not disappear without working enzyme", "Para mostrar que el almidón no desaparece sin enzima activa"), L("To show the amylase works fastest when it is boiled", "Para mostrar que la amilasa actúa más rápido si se hierve"), L("To make sure the iodine is warm enough to react", "Para asegurar que el yodo está lo bastante caliente para reaccionar"), L("To measure the volume of starch used in each run", "Para medir el volumen de almidón usado en cada ensayo")], a: 0, e: L("Boiling denatures the enzyme. If the starch stays, any loss in the other tubes is due to the active enzyme.", "Hervir desnaturaliza la enzima. Si el almidón permanece, la pérdida en los otros tubos se debe a la enzima activa.") },
      { q: L("Three repeats at 30 °C took 3, 4 and 5 minutes. What is the mean time?", "Tres repeticiones a 30 °C tardaron 3, 4 y 5 minutos. ¿Cuál es el tiempo medio?"), o: [L("4 minutes", "4 minutos"), L("3 minutes", "3 minutos"), L("5 minutes", "5 minutos"), L("12 minutes", "12 minutos")], a: 0, e: L("(3 + 4 + 5) ÷ 3 = 4 minutes.", "(3 + 4 + 5) ÷ 3 = 4 minutos.") },
      { q: L("How can a student make the results at each temperature more reliable?", "¿Cómo puede un estudiante hacer más fiables los resultados a cada temperatura?"), o: [L("Repeat each temperature and calculate a mean", "Repetir cada temperatura y calcular una media"), L("Use a longer time between each drop on the tile", "Usar más tiempo entre cada gota sobre la placa"), L("Use a different volume of starch every time", "Usar un volumen de almidón distinto cada vez"), L("Test only the temperature that looks best", "Probar solo la temperatura que parezca mejor")], a: 0, e: L("Repeats show how consistent the results are, and a mean reduces the effect of random errors.", "Las repeticiones muestran cuán consistentes son los resultados y la media reduce el efecto de los errores aleatorios.") },
      { q: L("At 70 °C the starch is never digested. Which statement is correct?", "A 70 °C el almidón nunca se digiere. ¿Qué afirmación es correcta?"), o: [L("The enzyme is denatured and the change is permanent", "La enzima está desnaturalizada y el cambio es permanente"), L("The enzyme has simply gone to sleep until it cools", "La enzima está dormida hasta que se enfríe de nuevo"), L("The starch is too hot to be recognised by iodine", "El almidón está demasiado caliente para que el yodo lo reconozca"), L("The enzyme has digested all the starch instantly", "La enzima ha digerido todo el almidón al instante")], a: 0, e: L("High temperature changes the shape of the active site for good, so the substrate no longer fits.", "La temperatura alta cambia la forma del sitio activo de forma permanente, así que el sustrato ya no encaja.") },
    ];
    function renderExam() {
      B.zone("whole");
      const Q = EXAM();
      panel.innerHTML = `<h3 class="cc-h">${L("Exam room: exam-style questions", "Sala de examen: preguntas tipo examen")}</h3><p class="cc-sub">${L("Original questions written in the style of the practical paper. They are practice: the marked questions come later.", "Preguntas originales con el estilo del examen de la práctica. Son de práctica: las preguntas calificadas vienen después.")} <b>${examScore()}/10</b></p>
        ${Q.map((x, qi) => { const idx = x.o.map((_, i) => i); const r = rng(qi * 53 + 11); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const d = st.exam[qi];
          return `<div class="et-ex" data-q="${qi}"><p class="cc-q">${qi + 1}. ${x.q}</p><div class="cc-steps">${idx.map(i => `<button type="button" class="cc-chip${d && d.pick === i ? (d.ok ? " is-on" : " et-bad") : ""}" data-i="${i}" ${d && d.ok ? "disabled" : ""}>${x.o[i]}</button>`).join("")}</div><div class="cc-fb ${d ? (d.ok ? "good" : "bad") : ""}" role="status">${d ? (d.ok ? x.e : L("Not quite. Try again.", "Todavía no. Inténtalo otra vez.")) : ""}</div></div>`; }).join("")}`;
      panel.querySelectorAll(".et-ex").forEach(box => box.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const qi = +box.dataset.q, x = Q[qi], ok = +b.dataset.i === x.a;
        if (ok) { st.exam[qi] = { pick: +b.dataset.i, ok: 1 }; sfx("ok"); burstAt(b, "#7dffb4", 12); gain(8, b); sim.saveState(); if (examScore() >= 8) sim.award("et-exam", L("Exam Ready", "Listo para el examen")); renderExam(); hud(); check(); }
        else { st.exam[qi] = { pick: +b.dataset.i, ok: 0 }; shake(b); sfx("bad"); box.querySelector(".cc-fb").className = "cc-fb bad"; box.querySelector(".cc-fb").textContent = L("Not quite. Try again.", "Todavía no. Inténtalo otra vez."); b.classList.add("et-bad"); sim.saveState(); }
      })));
    }

    /* ---------------- finish ---------------- */
    function check() {
      const all = tempsDone().length >= 5 && ctrlDone() && st.optimum && st.interp;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#9db4c4">${L("The bonus game unlocks when you have fair results at 5 temperatures, a boiled-amylase control, your graph and the optimum.", "El juego extra se desbloquea con resultados justos a 5 temperaturas, un control con amilasa hervida, tu gráfica y el óptimo.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🧪</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You have a full, fair data set, a graph and the optimum. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Tienes un conjunto de datos justo, una gráfica y el óptimo. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("et-master", L("Enzyme Master", "Maestro de enzimas")); burstAt(fin.firstElementChild, "#7dffb4", 26); }
      const opt = st.optimum;
      sim.setScienceMethod({
        observation: L("The starch in the mixture disappeared at different speeds in water baths at different temperatures, shown when drops on iodine stopped turning blue-black.", "El almidón de la mezcla desapareció a distinta velocidad en baños a distinta temperatura, lo que se ve cuando las gotas sobre yodo dejan de ponerse negro azuladas."),
        question: L("How does temperature affect the time amylase takes to digest starch?", "¿Cómo afecta la temperatura al tiempo que tarda la amilasa en digerir el almidón?"),
        hypothesis: L("If the temperature of the water bath increases towards about 40 °C, then amylase will digest starch faster, because the molecules have more kinetic energy and collide more often, but at much higher temperatures it will stop because the enzyme is denatured.", "Si la temperatura del baño sube hacia unos 40 °C, la amilasa digerirá el almidón más rápido, porque las moléculas tienen más energía cinética y chocan más a menudo, pero a temperaturas mucho más altas se detendrá porque la enzima se desnaturaliza."),
        variables: L("Independent = temperature of the water bath (10 to 80 °C); dependent = time for the starch to be digested (no blue-black on iodine), converted to rate as 1 ÷ time; controlled = volume and concentration of starch and amylase, number of iodine drops, 10 minutes in the bath first, rocking, keeping the syringe in the bath; control experiment = boiled amylase.", "Independiente = temperatura del baño (10 a 80 °C); dependiente = tiempo hasta digerir el almidón (sin negro azulado con yodo), convertido en velocidad como 1 ÷ tiempo; controladas = volumen y concentración de almidón y amilasa, gotas de yodo, 10 minutos previos en el baño, balanceo, mantener la jeringa en el baño; experimento de control = amilasa hervida."),
        results: L("See the results table and the Investigation Record: temperature, repeat number, time, rate and whether each run was a fair test, with means for each temperature.", "Ver la tabla de resultados y el Registro: temperatura, repetición, tiempo, velocidad y si cada ensayo fue justo, con las medias de cada temperatura."),
        analysis: L(`The time fell as temperature rose to an optimum of about ${opt} °C, where the rate was fastest, then rose again and digestion stopped at the highest temperatures. The boiled-amylase control showed no digestion.`, `El tiempo bajó al subir la temperatura hasta un óptimo de unos ${opt} °C, donde la velocidad fue máxima, y luego subió de nuevo y la digestión se detuvo a las temperaturas más altas. El control con amilasa hervida no mostró digestión.`),
        conclusion: L("Temperature affects enzyme activity: the rate increases to an optimum because molecules move faster and collide more, then falls because high temperature denatures the enzyme by changing the shape of its active site so starch no longer fits. The results supported the hypothesis.", "La temperatura afecta a la actividad enzimática: la velocidad aumenta hasta un óptimo porque las moléculas se mueven más y chocan más, y luego baja porque la temperatura alta desnaturaliza la enzima al cambiar la forma de su sitio activo, de modo que el almidón ya no encaja. Los resultados apoyaron la hipótesis."),
        reflection: L("Reading the colour of the drop by eye and sampling only every 30 or 60 seconds limits accuracy. Repeating each temperature, testing more temperatures near the optimum and using a pH buffer would make the results more reliable and more valid.", "Leer el color de la gota a ojo y muestrear solo cada 30 o 60 segundos limita la exactitud. Repetir cada temperatura, probar más temperaturas cerca del óptimo y usar un tampón de pH haría los resultados más fiables y válidos."),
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
    { q: L("What does amylase break down?", "¿Qué descompone la amilasa?"), options: [L("Starch", "Almidón"), L("Protein", "Proteína"), L("Fat", "Grasa")], answer: 0, hook: L("Amylase digests starch into sugars.", "La amilasa digiere el almidón en azúcares.") },
    { q: L("Iodine stays orange-brown. What does that mean?", "El yodo sigue naranja pardo. ¿Qué significa?"), options: [L("No starch is left", "Ya no queda almidón"), L("Lots of starch is left", "Queda mucho almidón"), L("The enzyme is boiled", "La enzima está hervida")], answer: 0, hook: L("Blue-black = starch. Orange-brown = none.", "Negro azulado = almidón. Naranja pardo = nada.") },
    { q: L("What is the optimum temperature of this amylase?", "¿Cuál es la temperatura óptima de esta amilasa?"), options: [L("About 40 °C", "Unos 40 °C"), L("About 10 °C", "Unos 10 °C"), L("About 80 °C", "Unos 80 °C")], answer: 0, hook: L("Fastest at about body temperature.", "Más rápida cerca de la temperatura corporal.") },
    { q: L("At 80 °C the enzyme is...", "A 80 °C la enzima está..."), options: [L("denatured", "desnaturalizada"), L("working fastest", "actuando más rápido"), L("not made of protein", "no formada por proteína")], answer: 0, hook: L("The active site changes shape.", "El sitio activo cambia de forma.") },
    { q: L("Rate is worked out as...", "La velocidad se calcula como..."), options: [L("1 ÷ time", "1 ÷ tiempo"), L("time × 2", "tiempo × 2"), L("time ÷ 10", "tiempo ÷ 10")], answer: 0, hook: L("Shorter time, faster rate.", "Menos tiempo, mayor velocidad.") },
    { q: L("Why repeat each temperature?", "¿Por qué repetir cada temperatura?"), options: [L("To find a reliable mean", "Para obtener una media fiable"), L("To heat the bath faster", "Para calentar el baño más rápido"), L("To use up the iodine", "Para gastar el yodo")], answer: 0, hook: L("Repeats improve reliability.", "Las repeticiones mejoran la fiabilidad.") },
    { type: "order", topic: L("The practical", "La práctica"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Warm the starch and amylase in the bath", "Calentar el almidón y la amilasa en el baño"), L("Mix them in the syringe", "Mezclarlos en la jeringa"), L("Drop mixture on iodine each interval", "Poner mezcla sobre yodo en cada intervalo"), L("Find the first orange-brown well", "Buscar el primer pocillo naranja pardo")], hook: L("Same temperature first, then mix and test.", "Primero la misma temperatura, luego mezclar y probar.") },
    { type: "match", topic: L("Variables", "Variables"), q: L("What type of variable is {a}?", "¿Qué tipo de variable es {a}?"), pairs: [[L("bath temperature", "temperatura del baño"), L("independent", "independiente")], [L("time to digest", "tiempo de digestión"), L("dependent", "dependiente")], [L("volume of starch", "volumen de almidón"), L("control", "de control")], [L("boiled amylase", "amilasa hervida"), L("control experiment", "experimento de control")]], hook: L("Change one, measure one, keep the rest the same.", "Cambia una, mide una, mantén el resto igual.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
