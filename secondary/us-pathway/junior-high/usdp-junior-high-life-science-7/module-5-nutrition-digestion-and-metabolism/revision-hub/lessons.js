/* The six stations of the Nutrition and Digestion Revision Hub: watch, worked example, guided attempt, then on your own. Strings are [English, Spanish]. */
import { L, P, el, btn, shake, popIt, reduced, questionSet, words, calcToggle, steps } from "../../../../../../engine/hub/hub.js?v=4";
import { Q, N, say, box, sim, table, chips, slider, photo, sorter, spotPhoto, ordering, dec } from "./kit.js?v=1";
import { tubeScene, cubeScene, villiScene, muscleScene } from "./labs3d.js?v=2";

const TAG = ["Station", "Estación"];
const view3d = (host, en, es) => { const v = el("div", "stage3d"); v.setAttribute("role", "img"); v.setAttribute("aria-label", L(en, es)); host.append(v); host.append(el("p", "caption", L("Drag to look around (arrow keys work too). Simplified model.", "Arrastra para mirar alrededor (también con las flechas). Modelo simplificado."))); return v; };
const two = host => { const g = el("div", "grid2"), a = el("div"), c = el("div"); g.append(a, c); host.append(g); return [a, c]; };
const live = host => { const d = el("div"); d.setAttribute("aria-live", "polite"); host.append(d); return d; };

