/* The Evidence Detective: page assembly. Lessons live in lessons.js, the practice bank in bank.js, the game in game.js. */
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { L, P, el, btn, $, createStore, buildLesson, questionCard, questionSet, practice, writingTask, toast, reduced, popIt, shake, listenButton, calcToggle } from "../../../../../../engine/hub/hub.js?v=2";
import { addFirstTimeButton } from "../../../../../../engine/first-time.js?v=1";
import { LESSONS, CREDITS, barChart } from "./lessons.js?v=5";
import { BANK } from "./bank.js?v=3";
import { stage, shopScene, plant, sway } from "./labs3d.js?v=4";
import { mountGame } from "./game.js?v=3";

const store = createStore("dl-hub-evidence-v1");
const app = $("#app");
document.documentElement.lang = getLang() === "es" ? "es" : "en";
document.title = L("The Evidence Detective · Revision Hub · Discovery Lab", "Detectives de la evidencia · Centro de repaso · Discovery Lab");
$("#crumb").textContent = L("Investigating Living Things", "Investigar seres vivos");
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
heroText.append(el("span", "pill", L("REVISION HUB", "CENTRO DE REPASO")), el("h1", "", L("The Evidence <em>Detective</em>", "Detectives de la <em>evidencia</em>")),
  el("p", "", L("Eight case files, a final investigation and a wildlife garden full of clues. Learn to tell what you saw from what you think, and to say only what your evidence can support.", "Ocho expedientes, una investigación final y un jardín lleno de pistas. Aprende a separar lo que viste de lo que piensas y a afirmar solo lo que tus pruebas permiten.")));
const heroRow = el("div", "row");
const resume = btn("", () => { const id = store.get("last", "first"); document.getElementById(id).scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); });
heroRow.append(resume, listenButton(() => heroText.innerText));
heroText.append(heroRow);
const heroStage = el("div");
const scene = el("div", "stage3d"); scene.setAttribute("role", "img"); scene.setAttribute("aria-label", L("A shop bench with a short green bean plant and a tall pale one beside a sign that says taller is healthier", "Un mostrador con una judía verde y baja y otra alta y pálida junto a un cartel que dice que más alta es más sana"));
heroStage.append(scene, el("p", "caption", L("Drag to look around the two plants (arrow keys work too).", "Arrastra para mirar las dos plantas (también con las flechas).")));
hero.append(heroText, heroStage);

const navBar = el("nav", "nav"); navBar.setAttribute("aria-label", L("Case map", "Mapa de casos"));
const navIn = el("div", "nav__in"); navBar.append(navIn);
const NAV = [["first", L("First clue", "Primera pista")], ...LESSONS.map((l, i) => [l.id, `${i + 1}. ${P(l.skill)}`]), ["final", L("Final case", "Caso final")], ["game", L("Field game", "Juego de campo")], ["writing", L("Writing desk", "Mesa de escritura")], ["practice", L("Practice", "Práctica")], ["booklet", L("Booklet", "Cuadernillo")]];
NAV.forEach(([id, t]) => { const a = el("a", "", t); a.href = "#" + id; a.dataset.id = id; navIn.append(a); });

const wrap = el("div", "wrap");
main.append(hero, navBar, wrap);
app.append(main);

