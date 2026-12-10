/* Core Practical 1: Food Tests Lab — activity logic (Pearson Edexcel IGCSE Biology 2.9).
   Results are decided here (pure rules); bench.js only displays them.
   Benedict's heating clock runs on setInterval (wall clock), never on rAF. */
import { mountActivity } from "../../../../../engine/engine.js?v=33";
import { mysteryCard } from "../../../../../engine/game/mystery.js?v=26";
import { getLang } from "../../../../../engine/i18n.js?v=10";
import { L, img, creditLine, burstAt, floatText, shake, sfx, muteButton, rng } from "./kit.js?v=1";
import { mountBench } from "./bench.js?v=9";

/* ------------------------------------------------------------------ data */
/* g = reducing-sugar level 0-4 (Benedict's colour index), s/p/f = starch/protein/fat present */
const FOODS = {
  juice: { n: () => L("Apple juice", "Zumo de manzana"), g: 3, s: 0, p: 0, f: 0 },
  bread: { n: () => L("Bread", "Pan"), g: 1, s: 1, p: 1, f: 0 },
  milk: { n: () => L("Whole milk", "Leche entera"), g: 2, s: 0, p: 1, f: 1 },
  egg: { n: () => L("Egg white", "Clara de huevo"), g: 0, s: 0, p: 1, f: 0 },
  potato: { n: () => L("Potato", "Patata"), g: 0, s: 1, p: 0, f: 0 },
  oil: { n: () => L("Sunflower oil", "Aceite de girasol"), g: 0, s: 0, p: 0, f: 1 },
  sugar: { n: () => L("Table sugar", "Azúcar de mesa"), g: 0, s: 0, p: 0, f: 0 },
  peanut: { n: () => L("Peanuts", "Cacahuetes"), g: 0, s: 0, p: 1, f: 1 },
};
const MYSTERY = [{ g: 4, s: 0, p: 1, f: 0 }, { g: 0, s: 1, p: 0, f: 1 }, { g: 2, s: 1, p: 1, f: 0 }, { g: 0, s: 1, p: 1, f: 1 }];
const BEN = [[0x2f6fe0, () => L("Blue", "Azul")], [0x3c9a3a, () => L("Green", "Verde")], [0xd8c22a, () => L("Yellow", "Amarillo")], [0xe07a1e, () => L("Orange", "Naranja")], [0x8e2a1a, () => L("Brick red", "Rojo ladrillo")]];
const COLS = {
  starch: [[0xc98a2a, () => L("Orange-brown", "Naranja pardo")], [0x1a1530, () => L("Blue-black", "Negro azulado")]],
  glucose: BEN,
  protein: [[0x4f7ff0, () => L("Blue", "Azul")], [0x9b5fc0, () => L("Lilac / purple", "Lila / morado")]],
  lipid: [[0xe8f4ff, () => L("Clear", "Transparente")], [0xf6f6f2, () => L("Cloudy white", "Blanco turbio")]],
};
const TESTS = {
  starch: { tab: () => L("Starch", "Almidón"), reagent: () => L("Iodine", "Yodo"), key: "s", nut: () => L("starch", "almidón") },
  glucose: { tab: () => L("Glucose", "Glucosa"), reagent: () => L("Benedict's", "Benedict"), key: "g", nut: () => L("reducing sugar (glucose)", "azúcar reductor (glucosa)") },
  protein: { tab: () => L("Protein", "Proteína"), reagent: () => L("Biuret", "Biuret"), key: "p", nut: () => L("protein", "proteína") },
  lipid: { tab: () => L("Lipid (fat)", "Lípido (grasa)"), reagent: () => L("Emulsion", "Emulsión"), key: "f", nut: () => L("fat (lipid)", "grasa (lípido)") },
};
const hex = n => "#" + n.toString(16).padStart(6, "0");
const RANKS = [[0, () => L("Trainee", "Aprendiz")], [120, () => L("Lab Assistant", "Ayudante de laboratorio")], [300, () => L("Lab Technician", "Técnico de laboratorio")], [520, () => L("Chief Analyst", "Analista jefe")]];
const MAXXP = 700;
const rankOf = xp => RANKS.filter(r => xp >= r[0]).pop()[1]();

const TERMS = [
  ["jod", L("Iodine solution", "Solución de yodo"), L("Orange-brown. A few drops on food on a spotting tile turn BLUE-BLACK if starch is present.", "Naranja pardo. Unas gotas sobre el alimento en una placa de toque se vuelven NEGRO AZULADO si hay almidón.")],
  ["benedict", L("Benedict's solution", "Solución de Benedict"), L("Blue. Heated in a water bath at 80 °C for 5 minutes, it turns green, yellow, orange or BRICK RED with reducing sugar such as glucose.", "Azul. Calentada en baño maría a 80 °C durante 5 minutos, se vuelve verde, amarilla, naranja o ROJO LADRILLO con azúcar reductor como la glucosa.")],
  ["biuret", L("Biuret solution", "Solución de Biuret"), L("Blue. Added to a sample with no heating, it turns LILAC / PURPLE if protein is present.", "Azul. Añadida a la muestra sin calentar, se vuelve LILA / MORADA si hay proteína.")],
  ["bprecip", L("Emulsion test", "Prueba de la emulsión"), L("Shake the food with ethanol, then add an equal volume of water. A CLOUDY WHITE emulsion means fat (lipid). Ethanol is flammable: no flames!", "Agita el alimento con etanol y añade el mismo volumen de agua. Una emulsión BLANCA TURBIA indica grasa (lípido). El etanol es inflamable: ¡nada de llamas!")],
];
const NOTICE = [
  { p: "jod", x: .17, y: .3, t: () => L("This well went blue-black. The iodine reacted: this food contains starch.", "Este pocillo se volvió negro azulado. El yodo reaccionó: este alimento contiene almidón.") },
  { p: "jod", x: .5, y: .71, t: () => L("Here the drop stayed orange-yellow: iodine's own colour. No starch in this food.", "Aquí la gota se quedó naranja amarillenta: el color del propio yodo. Este alimento no tiene almidón.") },
  { p: "jod", x: .5, y: .27, t: () => L("A spotting tile: small wells let you test several foods side by side with just a few drops.", "Una placa de toque: sus pocillos permiten probar varios alimentos a la vez con solo unas gotas.") },
  { p: "benedict", x: .225, y: .81, t: () => L("This tube is green: only a little reducing sugar.", "Este tubo está verde: solo un poco de azúcar reductor.") },
  { p: "benedict", x: .66, y: .81, t: () => L("These tubes are brick red: a lot of reducing sugar. The colour shows HOW MUCH, not just yes or no.", "Estos tubos están rojo ladrillo: mucho azúcar reductor. El color indica CUÁNTO, no solo sí o no.") },
  { p: "benedict", x: .45, y: .6, t: () => L("Every tube holds about the same volume of liquid, so the colours can be compared fairly.", "Todos los tubos tienen más o menos el mismo volumen, así que los colores se pueden comparar de forma justa.") },
];

let bench = null, heatTimer = null, bathTimer = null, bathT = 20;