/* ============================================================ 1 THE BITE */
const ROUTE = [["Mouth", "Boca"], ["Oesophagus (food pipe)", "Esófago"], ["Stomach", "Estómago"], ["Small intestine (first part: duodenum)", "Intestino delgado (primera parte: duodeno)"], ["Large intestine (colon)", "Intestino grueso (colon)"], ["Rectum", "Recto"], ["Anus", "Ano"]];
const STOPS = {
  mouth: ["<b>Mouth.</b> Teeth cut and grind (mechanical digestion). The tongue mixes. Saliva wets the food and its enzyme, <b>amylase</b>, starts cutting starch.", "<b>Boca.</b> Los dientes cortan y trituran (digestión mecánica). La lengua mezcla. La saliva moja el alimento y su enzima, la <b>amilasa</b>, empieza a cortar el almidón."],
  food: ["<b>Oesophagus.</b> Rings of muscle squeeze just behind the lump and push it on. This wave is <b>peristalsis</b>. It works even if you are upside down.", "<b>Esófago.</b> Anillos de músculo aprietan justo detrás del bolo y lo empujan. Esta onda es el <b>peristaltismo</b>. Funciona incluso boca abajo."],
  stomach: ["<b>Stomach.</b> Muscular walls churn. Gastric juice holds acid and <b>pepsin</b>, an enzyme that starts on protein. The acid gives pepsin the conditions it works best in.", "<b>Estómago.</b> Las paredes musculares revuelven. El jugo gástrico tiene ácido y <b>pepsina</b>, una enzima que empieza con las proteínas. El ácido da a la pepsina las condiciones en que mejor actúa."],
  small: ["<b>Small intestine.</b> Bile and pancreatic juice arrive in the duodenum. Most chemical digestion finishes here and most absorption happens here.", "<b>Intestino delgado.</b> La bilis y el jugo pancreático llegan al duodeno. Aquí termina casi toda la digestión química y ocurre casi toda la absorción."],
  large: ["<b>Large intestine.</b> It takes back water. Microbes use some of the fibre. What remains is stored in the <b>rectum</b> and leaves through the anus: <b>egestion</b>.", "<b>Intestino grueso.</b> Recupera agua. Los microbios aprovechan parte de la fibra. Lo que queda se guarda en el <b>recto</b> y sale por el ano: <b>egestión</b>."]
};
const l1 = {
  id: "l1", tag: TAG, title: ["The bite goes in", "El bocado entra"], skill: ["Tracing the route", "Seguir el recorrido"],
  goal: ["Name the nutrients in a bite, follow the food tube in order and tell mechanical digestion from chemical digestion.", "Nombra los nutrientes de un bocado, sigue el tubo digestivo en orden y distingue la digestión mecánica de la química."],
  steps: [
    (h, done) => {
      say(h, "A <b>nutrient</b> is a substance in food that the body uses for energy, for building and repair, or to control how it works. One bite of pizza holds several: <b>starch</b> (a carbohydrate) in the crust, <b>protein</b> and <b>fat</b> in the cheese, water, vitamins and minerals.", "Un <b>nutriente</b> es una sustancia del alimento que el cuerpo usa para obtener energía, para construir y reparar o para regular su funcionamiento. Un bocado de pizza tiene varios: <b>almidón</b> (un carbohidrato) en la masa, <b>proteína</b> y <b>grasa</b> en el queso, agua, vitaminas y minerales.");
      const [a, c] = two(h); photo(a, "pizza", ["Two slices of pizza on a plate", "Dos porciones de pizza en un plato"]); photo(c, "bread", ["A slice of bread", "Una rebanada de pan"], ["Bread is mostly starch too.", "El pan también es sobre todo almidón."]);
      say(h, "Food moves through one continuous tube, from mouth to anus. Send the bite to each stop.", "El alimento recorre un solo tubo continuo, de la boca al ano. Envía el bocado a cada parada.");
      const v = view3d(h, "A see-through body with the food tube. A glowing bite moves to the stop you choose, while rings squeeze behind it.", "Un cuerpo transparente con el tubo digestivo. Un bocado brillante avanza hasta la parada elegida mientras unos anillos aprietan por detrás.");
      const text = live(h), S = tubeScene(v), keys = ["mouth", "food", "stomach", "small", "large"], seen = new Set();
      const show = i => { S && S.go(i); seen.add(i); text.innerHTML = `<div class="box box--key">${P(STOPS[keys[i]])}</div>`; if (seen.size === 5) done(); };
      chips(h, [["Mouth", "Boca"], ["Oesophagus", "Esófago"], ["Stomach", "Estómago"], ["Small intestine", "Intestino delgado"], ["Large intestine", "Intestino grueso"]], show); h.append(text); show(0);
      words(h, [["nutrient", "nutriente", "a useful substance in food", "sustancia útil del alimento"], ["peristalsis", "peristaltismo", "waves of muscle squeezing that push food along", "ondas de contracción muscular que empujan el alimento"], ["egestion", "egestión", "removal of undigested material", "expulsión de lo no digerido"]]);
    },
    (h, done) => {
      say(h, "<b>Mechanical digestion</b> makes pieces smaller without changing the substances: biting, grinding, stomach churning. <b>Chemical digestion</b> breaks big molecules into different, smaller ones, with the help of enzymes.", "La <b>digestión mecánica</b> hace trozos más pequeños sin cambiar las sustancias: morder, triturar, el revolver del estómago. La <b>digestión química</b> rompe moléculas grandes en otras distintas y más pequeñas, con ayuda de enzimas.");
      h.append(el("h4", "", L("Worked example: a plain cracker", "Ejemplo resuelto: una galleta salada")));
      steps(h, [
        ["Teeth crush the cracker into crumbs. Same starch, smaller pieces: <b>mechanical</b>.", "Los dientes desmenuzan la galleta. El mismo almidón en trozos pequeños: <b>mecánica</b>."],
        ["More surface is now open to saliva, so amylase can reach more starch.", "Ahora hay más superficie abierta a la saliva, así que la amilasa alcanza más almidón."],
        ["Amylase cuts long starch chains into shorter ones and into <b>maltose</b>: <b>chemical</b>.", "La amilasa corta las largas cadenas de almidón en otras cortas y en <b>maltosa</b>: <b>química</b>."],
        ["Maltose tastes sweeter than starch. That taste is a clue that a new substance has formed.", "La maltosa sabe más dulce que el almidón. Ese sabor es una pista de que se ha formado una sustancia nueva."]
      ]);
      box(h, "", "<b>Careful:</b> crumbs are not glucose. Breaking something up is not the same as breaking its molecules apart.", "<b>Cuidado:</b> las migas no son glucosa. Partir algo no es lo mismo que romper sus moléculas.");
      h.append(el("p", "", `<b>${L("Sort these actions.", "Clasifica estas acciones.")}</b>`));
      sorter(h, [
        [["Molars grind an almond", "Las muelas trituran una almendra"], 0, ["Smaller pieces, same substances.", "Trozos pequeños, las mismas sustancias."]],
        [["Pepsin cuts a protein into shorter chains", "La pepsina corta una proteína en cadenas cortas"], 1, ["Molecules change.", "Las moléculas cambian."]],
        [["Stomach walls mix and mash a meal", "Las paredes del estómago mezclan y aplastan la comida"], 0, ["Movement breaks up lumps.", "El movimiento deshace los trozos."]],
        [["Amylase turns starch into maltose", "La amilasa convierte almidón en maltosa"], 1, ["A different substance forms.", "Se forma otra sustancia."]]
      ], [["Mechanical", "Mecánica"], ["Chemical", "Química"]], done);
    },
    (h, done, store) => {
      say(h, "Put the food tube in order. The liver, pancreas and gallbladder are not in the list: food never travels through them.", "Ordena el tubo digestivo. El hígado, el páncreas y la vesícula no están en la lista: el alimento nunca pasa por ellos.");
      ordering(h, ["Tap the parts in the order a bite meets them.", "Toca las partes en el orden en que las encuentra un bocado."], ROUTE, ["That is the whole route: one tube from mouth to anus.", "Ese es el recorrido completo: un tubo de la boca al ano."], () => { store && store.set("traced", true); done(); });
      say(h, "Now find parts on a real teaching model and on a real mouth.", "Ahora encuentra partes en un modelo anatómico real y en una boca real.");
      const [a, c] = two(h);
      spotPhoto(a, "torso", ["A plastic model of a human torso with the organs showing", "Maqueta de un torso humano con los órganos a la vista"], [
        { ask: ["Where does mechanical digestion begin?", "¿Dónde empieza la digestión mecánica?"], tag: ["teeth", "dientes"], at: [[0.46, 0.23, 0.08]], why: ["Teeth in the mouth cut and grind.", "Los dientes de la boca cortan y trituran."], hint: ["Look at the head.", "Mira la cabeza."] },
        { ask: ["Tap the large organ that makes bile.", "Toca el órgano grande que produce la bilis."], tag: ["liver", "hígado"], at: [[0.43, 0.64, 0.1]], why: ["The liver makes bile. Food does not pass through it.", "El hígado produce bilis. El alimento no pasa por él."], hint: ["It is dark reddish brown, under the lungs.", "Es marrón rojizo oscuro, bajo los pulmones."] },
        { ask: ["Tap the long coiled tube where most absorption happens.", "Toca el tubo largo y enrollado donde ocurre casi toda la absorción."], tag: ["small intestine", "intestino delgado"], at: [[0.46, 0.77, 0.1]], why: ["The small intestine: digestion finishes and absorption happens.", "El intestino delgado: termina la digestión y se absorbe."], hint: ["Low in the belly, in loops.", "Abajo en el vientre, en asas."] }
      ]);
      spotPhoto(c, "teeth", ["A close view of front teeth", "Primer plano de los dientes delanteros"], [
        { ask: ["Tap a wide front tooth that slices off a bite.", "Toca un diente delantero ancho que corta el bocado."], tag: ["incisor", "incisivo"], at: [[0.42, 0.36, 0.08], [0.58, 0.36, 0.08]], why: ["Incisors slice; molars at the back grind. Salivary glands near the jaw and under the tongue add saliva.", "Los incisivos cortan; las muelas de atrás trituran. Las glándulas salivales junto a la mandíbula y bajo la lengua añaden saliva."], hint: ["The two big ones in the middle, on top.", "Los dos grandes del centro, arriba."] }
      ]);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["Astronauts swallow food while floating. What still moves it to the stomach?", "Los astronautas tragan flotando. ¿Qué sigue llevando el alimento al estómago?"], [["Waves of muscle squeezing behind the food", "Ondas de músculo que aprietan por detrás", true], ["Gravity pulling the food down the tube", "La gravedad que tira del alimento hacia abajo", false], ["Air from the lungs blowing it along", "Aire de los pulmones que lo va soplando", false], ["Blood flowing inside the food tube", "Sangre que corre por dentro del tubo", false]], ["Peristalsis does not need gravity.", "El peristaltismo no necesita gravedad."], [["What did the rings in the model do?", "¿Qué hacían los anillos del modelo?"]]),
        Q("multi", ["Which things happen in the mouth? Choose all.", "¿Qué ocurre en la boca? Elige todo."], [["Teeth make food into smaller pieces", "Los dientes hacen trozos pequeños", true], ["Saliva moistens the food", "La saliva humedece el alimento", true], ["Amylase starts on starch", "La amilasa empieza con el almidón", true], ["Pepsin digests most of the protein", "La pepsina digiere casi toda la proteína", false]], ["Pepsin works in the stomach, not the mouth.", "La pepsina actúa en el estómago, no en la boca."], []),
        Q("tf", ["The food you swallow passes through the liver on its way to the intestine.", "El alimento que tragas pasa por el hígado de camino al intestino."], null, ["The liver sends bile through ducts; food stays in the tube.", "El hígado envía bilis por conductos; el alimento sigue en el tubo."], [], { a: false })
      ], done);
    }
  ]
};

