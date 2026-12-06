/* Body Detectives - HUD and game logic. Everything the student progresses through lives in api.state.
   Five missions: Compare (human, cow, daisy), Label (real photos), Food (photosynthesis vs eating),
   Classes (5 vertebrate classes grid), Family (tree of life). Bonus video game: Mystery card (engine/game). */
import { getLang } from "../../../../engine/i18n.js?v=10";
import { speakerButton } from "../../../../engine/accessibility.js?v=21";
import { mysteryCard } from "../../../../engine/game/mystery.js?v=26";
import { initScene } from "./anatomy-scene.js?v=10";

const L = (en, es) => getLang() === "es" ? es : en;
const reduced = () => document.documentElement.getAttribute("data-reduced-motion") === "on" ||
  (document.documentElement.getAttribute("data-reduced-motion") !== "off" && matchMedia("(prefers-reduced-motion: reduce)").matches);
const esc = x => String(x).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const ORG = { human: L("Human", "Humano"), cow: L("Cow", "Vaca"), daisy: L("Daisy", "Margarita") };
/* Compare: who has it? (h = human, c = cow, d = daisy) */
const FEATURES = [
  { id: "heart", i: "❤️", n: L("a heart", "un corazón"), has: "hc", hook: L("A heart pumps blood. Plants have no heart.", "El corazón bombea sangre. Las plantas no tienen corazón.") },
  { id: "lungs", i: "💨", n: L("lungs", "pulmones"), has: "hc", hook: L("Lungs breathe air. A daisy takes in air through its leaves.", "Los pulmones respiran aire. La margarita toma aire por sus hojas.") },
  { id: "mouth", i: "👄", n: L("a mouth", "una boca"), has: "hc", hook: L("Animals eat with a mouth. A plant has no mouth.", "Los animales comen con la boca. Una planta no tiene boca.") },
  { id: "eyes", i: "👀", n: L("eyes", "ojos"), has: "hc", hook: L("Humans and cows see with eyes.", "Los humanos y las vacas ven con los ojos.") },
  { id: "ears", i: "👂", n: L("ears", "orejas"), has: "hc", hook: L("Humans and cows hear with ears.", "Los humanos y las vacas oyen con las orejas.") },
  { id: "hair", i: "💇", n: L("hair", "pelo"), has: "hc", hook: L("Humans and cows both have hair. Plants do not.", "Los humanos y las vacas tienen pelo. Las plantas no.") },
  { id: "eats", i: "🍽️", n: L("eats food", "come alimentos"), has: "hc", hook: L("Animals must eat food that is already made.", "Los animales deben comer alimentos ya hechos.") },
  { id: "makes", i: "☀️", n: L("makes its own food with sunlight", "fabrica su alimento con la luz del sol"), has: "d", hook: L("Only the plant makes its own food. This is photosynthesis!", "Solo la planta fabrica su alimento. ¡Es la fotosíntesis!") },
  { id: "leaves", i: "🍃", n: L("leaves", "hojas"), has: "d", hook: L("Leaves catch sunlight to make food.", "Las hojas atrapan la luz del sol para fabricar alimento.") },
  { id: "roots", i: "🌱", n: L("roots", "raíces"), has: "d", hook: L("Roots take water and nutrients from the soil.", "Las raíces toman agua y nutrientes del suelo.") },
  { id: "water", i: "💧", n: L("needs water", "necesita agua"), has: "hcd", hook: L("All living things need water!", "¡Todos los seres vivos necesitan agua!") },
  { id: "grows", i: "📈", n: L("is alive and grows", "está vivo y crece"), has: "hcd", hook: L("All three are alive. They grow and have babies.", "Los tres están vivos. Crecen y tienen crías.") },
];
const KEY = { h: "human", c: "cow", d: "daisy" };
/* Label the real photo: fractions of image width/height */
const PHOTOS = {
  cow: { w: 960, h: 641, parts: [{ id: "ear", n: L("ear", "oreja"), x: .815, y: .19, r: .045 }, { id: "eye", n: L("eye", "ojo"), x: .715, y: .235, r: .04 }, { id: "nose", n: L("nose", "nariz"), x: .735, y: .335, r: .045 }] },
  daisy: { w: 960, h: 640, parts: [{ id: "flower", n: L("flower", "flor"), x: .63, y: .30, r: .065, alt: [{ x: .21, y: .28 }] }, { id: "leaf", n: L("leaf", "hoja"), x: .235, y: .47, r: .065 }, { id: "roots", n: L("roots", "raíces"), x: .74, y: .70, r: .08 }] },
  human: { w: 331, h: 554, parts: [{ id: "eyes", n: L("eyes", "ojos"), x: .37, y: .205, r: .07 }, { id: "hand", n: L("hand", "mano"), x: .51, y: .645, r: .07, alt: [{ x: .12, y: .27 }] }, { id: "feet", n: L("feet", "pies"), x: .34, y: .935, r: .08 }] },
};
/* Classes grid */
const CLS = [
  { id: "fish", n: L("Fish", "Pez"), photo: "fish" }, { id: "amph", n: L("Amphibian", "Anfibio"), photo: "frog" }, { id: "rep", n: L("Reptile", "Reptil"), photo: "lizard" },
  { id: "bird", n: L("Bird", "Ave"), photo: "bird" }, { id: "mam", n: L("Mammal", "Mamífero"), photo: "cow" },
];
const ROWS = [
  { id: "skin", q: L("What covers its body?", "¿Qué cubre su cuerpo?"), tokens: [["scales", "🐟", L("Scales", "Escamas")], ["wet", "💦", L("Wet skin", "Piel húmeda")], ["feathers", "🕊️", L("Feathers", "Plumas")], ["hair", "🧶", L("Hair", "Pelo")]],
    ans: { fish: "scales", amph: "wet", rep: "scales", bird: "feathers", mam: "hair" },
    hint: { fish: L("Fish have shiny scales.", "Los peces tienen escamas brillantes."), amph: L("A frog's skin is smooth and wet.", "La piel de la rana es lisa y húmeda."), rep: L("Reptiles have dry scales.", "Los reptiles tienen escamas secas."), bird: L("Birds are the only animals with feathers.", "Las aves son los únicos animales con plumas."), mam: L("Mammals have hair or fur.", "Los mamíferos tienen pelo.") } },
  { id: "blood", q: L("Cold-blooded or warm-blooded?", "¿Sangre fría o sangre caliente?"), tokens: [["cold", "🧊", L("Cold-blooded", "Sangre fría")], ["warm", "🔥", L("Warm-blooded", "Sangre caliente")]],
    ans: { fish: "cold", amph: "cold", rep: "cold", bird: "warm", mam: "warm" },
    hint: { fish: L("Fish warm up and cool down with the water.", "Los peces se calientan y enfrían con el agua."), amph: L("Frogs warm up and cool down with the air.", "Las ranas se calientan y enfrían con el aire."), rep: L("Reptiles bask in the Sun to warm up.", "Los reptiles toman el sol para calentarse."), bird: L("Birds make their own body heat.", "Las aves producen su propio calor."), mam: L("Mammals make their own body heat, like you!", "Los mamíferos producen su propio calor, ¡como tú!") } },
  { id: "start", q: L("Where do the babies start life?", "¿Dónde empiezan la vida las crías?"), tokens: [["water", "💧", L("In water", "En el agua")], ["land", "🌍", L("On land", "En la tierra")]],
    ans: { fish: "water", amph: "water", rep: "land", bird: "land", mam: "land" },
    hint: { fish: L("Fish are born in water and stay there.", "Los peces nacen en el agua y se quedan allí."), amph: L("A frog starts as a tadpole in water, then lives on land too.", "La rana empieza como renacuajo en el agua y luego vive también en tierra."), rep: L("Reptiles lay dry eggs on land.", "Los reptiles ponen huevos secos en la tierra."), bird: L("Birds hatch from eggs in a nest.", "Las aves nacen de huevos en un nido."), mam: L("Most mammal babies grow inside their mum.", "La mayoría de las crías de mamífero crecen dentro de su mamá.") } },
];
/* Family: who is closer to the human? */
const TREEQ = [
  { a: "cow", b: "daisy", ok: "cow", why: L("The cow has a heart, lungs and hair, like you!", "¡La vaca tiene corazón, pulmones y pelo, como tú!"), grow: ["daisy", "cow", "human"] },
  { a: "frog", b: "daisy", ok: "frog", why: L("A frog is an animal. It eats food and has eyes and a heart.", "La rana es un animal. Come alimentos y tiene ojos y corazón."), grow: ["frog"] },
  { a: "fish", b: "cow", ok: "cow", why: L("Cows and humans are both mammals: hair, warm blood, milk for babies.", "Vacas y humanos son mamíferos: pelo, sangre caliente y leche para las crías."), grow: ["fish"] },
  { a: "bird", b: "cow", ok: "cow", why: L("Birds are warm-blooded too, but cows have hair and feed babies milk, like us.", "Las aves también tienen sangre caliente, pero las vacas tienen pelo y dan leche, como nosotros."), grow: ["bird", "lizard"] },
];
const TREENAME = { daisy: L("Daisy", "Margarita"), fish: L("Fish", "Pez"), frog: L("Frog", "Rana"), lizard: L("Lizard", "Lagartija"), bird: L("Bird", "Ave"), cow: L("Cow", "Vaca"), human: L("Human", "Humano") };
const RANKS = [[0, L("Junior Detective", "Detective junior")], [80, L("Body Detective", "Detective del cuerpo")], [200, L("Super Detective", "Superdetective")], [340, L("Master Detective", "Detective experto")], [480, L("Chief Scientist", "Científico jefe")]];
const MISSIONS = [["cmp", "🔎", L("Compare", "Comparar")], ["lab", "📷", L("Label", "Etiquetar")], ["food", "☀️", L("Food", "Alimento")], ["cls", "🐾", L("Classes", "Clases")], ["tree", "🌳", L("Family", "Familia")], ["farm", "🚜", L("Farm", "Granja")]];