/* ======================================================================= */
const simulation = {
  orient(host) {
    host.innerHTML = `<p class="q__hint">${L("Four tests, four reagents. Tap each card to reveal how it works.", "Cuatro pruebas, cuatro reactivos. Toca cada tarjeta para ver cómo funciona.")}</p>
      <div class="cc-terms ft-terms">${TERMS.map(t => `<button type="button" class="cc-term" aria-expanded="false"><img src="${img(t[0])}" alt=""><b>${t[1]}</b><span>${t[2]}</span></button>`).join("")}</div>
      <div class="cc-quick"><b>${L("Photo check: these apple slices were dipped in iodine. Tap the slice that contains the MOST starch.", "Comprueba en la foto: estas rodajas de manzana se mojaron en yodo. Toca la rodaja con MÁS almidón.")}</b>
        <div class="ft-apple"><div class="cc-photo"><img src="${img("apple")}" alt="${L("Three apple slices after an iodine test: the top one is mostly pale, the middle one has a dark rim, the bottom one is almost all blue-black", "Tres rodajas de manzana tras la prueba del yodo: la de arriba casi pálida, la del medio con borde oscuro, la de abajo casi toda negro azulada")}">
          ${[[.5, .13, 0], [.5, .43, 1], [.5, .76, 2]].map(s => `<button type="button" class="cc-pin" data-s="${s[2]}" style="left:${s[0] * 100}%;top:${s[1] * 100}%" aria-label="${L("Slice", "Rodaja")} ${s[2] + 1}">${s[2] + 1}</button>`).join("")}</div>
          <p class="ft-applefb cc-note" role="status" aria-live="polite">${L("Tap slice 1, 2 or 3.", "Toca la rodaja 1, 2 o 3.")}</p></div></div>
      <p class="cc-credit">${creditLine(["jod", "benedict", "biuret", "bprecip", "apple"])}</p>`;
    host.querySelectorAll(".cc-term").forEach(b => b.addEventListener("click", () => { const o = b.classList.toggle("is-open"); b.setAttribute("aria-expanded", o); burstAt(b, "#7dffb4", 10); sfx("tick"); }));
    const fb = host.querySelector(".ft-applefb");
    host.querySelectorAll(".ft-apple .cc-pin").forEach(b => b.addEventListener("click", () => {
      const s = +b.dataset.s;
      if (s === 2) { b.classList.add("ok"); burstAt(b); sfx("ok"); fb.textContent = L("Yes! Slice 3 is almost all blue-black, so it has the most starch. (Unripe apples store starch; as they ripen it turns into sugar, so slice 1 is the ripest.)", "¡Sí! La rodaja 3 está casi toda negro azulada, así que tiene más almidón. (Las manzanas verdes almacenan almidón; al madurar se convierte en azúcar, por eso la rodaja 1 es la más madura.)"); }
      else { b.classList.add("bad"); shake(b); sfx("bad"); fb.textContent = L("Look for the most blue-black area. Pale means iodine stayed orange-brown: little starch there. Try another slice.", "Busca la zona más negro azulada. Pálido significa que el yodo se quedó naranja pardo: poco almidón. Prueba otra rodaja."); }
    }));
  },

  observation(host, sim) {
    const seen = sim.state.obs = sim.state.obs || {};
    const fig = (p, alt) => `<div><div class="cc-photo"><img src="${img(p)}" alt="${alt}">${NOTICE.map((n, i) => n.p === p ? `<button type="button" class="cc-pin${seen[i] ? " seen" : ""}" data-i="${i}" style="left:${n.x * 100}%;top:${n.y * 100}%" aria-label="${L("Notice", "Observación")} ${i + 1}">${i + 1}</button>` : "").join("")}</div></div>`;
    host.innerHTML = `<p class="q__hint">${L("Two REAL photos from school labs: an iodine test on a spotting tile, and a rack of Benedict's tests after heating. Tap every pin. Nothing here is marked.", "Dos fotos REALES de laboratorios escolares: una prueba de yodo en una placa de toque y una gradilla de pruebas de Benedict tras calentar. Toca cada punto. Aquí nada lleva nota.")}</p>
      <div class="cc-obs">${fig("jod", L("A white spotting tile with six wells: two dark blue-black, others pale or yellow", "Una placa de toque blanca con seis pocillos: dos negro azulados y los demás pálidos o amarillos"))}${fig("benedict", L("A rack of eight test tubes with yellow caps; the liquids range from green through brown to brick red", "Una gradilla de ocho tubos con tapones amarillos; los líquidos van del verde al marrón y al rojo ladrillo"))}</div>
      <div class="cc-note" role="status" aria-live="polite">${L("Tap a pin.", "Toca un punto.")}</div><p class="cc-credit">${creditLine(["jod", "benedict"])}</p>`;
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
    clearInterval(heatTimer);
    const st = sim.state;
    st.xp = st.xp || 0; st.tab = st.tab || "starch"; st.res = st.res || {}; st.goggles = !!st.goggles; st.lapses = st.lapses || 0;
    if (st.mseed == null) { st.mseed = Math.floor(Math.random() * MYSTERY.length); sim.saveState(); }
    const food = k => k === "mystery" ? Object.assign({ n: () => L("Mystery powder", "Polvo misterioso") }, MYSTERY[st.mseed]) : FOODS[k];

    host.innerHTML = "";
    const game = document.createElement("div"); game.className = "cc-game";
    game.innerHTML = `<div class="cc-hud"><div class="cc-hud__rank"><small>${L("Rank", "Rango")}</small><b></b></div><div class="cc-hud__xp"><span></span><div class="cc-hud__bar" aria-hidden="true"><i></i></div></div><div class="cc-hud__stars" aria-label="${L("Stars earned", "Estrellas ganadas")}"></div>
        <button type="button" class="ft-goggles" aria-pressed="false"></button></div>
      <div class="cc-tabs ft-tabs" role="tablist"></div>
      <div class="cc-split"><div class="cc-view"><div class="cc-stage3d" data-fallback="${L("3D view unavailable on this device: every control still works.", "Vista 3D no disponible en este dispositivo: todos los controles funcionan.")}"></div>
        <div class="cc-cams"><button type="button" data-cam="tab">${L("Zoom to station", "Acercar a la estación")}</button><button type="button" data-cam="mystery">${L("Whole bench", "Toda la mesa")}</button><span class="cc-hint">${L("Drag to orbit, scroll to zoom.", "Arrastra para girar, rueda para acercar.")}</span></div></div>
        <div class="cc-panel" aria-live="polite"></div></div>
      <div class="ft-gridwrap"></div><div class="cc-fin"></div><div class="cc-bonus"></div>`;
    host.append(game);
    game.querySelector(".cc-hud").append(muteButton());
    const stage = game.querySelector(".cc-stage3d"), panel = game.querySelector(".cc-panel"), tabs = game.querySelector(".ft-tabs"), gridwrap = game.querySelector(".ft-gridwrap"), fin = game.querySelector(".cc-fin"), bonus = game.querySelector(".cc-bonus");
    bench = mountBench(stage);
    const B = bench || new Proxy({}, { get: () => () => {} });   /* no-WebGL: same controls, no 3D */
    game.querySelectorAll("[data-cam]").forEach(b => b.addEventListener("click", () => B.zone(b.dataset.cam === "tab" ? st.tab : "mystery")));

    const gog = game.querySelector(".ft-goggles");
    const paintGog = () => { gog.textContent = st.goggles ? L("🥽 Goggles ON", "🥽 Gafas PUESTAS") : L("🥽 Put goggles on", "🥽 Ponte las gafas"); gog.setAttribute("aria-pressed", String(st.goggles)); gog.classList.toggle("is-on", st.goggles); };
    gog.addEventListener("click", () => { st.goggles = !st.goggles; sim.saveState(); paintGog(); sfx(st.goggles ? "ok" : "tick"); if (st.goggles) burstAt(gog, "#6fd6ff", 10); });
    paintGog();
    function safety(el, msg) { if (st.goggles) return true; st.lapses++; sim.saveState(); shake(gog); shake(el); sfx("bad"); sim.toast(msg, "info"); return false; }

    /* ---------------- scoring ---------------- */
    const ALLTABS = ["starch", "glucose", "protein", "lipid", "mystery"];
    function starsFor(t) {
      if (t === "mystery") return st.solved ? 3 : 0;
      const ok = Object.keys(st.res).filter(k => k.startsWith(t + ":") && st.res[k].ok && st.res[k].fair && !k.endsWith(":mystery")).length;
      return ok >= 8 ? 3 : ok >= 4 ? 2 : ok >= 1 ? 1 : 0;
    }
    const starStr = n => "★".repeat(n) + `<span style="opacity:.25">${"★".repeat(3 - n)}</span>`;
    function hud() {
      game.querySelector(".cc-hud__rank b").textContent = rankOf(st.xp);
      game.querySelector(".cc-hud__xp span").textContent = `${st.xp} XP`;
      game.querySelector(".cc-hud__bar i").style.width = Math.min(100, st.xp / MAXXP * 100) + "%";
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      game.querySelector(".cc-hud__stars").textContent = `★ ${total}/15`;
      const mUnlocked = Object.keys(st.res).length >= 4;
      tabs.innerHTML = ALLTABS.map((t, i) => {
        const lock = t === "mystery" && !mUnlocked;
        const name = t === "mystery" ? L("Mystery powder", "Polvo misterioso") : TESTS[t].tab();
        const sub = t === "mystery" ? (lock ? L("Do 4 tests to unlock", "Haz 4 pruebas para desbloquear") : L("Challenge", "Reto")) : TESTS[t].reagent();
        return `<button type="button" role="tab" class="cc-tab${st.tab === t ? " is-on" : ""}" aria-selected="${st.tab === t}" data-tab="${t}"${lock ? " aria-disabled=\"true\"" : ""}><small>${i < 4 ? L("Station", "Estación") + " " + (i + 1) : "★"} · ${sub}</small><b>${name}</b><i>${starStr(starsFor(t))}</i></button>`;
      }).join("");
      tabs.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => {
        if (b.getAttribute("aria-disabled")) { shake(b); sfx("bad"); sim.toast(L("Complete any 4 tests first to unlock the mystery powder.", "Completa 4 pruebas primero para desbloquear el polvo misterioso."), "info"); return; }
        if (st.tab === b.dataset.tab) return; st.tab = b.dataset.tab; sim.saveState(); sfx("tick"); clearInterval(heatTimer); B.heat(0); render(); hud();
      }));
    }
    function gain(n, el) { const before = rankOf(st.xp); st.xp += n; sim.saveState(); floatText(el, `+${n} XP`); hud(); const after = rankOf(st.xp); if (after !== before) { sfx("win"); const d = document.createElement("div"); d.className = "cc-rankup"; d.innerHTML = `<small>${L("Promoted", "Ascenso")}</small>${after}`; document.body.append(d); setTimeout(() => d.remove(), 2700); } }

    /* ---------------- results grid (the student's results table) ---------------- */
    function grid() {
      const keys = Object.keys(FOODS).concat(Object.keys(st.res).some(k => k.endsWith(":mystery")) ? ["mystery"] : []);
      gridwrap.innerHTML = `<h3 class="cc-h">${L("Your results table", "Tu tabla de resultados")}</h3><div class="ft-tablewrap"><table class="ft-grid"><thead><tr><th>${L("Food", "Alimento")}</th>${Object.keys(TESTS).map(t => `<th>${TESTS[t].tab()}<small>${TESTS[t].reagent()}</small></th>`).join("")}</tr></thead><tbody>
        ${keys.map(k => `<tr><th>${food(k).n()}</th>${Object.keys(TESTS).map(t => { const r = st.res[t + ":" + k]; return r ? `<td><i class="ft-sw" style="background:${hex(COLS[t][r.obs][0])}"></i>${COLS[t][r.obs][1]()}<b class="${r.said ? "y" : "n"}">${r.said ? "✓" : "✗"}</b></td>` : `<td class="ft-empty">–</td>`; }).join("")}</tr>`).join("")}
        </tbody></table></div><p class="cc-hint">${L("✓ = you concluded the nutrient is present, ✗ = absent. Every test is also logged in your Investigation Record.", "✓ = concluiste que el nutriente está presente, ✗ = ausente. Cada prueba también queda en tu Registro.")}</p>`;
    }

    /* ---------------- the station panels ---------------- */
    let run = null;   /* the test in progress (in memory; finished tests are saved) */
    function foodChips(t) {
      const keys = Object.keys(FOODS).concat(st.tab === "mystery" || Object.keys(st.res).length >= 4 ? ["mystery"] : []);
      return `<p class="cc-q">${L("1. Choose a food sample", "1. Elige una muestra de alimento")}</p><div class="cc-steps ft-foods">${keys.map(k => { const done = st.res[t + ":" + k]; return `<button type="button" class="cc-chip${run && run.food === k ? " is-on" : ""}${k === "mystery" ? " ft-myst" : ""}" data-food="${k}">${food(k).n()}${done ? " ✓" : ""}</button>`; }).join("")}</div>`;
    }
    const volRow = (id, label) => `<label class="cc-range">${label}: <b data-v="${id}">2.0</b> cm³<input type="range" min="0.5" max="4" step="0.5" value="2" data-r="${id}" aria-label="${label}"></label>`;

    function render() {
      clearInterval(heatTimer); clearInterval(bathTimer); B.heat(0);
      if (st.tab === "mystery") return renderMystery();
      const t = st.tab, T = TESTS[t];
      B.zone(t);
      const intro = {
        starch: L("Put a small sample of the food into a well of the spotting tile, then add 2 drops of iodine solution.", "Pon una pequeña muestra del alimento en un pocillo de la placa de toque y añade 2 gotas de solución de yodo."),
        glucose: L("Measure 2 cm³ of sample and 2 cm³ of Benedict's solution into a boiling tube. Heat it in the water bath at 80 °C for 5 minutes.", "Mide 2 cm³ de muestra y 2 cm³ de solución de Benedict en un tubo. Caliéntalo en el baño maría a 80 °C durante 5 minutos."),
        protein: L("Measure 2 cm³ of sample into a test tube, add an equal volume of Biuret solution and swirl to mix. No heating.", "Mide 2 cm³ de muestra en un tubo, añade el mismo volumen de solución de Biuret y agita en círculos para mezclar. Sin calentar."),
        lipid: L("Add 2 cm³ of ethanol to the sample and shake well so any fat dissolves. Then add an equal volume of water.", "Añade 2 cm³ de etanol a la muestra y agita bien para que se disuelva la grasa. Después añade el mismo volumen de agua."),
      }[t];
      const hazard = {
        starch: L("Iodine stains skin and clothes.", "El yodo mancha la piel y la ropa."),
        glucose: L("Hot water bath and Benedict's (irritant): goggles on.", "Baño maría caliente y Benedict (irritante): gafas puestas."),
        protein: L("Biuret contains sodium hydroxide (corrosive): goggles on.", "El Biuret contiene hidróxido de sodio (corrosivo): gafas puestas."),
        lipid: L("Ethanol is highly flammable: no flames nearby, goggles on.", "El etanol es muy inflamable: nada de llamas cerca, gafas puestas."),
      }[t];
      panel.innerHTML = `<h3 class="cc-h">${T.tab()} · ${T.reagent()}</h3><p class="cc-sub">${intro}<small>⚠ ${hazard}</small></p>${foodChips(t)}<div class="ft-steps"></div>`;
      panel.querySelectorAll("[data-food]").forEach(b => b.addEventListener("click", () => { clearInterval(heatTimer); B.heat(0); run = { food: b.dataset.food, t, step: 0, drops: 0, shakes: 0, vs: 2, vr: 2, temp: 20, mins: 0 }; B.select(run.food); sfx("pop"); if (t !== "starch") B.resetTube(t); render2(); panel.querySelectorAll("[data-food]").forEach(x => x.classList.toggle("is-on", x === b)); }));
      if (run && run.t === t) render2(); else run = null;
    }

    function render2() {
      const t = run.t, f = food(run.food), box = panel.querySelector(".ft-steps");
      const STEPS = {
        starch: [L("Add sample", "Añadir muestra"), L("2 drops of iodine", "2 gotas de yodo"), L("Read & decide", "Leer y decidir")],
        glucose: [L("Measure sample", "Medir muestra"), L("Add Benedict's", "Añadir Benedict"), L("Heat in bath", "Calentar"), L("Read & decide", "Leer y decidir")],
        protein: [L("Measure sample", "Medir muestra"), L("Add Biuret", "Añadir Biuret"), L("Swirl", "Agitar"), L("Read & decide", "Leer y decidir")],
        lipid: [L("Add ethanol", "Añadir etanol"), L("Shake", "Agitar"), L("Add water", "Añadir agua"), L("Read & decide", "Leer y decidir")],
      }[t];
      const track = `<ol class="cc-track">${STEPS.map((s, i) => `<li class="${i < run.step ? "done" : i === run.step ? "now" : ""}">${s}</li>`).join("")}</ol>`;
      const decideIdx = STEPS.length - 1;
      let body = "";
      if (run.step === decideIdx) body = decideHTML(t);
      else if (t === "starch") body = run.step === 0 ? `<button type="button" class="cc-btn" data-act="sample">${L("Put", "Poner")} ${f.n()} ${L("in a well", "en un pocillo")}</button>` : `<button type="button" class="cc-btn" data-act="drop">${L("Add a drop of iodine", "Añadir una gota de yodo")} (${run.drops}/2)</button>`;
      else if (t === "glucose") {
        if (run.step === 0) body = volRow("vs", L("Sample volume", "Volumen de muestra")) + `<button type="button" class="cc-btn" data-act="pourS">${L("Pour sample into tube", "Verter la muestra en el tubo")}</button>`;
        else if (run.step === 1) body = volRow("vr", L("Benedict's volume", "Volumen de Benedict")) + `<button type="button" class="cc-btn" data-act="pourR">${L("Add Benedict's solution", "Añadir solución de Benedict")}</button>`;
        else { const ready = Math.abs(bathT - run.temp) < 1;
          body = `<p class="cc-q">${L("Set the water bath temperature", "Ajusta la temperatura del baño")}</p><div class="cc-steps">${[40, 60, 80, 100].map(v => `<button type="button" class="cc-chip${run.temp === v ? " is-on" : ""}" data-tset="${v}" ${run.heating ? "disabled" : ""}>${v} °C</button>`).join("")}</div>
          <label class="cc-range">${L("Fine adjust", "Ajuste fino")}: <b data-v="temp">${run.temp}</b> °C<input type="range" min="20" max="100" step="5" value="${run.temp}" data-r="temp" aria-label="${L("Water bath temperature", "Temperatura del baño")}" ${run.heating ? "disabled" : ""}></label>
          <p class="cc-sub ft-bath" role="status">${L("Water in the bath now", "Agua del baño ahora")}: <b>${Math.round(bathT)} °C</b>${run.temp > 20 && !ready ? " · " + L("warming up…", "calentándose…") : ""}</p>
          <div class="cc-prog"><i style="width:${Math.min(100, run.mins / 5 * 100)}%"></i><span>${run.mins.toFixed(1)} / 5 min</span></div>
          <div class="cc-row">${run.heating ? `<button type="button" class="cc-btn cc-btn--ghost" data-act="out">${L("Take tube out now", "Sacar el tubo ya")}</button>` : `<button type="button" class="cc-btn" data-act="heat" ${ready && run.temp > 20 ? "" : "disabled"}>${ready && run.temp > 20 ? L("Place tube in bath & start timer", "Poner el tubo en el baño e iniciar el reloj") : L("Wait for the bath to reach the set temperature", "Espera a que el baño alcance la temperatura")}</button>`}</div>
          `; }
          if (run.step === 2) body += `<p class="cc-hint">${L("Timer runs fast: 1 lab minute every 2 seconds. Steam rises once the water is hot.", "El reloj va rápido: 1 minuto de laboratorio cada 2 segundos. Sale vapor cuando el agua está caliente.")}</p>`;
      } else if (t === "protein") {
        if (run.step === 0) body = volRow("vs", L("Sample volume", "Volumen de muestra")) + `<button type="button" class="cc-btn" data-act="pourS">${L("Pour sample into tube", "Verter la muestra en el tubo")}</button>`;
        else if (run.step === 1) body = volRow("vr", L("Biuret volume", "Volumen de Biuret")) + `<button type="button" class="cc-btn" data-act="pourR">${L("Add Biuret solution", "Añadir solución de Biuret")}</button>`;
        else body = `<button type="button" class="cc-btn" data-act="swirl">${L("Swirl the tube", "Agitar el tubo en círculos")}</button>`;
      } else if (t === "lipid") {
        if (run.step === 0) body = volRow("vs", L("Ethanol volume", "Volumen de etanol")) + `<button type="button" class="cc-btn" data-act="pourS">${L("Add ethanol to the sample", "Añadir etanol a la muestra")}</button>`;
        else if (run.step === 1) body = `<div class="cc-prog"><i style="width:${Math.min(100, run.shakes / 4 * 100)}%"></i><span>${L("Shaken", "Agitado")} ${run.shakes}/4</span></div><div class="cc-row"><button type="button" class="cc-btn" data-act="shake">${L("Shake!", "¡Agitar!")}</button><button type="button" class="cc-btn cc-btn--ghost" data-act="shakeDone">${L("Done shaking", "Terminar de agitar")}</button></div>`;
        else body = volRow("vr", L("Water volume", "Volumen de agua")) + `<button type="button" class="cc-btn" data-act="pourR">${L("Add water", "Añadir agua")}</button>`;
      }
      box.innerHTML = track + `<div class="ft-act">${body}</div><div class="cc-fb" role="status"></div>`;
      box.querySelectorAll("[data-r]").forEach(r => r.addEventListener("input", () => { run[r.dataset.r] = +r.value; box.querySelector(`[data-v="${r.dataset.r}"]`).textContent = r.dataset.r === "temp" ? r.value : (+r.value).toFixed(1); if (r.dataset.r === "temp") render2(); }));
      box.querySelectorAll("[data-tset]").forEach(b => b.addEventListener("click", () => { run.temp = +b.dataset.tset; sfx("tick"); render2(); }));
      if (t === "glucose") bathLoop(); else clearInterval(bathTimer);
      box.querySelectorAll("[data-act]").forEach(b => b.addEventListener("click", () => act(b.dataset.act, b)));
      box.querySelectorAll("[data-col]").forEach(b => b.addEventListener("click", () => { run.pick = +b.dataset.col; box.querySelectorAll("[data-col]").forEach(x => x.classList.toggle("is-on", x === b)); sfx("tick"); }));
      box.querySelectorAll("[data-yn]").forEach(b => b.addEventListener("click", () => decide(b.dataset.yn === "1", b)));
    }

    /* the TRUE observed colour index, from the food and how the method was carried out */
    function observe(t) {
      const f = food(run.food);
      if (t === "starch") return f.s ? 1 : 0;
      if (t === "protein") return f.p ? 1 : 0;
      if (t === "glucose") { const hf = run.temp >= 75 ? 1 : run.temp >= 60 ? .5 : 0; return Math.floor(f.g * hf * Math.min(1, run.mins / 5) + 1e-9); }
      if (t === "lipid") return f.f && run.shakes >= 3 ? 1 : 0;
    }
    function fairness(t) {
      const notes = [];
      if (t !== "starch" && t !== "lipid" && run.vs !== run.vr) notes.push(L("unequal volumes", "volúmenes distintos"));
      if (t === "lipid" && run.vs !== run.vr) notes.push(L("water not equal to ethanol", "agua distinta del etanol"));
      if (t === "glucose") { if (run.temp < 75) notes.push(L("bath too cool", "baño demasiado frío")); if (run.temp >= 95) notes.push(L("boiling: spitting risk", "hirviendo: riesgo de salpicaduras")); if (run.mins < 5) notes.push(L("heated under 5 min", "menos de 5 min")); }
      if (t === "lipid" && run.shakes < 3) notes.push(L("not shaken enough", "poco agitado"));
      return notes;
    }
    function methodStr(t) {
      const n = fairness(t);
      const base = { starch: L("spotting tile, 2 drops", "placa de toque, 2 gotas"), glucose: `${run.vs}+${run.vr} cm³, ${run.temp} °C, ${run.mins.toFixed(1)} min`, protein: `${run.vs}+${run.vr} cm³, ${L("no heat", "sin calor")}`, lipid: `${run.vs} cm³ ${L("ethanol", "etanol")}, ${L("shaken", "agitado")} x${run.shakes}, ${run.vr} cm³ ${L("water", "agua")}` }[t];
      return base + (n.length ? " (" + n.join("; ") + ")" : "");
    }

    function act(a, el) {
      const t = run.t, f = food(run.food);
      if (a === "sample") { B.sample(Object.keys(FOODS).concat("mystery").indexOf(run.food) % 8, run.food); run.step = 1; gain(5, el); sfx("pop"); }
      else if (a === "drop") {
        el.disabled = true;
        const i = Object.keys(FOODS).concat("mystery").indexOf(run.food) % 8;
        run.drops++; sfx("tick");
        if (run.drops < 2) { B.drop(i, FOOD_TINT(run.food), () => {}); setTimeout(() => render2(), 900); return; }
        const oc = COLS.starch[observe("starch")][0]; B.drop(i, oc, () => B.burst("starch", oc));
        setTimeout(() => { run.step = 2; render2(); }, reducedMs(1900)); return;
      }
      else if (a === "pourS") {
        if (t === "lipid" && !safety(el, L("Goggles first! Ethanol is flammable and irritates eyes.", "¡Primero las gafas! El etanol es inflamable e irrita los ojos."))) return;
        if (t === "protein" && !safety(el, L("Goggles first! Biuret contains corrosive sodium hydroxide.", "¡Primero las gafas! El Biuret contiene hidróxido de sodio corrosivo."))) return;
        const tint = t === "lipid" ? 0xf2f6fa : FOOD_TINT(run.food);
        B.fill(t, run.vs * .09, tint); run.step = 1; gain(5, el); sfx("pop");
      }
      else if (a === "pourR") {
        if (t === "glucose" && !safety(el, L("Goggles first! You are about to heat a chemical.", "¡Primero las gafas! Vas a calentar un reactivo."))) return;
        const tot = (run.vs + run.vr) * .09;
        if (t === "glucose") { B.fill(t, tot, BEN[0][0]); run.step = 2; }
        else if (t === "protein") { B.fill(t, tot, COLS.protein[0][0]); run.step = 2; }
        else if (t === "lipid") { B.fill(t, tot, 0xe8f4ff); const o = observe("lipid"); if (o) { B.cloud(1); B.burst("lipid", 0xffffff); } else if (food(run.food).f) B.cloud(.15); run.step = 3; }
        gain(5, el); sfx("pop");
      }
      else if (a === "swirl") { B.swirl(); const o = observe("protein"); setTimeout(() => B.fade("protein", COLS.protein[o][0], 1.6), 400); if (o) setTimeout(() => B.burst("protein", 0xb58cff), 1500); run.step = 3; sfx("pop"); setTimeout(render2, reducedMs(1700)); return; }
      else if (a === "shake") { if (!safety(el, L("Goggles first! Shaking ethanol can splash.", "¡Primero las gafas! Agitar etanol puede salpicar."))) return; run.shakes++; B.shake(); sfx("tick"); burstAt(el, "#e8f4ff", 6); }
      else if (a === "shakeDone") { if (run.shakes === 0) { shake(el); sfx("bad"); sim.toast(L("Shake the tube at least once so any fat can dissolve in the ethanol.", "Agita el tubo al menos una vez para que la grasa se disuelva en el etanol."), "info"); return; } run.step = 2; gain(5, el); }
      else if (a === "heat") {
        if (!safety(el, L("Goggles first! Hot liquids can spit.", "¡Primero las gafas! Los líquidos calientes pueden salpicar."))) return;
        if (run.temp >= 95) { sim.toast(L("Careful: near 100 °C the liquid can boil and spit out of the tube. The method says 80 °C.", "Cuidado: cerca de 100 °C el líquido puede hervir y salpicar. El método dice 80 °C."), "info"); }
        run.heating = true; run.mins = 0; B.intoBath(true); B.heat(run.temp >= 60 ? 1 : .3); sfx("pop");
        const target = observe.bind(null, "glucose");
        const startCol = BEN[0][0];
        heatTimer = setInterval(() => {
          run.mins = Math.round((run.mins + .5) * 10) / 10;
          const now = Math.floor(food(run.food).g * (run.temp >= 75 ? 1 : run.temp >= 60 ? .5 : 0) * Math.min(1, run.mins / 5) + 1e-9);
          B.fade("glucose", BEN[now][0], .9); B.display(run.temp, `${run.mins.toFixed(1)}m`);
          const bar = panel.querySelector(".cc-prog"); if (bar) { bar.querySelector("i").style.width = Math.min(100, run.mins / 5 * 100) + "%"; bar.querySelector("span").textContent = `${run.mins.toFixed(1)} / 5 min`; }
          if (run.mins >= 5) finishHeat(true);
        }, 1000);
        render2(); return;
      }
      else if (a === "out") { finishHeat(false); return; }
      render2();
    }
    function bathLoop() {
      clearInterval(bathTimer);
      const tick = () => {
        const target = run && run.t === "glucose" ? run.temp : 20, before = bathT;
        bathT += Math.sign(target - bathT) * Math.min(Math.abs(target - bathT), 5);
        B.display(bathT, run && run.heating ? `${run.mins.toFixed(1)}m` : undefined);
        B.steam(bathT >= 75 ? Math.min(1, (bathT - 70) / 15) : 0);
        if (!run || !run.heating) B.heat(bathT >= 60 ? .4 : 0);
        const s = panel.querySelector(".ft-bath b"); if (s) s.textContent = Math.round(bathT) + " °C";
        if (before !== bathT && Math.abs(bathT - target) < 1 && run && !run.heating) render2();
      };
      tick(); bathTimer = setInterval(tick, 400);
    }
    function finishHeat(full) {
      clearInterval(heatTimer); run.heating = false; B.heat(0); B.intoBath(false); B.display(run.temp, "");
      const o = observe("glucose"); B.fade("glucose", BEN[o][0], .5); if (o >= 3) B.burst("glucose", BEN[o][0]);
      if (!full) sim.toast(L("You took the tube out before 5 minutes. Note it: the colour may not have finished changing.", "Sacaste el tubo antes de 5 minutos. Anótalo: puede que el color no haya terminado de cambiar."), "info");
      sfx(full ? "ok" : "tick"); run.step = 3; render2();
    }

    function decideHTML(t) {
      const opts = COLS[t];
      return `<p class="cc-q">${L("What colour do you observe?", "¿Qué color observas?")}</p><div class="cc-opts cc-opts--row">${opts.map((c, i) => `<button type="button" class="cc-chip ft-colchip" data-col="${i}"><i class="ft-sw" style="background:${hex(c[0])}"></i>${c[1]()}</button>`).join("")}</div>
        <p class="cc-q">${L("So, is", "Entonces, ¿hay")} ${TESTS[t].nut()} ${L("present in", "en")} ${food(run.food).n()}?</p><div class="cc-row"><button type="button" class="cc-opt" data-yn="1">${L("Present", "Presente")}</button><button type="button" class="cc-opt" data-yn="0">${L("Absent", "Ausente")}</button></div>`;
    }

    function decide(said, el) {
      const t = run.t, box = panel.querySelector(".ft-steps"), fb = box.querySelector(".cc-fb");
      if (run.pick == null) { shake(el); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L("First tap the colour you can see in the tube or well.", "Primero toca el color que ves en el tubo o el pocillo."); return; }
      const obs = observe(t), truth = !!food(run.food)[TESTS[t].key], notes = fairness(t), fair = notes.length === 0;
      const readOk = run.pick === obs, conclOk = said === (obs > 0);
      el.classList.add(readOk && conclOk ? "good" : "bad");
      let msg;
      if (!readOk) { msg = L(`Look again: the colour is ${COLS[t][obs][1]().toLowerCase()}. `, `Mira otra vez: el color es ${COLS[t][obs][1]().toLowerCase()}. `); shake(el); sfx("bad"); }
      else if (!conclOk) { msg = L(`Your colour reading is right, but ${COLS[t][obs][1]().toLowerCase()} means ${obs ? "a POSITIVE" : "a NEGATIVE"} result. `, `Tu lectura del color es correcta, pero ${COLS[t][obs][1]().toLowerCase()} indica un resultado ${obs ? "POSITIVO" : "NEGATIVO"}. `); shake(el); sfx("bad"); }
      else { msg = L("Correct reading and conclusion. ", "Lectura y conclusión correctas. "); sfx("ok"); burstAt(el, "#7dffb4", 16); }
      if (t === "glucose" && obs > 0 && readOk) msg += L(`Benedict's scale: ${BEN.slice(0, obs + 1).map(c => c[1]().toLowerCase()).join(" → ")}, so this is ${["", "a little", "some", "a lot of", "very much"][obs]} reducing sugar. `, `Escala de Benedict: ${BEN.slice(0, obs + 1).map(c => c[1]().toLowerCase()).join(" → ")}, así que hay ${["", "un poco de", "algo de", "mucho", "muchísimo"][obs]} azúcar reductor. `);
      if (run.food === "sugar" && t === "glucose" && obs === 0) msg += L("Surprised? Table sugar is sucrose, a NON-reducing sugar, so Benedict's stays blue. ", "¿Te sorprende? El azúcar de mesa es sacarosa, un azúcar NO reductor, así que el Benedict sigue azul. ");
      if (!fair) msg += L(`Method warning: ${notes.join(", ")}. `, `Aviso de método: ${notes.join(", ")}. `) + (truth !== (obs > 0) ? L(`This gave a FALSE result: ${food(run.food).n()} really does contain ${TESTS[t].nut()}. Repeat it with the correct method.`, `Esto dio un resultado FALSO: ${food(run.food).n()} sí contiene ${TESTS[t].nut()}. Repítelo con el método correcto.`) : L("Repeat it with the correct method to be sure.", "Repítelo con el método correcto para estar seguro."));
      fb.className = "cc-fb " + (readOk && conclOk ? "good" : "bad"); fb.textContent = msg;
      if (!(readOk)) return;   /* must read the colour correctly before it is logged */
      const key = t + ":" + run.food, ok = readOk && conclOk && fair && truth === said;
      const prevStars = starsFor(t);
      st.res[key] = { obs, said, ok: readOk && conclOk, fair };
      sim.recordTrial({ test: TESTS[t].reagent(), food: food(run.food).n(), colour: COLS[t][obs][1](), result: said ? L("Present", "Presente") : L("Absent", "Ausente"), method: methodStr(t) });
      sim.setResult("tests_completed", Object.keys(st.res).length);
      sim.setResult("safety_lapses_goggles_off", st.lapses);
      if (ok) gain(20, el); else sim.saveState();
      if (starsFor(t) > prevStars) { sfx("win"); B.burst(t, 0xffd75e); }
      if (Object.keys(st.res).filter(k => k.startsWith(t + ":")).length === 1) sim.award("ft-" + t, { starch: L("Starch Spotter", "Detector de almidón"), glucose: L("Benedict Boss", "Jefe Benedict"), protein: L("Biuret Pro", "Experto en Biuret"), lipid: L("Emulsion Expert", "Experto en emulsiones") }[t]);
      grid(); hud(); check();
      const again = document.createElement("div"); again.className = "cc-row";
      again.innerHTML = `<button type="button" class="cc-btn cc-next">${L("Test another food", "Probar otro alimento")}</button>`;
      again.firstChild.addEventListener("click", () => { run = null; B.select(null); if (t !== "starch") B.resetTube(t); render(); });
      fb.after(again);
      box.querySelectorAll("[data-yn],[data-col]").forEach(x => x.disabled = true);
    }

    /* ---------------- mystery powder ---------------- */
    function renderMystery() {
      B.zone("mystery"); B.select("mystery");
      const done = Object.keys(TESTS).filter(t => st.res[t + ":mystery"]);
      panel.innerHTML = `<h3 class="cc-h">${L("Mystery powder", "Polvo misterioso")}</h3>
        <p class="cc-sub">${L("An unlabelled white powder from a sports nutrition company. Go to each station, choose <b>Mystery powder</b> as the food and test it. Then use YOUR results to identify what it contains.", "Un polvo blanco sin etiqueta de una empresa de nutrición deportiva. Ve a cada estación, elige <b>Polvo misterioso</b> como alimento y analízalo. Después usa TUS resultados para identificar qué contiene.")}<small>${L("Tests done on the powder", "Pruebas hechas al polvo")}: ${done.length}/4 ${done.map(t => TESTS[t].tab()).join(", ")}</small></p>
        <div class="cc-tgs">${Object.keys(TESTS).map(t => `<label class="cc-tg"><input type="checkbox" data-n="${TESTS[t].key}" ${st.solved ? "disabled" : ""}><span><b>${TESTS[t].nut()}</b><small>${st.res[t + ":mystery"] ? COLS[t][st.res[t + ":mystery"].obs][1]() : L("not tested yet", "aún sin probar")}</small></span></label>`).join("")}</div>
        <div class="cc-row"><button type="button" class="cc-btn cc-btn--big" data-act="ident" ${st.solved ? "disabled" : ""}>${L("Submit identification", "Enviar identificación")}</button></div><div class="cc-fb" role="status">${st.solved ? L("Solved! ★★★", "¡Resuelto! ★★★") : ""}</div>`;
      const btn = panel.querySelector("[data-act=ident]"), fb = panel.querySelector(".cc-fb");
      btn.addEventListener("click", () => {
        if (done.length < 4) { shake(btn); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L(`Test the powder at all four stations first (${done.length}/4 done). A scientist bases a conclusion on evidence, not a guess.`, `Analiza el polvo en las cuatro estaciones primero (${done.length}/4 hechas). Un científico concluye con evidencia, no adivinando.`); return; }
        const m = MYSTERY[st.mseed], picks = {}; panel.querySelectorAll("[data-n]").forEach(c => picks[c.dataset.n] = c.checked);
        const wrong = Object.keys(TESTS).filter(t => picks[TESTS[t].key] !== !!m[TESTS[t].key]);
        if (!wrong.length) { st.solved = 1; sim.setResult("mystery_powder_identified", true); gain(60, btn); sfx("win"); B.burst("mystery", 0x6fd6ff); sim.award("ft-mystery", L("Powder Detective", "Detective de polvos")); fb.className = "cc-fb good"; fb.textContent = L("Correct! Your evidence matches the powder exactly. ★★★", "¡Correcto! Tu evidencia coincide exactamente con el polvo. ★★★"); hud(); check(); }
        else { shake(btn); sfx("bad"); fb.className = "cc-fb bad"; fb.textContent = L(`Not quite: check ${wrong.map(t => TESTS[t].nut()).join(", ")} against your results. If a test was done with the wrong method, repeat it.`, `Todavía no: revisa ${wrong.map(t => TESTS[t].nut()).join(", ")} con tus resultados. Si alguna prueba se hizo con un método incorrecto, repítela.`); }
      });
    }

    /* ---------------- finish ---------------- */
    function check() {
      const all = Object.keys(TESTS).every(t => starsFor(t) > 0) && st.solved;
      if (!all) { fin.innerHTML = ""; if (!bonus.dataset.on) bonus.innerHTML = `<p class="cc-credit" style="color:#9db4c4">${L("The bonus game unlocks when every station has a correct result and the mystery powder is solved.", "El juego extra se desbloquea cuando cada estación tiene un resultado correcto y el polvo misterioso está resuelto.")}</p>`; return; }
      const total = ALLTABS.reduce((a, t) => a + starsFor(t), 0);
      fin.innerHTML = `<div class="cc-finish"><div class="cc-finish__badge" aria-hidden="true">🧪</div><div><p class="cc-launch__t">${L("Practical complete!", "¡Práctica completada!")}</p>
        <p>${L("You have results from all four tests and identified the mystery powder. Keep testing foods for more stars, try the bonus game, then go on to Record and Explain.", "Tienes resultados de las cuatro pruebas y has identificado el polvo misterioso. Sigue probando alimentos para ganar estrellas, prueba el juego extra y continúa con Registro y Explicación.")}</p>
        <div class="cc-stats"><span><b>${rankOf(st.xp)}</b>${L("rank", "rango")}</span><span><b>${st.xp}</b>XP</span><span><b>${total}/15</b>${L("stars", "estrellas")}</span><span><b>${sim.trials.length}</b>${L("tests logged", "pruebas")}</span></div></div></div>`;
      if (!st.done) { st.done = 1; sim.saveState(); sim.award("ft-chief", L("Food Test Master", "Maestro de pruebas de alimentos")); burstAt(fin.firstElementChild, "#7dffb4", 26); }
      sim.setScienceMethod({
        observation: L("Iodine turns some foods blue-black on a spotting tile and stays orange-brown on others; after heating with Benedict's, tubes range from blue to brick red.", "El yodo vuelve negro azulados algunos alimentos en la placa de toque y se queda naranja pardo en otros; tras calentar con Benedict, los tubos van del azul al rojo ladrillo."),
        question: L("Which of these foods contain starch, glucose (reducing sugar), protein and fat, and how can colour changes show us?", "¿Qué alimentos contienen almidón, glucosa (azúcar reductor), proteína y grasa, y cómo lo muestran los cambios de color?"),
        hypothesis: L("If whole milk is tested with Benedict's, Biuret and the emulsion test, then all three will be positive, because milk is a complete food for young mammals containing lactose (a reducing sugar), protein and fat.", "Si se analiza la leche entera con Benedict, Biuret y la prueba de la emulsión, las tres darán positivo, porque la leche es un alimento completo para mamíferos jóvenes con lactosa (azúcar reductor), proteína y grasa."),
        variables: L("Independent = the food tested; dependent = the colour change (and, for Benedict's, how far along blue-green-yellow-orange-brick red it goes); controlled = equal volumes of sample and reagent (2 cm³ each), number of drops, water bath at 80 °C for 5 minutes, and how long the emulsion tube is shaken.", "Independiente = el alimento analizado; dependiente = el cambio de color (y, en Benedict, hasta dónde llega en azul-verde-amarillo-naranja-rojo ladrillo); controladas = volúmenes iguales de muestra y reactivo (2 cm³ cada uno), número de gotas, baño maría a 80 °C durante 5 minutos y el tiempo de agitación de la emulsión."),
        results: L("See the results table and the Investigation Record: one row per test, with the food, the observed colour, the conclusion and the method used.", "Ver la tabla de resultados y el Registro: una fila por prueba, con el alimento, el color observado, la conclusión y el método usado."),
        analysis: L("Bread and potato contain starch; apple juice, milk and bread contain reducing sugar in different amounts; egg white, milk, peanuts and bread contain protein; milk, oil and peanuts contain fat. Table sugar gave no positive result because sucrose is not a reducing sugar. Under-heating or not shaking gave false negatives.", "El pan y la patata contienen almidón; el zumo de manzana, la leche y el pan contienen azúcar reductor en distintas cantidades; la clara de huevo, la leche, los cacahuetes y el pan contienen proteína; la leche, el aceite y los cacahuetes contienen grasa. El azúcar de mesa no dio positivo porque la sacarosa no es un azúcar reductor. Calentar poco o no agitar dio falsos negativos."),
        conclusion: L("Iodine (blue-black), Benedict's heated at 80 °C for 5 minutes (green to brick red), Biuret (lilac/purple) and the emulsion test (cloudy white) identify starch, reducing sugar, protein and fat. Many foods contain more than one nutrient; milk contained all three of sugar, protein and fat, supporting the hypothesis.", "El yodo (negro azulado), el Benedict a 80 °C durante 5 minutos (de verde a rojo ladrillo), el Biuret (lila/morado) y la prueba de la emulsión (blanco turbio) identifican almidón, azúcar reductor, proteína y grasa. Muchos alimentos contienen más de un nutriente; la leche contenía azúcar, proteína y grasa, lo que apoya la hipótesis."),
        reflection: L("The tests are qualitative: judging colours by eye is subjective. Using standards of known glucose concentration or a colorimeter would make Benedict's quantitative, and repeating each test would make the results more reliable.", "Las pruebas son cualitativas: juzgar colores a simple vista es subjetivo. Usar patrones de concentración conocida o un colorímetro haría cuantitativo el Benedict, y repetir cada prueba haría los resultados más fiables."),
      });
      if (!bonus.dataset.on) { bonus.dataset.on = "1"; bonus.innerHTML = ""; bonus.append(mysteryCard({ lang: getLang(), questions: BONUS(), onFinish(s) { sim.setResult("bonus_game_best_score", Math.max(s.score || 0, sim.state.bonus || 0)); sim.state.bonus = Math.max(s.score || 0, sim.state.bonus || 0); sim.saveState(); sim.toast(L(`Bonus game complete - score ${s.score}, ${s.accuracy}% accuracy.`, `Juego extra completo - puntuación ${s.score}, ${s.accuracy}% de acierto.`), "info"); } })); }
    }

    hud(); grid(); render(); check();
  },
};

