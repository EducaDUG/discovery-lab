/* The six lessons of the Cells Revision Hub. Each one: watch, worked example, guided attempt, then on your own.
   Strings are [English, Spanish]. */
import { L, P, el, btn, shake, popIt, reduced, questionSet, steps, words, calcToggle } from "../../../../../../engine/hub/hub.js?v=3";
import { Q, N, say, box, sim, table, photo, sorter, spotPhoto, ordering, loop, canvas } from "./kit.js?v=1";
import { cellScene, specialScene, osmosisScene, balanceScene } from "./labs3d.js?v=2";

const TAG = ["Lesson", "Lección"];
const chips = (host, list, pick, first = 0) => {
  const c = el("div", "chips");
  list.forEach((t, i) => { const b = el("button", "", P(t)); b.type = "button"; b.setAttribute("aria-pressed", i === first); b.addEventListener("click", () => { [...c.children].forEach(x => x.setAttribute("aria-pressed", x === b)); pick(i); }); c.append(b); });
  host.append(c); return c;
};
const slider = (host, label, min, max, step, value, fmt, on) => {
  const w = el("label", "", `<b>${label}</b> <output></output>`), r = el("input"); r.type = "range"; r.min = min; r.max = max; r.step = step; r.value = value;
  const o = w.querySelector("output"); const up = () => { o.textContent = fmt(+r.value); on(+r.value); }; r.addEventListener("input", up); w.append(r); host.append(w); up(); return r;
};

