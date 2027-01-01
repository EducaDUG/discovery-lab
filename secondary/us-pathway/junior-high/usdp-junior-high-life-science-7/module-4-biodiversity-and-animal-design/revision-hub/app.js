/* Biodiversity Revision Hub: page assembly. Stations in lessons.js, practice bank in bank.js, game in game.js. */
import { getLang } from "../../../../../../engine/i18n.js?v=10";
import { L, P, el, btn, $, createStore, buildLesson, practice, writingTask, toast, reduced, popIt, listenButton } from "../../../../../../engine/hub/hub.js?v=4";
import { addFirstTimeButton } from "../../../../../../engine/first-time.js?v=1";
import { LESSONS, icon } from "./lessons.js?v=1";
import { BANK } from "./bank.js?v=1";
import { PHOTOS, credit } from "./kit.js?v=1";
import { heroScene, swimScene } from "./labs3d.js?v=1";
import { mountGame } from "./game.js?v=1";

try { Object.assign(PHOTOS, await (await fetch("photos/credits.json")).json()); } catch (e) { /* the page still works without the credit lines */ }
const store = createStore("dl-hub-biodiversity-v1");
const app = $("#app");
const es = getLang() === "es";
document.documentElement.lang = es ? "es" : "en";
document.title = L("Biodiversity Revision Hub · Discovery Lab", "Centro de repaso de la biodiversidad · Discovery Lab");
$("#crumb").textContent = L("Biodiversity and Animal Design", "Biodiversidad y diseño animal");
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
heroText.append(el("span", "pill", L("REVISION HUB • BIODIVERSITY AND ANIMAL DESIGN", "CENTRO DE REPASO • BIODIVERSIDAD Y DISEÑO ANIMAL")), el("h1", "", L("Two shadows <em>below your boat</em>", "Dos sombras <em>bajo tu barca</em>")),
  el("p", "", L("Two smooth swimmers circle under the hull. Same shape, same fins. Are they close family? Surface with them, test limpets against wild waves, line up bat and dolphin bones, and rebuild a harbour with ideas borrowed from living things.", "Dos nadadores lisos dan vueltas bajo el casco. La misma forma, las mismas aletas. ¿Son parientes cercanos? Sal a la superficie con ellos, enfrenta lapas a olas bravas, alinea huesos de murciélago y delfín y reconstruye un puerto con ideas tomadas de seres vivos.")));
const heroRow = el("div", "row");
const resume = btn("", () => { const id = store.get("last", "first"); document.getElementById(id).scrollIntoView({ behavior: reduced() ? "auto" : "smooth" }); });
heroRow.append(resume, listenButton(() => heroText.innerText));
heroText.append(heroRow);
const heroStage = el("div");
const scene = el("div", "stage3d"); scene.setAttribute("role", "img"); scene.setAttribute("aria-label", L("Under a small red boat, a dolphin and a shark swim above a sandy seabed with rocks and weed.", "Bajo una barquita roja, un delfín y un tiburón nadan sobre un fondo de arena con rocas y algas."));
heroStage.append(scene, el("p", "caption", L("Drag to look around (arrow keys work too). Simplified models.", "Arrastra para mirar alrededor (también con las flechas). Modelos simplificados.")));
hero.append(heroText, heroStage);

const navBar = el("nav", "nav"); navBar.setAttribute("aria-label", L("Station map", "Mapa de estaciones"));
const navIn = el("div", "nav__in"); navBar.append(navIn);
const NAV = [["first", L("The mystery", "El misterio")]];
LESSONS.forEach((l, i) => NAV.push([l.id, `${i + 1}. ${P(l.skill)}`]));
NAV.push(["again", L("Back to the shadows", "Vuelta a las sombras")], ["game", L("Echo Foundry", "La fragua del eco")], ["writing", L("Long answers", "Respuestas largas")], ["practice", L("Practice", "Práctica")], ["booklet", L("Booklet", "Cuadernillo")]);
NAV.forEach(([id, t]) => { const a = el("a", "", t); a.href = "#" + id; a.dataset.id = id; navIn.append(a); });

const wrap = el("div", "wrap");
main.append(hero, navBar, wrap);
app.append(main);