/* Farm: the Safe Meat science case */
const MEAT = [
  { q: L("Oh no! A sheep got sick and died. Can we eat its meat?", "¡Oh no! Una oveja enfermó y murió. ¿Podemos comer su carne?"),
    o: [[L("No, it may not be safe", "No, puede no ser segura"), 1], [L("Yes, all meat is the same", "Sí, toda la carne es igual"), 0]],
    why: L("Right! We never eat meat from an animal that died from being sick.", "¡Bien! Nunca comemos carne de un animal que murió por estar enfermo.") },
  { q: L("Why is it not safe?", "¿Por qué no es segura?"),
    o: [[L("The meat looks a funny colour", "La carne tiene un color raro"), 0], [L("Germs that made it sick may be in it", "Puede tener los gérmenes que la enfermaron"), 1], [L("Sheep meat is always bad", "La carne de oveja siempre es mala"), 0]],
    why: L("Yes! Tiny germs (bacteria or viruses) made the sheep sick. They can still be in the meat.", "¡Sí! Gérmenes diminutos (bacterias o virus) enfermaron a la oveja. Pueden seguir en la carne.") },
  { q: L("Why could those germs make US sick too?", "¿Por qué esos gérmenes podrían enfermarnos A NOSOTROS?"),
    o: [[L("Germs only live in grass", "Los gérmenes solo viven en la hierba"), 0], [L("Humans are plants", "Los humanos somos plantas"), 0], [L("Sheep and humans are both mammals", "Ovejas y humanos somos mamíferos"), 1]],
    why: L("Yes! Our bodies work in similar ways. A germ that attacks a sheep might attack us too.", "¡Sí! Nuestros cuerpos funcionan de forma parecida. Un germen que ataca a una oveja podría atacarnos también.") },
  { q: L("So which meat is safe to eat?", "Entonces, ¿qué carne es segura?"),
    o: [[L("From a healthy farm animal, checked by a vet", "De un animal sano de granja, revisado por un veterinario"), 1], [L("From any animal we find dead in a field", "De cualquier animal que encontremos muerto en el campo"), 0]],
    why: L("Yes! Meat comes from healthy animals that farmers raise for food. They are killed carefully, checked, kept clean and cooked well.", "¡Sí! La carne viene de animales sanos criados para alimento. Se sacrifican con cuidado, se revisan, se mantienen limpios y se cocinan bien.") },
  { q: L("Who finds out which germs are dangerous?", "¿Quién descubre qué gérmenes son peligrosos?"),
    o: [[L("Scientists, by testing germs", "Los científicos, analizando los gérmenes"), 1], [L("Nobody can ever find out", "Nadie lo puede averiguar nunca"), 0]],
    why: L("Yes! Scientists study each germ. Some only make one kind of animal sick. Until science shows a germ cannot hurt us, we stay safe and don't eat it.", "¡Sí! Los científicos estudian cada germen. Algunos solo enferman a un tipo de animal. Hasta que la ciencia demuestre que un germen no nos hace daño, no comemos esa carne.") },
];
const NATURE = {
  pond: ["🐸", L("Frog pond", "Estanque de ranas"), L("The pond is a home for frogs. Frogs eat pests like slugs and flies!", "El estanque es el hogar de las ranas. ¡Las ranas comen plagas como babosas y moscas!")],
  hedge: ["🦔", L("Wildlife corridor", "Corredor de fauna"), L("This hedgerow is a wildlife corridor: a green path so hedgehogs, birds and insects travel safely from the wood to the river.", "Este seto es un corredor de fauna: un camino verde para que erizos, aves e insectos viajen seguros del bosque al río.")],
  flowers: ["🐝", L("Wildflowers", "Flores silvestres"), L("Wildflowers feed bees and butterflies. Bees pollinate the farm's crops!", "Las flores silvestres alimentan a abejas y mariposas. ¡Las abejas polinizan los cultivos!")],
  rocks: ["🦎", L("Sunny rocks", "Rocas al sol"), L("Sunny rocks let lizards and turtles warm up. They are cold-blooded!", "Las rocas al sol calientan a lagartijas y tortugas. ¡Tienen sangre fría!")],
  river: ["🐟", L("Clean river", "Río limpio"), L("Reeds and trees by the river keep the water clean for fish and frogs.", "Los juncos y árboles junto al río mantienen el agua limpia para peces y ranas.")],
  woods: ["🦉", L("Wild wood", "Bosque salvaje"), L("The wood is a home for owls, birds and foxes. This farm shares its land with nature!", "El bosque es el hogar de búhos, aves y zorros. ¡Esta granja comparte su tierra con la naturaleza!")],
};
const FISHCMP = [[L("Breathes with", "Respira con"), L("Gills", "Branquias"), L("Lungs", "Pulmones")], [L("Moves with", "Se mueve con"), L("Fins", "Aletas"), L("Legs", "Patas")], [L("Body covered in", "Cuerpo cubierto de"), L("Scales", "Escamas"), L("Hair", "Pelo")], [L("Blood", "Sangre"), L("Cold", "Fría"), L("Warm", "Caliente")], [L("Babies", "Crías"), L("Eggs in water", "Huevos en el agua"), L("Grow inside mum", "Crecen dentro de mamá")]];
const FOODS_PLANT = [["sun", "☀️", L("Sunlight", "Luz del sol"), 1], ["water", "💧", L("Water", "Agua"), 1], ["air", "💨", L("Air (carbon dioxide)", "Aire (dióxido de carbono)"), 1], ["soil", "🟤", L("Soil nutrients", "Nutrientes del suelo"), 1], ["burger", "🍔", L("A burger", "Una hamburguesa"), 0], ["milk", "🥛", L("Milk", "Leche"), 0]];
const FOODS_ANIMAL = { cow: [["grass", "🌿", L("Grass", "Hierba"), 1], ["sunE", "☀️", L("Sunlight only", "Solo luz del sol"), 0], ["rock", "🪨", L("Rocks", "Piedras"), 0]],
  human: [["apple", "🍎", L("Apple and carrots", "Manzana y zanahorias"), 1], ["sunE", "☀️", L("Sunlight only", "Solo luz del sol"), 0], ["soilE", "🟤", L("Soil", "Tierra"), 0]] };