/* ============================================================ 2 HELPERS */
const l2 = {
  id: "l2", tag: TAG, title: ["Helpers that never meet the food", "Ayudantes que no tocan la comida"], skill: ["Liver, gallbladder and pancreas", "Hígado, vesícula y páncreas"],
  goal: ["Say what each helper organ sends into the intestine, and why smaller fat droplets are digested faster.", "Di qué envía cada órgano ayudante al intestino y por qué las gotas pequeñas de grasa se digieren antes."],
  steps: [
    (h, done) => {
      say(h, "Three organs help from outside the tube. The <b>liver</b> makes <b>bile</b>. The <b>gallbladder</b> stores bile and squeezes it out after a meal. The <b>pancreas</b> sends <b>enzymes</b> and <b>bicarbonate</b>. All of it travels along ducts into the duodenum.", "Tres órganos ayudan desde fuera del tubo. El <b>hígado</b> produce <b>bilis</b>. La <b>vesícula biliar</b> la guarda y la expulsa después de comer. El <b>páncreas</b> envía <b>enzimas</b> y <b>bicarbonato</b>. Todo viaja por conductos hasta el duodeno.");
      photo(h, "ducts", ["Diagram of the liver, gallbladder and pancreas joined to the small intestine by ducts", "Esquema del hígado, la vesícula y el páncreas unidos al intestino delgado por conductos"]);
      say(h, "The labels on this diagram: liver, gallbladder, pancreas, their ducts, and the small intestine.", "En el esquema (en inglés): <b>liver</b> = hígado, <b>gallbladder</b> = vesícula biliar, <b>pancreas</b> = páncreas, <b>duct</b> = conducto, <b>common bile duct</b> = conducto colédoco, <b>stomach</b> = estómago, <b>oesophagus</b> = esófago, <b>small intestine</b> = intestino delgado.");
      say(h, "Food leaving the stomach is acidic. <b>Bicarbonate</b> makes it less acidic, which suits the pancreatic enzymes. <b>Bile</b> is not an enzyme: it <b>emulsifies</b> fat, splitting big blobs into tiny droplets. The fat molecules are still fat. Then <b>lipase</b> digests them chemically.", "El alimento que sale del estómago es ácido. El <b>bicarbonato</b> lo hace menos ácido, lo que conviene a las enzimas del páncreas. La <b>bilis</b> no es una enzima: <b>emulsiona</b> la grasa, dividiendo gotas grandes en gotitas. Las moléculas siguen siendo grasa. Después la <b>lipasa</b> las digiere químicamente.");
      words(h, [["bile", "bilis", "liver liquid that emulsifies fat", "líquido del hígado que emulsiona las grasas"], ["emulsify", "emulsionar", "break fat into many small droplets", "dividir la grasa en muchas gotitas"], ["duct", "conducto", "a small tube that carries a juice", "tubito que lleva un jugo"]]);
      done();
    },
    (h, done) => {
      say(h, "Why do small droplets help? Lipase can only work on the <b>surface</b> of a droplet. Take one cube of fat, 2 × 2 × 2, then cut it into eight small cubes.", "¿Por qué ayudan las gotitas? La lipasa solo puede actuar en la <b>superficie</b> de una gota. Toma un cubo de grasa de 2 × 2 × 2 y córtalo en ocho cubitos.");
      const v = view3d(h, "A yellow cube that splits into eight small cubes, with green enzyme beads moving around and between them.", "Un cubo amarillo que se divide en ocho cubitos, con enzimas verdes moviéndose alrededor y entre ellos.");
      const S = cubeScene(v), out = live(h), seen = new Set();
      const show = i => { S && S.set(i === 1); seen.add(i); out.innerHTML = `<div class="box box--key">${i ? L("8 cubes of side 1: each has 6 faces of area 1, so 8 × 6 = <b>48</b>. Volume 8 × 1 = <b>8</b>.", "8 cubos de lado 1: cada uno tiene 6 caras de área 1, así que 8 × 6 = <b>48</b>. Volumen 8 × 1 = <b>8</b>.") : L("1 cube of side 2: 6 faces of area 4, so 6 × 4 = <b>24</b>. Volume 2 × 2 × 2 = <b>8</b>.", "1 cubo de lado 2: 6 caras de área 4, así que 6 × 4 = <b>24</b>. Volumen 2 × 2 × 2 = <b>8</b>.")}</div>`; popIt(out); if (seen.size === 2) done(); };
      chips(h, [["One big drop", "Una gota grande"], ["Add bile: eight small drops", "Añadir bilis: ocho gotitas"]], show); h.append(out); show(0);
      box(h, "", "Same amount of fat, <b>twice the surface</b>. More lipase can work at once. Bile did not make more fat and did not digest it.", "La misma cantidad de grasa, <b>el doble de superficie</b>. Puede actuar más lipasa a la vez. La bilis no creó grasa ni la digirió.");
    },
    (h, done) => {
      say(h, "Deliver each card to the organ it belongs to.", "Entrega cada tarjeta al órgano que le corresponde.");
      sorter(h, [
        [["Manufactures bile all day", "Fabrica bilis todo el día"], 0, ["The liver makes it.", "La produce el hígado."]],
        [["A small bag that keeps bile until a fatty meal arrives", "Bolsita que guarda la bilis hasta que llega comida grasa"], 1, ["Storage is the gallbladder's job.", "Guardar es tarea de la vesícula."]],
        [["Sends lipase, protease and amylase", "Envía lipasa, proteasa y amilasa"], 2, ["These come from the pancreas.", "Vienen del páncreas."]],
        [["Sends bicarbonate to make stomach contents less acidic", "Envía bicarbonato para reducir la acidez"], 2, ["The pancreas does this.", "Lo hace el páncreas."]],
        [["First to receive the sugar-rich blood coming from the gut", "Es el primero en recibir la sangre con azúcar que viene del intestino"], 0, ["Blood from the intestine goes to the liver first.", "La sangre del intestino va primero al hígado."]]
      ], [["Liver", "Hígado"], ["Gallbladder", "Vesícula"], ["Pancreas", "Páncreas"]], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A comic says “bile is the enzyme that chops fat molecules.” What is the best correction?", "Un cómic dice que «la bilis es la enzima que corta las moléculas de grasa». ¿Cuál es la mejor corrección?"], [["Bile makes small droplets; lipase does the chopping", "La bilis hace gotitas; quien corta es la lipasa", true], ["Bile chops protein; the stomach handles all the fat", "La bilis corta proteína; el estómago hace la grasa", false], ["Bile is made in the pancreas and is a type of lipase", "La bilis se hace en el páncreas y es una lipasa", false], ["Bile stores fat until the body needs the energy", "La bilis guarda grasa hasta que haga falta energía", false]], ["Emulsifying changes droplet size, not molecules.", "Emulsionar cambia el tamaño de las gotas, no las moléculas."], []),
        N(["A cube of side 2 has surface 24. Cut into 8 cubes of side 1, how much surface is gained?", "Un cubo de lado 2 tiene superficie 24. Cortado en 8 cubos de lado 1, ¿cuánta superficie se gana?"], 24, ["units", "unidades"], ["units", "unidades"], ["48 − 24 = 24 more units of surface.", "48 − 24 = 24 unidades más de superficie."], [["Find the new total first.", "Calcula primero el nuevo total."]])
      ], done);
    }
  ]
};

