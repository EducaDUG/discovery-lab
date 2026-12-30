/* Plants Revision Hub: page assembly. Lessons in lessons.js, practice bank in bank.js, game in game.js. */
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { L, P, el, btn, $, createStore, buildLesson, practice, writingTask, toast, reduced, popIt, listenButton, calcToggle } from "../../../../../../engine/hub/hub.js?v=4";
import { addFirstTimeButton } from "../../../../../../engine/first-time.js?v=1";
import { LESSONS } from "./lessons.js?v=1";
import { BANK } from "./bank.js?v=1";
import { PHOTOS, credit } from "./kit.js?v=1";
import { heroScene } from "./labs3d.js?v=1";
import { mountGame } from "./game.js?v=1";

try { Object.assign(PHOTOS, await (await fetch("photos/credits.json")).json()); } catch (e) { /* the page still works without the credit lines */ }
const store = createStore("dl-hub-plants-v1");
const app = $("#app");
const es = getLang() === "es";
document.documentElement.lang = es ? "es" : "en";
document.title = L("Plants Revision Hub · Discovery Lab", "Centro de repaso de las plantas · Discovery Lab");
$("#crumb").textContent = L("Plants, Food and Energy", "Plantas, alimento y energía");
$(".skip-link").textContent = L("Skip to content", "Saltar al contenido");

const section = (id, tag, title, intro) => {
  const s = el("section", "case"); s.id = id;
  if (tag) s.append(el("div", "case__tag", tag));
  s.append(el("h2", "", title)); if (intro) s.append(el("p", "", intro));
  return s;
};

/* ---------------------------------------------------------------- shell */
const main = el("main"); main.id = "main";
const hero = el("div", "wrap hb-hero");
const heroText = el("div");
heroText.append(el("span", "pill", L("REVISION HUB", "CENTRO DE REPASO")), el("h1", "", L("Where does a <em>giant tree</em> come from?", "¿De dónde sale un <em>árbol gigante</em>?")),
  el("p", "", L("A seed lighter than a grain of rice. A giant sequoia in California heavier than a jumbo jet. Where did all the extra atoms come from? Make a guess, then follow them: through seeds, secret pipes, living 3D leaves and a greenhouse you design.", "Una semilla más ligera que un grano de arroz. Una secuoya gigante de California más pesada que un avión grande. ¿De dónde salieron los átomos de más? Haz tu predicción y síguelos: por semillas, tubos ocultos, hojas en 3D y un invernadero diseñado por ti.")));
const heroRow = el("div", "row");
const resume = btn("", () => { const id = store.get("last", "first"); document.getElementById(id).scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); });
heroRow.append(resume, listenButton(() => heroText.innerText));
heroText.append(heroRow);
const heroStage = el("div");
const scene = el("div", "stage3d"); scene.setAttribute("role", "img"); scene.setAttribute("aria-label", L("A small seed on a stand beside a giant sequoia. Carbon dioxide drifts from the air into its crown.", "Una semillita en un pedestal junto a una secuoya gigante. El dióxido de carbono del aire entra en su copa."));
heroStage.append(scene, el("p", "caption", L("Drag to look around (arrow keys work too).", "Arrastra para mirar alrededor (también con las flechas).")));
hero.append(heroText, heroStage);

const navBar = el("nav", "nav"); navBar.setAttribute("aria-label", L("Lesson map", "Mapa de lecciones"));
const navIn = el("div", "nav__in"); navBar.append(navIn);
const NAV = [["first", L("The puzzle", "El enigma")]];
LESSONS.forEach((l, i) => { NAV.push([l.id, `${i + 1}. ${P(l.skill)}`]); if (i === 2) NAV.push(["again", L("Your 100 tokens again", "Tus 100 fichas otra vez")]); });
NAV.push(["game", L("Orchard Orchestra", "La orquesta del huerto")], ["writing", L("Long answers", "Respuestas largas")], ["practice", L("Practice", "Práctica")], ["booklet", L("Booklet", "Cuadernillo")]);
NAV.forEach(([id, t]) => { const a = el("a", "", t); a.href = "#" + id; a.dataset.id = id; navIn.append(a); });

const wrap = el("div", "wrap");
main.append(hero, navBar, wrap);
app.append(main);

