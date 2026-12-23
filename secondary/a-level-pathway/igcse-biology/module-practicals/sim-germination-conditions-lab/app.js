/* Core Practical 11: Germination Conditions Lab (Pearson Edexcel IGCSE Biology, Paper 2: reproduction in plants, seed germination).
   A 3D kitchen-garden classroom. The student sets up a boiling tube of cress seeds on cotton wool, changes ONE condition (water, temperature,
   oxygen, light) and lets five days pass, counting the seeds that germinate. Results are decided here; bench.js displays them.
   Timers use setInterval, never rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=37";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=29";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench } from "./bench.js?v=3";

const RANKS = [[0, () => L("Seed Sitter", "Cuidador de semillas")], [120, () => L("Young Gardener", "Joven jardinero")], [300, () => L("Germination Expert", "Experto en germinación")], [520, () => L("Head Grower", "Jefe de cultivo")]];
const MAXXP = 900, TICK = 150, DAYS = 5, SEEDS = 10;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();
/* final counts of seeds (out of 10) for each condition; the repeat number picks a slightly different count */
const NOISE = {
  ref: [9, 8, 9, 10, 9], warm: [9, 10, 9, 9, 10], cold: [0, 0, 1, 0, 0], hot: [0, 0, 0, 0, 0], dry: [0, 0, 0, 0, 0], boiled: [0, 1, 0, 0, 0], dark: [9, 9, 8, 10, 9],
};
/* lv: [name, speed multiplier, noise table, 3D condition] */
const FACT = () => ({
  water: { n: L("Water", "Agua"), lv: [[L("Dry cotton wool (no water)", "Algodón seco (sin agua)"), 1, "dry", { water: 0 }], [L("Damp cotton wool", "Algodón húmedo"), 1, "ref", { water: 1 }]] },
  temp: { n: L("Temperature", "Temperatura"), lv: [[L("Fridge (4 °C)", "Nevera (4 °C)"), 1, "cold", { temp: 0 }], [L("Room (20 °C)", "Ambiente (20 °C)"), 1, "ref", { temp: 1 }], [L("Warm cabinet (30 °C)", "Armario cálido (30 °C)"), 1.5, "warm", { temp: 2 }], [L("Hot cabinet (50 °C)", "Armario caliente (50 °C)"), 1, "hot", { temp: 3 }]] },
  oxy: { n: L("Oxygen", "Oxígeno"), lv: [[L("Ordinary water (air dissolved in it)", "Agua normal (con aire disuelto)"), 1, "ref", { oxy: 0 }], [L("Boiled water with an oil layer (no oxygen)", "Agua hervida con capa de aceite (sin oxígeno)"), 1, "boiled", { oxy: 1 }]] },
  light: { n: L("Light", "Luz"), lv: [[L("Tube in the light", "Tubo con luz"), 1, "ref", { dark: 0 }], [L("Tube wrapped in foil (dark)", "Tubo envuelto en papel de aluminio (oscuro)"), 1, "dark", { dark: 1 }]] },
});
const FKEYS = ["water", "temp", "oxy", "light"];
const BASE_COND = { water: 1, oxy: 0, temp: 1, dark: 0 };
/* seeds germinated by day d (1-5) given the final count n and a speed multiplier */
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const countAt = (n, spd, d) => Math.round(n * smooth((d * spd - .8) / 3.4));
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const reducedMs = ms => document.documentElement.getAttribute("data-reduced-motion") === "on" ? 700 : ms;

const TERMS = [
  ["navybean", L("Water wakes the seed up", "El agua despierta a la semilla"), L("A dry seed takes in water first. The water switches on the enzymes that break down the food store so the embryo can grow.", "Una semilla seca absorbe agua primero. El agua activa las enzimas que descomponen la reserva de alimento para que crezca el embrión.")],
  ["broadbean", L("Oxygen is needed for respiration", "Se necesita oxígeno para respirar"), L("The growing seedling respires aerobically. This needs oxygen and releases the energy for growth, so a seed under water with no oxygen cannot germinate.", "La plántula en crecimiento respira de forma aeróbica. Esto necesita oxígeno y libera la energía para crecer, así que una semilla bajo agua sin oxígeno no germina.")],
  ["navybean", L("Warmth matters: enzymes", "El calor importa: enzimas"), L("Enzymes work slowly when it is cold and are destroyed when it is too hot. Seeds germinate best at a suitable, warm temperature.", "Las enzimas funcionan despacio con frío y se destruyen con mucho calor. Las semillas germinan mejor a una temperatura cálida adecuada.")],
];
const NOTICE = [
  { p: "navybean", x: .105, y: .51, t: () => L("The first seed, before germination. It holds a food store and a tiny embryo, and it is dry and hard.", "La primera semilla, antes de germinar. Tiene una reserva de alimento y un embrión diminuto, y está seca y dura.") },
  { p: "navybean", x: .233, y: .535, t: () => L("This is the radicle (the young root). It is the very first thing to push out through the seed coat. A seed counts as germinated when you can see it.", "Esta es la radícula (la raíz joven). Es lo primero que sale por la cubierta de la semilla. Una semilla cuenta como germinada cuando se ve.") },
  { p: "navybean", x: .89, y: .15, t: () => L("Only much later do green leaves open. Until then the seedling lives off the food in the seed, so it does not need light to germinate.", "Solo mucho después se abren hojas verdes. Hasta entonces la plántula vive del alimento de la semilla, así que no necesita luz para germinar.") },
  { p: "broadbean", x: .52, y: .59, t: () => L("The old seed is still here, shrinking as its food store is used up.", "La semilla vieja sigue ahí y se encoge a medida que gasta su reserva de alimento.") },
  { p: "broadbean", x: .45, y: .8, t: () => L("A mass of roots in damp paper. The paper must stay damp the whole time for the seedling to keep taking in water.", "Una masa de raíces en papel húmedo. El papel debe mantenerse húmedo todo el tiempo para que la plántula siga absorbiendo agua.") },
  { p: "broadbean", x: .44, y: .1, t: () => L("Green leaves have opened. The seedling can now make its own food by photosynthesis, which does need light.", "Se han abierto hojas verdes. La plántula ya puede fabricar su alimento por fotosíntesis, que sí necesita luz.") },
];

let bench = null, runTimer = null;

