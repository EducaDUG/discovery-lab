/* Nutrition and Digestion Revision Hub: page assembly. Stations in lessons.js, practice bank in bank.js, game in game.js. */
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { L, P, el, btn, $, createStore, buildLesson, practice, writingTask, toast, reduced, popIt, listenButton } from "../../../../../../engine/hub/hub.js?v=4";
import { addFirstTimeButton } from "../../../../../../engine/first-time.js?v=1";
import { LESSONS } from "./lessons.js?v=1";
import { BANK } from "./bank.js?v=1";
import { PHOTOS, credit } from "./kit.js?v=1";
import { journeyScene } from "./labs3d.js?v=2";
import { mountGame } from "./game.js?v=1";

try { Object.assign(PHOTOS, await (await fetch("photos/credits.json")).json()); } catch (e) { /* the page still works without the credit lines */ }
const store = createStore("dl-hub-nutrition-v1");
const app = $("#app");
const es = getLang() === "es";
document.documentElement.lang = es ? "es" : "en";
document.title = L("Nutrition and Digestion Revision Hub · Discovery Lab", "Centro de repaso de nutrición y digestión · Discovery Lab");
$("#crumb").textContent = L("Nutrition, Digestion and Metabolism", "Nutrición, digestión y metabolismo");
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
heroText.append(el("span", "pill", L("REVISION HUB • NUTRITION, DIGESTION AND METABOLISM", "CENTRO DE REPASO • NUTRICIÓN, DIGESTIÓN Y METABOLISMO")), el("h1", "", L("From pizza crust <em>to your next breath</em>", "De la masa de pizza <em>a tu próximo aliento</em>")),
  el("p", "", L("One carbon atom sits in the crust of a pizza. A few hours from now it could leave a runner's lungs. Draw your guess about the journey, then follow it: down the food tube, past the helper organs, through the lining and into a working muscle.", "Un átomo de carbono está en la masa de una pizza. Dentro de unas horas podría salir por los pulmones de alguien que corre. Dibuja cómo crees que viaja y síguelo: por el tubo digestivo, junto a los órganos ayudantes, a través de la pared y hasta un músculo que trabaja.")));
const heroRow = el("div", "row");
const resume = btn("", () => { const id = store.get("last", "first"); document.getElementById(id).scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); });
heroRow.append(resume, listenButton(() => heroText.innerText));
heroText.append(heroRow);
const heroStage = el("div");
heroStage.append(el("figure", "", `<img src="photos/pizza.jpg" alt="${L("Two slices of pizza on a plate", "Dos porciones de pizza en un plato")}"><figcaption><span>${credit("pizza")}</span></figcaption>`));
hero.append(heroText, heroStage);

const navBar = el("nav", "nav"); navBar.setAttribute("aria-label", L("Station map", "Mapa de estaciones"));
const navIn = el("div", "nav__in"); navBar.append(navIn);
const NAV = [["first", L("The journey", "El viaje")]];
LESSONS.forEach((l, i) => NAV.push([l.id, `${i + 1}. ${P(l.skill)}`]));
NAV.push(["again", L("Back to your drawing", "Vuelta a tu dibujo")], ["game", L("Surface Studio", "Taller de superficie")], ["writing", L("Long answers", "Respuestas largas")], ["practice", L("Practice", "Práctica")], ["booklet", L("Booklet", "Cuadernillo")]);
NAV.forEach(([id, t]) => { const a = el("a", "", t); a.href = "#" + id; a.dataset.id = id; navIn.append(a); });

const wrap = el("div", "wrap");
main.append(hero, navBar, wrap);
app.append(main);

