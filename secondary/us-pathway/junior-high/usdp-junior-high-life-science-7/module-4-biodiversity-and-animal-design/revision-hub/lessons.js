/* The six stations of the Biodiversity Revision Hub: watch, worked example, guided attempt, then on your own. Strings are [English, Spanish]. */
import { L, P, el, btn, shake, popIt, reduced, questionSet, words, calcToggle, steps } from "../../../../../../engine/hub/hub.js?v=4";
import { Q, N, say, box, sim, table, chips, slider, photo, sorter, spotPhoto, ordering, canvas, loop } from "./kit.js?v=1";
import { moveScene, shoreScene, limbScene, bridgeScene, BONES } from "./labs3d.js?v=1";

const TAG = ["Station", "Estación"];
const view3d = (host, en, es) => { const v = el("div", "stage3d"); v.setAttribute("role", "img"); v.setAttribute("aria-label", L(en, es)); host.append(v); host.append(el("p", "caption", L("Drag to look around (arrow keys work too).", "Arrastra para mirar alrededor (también con las flechas)."))); return v; };
const two = host => { const g = el("div", "grid2"), a = el("div"), c = el("div"); g.append(a, c); host.append(g); return [a, c]; };
const live = host => { const d = el("div"); d.setAttribute("aria-live", "polite"); host.append(d); return d; };

/* ============================================================ 1 OBSERVE AND GROUP */
const CARDS = [
  { n: ["Shark", "Tiburón"], ico: "shark", move: 0, back: 0, milk: 1, facts: ["Swims. Backbone of cartilage. Gills. No milk.", "Nada. Columna de cartílago. Branquias. Sin leche."] },
  { n: ["Bat", "Murciélago"], ico: "bat", move: 1, back: 0, milk: 0, facts: ["Flies. Bony backbone. Lungs. Nurses pups.", "Vuela. Columna de hueso. Pulmones. Amamanta."] },
  { n: ["Dolphin", "Delfín"], ico: "dolphin", move: 0, back: 0, milk: 0, facts: ["Swims. Bony backbone. Lungs. Nurses calves.", "Nada. Columna de hueso. Pulmones. Amamanta."] },
  { n: ["Crab", "Cangrejo"], ico: "crab", move: 2, back: 1, milk: 1, facts: ["Walks. No backbone, armour outside. Gills. No milk.", "Camina. Sin columna, armadura externa. Branquias. Sin leche."] }
];
const ICON = {
  shark: '<path d="M4 38 Q30 20 62 28 L70 8 L78 30 Q100 32 112 40 Q92 52 62 50 L48 62 L46 49 Q24 48 14 42 L2 58 L6 40 L0 22Z" fill="#8fa6b8"/><circle cx="96" cy="37" r="2.6" fill="#0b1218"/><path d="M78 34v12M72 34v13M66 35v13" stroke="#3b4d5c" stroke-width="2"/>',
  dolphin: '<path d="M8 44 Q30 18 64 24 L68 8 Q76 18 80 27 Q96 30 100 36 L116 40 L99 45 Q86 56 58 52 L46 64 L46 50 Q28 48 18 46 L4 58 L8 44 L2 34Z" fill="#6fb3e0"/><circle cx="92" cy="36" r="2.6" fill="#0b1218"/>',
  bat: '<path d="M60 30 Q40 6 4 14 Q18 22 14 38 Q28 30 34 46 Q44 34 54 46 L60 54 L66 46 Q76 34 86 46 Q92 30 106 38 Q102 22 116 14 Q80 6 60 30Z" fill="#b98ac4"/><path d="M52 26l3-12 5 10 5-10 3 12" fill="#b98ac4"/><circle cx="56" cy="30" r="2" fill="#0b1218"/><circle cx="64" cy="30" r="2" fill="#0b1218"/>',
  crab: '<ellipse cx="60" cy="38" rx="28" ry="18" fill="#e4704a"/><path d="M36 44l-22 14M40 50l-14 16M84 44l22 14M80 50l14 16M35 34l-22 2M85 34l22 2" stroke="#e4704a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M38 28 Q16 28 18 8 L28 18 L34 6 Q46 12 44 26 M82 28 Q104 28 102 8 L92 18 L86 6 Q74 12 76 26" fill="#f08a63"/><circle cx="52" cy="26" r="3" fill="#0b1218"/><circle cx="68" cy="26" r="3" fill="#0b1218"/>'
};
export const icon = (k, w = 120) => `<svg viewBox="0 0 120 70" width="${w}" aria-hidden="true" style="max-width:100%;height:auto">${ICON[k]}</svg>`;
const RULES = [
  { n: ["How they move", "Cómo se mueven"], key: "move", groups: [["Swim", "Nadan"], ["Fly", "Vuelan"], ["Walk", "Caminan"]], says: ["This puts shark with dolphin. It shows movement. It does not tell you who is related to whom.", "Junta tiburón y delfín. Muestra cómo se mueven. No dice quién es pariente de quién."] },
  { n: ["Backbone", "Columna"], key: "back", groups: [["Vertebrates (backbone)", "Vertebrados (con columna)"], ["Invertebrates (no backbone)", "Invertebrados (sin columna)"]], says: ["Three vertebrates and one invertebrate. Cartilage counts as a backbone too.", "Tres vertebrados y un invertebrado. La columna de cartílago también cuenta."] },
  { n: ["Milk for young", "Leche para las crías"], key: "milk", groups: [["Mammals (make milk)", "Mamíferos (producen leche)"], ["No milk", "Sin leche"]], says: ["Bat with dolphin! This clue tells far more about their relationship than flying or swimming does.", "¡Murciélago con delfín! Esta pista dice mucho más sobre su parentesco que volar o nadar."] }
];
function regroup(host, done) {
  const out = el("div"), seen = new Set();
  const draw = i => {
    const r = RULES[i]; seen.add(i);
    out.innerHTML = `<div class="bins">${r.groups.map((g, k) => `<div class="bin"><b>${P(g)}</b>${CARDS.filter(c => c[r.key] === k).map(c => `<div class="animal">${icon(c.ico, 110)}<span>${P(c.n)}</span><small>${P(c.facts)}</small></div>`).join("")}</div>`).join("")}</div><div class="box box--key">${P(r.says)}</div>`;
    popIt(out); if (seen.size === 3) done && done();
  };
  host.append(el("p", "", `<b>${L("Regroup the same four animals. Try all three rules.", "Reagrupa los mismos cuatro animales. Prueba las tres reglas.")}</b>`));
  chips(host, RULES.map(r => r.n), draw); host.append(out); draw(0);
}
const l1 = {
  id: "l1", tag: TAG, title: ["Two swimmers, two stories", "Dos nadadores, dos historias"], skill: ["Observing and grouping", "Observar y agrupar"],
  goal: ["Use breathing, skeleton and milk to group animals, and keep what you see apart from what you think.", "Agrupa animales según respiración, esqueleto y leche, y separa lo que ves de lo que piensas."],
  steps: [
    (h, done) => {
      say(h, "<b>Biodiversity</b> means the variety of life: differences within a species, differences between species and the variety of places they live. Even one rocky shore has animals that swim, crawl or stay fixed to one spot.", "<b>Biodiversidad</b> es la variedad de la vida: diferencias dentro de una especie, entre especies y en los lugares donde viven. Una sola costa rocosa ya tiene animales que nadan, se arrastran o viven fijos.");
      say(h, "Cells use oxygen to release energy from food (<b>aerobic respiration</b>). A <b>shark</b> moves water across its <b>gills</b>: dissolved oxygen passes into the blood and the water leaves through a row of openings. It does not split water. A <b>dolphin</b> holds its breath, opens its <b>blowhole</b> at the surface and fills its <b>lungs</b>. The blowhole closes before a dive.", "Las células usan oxígeno para liberar energía del alimento (<b>respiración aerobia</b>). Un <b>tiburón</b> hace pasar agua por sus <b>branquias</b>: el oxígeno disuelto pasa a la sangre y el agua sale por una fila de aberturas. No rompe el agua. Un <b>delfín</b> aguanta la respiración, abre su <b>espiráculo</b> en la superficie y llena sus <b>pulmones</b>. El espiráculo se cierra antes de bucear.");
      const [a, c] = two(h); photo(a, "gills", ["Gill slits on the side of a shark", "Hendiduras branquiales en el costado de un tiburón"]); photo(c, "dolphin", ["A dolphin at the surface", "Un delfín en la superficie"]);
      say(h, "A <b>backbone</b> is a series of supports along the back. A shark's skeleton is mainly <b>cartilage</b>, firm and flexible, like the top of your ear. A dolphin's is bone. Both are <b>vertebrates</b>. A crab has a hard coat but no backbone: like an octopus, it is an <b>invertebrate</b>.", "La <b>columna vertebral</b> es una serie de soportes a lo largo del lomo. El esqueleto del tiburón es sobre todo de <b>cartílago</b>, firme y flexible, como la parte alta de tu oreja. El del delfín es de hueso. Ambos son <b>vertebrados</b>. El cangrejo tiene una cubierta dura pero no columna: como el pulpo, es un <b>invertebrado</b>.");
      say(h, "<b>Mammal</b> mothers make <b>milk</b> for their young. Bats nurse pups and dolphins nurse calves. Some sharks also give birth to live young, so “born alive” is not enough. All mammals are vertebrates, but only some vertebrates are mammals.", "Las madres <b>mamíferas</b> producen <b>leche</b> para sus crías. Los murciélagos y los delfines amamantan. Algunos tiburones también paren crías vivas, así que «nacer vivo» no basta. Todos los mamíferos son vertebrados, pero solo algunos vertebrados son mamíferos.");
      words(h, [["biodiversity", "biodiversidad", "the variety of life", "la variedad de la vida"], ["vertebrate", "vertebrado", "an animal with a backbone", "animal con columna"], ["invertebrate", "invertebrado", "an animal without a backbone", "animal sin columna"], ["cartilage", "cartílago", "firm, flexible support tissue", "tejido de soporte firme y flexible"], ["mammal", "mamífero", "a vertebrate whose mothers make milk", "vertebrado cuyas madres producen leche"]]);
      done();
    },
    (h, done) => {
      regroup(h, done);
      box(h, "", "<b>Every rule answers a different question.</b> “Hard on the outside” separates the crab from both swimmers. “Has a skeleton” would keep the crab with them, because its skeleton is on the outside.", "<b>Cada regla responde a una pregunta distinta.</b> «Duro por fuera» separa el cangrejo de los dos nadadores. «Tiene esqueleto» lo mantendría con ellos, porque su esqueleto es externo.");
    },
    (h, done) => {
      say(h, "Start a field notebook. Put each note in <b>I see</b> (an observation) or <b>I think</b> (an inference).", "Abre un cuaderno de campo. Pon cada nota en <b>Veo</b> (observación) o <b>Pienso</b> (suposición).");
      sorter(h, [
        [["The body tapers to a point at the front", "El cuerpo se estrecha en punta por delante"], 0, ["An outline can be observed.", "Un contorno se observa."]],
        [["These two are close family", "Estos dos son parientes cercanos"], 1, ["Family is a conclusion that needs evidence.", "El parentesco es una conclusión que necesita pruebas."]],
        [["A curved fin breaks the surface", "Una aleta curva asoma en la superficie"], 0, ["You can see it.", "Se ve."]],
        [["It is hunting", "Está cazando"], 1, ["That guesses a purpose.", "Eso supone una intención."]],
        [["A puff of spray rises from its head", "Sale un chorro de vapor de su cabeza"], 0, ["You can see it.", "Se ve."]]
      ], [["I see", "Veo"], ["I think", "Pienso"]]);
      questionSet(h, [
        Q("one", ["A quiz host says a basking shark is a mammal because it is huge. Which reply uses the best evidence?", "Una presentadora dice que el tiburón peregrino es un mamífero porque es enorme. ¿Qué respuesta usa la mejor prueba?"], [["No: it uses gills and its young get no milk", "No: usa branquias y sus crías no reciben leche", true], ["No: it swims far too slowly to be a mammal", "No: nada demasiado despacio para ser mamífero", false], ["Yes: only mammals can ever grow that big", "Sí: solo los mamíferos pueden crecer tanto", false], ["Yes: it feeds near the surface where air is", "Sí: come cerca de la superficie, donde hay aire", false]], ["Size is not a family clue. Breathing and feeding of the young are.", "El tamaño no es una pista de parentesco. La respiración y cómo comen las crías sí."], [["Which clue is about family, not size?", "¿Qué pista trata del parentesco y no del tamaño?"]])
      ], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("multi", ["A card shows a whale. Which clues place it among mammals? Choose all.", "Una ficha muestra una ballena. ¿Qué pistas la sitúan entre los mamíferos? Elige todas."], [["Calves drink their mother's milk", "Las crías maman leche", true], ["It swims", "Nada", false], ["It has a smooth shape", "Tiene forma lisa", false], ["It lives in the ocean", "Vive en el océano", false]], ["Milk is the family clue. Breathing with lungs supports it; swimming and shape do not.", "La leche es la pista de familia. Los pulmones la apoyan; nadar y la forma no."], []),
        Q("tf", ["A shark gets oxygen by splitting water molecules apart.", "El tiburón obtiene oxígeno rompiendo las moléculas de agua."], null, ["It takes oxygen already dissolved in the water.", "Toma el oxígeno que ya está disuelto en el agua."], [], { a: false }),
        Q("one", ["Which group holds more species?", "¿Qué grupo tiene más especies?"], [["Vertebrates", "Vertebrados", true], ["Mammals", "Mamíferos", false], ["Both hold the same", "Los dos igual", false], ["Neither has species", "Ninguno tiene especies", false]], ["Vertebrates include every mammal, plus sharks and other groups.", "Los vertebrados incluyen a todos los mamíferos, además de tiburones y otros grupos."], [])
      ], done);
    }
  ]
};