/* ---------------------------------------------------------------- progress */
const BADGES = [
  ["fair", L("Fair comparison", "Comparación justa"), () => !!store.get("done", {}).l4],
  ["graph", L("Repaired graph", "Gráfica reparada"), () => !!store.get("done", {}).l5],
  ["revise", L("Justified revision", "Revisión justificada"), () => !!store.get("revised", false)],
  ["photo", L("Wildlife photographer", "Fotógrafo de naturaleza"), () => !!store.get("gameBadge", false)],
  ["all", L("All eight case files", "Los ocho expedientes"), () => Object.keys(store.get("done", {})).length >= 8]
];
const progress = el("div", "box");
progress.innerHTML = `<b></b><div class="meter"><i></i></div><ul class="badges"></ul>`;
wrap.append(progress);
function paintProgress() {
  const d = store.get("done", {}), n = Object.keys(d).length;
  progress.querySelector("b").textContent = L(`${n} of 8 skills completed`, `${n} de 8 destrezas completadas`);
  progress.querySelector("i").style.width = (n / 8 * 100) + "%";
  progress.querySelector("ul").innerHTML = BADGES.map(([, t, on]) => `<li class="${on() ? "on" : ""}">${on() ? "★ " : ""}${t}${on() ? "" : L(" (locked)", " (por conseguir)")}</li>`).join("");
  NAV.forEach(([id]) => { const a = navIn.querySelector(`[data-id="${id}"]`); a.classList.toggle("done", !!d[id]); });
  resume.textContent = store.get("last", "first") !== "first" ? L("Resume where I stopped", "Seguir donde lo dejé") : L("Open the first clue", "Abrir la primera pista");
}

/* ---------------------------------------------------------------- first idea */
const first = section("first", L("Before the case files", "Antes de los expedientes"), L("The shop sign", "El cartel de la tienda"),
  L("A garden shop shows two bean plants of the same age. Its sign says: <b>“Taller = healthier!”</b> What do you think right now? There is no wrong first idea.", "Una tienda de jardinería enseña dos judías de la misma edad. Su cartel dice: <b>«¡Más alta = más sana!»</b> ¿Qué opinas ahora? Una primera idea nunca está mal."));
const idea = store.get("idea", {});
const choiceRow = el("div", "chips");
const CHOICES = [["yes", L("I agree with the sign", "Estoy de acuerdo")], ["no", L("I disagree with the sign", "No estoy de acuerdo")], ["more", L("I need more evidence", "Necesito más pruebas")]];
CHOICES.forEach(([k, t]) => { const b = el("button", "", t); b.type = "button"; b.setAttribute("aria-pressed", idea.pick === k); b.addEventListener("click", () => { idea.pick = k; store.set("idea", idea); [...choiceRow.children].forEach(c => c.setAttribute("aria-pressed", c === b)); }); choiceRow.append(b); });
const why = el("textarea"); why.rows = 2; why.value = idea.why || ""; why.setAttribute("aria-label", L("Your reason", "Tu razón")); why.placeholder = L("Because... (type, or use your device's voice typing)", "Porque... (escribe o usa el dictado de tu dispositivo)");
why.addEventListener("input", () => { idea.why = why.value; store.set("idea", idea); });
const askOut = el("div");
const askRow = el("div", "chips");
[["leaves", L("Ask: new leaves?", "Pedir: ¿hojas nuevas?"), L("Short plant: 4 new leaves. Tall plant: 1.", "Planta baja: 4 hojas nuevas. Planta alta: 1.")],
 ["stem", L("Ask: does the stem stand firm?", "Pedir: ¿el tallo aguanta?"), L("Short plant: firm. Tall plant: bends over without a stick.", "Planta baja: firme. Planta alta: se dobla sin tutor.")],
 ["alive", L("Ask: alive after two weeks?", "Pedir: ¿viva a las dos semanas?"), L("Short plant: alive and growing. Tall plant: not recorded yet.", "Planta baja: viva y creciendo. Planta alta: aún sin registrar.")]].forEach(([k, t, a]) => {
  const b = el("button", "", t); b.type = "button"; b.addEventListener("click", () => { if (b.disabled) return; b.disabled = true; askOut.append(el("div", "box", a + " <span class='caption'>" + L("(simulated)", "(simulado)") + "</span>")); }); askRow.append(b);
});
first.append(choiceRow, why, el("p", "", L("Ask for more evidence before you decide:", "Pide más pruebas antes de decidir:")), askRow, askOut, el("p", "caption", L("Your idea is saved. You will revisit it after the final case.", "Tu idea queda guardada. Volverás a ella tras el caso final.")));
wrap.append(first);