/* ---------------------------------------------------------------- progress */
const done = () => store.get("done", {});
const written = () => Object.keys(store.data).some(k => k.startsWith("write_") && (store.data[k].checks || []).filter(Boolean).length >= 5);
const BADGES = [
  [L("Route traced", "Recorrido trazado"), () => !!store.get("traced", false)],
  [L("One change at a time", "Un cambio cada vez"), () => !!store.get("fair", false)],
  [L("Equal masses", "Masas iguales"), () => !!store.get("equal", false)],
  [L("Folded lining", "Pared plegada"), () => !!store.get("surface", false)],
  [L("Supported answer", "Respuesta con pruebas"), written],
  [L("All six stations", "Las seis estaciones"), () => Object.keys(done()).length >= 6]
];
const progress = el("div", "box");
progress.innerHTML = `<b></b><div class="meter"><i></i></div><ul class="badges"></ul>`;
wrap.append(progress);
function paintProgress() {
  const d = done(), n = Object.keys(d).length;
  progress.querySelector("b").textContent = L(`${n} of 6 stations completed`, `${n} de 6 estaciones completadas`);
  progress.querySelector("i").style.width = (n / 6 * 100) + "%";
  progress.querySelector("ul").innerHTML = BADGES.map(([t, on]) => `<li class="${on() ? "on" : ""}">${on() ? "★ " : ""}${t}${on() ? "" : L(" (locked)", " (por conseguir)")}</li>`).join("");
  NAV.forEach(([id]) => { const a = navIn.querySelector(`[data-id="${id}"]`); a.classList.toggle("done", !!d[id]); });
  resume.textContent = store.get("last", "first") !== "first" ? L("Resume where I stopped", "Seguir donde lo dejé") : L("Start the journey", "Empezar el viaje");
}

/* ---------------------------------------------------------------- the first encounter: draw a prediction, then reveal one change at a time */
const first = section("first", L("Before the stations", "Antes de las estaciones"), L("Draw the journey first", "Primero dibuja el viaje"),
  L("With your finger or mouse, draw how you think something from the pizza gets to a leg muscle. A first idea can be wrong and still be useful: you will compare at the end.", "Con el dedo o el ratón, dibuja cómo crees que algo de la pizza llega a un músculo de la pierna. Una primera idea puede estar equivocada y aun así servir: compararás al final."));