/* ============================================================ 1 MICROSCOPE AND SCALE */
function microscope(host, done) {
  const wrap = el("div", "grid2"); host.append(wrap);
  const left = el("div"), right = el("div"); wrap.append(left, right);
  const cv = canvas(left, 460, 460, L("Virtual microscope view of onion skin. Use the controls to centre the target, focus and change power.", "Vista de microscopio virtual de piel de cebolla. Usa los controles para centrar, enfocar y cambiar de aumento."));
  const img = new Image(); img.src = "photos/onion.jpg";
  const S = { x: -0.22, y: 0.14, power: 0, focus: 30 };
  const POW = [1, 2.2, 4.4], NAME = ["40×", "100×", "400×"];
  const msg = el("div", "box"); msg.setAttribute("aria-live", "polite");
  let won = false;
  const centred = () => Math.hypot(S.x, S.y) < 0.06;
  const best = () => [52, 60, 68][S.power];
  const sharp = () => Math.abs(S.focus - best()) < 5;
  function draw() {
    const g = cv.getContext("2d"), W = cv.width, R = W / 2 - 8;
    g.clearRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(W / 2, W / 2, R, 0, 7); g.clip(); g.fillStyle = "#04121c"; g.fillRect(0, 0, W, W);
    g.filter = `blur(${Math.min(9, Math.abs(S.focus - best()) / 4)}px)`;
    const k = POW[S.power] * 0.9, iw = W * 1.34 * k, ih = iw * 0.75;
    if (img.complete) g.drawImage(img, W / 2 - iw / 2 + S.x * W * k, W / 2 - ih / 2 + S.y * W * k, iw, ih);
    g.filter = "none";
    /* the target is a ring drawn on one junction of cell walls */
    g.strokeStyle = "#ffc45c"; g.lineWidth = 4; g.setLineDash([9, 7]); g.beginPath(); g.arc(W / 2 + S.x * W * k, W / 2 + S.y * W * k, 26 * k, 0, 7); g.stroke(); g.setLineDash([]);
    g.restore(); g.strokeStyle = "#22e0bd"; g.lineWidth = 6; g.beginPath(); g.arc(W / 2, W / 2, R, 0, 7); g.stroke();
    g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(W / 2 - 44, W - 52, 88, 30); g.fillStyle = "#fff"; g.font = "bold 18px sans-serif"; g.textAlign = "center"; g.fillText(NAME[S.power], W / 2, W - 31);
  }
  function tell() {
    draw();
    if (S.power === 2 && centred() && sharp()) { msg.innerHTML = `<b>${L("Target examined.", "Objetivo examinado.")}</b> ${L("You see fewer cells, each looking bigger. The cells themselves did not grow.", "Ves menos células y cada una parece mayor. Las células no han crecido.")}`; if (!won) { won = true; popIt(msg); done(); } return; }
    msg.innerHTML = !centred() ? L("Step 1: move the slide until the dashed ring is in the middle.", "Paso 1: mueve el portaobjetos hasta que el círculo quede en el centro.") : !sharp() ? L("Step 2: turn the focus until the walls have crisp edges.", "Paso 2: gira el enfoque hasta que las paredes se vean nítidas.") : L("Step 3: now raise the power, then fine-tune the focus.", "Paso 3: ahora sube el aumento y ajusta el enfoque.");
  }
  const pad = el("div", "row");
  [["←", L("Move left", "Mover a la izquierda"), -1, 0], ["→", L("Move right", "Mover a la derecha"), 1, 0], ["↑", L("Move up", "Subir"), 0, -1], ["↓", L("Move down", "Bajar"), 0, 1]].forEach(([t, a, dx, dy]) => { const b = btn(t, () => { const s = 0.055 / POW[S.power]; S.x += dx * s; S.y += dy * s; tell(); }, "b--ghost"); b.setAttribute("aria-label", a); pad.append(b); });
  right.append(el("p", "", `<b>${L("Slide", "Portaobjetos")}</b>`), pad);
  slider(right, L("Focus", "Enfoque"), 0, 100, 1, S.focus, () => "", v => { S.focus = v; tell(); });
  right.append(el("p", "", `<b>${L("Power", "Aumento")}</b>`));
  chips(right, NAME.map(n => [n, n]), i => { S.power = i; tell(); });
  right.append(msg);
  img.onload = draw; tell();
  left.append(el("p", "caption", L("Onion skin. The dashed ring marks your target. Magnifications are illustrative.", "Piel de cebolla. El círculo marca tu objetivo. Los aumentos son ilustrativos.")));
}
function ruler(host, done) {
  const tasks = [[10, 3], [25, 3], [20, 1.5], [50, 2.5]];
  let i = 0;
  const wrap = el("div", "box"); host.append(wrap);
  function show() {
    wrap.innerHTML = "";
    if (i >= tasks.length) { wrap.innerHTML = `<b>${L("All four measured.", "Las cuatro medidas.")}</b> ${L("Length = number of bars × the value of one bar.", "Longitud = número de barras × el valor de una barra.")}`; done(); return; }
    const [bar, n] = tasks[i]; let laid = 0; const unit = 96;
    const s = el("div", "scroll"), fb = el("div"); fb.setAttribute("aria-live", "polite");
    const svg = () => `<svg class="chart" viewBox="0 0 320 110" role="img" aria-label="${L("A cell with scale bars laid end to end under it", "Una célula con barras de escala colocadas debajo")}" style="max-width:520px"><rect x="20" y="14" width="${n * unit}" height="44" rx="22" fill="#2f7d52" stroke="#c3ffcb" stroke-width="3"/><circle cx="${20 + n * unit * 0.3}" cy="36" r="9" fill="#173f2b"/>${Array.from({ length: Math.ceil(laid) }, (_, k) => { const w = Math.min(1, laid - k) * unit; return `<rect x="${20 + k * unit}" y="72" width="${w - 2}" height="9" fill="${k % 2 ? "#ffc45c" : "#22e0bd"}"/><text x="${20 + k * unit + w / 2}" y="100" text-anchor="middle">${w < unit ? "½" : bar + " µm"}</text>`; }).join("")}</svg>`;
    const paint = () => (s.innerHTML = svg());
    wrap.append(el("p", "", `<b>${i + 1}/4.</b> ${L(`One scale bar stands for <b>${bar} µm</b>. Lay bars end to end until they reach the end of the cell.`, `Una barra de escala equivale a <b>${bar} µm</b>. Coloca barras seguidas hasta llegar al final de la célula.`)}`), s);
    const r = el("div", "row");
    r.append(btn(L("Lay one more bar", "Poner otra barra"), () => { if (laid < n) { laid = Math.min(n, laid + 1); paint(); } }, "b--amber"));
    const inp = el("input"); inp.inputMode = "decimal"; inp.size = 6; inp.setAttribute("aria-label", L("Length in micrometres", "Longitud en micrómetros"));
    const check = () => { const v = parseFloat(inp.value.replace(",", ".")); if (Math.abs(v - bar * n) < 0.001) { fb.innerHTML = `<div class="fb ok">${L("Yes.", "Sí.")} ${n} × ${bar} = ${bar * n} µm</div>`; const nx = el("div", "row"); nx.append(btn(L("Next cell", "Siguiente célula"), () => { i++; show(); })); fb.append(nx); } else { shake(wrap); fb.innerHTML = `<div class="fb no">${L("Count the bars, including a half bar, and multiply by the value of one.", "Cuenta las barras, incluida la media, y multiplica por el valor de una.")}</div>`; } };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
    r.append(inp, el("span", "", "µm"), btn(L("Check", "Comprobar"), check)); wrap.append(r, fb); paint();
  }
  show();
}
const l1 = {
  id: "l1", tag: TAG, title: ["A world too small to see", "Un mundo demasiado pequeño para verlo"], skill: ["Microscope and scale", "Microscopio y escala"],
  goal: ["Use a microscope in the right order, tell what you see from what you infer, and measure a cell with a scale bar.", "Usa el microscopio en el orden correcto, distingue lo que ves de lo que deduces y mide una célula con una barra de escala."],
  steps: [
    (h, done) => {
      say(h, "A microscope makes small details look bigger; the picture it gives is a <b>micrograph</b>. In 1665 <b>Robert Hooke</b> looked at thin cork, saw tiny chambers and called them <b>cells</b> (they were the walls left by dead plant cells). Today we can look at living ones. Try it: <b>low power first</b>, centre the target, focus, then raise the power.", "El microscopio hace que los detalles pequeños parezcan mayores; la imagen es una <b>micrografía</b>. En 1665 <b>Robert Hooke</b> observó corcho fino, vio pequeñas cámaras y las llamó <b>células</b> (eran las paredes que dejaron células vegetales muertas). Hoy podemos ver células vivas. Pruébalo: <b>primero poco aumento</b>, centra, enfoca y después sube el aumento.");
      microscope(h, done);
      words(h, [["micrograph", "micrografía", "a picture made with a microscope", "imagen obtenida con un microscopio"], ["magnification", "aumento", "how many times bigger something looks", "cuántas veces mayor parece algo"], ["field of view", "campo de visión", "the area you can see through the eyepiece", "la zona que se ve por el ocular"], ["specimen", "muestra", "the thing you are looking at", "lo que estás observando"]]);
    },
    (h, done) => {
      say(h, "One millimetre holds <b>1,000 micrometres (µm)</b>. In US books it is spelled <b>micrometer</b>. A <b>scale bar</b> printed on a picture shows a real distance, so it lets you measure even if the picture is resized: picture and bar grow together.", "Un milímetro tiene <b>1.000 micrómetros (µm)</b>. Una <b>barra de escala</b> impresa en una imagen marca una distancia real y permite medir aunque se cambie el tamaño: la imagen y la barra crecen a la vez.");
      photo(h, "roothair", ["Glowing blue micrograph of a young root with many fine hairs and a scale bar marked 200 micrometres", "Micrografía azul de una raíz joven con muchos pelos finos y una barra de escala de 200 micrómetros"], ["A young root, with a 200 µm scale bar in the corner.", "Una raíz joven, con una barra de 200 µm en la esquina."]);
      h.append(el("h4", "", L("Worked example", "Ejemplo resuelto")));
      steps(h, [["Read the bar: it stands for 200 µm.", "Lee la barra: equivale a 200 µm."], ["Compare: the root is about 2 bar-lengths wide from the tips of the hairs on one side to the other, near the top.", "Compara: cerca de la parte superior, de la punta de un pelo a la del otro lado hay unas 2 barras."], ["Multiply: about 2 × 200 µm = 400 µm, less than half a millimetre.", "Multiplica: unas 2 × 200 µm = 400 µm, menos de medio milímetro."], ["Limit: the photo cannot tell us how fast the root grows.", "Límite: la foto no dice a qué velocidad crece la raíz."]]);
      done();
    },
    (h, done) => { say(h, "Four cells to measure. A half bar counts.", "Cuatro células para medir. Media barra también cuenta."); ruler(h, done); },
    (h, done) => {
      sorter(h, [
        [["The cells in this leaf have straight edges.", "Las células de esta hoja tienen bordes rectos."], 0, ["The edges are visible.", "Los bordes se ven."]],
        [["The green dots are making sugar right now.", "Los puntos verdes están fabricando azúcar ahora mismo."], 1, ["Their job is known from other evidence, not from this picture.", "Su función se sabe por otras pruebas, no por esta imagen."]],
        [["I can count six complete outlines.", "Puedo contar seis contornos completos."], 0, ["Counting what is visible.", "Contar lo visible."]],
        [["This tissue was alive an hour ago.", "Este tejido estaba vivo hace una hora."], 1, ["The image does not show the past.", "La imagen no muestra el pasado."]],
        [["One outline is longer than it is wide.", "Un contorno es más largo que ancho."], 0, ["A shape you can check.", "Una forma que se puede comprobar."]],
        [["There is no nucleus here, because I cannot see one.", "Aquí no hay núcleo, porque no lo veo."], 1, ["Not seeing something may only mean it is faint or unstained.", "No verlo puede significar solo que es tenue o no está teñido."]]
      ], [["Observation", "Observación"], ["Inference", "Deducción"]], () => {
        questionSet(h, [
          Q("one", ["You switch from low to high power with the same eyepiece. What changes in the view?", "Pasas de poco a mucho aumento con el mismo ocular. ¿Qué cambia en la vista?"], [["A smaller area shows, in more detail", "Se ve una zona menor, con más detalle", true], ["A wider area shows, with more cells", "Se ve una zona mayor, con más células", false], ["The cells grow while you are looking", "Las células crecen mientras miras", false]], ["Higher power trades area for detail.", "Más aumento cambia superficie por detalle."], []),
          Q("one", ["Two photos have no scale bar. One cell fills your screen, the other looks tiny. Which real cell is longer?", "Dos fotos sin barra de escala. Una célula llena la pantalla y otra se ve diminuta. ¿Cuál es realmente más larga?"], [["You cannot tell from these photos", "No se puede saber con estas fotos", true], ["The cell that fills the whole screen", "La célula que llena toda la pantalla entera", false], ["The one that looks tiny", "La que se ve diminuta", false]], ["Screen size depends on zoom. Each photo needs a scale.", "El tamaño en pantalla depende del zoom. Cada foto necesita escala."], [])
        ], done);
      });
    }
  ]
};