/* ---------------------------------------------------------------- progress */
const done = () => store.get("done", {});
const BADGES = [
  [L("Accurate transport map", "Mapa de transporte exacto"), () => !!done().l2],
  [L("Justified prediction change", "Cambio de predicción justificado"), () => !!store.get("revised", false)],
  [L("Design within both budgets", "Diseño dentro de ambos límites"), () => !!store.get("designOk", false)],
  [L("Orchard conductor", "Dirección del huerto"), () => !!store.get("orchestra", false)],
  [L("All six lessons", "Las seis lecciones"), () => Object.keys(done()).length >= 6]
];
const progress = el("div", "box");
progress.innerHTML = `<b></b><div class="meter"><i></i></div><ul class="badges"></ul>`;
wrap.append(progress);
function paintProgress() {
  const d = done(), n = Object.keys(d).length;
  progress.querySelector("b").textContent = L(`${n} of 6 lessons completed`, `${n} de 6 lecciones completadas`);
  progress.querySelector("i").style.width = (n / 6 * 100) + "%";
  progress.querySelector("ul").innerHTML = BADGES.map(([t, on]) => `<li class="${on() ? "on" : ""}">${on() ? "★ " : ""}${t}${on() ? "" : L(" (locked)", " (por conseguir)")}</li>`).join("");
  NAV.forEach(([id]) => { const a = navIn.querySelector(`[data-id="${id}"]`); a.classList.toggle("done", !!d[id]); });
  resume.textContent = store.get("last", "first") !== "first" ? L("Resume where I stopped", "Seguir donde lo dejé") : L("Start with the puzzle", "Empezar por el enigma");
}

/* ---------------------------------------------------------------- the 100-token prediction */
const SRC = [["air", ["Air", "Aire"], "#9fd8ff"], ["water", ["Water", "Agua"], "#4f8dff"], ["soil", ["Soil", "Tierra"], "#c99a5c"]];
function tokens(host, key, onSave) {
  const d = Object.assign({ air: 0, water: 0, soil: 0, why: "" }, store.get(key, {}));
  const grid = el("div", "token"), left = el("p"); left.setAttribute("aria-live", "polite");
  const dots = el("div", "dots"); dots.setAttribute("aria-hidden", "true");
  const total = () => d.air + d.water + d.soil;
  const rows = SRC.map(([k, name, col]) => {
    const t = el("b"), r = el("div", "row");
    const step = (n, sym, label) => { const b = btn(sym, () => { if ((n > 0 && total() >= 100) || d[k] + n < 0) return; d[k] += n; paint(); }, "b--ghost"); b.setAttribute("aria-label", label + " " + P(name)); return b; };
    r.append(step(-10, "−10", L("Take ten tokens from", "Quitar diez fichas de")), step(10, "+10", L("Give ten tokens to", "Dar diez fichas a")));
    grid.append(t, r); return { k, name, col, t };
  });
  grid.append(dots);
  const why = el("textarea"); why.rows = 2; why.value = d.why; why.setAttribute("aria-label", L("Your reason", "Tu razón")); why.placeholder = L("Because... (type, or use your device's voice typing)", "Porque... (escribe o usa el dictado de tu dispositivo)");
  why.addEventListener("input", () => { d.why = why.value; store.set(key, d); });
  function paint() {
    rows.forEach(r => (r.t.innerHTML = `<span style="color:${r.col}">●</span> ${P(r.name)}: ${d[r.k]}`));
    dots.innerHTML = rows.map(r => `<i style="--c:${r.col}"></i>`.repeat(d[r.k] / 10)).join("");
    left.textContent = total() === 100 ? L("All 100 tokens placed. Saved.", "Las 100 fichas colocadas. Guardado.") : L(`${100 - total()} tokens still to place.`, `Quedan ${100 - total()} fichas por colocar.`);
    store.set(key, d); if (onSave) onSave(d, total());
  }
  host.append(grid, left, why); paint(); return d;
}
const first = section("first", L("Before the lessons", "Antes de las lecciones"), L("Place your 100 tokens", "Coloca tus 100 fichas"),
  L("A tree's <b>dry</b> mass is what is left without water inside. Where do you think it came from? Share 100 tokens, ten at a time. You will meet your guess again, and it is allowed to change. Clue: air is matter.", "La masa <b>seca</b> de un árbol es lo que queda sin el agua que lleva dentro. ¿De dónde crees que salió? Reparte 100 fichas, de diez en diez. Volverás a ver tu predicción y puede cambiar. Pista: el aire es materia."));
