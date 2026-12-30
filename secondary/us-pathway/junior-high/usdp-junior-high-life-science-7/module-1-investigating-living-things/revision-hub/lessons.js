/* The eight case files of The Evidence Detective. Each lesson: watch, worked example, guided attempt, then a new task without hints.
   Strings are [English, Spanish]. Invented data are labelled "simulated". */
import { L, P, el, btn, shake, popIt, toast, reduced, shuffle, questionCard, questionSet, steps, words, calcToggle, parseNum, listenButton } from "../../../../../../engine/hub/hub.js?v=2";
import { seedScene, greenhouseScene, benchScene } from "./labs3d.js?v=4";

const ph = t => [t[0], t[1]];
const say = (host, en, es, cls) => host.append(el(cls ? "div" : "p", cls || "", L(en, es)));
const box = (host, cls, en, es) => host.append(el("div", "box " + cls, L(en, es)));
const sim = () => el("p", "caption", L("Simulated classroom data.", "Datos simulados de clase."));
const Q = (type, q, o, why, hints, extra = {}) => Object.assign({ type, q, o, why, hints }, extra);
const N = (q, a, units, unit, why, hints) => ({ type: "num", q, a, units, unit, why, hints });
function table(host, head, rows, label) {
  const d = el("div", "scroll"); d.innerHTML = `<table aria-label="${P(label)}"><thead><tr>${head.map(h => `<th>${P(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${Array.isArray(c) ? P(c) : c}</td>`).join("")}</tr>`).join("")}</tbody></table>`; host.append(d); return d;
}
function photo(host, file, alt, credit) {
  const f = el("figure", "", `<img src="photos/${file}" alt="${P(alt)}" loading="lazy"><figcaption>${credit}</figcaption>`); host.append(f); return f;
}
export const CREDITS = {
  germination: 'Photo: B. Domangue, <a href="https://commons.wikimedia.org/wiki/File:Navy_Bean_Seed_to_Seedling_Germination.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0" target="_blank" rel="noopener">CC BY-SA 4.0</a>',
  etiolation: 'Photo: சஞ்சீவி சிவகுமார், <a href="https://commons.wikimedia.org/wiki/File:Etiolation_of_plants.JPG" target="_blank" rel="noopener">Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0" target="_blank" rel="noopener">CC BY-SA 4.0</a>',
  seedling: 'Photo: Jidanni, <a href="https://commons.wikimedia.org/wiki/File:Cute_bean_seedling.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>, <a href="http://creativecommons.org/publicdomain/zero/1.0/deed.en" target="_blank" rel="noopener">CC0</a>',
  weight: 'Photo: HelgeRieder, <a href="https://commons.wikimedia.org/wiki/File:English_weight_with_calibration_stamps_%282%29.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>, <a href="http://creativecommons.org/publicdomain/zero/1.0/deed.en" target="_blank" rel="noopener">CC0</a>'
};

/* ------------------------------------------------------------ charts */
const svg = (w, h, inner, label) => `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`;
export function lineChart({ days, series, yMax, yStep, xMax = 11, xLabel, yLabel, hi, pts = true }) {
  const W = 520, H = 320, X = d => 50 + (d - days[0]) / (xMax - days[0]) * 440, Y = v => 270 - v / yMax * 240;
  let s = "";
  if (hi) s += `<rect x="${X(hi[0])}" y="30" width="${X(hi[1]) - X(hi[0])}" height="240" fill="#ffc45c" opacity=".16"/>`;
  for (let v = 0; v <= yMax; v += yStep) s += `<line x1="50" x2="490" y1="${Y(v)}" y2="${Y(v)}" stroke="#2b3e57"/><text x="42" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  days.forEach(d => (s += `<line x1="${X(d)}" x2="${X(d)}" y1="270" y2="276" stroke="#b7c6d6"/><text x="${X(d)}" y="292" text-anchor="middle">${d}</text>`));
  s += `<line x1="50" x2="50" y1="30" y2="270" stroke="#b7c6d6"/><line x1="50" x2="490" y1="270" y2="270" stroke="#b7c6d6"/><text x="270" y="312" text-anchor="middle" class="hi">${xLabel}</text><text x="14" y="150" transform="rotate(-90 14 150)" text-anchor="middle" class="hi">${yLabel}</text>`;
  series.forEach(sr => {
    const data = sr.data.filter(p => p);
    if (data.length > 1) s += `<polyline fill="none" stroke="${sr.color}" stroke-width="3" points="${data.map(p => X(p[0]) + "," + Y(p[1])).join(" ")}" ${sr.dash ? 'stroke-dasharray="8 5"' : ""}/>`;
    data.forEach(p => (s += sr.shape === "tri" ? `<path d="M${X(p[0])} ${Y(p[1]) - 7} l7 12 l-14 0 z" fill="${sr.color}"/>` : `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="6" fill="${sr.color}"/>`));
    const last = data[data.length - 1]; if (last) s += `<text x="${X(last[0]) + 8}" y="${Y(last[1]) - 8}" class="hi">${sr.name}</text>`;
  });
  return svg(W, H, s, `${yLabel} / ${xLabel}`);
}
export function barChart({ labels, values, base = 0, max, label, vals = true }) {
  const W = 420, H = 300, top = max || Math.max(...values) * 1.15, Y = v => 250 - (v - base) / (top - base) * 210;
  let s = `<line x1="44" x2="400" y1="250" y2="250" stroke="#b7c6d6"/><text x="36" y="254" text-anchor="end">${base}</text><text x="36" y="44" text-anchor="end">${Math.round(top)}</text>`;
  values.forEach((v, i) => { const x = 80 + i * (320 / values.length); s += `<rect x="${x}" y="${Y(v)}" width="70" height="${250 - Y(v)}" fill="${i ? "#22e0bd" : "#ffc45c"}" ${i ? "" : 'stroke="#fff" stroke-dasharray="4 4"'}/>`; if (vals) s += `<text x="${x + 35}" y="${Y(v) - 8}" text-anchor="middle" class="hi">${v}</text>`; s += `<text x="${x + 35}" y="272" text-anchor="middle">${labels[i]}</text>`; });
  s += `<text x="14" y="150" transform="rotate(-90 14 150)" text-anchor="middle" class="hi">${label}</text>`;
  return svg(W, H, s, label);
}
const dayName = () => L("Day", "Día"), hName = () => L("Height (cm)", "Altura (cm)");
export const TABLE = [[1, 1, 1], [3, 3, 5], [5, 5, 9], [7, 7, 14], [9, 9, 18], [11, 11, 19]];

/* ------------------------------------------------------------ sorter of cards into two or three bins */
function sorter(host, items, bins, done) {
  const wrap = el("div"); host.append(wrap);
  const order = shuffle(items.map((_, i) => i), 77); let k = 0, firstTry = 0, missed = false;
  const card = () => {
    wrap.innerHTML = "";
    if (k >= order.length) { wrap.append(el("div", "box box--key", L(`All ${items.length} sorted. ${firstTry} on the first try.`, `Las ${items.length} clasificadas. ${firstTry} al primer intento.`))); done && done(); return; }
    const it = items[order[k]];
    const b = el("div", "box", `<p class="caption">${k + 1} / ${order.length}</p><p><b>${P(it[0])}</b></p>`); const row = el("div", "chips"), fb = el("div");
    bins.forEach((bn, j) => { const x = el("button", "", P(bn)); x.type = "button"; x.addEventListener("click", () => {
      if (j === it[1]) { if (!missed) firstTry++; missed = false; k++; popIt(b); fb.innerHTML = `<div class="fb ok">${L("Yes.", "Sí.")} ${P(it[2])}</div>`; row.querySelectorAll("button").forEach(z => (z.disabled = true)); const r = el("div", "row"); r.append(btn(L("Next card", "Siguiente tarjeta"), card)); fb.append(r); }
      else { missed = true; shake(b); fb.innerHTML = `<div class="fb no">${L("Not that one.", "Esa no.")} ${P(it[2])}</div>`; }
    }); row.append(x); });
    b.append(row, fb); wrap.append(b);
  };
  card();
}
function chipsPick(host, prompt, list, check, done) {
  const b = el("div", "q", `<p class="q__p">${P(prompt)}</p>`), c = el("div", "chips"), fb = el("div"); fb.setAttribute("aria-live", "polite");
  list.forEach((t, i) => { const x = el("button", "", P(t)); x.type = "button"; x.setAttribute("aria-pressed", "false"); x.addEventListener("click", () => { x.setAttribute("aria-pressed", x.getAttribute("aria-pressed") === "true" ? "false" : "true"); }); c.append(x); });
  const r = el("div", "row"); r.append(btn(L("Check", "Comprobar"), () => { const on = [...c.children].map((x, i) => (x.getAttribute("aria-pressed") === "true" ? i : -1)).filter(i => i >= 0); const res = check(on); fb.innerHTML = `<div class="fb ${res.ok ? "ok" : "no"}">${P(res.msg)}</div>`; if (res.ok) { popIt(b); done && done(); } else shake(b); }));
  b.append(c, r, fb); host.append(b);
}