/* ============================================================ 2 KEYS, CELLS AND VIRUSES */
const VIS = [
  { n: ["Crab", "Cangrejo"], back: false, lungs: false, shell: false },
  { n: ["Dolphin", "Delfín"], back: true, lungs: true, shell: false },
  { n: ["Shark", "Tiburón"], back: true, lungs: false, shell: false },
  { n: ["Sea turtle", "Tortuga marina"], back: true, lungs: true, shell: true }
];
function keyLab(host, done, store) {
  let fixed = false, who = 0;
  const out = el("div"), tried = new Set();
  const draw = () => {
    const v = VIS[who]; tried.add(who);
    const path = []; let name;
    path.push([["Backbone?", "¿Columna?"], v.back]);
    if (!v.back) name = VIS[0].n; else { path.push([["Lungs?", "¿Pulmones?"], v.lungs]); if (!v.lungs) name = VIS[2].n; else if (fixed) { path.push([["Shell?", "¿Caparazón?"], v.shell]); name = v.shell ? VIS[3].n : VIS[1].n; } else name = VIS[1].n; }
    const right = P(name) === P(v.n);
    out.innerHTML = `<ol class="work">${path.map(([q, a]) => `<li><b>${P(q)}</b> ${a ? L("Yes", "Sí") : "No"}</li>`).join("")}</ol><div class="fb ${right ? "ok" : "no"}">${L("The key says", "La clave dice")}: <b>${P(name)}</b>. ${right ? L("Correct.", "Correcto.") : L("Wrong! The guide only covered three animals. Add a split.", "¡Error! La guía solo cubría tres animales. Añade una división.")}</div>`;
    if (!right) { shake(out); const r = el("div", "row"); r.append(btn(L("Repair the key: add “Shell?”", "Reparar la clave: añadir «¿Caparazón?»"), () => { fixed = true; if (store) store.set("repaired", true); draw(); popIt(out); done && done(); }, "b--amber")); out.append(r); }
  };
  host.append(el("p", "", `<b>${L("Send each animal through the key. Then try the unexpected visitor.", "Pasa cada animal por la clave. Después prueba con la visita inesperada.")}</b>`));
  table(host, [["Ask", "Pregunta"], ["Yes", "Sí"], ["No", "No"]], [[["1 Backbone?", "1 ¿Columna?"], ["Go to 2", "Ve a 2"], ["Crab", "Cangrejo"]], [["2 Lungs?", "2 ¿Pulmones?"], ["Dolphin", "Delfín"], ["Shark", "Tiburón"]]], ["Two-way key", "Clave dicotómica"]);
  chips(host, VIS.map(v => v.n), i => { who = i; draw(); }); host.append(out); draw();
}
function zoomLab(host, done) {
  let z = 0; const seen = new Set();
  const out = el("div");
  const LV = [["Organism", "Organismo"], ["Tissue", "Tejido"], ["Cell", "Célula"]];
  const TXT = [["A whole living thing. This leaf belongs to a plant: one organism made of billions of cells.", "Un ser vivo completo. Esta hoja es de una planta: un organismo hecho de miles de millones de células."], ["A tissue: many similar cells working together in one layer of the leaf.", "Un tejido: muchas células parecidas que trabajan juntas en una capa de la hoja."], ["One cell: wall outside the membrane, green chloroplasts and genetic instructions in the nucleus.", "Una célula: pared por fuera de la membrana, cloroplastos verdes e instrucciones genéticas en el núcleo."]];
  const cell = (x, y, w, h, big) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * 0.12}" fill="#1e6b45" stroke="#c9f59a" stroke-width="${big ? 7 : 3}"/><rect x="${x + w * 0.05}" y="${y + h * 0.07}" width="${w * 0.9}" height="${h * 0.86}" rx="${w * 0.1}" fill="none" stroke="#ffe08a" stroke-width="${big ? 3 : 1.4}"/><circle cx="${x + w * 0.68}" cy="${y + h * 0.4}" r="${w * 0.1}" fill="#b98ac4"/>${[[0.22, 0.28], [0.35, 0.7], [0.2, 0.55], [0.6, 0.75], [0.45, 0.3], [0.8, 0.7]].map(([a, c]) => `<ellipse cx="${x + w * a}" cy="${y + h * c}" rx="${w * 0.075}" ry="${h * 0.07}" fill="#7be36b"/>`).join("")}`;
  const draw = () => {
    seen.add(z);
    const art = z === 0 ? '<path d="M40 110 C110 10 270 10 330 100 C270 190 110 200 40 110Z" fill="#3fae5c"/><path d="M40 110H320M110 108L160 55M160 110L225 60M210 110L270 72M110 112L160 165M160 112L225 160M210 112L268 142" stroke="#d8f7a8" stroke-width="3" fill="none"/><rect x="170" y="80" width="42" height="34" fill="none" stroke="#ffc45c" stroke-width="3"/>' : z === 1 ? [0, 1, 2].flatMap(r => [0, 1, 2, 3].map(c => cell(22 + c * 82 + (r % 2) * 10, 14 + r * 66, 78, 62, false))).join("") : cell(60, 15, 240, 190, true);
    out.innerHTML = `<svg viewBox="0 0 360 220" role="img" aria-label="${P(LV[z])}" style="width:100%;max-width:460px;background:#0b1a24;border-radius:16px">${art}</svg><p><b>${P(LV[z])}.</b> ${P(TXT[z])}</p>`;
    if (seen.size === 3) done && done();
  };
  host.append(el("p", "", `<b>${L("Zoom from organism to tissue to cell.", "Acércate del organismo al tejido y a la célula.")}</b>`));
  chips(host, LV, i => { z = i; draw(); }); host.append(out); draw();
}
const l2 = {
  id: "l2", tag: TAG, title: ["Keys, cells and a puzzle", "Claves, células y un enigma"], skill: ["Keys, cells and viruses", "Claves, células y virus"],
  goal: ["Build and repair a two-way key, zoom down to cells and judge the virus puzzle with clear criteria.", "Construye y repara una clave dicotómica, acércate hasta las células y juzga el enigma de los virus con criterios claros."],
  steps: [
    (h, done) => {
      say(h, "A <b>two-way key</b> identifies a specimen with a chain of questions. Each step gives <b>exactly two paths that cover every possibility</b>. Use features two people would agree on: “jointed legs”, not “looks big”. Say which animals the key covers.", "Una <b>clave dicotómica</b> identifica un ejemplar con una cadena de preguntas. Cada paso ofrece <b>exactamente dos caminos que cubren todas las posibilidades</b>. Usa rasgos en los que dos personas coincidan: «patas articuladas», no «parece grande». Di qué animales cubre la clave.");
      say(h, "A <b>cell</b> is a tiny living unit surrounded by a <b>membrane</b> that controls what passes in and out. An <b>amoeba</b> is a whole organism made of one cell. A cheek cell is only part of a person. Cells group into <b>tissues</b>, and tissues build organisms. A <b>microscope</b> makes details look larger.", "Una <b>célula</b> es una unidad viva diminuta rodeada por una <b>membrana</b> que controla lo que entra y sale. Una <b>ameba</b> es un organismo completo de una sola célula. Una célula de la mejilla es solo parte de una persona. Las células forman <b>tejidos</b> y los tejidos forman organismos. El <b>microscopio</b> hace que los detalles se vean mayores.");
      photo(h, "amoeba", ["An amoeba seen through a microscope", "Una ameba vista al microscopio"]);
      table(h, [["Sample", "Muestra"], ["Cells", "Células"], ["Clue", "Pista"]], [[["Amoeba", "Ameba"], ["One", "Una"], ["The whole body is one cell", "Todo el cuerpo es una célula"]], [["Green leaf", "Hoja verde"], ["Many", "Muchas"], ["Cell wall and chloroplasts", "Pared y cloroplastos"]], [["Cheek", "Mejilla"], ["Many", "Muchas"], ["No wall, no chloroplasts", "Sin pared ni cloroplastos"]]], ["Three samples", "Tres muestras"]);
      say(h, "Leaf and cheek cells both carry genetic instructions. Many <b>root cells have no chloroplasts</b> because roots grow in the dark, so one missing feature does not rule out a plant.", "Las células de hoja y de mejilla llevan instrucciones genéticas. Muchas <b>células de raíz no tienen cloroplastos</b> porque crecen a oscuras: un rasgo ausente no descarta una planta.");
      say(h, "A <b>virus</b> has genetic instructions in a protective coat, but <b>no cells</b>. It needs the machinery of a <b>host cell</b> to make more virus particles. Viruses change over generations. Whether they are “alive” depends on the criterion you choose, so <b>state it</b>. Finding genetic material does not prove a virus: cells have it too.", "Un <b>virus</b> tiene instrucciones genéticas dentro de una cubierta, pero <b>no tiene células</b>. Necesita la maquinaria de una <b>célula huésped</b> para hacer más partículas. Los virus cambian con las generaciones. Que estén «vivos» depende del criterio que elijas, así que <b>dilo</b>. Hallar material genético no demuestra que haya un virus: las células también lo tienen.");
      done();
    },
    (h, done, store) => { keyLab(h, () => {}, store); zoomLab(h, done); },
    (h, done) => {
      say(h, "Weigh the evidence. Who does each clue describe?", "Sopesa las pruebas. ¿A quién describe cada pista?");
      sorter(h, [
        [["Is made of a cell", "Está formado por una célula"], 0, ["An amoeba is one cell; a virus has none.", "La ameba es una célula; el virus no tiene ninguna."]],
        [["Carries genetic instructions", "Lleva instrucciones genéticas"], 2, ["Both do.", "Los dos."]],
        [["Needs a host cell to make copies", "Necesita una célula huésped para copiarse"], 1, ["That is a virus.", "Es el virus."]],
        [["Divides to reproduce, using its own machinery", "Se divide usando su propia maquinaria"], 0, ["The amoeba does this.", "Lo hace la ameba."]],
        [["Changes over generations", "Cambia con las generaciones"], 2, ["Both populations change.", "Las dos poblaciones cambian."]]
      ], [["Amoeba", "Ameba"], ["Virus", "Virus"], ["Both", "Los dos"]]);
      questionSet(h, [
        Q("one", ["A reporter finds genetic material and announces a virus. What is the best next observation?", "Una periodista halla material genético y anuncia un virus. ¿Cuál es la mejor siguiente observación?"], [["Check for cells and how copies form", "Comprobar si hay células y cómo se forman copias", true], ["Repeat the same genetic test again", "Repetir la misma prueba genética otra vez", false], ["Count how much liquid was collected", "Medir cuánto líquido se recogió", false], ["Ask what colour the sample was", "Preguntar de qué color era la muestra", false]], ["It could be a cell. Look for structure and how copies are made.", "Podría ser una célula. Hay que ver la estructura y cómo se copia."], [])
      ], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A key asks “Is it large?” Why is that a poor question?", "Una clave pregunta «¿Es grande?». ¿Por qué es mala pregunta?"], [["The answer depends on what you compare with", "La respuesta depende de con qué compares", true], ["Size can never be seen in a picture", "El tamaño nunca se ve en una foto", false], ["Keys may only ask about backbones", "Las claves solo preguntan por la columna", false], ["It has more than two possible animals", "Tiene más de dos animales posibles", false]], ["Use a feature anyone would judge the same way.", "Usa un rasgo que cualquiera juzgue igual."], []),
        Q("one", ["With a backbone and gills instead of lungs, where does the three-animal key lead?", "Con columna y branquias en vez de pulmones, ¿adónde lleva la clave de tres animales?"], [["Shark", "Tiburón", true], ["Dolphin", "Delfín", false], ["Crab", "Cangrejo", false], ["Turtle", "Tortuga", false]], ["Backbone yes → question 2; lungs no → shark.", "Columna sí → pregunta 2; pulmones no → tiburón."], []),
        Q("multi", ["Which are true of both an amoeba and a cheek cell? Choose all.", "¿Qué es cierto tanto de una ameba como de una célula de la mejilla? Elige todo."], [["They have a membrane", "Tienen membrana", true], ["They carry genetic instructions", "Llevan instrucciones genéticas", true], ["Each is a whole organism", "Cada una es un organismo completo", false], ["They have a cell wall", "Tienen pared celular", false]], ["Both are cells with membranes and genes; only the amoeba is a whole organism.", "Ambas son células con membrana y genes; solo la ameba es un organismo completo."], [])
      ], done);
    }
  ]
};

