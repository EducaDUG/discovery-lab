/* Human Body as an Integrated System Revision Hub: page assembly. Stations in lessons.js, practice bank in bank.js, game in game.js. */
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { L, P, el, btn, $, createStore, buildLesson, practice, writingTask, toast, reduced, popIt, listenButton } from "../../../../../../engine/hub/hub.js?v=4";
import { addFirstTimeButton } from "../../../../../../engine/first-time.js?v=1";
import { LESSONS } from "./lessons.js?v=1";
import { BANK } from "./bank.js?v=1";
import { PHOTOS, credit } from "./kit.js?v=1";
import { busScene } from "./labs3d.js?v=1";
import { mountGame } from "./game.js?v=1";

try { Object.assign(PHOTOS, await (await fetch("photos/credits.json")).json()); } catch (e) { /* the page still works without the credit lines */ }
const store = createStore("dl-hub-body-v1");
const app = $("#app");
const es = getLang() === "es";
document.documentElement.lang = es ? "es" : "en";
document.title = L("The Human Body as an Integrated System · Revision Hub", "El cuerpo humano como sistema integrado · Centro de repaso");
$("#crumb").textContent = L("The Human Body as an Integrated System", "El cuerpo humano como sistema integrado");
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
heroText.append(el("span", "pill", L("REVISION HUB • THE HUMAN BODY AS AN INTEGRATED SYSTEM", "CENTRO DE REPASO • EL CUERPO HUMANO COMO SISTEMA INTEGRADO")), el("h1", "", L("The legs stop. <em>Why not the lungs?</em>", "Las piernas paran. <em>¿Y los pulmones no?</em>")),
  el("p", "", L("Kai sees the bus, runs along the pavement and stops beside the queue. The legs are still, but the chest is still moving fast. Make your first guess, then follow the signals, the gases and the blood, one route at a time.", "Kai ve el autobús, corre por la acera y se para junto a la cola. Las piernas ya no se mueven, pero el pecho sigue moviéndose deprisa. Haz tu primera suposición y sigue las señales, los gases y la sangre, ruta a ruta.")));
const heroRow = el("div", "row");
const resume = btn("", () => { const id = store.get("last", "first"); document.getElementById(id).scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); });
heroRow.append(resume, listenButton(() => heroText.innerText));
heroText.append(heroRow);
const heroStage = el("div");
heroStage.append(el("figure", "", `<img src="photos/bus.jpg" alt="${L("People at a bus stop", "Personas en una parada de autobús")}"><figcaption><span>${credit("bus")}</span></figcaption>`));
hero.append(heroText, heroStage);

const navBar = el("nav", "nav"); navBar.setAttribute("aria-label", L("Station map", "Mapa de estaciones"));
const navIn = el("div", "nav__in"); navBar.append(navIn);
const NAV = [["first", L("The journey", "El viaje")]];
LESSONS.forEach((l, i) => NAV.push([l.id, `${i + 1}. ${P(l.skill)}`]));
NAV.push(["again", L("Back to your drawing", "Vuelta a tu dibujo")], ["game", L("Signal Quartet", "Cuarteto de señales")], ["writing", L("Long answers", "Respuestas largas")], ["practice", L("Practice", "Práctica")], ["booklet", L("Booklet", "Cuadernillo")]);
NAV.forEach(([id, t]) => { const a = el("a", "", t); a.href = "#" + id; a.dataset.id = id; navIn.append(a); });

const wrap = el("div", "wrap");
main.append(hero, navBar, wrap);
app.append(main);

/* ---------------------------------------------------------------- progress */
const done = () => store.get("done", {});
const written = () => Object.keys(store.data).some(k => k.startsWith("write_") && (store.data[k].checks || []).filter(Boolean).length >= 5);
const BADGES = [
  [L("Two loops traced", "Dos circuitos recorridos"), () => !!done().l2],
  [L("Routes connected", "Rutas conectadas"), () => !!store.get("quartet", false)],
  [L("Feedback loop explained", "Bucle explicado"), () => !!done().l4],
  [L("Fair comparison", "Comparación justa"), () => !!done().l6],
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
  resume.textContent = store.get("last", "first") !== "first" ? L("Resume where I stopped", "Seguir donde lo dejé") : L("Start at the bus stop", "Empezar en la parada");
}