const W0 = 560, H0 = 360;
let lines = store.get("drawing", []);
const drawOn = c => {
  const x = c.getContext("2d"); x.clearRect(0, 0, W0, H0); x.lineCap = x.lineJoin = "round";
  x.fillStyle = "#e8d9f2"; x.font = "bold 20px sans-serif"; x.textAlign = "center";
  x.fillText(L("pizza", "pizza"), 70, 44); x.fillText(L("leg muscle", "músculo de la pierna"), 440, 340);
  x.strokeStyle = "#6ef2b5"; x.lineWidth = 2; x.beginPath(); x.arc(70, 72, 16, 0, 7); x.stroke(); x.beginPath(); x.arc(440, 296, 16, 0, 7); x.stroke();
  x.strokeStyle = "#ffd45c"; x.lineWidth = 5; lines.forEach(l => { x.beginPath(); l.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); });
};
const pad = el("canvas", "draw"); pad.width = W0; pad.height = H0; pad.setAttribute("role", "img"); pad.setAttribute("aria-label", L("Drawing pad. You can also write your prediction in the box below.", "Zona de dibujo. También puedes escribir tu predicción en el cuadro de abajo."));
let cur = null;
const pos = e => { const r = pad.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W0), Math.round((e.clientY - r.top) / r.height * H0)]; };
pad.addEventListener("pointerdown", e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* fine without capture */ } cur = [pos(e)]; lines.push(cur); });
pad.addEventListener("pointermove", e => { if (!cur) return; cur.push(pos(e)); drawOn(pad); });
const end = () => { if (!cur) return; cur = null; store.set("drawing", lines); paintAgain(); };
pad.addEventListener("pointerup", end); pad.addEventListener("pointercancel", end);
const guess = el("textarea"); guess.rows = 2; guess.value = store.get("guess", ""); guess.setAttribute("aria-label", L("My prediction in words", "Mi predicción con palabras"));
guess.placeholder = L("I think it goes from... to... and on the way it changes by...", "Creo que va de... a... y por el camino cambia porque...");
guess.addEventListener("input", () => { store.set("guess", guess.value); paintAgain(); });
const clearRow = el("div", "row"); clearRow.append(btn(L("Clear the drawing", "Borrar el dibujo"), () => { lines = []; store.set("drawing", lines); drawOn(pad); paintAgain(); }, "b--ghost"));
first.append(pad, clearRow, guess, el("p", "", `<b>${L("Now reveal one change at a time. Keep an eye on the green glow.", "Ahora descubre un cambio cada vez. No pierdas de vista el brillo verde.")}</b>`));
const jHost = el("div", "stage3d"); jHost.setAttribute("role", "img"); jHost.setAttribute("aria-label", L("A see-through body and a leg muscle. A highlighted carbon atom moves from the mouth to the muscle and out through the lungs. The captions describe each move.", "Un cuerpo transparente y un músculo de la pierna. Un átomo de carbono resaltado va de la boca al músculo y sale por los pulmones. Los textos describen cada paso."));
const STOPS = [
  [["Mouth", "Boca"], ["The atom is part of a long <b>starch</b> molecule in the crust. Teeth break the crust; saliva starts cutting the starch.", "El átomo forma parte de una larga molécula de <b>almidón</b> de la masa. Los dientes rompen la masa; la saliva empieza a cortar el almidón."]],
  [["Gut", "Intestino"], ["Down to the stomach and into the small intestine, where enzymes finish the job. The atom is now inside one small <b>glucose</b> molecule.", "Baja al estómago y pasa al intestino delgado, donde las enzimas terminan el trabajo. El átomo está ahora en una pequeña molécula de <b>glucosa</b>."]],
  [["Across", "Cruzar"], ["Glucose crosses the lining into a <b>capillary</b>. That blood goes first to the <b>liver</b>.", "La glucosa cruza la pared y entra en un <b>capilar</b>. Esa sangre va primero al <b>hígado</b>."]],
  [["Delivery", "Reparto"], ["The liver lets it pass (or stores some). The heart pumps it to a <b>leg muscle</b>.", "El hígado la deja pasar (o guarda parte). El corazón la bombea hasta un <b>músculo de la pierna</b>."]],
  [["Muscle", "Músculo"], ["In the muscle cell, <b>respiration</b> with oxygen releases energy into ATP. The atom ends up in <b>carbon dioxide</b>.", "En la célula muscular, la <b>respiración celular</b> con oxígeno libera energía en forma de ATP. El átomo acaba en <b>dióxido de carbono</b>."]],
  [["Breath", "Aliento"], ["Blood carries the carbon dioxide to the lungs and it is breathed out. Same atom, new molecule.", "La sangre lleva el dióxido de carbono a los pulmones y se espira. El mismo átomo, en otra molécula."]]
];
const reveal = el("div", "chips"), clue = el("div"); clue.setAttribute("aria-live", "polite");
first.append(jHost, reveal, clue);
let journey = null;
const stops = STOPS.map(([name, text], i) => {
  const b = el("button", "", `${i + 1}. ${P(name)}`); b.type = "button"; b.disabled = i > store.get("stop", 0) + 1; reveal.append(b);
  b.addEventListener("click", () => {
    journey && journey.go(i); store.set("stop", Math.max(i, store.get("stop", 0)));
    [...reveal.children].forEach((x, k) => { x.setAttribute("aria-pressed", k === i); if (k <= i + 1) x.disabled = false; });
    clue.innerHTML = `<div class="box box--key"><p>${P(text)}</p></div>`;
    const r = el("div", "row"); r.append(listenButton(() => clue.firstChild.querySelector("p").innerText), btn(L("Replay this move", "Repetir este paso"), () => journey && journey.replay(), "b--ghost"));
    if (i < 5) r.append(btn(L("Next change", "Siguiente cambio"), () => stops[i + 1].click(), "b--amber"));
    clue.firstChild.append(r);
  });
  return b;
});
wrap.append(first);

/* ---------------------------------------------------------------- stations */
LESSONS.forEach((lesson, i) => {
  const s = el("section", "case"); s.id = lesson.id; wrap.append(s);
  buildLesson(s, lesson, i + 1, store, () => paintProgress());
});