const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Meet the key ideas. Tap each card to reveal how it works.", "Conoce las ideas clave. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: this is a REAL bean growing from seed to seedling. Tap the radicle, the first root to come out.", "Comprueba en la foto: es una alubia REAL creciendo de semilla a plántula. Toca la radícula, la primera raíz que sale.")}</b>
        <div class="ft-apple"><div class="cc-photo" style="max-width:480px"><img src="${img("navybean")}" alt="${L("A navy bean shown in six stages from a dry seed to a seedling with green leaves and a root system", "Una alubia mostrada en seis etapas, de semilla seca a plántula con hojas verdes y raíces")}">
          ${[[.233, .535, "1"], [.105, .51, "2"], [.89, .15, "3"]].map(p => `<button type="button" class="cc-pin" data-s="${p[2]}" style="left:${p[0] * 100}%;top:${p[1] * 100}%" aria-label="${p[2]}">${p[2]}</button>`).join("")}</div>
          <p class="et-fb cc-note" role="status" aria-live="polite">${L("Tap pin 1, 2 or 3.", "Toca el punto 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["navybean", "broadbean"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#f4d23a", 10); sfx("tick"); }));
    const fb = host.querySelector(".et-fb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      if (b.dataset.s === "1") { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! That small white tip is the radicle. When it breaks through the seed coat, the seed has germinated.", "¡Sí! Esa pequeña punta blanca es la radícula. Cuando rompe la cubierta de la semilla, la semilla ha germinado."); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = b.dataset.s === "2" ? L("That is the dry seed before germination. Look for the small white root that has just come out.", "Esa es la semilla seca antes de germinar. Busca la pequeña raíz blanca que acaba de salir.") : L("Those are the green leaves, which open much later. Look for the very first root.", "Esas son las hojas verdes, que se abren mucho después. Busca la primera raíz."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt, w) => `<div><div class="cc-photo" style="max-width:${w}px"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observa")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Two REAL photos: a bean growing from seed to seedling, and a seedling in a classroom jar. Tap every pin. Nothing here is marked.", "Dos fotos REALES: una alubia creciendo de semilla a plántula y una plántula en un frasco de clase. Toca cada punto. Aquí nada se califica.")}</p>
      <div class="cc-obs">${fig("navybean", L("A navy bean in six stages from a dry seed to a seedling", "Una alubia en seis etapas, de semilla seca a plántula"), 460)}${fig("broadbean", L("A broad bean seedling in a glass jar with roots in damp paper", "Una plántula de haba en un frasco de vidrio con raíces en papel húmedo"), 300)}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["navybean", "broadbean"])}</p>`;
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
        <div class="cc-cams"><button type="button" data-cam="tube">${L("The tube", "El tubo")}</button><button type="button" data-cam="fridge">${L("Fridge", "Nevera")}</button><button type="button" data-cam="whole">${L("Whole classroom", "Toda el aula")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para orbitar, rueda para acercar.")}</span></div></div>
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
    const tempDone = () => levelsDone("temp") >= 3;
    const otherKeys = () => ["water", "oxy", "light"].filter(k => levelsDone(k) >= 2);
    const otherDone = () => otherKeys().length >= 2;
    const ALLTABS = ["plan", "run", "graph", "exam"];
    const examScore = () => Object.values(st.exam).filter(v => v.ok).length;
    const VARS = [
      ["ivs", L("The one condition you change on purpose (for example the temperature)", "La única condición que cambias a propósito (por ejemplo la temperatura)"), "iv"], ["dvc", L("The number of seeds that have germinated after the same number of days", "El número de semillas que han germinado tras el mismo número de días"), "dv"],
      ["cvt", L("The number of days every tube is left for", "El número de días que se deja cada tubo"), "cv"], ["cvs", L("The same type, size and number of seeds in every tube", "El mismo tipo, tamaño y número de semillas en cada tubo"), "cv"],
      ["cvf", L("The other conditions: the amount of water, the oxygen, the light and the temperature (except the one being tested)", "Las demás condiciones: la cantidad de agua, el oxígeno, la luz y la temperatura (salvo la que se prueba)"), "cv"], ["cvr", L("The percentage of seeds that germinated, worked out from the count", "El porcentaje de semillas que germinaron, calculado a partir del recuento"), "dv"]];
    function starsFor(t) {
      if (t === "plan") return Math.min(3, (VARS.every(v => st.plan[v[0]]) ? 1 : 0) + (st.plan.safe ? 1 : 0) + (st.plan.meth ? 1 : 0));
      if (t === "run") return (fair().length >= 1 ? 1 : 0) + (tempDone() ? 1 : 0) + (otherDone() ? 1 : 0);
      if (t === "graph") return (st.plot.temp && st.plot.other ? 1 : 0) + (st.rank ? 1 : 0) + (st.ev1 && st.ev2 && st.ev3 ? 1 : 0);
      const e = examScore(); return e >= 10 ? 3 : e >= 8 ? 2 : e >= 5 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    const TABNAME = { plan: [L("Plan", "Plan"), L("Variables and method", "Variables y método")], run: [L("Run the tests", "Haz las pruebas"), L("Set up and count", "Monta y cuenta")], graph: [L("Graphs", "Gráficas"), L("Plot and evaluate", "Dibuja y evalúa")], exam: [L("Exam room", "Sala de examen"), L("Exam-style questions", "Preguntas tipo examen")] };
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
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3>${rows.length ? `<div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Condition tested", "Condición probada")}</th><th>${L("Level", "Nivel")}</th><th>${L("Day 3 (of 10)", "Día 3 (de 10)")}</th><th>${L("Day 5 (of 10)", "Día 5 (de 10)")}</th><th>${L("% germinated", "% germinadas")}</th><th>${L("Fair?", "¿Justa?")}</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td>${F()[r.f].n}</td><td>${F()[r.f].lv[r.lv][0]}</td><td>${r.d3}</td><td>${r.n}</td><td>${r.pct}%</td><td><b class="${r.fair ? "y" : "n"}">${r.fair ? "✓" : "✗"}</b></td></tr>`).join("")}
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
        <p class="cc-q">${L("Method: how do you decide that a seed has germinated?", "Método: ¿cómo decides que una semilla ha germinado?")}</p>${quick("meth", [L("The radicle (young root) has broken through the seed coat and can be seen", "La radícula (raíz joven) ha roto la cubierta de la semilla y se puede ver"), L("The seed has swollen up and is bigger than the other seeds in the same tube", "La semilla se ha hinchado y es más grande que las otras semillas del mismo tubo"), L("The seed coat has turned a darker colour after several days on the wet cotton wool", "La cubierta de la semilla se ha oscurecido tras varios días sobre el algodón mojado"), L("The first green leaves have opened and the seedling has started to make food", "Se han abierto las primeras hojas verdes y la plántula ha empezado a fabricar alimento")], 0, L("Swelling only shows that water has been taken in. Germination has happened when the radicle emerges.", "Hincharse solo muestra que entró agua. La germinación ha ocurrido cuando sale la radícula."))}
        <p class="cc-q">${L("Safety: for the tube with no oxygen, which is the sensible precaution?", "Seguridad: para el tubo sin oxígeno, ¿cuál es la precaución sensata?")}</p>${quick("safe", [L("Wear goggles, let the boiled water cool before adding the seeds and pour a layer of oil on top so air cannot dissolve back in", "Ponerse gafas, dejar enfriar el agua hervida antes de echar las semillas y verter una capa de aceite encima para que no se disuelva aire"), L("Pour the boiled water straight onto the seeds while it is hot so the seeds are sterile before they start to grow", "Verter el agua hervida directamente sobre las semillas mientras está caliente para que estén estériles antes de crecer"), L("Stir the water with a glass rod after boiling so that plenty of fresh air gets mixed in with the water again", "Remover el agua con una varilla de vidrio tras hervirla para que se mezcle de nuevo mucho aire fresco con el agua"), L("Leave the boiling water in an open beaker on the bench and carry it to the tubes later without any goggles", "Dejar el agua hirviendo en un vaso abierto sobre la mesa y llevarla después a los tubos sin gafas")], 0, L("Hot water scalds and would kill the seeds. The oil layer keeps oxygen from dissolving back into the cooled water.", "El agua caliente quema y mataría las semillas. La capa de aceite impide que el oxígeno se vuelva a disolver en el agua fría."))}`;
      panel.querySelectorAll(".et-var").forEach(row => row.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => {
        const v = VARS.find(x => x[0] === row.dataset.k), fb = panel.querySelector(".cc-fb");
        if (b.dataset.v === v[2]) { st.plan[v[0]] = b.dataset.v; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(6, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = v[2] === "cv" ? L("Not quite: this must stay the SAME so only one condition can explain a difference.", "Todavía no: debe ser IGUAL para que solo una condición explique las diferencias.") : v[2] === "iv" ? L("Not quite: the independent variable is the one YOU change on purpose.", "Todavía no: la variable independiente es la que CAMBIAS a propósito.") : L("Not quite: the dependent variable is what you MEASURE or work out from it.", "Todavía no: la variable dependiente es la que MIDES o calculas a partir de ella."); }
      })));
      panel.querySelectorAll(".et-qk").forEach(q => q.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
        const fb = q.nextElementSibling;
        if (+b.dataset.i === +q.dataset.ans) { st.plan[q.dataset.key] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderPlan(); hud(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Not quite. Think again.", "Todavía no. Piénsalo otra vez."); }
      })));
    }

    /* ---- Run the tests ---- */
    const SETUP = () => [
      [["seedsok", L("Put the same number of the same kind of seeds (10 cress seeds) in every tube", "Poner el mismo número de semillas del mismo tipo (10 semillas de berro) en cada tubo"), 1], ["seedsbad", L("Use as many seeds as will fit and a different number in each tube", "Usar todas las semillas que quepan y un número distinto en cada tubo"), 0]],
      [["woolok", L("Use the same amount of cotton wool in every tube", "Usar la misma cantidad de algodón en cada tubo"), 1], ["woolbad", L("Use a thick plug in some tubes and a thin plug in others", "Usar un tapón grueso en unos tubos y uno fino en otros"), 0]],
      [["coverok", L("Label the tube and cover it with cling film so the cotton wool does not dry out", "Etiquetar el tubo y cubrirlo con film transparente para que el algodón no se seque"), 1], ["coverbad", L("Leave the tube open and unlabelled on the worktop", "Dejar el tubo abierto y sin etiquetar sobre la encimera"), 0]],
    ];
    const SETUPMSG = () => ({ seedsbad: L("different numbers or types of seeds: more seeds give a different result", "distinto número o tipo de semillas: más semillas dan otro resultado"), woolbad: L("different amounts of cotton wool: this changes how much water is held", "distinta cantidad de algodón: cambia el agua retenida"), coverbad: L("an open tube dries out, so the water is not controlled", "un tubo abierto se seca, así que el agua no está controlada") });
    function newRun() { return { f: st.runF || "temp", lv: 1, step: 0, flags: [], busy: false, done: false }; }
    const runGroups = () => [
      [["one", L("Change only the one condition you are testing; keep the rest the same as the control tube", "Cambiar solo la condición que pruebas; mantener el resto igual que en el tubo de control"), 1], ["two", L("Also change a second condition at the same time to see a bigger effect", "Cambiar también una segunda condición a la vez para ver un efecto mayor"), 0]],
      [["d5", L("Leave the tube for 5 days and look at the same time each day", "Dejar el tubo 5 días y mirarlo a la misma hora cada día"), 1], ["d1", L("Look after only 1 day and count what has happened by then", "Mirar solo tras 1 día y contar lo que haya pasado"), 0]],
      [["rad", L("Count a seed as germinated only when its radicle has come out", "Contar una semilla como germinada solo cuando ha salido su radícula"), 1], ["swell", L("Count any seed that has swollen as germinated", "Contar como germinada cualquier semilla que se haya hinchado"), 0]],
    ].map((g, i) => g.map((x, j) => [x[0], `${i + 1}${String.fromCharCode(97 + j)}. ${x[1]}`, x[2]]));
    function setupHtml() {
      if (st.setup && st.setup.done) return `<div class="cc-fb ${st.setup.flags.length ? "bad" : "good"}">${st.setup.flags.length ? L("Set-up faults: ", "Fallos de montaje: ") + st.setup.flags.map(k => SETUPMSG()[k]).join("; ") + ". " + L("Every run will be marked unfair until you set up again.", "Todos los ensayos serán injustos hasta que vuelvas a montar.") : L("Tubes set up correctly: same seeds, same cotton wool, labelled and covered.", "Tubos montados bien: mismas semillas, mismo algodón, etiquetados y tapados.")}</div><div class="cc-row"><button type="button" class="cc-btn et-resetup">${L("Set up again", "Montar de nuevo")}</button></div>`;
      const cur = (st.setup && st.setup.step) || 0, g = SETUP();
      return `<p class="cc-sub">${L("First set up the boiling tubes. Choose the correct way for each step.", "Primero monta los tubos de ensayo. Elige la forma correcta en cada paso.")}</p><div class="cc-steps et-steps">${g.map((grp, i) => grp.map((s, j) => `<button type="button" class="cc-btn${cur > i ? " is-done" : ""}" data-setup="${s[0]}" ${cur === i ? "" : "disabled"}>${i + 1}${String.fromCharCode(97 + j)}. ${s[1]}</button>`).join("")).join("")}</div>`;
    }
    function condOf(r) { const lv = F()[r.f].lv[r.lv]; return Object.assign({}, BASE_COND, lv[3]); }
    function renderRun() {
      if (!run) run = newRun();
      const r = run, ready = st.setup && st.setup.done, locked = r.step > 0 || r.busy;
      B.cond(condOf(r)); B.zone("tube");
      const fk = F();
      panel.innerHTML = `<h3 class="cc-h">${L("Run the tests", "Haz las pruebas")}</h3>
        <p class="cc-sub">${L("Choose a condition and a level, then let five days pass and count the seeds that germinate (out of 10). Change ONE condition at a time. The control tube is damp cotton wool at room temperature, in air, in the light.", "Elige una condición y un nivel, deja pasar cinco días y cuenta las semillas que germinan (de 10). Cambia UNA condición cada vez. El tubo de control es algodón húmedo a temperatura ambiente, con aire y con luz.")}</p>
        ${setupHtml()}
        ${ready ? `<p class="cc-q">${L("Condition to investigate", "Condición a investigar")}</p><div class="cc-steps">${FKEYS.map(k => `<button type="button" class="cc-chip${r.f === k ? " is-on" : ""}" data-f="${k}" ${locked ? "disabled" : ""}>${fk[k].n}</button>`).join("")}</div>
        <p class="cc-q">${L("Level", "Nivel")}</p><div class="cc-steps">${fk[r.f].lv.map((l, i) => `<button type="button" class="cc-chip${r.lv === i ? " is-on" : ""}" data-lv="${i}" ${locked ? "disabled" : ""}>${l[0]}</button>`).join("")}</div>
        <div class="cc-steps et-steps">${runGroups().map((grp, i) => grp.map(s => `<button type="button" class="cc-btn${r.step > i ? " is-done" : ""}" data-act="${s[0]}" ${r.step === i && !r.busy && !r.done ? "" : "disabled"}>${s[1]}</button>`).join("")).join("")}</div>
        ${r.busy || r.done ? `<div class="cc-row" style="margin:8px 0"><b class="et-cnt">${L("Day", "Día")} ${r.day || 0}: ${r.cnt || 0}/${SEEDS} ${L("germinated", "germinadas")}</b></div>` : ""}` : ""}
        <div class="cc-fb" role="status"></div>`;
      const say = (m, good) => { const fb = panel.querySelector(".cc-fb"); fb.className = "cc-fb " + (good ? "good" : "bad"); fb.textContent = m; };
      B.grow(r.done ? 1 : 0, r.done ? r.n : 0, r.done && r.dead); B.day(r.done ? DAYS : 0, DAYS);
      panel.querySelectorAll("[data-setup]").forEach(b => b.addEventListener("click", () => {
        if (!safety(b, L("Goggles first: they are part of the routine in every practical.", "Primero las gafas: forman parte de la rutina en toda práctica."))) return;
        st.setup = st.setup || { step: 0, flags: [], done: false }; const k = b.dataset.setup; if (SETUPMSG()[k]) st.setup.flags.push(k);
        st.setup.step++; if (st.setup.step >= 3) { st.setup.done = true; sfx(st.setup.flags.length ? "bad" : "win"); if (!st.setup.flags.length) { gain(15, b); sim.award("do-setup", L("Tubes Ready", "Tubos listos")); } } else sfx("ok");
        sim.saveState(); renderRun();
      }));
      const rs = panel.querySelector(".et-resetup"); if (rs) rs.addEventListener("click", () => { st.setup = null; sim.saveState(); sfx("tick"); renderRun(); });
      panel.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => { r.f = b.dataset.f; st.runF = r.f; r.lv = r.f === "temp" || r.f === "water" ? 1 : 0; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-lv]").forEach(b => b.addEventListener("click", () => { r.lv = +b.dataset.lv; sfx("tick"); renderRun(); }));
      panel.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b, say)));
    }
    function act(a, el, say) {
      const r = run;
      if (a === "one" || a === "two") { if (a === "two") r.flags.push({ k: "two", t: L("two conditions were changed at once", "se cambiaron dos condiciones a la vez") }); r.step++; sfx("ok"); renderRun(); say(a === "one" ? L("Only one condition is different, so any change can be put down to it.", "Solo una condición es distinta, así que cualquier cambio se debe a ella.") : L("Changing two conditions makes it impossible to say which one caused the change.", "Cambiar dos condiciones impide saber cuál causó el cambio."), a === "one"); return; }
      if (a === "d1") r.flags.push({ k: "days", t: L("counted after 1 day, far too early", "contado tras 1 día, demasiado pronto") });
      if (a === "swell") r.flags.push({ k: "count", t: L("swollen seeds were counted as germinated", "se contaron semillas hinchadas como germinadas") });
      if (a === "d5" || a === "d1") { r.step++; sfx("ok"); renderRun(); say(a === "d5" ? L("Five days gives the seeds time to germinate, and looking at the same time each day is fair.", "Cinco días dan tiempo a las semillas para germinar, y mirar a la misma hora cada día es justo.") : L("One day is too short: slow seeds have not had time to germinate.", "Un día es muy poco: las semillas lentas no han tenido tiempo de germinar."), a === "d5"); return; }
      if (a === "rad" || a === "swell") {
        const f = F()[r.f], lv = f.lv[r.lv], reps = st.runs.filter(x => x.f === r.f && x.lv === r.lv).length, tab = NOISE[lv[2]];
        let n = tab[reps % tab.length]; if (st.setup && st.setup.flags.length) n = Math.round(n / 2);
        r.n = n; r.spd = lv[1]; r.dead = r.f === "temp" && r.lv === 3; r.step++; r.busy = true; r.day = 0; r.cnt = 0; renderRun(); B.zone("tube");
        const dur = reducedMs(7000); let tt = 0; B.cond(condOf(r));
        runTimer = setInterval(() => {
          tt += TICK; const g = Math.min(1, tt / dur), d = Math.min(DAYS, Math.ceil(g * DAYS - 1e-9)), c = countAt(r.n, r.spd, g * DAYS);
          B.grow(Math.min(1, g * (r.spd > 1 ? 1.35 : 1)), r.n, r.dead); B.day(d, DAYS);
          r.day = d; r.cnt = c; const cn = panel.querySelector(".et-cnt"); if (cn) cn.textContent = `${L("Day", "Día")} ${d}: ${c}/${SEEDS} ${L("germinated", "germinadas")}`;
          if (g >= 1) { clearInterval(runTimer); r.busy = false; finish(say); }
        }, TICK); return;
      }
    }
    function finish(say) {
      const r = run; r.done = true;
      const ok = !r.flags.length && !(st.setup && st.setup.flags.length), n = r.n, d3 = countAt(n, r.spd, 3), pct = n * 10, lvName = F()[r.f].lv[r.lv][0];
      r.day = DAYS; r.cnt = n;
      st.runs.push({ f: r.f, lv: r.lv, n, d3, pct, fair: ok });
      const rep = st.runs.filter(x => x.f === r.f && x.lv === r.lv).length;
      const faults = [...r.flags.map(f => f.t), ...((st.setup && st.setup.flags) || []).map(k => SETUPMSG()[k])];
      sim.recordTrial({ exp: F()[r.f].n, cond: lvName, rep, res: `${n}/${SEEDS} germinated by day 5 (${pct}%); day 3: ${d3}/${SEEDS}`, notes: ok ? L("fair test", "prueba justa") : faults.join("; ") });
      sim.setResult("runs_completed", st.runs.length); sim.setResult("safety_lapses", st.lapses);
      B.burst(n > 4 ? 0x6fe07a : 0xff8a3d);
      const why = {
        water: r.lv === 0 ? L("With no water the seed stays dry: water is needed to activate the enzymes that start growth.", "Sin agua la semilla sigue seca: el agua es necesaria para activar las enzimas que inician el crecimiento.") : L("Damp cotton wool gives the seeds the water they need, so most of them germinate.", "El algodón húmedo da a las semillas el agua que necesitan, así que la mayoría germina."),
        temp: r.lv === 0 ? L("In the fridge the enzymes work far too slowly, so almost no seeds germinate.", "En la nevera las enzimas trabajan muy despacio, así que casi ninguna semilla germina.") : r.lv === 3 ? L("At 50 °C the enzymes are denatured, so the seeds cannot germinate and are killed.", "A 50 °C las enzimas se desnaturalizan, así que las semillas no pueden germinar y mueren.") : r.lv === 2 ? L("At a warm 30 °C the enzymes work quickly, so the seeds germinate sooner.", "A unos cálidos 30 °C las enzimas trabajan rápido, así que las semillas germinan antes.") : L("At room temperature the enzymes work well, so most seeds germinate.", "A temperatura ambiente las enzimas funcionan bien, así que la mayoría de semillas germina."),
        oxy: r.lv === 1 ? L("Boiled water with an oil layer has no oxygen, so the seeds cannot respire aerobically to release the energy for growth.", "El agua hervida con capa de aceite no tiene oxígeno, así que las semillas no pueden respirar de forma aeróbica para liberar energía para crecer.") : L("Ordinary water has air dissolved in it, so the seeds have the oxygen they need for respiration.", "El agua normal tiene aire disuelto, así que las semillas tienen el oxígeno que necesitan para respirar."),
        light: L("Light made no difference: seeds live off the food store in the seed, so they do not need light to germinate.", "La luz no marcó diferencia: las semillas viven de la reserva de alimento, así que no necesitan luz para germinar."),
      }[r.f];
      let m = L(`${n} of ${SEEDS} seeds germinated by day 5 (${pct}%) with ${lvName}. `, `${n} de ${SEEDS} semillas germinaron al quinto día (${pct}%) con ${lvName}. `) + why;
      if (!ok) m += L(` Method warning: ${faults.join(", ")}. This run is not a fair test and is not used in your conclusions.`, ` Aviso de método: ${faults.join(", ")}. Este ensayo no es una prueba justa y no se usa en tus conclusiones.`);
      renderRun(); say(m, ok); sfx(ok ? "win" : "bad"); if (ok) gain(20, panel.querySelector(".cc-fb"));
      if (st.runs.length === 1) sim.award("do-first", L("First Count", "Primer recuento"));
      if (tempDone()) sim.award("do-temp", L("Temperature Detective", "Detective de la temperatura"));
      if (otherDone()) sim.award("do-other", L("Condition Finder", "Buscador de condiciones"));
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
      cats.forEach((c, i) => { const x = ml + i * bw + bw * .2; g.fillStyle = "#e7f6d9"; g.font = "12px sans-serif"; g.textAlign = "center"; c.label.split("|").forEach((ln, k) => g.fillText(ln, x + bw * .3, H - mb + 18 + k * 15)); if (!show || c.val == null) return; g.fillStyle = c.color; g.fillRect(x, Y(c.val), bw * .6, Math.max(1, H - mb - Y(c.val))); g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(x, Y(c.val), bw * .6, Math.max(1, H - mb - Y(c.val))); g.fillStyle = "#fff"; g.font = "bold 13px sans-serif"; g.fillText(Math.round(c.val) + "%", x + bw * .3, Y(c.val) - 6); });
      g.save(); g.fillStyle = "#f2ffe8"; g.font = "bold 12px sans-serif"; g.translate(14, (H - mb) / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText(ylab, 0, 0); g.restore();
    }
    const cols = ["#6fd6ff", "#f4d23a", "#ff9a3c", "#ff5a4a"];
    const catsFor = k => F()[k].lv.map((l, i) => { const v = mean(fair().filter(r => r.f === k && r.lv === i).map(r => r.pct)); return { label: l[0].replace(/ \(|, /, "|").replace(/\)$/, "").slice(0, 28), val: v, color: cols[i % 4] }; }).filter(c => c.val != null);
    const otherKey = () => otherKeys()[0];
    function renderGraph(keepMsg) {
      B.zone("whole");
      const haveT = tempDone(), ok = otherKey(), haveO = !!ok;
      const ev = (key, qq, opts) => `<p class="cc-q">${qq}</p><div class="cc-steps">${opts.map(o => `<button type="button" class="cc-chip${st[key] && o[1] === "a" ? " is-on" : ""}" data-${key}="${o[1]}" ${st[key] ? "disabled" : ""}>${o[0]}</button>`).join("")}</div>`;
      panel.innerHTML = `<h3 class="cc-h">${L("Graphs: percentage of seeds germinated", "Gráficas: porcentaje de semillas germinadas")}</h3>
        <p class="cc-sub">${haveT && haveO ? L("Plot a graph for temperature and one other condition from your fair runs. Each bar is the mean percentage of seeds germinated by day 5.", "Dibuja una gráfica de la temperatura y otra de otra condición con tus ensayos justos. Cada barra es el porcentaje medio de semillas germinadas al quinto día.") : L("Run fair tests first: at least three temperatures and two levels of two other conditions.", "Haz antes pruebas justas: al menos tres temperaturas y dos niveles de otras dos condiciones.")}</p>
        <div class="cc-steps"><button type="button" class="cc-chip${st.plot.temp ? " is-on" : ""}" data-pd="temp" ${haveT && !st.plot.temp ? "" : "disabled"}>${L("Plot temperature", "Dibujar temperatura")}</button><button type="button" class="cc-chip${st.plot.other ? " is-on" : ""}" data-pd="other" ${haveO && !st.plot.other ? "" : "disabled"}>${haveO ? L("Plot ", "Dibujar ") + F()[ok].n.toLowerCase() : L("Plot another condition", "Dibujar otra condición")}</button></div>
        <canvas class="et-graph" data-g="l" width="640" height="300" aria-label="${L("Bar chart of the percentage of seeds germinated at each temperature", "Gráfica de barras del porcentaje de semillas germinadas a cada temperatura")}"></canvas>
        <canvas class="et-graph" data-g="o" width="640" height="300" aria-label="${L("Bar chart of the percentage of seeds germinated for a second condition", "Gráfica de barras del porcentaje de semillas germinadas para una segunda condición")}"></canvas>
        <p class="cc-q">${L("Which of these did the seeds NOT need in order to germinate?", "¿Cuál de estas cosas NO necesitaron las semillas para germinar?")}</p>
        <div class="cc-steps">${FKEYS.map(k => `<button type="button" class="cc-chip${st.rank === k ? " is-on" : ""}" data-rk="${k}" ${st.rank ? "disabled" : ""}>${F()[k].n}</button>`).join("")}</div>
        ${ev("ev1", L("Evaluate: why are 10 seeds used in each tube rather than just one?", "Evalúa: ¿por qué se usan 10 semillas en cada tubo y no solo una?"), [[L("Chance differences between single seeds have less effect, so the result is more reliable", "Las diferencias del azar entre semillas sueltas pesan menos, así que el resultado es más fiable"), "a"], [L("More seeds make the temperature of the tube rise, so more of the seeds germinate", "Más semillas hacen subir la temperatura del tubo, así que germinan más semillas"), "b"], [L("One seed can only show light as the factor, which is the only variable that matters", "Una sola semilla solo puede mostrar la luz como factor, que es la única variable que importa"), "c"], [L("Ten seeds use up all the oxygen in the tube so that the control tube stays fair", "Diez semillas gastan todo el oxígeno del tubo para que el tubo de control sea justo"), "d"]])}
        ${ev("ev2", L("Seeds at 50 °C did not germinate even though warmth helps germination at 30 °C. Why?", "Las semillas a 50 °C no germinaron aunque el calor ayuda a germinar a 30 °C. ¿Por qué?"), [[L("The high temperature denatured the enzymes in the seed, so growth could not start", "La temperatura alta desnaturalizó las enzimas de la semilla, así que el crecimiento no pudo empezar"), "a"], [L("At 50 °C the seeds lose all of their water to the air and so they cannot respire", "A 50 °C las semillas pierden toda el agua al aire y por eso no pueden respirar"), "b"], [L("The cabinet at 50 °C has no light, and seeds need light to start to germinate", "El armario a 50 °C no tiene luz y las semillas necesitan luz para empezar a germinar"), "c"], [L("Hot air carries more oxygen, and too much oxygen stops the seeds from growing", "El aire caliente lleva más oxígeno y demasiado oxígeno impide que crezcan las semillas"), "d"]])}
        ${ev("ev3", L("Why does a tube of boiled water with a layer of oil stop seeds from germinating?", "¿Por qué un tubo de agua hervida con una capa de aceite impide que germinen las semillas?"), [[L("Boiling removes dissolved oxygen and the oil stops more dissolving, so no aerobic respiration", "Hervir elimina el oxígeno disuelto y el aceite impide que se disuelva más, así que no hay respiración aeróbica"), "a"], [L("The oil blocks out the light, and without light the seeds have no energy to germinate", "El aceite tapa la luz y sin luz las semillas no tienen energía para germinar"), "b"], [L("The oil makes the water too warm, so the enzymes in the seed are denatured quickly", "El aceite calienta demasiado el agua, así que las enzimas de la semilla se desnaturalizan enseguida"), "c"], [L("Boiling water removes the minerals, and seeds cannot germinate without any minerals", "El agua hervida elimina los minerales y las semillas no pueden germinar sin minerales"), "d"]])}
        <div class="cc-fb ${keepMsg ? "good" : ""}" role="status">${keepMsg || ""}</div>`;
      const fb = panel.querySelector(".cc-fb");
      barChart(panel.querySelector("[data-g=l]"), catsFor("temp"), 100, L("% germinated by day 5", "% germinadas al día 5"), st.plot.temp);
      barChart(panel.querySelector("[data-g=o]"), haveO ? catsFor(ok) : [], 100, L("% germinated by day 5", "% germinadas al día 5"), st.plot.other);
      panel.querySelectorAll("[data-pd]").forEach(b => b.addEventListener("click", () => { st.plot[b.dataset.pd] = 1; sim.saveState(); sfx("ok"); burstAt(b, "#f4d23a", 12); gain(8, b); renderGraph(); hud(); check(); }));
      panel.querySelectorAll("[data-rk]").forEach(b => b.addEventListener("click", () => {
        if (b.dataset.rk === "light") { st.rank = "light"; sim.saveState(); sfx("win"); gain(15, b); renderGraph(L("Yes. Seeds germinate fine in the dark, because they use the food store in the seed. Light is only needed later, once the leaves open.", "Sí. Las semillas germinan bien a oscuras porque usan la reserva de alimento. La luz solo hace falta más tarde, cuando se abren las hojas.")); hud(); check(); }
        else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("Look at your results table: for which condition did the seeds still germinate when it was taken away? (Try the foil tube if you have not yet.)", "Mira tu tabla de resultados: ¿con qué condición siguieron germinando las semillas aunque se quitara? (Prueba el tubo con papel de aluminio si aún no lo has hecho.)"); }
      }));
      const wireEv = (key, msg, hint) => panel.querySelectorAll(`[data-${key}]`).forEach(b => b.addEventListener("click", () => {
        if (b.dataset[key] === "a") { st[key] = 1; sim.saveState(); sfx("win"); gain(15, b); renderGraph(msg); hud(); check(); } else { shake(b); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = hint; }
      }));
      wireEv("ev1", L("Yes: a bigger sample evens out chance differences between individual seeds, so the result is more reliable.", "Sí: una muestra mayor compensa las diferencias del azar entre semillas, así que el resultado es más fiable."), L("Think about what happens if the one seed you pick is unusually slow or fast.", "Piensa qué pasa si la única semilla elegida es muy lenta o muy rápida."));
      wireEv("ev2", L("Yes: enzymes have an optimum temperature, and at 50 °C they are denatured, so the reactions that start growth stop.", "Sí: las enzimas tienen una temperatura óptima y a 50 °C se desnaturalizan, así que se detienen las reacciones que inician el crecimiento."), L("What happens to an enzyme's shape when it gets too hot?", "¿Qué pasa con la forma de una enzima cuando hace demasiado calor?"));
      wireEv("ev3", L("Yes: boiling drives out dissolved oxygen and the oil layer keeps it out, so the seeds cannot respire aerobically to release energy for growth.", "Sí: hervir expulsa el oxígeno disuelto y la capa de aceite lo mantiene fuera, así que las semillas no pueden respirar de forma aeróbica para liberar energía para crecer."), L("What does the seed need oxygen for?", "¿Para qué necesita oxígeno la semilla?"));
    }

    /* ---- Exam room ---- */
    const EXAM = () => [
      { q: L("Which three conditions do seeds need in order to germinate?", "¿Qué tres condiciones necesitan las semillas para germinar?"), o: [L("Water, oxygen and a suitable temperature", "Agua, oxígeno y una temperatura adecuada"), L("Light, carbon dioxide and a supply of nitrate ions", "Luz, dióxido de carbono y un suministro de iones nitrato"), L("Soil, sunlight and a supply of mineral ions in water", "Tierra, luz solar y un suministro de iones minerales en agua"), L("Water, carbon dioxide and plenty of bright sunlight", "Agua, dióxido de carbono y mucha luz solar brillante")], a: 0, e: L("Seeds need water, oxygen and warmth. They do not need light or soil to germinate, because they use their own food store.", "Las semillas necesitan agua, oxígeno y calor. No necesitan luz ni tierra para germinar porque usan su propia reserva de alimento.") },
      { q: L("Why does a dry seed need to take in water before it can germinate?", "¿Por qué una semilla seca necesita absorber agua antes de germinar?"), o: [L("Water activates the enzymes that break down the food store", "El agua activa las enzimas que descomponen la reserva de alimento"), L("Water supplies the carbon dioxide used in photosynthesis", "El agua aporta el dióxido de carbono usado en la fotosíntesis"), L("Water carries light down to the embryo inside the seed", "El agua lleva la luz hasta el embrión dentro de la semilla"), L("Water changes the seed coat into the first green leaves", "El agua convierte la cubierta de la semilla en las primeras hojas verdes")], a: 0, e: L("Water starts the metabolic reactions: enzymes break the food store down into substances the embryo can use.", "El agua inicia las reacciones metabólicas: las enzimas descomponen la reserva de alimento en sustancias que el embrión puede usar.") },
      { q: L("Why does a germinating seed need oxygen?", "¿Por qué necesita oxígeno una semilla que germina?"), o: [L("For aerobic respiration, which releases energy for growth", "Para la respiración aeróbica, que libera energía para crecer"), L("For photosynthesis, which makes the glucose used in growth", "Para la fotosíntesis, que fabrica la glucosa usada al crecer"), L("To make the seed coat harder so it protects the embryo", "Para endurecer la cubierta de la semilla y proteger al embrión"), L("To carry water into the seed by osmosis through the root", "Para llevar agua a la semilla por ósmosis a través de la raíz")], a: 0, e: L("Respiration releases the energy that powers cell division and growth.", "La respiración libera la energía que impulsa la división celular y el crecimiento.") },
      { q: L("Why do very few seeds germinate in a fridge at 4 °C?", "¿Por qué germinan muy pocas semillas en una nevera a 4 °C?"), o: [L("Enzymes work too slowly at a low temperature", "Las enzimas trabajan demasiado despacio a baja temperatura"), L("The enzymes in the seed are denatured by the cold", "Las enzimas de la semilla se desnaturalizan con el frío"), L("There is no oxygen in the air inside a fridge", "No hay oxígeno en el aire del interior de una nevera"), L("The seeds lose their water to the cold dry air in the fridge", "Las semillas pierden el agua con el aire frío y seco de la nevera")], a: 0, e: L("Cold slows enzymes right down (they are not destroyed); the seeds can germinate if they are warmed again.", "El frío ralentiza mucho las enzimas (no se destruyen); las semillas pueden germinar si se vuelven a calentar.") },
      { q: L("Why do seeds fail to germinate at 50 °C?", "¿Por qué no germinan las semillas a 50 °C?"), o: [L("The enzymes are denatured, so they can no longer work", "Las enzimas se desnaturalizan, así que ya no pueden funcionar"), L("The enzymes work more slowly because the water has evaporated", "Las enzimas trabajan más despacio porque el agua se ha evaporado"), L("The seeds need darkness and the cabinet is too bright", "Las semillas necesitan oscuridad y el armario es demasiado luminoso"), L("The seeds take in too much oxygen, which blocks respiration", "Las semillas absorben demasiado oxígeno, lo que bloquea la respiración")], a: 0, e: L("High temperatures change the shape of the enzyme's active site, so it stops working: denaturation.", "Las temperaturas altas cambian la forma del centro activo de la enzima, que deja de funcionar: desnaturalización.") },
      { q: L("In one tube, 7 out of 10 cress seeds germinated. What percentage is this?", "En un tubo germinaron 7 de 10 semillas de berro. ¿Qué porcentaje es?"), o: [L("70%", "70%"), L("7%", "7%"), L("17%", "17%"), L("10%", "10%")], a: 0, e: L("7 ÷ 10 × 100 = 70%.", "7 ÷ 10 × 100 = 70%.") },
      { q: L("Why is a layer of oil put on top of boiled water in the oxygen test?", "¿Por qué se pone una capa de aceite sobre el agua hervida en la prueba del oxígeno?"), o: [L("To stop oxygen from the air dissolving back into the water", "Para que el oxígeno del aire no se vuelva a disolver en el agua"), L("To keep the water hot so that the seeds are sterilised", "Para mantener caliente el agua y esterilizar las semillas"), L("To give the seeds a supply of lipids as a store of energy", "Para dar a las semillas lípidos como reserva de energía"), L("To block the light from getting through to the seeds", "Para impedir que la luz llegue a las semillas")], a: 0, e: L("Boiling removes dissolved oxygen; the oil is a barrier that keeps it out.", "Hervir elimina el oxígeno disuelto; el aceite es una barrera que lo mantiene fuera.") },
      { q: L("Which of these is a control variable when testing the effect of temperature?", "¿Cuál de estas es una variable de control al probar el efecto de la temperatura?"), o: [L("The amount of water and the number of seeds in each tube", "La cantidad de agua y el número de semillas de cada tubo"), L("The temperature of each tube or the place it is kept", "La temperatura de cada tubo o el lugar donde se guarda"), L("The number of seeds that have germinated after 5 days", "El número de semillas que han germinado tras 5 días"), L("The percentage of seeds that germinated in every tube", "El porcentaje de semillas germinadas en cada tubo")], a: 0, e: L("Water, seed number, oxygen and light are kept the same; temperature is the independent variable.", "El agua, el número de semillas, el oxígeno y la luz se mantienen iguales; la temperatura es la variable independiente.") },
      { q: L("Where does a seedling get its energy before its leaves can photosynthesise?", "¿De dónde obtiene energía una plántula antes de que sus hojas puedan hacer la fotosíntesis?"), o: [L("From the food store in the seed, such as starch or oil", "De la reserva de alimento de la semilla, como almidón o aceite"), L("From glucose made in the root hair cells in the soil", "De la glucosa fabricada en los pelos radiculares en la tierra"), L("From sunlight absorbed directly by the seed coat", "De la luz solar absorbida directamente por la cubierta de la semilla"), L("From minerals that are taken up from the damp cotton wool", "De los minerales absorbidos del algodón húmedo")], a: 0, e: L("The cotyledons or endosperm store starch, protein and oil that are broken down for the growing embryo.", "Los cotiledones o el endospermo almacenan almidón, proteínas y aceite que se descomponen para el embrión.") },
      { q: L("A tube wrapped in foil still germinates well. What does this show?", "Un tubo envuelto en aluminio sigue germinando bien. ¿Qué demuestra esto?"), o: [L("Seeds do not need light to germinate", "Las semillas no necesitan luz para germinar"), L("Seeds germinate faster in the dark than in the light", "Las semillas germinan más rápido a oscuras que con luz"), L("Foil keeps the seeds warm, which is what makes them germinate", "El aluminio mantiene calientes las semillas, que es lo que las hace germinar"), L("Seeds respire only when light cannot reach them", "Las semillas respiran solo cuando no les llega la luz")], a: 0, e: L("The seed uses its own food store, so light is not needed until the seedling has leaves.", "La semilla usa su propia reserva de alimento, así que no hace falta luz hasta que la plántula tiene hojas.") },
      { q: L("Which part of the seedling emerges first when a seed germinates?", "¿Qué parte de la plántula sale primero cuando germina una semilla?"), o: [L("The radicle, which is the young root", "La radícula, que es la raíz joven"), L("The plumule, which is the young shoot", "La plúmula, que es el brote joven"), L("The first true leaves, which are green", "Las primeras hojas verdaderas, que son verdes"), L("The testa, which is the seed coat", "La testa, que es la cubierta de la semilla")], a: 0, e: L("The radicle comes out first and grows down; the shoot follows.", "La radícula sale primero y crece hacia abajo; el tallo sigue después.") },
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
      const all = tempDone() && otherDone() && st.plot.temp && st.plot.other && st.rank && st.ev1 && st.ev2 && st.ev3;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#d9f0c8">${L("The bonus game unlocks when you have fair runs at three temperatures and two levels of two other conditions, both graphs and the four evaluation questions.", "El juego extra se desbloquea con ensayos justos a tres temperaturas y dos niveles de otras dos condiciones, las dos gráficas y las cuatro preguntas de evaluación.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🌱</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You set up the tubes correctly, tested temperature and two more conditions fairly, plotted the graphs and evaluated the method. Practise in the Exam room, try the bonus game, then go on to Record and Explain.", "Montaste bien los tubos, probaste con justicia la temperatura y otras dos condiciones, dibujaste las gráficas y evaluaste el método. Practica en la Sala de examen, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/12</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("runs logged", "ensayos")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("do-master", L("Germination Expert", "Experto en germinación")); burstAt(fin.firstElementChild, "#f4d23a", 26); }
      sim.setScienceMethod({
        observation: L("A dry bean seed looks lifeless, but with the right conditions its radicle pushes out and a seedling grows, even in a classroom jar.", "Una semilla seca de alubia parece sin vida, pero con las condiciones adecuadas sale la radícula y crece una plántula, incluso en un frasco de clase."),
        question: L("Which conditions do seeds need in order to germinate: water, oxygen, a suitable temperature or light?", "¿Qué condiciones necesitan las semillas para germinar: agua, oxígeno, una temperatura adecuada o luz?"),
        hypothesis: L("If seeds have water, oxygen and a suitable temperature then they will germinate, but without any one of these they will not, because water activates enzymes, oxygen is needed for respiration and enzymes need a suitable temperature. Light will not be needed.", "Si las semillas tienen agua, oxígeno y una temperatura adecuada germinarán, pero sin cualquiera de ellos no lo harán, porque el agua activa las enzimas, el oxígeno es necesario para la respiración y las enzimas necesitan una temperatura adecuada. No hará falta luz."),
        variables: L("Independent = one condition at a time (water, temperature, oxygen or light). Dependent = the number of seeds germinated out of 10 after 5 days, shown as a percentage. Controlled = the type, size and number of seeds, the cotton wool, the number of days and the other conditions.", "Independiente = una condición cada vez (agua, temperatura, oxígeno o luz). Dependiente = el número de semillas germinadas de 10 tras 5 días, mostrado como porcentaje. Controladas = el tipo, tamaño y número de semillas, el algodón, los días y las demás condiciones."),
        results: L("See the results table and the Investigation Record: the count of seeds germinated on day 3 and day 5 and the percentage for each level of each condition, with a note of whether the run was a fair test.", "Ver la tabla de resultados y el Registro: el recuento de semillas germinadas el día 3 y el día 5 y el porcentaje en cada nivel de cada condición, con una nota de si el ensayo fue justo."),
        analysis: L("Most seeds germinated with damp cotton wool, air and room or warm temperature, in the light or in the dark. Almost none germinated when dry, in the fridge, at 50 °C or in boiled water with an oil layer.", "La mayoría de semillas germinó con algodón húmedo, aire y temperatura ambiente o cálida, con luz o a oscuras. Casi ninguna germinó en seco, en la nevera, a 50 °C o en agua hervida con capa de aceite."),
        conclusion: L("Seeds need water, oxygen and a suitable temperature to germinate, but they do not need light. The hypothesis was supported.", "Las semillas necesitan agua, oxígeno y una temperatura adecuada para germinar, pero no necesitan luz. La hipótesis se apoyó."),
        reflection: L("Using ten seeds per tube, the same cotton wool and cling film, changing one condition at a time and counting only when the radicle appeared made the data more reliable. Repeats and a mean would improve it further.", "Usar diez semillas por tubo, el mismo algodón y film, cambiar una condición cada vez y contar solo cuando aparecía la radícula hizo los datos más fiables. Repetir y calcular la media los mejoraría más."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }
    hud(); grid(); render(); check();
  },
};

function BONUS() {
  return [
    { q: L("Which part of a seedling comes out first?", "¿Qué parte de la plántula sale primero?"), options: [L("The radicle (root)", "La radícula (raíz)"), L("The first leaves", "Las primeras hojas"), L("The flower", "La flor")], answer: 0, hook: L("Root first, shoot second.", "Primero la raíz, luego el tallo.") },
    { q: L("Which one do seeds NOT need to germinate?", "¿Qué NO necesitan las semillas para germinar?"), options: [L("Light", "Luz"), L("Water", "Agua"), L("Oxygen", "Oxígeno")], answer: 0, hook: L("They use their own food store.", "Usan su propia reserva de alimento.") },
    { q: L("Why does a seed need oxygen?", "¿Para qué necesita oxígeno una semilla?"), options: [L("For respiration", "Para respirar"), L("For photosynthesis", "Para la fotosíntesis"), L("For making the seed coat", "Para hacer la cubierta")], answer: 0, hook: L("Respiration releases energy for growth.", "La respiración libera energía para crecer.") },
    { q: L("Seeds in a fridge germinate...", "Las semillas en una nevera germinan..."), options: [L("very slowly or not at all", "muy despacio o nada"), L("faster than usual", "más rápido de lo normal"), L("exactly as usual", "igual que siempre")], answer: 0, hook: L("Cold slows enzymes right down.", "El frío ralentiza mucho las enzimas.") },
    { q: L("Seeds at 50 °C do not germinate because...", "Las semillas a 50 °C no germinan porque..."), options: [L("enzymes are denatured", "las enzimas se desnaturalizan"), L("they need more light", "necesitan más luz"), L("there is too much oxygen", "hay demasiado oxígeno")], answer: 0, hook: L("Too hot changes the enzyme's shape.", "Demasiado calor cambia la forma de la enzima.") },
    { q: L("6 of 10 seeds germinated. The percentage is...", "Germinaron 6 de 10 semillas. El porcentaje es..."), options: [L("60%", "60%"), L("6%", "6%"), L("16%", "16%")], answer: 0, hook: L("6 ÷ 10 × 100.", "6 ÷ 10 × 100.") },
    { type: "order", topic: L("Setting up the tubes", "Montar los tubos"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Put 10 seeds on damp cotton wool in the tube", "Poner 10 semillas sobre algodón húmedo en el tubo"), L("Label the tube and cover with cling film", "Etiquetar el tubo y cubrirlo con film"), L("Leave it for 5 days", "Dejarlo 5 días"), L("Count the seeds with a radicle", "Contar las semillas con radícula")], hook: L("Set up, cover, wait, count.", "Montar, cubrir, esperar, contar.") },
    { type: "match", topic: L("Match the tube", "Relaciona el tubo"), q: L("What happens in the tube with {a}?", "¿Qué pasa en el tubo con {a}?"), pairs: [[L("dry cotton wool", "algodón seco"), L("no water to start enzymes", "sin agua para activar enzimas")], [L("boiled water and oil", "agua hervida y aceite"), L("no oxygen for respiration", "sin oxígeno para respirar")], [L("a fridge at 4 °C", "una nevera a 4 °C"), L("enzymes too slow", "enzimas demasiado lentas")], [L("foil around the tube", "aluminio alrededor del tubo"), L("still germinates in the dark", "germina igualmente a oscuras")]], hook: L("Each missing condition stops a different step.", "Cada condición que falta detiene un paso distinto.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