/* ================================================================ LESSON 1 */
const l1 = {
  id: "l1", title: ["What can you actually see?", "¿Qué puedes ver de verdad?"], skill: ["Observation and inference", "Observación y deducción"],
  goal: ["Separate what you detect from what you explain, and learn why a pale, tall seedling is not automatically healthy.", "Separa lo que detectas de lo que explicas y aprende por qué una plántula pálida y alta no es automáticamente sana."],
  steps: [
    (h, done) => {
      say(h, "An <b>observation</b> is a detail you can detect or measure. A <b>quality</b> (pale leaves) is <b>qualitative</b>. A <b>number with a unit</b> (19 cm) is <b>quantitative</b>. An <b>inference</b> is your explanation of a clue. A <b>prediction</b> is a result you expect later. A <b>claim</b> is a statement that needs evidence.", "Una <b>observación</b> es un detalle que puedes detectar o medir. Una <b>cualidad</b> (hojas pálidas) es <b>cualitativa</b>. Un <b>número con unidad</b> (19 cm) es <b>cuantitativo</b>. Una <b>deducción</b> es tu explicación de una pista. Una <b>predicción</b> es un resultado que esperas más tarde. Una <b>afirmación</b> necesita pruebas.");
      const g = el("div", "grid2"); h.append(g);
      const left = el("div"), right = el("div"); g.append(left, right);
      const stageEl = el("div", "stage3d"); left.append(stageEl); const s = seedScene(stageEl);
      left.append(el("p", "caption", L("Split bean seed: stored food, a shoot going up and a root going down. Drag to turn it (arrow keys work too).", "Semilla de judía partida: comida almacenada, un tallo que sube y una raíz que baja. Arrástrala para girarla (también con las flechas).")));
      let light = true, asked = {};
      const ctr = el("div", "row"), out = el("div", "box");
      const sw = btn(L("Turn the light OFF", "APAGAR la luz"), () => { light = !light; s.setLight(light); sw.textContent = light ? L("Turn the light OFF", "APAGAR la luz") : L("Turn the light ON", "ENCENDER la luz"); show(); }, "b--amber");
      ctr.append(sw); right.append(ctr);
      const reveal = el("div", "chips");
      [["color", ["Leaf color", "Color de las hojas"]], ["height", ["Height", "Altura"]], ["alive", ["Survival", "Supervivencia"]]].forEach(([k, t]) => { const b = el("button", "", P(t)); b.type = "button"; b.addEventListener("click", () => { asked[k] = !asked[k]; b.setAttribute("aria-pressed", asked[k]); show(); if (Object.values(asked).filter(Boolean).length === 3) done(); }); reveal.append(b); });
      right.append(el("p", "", L("Reveal one record at a time:", "Descubre un registro cada vez:")), reveal, out);
      function show() {
        const r = [];
        if (asked.color) r.push(light ? L("<b>Leaf color:</b> green (lots of chlorophyll).", "<b>Color:</b> verde (mucha clorofila).") : L("<b>Leaf color:</b> pale yellow (little chlorophyll).", "<b>Color:</b> amarillo pálido (poca clorofila)."));
        if (asked.height) r.push(light ? L("<b>Height:</b> short and sturdy.", "<b>Altura:</b> corto y robusto.") : L("<b>Height:</b> long and thin (stretched).", "<b>Altura:</b> largo y delgado (estirado)."));
        if (asked.alive) r.push(light ? L("<b>Survival:</b> can keep making sugar from light.", "<b>Supervivencia:</b> puede seguir fabricando azúcar con la luz.") : L("<b>Survival:</b> living on stored food, which will run out. Check again later.", "<b>Supervivencia:</b> vive de sus reservas, que se acaban. Vuelve a comprobarlo más tarde."));
        out.innerHTML = r.length ? r.join("<br>") : L("Nothing revealed yet. Each record is separate evidence.", "Nada todavía. Cada registro es una prueba distinta.");
      }
      show();
      words(h, [["seedling", "plántula", "a young plant", "una planta joven"], ["chlorophyll", "clorofila", "the green pigment that absorbs light for photosynthesis", "el pigmento verde que absorbe luz para la fotosíntesis"], ["observation", "observación", "something you detect or measure", "algo que detectas o mides"], ["inference", "deducción", "an explanation built from clues", "una explicación a partir de pistas"], ["etiolation", "etiolación", "pale, stretched growth in darkness", "crecimiento pálido y estirado en la oscuridad"]]);
    },
    (h, done) => {
      box(h, "box--key", "<b>Seed biology.</b> A bean seed stores food. Cells release usable energy from that food by <b>cellular respiration</b>, in light <b>and</b> darkness. In darkness many shoots stretch and make little chlorophyll (<b>etiolation</b>). Green leaves in light use light energy to make sugar (photosynthesis). Stored food is limited.", "<b>Biología de la semilla.</b> Una semilla de judía guarda comida. Las células liberan energía útil de ella mediante la <b>respiración celular</b>, con luz <b>y</b> sin ella. En la oscuridad muchos tallos se estiran y fabrican poca clorofila (<b>etiolación</b>). Las hojas verdes usan la luz para fabricar azúcar (fotosíntesis). La comida almacenada es limitada.");
      const g = el("div", "grid2"); h.append(g);
      const a = el("div"); photo(a, "etiolation.jpg", ["Seedlings grown with little light: very long pale stems and small yellow leaves", "Plántulas con poca luz: tallos muy largos y pálidos y hojas pequeñas y amarillas"], CREDITS.etiolation); g.append(a);
      const b = el("div"); g.append(b); b.append(el("h4", "", L("Worked example", "Ejemplo resuelto")));
      steps(b, [["Observation (qualitative): the stems are pale.", "Observación (cualitativa): los tallos son pálidos."], ["Observation (quantitative): one shoot is 19 cm tall.", "Observación (cuantitativa): un brote mide 19 cm."], ["Inference: they may have grown with little light. (We did not watch them grow.)", "Deducción: quizá crecieron con poca luz. (No las vimos crecer.)"], ["Claim to test: taller means healthier. Height alone cannot prove it.", "Afirmación a probar: más alta significa más sana. La altura sola no la demuestra."]]);
      say(h, "Paleness is only a clue: several causes can produce it, so it does <b>not</b> prove a disease.", "La palidez es solo una pista: varias causas pueden producirla, así que <b>no</b> demuestra una enfermedad.");
      done();
    },
    (h, done) => {
      say(h, "Tap each part on the real photograph of a bean germinating. Then answer.", "Toca cada parte en la fotografía real de una judía germinando. Luego responde.");
      const wrap = el("figure", "spot", `<img src="photos/germination.jpg" alt="${L("Seven stages of a bean germinating, from a white seed to a seedling with green leaves and roots", "Siete etapas de la germinación de una judía, de una semilla blanca a una plántula con hojas verdes y raíces")}">`);
      const q = el("p", "", ""), fb = el("div"); h.append(q, wrap, el("p", "caption", CREDITS.germination), fb);
      const tasks = [[["Find the dry seed.", "Encuentra la semilla seca."], .105, .515, ["seed", "semilla"]], [["Find a stem.", "Encuentra un tallo."], .66, .55, ["stem", "tallo"]], [["Find a green leaf.", "Encuentra una hoja verde."], .86, .165, ["leaf", "hoja"]], [["Find the roots.", "Encuentra las raíces."], .84, .76, ["root", "raíz"]]];
      let i = 0, miss = 0; const prompt = () => (q.innerHTML = i < tasks.length ? `<b>${i + 1}/4: ${P(tasks[i][0])}</b>` : `<b>${L("All found.", "Todo encontrado.")}</b>`);
      const hit = () => { const t = tasks[i]; const m = el("span", "mk", P(t[3])); m.style.left = t[1] * 100 + "%"; m.style.top = t[2] * 100 + "%"; wrap.append(m); i++; miss = 0; prompt(); if (i === tasks.length) { fb.innerHTML = ""; done(); } };
      wrap.querySelector("img").addEventListener("click", e => {
        if (i >= tasks.length) return; const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, t = tasks[i];
        const tol = i === 3 ? .13 : .085;
        if (Math.hypot(x - t[1], (y - t[2]) * r.height / r.width) < tol) hit();
        else { miss++; const ring = el("span", "ring"); ring.style.left = x * 100 + "%"; ring.style.top = y * 100 + "%"; wrap.append(ring); setTimeout(() => ring.remove(), 900); fb.innerHTML = `<p>${L("Not there. Look again.", "Ahí no. Mira otra vez.")}${miss > 1 ? " " + L("Hint: it is on the " + ["far left.", "tall white plants.", "top right.", "bottom right."][i], "Pista: está " + ["a la izquierda del todo.", "en las plantas altas y blancas.", "arriba a la derecha.", "abajo a la derecha."][i]) : ""}</p>`; }
      });
      const kb = el("div", "row"); kb.append(btn(L("Keyboard: show me the next part", "Teclado: mostrar la siguiente parte"), () => { if (i < tasks.length) hit(); }, "b--ghost")); h.append(kb);
      prompt();
    },
    (h, done) => {
      sorter(h, [
        [["The moss in the jar is bright green.", "El musgo del frasco es verde intenso."], 0, ["You can see the color now.", "Puedes ver el color ahora."]],
        [["The moss has been getting a lot of water.", "El musgo ha estado recibiendo mucha agua."], 1, ["That explains a clue; you did not watch it.", "Explica una pista; no lo viste."]],
        [["The moss is 4 mm thick.", "El musgo tiene 4 mm de grosor."], 0, ["A measurement with a unit.", "Una medida con unidad."]],
        [["By Sunday the moss will be thicker.", "El domingo el musgo será más grueso."], 2, ["A result expected later.", "Un resultado esperado más tarde."]],
        [["A gecko's tail looks shorter than in last week's photo.", "La cola del geco se ve más corta que en la foto de la semana pasada."], 0, ["It can be checked by comparing photos.", "Se comprueba comparando fotos."]],
        [["The gecko probably lost the tip while escaping.", "El geco probablemente perdió la punta al escapar."], 1, ["An explanation from a clue.", "Una explicación a partir de una pista."]],
        [["The tail will grow back next month.", "La cola volverá a crecer el mes que viene."], 2, ["A later result to check.", "Un resultado futuro que comprobar."]]
      ], [["Observation", "Observación"], ["Inference", "Deducción"], ["Prediction", "Predicción"]], () => {
        chipsPick(h, ["A shop sells a 30 cm sunflower seedling as 'thriving'. Which records would help you check that? Choose all that help.", "Una tienda vende una plántula de girasol de 30 cm como «sana». ¿Qué registros ayudan a comprobarlo? Elige todos."],
          [["Number of new leaves", "Número de hojas nuevas"], ["Whether the stem stands firm", "Si el tallo aguanta firme"], ["Alive after two weeks", "Viva tras dos semanas"], ["The price tag", "La etiqueta del precio"]],
          on => on.length === 3 && !on.includes(3) ? { ok: true, msg: ["Yes. Leaves, firmness and survival tell thriving apart from tallness.", "Sí. Hojas, firmeza y supervivencia distinguen estar sana de ser alta."] } : { ok: false, msg: ["Think about what says the plant is doing well, not what it costs or just how tall it is.", "Piensa en lo que indica que la planta va bien, no en lo que cuesta ni solo en su altura."] }, done);
      });
    }
  ]
};