/* ---------------------------------------------------------------- the first encounter: save a first attempt, then reveal one route at a time */
const first = section("first", L("Before the stations", "Antes de las estaciones"), L("The bus is here: make a first map", "Llega el autobús: haz un primer mapa"),
  L("With your finger or mouse, draw arrows between the eye, brain, lungs, heart and leg. Use dashes for signals and solid lines for blood, and leave gaps where you are unsure. A first idea can be wrong and still be useful.", "Con el dedo o el ratón, dibuja flechas entre el ojo, el encéfalo, los pulmones, el corazón y la pierna. Usa trazos discontinuos para las señales y líneas continuas para la sangre, y deja huecos donde dudes. Una primera idea puede estar equivocada y aun así servir."));
const W0 = 560, H0 = 360;
let lines = store.get("drawing", []);
const NODES = [[["eye", "ojo"], 90, 60], [["brain", "encéfalo"], 280, 50], [["lungs", "pulmones"], 160, 190], [["heart", "corazón"], 370, 190], [["leg", "pierna"], 280, 310]];
const drawOn = c => {
  const x = c.getContext("2d"); x.clearRect(0, 0, W0, H0); x.lineCap = x.lineJoin = "round"; x.textAlign = "center"; x.font = "bold 19px sans-serif";
  NODES.forEach(([n, a, b]) => { x.strokeStyle = "#29e3d4"; x.lineWidth = 2; x.beginPath(); x.arc(a, b, 26, 0, 7); x.stroke(); x.fillStyle = "#eafcff"; x.fillText(L(...n), a, b + 46); });
  x.strokeStyle = "#ffd45c"; x.lineWidth = 5; lines.forEach(l => { x.beginPath(); l.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); });
};
const pad = el("canvas", "draw"); pad.width = W0; pad.height = H0; pad.setAttribute("role", "img"); pad.setAttribute("aria-label", L("Drawing pad with eye, brain, lungs, heart and leg. You can also write your idea in the box below.", "Zona de dibujo con ojo, encéfalo, pulmones, corazón y pierna. También puedes escribir tu idea en el cuadro de abajo."));
let cur = null;
const pos = e => { const r = pad.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W0), Math.round((e.clientY - r.top) / r.height * H0)]; };
pad.addEventListener("pointerdown", e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* fine without capture */ } cur = [pos(e)]; lines.push(cur); });
pad.addEventListener("pointermove", e => { if (!cur) return; cur.push(pos(e)); drawOn(pad); });
const end = () => { if (!cur) return; cur = null; store.set("drawing", lines); paintAgain(); };
pad.addEventListener("pointerup", end); pad.addEventListener("pointercancel", end);
const guess = el("textarea"); guess.rows = 2; guess.value = store.get("guess", ""); guess.setAttribute("aria-label", L("My first answer", "Mi primera respuesta"));
guess.placeholder = L("Faster breathing starts in... and carries on after stopping because...", "La respiración rápida empieza en... y sigue después de parar porque...");
guess.addEventListener("input", () => { store.set("guess", guess.value); paintAgain(); });
const clearRow = el("div", "row"); clearRow.append(btn(L("Clear the drawing", "Borrar el dibujo"), () => { lines = []; store.set("drawing", lines); drawOn(pad); paintAgain(); }, "b--ghost"));
first.append(pad, clearRow, guess, el("p", "", `<b>${L("Now reveal one route at a time and revise your arrows. This is a model: no personal readings, no health judgements.", "Ahora descubre una ruta cada vez y corrige tus flechas. Es un modelo: sin lecturas personales ni juicios sobre la salud.")}</b>`));
const jHost = el("div", "stage3d"); jHost.setAttribute("role", "img"); jHost.setAttribute("aria-label", L("A bus arrives beside a see-through runner. One glowing route at a time shows a signal, a gas or blood moving. The captions describe each one.", "Llega un autobús junto a una persona transparente. Una ruta brillante cada vez muestra una señal, un gas o la sangre. Los textos describen cada una."));
const STOPS = [
  [["Seeing", "Ver"], ["The bus is a <b>stimulus</b>. Receptors in the eye detect its light and a <b>sensory signal</b> travels to the brain.", "El autobús es un <b>estímulo</b>. Receptores del ojo detectan su luz y una <b>señal sensitiva</b> va al encéfalo."]],
  [["Command", "Orden"], ["The brain chooses to run. <b>Motor signals</b> travel down the spinal cord and along motor neurones to the leg muscles.", "El encéfalo decide correr. Las <b>señales motoras</b> bajan por la médula y las neuronas motoras hasta los músculos de la pierna."]],
  [["Air in", "Entra aire"], ["The diaphragm works harder. <b>Oxygen</b> enters air sacs and diffuses into the blood.", "El diafragma trabaja más. El <b>oxígeno</b> entra en los alvéolos y difunde a la sangre."]],
  [["Delivery", "Reparto"], ["The heart pumps that blood to the leg. Muscle cells use oxygen and glucose to make <b>ATP</b>.", "El corazón bombea esa sangre a la pierna. Las células musculares usan oxígeno y glucosa para fabricar <b>ATP</b>."]],
  [["Return", "Vuelta"], ["Blood brings <b>carbon dioxide</b> back through the right side of the heart to the lungs, and it is breathed out.", "La sangre devuelve el <b>dióxido de carbono</b> por el lado derecho del corazón a los pulmones, y se espira."]],
  [["Heat", "Calor"], ["Working muscle releases heat. Sensors and the brain start cooling. The legs are still, but <b>recovery</b> goes on, so breathing stays fast for a while.", "El músculo que trabaja libera calor. Sensores y encéfalo ponen en marcha el enfriamiento. Las piernas están quietas, pero la <b>recuperación</b> sigue: por eso se respira deprisa un rato."]]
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
    const r = el("div", "row"); r.append(listenButton(() => clue.firstChild.querySelector("p").innerText), btn(L("Back one", "Volver uno"), () => stops[Math.max(0, i - 1)].click(), "b--ghost"));
    if (i < 5) r.append(btn(L("Next route", "Siguiente ruta"), () => stops[i + 1].click(), "b--amber"));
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
  L("You have followed signals, gases, blood and heat. Look at your first idea about Kai and explain what you would change.", "Has seguido señales, gases, sangre y calor. Mira tu primera idea sobre Kai y explica qué cambiarías."));