export function mkSim(host, api) {
  const st = api.state; st.explored ??= {}; st.xp ??= 0; st.cmp ??= {}; st.lab ??= {}; st.food ??= {}; st.cls ??= {}; st.tree ??= {};
  st.meat ??= 0; st.nature ??= {}; st.fish ??= {}; st.farmTab ??= "meat"; st.tab ??= "cmp"; st.labOrg ??= "cow"; st.finShown ??= false;
  const $ = h => { const n = document.createElement("div"); n.innerHTML = h.trim(); return n.firstElementChild; };
  const root = $(`<div></div>`);
  root.innerHTML = `
    <div class="rg-top"><div class="rg-rank"><div class="rg-badge">🔎</div><div><div class="rg-rname" id="rname"></div><div class="rg-xpbar"><i id="xpbar"></i></div><div class="rg-xp" id="xp"></div></div></div><div class="rg-miss" id="miss" aria-live="polite"></div></div>
    <div class="rg-tabs" role="group" aria-label="${L("Missions", "Misiones")}" id="tabs"></div>
    <div class="rg-main"><div class="rg-left"><div class="rg-view" id="view"><div class="rg-hint">${L("Drag to look around · tap a photo", "Arrastra para mirar · toca una foto")}</div>
      <div class="rg-cams"><button type="button" id="cam-all">${L("🌍 View all", "🌍 Ver todo")}</button></div><div class="rg-fin" id="fin"></div></div></div>
      <div class="rg-right"><div class="rg-coach" id="coach" role="status" aria-live="polite"><span class="av">🕵️</span><span id="say"></span></div><div id="panel"></div></div></div>
    <div id="bonus"></div>
    <div class="rg-credit" id="credit"></div>`;
  const q = s => root.querySelector(s), view = q("#view"), panel = q("#panel"), coach = q("#coach");
  coach.append(speakerButton(() => q("#say").textContent)); coach.lastChild.classList.add("speak");
  let scene = null, saveT = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(), 150); };
  const say = (t, kind = "") => { q("#say").textContent = t; coach.className = "rg-coach " + kind; };
  const mark = k => { if (!st.explored[k]) { st.explored[k] = true; save(); } };
  const rankOf = () => { let r = 0; RANKS.forEach((x, i) => { if (st.xp >= x[0]) r = i; }); return r; };
  const labCount = () => Object.values(st.lab).reduce((n, o) => n + Object.keys(o).length, 0);
  const done = {
    cmp: () => FEATURES.every(f => st.cmp[f.id]), lab: () => labCount() >= 6,
    food: () => ["sun", "water", "air", "soil", "cow", "human"].every(k => st.food[k]),
    cls: () => ROWS.every(r => CLS.every(c => st.cls[r.id + ":" + c.id])), tree: () => TREEQ.every((t, i) => st.tree[i]),
    farm: () => st.meat >= MEAT.length && Object.keys(NATURE).every(k => st.nature[k]) && Object.keys(st.fish).length >= 3,
  };
  const renderTop = () => {
    const r = rankOf(), a = RANKS[r][0], b = RANKS[r + 1] ? RANKS[r + 1][0] : a + 1;
    q("#rname").textContent = RANKS[r][1]; q("#xp").textContent = `${st.xp} XP`; q("#xpbar").style.width = (RANKS[r + 1] ? Math.min(100, (st.xp - a) / (b - a) * 100) : 100) + "%";
    q("#miss").innerHTML = MISSIONS.map(m => `<span class="rg-chip ${done[m[0]]() ? "done" : ""}">${done[m[0]]() ? "✓" : "○"} ${m[2]}</span>`).join("");
    q("#tabs").querySelectorAll(".rg-tab").forEach(b2 => { b2.setAttribute("aria-pressed", String(b2.dataset.t === st.tab)); b2.classList.toggle("done", done[b2.dataset.t]()); });
  };
  const pop = (txt, x, y) => { const p = document.createElement("div"); p.className = "rg-pop"; p.textContent = txt; p.style.left = x + "px"; p.style.top = y + "px"; document.body.append(p); setTimeout(() => p.remove(), 1200); };
  const burst = (x, y, em = "✨", n = 9) => { if (reduced()) n = 3; for (let i = 0; i < n; i++) { const b = document.createElement("div"); b.className = "rg-bit"; b.textContent = em; b.style.left = x + "px"; b.style.top = y + "px";
    const a = Math.random() * 6.28, d = 40 + Math.random() * 70; b.style.setProperty("--dx", Math.cos(a) * d + "px"); b.style.setProperty("--dy", Math.sin(a) * d - 30 + "px"); document.body.append(b); setTimeout(() => b.remove(), 1000); } };
  const centre = () => { const r = view.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const atEl = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const gain = (n, at) => { const before = rankOf(); st.xp += n; const c = at || centre(); pop("+" + n + " XP", c.x, c.y); if (rankOf() > before) { burst(c.x, c.y, "⭐", 14); setTimeout(() => say(L(`You are now a ${RANKS[rankOf()][1]}!`, `¡Ahora eres ${RANKS[rankOf()][1]}!`), "good"), 700); } renderTop(); save(); checkFinish(); };
  const shake = el => { if (!el) return; el.classList.remove("rg-shake"); void el.offsetWidth; el.classList.add("rg-shake"); };
  const checkFinish = () => {
    if (st.finShown || !MISSIONS.every(m => done[m[0]]())) return; st.finShown = true; save();
    const f = q("#fin"); f.innerHTML = `<div><h3>🏆 ${L("Case closed!", "¡Caso resuelto!")}</h3><p>${RANKS[rankOf()][1]} · ${st.xp} XP</p><p>${L("Humans are most like cows. But humans, cows and daisies are ALL alive and related!", "Los humanos se parecen más a las vacas. ¡Pero humanos, vacas y margaritas están TODOS vivos y emparentados!")}</p><p>${L("Play the bonus game, then answer the quiz below.", "Juega el juego extra y luego responde el quiz de abajo.")}</p><button type="button" id="fin-x">${L("Keep exploring", "Seguir explorando")}</button></div>`;
    f.classList.add("on"); f.querySelector("#fin-x").onclick = () => f.classList.remove("on"); const c = centre(); burst(c.x, c.y, "🎉", 18);
  };

  /* ---------------- tabs ---------------- */
  const tabs = q("#tabs");
  MISSIONS.forEach(([k, i, n]) => { const b = $(`<button type="button" class="rg-tab" data-t="${k}" aria-pressed="false"><span>${i}</span>${n}</button>`); b.onclick = () => go(k); tabs.append(b); });
  const go = t => { st.tab = t; save(); renderTop(); if (scene) { scene.onPick = null; scene.explorer && scene.explorer.stop(); } ({ cmp: viewCmp, lab: viewLab, food: viewFood, cls: viewCls, tree: viewTree, farm: viewFarm })[t](); };
  q("#cam-all").onclick = () => scene && scene.overview();
  const orgCard = (k, sel) => `<button type="button" class="rg-ani bd-org" data-o="${k}" aria-pressed="${!!sel}"><img src="photos/${k}.jpg" alt="" loading="lazy">${ORG[k]}</button>`;

  /* ---------------- 1 COMPARE ---------------- */
  let pick = new Set(), miss = 0;
  function curFeature() { return FEATURES.find(f => !st.cmp[f.id]); }
  function tally() { const hc = FEATURES.filter(f => st.cmp[f.id] && f.has.includes("h") && f.has.includes("c")).length, hd = FEATURES.filter(f => st.cmp[f.id] && f.has.includes("h") && f.has.includes("d")).length; return { hc, hd }; }
  const PADS = [{ id: "hc", x: -3.5, z: 6.5, col: "#e0533c", label: L("🧍🐄 Animals", "🧍🐄 Animales") }, { id: "d", x: 8, z: 6.5, col: "#2f9a4c", label: L("🌼 Plant only", "🌼 Solo planta") },
    { id: "hcd", x: 2.2, z: 12, col: "#2b7bd6", label: L("⭐ All three", "⭐ Los tres") }];
  const padName = id => PADS.find(p => p.id === id).label;
  let cmpTick = 0;
  function viewCmp() {
    scene && scene.setMode("trio"); const f = curFeature(), t = tally();
    const meter = `<div class="rg-h">${L("Who is most alike?", "¿Quiénes se parecen más?")}</div>
      <div class="bd-meter"><span>🧍 + 🐄</span><div class="rg-prog"><i style="width:${t.hc / 9 * 100}%"></i></div><b>${t.hc}</b></div>
      <div class="bd-meter"><span>🧍 + 🌼</span><div class="rg-prog"><i style="width:${t.hd / 9 * 100}%;background:#ffc823"></i></div><b>${t.hd}</b></div>`;
    if (!f) { panel.innerHTML = `<div class="bd-big">🧍🐄 = ${t.hc}  ·  🧍🌼 = ${t.hd}</div><p class="bd-say">${L("Humans and cows share many body parts. The daisy is very different: it makes its own food. But all three are alive!", "Humanos y vacas comparten muchas partes del cuerpo. La margarita es muy diferente: fabrica su propio alimento. ¡Pero los tres están vivos!")}</p>${meter}`;
      say(L("Compare mission complete! 🎉", "¡Misión Comparar completa! 🎉"), "good"); return; }
    if (!scene || !scene.explorer) return viewCmpClassic();
    const got = FEATURES.filter(x => st.cmp[x.id]).length;
    panel.innerHTML = `<div class="bd-game"><div class="rg-h">🎮 ${L("Feature Run", "Carrera de rasgos")} · ${got}/${FEATURES.length}</div>
      <div class="bd-keys"><b>⬆️⬇️⬅️➡️</b> ${L("or W A S D to run · Space to jump", "o W A S D para correr · Espacio para saltar")}</div>
      <ol class="bd-how"><li>${L("Run into a glowing bubble to grab a body part.", "Corre hacia una burbuja brillante para coger una parte del cuerpo.")}</li><li>${L("Carry it onto the gate of who has it.", "Llévala a la puerta de quien la tiene.")}</li></ol>
      <div class="bd-carry" id="carry">${L("Carrying: nothing yet", "Llevas: nada todavía")}</div>
      <div class="rg-ask">${L("No keyboard? Tap a gate:", "¿Sin teclado? Toca una puerta:")}</div>
      <div class="rg-btns" id="gates">${PADS.map(p => `<button type="button" class="bd-gate" data-p="${p.id}" style="--g:${p.col}">${p.label}</button>`).join("")}</div></div>${meter}`;
    const carryEl = panel.querySelector("#carry");
    const showCarry = it => { carryEl.innerHTML = it ? `<span class="i">${it.i}</span> ${L("Carrying", "Llevas")} <b>${it.n}</b>. ${L("Who has it?", "¿Quién lo tiene?")}` : (scene.explorer.next ? `${L("Gate buttons send", "Los botones envían")} <span class="i">${scene.explorer.next.i}</span> <b>${scene.explorer.next.n}</b>` : L("Carrying: nothing yet", "Llevas: nada todavía")); carryEl.classList.toggle("on", !!it); };
    clearInterval(cmpTick); cmpTick = setInterval(() => { if (st.tab !== "cmp" || !document.body.contains(carryEl)) return clearInterval(cmpTick); if (!scene.explorer.carrying) showCarry(null); }, 600);
    const items = FEATURES.map(x => ({ ...x, done: !!st.cmp[x.id] }));
    const misses = {};
    const onDrop = (it, padId) => {
      const ok = it.has === padId, c = centre();
      if (ok) { it.done = true; st.cmp[it.id] = true; mark("cmp"); [...it.has].forEach(ch => scene.badge("trio", KEY[ch], it.i)); burst(c.x, c.y, it.i, 10); gain(misses[it.id] ? 10 : 15, c);
        say(L("Yes! ", "¡Sí! ") + it.hook, "good"); showCarry(null); setTimeout(() => { if (st.tab === "cmp") { scene.explorer.refresh(); refreshCmp(); } }, 60); }
      else { misses[it.id] = (misses[it.id] || 0) + 1; shake(view);
        say(misses[it.id] >= 2 ? L(`The answer: ${padName(it.has)}. `, `La respuesta: ${padName(it.has)}. `) + it.hook : L(`Not ${padName(padId)}! Think: who has ${it.n}?`, `¡No es ${padName(padId)}! Piensa: ¿quién tiene ${it.n}?`), "bad"); showCarry(null); }
      return ok;
    };
    scene.explorer.start({ items, pads: PADS, onDrop, onCarry: it => { showCarry(it); say(L(`You grabbed ${it.n}! Run to the gate of who has it.`, `¡Cogiste ${it.n}! Corre a la puerta de quien lo tiene.`)); } }).then(ok => { if (!ok && st.tab === "cmp") viewCmpClassic(); });
    panel.querySelectorAll(".bd-gate").forEach(b => b.onclick = () => scene.explorer.dropOn(b.dataset.p));
    say(L("Run with the arrow keys! Grab a glowing bubble.", "¡Corre con las flechas! Coge una burbuja brillante."));
  }
  function refreshCmp() { const t = tally(); const ms = panel.querySelectorAll(".bd-meter"); if (!curFeature()) return viewCmp();
    const h = panel.querySelector(".bd-game .rg-h"); if (h) h.textContent = `🎮 ${L("Feature Run", "Carrera de rasgos")} · ${FEATURES.filter(x => st.cmp[x.id]).length}/${FEATURES.length}`;
    if (ms[0]) { ms[0].querySelector("i").style.width = t.hc / 9 * 100 + "%"; ms[0].querySelector("b").textContent = t.hc; ms[1].querySelector("i").style.width = t.hd / 9 * 100 + "%"; ms[1].querySelector("b").textContent = t.hd; } }
  function viewCmpClassic() {
    const f = curFeature(), t = tally();
    const meter = `<div class="bd-meter"><span>🧍 + 🐄</span><div class="rg-prog"><i style="width:${t.hc / 9 * 100}%"></i></div><b>${t.hc}</b></div>`;
    pick = new Set(); miss = 0;
    panel.innerHTML = `<div class="rg-h">${L("Clue", "Pista")} ${FEATURES.indexOf(f) + 1}/${FEATURES.length}</div>
      <div class="bd-feat"><span class="i">${f.i}</span><span>${L("Who has", "¿Quién tiene")} <b>${f.n}</b>?</span></div>
      <div class="rg-ask">${L("Tap EVERY one that has it, then Check.", "Toca a TODOS los que lo tienen y luego Comprobar.")}</div>
      <div class="rg-row" id="row">${["human", "cow", "daisy"].map(k => orgCard(k)).join("")}</div>
      <div class="rg-btns"><button type="button" class="rg-big sun" id="chk"><span>✓</span>${L("Check", "Comprobar")}</button></div>${meter}`;
    const row = panel.querySelector("#row");
    const toggle = k => { pick.has(k) ? pick.delete(k) : pick.add(k); row.querySelectorAll(".bd-org").forEach(b => b.setAttribute("aria-pressed", String(pick.has(b.dataset.o)))); scene && scene.glow(k); };
    row.querySelectorAll(".bd-org").forEach(b => b.onclick = () => toggle(b.dataset.o));
    if (scene) scene.onPick = k => toggle(k);
    panel.querySelector("#chk").onclick = e => {
      const want = new Set([...f.has].map(c => KEY[c]));
      if (!pick.size) { shake(row); say(L("Tap at least one picture first!", "¡Primero toca al menos una imagen!"), "bad"); return; }
      const ok = want.size === pick.size && [...want].every(k => pick.has(k));
      if (ok) { st.cmp[f.id] = true; mark("cmp"); want.forEach(k => scene && scene.badge("trio", k, f.i)); scene && scene.punch();
        const at = atEl(e.currentTarget); burst(at.x, at.y, f.i, 9); gain(miss ? 10 : 15, at); say(L("Yes! ", "¡Sí! ") + f.hook, "good"); setTimeout(() => { if (st.tab === "cmp") (curFeature() ? viewCmpClassic() : viewCmp()); }, 1500);
      } else { miss++; row.querySelectorAll(".bd-org").forEach(b => { if (pick.has(b.dataset.o) !== want.has(b.dataset.o)) shake(b); });
        if (miss >= 2) { pick = new Set(want); row.querySelectorAll(".bd-org").forEach(b => b.setAttribute("aria-pressed", String(pick.has(b.dataset.o)))); say(L("Here is the answer: ", "Esta es la respuesta: ") + [...want].map(k => ORG[k]).join(", ") + ". " + f.hook + L(" Tap Check!", " ¡Toca Comprobar!"), "bad"); }
        else say(L("Not quite! Think again: ", "¡Casi! Piensa otra vez: ") + f.hook.split(".")[0] + "?", "bad"); }
    };
    say(L(`Who has ${f.n}? Tap the pictures.`, `¿Quién tiene ${f.n}? Toca las imágenes.`));
  }

  /* ---------------- 2 LABEL (real photos) ---------------- */
  function viewLab() {
    scene && scene.setMode("trio"); scene && scene.focus(st.labOrg, 13); const o = st.labOrg, P = PHOTOS[o]; st.lab[o] ??= {};
    const nextPart = P.parts.find(p => !st.lab[o][p.id]);
    panel.innerHTML = `<div class="rg-h">📸 ${L("Photo Safari: snap the right part!", "Safari fotográfico: ¡fotografía la parte correcta!")}</div><div class="rg-row">${["cow", "daisy", "human"].map(k => orgCard(k, k === o)).join("")}</div>
      <div class="rg-ask">${nextPart ? `${L("Tap the", "Toca")} <b>${nextPart.n}</b>!` : `✓ ${L("All found! Pick another photo.", "¡Todo encontrado! Elige otra foto.")}`}</div>
      <div class="rg-photo" id="photo"><img src="photos/${o}.jpg" alt="${esc(ORG[o])}" width="${P.w}" height="${P.h}" draggable="false"></div>
      <div class="bd-parts">${P.parts.map(p => `<span class="rg-chip ${st.lab[o][p.id] ? "done" : ""}">${st.lab[o][p.id] ? "✓" : "○"} ${p.n}</span>`).join("")}</div>
      <div class="rg-h">${L("Labels found", "Etiquetas encontradas")}: ${Math.min(6, labCount())}/6</div><div class="rg-prog"><i style="width:${Math.min(100, labCount() / 6 * 100)}%"></i></div>`;
    panel.querySelectorAll(".bd-org").forEach(b => b.onclick = () => { st.labOrg = b.dataset.o; save(); viewLab(); });
    if (scene) scene.onPick = k => { st.labOrg = k; save(); viewLab(); };
    const ph = panel.querySelector("#photo"); ph.classList.add("bd-cam");
    const lens = document.createElement("div"); lens.className = "bd-lens"; lens.setAttribute("aria-hidden", "true"); lens.style.backgroundImage = `url(photos/${o}.jpg)`; ph.append(lens);
    ph.insertAdjacentHTML("beforeend", `<div class="bd-vf" aria-hidden="true"><i></i><i></i><i></i><i></i><span>REC ●</span></div>`);
    ph.addEventListener("pointermove", e => { const r = ph.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      lens.style.left = x + "px"; lens.style.top = y + "px"; lens.style.backgroundSize = r.width * 2.4 + "px " + r.height * 2.4 + "px"; lens.style.backgroundPosition = `${-x * 2.4 + 60}px ${-y * 2.4 + 60}px`; lens.classList.add("on"); });
    ph.addEventListener("pointerleave", () => lens.classList.remove("on"));
    P.parts.forEach(p => { if (st.lab[o][p.id]) { const t = document.createElement("div"); t.className = "bd-tag"; t.textContent = p.n; t.style.left = p.x * 100 + "%"; t.style.top = p.y * 100 + "%"; ph.append(t); } });
    ph.addEventListener("click", e => {
      const r = ph.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const ping = document.createElement("div"); ping.className = "rg-ping"; ping.style.left = x * 100 + "%"; ping.style.top = y * 100 + "%";
      if (!nextPart) { ph.append(ping); setTimeout(() => ping.remove(), 950); say(L("All found here! Pick another photo.", "¡Ya encontraste todo aquí! Elige otra foto.")); return; }
      const spots = [nextPart, ...(nextPart.alt || [])];
      const hit = spots.some(s => Math.hypot((x - s.x) * r.width, (y - s.y) * r.height) <= nextPart.r * r.width * 1.25);
      ping.classList.toggle("no", !hit); ph.append(ping); setTimeout(() => ping.remove(), 950);
      if (hit) { const fl = document.createElement("div"); fl.className = "bd-flash"; ph.append(fl); setTimeout(() => fl.remove(), 600); st.lab[o][nextPart.id] = true; mark("lab"); burst(e.clientX, e.clientY, "⭐", 8); gain(15, { x: e.clientX, y: e.clientY }); say(L(`Yes! That is the ${nextPart.n}!`, `¡Sí! ¡Eso es: ${nextPart.n}!`), "good"); setTimeout(() => st.tab === "lab" && viewLab(), 700); }
      else { shake(ph); ph.dataset.miss = (+ph.dataset.miss || 0) + 1; say(L("Not there. Look closer!", "Ahí no. ¡Mira más de cerca!"), "bad");
        if (+ph.dataset.miss >= 2 && !ph.querySelector(".hint")) { const h = document.createElement("div"); h.className = "rg-ping hint"; h.style.left = nextPart.x * 100 + "%"; h.style.top = nextPart.y * 100 + "%"; ph.append(h); } }
    });
    say(nextPart ? L(`Find the ${nextPart.n} on the real photo!`, `¡Busca: ${nextPart.n} en la foto real!`) : L("Great! Try another photo.", "¡Genial! Prueba otra foto."));
  }

  const PADCOL = ["#e0533c", "#2b7bd6", "#2f9a4c", "#b04fd6"];
  const gameBar = t => `<div class="bd-game bd-mini"><b>🎮 ${t}</b><div class="bd-keys">⬆️⬇️⬅️➡️ / W A S D ${L("to run · or tap the buttons below", "para correr · o toca los botones de abajo")}</div></div>`;
  const play = cfg => { if (scene && scene.explorer) scene.explorer.start(Object.assign({ keep: true, onCarry: it => say(L(`You grabbed ${it.n}! Run to the right gate.`, `¡Cogiste ${it.n}! Corre a la puerta correcta.`)) }, cfg)); };
  const trapsDone = new Set();
  /* ---------------- 3 FOOD ---------------- */
  function viewFood() {
    scene && scene.setMode("trio"); const plantDone = ["sun", "water", "air", "soil"].every(k => st.food[k]);
    scene && (plantDone ? scene.focus("cow", 20) : scene.focus("daisy", 16)); scene && scene.setBloom(["sun", "water", "air", "soil"].filter(k => st.food[k]).length / 4);
    const plantBtns = FOODS_PLANT.map(([k, i, n]) => `<button type="button" class="rg-clue ${st.food[k] ? "got" : ""}" data-k="${k}"><span class="i">${i}</span>${n}</button>`).join("");
    const animal = ["cow", "human"].find(k => !st.food[k]);
    panel.innerHTML = `${(plantDone && !animal) ? "" : gameBar(plantDone ? L("Food Delivery: feed the animal!", "Reparto: ¡alimenta al animal!") : L("Food Delivery: sort the bubbles!", "Reparto: ¡clasifica las burbujas!"))}<div class="rg-h">🌼 ${L("Help the daisy make its own food", "Ayuda a la margarita a fabricar su alimento")}</div>
      <div class="rg-ask">${L("A plant needs 4 things. Tap them!", "Una planta necesita 4 cosas. ¡Tócalas!")}</div><div class="rg-clues bd-foods">${plantBtns}</div>
      <div class="rg-prog"><i style="width:${["sun", "water", "air", "soil"].filter(k => st.food[k]).length * 25}%"></i></div>
      ${plantDone ? `<div class="rg-h">${animal ? (animal === "cow" ? "🐄 " + L("Now feed the cow", "Ahora alimenta a la vaca") : "🧍 " + L("Now feed the human", "Ahora alimenta al humano")) : "✓ " + L("Everyone has food!", "¡Todos tienen alimento!")}</div>
        ${animal ? `<div class="rg-ask">${L("Animals cannot make food. What do they eat?", "Los animales no pueden fabricar alimento. ¿Qué comen?")}</div><div class="rg-clues">${FOODS_ANIMAL[animal].map(([k, i, n]) => `<button type="button" class="rg-clue" data-a="${k}"><span class="i">${i}</span>${n}</button>`).join("")}</div>` :
        `<p class="bd-say">${L("Plants MAKE food (photosynthesis). Animals EAT food. That is a big difference!", "Las plantas FABRICAN alimento (fotosíntesis). Los animales COMEN alimento. ¡Es una gran diferencia!")}</p>`}` : ""}`;
    const feedPlant = (k, b) => {
      const it = FOODS_PLANT.find(x => x[0] === k), at = b ? atEl(b) : centre();
      if (!it[3]) { shake(b || view); say(L("Plants do not eat that! A plant has no mouth. It makes its own food.", "¡Las plantas no comen eso! Una planta no tiene boca. Fabrica su propio alimento."), "bad"); return; }
      scene && scene.feed(it[0]); burst(at.x, at.y, it[1], 7);
      const msg = { sun: L("Sunlight lands on the leaves!", "¡La luz del sol llega a las hojas!"), water: L("The roots drink water from the soil!", "¡Las raíces beben agua del suelo!"), air: L("The leaves take carbon dioxide from the air!", "¡Las hojas toman dióxido de carbono del aire!"), soil: L("The roots take nutrients from the soil!", "¡Las raíces toman nutrientes del suelo!") }[it[0]];
      if (!st.food[it[0]]) { st.food[it[0]] = true; mark("food"); gain(12, at); }
      say(msg, "good");
      if (["sun", "water", "air", "soil"].every(k => st.food[k])) { setTimeout(() => { scene && (scene.setBloom(1), scene.feed("sugar"), scene.punch()); say(L("The daisy made its own food! This is called photosynthesis. 🌼", "¡La margarita fabricó su propio alimento! Se llama fotosíntesis. 🌼"), "good"); }, 1500);
        setTimeout(() => st.tab === "food" && viewFood(), 4200); } else { viewFood(); say(msg, "good"); }
    };
    panel.querySelectorAll("[data-k]").forEach(b => b.onclick = () => feedPlant(b.dataset.k, b));
    const feedAnimal = (k, b) => {
      const it = FOODS_ANIMAL[animal].find(x => x[0] === k), at = b ? atEl(b) : centre();
      if (!it[3]) { shake(b || view); say(it[0] === "sunE" ? L("Animals cannot make food from sunlight. Only plants can!", "Los animales no pueden fabricar alimento con la luz del sol. ¡Solo las plantas!") : L("Yuck! That is not food. Try again!", "¡Puaj! Eso no es alimento. ¡Inténtalo otra vez!"), "bad"); return; }
      scene && scene.eat(animal, it[1]); burst(at.x, at.y, it[1], 8); st.food[animal] = true; mark("food"); gain(15, at);
      say(animal === "cow" ? L("Munch! The cow eats grass that a plant made.", "¡Ñam! La vaca come hierba que fabricó una planta.") : L("Yum! You eat food, just like the cow.", "¡Qué rico! Tú comes alimento, igual que la vaca."), "good");
      setTimeout(() => st.tab === "food" && viewFood(), 1600);
    };
    panel.querySelectorAll("[data-a]").forEach(b => b.onclick = () => feedAnimal(b.dataset.a, b));
    /* walk-around game: carry food bubbles to the right gate */
    if (!plantDone) play({ items: FOODS_PLANT.filter(x => !st.food[x[0]] && !trapsDone.has(x[0])).map(x => ({ id: x[0], i: x[1], n: x[2], ok: x[3] })), max: 5,
      pads: [{ id: "yes", x: 8, z: 6.5, col: "#2f9a4c", label: L("🌼 Daisy food factory", "🌼 Fábrica de la margarita") }, { id: "no", x: -5, z: 9, col: "#e0533c", label: L("❌ Not for plants", "❌ No es para plantas") }],
      onDrop: (it, pad) => { if (it.ok ? pad === "yes" : pad === "no") { it.done = true; if (it.ok) feedPlant(it.id); else { trapsDone.add(it.id); say(L(`Right! A plant cannot eat ${it.n}. It has no mouth!`, `¡Bien! Una planta no puede comer eso. ¡No tiene boca!`), "good"); gain(5); } return true; }
        say(it.ok ? L(`The daisy needs ${it.n}! Take it to the daisy.`, `¡La margarita necesita eso! Llévalo a la margarita.`) : L("Plants do not eat that! A plant has no mouth.", "¡Las plantas no comen eso! Una planta no tiene boca."), "bad"); shake(view); return false; } });
    else if (animal) play({ items: FOODS_ANIMAL[animal].map(x => ({ id: x[0], i: x[1], n: x[2], ok: x[3] })),
      pads: [{ id: "yes", x: animal === "cow" ? 0 : -7, z: 6.5, col: "#2f9a4c", label: animal === "cow" ? L("🐄 Feed the cow", "🐄 Alimenta a la vaca") : L("🧍 Feed the human", "🧍 Alimenta al humano") }, { id: "no", x: 7, z: 9, col: "#e0533c", label: L("❌ Not its food", "❌ No es su alimento") }],
      onDrop: (it, pad) => { if (it.ok ? pad === "yes" : pad === "no") { it.done = true; if (it.ok) feedAnimal(it.id); else { say(L("Right! That is not food for an animal.", "¡Bien! Eso no es alimento para un animal."), "good"); gain(5); } return true; }
        feedAnimal(it.id); return false; } });
    say(plantDone ? (animal ? L("Animals must EAT. Pick the right food!", "Los animales deben COMER. ¡Elige el alimento correcto!") : L("Food mission complete! 🎉", "¡Misión Alimento completa! 🎉")) : L("Plants do not eat. Help the daisy make food!", "Las plantas no comen. ¡Ayuda a la margarita a fabricar alimento!"));
  }

  /* ---------------- 4 CLASSES ---------------- */
  let tok = null;
  function viewCls() {
    scene && scene.setMode("classes"); const row = ROWS.find(r => CLS.some(c => !st.cls[r.id + ":" + c.id])) || ROWS[ROWS.length - 1];
    const allDone = done.cls(); if (!row.tokens.find(t => t[0] === tok)) tok = null;
    panel.innerHTML = `${allDone ? "" : gameBar(L("Animal Sort: carry each animal to its answer!", "Clasifica: ¡lleva cada animal a su respuesta!"))}<div class="rg-h">${L("The 5 vertebrate classes", "Las 5 clases de vertebrados")}</div>
      <div class="bd-grid" role="table">
        <div class="bd-gh"></div>${CLS.map(c => `<div class="bd-gh"><img src="photos/${c.photo}.jpg" alt="">${c.n}</div>`).join("")}
        ${ROWS.map(r => `<div class="bd-rl">${r.q}</div>${CLS.map(c => { const a = st.cls[r.id + ":" + c.id]; const t = r.tokens.find(x => x[0] === r.ans[c.id]);
          return `<button type="button" class="bd-cell ${a ? "ok" : ""} ${r === row && !allDone ? "on" : ""}" data-r="${r.id}" data-c="${c.id}" ${r !== row || a ? "disabled" : ""} aria-label="${esc(c.n + ": " + r.q)}">${a ? t[1] + "<small>" + t[2] + "</small>" : r === row ? "?" : ""}</button>`; }).join("")}`).join("")}
      </div>
      ${allDone ? `<p class="bd-say">${L("Fish, amphibians and reptiles are cold-blooded. Birds and mammals are warm-blooded. Only birds have feathers; only mammals have hair!", "Peces, anfibios y reptiles tienen sangre fría. Aves y mamíferos tienen sangre caliente. ¡Solo las aves tienen plumas y solo los mamíferos tienen pelo!")}</p>` :
      `<div class="rg-ask">1. ${L("Tap a sticker", "Toca una pegatina")} · 2. ${L("tap the right box", "toca la casilla correcta")}</div><div class="rg-clues">${row.tokens.map(t => `<button type="button" class="rg-clue bd-tok" data-t="${t[0]}" aria-pressed="${tok === t[0]}"><span class="i">${t[1]}</span>${t[2]}</button>`).join("")}</div>`}`;
    panel.querySelectorAll(".bd-tok").forEach(b => b.onclick = () => { tok = b.dataset.t; panel.querySelectorAll(".bd-tok").forEach(x => x.setAttribute("aria-pressed", String(x === b))); say(L("Now tap a box in the table.", "Ahora toca una casilla de la tabla.")); });
    panel.querySelectorAll(".bd-cell.on:not([disabled])").forEach(b => b.onclick = () => {
      const r = ROWS.find(x => x.id === b.dataset.r), c = b.dataset.c, at = atEl(b);
      if (!tok) { shake(panel.querySelector(".rg-clues")); say(L("First tap a sticker below!", "¡Primero toca una pegatina abajo!"), "bad"); return; }
      if (r.ans[c] === tok) { st.cls[r.id + ":" + c] = true; mark("cls"); const t = r.tokens.find(x => x[0] === tok); scene && (scene.badge("cls", CLS.find(x => x.id === c).photo, t[1], tok === "warm" ? "#c0392b" : tok === "cold" ? "#2471a3" : "#16744f"), scene.punch());
        burst(at.x, at.y, t[1], 7); gain(8, at); say(L("Yes! ", "¡Sí! ") + r.hint[c], "good"); viewCls(); if (done.cls()) say(L("Classes mission complete! 🎉", "¡Misión Clases completa! 🎉"), "good"); }
      else { shake(b); say(L("Not that one. ", "Esa no. ") + r.hint[c], "bad"); }
    });
    if (!allDone) play({ origin: [0, -28], spawn: [0, 17], spots: [[-10, 10], [10, 10], [-4, 13], [4, 13], [0, 9]], max: 5,
      items: CLS.filter(c => !st.cls[row.id + ":" + c.id]).map(c => ({ id: c.id, n: c.n, i: "🐾", img: "photos/" + c.photo + ".jpg" })),
      pads: row.tokens.map((t, j) => ({ id: t[0], x: (j - (row.tokens.length - 1) / 2) * 5.4, z: 3.5, col: PADCOL[j], label: t[1] + " " + t[2] })),
      onCarry: it => say(L(`You grabbed the ${it.n}! `, `¡Cogiste: ${it.n}! `) + row.q),
      onDrop: (it, pad) => { const c = it.id; if (row.ans[c] === pad) { it.done = true; st.cls[row.id + ":" + c] = true; mark("cls"); const t = row.tokens.find(x => x[0] === pad);
          scene.badge("cls", CLS.find(x => x.id === c).photo, t[1], pad === "warm" ? "#c0392b" : pad === "cold" ? "#2471a3" : "#16744f"); burst(centre().x, centre().y, t[1], 7); gain(8);
          const msg = L("Yes! ", "¡Sí! ") + row.hint[c]; setTimeout(() => { if (st.tab !== "cls") return; viewCls(); say(done.cls() ? L("Classes mission complete! 🎉", "¡Misión Clases completa! 🎉") : msg, "good"); }, 50); return true; }
        say(L("Not that one. ", "Esa no. ") + row.hint[c], "bad"); shake(view); return false; } });
    if (scene) scene.onPick = k => { const c = CLS.find(x => x.photo === k); if (c) say(c.n + "! " + ROWS.map(r => st.cls[r.id + ":" + c.id] ? r.tokens.find(t => t[0] === r.ans[c.id])[2] : "?").join(" · ")); };
    if (!allDone) say(row.q + " " + L("Tap a sticker, then a box.", "Toca una pegatina y luego una casilla."));
    else say(L("Classes mission complete! 🎉", "¡Misión Clases completa! 🎉"), "good");
  }

  /* ---------------- 5 FAMILY TREE ---------------- */
  function grownList() { const g = []; TREEQ.forEach((t, i) => { if (st.tree[i]) g.push(...t.grow); }); return g; }
  function viewTree() {
    scene && (scene.setMode("tree"), scene.growTree(grownList()));
    const i = TREEQ.findIndex((t, j) => !st.tree[j]);
    if (i < 0) { panel.innerHTML = `<div class="bd-big">🌳</div><p class="bd-say">${L("We are ALL related! Every living thing, from a daisy to a human, comes from the same very, very old family of life. Close cousins look alike: humans and cows. Far cousins look different: humans and daisies.", "¡Todos estamos emparentados! Todos los seres vivos, desde una margarita hasta un humano, vienen de la misma familia de la vida, muy muy antigua. Los primos cercanos se parecen: humanos y vacas. Los primos lejanos son diferentes: humanos y margaritas.")}</p>
      <div class="rg-ask">${L("Tap a photo on the tree!", "¡Toca una foto en el árbol!")}</div>`;
      if (scene) scene.onPick = k => say(TREENAME[k] + ": " + ({ daisy: L("a far cousin. It is a plant!", "un primo lejano. ¡Es una planta!"), fish: L("an animal with a backbone that lives in water.", "un animal con columna que vive en el agua."), frog: L("an amphibian. Tadpole first!", "un anfibio. ¡Primero renacuajo!"), lizard: L("a reptile with dry scales.", "un reptil con escamas secas."), bird: L("a bird with feathers.", "un ave con plumas."), cow: L("a mammal, our close cousin!", "¡un mamífero, nuestro primo cercano!"), human: L("that's you! A mammal.", "¡ese eres tú! Un mamífero.") })[k], "good");
      say(L("Family mission complete! 🎉 We are all related.", "¡Misión Familia completa! 🎉 Todos estamos emparentados."), "good"); return; }
    const t = TREEQ[i], opts = Math.random() < .5 ? [t.a, t.b] : [t.b, t.a];
    panel.innerHTML = `<div class="rg-h">${L("Family question", "Pregunta de familia")} ${i + 1}/${TREEQ.length}</div>
      <div class="bd-feat"><span class="i">🧍</span><span>${L("Who is a CLOSER cousin of the human?", "¿Quién es un primo MÁS CERCANO del humano?")}</span></div>
      <div class="bd-vs">${opts.map(k => `<button type="button" class="rg-ani bd-pick" data-k="${k}"><img src="photos/${k}.jpg" alt="">${TREENAME[k]}</button>`).join(`<span class="bd-vsx">${L("or", "o")}</span>`)}</div>`;
    panel.querySelectorAll(".bd-pick").forEach(b => b.onclick = () => {
      const at = atEl(b);
      if (b.dataset.k === t.ok) { st.tree[i] = true; mark("tree"); scene && (scene.growTree(grownList()), scene.punch()); burst(at.x, at.y, "🌿", 10); gain(20, at); say(L("Yes! ", "¡Sí! ") + t.why, "good"); setTimeout(() => st.tab === "tree" && viewTree(), 2200); }
      else { shake(b); say(L("Hmm, look at their bodies again. ", "Hmm, mira otra vez sus cuerpos. ") + t.why, "bad"); }
    });
    panel.insertAdjacentHTML("afterbegin", gameBar(L("Cousin Hunt: carry the closer cousin to the human gate!", "Busca primos: ¡lleva al primo más cercano a la puerta del humano!")));
    play({ origin: [44, 0], spawn: [0, 22], cam: { camDist: 19, camHeight: 11, lookHeight: 7 }, spots: [[-7, 14], [7, 14]], max: 2,
      items: opts.map(k => ({ id: k, n: TREENAME[k], i: "🐾", img: "photos/" + k + ".jpg" })),
      pads: [{ id: "close", x: 0, z: 8, col: "#2b7bd6", label: L("🧍 Closer cousin", "🧍 Primo cercano") }],
      onDrop: it => { if (it.id === t.ok) { it.done = true; st.tree[i] = true; mark("tree"); scene.growTree(grownList()); burst(centre().x, centre().y, "🌿", 10); gain(20); say(L("Yes! ", "¡Sí! ") + t.why, "good"); setTimeout(() => st.tab === "tree" && viewTree(), 2200); return true; }
        say(L("Hmm, look at their bodies again. ", "Hmm, mira otra vez sus cuerpos. ") + t.why, "bad"); shake(view); return false; } });
    say(L("Who is more like you? Carry them to the gate, or tap one!", "¿Quién se parece más a ti? ¡Llévalo a la puerta o toca uno!"));
  }

  /* ---------------- 6 FARM (nature-friendly farm: safe meat science, wildlife, fishing) ---------------- */
  let fishMiss = 0;
  function viewFarm() {
    scene && scene.setMode("farm"); scene && scene.farm.sick(st.farmTab === "meat" && st.meat < MEAT.length);
    scene && scene.farm.SPOTS.forEach((u, i) => scene.farm.spotOn(i, !st.fish[i]));
    const sub = [["meat", "🔬", L("Safe meat", "Carne segura"), st.meat >= MEAT.length], ["nature", "🌿", L("Nature", "Naturaleza"), Object.keys(NATURE).every(k => st.nature[k])], ["fish", "🎣", L("Fishing", "Pesca"), Object.keys(st.fish).length >= 3]];
    panel.innerHTML = `<div class="rg-h">🚜 ${L("The nature-friendly farm", "La granja amiga de la naturaleza")}</div>
      <div class="bd-sub">${sub.map(([k, i, n, d]) => `<button type="button" class="rg-tab" data-f="${k}" aria-pressed="${st.farmTab === k}"><span>${i}</span>${n}${d ? " ✓" : ""}</button>`).join("")}</div><div id="fbody"></div>`;
    panel.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { st.farmTab = b.dataset.f; save(); viewFarm(); });
    if (scene) scene.onPick = n => { if (n === "farmer") { st.farmTab = "meat"; save(); viewFarm(); return; }
      if (NATURE[n]) { if (st.farmTab !== "nature") { st.farmTab = "nature"; save(); viewFarm(); } findNature(n); return; }
      if (n === "herd") { scene.farmFocus("herd", 18); say(L("Cows and sheep are raised for meat, milk and wool. Here they live next to wildlife.", "Vacas y ovejas se crían para carne, leche y lana. Aquí viven junto a la fauna salvaje."), "good"); } };
    ({ meat: farmMeat, nature: farmNature, fish: farmFish })[st.farmTab]();
  }
  function farmMeat() {
    const fb = panel.querySelector("#fbody"); scene && scene.farmFocus("farmer", 18);
    if (st.meat >= MEAT.length) { fb.innerHTML = `<div class="bd-big">🔬🧑‍🔬</div><p class="bd-say">${L("Case solved! We eat meat only from healthy animals raised for food, never from animals that died from being sick. Science helps us make safe choices every day.", "¡Caso resuelto! Solo comemos carne de animales sanos criados para alimento, nunca de animales que murieron enfermos. La ciencia nos ayuda a tomar decisiones seguras cada día.")}</p>`;
      say(L("Science is useful in everyday life! 🔬", "¡La ciencia sirve en la vida diaria! 🔬"), "good"); return; }
    const m = MEAT[st.meat];
    fb.innerHTML = `<div class="bd-feat"><span class="i">${st.meat === 0 ? "🐑" : st.meat < 3 ? "🦠" : st.meat === 3 ? "💉" : "🔬"}</span><span>${m.q}</span></div>
      <div class="rg-ask">${L("Science case", "Caso científico")} ${st.meat + 1}/${MEAT.length}</div><div class="rg-clues bd-col">${m.o.map((o, i) => `<button type="button" class="rg-clue" data-i="${i}">${o[0]}</button>`).join("")}</div>
      <div class="rg-prog"><i style="width:${st.meat / MEAT.length * 100}%"></i></div>`;
    fb.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { const o = m.o[+b.dataset.i], at = atEl(b);
      if (!o[1]) { shake(b); say(L("Think like a scientist! ", "¡Piensa como un científico! ") + m.why.replace(/^(Right!|Yes!|¡Bien!|¡Sí!)\s*/, ""), "bad"); return; }
      st.meat++; mark("farm"); burst(at.x, at.y, "🔬", 8); gain(15, at); say(m.why, "good"); scene && scene.punch();
      setTimeout(() => st.tab === "farm" && viewFarm(), 2600); });
    say(m.q);
  }
  function findNature(n) { const it = NATURE[n]; scene && scene.farmFocus(n, 17); const first = !st.nature[n]; st.nature[n] = true; mark("farm");
    say(it[2], "good"); const c = centre(); burst(c.x, c.y, it[0], 8); if (first) gain(10); setTimeout(() => st.tab === "farm" && st.farmTab === "nature" && farmNature(true), 50); }
  function farmNature(keep) {
    const fb = panel.querySelector("#fbody"); if (!fb) return; if (!keep) scene && scene.overview();
    const all = Object.keys(NATURE).every(k => st.nature[k]);
    fb.innerHTML = `<div class="rg-ask">${L("Find 6 places where nature lives on this farm. Tap them in 3D or here!", "Encuentra 6 lugares donde vive la naturaleza en esta granja. ¡Tócalos en 3D o aquí!")}</div>
      <div class="rg-clues">${Object.entries(NATURE).map(([k, v]) => `<button type="button" class="rg-clue ${st.nature[k] ? "got" : ""}" data-n="${k}"><span class="i">${v[0]}</span>${v[1]}</button>`).join("")}</div>
      ${all ? `<p class="bd-say">${L("A nature-friendly farm grows food for people AND gives homes to wildlife. Hedges join wild places like bridges. This is called looking after biodiversity!", "Una granja amiga de la naturaleza produce alimento para las personas Y da hogar a la fauna. Los setos unen los lugares salvajes como puentes. ¡Esto es cuidar la biodiversidad!")}</p>` : ""}`;
    fb.querySelectorAll("[data-n]").forEach(b => b.onclick = () => findNature(b.dataset.n));
    if (!keep) say(L("Look around the farm. Where does nature live?", "Mira la granja. ¿Dónde vive la naturaleza?"));
  }
  function farmFish() {
    const fb = panel.querySelector("#fbody"), n = Object.keys(st.fish).length, rows = Math.min(FISHCMP.length, n === 0 ? 0 : n === 1 ? 2 : n === 2 ? 4 : 5);
    scene && scene.farmBoatFocus();
    fb.innerHTML = `<div class="rg-ask">${L("Row to the rings on the water, then cast! (Arrow keys + Space work too.)", "Rema hasta los anillos del agua y lanza la caña. (También flechas + Espacio.)")}</div>
      <div class="rg-btns bd-row3"><button type="button" class="rg-big" id="rl"><span>◀</span>${L("Row", "Remar")}</button><button type="button" class="rg-big sun" id="cast"><span>🎣</span>${L("Cast", "Lanzar")}</button><button type="button" class="rg-big" id="rr"><span>▶</span>${L("Row", "Remar")}</button></div>
      <div class="rg-h">🐟 ${L("Fish caught", "Peces pescados")}: ${n}/3</div>
      <div class="bd-cmp"><div class="bd-cmph"><span></span><span><img src="photos/fish.jpg" alt="">${L("Fish", "Pez")}</span><span><img src="photos/cow.jpg" alt="">${L("Cow", "Vaca")}</span></div>
      ${FISHCMP.map((r, i) => `<div class="bd-cmpr ${i < rows ? "on" : ""}"><span>${r[0]}</span><b>${i < rows ? r[1] : "?"}</b><b>${i < rows ? r[2] : "?"}</b></div>`).join("")}</div>
      ${n >= 3 ? `<p class="bd-say">${L("Fish are very different from cows and us: gills, fins and scales, cold blood, and eggs in the water. We let the fish go back to the river!", "Los peces son muy diferentes de las vacas y de nosotros: branquias, aletas y escamas, sangre fría y huevos en el agua. ¡Devolvemos los peces al río!")}</p>` : ""}`;
    const row = d => { scene && (scene.farm.setBoat(scene.farm.boatU + d * .07), scene.farmBoatFocus()); const near = nearSpot(); if (near >= 0) say(L("Ripples! A fish is here. Cast!", "¡Ondas! Aquí hay un pez. ¡Lanza!"), "good"); };
    fb.querySelector("#rl").onclick = () => row(-1); fb.querySelector("#rr").onclick = () => row(1);
    fb.querySelector("#cast").onclick = e => cast(e.currentTarget);
    say(n >= 3 ? L("Fishing mission complete! 🎣", "¡Misión de pesca completa! 🎣") : L("Row the boat to the ripples on the river.", "Rema hasta las ondas del río."));
  }
  const nearSpot = () => { if (!scene) return Object.keys(st.fish).length < 3 ? [0, 1, 2].find(i => !st.fish[i]) : -1; const u = scene.farm.boatU; return scene.farm.SPOTS.findIndex((s, i) => !st.fish[i] && Math.abs(s - u) < .06); };
  function cast(btn) {
    const i = nearSpot(), at = atEl(btn);
    if (i < 0 || i === undefined) { shake(btn); fishMiss++; say(L("No ripples here. Row to a ring on the water!", "Aquí no hay ondas. ¡Rema hasta un anillo en el agua!"), "bad"); return; }
    st.fish[i] = true; mark("farm"); scene && (scene.farm.catchFish(i), scene.farm.spotOn(i, false), scene.punch()); burst(at.x, at.y, "🐟", 10); gain(15, at);
    say(L("You caught a fish! Look: it breathes with gills, not lungs.", "¡Pescaste un pez! Mira: respira con branquias, no con pulmones."), "good"); setTimeout(() => st.tab === "farm" && st.farmTab === "fish" && farmFish(), 1200);
  }
  addEventListener("keydown", e => { if (st.tab !== "farm" || st.farmTab !== "fish" || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (!view.getBoundingClientRect().height) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); panel.querySelector(e.key === "ArrowLeft" ? "#rl" : "#rr")?.click(); }
    if (e.key === " " && document.activeElement === document.body) { e.preventDefault(); const b = panel.querySelector("#cast"); b && cast(b); } });

  /* ---------------- mount ---------------- */
  host.append(root);
  fetch("photos/credits.json").then(r => r.json()).then(c => { q("#credit").innerHTML = L("Photos: ", "Fotos: ") + Object.entries(c).map(([k, v]) => `${esc(k)}: ${esc(v.author)} (<a href="${esc(v.page)}" target="_blank" rel="noopener">${esc(v.license)}</a>)`).join(" · "); }).catch(() => {});
  /* bonus video game: random game from the shared kit, never the same as the student's last 3 */
  q("#bonus").append(mysteryCard({ lang: getLang(), questions: [
    { q: L("Which one makes its own food?", "¿Cuál fabrica su propio alimento?"), options: [L("Daisy", "Margarita"), L("Cow", "Vaca"), L("Human", "Humano")], answer: 0, hook: L("Plants use sunlight, water, air and soil.", "Las plantas usan sol, agua, aire y suelo.") },
    { q: L("Which body part do a cow and a human both have?", "¿Qué parte del cuerpo tienen la vaca y el humano?"), options: [L("A heart", "Un corazón"), L("Roots", "Raíces"), L("Petals", "Pétalos")], answer: 0, hook: L("Animals have a heart to pump blood.", "Los animales tienen corazón para bombear sangre.") },
    { q: L("Which animal has feathers?", "¿Qué animal tiene plumas?"), options: [L("Bird", "Ave"), L("Fish", "Pez"), L("Cow", "Vaca")], answer: 0, hook: L("Only birds have feathers.", "Solo las aves tienen plumas.") },
    { q: L("Which group is warm-blooded?", "¿Qué grupo tiene sangre caliente?"), options: [L("Mammals", "Mamíferos"), L("Reptiles", "Reptiles"), L("Fish", "Peces")], answer: 0, hook: L("Birds and mammals make their own heat.", "Aves y mamíferos producen su propio calor.") },
    { q: L("Where does a frog start its life?", "¿Dónde empieza su vida una rana?"), options: [L("In water", "En el agua"), L("In a nest", "En un nido"), L("In the desert", "En el desierto")], answer: 0, hook: L("A tadpole swims in water first.", "El renacuajo nada primero en el agua.") },
    { q: L("What do roots take from the soil?", "¿Qué toman las raíces del suelo?"), options: [L("Water", "Agua"), L("Milk", "Leche"), L("Air", "Aire")], answer: 0, hook: L("Roots drink water and nutrients.", "Las raíces beben agua y nutrientes.") },
    { type: "match", topic: L("Body coverings", "Cubiertas del cuerpo"), q: L("What covers a {a}?", "¿Qué cubre a {a}?"), pairs: [[L("bird", "un ave"), L("feathers", "plumas")], [L("mammal", "un mamífero"), L("hair", "pelo")], [L("reptile", "un reptil"), L("dry scales", "escamas secas")], [L("frog", "una rana"), L("wet skin", "piel húmeda")]], hook: L("Each class has its own covering.", "Cada clase tiene su propia cubierta.") },
    { q: L("Can we eat meat from an animal that died from being sick?", "¿Podemos comer carne de un animal que murió enfermo?"), options: [L("No, germs may be in it", "No, puede tener gérmenes"), L("Yes, it is fine", "Sí, no pasa nada"), L("Only if it is red", "Solo si es roja")], answer: 0, hook: L("Germs that hurt a mammal may hurt us too.", "Los gérmenes que dañan a un mamífero pueden dañarnos también.") },
    { q: L("What is a wildlife corridor on a farm?", "¿Qué es un corredor de fauna en una granja?"), options: [L("A green path joining wild places", "Un camino verde que une lugares salvajes"), L("A road for tractors", "Una carretera para tractores"), L("A fence to keep animals out", "Una valla para que no entren animales")], answer: 0, hook: L("Hedges let animals travel safely.", "Los setos dejan viajar seguros a los animales.") },
  ], onFinish() { mark("bonus"); } }));
  const bh = q("#bonus h3"); if (bh) bh.textContent = "🎮 " + L("Bonus video game: Mystery Game", "Videojuego extra: Juego sorpresa");
  renderTop();
  initScene(view, { reduced }).then(s => {
    scene = s;
    if (!s) { view.classList.add("rg-nogl"); view.insertAdjacentHTML("beforeend", `<div class="bd-nogl">${["human", "cow", "daisy"].map(k => `<img src="photos/${k}.jpg" alt="${esc(ORG[k])}">`).join("")}</div>`); }
    else { FEATURES.forEach(f => { if (st.cmp[f.id]) [...f.has].forEach(c => s.badge("trio", KEY[c], f.i)); });
      ROWS.forEach(r => CLS.forEach(c => { if (st.cls[r.id + ":" + c.id]) { const t = r.tokens.find(x => x[0] === r.ans[c.id]); s.badge("cls", c.photo, t[1], t[0] === "warm" ? "#c0392b" : t[0] === "cold" ? "#2471a3" : "#16744f"); } }));
      if (["sun", "water", "air", "soil"].every(k => st.food[k])) s.setBloom(1); }
    go(st.tab);
    window.__bd = { st, go, scene };
  });
  go(st.tab);
}