function FOOD_TINT(k) { return { juice: 0xe8a33a, bread: 0xe6d2a8, milk: 0xf4f1e6, egg: 0xf0ecd0, potato: 0xefe4c0, oil: 0xe8c94a, sugar: 0xf8f8f8, peanut: 0xc9a57a, mystery: 0xf2f6fa }[k]; }
function reducedMs(ms) { return document.documentElement.getAttribute("data-reduced-motion") === "on" ? 50 : ms; }

/* bonus-only questions (never the assessed Knowledge Check) */
function BONUS() {
  return [
    { q: L("Which reagent tests for starch?", "¿Qué reactivo detecta el almidón?"), options: [L("Iodine solution", "Solución de yodo"), L("Biuret solution", "Solución de Biuret"), L("Benedict's solution", "Solución de Benedict")], answer: 0, hook: L("Iodine + starch = blue-black.", "Yodo + almidón = negro azulado.") },
    { q: L("Which test needs a water bath?", "¿Qué prueba necesita baño maría?"), options: [L("Biuret test", "Prueba de Biuret"), L("Benedict's test", "Prueba de Benedict"), L("Emulsion test", "Prueba de la emulsión")], answer: 1, hook: L("Benedict's: 80 °C for 5 minutes.", "Benedict: 80 °C durante 5 minutos.") },
    { q: L("Biuret turns which colour with protein?", "¿De qué color se vuelve el Biuret con proteína?"), options: [L("Brick red", "Rojo ladrillo"), L("Blue-black", "Negro azulado"), L("Lilac / purple", "Lila / morado")], answer: 2, hook: L("Protein makes Biuret purple.", "La proteína vuelve morado el Biuret.") },
    { q: L("Why must there be no flames near the emulsion test?", "¿Por qué no puede haber llamas cerca de la prueba de la emulsión?"), options: [L("Ethanol is flammable", "El etanol es inflamable"), L("Fat melts in heat", "La grasa se derrite"), L("Water would boil", "El agua herviría")], answer: 0, hook: L("Ethanol catches fire easily.", "El etanol arde con facilidad.") },
    { q: L("Which Benedict's colour shows the MOST reducing sugar?", "¿Qué color de Benedict indica MÁS azúcar reductor?"), options: [L("Green", "Verde"), L("Brick red", "Rojo ladrillo"), L("Yellow", "Amarillo")], answer: 1, hook: L("Blue → green → yellow → orange → brick red.", "Azul → verde → amarillo → naranja → rojo ladrillo.") },
    { q: L("Table sugar stays blue with Benedict's because sucrose is...", "El azúcar de mesa sigue azul con Benedict porque la sacarosa es...") , options: [L("a non-reducing sugar", "un azúcar no reductor"), L("a protein", "una proteína"), L("a type of fat", "un tipo de grasa")], answer: 0, hook: L("Benedict's only detects reducing sugars.", "El Benedict solo detecta azúcares reductores.") },
    { type: "order", topic: L("Emulsion test", "Prueba de la emulsión"), q: L("Which step comes {pos}?", "¿Qué paso es el {pos}?"), pos: "first", items: [L("Add ethanol to the food", "Añadir etanol al alimento"), L("Shake the tube", "Agitar el tubo"), L("Add an equal volume of water", "Añadir el mismo volumen de agua"), L("Look for a cloudy emulsion", "Buscar una emulsión turbia")], hook: L("Ethanol first, water second.", "Primero etanol, después agua.") },
    { type: "match", topic: L("Positive results", "Resultados positivos"), q: L("What is a positive result for {a}?", "¿Cuál es el resultado positivo de {a}?"), pairs: [[L("iodine", "yodo"), L("blue-black", "negro azulado")], [L("Benedict's", "Benedict"), L("brick red", "rojo ladrillo")], [L("Biuret", "Biuret"), L("purple", "morado")], [L("emulsion test", "la emulsión"), L("cloudy white", "blanco turbio")]], hook: L("Four tests, four colours.", "Cuatro pruebas, cuatro colores.") },
  ];
}

mountActivity({ simulation }).catch(e => {
  console.error("Activity failed to start:", e);
  const r = document.getElementById("lab-root");
  if (r) r.innerHTML = '<p class="nav-empty">Something went wrong. Please refresh.</p>';
});