const was = el("div", "box"), thumb = el("canvas", "draw"); thumb.width = W0; thumb.height = H0; thumb.setAttribute("aria-hidden", "true"); thumb.style.maxWidth = "360px"; thumb.style.cursor = "default"; thumb.style.touchAction = "auto";
const wasText = el("p"); was.append(el("b", "", L("My first idea", "Mi primera idea")), thumb, wasText);
const now = el("textarea"), againFb = el("div"); againFb.setAttribute("aria-live", "polite");
now.rows = 3; now.value = store.get("finalIdea", ""); now.setAttribute("aria-label", L("What I think now", "Lo que pienso ahora"));
now.placeholder = L("The brain sends... Blood carries... After stopping, the muscles still...", "El encéfalo envía... La sangre lleva... Después de parar, los músculos todavía...");
now.addEventListener("input", () => store.set("finalIdea", now.value));
function paintAgain() { drawOn(thumb); wasText.textContent = store.get("guess", "") || L("(no words written yet)", "(todavía nada escrito)"); }
const againRow = el("div", "row");
againRow.append(btn(L("Check my reasoning", "Revisar mi razonamiento"), () => {
  const t = now.value.toLowerCase();
  const found = [[/signal|nerv|brain|señal|encéfalo|cerebro/, L("the nerve signals", "las señales nerviosas")], [/lung|alveol|diffus|pulm|alvéol|difu/, L("gas exchange in the lungs", "el intercambio de gases")], [/blood|heart|sangre|corazón/, L("transport by heart and blood", "el transporte por corazón y sangre")], [/respir|atp|energ|recover|recupera|co2|carbon|carbono/, L("why recovery still needs gas exchange", "por qué la recuperación aún necesita intercambiar gases")]];
  const missing = found.filter(([re]) => !re.test(t)).map(x => x[1]);
  if (t.trim().length < 40) return (againFb.innerHTML = `<div class="fb no">${L("Write two or three sentences first.", "Escribe antes dos o tres frases.")}</div>`);
  againFb.innerHTML = missing.length ? `<div class="fb no">${L("Good start. Could you also include", "Buen comienzo. ¿Podrías incluir también")}: ${missing.join(", ")}?</div>` : `<div class="fb ok">${L("Strong. Signals start the run, lungs and blood deliver oxygen and remove carbon dioxide, and cells still need this while they recover.", "Muy bien. Las señales inician la carrera, pulmones y sangre llevan oxígeno y retiran dióxido de carbono, y las células aún lo necesitan mientras se recuperan.")}</div>`;
  popIt(againFb);
}));
again.append(was, now, againRow, againFb); wrap.append(again); paintAgain(); drawOn(pad);