/* ============================================================ 2 CELL PARTS */
const PARTS = {
  wall: [["Cell wall", "Pared celular"], ["A stiff layer just outside the membrane. It supports the cell and resists swelling.", "Una capa rígida justo por fuera de la membrana. Sostiene la célula y resiste que se hinche."]],
  membrane: [["Cell membrane", "Membrana celular"], ["A thin boundary that controls which substances enter and leave.", "Un límite fino que controla qué sustancias entran y salen."]],
  cytoplasm: [["Cytoplasm", "Citoplasma"], ["Jelly-like material where many chemical reactions happen.", "Material gelatinoso donde ocurren muchas reacciones químicas."]],
  nucleus: [["Nucleus", "Núcleo"], ["Holds most of the cell's DNA, the instructions it uses.", "Contiene la mayor parte del ADN, las instrucciones que usa la célula."]],
  mito: [["Mitochondria", "Mitocondrias"], ["Release usable energy from food by respiration, day and night.", "Liberan energía utilizable de los alimentos mediante la respiración, de día y de noche."]],
  chloro: [["Chloroplasts", "Cloroplastos"], ["Capture light energy to make sugar from water and carbon dioxide (photosynthesis), releasing oxygen.", "Captan la energía de la luz para hacer azúcar con agua y dióxido de carbono (fotosíntesis) y liberan oxígeno."]],
  vacuole: [["Central vacuole", "Vacuola central"], ["A large store of water and dissolved substances. Full, it presses the contents against the wall.", "Un gran depósito de agua y sustancias disueltas. Llena, empuja el contenido contra la pared."]]
};
const HAS = { leaf: ["wall", "membrane", "cytoplasm", "nucleus", "mito", "chloro", "vacuole"], cheek: ["membrane", "cytoplasm", "nucleus", "mito"], onion: ["wall", "membrane", "cytoplasm", "nucleus", "mito", "vacuole"] };
const l2 = {
  id: "l2", tag: TAG, title: ["Inside the cell", "Dentro de la célula"], skill: ["Cell structures", "Estructuras celulares"],
  goal: ["Name each part, say its job, and compare a leaf cell, a cheek cell and an onion bulb cell.", "Nombra cada parte, di su función y compara una célula de hoja, una de la mejilla y una del bulbo de cebolla."],
  steps: [
    (h, done) => {
      say(h, "A <b>cell</b> is the smallest unit of life. Turn the model, switch cell type and remove layers. Each button also explains that part.", "La <b>célula</b> es la unidad más pequeña de la vida. Gira el modelo, cambia de tipo de célula y quita capas. Cada botón explica además esa parte.");
      const g = el("div", "grid2"); h.append(g); const left = el("div"), right = el("div"); g.append(left, right);
      const view = el("div", "stage3d"); left.append(view); view.setAttribute("aria-label", L("3D model of a cell. The part buttons list the same information.", "Modelo 3D de una célula. Los botones de partes dan la misma información."));
      const S3 = cellScene(view);
      let type = "leaf"; const off = new Set(), seen = new Set();
      const info = el("div", "box"); info.setAttribute("aria-live", "polite");
      const layer = el("div", "chips");
      const paint = () => {
        layer.innerHTML = "";
        HAS[type].forEach(k => { const b = el("button", "", P(PARTS[k][0])); b.type = "button"; b.setAttribute("aria-pressed", !off.has(k)); b.addEventListener("click", () => { off.has(k) ? off.delete(k) : off.add(k); seen.add(k); info.innerHTML = `<b>${P(PARTS[k][0])}</b>: ${P(PARTS[k][1])} <span class="caption">${off.has(k) ? L("(removed from the model)", "(quitada del modelo)") : L("(shown)", "(visible)")}</span>`; paint(); if (seen.size >= 5) done(); }); layer.append(b); });
        S3.set(type, off);
      };
      chips(right, [["Green leaf cell", "Célula verde de hoja"], ["Cheek cell", "Célula de la mejilla"], ["Onion bulb cell", "Célula del bulbo de cebolla"]], i => { type = ["leaf", "cheek", "onion"][i]; off.clear(); info.textContent = L("Press a part to remove it and read its job.", "Pulsa una parte para quitarla y leer su función."); paint(); });
      right.append(el("p", "", L("Parts in this cell (press to remove or return):", "Partes de esta célula (pulsa para quitar o poner):")), layer, info);
      info.textContent = L("Press a part to remove it and read its job.", "Pulsa una parte para quitarla y leer su función."); paint();
      words(h, [["membrane", "membrana", "controls entry and exit", "controla entradas y salidas"], ["respiration", "respiración celular", "releases energy from food", "libera energía de los alimentos"], ["photosynthesis", "fotosíntesis", "uses light to make sugar", "usa la luz para hacer azúcar"], ["DNA", "ADN", "the cell's instructions", "las instrucciones de la célula"]]);
    },
    (h, done) => {
      say(h, "Compare three cells. Real photos show what a light microscope can and cannot resolve.", "Compara tres células. Las fotos reales muestran lo que un microscopio óptico puede y no puede distinguir.");
      table(h, [["Part", "Parte"], ["Green leaf", "Hoja verde"], ["Cheek", "Mejilla"], ["Onion bulb", "Bulbo de cebolla"]], [
        [["Membrane", "Membrana"], "✓", "✓", "✓"], [["Cytoplasm, nucleus, mitochondria", "Citoplasma, núcleo, mitocondrias"], "✓", "✓", "✓"],
        [["Cell wall", "Pared celular"], "✓", "✗", "✓"], [["Large central vacuole", "Gran vacuola central"], "✓", "✗", "✓"], [["Chloroplasts", "Cloroplastos"], "✓", "✗", "✗"]], ["Cell comparison", "Comparación de células"]);
      const g = el("div", "grid2"); h.append(g);
      const a = el("div"), b = el("div"); g.append(a, b);
      photo(a, "cheek", ["One stained cheek cell, a pale blue irregular shape with a small dark spot", "Una célula de la mejilla teñida, forma irregular azul pálido con un punto oscuro"], ["Cheek cell: no wall; the spot is the nucleus.", "Célula de la mejilla: sin pared; el punto es el núcleo."]);
      photo(b, "onion", ["Onion skin cells with long straight walls and no green dots", "Células de piel de cebolla con paredes rectas y sin puntos verdes"], ["Onion skin: walls, but no chloroplasts.", "Piel de cebolla: paredes, pero sin cloroplastos."]);
      steps(h, [["An onion bulb grows underground and stores food, so many of its cells have no chloroplasts.", "El bulbo de cebolla crece bajo tierra y almacena alimento: muchas de sus células no tienen cloroplastos."], ["It still has a cell wall, so it is a plant cell.", "Aun así tiene pared celular: es una célula vegetal."], ["So “no green dots” is weak evidence that a cell came from an animal. Look for the wall.", "Así que «no hay puntos verdes» es una prueba débil de que la célula sea animal. Busca la pared."]]);
      done();
    },
    (h, done) => {
      say(h, "This is real pondweed (Elodea). Find what the microscope can actually show.", "Esta es una planta acuática real (elodea). Encuentra lo que el microscopio sí puede mostrar.");
      spotPhoto(h, "elodea", ["Rows of rectangular leaf cells, many packed with small green chloroplasts", "Filas de células rectangulares de hoja, muchas llenas de pequeños cloroplastos verdes"], [
        { ask: ["Tap a patch of chloroplasts.", "Toca un grupo de cloroplastos."], tag: ["chloroplasts", "cloroplastos"], at: [[.49, .17, .09], [.12, .42, .09], [.76, .35, .1], [.12, .9, .1], [.45, .62, .08], [.9, .63, .08]], why: ["The small green bodies are chloroplasts.", "Los cuerpecitos verdes son cloroplastos."], hint: ["Look for the densest green.", "Busca el verde más denso."] },
        { ask: ["Tap a clear area inside a cell, away from the green.", "Toca una zona clara dentro de una célula, sin verde."], tag: ["inside of a cell", "interior"], at: [[.61, .47, .06], [.3, .71, .06], [.21, .5, .06], [.87, .81, .06], [.66, .77, .06], [.85, .61, .06], [.06, .41, .06], [.49, .23, .06]], why: ["The contents of the cell: cytoplasm and vacuole look clear and cannot be told apart here.", "El contenido de la célula: citoplasma y vacuola se ven claros y aquí no se distinguen."], hint: ["Look for a pale grey patch.", "Busca una zona gris pálida."] }
      ], () => {
        questionSet(h, [Q("one", ["The lines between these pondweed cells are thick and straight. What are you mainly seeing?", "Las líneas entre estas células son gruesas y rectas. ¿Qué estás viendo sobre todo?"], [["Cell walls of neighbouring cells", "Paredes de células vecinas", true], ["Chloroplasts joined in long rows", "Cloroplastos unidos en filas", false], ["Nuclei stretched along the sides", "Núcleos estirados en los lados", false]], ["The membrane is too thin to see separately; it lies just inside the wall.", "La membrana es demasiado fina para verla aparte; está pegada por dentro de la pared."], [])], done);
      });
    },
    (h, done) => {
      sorter(h, [
        [["Keeps the store of instructions", "Guarda las instrucciones"], 0, ["The nucleus holds most DNA.", "El núcleo contiene casi todo el ADN."]],
        [["Frees energy from food", "Libera energía del alimento"], 1, ["Mitochondria carry out respiration.", "Las mitocondrias realizan la respiración."]],
        [["Traps light energy", "Atrapa la energía de la luz"], 2, ["Chloroplasts carry out photosynthesis.", "Los cloroplastos hacen la fotosíntesis."]],
        [["A root cell underground needs this to use its food", "Una célula de raíz bajo tierra la necesita para usar su alimento"], 1, ["Roots respire even without light.", "Las raíces respiran aunque no haya luz."]],
        [["Gives a leaf its green colour", "Da el color verde a la hoja"], 2, ["Chloroplasts are green.", "Los cloroplastos son verdes."]],
        [["Contains the DNA that is copied before division", "Contiene el ADN que se copia antes de dividirse"], 0, ["DNA is in the nucleus.", "El ADN está en el núcleo."]]
      ], [["Nucleus", "Núcleo"], ["Mitochondrion", "Mitocondria"], ["Chloroplast", "Cloroplasto"]], () => {
        questionSet(h, [
          Q("multi", ["A student turns a leaf-cell model into a cheek-cell model. What must be taken out?", "Un alumno convierte un modelo de célula de hoja en uno de mejilla. ¿Qué debe quitar?"], [["The stiff wall", "La pared rígida", true], ["The green chloroplasts", "Los cloroplastos verdes", true], ["The large central vacuole", "La gran vacuola central", true], ["The thin membrane", "La membrana fina", false], ["The nucleus", "El núcleo", false]], ["Membrane, cytoplasm, nucleus and mitochondria stay.", "Membrana, citoplasma, núcleo y mitocondrias se quedan."], []),
          Q("one", ["In your model, string stands for the membrane. What can string NOT do?", "En tu modelo, un cordel representa la membrana. ¿Qué NO puede hacer el cordel?"], [["Choose which particles pass through", "Elegir qué partículas pasan", true], ["Show where the inside of the cell ends", "Marcar dónde acaba el interior de la célula", false], ["Bend into a rounded shape", "Doblarse en forma redondeada", false]], ["Every model leaves something out. A real membrane is selective.", "Todo modelo deja algo fuera. Una membrana real es selectiva."], [])
        ], done);
      });
    }
  ]
};