/* ================================================================ LESSON 2 */
function plotter(host, done) {
  const picked = { A: [], B: [] }; let who = "A", warn = "";
  const out = el("div"); host.append(out);
  const chips = el("div", "chips"), grid = el("div"), gr = el("div"), msg = el("div"); msg.setAttribute("aria-live", "polite");
  out.append(chips, grid, msg, gr);
  ["A", "B"].forEach(k => { const b = el("button", "", k === "A" ? L("Plant A (dots)", "Planta A (puntos)") : L("Plant B (triangles)", "Planta B (triángulos)")); b.type = "button"; b.addEventListener("click", () => { who = k; draw(); }); chips.append(b); });
  function draw() {
    [...chips.children].forEach((b, i) => b.setAttribute("aria-pressed", "AB"[i] === who));
    const col = who === "A" ? 1 : 2, next = picked[who].length;
    grid.innerHTML = "";
    if (next < 6) {
      const d = TABLE[next];
      grid.append(el("p", "", L(`Day ${d[0]}: find plant ${who}'s height in the table, then press the matching value.`, `Día ${d[0]}: busca en la tabla la altura de la planta ${who} y pulsa el valor.`)));
      const vals = shuffle([...new Set([d[col], d[col] + 2, Math.max(0, d[col] - 2), d[0] + 4, d[col === 1 ? 2 : 1]])], next + 3).slice(0, 4);
      if (!vals.includes(d[col])) vals[0] = d[col];
      const r = el("div", "row"); vals.sort((a, b) => a - b).forEach(v => r.append(btn(v + " cm", () => { if (v === d[col]) { picked[who].push([d[0], v]); msg.innerHTML = ""; draw(); } else { msg.innerHTML = `<div class="fb no">${L("Check the row for day " + d[0] + " and the column for plant " + who + ".", "Mira la fila del día " + d[0] + " y la columna de la planta " + who + ".")}</div>`; } }, "b--ghost"))); grid.append(r);
    } else grid.append(el("p", "", L(`Plant ${who} is plotted.`, `Planta ${who} representada.`)));
    gr.innerHTML = lineChart({ days: TABLE.map(t => t[0]), series: [{ name: "A", data: picked.A, color: "#22e0bd" }, { name: "B", data: picked.B, color: "#ffc45c", shape: "tri", dash: true }], yMax: 20, yStep: 4, xLabel: dayName(), yLabel: hName() });
    if (picked.A.length === 6 && picked.B.length === 6) { msg.innerHTML = `<div class="fb ok">${L("Both traces drawn. The dashed triangle line (B) ends higher; the dots (A) rise at a steady rate.", "Las dos líneas están dibujadas. La discontinua con triángulos (B) acaba más alta; los puntos (A) suben a ritmo constante.")}</div>`; done(); }
    else if (next === 6) { who = who === "A" ? "B" : "A"; draw(); }
  }
  draw();
}
function intervalLab(host) {
  let a = 2, b = 3;
  const sel = el("div", "row"), out = el("div"), gr = el("div");
  const mk = (label, get, set) => { const l = el("label", "", label + " "); const s = el("select"); TABLE.forEach((t, i) => s.append(new Option(t[0], i))); s.value = get(); s.addEventListener("change", () => { set(+s.value); draw(); }); l.append(s); return l; };
  sel.append(mk(L("From day", "Desde el día"), () => a, v => (a = v)), mk(L("to day", "hasta el día"), () => b, v => (b = v)));
  host.append(sel, gr, out);
  function draw() {
    const i = Math.min(a, b), j = Math.max(a, b), x = TABLE[i], y = TABLE[j], days = y[0] - x[0];
    gr.innerHTML = lineChart({ days: TABLE.map(t => t[0]), series: [{ name: "A", data: TABLE.map(t => [t[0], t[1]]), color: "#22e0bd" }, { name: "B", data: TABLE.map(t => [t[0], t[2]]), color: "#ffc45c", shape: "tri", dash: true }], yMax: 20, yStep: 4, xLabel: dayName(), yLabel: hName(), hi: days ? [x[0], y[0]] : null });
    out.innerHTML = days ? `<div class="box box--work">${L("Days passed", "Días transcurridos")}: ${y[0]} − ${x[0]} = <b>${days}</b><br>A: (${y[1]} − ${x[1]}) ÷ ${days} = <b>${+((y[1] - x[1]) / days).toFixed(2)}</b> cm/${L("day", "día")}<br>B: (${y[2]} − ${x[2]}) ÷ ${days} = <b>${+((y[2] - x[2]) / days).toFixed(2)}</b> cm/${L("day", "día")}</div>` : `<p>${L("Choose two different days.", "Elige dos días distintos.")}</p>`;
  }
  draw();
}
const l2 = {
  id: "l2", title: ["How much did it grow?", "¿Cuánto creció?"], skill: ["Gain, rate and graphs", "Aumento, tasa y gráficas"],
  goal: ["Turn a table into a graph and work out how fast a plant grew.", "Convierte una tabla en una gráfica y calcula a qué velocidad creció una planta."],
  steps: [
    (h, done) => {
      say(h, "Two same-age beans. A grew in daylight, B in darkness. Heights are in centimeters.", "Dos judías de la misma edad. A creció con luz de día, B a oscuras. Las alturas están en centímetros.");
      table(h, [["Day", "Día"], "A (cm)", "B (cm)"], TABLE, ["Height of plants A and B by day", "Altura de las plantas A y B por día"]); h.append(sim());
      say(h, "Time goes on the <b>horizontal</b> axis, height on the <b>vertical</b> axis. Equal distances must stand for equal changes. Plot each day, then join the points of the <b>same plant</b> in time order.", "El tiempo va en el eje <b>horizontal</b> y la altura en el <b>vertical</b>. Distancias iguales deben ser cambios iguales. Marca cada día y une los puntos de <b>la misma planta</b> en orden de tiempo.");
      intervalLab(h);
      words(h, [["height", "altura", "how tall it is at one moment", "lo que mide en un momento"], ["gain", "aumento", "final height minus starting height", "altura final menos altura inicial"], ["growth rate", "tasa de crecimiento", "gain divided by the time it took", "aumento dividido entre el tiempo que tardó"]]);
      done();
    },
    (h, done) => {
      box(h, "box--work", "<b>Gain</b> = final height − starting height.<br><b>Rate</b> = gain ÷ time that passed.", "<b>Aumento</b> = altura final − altura inicial.<br><b>Tasa</b> = aumento ÷ tiempo transcurrido.");
      steps(h, [["A gained 11 − 1 = 10 cm. B gained 19 − 1 = 18 cm.", "A ganó 11 − 1 = 10 cm. B ganó 19 − 1 = 18 cm."], ["Day 1 to day 11 is 10 days (not 11).", "Del día 1 al día 11 pasan 10 días (no 11)."], ["A averaged 10 ÷ 10 = 1 cm per day.", "La media de A fue 10 ÷ 10 = 1 cm por día."], ["B, days 5 to 7: (14 − 9) ÷ 2 = 2.5 cm per day.", "B, días 5 a 7: (14 − 9) ÷ 2 = 2,5 cm por día."], ["B, days 9 to 11: (19 − 18) ÷ 2 = 0.5 cm per day. B slowed down.", "B, días 9 a 11: (19 − 18) ÷ 2 = 0,5 cm por día. B se frenó."], ["A steeper line means faster growth. A high point does not show a fast rate. Six readings of one plant are still one plant.", "Una línea más inclinada es crecimiento más rápido. Un punto alto no muestra una tasa rápida. Seis lecturas de una planta siguen siendo una planta."]]);
      done();
    },
    (h, done) => {
      say(h, "Build the graph. Pick each value from the table.", "Construye la gráfica. Elige cada valor de la tabla.");
      table(h, [["Day", "Día"], "A (cm)", "B (cm)"], TABLE, ["Height table", "Tabla de alturas"]);
      plotter(h, done);
      calcToggle(h);
    },
    (h, done) => {
      say(h, "A new plant: a simulated radish seedling measured on days 2, 4, 6 and 8 had heights of 3, 9, 13 and 14 cm.", "Una planta nueva: una plántula de rábano simulada medida los días 2, 4, 6 y 8 medía 3, 9, 13 y 14 cm.");
      h.append(el("div", "", lineChart({ days: [2, 4, 6, 8], series: [{ name: L("radish", "rábano"), data: [[2, 3], [4, 9], [6, 13], [8, 14]], color: "#ff8fb3" }], yMax: 16, yStep: 4, xMax: 8, xLabel: dayName(), yLabel: hName() })));
      calcToggle(h);
      questionSet(h, [
        N(["How many cm did it gain from day 2 to day 8?", "¿Cuántos cm ganó del día 2 al día 8?"], 11, ["cm", "centimeters", "centimetres", "centímetros"], ["cm", "cm"], ["14 − 3 = 11 cm.", "14 − 3 = 11 cm."]),
        N(["What was the rate from day 2 to day 4?", "¿Cuál fue la tasa del día 2 al día 4?"], 3, ["cm per day", "cm/day", "cm por día", "cm/día"], ["cm per day", "cm por día"], ["(9 − 3) ÷ 2 = 3 cm per day.", "(9 − 3) ÷ 2 = 3 cm por día."]),
        Q("one", ["Growth slowed at the end. Which answer is honest?", "Al final el crecimiento se frenó. ¿Qué respuesta es honesta?"], [["It slowed; the data alone do not say why.", "Se frenó; los datos solos no dicen por qué.", 1], ["It ran out of water, the graph proves it.", "Se quedó sin agua; la gráfica lo demuestra.", 0], ["It stopped growing because it is old.", "Dejó de crecer porque es viejo.", 0]], ["A graph shows what happened, not the cause. To find a cause you need a fair test.", "Una gráfica muestra qué pasó, no la causa. Para hallarla se necesita una prueba justa."])
      ], done, { hints: false });
    }
  ]
};