/* ============================================================ 3 STRUCTURE AND SURVIVAL */
function moveLab(host, done) {
  const [a, c] = two(host);
  const view = view3d(a, "A crab walking with jointed legs, or an octopus arm reaching for a shell. The tape button blocks the joints or the suckers.", "Un cangrejo que camina con patas articuladas, o un brazo de pulpo que alcanza una presa. El botón de cinta bloquea articulaciones o ventosas.");
  const S = moveScene(view);
  let who = "crab", blocked = false; const seen = new Set();
  const out = el("div"); out.setAttribute("aria-live", "polite");
  const TXT = { crab: [["Muscles pull on hard sections. At each joint one section rotates against the next, like a door on its hinge.", "Los músculos tiran de piezas duras. En cada articulación una pieza gira contra la otra, como una puerta en su bisagra."], ["Joints taped: the leg swings from the hip but cannot bend. A continuous rigid tube would walk very badly.", "Articulaciones tapadas: la pata se balancea desde la cadera pero no se dobla. Un tubo rígido continuo caminaría muy mal."]], octo: [["No bones: groups of muscles work against each other to bend and lengthen the arm. Suckers then hold the prey.", "Sin huesos: grupos de músculos trabajan unos contra otros para doblar y alargar el brazo. Después las ventosas sujetan la presa."], ["Suckers taped: the arm still reaches, but the prey slips away. Reaching and gripping are different jobs.", "Ventosas tapadas: el brazo aún alcanza, pero la presa se escapa. Alcanzar y agarrar son tareas distintas."]] };
  const paint = () => { out.innerHTML = `<div class="box ${blocked ? "" : "box--key"}">${P(TXT[who][+blocked])}</div>`; seen.add(who + blocked); tape.textContent = blocked ? L("Remove the tape", "Quitar la cinta") : who === "crab" ? L("Tape the joints", "Tapar las articulaciones") : L("Tape the suckers", "Tapar las ventosas"); if (seen.size === 4) done && done(); };
  chips(c, [["Crab", "Cangrejo"], ["Octopus", "Pulpo"]], i => { who = i ? "octo" : "crab"; blocked = false; S && S.show(who); paint(); });
  const tape = btn("", () => { blocked = !blocked; S && S.block(blocked); paint(); }, "b--amber");
  const r = el("div", "row"); r.append(tape); c.append(el("p", "", `<b>${L("Predict first: what will the animal lose if the feature is blocked? Then test all four views.", "Primero predice: ¿qué perderá el animal si se bloquea el rasgo? Después prueba las cuatro vistas.")}</b>`), r, out);
  paint();
}
const l3 = {
  id: "l3", tag: TAG, title: ["Built for the job", "Hechos para su tarea"], skill: ["Structure and survival", "Estructura y supervivencia"],
  goal: ["Link each structure to what it does, and predict what an animal loses when it is blocked.", "Relaciona cada estructura con su función y predice qué pierde un animal cuando se bloquea."],
  steps: [
    (h, done) => {
      say(h, "An <b>exoskeleton</b> is a supporting layer on the <b>outside</b>. A crab's muscles pull on its hard sections and <b>joints</b> let them rotate. A rigid covering cannot stretch, so a growing crab <b>moults</b>: it sheds the old cover. The new one takes time to harden, so <b>just after moulting</b> it hides from predators.", "El <b>exoesqueleto</b> es una capa de soporte por <b>fuera</b>. Los músculos del cangrejo tiran de sus piezas duras y las <b>articulaciones</b> les permiten girar. Una cubierta rígida no se estira, así que al crecer el cangrejo <b>muda</b>: suelta la cubierta vieja. La nueva tarda en endurecerse, y <b>justo tras la muda</b> se esconde de los depredadores.");
      photo(h, "crab", ["A shore crab with jointed legs", "Un cangrejo de orilla con patas articuladas"]);
      say(h, "Three ways to find dinner. An <b>oystercatcher</b> goes to the food and uses its <b>bill</b> to reach inside shellfish. A <b>limpet</b> creeps over rock and <b>scrapes algae</b> with a ribbon of tiny teeth, so its gripping foot has to release as it moves. A <b>mussel</b> stays put, anchored by strong <b>threads</b>, and lets food come: its <b>gills</b> take in oxygen and trap tiny particles. That is <b>filter feeding</b>.", "Tres formas de encontrar comida. El <b>ostrero</b> va hasta ella y usa su <b>pico</b> para llegar al interior de los moluscos. La <b>lapa</b> se arrastra por la roca y <b>raspa algas</b> con una cinta de dientes diminutos, así que su pie debe soltarse al avanzar. El <b>mejillón</b> se queda quieto, anclado con <b>hilos</b> fuertes, y deja que la comida llegue: sus <b>branquias</b> toman oxígeno y atrapan partículas. Es <b>alimentación por filtración</b>.");
      const [a, c] = two(h); photo(a, "oyster", ["An oystercatcher with its long orange bill", "Un ostrero con su largo pico naranja"]); photo(c, "mussel", ["A mussel anchored by many fine threads", "Un mejillón anclado con muchos hilos finos"]);
      say(h, "On a wave-swept coast a <b>low shell</b> meets less moving water and a <b>broad foot</b> grips. When the tide goes out a close-fitting shell <b>slows drying</b>. Every help has a cost: a clamped limpet cannot graze, and a closed mussel gets less food.", "En una costa azotada por olas, una <b>concha baja</b> ofrece menos resistencia y un <b>pie ancho</b> agarra. En marea baja, una concha bien ajustada <b>frena la desecación</b>. Toda ayuda tiene un coste: una lapa pegada no puede pastar y un mejillón cerrado come menos.");
      words(h, [["exoskeleton", "exoesqueleto", "a hard support on the outside", "soporte duro externo"], ["joint", "articulación", "where two sections move against each other", "donde dos piezas se mueven una contra otra"], ["moult", "muda", "shed the old cover to grow", "soltar la cubierta vieja para crecer"], ["sucker", "ventosa", "a cup that holds onto surfaces", "copa que se adhiere a superficies"], ["filter feeding", "filtración", "trapping food from passing water", "atrapar comida del agua que pasa"]]);
      done();
    },
    (h, done) => { moveLab(h, done); 
      h.append(el("h4", "", L("Tap the part on real photographs", "Toca la parte en fotografías reales")), el("p", "", L("For each one, find the part. Then say to yourself what the animal would lose if it were blocked.", "En cada una, busca la parte. Después di qué perdería el animal si se bloqueara.")));
      spotPhoto(h, "crab", ["A shore crab seen from above with its legs spread", "Un cangrejo de orilla visto desde arriba con las patas abiertas"], [{ ask: ["Tap a leg joint.", "Toca una articulación de una pata."], tag: ["joint", "articulación"], why: ["A joint. Blocked, the leg could not bend, so walking would be much harder.", "Una articulación. Bloqueada, la pata no se doblaría y caminar sería mucho más difícil."], hint: ["Look where two hard sections of a leg meet.", "Busca donde se unen dos piezas duras de una pata."], at: [[0.73, 0.49, 0.05], [0.76, 0.59, 0.05], [0.69, 0.73, 0.05], [0.22, 0.48, 0.05], [0.24, 0.6, 0.05], [0.8, 0.55, 0.05], [0.83, 0.64, 0.05], [0.18, 0.66, 0.05], [0.19, 0.52, 0.05], [0.72, 0.36, 0.05]] }]);
      spotPhoto(h, "octopus", ["The underside of an octopus with rows of round suckers", "La parte inferior de un pulpo con filas de ventosas redondas"], [{ ask: ["Tap a sucker.", "Toca una ventosa."], tag: ["sucker", "ventosa"], why: ["A sucker. Blocked, the arm could still reach but slippery prey would get away.", "Una ventosa. Bloqueada, el brazo aún alcanzaría, pero la presa resbaladiza escaparía."], hint: ["They are the round pale cups.", "Son las copas redondas y claras."], at: [[0.78, 0.29, 0.08], [0.9, 0.4, 0.09], [0.8, 0.4, 0.08], [0.71, 0.59, 0.08], [0.82, 0.59, 0.08], [0.6, 0.52, 0.07], [0.35, 0.11, 0.08], [0.07, 0.28, 0.07], [0.68, 0.3, 0.08], [0.31, 0.5, 0.07], [0.6, 0.6, 0.06], [0.13, 0.65, 0.07], [0.9, 0.65, 0.08]] }]);
      spotPhoto(h, "oyster", ["An oystercatcher holding a mussel", "Un ostrero sujetando un mejillón"], [{ ask: ["Tap the tool it feeds with.", "Toca la herramienta con la que come."], tag: ["bill", "pico"], why: ["The bill. Blocked, the bird could not reach the soft food inside the shell.", "El pico. Bloqueado, el ave no llegaría a la comida blanda del interior de la concha."], hint: ["It is long and bright orange.", "Es largo y de color naranja vivo."], at: [[0.64, 0.33, 0.05], [0.68, 0.37, 0.05], [0.61, 0.31, 0.04]] }]);
      spotPhoto(h, "gills", ["The head of a shark seen from the side", "La cabeza de un tiburón vista de lado"], [{ ask: ["Tap where the water leaves after giving up oxygen.", "Toca por dónde sale el agua tras ceder oxígeno."], tag: ["gill slits", "branquias"], why: ["Gill slits. Blocked, the shark could not get enough oxygen for its cells.", "Hendiduras branquiales. Bloqueadas, el tiburón no obtendría oxígeno suficiente para sus células."], hint: ["Look behind the eye for a row of lines.", "Busca detrás del ojo una fila de líneas."], at: [[0.79, 0.34, 0.07], [0.86, 0.33, 0.07], [0.93, 0.3, 0.06]] }]);
    },
    (h, done) => {
      say(h, "Connect each structure with the job it does.", "Une cada estructura con su función.");
      sorter(h, [
        [["A long bill", "Un pico largo"], 0, ["The bird goes to the food and reaches in.", "El ave va hasta la comida y la alcanza."]],
        [["A ribbon of tiny teeth", "Una cinta de dientecillos"], 1, ["It scrapes algae off rock.", "Raspa algas de la roca."]],
        [["Gills that trap particles", "Branquias que atrapan partículas"], 2, ["The water brings the food.", "El agua trae la comida."]],
        [["Suckers on a soft arm", "Ventosas en un brazo blando"], 3, ["They hold prey.", "Sujetan presas."]]
      ], [["Reach into shellfish", "Llegar al interior de moluscos"], ["Scrape algae", "Raspar algas"], ["Filter feed", "Filtrar"], ["Grip prey", "Sujetar presas"]]);
      questionSet(h, [
        Q("one", ["Why would strong permanent threads be a poor design for a limpet?", "¿Por qué unos hilos fuertes permanentes serían un mal diseño para una lapa?"], [["It must move across rock to graze", "Tiene que moverse por la roca para pastar", true], ["Threads cannot be made underwater", "Bajo el agua no se pueden fabricar hilos", false], ["It would then have to breathe air", "Entonces tendría que respirar aire", false], ["Threads would make its shell fall off", "Los hilos harían caer su concha", false]], ["Always connect the feature to the way its owner lives: a grazer needs a grip it can release.", "Une siempre el rasgo con la forma de vida: quien pasta necesita soltarse."], [["What does a limpet do that a mussel does not?", "¿Qué hace la lapa que no hace el mejillón?"]])
      ], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A diver finds a complete, empty crab covering and, close by, a soft crab of the same kind. What is the soft crab likely to do?", "Un buzo encuentra una cubierta de cangrejo vacía y entera y, cerca, un cangrejo blando de la misma especie. ¿Qué hará probablemente ese cangrejo?"], [["Stay hidden while its new cover hardens", "Seguir escondido mientras se endurece la nueva", true], ["Climb back inside the covering it left", "Volver a meterse en la cubierta que dejó", false], ["Walk into the open to find a bigger shell", "Salir al descubierto a buscar otra concha mayor", false], ["Grow bones to replace the lost covering", "Formar huesos que sustituyan la cubierta", false]], ["It has just moulted, so it is poorly protected for now.", "Acaba de mudar y por ahora está poco protegido."], []),
        Q("multi", ["Which of these are invertebrates? Choose all.", "¿Cuáles de estos son invertebrados? Elige todos."], [["Barnacle", "Percebe", true], ["Sea urchin", "Erizo de mar", true], ["Seahorse", "Caballito de mar", false], ["Sea otter", "Nutria marina", false]], ["Hard shells and spines are not backbones.", "Conchas duras y púas no son columnas."], []),
        Q("one", ["A mussel closes at low tide. What is the trade-off?", "Un mejillón se cierra en marea baja. ¿Cuál es la compensación?"], [["Less water lost, but less food arrives", "Pierde menos agua, pero le llega menos comida", true], ["More food arrives, but more water is lost", "Le llega más comida, pero pierde más agua", false], ["It grips less, but it can walk further", "Agarra menos, pero puede andar más", false], ["It dries faster, but breathes more air", "Se seca antes, pero respira más aire", false]], ["Closing protects the soft body and stops fresh water carrying food from passing through.", "Cerrarse protege el cuerpo blando e impide que pase agua nueva con comida."], [])
      ], done);
    }
  ]
};

