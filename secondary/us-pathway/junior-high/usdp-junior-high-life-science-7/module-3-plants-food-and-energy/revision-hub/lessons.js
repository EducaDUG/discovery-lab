/* The six lessons of the Plants Revision Hub: watch, worked example, guided attempt, then on your own. Strings are [English, Spanish]. */
import { L, P, el, btn, shake, popIt, reduced, questionSet, steps, words, calcToggle, toast } from "../../../../../../engine/hub/hub.js?v=4";
import { Q, N, say, box, sim, table, chips, slider, dec, photo, sorter, spotPhoto, ordering, loop, canvas } from "./kit.js?v=1";
import { trayScene, plantScene, carbonScene, exchangeScene, greenhouseScene } from "./labs3d.js?v=1";

const TAG = ["Lesson", "Lección"];
const view3d = (host, en, es) => { const v = el("div", "stage3d"); v.setAttribute("aria-label", L(en, es)); host.append(v); host.append(el("p", "caption", L("Drag to look around (arrow keys work too).", "Arrastra para mirar alrededor (también con las flechas)."))); return v; };
const two = host => { const g = el("div", "grid2"), a = el("div"), b = el("div"); g.append(a, b); host.append(g); return [a, b]; };

/* ============================================================ 1 SEEDS, FRESH AND DRY MASS */
function trays(host, done) {
  const [left, right] = two(host);
  const view = view3d(left, "Three seed trays: A wet and warm, B dry and warm, C wet and cold. Roots appear over several days.", "Tres bandejas de semillas: A mojada y templada, B seca y templada, C mojada y fría. Las raíces aparecen con los días.");
  const S = trayScene(view);
  const log = el("div"), seen = {};
  slider(right, L("Days that have passed", "Días transcurridos"), 0, 6, 1, 0, v => v, v => {
    S && S.setDay(v); seen[v] = 1;
    const c = S ? S.count(v) : [v >= 2 ? 12 : 0, 0, v >= 5 ? 9 : 0];
    log.innerHTML = ""; table(log, [["Tray", "Bandeja"], ["Water", "Agua"], ["Temp.", "Temp."], [`Roots by day ${v} (of 12)`, `Raíces el día ${v} (de 12)`]], [["A", ["wet", "mojada"], "22 °C", c[0]], ["B", ["dry", "seca"], "22 °C", c[1]], ["C", ["wet", "mojada"], "8 °C", c[2]]], ["Seed trays", "Bandejas de semillas"]);
    if (v >= 6) done();
  });
  right.append(log); sim(right);
  right.append(el("p", "caption", L("Count a seed only when its first root breaks the coat. All trays have air.", "Cuenta una semilla solo cuando su primera raíz rompe la cubierta. Todas las bandejas tienen aire.")));
}
function balance(host, done) {
  const data = { A: [10, 2], B: [8, 3] };
  const wrap = el("div", "box"); host.append(wrap);
  let leaf = "A", dried = false; const dryOnce = new Set();
  const draw = () => {
    const [fresh, dry] = data[leaf], mass = dried ? dry : fresh;
    out.innerHTML = `<svg class="chart" viewBox="0 0 320 180" role="img" aria-label="${L("A balance holding a leaf", "Una balanza con una hoja")}: ${mass} g" style="max-width:420px"><rect x="70" y="128" width="180" height="42" rx="8" fill="#26384a"/><rect x="100" y="138" width="120" height="24" rx="4" fill="#06141b"/><text x="160" y="156" text-anchor="middle" fill="#5fe3a1" font-size="18" font-weight="700">${mass}.0 g</text><rect x="80" y="112" width="160" height="10" rx="5" fill="#9fb3c4"/><path d="M95 108 C130 ${dried ? 92 : 40} 205 ${dried ? 88 : 36} 232 108 C190 112 140 118 95 108Z" fill="${dried ? "#a8884a" : "#3fbf63"}"/><path d="M100 107 L226 107" stroke="#e8f7c0" stroke-width="2"/>${dried ? "" : [120, 150, 185, 205].map((x, i) => `<circle cx="${x}" cy="${86 - (i % 2) * 12}" r="5" fill="#8fd3ff" opacity=".85"/>`).join("")}</svg><p><b>${L("Leaf", "Hoja")} ${leaf}:</b> ${dried ? L(`dry mass ${dry} g, so it held ${fresh} − ${dry} = ${fresh - dry} g of water.`, `masa seca ${dry} g: contenía ${fresh} − ${dry} = ${fresh - dry} g de agua.`) : L(`fresh mass ${fresh} g (water included).`, `masa fresca ${fresh} g (con el agua).`)}</p>`;
  };
  const out = el("div");
  wrap.append(el("p", "", `<b>${L("Weigh both leaves fresh, then dry each in a warm oven and weigh again.", "Pesa las dos hojas frescas, sécalas en una estufa suave y vuelve a pesar.")}</b>`));
  chips(wrap, [["Leaf A", "Hoja A"], ["Leaf B", "Hoja B"]], i => { leaf = "AB"[i]; dried = false; draw(); });
  const r = el("div", "row"); r.append(btn(L("Dry this leaf", "Secar esta hoja"), () => { dried = true; dryOnce.add(leaf); draw(); if (dryOnce.size === 2) { wrap.append(el("div", "box box--key", L("Leaf A was heavier when fresh. Leaf B holds more dry material. Which you call “bigger” depends on which mass you compare.", "La hoja A pesaba más fresca. La B tiene más materia seca. Cuál es «mayor» depende de qué masa compares."))); done(); } }, "b--amber"));
  wrap.append(out, r); sim(wrap); draw();
}
const l1 = {
  id: "l1", tag: TAG, title: ["Breakfast inside a bean", "El desayuno dentro de una judía"], skill: ["Seeds and dry mass", "Semillas y masa seca"],
  goal: ["Explain what wakes a seed, read a fair test on germination and tell fresh mass from dry mass.", "Explica qué despierta a una semilla, interpreta una prueba justa de germinación y distingue masa fresca de masa seca."],
  steps: [
    (h, done) => {
      say(h, "An <b>embryo</b> is a young plant. A tough <b>seed coat</b> protects it. In a bean, thick seed leaves called <b>cotyledons</b> hold food made by the parent plant: the young plant lives on it until its own leaves make enough sugar.", "Un <b>embrión</b> es una planta joven. Una <b>cubierta</b> dura lo protege. En la judía, unas hojas gruesas llamadas <b>cotiledones</b> guardan alimento fabricado por la planta madre: la plantita vive de él hasta que sus propias hojas fabrican suficiente azúcar.");
      photo(h, "bean", ["A germinating bean with its first root", "Una judía germinando con su primera raíz"]);
      say(h, "<b>Germination</b> is the start of growth from a seed. A living seed that can still grow is <b>viable</b>. Water enters, the embryo becomes active and uses oxygen to release energy from its stored food. In a bean the <b>root usually comes out first</b>: it anchors the seedling and starts taking in water. A shoot follows and carries leaves to the light.", "La <b>germinación</b> es el comienzo del crecimiento de una semilla. Una semilla viva que puede crecer es <b>viable</b>. Entra agua, el embrión se activa y usa oxígeno para liberar energía del alimento guardado. En la judía <b>suele salir primero la raíz</b>: sujeta la plántula y empieza a absorber agua. Luego sale un tallo que lleva las hojas hacia la luz.");
      box(h, "box--key", "A wet seed can <b>swell without growing</b>. Look for the first root breaking through the coat.", "Una semilla mojada puede <b>hincharse sin crecer</b>. Busca la primera raíz rompiendo la cubierta.");
      words(h, [["embryo", "embrión", "the young plant inside a seed", "la planta joven dentro de la semilla"], ["germination", "germinación", "the start of growth from a seed", "el comienzo del crecimiento de una semilla"], ["viable", "viable", "alive and able to grow", "viva y capaz de crecer"], ["fresh mass", "masa fresca", "mass including the water", "masa incluida el agua"], ["dry mass", "masa seca", "mass left after removing the water", "masa que queda al quitar el agua"]]);
      done();
    },
    (h, done) => {
      say(h, "<b>Mass</b> tells how much matter a sample has. Dry material includes sugars, proteins, cell walls and minerals. <b>Water held = fresh mass − dry mass.</b>", "La <b>masa</b> indica cuánta materia tiene una muestra. La materia seca incluye azúcares, proteínas, paredes celulares y minerales. <b>Agua contenida = masa fresca − masa seca.</b>");
      balance(h, done);
      box(h, "", "<b>A fair harvest.</b> A grower who weighs one crop after watering and another after a dry day may be comparing water, not growth. Agree when to weigh, what to harvest and which mass to compare.", "<b>Una cosecha justa.</b> Si se pesa un cultivo recién regado y otro tras un día seco, quizá se compare agua y no crecimiento. Hay que acordar cuándo pesar, qué recoger y qué masa comparar.");
    },
    (h, done) => {
      say(h, "Run the trays for six days. Then decide which pairs are fair comparisons.", "Deja pasar seis días en las bandejas. Después decide qué parejas permiten comparar de forma justa.");
      trays(h, () => {});
      questionSet(h, [
        Q("one", ["Which pair of trays tests the effect of water?", "¿Qué par de bandejas pone a prueba el efecto del agua?"], [["A with B: only water differs", "A con B: solo cambia el agua", true], ["B with C: they look most different", "B con C: son las que más cambian", false], ["A with C: both of them are wet", "A con C: las dos están mojadas", false]], ["A and B differ only in water. A and C differ only in temperature. B and C change two things at once.", "A y B solo difieren en el agua. A y C solo en la temperatura. B y C cambian dos cosas a la vez."], [["Look for one difference only.", "Busca una sola diferencia."]]),
        Q("one", ["Tray C has fewer roots than tray A. What is the fair conclusion?", "La bandeja C tiene menos raíces que la A. ¿Qué conclusión es justa?"], [["Cold slowed germination here", "El frío frenó aquí la germinación", true], ["Cold has killed every seed in tray C", "El frío ha matado todas las semillas de C", false], ["Water is not needed by any seed", "Ninguna semilla necesita agua", false]], ["Cold can slow growth without killing every seed. Count again later.", "El frío puede frenar el crecimiento sin matar todas las semillas. Vuelve a contar más tarde."], [])
      ], done);
      box(h, "", "Use the same kind of seed, check for a root at the same time each day and repeat each condition with fresh groups. Some species need light to start; others germinate underground in the dark.", "Usa el mismo tipo de semilla, busca la raíz a la misma hora cada día y repite cada condición con grupos nuevos. Algunas especies necesitan luz para empezar; otras germinan bajo tierra a oscuras.");
    },
    (h, done) => {
      say(h, "A seedling grown <b>in the dark</b> changes from 6 g fresh and 4 g dry to 10 g fresh and 3 g dry. It gained water but <b>lost dry material</b>: its cells used stored food in respiration and carbon dioxide escaped. With no light, photosynthesis could not replace the food.", "Una plántula <b>a oscuras</b> pasa de 6 g frescos y 4 g secos a 10 g frescos y 3 g secos. Ganó agua pero <b>perdió materia seca</b>: sus células gastaron alimento en la respiración y salió dióxido de carbono. Sin luz, la fotosíntesis no pudo reponerlo.");
      calcToggle(h);
      questionSet(h, [
        N(["How much water did this seedling hold at the END?", "¿Cuánta agua contenía la plántula al FINAL?"], 7, ["g"], ["g", "g"], ["10 − 3 = 7 g.", "10 − 3 = 7 g."], [["Fresh minus dry, using the end values.", "Fresca menos seca, con los valores finales."]]),
        N(["Another seedling goes from 9 g fresh and 6 g dry to 14 g fresh and 5 g dry. How many grams of water did it GAIN?", "Otra pasa de 9 g frescos y 6 g secos a 14 g frescos y 5 g secos. ¿Cuántos gramos de agua GANÓ?"], 6, ["g"], ["g", "g"], ["Water at start: 9 − 6 = 3 g. At end: 14 − 5 = 9 g. Gain: 6 g.", "Agua al principio: 9 − 6 = 3 g. Al final: 14 − 5 = 9 g. Ganancia: 6 g."], [["Work out the water at the start and at the end first.", "Calcula primero el agua al principio y al final."]])
      ], done);
    }
  ]
};