/* ================================================================ LESSON 3 */
const WORDS = [["river", "río"], ["spoon", "cuchara"], ["cloud", "nube"], ["apple", "manzana"], ["chair", "silla"], ["drum", "tambor"], ["leaf", "hoja"], ["coin", "moneda"], ["train", "tren"]];
function studyLab(host) {
  const st = { sound: 0, a: 20, b: 10 }, out = el("div"); host.append(out);
  let timer = null;
  const draw = () => {
    out.innerHTML = "";
    const g = el("div", "grid2"); out.append(g);
    [["Silence", "Silencio", "a"], ["Music", "Música", "b"]].forEach(([e, es, k]) => {
      const b = el("div", "box", `<h4>${L(e, es)}</h4><p>${L("Study time", "Tiempo de estudio")}: <b>${st[k]} s</b></p>`);
      const r = el("div", "row"); r.append(btn("−5 s", () => { st[k] = Math.max(5, st[k] - 5); draw(); }, "b--ghost"), btn("+5 s", () => { st[k] = Math.min(60, st[k] + 5); draw(); }, "b--ghost")); b.append(r); g.append(b);
    });
    const fair = st.a === st.b;
    out.append(el("div", "fb " + (fair ? "ok" : "no"), fair ? L("Fair: both conditions get the same study time. Now only the sound differs.", "Justo: las dos condiciones tienen el mismo tiempo. Ahora solo cambia el sonido.") : L("Unfair: one group studies longer. Extra time could explain a higher score. Repair it.", "Injusto: un grupo estudia más. El tiempo extra podría explicar una nota mayor. Arréglalo.")));
    if (fair) {
      const r = el("div", "row"), area = el("div");
      r.append(btn(L("Try a silent round (words for 20 s)", "Prueba una ronda en silencio (palabras 20 s)"), () => {
        clearInterval(timer); let t = 20;
        area.innerHTML = `<div class="box"><p class="caption"></p><p style="font-size:1.3rem;letter-spacing:.04em">${WORDS.map(w => L(w[0], w[1])).join(" &middot; ")}</p></div>`;
        const tag = area.querySelector(".caption"); const tick = () => { tag.textContent = L(`Study: ${t} s. Then look away for one minute and write what you recall.`, `Estudia: ${t} s. Luego aparta la vista un minuto y escribe lo que recuerdes.`); if (t-- <= 0) { clearInterval(timer); recall(area); } }; tick(); timer = setInterval(tick, 1000);
        area.append(btn(L("I am ready to recall now", "Ya quiero escribir"), () => { clearInterval(timer); recall(area); }, "b--ghost"));
      }, "b--amber"));
      out.append(r, area);
    }
  };
  function recall(area) {
    area.innerHTML = ""; const t = el("textarea"); t.rows = 3; t.setAttribute("aria-label", L("Words you recall", "Palabras que recuerdas")); const res = el("div");
    area.append(el("p", "", L("Type the words you remember, in any order.", "Escribe las palabras que recuerdes, en cualquier orden.")), t, btn(L("Count my words", "Contar mis palabras"), () => {
      const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      const typed = new Set(norm(t.value).split(/[\s,;.]+/));
      const n = WORDS.filter(w => typed.has(norm(L(w[0], w[1])))).length;
      res.innerHTML = `<div class="fb ok">${L(`${n} of 9 correct, each word counted once. This count is a proxy: memory, tiredness and vocabulary matter too.`, `${n} de 9 correctas, cada palabra contada una vez. Es un indicador indirecto: también influyen la memoria, el cansancio y el vocabulario.`)}</div>`;
    }), res);
  }
  draw();
}
const l3 = {
  id: "l3", title: ["How do we test an idea?", "¿Cómo se prueba una idea?"], skill: ["Questions, predictions and variables", "Preguntas, predicciones y variables"],
  goal: ["Turn a big claim into a question you can measure, with a prediction and clear variables.", "Convierte una gran afirmación en una pregunta medible, con una predicción y variables claras."],
  steps: [
    (h, done) => {
      say(h, "“Music makes you smarter” is too broad to test. Ask a narrow one: <b>after 20 seconds of study, do students recall more words one minute later with music or in silence?</b>", "«La música te hace más listo» es demasiado amplio. Pregunta algo concreto: <b>tras 20 segundos de estudio, ¿se recuerdan más palabras un minuto después con música o en silencio?</b>");
      table(h, [["Sound", "Sonido"], ["Study", "Estudio"], ["Count", "Recuento"]], [[["Silence", "Silencio"], "20 s", ["Words", "Palabras"]], [["Music", "Música"], "20 s", ["Words", "Palabras"]]], ["The two conditions", "Las dos condiciones"]);
      box(h, "box--key", "<b>Hypothesis</b>: a possible explanation you can test (lyrics may compete for attention).<br><b>Prediction</b>: the result you expect (fewer words with lyrics).<br><b>Independent variable</b>: what you change on purpose (the sound). It is also called the <b>manipulated</b> variable.<br><b>Dependent variable</b>: what you measure (correct words).<br><b>Baseline</b>: the comparison condition (silence).<br><b>Controlled variables</b>: what stays the same (study time, list difficulty, scoring).", "<b>Hipótesis</b>: una explicación posible que se puede probar (la letra quizá compite por la atención).<br><b>Predicción</b>: el resultado que esperas (menos palabras con letra).<br><b>Variable independiente</b>: lo que cambias a propósito (el sonido). También se llama variable <b>manipulada</b>.<br><b>Variable dependiente</b>: lo que mides (palabras correctas).<br><b>Línea base</b>: la condición de comparación (silencio).<br><b>Variables controladas</b>: lo que se mantiene igual (tiempo, dificultad de la lista, puntuación).");
      say(h, "“I felt focused” describes a quality. “I recalled seven words” gives a quantity. A prediction that turns out wrong is still useful: it makes us rethink the hypothesis.", "«Me sentí concentrado» describe una cualidad. «Recordé siete palabras» es una cantidad. Una predicción que falla sigue siendo útil: nos hace replantear la hipótesis.");
      words(h, [["hypothesis", "hipótesis", "a testable explanation", "una explicación comprobable"], ["prediction", "predicción", "the result you expect", "el resultado que esperas"], ["independent variable", "variable independiente", "the factor you change", "el factor que cambias"], ["dependent variable", "variable dependiente", "the result you measure", "el resultado que mides"], ["proxy", "indicador indirecto", "a measure that stands in for something you cannot see", "una medida que sustituye a algo que no se ve"]]);
      done();
    },
    (h, done) => {
      steps(h, [["Question: does daily watering with 20 mL give more new leaves than 10 mL after seven days?", "Pregunta: ¿regar cada día con 20 mL da más hojas nuevas que 10 mL a los siete días?"], ["Hypothesis: roots with more water may supply more leaves.", "Hipótesis: con más agua las raíces quizá abastecen más hojas."], ["Prediction: after seven days, the 20 mL plants will have more new leaves.", "Predicción: a los siete días, las plantas de 20 mL tendrán más hojas nuevas."], ["Independent variable: water volume. Dependent variable: number of new leaves.", "Independiente: volumen de agua. Dependiente: número de hojas nuevas."], ["Controls: plant variety, pot, soil, light, temperature and age.", "Controles: variedad, maceta, tierra, luz, temperatura y edad."]]);
      done();
    },
    (h, done) => {
      say(h, "Repair this music test before you compare any score.", "Arregla esta prueba con música antes de comparar notas.");
      studyLab(h);
      questionSet(h, [
        Q("one", ["In the music test, what is the independent variable?", "En la prueba con música, ¿cuál es la variable independiente?"], [["Sound condition", "Condición de sonido", 1], ["Number of words recalled", "Número de palabras recordadas", 0], ["Length of the word list", "Longitud de la lista", 0]], ["You change the sound on purpose.", "Cambias el sonido a propósito."], [["Ask: what does the researcher change?", "Pregunta: ¿qué cambia quien investiga?"]]),
        Q("one", ["Why is silence included?", "¿Por qué se incluye el silencio?"], [["It gives a baseline to compare with", "Da una línea base con la que comparar", 1], ["It makes the words easier to read", "Hace más fáciles de leer las palabras", 0], ["It is the variable being measured", "Es la variable que se mide", 0]], ["A baseline shows what happens without music.", "La línea base muestra qué pasa sin música."], [["Think: compared with what?", "Piensa: ¿comparado con qué?"]])
      ], done);
    },
    (h, done) => {
      say(h, "New case: does the distance of a lamp from a tray of pea seeds change how many sprout in five days?", "Caso nuevo: ¿la distancia de una lámpara a una bandeja de guisantes cambia cuántos brotan en cinco días?");
      questionSet(h, [
        Q("one", ["Independent variable?", "¿Variable independiente?"], [["Distance of the lamp", "Distancia de la lámpara", 1], ["Number of seeds that sprout", "Número de semillas que brotan", 0], ["Five-day length of the test", "Duración de cinco días", 0], ["Type of pea seed", "Tipo de semilla", 0]], ["It is what you change on purpose.", "Es lo que cambias a propósito."]),
        Q("one", ["Dependent variable?", "¿Variable dependiente?"], [["How many seeds sprout", "Cuántas semillas brotan", 1], ["Distance of the lamp", "Distancia de la lámpara", 0], ["Size of the tray", "Tamaño de la bandeja", 0], ["Person watering them", "Quién las riega", 0]], ["It is the result you count.", "Es el resultado que cuentas."]),
        Q("multi", ["Which make the prediction easy to test? Choose all.", "¿Qué hace fácil comprobar la predicción? Elige todas."], [["Saying how many sprout", "Decir cuántas brotan", 1], ["Saying within five days", "Decir en cinco días", 1], ["Comparing near with far", "Comparar cerca con lejos", 1], ["Saying peas are pretty", "Decir que los guisantes son bonitos", 0], ["Promising what will happen", "Prometer lo que pasará", 0]], ["A specific outcome, a time and a comparison make a test possible.", "Un resultado, un plazo y una comparación permiten la prueba."])
      ], done, { hints: false });
    }
  ]
};