/* ============================================================ 3 ENZYMES */
const ENZ = [
  { e: ["Amylase", "Amilasa"], s: ["Starch", "Almidón"], p: ["shorter chains and maltose", "cadenas cortas y maltosa"], col: "#ffc45c" },
  { e: ["Protease (such as pepsin)", "Proteasa (como la pepsina)"], s: ["Protein", "Proteína"], p: ["shorter chains, then amino acids", "cadenas cortas y luego aminoácidos"], col: "#ff8fa3" },
  { e: ["Lipase", "Lipasa"], s: ["Fat", "Grasa"], p: ["fatty acids and other small parts", "ácidos grasos y otras piezas pequeñas"], col: "#ffe08a" },
  { e: ["Maltase", "Maltasa"], s: ["Maltose", "Maltosa"], p: ["glucose + glucose", "glucosa + glucosa"], col: "#6ef2b5" },
  { e: ["Lactase", "Lactasa"], s: ["Lactose (milk sugar)", "Lactosa (azúcar de la leche)"], p: ["glucose + galactose", "glucosa + galactosa"], col: "#b58cff" }
];
/* each active site is a line of points from (0,0) to (52,0); depth goes down into the enzyme */
const SH = [[[0, 0], [26, 24], [52, 0]], [[0, 0], [0, 22], [52, 22], [52, 0]], [[0, 0], [8, 18], [18, 27], [34, 27], [44, 18], [52, 0]], [[0, 0], [13, 22], [26, 6], [39, 22], [52, 0]], [[0, 0], [0, 12], [22, 12], [22, 28], [52, 28], [52, 0]]];
const depthAt = (pts, x) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if (x1 > x0 && x >= x0 && x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return 0; };
const enzymeArt = (sh, k, fit, split) => {
  const ok = sh === k, pts = SH[k], mid = depthAt(pts, 26), y = split ? 24 : !fit ? 18 : ok ? 70 : 54, col = ENZ[k].col;
  const at = list => list.map(([a, b]) => `${134 + a},${y + b}`).join(" ");
  const left = [[0, -16], ...pts.filter(p => p[0] < 26 || (p[0] === 0)), [26, mid], [26, -16]], right = [[26, -16], [26, mid], ...pts.filter(p => p[0] > 26), [52, -16]];
  return `<svg viewBox="0 0 320 180" width="100%" style="max-width:420px" aria-hidden="true">
    <polygon points="60,70 ${SH[sh].map(([a, b]) => `${134 + a},${70 + b}`).join(" ")} 260,70 260,160 60,160" fill="#6d4a86" stroke="#d9b8ff" stroke-width="3"/>
    <polygon transform="translate(${split ? -46 : 0} 0)" points="${at(left)}" fill="${col}" stroke="${split ? "#241433" : col}" stroke-width="2"/>
    <polygon transform="translate(${split ? 46 : 0} 0)" points="${at(right)}" fill="${col}" stroke="${split ? "#241433" : col}" stroke-width="2"/>
    <text x="160" y="142" fill="#fff" font-size="15" text-anchor="middle">${L("active site", "sitio activo")} ${fit && !ok ? "✕" : fit || split ? "✓" : ""}</text></svg>`;
};
function enzymeBench(host, done) {
  let e = 0, s = 0, used = 0; const solved = new Set();
  const art = el("div"), out = live(host);
  const draw = (fit, split) => (art.innerHTML = enzymeArt(e, s, fit, split));
  const reset = () => { draw(false, false); out.innerHTML = ""; };
  host.append(el("p", "", `<b>${L("1. Choose an enzyme", "1. Elige una enzima")}</b>`)); chips(host, ENZ.map(x => x.e), i => { e = i; used = 0; reset(); });
  host.append(el("p", "", `<b>${L("2. Choose a substrate", "2. Elige un sustrato")}</b>`)); chips(host, ENZ.map(x => x.s), i => { s = i; reset(); });
  const r = el("div", "row");
  r.append(btn(L("Bring them together", "Juntarlos"), () => {
    if (e !== s) { draw(true, false); shake(art); out.innerHTML = `<div class="fb no">${L("No product: this substrate does not fit that active site.", "Sin producto: este sustrato no encaja en ese sitio activo.")}</div>`; return; }
    draw(true, false); used++; solved.add(e);
    setTimeout(() => { if (!art.isConnected) return; draw(false, true); out.innerHTML = `<div class="fb ok">${L("Products", "Productos")}: <b>${P(ENZ[e].p)}</b>. ${L("The enzyme is unchanged and ready again. Molecules it has processed", "La enzima queda igual y lista otra vez. Moléculas que ha procesado")}: <b>${used}</b>.</div>`; if (solved.size >= 3) done && done(); }, reduced() ? 50 : 500);
  }, "b--amber"));
  host.append(r, art, out); reset();
}
const l3 = {
  id: "l3", tag: TAG, title: ["The right shape for the job", "La forma justa para el trabajo"], skill: ["Enzymes and substrates", "Enzimas y sustratos"],
  goal: ["Explain the active site, match enzymes to substrates and name the products.", "Explica el sitio activo, empareja enzimas y sustratos y nombra los productos."],
  steps: [
    (h, done) => {
      say(h, "An <b>enzyme</b> is a protein that speeds up a reaction. The molecule it works on is its <b>substrate</b>. The substrate fits into a pocket called the <b>active site</b>. Afterwards the products leave and the same enzyme can work again: it is not used up.", "Una <b>enzima</b> es una proteína que acelera una reacción. La molécula sobre la que actúa es su <b>sustrato</b>. El sustrato encaja en un hueco llamado <b>sitio activo</b>. Después los productos se van y la misma enzima puede volver a actuar: no se gasta.");
      say(h, "Each enzyme fits only certain substrates. If heat or strong acid changes the enzyme's shape, the substrate may no longer fit well. The shapes below are a model; real molecules are three-dimensional and flex a little.", "Cada enzima encaja solo con ciertos sustratos. Si el calor o un ácido fuerte cambian la forma de la enzima, el sustrato puede dejar de encajar bien. Las formas de abajo son un modelo; las moléculas reales son tridimensionales y algo flexibles.");
      table(h, [["Enzyme", "Enzima"], ["Substrate", "Sustrato"], ["Products", "Productos"]], ENZ.map(x => [x.e, x.s, x.p]), ["Digestive enzymes", "Enzimas digestivas"]);
      words(h, [["substrate", "sustrato", "the molecule an enzyme acts on", "molécula sobre la que actúa una enzima"], ["active site", "sitio activo", "the part of the enzyme where the substrate fits", "parte de la enzima donde encaja el sustrato"]]);
      done();
    },
    (h, done) => {
      say(h, "Make three different products. Try a wrong pair too, and watch what happens.", "Consigue tres productos distintos. Prueba también una pareja equivocada y mira qué pasa.");
      enzymeBench(h, done);
    },
    (h, done, store) => {
      say(h, "Lactase sits on the lining of the small intestine. With <b>fewer lactase sites</b>, more lactose arrives whole in the large intestine. Bacteria there break it down and release gas.", "La lactasa está en la pared del intestino delgado. Con <b>menos lactasa</b>, llega más lactosa entera al intestino grueso. Allí las bacterias la descomponen y producen gas.");
      say(h, "You want to test whether the <b>amount of lactase</b> changes how much lactose is split. Plan the second tube. The first tube has 10 lactose pairs, 2 drops of lactase, 5 minutes.", "Quieres probar si la <b>cantidad de lactasa</b> cambia cuánta lactosa se divide. Planifica el segundo tubo. El primero tiene 10 pares de lactosa, 2 gotas de lactasa, 5 minutos.");
      const v = [1, 0, 0], out = live(h);
      const rows = [[["Lactase", "Lactasa"], [["2 drops", "2 gotas"], ["6 drops", "6 gotas"]]], [["Lactose pairs", "Pares de lactosa"], [["10", "10"], ["20", "20"]]], [["Time", "Tiempo"], [["5 min", "5 min"], ["15 min", "15 min"]]]];
      v[0] = 0;
      rows.forEach((r, k) => { h.append(el("p", "", `<b>${P(r[0])}</b>`)); chips(h, r[1], i => { v[k] = i; out.innerHTML = ""; }); });
      const row = el("div", "row"); row.append(btn(L("Run both tubes", "Probar los dos tubos"), () => {
        const fair = v[0] === 1 && v[1] === 0 && v[2] === 0;
        if (fair) { store && store.set("fair", true); out.innerHTML = `<div class="fb ok">${L("Fair test: only the lactase changed. In this practice model tube 1 splits 4 pairs and tube 2 splits 10. The difference can be linked to the lactase.", "Prueba justa: solo cambió la lactasa. En este modelo el tubo 1 divide 4 pares y el tubo 2 divide 10. La diferencia se puede atribuir a la lactasa.")}</div>`; popIt(out); done(); }
        else { shake(out); out.innerHTML = `<div class="fb no">${v[0] === 0 ? L("The lactase is the same in both tubes, so you cannot test its effect.", "La lactasa es igual en los dos tubos, así que no puedes probar su efecto.") : L("You changed more than the lactase. Which change caused any difference? Keep pairs and time the same.", "Cambiaste algo más que la lactasa. ¿Cuál causaría la diferencia? Mantén iguales los pares y el tiempo.")}</div>`; }
      }, "b--amber")); h.append(row, out); sim(h);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A mystery tube ends with glucose and galactose. Which sugar and enzyme started in it?", "Un tubo misterioso acaba con glucosa y galactosa. ¿Qué azúcar y qué enzima había al principio?"], [["Lactose with lactase", "Lactosa con lactasa", true], ["Maltose with maltase", "Maltosa con maltasa", false], ["Starch with lipase", "Almidón con lipasa", false], ["Protein with pepsin", "Proteína con pepsina", false]], ["Galactose is the clue: it comes from lactose.", "La galactosa es la pista: viene de la lactosa."], []),
        Q("tf", ["After splitting one maltose, a maltase molecule is destroyed.", "Después de dividir una maltosa, la molécula de maltasa queda destruida."], null, ["It is released unchanged and can split another.", "Queda libre sin cambios y puede dividir otra."], [], { a: false }),
        N(["A maltase splits 6 maltose molecules completely. How many glucose units are there?", "Una maltasa divide por completo 6 moléculas de maltosa. ¿Cuántas unidades de glucosa quedan?"], 12, ["units", "unidades", "glucose", "glucosa"], ["glucose units", "unidades de glucosa"], ["Each maltose gives 2 glucose: 6 × 2 = 12.", "Cada maltosa da 2 glucosas: 6 × 2 = 12."], [])
      ], done);
    }
  ]
};