/* ---------------------------------------------------------------- the eight case files */
LESSONS.forEach((lesson, i) => {
  const s = el("section", "case"); s.id = lesson.id; wrap.append(s);
  buildLesson(s, lesson, i + 1, store, () => { paintProgress(); });
});

/* ---------------------------------------------------------------- final investigation */
const fin = section("final", L("Final investigation", "Investigación final"), L("Trace the advert to its report", "Del anuncio al informe original"),
  L("<b>SproutBoost</b> (an invented product) says: <b>“Bean plants grow twice as fast! Our gardeners love it!”</b> Before you believe it, find the original report.", "<b>SproutBoost</b> (producto inventado) dice: <b>«¡Las judías crecen el doble de rápido! ¡A nuestros jardineros les encanta!»</b> Antes de creerlo, busca el informe original."));
wrap.append(fin);
const finGrid = el("div", "grid2"); fin.append(finGrid);
const left = el("div"), right = el("div"); finGrid.append(left, right);
left.append(el("h3", "", L("The report", "El informe")), el("p", "", L("Open every file card.", "Abre todas las fichas.")));
const FILES = [
  [L("Who paid?", "¿Quién pagó?"), L("The company that sells SproutBoost paid for and ran the test.", "La empresa que vende SproutBoost pagó e hizo la prueba.")],
  [L("How were plants chosen?", "¿Cómo se eligieron las plantas?"), L("The tester put the four biggest seedlings in the spray group.", "Quien hacía la prueba puso las cuatro plántulas más grandes en el grupo del producto.")],
  [L("Sample", "Muestra"), L("4 sprayed plants and 4 unsprayed plants per trial.", "4 plantas rociadas y 4 sin rociar en cada prueba.")],
  [L("Comparison group", "Grupo de comparación"), L("Unsprayed plants, on the same windowsill.", "Plantas sin rociar, en la misma ventana.")],
  [L("When and what was measured?", "¿Cuándo y qué se midió?"), L("Height gain on day 10. Nothing about leaves or survival.", "Aumento de altura el día 10. Nada sobre hojas ni supervivencia.")],
  [L("The testimonials", "Los testimonios"), L("“My plant loved it!” One person's feeling, with no comparison.", "«¡A mi planta le encantó!» La impresión de una persona, sin comparación.")]
];
const opened = new Set();
const fileChips = el("div", "chips"), fileOut = el("div");
FILES.forEach(([t, a], i) => { const b = el("button", "", t); b.type = "button"; b.addEventListener("click", () => { if (opened.has(i)) return; opened.add(i); b.setAttribute("aria-pressed", "true"); fileOut.append(el("div", "box", `<b>${t}</b><br>${a}`)); step(); }); fileChips.append(b); });
left.append(fileChips, fileOut);