/* ================================================================ LESSON 4 */
const ROWS = [[2, 3, 3, 3, 3, 4], [3, 4, 4, 4, 4, 5]];
function greenhouse(host, done) {
  const m = { light: true, temp: false, water: false, seed: false, age: false };
  const stageEl = el("div", "stage3d"); host.append(stageEl);
  let api, found = false;
  const msg = el("div"); msg.setAttribute("aria-live", "polite");
  api = greenhouseScene(stageEl, ROWS, (r, i) => tap(r, i));
  host.append(el("p", "caption", L("Top row (back): 6 hours of light. Front row: 12 hours. Seven days. Tap a plant in 3D, or use the buttons below.", "Fila del fondo: 6 horas de luz. Fila de delante: 12 horas. Siete días. Toca una planta en 3D o usa los botones.")));
  table(host, [["Light", "Luz"], ["Open leaves on each plant", "Hojas abiertas en cada planta"], ["Total", "Total"], ["Mean", "Media"], ["Range", "Rango"]], [["6 h", ROWS[0].join(", "), 18, 3, 2], ["12 h", ROWS[1].join(", "), 24, 4, 2]], ["Leaf counts for two light groups", "Hojas en dos grupos de luz"]);
  host.append(sim());
  host.append(el("p", "", `<b>${L("Challenge: find one plant that breaks the claim “every plant with more light has more leaves”.", "Reto: encuentra una planta que rompa la frase «toda planta con más luz tiene más hojas».")}</b>`));
  ROWS.forEach((row, r) => { const c = el("div", "chips"); c.append(el("span", "", (r ? "12 h: " : "6 h: "))); row.forEach((n, i) => { const b = el("button", "", L(`${n} leaves`, `${n} hojas`)); b.type = "button"; b.addEventListener("click", () => tap(r, i)); c.append(b); }); host.append(c); });
  host.append(msg);
  function tap(r, i) {
    const n = ROWS[r][i], ok = (r === 1 && n <= 3) || (r === 0 && n >= 4);
    api.mark(r, i, ok || true);
    msg.innerHTML = `<div class="fb ${ok ? "ok" : "no"}">${ok ? L(`Yes. This ${r ? "12 h" : "6 h"} plant has ${n} leaves, the same as or more than a plant in the other group. The groups overlap, so "every plant" is false. The mean is still higher with 12 h.`, `Sí. Esta planta de ${r ? "12 h" : "6 h"} tiene ${n} hojas, igual o más que una del otro grupo. Los grupos se solapan, así que «toda planta» es falso. La media sigue siendo mayor con 12 h.`) : L(`${n} leaves here does not break the claim. Look for a 12 h plant with few leaves, or a 6 h plant with many.`, `${n} hojas no rompen la frase. Busca una planta de 12 h con pocas o una de 6 h con muchas.`)}</div>`;
    if (ok && !found) { found = true; done && done(); }
  }
}
function fairBuilder(host, done) {
  const state = { Light: false, Temperature: false, Water: false, Variety: false, Age: false };
  const es = { Light: "Luz", Temperature: "Temperatura", Water: "Agua", Variety: "Variedad de semilla", Age: "Edad" };
  host.append(el("p", "", L("A gardener sings to plants by a sunny window; silent plants sit in a dim hallway. Press each factor until both groups match.", "Un jardinero canta a plantas junto a una ventana soleada; las silenciosas están en un pasillo oscuro. Pulsa cada factor hasta igualar los grupos.")));
  const c = el("div", "chips"), fb = el("div"); fb.setAttribute("aria-live", "polite"); host.append(c, fb);
  Object.keys(state).forEach(k => { const b = el("button", ""); b.type = "button"; const paint = () => { b.textContent = `${L(k, es[k])}: ${state[k] ? L("matched", "igual") : L("different", "distinta")}`; b.setAttribute("aria-pressed", state[k]); }; paint(); b.addEventListener("click", () => { state[k] = !state[k]; paint(); check(); }); c.append(b); });
  function check() { const all = Object.values(state).every(Boolean); fb.innerHTML = `<div class="fb ${all ? "ok" : "no"}">${all ? L("Fair: only singing now differs. Light was a confounder: it changed together with sound and could explain the growth.", "Justo: ahora solo cambia el canto. La luz era un factor de confusión: cambiaba a la vez que el sonido y podía explicar el crecimiento.") : L("Still another explanation: " + Object.keys(state).filter(k => !state[k]).join(", ") + ".", "Aún hay otra explicación: " + Object.keys(state).filter(k => !state[k]).map(k => es[k]).join(", ") + ".")}</div>`; if (all) done && done(); }
  check();
}
function tagDraw(host, done) {
  host.append(el("p", "", L("Twelve plants, twelve shuffled tags (6 singing, 6 silence). Draw one tag for each plant. Chance, not you, chooses the group.", "Doce plantas y doce etiquetas mezcladas (6 con canto, 6 en silencio). Saca una para cada planta. Elige el azar, no tú.")));
  let tags = shuffle(["S", "S", "S", "S", "S", "S", "Q", "Q", "Q", "Q", "Q", "Q"]), i = 0;
  const row = el("div", "chips"), fb = el("div"), r = el("div", "row"); host.append(row, r, fb);
  const plants = [...Array(12)].map((_, k) => { const s = el("button", "", `🌱 ${k + 1}: ?`); s.type = "button"; s.tabIndex = -1; row.append(s); return s; });
  const draw = btn(L("Draw the next tag", "Sacar la siguiente etiqueta"), () => {
    if (i >= 12) return; const t = tags[i]; plants[i].textContent = `🌱 ${i + 1}: ${t === "S" ? L("singing", "canto") : L("silence", "silencio")}`; plants[i].setAttribute("aria-pressed", t === "S"); i++;
    if (i === 12) { fb.innerHTML = `<div class="fb ok">${L("Six and six, chosen by chance. Random assignment reduces systematic differences between groups, but it does not guarantee they are identical. Draw again to see another split.", "Seis y seis, por azar. La asignación al azar reduce las diferencias sistemáticas, pero no garantiza grupos idénticos. Sortea otra vez y verás otro reparto.")}</div>`; done && done(); }
  });
  r.append(draw, btn(L("Shuffle and start again", "Mezclar y empezar de nuevo"), () => { tags = shuffle(tags); i = 0; plants.forEach((s, k) => { s.textContent = `🌱 ${k + 1}: ?`; s.removeAttribute("aria-pressed"); }); fb.innerHTML = ""; }, "b--ghost"));
}
const l4 = {
  id: "l4", title: ["What makes a comparison fair?", "¿Qué hace justa una comparación?"], skill: ["Fair tests and sampling", "Pruebas justas y muestras"],
  goal: ["Remove other explanations, choose groups by chance and measure so someone else could repeat it.", "Elimina otras explicaciones, forma los grupos al azar y mide de modo que otra persona pueda repetirlo."],
  steps: [
    (h, done) => {
      box(h, "box--key", "<b>Confounder</b>: another factor that could explain the result.<br><b>Selection bias</b>: choosing the groups in a way that gives one a head start.<br><b>Random assignment</b>: chance places each plant in a group.<br><b>Several plants</b> show how individuals vary; reading one stem many times only checks your measuring. <b>Repeating with a new batch</b> checks whether the pattern holds.", "<b>Factor de confusión</b>: otro factor que podría explicar el resultado.<br><b>Sesgo de selección</b>: elegir los grupos de modo que uno salga con ventaja.<br><b>Asignación al azar</b>: el azar coloca cada planta en un grupo.<br><b>Varias plantas</b> muestran cómo varían los individuos; leer un tallo muchas veces solo comprueba tu medición. <b>Repetir con otra tanda</b> comprueba si el patrón se mantiene.");
      say(h, "A method someone else can repeat says what, when, how: “Each day at noon, measure from soil level to the shoot tip with the same ruler. Record plant ID, date, value and unit. Keep the raw values.” Decide the outcome and the date <b>before</b> you look.", "Un método repetible dice qué, cuándo y cómo: «Cada día a las 12, medir desde el nivel de la tierra hasta la punta con la misma regla. Anotar la planta, la fecha, el valor y la unidad. Guardar los datos originales». Decide el resultado y la fecha <b>antes</b> de mirar.");
      words(h, [["confounder", "factor de confusión", "a rival explanation", "una explicación rival"], ["selection bias", "sesgo de selección", "unfair choosing of groups", "elección injusta de grupos"], ["random assignment", "asignación al azar", "groups chosen by chance", "grupos elegidos por azar"]]);
      done();
    },
    (h, done) => {
      say(h, "Worked greenhouse: six different plants per row, counted after seven days.", "Invernadero resuelto: seis plantas distintas por fila, contadas a los siete días.");
      greenhouse(h, null);
      steps(h, [["6 h row: 2+3+3+3+3+4 = 18 leaves; 18 ÷ 6 = 3 per plant; range 4 − 2 = 2.", "Fila de 6 h: 2+3+3+3+3+4 = 18 hojas; 18 ÷ 6 = 3 por planta; rango 4 − 2 = 2."], ["12 h row: 3+4+4+4+4+5 = 24 leaves; 24 ÷ 6 = 4 per plant; range 5 − 3 = 2.", "Fila de 12 h: 3+4+4+4+4+5 = 24 hojas; 24 ÷ 6 = 4 por planta; rango 5 − 3 = 2."], ["Both groups have plants with 3 or 4 leaves: they overlap. A higher mean does not mean every plant does better.", "Los dos grupos tienen plantas con 3 o 4 hojas: se solapan. Una media mayor no significa que toda planta vaya mejor."]]);
      done();
    },
    (h, done) => {
      let a = false, b = false; const ok = () => a && b && done();
      fairBuilder(h, () => { a = true; ok(); });
      tagDraw(h, () => { b = true; ok(); });
      questionSet(h, [Q("one", ["Which gives the fairest way to form two groups of seedlings?", "¿Cuál es la forma más justa de formar dos grupos de plántulas?"], [["Draw labels from a shuffled pile", "Sacar etiquetas de un montón mezclado", 1], ["Put the greenest in one group", "Poner las más verdes en un grupo", 0], ["Let each grower pick favorites", "Que cada uno elija sus favoritas", 0]], ["Chance avoids a head start.", "El azar evita ventajas."], [["Who or what should decide the group?", "¿Quién o qué debe decidir el grupo?"]])], null);
    },
    (h, done) => {
      say(h, "New case: a class tests whether a fish tank plant grows longer with a longer lamp timer.", "Caso nuevo: una clase prueba si una planta de acuario crece más con más horas de lámpara.");
      questionSet(h, [
        Q("one", ["One tank also sits next to a heater. What is the problem?", "Además, un acuario está junto a un calefactor. ¿Cuál es el problema?"], [["Temperature gives another explanation", "La temperatura da otra explicación", 1], ["Heat makes the ruler less useful", "El calor estropea la regla", 0], ["Now both tanks are the same", "Ahora los dos son iguales", 0], ["Warmth guarantees more growth", "El calor garantiza más crecimiento", 0]], ["It is a confounder.", "Es un factor de confusión."]),
        Q("multi", ["Which must stay the same in this test? Choose all.", "¿Qué debe mantenerse igual? Elige todas."], [["Plant species", "Especie de planta", 1], ["Water volume", "Volumen de agua", 1], ["Water temperature", "Temperatura del agua", 1], ["Hours of lamp light", "Horas de lámpara", 0], ["Final plant length", "Longitud final", 0]], ["Lamp hours are changed, length is measured, the rest stays fixed.", "Las horas cambian, la longitud se mide y lo demás se fija."]),
        Q("one", ["Which adds independent samples?", "¿Qué añade muestras independientes?"], [["Planting five more tanks", "Preparar cinco acuarios más", 1], ["Measuring one plant five times", "Medir una planta cinco veces", 0], ["Photographing one tank five times", "Fotografiar un acuario cinco veces", 0]], ["Only new individuals add independent evidence.", "Solo individuos nuevos añaden pruebas independientes."]),
        Q("one", ["Which instruction makes the length easiest to reproduce?", "¿Qué instrucción facilita repetir la medida?"], [["At 4 pm, from gravel to tip, with ruler 2", "A las 16 h, de la grava a la punta, con la regla 2", 1], ["Whenever it looks ready, roughly", "Cuando parezca listo, más o menos", 0], ["The longest part you can see", "La parte más larga que veas", 0]], ["Time, start, end and tool are fixed.", "Se fijan hora, inicio, final e instrumento."])
      ], done, { hints: false });
    }
  ]
};

