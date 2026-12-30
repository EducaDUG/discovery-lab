/* Cells Revision Hub: page assembly. Lessons in lessons.js, practice bank in bank.js, game in game.js. */
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { L, P, el, btn, $, createStore, buildLesson, questionSet, practice, writingTask, toast, reduced, popIt, listenButton, calcToggle } from "../../../../../../engine/hub/hub.js?v=3";
import { addFirstTimeButton } from "../../../../../../engine/first-time.js?v=1";
import { LESSONS } from "./lessons.js?v=5";
import { BANK } from "./bank.js?v=4";
import { PHOTOS, credit } from "./kit.js?v=1";
import { cucumberScene } from "./labs3d.js?v=2";
import { mountGame } from "./game.js?v=1";

const store = createStore("dl-hub-cells-v1");
const app = $("#app");
const es = getLang() === "es";
document.documentElement.lang = es ? "es" : "en";
document.title = L("Cells Revision Hub · Discovery Lab", "Centro de repaso de las células · Discovery Lab");
$("#crumb").textContent = L("Cells and the Microscopic World", "Las células y el mundo microscópico");
$(".skip-link").textContent = L("Skip to content", "Saltar al contenido");
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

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
heroText.append(el("span", "pill", L("REVISION HUB", "CENTRO DE REPASO")), el("h1", "", L("The Case of the <em>Floppy Cucumber</em>", "El caso del <em>pepino blando</em>")),
  el("p", "", L("Two slices from the same cucumber. One gets salt. Twenty minutes later, one of them flops. The answer is hiding in cells: go and find it through microscopes, 3D cells, live experiments and a torn leaf that needs you.", "Dos rodajas del mismo pepino. A una se le echa sal. Veinte minutos después, una se dobla. La respuesta se esconde en las células: descúbrela con microscopios, células en 3D, experimentos en vivo y una hoja rota que te necesita.")));
const heroRow = el("div", "row");
const resume = btn("", () => { const id = store.get("last", "first"); document.getElementById(id).scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); });
heroRow.append(resume, listenButton(() => heroText.innerText));
heroText.append(heroRow);
const heroStage = el("div");
const scene = el("div", "stage3d"); scene.setAttribute("role", "img"); scene.setAttribute("aria-label", L("Two cucumber slices on a board. Salt falls on one, liquid appears around it and it bends.", "Dos rodajas de pepino en una tabla. Cae sal sobre una, aparece líquido a su alrededor y se dobla."));
heroStage.append(scene, el("p", "caption", L("Drag to look around (arrow keys work too).", "Arrastra para mirar alrededor (también con las flechas).")));
hero.append(heroText, heroStage);

const navBar = el("nav", "nav"); navBar.setAttribute("aria-label", L("Lesson map", "Mapa de lecciones"));
const navIn = el("div", "nav__in"); navBar.append(navIn);
const NAV = [["first", L("The puzzle", "El enigma")]];
LESSONS.forEach((l, i) => { if (i === 5) NAV.push(["arrow", L("Your arrow again", "Tu flecha otra vez")]); NAV.push([l.id, `${i + 1}. ${P(l.skill)}`]); });
NAV.push(["game", L("Leaf Mender", "Reparahojas")], ["writing", L("Long answers", "Respuestas largas")], ["practice", L("Practice", "Práctica")], ["booklet", L("Booklet", "Cuadernillo")]);
NAV.forEach(([id, t]) => { const a = el("a", "", t); a.href = "#" + id; a.dataset.id = id; navIn.append(a); });

const wrap = el("div", "wrap");
main.append(hero, navBar, wrap);
app.append(main);