/* ============================================================ 4 ABSORPTION */
function pairLab(host, done, store) {
  let split = 6, cap = 8; const seen = new Set();
  const out = live(host);
  const dot = (n, col, txt) => `<div><b>${txt}: ${n}</b><div class="dots">${`<i style="background:${col}"></i>`.repeat(n)}</div></div>`;
  const draw = () => {
    const made = split * 2, crossed = Math.min(made, cap), wait = made - crossed, whole = 10 - split;
    out.innerHTML = `<div class="box">${dot(whole, "#b58cff", L("Pairs still whole", "Pares sin dividir"))}${dot(made, "#ffd45c", L("Singles made", "Unidades formadas"))}${dot(crossed, "#6ef2b5", L("Crossed the lining", "Han cruzado la pared"))}${dot(wait, "#ff8fa3", L("Singles waiting", "Unidades esperando"))}</div>
    <div class="box box--key">${wait ? L("The limit now is <b>transport</b>: the lining is full.", "Ahora el límite es el <b>transporte</b>: la pared está llena.") : whole ? L("The limit now is <b>splitting</b>: whole pairs cannot cross.", "Ahora el límite es la <b>división</b>: los pares enteros no cruzan.") : L("Everything split and everything crossed.", "Todo dividido y todo absorbido.")}</div>`;
    seen.add(`${split}-${cap}`);
  };
  slider(host, L("Pairs split by lactase (of 10)", "Pares divididos por la lactasa (de 10)"), 0, 10, 1, split, v => v, v => { split = v; draw(); });
  host.append(el("p", "", `<b>${L("Transport capacity of the lining, singles per run", "Capacidad de transporte de la pared, unidades por ronda")}</b>`));
  chips(host, [["8", "8"], ["12", "12"]], i => { cap = i ? 12 : 8; draw(); });
  host.append(out); draw();
}
const l4 = {
  id: "l4", tag: TAG, title: ["Across the lining", "A través de la pared"], skill: ["Absorption and surface", "Absorción y superficie"],
  goal: ["Explain how villi speed up absorption, where each product goes and what limits the process.", "Explica cómo las vellosidades aceleran la absorción, adónde va cada producto y qué limita el proceso."],
  steps: [
    (h, done) => {
      say(h, "<b>Absorption</b> means small products pass through the lining of the intestine into the blood or the lymph. Digestion alone is not enough: sugar still inside the tube is not yet inside your body's tissues.", "La <b>absorción</b> es el paso de los productos pequeños a través de la pared del intestino hacia la sangre o la linfa. No basta con digerir: el azúcar que sigue dentro del tubo aún no está en tus tejidos.");
      say(h, "The lining is covered in finger-like <b>villi</b>, and their cells carry even tinier <b>microvilli</b>. This gives a huge surface. The lining is very <b>thin</b> and each villus has <b>capillaries</b>, so the distance into the blood is short.", "La pared está cubierta de <b>vellosidades</b> en forma de dedo, y sus células tienen <b>microvellosidades</b> aún más pequeñas. Así la superficie es enorme. La pared es muy <b>fina</b> y cada vellosidad tiene <b>capilares</b>, así que la distancia hasta la sangre es corta.");
      const v = view3d(h, "A gut lining, either folded into villi with many sugar drops crossing, or flat with fewer crossing.", "Una pared intestinal, plegada en vellosidades con muchas gotas cruzando, o plana con menos.");
      const S = villiScene(v), seen = new Set([0]);
      chips(h, [["Folded, with villi", "Plegada, con vellosidades"], ["Flat", "Plana"]], i => { S && S.set(i === 0); seen.add(i); if (seen.size === 2) done(); });
      spotPhoto(h, "villi", ["A stained microscope slice cut across many villi", "Corte teñido al microscopio a través de muchas vellosidades"], [
        { ask: ["This slice cuts villi crosswise, like slicing carrots. Tap the middle of one villus.", "Este corte atraviesa las vellosidades, como rodajas de zanahoria. Toca el centro de una."], tag: ["villus", "vellosidad"], at: [[0.53, 0.07, 0.055], [0.05, 0.07, 0.055], [0.19, 0.03, 0.055], [0.32, 0.03, 0.055], [0.41, 0.11, 0.055], [0.65, 0.04, 0.055], [0.78, 0.03, 0.055], [0.93, 0.05, 0.055], [0.13, 0.18, 0.055], [0.27, 0.18, 0.055], [0.45, 0.25, 0.055], [0.58, 0.21, 0.055], [0.72, 0.16, 0.055], [0.85, 0.14, 0.055], [0.06, 0.29, 0.055], [0.21, 0.36, 0.055], [0.33, 0.32, 0.055], [0.52, 0.39, 0.055], [0.66, 0.33, 0.055], [0.79, 0.31, 0.055], [0.91, 0.26, 0.055], [0.08, 0.44, 0.055], [0.40, 0.43, 0.055], [0.70, 0.45, 0.055], [0.86, 0.43, 0.055], [0.97, 0.44, 0.055], [0.04, 0.57, 0.055], [0.18, 0.55, 0.055], [0.32, 0.53, 0.055], [0.47, 0.58, 0.055], [0.59, 0.53, 0.055], [0.78, 0.57, 0.055], [0.92, 0.56, 0.055], [0.08, 0.70, 0.055], [0.25, 0.70, 0.055], [0.38, 0.70, 0.055], [0.56, 0.72, 0.055], [0.70, 0.68, 0.055], [0.90, 0.69, 0.055], [0.18, 0.83, 0.055], [0.29, 0.86, 0.055], [0.46, 0.83, 0.055], [0.64, 0.86, 0.055], [0.81, 0.82, 0.055], [0.06, 0.95, 0.055], [0.37, 0.95, 0.055], [0.53, 0.95, 0.055], [0.76, 0.95, 0.055], [0.91, 0.93, 0.055]], why: ["Each ring is one villus: lining cells outside, capillaries and a lymph vessel in the middle.", "Cada anillo es una vellosidad: células de la pared por fuera, capilares y un vaso linfático en el centro."], hint: ["Aim for the centre of a purple ring.", "Apunta al centro de un anillo morado."] }
      ]);
    },
    (h, done) => {
      h.append(el("h4", "", L("Worked example: folding paper", "Ejemplo resuelto: plegar papel")));
      steps(h, [
        ["A 10 cm gap holds a flat strip of paper 10 cm long.", "Un hueco de 10 cm admite una tira plana de 10 cm."],
        ["The same gap holds a 30 cm strip if you fold it like a fan.", "El mismo hueco admite una tira de 30 cm si la pliegas como un abanico."],
        ["Same width, so the area is 30 ÷ 10 = <b>3 times</b> as much.", "Misma anchura, así que hay 30 ÷ 10 = <b>3 veces</b> más área."],
        ["Folding did not create paper. You used a longer strip, and folding made it fit.", "Plegar no creó papel. Usaste una tira más larga y el plegado hizo que cupiera."]
      ]);
      h.append(el("h4", "", L("Who goes where", "Adónde va cada cosa")));
      table(h, [["Absorbed", "Se absorbe"], ["Enters", "Entra en"], ["Then", "Después"]], [
        [["Glucose and amino acids", "Glucosa y aminoácidos"], ["blood capillaries", "capilares sanguíneos"], ["liver, then heart, then body cells", "hígado, corazón y células del cuerpo"]],
        [["Most fat products", "La mayoría de las grasas"], ["lymph vessels", "vasos linfáticos"], ["they join the blood later", "más tarde pasan a la sangre"]],
        [["Water", "Agua"], ["blood", "sangre"], ["small intestine, and more in the large intestine", "intestino delgado y más en el grueso"]]
      ], ["Where products go", "Destino de los productos"]);
      say(h, "The liver can store some glucose as <b>glycogen</b>. <b>Fibre</b> is not digested by our enzymes: it adds bulk that helps the gut muscles move material, microbes use some, and the rest is egested.", "El hígado puede guardar glucosa en forma de <b>glucógeno</b>. La <b>fibra</b> no la digieren nuestras enzimas: aporta volumen que ayuda a los músculos del intestino, los microbios usan parte y el resto se expulsa.");
      done();
    },
    (h, done, store) => {
      say(h, "Ten lactose pairs arrive. Each split pair gives 2 singles. Find a setting where <b>all 10 pairs are split</b> and see what still waits. Then raise the transport capacity.", "Llegan 10 pares de lactosa. Cada par dividido da 2 unidades. Busca un ajuste con <b>los 10 pares divididos</b> y mira qué queda esperando. Después sube la capacidad de transporte.");
      pairLab(h, done, store); sim(h);
      questionSet(h, [
        N(["All 10 pairs split and the capacity is 12. How many singles are left waiting?", "Los 10 pares se dividen y la capacidad es 12. ¿Cuántas unidades quedan esperando?"], 8, ["singles", "units", "unidades"], ["singles", "unidades"], ["20 made, 12 cross, 20 − 12 = 8 wait.", "Se forman 20, cruzan 12, esperan 20 − 12 = 8."], [["First find how many singles are made.", "Calcula primero cuántas unidades se forman."]])
      ], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["An illness flattens many villi. Why might the person absorb less, even with normal enzymes?", "Una enfermedad aplana muchas vellosidades. ¿Por qué la persona podría absorber menos, aun con enzimas normales?"], [["There is less surface for products to cross", "Hay menos superficie por donde cruzar", true], ["The stomach can no longer churn the food", "El estómago ya no puede revolver la comida", false], ["The liver stops making any bile for fats", "El hígado deja de producir bilis para grasas", false], ["Food skips the small intestine completely", "La comida se salta el intestino delgado", false]], ["Less surface means fewer places to cross at once.", "Menos superficie significa menos sitios por donde cruzar a la vez."], []),
        Q("multi", ["Which are absorbed into blood capillaries in the villi? Choose all.", "¿Cuáles pasan a los capilares de las vellosidades? Elige todos."], [["Glucose", "Glucosa", true], ["Amino acids", "Aminoácidos", true], ["Whole starch chains", "Cadenas enteras de almidón", false], ["Fibre", "Fibra", false]], ["Starch must be digested first; fibre stays in the tube.", "El almidón debe digerirse antes; la fibra sigue en el tubo."], []),
        N(["A 12 cm flat strip is replaced by a 48 cm folded strip of the same width. How many times the area?", "Una tira plana de 12 cm se cambia por una plegada de 48 cm de la misma anchura. ¿Cuántas veces más área?"], 4, ["times", "x", "veces"], ["times", "veces"], ["48 ÷ 12 = 4.", "48 ÷ 12 = 4."], [])
      ], done);
    }
  ]
};