/* ============================================================ 2 TRANSPORT */
function plant(host, done) {
  const view = view3d(host, "A plant with roots, stem and leaves. Blue tubes carry water up; orange tubes carry sugar from leaves to the fruit and roots.", "Una planta con raíces, tallo y hojas. Los tubos azules suben agua; los naranjas llevan azúcar de las hojas al fruto y a las raíces.");
  view.style.height = "430px";
  const S = plantScene(view);
  const c = el("div", "chips"), off = new Set();
  [["stem", ["stem", "tallo"]], ["leaves", ["leaves and fruit", "hojas y fruto"]], ["xylem", ["blue: xylem", "azul: xilema"]], ["phloem", ["orange: phloem", "naranja: floema"]], ["hairs", ["root hairs", "pelos radicales"]]].forEach(([k, t]) => {
    const b = el("button", "", P(t)); b.type = "button"; b.setAttribute("aria-pressed", "true");
    b.addEventListener("click", () => { const on = off.has(k); on ? off.delete(k) : off.add(k); b.setAttribute("aria-pressed", on); S && S.show(k, on); if (off.size) done(); }); c.append(b);
  });
  host.append(el("p", "", `<b>${L("Peel the plant: tap a layer to hide or show it.", "Pela la planta: toca una capa para ocultarla o mostrarla.")}</b>`), c);
}
const l2 = {
  id: "l2", tag: TAG, title: ["Two routes and a pair of doors", "Dos rutas y un par de puertas"], skill: ["Transport in a plant", "Transporte en la planta"],
  goal: ["Follow water, minerals and sugar through a plant, and explain what leaf pores cost and give.", "Sigue el agua, los minerales y el azúcar por la planta y explica lo que cuestan y aportan los poros de la hoja."],
  steps: [
    (h, done) => {
      say(h, "Each fine <b>root hair</b> is a long extension of one cell. Many hairs give a large area touching the water around soil particles. Water enters by <b>osmosis</b> through cell membranes. Damaged roots or very salty soil can reduce uptake, even when the soil looks wet.", "Cada <b>pelo radical</b> es una prolongación larga de una célula. Muchos pelos dan una gran superficie en contacto con el agua del suelo. El agua entra por <b>ósmosis</b> a través de las membranas. Las raíces dañadas o un suelo muy salado reducen la absorción, aunque el suelo parezca mojado.");
      photo(h, "roothair", ["A young root covered in fine root hairs", "Una raíz joven cubierta de pelos radicales finos"]);
      say(h, "<b>Mineral ions</b> are dissolved charged particles. <b>Nitrate</b> provides nitrogen for amino acids, which plants join into proteins. <b>Magnesium</b> is part of <b>chlorophyll</b>, the green pigment that absorbs light. A shortage limits growth, but yellow leaves alone do not say which mineral is missing. <b>Fertiliser</b> supplies these nutrients; it does not supply ready-made wood.", "Los <b>iones minerales</b> son partículas con carga disueltas. El <b>nitrato</b> aporta nitrógeno para los aminoácidos, que la planta une en proteínas. El <b>magnesio</b> forma parte de la <b>clorofila</b>, el pigmento verde que absorbe luz. Su falta limita el crecimiento, pero unas hojas amarillas no dicen por sí solas qué mineral falta. El <b>fertilizante</b> aporta estos nutrientes; no aporta madera ya hecha.");
      plant(h, done);
      box(h, "box--key", "<b>Xylem</b> carries water and dissolved minerals from roots towards leaves. <b>Phloem</b> carries dissolved sugars, mainly <b>sucrose</b>, from a <b>source</b> (a mature leaf with sugar to spare) to a <b>sink</b> (a growing root or a fruit). Different phloem tubes can carry in different directions. Leaf veins contain both tissues.", "El <b>xilema</b> lleva agua y minerales disueltos desde las raíces hacia las hojas. El <b>floema</b> lleva azúcares disueltos, sobre todo <b>sacarosa</b>, desde una <b>fuente</b> (una hoja madura con azúcar de sobra) a un <b>sumidero</b> (una raíz que crece o un fruto). Tubos distintos del floema pueden llevar en direcciones distintas. Las venas de la hoja tienen ambos tejidos.");
      words(h, [["xylem", "xilema", "tubes for water and minerals", "tubos para agua y minerales"], ["phloem", "floema", "tubes for dissolved sugar", "tubos para azúcar disuelto"], ["source", "fuente", "a part that supplies sugar", "parte que suministra azúcar"], ["sink", "sumidero", "a part that receives sugar", "parte que recibe azúcar"]]);
    },
    (h, done) => {
      say(h, "Stand a cut celery stalk in coloured water. The dots that colour in the cross-section are bundles holding xylem; cut along the stalk and you find streaks.", "Pon un tallo de apio cortado en agua con colorante. Los puntos que se tiñen en el corte son haces con xilema; si lo cortas a lo largo verás rayas.");
      photo(h, "celery", ["Bunches of celery with long stalks and leaves", "Manojos de apio con tallos largos y hojas"]);
      steps(h, [["Observation: dye appears as streaks up the stalk and in the leaf veins.", "Observación: el colorante aparece en rayas por el tallo y en las venas de las hojas."], ["Meaning: it traced where water travelled, through xylem.", "Significado: ha marcado por dónde viajó el agua, por el xilema."], ["Limit: the picture cannot show how sugar moves. That needs other evidence.", "Límite: la imagen no muestra cómo se mueve el azúcar. Para eso hacen falta otras pruebas."], ["Draw two different arrows: root → leaf for water, leaf → fruit for sugar.", "Dibuja dos flechas distintas: raíz → hoja para el agua, hoja → fruto para el azúcar."]]);
      say(h, "Water <b>evaporates</b> from moist surfaces inside a leaf and escapes, mostly through <b>stomata</b>. This loss of water vapour is <b>transpiration</b>; it helps pull more water up the xylem. In a clear bag tied round a leafy shoot, some vapour cools and <b>condenses</b> into drops. An empty dry bag nearby checks whether drops appear without leaves.", "El agua se <b>evapora</b> de las superficies húmedas del interior de la hoja y escapa, sobre todo por los <b>estomas</b>. Esta pérdida de vapor es la <b>transpiración</b>; ayuda a tirar de más agua por el xilema. En una bolsa transparente atada a un brote, parte del vapor se enfría y se <b>condensa</b> en gotas. Una bolsa vacía y seca al lado comprueba si salen gotas sin hojas.");
      done();
    },
    (h, done) => {
      say(h, "A <b>stoma</b> (plural <b>stomata</b>) is a pore in the leaf surface. Two <b>guard cells</b> open and close it. Open pores let carbon dioxide in for photosynthesis, and water vapour gets out at the same time. Closing saves water in dry air, at the cost of less carbon dioxide.", "Un <b>estoma</b> es un poro en la superficie de la hoja. Dos <b>células guarda</b> lo abren y cierran. Con los poros abiertos entra dióxido de carbono para la fotosíntesis y, a la vez, sale vapor de agua. Cerrarlos ahorra agua en aire seco, a cambio de menos dióxido de carbono.");
      spotPhoto(h, "stoma", ["Electron microscope image of a tomato leaf surface with one open pore, coloured green", "Imagen de microscopio electrónico de la superficie de una hoja de tomate con un poro abierto, coloreada en verde"], [
        { ask: ["Tap the pore (the opening itself).", "Toca el poro (la abertura)."], tag: ["pore", "poro"], at: [[0.62, 0.46, 0.065], [0.69, 0.47, 0.05], [0.56, 0.45, 0.05]], why: ["The stoma is the gap where gases pass.", "El estoma es el hueco por donde pasan los gases."], hint: ["Look for the dark hole right of the middle.", "Busca el hueco oscuro a la derecha del centro."] },
        { ask: ["Tap a guard cell.", "Toca una célula guarda."], tag: ["guard cell", "célula guarda"], at: [[0.62, 0.36, 0.06], [0.7, 0.37, 0.05], [0.62, 0.565, 0.065], [0.7, 0.565, 0.05]], why: ["The swollen rim above and below the pore belongs to the two guard cells, which change the width of the opening.", "El borde hinchado por encima y por debajo del poro pertenece a las dos células guarda, que cambian la anchura de la abertura."], hint: ["Look at the raised edge just above or below the hole.", "Mira el borde elevado justo encima o debajo del hueco."] }
      ], done);
    },
    (h, done) => {
      say(h, "Sort each cargo or clue into the right route.", "Coloca cada carga o pista en su ruta.");
      sorter(h, [
        [["Water going from soil to the top leaves", "Agua que va del suelo a las hojas altas"], 0, ["Water travels in xylem.", "El agua viaja por el xilema."]],
        [["Sugar going from a big leaf to a swelling tomato", "Azúcar que va de una hoja grande a un tomate que engorda"], 1, ["Sugar travels in phloem from source to sink.", "El azúcar viaja por el floema de fuente a sumidero."]],
        [["Nitrate dissolved in soil water on its way up", "Nitrato disuelto en el agua del suelo que sube"], 0, ["Dissolved minerals go up with the water in xylem.", "Los minerales disueltos suben con el agua por el xilema."]],
        [["Sucrose sent down to a growing root tip", "Sacarosa enviada a la punta de una raíz que crece"], 1, ["A growing root is a sink; phloem supplies it.", "Una raíz que crece es un sumidero; la abastece el floema."]],
        [["Vapour leaving a leaf through open pores", "Vapor que sale de la hoja por poros abiertos"], 2, ["Loss of water vapour is transpiration, out through stomata.", "La pérdida de vapor es la transpiración, por los estomas."]],
        [["Carbon dioxide arriving for photosynthesis", "Dióxido de carbono que llega para la fotosíntesis"], 2, ["Carbon dioxide gets in through stomata.", "El dióxido de carbono entra por los estomas."]]
      ], [["Xylem", "Xilema"], ["Phloem", "Floema"], ["Stomata", "Estomas"]], done);
    }
  ]
};