/* ================================================================ LESSON 5 */
function baselineLab(host, { labels, values, name, onAsk }) {
  let base = Math.min(...values) - 1;
  const gr = el("div"), r = el("input"), tag = el("p");
  r.type = "range"; r.min = 0; r.max = Math.min(...values) - 1; r.value = base; r.setAttribute("aria-label", L("Where the axis starts", "Dónde empieza el eje"));
  const draw = () => { base = +r.value; gr.innerHTML = barChart({ labels, values, base, max: Math.max(...values) + 1.5, label: name }); const h1 = values[0] - base, h2 = values[1] - base; tag.innerHTML = L(`Axis starts at <b>${base}</b>. Bar lengths ${h1} and ${h2} (the second looks ×${(h2 / h1).toFixed(1)}). The real difference is <b>${values[1] - values[0]}</b>, whatever the axis says.`, `El eje empieza en <b>${base}</b>. Longitudes de barra ${h1} y ${h2} (la segunda parece ×${(h2 / h1).toFixed(1)}). La diferencia real es <b>${values[1] - values[0]}</b>, empiece donde empiece.`); };
  r.addEventListener("input", draw); const row = el("div", "row"); row.append(btn(L("Start at zero", "Empezar en cero"), () => { r.value = 0; draw(); }, "b--amber"));
  host.append(gr, tag, r, row); draw();
}
function axisRepair(host, done) {
  host.append(el("p", "", L("This axis has equally spaced marks labelled 0, 2, 4, 10. Press the labels that should continue it, in order.", "Este eje tiene marcas a igual distancia rotuladas 0, 2, 4, 10. Pulsa en orden las etiquetas correctas.")));
  const line = el("p", "box", "0 &nbsp;|&nbsp; 2 &nbsp;|&nbsp; 4 &nbsp;|&nbsp; <s>10</s>"), chips = el("div", "chips"), fb = el("div"); host.append(line, chips, fb);
  const got = [], want = [6, 8, 10];
  [6, 7, 8, 10, 20].forEach(v => { const b = el("button", "", v); b.type = "button"; b.addEventListener("click", () => { if (v === want[got.length]) { got.push(v); b.disabled = true; line.innerHTML = [0, 2, 4, ...got].join(" &nbsp;|&nbsp; "); fb.innerHTML = ""; if (got.length === 3) { fb.innerHTML = `<div class="fb ok">${L("Every equal space is now a step of 2.", "Cada espacio igual es ahora un salto de 2.")}</div>`; done(); } } else { shake(b); fb.innerHTML = `<div class="fb no">${L("Each space must be the same change. What is the step from 2 to 4?", "Cada espacio debe ser el mismo cambio. ¿Cuál es el salto de 2 a 4?")}</div>`; } }); chips.append(b); });
}
const l5 = {
  id: "l5", title: ["How do graphs mislead?", "¿Cómo engañan las gráficas?"], skill: ["Honest graphs", "Gráficas honestas"],
  goal: ["Choose the right graph and spot an axis that stretches the story.", "Elige la gráfica correcta y detecta un eje que exagera la historia."],
  steps: [
    (h, done) => {
      box(h, "box--key", "<b>Line graph</b>: ordered change over time (one plant day by day). <b>Bar graph</b>: separate groups (species, sound conditions). Every graph needs a title, category names, units and a key when there is more than one series. Mark series with different shapes, not only colors, and label the traces directly.", "<b>Gráfica de líneas</b>: cambio ordenado en el tiempo (una planta día a día). <b>De barras</b>: grupos separados (especies, condiciones). Toda gráfica necesita título, nombres de categorías, unidades y leyenda si hay varias series. Distingue las series con formas, no solo con color, y rotula las líneas directamente.");
      say(h, "Adding value labels, changing colors for symbols or redrawing bars from zero keeps the <b>data</b> the same. Removing or editing a value changes the evidence.", "Añadir valores, cambiar colores por símbolos o redibujar las barras desde cero mantiene los <b>datos</b>. Quitar o modificar un valor cambia las pruebas.");
      words(h, [["scale", "escala", "the steps written along an axis", "los pasos escritos en un eje"], ["horizontal axis", "eje horizontal", "the line across the bottom", "la línea de abajo"], ["vertical axis", "eje vertical", "the line up the side", "la línea lateral"], ["bar graph", "gráfico de barras", "compares separate groups", "compara grupos separados"]]);
      done();
    },
    (h, done) => {
      say(h, "An ad shows 18 correct answers without an app and 20 with it (out of 25), starting the axis at 17.", "Un anuncio muestra 18 respuestas correctas sin una app y 20 con ella (de 25), con el eje en 17.");
      const g = el("div", "grid2"); h.append(g);
      g.append(el("div", "", barChart({ labels: [L("without", "sin"), L("with", "con")], values: [18, 20], base: 17, max: 21, label: L("Correct", "Correctas") }) + `<p class="caption">${L("Misleading: starts at 17", "Engañosa: empieza en 17")}</p>`), el("div", "", barChart({ labels: [L("without", "sin"), L("with", "con")], values: [18, 20], base: 0, max: 21, label: L("Correct", "Correctas") }) + `<p class="caption">${L("Honest: starts at 0", "Honesta: empieza en 0")}</p>`));
      steps(h, [["Above 17 the bars are 1 and 3 units tall, so the second looks three times as tall.", "Sobre 17 las barras miden 1 y 3 unidades: la segunda parece el triple."], ["The real difference is 20 − 18 = 2 answers.", "La diferencia real es 20 − 18 = 2 respuestas."], ["Bar length shows quantity, so draw both bars from zero. Changing the scale never changes the data.", "La longitud indica la cantidad: dibuja las barras desde cero. Cambiar la escala nunca cambia los datos."]]);
      done();
    },
    (h, done) => {
      say(h, "Move the start of the axis and watch the story change while the numbers stay put.", "Mueve el inicio del eje y mira cómo cambia la historia sin que cambien los números.");
      baselineLab(h, { labels: [L("without", "sin"), L("with", "con")], values: [18, 20], name: L("Correct", "Correctas") });
      let a = false, b = false; const ok = () => a && b && done();
      axisRepair(h, () => { a = true; ok(); });
      questionSet(h, [N(["With the axis at zero or at 17, how many answers apart are the two scores?", "Con el eje en cero o en 17, ¿cuántas respuestas separan las dos notas?"], 2, ["answers", "respuestas"], ["answers", "respuestas"], ["20 − 18 = 2.", "20 − 18 = 2."], [["Subtract the two written values.", "Resta los dos valores escritos."]])], () => { b = true; ok(); });
    },
    (h, done) => {
      say(h, "Fresh case: a nature club counts 51 bees at one flowerbed and 54 at another. Its chart starts at 50.", "Caso nuevo: un club cuenta 51 abejas en un parterre y 54 en otro. Su gráfica empieza en 50.");
      h.append(el("div", "", barChart({ labels: [L("bed A", "parterre A"), L("bed B", "parterre B")], values: [51, 54], base: 50, max: 55, label: L("Bees", "Abejas") })));
      questionSet(h, [
        N(["How many more bees at bed B?", "¿Cuántas abejas más hay en el parterre B?"], 3, ["bees", "abejas"], ["bees", "abejas"], ["54 − 51 = 3.", "54 − 51 = 3."]),
        Q("one", ["What does the cropped axis do?", "¿Qué hace el eje recortado?"], [["Makes a small difference look large", "Hace que una diferencia pequeña parezca grande", 1], ["Changes the number of bees counted", "Cambia el número de abejas contadas", 0], ["Reverses which bed has more", "Invierte qué parterre tiene más", 0], ["Adds bees to the second bed", "Añade abejas al segundo parterre", 0]], ["Bar lengths 1 and 4 exaggerate a gap of 3.", "Longitudes 1 y 4 exageran una diferencia de 3."]),
        Q("one", ["What can this graph NOT tell you?", "¿Qué NO puede decirte esta gráfica?"], [["Why the beds have different counts", "Por qué los parterres tienen recuentos distintos", 1], ["Which bed had more bees", "Cuál tenía más abejas", 0], ["How many bees were counted", "Cuántas abejas se contaron", 0]], ["A graph shows the size, not the cause.", "La gráfica muestra el tamaño, no la causa."]),
        Q("one", ["Which graph would best show the bee count at one bed over ten days?", "¿Qué gráfica muestra mejor las abejas de un parterre durante diez días?"], [["A line graph with days across", "Líneas con los días en horizontal", 1], ["A pie chart of final counts", "Circular de los totales", 0], ["Bars of flower colors", "Barras de colores de flores", 0]], ["Ordered change over time calls for a line.", "Un cambio en el tiempo pide líneas."])
      ], done, { hints: false });
    }
  ]
};

/* ================================================================ LESSON 6 */
function tokenLab(host, done) {
  let counts = [4, 5, 5, 6], start = [4, 5, 5, 6];
  const out = el("div"), row = el("div"), fb = el("div"); fb.setAttribute("aria-live", "polite");
  host.append(el("p", "", L("Move leaves between plants. The total stays at 20, so the mean stays 5. Make the range at least 6.", "Mueve hojas entre plantas. El total sigue en 20 y la media en 5. Consigue un rango de al menos 6.")), row, out, fb);
  let from = null;
  function draw() {
    row.innerHTML = "";
    counts.forEach((c, i) => {
      const d = el("div", "box", `<b>${L("Plant", "Planta")} ${i + 1}: ${c}</b><div style="font-size:1.5rem;min-height:2rem" aria-hidden="true">${"🍃".repeat(c)}</div>`);
      const r = el("div", "row"); r.append(btn("− 🍃", () => { if (counts[i] < 1) return; from = i; counts[i]--; draw(); }, "b--ghost"), btn("+ 🍃", () => { if (from === null) { toast(L("Take a leaf away first with the minus button.", "Quita antes una hoja con el botón menos.")); return; } counts[i]++; from = null; draw(); }, "b--ghost")); d.append(r); row.append(d);
    });
    row.style.cssText = "display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))";
    const total = counts.reduce((a, b) => a + b, 0), mn = Math.min(...counts), mx = Math.max(...counts);
    out.innerHTML = `<div class="box box--work">${L("Total", "Total")} <b>${total}</b>${from !== null ? L(" (1 leaf in your hand)", " (1 hoja en la mano)") : ""} · ${L("Mean", "Media")} <b>${total / 4}</b> · ${L("Smallest", "Menor")} <b>${mn}</b> · ${L("Largest", "Mayor")} <b>${mx}</b> · ${L("Range", "Rango")} <b>${mx - mn}</b><div style="position:relative;height:30px;background:#0a111b;border-radius:8px;margin-top:8px"><div style="position:absolute;left:${mn * 10}%;width:${Math.max(1, (mx - mn) * 10)}%;top:8px;height:14px;background:#22e0bd;border-radius:8px"></div></div><p class="caption">0 → 10 ${L("leaves: the bar stretches from the smallest to the largest count.", "hojas: la barra va del menor al mayor recuento.")}</p></div>`;
    if (total === 20 && from === null && mx - mn >= 6) { fb.innerHTML = `<div class="fb ok">${L("Same mean, much wider spread. The mean hides this.", "Misma media, mucha más dispersión. La media lo esconde.")}</div>`; done(); }
  }
  const r = el("div", "row"); r.append(btn(L("Reset", "Reiniciar"), () => { counts = [...start]; from = null; fb.innerHTML = ""; draw(); }, "b--ghost")); host.append(r); draw();
}
const l6 = {
  id: "l6", title: ["What does the mean hide?", "¿Qué esconde la media?"], skill: ["Mean, range and variation", "Media, rango y variación"],
  goal: ["Share a total equally, measure the spread and see what an average hides.", "Reparte un total por igual, mide la dispersión y descubre lo que esconde un promedio."],
  steps: [
    (h, done) => {
      say(h, "One plant gives one count. The <b>mean</b> is the total shared equally: add all values and divide by <b>how many values there are</b>. A mean can be a fraction, and it need not belong to any real member.", "Una planta da un recuento. La <b>media</b> es el total repartido por igual: suma todo y divide entre <b>cuántos valores hay</b>. Puede ser fraccionaria y no corresponder a ningún miembro real.");
      say(h, "The <b>range</b> is the largest value minus the smallest. A small range means consistent results. Extreme values change the range a lot. Groups can overlap even when their means differ.", "El <b>rango</b> es el valor mayor menos el menor. Un rango pequeño indica resultados consistentes. Los valores extremos lo cambian mucho. Los grupos pueden solaparse aunque sus medias difieran.");
      table(h, [["Lamp", "Lámpara"], ["Leaf counts", "Hojas"]], [["A", "4, 5, 5, 6"], ["B", "1, 4, 6, 9"]], ["Leaf counts under two lamps", "Hojas bajo dos lámparas"]); h.append(sim());
      words(h, [["mean", "media aritmética", "total ÷ number of values", "total ÷ número de valores"], ["range", "rango", "largest − smallest", "mayor − menor"], ["variation", "variación", "how different the values are", "cuánto difieren los valores"]]);
      done();
    },
    (h, done) => {
      steps(h, [["Lamp A: 4 + 5 + 5 + 6 = 20 leaves. Four plants, so 20 ÷ 4 = 5 leaves per plant.", "Lámpara A: 4 + 5 + 5 + 6 = 20 hojas. Cuatro plantas: 20 ÷ 4 = 5 hojas por planta."], ["Lamp B: 1 + 4 + 6 + 9 = 20, also 5 per plant. No plant under B actually has 5.", "Lámpara B: 1 + 4 + 6 + 9 = 20, también 5 por planta. Ninguna planta de B tiene 5."], ["Range A = 6 − 4 = 2 leaves. Range B = 9 − 1 = 8 leaves. A is more consistent.", "Rango A = 6 − 4 = 2 hojas. Rango B = 9 − 1 = 8 hojas. A es más consistente."], ["For sorting trials of 9, 10 and 11 seconds the mean is 10 s. A lower time means faster sorting.", "En pruebas de ordenar con 9, 10 y 11 segundos la media es 10 s. Menos tiempo es ordenar más rápido."]]);
      done();
    },
    (h, done) => {
      tokenLab(h, done);
      questionSet(h, [N(["Lamp C counts are 2, 3, 7 and 8. What is the mean?", "Las hojas con la lámpara C son 2, 3, 7 y 8. ¿Cuál es la media?"], 5, ["leaves", "hojas"], ["leaves", "hojas"], ["20 ÷ 4 = 5.", "20 ÷ 4 = 5."], [["First add all four.", "Primero suma los cuatro."], ["Divide by the number of plants: 4. Not by the biggest count.", "Divide entre el número de plantas: 4. No entre el mayor valor."]])], null);
      calcToggle(h);
    },
    (h, done) => {
      say(h, "Fresh case (simulated): two tanks hold snails. Eggs per snail: tank P 6, 7, 8. Tank Q 3, 7, 11.", "Caso nuevo (simulado): dos acuarios con caracoles. Huevos por caracol: P 6, 7, 8. Q 3, 7, 11.");
      calcToggle(h);
      questionSet(h, [
        N(["Mean of tank P?", "¿Media del acuario P?"], 7, ["eggs", "huevos"], ["eggs", "huevos"], ["21 ÷ 3 = 7.", "21 ÷ 3 = 7."]),
        N(["Range of tank Q?", "¿Rango del acuario Q?"], 8, ["eggs", "huevos"], ["eggs", "huevos"], ["11 − 3 = 8.", "11 − 3 = 8."]),
        Q("one", ["Which tank is more consistent?", "¿Qué acuario es más consistente?"], [["P, its range is smaller", "P, su rango es menor", 1], ["Q, it has the largest value", "Q, tiene el mayor valor", 0], ["Both, since means match", "Ambos, pues sus medias coinciden", 0]], ["Same mean, range 2 against 8.", "Misma media, rango 2 frente a 8."]),
        Q("tf", ["Equal means guarantee equal ranges.", "Medias iguales garantizan rangos iguales."], null, ["P and Q both average 7 but their ranges differ.", "P y Q tienen media 7, pero rangos distintos."], null, { a: false })
      ], done, { hints: false });
    }
  ]
};

