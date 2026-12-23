/* Core Practical 8: Leaf Light Lab (Pearson Edexcel IGCSE Biology, Paper 2: light and net gas exchange in a leaf).
   A sunlit glasshouse. Station A: four hydrogencarbonate indicator tubes (no cover, foil, muslin, no leaf). Station B: move the lamp
   and see how light intensity changes the colour. Results are decided here; bench.js displays them. Timers use setInterval, never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench, SCALE } from "./bench.js?v=2";

const RANKS = [[0, () => L("Leaf Looker", "Observador de hojas")], [120, () => L("Glasshouse Scientist", "Científico del invernadero")], [300, () => L("Gas Exchange Expert", "Experto en intercambio de gases")], [520, () => L("Head Botanist", "Botánico jefe")]];
const MAXXP = 900;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
const TICK = 150;
const COVERS = ["nocover", "foil", "muslin", "control"];
const DISTS = [10, 30, 50, 70];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CNAME = () => ({ nocover: L("Leaf, no cover", "Hoja sin cubrir"), foil: L("Leaf in foil", "Hoja en aluminio"), muslin: L("Leaf in muslin", "Hoja en muselina"), control: L("No leaf (control)", "Sin hoja (control)") });
const COLNAME = () => [L("Purple", "Morado"), L("Dusky pink", "Rosa oscuro"), L("Orange", "Naranja"), L("Amber", "Ámbar"), L("Yellow", "Amarillo")];
const hexs = c => "#" + c.toString(16).padStart(6, "0");

const TERMS = [
  ["leaf", L("Photosynthesis uses carbon dioxide", "La fotosíntesis usa dióxido de carbono"), L("In the light, a leaf takes in carbon dioxide and water and makes glucose and oxygen: carbon dioxide + water → glucose + oxygen. It only happens when there is light.", "Con luz, una hoja toma dióxido de carbono y agua y fabrica glucosa y oxígeno: dióxido de carbono + agua → glucosa + oxígeno. Solo ocurre cuando hay luz.")],
  ["stomata", L("Respiration releases carbon dioxide", "La respiración libera dióxido de carbono"), L("Every living cell in a leaf respires all the time, day and night, releasing carbon dioxide. Gases move in and out of the leaf through tiny pores and the air spaces between the cells.", "Todas las células vivas de una hoja respiran todo el tiempo, de día y de noche, y liberan dióxido de carbono. Los gases entran y salen de la hoja por poros diminutos y por los espacios de aire entre las células.")],
  ["leaf", L("Net gas exchange is the balance", "El intercambio neto es el balance"), L("Net gas exchange is the overall result of both processes. In bright light photosynthesis wins and carbon dioxide is taken in; in the dark only respiration happens and carbon dioxide is given out.", "El intercambio neto es el resultado global de ambos procesos. Con mucha luz gana la fotosíntesis y se toma dióxido de carbono; a oscuras solo ocurre la respiración y se libera dióxido de carbono.")],
];
const NOTICE = [
  { p: "leaf", x: .22, y: .64, t: () => L("The flat green blade: a large surface facing the light, so lots of light and carbon dioxide can reach the cells that photosynthesise.", "La lámina verde y plana: una superficie grande frente a la luz, así llega mucha luz y dióxido de carbono a las células que hacen la fotosíntesis.") },
  { p: "leaf", x: .42, y: .53, t: () => L("The veins meeting at the centre: they bring water to the leaf, which photosynthesis needs, and carry sugar away.", "Las nervaduras que se juntan en el centro: llevan agua a la hoja, que la fotosíntesis necesita, y se llevan el azúcar.") },
  { p: "leaf", x: .8, y: .2, t: () => L("Leaves near the top are in full light and the ones below sit in shade: the amount of light a leaf gets changes how fast it photosynthesises.", "Las hojas de arriba reciben plena luz y las de abajo están en sombra: la cantidad de luz que recibe una hoja cambia la velocidad de su fotosíntesis.") },
  { p: "stomata", x: .17, y: .28, t: () => L("The pale gaps between cells are air spaces: carbon dioxide diffuses through them to reach the cells, and oxygen diffuses out.", "Los huecos claros entre las células son espacios de aire: el dióxido de carbono se difunde por ellos hasta las células y el oxígeno sale.") },
  { p: "stomata", x: .5, y: .7, t: () => L("The tough, tightly packed outer layer of cells is the epidermis: it protects the leaf, and tiny pores called stomata in it let gases in and out.", "La capa externa resistente y compacta de células es la epidermis: protege la hoja y en ella hay poros diminutos llamados estomas que dejan entrar y salir los gases.") },
  { p: "stomata", x: .88, y: .24, t: () => L("Large rounded cells inside the leaf: the gases move around them, and they respire all the time, so they always release some carbon dioxide.", "Células grandes y redondeadas dentro de la hoja: los gases se mueven alrededor y respiran todo el tiempo, así que siempre liberan algo de dióxido de carbono.") },
];

let bench = null, runTimer = null;

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: this is a slice through a leaf under a microscope. Carbon dioxide moves through the gaps between the cells. Tap the gap.", "Comprueba en la foto: es un corte de hoja al microscopio. El dióxido de carbono se mueve por los huecos entre las células. Toca el hueco.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:420px"><img src="${img("stomata")}" alt="${L("A microscope photo of a leaf cut across, with green cells, pale air spaces and a thin outer layer along the bottom", "Una foto al microscopio de una hoja cortada, con células verdes, espacios de aire claros y una capa externa fina en la parte inferior")}">
          ${[[.17, .28, "1"], [.5, .7, "2"], [.88, .24, "3"]].map(s => `<button type="button" class="cc-pin" data-s="${s[2]}" style="left:${s[0] * 100}%;top:${s[1] * 100}%" aria-label="${s[2]}">${s[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["leaf", "stomata"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#f4d23a", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "1") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! The air spaces let carbon dioxide spread through the leaf to the cells that need it.", "¡Sí! Los espacios de aire dejan que el dióxido de carbono se extienda por la hoja hasta las células que lo necesitan."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "2" ? L("That is the outer layer of cells, the epidermis. It protects the leaf. Look for the pale gap.", "Esa es la capa externa de células, la epidermis. Protege la hoja. Busca el hueco claro.") : L("That is a rounded cell. Gases move around cells, through the pale gaps.", "Esa es una célula redondeada. Los gases se mueven alrededor de las células, por los huecos claros."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt, w) => `<div><div class="cc-photo" style="max-width:${w}px"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Two REAL photos: leaves in daylight, and a slice through a leaf under a microscope. Tap every pin. Nothing here is marked.", "Dos fotos REALES: hojas a la luz del día y un corte de hoja al microscopio. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("leaf", L("Green wild geranium leaves growing among moss and soil, seen from above", "Hojas verdes de geranio silvestre entre musgo y tierra, vistas desde arriba"), 360)}${fig("stomata", L("A microscope photo of a leaf cut across, with green cells, pale air spaces and an outer layer", "Una foto al microscopio de una hoja cortada, con células verdes, espacios de aire claros y una capa externa"), 420)}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["leaf", "stomata"])}</p>`;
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
    st.plan = st.plan || {}; st.plot = st.plot || {}; st.exam = st.exam || {};

    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles et-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs et-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="tubes">${L("Tube rack", "Gradilla de tubos")}</button><button type="button" data-cam="lamp">${L("Lamp", "Lámpara")}</button><button type="button" data-cam="whole">${L("Whole glasshouse", "Todo el invernadero")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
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
    const fairT = () => st.runs.filter(r => r.kind === "tube" && r.fair), fairD = () => st.runs.filter(r => r.kind === "dist" && r.fair);
    const coversDone = () => COVERS.filter(c => fairT().some(r => r.cover === c));
    const distsDone = () => DISTS.filter(d => fairD().some(r => r.d === d));
    const meanIdx = list => list.length ? list.reduce((a, r) => a + r.idx, 0) / list.length : null;
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivs", L("The amount of light the leaf receives (foil, muslin, no cover or lamp distance)", "La cantidad de luz que recibe la hoja (aluminio, muselina, sin cubrir o distancia de la lámpara)"), "iv"], ["dvc", L("The colour of the indicator after 45 minutes", "El color del indicador tras 45 minutos"), "dv"],
      ["cvv", L("The volume of indicator in each tube", "El volumen de indicador en cada tubo"), "cv"], ["cvl", L("The size and type of leaf in each tube", "El tamaño y el tipo de hoja en cada tubo"), "cv"],
      ["cvs", L("Whether each tube is sealed tightly with a bung", "Si cada tubo está cerrado bien con un tapón"), "cv"], ["cvt", L("The time the tubes are left under the lamp", "El tiempo que los tubos están bajo la lámpara"), "cv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "run") return (fairT().length + fairD().length >= 1 ? 1 : 0) + (coversDone().length === 4 ? 1 : 0) + (distsDone().length >= 3 ? 1 : 0);
      if (t === "graph") return (st.plot.tubes && st.plot.dist ? 1 : 0) + (st.rank ? 1 : 0) + (st.ev1 && st.ev2 && st.ev3 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and safety", "Variables y seguridad")], run: [L("Run the tests", "Haz las pruebas"), L("Tubes and lamp", "Tubos y lámpara")], graph: [L("Graphs", "Gráficas"), L("Plot and evaluate", "Dibuja y evalúa")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
    function hud() {
      game.querySelector(".cc-hud__rank b").textContent = rankOf(st.xp);
      game.querySelector(".cc-hud__xp span").textContent = `${st.xp} XP`;
      game.querySelector(".cc-hud__bar i").style.width = Math.min(100, st.xp / MAXXP * 100) + "%";
      game.querySelector(".cc-hud__stars").textContent = `★ ${ALLTABS.reduce((a, t) => a + starsFor(t), 0)}/12`;
      tabs.innerHTML = ALLTABS.map((t, i) => `<button type="button" role="tab" class="cc-tab${st.tab === t ? " is-on" : ""}" aria-selected="${st.tab === t}" data-tab="${t}"><small>${L("Station", "Estación")} ${i + 1} · ${TABNAME[t][1]}</small><b>${TABNAME[t][0]}</b><i>${starStr(starsFor(t))}</i></button>`).join("");
      tabs.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { if (st.tab === b.dataset.tab) return; st.tab = b.dataset.tab; sim.saveState(); sfx("tick"); stopAll(); run = null; render(); hud(); }));
    }
    function stopAll() { clearInterval(runTimer); B.lampOn(false); }
    function gain(n, el) { const before = rankOf(st.xp); st.xp += n; sim.saveState(); floatText(el, `+${n} XP`); hud(); const after = rankOf(st.xp); if (after !== before) { sfx("win"); const d = document.createElement("div"); d.className = "cc-rankup"; d.innerHTML = `<small>${L("Promoted", "Ascenso")}</small>${after}`; document.body.append(d); setTimeout(() => d.remove(), 2700); } }

    function grid() {
      const N = CNAME(), rows = st.runs;
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Test", "Prueba")}</th><th>${L("Set-up", "Montaje")}</th><th>${L("Repeat", "Repet.")}</th><th>${L("Result", "Resultado")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${r.kind === "tube" ? L("Indicator tube", "Tubo indicador") : L("Lamp distance", "Distancia lámpara")}</td><td>${r.kind === "tube" ? N[r.cover] : r.d + " cm"}</td><td>${r.rep}</td><td>${r.res}</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}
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
        <p class="cc-q">${L("Safety: which set of precautions is right for this practical?", "Seguridad: ¿qué conjunto de precauciones es correcto para esta práctica?")}</p>${quick("safe", [L("Wear goggles, keep the lamp and its cable away from water, and do not touch the hot bulb", "Llevar gafas, mantener la lámpara y su cable lejos del agua y no tocar la bombilla caliente"), L("Look straight at the bright lamp to check that it is shining on every tube evenly", "Mirar directamente la lámpara brillante para comprobar que ilumina todos los tubos por igual"), L("Hold each tube against the hot bulb to warm it up so that the leaf works faster", "Sujetar cada tubo contra la bombilla caliente para calentarlo y que la hoja trabaje más rápido"), L("Tip the used indicator into the sink while it is still warm without wearing any goggles", "Verter el indicador usado en el fregadero mientras está caliente sin llevar gafas")], 0, L("Lamps get hot and indicator can irritate eyes, so wear goggles and never touch the bulb or let the cable near water.", "Las lámparas se calientan y el indicador puede irritar los ojos: lleva gafas y nunca toques la bombilla ni acerques el cable al agua."))}
        <p class="cc-q">${L("Why is one tube set up with indicator but no leaf?", "¿Por qué se prepara un tubo con indicador pero sin hoja?")}</p>${quick("meth", [L("As a control: it shows the indicator does not change on its own, so changes in the other tubes come from the leaves", "Como control: muestra que el indicador no cambia por sí solo, así que los cambios de los otros tubos vienen de las hojas"), L("To supply extra carbon dioxide so that the leaf tubes change colour more quickly", "Para aportar dióxido de carbono extra y que los tubos con hoja cambien de color más rápido"), L("To measure how much heat the lamp gives out while the other tubes are being tested", "Para medir cuánto calor desprende la lámpara mientras se prueban los otros tubos"), L("To replace a leaf tube if one of the leaves wilts during the forty-five minutes", "Para sustituir un tubo con hoja si una hoja se marchita durante los cuarenta y cinco minutos")], 0, L("A tube with no leaf is a control: if its colour does not change, the changes elsewhere must be caused by the leaves.", "Un tubo sin hoja es un control: si su color no cambia, los cambios en los demás tubos deben deberse a las hojas."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(6, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME so only the light can explain a difference.", "Todavía no: debe ser IGUAL para que solo la luz explique las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE or observe.", "Todavía no: la variable dependiente es la que MIDES u observas."); }
      })));
      wireQuick();
    }

    /* ---- Run the tests ---- */
    function newRun(kind) { return { kind, cover: "nocover", d: 30, vol: 2, step: 0, flags: [], busy: false, done: false, painted: false, leaf: "same" }; }
    const slotOf = r => r.kind === "dist" ? "nocover" : r.cover;
    function stepsFor(r) {
      const ctrl = r.kind === "tube" && r.cover === "control";
      const s = [[["ind", L("1. Pour the hydrogencarbonate indicator into the tube", "1. Vierte el indicador de hidrogenocarbonato en el tubo")]]];
      s.push(ctrl ? [["noleaf", L("2. Leave the control tube with no leaf", "2. Deja el tubo control sin hoja")]]
        : [["leaf", L("2a. Rest a leaf of the standard size on the gauze above the indicator", "2a. Apoya una hoja de tamaño estándar sobre la gasa, encima del indicador")], ["bigleaf", L("2b. Use a much bigger leaf", "2b. Usa una hoja mucho más grande")], ["dipleaf", L("2c. Push the leaf down into the indicator", "2c. Empuja la hoja dentro del indicador")]]);
      if (r.kind === "tube") s.push([["cov", r.cover === "foil" ? L("3. Wrap the tube in aluminium foil", "3. Envuelve el tubo en papel de aluminio") : r.cover === "muslin" ? L("3. Wrap the tube in muslin", "3. Envuelve el tubo en muselina") : L("3. Leave the tube uncovered", "3. Deja el tubo sin cubrir")]]);
      s.push([["seal", L("Push the bung in tightly", "Mete el tapón bien apretado")], ["loose", L("Rest the bung loosely on top", "Apoya el tapón sin apretar")]]);
      s.push([["wait", r.kind === "dist" ? L(`Switch on the lamp ${r.d} cm away and wait 45 minutes`, `Enciende la lámpara a ${r.d} cm y espera 45 minutos`) : L("Switch on the lamp and leave the tubes for 45 minutes", "Enciende la lámpara y deja los tubos 45 minutos")]]);
      return s.map((grp, i) => grp.map((x, j) => [x[0], `${i + 1}${grp.length > 1 ? String.fromCharCode(97 + j) : ""}. ` + x[1].replace(/^\d[abc]?\.\s*/, "")]));
    }
    function renderRun() {
      if (!run) run = st.runKind ? newRun(st.runKind) : newRun("tube");
      const r = run, N = CNAME(), tube = r.kind === "tube", slot = slotOf(r), locked = r.step > 0;
      B.zone(tube ? "tubes" : "lamp");
      const kinds = `<div class="cc-steps"><button type="button" class="cc-chip${tube ? " is-on" : ""}" data-kind="tube" ${locked ? "disabled" : ""}>${L("A: Four tubes", "A: Cuatro tubos")}</button><button type="button" class="cc-chip${!tube ? " is-on" : ""}" data-kind="dist" ${locked ? "disabled" : ""}>${L("B: Move the lamp", "B: Mueve la lámpara")}</button></div>`;
      const opts = tube
        ? `<p class="cc-q">${L("Tube set-up", "Montaje del tubo")}</p><div class="cc-steps">${COVERS.map(c => `<button type="button" class="cc-chip${r.cover === c ? " is-on" : ""}" data-cover="${c}" ${locked ? "disabled" : ""}>${N[c]}</button>`).join("")}</div>`
        : `<p class="cc-q">${L("Distance of the lamp from the leaf", "Distancia de la lámpara a la hoja")}</p><div class="cc-steps">${DISTS.map(d => `<button type="button" class="cc-chip${r.d === d ? " is-on" : ""}" data-dist="${d}" ${locked ? "disabled" : ""}>${d} cm</button>`).join("")}</div>`;
      const vol = `<p class="cc-q">${L("Volume of indicator in the tube", "Volumen de indicador en el tubo")}</p><div class="cc-steps">${[1, 2, 4].map(v => `<button type="button" class="cc-chip${r.vol === v ? " is-on" : ""}" data-vol="${v}" ${locked ? "disabled" : ""}>${v} cm³</button>`).join("")}</div>`;
      const steps = stepsFor(r);
      panel.innerHTML = `<h3 class="cc-h">${L("Run the tests", "Haz las pruebas")}</h3>
        <p class="cc-sub">${tube ? L("In the light a leaf photosynthesises and uses up carbon dioxide; in the dark it only respires and releases it. Hydrogencarbonate indicator shows the carbon dioxide level: purple is low, orange is normal air, yellow is high.", "Con luz una hoja hace la fotosíntesis y gasta dióxido de carbono; a oscuras solo respira y lo libera. El indicador de hidrogenocarbonato muestra el nivel de dióxido de carbono: morado es poco, naranja es aire normal, amarillo es mucho.") : L("Move the lamp nearer or further from an uncovered leaf. Does more light always mean the same colour? Test at least three distances.", "Acerca o aleja la lámpara de una hoja sin cubrir. ¿Más luz da siempre el mismo color? Prueba al menos tres distancias.")}</p>
        ${kinds}${opts}${vol}
        <div class="cc-steps et-steps">${steps.map((grp, i) => grp.map(s => `<button type="button" class="cc-btn${r.step > i ? " is-done" : ""}" data-act="${s[0]}" ${r.step === i && !r.busy && !r.done ? "" : "disabled"}>${s[1]}</button>`).join("")).join("")}</div>
        ${r.reading ? readBlock() : ""}<div class="cc-fb" role="status"></div>`;
      if (!r.painted) { r.painted = 1; B.reset(slot); B.lamp(tube ? "tubes" : "dist", r.d); B.lampOn(false); }
      const say = (m, good) => { const fb = panel.querySelector(".cc-fb"); fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      panel.querySelectorAll("[data-kind]").forEach(b => b.addEventListener("click", () => { st.runKind = b.dataset.kind; run = newRun(b.dataset.kind); sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-cover]").forEach(b => b.addEventListener("click", () => { r.cover = b.dataset.cover; r.painted = 0; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-dist]").forEach(b => b.addEventListener("click", () => { r.d = +b.dataset.dist; r.painted = 0; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-vol]").forEach(b => b.addEventListener("click", () => { r.vol = +b.dataset.vol; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b, say)));
      panel.querySelectorAll("[data-read]").forEach(b => b.addEventListener("click", () => readChoice(+b.dataset.read, b, say)));
    }
    function colourIdx(r) {
      let i = r.kind === "dist" ? { 10: 0, 30: 1, 50: 2, 70: 3 }[r.d] : { nocover: 0, foil: 4, muslin: 2, control: 2 }[r.cover];
      const leafy = !(r.kind === "tube" && r.cover === "control");
      if (leafy) {
        if (r.flags.some(f => f.k === "vol")) i += r.vol === 1 ? 1 : -1;
        if (r.flags.some(f => f.k === "big")) i += i < 2 ? -1 : i > 2 ? 1 : 0;
        if (r.flags.some(f => f.k === "dip")) i += 1;
        if (r.flags.some(f => f.k === "loose")) i += i < 2 ? 1 : i > 2 ? -1 : 0;
      }
      return clamp(i, 0, 4);
    }
    function act(a, el, say) {
      const r = run, slot = slotOf(r);
      if (a === "ind") { if (!safety(el, L("Goggles first: indicator can irritate eyes and the lamp gets hot.", "Primero las gafas: el indicador puede irritar los ojos y la lámpara se calienta."))) return;
        if (r.vol !== 2) r.flags.push({ k: "vol", t: L(`${r.vol} cm³ of indicator, not 2 cm³`, `${r.vol} cm³ de indicador, no 2 cm³`) });
        B.indicator(slot, r.vol); r.step = 1; sfx("pop"); renderRun(); say(L(`${r.vol} cm³ of orange indicator is in the tube (it matches normal air).`, `Hay ${r.vol} cm³ de indicador naranja en el tubo (coincide con el aire normal).`), true); return; }
      if (a === "noleaf") { r.step = 2; sfx("ok"); renderRun(); say(L("No leaf: this tube shows what the indicator does on its own.", "Sin hoja: este tubo muestra lo que hace el indicador por sí solo."), true); r.step = r.kind === "tube" ? 2 : 2; return; }
      if (a === "leaf" || a === "bigleaf" || a === "dipleaf") {
        if (a === "bigleaf") r.flags.push({ k: "big", t: L("a much bigger leaf than the others", "una hoja mucho más grande que las otras") });
        if (a === "dipleaf") r.flags.push({ k: "dip", t: L("leaf pushed into the indicator liquid", "hoja metida dentro del indicador") });
        B.leaf(slot, a === "bigleaf" ? 1.5 : 1, a === "dipleaf"); r.step = 2; sfx("ok"); renderRun();
        say(a === "leaf" ? L("A standard leaf rests above the indicator on gauze, so only gas reaches the liquid.", "Una hoja estándar descansa sobre la gasa encima del indicador, así solo el gas llega al líquido.") : a === "bigleaf" ? L("A bigger leaf has more cells, so it changes the gas levels faster: not a fair comparison.", "Una hoja más grande tiene más células y cambia los gases más rápido: no es una comparación justa.") : L("The leaf touches the liquid, which could change the indicator in other ways.", "La hoja toca el líquido, lo que podría cambiar el indicador de otras formas."), a === "leaf"); return; }
      if (a === "cov") { B.cover(slot, r.cover === "foil" ? "foil" : r.cover === "muslin" ? "muslin" : "none"); r.step = 3; sfx("ok"); renderRun(); say(r.cover === "foil" ? L("Foil blocks all the light: this leaf cannot photosynthesise.", "El aluminio bloquea toda la luz: esta hoja no puede hacer la fotosíntesis.") : r.cover === "muslin" ? L("Muslin lets some light through: dim light.", "La muselina deja pasar algo de luz: luz tenue.") : L("Nothing covers the tube, so the leaf gets the full light of the lamp.", "Nada cubre el tubo, así que la hoja recibe toda la luz de la lámpara."), true); return; }
      if (a === "seal" || a === "loose") { const loose = a === "loose"; if (loose) r.flags.push({ k: "loose", t: L("bung not pushed in tightly, so gas could escape or enter", "tapón sin apretar, así que el gas podía entrar o salir") }); B.seal(slot, !loose); r.step = r.kind === "tube" ? 4 : 3; sfx("ok"); renderRun(); say(loose ? L("A loose bung lets carbon dioxide leak out and room air in.", "Un tapón flojo deja escapar dióxido de carbono y entrar aire de la habitación.") : L("Sealed. Gases can only change because of what is inside the tube.", "Cerrado. Los gases solo pueden cambiar por lo que hay dentro del tubo."), !loose); return; }
      if (a === "wait") { r.busy = true; renderRun(); const idx = colourIdx(r); B.lampOn(true); B.gas(slot, r.kind === "tube" && r.cover === "foil", 1.2); let n = 0; const T = 24;
        say(L("Forty-five minutes pass (sped up)… watch the indicator.", "Pasan cuarenta y cinco minutos (acelerado)… observa el indicador."), true);
        runTimer = setInterval(() => { n++; const k = n / T; if (idx !== 2) { const pos = 2 + (idx - 2) * k, a0 = Math.floor(pos), a1 = Math.min(4, Math.ceil(pos)), c = pos - a0; B.colorMix(slot, SCALE[clamp(a0, 0, 4)], SCALE[clamp(a1, 0, 4)], clamp(c, 0, 1)); }
          if (n >= T) { clearInterval(runTimer); B.lampOn(false); B.gas(slot, false); B.color(slot, SCALE[idx], .3); r.busy = false; r.step = 5; r.reading = 1; sfx("ok"); renderRun(); say(L("Forty-five minutes are up. What colour is the indicator now?", "Han pasado cuarenta y cinco minutos. ¿De qué color está ahora el indicador?"), true); } }, reducedMs(TICK)); return; }
    }
    function readBlock() {
      const N = COLNAME();
      return `<p class="cc-q"><b>${L("What colour is the indicator?", "¿De qué color está el indicador?")}</b></p><div class="cc-steps">${N.map((c, i) => `<button type="button" class="cc-chip" data-read="${i}"><span style="display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:6px;vertical-align:middle;background:${hexs(SCALE[i])}"></span>${c}</button>`).join("")}</div>`;
    }
    function readChoice(i, el, say) {
      const r = run, idx = colourIdx(r);
      if (i !== idx) { shake(el); sfx("bad"); say(L("Look at the tube again and match the colour.", "Mira otra vez el tubo y relaciona el color."), false); return; }
      sfx("ok"); burstAt(el, "#f4d23a", 12); gain(6, el); finishRun(say, idx);
    }
    function finishRun(say, idx) {
      const r = run, N = CNAME(), CN = COLNAME(), slot = slotOf(r); r.done = true; r.reading = 0; const ok = !r.flags.length;
      const same = st.runs.filter(x => x.kind === r.kind && (r.kind === "tube" ? x.cover === r.cover : x.d === r.d)).length + 1, cname = CN[idx];
      const row = r.kind === "tube" ? { kind: "tube", cover: r.cover, rep: same, fair: ok, idx, res: cname } : { kind: "dist", d: r.d, rep: same, fair: ok, idx, res: cname };
      st.runs.push(row);
      sim.recordTrial({ exp: r.kind === "tube" ? L("Indicator tube", "Tubo con indicador") : L("Lamp distance", "Distancia de la lámpara"), cond: r.kind === "tube" ? N[r.cover] : `${r.d} cm`, rep: same, res: `${L("indicator", "indicador")}: ${cname}`, notes: ok ? L("fair test", "prueba justa") : r.flags.map(f => f.t).join("; ") });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses", st.lapses);
      B.burst(ok ? SCALE[idx] : 0xff8a3d, slot);
      let m;
      if (r.kind === "tube") m = r.cover === "nocover" ? L(`In bright light the leaf photosynthesised faster than it respired, so it used up carbon dioxide and the indicator is ${cname.toLowerCase()}.`, `Con mucha luz la hoja hizo la fotosíntesis más rápido de lo que respiró, así que gastó dióxido de carbono y el indicador está ${cname.toLowerCase()}.`)
        : r.cover === "foil" ? L(`Foil blocked the light, so there was no photosynthesis. The leaf kept respiring and released carbon dioxide, so the indicator is ${cname.toLowerCase()}.`, `El aluminio bloqueó la luz, así que no hubo fotosíntesis. La hoja siguió respirando y liberó dióxido de carbono, así que el indicador está ${cname.toLowerCase()}.`)
        : r.cover === "muslin" ? L(`Muslin gave dim light. The carbon dioxide used by photosynthesis was about the same as the carbon dioxide released by respiration, so there is no net change: ${cname.toLowerCase()}.`, `La muselina dio luz tenue. El dióxido de carbono usado en la fotosíntesis fue casi igual al liberado por la respiración, así que no hay cambio neto: ${cname.toLowerCase()}.`)
        : L("There is no leaf, so nothing changed the carbon dioxide level. The indicator stays orange: this is the control.", "No hay hoja, así que nada cambió el nivel de dióxido de carbono. El indicador sigue naranja: es el control.");
      else m = idx <= 1 ? L(`At ${r.d} cm the leaf gets lots of light, photosynthesis is fast and uses more carbon dioxide than respiration makes: ${cname.toLowerCase()}.`, `A ${r.d} cm la hoja recibe mucha luz, la fotosíntesis es rápida y gasta más dióxido de carbono del que produce la respiración: ${cname.toLowerCase()}.`)
        : idx === 2 ? L(`At ${r.d} cm photosynthesis and respiration are about balanced, so the carbon dioxide level does not change: ${cname.toLowerCase()}.`, `A ${r.d} cm fotosíntesis y respiración están casi equilibradas, así que el nivel de dióxido de carbono no cambia: ${cname.toLowerCase()}.`)
        : L(`At ${r.d} cm the light is weak, photosynthesis is slow and respiration makes more carbon dioxide than is used: ${cname.toLowerCase()}.`, `A ${r.d} cm la luz es débil, la fotosíntesis es lenta y la respiración produce más dióxido de carbono del que se gasta: ${cname.toLowerCase()}.`);
      if (!ok) m += L(` Method warning: ${r.flags.map(f => f.t).join(", ")}. This run is not a fair test and is not used in your conclusions.`, ` Aviso de método: ${r.flags.map(f => f.t).join(", ")}. Este ensayo no es una prueba justa y no se usa en tus conclusiones.`);
      renderRun(); say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (st.runs.length === 1) sim.award("do-first", L("First Reading", "Primera lectura"));
      if (coversDone().length === 4) sim.award("do-four", L("Four Tubes Tested", "Cuatro tubos probados"));
      if (distsDone().length >= 3) sim.award("do-lamp", L("Lamp Mover", "Mueve lámparas"));
      sim.saveState(); grid(); hud(); check(); againBtn();
    }
    function againBtn() {
      const again = document.createElement("div"); again.className = "cc-row"; again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Start another run", "Empezar otro ensayo")}</button>`;
      again.firstChild.addEventListener("click", () => { run = newRun(run.kind); renderRun(); }); panel.querySelector(".cc-fb").after(again);
      panel.querySelectorAll("[data-act],[data-kind],[data-cover],[data-dist],[data-vol],[data-read]").forEach(x => x.disabled = true);
    }

    /* ---- Graphs ---- */
    function axis(g, W, H, ml, mb, mt, mr, ylab) {
      g.fillStyle = "#10230f"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; g.font = "12px sans-serif"; g.textAlign = "right";
      const Y = k => H - mb - k / 4 * (H - mb - mt), names = COLNAME();
      for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(ml, Y(k)); g.lineTo(W - mr, Y(k)); g.stroke(); g.fillStyle = hexs(SCALE[k]); g.beginPath(); g.arc(14, Y(k), 6, 0, 6.3); g.fill(); g.fillStyle = "#d9f0c8"; g.fillText(names[k], ml - 6, Y(k) + 4); }
      g.strokeStyle = "#f2ffe8"; g.lineWidth = 2; g.beginPath(); g.moveTo(ml, mt); g.lineTo(ml, H - mb); g.lineTo(W - mr, H - mb); g.stroke();
      g.save(); g.fillStyle = "#f2ffe8"; g.font = "bold 13px sans-serif"; g.translate(10, (H - mb) / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText("", 0, 0); g.restore(); return Y;
    }
    function barGraph(cv, show) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 96, mb = 58, mt = 16, mr = 16; const Y = axis(g, W, H, ml, mb, mt, mr);
      const N = CNAME(), bw = (W - ml - mr) / 4;
      COVERS.forEach((c, i) => { const v = meanIdx(fairT().filter(r => r.cover === c)); const x = ml + i * bw + bw * .2; g.fillStyle = "#e7f6d9"; g.font = "12px sans-serif"; g.textAlign = "center"; g.fillText(N[c], x + bw * .3, H - mb + 18); if (!show || v == null) return; const y0 = Y(2), top = Math.min(Y(v), y0), hh = Math.max(4, Math.abs(Y(v) - y0)); g.fillStyle = hexs(SCALE[Math.round(v)]); g.fillRect(x, top, bw * .6, hh); g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(x, top, bw * .6, hh); });
      g.strokeStyle = "#ffffff"; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(ml, Y(2)); g.lineTo(W - mr, Y(2)); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#f2ffe8"; g.font = "bold 13px sans-serif"; g.textAlign = "center"; g.fillText(L("Tube set-up", "Montaje del tubo"), (W + ml) / 2, H - 8);
    }
    function lineGraph(cv, show) {
      const g = cv.getContext("2d"), W = cv.width, H = cv.height, ml = 96, mb = 58, mt = 16, mr = 24; const Y = axis(g, W, H, ml, mb, mt, mr); const X = d => ml + (d - 10) / 60 * (W - ml - mr - 20) + 10;
      g.fillStyle = "#e7f6d9"; g.font = "12px sans-serif"; g.textAlign = "center"; DISTS.forEach(d => g.fillText(String(d), X(d), H - mb + 18));
      g.fillStyle = "#f2ffe8"; g.font = "bold 13px sans-serif"; g.fillText(L("Distance of lamp (cm)", "Distancia de la lámpara (cm)"), (W + ml) / 2, H - 8);
      if (!show) return; const pts = DISTS.map(d => [d, meanIdx(fairD().filter(r => r.d === d))]).filter(p => p[1] != null);
      g.strokeStyle = "#ffd54a"; g.lineWidth = 3; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); pts.forEach(p => { g.fillStyle = hexs(SCALE[Math.round(p[1])]); g.beginPath(); g.arc(X(p[0]), Y(p[1]), 7, 0, 6.3); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); });
    }
    function renderGraph(keepMsg) {
      B.zone("whole");
      const haveT = coversDone().length === 4, haveD = distsDone().length >= 3;
      const ev = (key, qq, opts) => `<p class="cc-q">${qq}</p><div class="cc-steps">${opts.map(o => `<button type="button" class="cc-chip${st[key] && o[1] === "a" ? " is-on" : ""}" data-${key}="${o[1]}" ${st[key] ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>`;
      panel.innerHTML = `<h3 class="cc-h">${L("Graphs: tubes and lamp distance", "Gráficas: tubos y distancia de la lámpara")}</h3>
        <p class="cc-sub">${haveT && haveD ? L("Plot each graph from your fair runs. Colours run from purple (low carbon dioxide) to yellow (high).", "Dibuja cada gráfica con tus ensayos justos. Los colores van de morado (poco dióxido de carbono) a amarillo (mucho).") : L("Run fair tests for all four tubes and at least three lamp distances first.", "Haz antes pruebas justas con los cuatro tubos y al menos tres distancias de lámpara.")}</p>
        <div class="cc-steps"><button type="button" class="cc-chip${st.plot.tubes ? " is-on" : ""}" data-pd="tubes" ${haveT && !st.plot.tubes ? "" : "disabled"}>${L("Plot the four tubes", "Dibujar los cuatro tubos")}</button><button type="button" class="cc-chip${st.plot.dist ? " is-on" : ""}" data-pd="dist" ${haveD && !st.plot.dist ? "" : "disabled"}>${L("Plot lamp distance", "Dibujar distancia de lámpara")}</button></div>
        <canvas class="et-graph" data-g="t" width="640" height="300" aria-label="${L("Bar chart of indicator colour for the four tubes", "Gráfica de barras del color del indicador de los cuatro tubos")}"></canvas>
        <canvas class="et-graph" data-g="d" width="640" height="300" aria-label="${L("Line graph of indicator colour against lamp distance", "Gráfica de líneas del color del indicador según la distancia de la lámpara")}"></canvas>
        <p class="cc-q">${L("Which tube ended with the LOWEST carbon dioxide level?", "¿Qué tubo terminó con el nivel MÁS BAJO de dióxido de carbono?")}</p>
        <div class="cc-steps">${COVERS.map(m => `<button type="button" class="cc-chip${st.rank === m ? " is-on" : ""}" data-rk="${m}" ${st.rank ? "disabled" : ""}>${CNAME()[m]}</button>`).join("")}</div>
        ${ev("ev1", L("Evaluate: what did the no-leaf tube show?", "Evalúa: ¿qué mostró el tubo sin hoja?"), [[L("That the indicator does not change colour by itself, so the leaves caused the other changes", "Que el indicador no cambia de color por sí solo, así que las hojas causaron los otros cambios"), "a"], [L("That the lamp makes the indicator turn yellow whenever it is switched on for a while", "Que la lámpara vuelve amarillo el indicador siempre que se enciende un rato"), "b"], [L("That the gauze alone takes in carbon dioxide from the air inside the tube", "Que la gasa por sí sola toma dióxido de carbono del aire del tubo"), "c"], [L("That all the leaf tubes must have had the same amount of light on them", "Que todos los tubos con hoja debieron recibir la misma cantidad de luz"), "d"]])}
        ${ev("ev2", L("Why did the leaf in foil turn the indicator yellow?", "¿Por qué la hoja con aluminio volvió amarillo el indicador?"), [[L("No light, so no photosynthesis, but respiration still released carbon dioxide", "Sin luz no hay fotosíntesis, pero la respiración seguía liberando dióxido de carbono"), "a"], [L("The foil gave off carbon dioxide as the lamp warmed it up during the test", "El aluminio desprendió dióxido de carbono al calentarse con la lámpara durante la prueba"), "b"], [L("The leaf stopped respiring in the dark and so produced more oxygen instead", "La hoja dejó de respirar a oscuras y produjo más oxígeno en su lugar"), "c"], [L("The foil absorbed the oxygen, which made the carbon dioxide level appear to rise", "El aluminio absorbió el oxígeno, lo que hizo parecer que subía el dióxido de carbono"), "d"]])}
        ${ev("ev3", L("The muslin tube stayed orange. What does that mean?", "El tubo con muselina siguió naranja. ¿Qué significa?"), [[L("Photosynthesis and respiration were roughly balanced, so there was no net change", "Fotosíntesis y respiración estaban casi equilibradas, así que no hubo cambio neto"), "a"], [L("The muslin stopped the leaf from respiring, so no carbon dioxide was made at all", "La muselina impidió que la hoja respirara, así que no se produjo dióxido de carbono"), "b"], [L("The muslin stopped any light reaching the leaf, so photosynthesis stopped completely", "La muselina impidió que llegara luz a la hoja, así que la fotosíntesis se detuvo del todo"), "c"], [L("The indicator is damaged by muslin, so its colour can no longer change", "El indicador se estropea con la muselina, así que su color ya no puede cambiar")  , "d"]])}
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb");
      barGraph(panel.querySelector("[data-g=t]"), st.plot.tubes); lineGraph(panel.querySelector("[data-g=d]"), st.plot.dist);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plot[b.dataset.pd] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderGraph(); hud(); check(); }));
      panel.querySelectorAll("[data-rk]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.rk === "nocover") { st.rank = "nocover"; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes. The uncovered leaf photosynthesised in bright light and used up carbon dioxide, so its indicator is the most purple.", "Sí. La hoja descubierta hizo la fotosíntesis con mucha luz y gastó dióxido de carbono, así que su indicador es el más morado.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Look for the bar closest to purple on your graph.", "Busca la barra más cercana al morado en tu gráfica."); }
      }));
      const wireEv = (key, msg, hint) => panel.querySelectorAll(`[data-${key}]`).forEach(b => b.addEventListener("click", () => {
        if (b.dataset[key] === "a") { st[key] = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(msg); hud(); check(); } else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = hint; }
      }));
      wireEv("ev1", L("Yes: the no-leaf tube is the control. Its colour did not change, so the lamp, gauze and tube do not change the indicator, and the leaves caused the other changes.", "Sí: el tubo sin hoja es el control. Su color no cambió, así que la lámpara, la gasa y el tubo no cambian el indicador y las hojas causaron los otros cambios."), L("Think about what changes between the no-leaf tube and the others.", "Piensa qué cambia entre el tubo sin hoja y los demás."));
      wireEv("ev2", L("Yes: with no light, photosynthesis stops. Respiration carries on all the time, so carbon dioxide builds up and turns the indicator yellow.", "Sí: sin luz, la fotosíntesis se detiene. La respiración continúa todo el tiempo, así que el dióxido de carbono se acumula y vuelve amarillo el indicador."), L("Which process needs light, and which one carries on without it?", "¿Qué proceso necesita luz y cuál continúa sin ella?"));
      wireEv("ev3", L("Yes: dim light gives some photosynthesis. The carbon dioxide it uses equals the carbon dioxide from respiration, so the level, and the colour, stay the same.", "Sí: la luz tenue da algo de fotosíntesis. El dióxido de carbono que usa es igual al de la respiración, así que el nivel y el color se mantienen."), L("Muslin lets some light through. What happens to the two processes?", "La muselina deja pasar algo de luz. ¿Qué ocurre con los dos procesos?"));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("Which word equation correctly shows photosynthesis?", "¿Qué ecuación en palabras muestra correctamente la fotosíntesis?"), o: [L("carbon dioxide + water → glucose + oxygen (using light)", "dióxido de carbono + agua → glucosa + oxígeno (con luz)"), L("glucose + oxygen → carbon dioxide + water (+ energy released)", "glucosa + oxígeno → dióxido de carbono + agua (+ energía liberada)"), L("glucose + carbon dioxide → oxygen + water (using light energy)", "glucosa + dióxido de carbono → oxígeno + agua (con energía de la luz)"), L("oxygen + water → glucose + carbon dioxide (+ energy taken in)", "oxígeno + agua → glucosa + dióxido de carbono (+ energía absorbida)")], a: 0, e: L("Photosynthesis uses carbon dioxide and water, with light energy, to make glucose and oxygen.", "La fotosíntesis usa dióxido de carbono y agua, con energía de la luz, para fabricar glucosa y oxígeno.") },
      { q: L("Hydrogencarbonate indicator is placed in a tube with a leaf in bright light. The carbon dioxide level falls. What colour does the indicator turn?", "El indicador de hidrogenocarbonato se pone en un tubo con una hoja a plena luz. El nivel de dióxido de carbono baja. ¿De qué color se vuelve el indicador?"), o: [L("Purple", "Morado"), L("Yellow", "Amarillo"), L("Blue-black", "Azul-negro"), L("Colourless", "Incoloro")], a: 0, e: L("Less carbon dioxide makes the indicator purple; more makes it yellow.", "Menos dióxido de carbono vuelve el indicador morado; más lo vuelve amarillo.") },
      { q: L("A leaf in a tube wrapped in foil is placed under a bright lamp. Which process is taking place in the leaf?", "Una hoja en un tubo envuelto en aluminio se coloca bajo una lámpara potente. ¿Qué proceso ocurre en la hoja?"), o: [L("Respiration only", "Solo respiración"), L("Photosynthesis only", "Solo fotosíntesis"), L("Photosynthesis faster than respiration", "Fotosíntesis más rápida que respiración"), L("Neither process, because the leaf is dormant", "Ningún proceso, porque la hoja está inactiva")], a: 0, e: L("Foil blocks the light, so photosynthesis cannot happen. Respiration happens in all living cells all the time.", "El aluminio bloquea la luz, así que no puede haber fotosíntesis. La respiración ocurre en todas las células vivas todo el tiempo.") },
      { q: L("In the no-leaf control tube the indicator turned yellow. What is the most likely conclusion?", "En el tubo control sin hoja el indicador se volvió amarillo. ¿Cuál es la conclusión más probable?"), o: [L("Another source of carbon dioxide affected the tube, so the results are unreliable", "Otra fuente de dióxido de carbono afectó al tubo, así que los resultados no son fiables"), L("The lamp has made the control tube photosynthesise faster than all the leaf tubes", "La lámpara ha hecho que el tubo control haga la fotosíntesis más rápido que todos los tubos con hoja"), L("The control tube has proved that leaves always release carbon dioxide when they respire", "El tubo control ha demostrado que las hojas siempre liberan dióxido de carbono al respirar"), L("The control tube worked perfectly and the indicator is behaving exactly as expected", "El tubo control funcionó perfectamente y el indicador se comporta exactamente como se espera")], a: 0, e: L("With no leaf the colour should not change. If it did, something else (such as a leak) affected it, so the experiment was not fair.", "Sin hoja el color no debería cambiar. Si cambió, algo más (como una fuga) lo afectó, así que el experimento no fue justo.") },
      { q: L("A leaf in muslin leaves the indicator orange. What name is given to the light level at which photosynthesis equals respiration?", "Una hoja en muselina deja el indicador naranja. ¿Qué nombre recibe el nivel de luz en el que la fotosíntesis es igual a la respiración?"), o: [L("The compensation point", "El punto de compensación"), L("The saturation point", "El punto de saturación"), L("The limiting factor", "El factor limitante"), L("The osmotic balance", "El equilibrio osmótico")], a: 0, e: L("At the compensation point the carbon dioxide used equals the carbon dioxide released, so there is no net gas exchange.", "En el punto de compensación el dióxido de carbono usado es igual al liberado, así que no hay intercambio neto de gases.") },
      { q: L("Which two variables should be kept the same in this experiment?", "¿Qué dos variables deben mantenerse iguales en este experimento?"), o: [L("The size of the leaf and the volume of indicator", "El tamaño de la hoja y el volumen de indicador"), L("The cover on the tube and the colour of the indicator", "La cubierta del tubo y el color del indicador"), L("The colour of the indicator and the distance of the lamp", "El color del indicador y la distancia de la lámpara"), L("The carbon dioxide level and the volume of indicator", "El nivel de dióxido de carbono y el volumen de indicador")], a: 0, e: L("The cover or lamp distance is the independent variable and the colour is the dependent variable. Leaf size and indicator volume are controls.", "La cubierta o la distancia de la lámpara es la variable independiente y el color la dependiente. El tamaño de la hoja y el volumen de indicador son controles.") },
      { q: L("The lamp is moved closer to an uncovered leaf. What is the expected change in the indicator?", "La lámpara se acerca a una hoja sin cubrir. ¿Qué cambio se espera en el indicador?"), o: [L("It becomes more purple, because more light makes photosynthesis faster", "Se vuelve más morado, porque más luz hace la fotosíntesis más rápida"), L("It becomes more yellow, because more light makes respiration faster", "Se vuelve más amarillo, porque más luz hace la respiración más rápida"), L("It stays the same colour, because light does not affect gas exchange", "Sigue del mismo color, porque la luz no afecta al intercambio de gases"), L("It becomes colourless, because the extra heat destroys the indicator", "Se queda incoloro, porque el calor extra destruye el indicador")], a: 0, e: L("More light speeds up photosynthesis, so more carbon dioxide is used and the indicator turns more purple.", "Más luz acelera la fotosíntesis, así que se gasta más dióxido de carbono y el indicador se vuelve más morado.") },
      { q: L("Why is the leaf rested on a gauze platform above the indicator instead of in it?", "¿Por qué se apoya la hoja en una rejilla de gasa sobre el indicador y no dentro de él?"), o: [L("So that only the gases from the leaf reach the indicator", "Para que solo los gases de la hoja lleguen al indicador"), L("So that the leaf gets enough water to carry on photosynthesising", "Para que la hoja reciba suficiente agua y siga haciendo la fotosíntesis"), L("So that the indicator can be seen clearly through the leaf", "Para que el indicador se vea con claridad a través de la hoja"), L("So that the leaf does not get too hot from the lamp", "Para que la hoja no se caliente demasiado con la lámpara")], a: 0, e: L("If the leaf touched the liquid it could change the indicator in other ways. The gauze lets only gas reach it.", "Si la hoja tocara el líquido podría cambiar el indicador de otras formas. La gasa deja que solo llegue gas.") },
      { q: L("A potted plant is left in a dark cupboard overnight. Which gas does it release?", "Una planta en maceta se deja toda la noche en un armario oscuro. ¿Qué gas libera?"), o: [L("Carbon dioxide, from respiration", "Dióxido de carbono, de la respiración"), L("Oxygen, from photosynthesis", "Oxígeno, de la fotosíntesis"), L("Nitrogen, from the soil", "Nitrógeno, del suelo"), L("No gas, because plants stop living in the dark", "Ningún gas, porque las plantas dejan de vivir a oscuras")], a: 0, e: L("In the dark there is no photosynthesis, but respiration goes on all the time and releases carbon dioxide.", "A oscuras no hay fotosíntesis, pero la respiración continúa todo el tiempo y libera dióxido de carbono.") },
      { q: L("Which statement best describes net gas exchange in a leaf?", "¿Qué afirmación describe mejor el intercambio neto de gases de una hoja?"), o: [L("The overall difference between the gases made and used by photosynthesis and respiration", "La diferencia global entre los gases producidos y usados por fotosíntesis y respiración"), L("The total amount of oxygen that the leaf releases into the air each day", "La cantidad total de oxígeno que la hoja libera al aire cada día"), L("The speed at which gases diffuse through the stomata when they are open", "La velocidad a la que los gases se difunden por los estomas cuando están abiertos"), L("The volume of gas that the lamp pushes through the leaf as it warms", "El volumen de gas que la lámpara empuja a través de la hoja al calentarla")], a: 0, e: L("Net gas exchange is the balance of everything made and used: in bright light a leaf takes in carbon dioxide overall; in the dark it gives it out.", "El intercambio neto es el balance de todo lo producido y usado: con mucha luz una hoja toma dióxido de carbono en total; a oscuras lo libera.") },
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
      const all = coversDone().length === 4 && distsDone().length >= 3 && st.plot.tubes && st.plot.dist && st.rank && st.ev1 && st.ev2 && st.ev3;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#d9f0c8">${L("The bonus game unlocks when you have fair results for all 4 tubes and 3 lamp distances, both graphs and the three evaluation questions.", "El juego extra se desbloquea con resultados justos de los 4 tubos y 3 distancias de lámpara, las dos gráficas y las tres preguntas de evaluación.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🍃</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You have fair results for four indicator tubes and three lamp distances, both graphs and the evaluation. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Tienes resultados justos de cuatro tubos con indicador y tres distancias de lámpara, las dos gráficas y la evaluación. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Gas Exchange Expert", "Experto en intercambio de gases")); burstAt(fin.firstElementChild, "#f4d23a", 26); }
      sim.setScienceMethod({
        observation: L("Leaves are full of living cells with air spaces between them, and the amount of light a leaf receives changes in nature, so the gases it takes in and gives out could change too.", "Las hojas están llenas de células vivas con espacios de aire entre ellas y la cantidad de luz que recibe una hoja cambia en la naturaleza, así que los gases que toma y libera también podrían cambiar."),
        question: L("How does the amount of light change the net gas exchange of a leaf, shown by the carbon dioxide level in the tube?", "¿Cómo cambia la cantidad de luz el intercambio neto de gases de una hoja, mostrado por el nivel de dióxido de carbono del tubo?"),
        hypothesis: L("If a leaf gets more light, then it will take in more carbon dioxide overall (indicator more purple), because photosynthesis speeds up; in the dark it will release carbon dioxide (indicator yellow), because only respiration happens.", "Si una hoja recibe más luz, entonces tomará más dióxido de carbono en total (indicador más morado), porque la fotosíntesis se acelera; a oscuras liberará dióxido de carbono (indicador amarillo), porque solo ocurre la respiración."),
        variables: L("Independent = amount of light (foil, muslin, no cover, or lamp distance). Dependent = colour of the indicator after 45 minutes. Controlled = volume of indicator, size and type of leaf, sealed tubes, time under the lamp. A tube with no leaf is the control.", "Independiente = cantidad de luz (aluminio, muselina, sin cubrir o distancia de la lámpara). Dependiente = color del indicador tras 45 minutos. Controladas = volumen de indicador, tamaño y tipo de hoja, tubos cerrados, tiempo bajo la lámpara. Un tubo sin hoja es el control."),
        results: L("See the results table and the Investigation Record: the indicator colour for each tube set-up and for each lamp distance, with a note of whether each run was a fair test.", "Ver la tabla de resultados y el Registro: el color del indicador de cada montaje de tubo y de cada distancia de la lámpara, con una nota de si cada ensayo fue justo."),
        analysis: L("The uncovered leaf turned the indicator purple, the foil leaf turned it yellow, and the muslin leaf and the no-leaf control stayed orange. A closer lamp gave a purpler indicator and a more distant lamp a more yellow one.", "La hoja descubierta volvió morado el indicador, la de aluminio lo volvió amarillo y la de muselina y el control sin hoja siguieron naranjas. Una lámpara más cercana dio un indicador más morado y una más lejana uno más amarillo."),
        conclusion: L("More light means faster photosynthesis, so a leaf takes in carbon dioxide overall; with no light it only respires and gives carbon dioxide out; at one light level the two balance. The hypothesis was supported.", "Más luz significa fotosíntesis más rápida, así que la hoja toma dióxido de carbono en total; sin luz solo respira y libera dióxido de carbono; con un nivel de luz ambos se equilibran. La hipótesis se apoyó."),
        reflection: L("Using leaves of the same size, sealing the tubes and repeating each test make the evidence more reliable. A colorimeter or data logger would measure the carbon dioxide level more objectively than judging colour by eye.", "Usar hojas del mismo tamaño, cerrar los tubos y repetir cada prueba hace la evidencia más fiable. Un colorímetro o un registrador de datos mediría el nivel de dióxido de carbono de forma más objetiva que juzgar el color a ojo."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }

    hud(); grid(); render(); check();
  },
};