/* ---------------------------------------------------------------- progress */
const done = () => store.get("done", {});
const written = () => Object.keys(store.data).some(k => k.startsWith("write_") && (store.data[k].checks || []).filter(Boolean).length >= 5);
const BADGES = [
  [L("Repaired key", "Clave reparada"), () => !!store.get("repaired", false)],
  [L("Fair trial", "Prueba justa"), () => !!store.get("fair", false)],
  [L("Supported claim", "Afirmación con pruebas"), written],
  [L("Harbour concert", "Concierto del puerto"), () => !!store.get("concert", false)],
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
  resume.textContent = store.get("last", "first") !== "first" ? L("Resume where I stopped", "Seguir donde lo dejé") : L("Start with the mystery", "Empezar por el misterio");
}

/* ---------------------------------------------------------------- the entry mystery */
const first = section("first", L("Before the stations", "Antes de las estaciones"), L("Trace the shadows", "Compara las sombras"),
  L("Below you, two dark shapes glide past. First, what looks the same? Tap everything you can trace in <b>both</b>.", "Debajo de ti pasan dos formas oscuras. Primero: ¿qué se parece? Toca todo lo que veas en <b>las dos</b>."));
const sil = el("div", "bins", `<div class="bin"><div class="animal">${icon("dolphin", 190)}<span>${L("Shadow A", "Sombra A")}</span></div></div><div class="bin"><div class="animal">${icon("shark", 190)}<span>${L("Shadow B", "Sombra B")}</span></div></div>`);
sil.querySelectorAll("svg *").forEach(n => n.setAttribute("fill", "#0a1420"));
const saved = Object.assign({ traits: [], why: "" }, store.get("idea", {}));
const traits = el("div", "chips");
[["Tapered body", "Cuerpo ahusado"], ["Fin on the back", "Aleta en el lomo"], ["Tail fin", "Aleta de la cola"], ["Side fins", "Aletas laterales"]].forEach((t, i) => {
  const b = el("button", "", P(t)); b.type = "button"; b.setAttribute("aria-pressed", !!saved.traits[i]);
  b.addEventListener("click", () => { saved.traits[i] = !saved.traits[i]; b.setAttribute("aria-pressed", saved.traits[i]); store.set("idea", saved); });
  traits.append(b);
});
const why = el("textarea"); why.rows = 2; why.value = saved.why; why.setAttribute("aria-label", L("My first idea", "Mi primera idea"));
why.placeholder = L("I think they are / are not close family because...", "Creo que son / no son parientes cercanos porque...");
why.addEventListener("input", () => { saved.why = why.value; store.set("idea", saved); paintAgain(); });
first.append(sil, traits, el("p", "", `<b>${L("Your first idea: close family or not? Give a reason.", "Tu primera idea: ¿parientes cercanos o no? Da una razón.")}</b>`), why,
  el("p", "", L("Now surface with them and reveal one clue at a time. After each one, regroup.", "Ahora sal a la superficie con ellos y descubre una pista cada vez. Después de cada una, vuelve a agrupar.")));
const swimHost = el("div", "stage3d"); swimHost.setAttribute("role", "img"); swimHost.setAttribute("aria-label", L("The two shadows. Buttons reveal how each breathes, what supports it and how its young feed.", "Las dos sombras. Los botones muestran cómo respira cada una, qué la sostiene y cómo comen sus crías."));
const reveal = el("div", "chips"), clue = el("div"); clue.setAttribute("aria-live", "polite");
first.append(swimHost, reveal, clue);
const CLUES = [
  ["breathe", ["Watch them breathe", "Mirar cómo respiran"], ["A surfaces and blows through a hole on its head: lungs. B keeps water flowing out of slits on its side: gills.", "A sale a la superficie y sopla por un orificio de la cabeza: pulmones. B hace salir agua por rendijas en el costado: branquias."]],
  ["support", ["Look inside", "Mirar por dentro"], ["A has a skeleton of bone. B has a skeleton of cartilage. Both have a backbone, so both are vertebrates.", "A tiene esqueleto de hueso. B tiene esqueleto de cartílago. Las dos tienen columna: son vertebrados."]],
  ["young", ["Watch the young feed", "Ver comer a las crías"], ["A's calf drinks its mother's milk. B's pup gets no milk. A is a dolphin, a mammal. B is a shark.", "La cría de A mama leche. La de B no recibe leche. A es un delfín, un mamífero. B es un tiburón."]]
];
const groups = Object.assign({}, store.get("regroup", {}));
let swim = null;
CLUES.forEach(([k, name, text]) => {
  const b = el("button", "", P(name)); b.type = "button"; b.setAttribute("aria-pressed", "false"); reveal.append(b);
  b.addEventListener("click", () => {
    swim && swim.reveal(k); b.setAttribute("aria-pressed", "true");
    clue.innerHTML = `<div class="box box--key"><p>${P(text)}</p><p><b>${L("With this clue, would you put them in the same group?", "Con esta pista, ¿los pondrías en el mismo grupo?")}</b></p></div>`;
    const c = el("div", "chips");
    [["Same group", "Mismo grupo"], ["Different groups", "Grupos distintos"]].forEach((t, i) => {
      const x = el("button", "", P(t)); x.type = "button"; x.setAttribute("aria-pressed", groups[k] === i);
      x.addEventListener("click", () => { groups[k] = i; store.set("regroup", groups); [...c.children].forEach(y => y.setAttribute("aria-pressed", y === x)); popIt(c); paintAgain(); });
      c.append(x);
    });
    clue.firstChild.append(c);
  });
});
wrap.append(first);