/* ============================================================ 3 SPECIALISED CELLS */
const SPEC = [
  { k: "rbc", name: ["Red blood cell", "Glóbulo rojo"], text: ["A flexible disc with a dip on both faces. The thin centre gives oxygen a short path, and it bends through narrow vessels. Mature human red cells have no nucleus.", "Un disco flexible hundido por las dos caras. El centro fino acorta el camino del oxígeno y se dobla por vasos estrechos. Los glóbulos rojos humanos maduros no tienen núcleo."] },
  { k: "neuron", name: ["Neuron (nerve cell)", "Neurona (célula nerviosa)"], text: ["Branches receive signals; one long fibre, the axon, carries them away across a long distance.", "Las ramas reciben señales; una fibra larga, el axón, las lleva lejos."] },
  { k: "root", name: ["Root hair cell", "Célula de pelo radicular"], text: ["A long thin extension touches much more soil water, which helps absorption.", "Una prolongación larga y fina toca mucha más agua del suelo, lo que ayuda a absorberla."] },
  { k: "amoeba", name: ["Amoeba", "Ameba"], text: ["One cell that is a whole organism: it changes shape to move, surrounds food and removes waste.", "Una sola célula que es un organismo entero: cambia de forma para moverse, rodea el alimento y expulsa desechos."] }
];
const l3 = {
  id: "l3", tag: TAG, title: ["Shaped for the job", "Con la forma adecuada"], skill: ["Specialised cells and levels", "Células especializadas y niveles"],
  goal: ["Link a cell's shape to its job and place cells on the ladder from cell to organism.", "Relaciona la forma de una célula con su función y coloca las células en la escalera de célula a organismo."],
  steps: [
    (h, done) => {
      say(h, "A cell with features suited to a particular job is <b>specialised</b>. Visit all four.", "Una célula con rasgos adaptados a una función es <b>especializada</b>. Visita las cuatro.");
      const g = el("div", "grid2"); h.append(g); const left = el("div"), right = el("div"); g.append(left, right);
      const view = el("div", "stage3d"); left.append(view); view.setAttribute("aria-label", L("3D model of a specialised cell", "Modelo 3D de una célula especializada"));
      const S3 = specialScene(view);
      const info = el("div", "box"); info.setAttribute("aria-live", "polite"); const seen = new Set();
      const pick = i => { S3.set(SPEC[i].k); info.innerHTML = `<b>${P(SPEC[i].name)}</b>: ${P(SPEC[i].text)}`; seen.add(i); if (seen.size === 4) done(); };
      chips(right, SPEC.map(s => s.name), pick); right.append(info); pick(0);
    },
    (h, done) => {
      say(h, "Real photographs. Each shows only part of the story.", "Fotografías reales. Cada una muestra solo parte de la historia.");
      const g = el("div", "grid2"); h.append(g);
      [["blood", ["Thousands of small round red blood cells with paler centres, and a few larger white cells", "Miles de glóbulos rojos redondos con el centro pálido y algunos glóbulos blancos mayores"], ["Red cells: the pale middle is the thin dip.", "Glóbulos rojos: el centro pálido es la zona hundida y fina."]],
       ["neuron", ["Stained brain tissue with one large nerve cell body among many small nuclei", "Tejido cerebral teñido con el cuerpo de una neurona grande entre muchos núcleos pequeños"], ["A nerve cell body in a thin slice. The long axon is not visible here.", "Cuerpo de una neurona en un corte fino. El axón largo no se ve aquí."]],
       ["roothair", ["A young root with many fine hairs sticking out", "Una raíz joven con muchos pelos finos"], ["Each hair is an extension of one surface cell.", "Cada pelo es la prolongación de una célula superficial."]],
       ["amoeba", ["An amoeba with several finger-like extensions", "Una ameba con varias prolongaciones como dedos"], ["One amoeba: a single photo catches one shape at one moment.", "Una ameba: una foto capta una forma en un instante."]]].forEach(([k, alt, note]) => { const d = el("div"); g.append(d); photo(d, k, alt, note); });
      say(h, "To measure how an amoeba moves you would need a series of pictures, a fixed point in the background, a scale and the time between pictures.", "Para medir cómo se mueve una ameba harían falta varias fotos, un punto fijo de referencia, una escala y el tiempo entre fotos.");
      done();
    },
    (h, done) => {
      say(h, "Living things are organised in levels. Put them in order, smallest first.", "Los seres vivos están organizados en niveles. Ordénalos, del más pequeño al mayor.");
      ordering(h, ["Order the levels, starting with the smallest.", "Ordena los niveles, empezando por el menor."], [["Cell", "Célula"], ["Tissue: similar cells working together", "Tejido: células parecidas trabajando juntas"], ["Organ: several tissues with different jobs", "Órgano: varios tejidos con funciones distintas"], ["Organism: one complete living thing", "Organismo: un ser vivo completo"]], ["A leaf, a root and a cucumber fruit are all organs; the whole cucumber plant is the organism.", "Una hoja, una raíz y el fruto del pepino son órganos; la planta entera es el organismo."], () => {
        sorter(h, [
          [["The sheet of tightly joined surface cells on a leaf", "La lámina de células muy unidas que cubre una hoja"], 1, ["Similar cells with one shared job.", "Células parecidas con una función común."]],
          [["One root hair cell", "Una célula de pelo radicular"], 0, ["A single cell.", "Una sola célula."]],
          [["Your skin, made of several tissues", "Tu piel, formada por varios tejidos"], 2, ["Several tissues working together.", "Varios tejidos que colaboran."]],
          [["A cucumber fruit", "Un fruto de pepino"], 2, ["A plant organ.", "Un órgano vegetal."]],
          [["One red blood cell", "Un glóbulo rojo"], 0, ["A single cell.", "Una sola célula."]],
          [["An amoeba living in a pond", "Una ameba que vive en un estanque"], 3, ["A whole organism, made of one cell.", "Un organismo completo de una sola célula."]]
        ], [["Cell", "Célula"], ["Tissue", "Tejido"], ["Organ", "Órgano"], ["Organism", "Organismo"]], done);
      });
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A new cell drawing has one very long thin branch reaching across a limb. Which job fits best?", "Un dibujo de célula tiene una rama larguísima y fina que recorre una extremidad. ¿Qué función encaja mejor?"], [["Carrying signals between distant places", "Llevar señales entre lugares lejanos", true], ["Squeezing through very narrow blood tubes", "Pasar apretada por tubos de sangre muy estrechos", false], ["Capturing light to build sugars", "Captar luz para fabricar azúcares", false]], ["Length gives reach. Shape is a clue, though, not a measurement of speed.", "La longitud da alcance. La forma es una pista, no una medida de velocidad."], []),
        Q("multi", ["Why is the amoeba different from one of your skin cells?", "¿En qué se diferencia una ameba de una célula de tu piel?"], [["It takes in its own food", "Toma su propio alimento", true], ["It lives independently", "Vive de forma independiente", true], ["It has no boundary at all", "No tiene ningún límite", false], ["It is built from many tissues", "Está hecha de muchos tejidos", false]], ["One amoeba carries out all the life functions on its own.", "Una ameba realiza por sí sola todas las funciones vitales."], []),
        Q("one", ["Root hairs are damaged while a plant is being moved. What is the likely first problem?", "Al trasplantar una planta se dañan los pelos radiculares. ¿Cuál es el primer problema probable?"], [["It takes up water more slowly", "Absorbe el agua más despacio", true], ["It captures light more slowly", "Capta la luz más despacio", false], ["Its leaves lose their cell walls", "Sus hojas pierden las paredes", false]], ["Fewer hairs means less surface touching soil water.", "Menos pelos significa menos superficie en contacto con el agua."], [])
      ], done);
    }
  ]
};