/* ============================================================ 4 THE SHORE MODEL */
const HOLDS = { calm: { basic: [8, 9, 8], strong: [9, 10, 9] }, rough: { basic: [3, 4, 2], strong: [8, 9, 7] } };
const TRAITS = [["Grip", "Agarre"], ["Shell", "Concha"], ["Feeding", "Alimentación"], ["Care", "Cuidado"]];
function shoreLab(host, done, store) {
  const [a, c] = two(host);
  const view = view3d(a, "A limpet on a rock beside mussels. Waves hit it ten times; it holds or is swept off.", "Una lapa en una roca junto a mejillones. Las olas la golpean diez veces: aguanta o es arrastrada.");
  const S = shoreScene(view);
  const up = [false, false, false, false]; let sea = "rough", seq = 0, timer = 0;
  const rows = (store && store.get("trials", [])) || [];
  const total = () => up.reduce((s, x) => s + (x ? 4 : 2), 0);
  const cost = el("p"), tr = el("div", "chips"), count = el("p", "big"), log = live(c), note = live(c);
  TRAITS.forEach((t, i) => { const b = el("button", "", ""); b.type = "button"; b.addEventListener("click", () => { up[i] = !up[i]; paint(); }); tr.append(b); });
  const paint = () => {
    [...tr.children].forEach((b, i) => { b.textContent = `${P(TRAITS[i])}: ${up[i] ? L("enhanced (4)", "mejorado (4)") : L("basic (2)", "básico (2)")}`; b.setAttribute("aria-pressed", up[i]); });
    cost.innerHTML = `<b>${L("Energy used", "Energía usada")}: ${total()} / 12</b> ${total() > 12 ? `<span class="warn">${L("Over budget. Lower a trait.", "Te pasas. Baja un rasgo.")}</span>` : ""}`;
    S && S.grip(up[0] ? 1 : 0); go.disabled = total() > 12;
  };
  const drawLog = () => {
    log.innerHTML = "";
    if (!rows.length) return;
    table(log, [["Grip", "Agarre"], ["Water", "Agua"], ["Waves", "Olas"], ["Holds of 10", "Agarres de 10"]], rows.slice(-8).map(r => [r.g ? ["strong", "fuerte"] : ["basic", "básico"], r.s === "calm" ? ["calm", "calma"] : ["rough", "brava"], "ABC"[r.q], r.h]), ["Trial log", "Registro de pruebas"]);
    const fair = rows.some(x => x.g && rows.some(y => !y.g && y.s === x.s && y.q === x.q && y.o === x.o));
    if (fair) { if (store) store.set("fair", true); note.innerHTML = `<div class="fb ok">${L("Fair pair logged: same water, same waves, same other traits. Only grip changed, so you can compare the holds.", "Pareja justa registrada: misma agua, mismas olas y mismos rasgos. Solo cambió el agarre, así que puedes comparar.")}</div>`; done && done(); }
  };
  const go = btn(L("Send 10 wave pulses", "Enviar 10 pulsos de ola"), () => {
    clearInterval(timer);
    const g = up[0], h = HOLDS[sea][g ? "strong" : "basic"][seq]; let i = 0, held = 0;
    const order = Array.from({ length: 10 }, (_, k) => (k * 7 + seq * 3) % 10 < h);
    const finish = () => { rows.push({ g, s: sea, q: seq, h, o: up.slice(1).join() }); if (store) store.set("trials", rows.slice(-20)); go.disabled = total() > 12; drawLog(); };
    if (reduced()) { count.textContent = `${h} / 10 ${L("held", "aguantados")}`; return finish(); }
    go.disabled = true;
    timer = setInterval(() => {
      if (!view.isConnected) return clearInterval(timer);
      const ok = order[i]; held += ok; i++; S && S.hit(ok);
      count.textContent = `${L("Pulse", "Pulso")} ${i}/10 · ${held} ${L("held", "aguantados")}`;
      if (i === 10) { clearInterval(timer); finish(); }
    }, 900);
  }, "b--amber");
  c.insertBefore(el("p", "", `<b>${L("Design a shore animal: spend at most 12 energy units. Then test grip fairly.", "Diseña un animal de costa: gasta como máximo 12 unidades. Después prueba el agarre con justicia.")}</b>`), log);
  c.insertBefore(tr, log); c.insertBefore(cost, log);
  const w1 = el("div"); chips(w1, [["Rough water", "Mar brava"], ["Calm water", "Mar en calma"]], i => (sea = i ? "calm" : "rough"));
  chips(w1, [["Waves A", "Olas A"], ["Waves B", "Olas B"], ["Waves C", "Olas C"]], i => (seq = i)); c.insertBefore(w1, log);
  const r = el("div", "row"); r.append(go, btn(L("Clear the log", "Borrar registro"), () => { rows.length = 0; if (store) store.set("trials", []); note.innerHTML = ""; drawLog(); }, "b--ghost")); c.insertBefore(r, log); c.insertBefore(count, log);
  sim(c); paint(); drawLog();
}
function nursery(host, done) {
  const out = el("div"); let size = 0, safe = false; const seen = new Set();
  const draw = () => {
    const n = size ? 6 : 12, u = size ? 2 : 1, live_ = size ? (safe ? 5 : 4) : (safe ? 7 : 3); seen.add(`${size}${safe}`);
    out.innerHTML = `<p><b>${n} ${L("eggs", "huevos")} × ${u} ${L("unit(s)", "unidad(es)")} = ${n * u} ${L("units", "unidades")}.</b> ${L("Survivors", "Supervivientes")}: <b>${live_}</b></p><div class="clutch">${Array.from({ length: n }, (_, i) => `<i class="${i < live_ ? "on" : ""}" style="--s:${size ? 34 : 22}px"></i>`).join("")}</div>`;
    if (seen.size === 4) done && done();
  };
  host.append(el("h4", "", L("A nursery with a cost", "Una guardería con un precio")), el("p", "", L("A parent has 12 energy units. Many small eggs or fewer, better-supplied eggs? Try both in an exposed and a safer nursery.", "Un progenitor tiene 12 unidades. ¿Muchos huevos pequeños o menos huevos bien provistos? Prueba ambos en una guardería expuesta y en otra más segura.")));
  chips(host, [["12 small eggs", "12 huevos pequeños"], ["6 larger eggs", "6 huevos grandes"]], i => { size = i; draw(); });
  chips(host, [["Exposed nursery", "Guardería expuesta"], ["Safer nursery", "Guardería segura"]], i => { safe = !!i; draw(); });
  host.append(out); sim(host); draw();
}
const l4 = {
  id: "l4", tag: TAG, title: ["Twelve units on a wild shore", "Doce unidades en una costa brava"], skill: ["Models and fair trials", "Modelos y pruebas justas"],
  goal: ["Spend an energy budget, run fair wave trials, calculate gains and compare ways of producing young.", "Gasta un presupuesto de energía, haz pruebas justas con olas, calcula mejoras y compara formas de tener crías."],
  steps: [
    (h, done) => {
      say(h, "Real animals need energy to survive and reproduce. A <b>model</b> is a simplification: ours gives a fixed allowance of <b>12 units</b> for grip, shell, feeding and offspring care. A <b>basic</b> level costs 2 and an <b>enhanced</b> level costs 4. Enhancing one thing means less for something else: a <b>trade-off</b>.", "Los animales reales necesitan energía para sobrevivir y reproducirse. Un <b>modelo</b> es una simplificación: el nuestro da un presupuesto fijo de <b>12 unidades</b> para agarre, concha, alimentación y cuidado. Un nivel <b>básico</b> cuesta 2 y uno <b>mejorado</b> 4. Mejorar una cosa deja menos para otra: una <b>compensación</b>.");
      box(h, "box--key", "<b>A fair test changes one thing.</b> To test grip, keep shell, feeding, care and the wave sequence fixed. To test wave strength, keep the design fixed. Change both and you cannot tell which caused the difference. Then repeat with other sequences and report every result.", "<b>Una prueba justa cambia una sola cosa.</b> Para probar el agarre, fija concha, alimentación, cuidado y secuencia de olas. Para probar la fuerza de las olas, fija el diseño. Si cambias ambas, no sabrás cuál causó la diferencia. Repite con otras secuencias e informa de todo.");
      say(h, "<b>Reproduction</b> means producing offspring. Some sharks protect their young in a tough <b>egg case</b> outside the mother; in others the young develop inside and are born alive. Being born alive and being fed milk are separate questions.", "<b>Reproducción</b> es producir descendencia. Algunos tiburones protegen a sus crías en un duro <b>estuche de huevo</b> fuera de la madre; en otros se desarrollan dentro y nacen vivas. Nacer vivo y alimentarse con leche son cuestiones distintas.");
      photo(h, "egg", ["A catshark egg case held to the light, with the young one developing inside", "Un estuche de huevo de pintarroja al trasluz, con la cría desarrollándose dentro"]);
      done();
    },
    (h, done, store) => { shoreLab(h, done, store); },
    (h, done) => {
      nursery(h, () => {});
      calcToggle(h);
      questionSet(h, [
        N(["Basic grip holds 3 of 10 rough pulses and strong grip 8. What is the gain in holds?", "El agarre básico aguanta 3 de 10 pulsos bravos y el fuerte 8. ¿Cuál es la ganancia?"], 5, ["holds", "pulses", "agarres", "pulsos"], ["holds", "agarres"], ["8 − 3 = 5 per ten pulses.", "8 − 3 = 5 por cada diez pulsos."], [["Subtract the basic result.", "Resta el resultado básico."]]),
        N(["Four basic traits are chosen. How many units remain from 12?", "Se eligen cuatro rasgos básicos. ¿Cuántas unidades quedan de 12?"], 4, ["units", "unidades"], ["units", "unidades"], ["4 × 2 = 8, and 12 − 8 = 4.", "4 × 2 = 8, y 12 − 8 = 4."], [["Each basic trait costs 2.", "Cada rasgo básico cuesta 2."]]),
        Q("one", ["Twelve eggs leave 3 survivors. Six larger eggs leave 4. What is the best conclusion?", "Doce huevos dejan 3 supervivientes. Seis huevos grandes dejan 4. ¿Cuál es la mejor conclusión?"], [["In these conditions the smaller clutch did better", "En estas condiciones fue mejor la puesta pequeña", true], ["Fewer eggs must be better in every place", "Menos huevos es mejor en cualquier lugar", false], ["The larger clutch cost twice as much", "La puesta grande costó el doble", false], ["Eggs that start always survive to adults", "Los huevos que empiezan siempre llegan a adultos", false]], ["Both cost 12 units. A safer nursery could change the result.", "Las dos cuestan 12 unidades. Una guardería más segura podría cambiar el resultado."], [])
      ], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["Your design has enhanced feeding and care, and the shore becomes exposed. Which change gives stronger grip within 12 units?", "Tu diseño tiene alimentación y cuidado mejorados y la costa queda expuesta. ¿Qué cambio da más agarre sin pasar de 12?"], [["Move two units from care to grip", "Pasar dos unidades de cuidado a agarre", true], ["Add two units to grip and change nothing", "Sumar dos unidades al agarre sin más", false], ["Enhance shell as well as grip", "Mejorar la concha además del agarre", false], ["Make every trait basic and stop", "Dejar todo básico y parar", false]], ["The total stays at 12: offspring care drops to basic. That is the cost.", "El total sigue en 12: el cuidado baja a básico. Ese es el coste."], []),
        Q("one", ["Your log already has: strong grip, rough water, 8 holds. Which new trial would show what the waves themselves do?", "Tu registro ya tiene: agarre fuerte, mar brava, 8 agarres. ¿Qué prueba nueva mostraría el efecto de las propias olas?"], [["Strong grip again, but in calm water", "Agarre fuerte otra vez, pero en calma", true], ["Basic grip, still in the rough water", "Agarre básico, de nuevo en mar brava", false], ["Basic grip, moved into calm water", "Agarre básico y además en calma", false], ["Strong grip, rough water, new shell", "Agarre fuerte, mar brava y otra concha", false]], ["Only the water changes, so any difference belongs to it.", "Solo cambia el agua, así que la diferencia se debe a ella."], []),
        Q("tf", ["A model can show exactly what a living limpet will do in a storm.", "Un modelo puede mostrar exactamente lo que hará una lapa viva en una tormenta."], null, ["It tests ideas under its own rules.", "Prueba ideas con sus propias reglas."], [], { a: false })
      ], done);
    }
  ]
};