tokens(first, "idea", () => paintAgain && paintAgain());
wrap.append(first);

/* ---------------------------------------------------------------- lessons, with the revisit after lesson 3 */
const again = section("again", L("Check back", "Vuelve atrás"), L("Your 100 tokens again", "Tus 100 fichas otra vez"),
  L("You have just followed a carbon atom from the air into wood. Would you share the tokens differently now?", "Acabas de seguir un átomo de carbono del aire a la madera. ¿Repartirías ahora las fichas de otra forma?"));
const againBody = el("div"); again.append(againBody);
var paintAgain = () => {
  const was = store.get("idea", {});
  againBody.querySelector(".was").innerHTML = L(`First guess: air <b>${was.air || 0}</b>, water <b>${was.water || 0}</b>, soil <b>${was.soil || 0}</b>.`, `Primera predicción: aire <b>${was.air || 0}</b>, agua <b>${was.water || 0}</b>, tierra <b>${was.soil || 0}</b>.`);
};
againBody.append(el("p", "was"));
const againFb = el("div"); againFb.setAttribute("aria-live", "polite");
tokens(againBody, "ideaNow");
const againRow = el("div", "row");
againRow.append(btn(L("Check my new share", "Revisar mi nuevo reparto"), () => {
  const n = store.get("ideaNow", {}), sum = (n.air || 0) + (n.water || 0) + (n.soil || 0);
  if (sum !== 100) return (againFb.innerHTML = `<div class="fb no">${L("Place all 100 tokens first.", "Coloca antes las 100 fichas.")}</div>`);
  if ((n.why || "").trim().length < 12) return (againFb.innerHTML = `<div class="fb no">${L("Add your reason: what did the carbon atom show you?", "Añade tu razón: ¿qué te enseñó el átomo de carbono?")}</div>`);
  if (n.air > n.water && n.air > n.soil) { store.set("revised", true); popIt(againBody); paintProgress(); againFb.innerHTML = `<div class="fb ok">${L("That fits the evidence: most dry mass traces back to carbon dioxide from the air. Water adds some atoms, and soil minerals are a small but essential share. The evidence does not give one exact split, so there is no single right number.", "Encaja con las pruebas: casi toda la masa seca procede del dióxido de carbono del aire. El agua aporta algunos átomos y los minerales del suelo son una parte pequeña pero imprescindible. Las pruebas no dan un reparto exacto, así que no hay un único número correcto.")}</div>`; }
  else againFb.innerHTML = `<div class="fb no">${L("Think again about the wood: it is rich in carbon. Which source holds the carbon?", "Piensa otra vez en la madera: está llena de carbono. ¿Qué fuente tiene el carbono?")}</div>`;
}));
againBody.append(againRow, againFb);
paintAgain();
LESSONS.forEach((lesson, i) => {
  const s = el("section", "case"); s.id = lesson.id; wrap.append(s);
  buildLesson(s, lesson, i + 1, store, () => paintProgress());
  if (i === 2) wrap.append(again);
});

/* ---------------------------------------------------------------- game */
const game = section("game", L("Music game", "Juego musical"), L("Orchard Orchestra", "La orquesta del huerto"),
  L("Route carbon and energy through living instruments and build the music of a whole orchard.", "Lleva el carbono y la energía por instrumentos vivos y crea la música de todo un huerto."));
wrap.append(game);
const gameHost = el("div"); game.append(gameHost);
mountGame(gameHost, store, () => paintProgress());

/* ---------------------------------------------------------------- long answers in stages */
const writing = section("writing", L("Long answers", "Respuestas largas"), L("Build a full explanation", "Construye una explicación completa"),
  L("Five new cases. A strong answer has five moves: claim, measured comparison, mechanism, limit and next test. Start with all the prompts, then try short ones, then a blank page.", "Cinco casos nuevos. Una buena respuesta tiene cinco pasos: afirmación, comparación medida, mecanismo, límite y siguiente prueba. Empieza con todas las guías, luego guías cortas y después una página en blanco."));