/* ============================================================ 5 ENERGY AND BUILDING */
const l5 = {
  id: "l5", tag: TAG, title: ["Power for a run", "Energía para correr"], skill: ["Respiration and metabolism", "Respiración y metabolismo"],
  goal: ["Trace oxygen and glucose to a muscle, say what respiration makes, and list what nutrients build.", "Sigue el oxígeno y la glucosa hasta un músculo, di qué produce la respiración y qué construyen los nutrientes."],
  steps: [
    (h, done) => {
      photo(h, "runner", ["Runners on a curved athletics track", "Corredores en la curva de una pista de atletismo"]);
      say(h, "A muscle needs two deliveries. <b>Glucose</b> comes from digested food (or from stored glycogen). <b>Oxygen</b> comes from the lungs. Blood carries both. Inside cells, <b>aerobic respiration</b> releases energy:", "Un músculo necesita dos entregas. La <b>glucosa</b> viene del alimento digerido (o del glucógeno almacenado). El <b>oxígeno</b> viene de los pulmones. La sangre lleva ambos. Dentro de las células, la <b>respiración aerobia</b> libera energía:");
      box(h, "box--key", "<b>glucose + oxygen → carbon dioxide + water</b>, releasing energy that is captured in <b>ATP</b>, plus heat.", "<b>glucosa + oxígeno → dióxido de carbono + agua</b>, y se libera energía que se guarda en <b>ATP</b>, además de calor.");
      say(h, "It begins in the fluid of the cell and many later steps happen inside the <b>mitochondria</b>. <b>ATP</b> is the small molecule that passes energy to jobs such as muscle contraction. Carbon dioxide goes back in the blood and is breathed out.", "Empieza en el líquido de la célula y muchos pasos posteriores ocurren dentro de las <b>mitocondrias</b>. El <b>ATP</b> es la molécula pequeña que entrega energía a tareas como la contracción muscular. El dióxido de carbono vuelve por la sangre y se espira.");
      const v = view3d(h, "Lungs and intestine send oxygen and glucose to a muscle cell with mitochondria; carbon dioxide returns to the lungs.", "Pulmones e intestino envían oxígeno y glucosa a una célula muscular con mitocondrias; el dióxido de carbono vuelve a los pulmones.");
      const S = muscleScene(v), out = live(h), seen = new Set();
      const show = i => { S && S.pace([1, 2.2, 3.4][i]); seen.add(i); out.innerHTML = `<div class="box">${[["Resting: cells still need energy to pump, repair and keep warm.", "En reposo: las células siguen necesitando energía para bombear, reparar y mantener el calor."], ["Walking: ATP is used faster, so respiration speeds up.", "Caminando: se gasta ATP más deprisa y la respiración celular se acelera."], ["Running: breathing and heart rate rise to deliver more and remove more.", "Corriendo: suben la respiración y el pulso para entregar más y retirar más."]].map(P)[i]}</div>`; if (seen.size === 3) done(); };
      chips(h, [["Rest", "Reposo"], ["Walk", "Caminar"], ["Run", "Correr"]], show); h.append(out); show(0);
    },
    (h, done) => {
      say(h, "Three words that get mixed up. Sort the clues.", "Tres palabras que se confunden. Clasifica las pistas.");
      sorter(h, [
        [["Air moves in and out of the lungs", "El aire entra y sale de los pulmones"], 0, ["Moving air is breathing.", "Mover aire es ventilar (respirar)."]],
        [["Starch is cut into sugars inside the gut", "El almidón se corta en azúcares dentro del intestino"], 1, ["Breaking food down is digestion.", "Descomponer alimento es digestión."]],
        [["A leg cell uses glucose and oxygen to make ATP", "Una célula de la pierna usa glucosa y oxígeno para formar ATP"], 2, ["Releasing energy in cells is respiration.", "Liberar energía en las células es respiración celular."]],
        [["A sleeping person's brain cells release energy", "Las neuronas de alguien dormido liberan energía"], 2, ["Respiration never stops.", "La respiración celular no se detiene."]]
      ], [["Breathing", "Ventilación"], ["Digestion", "Digestión"], ["Cellular respiration", "Respiración celular"]], done);
    },
    (h, done) => {
      say(h, "<b>Metabolism</b> means <b>all</b> the chemical reactions in your body: the ones that break molecules down and the ones that build them up. Food is not only fuel, it is also building material.", "El <b>metabolismo</b> son <b>todas</b> las reacciones químicas del cuerpo: las que descomponen moléculas y las que las construyen. La comida no es solo combustible, también es material de construcción.");
      table(h, [["From food", "Del alimento"], ["Used to", "Sirve para"]], [
        [["Amino acids", "Aminoácidos"], ["build new proteins for growth and repair", "construir proteínas nuevas para crecer y reparar"]],
        [["Fats", "Grasas"], ["build cell membranes and store energy", "formar membranas celulares y guardar energía"]],
        [["Vitamin C", "Vitamina C"], ["help make collagen in skin and gums", "ayudar a fabricar colágeno en piel y encías"]],
        [["Iron", "Hierro"], ["make haemoglobin, which carries oxygen", "fabricar hemoglobina, que transporta oxígeno"]],
        [["Water", "Agua"], ["the liquid in which reactions happen and things are carried", "el líquido donde ocurren las reacciones y se transporta todo"]]
      ], ["What nutrients are used for", "Para qué sirven los nutrientes"]);
      say(h, "Vitamins, minerals and water are essential but do <b>not</b> give food energy.", "Las vitaminas, los minerales y el agua son imprescindibles pero <b>no</b> aportan energía.");
      h.append(el("p", "", `<b>${L("Build up or break down?", "¿Construir o descomponer?")}</b>`));
      sorter(h, [
        [["Joining amino acids into new muscle protein", "Unir aminoácidos en proteína muscular nueva"], 0, ["Small pieces joined: building.", "Se unen piezas pequeñas: construir."]],
        [["Respiring glucose", "Respirar glucosa en las células"], 1, ["A larger molecule is broken down.", "Se descompone una molécula mayor."]],
        [["Linking glucose units into glycogen", "Enlazar glucosas en glucógeno"], 0, ["Building a store.", "Se construye una reserva."]]
      ], [["Builds up", "Construye"], ["Breaks down", "Descompone"]], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["Why does a rower's breathing speed up during a race?", "¿Por qué una remera respira más deprisa durante una regata?"], [["Muscles respire faster, needing oxygen and making CO₂", "Los músculos respiran más y piden oxígeno y dan CO₂", true], ["The stomach needs air to push food to the muscles", "El estómago necesita aire para llevar comida al músculo", false], ["The lungs make glucose from the extra fresh air", "Los pulmones fabrican glucosa con el aire extra", false], ["Mitochondria travel to the lungs to collect oxygen", "Las mitocondrias van a los pulmones por oxígeno", false]], ["Faster ATP use means faster respiration.", "Gastar ATP más deprisa exige respirar más."], []),
        Q("one", ["A muscle cell has respired glucose with oxygen. Which list shows what it ends up with?", "Una célula muscular ha usado glucosa y oxígeno. ¿Qué lista muestra lo que obtiene?"], [["Carbon dioxide, water and usable energy", "Dióxido de carbono, agua y energía útil", true], ["Oxygen, glucose and a store of fresh bile", "Oxígeno, glucosa y una reserva de bilis", false], ["Amino acids, fats and some fibre bulk", "Aminoácidos, grasas y algo de fibra", false], ["Starch, maltose and more stomach acid", "Almidón, maltosa y más ácido gástrico", false]], ["Oxygen and glucose go in; carbon dioxide and water come out, and energy is captured in ATP.", "Entran oxígeno y glucosa; salen dióxido de carbono y agua, y la energía pasa al ATP."], []),
        Q("tf", ["Extra iron in a meal gives a runner more food Calories.", "Más hierro en una comida da más Calorías a un corredor."], null, ["Minerals give no food energy. Iron helps make haemoglobin.", "Los minerales no dan energía. El hierro ayuda a fabricar hemoglobina."], [], { a: false })
      ], done);
    }
  ]
};