/* ============================================================ 5 FAMILY HISTORY AND CHANGE */
function limbLab(host, done) {
  const view = view3d(host, "A human arm, a bat wing and a dolphin flipper side by side, with matching bones in matching colours.", "Un brazo humano, un ala de murciélago y una aleta de delfín, con los huesos equivalentes del mismo color.");
  view.style.height = "min(72vw, 430px)";
  const S = limbScene(view), seen = new Set(), out = live(host);
  const TXT = [["One long bone next to the body in all three.", "Un hueso largo junto al cuerpo en las tres."], ["Two bones side by side in the arm and flipper. In the bat one is long and the other very thin.", "Dos huesos en paralelo en el brazo y la aleta. En el murciélago uno es largo y otro muy fino."], ["A cluster of small bones before the digits.", "Un grupo de huesecillos antes de los dedos."], ["Five digits: short in your hand, hugely long in the bat, packed inside the flipper.", "Cinco dedos: cortos en tu mano, larguísimos en el murciélago y apretados dentro de la aleta."]];
  chips(host, BONES.map(b => b[1]), i => { seen.add(i); S && S.pick(i); out.innerHTML = `<div class="box box--key">${P(TXT[i])}</div>`; if (seen.size === 4) done && done(); }, -1);
  host.append(el("p", "caption", L("Tap all four bone groups. Models are simplified: the number of small bones is not exact.", "Toca los cuatro grupos de huesos. Son modelos simplificados: el número de huesecillos no es exacto.")));
}
function dnaLab(host) {
  const SEQ = { bat: "ATGCCGTAACGGTTCAGGAC", dolphin: "ATGCCGTTACGGTTCAGCAC", shark: "TTGACGAAGCTGTACTGTAG" };
  const NAMES = { bat: ["Bat", "Murciélago"], dolphin: ["Dolphin", "Delfín"], shark: ["Shark", "Tiburón"] };
  const PAIRS = [["bat", "dolphin"], ["shark", "bat"], ["shark", "dolphin"]];
  const out = el("div", "dna");
  const draw = i => {
    const [x, y] = PAIRS[i]; let n = 0; const diff = [...SEQ[x]].map((ch, k) => { const d = ch !== SEQ[y][k]; if (d) n++; return d; });
    out.innerHTML = [x, y].map(k => `<div><b>${P(NAMES[k])}</b><span>${[...SEQ[k]].map((ch, j) => `<i class="${diff[j] ? "d" : ""}">${ch}</i>`).join("")}</span></div>`).join("") + `<p><b>${n} ${L("differences", "diferencias")}</b></p>`;
  };
  host.append(el("h4", "", L("Line up the DNA", "Alinea el ADN")), el("p", "", L("DNA stores genetic instructions. Compare the same stretch in two animals and count the positions that differ.", "El ADN guarda las instrucciones genéticas. Compara el mismo tramo en dos animales y cuenta las posiciones que difieren.")));
  chips(host, PAIRS.map(([x, y]) => [`${NAMES[x][0]} + ${NAMES[y][0]}`, `${NAMES[x][1]} + ${NAMES[y][1]}`]), draw); host.append(out); draw(0); sim(host);
}
function generations(host, done) {
  let p = 20, g = 1, rough = true, inherit = true;
  const hist = [20], seen = new Set();
  const cv = canvas(host, 640, 230, L("Population of limpets over generations", "Población de lapas a lo largo de las generaciones"));
  const out = live(host);
  const draw = () => {
    const x = cv.getContext("2d"); x.clearRect(0, 0, 640, 230); x.fillStyle = "#0b1a24"; x.fillRect(0, 0, 640, 230);
    for (let i = 0; i < 100; i++) { const cx = 16 + (i % 10) * 20, cy = 18 + Math.floor(i / 10) * 21, strong = (i * 37) % 100 < p; x.beginPath(); x.moveTo(cx - 9, cy + 7); x.lineTo(cx, cy - 8); x.lineTo(cx + 9, cy + 7); x.closePath(); x.fillStyle = strong ? "#ffc45c" : "#6d8aa6"; x.fill(); if (strong) { x.fillStyle = "#2b1a00"; x.fillRect(cx - 2, cy + 1, 4, 4); } }
    x.strokeStyle = "#4a6a86"; x.beginPath(); x.moveTo(250, 12); x.lineTo(250, 200); x.lineTo(625, 200); x.stroke();
    x.strokeStyle = "#ffc45c"; x.lineWidth = 3; x.beginPath(); hist.forEach((v, i) => { const px = 250 + i * 37, py = 200 - v * 1.8; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke(); x.lineWidth = 1;
    x.fillStyle = "#dce9f2"; x.font = "14px sans-serif"; x.fillText("100", 222, 24); x.fillText("0", 236, 204); x.fillText(L("generation", "generación") + " →", 500, 218); x.fillText(L("strong grippers in every 100", "de cada 100, agarre fuerte"), 262, 22);
    out.innerHTML = `<p class="big">${L("Generation", "Generación")} ${g}: <b>${p}</b> / 100 ${L("grip strongly", "agarran fuerte")}</p>`;
  };
  const step = n => {
    for (let k = 0; k < n && g < 10; k++) { const f = p / 100, s = rough ? 0.62 : 0.8, w = rough ? 0.48 : 0.8; p = inherit ? Math.round(100 * f * s / (f * s + (1 - f) * w)) : 20; g++; hist.push(p); }
    draw(); seen.add(`${rough}${inherit}`);
    if (g >= 10) out.insertAdjacentHTML("beforeend", `<div class="box box--key">${!inherit ? L("Grip was not passed on, so even rough waves could not build it up over generations.", "El agarre no se heredaba, así que ni las olas bravas pudieron acumularlo.") : rough ? L("Strong grippers left more offspring, and their inherited feature became more common. No limpet chose it or grew a new foot.", "Las de agarre fuerte dejaron más crías y su rasgo heredado se hizo más común. Ninguna lapa lo eligió ni le creció un pie nuevo.") : L("In calm water grip made no difference to offspring, so the share stayed the same.", "En calma el agarre no cambiaba las crías, así que la proporción no varió.")}</div>`);
    if (seen.has("truetrue") && seen.size >= 2) done && done();
  };
  const reset = () => { p = 20; g = 1; hist.length = 0; hist.push(20); draw(); };
  chips(host, [["Rough shore", "Costa brava"], ["Calm shore", "Costa en calma"]], i => { rough = !i; reset(); });
  chips(host, [["Grip is inherited", "El agarre se hereda"], ["Grip is not inherited", "El agarre no se hereda"]], i => { inherit = !i; reset(); });
  const r = el("div", "row"); r.append(btn(L("Next generation", "Siguiente generación"), () => step(1), "b--amber"), btn(L("Jump to the tenth", "Saltar a la décima"), () => step(9)), btn(L("Start again", "Empezar de nuevo"), reset, "b--ghost")); host.append(r);
  sim(host); draw();
}
const l5 = {
  id: "l5", tag: TAG, title: ["Who shares a family history?", "¿Quién comparte historia familiar?"], skill: ["Ancestry and natural selection", "Parentesco y selección natural"],
  goal: ["Tell shared ancestry from shared shape, read a family tree and DNA, and explain natural selection.", "Distingue parentesco de parecido, lee un árbol familiar y el ADN, y explica la selección natural."],
  steps: [
    (h, done) => {
      say(h, "A bat wing stretches skin over long fingers. A dolphin flipper holds shorter, broader versions of the same bones: <b>upper arm, forearm, wrist and digits</b>. Structures inherited from a common ancestor are <b>homologous</b>, even when they now do different jobs.", "El ala del murciélago tensa piel sobre dedos largos. La aleta del delfín guarda versiones cortas y anchas de los mismos huesos: <b>brazo, antebrazo, muñeca y dedos</b>. Las estructuras heredadas de un antepasado común son <b>homólogas</b>, aunque hoy hagan tareas distintas.");
      photo(h, "bat", ["A bat in flight with the wing spread over its fingers", "Un murciélago en vuelo con el ala extendida sobre sus dedos"]);
      say(h, "A <b>common ancestor</b> is an earlier population from which groups descended. A <b>fork</b> on a tree marks a split. Bats and dolphins share a mammal ancestor more recently than either shares one with a shark. A modern bat did not turn into a dolphin: both lines changed after their split.", "Un <b>antepasado común</b> es una población anterior de la que descienden grupos. Una <b>bifurcación</b> del árbol marca una separación. Murciélagos y delfines comparten un antepasado mamífero más reciente que el que comparten con un tiburón. Un murciélago actual no se convirtió en delfín: las dos líneas cambiaron tras separarse.");
      h.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 360 170" role="img" aria-label="${L("Family tree: the shark line splits off first, then bat and dolphin split from each other", "Árbol: primero se separa la línea del tiburón; después se separan murciélago y delfín")}" style="width:100%;max-width:460px;background:#0b1a24;border-radius:16px"><g stroke="#ffc45c" stroke-width="4" fill="none"><path d="M20 90H80M80 90V35H260M80 90V125H170M170 125V95H260M170 125V150H260"/></g><g fill="#fff" font-size="15"><text x="268" y="40">${L("Shark", "Tiburón")}</text><text x="268" y="100">${L("Dolphin", "Delfín")}</text><text x="268" y="155">${L("Bat", "Murciélago")}</text><text x="92" y="84">${L("vertebrates", "vertebrados")}</text><text x="178" y="118">${L("mammals", "mamíferos")}</text></g></svg>`);
      say(h, "Water resists movement: <b>drag</b>. A smooth, tapered body lowers it. Similar conditions favoured that shape in sharks and dolphins <b>separately</b>: <b>convergent evolution</b>. Bat wings and insect wings are <b>analogous</b> as flight surfaces: same job, separate origin, and insect wings have no finger bones.", "El agua se opone al movimiento: es la <b>resistencia</b>. Un cuerpo liso y ahusado la reduce. Condiciones parecidas favorecieron esa forma en tiburones y delfines <b>por separado</b>: <b>evolución convergente</b>. Las alas de murciélago y de insecto son <b>análogas</b>: misma tarea, origen distinto, y las de insecto no tienen dedos.");
      say(h, "<b>Natural selection</b> needs three things: individuals <b>vary</b>, the difference is <b>inherited</b>, and some variants <b>leave more offspring</b>. Then that feature becomes more common over generations. One limpet trying harder is not the same process.", "La <b>selección natural</b> necesita tres cosas: los individuos <b>varían</b>, la diferencia <b>se hereda</b> y algunas variantes <b>dejan más crías</b>. Así ese rasgo se hace más común con las generaciones. Que una lapa «se esfuerce» no es ese proceso.");
      done();
    },
    (h, done) => { limbLab(h, done); dnaLab(h); },
    (h, done) => {
      generations(h, () => {});
      questionSet(h, [
        Q("multi", ["Which belong to a good explanation of why strong grippers became common? Choose all.", "¿Qué forma parte de una buena explicación de por qué se hizo común el agarre fuerte? Elige todo."], [["Grip varied from the start", "El agarre variaba desde el principio", true], ["The difference was passed to offspring", "La diferencia pasaba a las crías", true], ["Strong grippers left more young", "Las de agarre fuerte dejaron más crías", true], ["Each limpet grew a better foot when it needed one", "A cada lapa le creció un pie mejor cuando lo necesitó", false]], ["Variation, inheritance, then unequal reproduction across generations.", "Variación, herencia y reproducción desigual a lo largo de generaciones."], [["Does need create an inherited feature?", "¿La necesidad crea un rasgo heredado?"]])
      ], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["Which comparison shows shared origin?", "¿Qué comparación muestra un origen común?"], [["Bones of a bat wing and a dolphin flipper", "Huesos del ala de murciélago y la aleta de delfín", true], ["Flight of a bat and flight of a bee", "El vuelo del murciélago y el de una abeja", false], ["Outline of a shark and outline of a dolphin", "El contorno del tiburón y el del delfín", false], ["Speed of a dolphin and speed of a tuna", "La velocidad del delfín y la del atún", false]], ["Look for a matching inner pattern, not a matching job.", "Busca un patrón interno igual, no una tarea igual."], []),
        Q("one", ["Bat and dolphin differ in 2 DNA positions; shark and dolphin in 14. What is the careful conclusion?", "Murciélago y delfín difieren en 2 posiciones de ADN; tiburón y delfín en 14. ¿Cuál es la conclusión prudente?"], [["It supports bat and dolphin being closer relatives", "Apoya que murciélago y delfín son parientes más cercanos", true], ["It proves the exact date when they split", "Demuestra la fecha exacta de su separación", false], ["It shows that dolphins came from bats", "Muestra que los delfines vienen de los murciélagos", false], ["It means sharks have no DNA in common", "Significa que el tiburón no tiene ADN en común", false]], ["Fewer differences suggest a closer match for that region. Compare many regions and the anatomy too.", "Menos diferencias indican mayor cercanía en esa región. Compara muchas regiones y también la anatomía."], []),
        Q("tf", ["Similar body shape is enough to show a recent common ancestor.", "Un cuerpo parecido basta para demostrar un antepasado común reciente."], null, ["Similar pressures can shape unrelated lines the same way.", "Presiones parecidas pueden moldear igual líneas no emparentadas."], [], { a: false })
      ], done);
    }
  ]
};