/* ---------------------------------------------------------------- progress */
const done = () => store.get("done", {});
const BADGES = [
  [L("Measuring accurately", "Medir con precisión"), () => !!done().l1],
  [L("Revising a prediction", "Revisar una predicción"), () => !!store.get("revised", false)],
  [L("Challenging a claim", "Cuestionar una afirmación"), () => !!done().l5 && !!done().l6],
  [L("Leaf mender", "Reparahojas"), () => !!store.get("gameBadge", false)],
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

/* ---------------------------------------------------------------- the arrow prediction */
const ARROWS = [["in", L("→ Water moves INTO the salted slice", "→ El agua ENTRA en la rodaja salada")], ["out", L("← Water moves OUT of the salted slice", "← El agua SALE de la rodaja salada")], ["none", L("⇄ No overall movement", "⇄ No hay movimiento neto")]];
const first = section("first", L("Before the lessons", "Antes de las lecciones"), L("Draw your arrow", "Dibuja tu flecha"),
  L("Pick the arrow you think is right and say why. It is saved, and you will meet it again. A first idea is allowed to change.", "Elige la flecha que creas correcta y di por qué. Se guarda y la volverás a ver. Una primera idea puede cambiar."));
const idea = store.get("idea", {});
const choiceRow = el("div", "chips");
ARROWS.forEach(([k, t]) => { const b = el("button", "", t); b.type = "button"; b.setAttribute("aria-pressed", idea.pick === k); b.addEventListener("click", () => { idea.pick = k; store.set("idea", idea); [...choiceRow.children].forEach(c => c.setAttribute("aria-pressed", c === b)); paintArrow(); }); choiceRow.append(b); });
const why = el("textarea"); why.rows = 2; why.value = idea.why || ""; why.setAttribute("aria-label", L("Your reason", "Tu razón")); why.placeholder = L("Because... (type, or use your device's voice typing)", "Porque... (escribe o usa el dictado de tu dispositivo)");
why.addEventListener("input", () => { idea.why = why.value; store.set("idea", idea); });
first.append(choiceRow, why, el("p", "caption", L("Observation: one slice bends and liquid appears on the plate. Explanation: that is what you are going to work out.", "Observación: una rodaja se dobla y aparece líquido en el plato. Explicación: eso es lo que vas a averiguar.")));
wrap.append(first);

/* ---------------------------------------------------------------- lessons, with the arrow revisit before the last */
const arrow = section("arrow", L("Check back", "Vuelve atrás"), L("Your arrow again", "Tu flecha otra vez"));
const arrowBody = el("div"); arrow.append(arrowBody);
function paintArrow() {
  arrowBody.innerHTML = "";
  const was = ARROWS.find(a => a[0] === idea.pick);
  arrowBody.append(el("p", "", was ? L(`You chose: <b>${was[1]}</b>${idea.why ? " because “" + esc(idea.why) + "”" : ""}.`, `Elegiste: <b>${was[1]}</b>${idea.why ? " porque «" + esc(idea.why) + "»" : ""}.`) : L("You have not picked an arrow yet. Choose one now.", "Aún no has elegido flecha. Elige una ahora.")));
  if (idea.pick === "in") { const a = el("a", "b b--amber", L("Replay the two counters in lesson 4", "Repetir los dos contadores en la lección 4")); a.href = "#l4"; arrowBody.append(el("p", "", L("Count water leaving and water arriving: which is larger when the outside is saltier?", "Cuenta el agua que sale y la que llega: ¿cuál es mayor cuando fuera hay más sal?")), a); }
  if (idea.pick === "none") arrowBody.append(el("p", "", L("Water does cross both ways. Ask whether the two flows are still equal once salt is outside.", "El agua cruza en ambos sentidos. Pregúntate si los dos flujos siguen iguales con sal fuera.")));
  const row = el("div", "chips");
  ARROWS.forEach(([k, t]) => { const b = el("button", "", t); b.type = "button"; b.setAttribute("aria-pressed", store.get("arrowNow", null) === k); b.addEventListener("click", () => {
    [...row.children].forEach(c => c.setAttribute("aria-pressed", c === b)); store.set("arrowNow", k);
    fb.innerHTML = k === "out" ? `<div class="fb ok">${L("Yes. The liquid outside is more concentrated, so net water leaves the cells through their membranes. Vacuoles shrink, pressure on the walls falls and the slice bends.", "Sí. El líquido de fuera está más concentrado, así que el agua neta sale de las células por las membranas. Las vacuolas encogen, baja la presión sobre las paredes y la rodaja se dobla.")}</div>` : `<div class="fb no">${L("Think about where water is more available: inside the cells, or in the salty film outside?", "Piensa dónde hay más agua disponible: ¿dentro de las células o en la capa salada de fuera?")}</div>`;
    if (k === "out") { store.set("revised", true); popIt(arrowBody); paintProgress(); }
  }); row.append(b); });
  const fb = el("div"); fb.setAttribute("aria-live", "polite");
  arrowBody.append(el("p", "", `<b>${L("Which arrow would you draw now?", "¿Qué flecha dibujarías ahora?")}</b>`), row, fb);
}
paintArrow();
LESSONS.forEach((lesson, i) => {
  if (i === 5) wrap.append(arrow);
  const s = el("section", "case"); s.id = lesson.id; wrap.append(s);
  buildLesson(s, lesson, i + 1, store, () => paintProgress());
});

/* ---------------------------------------------------------------- game */
const game = section("game", L("Repair game", "Juego de reparación"), L("Leaf Mender", "Reparahojas"),
  L("Guide the water, time the divisions and put a torn leaf back together.", "Guía el agua, elige el momento de cada división y recompón una hoja rota."));
wrap.append(game);
const gameHost = el("div"); game.append(gameHost);
mountGame(gameHost, store, () => { store.set("gameBadge", true); paintProgress(); });

/* ---------------------------------------------------------------- long answers in stages */
const writing = section("writing", L("Long answers", "Respuestas largas"), L("Build a full explanation", "Construye una explicación completa"),
  L("Five new cases. A strong answer has five moves: claim, measured comparison, mechanism, limit and next test. Start with all the prompts, then try short ones, then a blank page.", "Cinco casos nuevos. Una buena respuesta tiene cinco pasos: afirmación, comparación medida, mecanismo, límite y siguiente prueba. Empieza con todas las guías, luego guías cortas y después una página en blanco."));
wrap.append(writing);
const labels = [["My claim", "Mi afirmación"], ["The measured comparison", "La comparación medida"], ["The mechanism", "El mecanismo"], ["One limit", "Un límite"], ["The next test", "La siguiente prueba"]];
const F = (a, b, c, d, e) => [a, b, c, d, e];
const TASKS = [
  { id: "diatom", title: ["Which speck is longer?", "¿Qué mota es más larga?"], context: ["Photo A shows a pond alga 4 bars long, with a bar worth 15 µm. Photo B shows another 2 bars long, with a bar worth 40 µm. B looks smaller on screen. A friend says A is the longer organism.", "La foto A muestra un alga de charca de 4 barras de 15 µm. La foto B muestra otra de 2 barras de 40 µm. B se ve más pequeña en pantalla. Un amigo dice que A es más larga."],
    frames: F(["I think the friend is... because...", "Creo que mi amigo está... porque..."], ["A is ... × ... = ... µm and B is ...", "A mide ... × ... = ... µm y B ..."], ["A scale bar gives real length because...", "La barra da la longitud real porque..."], ["These two photos cannot tell us...", "Estas dos fotos no nos dicen..."], ["I would also...", "Además yo..."]),
    model: ["The friend is wrong. A is 4 × 15 = 60 µm and B is 2 × 40 = 80 µm, so B is longer. Screen size depends on zoom, while each scale bar stands for a real distance in its own photo. One cell of each cannot show the usual size of the species. I would measure twenty of each.", "Mi amigo se equivoca. A mide 4 × 15 = 60 µm y B 2 × 40 = 80 µm, así que B es más larga. El tamaño en pantalla depende del zoom; cada barra indica una distancia real en su foto. Una célula de cada no muestra el tamaño habitual. Mediría veinte de cada."] },
  { id: "gut", title: ["The folded lining cell", "La célula con pliegues"], context: ["A cell from the lining of the small intestine has many tiny finger-like folds on one side. A flat cheek cell of similar width does not. The lining cell's folded side gives about 10 times more surface.", "Una célula del revestimiento del intestino delgado tiene muchos pliegues diminutos en un lado. Una célula plana de la mejilla de anchura parecida no. El lado plegado ofrece unas 10 veces más superficie."],
    frames: F(["The folds help the cell to...", "Los pliegues ayudan a la célula a..."], ["The folded side has about ... times the surface of...", "El lado plegado tiene unas ... veces la superficie de..."], ["More surface means... (think of a root hair)", "Más superficie significa... (piensa en el pelo radicular)"], ["Shape alone does not show...", "La forma sola no demuestra..."], ["To check the idea I would...", "Para comprobarlo yo..."]),
    model: ["The folds suit the cell to taking in digested food. They give about 10 times the surface of a flat side. More surface means more places where substances can cross the membrane at once, as a root hair does with water. Shape alone does not prove the job. I would compare how fast a dissolved substance is taken up by folded and flat cells.", "Los pliegues adaptan la célula a absorber alimento digerido. Dan unas 10 veces más superficie que un lado plano. Más superficie significa más sitios por donde cruzar la membrana a la vez, como el pelo radicular con el agua. La forma sola no demuestra la función. Compararía la rapidez de absorción en células con y sin pliegues."] },
  { id: "cabbage", title: ["The weeping cabbage", "La col que llora"], context: ["To make a fermented dish, shredded cabbage is rubbed with salt. After 30 minutes there is a pool of liquid and the 200 g of shreds now weigh 176 g once drained. They bend easily.", "Para un plato fermentado se frota col en tiras con sal. Tras 30 minutos hay un charco de líquido y los 200 g de tiras pesan 176 g escurridas. Se doblan con facilidad."],
    frames: F(["The liquid came from...", "El líquido salió de..."], ["The mass changed from ... to ..., which is ... %.", "La masa pasó de ... a ..., que es un ... %."], ["Because the outside was... water moved... by...", "Como fuera había... el agua se movió... por..."], ["I cannot be sure that...", "No puedo estar seguro de que..."], ["Next I would...", "Después yo..."]),
    model: ["The liquid came from the cabbage cells. The mass fell from 200 g to 176 g, a change of −12%. The salty film outside was more concentrated than the cell contents, so net water left through the selective membranes by osmosis; vacuoles shrank and pressure on the walls fell, so the shreds bend. Rubbing also broke some cells, which would release liquid too. I would compare rubbed cabbage with and without salt.", "El líquido salió de las células de la col. La masa bajó de 200 g a 176 g, un −12 %. La capa salada de fuera estaba más concentrada que el interior, así que el agua neta salió por las membranas por ósmosis; las vacuolas encogieron, bajó la presión sobre las paredes y las tiras se doblan. Frotar también rompe células. Compararía col frotada con y sin sal."] },
  { id: "carrot", title: ["The carrot's balance point", "El equilibrio de la zanahoria"], context: ["Carrot sticks were left in sugar solutions. Mean mass change: +9% at 2% sugar, +3% at 6% sugar and −5% at 10% sugar. Each mean comes from three sticks.", "Se dejaron bastones de zanahoria en disoluciones de azúcar. Cambio medio de masa: +9 % al 2 %, +3 % al 6 % y −5 % al 10 %. Cada media es de tres bastones."],
    frames: F(["The sugar level with no mass change is about...", "La concentración sin cambio de masa es de unas..."], ["It lies between ...% sugar (... change) and ...% sugar (... change).", "Está entre ...% de azúcar (cambio ...) y ...% (cambio ...)."], ["There the net water movement is... because...", "Ahí el movimiento neto de agua es... porque..."], ["This estimate is limited because...", "La estimación está limitada porque..."], ["I would test...", "Probaría..."]),
    model: ["The balance point is about 7.5% sugar. It lies between 6% (+3%) and 10% (−5%); on a straight line zero is three eighths of the way from 6 to 10. There, equal amounts of water enter and leave, so net movement is zero. It is an interpolation from three sticks of one kind of carrot. I would test fresh sticks at 7, 7.5 and 8%.", "El equilibrio está en torno al 7,5 % de azúcar, entre 6 % (+3 %) y 10 % (−5 %); en línea recta, el cero queda a tres octavos del camino de 6 a 10. Ahí entra tanta agua como sale: movimiento neto cero. Es una interpolación con tres bastones de una zanahoria. Probaría bastones nuevos al 7, 7,5 y 8 %."] },
  { id: "balcony", title: ["The balcony strawberries", "Las fresas del balcón"], context: ["Strawberry plants in two window boxes are watered daily. Box 1 gets water from a softener that adds salt: 1.8% salt in the compost water, 7 of 8 plants limp. Box 2 gets rainwater: 0.1% salt, 1 of 8 limp. Box 1 is also on the sunnier end.", "Fresas en dos jardineras se riegan a diario. La 1 recibe agua de un descalcificador que añade sal: 1,8 % de sal en el agua de la tierra, 7 de 8 plantas mustias. La 2 recibe agua de lluvia: 0,1 % de sal, 1 de 8 mustia. La 1 está además en la zona más soleada."],
    frames: F(["My best explanation is...", "Mi mejor explicación es..."], ["Box 1 had ... salt and ... limp plants; Box 2 had ...", "La 1 tenía ... de sal y ... mustias; la 2 ..."], ["Salt would cause wilting because...", "La sal causaría marchitez porque..."], ["Another cause could be...", "Otra causa podría ser..."], ["A fair test would...", "Una prueba justa..."]),
    model: ["Salty water is probably limiting uptake. Box 1 had 1.8% salt and 7 of 8 limp; Box 2 had 0.1% and 1 of 8. Saltier compost water slows water entering the roots and can draw it out, while leaves keep losing it, so turgor falls. But Box 1 is also sunnier, so it loses more water. I would put both boxes in the same light and give matched plants salt water or rainwater.", "Probablemente el agua salada limita la absorción. La 1 tenía 1,8 % de sal y 7 de 8 mustias; la 2, 0,1 % y 1 de 8. El agua salada frena la entrada en las raíces e incluso la saca, mientras las hojas siguen perdiéndola: baja la turgencia. Pero la 1 recibe más sol. Pondría ambas con la misma luz y regaría plantas iguales con agua salada o de lluvia."] }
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
const a1 = el("a", "b", es ? "Descargar el cuadernillo (PDF, español)" : "Download the booklet (PDF, English)"); a1.href = es ? "Cells-Revision-Booklet-ES.pdf" : "Cells-Revision-Booklet-EN.pdf"; a1.setAttribute("download", "");
const a2 = el("a", "b b--ghost", es ? "Versión en inglés" : "Spanish version"); a2.href = es ? "Cells-Revision-Booklet-EN.pdf" : "Cells-Revision-Booklet-ES.pdf"; a2.setAttribute("download", "");
links.append(a1, a2); bk.append(links);
bk.append(el("h3", "", L("Photo credits", "Créditos de las fotos")), el("ul", "", Object.keys(PHOTOS).map(k => `<li class="caption">${credit(k)}</li>`).join("")),
  el("p", "caption", L("Photos were resized. 3D models and animations are simplified and drawn for this page. All numbers in investigations are invented for practice.", "Las fotos se han redimensionado. Los modelos 3D y animaciones son simplificados y creados para esta página. Los datos de las investigaciones son inventados para practicar.")));
const rr = el("div", "row");
rr.append(btn(L("Clear my saved progress", "Borrar mi progreso guardado"), () => { if (confirm(L("This deletes all your progress on this page. Continue?", "Esto borra todo tu progreso en esta página. ¿Continuar?"))) { store.clear(); location.reload(); } }, "b--ghost"));
bk.append(rr);
wrap.append(bk);
app.append(el("footer", "site-foot", `<div class="wrap">Discovery Lab · ${L("Your progress stays on this device; nothing is sent anywhere.", "Tu progreso se queda en este dispositivo; no se envía nada.")}</div>`));

/* ---------------------------------------------------------------- hero scene, map tracking, help */
if (!cucumberScene(scene)) scene.classList.add("stage3d--none");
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