/* ============================================================ 4 DIFFUSION AND OSMOSIS */
function dyeBox(host, done) {
  const cv = canvas(host, 720, 300, L("Dye particles spreading in water, with counts of each side", "Partículas de colorante que se extienden en agua, con el recuento de cada lado"));
  let P0 = [], toRight = 0, toLeft = 0, stir = 0, ran = 0;
  const read = el("div", "box"); read.setAttribute("aria-live", "polite");
  const reset = () => { P0 = []; for (let i = 0; i < 90; i++) { const left = i < 75; P0.push({ x: left ? 20 + Math.random() * 320 : 380 + Math.random() * 320, y: 20 + Math.random() * 260, dye: true }); } toRight = toLeft = 0; ran = 0; };
  reset();
  let last = 0, told = false;
  loop(cv, (g, dt, t) => {
    const step = 42 * Math.sqrt(dt / 0.016);
    P0.forEach(p => {
      const was = p.x < 360;
      p.x += (Math.random() - 0.5) * step; p.y += (Math.random() - 0.5) * step;
      if (stir > 0) { const dx = p.x - 360, dy = p.y - 150; p.x += -dy * dt * 2.4; p.y += dx * dt * 2.4; }
      p.x = Math.max(12, Math.min(708, p.x)); p.y = Math.max(12, Math.min(288, p.y));
      if (was !== p.x < 360) was ? toRight++ : toLeft++;
    });
    stir = Math.max(0, stir - dt); ran += dt;
    g.fillStyle = "#08202f"; g.fillRect(0, 0, 720, 300); g.strokeStyle = "#3d5c7a"; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(360, 0); g.lineTo(360, 300); g.stroke(); g.setLineDash([]);
    P0.forEach(p => { g.fillStyle = "rgba(255,110,170,.95)"; g.beginPath(); g.arc(p.x, p.y, 7, 0, 7); g.fill(); });
    if (t - last > 0.4) {
      last = t; const l = P0.filter(p => p.x < 360).length, r = P0.length - l, net = toRight - toLeft;
      read.innerHTML = `${L("Left side", "Lado izquierdo")}: <b>${l}</b> · ${L("Right side", "Lado derecho")}: <b>${r}</b><br>${L("Crossings left → right", "Cruces izquierda → derecha")}: <b>${toRight}</b> · ${L("right → left", "derecha → izquierda")}: <b>${toLeft}</b> · ${L("net", "neto")}: <b>${net}</b>`;
      if (!told && Math.abs(l - r) < 12 && ran > 1) { told = true; read.classList.add("box--key"); done(); }
    }
  });
  const r = el("div", "row");
  r.append(btn(L("Drop the dye again", "Volver a echar la gota"), () => { reset(); told = false; read.classList.remove("box--key"); }, "b--amber"), btn(L("Stir", "Remover"), () => { stir = 1.6; }, "b--ghost"));
  host.append(r, read);
}
const l4 = {
  id: "l4", tag: TAG, title: ["Who moves, and which way?", "¿Quién se mueve y hacia dónde?"], skill: ["Diffusion and osmosis", "Difusión y ósmosis"],
  goal: ["Explain diffusion and osmosis as net movement, and use them to explain why salted cucumber goes limp.", "Explica la difusión y la ósmosis como movimiento neto y úsalas para explicar por qué el pepino salado se ablanda."],
  steps: [
    (h, done) => {
      say(h, "<b>Concentration</b> is how much of something there is in a given volume. Particles move <b>randomly</b> all the time; they have no goal. More leave a crowded region than return to it. That overall spreading from higher to lower concentration is <b>diffusion</b>. It needs no membrane. Watch the counters: when the sides even out, particles <b>still move</b>, but the net change is about zero.", "La <b>concentración</b> es cuánto hay de algo en un volumen dado. Las partículas se mueven <b>al azar</b> sin parar; no tienen destino. De una zona llena salen más de las que vuelven. Ese reparto global de mayor a menor concentración es la <b>difusión</b>. No necesita membrana. Mira los contadores: cuando los lados se igualan, las partículas <b>siguen moviéndose</b>, pero el cambio neto es casi cero.");
      dyeBox(h, done);
      say(h, "Stirring is different: it spreads colour by moving the water as a whole.", "Remover es distinto: reparte el color moviendo toda el agua.");
    },
    (h, done) => {
      say(h, "A <b>selectively permeable membrane</b> lets some substances cross more easily than others. In this model water crosses and dissolved salt does not. <b>Osmosis</b> is the net movement of water through such a membrane, from where water is more available (more dilute) to where it is less available (saltier). Pressure matters too; start with equal pressure.", "Una <b>membrana selectivamente permeable</b> deja pasar unas sustancias más fácilmente que otras. En este modelo pasa el agua y la sal disuelta no. La <b>ósmosis</b> es el movimiento neto de agua a través de esa membrana, desde donde hay más agua disponible (más diluido) hacia donde hay menos (más salado). La presión también cuenta; empezamos con presión igual.");
      table(h, [["Water in", "Agua que entra"], ["Water out", "Agua que sale"], ["Net movement", "Movimiento neto"]], [["6", "2", ["4 in", "4 hacia dentro"]], ["4", "4", ["none (still moving)", "ninguno (siguen moviéndose)"]], ["3", "8", ["5 out", "5 hacia fuera"]]], ["Water molecules crossing in equal time", "Moléculas de agua que cruzan en el mismo tiempo"]);
      steps(h, [["Subtract the smaller count from the larger: 6 − 2 = 4.", "Resta el recuento menor del mayor: 6 − 2 = 4."], ["The direction is the side with more crossings: inward.", "La dirección es la del recuento mayor: hacia dentro."], ["Equal counts mean no net movement, not no movement.", "Recuentos iguales significan sin movimiento neto, no sin movimiento."]]);
      done();
    },
    (h, done) => {
      say(h, "Change the liquid outside a cucumber cell and watch water, vacuole and pressure. The cell fluid behaves like about 1% salt in this model.", "Cambia el líquido que rodea una célula de pepino y observa el agua, la vacuola y la presión. En este modelo el interior equivale a un 1 % de sal.");
      const g = el("div", "grid2"); h.append(g); const left = el("div"), right = el("div"); g.append(left, right);
      const view = el("div", "stage3d"); left.append(view); view.setAttribute("aria-label", L("3D plant cell in a liquid; the readings beside it give the same information", "Célula vegetal en 3D dentro de un líquido; las lecturas al lado dan la misma información"));
      const S3 = osmosisScene(view);
      const read = el("div", "box"); read.setAttribute("aria-live", "polite"); const tried = new Set();
      slider(right, L("Salt outside", "Sal fuera"), 0, 4, 0.5, 1, v => v + " %", v => {
        S3.set(v);
        const s = v < 1 ? [["Net water moves INTO the cell. The vacuole fills and presses on the wall: the cell is firm. The wall stops it bursting.", "El agua neta ENTRA en la célula. La vacuola se llena y empuja la pared: la célula está firme. La pared evita que reviente."], L("high", "alta"), "in"] : v > 1 ? [["Net water moves OUT. The vacuole shrinks and pushes less on the wall: the cell is less firm. The wall is still there.", "El agua neta SALE. La vacuola encoge y empuja menos la pared: la célula está menos firme. La pared sigue ahí."], v > 2.5 ? L("very low", "muy baja") : L("low", "baja"), "out"] : [["Balanced: water crosses both ways in equal amounts.", "Equilibrio: el agua cruza en ambos sentidos en igual cantidad."], L("unchanged", "sin cambios"), "bal"];
        read.innerHTML = `<b>${L("Turgor pressure", "Presión de turgencia")}: ${s[1]}</b><br>${P(s[0])}`;
        tried.add(s[2]); if (tried.size === 3) done();
      });
      right.append(read, el("p", "caption", L("Try fresh water, a balanced liquid and strong salt. In a real tissue a damaged membrane might prevent recovery.", "Prueba agua dulce, un líquido equilibrado y mucha sal. En un tejido real, una membrana dañada podría impedir la recuperación.")));
      words(h, [["turgor pressure", "presión de turgencia", "pressure of the contents against the wall", "presión del contenido contra la pared"], ["osmosis", "ósmosis", "net water movement through a selective membrane", "movimiento neto de agua por una membrana selectiva"], ["diffusion", "difusión", "net spreading from high to low concentration", "reparto neto de mayor a menor concentración"], ["net movement", "movimiento neto", "the difference between opposite flows", "la diferencia entre flujos opuestos"]]);
    },
    (h, done) => {
      ordering(h, ["Tell the story of the salted cucumber in order.", "Cuenta en orden la historia del pepino salado."], [["Salt dissolves in the moisture outside the cells", "La sal se disuelve en la humedad exterior"], ["The outside liquid becomes more concentrated", "El líquido de fuera queda más concentrado"], ["Water moves out overall through membranes (osmosis)", "El agua sale en total por las membranas (ósmosis)"], ["Vacuoles shrink and push less on the walls", "Las vacuolas encogen y empujan menos las paredes"], ["Thousands of softer cells let the slice bend", "Miles de células más blandas dejan que la rodaja se doble"]], ["That is the whole chain: liquid, membrane, pressure, texture.", "Esa es la cadena completa: líquido, membrana, presión, textura."], () => {
        questionSet(h, [
          Q("one", ["A wilted celery stick is stood in plain water and stiffens. Why?", "Un tallo de apio mustio se pone en agua y se endurece. ¿Por qué?"], [["Water enters its cells and pressure rises", "Entra agua en sus células y sube la presión", true], ["The water turns into brand new cell walls", "El agua se convierte en paredes celulares nuevas", false], ["Salt enters and hardens each nucleus", "Entra sal y endurece cada núcleo", false]], ["Existing cells take up water; no new cells are needed.", "Las células que ya existen captan agua; no hacen falta células nuevas."], []),
          Q("one", ["Perfume sprayed in one corner is smelled across a still room a while later. Which process is the best name for the spreading of its particles?", "Un perfume rociado en un rincón se huele al otro lado de una sala tranquila. ¿Qué nombre describe mejor cómo se extienden sus partículas?"], [["Diffusion", "Difusión", true], ["Osmosis", "Ósmosis", false], ["Respiration", "Respiración", false]], ["No membrane is involved, so it is diffusion, not osmosis. Air currents would help too.", "No hay membrana, así que es difusión y no ósmosis. Las corrientes de aire también ayudan."], [])
        ], done);
      });
    }
  ]
};