/* ---------------------------------------------------------------- back to the drawing */
const again = section("again", L("Check back", "Vuelve atrás"), L("Back to your drawing", "Vuelta a tu dibujo"),
  L("You now know the tube, the helpers, the lining and respiration. Look at your first idea and explain what you would change.", "Ya conoces el tubo, los ayudantes, la pared y la respiración celular. Mira tu primera idea y explica qué cambiarías."));
const was = el("div", "box"), thumb = el("canvas", "draw"); thumb.width = W0; thumb.height = H0; thumb.setAttribute("aria-hidden", "true"); thumb.style.maxWidth = "360px"; thumb.style.cursor = "default"; thumb.style.touchAction = "auto";
const wasText = el("p"); was.append(el("b", "", L("My first idea", "Mi primera idea")), thumb, wasText);
const now = el("textarea"), againFb = el("div"); againFb.setAttribute("aria-live", "polite");
now.rows = 3; now.value = store.get("finalIdea", ""); now.setAttribute("aria-label", L("What I think now", "Lo que pienso ahora"));
now.placeholder = L("First the food is digested into... which crosses... and blood carries it... where the muscle...", "Primero el alimento se digiere en... que cruza... y la sangre lo lleva... donde el músculo...");
now.addEventListener("input", () => store.set("finalIdea", now.value));
function paintAgain() { drawOn(thumb); wasText.textContent = store.get("guess", "") || L("(no words written yet)", "(todavía nada escrito)"); }
const againRow = el("div", "row");
againRow.append(btn(L("Check my reasoning", "Revisar mi razonamiento"), () => {
  const t = now.value.toLowerCase();
  const found = [[/enzym|digest|enzim|diger|digier|digest/, L("digestion", "la digestión")], [/absor|cross|cruz|vill|vellos/, L("crossing the lining", "el paso por la pared")], [/blood|sangre|capil/, L("transport by blood", "el transporte por la sangre")], [/respir|atp|oxyg|oxíg|oxig/, L("respiration in the muscle", "la respiración en el músculo")]];
  const missing = found.filter(([re]) => !re.test(t)).map(x => x[1]);
  if (t.trim().length < 40) return (againFb.innerHTML = `<div class="fb no">${L("Write two or three sentences first.", "Escribe antes dos o tres frases.")}</div>`);
  againFb.innerHTML = missing.length ? `<div class="fb no">${L("Good start. Could you also include", "Buen comienzo. ¿Podrías incluir también")}: ${missing.join(", ")}?</div>` : `<div class="fb ok">${L("Strong. Food is digested into small molecules, these cross the lining, blood delivers them and the muscle cell respires them. The pizza itself never travels to the leg.", "Muy bien. El alimento se digiere en moléculas pequeñas, estas cruzan la pared, la sangre las reparte y la célula muscular las usa en la respiración. La pizza como tal nunca viaja a la pierna.")}</div>`;
  popIt(againFb);
}));
again.append(was, now, againRow, againFb); wrap.append(again); paintAgain(); drawOn(pad);

/* ---------------------------------------------------------------- game */
const game = section("game", L("Bonus game", "Juego extra"), L("Surface Studio", "Taller de superficie"),
  L("Fold a lining into a fixed space, keep the gaps open and place transfer sites where the flow can reach them.", "Pliega una pared en un espacio fijo, mantén abiertos los huecos y pon sitios de transporte donde llegue el flujo."));
wrap.append(game);
const gameHost = el("div"); game.append(gameHost);
mountGame(gameHost, store, () => paintProgress());

/* ---------------------------------------------------------------- long answers */
const writing = section("writing", L("Long answers", "Respuestas largas"), L("Build a full explanation", "Construye una explicación completa"),
  L("Five new cases. Five moves: claim, evidence, reason, limit and next check. Start with all the prompts; on your second try use short ones, then a blank page. The model is about the science, not your spelling.", "Cinco casos nuevos. Cinco pasos: afirmación, prueba, razón, límite y siguiente comprobación. Empieza con todas las guías; en el segundo intento usa guías cortas y luego la página en blanco. El modelo trata de la ciencia, no de la ortografía."));