right.append(el("h3", "", L("All the trials", "Todas las pruebas")), el("p", "", L("The advert showed one trial. The company ran five. Uncover them.", "El anuncio enseñó una prueba. La empresa hizo cinco. Descúbrelas.")));
const TRIALS = [[8, 4], [5, 5], [4, 5], [6, 5], [5, 6]];
let shown = 1;
const tbl = el("div", "scroll"), sum = el("div");
const unc = btn(L("Uncover a hidden trial", "Descubrir una prueba oculta"), () => { shown = Math.min(5, shown + 1); drawTrials(); step(); }, "b--amber");
const uncRow = el("div", "row"); uncRow.append(unc);
right.append(tbl, uncRow, sum, el("p", "caption", L("Simulated data. Mean height gain in cm.", "Datos simulados. Aumento medio de altura en cm.")));
function drawTrials() {
  tbl.innerHTML = `<table><thead><tr><th>${L("Trial", "Prueba")}</th><th>SproutBoost</th><th>${L("No spray", "Sin producto")}</th></tr></thead><tbody>${TRIALS.map((t, i) => `<tr class="${i === 0 ? "hi" : ""}"><td>${i + 1}${i === 0 ? L(" (in the advert)", " (en el anuncio)") : ""}</td><td>${i < shown ? t[0] : "?"}</td><td>${i < shown ? t[1] : "?"}</td></tr>`).join("")}</tbody></table>`;
  const a = TRIALS.slice(0, shown), m = k => +(a.reduce((x, t) => x + t[k], 0) / a.length).toFixed(1);
  sum.innerHTML = `<div class="box box--work">${L("Mean of the trials you can see", "Media de las pruebas visibles")}: SproutBoost <b>${m(0)}</b> cm, ${L("no spray", "sin producto")} <b>${m(1)}</b> cm.</div>`;
  if (shown === 5) unc.remove();
}
drawTrials();
const verdict = el("div"); fin.append(verdict);
let verdictOn = false;
function step() {
  if (verdictOn || opened.size < FILES.length || shown < 5) return;
  verdictOn = true;
  verdict.append(el("h3", "", L("Your verdict", "Tu veredicto")));
  let a = false, b = false;
  const check = () => { if (a && b) { store.set("finalDone", true); toast(L("Case closed. Now look back at your first idea.", "Caso cerrado. Ahora revisa tu primera idea.")); revisit(); } };
  verdict.append(
    questionCard({ type: "multi", q: [L("Which things weaken the advert? Choose all.", "¿Qué debilita el anuncio? Elige todo."), L("Which things weaken the advert? Choose all.", "¿Qué debilita el anuncio? Elige todo.")],
      o: [["Only the best trial was shown", "Solo se mostró la mejor prueba", true], ["The biggest seedlings got the spray", "Las plántulas más grandes recibieron el producto", true], ["The seller paid and ran the test", "Quien vende pagó e hizo la prueba", true], ["Only height was measured", "Solo se midió la altura", true], ["The plants were beans", "Las plantas eran judías", false], ["The report uses centimeters", "El informe usa centímetros", false]],
      why: ["Selective reporting, a head start and a seller's interest all weaken it. A funder does not make it false, but it means we check harder.", "La selección de resultados, la ventaja inicial y el interés del vendedor lo debilitan. Que pague alguien no lo hace falso, pero obliga a revisar mejor."] }, { seed: 41, hints: false, onDone: () => { a = true; check(); } }),
    questionCard({ type: "one", q: [L("Which revised headline fits all the evidence?", "¿Qué titular corregido encaja con todas las pruebas?"), L("Which revised headline fits all the evidence?", "¿Qué titular corregido encaja con todas las pruebas?")],
      o: [["Five small, unfair trials show no clear extra height with SproutBoost", "Cinco pruebas pequeñas e injustas no muestran una ventaja clara de SproutBoost", true], ["SproutBoost makes every bean plant grow twice as fast, as tested", "SproutBoost hace crecer el doble a toda judía, según la prueba", false], ["SproutBoost is proven to stop bean plants growing at all", "Está demostrado que SproutBoost impide crecer a las judías", false], ["Gardeners love SproutBoost, so it must work for beans", "Los jardineros adoran SproutBoost, así que funciona con judías", false]],
      why: ["The means are 5.6 and 5.0 cm, the trials disagree and the groups did not start equal.", "Las medias son 5,6 y 5,0 cm, las pruebas se contradicen y los grupos no empezaron igual."] }, { seed: 43, hints: false, onDone: () => { b = true; check(); } }));
}
const revisitBox = el("div"); fin.append(revisitBox);
function revisit() {
  if (revisitBox.firstChild || !store.get("finalDone", false)) return;
  const was = CHOICES.find(c => c[0] === idea.pick);
  revisitBox.append(el("h3", "", L("Back to the shop sign", "Volvemos al cartel")), el("p", "", was ? L(`You said: <b>${was[1]}</b>. ${idea.why ? "Your reason: “" + esc(idea.why) + "”." : ""}`, `Dijiste: <b>${was[1]}</b>. ${idea.why ? "Tu razón: «" + esc(idea.why) + "»." : ""}`) : L("You did not save a first idea. Say what you think now.", "No guardaste una primera idea. Di qué opinas ahora.")),
    el("p", "", L("Would you change anything? Use what you now know: a tall pale plant may have grown with little light; leaves, firmness and survival tell more than height.", "¿Cambiarías algo? Usa lo que ya sabes: una planta alta y pálida quizá creció con poca luz; las hojas, la firmeza y la supervivencia dicen más que la altura.")));
  const t = el("textarea"); t.rows = 3; t.value = store.get("revisionText", ""); t.setAttribute("aria-label", L("Your revised idea", "Tu idea revisada"));
  const r = el("div", "row");
  r.append(btn(L("Save my revised idea", "Guardar mi idea revisada"), () => {
    if (t.value.trim().length < 25) return toast(L("Write a sentence with your reason first.", "Escribe antes una frase con tu razón."));
    store.set("revisionText", t.value); store.set("revised", true); popIt(revisitBox); paintProgress(); toast(L("Saved. A scientist changes their mind when evidence asks.", "Guardado. La ciencia cambia de opinión cuando las pruebas lo piden."));
  }));
  revisitBox.append(t, r);
}
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const transfer = el("div"); fin.append(transfer);
transfer.append(el("h3", "", L("Carry it somewhere new", "Llévalo a otro sitio")));
questionSet(transfer, [
  { type: "one", q: ["A coach times 5 players with a new practice timer and they pass faster than last week. What is the best next step?", "Un entrenador cronometra a 5 jugadores con un nuevo temporizador y pasan más rápido que la semana anterior. ¿Cuál es el mejor paso siguiente?"], o: [["Compare with a similar group without the timer, chosen by chance", "Comparar con un grupo parecido sin temporizador, elegido al azar", true], ["Announce that the timer makes every player faster", "Anunciar que el temporizador acelera a todo jugador", false], ["Keep only the fastest player's time in the report", "Informar solo del tiempo del más rápido", false]], why: ["Practice alone could explain the change, so a fair comparison is needed.", "La práctica sola podría explicar el cambio: hace falta una comparación justa."] },
  { type: "one", q: ["An aquarium shop says its lamp made plants grow, but the lamp tank also got fresh plant food. What is wrong?", "Una tienda de acuarios dice que su lámpara hizo crecer las plantas, pero ese acuario también recibió abono. ¿Qué falla?"], o: [["Food is a second difference that could explain it", "El abono es otra diferencia que podría explicarlo", true], ["Aquarium plants cannot be measured with a ruler", "Las plantas de acuario no se pueden medir", false], ["Lamps never affect plants in water", "Las lámparas nunca afectan a plantas en agua", false]], why: ["With two things changed at once, you cannot tell which one mattered.", "Si cambian dos cosas a la vez no sabes cuál importó."] }
], null, { hints: false });
if (store.get("finalDone", false)) revisit();