/* ---------------------------------------------------------------- stations */
LESSONS.forEach((lesson, i) => {
  const s = el("section", "case"); s.id = lesson.id; wrap.append(s);
  buildLesson(s, lesson, i + 1, store, () => paintProgress());
});

/* ---------------------------------------------------------------- the final comparison */
const again = section("again", L("Check back", "Vuelve atrás"), L("Back to the two shadows", "Vuelta a las dos sombras"),
  L("You now have breathing, skeletons, milk, family trees and drag. Read your first idea, then finish the sentence below.", "Ya tienes respiración, esqueletos, leche, árboles familiares y resistencia. Lee tu primera idea y termina la frase."));
const was = el("div", "box"), now = el("textarea"), againFb = el("div"); againFb.setAttribute("aria-live", "polite");
now.rows = 3; now.value = store.get("finalIdea", ""); now.setAttribute("aria-label", L("What I think now", "Lo que pienso ahora"));
now.placeholder = L("I first thought... The evidence that changed (or supported) my mind was... Their similar shape is because...", "Al principio pensaba... La prueba que me hizo cambiar (o confirmarlo) fue... Su forma parecida se debe a...");
now.addEventListener("input", () => store.set("finalIdea", now.value));
function paintAgain() {
  const i = store.get("idea", {}), r = store.get("regroup", {});
  const names = { breathe: ["breathing", "respiración"], support: ["skeleton", "esqueleto"], young: ["young", "crías"] };
  was.textContent = "";
  was.append(el("b", "", L("My first idea", "Mi primera idea")), Object.assign(el("p"), { textContent: i.why || L("(nothing written yet)", "(todavía nada escrito)") }),
    el("p", "caption", Object.keys(r).map(k => `${P(names[k])}: ${r[k] ? L("different groups", "grupos distintos") : L("same group", "mismo grupo")}`).join(" · ")));
}
const againRow = el("div", "row");
againRow.append(btn(L("Check my reasoning", "Revisar mi razonamiento"), () => {
  const t = now.value.toLowerCase();
  const found = [[/milk|leche|mama/, L("milk", "leche")], [/lung|gill|pulm|branq/, L("breathing", "respiración")], [/drag|converg|resist|shape|forma/, L("why the shapes match", "por qué se parecen")]];
  const missing = found.filter(([re]) => !re.test(t)).map(x => x[1]);
  if (t.trim().length < 40) return (againFb.innerHTML = `<div class="fb no">${L("Write two or three sentences first.", "Escribe antes dos o tres frases.")}</div>`);
  againFb.innerHTML = missing.length ? `<div class="fb no">${L("Good start. Could you also use", "Buen comienzo. ¿Podrías usar también")}: ${missing.join(", ")}?</div>` : `<div class="fb ok">${L("Strong. Milk and breathing show they belong to different groups; the matching shape came separately, because both move through water and a tapered body lowers drag.", "Muy bien. La leche y la respiración muestran que son de grupos distintos; la forma parecida surgió por separado, porque ambos se mueven en el agua y un cuerpo ahusado reduce la resistencia.")}</div>`;
  popIt(againFb);
}));
again.append(was, now, againRow, againFb); wrap.append(again); paintAgain();