/* ---------------------------------------------------------------- game */
const game = section("game", L("Bonus game", "Juego extra"), L("Signal Quartet", "Cuarteto de señales"),
  L("Reconnect the body's routes to bring an outdoor concert back to a steady tempo.", "Vuelve a conectar las rutas del cuerpo para devolver un concierto al aire libre a un ritmo estable."));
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
  { id: "gas", title: ["A dancer's gas route", "La ruta de los gases de una bailarina"], context: ["A dancer's calf muscle is working. Follow one oxygen molecule from the air to the calf, and one carbon dioxide molecule back out.", "El gemelo de una bailarina está trabajando. Sigue una molécula de oxígeno desde el aire hasta el gemelo y una de dióxido de carbono de vuelta al exterior."],
    frames: F(["Oxygen first reaches...", "El oxígeno llega primero a..."], ["It crosses into blood by... and is carried by...", "Pasa a la sangre por... y lo transporta..."], ["The heart chambers on the way are...", "Las cámaras del corazón en el camino son..."], ["The carbon dioxide returns through... This map leaves out...", "El dióxido de carbono vuelve por... Este mapa omite..."], ["To check the route I would...", "Para comprobar la ruta yo..."]),
    model: ["Air passes the trachea and branching tubes into an alveolus. Oxygen diffuses into a lung capillary and binds to haemoglobin. Blood returns by the pulmonary veins to the left atrium and left ventricle, which pumps it through the aorta to the calf, where oxygen enters the cells. Carbon dioxide enters the blood, travels in veins to the right atrium and right ventricle, goes along the pulmonary arteries and diffuses into air sacs to be breathed out.", "El aire pasa por la tráquea y los tubos hasta un alvéolo. El oxígeno difunde a un capilar del pulmón y se une a la hemoglobina. La sangre vuelve por las venas pulmonares a la aurícula y al ventrículo izquierdos, que la bombea por la aorta al gemelo, donde el oxígeno entra en las células. El dióxido de carbono pasa a la sangre, va por venas a la aurícula y ventrículo derechos, sigue por las arterias pulmonares y difunde a los alvéolos para espirarse."] },
  { id: "move", title: ["A chosen serve, an automatic flinch", "Un saque elegido, un respingo automático"], context: ["A volleyball player chooses to jump for a ball. Later the same player pulls a finger off a sharp buckle without thinking. Compare the routes.", "Una jugadora de voleibol decide saltar a por un balón. Luego retira el dedo de una hebilla afilada sin pensarlo. Compara las rutas."],
    frames: F(["The jump is chosen because...", "El salto es elegido porque..."], ["Its route is: receptor... brain... muscle.", "Su ruta es: receptor... encéfalo... músculo."], ["The flinch goes through... so...", "El respingo pasa por... así que..."], ["Speed alone does not show...", "La velocidad sola no demuestra..."], ["I could investigate this by...", "Podría investigarlo..."]),
    model: ["For the jump, receptors in the retina detect the ball, sensory signals reach the brain, the brain plans, and motor signals travel down the spinal cord to leg muscles, which contract. For the buckle, a skin receptor sends a signal along a sensory neurone to the spinal cord, a relay neurone passes it to a motor neurone and the arm muscle contracts before the player is aware. The brain is informed too. Both are quick, so speed alone does not tell them apart.", "En el salto, receptores de la retina detectan el balón, las señales sensitivas llegan al encéfalo, este planifica y las señales motoras bajan por la médula hasta los músculos de las piernas, que se contraen. En la hebilla, un receptor de la piel manda una señal por una neurona sensitiva a la médula, una neurona de relevo la pasa a una motora y el músculo del brazo se contrae antes de que ella sea consciente. El encéfalo también se entera. Ambas son rápidas: la velocidad sola no las distingue."] },
  { id: "heat", title: ["A goalkeeper in the sun", "Un portero al sol"], context: ["A goalkeeper warms up on a hot afternoon. Explain the feedback loop that helps, and why the response later eases.", "Un portero calienta una tarde calurosa. Explica el bucle de retroalimentación que ayuda y por qué luego la respuesta disminuye."],
    frames: F(["The change is...", "El cambio es..."], ["Sensors... the hypothalamus... the effectors...", "Los sensores... el hipotálamo... los efectores..."], ["Sweat cools because...", "El sudor enfría porque..."], ["It works less well if...", "Funciona peor si..."], ["I would measure...", "Mediría..."]),
    model: ["Body temperature starts to rise. Temperature sensors detect it and the hypothalamus coordinates a response. Sweat glands release sweat and skin arterioles widen. As sweat evaporates it takes energy from the skin, and more blood near the surface can lose heat if the air is cooler than the skin. Temperature falls back towards its usual range, so the stimulus gets weaker and sweating eases: negative feedback. Humid air slows evaporation.", "La temperatura empieza a subir. Los sensores lo detectan y el hipotálamo coordina la respuesta. Las glándulas sudan y las arteriolas de la piel se ensanchan. Al evaporarse, el sudor quita energía a la piel, y más sangre junto a la superficie puede perder calor si el aire está más frío que la piel. La temperatura vuelve al margen habitual, el estímulo se debilita y se suda menos: retroalimentación negativa. El aire húmedo frena la evaporación."] },
  { id: "water", title: ["A long march in summer", "Una larga marcha en verano"], context: ["A walker has sweated for hours with little to drink. Explain how ADH and the kidneys conserve water, and how urine reaches storage.", "Una persona lleva horas sudando y ha bebido poco. Explica cómo la ADH y los riñones ahorran agua y cómo llega la orina a su almacén."],
    frames: F(["The body is short of...", "Al cuerpo le falta..."], ["More ADH... so the tubules...", "Más ADH... así que los túbulos..."], ["The urine becomes... and travels...", "La orina queda... y viaja..."], ["This assumes other factors...", "Esto supone que lo demás..."], ["As the shortage eases...", "Cuando se alivia la falta..."]),
    model: ["More ADH enters the blood. It acts on kidney tubules so more water is reabsorbed into the blood. With other things equal, less urine forms and it is more concentrated; urea and salts still leave. The urine travels along the two ureters to the bladder, which stores it until it leaves through the urethra. As water is restored, the ADH signal decreases, another negative feedback loop.", "Entra más ADH en la sangre. Actúa en los túbulos del riñón para que se reabsorba más agua. Con lo demás igual, se forma menos orina y más concentrada; la urea y las sales siguen saliendo. La orina baja por los dos uréteres a la vejiga, que la guarda hasta que sale por la uretra. Al recuperar agua, la señal de ADH disminuye: otro bucle de retroalimentación negativa."] },
  { id: "data", title: ["Defend a recovery prediction", "Defiende una predicción de recuperación"], context: ["Invented data. A skater: before 70, finish 138, two minutes after 96 beats per minute. Explain the pattern using three systems and predict the next reading.", "Datos inventados. Un patinador: antes 70, al final 138, dos minutos después 96 latidos por minuto. Explica el patrón con tres sistemas y predice la siguiente lectura."],
    frames: F(["During the activity muscles needed...", "Durante la actividad los músculos necesitaban..."], ["The numbers show a drop of... and still ... above baseline.", "Los números muestran una bajada de... y aún ... sobre el inicial."], ["The lungs... and the heart and blood...", "Los pulmones... y el corazón y la sangre..."], ["This cannot tell us...", "Esto no puede decirnos..."], ["At four minutes I predict... I would change my mind if...", "A los cuatro minutos predigo... Cambiaría de idea si..."]),
    model: ["Working muscles needed more ATP, so more oxygen and glucose. The lungs exchanged more gas and the heart pumped more blood to supply them and remove carbon dioxide. Heart rate dropped by 138 − 96 = 42 beats per minute and is still 26 above 70 because recovery continues. At four minutes I predict a value closer to 70, such as about 80. A reading that rose again or stayed flat would make me revise it. Heart rate alone cannot show body temperature.", "Los músculos que trabajaban necesitaban más ATP, es decir, más oxígeno y glucosa. Los pulmones intercambiaron más gas y el corazón bombeó más sangre para llevárselo y retirar dióxido de carbono. El pulso bajó 138 − 96 = 42 latidos por minuto y sigue 26 por encima de 70 porque la recuperación continúa. A los cuatro minutos predigo un valor más cercano a 70, unos 80. Si volviera a subir o no cambiara, la revisaría. El pulso solo no muestra la temperatura corporal."] }
];
TASKS.forEach(t => writing.append(writingTask(Object.assign(t, { labels }), store, () => { toast(L("Strong draft.", "Buen borrador.")); paintProgress(); })));