/* ---------------------------------------------------------------- game */
const game = section("game", L("Field game", "Juego de campo"), L("Wildlife garden photojournalist", "Fotoperiodista del jardín"),
  L("You are on assignment. A newsletter has printed headlines that go too far. Walk the garden, photograph a counterexample and repair each headline.", "Vas de reportaje. Un boletín publicó titulares exagerados. Recorre el jardín, fotografía un contraejemplo y repara cada titular."));
wrap.append(game);
const gameHost = el("div"); game.append(gameHost);
mountGame(gameHost, store, () => { paintProgress(); });

/* ---------------------------------------------------------------- writing desk */
const writing = section("writing", L("Writing desk", "Mesa de escritura"), L("Say what your evidence supports", "Di lo que tus pruebas permiten"),
  L("Five new cases. Start with all five prompts, then try short prompts, then a blank page. A full answer gives a decision, two results with units, why they matter, a limitation and an improvement.", "Cinco casos nuevos. Empieza con las cinco guías, luego guías cortas y después una página en blanco. Una respuesta completa da una decisión, dos resultados con unidades, por qué importan, una limitación y una mejora."));
wrap.append(writing);
const checks = [["It states a clear decision", "Toma una decisión clara"], ["It quotes two results with units", "Cita dos resultados con unidades"], ["It names a limitation", "Señala una limitación"], ["It suggests a specific improvement", "Propone una mejora concreta"]];
const F = (a, b, c, d, e) => [a, b, c, d, e];
const TASKS = [
  { id: "snail", title: ["The speedy snails", "Los caracoles veloces"], context: ["A poster says: “Garden snails are far faster after rain!” Its bar chart starts at 20 cm per minute. Dry day mean: 22 cm per minute. Wet day mean: 24 cm per minute. Five snails each day, different snails.", "Un cartel dice: «¡Los caracoles van mucho más rápido tras la lluvia!» Su gráfica empieza en 20 cm por minuto. Media en día seco: 22 cm/min; en día húmedo: 24 cm/min. Cinco caracoles cada día, distintos."],
    table: () => barChart({ labels: [L("dry", "seco"), L("wet", "húmedo")], values: [22, 24], base: 20, max: 25, label: "cm/min" }),
    frames: F(["I think the poster's headline is... because...", "Creo que el titular es... porque..."], ["The dry-day mean was... and the wet-day mean was...", "La media en seco fue... y en húmedo..."], ["This difference of... means...", "Esta diferencia de... significa..."], ["One limitation is...", "Una limitación es..."], ["To improve it, I would...", "Para mejorarlo, yo..."]), checks,
    model: ["The headline exaggerates. The means were 22 and 24 cm per minute, only 2 apart, but an axis starting at 20 draws the bars as 2 and 4 tall. Different snails were used each day, so snail size could matter. I would time the same snails on both kinds of day and start the axis at zero.", "El titular exagera. Las medias fueron 22 y 24 cm por minuto, solo 2 de diferencia, pero un eje que empieza en 20 dibuja barras de 2 y 4. Cada día se usaron caracoles distintos y el tamaño podría influir. Cronometraría los mismos caracoles en ambos tipos de día y empezaría el eje en cero."] },
  { id: "cress", title: ["The cupboard cress", "El berro del armario"], context: ["A friend says their cress in a cupboard is “doing best” because it is 6 cm tall, while the windowsill cress is 3 cm. The cupboard cress is pale yellow and flops over. Same seeds, same water, day 6.", "Un amigo dice que su berro del armario «va mejor» porque mide 6 cm y el de la ventana 3 cm. El del armario es amarillo pálido y se cae. Mismas semillas, misma agua, día 6."],
    frames: F(["I disagree or agree because...", "Estoy en desacuerdo o de acuerdo porque..."], ["The cupboard cress was... cm and the windowsill cress was... cm, with these qualities...", "El berro del armario medía... cm y el de la ventana... cm, con estas cualidades..."], ["Pale, floppy stems may mean...", "Los tallos pálidos y flojos pueden indicar..."], ["Height alone cannot...", "La altura sola no puede..."], ["I would also record...", "Además registraría..."]), checks,
    model: ["Height does not show it is doing best. The cupboard cress was 6 cm and the other 3 cm, but it was pale and flopped, which may be stretched growth in darkness using stored food. One tray each is not enough to be sure. I would grow three trays of each and record color, leaves and survival after two weeks.", "La altura no demuestra que vaya mejor. El del armario medía 6 cm y el otro 3 cm, pero estaba pálido y caído: quizá se estiró en la oscuridad gastando reservas. Una bandeja de cada no basta. Cultivaría tres de cada y anotaría color, hojas y supervivencia a las dos semanas."] },
  { id: "noise", title: ["Design: noise and reading", "Diseña: ruido y lectura"], context: ["Plan a fair test: does classroom noise change how many words students read in one minute? Write your plan using the five boxes (decision = your question and prediction; results = what you will measure and in what units).", "Planea una prueba justa: ¿el ruido del aula cambia cuántas palabras leen los alumnos en un minuto? Usa las cinco casillas (decisión = pregunta y predicción; resultados = qué medirás y en qué unidades)."],
    frames: F(["My question and prediction are...", "Mi pregunta y predicción son..."], ["I will measure... in... for both the quiet and the noisy condition.", "Mediré... en... en silencio y con ruido."], ["It answers the question because...", "Responde a la pregunta porque..."], ["A problem that could still happen is...", "Un problema que aún podría ocurrir es..."], ["To deal with it I would...", "Para evitarlo yo..."]), checks,
    model: ["Question: do students read fewer words per minute with recorded classroom noise than in quiet? I predict fewer. I will count words read correctly in one minute in both conditions, using different texts of equal difficulty. Half start quiet and half noisy, so practice falls on both. A limitation is that one class may not represent others, so I would repeat with another class.", "Pregunta: ¿se leen menos palabras por minuto con ruido de aula grabado que en silencio? Predigo que sí. Contaré palabras bien leídas en un minuto en ambas condiciones con textos distintos de igual dificultad. La mitad empieza en silencio y la mitad con ruido, para repartir la práctica. Una limitación: una sola clase quizá no represente a otras; lo repetiría con otra."] },
  { id: "hoops", title: ["The shooting timer", "El cronómetro de tiro"], context: ["A basketball club says: “Our timer makes shooting better!” Six players made 4, 5, 3, 6, 5, 7 baskets out of 10 without the timer and, a week later, 6, 6, 5, 6, 6, 7 with it.", "Un club de baloncesto dice: «¡Nuestro cronómetro mejora el tiro!» Seis jugadores encestaron 4, 5, 3, 6, 5, 7 de 10 sin cronómetro y, una semana después, 6, 6, 5, 6, 6, 7 con él."],
    frames: F(["The claim is / is not well supported because...", "La afirmación está / no está bien respaldada porque..."], ["The mean without was... baskets and with was... baskets.", "La media sin fue... canastas y con fue..."], ["Not everyone improved: ...", "No todos mejoraron: ..."], ["Practice between weeks could...", "La práctica entre semanas podría..."], ["I would test by...", "Lo probaría..."]), checks,
    model: ["The data do not show that the timer caused the change. The mean rose from 5 to 6 baskets out of 10, but two players did not change. The timer always came second, a week later, so practice could explain it. I would let half the players use the timer first, on the same days of the week.", "Los datos no demuestran que el cronómetro causara el cambio. La media subió de 5 a 6 canastas de 10, pero dos jugadores no cambiaron. El cronómetro siempre fue segundo, una semana después: la práctica podría explicarlo. Haría que la mitad lo usara primero, en los mismos días."] },
  { id: "tank", title: ["The golden fish food", "La comida dorada"], context: ["Tank A eats new golden food and sits by the window. Tank B eats ordinary food in a dark corner. After four weeks fish in A gained a mean of 6 g and fish in B 4 g. Three fish per tank.", "El acuario A come una nueva comida dorada y está junto a la ventana. El B come comida normal en un rincón oscuro. A las cuatro semanas los peces de A ganaron de media 6 g y los de B 4 g. Tres peces por acuario."],
    frames: F(["Can we say the golden food works? ...", "¿Podemos decir que la comida funciona? ..."], ["Mean gain in A was... g and in B was... g.", "El aumento medio en A fue... g y en B... g."], ["The difference could also come from...", "La diferencia también podría venir de..."], ["The sample is...", "La muestra es..."], ["A fairer test would...", "Una prueba más justa..."]), checks,
    model: ["We cannot say the food caused it. Fish gained 6 g in A and 4 g in B, but A also had more light and a warmer spot, so light or temperature could explain it. Three fish per tank is a small sample. I would place the tanks side by side, put fish in groups by drawing lots, and use several tanks for each food.", "No podemos decir que la comida fuera la causa. Los peces ganaron 6 g en A y 4 g en B, pero A tenía además más luz y calor, que podrían explicarlo. Tres peces es una muestra pequeña. Pondría los acuarios juntos, repartiría los peces por sorteo y usaría varios acuarios por comida."] }
];
TASKS.forEach(t => writing.append(writingTask(t, store, () => { toast(L("Strong draft.", "Buen borrador.")); })));
calcToggle(writing);