wrap.append(writing);
const labels = [["My claim", "Mi afirmación"], ["The measured comparison", "La comparación medida"], ["The mechanism", "El mecanismo"], ["One limit", "Un límite"], ["The next test", "La siguiente prueba"]];
const F = (...a) => a;
const TASKS = [
  { id: "cress", title: ["The cupboard watercress", "Los berros del armario"], context: ["A tray of watercress seedlings left in a dark cupboard goes from 40 g fresh and 12 g dry to 65 g fresh and 9 g dry. A friend says, “It grew, so it made food in the dark.”", "Una bandeja de berros en un armario oscuro pasa de 40 g frescos y 12 g secos a 65 g frescos y 9 g secos. Alguien dice: «Creció, así que fabricó alimento a oscuras»."],
    frames: F(["I think the friend is... because...", "Creo que se equivoca... porque..."], ["Water went from ... g to ... g and dry mass from ... to ...", "El agua pasó de ... g a ... g y la masa seca de ... a ..."], ["The dry mass changed because cells...", "La masa seca cambió porque las células..."], ["These numbers cannot show...", "Estos números no muestran..."], ["I would also weigh...", "Además pesaría..."]),
    model: ["The friend is wrong. Water rose from 28 g to 56 g while dry mass fell from 12 g to 9 g. The seedlings took in water and used stored food in respiration, releasing carbon dioxide; with no light they could not replace it by photosynthesis. One tray does not show how every species behaves. I would compare matched trays in light and dark, weighing dry samples on the same day.", "Se equivoca. El agua subió de 28 g a 56 g y la masa seca bajó de 12 g a 9 g. Los berros absorbieron agua y gastaron reservas en la respiración, soltando dióxido de carbono; sin luz no pudieron reponerlas con fotosíntesis. Una bandeja no muestra cómo actúan todas las especies. Compararía bandejas iguales con luz y a oscuras, pesando muestras secas el mismo día."] },
  { id: "bench", title: ["The oak bench", "El banco de roble"], context: ["An old oak bench in the school yard has a dry mass of 30 kg. A visitor says all of that wood was sucked up from the ground by the roots.", "Un viejo banco de roble del patio tiene 30 kg de masa seca. Una visita dice que toda esa madera la chuparon las raíces del suelo."],
    frames: F(["Most of the wood's matter came from...", "La mayor parte de la materia de la madera vino de..."], ["The soil supplied ... but not...", "El suelo aportó ... pero no..."], ["A carbon atom travelled from ... to ... to ...", "Un átomo de carbono viajó de ... a ... y a ..."], ["I cannot give an exact...", "No puedo dar un... exacto"], ["Evidence that would help is...", "Ayudaría como prueba..."]),
    model: ["Most of the dry matter came from carbon dioxide in the air, not from soil. Carbon entered leaves through stomata, photosynthesis built it into glucose, sucrose carried sugar to the trunk, and it was joined into cellulose in new walls. Water added some atoms and roots supplied essential minerals. I cannot give an exact share from this. Growing a tree in a weighed tub and weighing the soil before and after would help.", "Casi toda la materia seca vino del dióxido de carbono del aire, no del suelo. El carbono entró en las hojas por los estomas, la fotosíntesis lo puso en glucosa, la sacarosa llevó azúcar al tronco y allí se unió en celulosa. El agua aportó algunos átomos y las raíces minerales imprescindibles. No puedo dar un reparto exacto. Ayudaría cultivar un árbol en una maceta pesada y pesar la tierra antes y después."] },
  { id: "cucumber", title: ["The cucumber leaf, day and night", "La hoja de pepino, día y noche"], context: ["A sensor round a cucumber leaf records, in equal intervals: day, carbon dioxide in 14 and out 2; night, in 0 and out 2. A classmate says the leaf only respires at night.", "Un sensor en una hoja de pepino registra, en intervalos iguales: de día entran 14 de dióxido de carbono y salen 2; de noche entran 0 y salen 2. Un compañero dice que la hoja solo respira de noche."],
    frames: F(["My claim about respiration is...", "Mi afirmación sobre la respiración es..."], ["Net by day is ... and by night ...", "El neto de día es ... y de noche ..."], ["In light the leaf is... at the same time as...", "Con luz la hoja... a la vez que..."], ["One thing the sensor cannot separate is...", "El sensor no puede separar..."], ["To test further I would...", "Para comprobarlo yo..."]),
    model: ["The leaf respires day and night. Net uptake by day is +12 and net exchange at night is −2. In light, photosynthesis takes in carbon dioxide faster than respiration releases it, so the sensor shows only the difference; at night only respiration is visible. A sensor cannot measure the two processes separately. I would cover the same leaf at midday and see that carbon dioxide is released.", "La hoja respira de día y de noche. El neto de día es +12 y de noche −2. Con luz, la fotosíntesis toma dióxido de carbono más rápido de lo que la respiración lo suelta, así que el sensor solo muestra la diferencia; de noche solo se ve la respiración. El sensor no mide cada proceso por separado. Taparía la hoja a mediodía para ver que sale dióxido de carbono."] },
  { id: "radish", title: ["The radish plateau", "La meseta de los rábanos"], context: ["Radishes under four equally spaced lamp settings give harvests of 60, 110, 135 and 136 g over the same weeks. The grower wants to buy an even bigger lamp.", "Rábanos con cuatro niveles de lámpara igualmente separados dan 60, 110, 135 y 136 g en las mismas semanas. Se quiere comprar una lámpara aún mayor."],
    frames: F(["My advice is... because...", "Mi consejo es... porque..."], ["The gains are ..., ... and ... g.", "Las ganancias son ..., ... y ... g."], ["Above setting 3, light... so another factor...", "Por encima del nivel 3, la luz... así que otro factor..."], ["The graph cannot tell...", "La gráfica no dice..."], ["A fair next test is...", "Una siguiente prueba justa es..."]),
    model: ["Do not buy the bigger lamp yet. The gains are 50, 25 and 1 g, so the harvest has reached a plateau. More light no longer helps much; water, carbon dioxide or temperature may be limiting. The harvests alone cannot say which. I would keep setting 3, change only the water for several matched pots and compare mean harvests.", "No compraría todavía la lámpara mayor. Las ganancias son 50, 25 y 1 g: la cosecha llegó a una meseta. Más luz ya apenas ayuda; quizá limiten el agua, el dióxido de carbono o la temperatura. Las cosechas solas no dicen cuál. Mantendría el nivel 3, cambiaría solo el agua en varias macetas iguales y compararía las medias."] },
  { id: "market", title: ["The market garden budget", "El presupuesto del huerto"], context: ["Plan P uses 6 L and 3 kWh and gives 270 g. Plan Q uses 10 L and 5 kWh and gives 380 g. The limits are 10 L and 5 kWh per trial. Then a dry spell cuts the water limit to 7 L.", "El plan P usa 6 L y 3 kWh y da 270 g. El plan Q usa 10 L y 5 kWh y da 380 g. Los límites son 10 L y 5 kWh por ensayo. Luego una sequía baja el agua a 7 L."],
    frames: F(["Before the dry spell I choose... and after it...", "Antes de la sequía elijo... y después..."], ["P gives ... g/L and Q gives ... g/L.", "P da ... g/L y Q ... g/L."], ["The limit that changes the choice is...", "El límite que cambia la elección es..."], ["These totals do not prove...", "Estos totales no demuestran..."], ["I would test...", "Probaría..."]),
    model: ["At first I choose Q: it fits both limits and gives 110 g more. After the dry spell I switch to P, because Q needs 10 L and the limit is 7 L. P gives 45 g/L and Q 38 g/L. P saves 4 L and 2 kWh but loses 110 g of food. The whole plans differ in several ways, so this does not show what causes the difference. I would change only the water in matched pots.", "Al principio elijo Q: cumple los dos límites y da 110 g más. Tras la sequía paso a P, porque Q necesita 10 L y el límite es 7 L. P da 45 g/L y Q 38 g/L. P ahorra 4 L y 2 kWh pero pierde 110 g de comida. Los planes difieren en varias cosas, así que no demuestra la causa. Cambiaría solo el agua en macetas iguales."] }
];
TASKS.forEach(t => writing.append(writingTask(Object.assign(t, { labels }), store, () => toast(L("Strong draft.", "Buen borrador.")))));
calcToggle(writing);