/* ============================================================ 6 DESIGN BORROWED FROM LIFE */
const COINS = { flat: [2, 3, 2], folded: [7, 6, 8] };
const median = a => [...a].sort((x, y) => x - y)[1];
function bridgeLab(host, done, store) {
  const view = view3d(host, "A strip of paper bridging two stacks of books. Coins are added at the middle until it touches the table.", "Una tira de papel entre dos pilas de libros. Se añaden monedas en el centro hasta que toca la mesa.");
  const S = bridgeScene(view);
  const got = (store && store.get("bridge", { flat: [], folded: [] })) || { flat: [], folded: [] };
  let shape = "flat", load = 0, failed = false;
  const status = el("p", "big"), log = live(host);
  const cap = () => COINS[shape][got[shape].length % 3];
  const paint = () => {
    const c = cap(), sag = failed ? 1.08 : Math.min(0.95, (load / c) * (shape === "folded" ? 0.45 : 0.85));
    S && S.set({ folded: shape === "folded", load, sag, fail: failed });
    status.innerHTML = failed ? `${L("It touched the table. Last load held", "Tocó la mesa. Última carga aguantada")}: <b>${load - 1}</b>` : `${L("Coins on the bridge", "Monedas en el puente")}: <b>${load}</b>`;
    add.disabled = failed || got[shape].length >= 3;
  };
  const drawLog = () => {
    log.innerHTML = "";
    const f = got.flat, r = got.folded;
    table(log, [["Shape", "Forma"], ["Coins held (3 trials)", "Monedas (3 pruebas)"], ["Median", "Mediana"]], [[["Flat", "Plana"], f.join(", ") || "–", f.length === 3 ? median(f) : "–"], [["Folded", "Plegada"], r.join(", ") || "–", r.length === 3 ? median(r) : "–"]], ["Bridge results", "Resultados del puente"]);
    if (f.length === 3 && r.length === 3) { log.append(el("div", "box box--key", L(`Sorted flat: ${[...f].sort((a, b) => a - b)}. Sorted folded: ${[...r].sort((a, b) => a - b)}. Gain in the median: ${median(r)} − ${median(f)} = ${median(r) - median(f)} coins.`, `Plana ordenada: ${[...f].sort((a, b) => a - b)}. Plegada ordenada: ${[...r].sort((a, b) => a - b)}. Mejora de la mediana: ${median(r)} − ${median(f)} = ${median(r) - median(f)} monedas.`))); done && done(); }
  };
  const add = btn(L("Add a coin", "Añadir una moneda"), () => { load++; if (load > cap()) failed = true; paint(); }, "b--amber");
  const fresh = btn(L("Save result and use a fresh sheet", "Guardar y usar una hoja nueva"), () => {
    if (!failed) return (status.innerHTML = L("Keep adding coins until the sheet touches the table.", "Sigue añadiendo monedas hasta que la hoja toque la mesa."));
    if (got[shape].length < 3) got[shape].push(load - 1); if (store) store.set("bridge", got); load = 0; failed = false; paint(); drawLog();
  });
  chips(host, [["Flat sheet (baseline)", "Hoja plana (referencia)"], ["Folded sheet", "Hoja plegada"]], i => { shape = i ? "folded" : "flat"; load = 0; failed = false; paint(); });
  const r = el("div", "row"); r.append(add, fresh, btn(L("Clear results", "Borrar resultados"), () => { got.flat = []; got.folded = []; if (store) store.set("bridge", got); load = 0; failed = false; paint(); drawLog(); }, "b--ghost"));
  host.append(r, status, log); sim(host); paint(); drawLog();
}
const l6 = {
  id: "l6", tag: TAG, title: ["Borrow an idea from life", "Toma una idea de la vida"], skill: ["Biomimicry and testing", "Biomimesis y pruebas"],
  goal: ["Turn a biological feature into a prototype, test it against a baseline, use the median and name a limit.", "Convierte un rasgo biológico en un prototipo, pruébalo frente a una referencia, usa la mediana y di un límite."],
  steps: [
    (h, done) => {
      say(h, "<b>Biomimicry</b> means studying a biological feature, working out <b>how it helps</b> and applying the principle to a human problem. Tiny hairs on <b>gecko toes</b> make close contact with surfaces, so a removable pad might use a fine texture. Dust could get in the way.", "<b>Biomimesis</b> es estudiar un rasgo biológico, entender <b>cómo ayuda</b> y aplicar el principio a un problema humano. Los pelillos de los <b>dedos del geco</b> hacen contacto muy cercano con las superficies, así que una almohadilla reutilizable podría usar una textura fina. El polvo podría estorbar.");
      photo(h, "gecko", ["The underside of a gecko's foot pressed on glass", "La parte inferior de la pata de un geco sobre un cristal"]);
      say(h, "A <b>prototype</b> is an early design built for testing. Raised <b>ribs</b> help a thin shell resist bending. Folding paper along a bridge's span puts some material <b>above and below its middle</b>, which increases stiffness.", "Un <b>prototipo</b> es un primer diseño construido para probarlo. Los <b>nervios</b> en relieve ayudan a una concha fina a no doblarse. Plegar el papel a lo largo del puente pone material <b>por encima y por debajo del centro</b>, lo que aumenta la rigidez.");
      box(h, "box--key", "<b>Fair test:</b> same paper size and material, same gap, same coins in the same place, a fresh sheet every trial. Count the last load held before the paper touches down. Compare with a <b>baseline</b> (the flat sheet) using the <b>median</b>: sort the results and take the middle one.", "<b>Prueba justa:</b> mismo tamaño y tipo de papel, mismo hueco, mismas monedas en el mismo sitio y hoja nueva en cada prueba. Cuenta la última carga aguantada antes de tocar la mesa. Compara con una <b>referencia</b> (la hoja plana) usando la <b>mediana</b>: ordena los resultados y toma el central.");
      say(h, "<b>Name a limit.</b> Paper and shell are different materials. The test is about shape. It does not tell you what real shells are made of or how strong a building would be.", "<b>Di un límite.</b> El papel y la concha son materiales distintos. La prueba trata de la forma. No dice de qué están hechas las conchas ni cuánto aguantaría un edificio.");
      done();
    },
    (h, done, store) => { bridgeLab(h, done, store); },
    (h, done) => {
      ordering(h, ["Put the biomimicry process in order.", "Ordena el proceso de biomimesis."], [["Notice a biological feature", "Observar un rasgo biológico"], ["Work out how it helps", "Entender cómo ayuda"], ["Apply the principle in a prototype", "Aplicar el principio en un prototipo"], ["Test it against a baseline", "Probarlo frente a una referencia"], ["Improve it and name its limits", "Mejorarlo y decir sus límites"]], ["Study, understand, build, test, improve.", "Estudiar, entender, construir, probar y mejorar."]);
      calcToggle(h);
      questionSet(h, [
        N(["What is the median of 7, 6 and 8 coins?", "¿Cuál es la mediana de 7, 6 y 8 monedas?"], 7, ["coins", "monedas"], ["coins", "monedas"], ["Sorted: 6, 7, 8. The middle is 7.", "Ordenados: 6, 7, 8. El central es 7."], [["Sort first.", "Primero ordena."]]),
        Q("one", ["You own only 12 coins, and neither the flat nor the folded bridge gives way. What is the best next step?", "Solo tienes 12 monedas y no cede ni el puente plano ni el plegado. ¿Cuál es el mejor paso siguiente?"], [["Widen the gap for both and test again", "Ensanchar el hueco en los dos y repetir", true], ["Declare the folded bridge the winner", "Declarar ganador al puente plegado", false], ["Widen the gap for the folded one only", "Ensanchar el hueco solo en el plegado", false], ["Write down that both failed at twelve", "Anotar que los dos fallaron en doce", false]], ["Make the test harder in the same way for both.", "Haz la prueba más difícil de la misma forma para ambos."], [])
      ], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("multi", ["A classmate tests flat paper over a 10 cm gap and folded card over a 15 cm gap. What spoils the comparison? Choose all.", "Alguien prueba papel liso en un hueco de 10 cm y cartulina plegada en uno de 15 cm. ¿Qué estropea la comparación? Elige todo."], [["The two materials differ", "Los dos materiales son distintos", true], ["The two gaps differ", "Los dos huecos son distintos", true], ["One shape is folded", "Una forma está plegada", false], ["Both tests use coins", "Las dos pruebas usan monedas", false]], ["The fold is meant to differ. Material and gap must not.", "El pliegue debe cambiar; el material y el hueco, no."], []),
        Q("one", ["Which is a fair limitation of the paper bridge?", "¿Cuál es un límite justo del puente de papel?"], [["Paper does not behave like roofing or shell", "El papel no se comporta como un tejado o una concha", true], ["Coins cannot be counted accurately", "Las monedas no se pueden contar bien", false], ["Folding paper cannot change stiffness", "Plegar el papel no cambia la rigidez", false], ["Medians only work with ten trials", "La mediana solo sirve con diez pruebas", false]], ["The test is about shape, with a model material.", "La prueba trata de la forma, con un material modelo."], [])
      ], done);
    }
  ]
};

export const LESSONS = [l1, l2, l3, l4, l5, l6];