wrap.append(writing);
const labels = [["My claim", "Mi afirmación"], ["The evidence", "La prueba"], ["The reason", "La razón"], ["One limit", "Un límite"], ["The next check", "La siguiente comprobación"]];
const F = (...a) => a;
const TASKS = [
  { id: "sandwich", title: ["Two changes to a cheese sandwich", "Dos cambios en un bocadillo de queso"], context: ["A friend says: “Chewing is all the digesting my cheese sandwich needs.” Explain one physical change and one chemical change that happen to it, and where.", "Un amigo dice: «Con masticar mi bocadillo de queso ya está digerido». Explica un cambio físico y un cambio químico que le ocurren, y dónde."],
    frames: F(["My friend is only partly right because...", "Mi amigo solo tiene parte de razón porque..."], ["A physical change is... in the... A chemical change is...", "Un cambio físico es... en... Un cambio químico es..."], ["The chemical change needs an enzyme because...", "El cambio químico necesita una enzima porque..."], ["Looking at the chewed food cannot show...", "Mirar la comida masticada no muestra..."], ["I could check for a new substance by...", "Podría comprobar si hay una sustancia nueva..."]),
    model: ["Chewing is only the start. In the mouth teeth cut the sandwich into smaller pieces, which is mechanical: the substances are the same. Amylase in saliva cuts some bread starch into maltose, which is chemical: a new substance forms. Protein and fat are still large molecules that need enzymes further on. Looking at mush cannot show new molecules. A sugar test before and after mixing starch with amylase would.", "Masticar es solo el principio. En la boca los dientes parten el bocadillo en trozos pequeños: es mecánico, las sustancias son las mismas. La amilasa de la saliva corta parte del almidón del pan en maltosa: es químico, se forma otra sustancia. La proteína y la grasa siguen siendo moléculas grandes que necesitan enzimas más adelante. Mirar la papilla no muestra moléculas nuevas; una prueba de azúcar antes y después de mezclar almidón con amilasa sí."] },
  { id: "route", title: ["The wrong organ on the poster", "El órgano equivocado del cartel"], context: ["A school poster shows an arrow of food going from the stomach, into the pancreas, and then into the small intestine. Correct it for the artist.", "Un cartel escolar dibuja la comida yendo del estómago al páncreas y de allí al intestino delgado. Corrígelo para quien lo dibujó."],
    frames: F(["The arrow is wrong because...", "La flecha está mal porque..."], ["The correct food route is... The pancreas sends...", "El recorrido correcto es... El páncreas envía..."], ["It still matters for digestion because...", "Aun así es importante porque..."], ["My poster does not show...", "Mi cartel no muestra..."], ["I would check it against...", "Lo contrastaría con..."]),
    model: ["Food never enters the pancreas. It goes from the stomach straight into the duodenum, the first part of the small intestine. The pancreas is outside the tube and sends its juice, with enzymes and bicarbonate, along a duct into the duodenum. The enzymes digest starch, protein and fat, and bicarbonate makes the contents less acidic. A simple poster does not show the shapes or real sizes. I would check it against a labelled anatomy diagram.", "La comida nunca entra en el páncreas. Pasa del estómago directamente al duodeno, la primera parte del intestino delgado. El páncreas está fuera del tubo y envía su jugo, con enzimas y bicarbonato, por un conducto hasta el duodeno. Las enzimas digieren almidón, proteína y grasa, y el bicarbonato reduce la acidez. Un cartel sencillo no muestra formas ni tamaños reales. Lo contrastaría con un esquema anatómico rotulado."] },
  { id: "limit", title: ["The crowded lining", "La pared llena"], context: ["In a model, run 1 has 9 split lactose pairs and a lining that moves 10 singles. Run 2 doubles the lactase but nothing more crosses. Explain why and say what to change.", "En un modelo, la ronda 1 tiene 9 pares de lactosa divididos y una pared que pasa 10 unidades. La ronda 2 duplica la lactasa y no cruza nada más. Explica por qué y di qué cambiar."],
    frames: F(["Doubling lactase did not help because...", "Duplicar la lactasa no ayudó porque..."], ["The numbers are: ... made, ... cross, ... wait.", "Los números son: ... formadas, ... cruzan, ... esperan."], ["The limiting step is... because...", "El paso que limita es... porque..."], ["This model leaves out...", "Este modelo no incluye..."], ["I would test it by keeping... and changing only...", "Lo probaría manteniendo... y cambiando solo..."]),
    model: ["Lactase was not the limit. With 9 pairs split there are 18 singles, only 10 cross and 8 wait. Splitting was already complete for those pairs, so more enzyme cannot make more singles cross: transport is the limit. A real intestine changes over time and this model does not. I would keep the 9 split pairs the same and raise only the transport capacity; if it is 18 or more, all singles should cross.", "La lactasa no era el límite. Con 9 pares divididos hay 18 unidades, cruzan 10 y esperan 8. La división ya estaba completa para esos pares, así que más enzima no hace cruzar más: limita el transporte. Un intestino real cambia con el tiempo y este modelo no. Mantendría los 9 pares divididos y subiría solo la capacidad de transporte; si es 18 o más, deberían cruzar todas."] },
  { id: "swim", title: ["Fuel for a swimmer", "Combustible para una nadadora"], context: ["A swimmer ate rice two hours ago. Trace how a glucose unit from the rice and an oxygen molecule end up helping an arm muscle, and what comes back.", "Una nadadora comió arroz hace dos horas. Sigue cómo una glucosa del arroz y una molécula de oxígeno acaban ayudando a un músculo del brazo, y qué vuelve."],
    frames: F(["Both deliveries reach the muscle by...", "Las dos entregas llegan al músculo por..."], ["The glucose came from... and the oxygen from...", "La glucosa vino de... y el oxígeno de..."], ["In the cell, respiration...", "En la célula, la respiración..."], ["I cannot tell exactly...", "No puedo saber con exactitud..."], ["Evidence that the muscle is working harder would be...", "Una prueba de que el músculo trabaja más sería..."]),
    model: ["Blood delivers both to the muscle. Rice starch is digested to glucose, absorbed in the small intestine, carried to the liver and then pumped by the heart. Oxygen passes from the lungs into blood. In the cell, with many steps in mitochondria, glucose and oxygen form carbon dioxide and water, and ATP powers contraction while heat is released. Carbon dioxide returns to the lungs. I cannot tell whether a given glucose came from this meal or a store. Faster breathing and pulse show a higher demand.", "La sangre lleva ambas al músculo. El almidón del arroz se digiere a glucosa, se absorbe en el intestino delgado, va al hígado y el corazón la bombea. El oxígeno pasa de los pulmones a la sangre. En la célula, con muchos pasos en las mitocondrias, glucosa y oxígeno forman dióxido de carbono y agua, el ATP mueve la contracción y se libera calor. El dióxido de carbono vuelve a los pulmones. No puedo saber si esa glucosa es de esta comida o de una reserva. Respirar y tener el pulso más rápido muestran más demanda."] },
  { id: "packs", title: ["The picnic crackers", "Las galletas del pícnic"], context: ["Invented data. Pack J: 25 g serving, 3 g fibre, 1 g sugar. Pack K: 40 g serving, 4 g fibre, 6 g sugar. A group wants more fibre. Recommend one, using equal masses.", "Datos inventados. Paquete J: ración de 25 g, 3 g de fibra, 1 g de azúcar. Paquete K: ración de 40 g, 4 g de fibra, 6 g de azúcar. Un grupo quiere más fibra. Recomienda uno usando masas iguales."],
    frames: F(["I recommend pack...", "Recomiendo el paquete..."], ["For ... g of each: J gives ..., K gives ...", "Con ... g de cada uno: J da ..., K da ..."], ["This matters because fibre...", "Importa porque la fibra..."], ["This does not tell us...", "Esto no nos dice..."], ["I would also check...", "También miraría..."]),
    model: ["I recommend J for more fibre. In 200 g, J is 8 servings with 24 g fibre and 8 g sugar, while K is 5 servings with 20 g fibre and 30 g sugar. Fibre adds bulk that helps material move along the gut. This does not show that J is better in every way, or how it tastes. I would also check salt, energy and any allergy information.", "Recomiendo J para tener más fibra. En 200 g, J son 8 raciones con 24 g de fibra y 8 g de azúcar, y K son 5 raciones con 20 g de fibra y 30 g de azúcar. La fibra aporta volumen que ayuda a avanzar el contenido intestinal. Esto no demuestra que J sea mejor en todo ni cómo sabe. Miraría también la sal, la energía y la información sobre alergias."] }
];
TASKS.forEach(t => writing.append(writingTask(Object.assign(t, { labels }), store, () => { toast(L("Strong draft.", "Buen borrador.")); paintProgress(); })));