/* ============================================================ 3 CARBON: AIR TO WOOD */
function carbon(host, done) {
  const view = view3d(host, "A carbon atom moving from air into a leaf, into glucose and into wood. Sunlight arrives as a dashed energy path.", "Un átomo de carbono que pasa del aire a una hoja, a glucosa y a madera. La luz llega como un camino discontinuo de energía.");
  view.style.height = "380px";
  const S = carbonScene(view);
  const STOPS = [["In the air, inside carbon dioxide (one carbon, two oxygens)", "En el aire, dentro del dióxido de carbono (un carbono, dos oxígenos)"], ["Through a stoma into the leaf", "Por un estoma hasta el interior de la hoja"], ["Built into glucose in a chloroplast, using light energy", "Incorporado a la glucosa en un cloroplasto, con energía de la luz"], ["Joined into cellulose in a cell wall: now part of wood", "Unido en celulosa en una pared celular: ya es madera"]];
  let i = 0; const cap = el("p"); cap.setAttribute("aria-live", "polite");
  const set = () => (cap.innerHTML = `<b>${i + 1}/4.</b> ${P(STOPS[i])}`);
  const r = el("div", "row");
  r.append(btn(L("Follow the atom", "Seguir al átomo"), () => { i = (i + 1) % 4; S && S.go(i); set(); if (i === 3) done(); }, "b--amber"));
  host.append(cap, r); set();
}
const l3 = {
  id: "l3", tag: TAG, title: ["How air becomes wood", "Cómo el aire se vuelve madera"], skill: ["Photosynthesis and carbon", "Fotosíntesis y carbono"],
  goal: ["Say what goes into photosynthesis and what comes out, and follow a carbon atom from air into a tree trunk.", "Di qué entra y qué sale de la fotosíntesis y sigue un átomo de carbono del aire al tronco."],
  steps: [
    (h, done) => {
      say(h, "Green leaf cells contain <b>chloroplasts</b>. <b>Chlorophyll</b> in them absorbs light energy. The plant uses that energy to rearrange atoms from <b>carbon dioxide and water</b> into <b>glucose</b>, a simple sugar, and releases <b>oxygen</b>. This is <b>photosynthesis</b>.", "Las células verdes de la hoja tienen <b>cloroplastos</b>. Su <b>clorofila</b> absorbe energía de la luz. La planta usa esa energía para reorganizar átomos de <b>dióxido de carbono y agua</b> en <b>glucosa</b>, un azúcar sencillo, y libera <b>oxígeno</b>. Es la <b>fotosíntesis</b>.");
      table(h, [["Materials in", "Materiales que entran"], ["Products", "Productos"]], [[["carbon dioxide", "dióxido de carbono"], ["glucose", "glucosa"]], [["water", "agua"], ["oxygen", "oxígeno"]]], ["Photosynthesis", "Fotosíntesis"]);
      say(h, "Each column is a list. The two inputs work <b>together</b>: a row does not mean one ingredient turns into one product. Draw <b>solid arrows for matter</b> and a <b>dashed arrow for energy</b>. Light powers the change and supplies <b>no carbon atoms</b>.", "Cada columna es una lista. Las dos entradas actúan <b>juntas</b>: una fila no significa que un ingrediente se convierta en un producto. Dibuja <b>flechas continuas para la materia</b> y una <b>flecha discontinua para la energía</b>. La luz impulsa el cambio y <b>no aporta átomos de carbono</b>.");
      carbon(h, done);
    },
    (h, done) => {
      say(h, "<b>Air is matter.</b> You cannot see most gases, but their particles have mass: think of the air inside a ball. A plant takes one of those gases and builds some of its atoms into solid material.", "<b>El aire es materia.</b> No ves casi ningún gas, pero sus partículas tienen masa: piensa en el aire de un balón. La planta toma uno de esos gases y usa parte de sus átomos para construir materia sólida.");
      steps(h, [["A carbon atom sits in carbon dioxide and enters a leaf through a stoma.", "Un átomo de carbono está en el dióxido de carbono y entra en la hoja por un estoma."], ["Photosynthesis builds it into glucose.", "La fotosíntesis lo incorpora a la glucosa."], ["The plant joins glucose units into cellulose, strong fibres in cell walls.", "La planta une unidades de glucosa en celulosa, fibras fuertes de la pared celular."], ["New cells near the outside of the trunk build walls: the atom is now in wood, and can stay there in a chair for years.", "Las células nuevas cerca del exterior del tronco forman paredes: el átomo ya está en la madera y puede seguir años en una silla."]]);
      box(h, "box--key", "Much of a tree’s <b>dry</b> mass comes from carbon dioxide. Water contributes atoms too, and makes up much of the <b>fresh</b> mass. Minerals matter even in small amounts. This evidence does not give a precise percentage split.", "Gran parte de la masa <b>seca</b> de un árbol viene del dióxido de carbono. El agua también aporta átomos y forma gran parte de la masa <b>fresca</b>. Los minerales importan aunque sean pocos. Estos datos no dan un reparto porcentual exacto.");
      table(h, [["Use of sugar", "Uso del azúcar"], ["Form", "Forma"]], [[["storage (for example a potato tuber)", "reserva (por ejemplo, un tubérculo de patata)"], ["starch", "almidón"]], [["transport", "transporte"], ["sucrose", "sacarosa"]], [["cell walls", "paredes celulares"], ["cellulose", "celulosa"]]], ["What plants build from glucose", "Lo que la planta fabrica con glucosa"]);
      say(h, "A plant can break its stores down again when sugar is needed.", "La planta puede volver a romper sus reservas cuando necesita azúcar.");
      done();
    },
    (h, done) => {
      ordering(h, ["Put the journey of one carbon atom in order.", "Ordena el viaje de un átomo de carbono."], [["It is in carbon dioxide in the air", "Está en el dióxido de carbono del aire"], ["It passes through an open stoma", "Pasa por un estoma abierto"], ["It is built into glucose", "Se incorpora a la glucosa"], ["It moves in sucrose through phloem", "Viaja en sacarosa por el floema"], ["It is joined into cellulose in a new wall", "Se une en celulosa en una pared nueva"]], ["That is how matter from the air ends up in solid wood, even far from the leaf that caught it.", "Así la materia del aire acaba en la madera sólida, incluso lejos de la hoja que la captó."], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A plant in a sealed glass box in bright light runs out of carbon dioxide. What happens to its sugar making?", "Una planta en una caja cerrada y muy iluminada se queda sin dióxido de carbono. ¿Qué pasa con la fabricación de azúcar?"], [["It stalls, as carbon is missing", "Se detiene: falta el carbono", true], ["It goes on, using carbon from the light", "Sigue, con carbono sacado de la luz", false], ["It goes on, using wood from its stem", "Sigue, con madera sacada del tallo", false]], ["Light gives energy, never carbon atoms.", "La luz da energía, nunca átomos de carbono."], [["Where do the carbon atoms come from?", "¿De dónde salen los átomos de carbono?"]]),
        Q("one", ["A tree grown in a tub gains 40 kg of dry mass while the soil loses only a few grams. What does this best suggest?", "Un árbol en una maceta gana 40 kg de masa seca y la tierra solo pierde unos gramos. ¿Qué sugiere mejor?"], [["Most new matter did not come from soil", "La materia nueva casi no viene de la tierra", true], ["The tree made matter out of pure light", "El árbol fabricó materia a partir de luz", false], ["Minerals are useless to the whole tree", "Los minerales no le sirven al árbol", false]], ["Air supplies the carbon; water adds atoms too; the small mineral share is still essential.", "El aire aporta el carbono; el agua también aporta átomos; la pequeña parte mineral sigue siendo esencial."], [])
      ], done);
    }
  ]
};