/* ---------------------------------------------------------------- practice */
const prac = section("practice", L("Mixed practice", "Práctica mezclada"), L("20 questions from a bank of 100", "20 preguntas de un banco de 100"),
  L("Every set draws from all eight case files, with the answers in a new order. Your set is saved if you leave or change language.", "Cada tanda sale de los ocho expedientes, con las respuestas en otro orden. La tanda se guarda si sales o cambias de idioma."));
wrap.append(prac);
const pracHost = el("div"); prac.append(pracHost);
practice(pracHost, BANK, store, LESSONS.map(l => l.title), () => {});

/* ---------------------------------------------------------------- booklet + credits */
const bk = section("booklet", L("Take it with you", "Llévalo contigo"), L("The revision booklet", "El cuadernillo de repaso"),
  L("Illustrated explanations, worked math, tables, practice space and new self-checks, ready to print.", "Explicaciones ilustradas, cálculos resueltos, tablas, espacio para practicar y nuevas comprobaciones, listo para imprimir."));
const links = el("div", "row");
const es = getLang() === "es";
const a1 = el("a", "b", es ? "Descargar el cuadernillo (PDF, español)" : "Download the booklet (PDF, English)"); a1.href = es ? "Evidence-Detective-Booklet-ES.pdf" : "Evidence-Detective-Booklet-EN.pdf"; a1.setAttribute("download", "");
const a2 = el("a", "b b--ghost", es ? "Versión en inglés" : "Spanish version"); a2.href = es ? "Evidence-Detective-Booklet-EN.pdf" : "Evidence-Detective-Booklet-ES.pdf"; a2.setAttribute("download", "");
links.append(a1, a2); bk.append(links);
bk.append(el("h3", "", L("Photo credits", "Créditos de las fotos")), el("ul", "", Object.values(CREDITS).map(c => `<li class="caption">${es ? c.replace("Photo:", "Foto:") : c}</li>`).join("")),
  el("p", "caption", L("3D scenes and charts are drawn for this page. All numbers in investigations are invented for practice.", "Las escenas 3D y las gráficas se han creado para esta página. Todos los datos de las investigaciones son inventados para practicar.")));
const rr = el("div", "row");
rr.append(btn(L("Clear my saved progress", "Borrar mi progreso guardado"), () => { if (confirm(L("This deletes all your progress on this page. Continue?", "Esto borra todo tu progreso en esta página. ¿Continuar?"))) store.clear(); }, "b--ghost"));
bk.append(rr);
wrap.append(bk);
app.append(el("footer", "site-foot", `<div class="wrap">Discovery Lab · ${L("Your progress stays on this device; nothing is sent anywhere.", "Tu progreso se queda en este dispositivo; no se envía nada.")}</div>`));

/* ---------------------------------------------------------------- hero scene, map tracking, help */
if (!shopScene(scene)) scene.classList.add("stage3d--none");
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
/* practice "go back" links must land under the sticky map */
addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const t = document.getElementById(a.getAttribute("href").slice(1)); if (!t) return; e.preventDefault(); t.scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); });
paintProgress();
addFirstTimeButton(null, "lab");
if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