/* ================================================================ LESSON 7 */
function benchLab(host, done) {
  const g = el("div", "stage3d"); host.append(g); const api = benchScene(g);
  host.append(el("p", "caption", L("A ruler and stem on the left, a balance with a 50 g reference mass on the right.", "A la izquierda una regla y un tallo; a la derecha, una balanza con una masa de referencia de 50 g.")));
  const read = el("div", "box", L("Press a scale to weigh the 50 g mass three times.", "Pulsa una balanza para pesar la masa de 50 g tres veces.")), r = el("div", "row"), shown = {};
  host.append(r, read);
  const scales = { X: { v: ["52 g", "52 g", "52 g"], msg: ["Readings agree (precise) but all 2 g high (not accurate). Zero it and check known masses.", "Las lecturas coinciden (precisas) pero todas 2 g altas (no exactas). Ponla a cero y comprueba masas conocidas."] }, Y: { v: ["47 g", "54 g", "49 g"], msg: ["Readings scatter: poor precision, even though they average 50 g. Repeat carefully and check the balance.", "Las lecturas se dispersan: poca precisión, aunque promedien 50 g. Repite con cuidado y revisa la balanza."] } };
  Object.keys(scales).forEach(k => r.append(btn(L("Weigh with scale ", "Pesar con la balanza ") + k, () => { let i = 0; const list = []; const tick = () => { api.read(scales[k].v[i]); list.push(scales[k].v[i]); read.innerHTML = `<b>${L("Scale", "Balanza")} ${k}:</b> ${list.join(", ")}${i === 2 ? "<br>" + P(scales[k].msg) : ""}`; i++; if (i < 3) setTimeout(tick, reduced() ? 0 : 500); else { shown[k] = 1; if (shown.X && shown.Y) done && done(); } }; tick(); }, "b--ghost")));
}
function recordLab(host, done) {
  host.append(el("p", "", L("Field notes, heights in cm: 6, 7, 6, 61. The original note says the last stem was 61 mm. Find the evidence first, then change the record.", "Notas de campo en cm: 6, 7, 6, 61. La nota original dice que el último tallo medía 61 mm. Primero busca la prueba y luego cambia el registro.")));
  const seen = {}; const c = el("div", "chips"), out = el("div"), fb = el("div"); host.append(c, out, fb);
  [["note", ["Read the original note", "Leer la nota original"], ["Original note: “61 mm”.", "Nota original: «61 mm»."]], ["ruler", ["Inspect the ruler", "Revisar la regla"], ["The ruler has mm and cm marks and starts at zero.", "La regla tiene mm y cm y empieza en cero."]], ["again", ["Measure the stem again", "Medir el tallo otra vez"], ["Second reading: 6.1 cm.", "Segunda lectura: 6,1 cm."]]].forEach(([k, t, m]) => { const b = el("button", "", P(t)); b.type = "button"; b.addEventListener("click", () => { seen[k] = 1; b.setAttribute("aria-pressed", "true"); out.append(el("div", "box", P(m))); }); c.append(b); });
  const q = el("div", "row"); host.append(q);
  [["Change it to 6.1 cm and note why", "Cambiarlo a 6,1 cm y anotar por qué", true], ["Delete the value", "Borrar el valor", false], ["Change it to 6.5, the group mean", "Cambiarlo a 6,5, la media", false]].forEach(([e, es, ok]) => q.append(btn(L(e, es), () => {
    if (Object.keys(seen).length < 2) { fb.innerHTML = `<div class="fb no">${L("Gather evidence first: open at least two of the checks above.", "Reúne pruebas antes: abre al menos dos comprobaciones.")}</div>`; return; }
    fb.innerHTML = `<div class="fb ${ok ? "ok" : "no"}">${ok ? L("Yes. 10 mm = 1 cm, so 61 mm = 6.1 cm. Keep the original entry and record the reason for the change.", "Sí. 10 mm = 1 cm: 61 mm = 6,1 cm. Conserva el dato original y anota el motivo.") : L("Never remove or invent a value to suit the group. Correct it only from evidence.", "Nunca borres ni inventes un valor para que encaje. Corrígelo solo con pruebas.")}</div>`; if (ok) done && done();
  }, "b--ghost")));
}
function leakDesigner(host, done) {
  chipsPick(host, ["Design a fair paper leak test. Choose every part of a good plan.", "Diseña una prueba de goteo justa. Elige todo lo que debe llevar un buen plan."],
    [["Squares of equal area", "Cuadrados de igual superficie"], ["A fresh square each trial", "Un cuadrado nuevo en cada prueba"], ["Same drop size", "Mismo tamaño de gota"], ["Same dropping height", "Misma altura de caída"], ["Same timing between drops", "Mismo tiempo entre gotas"], ["A written rule for the first leak", "Una regla escrita para el primer goteo"], ["Use more water on the cheaper paper", "Usar más agua en el papel barato"], ["Stop when your favorite is winning", "Parar cuando gane tu favorito"]],
    on => on.length === 6 && !on.includes(6) && !on.includes(7) ? { ok: true, msg: ["Complete. Three trials of each paper would then show how much results vary.", "Completo. Tres pruebas con cada papel mostrarían cuánto varían los resultados."] } : { ok: false, msg: ["Keep everything that is equal for both papers and drop anything that favors one.", "Deja lo que sea igual para los dos papeles y quita lo que favorezca a uno."] }, done);
}
const l7 = {
  id: "l7", title: ["Can a precise reading be wrong?", "¿Puede fallar una medida precisa?"], skill: ["Reliable measurements", "Medidas fiables"],
  goal: ["Investigate strange values and tell precision from accuracy.", "Investiga valores raros y distingue precisión de exactitud."],
  steps: [
    (h, done) => {
      box(h, "box--key", "<b>Outlier</b>: an unusual value. It may be real. Check the original record and tool, confirm units and repeat if possible. Never delete it just because it spoils your idea.<br><b>Precision</b>: how closely repeated readings agree.<br><b>Accuracy</b>: how close a reading is to the true (reference) value.<br>10 mm = 1 cm.", "<b>Valor atípico</b>: un valor raro. Puede ser real. Revisa la nota y el instrumento, confirma las unidades y repite si puedes. Nunca lo borres solo porque estropea tu idea.<br><b>Precisión</b>: cuánto coinciden lecturas repetidas.<br><b>Exactitud</b>: lo cerca que está una lectura del valor real (de referencia).<br>10 mm = 1 cm.");
      const g = el("div", "grid2"); h.append(g);
      const p = el("div"); photo(p, "weight.jpg", ["Old reference weights with official stamps", "Pesas de referencia antiguas con sellos oficiales"], CREDITS.weight); g.append(p);
      g.append(el("div", "", `<p>${L("Weights like these carry a known value. Put one on a scale: if it reads wrong, the scale needs correcting.", "Pesas como estas tienen un valor conocido. Pon una en la balanza: si marca mal, hay que corregirla.")}</p>`));
      words(h, [["outlier", "valor atípico", "an unusual value", "un valor raro"], ["precision", "precisión", "readings agree", "las lecturas coinciden"], ["accuracy", "exactitud", "close to the true value", "cerca del valor real"]]);
      done();
    },
    (h, done) => {
      table(h, [["Check", "Dato"], ["Record", "Valor"]], [[["Stem note", "Nota del tallo"], "61 mm"], [["Copied into table", "Copiado en la tabla"], "61 cm"], [["Known mass", "Masa conocida"], "50 g"], [["Scale reads", "La balanza marca"], "52, 52, 52 g"]], ["Two checks", "Dos comprobaciones"]);
      steps(h, [["61 cm stands out next to 6, 7 and 6 cm, so investigate it.", "61 cm destaca junto a 6, 7 y 6 cm: investígalo."], ["The note says 61 mm, and 10 mm = 1 cm, so the copy should read 6.1 cm. Keep the original and record why you changed it.", "La nota dice 61 mm y 10 mm = 1 cm: la copia debe decir 6,1 cm. Conserva el original y anota por qué."], ["52, 52, 52 g for a 50 g mass: precise but 2 g high, so not accurate. Check zero and other known masses. Repeating a biased reading never fixes it.", "52, 52, 52 g para 50 g: precisa pero 2 g alta, así que no exacta. Comprueba el cero y otras masas. Repetir una lectura sesgada no la corrige."]]);
      done();
    },
    (h, done) => {
      let a = false, b = false; const ok = () => a && b && done();
      benchLab(h, () => { a = true; ok(); });
      recordLab(h, () => { b = true; ok(); });
    },
    (h, done) => {
      let a = false, b = false; const ok = () => a && b && done();
      say(h, "A frog weighs 80 g, while four others weigh 22, 24, 21 and 23 g. You weigh it again on a checked balance: 80 g. The frog is a different, larger species.", "Una rana pesa 80 g y otras cuatro 22, 24, 21 y 23 g. La vuelves a pesar en una balanza comprobada: 80 g. Es de otra especie, más grande.");
      questionSet(h, [
        Q("one", ["What should you do with 80 g?", "¿Qué haces con los 80 g?"], [["Keep it and note that it is a different species", "Conservarlo y anotar que es otra especie", 1], ["Delete it because it looks too big", "Borrarlo porque parece enorme", 0], ["Replace it with the mean of the others", "Sustituirlo por la media de las demás", 0]], ["It is a genuine unusual value.", "Es un valor raro auténtico."]),
        Q("multi", ["A scale reads 0.8 g with nothing on it. Choose all that help accuracy.", "Una balanza marca 0,8 g vacía. Elige lo que mejora la exactitud."], [["Zero it", "Ponerla a cero", 1], ["Check a known mass", "Comprobar una masa conocida", 1], ["Record the correction", "Anotar la corrección", 1], ["Weigh the same seed 50 times unchanged", "Pesar 50 veces sin ajustar", 0]], ["Correct the offset and check against a reference.", "Corrige el desfase y comprueba con referencia."]),
        N(["Write 47 mm in centimeters.", "Escribe 47 mm en centímetros."], 4.7, ["cm", "centimeters", "centímetros"], ["cm", "cm"], ["47 ÷ 10 = 4.7 cm.", "47 ÷ 10 = 4,7 cm."])
      ], () => { a = true; ok(); }, { hints: false });
      leakDesigner(h, () => { b = true; ok(); });
    }
  ]
};