/* ---------------------------------------------------------------- practice */
const prac = section("practice", L("Mixed practice", "Práctica mezclada"), L("20 questions from a bank of 100", "20 preguntas de un banco de 100"),
  L("Every set draws from all six lessons, with the answers in a new order. Your set is saved if you leave or change language.", "Cada tanda sale de las seis lecciones, con las respuestas en otro orden. La tanda se guarda si sales o cambias de idioma."));
wrap.append(prac);
const pracHost = el("div"); prac.append(pracHost);
practice(pracHost, BANK, store, LESSONS.map(l => l.title), () => {}, { back: ["Go back to the lesson", "Volver a la lección"], weak: ["Now you know where to look. Revisit these lessons, then draw a new set.", "Ya sabes dónde mirar. Repasa estas lecciones y saca otra tanda."] });

/* ---------------------------------------------------------------- booklet + credits */
const bk = section("booklet", L("Take it with you", "Llévalo contigo"), L("The revision booklet", "El cuadernillo de repaso"),
  L("Illustrated explanations, worked math, tables, practice space and new self-checks, ready to print.", "Explicaciones ilustradas, cálculos resueltos, tablas, espacio para practicar y nuevas comprobaciones, listo para imprimir."));
const links = el("div", "row");
const a1 = el("a", "b", es ? "Descargar el cuadernillo (PDF, español)" : "Download the booklet (PDF, English)"); a1.href = es ? "Plants-Revision-Booklet-ES.pdf" : "Plants-Revision-Booklet-EN.pdf"; a1.setAttribute("download", "");
const a2 = el("a", "b b--ghost", es ? "Versión en inglés" : "Spanish version"); a2.href = es ? "Plants-Revision-Booklet-EN.pdf" : "Plants-Revision-Booklet-ES.pdf"; a2.setAttribute("download", "");
links.append(a1, a2); bk.append(links);
bk.append(el("h3", "", L("Photo credits", "Créditos de las fotos")), el("ul", "", Object.keys(PHOTOS).map(k => `<li class="caption">${credit(k)}</li>`).join("")),
  el("p", "caption", L("Photos were resized. 3D models and animations are simplified and drawn for this page. All numbers in investigations are invented for practice.", "Las fotos se han redimensionado. Los modelos 3D y animaciones son simplificados y creados para esta página. Los datos de las investigaciones son inventados para practicar.")));