/* ---------------------------------------------------------------- practice */
const prac = section("practice", L("Mixed practice", "Práctica mezclada"), L("20 questions from a bank of 100", "20 preguntas de un banco de 100"),
  L("Every set draws from all six stations, with the answers in a new order. Your set is saved if you leave or change language.", "Cada tanda sale de las seis estaciones, con las respuestas en otro orden. La tanda se guarda si sales o cambias de idioma."));
wrap.append(prac);
const pracHost = el("div"); prac.append(pracHost);
practice(pracHost, BANK, store, LESSONS.map(l => l.title), () => {}, { quota: [3, 4, 3, 3, 4, 3], back: ["Go back to the station", "Volver a la estación"], weak: ["Now you know where to look. Revisit these stations, then draw a new set.", "Ya sabes dónde mirar. Repasa estas estaciones y saca otra tanda."] });

/* ---------------------------------------------------------------- booklet + credits */
const bk = section("booklet", L("Take it with you", "Llévalo contigo"), L("The revision booklet", "El cuadernillo de repaso"),
  L("Illustrated explanations, worked examples, tables, practice space and new self-checks, ready to print.", "Explicaciones ilustradas, ejemplos resueltos, tablas, espacio para practicar y nuevas comprobaciones, listo para imprimir."));
const links = el("div", "row");
const a1 = el("a", "b", es ? "Descargar el cuadernillo (PDF, español)" : "Download the booklet (PDF, English)"); a1.href = es ? "Human-Body-Revision-Booklet-ES.pdf" : "Human-Body-Revision-Booklet-EN.pdf"; a1.setAttribute("download", "");
const a2 = el("a", "b b--ghost", es ? "Versión en inglés" : "Spanish version"); a2.href = es ? "Human-Body-Revision-Booklet-EN.pdf" : "Human-Body-Revision-Booklet-ES.pdf"; a2.setAttribute("download", "");
links.append(a1, a2); bk.append(links);
bk.append(el("h3", "", L("Photo credits", "Créditos de las fotos")), el("ul", "", Object.keys(PHOTOS).map(k => `<li class="caption">${credit(k)}</li>`).join("")),
  el("p", "caption", L("Photos were resized. 3D models and animations are simplified and drawn for this page. All numbers in investigations are invented for practice.", "Las fotos se han redimensionado. Los modelos 3D y animaciones son simplificados y creados para esta página. Los datos de las investigaciones son inventados para practicar.")));
const rr = el("div", "row");
rr.append(btn(L("Clear my saved progress", "Borrar mi progreso guardado"), () => { if (confirm(L("This deletes all your progress on this page. Continue?", "Esto borra todo tu progreso en esta página. ¿Continuar?"))) store.clear(); }, "b--ghost"));
bk.append(rr);
wrap.append(bk);
app.append(el("footer", "site-foot", `<div class="wrap">Discovery Lab · ${L("Your progress stays on this device; nothing is sent anywhere.", "Tu progreso se queda en este dispositivo; no se envía nada.")}</div>`));

/* ---------------------------------------------------------------- 3D, map tracking, help */
journey = busScene(jHost);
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
