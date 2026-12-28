import { getLang } from "../../../../../../../engine/i18n.js?v=10";
import { fmtMassKg } from "../../../../../../../engine/locale.js";
import { sfx, muteButton } from "../../../../../../../engine/game/audio.js?v=22";
import { FRAMES, moisture, GEAR, season, wildHealthy, quality, stall, costs, FAMILY_NEED, WAGE, helperNeeded } from "./model.js?v=1";
import { createStage } from "./scene.js?v=4";
import { mountWaggle } from "./waggle.js?v=4";

const L = (en, es) => getLang() === "es" ? es : en;
const $ = n => (n < -0.5 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString(getLang() === "es" ? "es-ES" : "en-NZ");
const PH = f => new URL("./photos/" + f, import.meta.url).href;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const credit = () => `<p class="hv-credit">${L("Photos: Diego Urrutia Guevara", "Fotos: Diego Urrutia Guevara")}</p>`;

function css() {
  if (document.getElementById("hv-css")) return;
  const s = el("style"); s.id = "hv-css"; s.textContent = `
.hv{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;--hv-gold:#f2b521;--hv-dark:#23170a}
.hv-shell{min-width:0;background:radial-gradient(120% 100% at 50% 0,#4a300f,#1a1006);color:#fff8e8;border-radius:22px;padding:14px;box-shadow:0 18px 40px rgba(40,22,0,.35)}
.hv-tabs{display:flex;gap:8px;overflow-x:auto;padding-bottom:8px}
.hv-tab{flex:0 0 auto;min-height:44px;padding:8px 14px;border-radius:999px;border:2px solid rgba(255,214,120,.4);background:transparent;color:#fff8e8;font:inherit;font-weight:700;cursor:pointer}
.hv-tab[aria-selected=true]{background:var(--hv-gold);color:var(--hv-dark);border-color:var(--hv-gold)}
.hv-todo{background:rgba(242,181,33,.16);border-left:5px solid var(--hv-gold);border-radius:10px;padding:10px 14px;margin:4px 0 10px;font-weight:700}
.hv-main{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:14px;align-items:start}
@media(max-width:860px){.hv-main{grid-template-columns:1fr}}
.hv-stage{position:relative;aspect-ratio:4/3;border-radius:16px;overflow:hidden;background:#b6ddf2}
@media(min-width:861px){.hv-stage{position:sticky;top:12px}}
.hv-stage .gk-mute{position:absolute;right:10px;top:10px;z-index:2}
.hv-hud{position:absolute;left:10px;bottom:10px;display:flex;flex-wrap:wrap;gap:6px;pointer-events:none}
.hv-chip{background:rgba(20,12,3,.82);color:#fff;border-radius:999px;padding:5px 11px;font-size:.85rem;font-weight:700}
.hv-panel{display:grid;gap:10px;min-width:0}
.hv-panel h3{margin:0;color:var(--hv-gold);font-size:1.15rem}
.hv-panel p{margin:0;line-height:1.45}
.hv-btn{min-height:48px;padding:10px 16px;border-radius:14px;border:0;background:var(--hv-gold);color:var(--hv-dark);font:inherit;font-weight:800;cursor:pointer;box-shadow:0 4px 0 #8a5c05}
.hv-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #8a5c05}
.hv-btn[disabled]{opacity:.45;cursor:default}
.hv-btn.alt{background:#fff3d6;box-shadow:0 4px 0 #b59a5c}
.hv-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.hv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
.hv-card{border:2px solid rgba(255,214,120,.3);background:rgba(255,255,255,.07);color:#fff8e8;border-radius:12px;padding:10px;font:inherit;text-align:left;cursor:pointer;min-height:64px}
.hv-card[aria-pressed=true]{border-color:var(--hv-gold);background:rgba(242,181,33,.28)}
.hv-card small{display:block;opacity:.85;font-size:.8rem}
.hv-msg{min-height:1.4em;font-weight:700;background:rgba(0,0,0,.3);border-radius:10px;padding:8px 12px}
.hv-bar{height:16px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden}
.hv-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#f2b521,#ffe08a)}
.hv label{display:block;font-weight:700}
.hv input[type=range]{width:100%;accent-color:var(--hv-gold);min-height:32px}
.hv table{width:100%;border-collapse:collapse;font-size:.95rem}
.hv td{padding:5px 4px;border-bottom:1px solid rgba(255,255,255,.14)}
.hv td:last-child{text-align:right;font-weight:800}
.hv-photo{width:100%;border-radius:12px;display:block;max-height:220px;object-fit:cover}
.hv-credit{font-size:.75rem;opacity:.75;margin:4px 0 0}
.hv-obs{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.hv-pop{animation:hvpop .5s ease}@keyframes hvpop{40%{transform:scale(1.06)}}
[data-reduced-motion=on] .hv-pop{animation:none}`;
  document.head.append(s);
}

/* ---------------- orient + observation ---------------- */
export function orient(host) {
  css();
  host.innerHTML = `<img class="hv-photo" style="max-height:320px" src="${PH("hive-smoker.jpg")}" alt="${L("A wooden bee hive with a smoker on top", "Una colmena de madera con un ahumador encima")}">${credit()}
  <p style="margin-top:10px"><strong>${L("Welcome to the course.", "Te damos la bienvenida al curso.")}</strong> ${L("Science is how we find out what really happens, so that we can make good decisions. Here those decisions feed a family, give people jobs and look after wild bees.", "La ciencia es la forma de averiguar qué ocurre de verdad para tomar buenas decisiones. Aquí esas decisiones alimentan a una familia, dan trabajo y cuidan a las abejas silvestres.")}</p>
  <p style="margin-top:8px"><strong>${L("Honeycomb", "El panal")}</strong>: ${L("six-sided wax cells that bees build to store honey and pollen and to raise young bees. Hexagons fit with no gaps and use very little wax.", "celdas de cera de seis lados que las abejas construyen para guardar miel y polen y criar a las nuevas abejas. Los hexágonos encajan sin huecos y gastan muy poca cera.")}</p>`;
}
export function observation(host, sim) {
  css();
  const notes = [
    ["bees-comb.jpg", L("Bees crowd over the comb", "Las abejas se amontonan sobre el panal"), L("Thousands of workers share the jobs: cleaning, feeding young bees, building, guarding and foraging.", "Miles de obreras se reparten el trabajo: limpiar, alimentar crías, construir, vigilar y buscar comida.")],
    ["frames.jpg", L("Some cells look sealed, some open", "Algunas celdas están selladas y otras abiertas"), L("Ripe honey is sealed under a wax cap. Open cells may still hold watery nectar, or young bees.", "La miel madura se sella con una tapa de cera. Las celdas abiertas pueden tener aún néctar aguado, o crías.")],
    ["hive-garden.jpg", L("Hives stand among many plants", "Las colmenas están rodeadas de plantas"), L("Bees can only make honey from the flowers they can reach. The land around a hive matters as much as the hive.", "Las abejas solo pueden hacer miel con las flores a su alcance. El terreno importa tanto como la colmena.")]
  ];
  host.innerHTML = ""; const g = el("div", "hv-obs");
  notes.forEach(([f, title, text], i) => {
    const c = el("figure", "panel"); c.style.margin = "0";
    c.innerHTML = `<img class="hv-photo" src="${PH(f)}" alt="${title}"><button type="button" class="btn" style="margin-top:8px;width:100%">${L("Notice: ", "Observa: ")}${title}</button><figcaption aria-live="polite" style="margin-top:8px"></figcaption>`;
    c.querySelector("button").addEventListener("click", () => { c.querySelector("figcaption").textContent = text; c.classList.add("hv-pop"); sim.mark("noticed_" + i); });
    g.append(c);
  });
  const bees = [
    ["bees-close.jpg", L("Honey bee", "Abeja de la miel"), L("Apis mellifera", "Apis mellifera"), L("Lives in big colonies and stores honey. This is the bee a beekeeper looks after.", "Vive en grandes colonias y almacena miel. Es la abeja que cuida un apicultor."), "Diego Urrutia Guevara", "", ""],
    ["bee-bumble.jpg", L("Bumblebee", "Abejorro"), "Bombus terrestris", L("Big and furry, in small colonies. It can shake pollen loose by buzzing, which helps crops such as tomatoes.", "Grande y peludo, en colonias pequeñas. Suelta el polen haciéndolo vibrar, lo que ayuda a cultivos como el tomate."), "Ivar Leidus", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:Bombus_terrestris_queen_-_Tilia_cordata_-_Keila.jpg"],
    ["bee-leafcutter.jpg", L("Leafcutter bee", "Abeja cortadora de hojas"), "Megachile", L("Lives alone. It builds its nest cells from neat pieces of leaf, inside hollow stems or holes in wood.", "Vive sola. Construye las celdas del nido con trocitos de hoja, en tallos huecos o agujeros en la madera."), "Bob Peterson", "CC BY-SA 2.0", "https://commons.wikimedia.org/wiki/File:Leaf-cutter_Bee_on_Carolina_Redroot_(7450476432).jpg"],
    ["bee-masked.jpg", L("Masked bee", "Abeja enmascarada"), "Hylaeus", L("Small, smooth and lives alone. It carries pollen inside its body instead of on its legs.", "Pequeña, lisa y solitaria. Lleva el polen dentro del cuerpo en vez de en las patas."), "Gideon Pisanty", "CC BY 3.0", "https://commons.wikimedia.org/wiki/File:Hylaeus_rubicola_female_2.jpg"]
  ];
  const head = el("div"); head.innerHTML = `<h3 style="margin:22px 0 4px">${L("Meet the bees", "Conoce a las abejas")}</h3><p style="margin:0 0 10px">${L("There are about 20,000 kinds of bee. Only a few make honey that people harvest, but many of them pollinate. Tap each one.", "Hay unas 20.000 especies de abejas. Solo unas pocas producen miel que cosechamos, pero muchas polinizan. Toca cada una.")}</p>`;
  const g2 = el("div", "hv-obs");
  bees.forEach(([f, name, latin, text, author, lic, url], i) => {
    const c = el("figure", "panel"); c.style.margin = "0";
    c.innerHTML = `<img class="hv-photo" src="${PH(f)}" alt="${name}"><button type="button" class="btn" style="margin-top:8px;width:100%">${name}</button><figcaption aria-live="polite" style="margin-top:8px"></figcaption><small>${L("Photo", "Foto")}: ${url ? `<a href="${url}" target="_blank" rel="noopener">${author}</a>, ${lic}` : author}</small>`;
    c.querySelector("button").addEventListener("click", () => { c.querySelector("figcaption").innerHTML = `<i>${latin}</i>. ${text}`; c.classList.add("hv-pop"); sim.mark("met_bee_" + i); });
    g2.append(c);
  });
  host.append(g, el("div", null, credit()), head, g2);
}

/* ---------------- the business ---------------- */
let stage = null;
export function investigate(host, sim) {
  css();
  stage?.stop(); stage = null;
  host.innerHTML = "";
  const st = sim.state;
  st.hv = st.hv || { tab: "kit", gear: [], taken: Array(8).fill(false), x: {}, hives: 6, plots: 1, nests: 0, price: 12, fund: 0 };
  const S = st.hv, save = () => sim.saveState();
  const root = el("div", "hv"), shell = el("div", "hv-shell"), tabs = el("div", "hv-tabs"), todo = el("div", "hv-todo"), main = el("div", "hv-main"), stageBox = el("div", "hv-stage"), panel = el("div", "hv-panel");
  tabs.setAttribute("role", "tablist"); todo.setAttribute("aria-live", "polite");
  const hud = el("div", "hv-hud");
  main.append(stageBox, panel); shell.append(tabs, todo, main); root.append(shell); host.append(root);
  stage = createStage(stageBox);
  if (!stage) stageBox.innerHTML = `<img src="${PH("hive-garden.jpg")}" alt="" style="width:100%;height:100%;object-fit:cover">`;
  stageBox.append(muteButton(getLang()), hud);
  const chips = (...list) => hud.innerHTML = list.map(c => `<span class="hv-chip">${c}</span>`).join("");
  const log = (test, row = {}) => sim.recordTrial({ test, hives: "-", plots: "-", nests: "-", honey: "-", wild: "-", money: "-", ...row });

  const TABS = [["kit", L("1 Kit up", "1 Equipo")], ["hive", L("2 Open hive", "2 Colmena")], ["extract", L("3 Extract", "3 Extraer")], ["valley", L("4 Valley", "4 Valle")], ["stall", L("5 Stall", "5 Puesto")], ["books", L("6 Accounts", "6 Cuentas")]];
  const ready = { kit: () => true, hive: () => true, extract: () => true, valley: () => true, stall: () => !!S.run, books: () => !!S.sale };
  function go(id) { S.tab = id; save(); [...tabs.children].forEach(b => b.setAttribute("aria-selected", b.dataset.id === id)); panel.innerHTML = ""; hud.innerHTML = ""; (ready[id]() ? views[id] : locked)(id); }
  TABS.forEach(([id, name]) => { const b = el("button", "hv-tab", name); b.type = "button"; b.dataset.id = id; b.setAttribute("role", "tab"); b.addEventListener("click", () => { sfx.play("click"); go(id); }); tabs.append(b); });
  const next = (id, label) => { const b = el("button", "hv-btn alt", label); b.type = "button"; b.addEventListener("click", () => go(id)); return b; };
  const btn = (label, fn, cls = "") => { const b = el("button", "hv-btn " + cls, label); b.type = "button"; b.addEventListener("click", fn); return b; };
  function locked(id) {
    const need = id === "stall" ? "valley" : "stall";
    stage?.valleyWorld({ hives: S.hives, plots: S.plots, nests: S.nests, wild: 30 });
    todo.textContent = need === "valley" ? L("First run a season in the valley, so you have honey to sell.", "Primero juega una temporada en el valle para tener miel que vender.") : L("First sell at your stall, so you have money to count.", "Primero vende en tu puesto para tener dinero que contar.");
    panel.append(next(need, need === "valley" ? L("Go to the valley", "Ir al valle") : L("Go to the stall", "Ir al puesto")));
  }

  const views = {
    kit() {
      stage?.hiveWorld(FRAMES, Array(8).fill(false), null);
      todo.textContent = L("Becoming a beekeeper: tap the six things a new keeper needs, then check your kit.", "Cómo ser apicultor: toca las seis cosas que necesita alguien que empieza y revisa tu equipo.");
      const names = {
        veil: [L("Suit and veil", "Traje y velo"), L("light colour", "color claro")], gloves: [L("Gloves", "Guantes"), ""], smoker: [L("Smoker", "Ahumador"), ""], tool: [L("Hive tool", "Palanca de colmena"), L("opens the boxes", "abre las cajas")],
        course: [L("Beginners' course", "Curso para principiantes"), L("or a local club", "o un club local")], register: [L("Register your hives", "Registrar tus colmenas"), L("with the local authority", "ante la autoridad local")],
        perfume: [L("Strong perfume", "Perfume fuerte"), ""], fleece: [L("Black fuzzy jumper", "Jersey negro de pelo"), ""], radio: [L("Loud speaker", "Altavoz a todo volumen"), ""]
      };
      const why = { perfume: L("strong scents can upset bees", "los olores fuertes pueden alterar a las abejas"), fleece: L("dark, fuzzy cloth is more likely to be stung", "la ropa oscura y peluda recibe más picaduras"), radio: L("noise and vibration disturb the colony", "el ruido y la vibración molestan a la colonia") };
      panel.innerHTML = `<h3>${L("Becoming a beekeeper", "Cómo ser apicultor")}</h3><img class="hv-photo" style="max-height:150px" src="${PH("smoker.jpg")}" alt="${L("A real bee smoker", "Un ahumador de apicultura real")}">${credit()}`;
      const grid = el("div", "hv-grid"), msg = el("div", "hv-msg"); msg.setAttribute("aria-live", "polite");
      [0, 6, 1, 4, 7, 2, 5, 8, 3].forEach(i => {
        const g = GEAR[i], b = el("button", "hv-card", `<strong>${names[g.id][0]}</strong><small>${names[g.id][1]}</small>`); b.type = "button";
        b.setAttribute("aria-pressed", S.gear.includes(g.id));
        b.addEventListener("click", () => { const at = S.gear.indexOf(g.id); at < 0 ? S.gear.push(g.id) : S.gear.splice(at, 1); b.setAttribute("aria-pressed", at < 0); save(); sfx.play("click"); msg.textContent = at < 0 && !g.ok ? L("Think again: ", "Piénsalo: ") + why[g.id] + "." : ""; });
        grid.append(b);
      });
      panel.append(grid, btn(L("Check my kit", "Revisar mi equipo"), () => {
        const good = GEAR.filter(g => g.ok && S.gear.includes(g.id)).length, bad = GEAR.filter(g => !g.ok && S.gear.includes(g.id));
        if (good === 6 && !bad.length) { msg.textContent = L("Ready. You are kitted, trained and registered.", "Preparado. Tienes equipo, formación y registro."); sfx.play("levelup"); log(L("Kit", "Equipo")); sim.mark("kit_ready"); panel.append(next("hive", L("Open your first hive", "Abre tu primera colmena"))); }
        else msg.textContent = bad.length ? L("Leave behind: ", "Deja fuera: ") + bad.map(g => names[g.id][0] + " (" + why[g.id] + ")").join("; ") : L(`You have ${good} of the 6 things you need. Which are missing?`, `Tienes ${good} de las 6 cosas necesarias. ¿Cuáles faltan?`);
      }), msg);
    },
    hive() {
      let calmBees = !!S.smoked, sel = 0;
      const w = stage?.hiveWorld(FRAMES, S.taken, i => { sel = i; toggle(i); });
      if (calmBees) w?.puff(0);
      todo.textContent = L("Puff smoke first. Then take only frames with at least 80% of cells capped, and leave at least 3 frames for the bees.", "Primero echa humo. Después saca solo cuadros con al menos el 80 % de celdas operculadas y deja 3 o más para las abejas.");
      panel.innerHTML = `<h3>${L("Harvest time", "Hora de cosechar")}</h3><p>${L("Smoke hides the bees' alarm scent and makes them busy eating honey, so they stay calmer. Capped means sealed with wax: the honey under it is ripe.", "El humo tapa el olor de alarma y hace que las abejas se pongan a comer miel, así que se calman. Operculado significa sellado con cera: esa miel está madura.")}</p>`;
      const msg = el("div", "hv-msg"); msg.setAttribute("aria-live", "polite");
      const grid = el("div", "hv-grid");
      const cards = FRAMES.map((c, i) => { const b = el("button", "hv-card", `<strong>${L("Frame", "Cuadro")} ${i + 1}</strong><small>${c}% ${L("capped", "operculado")}</small>`); b.type = "button"; b.addEventListener("click", () => toggle(i)); grid.append(b); return b; });
      const paint = () => { cards.forEach((b, i) => b.setAttribute("aria-pressed", S.taken[i])); const n = S.taken.filter(Boolean).length; chips(calmBees ? L("Bees: calm", "Abejas: tranquilas") : L("Bees: agitated", "Abejas: alteradas"), L(`Taken: ${n}`, `Sacados: ${n}`), L(`Left for winter: ${8 - n}`, `Para el invierno: ${8 - n}`)); };
      function toggle(i) {
        if (!calmBees) { msg.textContent = L("The guard bees are buzzing around you. Use the smoker first.", "Las guardianas zumban a tu alrededor. Usa primero el ahumador."); sfx.play("wrong"); return; }
        S.taken[i] = !S.taken[i]; w?.lift(i, S.taken[i]); save(); sfx.play("coin"); paint();
        msg.textContent = S.taken[i] && FRAMES[i] < 80 ? L(`Frame ${i + 1} is only ${FRAMES[i]}% capped: its honey is still watery.`, `El cuadro ${i + 1} solo está operculado al ${FRAMES[i]} %: su miel aún está aguada.`) : "";
      }
      panel.append(btn(L("Puff the smoker", "Echar humo"), () => { calmBees = S.smoked = true; save(); w?.puff(0); sfx.play("splash"); paint(); msg.textContent = L("The colony settles.", "La colonia se calma."); }, "alt"), grid, btn(L("Finish the harvest", "Terminar la cosecha"), () => {
        const taken = FRAMES.filter((c, i) => S.taken[i]);
        if (!taken.length) return msg.textContent = L("Take at least one ripe frame.", "Saca al menos un cuadro maduro.");
        if (taken.length > 5) return msg.textContent = L("Too many! Without 3 frames of stores the colony could starve over winter. Put some back.", "¡Demasiados! Sin 3 cuadros de reservas la colonia podría pasar hambre en invierno. Devuelve alguno.");
        const cap = taken.reduce((a, b) => a + b, 0) / taken.length, water = moisture(cap);
        S.x = { water, frames: taken.length }; save(); sim.setResult("moisture", water);
        log(L("Harvest", "Cosecha"), { honey: taken.length * 2 });
        msg.textContent = L(`Your honey is ${water}% water. ${water <= 18 ? "Ripe: it will keep well." : "Too watery: honey above about 18% water can start to ferment."}`, `Tu miel tiene un ${water} % de agua. ${water <= 18 ? "Madura: se conservará bien." : "Demasiado aguada: con más de un 18 % de agua puede fermentar."}`);
        sfx.play("levelup"); panel.append(next("extract", L("Take the frames to the extraction room", "Lleva los cuadros a la sala de extracción")));
      }), msg);
      paint();
    },
    extract() {
      const w = stage?.extractWorld();
      let cuts = 0, speed = 0, out = 0, cracked = false, strained = false, level = 0, pouring = false, timer = 0;
      todo.textContent = L("Four steps: uncap, spin, strain, then fill the jar up to the red line.", "Cuatro pasos: desopercular, centrifugar, colar y llenar el frasco hasta la línea roja.");
      panel.innerHTML = `<h3>${L("From comb to jar", "Del panal al frasco")}</h3>`;
      const msg = el("div", "hv-msg"); msg.setAttribute("aria-live", "polite");
      const bar = el("div", "hv-bar", "<i></i>"), fillBar = i => bar.firstChild.style.width = i + "%";
      const step = el("div", "hv-panel"); panel.append(step, bar, msg);
      const stop = () => { clearInterval(timer); timer = 0; };
      function uncap() {
        step.innerHTML = `<p><strong>1.</strong> ${L("Slice off the wax caps.", "Corta las tapas de cera.")}</p>`;
        step.append(btn(L("Slice", "Cortar"), () => { cuts++; w?.uncap(cuts); sfx.play("swap"); fillBar(cuts / 6 * 100); if (cuts >= 6) { msg.textContent = L("Uncapped. The wax can become candles or new foundation.", "Desoperculado. La cera sirve para velas o láminas nuevas."); spin(); } }));
      }
      function spin() {
        fillBar(0);
        step.innerHTML = `<p><strong>2.</strong> ${L("Spin the honey out. Set the speed: too slow is weak, too fast cracks the comb.", "Saca la miel girando. Elige la velocidad: muy lento no sirve y muy rápido rompe el panal.")}</p><label for="hv-rpm">${L("Speed", "Velocidad")}</label><input id="hv-rpm" type="range" min="0" max="100" value="0">`;
        step.querySelector("input").addEventListener("input", e => { speed = e.target.value / 100; });
        stop(); timer = setInterval(() => {
          if (!step.isConnected) return stop();
          if (speed > .85 && !cracked) { cracked = true; msg.textContent = L("Crack! That was too fast: the bees will have to rebuild the comb.", "¡Crac! Demasiado rápido: las abejas tendrán que reconstruir el panal."); sfx.play("wrong"); }
          if (speed > .3) out = Math.min(1, out + .025 * speed);
          w?.spin(speed, out); sfx.hum(speed > .05, speed); fillBar(out * 100);
          if (out >= 1) { stop(); sfx.hum(false); w?.spin(0, 1); strain(); }
        }, 120);
      }
      function strain() {
        step.innerHTML = `<p><strong>3.</strong> ${L("Straining catches bits of wax before the honey is jarred.", "Colar retiene los trocitos de cera antes de envasar.")}</p>`;
        step.append(btn(L("Strain it", "Colar"), () => { strained = true; w?.strain(); sfx.play("splash"); pour(); }), btn(L("Skip straining", "Saltarse el colado"), pour, "alt"));
      }
      function pour() {
        fillBar(0);
        step.innerHTML = `<p><strong>4.</strong> ${L("Press Pour, then press Stop when the honey reaches the red line (80%).", "Pulsa Verter y luego Parar cuando la miel llegue a la línea roja (80 %).")}</p>`;
        const b = btn(L("Pour", "Verter"), () => {
          pouring = !pouring; b.textContent = pouring ? L("Stop", "Parar") : L("Pour", "Verter");
          stop();
          if (pouring) timer = setInterval(() => { if (!step.isConnected) return stop(); level = Math.min(100, level + 2); w?.pour(level, true); fillBar(level); if (level >= 100) b.click(); }, 90);
          else { w?.pour(level, false); finish.disabled = false; msg.textContent = L(`Filled to ${level}%. You can pour a little more, or seal it.`, `Llenado al ${level} %. Puedes verter un poco más o cerrarlo.`); }
        });
        const finish = btn(L("Seal the jar", "Cerrar el frasco"), () => {
          stop(); w?.cap(); finish.disabled = b.disabled = true;
          Object.assign(S.x, { cracked, strained, fillError: Math.abs(level - 80) });
          S.quality = quality(S.x); save(); sim.setResult("honey_quality", S.quality);
          log(L("Jar", "Frasco"), { honey: (S.x.frames || 3) * 2 });
          msg.textContent = L(`Honey quality: ${S.quality} out of 100. Better honey brings more customers.`, `Calidad de la miel: ${S.quality} de 100. La mejor miel atrae más clientes.`);
          sfx.play("win"); panel.append(next("valley", L("Plan your valley", "Organiza tu valle")));
        }); finish.disabled = true;
        step.append(b, finish);
      }
      uncap();
    },
    valley() {
      let w = stage?.valleyWorld({ hives: S.hives, plots: S.plots, nests: S.nests, wild: season(S.hives, S.plots, S.nests).wild });
      todo.textContent = L("Fair test: change only ONE thing at a time, run the season and compare. Try hives first.", "Prueba justa: cambia solo UNA cosa cada vez, juega la temporada y compara. Empieza por las colmenas.");
      panel.innerHTML = `<h3>${L("One season in the valley", "Una temporada en el valle")}</h3>
        <p>${L("Honey bees are the orange ones. The darker bees are wild bees, such as bumblebees, leafcutter bees and masked bees. They all share the same flowers.", "Las abejas de la miel son las naranjas. Las oscuras son silvestres, como abejorros, cortadoras de hojas y enmascaradas. Todas comparten las mismas flores.")}</p>`;
      const sliders = [["hives", L("Honey bee hives", "Colmenas de abejas melíferas"), 2, 16, 2], ["plots", L("Flower plots planted", "Parcelas de flores"), 0, 6, 1], ["nests", L("Wild bee nesting places", "Nidos para abejas silvestres"), 0, 6, 1]];
      sliders.forEach(([k, name, min, max, stp]) => {
        const box = el("div", null, `<label for="hv-${k}">${name}: <output>${S[k]}</output></label><input id="hv-${k}" type="range" min="${min}" max="${max}" step="${stp}" value="${S[k]}">`);
        const inp = box.querySelector("input");
        inp.addEventListener("input", () => { S[k] = +inp.value; box.querySelector("output").textContent = inp.value; });
        inp.addEventListener("change", () => { save(); w = stage?.valleyWorld({ hives: S.hives, plots: S.plots, nests: S.nests, wild: 20 }); });
        panel.append(box);
      });
      const out = el("div", "hv-msg"); out.setAttribute("aria-live", "polite");
      const show = r => {
        chips(`${L("Honey", "Miel")}: ${fmtMassKg(r.honey)}`, `${L("Per hive", "Por colmena")}: ${fmtMassKg(r.perHive)}`, `${L("Wild bees", "Silvestres")}: ${r.wild}/${r.wildHome}`, `${L("Pollination", "Polinización")}: ${r.pollination}%`);
        out.innerHTML = (r.share >= .99 ? L("There were enough flowers for every bee.", "Hubo flores suficientes para todas las abejas.") : L(`Flowers ran short: each bee got only ${Math.round(r.share * 100)}% of the food it needed.`, `Faltaron flores: cada abeja obtuvo solo el ${Math.round(r.share * 100)} % del alimento que necesitaba.`)) + " " + (wildHealthy(r) ? L("Nature positive: wild bees are thriving.", "Positivo para la naturaleza: las silvestres prosperan.") : "");
      };
      panel.append(btn(L("Run the season", "Jugar la temporada"), () => {
        const r = season(S.hives, S.plots, S.nests); S.run = r; S.sale = null; S.runs = (S.runs || 0) + 1; save();
        w = stage?.valleyWorld({ hives: r.hives, plots: r.plots, nests: r.nests, wild: r.wild }); w?.pop(); show(r); sfx.play("levelup");
        log(L("Season", "Campo"), { hives: r.hives, plots: r.plots, nests: r.nests, honey: r.honey, wild: r.wild });
        sim.setResult("seasons_run", S.runs);
        if (S.runs >= 2) todo.textContent = L("Compare your results in My records. When you are ready, take the honey to your stall.", "Compara tus resultados en Mis registros. Cuando quieras, lleva la miel al puesto.");
        if (S.runs >= 2 && !out.nextSibling) panel.append(next("stall", L("Take this season's honey to your stall", "Lleva la miel de esta temporada al puesto")));
        else if (S.runs < 2) todo.textContent = L("Now change ONE slider and run again to compare.", "Ahora cambia UN control y juega otra vez para comparar.");
      }), out);
      if (S.run) { show(S.run); panel.append(next("stall", L("Take this season's honey to your stall", "Lleva la miel de esta temporada al puesto"))); }
    },
    stall() {
      const r = S.run, q = S.quality || 70;
      const w = stage?.stallWorld(r.jars, r.plots);
      todo.textContent = L("Taste your honey, choose a fair price, then open the stall.", "Prueba tu miel, elige un precio justo y abre el puesto.");
      const flavour = r.plots >= 4 ? L("rich and complex, from many kinds of flower", "rica y compleja, de muchas flores distintas") : r.plots >= 2 ? L("floral, with a warm finish", "floral, con un final cálido") : L("mild and simple, mostly from one kind of flower", "suave y sencilla, casi de una sola flor");
      panel.innerHTML = `<h3>${L("Honey Valley stall", "Puesto del Valle de la Miel")}</h3><p>${L(`You have ${r.jars} jars (500 g each). Quality: ${q}/100.`, `Tienes ${r.jars} frascos (de 500 g). Calidad: ${q}/100.`)} ${S.quality ? "" : L("Process your own frames at station 3 to raise it.", "Procesa tus cuadros en la estación 3 para subirla.")}</p>
        <p><em>${L("Never give honey to a baby under 12 months: it can carry spores that make them very ill.", "Nunca des miel a un bebé menor de 12 meses: puede llevar esporas que lo enfermen gravemente.")}</em></p>`;
      const msg = el("div", "hv-msg"); msg.setAttribute("aria-live", "polite");
      const price = el("div", null, `<label for="hv-price">${L("Price per jar", "Precio por frasco")}: <output>${$(S.price)}</output></label><input id="hv-price" type="range" min="6" max="20" value="${S.price}">`);
      price.querySelector("input").addEventListener("input", e => { S.price = +e.target.value; price.querySelector("output").textContent = $(S.price); save(); });
      const open = btn(L("Open the stall", "Abrir el puesto"), () => {
        const s = { ...stall(r, q, S.price), price: S.price }; S.sale = { ...s, price: S.price, q }; save(); open.disabled = true;
        const n = 10, buy = Math.round(n * Math.min(1, s.wanted / Math.max(1, r.jars)));
        let i = 0;
        const tick = setInterval(() => {
          if (!panel.isConnected || !open.isConnected) return clearInterval(tick);
          const happy = i < buy; w?.customer(i, happy); if (happy) sfx.play("coin");
          chips(`${L("Sold", "Vendidos")}: ${Math.round(s.sold * Math.min(1, (i + 1) / n))}`, `${L("Takings", "Ingresos")}: ${$(s.revenue * Math.min(1, (i + 1) / n))}`);
          if (++i >= n) {
            clearInterval(tick); open.disabled = false; sfx.play("win");
            msg.textContent = L(`Sold ${s.sold} of ${r.jars} jars at ${$(s.price)}: ${$(s.revenue)}. ${s.left ? "Some jars are left over: try the price or the quality." : s.wanted > r.jars * 1.2 ? "Sold out fast: customers would have paid a little more." : "A good match of price and demand."}${s.nature ? " Your nature-friendly farm brought extra customers." : ""}`, `Vendidos ${s.sold} de ${r.jars} frascos a ${$(s.price)}: ${$(s.revenue)}. ${s.left ? "Sobran frascos: prueba con el precio o la calidad." : s.wanted > r.jars * 1.2 ? "Se agotó enseguida: habrían pagado un poco más." : "Buen equilibrio entre precio y demanda."}${s.nature ? " Tu granja respetuosa con la naturaleza atrajo más clientes." : ""}`);
            log(L("Stall", "Venta"), { hives: r.hives, plots: r.plots, nests: r.nests, honey: Math.round(s.sold / 2), money: s.revenue });
            if (!panel.querySelector(".hv-go")) { const g = next("books", L("Count the money", "Haz las cuentas")); g.classList.add("hv-go"); panel.append(g); }
          }
        }, 650);
      });
      panel.append(btn(L("Taste a spoonful", "Probar una cucharada"), () => { msg.textContent = L("It tastes ", "Sabe ") + flavour + (q < 70 ? L(", with a slightly sour, watery edge.", ", con un toque algo agrio y aguado.") : "."); sfx.play("coin"); }, "alt"), price, open, msg);
    },
    books() {
      const r = S.run, s = S.sale, c = costs(r), helper = helperNeeded(r) ? WAGE : 0;
      const spare = s.revenue - c.total - helper - FAMILY_NEED;
      stage?.stallWorld(s.left, r.plots);
      todo.textContent = L("Pay what the business owes, pay people, then decide what to do with what is left.", "Paga lo que debe el negocio, paga a las personas y decide qué hacer con lo que queda.");
      panel.innerHTML = `<h3>${L("The family accounts", "Las cuentas de la familia")}</h3><table><tbody>
        <tr><td>${L("Honey sales", "Ventas de miel")}</td><td>${$(s.revenue)}</td></tr>
        <tr><td>${L("Hives", "Colmenas")}</td><td>-${$(c.hives)}</td></tr><tr><td>${L("Flowers and nests", "Flores y nidos")}</td><td>-${$(c.plots + c.nests)}</td></tr>
        <tr><td>${L("Jars, equipment, registration", "Frascos, equipo, registro")}</td><td>-${$(c.jars + c.setup)}</td></tr>
        <tr><td>${L("Wage for a local helper (needed above 6 hives)", "Sueldo de un ayudante local (más de 6 colmenas)")}</td><td>${$(-helper)}</td></tr>
        <tr><td>${L("Family: food, home, school", "Familia: comida, casa, escuela")}</td><td>-${$(FAMILY_NEED)}</td></tr>
        <tr><td><strong>${L("Left over", "Sobrante")}</strong></td><td>${$(spare)}</td></tr></tbody></table>`;
      const msg = el("div", "hv-msg"); msg.setAttribute("aria-live", "polite");
      if (spare > 0) {
        S.fund = Math.min(S.fund, spare);
        const f = el("div", null, `<label for="hv-fund">${L("Put into habitat and conservation", "Destinar a hábitat y conservación")}: <output></output></label><input id="hv-fund" type="range" min="0" max="${Math.floor(spare)}" step="10" value="${S.fund}">`);
        const paint = () => f.querySelector("output").textContent = `${$(S.fund)} · ${L("savings for bad years", "ahorro para años malos")} ${$(spare - S.fund)}`;
        f.querySelector("input").addEventListener("input", e => { S.fund = +e.target.value; paint(); save(); }); paint(); panel.append(f);
      } else S.fund = 0;
      panel.append(btn(L("Close the year", "Cerrar el año"), () => {
        const good = [spare >= 0, wildHealthy(r), helper > 0, S.fund > 0, spare - S.fund > 0];
        const names = [L("Family and costs covered", "Familia y gastos cubiertos"), L("Wild bees thriving", "Silvestres prosperando"), L("A local job created", "Un empleo local creado"), L("Money for conservation", "Dinero para conservación"), L("Savings for a bad year", "Ahorro para un año malo")];
        msg.innerHTML = names.map((n, i) => `${good[i] ? "✔" : "○"} ${n}`).join("<br>") + `<br><br>${good.filter(Boolean).length === 5 ? L("A business that lasts: people, money and nature all gain.", "Un negocio duradero: ganan las personas, la economía y la naturaleza.") : L("Change your valley or your price and try for all five.", "Cambia tu valle o tu precio e intenta lograr las cinco.")}`;
        sfx.play(good.every(Boolean) ? "win" : "levelup");
        sim.setResult("sustainability_goals", good.filter(Boolean).length);
        log(L("Year", "Año"), { hives: r.hives, plots: r.plots, nests: r.nests, wild: r.wild, money: Math.round(spare) });
      }), msg, next("valley", L("Try another season", "Probar otra temporada")));
    }
  };
  go(S.tab);
  const bonus = el("div"); root.append(bonus);
  mountWaggle(bonus, sim);
}