/* ---------------------------------------------------------------- game */
const game = section("game", L("Bonus game", "Juego extra"), L("Echo Foundry", "La fragua del eco"),
  L("Tune thin paper roofs by sound and ripple until a whole harbour plays together.", "Afina finos tejados de papel con sonido y ondas hasta que todo el puerto toque a la vez."));
wrap.append(game);
const gameHost = el("div"); game.append(gameHost);
mountGame(gameHost, store, () => paintProgress());

/* ---------------------------------------------------------------- long answers */
const writing = section("writing", L("Long answers", "Respuestas largas"), L("Build a full explanation", "Construye una explicación completa"),
  L("Five new cases. Five moves: claim, evidence, mechanism, limit and next test. Start with all the prompts; on your second try use short ones, then a blank page.", "Cinco casos nuevos. Cinco pasos: afirmación, prueba, mecanismo, límite y siguiente prueba. Empieza con todas las guías; en el segundo intento usa guías cortas y luego la página en blanco."));
wrap.append(writing);
const labels = [["My claim", "Mi afirmación"], ["The evidence", "La prueba"], ["The mechanism", "El mecanismo"], ["One limit", "Un límite"], ["The next test", "La siguiente prueba"]];
const F = (...a) => a;
const TASKS = [
  { id: "label", title: ["The museum label", "La etiqueta del museo"], context: ["A museum label reads: “Bats are birds, because they fly.” Rewrite the science for the curator, and explain why both kinds of animal can fly.", "Una etiqueta de museo dice: «Los murciélagos son aves porque vuelan». Corrige la ciencia para la conservadora y explica por qué los dos tipos de animales vuelan."],
    frames: F(["The label is wrong because bats are...", "La etiqueta se equivoca porque los murciélagos son..."], ["Evidence from feeding, body covering or bones is...", "La prueba por alimentación, cubierta o huesos es..."], ["Flying in two groups can be explained by...", "El vuelo en dos grupos se explica porque..."], ["Flying alone cannot show...", "Volar por sí solo no demuestra..."], ["To check the family link I would compare...", "Para comprobar el parentesco compararía..."]),
    model: ["Bats are mammals, not birds. Mothers feed pups on milk and the body has fur, not feathers. Both have wings built from forelimb bones, inherited from a distant vertebrate ancestor, but flight itself arose separately: bats stretch skin between long fingers, birds use feathers. Flying alone cannot show kinship. I would compare the wing bones and DNA of a bat, a bird and another mammal.", "Los murciélagos son mamíferos, no aves. Las madres alimentan a las crías con leche y tienen pelo, no plumas. Ambos tienen alas hechas con huesos de la extremidad delantera, heredados de un antepasado vertebrado lejano, pero el vuelo surgió por separado: el murciélago tensa piel entre dedos largos y el ave usa plumas. Volar no demuestra parentesco. Compararía los huesos y el ADN de un murciélago, un ave y otro mamífero."] },
  { id: "newkey", title: ["The incomplete key", "La clave incompleta"], context: ["A key asks 1) Backbone? no: starfish. 2) Gills? yes: trout; no: otter. A seahorse is then found in the net.", "Una clave pregunta 1) ¿Columna? no: estrella de mar. 2) ¿Branquias? sí: trucha; no: nutria. Después aparece en la red un caballito de mar."],
    frames: F(["The key names the seahorse as... which is...", "La clave llama al caballito... y eso es..."], ["The seahorse has...", "El caballito de mar tiene..."], ["A two-way split works when...", "Una división en dos funciona cuando..."], ["My repaired key only covers...", "Mi clave reparada solo cubre..."], ["To test it I would ask someone to...", "Para probarla pediría a alguien que..."]),
    model: ["The key calls the seahorse a trout, which is wrong. It has a backbone and gills, and also an upright body with a curled, gripping tail. I add question 3 after gills: curled gripping tail? yes, seahorse; no, trout. Each step now has two paths that cover every case. It still only works for these four animals. I would give it to a classmate with pictures and see that everyone reaches the same names.", "La clave llama trucha al caballito de mar y es un error. Tiene columna y branquias, y además cuerpo erguido y cola enroscada que agarra. Añado la pregunta 3 tras las branquias: ¿cola enroscada que agarra? sí, caballito; no, trucha. Cada paso tiene ahora dos caminos que cubren todo. Aún así solo sirve para estos cuatro. Se la daría con fotos a un compañero para ver si todos llegan a los mismos nombres."] },
  { id: "budget", title: ["The drying rock", "La roca que se seca"], context: ["Your shore animal has enhanced feeding and care, with basic grip and shell (12 units). A new site is calm but dries out at every low tide. In trials, basic shell survives 4 tides of 10; enhanced shell survives 8.", "Tu animal de costa tiene comida y cuidado mejorados, y agarre y concha básicos (12 unidades). El nuevo sitio es tranquilo pero se seca en cada marea baja. En las pruebas, la concha básica sobrevive 4 mareas de 10 y la mejorada 8."],
    frames: F(["I would move units from... to...", "Pasaría unidades de... a..."], ["The gain is ... tides in ten.", "La ganancia es de ... mareas de diez."], ["A better-fitting shell helps because...", "Una concha más ajustada ayuda porque..."], ["The trade-off is...", "La compensación es..."], ["I would keep ... the same and repeat...", "Mantendría igual ... y repetiría..."]),
    model: ["I would move two units from care to shell, keeping the total at 12. Survival rises from 4 to 8 tides in ten, a gain of 4. A close-fitting shell keeps water in and slows drying. The price is less care for offspring, so fewer young may survive. In calm water extra grip would add little. I would keep the other traits and the tide times fixed and repeat the trial several times.", "Pasaría dos unidades de cuidado a concha, sin pasar de 12. Sobrevive de 4 a 8 mareas de diez: gana 4. Una concha ajustada guarda el agua y frena la desecación. El precio es menos cuidado, así que quizá sobrevivan menos crías. En calma, más agarre aportaría poco. Mantendría iguales los demás rasgos y los tiempos de marea y repetiría la prueba varias veces."] },
  { id: "snails", title: ["Striped snails and thrushes", "Caracoles rayados y zorzales"], context: ["In long grass, thrushes find plain snails more easily than striped ones. Of every 100 snails, 30 are striped at first, 48 five generations later and 66 after ten. Stripes are inherited.", "En hierba alta, los zorzales encuentran antes a los caracoles lisos que a los rayados. De cada 100, al principio 30 son rayados, cinco generaciones después 48 y tras diez 66. Las rayas se heredan."],
    frames: F(["Striped snails became more common because...", "Los caracoles rayados se hicieron más comunes porque..."], ["The share rose from ... to ... to ...", "La proporción pasó de ... a ... y a ..."], ["Variation, inheritance, survival and reproduction: ...", "Variación, herencia, supervivencia y reproducción: ..."], ["These counts cannot show...", "Estos recuentos no muestran..."], ["I would test it by...", "Lo comprobaría..."]),
    model: ["Striped snails became more common through natural selection. The share rose from 30 to 48 to 66 of 100. Snails already varied, stripes pass to offspring, striped ones were eaten less in long grass, so they left more young. No snail grew stripes because it needed them. The counts alone do not prove thrushes caused it. I would count matched patches with and without thrushes.", "Los rayados se hicieron más comunes por selección natural. La proporción pasó de 30 a 48 y a 66 de 100. Los caracoles ya variaban, las rayas se heredan, los rayados eran menos comidos en hierba alta y dejaron más crías. Ningún caracol sacó rayas porque las necesitara. Los recuentos solos no prueban que fueran los zorzales. Compararía parcelas iguales con y sin zorzales."] },
  { id: "bottle", title: ["The grip sleeve", "La funda antideslizante"], context: ["A bottle sleeve copies fine gecko-like hairs. Coins held before it slips: smooth sleeve 4, 5, 4; textured sleeve dry 9, 8, 9; textured sleeve dusted with flour 5, 4, 5.", "Una funda de botella copia pelillos como los del geco. Monedas antes de resbalar: funda lisa 4, 5, 4; funda con textura seca 9, 8, 9; con harina 5, 4, 5."],
    frames: F(["My verdict on the design is...", "Mi veredicto sobre el diseño es..."], ["The medians are ..., ... and ...", "Las medianas son ..., ... y ..."], ["The texture works by... and dust...", "La textura funciona porque... y el polvo..."], ["This test cannot tell...", "Esta prueba no dice..."], ["Next I would...", "Después..."]),
    model: ["The texture helps when clean and dry but not when dusty. Medians are 4 smooth, 9 textured and 5 dusty, so the clean gain is 5 coins and dust removes 4 of them. Fine hairs make close contact with the surface; powder gets between them. Three trials on one surface cannot tell how long the sleeve lasts. I would wipe or wash it and test again with fresh, matched trials.", "La textura ayuda limpia y seca, pero no con polvo. Las medianas son 4 lisa, 9 con textura y 5 con harina: la mejora limpia es de 5 monedas y el polvo quita 4. Los pelillos hacen contacto muy cercano y el polvo se mete entre medias. Tres pruebas en una superficie no dicen cuánto dura. La limpiaría o lavaría y probaría de nuevo con pruebas iguales."] }
];
TASKS.forEach(t => writing.append(writingTask(Object.assign(t, { labels }), store, () => { toast(L("Strong draft.", "Buen borrador.")); paintProgress(); })));