/* ============================================================ 5 MEASURING WATER MOVEMENT */
const num = v => L(String(v), String(v).replace(".", ","));
export const POTATO = [[0, 25, 28], [1, 25, 27], [2, 25, 25.5], [3, 25, 23.5]];
function graph(host, done) {
  const pts = [[0, 12], [1, 8], [2, 2], [3, -6]];
  const placed = []; let sal = 0, val = 0;
  const s = el("div"), fb = el("div"); fb.setAttribute("aria-live", "polite");
  const X = c => 60 + c / 3 * 420, Y = v => 150 - (v - 2) * 11;
  const paint = () => {
    let g = "";
    [-8, -4, 0, 4, 8, 12].forEach(v => (g += `<line x1="60" x2="480" y1="${Y(v)}" y2="${Y(v)}" stroke="${v ? "#2b3e57" : "#b7c6d6"}"/><text x="52" y="${Y(v) + 4}" text-anchor="end">${v > 0 ? "+" : ""}${v}</text>`));
    [0, 1, 2, 3].forEach(c => (g += `<text x="${X(c)}" y="${Y(-8) + 22}" text-anchor="middle">${c}</text>`));
    g += `<text x="270" y="305" text-anchor="middle" class="hi">${L("Salt concentration (%)", "Concentración de sal (%)")}</text><text x="14" y="150" transform="rotate(-90 14 150)" text-anchor="middle" class="hi">${L("Mass change (%)", "Cambio de masa (%)")}</text>`;
    if (placed.length === 4) g += `<polyline fill="none" stroke="#22e0bd" stroke-width="3" points="${pts.map(p => X(p[0]) + "," + Y(p[1])).join(" ")}"/>`;
    placed.forEach(i => (g += `<circle cx="${X(pts[i][0])}" cy="${Y(pts[i][1])}" r="6" fill="#ffc45c"/>`));
    if (placed.length < 4) g += `<circle cx="${X(sal)}" cy="${Y(val)}" r="9" fill="none" stroke="#ff8fb3" stroke-width="3"/>`;
    s.innerHTML = `<svg class="chart" viewBox="0 0 520 315" role="img" aria-label="${L("Graph of mass change against salt concentration", "Gráfica del cambio de masa frente a la sal")}">${g}</svg>`;
  };
  host.append(s);
  const ctr = el("div"); host.append(ctr, fb);
  const next = () => {
    ctr.innerHTML = "";
    if (placed.length < 4) {
      const i = placed.length;
      ctr.append(el("p", "", `<b>${L("Plot point", "Coloca el punto")} ${i + 1}: ${pts[i][0]} % ${L("salt", "de sal")}, ${pts[i][1] > 0 ? "+" : ""}${pts[i][1]} %</b>`));
      slider(ctr, L("Across (salt %)", "Horizontal (sal %)"), 0, 3, 1, sal, v => v + " %", v => { sal = v; paint(); });
      slider(ctr, L("Up or down (mass change %)", "Vertical (cambio de masa %)"), -8, 12, 2, val, v => (v > 0 ? "+" : "") + v + " %", v => { val = v; paint(); });
      const r = el("div", "row"); r.append(btn(L("Place point", "Colocar punto"), () => { if (sal === pts[i][0] && val === pts[i][1]) { placed.push(i); fb.innerHTML = ""; paint(); next(); } else fb.innerHTML = `<div class="fb no">${L("Check the sign and both values.", "Revisa el signo y los dos valores.")}</div>`; })); ctr.append(r);
    } else {
      const q = el("div"); ctr.append(el("div", "box box--key", L("As salt concentration rises, mass change falls. The line crosses zero between two measurements.", "Al subir la sal, el cambio de masa baja. La línea cruza el cero entre dos medidas.")), q);
      questionSet(q, [
        N(["At what salt concentration (%) does the line cross zero?", "¿A qué concentración de sal (%) cruza la línea el cero?"], 2.25, ["%"], ["%", "%"], ["The line falls 8 points from +2 at 2% to −6 at 3%, and zero is a quarter of the way down: 2.25%. Reading between measured points is <b>interpolation</b>: it is an estimate, not a measurement.", "La línea baja 8 puntos desde +2 al 2 % hasta −6 al 3 %, y el cero está a un cuarto de la bajada: 2,25 %. Leer entre puntos medidos es <b>interpolar</b>: es una estimación, no una medida."], [["Find the two points on each side of zero.", "Busca los dos puntos a cada lado del cero."]]),
        Q("one", ["How would you test that estimate?", "¿Cómo pondrías a prueba esa estimación?"], [["Fresh pieces at 2, 2.25 and 2.5%, same time", "Trozos nuevos al 2, 2,25 y 2,5 %, mismo tiempo", true], ["Re-weigh the same old pieces several more times", "Volver a pesar los mismos trozos viejos varias veces", false], ["Try 3% again and wait much longer this time", "Repetir el 3 % esperando mucho más", false]], ["Test close to the crossing with fresh matched pieces and look for an average near zero.", "Prueba cerca del cruce con trozos nuevos y comparables y busca una media cercana a cero."], [])
      ], done);
    }
  };
  paint(); next();
}
const l5 = {
  id: "l5", tag: TAG, title: ["The potato on the balance", "La patata en la balanza"], skill: ["Fair tests, percentages and graphs", "Pruebas justas, porcentajes y gráficas"],
  goal: ["Design a fair test, calculate percentage mass change, plot it, estimate the balance point and judge how far to trust it.", "Diseña una prueba justa, calcula el porcentaje de cambio de masa, represéntalo, estima el punto de equilibrio y valora cuánto fiarte."],
  steps: [
    (h, done) => {
      say(h, "Equal potato pieces sit in different salt solutions for the same time. Change <b>one</b> thing on purpose (salt concentration). Keep the potato source, piece dimensions, time, temperature and liquid volume the same. <b>Blot</b> each piece the same way before weighing, so liquid on the surface does not add to its mass. A 1% solution has 1 g of salt in 100 mL of solution.", "Trozos iguales de patata reposan en disoluciones de sal distintas el mismo tiempo. Cambia <b>una</b> cosa a propósito (la concentración de sal). Mantén igual la patata, las dimensiones, el tiempo, la temperatura y el volumen. <b>Seca</b> cada trozo igual antes de pesarlo para que el líquido de la superficie no sume masa. Una disolución al 1 % tiene 1 g de sal en 100 mL.");
      const g = el("div", "grid2"); h.append(g); const left = el("div"), right = el("div"); g.append(left, right);
      const view = el("div", "stage3d"); left.append(view); view.setAttribute("aria-label", L("3D balance weighing a potato piece", "Balanza 3D pesando un trozo de patata"));
      const S3 = balanceScene(view);
      const log = el("div"); const done4 = new Set();
      right.append(el("p", "", `<b>${L("Each piece starts at 25 g. Soak one, then weigh it:", "Cada trozo empieza con 25 g. Sumerge uno y pésalo:")}</b>`));
      chips(right, POTATO.map(p => [p[0] + " %", p[0] + " %"]), i => { S3.weigh(POTATO[i][2]); done4.add(i); draw(); if (done4.size === 4) done(); }, -1);
      right.append(log); sim(right);
      const draw = () => { log.innerHTML = ""; table(log, [["Salt", "Sal"], ["Start", "Inicio"], ["End", "Final"], ["Change", "Cambio"]], POTATO.filter((_, i) => done4.has(i)).map(p => [p[0] + " %", num(p[1]) + " g", num(p[2]) + " g", (p[2] > p[1] ? "+" : "−") + num(Math.abs(p[2] - p[1])) + " g"]), ["Potato results", "Resultados de la patata"]); };
    },
    (h, done) => {
      box(h, "box--key", "<b>Percentage change = (final − start) ÷ start × 100.</b> Keep the sign: + means gain, − means loss. The <b>starting</b> mass is the whole, so it goes on the bottom.", "<b>Cambio porcentual = (final − inicial) ÷ inicial × 100.</b> Conserva el signo: + ganancia, − pérdida. La masa <b>inicial</b> es el total, así que va abajo.");
      steps(h, [["A 25 g piece ends at 22 g. Change: 22 − 25 = −3 g.", "Un trozo de 25 g acaba en 22 g. Cambio: 22 − 25 = −3 g."], ["Divide by the start: −3 ÷ 25 = −0.12.", "Divide entre la inicial: −3 ÷ 25 = −0,12."], ["Multiply by 100: −12%.", "Multiplica por 100: −12 %."], ["Sense check: it got lighter, so the sign is negative. ✓", "Comprobación: pesa menos, así que el signo es negativo. ✓"]]);
      say(h, "Why not just grams? Losing 2 g matters more to a 25 g piece (−8%) than to a 50 g piece (−4%).", "¿Por qué no solo en gramos? Perder 2 g importa más a un trozo de 25 g (−8 %) que a uno de 50 g (−4 %).");
      calcToggle(h); done();
    },
    (h, done) => { say(h, "Build the graph: the variable you change goes along the bottom, the response goes up the side.", "Construye la gráfica: la variable que cambias va abajo y la respuesta en vertical."); table(h, [["Salt", "Sal"], ["Mass change", "Cambio de masa"]], [["0 %", "+12 %"], ["1 %", "+8 %"], ["2 %", "+2 %"], ["3 %", "−6 %"]], ["Percentage results", "Resultados en porcentaje"]); graph(h, done); },
    (h, done) => {
      say(h, "Two teams each tested three fresh pieces at the same salt level.", "Dos equipos probaron cada uno tres trozos nuevos con la misma sal.");
      table(h, [["Team", "Equipo"], ["Mass changes", "Cambios de masa"]], [["P", "+7 %, +8 %, +9 %"], ["R", "+2 %, +8 %, +14 %"]], ["Repeats", "Repeticiones"]); sim(h); calcToggle(h);
      questionSet(h, [
        N(["What is Team R's mean?", "¿Cuál es la media del equipo R?"], 8, ["%"], ["%", "%"], ["(2 + 8 + 14) ÷ 3 = 8%. Team P also averages 8%.", "(2 + 8 + 14) ÷ 3 = 8 %. El equipo P también tiene media 8 %."], [["Add the three, divide by three.", "Suma los tres y divide entre tres."]]),
        N(["What is Team R's range, in percentage points?", "¿Cuál es el rango del equipo R, en puntos porcentuales?"], 12, ["%"], ["", ""], ["14 − 2 = 12. Team P's range is only 2.", "14 − 2 = 12. El rango del equipo P es solo 2."], [["Highest minus lowest.", "Máximo menos mínimo."]]),
        Q("one", ["The means match. Which team's results are more consistent?", "Las medias coinciden. ¿Qué resultados son más consistentes?"], [["Team P, as its values sit close together", "Los de P, porque sus valores están juntos", true], ["Team R, as it reached the highest value", "Los de R, porque alcanzó el valor más alto", false], ["Both, as equal means make them identical", "Los dos, porque con igual media son idénticos", false]], ["An average can hide the spread.", "La media puede esconder la dispersión."], []),
        Q("multi", ["A balance always reads 1 g too high. Which statements are true?", "Una balanza marca siempre 1 g de más. ¿Qué afirmaciones son ciertas?"], [["Repeating will not remove this error", "Repetir no elimina este error", true], ["Checking with a known mass would reveal it", "Comprobar con una masa conocida lo revelaría", true], ["Averaging more readings will correct it", "Promediar más lecturas lo corregirá", false], ["An odd result may be erased without reason", "Un resultado raro puede borrarse sin motivo", false]], ["Keep unusual results unless there is evidence of a mistake, such as an unblotted piece.", "Conserva los resultados raros salvo que haya pruebas de un error, como un trozo sin secar."], [])
      ], done);
    }
  ]
};