/* ================================================================ LESSON 8 */
const PAIRS = [["A", 5, 7], ["B", 6, 8], ["C", 7, 6], ["D", 4, 6], ["E", 8, 8], ["F", 6, 7]];
function pairedLab(host, done) {
  const marked = new Set(), fb = el("div"); fb.setAttribute("aria-live", "polite");
  const d = el("div", "scroll"); host.append(d);
  d.innerHTML = `<table><thead><tr><th>${L("Student", "Alumno")}</th><th>${L("Silent", "Silencio")}</th><th>${L("Music", "Música")}</th><th>${L("Exception?", "¿Excepción?")}</th></tr></thead><tbody>${PAIRS.map(p => `<tr data-k="${p[0]}"><td>${p[0]}</td><td>${p[1]}</td><td>${p[2]}</td><td><button type="button" aria-pressed="false">${L("Mark", "Marcar")}</button></td></tr>`).join("")}</tbody></table>`;
  host.append(sim(), el("p", "", L("Mark every student who did NOT get a higher score with music.", "Marca a quien NO mejoró con música.")), fb);
  d.querySelectorAll("tr[data-k] button").forEach(b => b.addEventListener("click", () => {
    const tr = b.closest("tr"), k = tr.dataset.k, p = PAIRS.find(x => x[0] === k);
    if (p[2] > p[1]) { shake(tr); fb.innerHTML = `<div class="fb no">${L(`${k} went from ${p[1]} to ${p[2]}: that is an improvement.`, `${k} pasó de ${p[1]} a ${p[2]}: es una mejora.`)}</div>`; return; }
    marked.add(k); b.setAttribute("aria-pressed", "true"); tr.classList.add("hi");
    if (marked.size === 2) { fb.innerHTML = `<div class="fb ok">${L("C went down (7 to 6) and E stayed at 8. A single exception disproves “everyone improved”.", "C bajó (7 a 6) y E se quedó en 8. Una sola excepción desmiente «todos mejoraron».")}</div>`; done(); }
  }));
}
function orderModel(host, done) {
  host.append(el("p", "", L("Model: suppose music does nothing, but every second try adds one word from practice. Give three people each order.", "Modelo: supón que la música no hace nada, pero cada segundo intento suma una palabra por práctica. Tres personas por orden.")));
  const base = [5, 6, 7, 4, 8, 6]; let first = base.map(() => "S");
  const out = el("div"); const r = el("div", "row"); host.append(r, out);
  const draw = () => {
    const s = [], m = [];
    base.forEach((b, i) => { const sf = first[i] === "S"; s.push(b + (sf ? 0 : 1)); m.push(b + (sf ? 1 : 0)); });
    const sum = a => a.reduce((x, y) => x + y, 0);
    out.innerHTML = `<div class="scroll"><table><tr><th>${L("Student", "Alumno")}</th>${base.map((_, i) => `<th>${"ABCDEF"[i]}</th>`).join("")}<th>Total</th><th>${L("Mean", "Media")}</th></tr><tr><th>${L("First", "Primero")}</th>${first.map(f => `<td>${f === "S" ? L("silent", "silencio") : L("music", "música")}</td>`).join("")}<td></td><td></td></tr><tr><th>${L("Silent", "Silencio")}</th>${s.map(v => `<td>${v}</td>`).join("")}<td>${sum(s)}</td><td>${(sum(s) / 6).toFixed(1)}</td></tr><tr><th>${L("Music", "Música")}</th>${m.map(v => `<td>${v}</td>`).join("")}<td>${sum(m)}</td><td>${(sum(m) / 6).toFixed(1)}</td></tr></table></div>`;
    const bal = first.filter(f => f === "M").length === 3;
    out.append(el("div", "fb " + (bal ? "ok" : "no"), bal ? L("Balanced order: both conditions total 39 (mean 6.5). The practice gain now lands equally on both, so it no longer looks like a music effect. This is one possible model, not proof of what really happened.", "Orden equilibrado: las dos condiciones suman 39 (media 6,5). La práctica cae igual en ambas y ya no parece un efecto de la música. Es un modelo posible, no la prueba de lo que ocurrió.") : L("Everyone who starts in silence gives the music score the practice bonus. Make half start with music.", "Quien empieza en silencio regala a la música el punto de práctica. Haz que la mitad empiece con música.")));
    if (bal) done();
  };
  r.append(btn(L("Everyone silent first", "Todos silencio primero"), () => { first = base.map(() => "S"); draw(); }, "b--ghost"), btn(L("Give three people music first", "Tres personas empiezan con música"), () => { first = ["M", "S", "M", "S", "M", "S"]; draw(); }, "b--amber"));
  draw();
}
const l8 = {
  id: "l8", title: ["Would you publish this claim?", "¿Publicarías esta afirmación?"], skill: ["Cause, practice and verdicts", "Causa, práctica y veredictos"],
  goal: ["Check paired results, spot practice effects and tell a link apart from a cause.", "Revisa resultados por parejas, detecta el efecto de práctica y distingue un vínculo de una causa."],
  steps: [
    (h, done) => {
      say(h, "An ad for FocusBeat (fictional) says: “Music helps everyone remember more words.” Six students tried <b>silence first, music second</b>.", "Un anuncio de FocusBeat (ficticio) dice: «La música ayuda a todos a recordar más palabras». Seis alumnos probaron <b>primero en silencio y después con música</b>.");
      table(h, [["Student", "Alumno"], ["Silent", "Silencio"], ["Music", "Música"]], PAIRS, ["Paired word scores", "Palabras por parejas"]); h.append(sim());
      box(h, "box--key", "<b>Association</b>: two things occur together. It does <b>not</b> prove that one causes the other.<br><b>Practice effect</b>: doing a task twice can improve the second score.<br><b>Fixes</b> (counterbalancing): half start with each condition, use new lists of equal difficulty, match time, delay and scoring.", "<b>Asociación</b>: dos cosas ocurren juntas. <b>No</b> demuestra que una cause la otra.<br><b>Efecto de práctica</b>: repetir una tarea puede mejorar el segundo resultado.<br><b>Arreglos</b> (contrabalanceo): la mitad empieza con cada condición, listas nuevas de igual dificultad, mismo tiempo, espera y puntuación.");
      say(h, "In a survey, students who choose music might also study longer. The link may come from study time.", "En una encuesta, quienes eligen música quizá estudian más. El vínculo puede venir del tiempo de estudio.");
      words(h, [["association", "asociación", "a link between two things", "un vínculo entre dos cosas"], ["cause", "causa", "what brings about an effect", "lo que produce un efecto"], ["practice effect", "efecto de práctica", "better because you did it before", "mejor porque ya lo hiciste"]]);
      done();
    },
    (h, done) => {
      steps(h, [["Silent total 5+6+7+4+8+6 = 36, mean 36 ÷ 6 = 6 words.", "Total silencio 5+6+7+4+8+6 = 36, media 36 ÷ 6 = 6 palabras."], ["Music total 7+8+6+6+8+7 = 42, mean 42 ÷ 6 = 7 words.", "Total música 7+8+6+6+8+7 = 42, media 7 palabras."], ["C dropped from 7 to 6 and E stayed the same: not everyone improved.", "C bajó de 7 a 6 y E se quedó igual: no todos mejoraron."], ["Music always came second, so practice could explain the rise. The mean cannot show that music caused it.", "La música siempre fue segunda: la práctica podría explicarlo. La media no demuestra que la música lo causara."], ["A defensible verdict: “Six students averaged one more word in their second test with music. One scored lower. The fixed order leaves practice as a possible explanation.”", "Un veredicto defendible: «Seis alumnos recordaron de media una palabra más en su segunda prueba con música. Uno bajó. El orden fijo deja la práctica como explicación posible»."]]);
      done();
    },
    (h, done) => {
      let a = false, b = false; const ok = () => a && b && done();
      pairedLab(h, () => { a = true; ok(); });
      orderModel(h, () => { b = true; ok(); });
    },
    (h, done) => {
      say(h, "Fresh case: students with plants in their bedroom report sleeping longer in a survey.", "Caso nuevo: en una encuesta, quienes tienen plantas en su cuarto dicen dormir más.");
      questionSet(h, [
        Q("one", ["What follows from the survey?", "¿Qué se deduce de la encuesta?"], [["Plants and longer sleep are associated in this sample", "Plantas y dormir más están asociados en esta muestra", 1], ["Plants make people sleep longer", "Las plantas hacen dormir más", 0], ["Sleeping longer makes people buy plants", "Dormir más hace comprar plantas", 0], ["All other causes are ruled out", "Se descartan otras causas", 0]], ["A link is not a cause.", "Un vínculo no es una causa."]),
        Q("one", ["What else could explain it?", "¿Qué más podría explicarlo?"], [["Calm, tidy routines may bring both", "Rutinas tranquilas pueden traer las dos cosas", 1], ["Plants cannot exist in bedrooms", "Las plantas no pueden estar en un cuarto", 0], ["Sleep cannot be measured at all", "El sueño no se puede medir", 0]], ["A third factor could cause both.", "Un tercer factor podría causar ambas."]),
        Q("one", ["A shop says 12 testers averaged 1 more page read with a lamp. Which headline is best?", "Una tienda dice que 12 probadores leyeron de media 1 página más con una lámpara. ¿Qué titular es mejor?"], [["These 12 testers averaged one extra page with the lamp", "Estos 12 leyeron de media una página más con la lámpara", 1], ["The lamp makes every reader faster", "La lámpara acelera a todo lector", 0], ["The lamp doubles reading for all", "La lámpara duplica la lectura de todos", 0], ["Reading without it is impossible", "Sin ella es imposible leer", 0]], ["It stays within who was tested.", "Se limita a quienes se probaron."])
      ], done, { hints: false });
    }
  ]
};

export const LESSONS = [l1, l2, l3, l4, l5, l6, l7, l8];
export { studyLab, baselineLab, greenhouse };