function reducedMs(ms) { return document.documentElement.getAttribute("data-reduced-motion") === "on" ? 40 : ms; }

function BONUS() {
  return [
    { q: L("Which colour shows LOW carbon dioxide in hydrogencarbonate indicator?", "¿Qué color muestra POCO dióxido de carbono en el indicador de hidrogenocarbonato?"), options: [L("Purple", "Morado"), L("Yellow", "Amarillo"), L("Orange", "Naranja")], answer: 0, hook: L("Purple = low CO2, yellow = high CO2.", "Morado = poco CO2, amarillo = mucho CO2.") },
    { q: L("A leaf wrapped in foil cannot...", "Una hoja envuelta en aluminio no puede..."), options: [L("photosynthesise", "hacer la fotosíntesis"), L("respire", "respirar"), L("be alive", "estar viva")], answer: 0, hook: L("No light, no photosynthesis. Respiration carries on.", "Sin luz no hay fotosíntesis. La respiración continúa.") },
    { q: L("Which process happens in leaf cells all day and all night?", "¿Qué proceso ocurre en las células de la hoja de día y de noche?"), options: [L("Respiration", "Respiración"), L("Photosynthesis", "Fotosíntesis"), L("Evaporation", "Evaporación")], answer: 0, hook: L("All living cells respire all the time.", "Todas las células vivas respiran todo el tiempo.") },
    { q: L("Why is a tube with no leaf included?", "¿Por qué se incluye un tubo sin hoja?"), options: [L("As a control", "Como control"), L("To add CO2", "Para añadir CO2"), L("To measure heat", "Para medir calor")], answer: 0, hook: L("It shows the indicator does not change on its own.", "Muestra que el indicador no cambia por sí solo.") },
    { q: L("The lamp moves closer to a leaf. The indicator becomes...", "La lámpara se acerca a una hoja. El indicador se vuelve..."), options: [L("more purple", "más morado"), L("more yellow", "más amarillo"), L("colourless", "incoloro")], answer: 0, hook: L("More light, faster photosynthesis, more CO2 used.", "Más luz, fotosíntesis más rápida, se gasta más CO2.") },
    { q: L("Photosynthesis and respiration are balanced. The indicator is...", "Fotosíntesis y respiración están equilibradas. El indicador está..."), options: [L("orange", "naranja"), L("purple", "morado"), L("yellow", "amarillo")], answer: 0, hook: L("No net change in carbon dioxide.", "Sin cambio neto en el dióxido de carbono.") },
    { type: "order", topic: L("The indicator tube method", "El método del tubo con indicador"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Pour 2 cm³ of indicator into the tube", "Verter 2 cm³ de indicador en el tubo"), L("Rest a leaf on gauze above it", "Apoyar una hoja sobre gasa encima"), L("Push the bung in tightly", "Meter el tapón bien apretado"), L("Wait 45 minutes under the lamp and read the colour", "Esperar 45 minutos bajo la lámpara y leer el color")], hook: L("Indicator, leaf on gauze, seal, then wait.", "Indicador, hoja sobre gasa, cerrar y esperar.") },
    { type: "match", topic: L("Match the idea", "Relaciona la idea"), q: L("What goes with {a}?", "¿Qué va con {a}?"), pairs: [[L("foil tube", "tubo con aluminio"), L("yellow: only respiration", "amarillo: solo respiración")], [L("uncovered leaf", "hoja sin cubrir"), L("purple: photosynthesis wins", "morado: gana la fotosíntesis")], [L("muslin tube", "tubo con muselina"), L("orange: balanced", "naranja: equilibrado")], [L("no leaf", "sin hoja"), L("the control", "el control")]], hook: L("Light level decides who wins: photosynthesis or respiration.", "El nivel de luz decide quién gana: fotosíntesis o respiración.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