/* ============================================================ 6 REPAIR AND DIAGNOSIS */
function division(host, done) {
  const cv = canvas(host, 720, 240, L("A cell copying its DNA and dividing into two cells", "Una célula que copia su ADN y se divide en dos"));
  let stage = 0, k = 0;
  const NAMES = [["One cell", "Una célula"], ["DNA copied", "ADN copiado"], ["Copies separated", "Copias separadas"], ["Two cells, each with DNA", "Dos células, cada una con ADN"]];
  const cap = el("p", "", ""); cap.setAttribute("aria-live", "polite");
  const set = () => (cap.innerHTML = `<b>${P(NAMES[stage])}</b>`);
  loop(cv, (g, dt, t) => {
    k += (stage - k) * Math.min(1, dt * 4);
    g.fillStyle = "#08202f"; g.fillRect(0, 0, 720, 240);
    const split = Math.max(0, k - 2), sep = Math.max(0, Math.min(1, k - 1)), copies = Math.min(1, k);
    const off = split * 120 + sep * 6;
    const cell = x => { g.fillStyle = "#23695b"; g.strokeStyle = "#c3ffcb"; g.lineWidth = 4; g.beginPath(); g.ellipse(x, 120, 120 - split * 36, 90 - split * 8 + Math.sin(t * 2) * 2, 0, 0, 7); g.fill(); g.stroke(); };
    if (split > 0.02) { cell(360 - off); cell(360 + off); } else cell(360);
    const dna = (x, color) => { g.strokeStyle = color; g.lineWidth = 7; g.lineCap = "round"; for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(x - 14, 96 + j * 24); g.quadraticCurveTo(x, 84 + j * 24 + Math.sin(t * 3 + j) * 5, x + 14, 96 + j * 24); g.stroke(); } };
    const d = copies * 14 + sep * 40 + split * 66;
    dna(360 - d, "#ffc45c"); if (copies > 0.05) dna(360 + d, "#ff8fb3");
  });
  const r = el("div", "row");
  r.append(btn(L("Next stage", "Siguiente fase"), () => { stage = (stage + 1) % 4; set(); if (stage === 3) done(); }, "b--amber"));
  host.append(cap, r); set();
}
const l6 = {
  id: "l6", tag: TAG, title: ["Repair, and the drooping crop", "Reparar, y el cultivo mustio"], skill: ["Cell division and diagnosis", "División celular y diagnóstico"],
  goal: ["Explain how division repairs tissue, and build a careful, testable explanation for wilting plants.", "Explica cómo la división repara tejidos y construye una explicación prudente y comprobable para unas plantas mustias."],
  steps: [
    (h, done) => {
      say(h, "A scrape damages skin tissue. Nearby cells move into the gap, and <b>cell division</b> adds replacements. Before a typical skin cell divides it <b>copies its DNA</b>, so each new cell gets instructions. Growth also uses division. Real repair has more steps than this model.", "Un raspón daña el tejido de la piel. Las células cercanas avanzan hacia el hueco y la <b>división celular</b> añade sustitutas. Antes de dividirse, una célula típica de la piel <b>copia su ADN</b>, para que cada célula nueva reciba las instrucciones. El crecimiento también usa la división. La reparación real tiene más pasos que este modelo.");
      division(h, done);
    },
    (h, done) => {
      say(h, "Two greenhouse beds, both watered. The East plants droop.", "Dos parcelas de invernadero, ambas regadas. Las plantas de la Este están mustias.");
      table(h, [["Measure", "Medida"], ["West bed", "Parcela Oeste"], ["East bed", "Parcela Este"]], [[["Soil", "Suelo"], ["wet", "húmedo"], ["wet", "húmedo"]], [["Salt near roots", "Sal junto a las raíces"], "0.2 %", "2.5 %"], [["Leaves", "Hojas"], ["firm", "firmes"], ["limp", "mustias"]], [["Air", "Aire"], "24 °C", "24 °C"]], ["Greenhouse log", "Registro del invernadero"]); sim(h);
      h.append(el("h4", "", L("Worked explanation", "Explicación resuelta")));
      steps(h, [["Observation: East leaves are limp although its soil is wet.", "Observación: las hojas de la Este están mustias aunque el suelo está húmedo."], ["Comparison: salt near the roots is 2.5% in East and 0.2% in West; air is the same.", "Comparación: la sal junto a las raíces es 2,5 % en la Este y 0,2 % en la Oeste; el aire es igual."], ["Mechanism: saltier soil water slows uptake and may draw water out; leaves keep losing water, vacuoles shrink, turgor falls.", "Mecanismo: el agua salada del suelo frena la absorción e incluso puede sacar agua; las hojas siguen perdiéndola, las vacuolas encogen y baja la turgencia."], ["Alternative: damaged roots could also limit uptake.", "Alternativa: unas raíces dañadas también limitarían la absorción."], ["Test: check root condition, then grow similar healthy plants at different salt levels with light and temperature fixed.", "Prueba: revisa las raíces y cultiva plantas sanas parecidas con distintas sales, con la misma luz y temperatura."]]);
      done();
    },
    (h, done) => {
      sorter(h, [
        [["East plants wilt less and less as salt is washed out.", "Las plantas de la Este se recuperan al lavar la sal."], 0, ["That is what the salt idea predicts.", "Es lo que predice la idea de la sal."]],
        [["Plants droop just as much at low salt as at high salt.", "Las plantas se marchitan igual con poca que con mucha sal."], 1, ["Then salt alone cannot explain it.", "Entonces la sal sola no lo explica."]],
        [["East leaf cells show lower pressure than West leaf cells.", "Las células de las hojas de la Este tienen menos presión que las de la Oeste."], 0, ["Lower turgor fits water shortage.", "Menos turgencia encaja con falta de agua."]],
        [["West plants with cut roots also wilt, in fresh soil water.", "Plantas de la Oeste con raíces cortadas también se marchitan, con agua dulce."], 2, ["It shows another cause exists; East roots must be checked.", "Muestra que hay otra causa posible; hay que revisar las raíces de la Este."]],
        [["The greenhouse door is painted blue.", "La puerta del invernadero es azul."], 2, ["It does not bear on water or salt.", "No tiene que ver con el agua ni la sal."]]
      ], [["Supports the salt idea", "Apoya la idea de la sal"], ["Weakens salt as the only cause", "Debilita que sea solo la sal"], ["Does not settle it: check more", "No lo resuelve: hay que mirar más"]], done);
    },
    (h, done) => {
      questionSet(h, [
        Q("one", ["A cut on a finger closes over some days. Which idea explains the NEW cells?", "Un corte en un dedo se cierra en unos días. ¿Qué explica las células NUEVAS?"], [["Existing cells copy DNA and divide", "Las células existentes copian su ADN y se dividen", true], ["The cells already there swell with extra water", "Las células que ya estaban allí se hinchan con más agua", false], ["Salt crystals turn into fresh skin", "Cristales de sal se vuelven piel nueva", false]], ["Swelling changes size; only division raises the number of cells.", "Hincharse cambia el tamaño; solo la división aumenta el número de células."], []),
        Q("one", ["A potato balanced at 2.25% salt. A grower wants to use that as the safe limit for every crop. What do you say?", "Una patata se equilibró con 2,25 % de sal. Un agricultor quiere usarlo como límite seguro para todo cultivo. ¿Qué dices?"], [["It applies to that test only, so test the crop", "Vale solo para esa prueba: hay que probar el cultivo", true], ["It applies to all plants, because water is always water", "Vale para todas las plantas, porque el agua siempre es agua", false], ["It applies if the greenhouse is at 24 °C", "Vale si el invernadero está a 24 °C", false]], ["A result belongs to its conditions and its tissue.", "Un resultado pertenece a sus condiciones y a su tejido."], []),
        Q("multi", ["Which would make a greenhouse test of the salt idea fair?", "¿Qué haría justa una prueba de la idea de la sal?"], [["Similar healthy plants in each group", "Plantas sanas y parecidas en cada grupo", true], ["Same light and temperature", "La misma luz y temperatura", true], ["Only the salt level differs", "Solo cambia la cantidad de sal", true], ["The droopiest plants get the salt", "La sal va a las más mustias", false]], ["A head start in one group would spoil the comparison.", "Una ventaja inicial en un grupo estropea la comparación."], [])
      ], done);
    }
  ]
};

export const LESSONS = [l1, l2, l3, l4, l5, l6];