/* ---------------------------------------------------------------- practice */
const prac = section("practice", L("Mixed practice", "Práctica mezclada"), L("20 questions from a bank of 100", "20 preguntas de un banco de 100"),
  L("Every set draws from all six stations, with the answers in a new order. Your set is saved if you leave or change language.", "Cada tanda sale de las seis estaciones, con las respuestas en otro orden. La tanda se guarda si sales o cambias de idioma."));
wrap.append(prac);
const pracHost = el("div"); prac.append(pracHost);
practice(pracHost, BANK, store, LESSONS.map(l => l.title), () => {}, { quota: [3, 3, 3, 4, 4, 3], back: ["Go back to the station", "Volver a la estación"], weak: ["Now you know where to look. Revisit these stations, then draw a new set.", "Ya sabes dónde mirar. Repasa estas estaciones y saca otra tanda."] });

/* ---------------------------------------------------------------- booklet + credits */
const bk = section("booklet", L("Take it with you", "Llévalo contigo"), L("The revision booklet", "El cuadernillo de repaso"),
  L("Illustrated explanations, worked examples, tables, practice space and new self-checks, ready to print.", "Explicaciones ilustradas, ejemplos resueltos, tablas, espacio para practicar y nuevas comprobaciones, listo para imprimir."));
const links = el("div", "row");
const a1 = el("a", "b", es ? "Descargar el cuadernillo (PDF, español)" : "Download the booklet (PDF, English)"); a1.href = es ? "Nutrition-Revision-Booklet-ES.pdf" : "Nutrition-Revision-Booklet-EN.pdf"; a1.setAttribute("download", "");
const a2 = el("a", "b b--ghost", es ? "Versión en inglés" : "Spanish version"); a2.href = es ? "Nutrition-Revision-Booklet-EN.pdf" : "Nutrition-Revision-Booklet-ES.pdf"; a2.setAttribute("download", "");
links.append(a1, a2); bk.append(links);
bk.append(el("h3", "", L("Photo credits", "Créditos de las fotos")), el("ul", "", Object.keys(PHOTOS).map(k => `<li class="caption">${credit(k)}</li>`).join("")),
  el("p", "caption", L("Photos were resized. 3D models and animations are simplified and drawn for this page. All numbers in investigations are invented for practice.", "Las fotos se han redimensionado. Los modelos 3D y animaciones son simplificados y creados para esta página. Los datos de las investigaciones son inventados para practicar.")));
const rr = el("div", "row");
rr.append(btn(L("Clear my saved progress", "Borrar mi progreso guardado"), () => { if (confirm(L("This deletes all your progress on this page. Continue?", "Esto borra todo tu progreso en esta página. ¿Continuar?"))) store.clear(); }, "b--ghost"));
bk.append(rr);
wrap.append(bk);
app.append(el("footer", "site-foot", `<div class="wrap">Discovery Lab · ${L("Your progress stays on this device; nothing is sent anywhere.", "Tu progreso se queda en este dispositivo; no se envía nada.")}</div>`));

/* ---------------------------------------------------------------- 3D, map tracking, help */
journey = journeyScene(jHost);
stops[0].click();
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