/* ============================================================ 6 THE PACKET */
const PACK = [
  { n: ["Bar A: Orchard Oat", "Barrita A: avena y fruta"], g: 20, per: 6, cal: 80, fib: 2, sug: 4 },
  { n: ["Bar B: Seed Crunch", "Barrita B: semillas"], g: 30, per: 4, cal: 130, fib: 2.5, sug: 3 }
];
const fmt = v => dec(Math.round(v * 10) / 10);
const label = (p, k = 1) => `<div class="nflabel"><b>${L("Nutrition Facts", "Información nutricional")}</b><span>${P(p.n)}</span><hr>
  <p>${L("Servings per package", "Raciones por envase")}: ${p.per}</p><p><b>${L("Serving size", "Tamaño de ración")}: ${p.g} g</b></p><hr>
  <p class="big">${L("Calories", "Calorías")} <b>${fmt(p.cal * k)}</b></p><hr>
  <p>${L("Dietary fibre", "Fibra alimentaria")} <b>${fmt(p.fib * k)} g</b></p><p>${L("Total sugars", "Azúcares totales")} <b>${fmt(p.sug * k)} g</b></p></div>`;
function servingCards(host, done) {
  let which = 0, n = 1; const seen = new Set();
  const out = live(host);
  const draw = () => {
    const p = PACK[which];
    out.innerHTML = `<div class="bins"><div>${label(p)}</div><div class="bin"><b>${L("What you actually eat", "Lo que comes de verdad")}</b><div class="serve">${`<i></i>`.repeat(n)}</div><p>${n} ${L("servings", "raciones")} = <b>${n * p.g} g</b></p><p>${L("Calories", "Calorías")}: <b>${fmt(n * p.cal)}</b></p><p>${L("Fibre", "Fibra")}: <b>${fmt(n * p.fib)} g</b></p><p>${L("Sugars", "Azúcares")}: <b>${fmt(n * p.sug)} g</b></p></div></div>`;
    seen.add(n); if (seen.size >= 3) done && done();
  };
  chips(host, PACK.map(p => p.n), i => { which = i; draw(); });
  slider(host, L("Servings eaten", "Raciones comidas"), 1, 4, 1, 1, v => v, v => { n = v; draw(); });
  host.append(out); draw();
}
function tripBrief(host, done, store) {
  const out = live(host);
  host.append(el("p", "", L("A school walking club asks: “Which bar gives <b>more fibre</b> for the <b>same mass</b> of food?” Choose first. The equal-mass totals appear after your attempt.", "Un club de senderismo pregunta: «¿Qué barrita da <b>más fibra</b> con la <b>misma masa</b> de alimento?» Elige primero. Los totales para masas iguales aparecen después de tu intento.")));
  const cards = el("div", "bins", PACK.map(p => `<div>${label(p)}</div>`).join("")); host.append(cards);
  let tried = false;
  chips(host, [["I choose A", "Elijo A"], ["I choose B", "Elijo B"]], i => {
    tried = true; const ok = i === 0;
    out.innerHTML = `<div class="fb ${ok ? "ok" : "no"}">${ok ? L("Yes, A.", "Sí, la A.") : L("Look again at equal masses: A.", "Mira con masas iguales: la A.")} ${L("60 g is 3 servings of A and 2 of B. A: fibre 6 g, sugars 12 g. B: fibre 5 g, sugars 6 g. B would suit someone who wants less sugar. Before saying one bar is better overall, ask about another nutrient, such as salt or protein.", "60 g son 3 raciones de A y 2 de B. A: 6 g de fibra y 12 g de azúcares. B: 5 g de fibra y 6 g de azúcares. La B conviene a quien quiera menos azúcar. Antes de decir que una es mejor en general, pregunta por otro nutriente, como la sal o las proteínas.")}</div>`;
    popIt(out); if (tried) { store && store.set("equal", true); done && done(); }
  }, -1);
  host.append(out);
}
const l6 = {
  id: "l6", tag: TAG, title: ["Reading the packet", "Leer la etiqueta"], skill: ["Labels and fair comparison", "Etiquetas y comparación justa"],
  goal: ["Read serving information, scale it, and compare foods using equal masses.", "Lee la información por ración, escálala y compara alimentos con masas iguales."],
  steps: [
    (h, done) => {
      say(h, "Every number on a label belongs to <b>one serving</b>. Check the <b>serving size</b> in grams and the <b>servings per package</b> first. A food <b>Calorie</b> is a unit of energy (1 food Calorie = 1 kilocalorie).", "Cada número de una etiqueta corresponde a <b>una ración</b>. Mira primero el <b>tamaño de la ración</b> en gramos y las <b>raciones por envase</b>. Una <b>Caloría</b> de alimento es una unidad de energía (1 Caloría alimentaria = 1 kilocaloría).");
      h.append(el("div", "bins", `<div>${label(PACK[0])}</div>`));
      say(h, "This package holds 6 servings of 20 g, so the whole package is 120 g and 480 Calories.", "Este envase tiene 6 raciones de 20 g, así que el envase entero pesa 120 g y aporta 480 Calorías.");
      words(h, [["serving size", "tamaño de ración", "the amount the numbers refer to", "cantidad a la que se refieren los números"], ["Calorie", "Caloría", "a unit of food energy", "unidad de energía de los alimentos"]]);
      done();
    },
    (h, done) => {
      say(h, "Move the slider: every number scales by the number of servings.", "Mueve el control: todos los números se multiplican por el número de raciones.");
      servingCards(h, done);
    },
    (h, done, store) => { tripBrief(h, done, store); sim(h); },
    (h, done) => {
      calcToggle(h);
      questionSet(h, [
        N(["A yoghurt pot lists 90 Calories per 100 g. You eat 250 g. How many Calories is that?", "Un yogur indica 90 Calorías por 100 g. Comes 250 g. ¿Cuántas Calorías son?"], 225, ["calories", "calorías", "calorias", "kcal", "cal"], ["Calories", "Calorías"], ["250 g is 2.5 lots of 100 g: 90 × 2.5 = 225.", "250 g son 2,5 veces 100 g: 90 × 2,5 = 225."], [["How many lots of 100 g are in 250 g?", "¿Cuántas veces caben 100 g en 250 g?"]]),
        Q("one", ["Soup X: 6 g fibre per 300 g tin. Soup Y: 5 g fibre per 200 g pot. Which has more fibre per 100 g?", "Sopa X: 6 g de fibra por lata de 300 g. Sopa Y: 5 g por envase de 200 g. ¿Cuál tiene más fibra por 100 g?"], [["Soup Y, with 2.5 g per 100 g", "La sopa Y, con 2,5 g por 100 g", true], ["Soup X, with 6 g per 100 g", "La sopa X, con 6 g por 100 g", false], ["Soup X, because 6 beats 5", "La sopa X, porque 6 es más que 5", false], ["They are exactly the same", "Son exactamente iguales", false]], ["X: 6 ÷ 3 = 2 g. Y: 5 ÷ 2 = 2.5 g.", "X: 6 ÷ 3 = 2 g. Y: 5 ÷ 2 = 2,5 g."], [])
      ], done);
    }
  ]
};

export const LESSONS = [l1, l2, l3, l4, l5, l6];