const rr = el("div", "row");
rr.append(btn(L("Clear my saved progress", "Borrar mi progreso guardado"), () => { if (confirm(L("This deletes all your progress on this page. Continue?", "Esto borra todo tu progreso en esta página. ¿Continuar?"))) { store.clear(); location.reload(); } }, "b--ghost"));
bk.append(rr);
wrap.append(bk);
app.append(el("footer", "site-foot", `<div class="wrap">Discovery Lab · ${L("Your progress stays on this device; nothing is sent anywhere.", "Tu progreso se queda en este dispositivo; no se envía nada.")}</div>`));

/* ---------------------------------------------------------------- hero scene, map tracking, help */
if (!heroScene(scene)) scene.classList.add("stage3d--none");
const io = new IntersectionObserver(list => {
  list.forEach(e => {
    if (!e.isIntersecting) return;
    navIn.querySelectorAll("a").forEach(a => a.setAttribute("aria-current", a.dataset.id === e.target.id));
    const a = navIn.querySelector(`[data-id="${e.target.id}"]`);
    if (a) navIn.scrollTo({ left: a.offsetLeft - navIn.clientWidth / 2 + a.clientWidth / 2, behavior: reduced() ? "auto" : "smooth" });
    store.set("last", e.target.id); paintProgress();
  });
}, { rootMargin: "-35% 0px -55% 0px" });
wrap.querySelectorAll("section.case").forEach(s => io.observe(s));
addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const t = document.getElementById(a.getAttribute("href").slice(1)); if (!t) return; e.preventDefault(); t.scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); });
paintProgress();
addFirstTimeButton(null, "lab");
if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