/* ============================================================ 4 RESPIRATION, DAY AND NIGHT, ENERGY */
function exchange(host, done) {
  const [left, right] = two(host);
  const view = view3d(left, "A leaf with carbon dioxide particles entering and leaving. A lamp changes how many enter.", "Una hoja con partículas de dióxido de carbono que entran y salen. La luz cambia cuántas entran.");
  const S = exchangeScene(view);
  const log = el("div"), seen = new Set();
  slider(right, L("Light level", "Nivel de luz"), 0, 8, 1, 8, v => (v === 8 ? L("noon", "mediodía") : v === 3 ? L("dusk", "atardecer") : v === 0 ? L("night", "noche") : v), v => {
    const net = v - 3; S && S.set(v, 3, v / 8); seen.add(v);
    log.innerHTML = `<div class="box"><p>${L("CO₂ taken in", "CO₂ que entra")}: <b>${v}</b> &nbsp; ${L("CO₂ given out", "CO₂ que sale")}: <b>3</b></p><p>${L("Net exchange", "Intercambio neto")}: ${v} − 3 = <b>${net > 0 ? "+" : net < 0 ? "−" : ""}${Math.abs(net)}</b></p><p>${net > 0 ? L("Net uptake: photosynthesis is faster than respiration.", "Entrada neta: la fotosíntesis va más rápida que la respiración.") : net < 0 ? L("Net release: the leaf gives out more than it takes in.", "Salida neta: la hoja suelta más de lo que toma.") : L("Zero net change, yet BOTH processes are still running at matching rates.", "Cambio neto cero, pero LOS DOS procesos siguen en marcha al mismo ritmo.")}</p></div>`;
    if (seen.has(0) && seen.has(3)) done();
  });
  right.append(log, el("p", "caption", L("Model units over equal time intervals. Try noon, dusk and night.", "Unidades de un modelo en intervalos iguales. Prueba mediodía, atardecer y noche.")));
}
const l4 = {
  id: "l4", tag: TAG, title: ["A greenhouse after dark", "Un invernadero de noche"], skill: ["Respiration and energy", "Respiración y energía"],
  goal: ["Explain what respiration is for, work out net gas exchange and track energy separately from matter.", "Explica para qué sirve la respiración, calcula el intercambio neto de gases y sigue la energía por separado de la materia."],
  steps: [
    (h, done) => {
      say(h, "In <b>aerobic respiration</b>, cells use <b>glucose and oxygen</b> and produce <b>carbon dioxide and water</b>. Energy becomes available for growth, repair and taking up minerals, and some spreads into the surroundings as <b>heat</b>. Most of it happens in <b>mitochondria</b>.", "En la <b>respiración aerobia</b>, las células usan <b>glucosa y oxígeno</b> y producen <b>dióxido de carbono y agua</b>. Queda energía disponible para crecer, reparar y absorber minerales, y parte se reparte en el entorno como <b>calor</b>. Ocurre sobre todo en las <b>mitocondrias</b>.");
      box(h, "box--key", "Green plants respire <b>all day and all night</b>. In light they photosynthesise <b>and</b> respire at the same time. In the dark photosynthesis stops; respiration carries on.", "Las plantas verdes respiran <b>día y noche</b>. Con luz hacen fotosíntesis <b>y</b> respiran a la vez. A oscuras la fotosíntesis se detiene; la respiración sigue.");
      say(h, "<b>Roots at midnight:</b> roots generally have no light for photosynthesis, but still need energy. Sugar sent from other parts, or released from stores, lets living root cells respire.", "<b>Raíces a medianoche:</b> las raíces no suelen tener luz para la fotosíntesis, pero necesitan energía. El azúcar que llega de otras partes, o que sale de las reservas, permite respirar a las células vivas de la raíz.");
      words(h, [["aerobic respiration", "respiración aerobia", "releasing usable energy from glucose with oxygen", "liberar energía útil de la glucosa con oxígeno"], ["net exchange", "intercambio neto", "what is left after subtracting opposite flows", "lo que queda al restar flujos opuestos"], ["mitochondrion", "mitocondria", "where most aerobic respiration happens", "donde ocurre casi toda la respiración aerobia"]]);
      done();
    },
    (h, done) => {
      say(h, "A sensor around a leaf only measures the <b>combined</b> effect. <b>Net = carbon dioxide in − carbon dioxide out.</b>", "Un sensor alrededor de una hoja solo mide el efecto <b>combinado</b>. <b>Neto = dióxido de carbono que entra − el que sale.</b>");
      table(h, [["Time", "Momento"], ["CO₂ in", "CO₂ entra"], ["CO₂ out", "CO₂ sale"], ["Net", "Neto"]], [[["noon", "mediodía"], 8, 3, "+5"], [["dusk", "atardecer"], 3, 3, "0"], [["night", "noche"], 0, 3, "−3"]], ["Model leaf", "Hoja modelo"]);
      say(h, "Zero does not mean that nothing happens: equal opposite flows cancel. A plant piles up carbon over time when it fixes more than it loses.", "Cero no significa que no pase nada: flujos opuestos iguales se anulan. La planta acumula carbono con el tiempo cuando fija más del que pierde.");
      exchange(h, done);
    },
    (h, done) => {
      say(h, "Follow an apple. Light energy was transferred into <b>chemical energy</b> stored in the apple’s sugar. A cyclist eats it: respiration makes energy available for muscles, the bicycle moves and <b>heat</b> spreads out. That heat does <b>not</b> return to the apple as sunlight, so the orchard needs a continuing supply of light.", "Sigue una manzana. La energía de la luz se transfirió a <b>energía química</b> guardada en el azúcar de la manzana. Una ciclista se la come: la respiración deja energía para los músculos, la bicicleta avanza y el <b>calor</b> se dispersa. Ese calor <b>no</b> vuelve a la manzana como luz solar, así que el huerto necesita un suministro continuo de luz.");
      photo(h, "orchard", ["Apple trees in an orchard", "Manzanos en un huerto"]);
      box(h, "box--key", "<b>Matter cycles</b>: a carbon atom leaves the cyclist as carbon dioxide and another plant can use it. <b>Energy flows</b> through: in as light, stored as chemical energy, out as heat.", "<b>La materia circula</b>: un átomo de carbono sale de la ciclista como dióxido de carbono y otra planta puede usarlo. <b>La energía fluye</b>: entra como luz, se guarda como energía química y sale como calor.");
      sorter(h, [
        [["A carbon atom from the apple, now breathed out", "Un átomo de carbono de la manzana, ahora exhalado"], 0, ["Atoms can be used again and again.", "Los átomos se usan una y otra vez."]],
        [["Warmth from the cyclist spreading into the air", "El calor de la ciclista que se reparte en el aire"], 1, ["Heat spreads out; it does not become sunlight again.", "El calor se dispersa; no vuelve a ser luz."]],
        [["Water made in respiration, later taken up by roots", "Agua formada en la respiración que luego absorben raíces"], 0, ["Water molecules are matter and can cycle.", "El agua es materia y puede circular."]],
        [["Light falling on the orchard each morning", "La luz que llega al huerto cada mañana"], 1, ["A fresh supply of energy is always needed.", "Siempre hace falta un nuevo suministro de energía."]]
      ], [["Matter that can cycle", "Materia que circula"], ["Energy that flows through", "Energía que fluye"]], done);
    },
    (h, done) => {
      calcToggle(h);
      questionSet(h, [
        N(["A leaf takes in 10 units and gives out 6 in the same interval. What is the net uptake?", "Una hoja toma 10 unidades y suelta 6 en el mismo intervalo. ¿Cuál es la entrada neta?"], 4, ["units", "unidades"], ["units", "unidades"], ["10 − 6 = 4.", "10 − 6 = 4."], [["Subtract the flow out from the flow in.", "Resta lo que sale a lo que entra."]]),
        N(["In the dark the same leaf takes in 0 and gives out 6. Write the net exchange with its sign.", "A oscuras la misma hoja toma 0 y suelta 6. Escribe el intercambio neto con su signo."], -6, ["units", "unidades"], ["units", "unidades"], ["0 − 6 = −6: more left than entered.", "0 − 6 = −6: salió más de lo que entró."], [["In minus out.", "Entra menos sale."]])
      ], done);
    }
  ]
};