/* ---------------------------------------------------------------- practice */
const prac = section("practice", L("Mixed practice", "Práctica mezclada"), L("20 questions from a bank of 100", "20 preguntas de un banco de 100"),
  L("Every set draws from all six stations, with the answers in a new order. Your set is saved if you leave or change language.", "Cada tanda sale de las seis estaciones, con las respuestas en otro orden. La tanda se guarda si sales o cambias de idioma."));
wrap.append(prac);
const pracHost = el("div"); prac.append(pracHost);
practice(pracHost, BANK, store, LESSONS.map(l => l.title), () => {}, { quota: [3, 4, 3, 4, 3, 3], back: ["Go back to the station", "Volver a la estación"], weak: ["Now you know where to look. Revisit these stations, then draw a new set.", "Ya sabes dónde mirar. Repasa estas estaciones y saca otra tanda."] });

/* ---------------------------------------------------------------- booklet + credits */
const bk = section("booklet", L("Take it with you", "Llévalo contigo"), L("The revision booklet", "El cuadernillo de repaso"),
  L("Illustrated explanations, worked examples, tables, practice space and new self-checks, ready to print.", "Explicaciones ilustradas, ejemplos resueltos, tablas, espacio para practicar y nuevas comprobaciones, listo para imprimir."));
const links = el("div", "row");
const a1 = el("a", "b", es ? "Descargar el cuadernillo (PDF, español)" : "Download the booklet (PDF, English)"); a1.href = es ? "Biodiversity-Revision-Booklet-ES.pdf" : "Biodiversity-Revision-Booklet-EN.pdf"; a1.setAttribute("download", "");
const a2 = el("a", "b b--ghost", es ? "Versión en inglés" : "Spanish version"); a2.href = es ? "Biodiversity-Revision-Booklet-EN.pdf" : "Biodiversity-Revision-Booklet-ES.pdf"; a2.setAttribute("download", "");
links.append(a1, a2); bk.append(links);
bk.append(el("h3", "", L("Photo credits", "Créditos de las fotos")), el("ul", "", Object.keys(PHOTOS).map(k => `<li class="caption">${credit(k)}</li>`).join("")),
  el("p", "caption", L("Photos were resized. 3D models and animations are simplified and drawn for this page. All numbers in investigations are invented for practice.", "Las fotos se han redimensionado. Los modelos 3D y animaciones son simplificados y creados para esta página. Los datos de las investigaciones son inventados para practicar.")));
const rr = el("div", "row");
rr.append(btn(L("Clear my saved progress", "Borrar mi progreso guardado"), () => { if (confirm(L("This deletes all your progress on this page. Continue?", "Esto borra todo tu progreso en esta página. ¿Continuar?"))) store.clear(); }, "b--ghost"));
bk.append(rr);
wrap.append(bk);
app.append(el("footer", "site-foot", `<div class="wrap">Discovery Lab · ${L("Your progress stays on this device; nothing is sent anywhere.", "Tu progreso se queda en este dispositivo; no se envía nada.")}</div>`));

/* ---------------------------------------------------------------- 3D, map tracking, help */
if (!heroScene(scene)) scene.classList.add("stage3d--none");
swim = swimScene(swimHost); if (!swim) swimHost.classList.add("stage3d--none");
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