/* ============================================================ 5 LIMITING FACTORS */
function graph(host, done) {
  const pts = [[1, 100], [2, 180], [3, 220], [4, 220]];
  const cv = el("div", "scroll"); host.append(cv);
  let n = 0;
  const X = s => 40 + (s - 1) * 80, Y = g => 190 - g / 250 * 170;
  const paint = () => (cv.innerHTML = `<svg class="chart" viewBox="0 0 320 220" role="img" aria-label="${L("Basil harvest against lamp setting", "Cosecha de albahaca según el nivel de lámpara")}: ${pts.slice(0, n).map(p => p[0] + " → " + p[1] + " g").join(", ")}" style="max-width:520px"><path d="M30 10V190H300" stroke="#9fb3c4" fill="none"/>${[0, 50, 100, 150, 200, 250].map(g => `<text x="26" y="${Y(g) + 4}" text-anchor="end" fill="#b7c6d6" font-size="9">${g}</text>`).join("")}${pts.map(p => `<text x="${X(p[0])}" y="203" text-anchor="middle" fill="#b7c6d6" font-size="10">${p[0]}</text>`).join("")}<text x="165" y="216" text-anchor="middle" fill="#f2f6f8" font-size="10">${L("lamp setting", "nivel de la lámpara")}</text><text x="34" y="14" fill="#f2f6f8" font-size="10">${L("harvest (g)", "cosecha (g)")}</text>${n > 1 ? `<polyline fill="none" stroke="#5fe3a1" stroke-width="3" points="${pts.slice(0, n).map(p => X(p[0]) + "," + Y(p[1])).join(" ")}"/>` : ""}${pts.slice(0, n).map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="6" fill="#ffc45c"/><text x="${X(p[0])}" y="${Y(p[1]) - 10}" text-anchor="middle" fill="#fff" font-size="10">${p[1]} g</text>`).join("")}</svg>`);
  const fb = el("p"); fb.setAttribute("aria-live", "polite");
  const r = el("div", "row"); r.append(btn(L("Harvest the next setting", "Cosechar el siguiente nivel"), () => {
    if (n >= 4) return; n++; paint();
    fb.innerHTML = n === 1 ? L("Setting 1 gives 100 g.", "El nivel 1 da 100 g.") : L(`Gain from setting ${n - 1} to ${n}: <b>${pts[n - 1][1] - pts[n - 2][1]} g</b>.`, `Ganancia del nivel ${n - 1} al ${n}: <b>${pts[n - 1][1] - pts[n - 2][1]} g</b>.`);
    if (n === 4) { fb.innerHTML += " " + L("A flat section is a <b>plateau</b>.", "El tramo plano es una <b>meseta</b>."); done(); }
  }, "b--amber"));
  host.append(r, fb); paint(); sim(host);
}
function chamber(host, done) {
  const TEMP = [["15 °C", 130], ["25 °C", 210], ["35 °C", 150]], GAS = [["400 ppm", 180], ["600 ppm", 210], ["800 ppm", 210]];
  const wrap = el("div", "box"); host.append(wrap);
  const bars = el("div"); const seen = new Set(); let set = TEMP, k = 0;
  const draw = () => (bars.innerHTML = `<svg class="chart" viewBox="0 0 320 170" role="img" aria-label="${set.map(p => p[0] + ": " + p[1] + " g").join(", ")}" style="max-width:460px">${set.map((p, i) => `<rect x="${40 + i * 90}" y="${140 - p[1] / 2}" width="56" height="${p[1] / 2}" rx="6" fill="${i === k ? "#ffc45c" : "#2f7d69"}"/><text x="${68 + i * 90}" y="${132 - p[1] / 2}" text-anchor="middle" fill="#fff" font-size="12">${p[1]} g</text><text x="${68 + i * 90}" y="158" text-anchor="middle" fill="#b7c6d6" font-size="12">${p[0]}</text>`).join("")}</svg>`);
  wrap.append(el("p", "", `<b>${L("Growth chamber: choose what to vary, then each setting. Everything else is held the same.", "Cámara de cultivo: elige qué variar y luego cada nivel. Todo lo demás se mantiene igual.")}</b>`));
  chips(wrap, [["Temperature", "Temperatura"], ["Carbon dioxide", "Dióxido de carbono"]], i => { set = i ? GAS : TEMP; k = 0; row.innerHTML = ""; fill(); draw(); });
  const row = el("div"); wrap.append(row);
  function fill() { row.innerHTML = ""; chips(row, set.map(p => [p[0], p[0]]), i => { k = i; seen.add(set[i][0]); draw(); if (seen.size >= 4) done(); }); }
  wrap.append(bars); fill(); draw(); sim(wrap);
}
const l5 = {
  id: "l5", tag: TAG, title: ["When brighter stops being better", "Cuando más luz ya no ayuda"], skill: ["Limiting factors", "Factores limitantes"],
  goal: ["Read a harvest graph, name possible limiting factors and say what the graph cannot tell you.", "Lee una gráfica de cosecha, nombra posibles factores limitantes y di lo que la gráfica no puede decir."],
  steps: [
    (h, done) => {
      say(h, "<b>Yield</b> is the mass harvested over a stated time. A <b>limiting factor</b> is a condition that holds a process back. A school grower tests four equally spaced lamp settings over the same period.", "El <b>rendimiento</b> o cosecha es la masa recogida en un tiempo dado. Un <b>factor limitante</b> es una condición que frena un proceso. En una escuela prueban cuatro niveles de lámpara igualmente separados durante el mismo tiempo.");
      photo(h, "basil", ["A basil plant in flower", "Una planta de albahaca en flor"]);
      graph(h, done);
    },
    (h, done) => {
      steps(h, [["100 → 180 g: a gain of 80 g.", "100 → 180 g: ganancia de 80 g."], ["180 → 220 g: a gain of 40 g.", "180 → 220 g: ganancia de 40 g."], ["220 → 220 g: a gain of 0 g. This is the plateau.", "220 → 220 g: ganancia de 0 g. Es la meseta."], ["Meaning: light may no longer be limiting. Water, carbon dioxide or temperature could be. The graph alone cannot say which.", "Significado: quizá la luz ya no limite. Puede ser el agua, el dióxido de carbono o la temperatura. La gráfica sola no dice cuál."], ["Note: a harvest measures growth over time, not photosynthesis at one instant.", "Ojo: una cosecha mide el crecimiento en el tiempo, no la fotosíntesis en un instante."]]);
      done();
    },
    (h, done) => {
      say(h, "<b>Enzymes</b> help chemical reactions happen in cells. Cold slows reactions; too much heat can disrupt enzymes, and a hot leaf loses water quickly. <b>ppm</b> means parts per million: 400 ppm is about 400 carbon dioxide particles in every million gas particles.", "Las <b>enzimas</b> ayudan a que ocurran las reacciones en las células. El frío las frena; demasiado calor puede dañar las enzimas, y una hoja caliente pierde agua deprisa. <b>ppm</b> significa partes por millón: 400 ppm son unas 400 partículas de dióxido de carbono por cada millón de partículas de gas.");
      chamber(h, done);
      say(h, "25 °C gave the most <b>of the three tested</b>; the real best could lie between readings, and another variety may differ. More carbon dioxide helped only while its supply was limiting.", "25 °C dio más <b>de las tres probadas</b>; el óptimo real puede estar entre ellas y otra variedad puede ser distinta. Más dióxido de carbono solo ayudó mientras su suministro limitaba.");
      box(h, "", "<b>Shade cloth</b> cuts incoming light: it can reduce overheating and water loss, but too much shade limits photosynthesis. Compare similar plants with and without it, measuring water use and harvest.", "La <b>malla de sombreo</b> reduce la luz: puede evitar el sobrecalentamiento y la pérdida de agua, pero demasiada sombra limita la fotosíntesis. Compara plantas parecidas con y sin malla, midiendo agua y cosecha.");
      photo(h, "shade", ["Rows of young plants in a nursery under shade netting", "Filas de plantones en un vivero bajo malla de sombreo"]);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A tomato house gains 0 g when lamps are turned up further. Which next step is most useful?", "Un invernadero de tomates no gana nada al subir más las lámparas. ¿Qué paso siguiente es más útil?"], [["Change one other factor and measure", "Cambiar otro factor y medir", true], ["Turn every lamp up even higher again", "Subir todavía más todas las lámparas", false], ["Change water, heat and gas together", "Cambiar agua, calor y gas a la vez", false]], ["Test one candidate at a time: only then can you tell what was holding growth back.", "Prueba los candidatos de uno en uno: solo así sabrás qué frenaba el crecimiento."], []),
        N(["Raising carbon dioxide from 400 to 600 ppm took the chamber harvest from 180 g to 210 g. How many grams were gained?", "Al subir el dióxido de carbono de 400 a 600 ppm la cosecha pasó de 180 g a 210 g. ¿Cuántos gramos se ganaron?"], 30, ["g"], ["g", "g"], ["210 − 180 = 30 g. From 600 to 800 ppm there was no further gain.", "210 − 180 = 30 g. De 600 a 800 ppm no hubo más ganancia."], [["Subtract the first harvest from the second.", "Resta la primera cosecha a la segunda."]])
      ], done);
    }
  ]
};

/* ============================================================ 6 FAIR TESTS AND DESIGN */
const PLANS = [["A", 5, 4, 300], ["B", 8, 6, 400], ["C", 9, 7, 450]];
function designer(host, store, done) {
  const [left, right] = two(host);
  const view = view3d(left, "A greenhouse with pots of basil, a lamp, a shade cloth and a water tank.", "Un invernadero con macetas de albahaca, una lámpara, una malla de sombreo y un depósito de agua.");
  const S = greenhouseScene(view);
  const log = el("div"), tried = new Set(); let plan = 0, cap = 8, shade = false;
  const draw = () => {
    const [n, w, e, g] = PLANS[plan], fits = w <= cap && e <= 6;
    S && S.set({ lamp: plan + 1, shade, water: w / 9, growth: g / 450 });
    log.innerHTML = `<div class="box"><p><b>${L("Plan", "Plan")} ${n}</b>: ${L("water", "agua")} ${w} L · ${L("energy", "energía")} ${e} kWh · ${L("harvest", "cosecha")} ${g} g</p><p>${L("Water cap", "Límite de agua")} ${cap} L: <b>${w <= cap ? L("within ✓", "cumple ✓") : L("over ✗", "se pasa ✗")}</b> · ${L("Energy cap", "Límite de energía")} 6 kWh: <b>${e <= 6 ? L("within ✓", "cumple ✓") : L("over ✗", "se pasa ✗")}</b></p><p>${L("Water productivity", "Productividad del agua")}: ${g} ÷ ${w} = <b>${g / w} g/L</b></p><p>${fits ? L("This plan fits both limits.", "Este plan cumple los dos límites.") : L("This plan cannot be used under these limits.", "Este plan no se puede usar con estos límites.")}</p></div>`;
    if (tried.size === 3) done();
  };
  right.append(el("p", "", `<b>${L("Choose a complete plan", "Elige un plan completo")}</b>`));
  chips(right, PLANS.map(p => ["Plan " + p[0], "Plan " + p[0]]), i => { plan = i; tried.add(i); draw(); });
  tried.add(0);
  right.append(el("p", "", `<b>${L("Water limit", "Límite de agua")}</b>`));
  chips(right, [["8 L (normal)", "8 L (normal)"], ["6 L (drought)", "6 L (sequía)"]], i => { cap = i ? 6 : 8; draw(); });
  chips(right, [["Open roof", "Techo abierto"], ["Shade cloth", "Con malla"]], i => { shade = !!i; draw(); });
  right.append(log); draw(); sim(right);
}
function proposal(host, store, done) {
  const d = store.get("proposal", {});
  const wrap = el("div", "box box--key"); host.append(wrap);
  wrap.append(el("h4", "", L("Your greenhouse proposal", "Tu propuesta de invernadero")), el("p", "", L("Label your plan, give two results with units, name the limit that changed, say how you revised, and suggest one fair test.", "Etiqueta tu plan, da dos resultados con unidades, di qué límite cambió, cómo revisaste y propón una prueba justa.")));
  const F = [["lamp", ["Label the lamp", "Etiqueta de la lámpara"]], ["shade", ["Label the shade", "Etiqueta de la sombra"]], ["water", ["Label the water supply", "Etiqueta del agua"]], ["r1", ["Result 1, with its unit", "Resultado 1, con unidad"]], ["r2", ["Result 2, with its unit", "Resultado 2, con unidad"]], ["limit", ["The limit that changed", "El límite que cambió"]], ["revise", ["My revision", "Mi revisión"]], ["test", ["One fair test to improve it", "Una prueba justa para mejorarlo"]]];
  F.forEach(([k, t]) => { const l = el("label", "", `<b>${P(t)}</b>`), i = el("input"); i.value = d[k] || ""; i.style.width = "100%"; i.addEventListener("input", () => { d[k] = i.value; store.set("proposal", d); }); l.append(i); wrap.append(l); });
  const fb = el("div"); fb.setAttribute("aria-live", "polite");
  const r = el("div", "row"); r.append(btn(L("Check my proposal", "Revisar mi propuesta"), () => {
    const miss = F.filter(([k]) => !(d[k] || "").trim()).map(([, t]) => P(t));
    const units = [d.r1, d.r2].every(v => /\d\s*(g\/l|g|l|kwh)\b/i.test(v || ""));
    if (miss.length || !units) { shake(wrap); fb.innerHTML = `<div class="fb no">${miss.length ? L("Still to fill: ", "Falta: ") + miss.join(", ") + ". " : ""}${units ? "" : L("Both results need a number and a unit (g, L, kWh or g/L).", "Los dos resultados necesitan número y unidad (g, L, kWh o g/L).")}</div>`; return; }
    popIt(wrap); store.set("designOk", true);
    fb.innerHTML = `<div class="fb ok">${L("Proposal complete. Last check: could your most powerful lamp replace carbon dioxide? No: light supplies energy, not carbon atoms.", "Propuesta completa. Última idea: ¿podría tu lámpara más potente sustituir al dióxido de carbono? No: la luz aporta energía, no átomos de carbono.")}</div>`;
    done();
  }));
  wrap.append(r, fb);
}
const l6 = {
  id: "l6", tag: TAG, title: ["Design within limits", "Diseñar con límites"], skill: ["Fair tests and design", "Pruebas justas y diseño"],
  goal: ["Plan a one-variable trial, work out water productivity and choose a plan that fits two limits at once.", "Planifica un ensayo de una sola variable, calcula la productividad del agua y elige un plan que cumpla dos límites a la vez."],
  steps: [
    (h, done) => {
      say(h, "Bed A has a low lamp and 18 °C. Bed B has a high lamp and 26 °C. If B grows more, you <b>cannot separate</b> brightness from temperature.", "La parcela A tiene lámpara baja y 18 °C. La B, lámpara alta y 26 °C. Si B crece más, <b>no puedes separar</b> la luz de la temperatura.");
      box(h, "box--key", "In a fair trial, <b>change one factor</b> on purpose and <b>measure</b> the response. Match variety, starting size, water, carbon dioxide, growing time, daily light hours and check the temperature (lamps warm plants). Use several independent pots per setting.<br><b>Mean harvest = total harvest ÷ number of pots.</b>", "En una prueba justa se <b>cambia un factor</b> a propósito y se <b>mide</b> la respuesta. Iguala variedad, tamaño inicial, agua, dióxido de carbono, tiempo de cultivo, horas de luz y vigila la temperatura (las lámparas calientan). Usa varias macetas independientes por nivel.<br><b>Cosecha media = cosecha total ÷ número de macetas.</b>");
      say(h, "To test why the harvest reached a plateau, keep the lamp at setting 3 and change <b>only the water</b>. If repeated harvests improve, limited water is a plausible explanation. Record unexpected results too.", "Para probar por qué la cosecha se estancó, deja la lámpara en el nivel 3 y cambia <b>solo el agua</b>. Si las cosechas repetidas mejoran, la falta de agua es una explicación posible. Anota también lo inesperado.");
      done();
    },
    (h, done) => {
      say(h, "<b>Water productivity</b> = grams harvested ÷ litres used. It answers “how much do I get from each litre?”, not “which plan grows the most?”.", "La <b>productividad del agua</b> = gramos cosechados ÷ litros usados. Responde a «¿cuánto saco de cada litro?», no a «¿qué plan produce más?».");
      table(h, [["Plan", "Plan"], ["Water", "Agua"], ["Energy", "Energía"], ["Harvest", "Cosecha"], ["g per L", "g por L"]], [["A", "5 L", "4 kWh", "300 g", "60"], ["B", "8 L", "6 kWh", "400 g", "50"], ["C", "9 L", "7 kWh", "450 g", "50"]], ["Three plans", "Tres planes"]);
      steps(h, [["A: 300 ÷ 5 = 60 g/L. B: 400 ÷ 8 = 50 g/L. C: 450 ÷ 9 = 50 g/L.", "A: 300 ÷ 5 = 60 g/L. B: 400 ÷ 8 = 50 g/L. C: 450 ÷ 9 = 50 g/L."], ["C grows the most; A gets the most from each litre; B and C tie even though their harvests differ.", "C produce más; A aprovecha mejor cada litro; B y C empatan aunque cosechen distinto."], ["A kilowatt-hour (kWh) measures energy. With 8 L and 6 kWh per trial, A and B fit and C exceeds both. For total harvest, B wins: 400 g against 300 g.", "Un kilovatio hora (kWh) mide energía. Con 8 L y 6 kWh por ensayo, A y B cumplen y C se pasa en ambos. Si importa la cosecha total, gana B: 400 g frente a 300 g."], ["A drought cuts the water limit to 6 L. Switch to A: it saves 3 L and 2 kWh but gives 100 g less.", "Una sequía baja el límite a 6 L. Se cambia a A: ahorra 3 L y 2 kWh pero da 100 g menos."], ["Whole plans differ in several ways, so this helps a decision without proving what caused the difference.", "Los planes completos difieren en varias cosas: ayudan a decidir, pero no demuestran qué causó la diferencia."]]);
      done();
    },
    (h, done, store) => {
      say(h, "Try all three plans, then bring the drought and watch which plan survives.", "Prueba los tres planes, luego trae la sequía y mira qué plan sobrevive.");
      designer(h, store, done);
    },
    (h, done, store) => {
      calcToggle(h);
      let q = false, p = false; const both = () => q && p && done();
      questionSet(h, [
        N(["A new plan harvests 220 g with 4 L. What is its water productivity in g/L?", "Un plan nuevo cosecha 220 g con 4 L. ¿Cuál es su productividad del agua en g/L?"], 55, ["g/l", "g per l", "gramos por litro"], ["g/L", "g/L"], ["220 ÷ 4 = 55 g/L.", "220 ÷ 4 = 55 g/L."], [["Grams on top, litres underneath.", "Gramos arriba, litros abajo."]]),
        N(["Four matched pots give 52, 60, 55 and 57 g. What is the mean harvest?", "Cuatro macetas iguales dan 52, 60, 55 y 57 g. ¿Cuál es la cosecha media?"], 56, ["g"], ["g", "g"], ["(52 + 60 + 55 + 57) ÷ 4 = 224 ÷ 4 = 56 g.", "(52 + 60 + 55 + 57) ÷ 4 = 224 ÷ 4 = 56 g."], [["Add them all, then divide by four.", "Súmalas y divide entre cuatro."]])
      ], () => { q = true; both(); });
      proposal(h, store, () => { p = true; both(); });
    }
  ]
};

export const LESSONS = [l1, l2, l3, l4, l5, l6];
