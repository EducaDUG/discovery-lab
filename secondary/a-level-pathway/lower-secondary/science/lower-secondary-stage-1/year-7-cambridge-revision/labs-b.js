/* Year 7 Cambridge Access revision: live labs, part 2 (indicators and neutralisation, energy balance, circuits, 3D bell jar and echoes,
   scale reading, fair-test designer). LABS[id](host, award). Text goes through L(en, es); game state never depends on the 3D layer. */
import { $, $$, el, rnd, clamp, shuffle, popIt, shake, burstOn, toast, L, make3D, mat, reduced } from "../../../../../../engine/revision-kit.js?v=22";
import { lab, mkBtn, info, setText, setHTML } from "./labs-a.js?v=3";

const num = s => parseFloat(String(s).replace(",", ".").replace("−", "-").trim());
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, "0")).join(""); };
function interp(stops, v) { /* stops: [[ph, color],...] sorted */ if (v <= stops[0][0]) return stops[0][1]; for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops[stops.length - 1][1]; }

/* ================================================================ 6. INDICATOR AND NEUTRALISATION LAB */
const AN = [1, 4, 7, 10, 13];
const IND = {
  mo: { n: ["Methyl orange", "Naranja de metilo"], cols: ["#e53935", "#f5d90a", "#f5d90a", "#f5d90a", "#f5d90a"], names: [["red", "rojo"], ["yellow", "amarillo"], ["yellow", "amarillo"], ["yellow", "amarillo"], ["yellow", "amarillo"]] },
  ph: { n: ["Phenolphthalein", "Fenolftaleína"], cols: ["#eef4f6", "#eef4f6", "#eef4f6", "#e85aa4", "#e85aa4"], names: [["colourless", "incoloro"], ["colourless", "incoloro"], ["colourless", "incoloro"], ["pink", "rosa"], ["pink", "rosa"]] },
  ui: { n: ["Universal indicator", "Indicador universal"], cols: ["#e5322d", "#f28c28", "#3fae49", "#2d6fd6", "#7a3fb5"], names: [["red", "rojo"], ["orange", "naranja"], ["green", "verde"], ["blue", "azul"], ["purple", "morado"]] }
};
const UIC = [[0, "#d91f2b"], [1, "#e5322d"], [3, "#f0572a"], [4, "#f28c28"], [5, "#f2c32e"], [6, "#a6cf3a"], [7, "#3fae49"], [8, "#1fa89a"], [10, "#2d6fd6"], [12, "#4a49c4"], [13, "#7a3fb5"], [14, "#6a2ea0"]];
const indColor = (k, ph) => { if (k === "ui") return interp(UIC, ph); const stops = AN.map((a, i) => [a, IND[k].cols[i]]); return interp(stops, ph); };
const tube = (col, label, empty) => `<div class="tb"><svg viewBox="0 0 60 150" aria-hidden="true"><path d="M12 6V120a18 18 0 0 0 36 0V6" fill="none" stroke="#cfe3f0" stroke-width="3"/><path d="M13.5 ${empty ? 125 : 52}V120a16.5 16.5 0 0 0 33 0V${empty ? 125 : 52}Z" fill="${col}" opacity="${empty ? 0.2 : 0.95}"/></svg><span>${label}</span></div>`;
export function phLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 6", "Laboratorio · Unidad 6"), title: L("Indicator Lab", "Laboratorio de indicadores"), desc: L("Test solutions with three indicators, solve a mystery pH, then neutralise an acid.", "Prueba soluciones con tres indicadores, resuelve un pH misterioso y luego neutraliza un ácido.") });
  scene.innerHTML = `<div class="tbs" id="phTubes"></div><div class="lab__hud" id="phHud" aria-live="polite"></div>`;
  panel.innerHTML = `<div class="tabs" id="phTabs" role="tablist"><button role="tab" aria-selected="true" data-m="x">${L("Explore", "Explorar")}</button><button role="tab" aria-selected="false" data-m="m">${L("Mystery pH", "pH misterioso")}</button><button role="tab" aria-selected="false" data-m="n">${L("Neutralise", "Neutralizar")}</button></div><div id="phBody"></div><div class="infocard" id="phInfo" aria-live="polite"></div>`;
  const tubes = $("#phTubes", scene), body = $("#phBody", panel), inf = $("#phInfo", panel); let mode = "x"; const flags = { mys: false, neu: false };
  $$("#phTabs button", panel).forEach(b => b.addEventListener("click", () => { mode = b.dataset.m; $$("#phTabs button", panel).forEach(x => x.setAttribute("aria-selected", x === b)); render(); }));
  const tubesHTML = (ph, shown) => ["mo", "ph", "ui"].map(k => tube(indColor(k, ph), L(IND[k].n[0], IND[k].n[1]), shown && !shown.includes(k))).join("");
  function render() { body.innerHTML = ""; if (mode === "x") explore(); else if (mode === "m") mystery(); else neutral(); }
  function explore() {
    body.innerHTML = `<label class="sl">${L("Solution pH", "pH de la solución")} <b id="phV">7</b><input type="range" id="phS" min="0" max="14" step="1" value="7"></label><p class="lab__tip">${L("The chart model uses the simplified table values at pH 1, 4, 7, 10, 13. Colours in between are blended for display.", "El modelo usa los valores simplificados de la tabla en pH 1, 4, 7, 10, 13. Los colores intermedios se mezclan solo para mostrar.")}</p>`;
    const s = $("#phS", body), upd = () => { const v = +s.value; setText($("#phV", body), String(v)); tubes.innerHTML = tubesHTML(v); setText($("#phHud", scene), `pH ${v} · ${v < 7 ? L("acidic", "ácido") : v === 7 ? L("neutral", "neutro") : L("alkaline", "alcalino")}`); info(inf, L("Read the indicator name first", "Lee primero el nombre del indicador"), L("Compare all three tubes. Where do methyl orange and phenolphthalein tell you the same thing, and where do they not?", "Compara los tres tubos. ¿Dónde dicen lo mismo el naranja de metilo y la fenolftaleína, y dónde no?")); };
    s.addEventListener("input", upd); upd();
  }
  function mystery() {
    const hid = AN[Math.floor(Math.random() * AN.length)], hi = AN.indexOf(hid), tested = new Set(), sel = new Set();
    body.innerHTML = `<p>${L("A solution has an unknown pH. Add indicators one at a time. Then pick every pH value that still fits.", "Una solución tiene un pH desconocido. Añade los indicadores uno a uno. Luego elige todos los valores de pH que aún encajan.")}</p><div class="lab__btns" id="phAdd"></div><div class="lab__btns" id="phChips" role="group" aria-label="pH"></div><div class="lab__btns"><button class="btn btn--signal" id="phChk">${L("Check my answer", "Comprobar mi respuesta")}</button><button class="btn btn--ghost" id="phNew">${L("New mystery", "Nuevo misterio")}</button></div>`;
    const paint = () => { tubes.innerHTML = ["mo", "ph", "ui"].map(k => tube(indColor(k, hid), L(IND[k].n[0], IND[k].n[1]), !tested.has(k))).join(""); setText($("#phHud", scene), L("Mystery solution", "Solución misteriosa")); };
    ["mo", "ph", "ui"].forEach(k => $("#phAdd", body).append(mkBtn(L("Add ", "Añadir ") + L(IND[k].n[0], IND[k].n[1]), "btn btn--ghost", () => { tested.add(k); paint(); info(inf, L(IND[k].n[0], IND[k].n[1]), L("Colour seen:", "Color visto:") + " " + L(IND[k].names[hi][0], IND[k].names[hi][1]) + ". " + L("Which pH values in the table give this colour?", "¿Qué valores de pH de la tabla dan este color?")); })));
    AN.forEach(a => { const b = mkBtn("pH " + a, "btn btn--ghost", () => { sel.has(a) ? sel.delete(a) : sel.add(a); b.setAttribute("aria-pressed", sel.has(a)); b.classList.toggle("on", sel.has(a)); }); b.setAttribute("aria-pressed", "false"); $("#phChips", body).append(b); });
    $("#phNew", body).addEventListener("click", mystery);
    $("#phChk", body).addEventListener("click", () => {
      if (!tested.size) { shake($("#phChk", body)); info(inf, L("Test first", "Prueba primero"), L("Add at least one indicator before you decide.", "Añade al menos un indicador antes de decidir.")); return; }
      const fit = AN.filter((a, i) => [...tested].every(k => IND[k].names[i][0] === IND[k].names[hi][0])), same = fit.length === sel.size && fit.every(a => sel.has(a));
      info(inf, same ? L("Correct!", "¡Correcto!") : L("Not quite", "No exactamente"), `${L("The values that still fit are:", "Los valores que aún encajan son:")} ${fit.map(a => "pH " + a).join(", ")}. ${fit.length > 1 ? L("More than one value fits, so add another indicator to narrow it down.", "Encaja más de un valor, así que añade otro indicador para acotarlo.") : L("Only one value fits.", "Solo encaja un valor.")}${same && tested.size === 3 ? " " + L(`The real pH was ${hid}.`, `El pH real era ${hid}.`) : ""}`);
      if (same) { burstOn($("#phChk", body), "#3fd9a0"); flags.mys = true; chk(); } else shake($("#phChk", body));
    });
    paint(); info(inf, L("Mystery", "Misterio"), L("Test with at least one indicator, then choose.", "Prueba con al menos un indicador y luego elige."));
  }
  function neutral() {
    const T_ = [[0, 1], [5, 1.4], [10, 2], [15, 3], [18, 4], [19, 5], [20, 7], [21, 10], [22, 11.5], [25, 13], [30, 13.5]];
    let v = 0; const ph = () => { for (let i = 1; i < T_.length; i++) if (v <= T_[i][0]) return T_[i - 1][1] + (T_[i][1] - T_[i - 1][1]) * (v - T_[i - 1][0]) / (T_[i][0] - T_[i - 1][0]); return 13.5; };
    body.innerHTML = `<p>${L("A beaker has 20 mL of acid with universal indicator. Add alkali and try to stop at pH 7.", "Un vaso tiene 20 mL de ácido con indicador universal. Añade álcali e intenta parar en pH 7.")}</p><div class="lab__btns"><button class="btn" data-a="1">+1 mL</button><button class="btn" data-a="5">+5 mL</button><button class="btn btn--ghost" data-a="0">${L("Start again", "Empezar de nuevo")}</button></div><p class="gx-out" id="nOut"></p>`;
    const paint = () => { const p = ph(); tubes.innerHTML = `<div class="tb tb--big"><svg viewBox="0 0 120 150" aria-hidden="true"><path d="M20 20V120a10 10 0 0 0 10 10H90a10 10 0 0 0 10-10V20" fill="none" stroke="#cfe3f0" stroke-width="3"/><path d="M22 ${70 - v * 0.8}V120a8 8 0 0 0 8 8H90a8 8 0 0 0 8-8V${70 - v * 0.8}Z" fill="${indColor("ui", p)}" opacity=".95"/></svg><span>${L("Universal indicator", "Indicador universal")}</span></div>`; setText($("#phHud", scene), `pH ${p.toFixed(1)} · ${v} mL ${L("alkali added", "de álcali añadido")}`); setText($("#nOut", body), `pH ${p.toFixed(1)} · ${p < 6.5 ? L("still acidic", "aún ácido") : p <= 7.5 ? L("neutral! The acid and alkali have made a salt and water.", "¡neutro! El ácido y el álcali han formado sal y agua.") : L("too much alkali: now alkaline", "demasiado álcali: ahora alcalino")}`); if (p >= 6.5 && p <= 7.5 && !flags.neu) { flags.neu = true; popIt($("#nOut", body)); chk(); } };
    $$("[data-a]", body).forEach(b => b.addEventListener("click", () => { const a = +b.dataset.a; v = a === 0 ? 0 : Math.min(30, v + a); paint(); }));
    paint(); info(inf, L("Neutralisation", "Neutralización"), L("Acid + alkali produces salt + water. Too little leaves acid. Too much leaves alkali.", "Ácido + álcali produce sal + agua. Poco deja ácido. Demasiado deja álcali."));
  }
  function chk() { if (flags.mys && flags.neu) award("ph"); else toast(flags.mys ? L("Now neutralise an acid for the badge.", "Ahora neutraliza un ácido para la insignia.") : L("Now solve a mystery pH for the badge.", "Ahora resuelve un pH misterioso para la insignia.")); }
  render();
}

/* ================================================================ 7. ENERGY BALANCE LAB */
export function energyLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 8", "Laboratorio · Unidad 8"), title: L("Energy Balance Lab", "Laboratorio del balance de energía"), desc: L("Every output belongs in the total. Find the missing value, then check the sum.", "Toda salida cuenta en el total. Halla el valor que falta y comprueba la suma.") });
  scene.innerHTML = `<svg viewBox="0 0 420 260" id="enSvg" class="en" role="img" aria-label=""></svg><div class="lab__hud" id="enHud" aria-live="polite"></div>`;
  panel.innerHTML = `<div class="tabs" id="enTabs"><button aria-selected="true" data-t="a">${L("Missing value", "Valor que falta")}</button><button aria-selected="false" data-t="e">${L("Efficiency (challenge)", "Eficiencia (reto)")}</button></div><p id="enQ" class="ohm__q"></p><div class="lab__btns"><input id="enIn" class="en__in" inputmode="decimal" autocomplete="off" aria-label="${L("Your answer", "Tu respuesta")}"><span id="enU"></span><button class="btn btn--signal" id="enChk">${L("Check", "Comprobar")}</button><button class="btn btn--ghost" id="enNew">${L("New problem", "Nuevo problema")}</button></div><div class="infocard" id="enInfo" aria-live="polite"></div><p class="gx-out" id="enSc"></p>`;
  const svg = $("#enSvg", scene), inp = $("#enIn", panel), inf = $("#enInfo", panel); let type = "a", cur, ok = 0, tot = 0, answered = false;
  $$("#enTabs button", panel).forEach(b => b.addEventListener("click", () => { type = b.dataset.t; $$("#enTabs button", panel).forEach(x => x.setAttribute("aria-selected", x === b)); gen(); }));
  const DEV = [[L("lamp", "lámpara"), [[L("light", "luz"), "#f2c32e"], [L("thermal", "térmica"), "#e5622d"]]], [L("motor", "motor"), [[L("movement", "movimiento"), "#3fae49"], [L("sound", "sonido"), "#7a3fb5"], [L("thermal", "térmica"), "#e5622d"]]], [L("hair dryer", "secador"), [[L("thermal", "térmica"), "#e5622d"], [L("kinetic", "cinética"), "#3fae49"], [L("sound", "sonido"), "#7a3fb5"]]], [L("heater", "calefactor"), [[L("thermal", "térmica"), "#e5622d"], [L("sound", "sonido"), "#7a3fb5"]]]];
  function gen() {
    answered = false; inp.value = ""; const d = DEV[Math.floor(Math.random() * DEV.length)], outs = d[1];
    let I, vals, unknown, ans, q, unit = "J";
    if (type === "e") { const eff = [20, 25, 30, 40, 50, 60, 75][Math.floor(Math.random() * 7)]; I = [100, 200, 250, 400, 500][Math.floor(Math.random() * 5)]; const useful = I * eff / 100; vals = [useful, I - useful]; if (outs.length > 2) vals = [useful, (I - useful) * 0.6, (I - useful) * 0.4].map(x => Math.round(x)); unknown = -1; ans = eff; unit = "%"; q = L(`A ${d[0]} receives ${I} J. Its useful ${outs[0][0]} output is ${vals[0]} J. What is its efficiency?`, `Una ${d[0]} recibe ${I} J. Su salida útil de ${outs[0][0]} es ${vals[0]} J. ¿Cuál es su eficiencia?`); }
    else if (Math.random() < 0.65) { I = (Math.floor(Math.random() * 18) + 6) * 20; let rest = I; vals = []; outs.forEach((o, i) => { const v = i === outs.length - 1 ? rest : Math.round(Math.max(10, rest * (0.2 + Math.random() * 0.45)) / 5) * 5; vals.push(i === outs.length - 1 ? rest : Math.min(v, rest - 10 * (outs.length - 1 - i))); rest -= vals[i]; }); unknown = outs.length - 1; ans = vals[unknown]; q = L(`A ${d[0]} receives ${I} J. ${outs.slice(0, -1).map((o, i) => vals[i] + " J as " + o[0]).join(" and ")}. All the rest transfers as ${outs[unknown][0]}. How much is the ${outs[unknown][0]} output?`, `Una ${d[0]} recibe ${I} J. ${outs.slice(0, -1).map((o, i) => vals[i] + " J como " + o[0]).join(" y ")}. Todo el resto se transfiere como ${outs[unknown][0]}. ¿Cuánto es la salida de ${outs[unknown][0]}?`); }
    else { vals = outs.map(() => (Math.floor(Math.random() * 14) + 2) * 10); I = vals.reduce((a, b) => a + b, 0); unknown = -2; ans = I; q = L(`A ${d[0]} transfers ${vals.map((v, i) => v + " J as " + outs[i][0]).join(", ")}. What is the energy input?`, `Una ${d[0]} transfiere ${vals.map((v, i) => v + " J como " + outs[i][0]).join(", ")}. ¿Cuál es la energía de entrada?`); }
    cur = { d, outs, I, vals, unknown, ans, unit }; setText($("#enQ", panel), q); setText($("#enU", panel), unit); draw(false);
    info(inf, type === "e" ? L("Efficiency", "Eficiencia") : L("Plan", "Plan"), type === "e" ? L("Efficiency = useful output ÷ total input × 100.", "Eficiencia = salida útil ÷ entrada total × 100.") : L("One output missing: subtract. Input missing: add. Then check the total.", "Falta una salida: resta. Falta la entrada: suma. Luego comprueba el total."));
  }
  function draw(reveal) {
    const { outs, I, vals, unknown } = cur, sc = 200 / Math.max(I, vals.reduce((a, b) => a + b, 0), 1); let out = ""; const inH = unknown === -2 && !reveal ? 120 : Math.max(24, I * sc);
    out += `<rect x="30" y="${130 - inH / 2}" width="90" height="${inH}" rx="8" fill="#2f7dd1" ${unknown === -2 && !reveal ? 'stroke-dasharray="6 5" stroke="#fff" stroke-width="2" fill-opacity=".35"' : ""}/><text x="75" y="134" text-anchor="middle" fill="#fff" font-weight="800">${unknown === -2 && !reveal ? "?" : I + " J"}</text><text x="75" y="${Math.max(36, 130 - inH / 2 - 8)}" text-anchor="middle" fill="#cfe3f0" font-size="12">${L("input", "entrada")}</text>`;
    let y = 130 - Math.max(...[1]) * 0 - (vals.length * 0); const total = vals.reduce((a, b) => a + Math.max(14, b * sc), 0) + (vals.length - 1) * 10; y = 130 - total / 2;
    outs.forEach((o, i) => { const h = Math.max(14, vals[i] * sc), hid = (unknown === i || (unknown === -1 && i === 0 && false)) && !reveal; out += `<path d="M120 ${130 - inH / 2 + (inH * i) / outs.length} C 190 ${130 - inH / 2 + (inH * i) / outs.length}, 190 ${y + h / 2}, 260 ${y + h / 2}" stroke="${o[1]}" stroke-width="${Math.max(6, h * 0.5)}" fill="none" opacity=".45"/><rect x="260" y="${y}" width="120" height="${h}" rx="6" fill="${o[1]}" ${hid ? 'fill-opacity=".25" stroke="#fff" stroke-dasharray="6 5" stroke-width="2"' : ""}/><text x="270" y="${y + h / 2 + 4}" fill="#fff" font-weight="700" font-size="13">${o[0]} ${hid ? "?" : Math.round(vals[i]) + " J"}</text>`; y += h + 10; });
    svg.innerHTML = out; svg.setAttribute("aria-label", cur.d[0] + ": " + L("input and outputs", "entrada y salidas"));
    setText($("#enHud", scene), reveal ? `${L("Check:", "Comprobación:")} ${vals.map(v => Math.round(v)).join(" + ")} = ${Math.round(vals.reduce((a, b) => a + b, 0))} J` : L("Outputs must add up to the input", "Las salidas deben sumar la entrada"));
  }
  function check() {
    if (answered) return; const v = num(inp.value); if (isNaN(v)) { shake(inp); return; } answered = true; tot++;
    const good = Math.abs(v - cur.ans) < 0.001; if (good) { ok++; burstOn($("#enChk", panel), "#3fd9a0"); } else shake(inp); draw(true);
    const wk = type === "e" ? `${cur.vals[0]} ÷ ${cur.I} × 100 = ${cur.ans}%` : cur.unknown === -2 ? `${cur.vals.join(" + ")} = ${cur.ans} J` : `${cur.I} − ${cur.vals.slice(0, -1).join(" − ")} = ${cur.ans} J`;
    info(inf, good ? L("Correct!", "¡Correcto!") : L("Not quite", "No exactamente"), `${L("Working:", "Desarrollo:")} ${wk}. ${L("Always include the unit.", "Incluye siempre la unidad.")}`);
    setText($("#enSc", panel), `${L("Right", "Aciertos")}: ${ok} / ${tot}`); if (ok >= 5) award("energy");
  }
  $("#enChk", panel).addEventListener("click", check); $("#enNew", panel).addEventListener("click", gen); inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
  gen();
}

/* ================================================================ 8. CIRCUIT LAB (canvas, animated charge) */
export function circuitLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 9", "Laboratorio · Unidad 9"), title: L("Circuit Workshop", "Taller de circuitos"), desc: L("Change cells and lamps, open the switch, switch to a parallel circuit. Watch the charge flow and read the ammeters.", "Cambia pilas y lámparas, abre el interruptor, pasa a un circuito en paralelo. Mira fluir la carga y lee los amperímetros.") });
  scene.innerHTML = `<canvas id="ciCv" width="520" height="280" role="img" aria-label="${L("An animated circuit with a cell, lamps, a switch and ammeters", "Un circuito animado con una pila, lámparas, un interruptor y amperímetros")}"></canvas>`;
  panel.innerHTML = `<div class="tabs" id="ciMode"><button aria-pressed="true" data-m="s">${L("Series", "Serie")}</button><button aria-pressed="false" data-m="p">${L("Parallel", "Paralelo")}</button></div><label class="sl">${L("Cells", "Pilas")} <b id="ciC">1</b><input type="range" id="ciCells" min="1" max="3" value="1"></label><label class="sl">${L("Lamps (in series)", "Lámparas (en serie)")} <b id="ciL">1</b><input type="range" id="ciLamps" min="1" max="3" value="1"></label><div class="lab__btns"><button class="btn" id="ciSw" aria-pressed="true">${L("Switch: closed", "Interruptor: cerrado")}</button><button class="btn" id="ciFil" aria-pressed="false">${L("Real filament lamps: off", "Lámparas reales de filamento: no")}</button></div><div class="infocard" id="ciInfo" aria-live="polite"></div><div class="ci__pred"><b>${L("Predict, then test", "Predice y luego comprueba")}</b><p id="ciPQ"></p><div class="lab__btns"><input id="ciPIn" class="en__in" inputmode="decimal" aria-label="${L("Predicted reading in amperes", "Lectura prevista en amperios")}"><span>A</span><button class="btn btn--signal" id="ciPChk">${L("Check", "Comprobar")}</button></div></div><p class="lab__tip">${L("Simple model: one cell and one lamp give 0.25 A. Real filament lamps heat up and resist more, so the current rises by less than predicted.", "Modelo simple: una pila y una lámpara dan 0,25 A. Las lámparas reales se calientan y resisten más, así que la corriente sube menos de lo previsto.")}</p>`;
  const cv = $("#ciCv", scene), cx = cv.getContext("2d"), inf = $("#ciInfo", panel);
  const st = { m: "s", cells: 1, lamps: 1, sw: true, fil: false }; let good = 0, ph = 0, pq = null;
  const I = () => { if (!st.sw) return { tot: 0, b: 0 }; if (st.m === "p") { const b = st.fil ? 0.25 * Math.pow(st.cells, 0.78) : 0.25 * st.cells; return { tot: 2 * b, b }; } const r = st.cells / st.lamps, i = st.fil ? 0.25 * Math.pow(r, 0.78) : 0.25 * r; return { tot: i, b: i }; };
  const fmt = v => v.toFixed(3);
  function pathLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
  function at(p, d) { const L_ = pathLen(p); d = ((d % L_) + L_) % L_; for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l) return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * d / l, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * d / l]; d -= l; } return p[0]; }
  const SER = [[60, 40], [460, 40], [460, 230], [60, 230], [60, 40]];
  const P1 = [[60, 60], [110, 60], [420, 60], [460, 60], [460, 230], [60, 230], [60, 60]], P2 = [[60, 60], [110, 60], [110, 150], [420, 150], [420, 60], [460, 60], [460, 230], [60, 230], [60, 60]];
  function wire(p) { cx.beginPath(); p.forEach((q, i) => i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1])); cx.stroke(); }
  function lamp(x, y, g) { cx.fillStyle = `rgba(255,${200 + g * 30 | 0},${80 + g * 40 | 0},${0.15 + g * 0.8})`; cx.beginPath(); cx.arc(x, y, 18 + g * 6, 0, 7); cx.fill(); cx.fillStyle = "#101826"; cx.beginPath(); cx.arc(x, y, 15, 0, 7); cx.fill(); cx.strokeStyle = "#e6edf5"; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(x, y, 15, 0, 7); cx.moveTo(x - 10, y - 10); cx.lineTo(x + 10, y + 10); cx.moveTo(x + 10, y - 10); cx.lineTo(x - 10, y + 10); cx.stroke(); }
  function meter(x, y, v, lab_) { cx.fillStyle = "#101826"; cx.strokeStyle = "#7dffd0"; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(x, y, 15, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = "#7dffd0"; cx.font = "bold 14px sans-serif"; cx.textAlign = "center"; cx.fillText("A", x, y + 5); cx.font = "bold 12px sans-serif"; cx.fillText(lab_ + " " + fmt(v) + " A", x, y + 31); }
  function cellSym(x, y, n) { for (let i = 0; i < n; i++) { const yy = y - 14 + i * 20; cx.lineWidth = 3; cx.strokeStyle = "#e6edf5"; cx.beginPath(); cx.moveTo(x - 14, yy); cx.lineTo(x + 14, yy); cx.stroke(); cx.lineWidth = 6; cx.beginPath(); cx.moveTo(x - 7, yy + 8); cx.lineTo(x + 7, yy + 8); cx.stroke(); } }
  function sw(x, y, closed) { cx.fillStyle = "#101826"; cx.fillRect(x - 24, y - 4, 48, 8); cx.strokeStyle = closed ? "#7dffd0" : "#ff9d8d"; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x - 22, y); cx.lineTo(closed ? x + 22 : x + 14, closed ? y : y - 16); cx.stroke(); }
  function frame() {
    cx.clearRect(0, 0, 520, 280); cx.fillStyle = "#0c1624"; cx.fillRect(0, 0, 520, 280); cx.strokeStyle = "#60738a"; cx.lineWidth = 3; const v = I(), g = clamp(v.b / 0.75, 0, 1);
    const spd = st.sw ? (reduced() ? 0 : 55 * (v.b / 0.25) ** 0.7) : 0; ph += spd * 0.016;
    if (st.m === "s") {
      wire(SER); cx.clearRect(36, 100, 48, 70); cx.fillStyle = "#0c1624"; cx.fillRect(36, 100, 48, 70); cellSym(60, 120, st.cells);
      for (let i = 0; i < st.lamps; i++) lamp(150 + i * (270 / st.lamps), 40, g); sw(170, 230, st.sw);
      meter(60, 70, v.b, "A1"); meter(460, 135, v.b, "A2"); meter(340, 230, v.b, "A3");
      if (st.sw) for (let k = 0; k < 24; k++) { const q = at(SER, ph + k * pathLen(SER) / 24); cx.fillStyle = "#4ea3ff"; cx.beginPath(); cx.arc(q[0], q[1], 3.5, 0, 7); cx.fill(); }
    } else {
      wire(P1); wire(P2); cx.fillStyle = "#0c1624"; cx.fillRect(36, 130, 48, 40); cellSym(60, 150, st.cells); lamp(265, 60, g); lamp(265, 150, g); sw(170, 230, st.sw);
      meter(60, 200, v.tot, "A"); meter(340, 105, v.b, "A");
      if (st.sw) { for (let k = 0; k < 18; k++) { const q = at(P1, ph + k * pathLen(P1) / 18); cx.fillStyle = "#4ea3ff"; cx.beginPath(); cx.arc(q[0], q[1], 3.5, 0, 7); cx.fill(); } for (let k = 0; k < 18; k++) { const q = at(P2, ph + k * pathLen(P2) / 18); cx.fillStyle = "#6bd1ff"; cx.beginPath(); cx.arc(q[0], q[1], 3.5, 0, 7); cx.fill(); } }
    }
    requestAnimationFrame(frame);
  }
  function note() {
    const v = I(); let m;
    if (!st.sw) m = [L("Switch open", "Interruptor abierto"), L("The path is broken, so there is no current anywhere. Charge needs a complete circuit.", "El camino está roto, así que no hay corriente en ningún sitio. La carga necesita un circuito completo.")];
    else if (st.m === "s") m = [L("Series: one route", "Serie: una sola ruta"), L(`All three ammeters read ${fmt(v.b)} A: the current is the same everywhere in a series loop. Lamps transfer energy but do not use up the charge.`, `Los tres amperímetros marcan ${fmt(v.b)} A: la corriente es la misma en todo un bucle en serie. Las lámparas transfieren energía pero no gastan la carga.`)];
    else m = [L("Parallel: two routes", "Paralelo: dos rutas"), L(`Each branch carries ${fmt(v.b)} A. At the junction the total is the sum: ${fmt(v.b)} + ${fmt(v.b)} = ${fmt(v.tot)} A. The same-current rule is only for a single series route.`, `Cada rama lleva ${fmt(v.b)} A. En la unión el total es la suma: ${fmt(v.b)} + ${fmt(v.b)} = ${fmt(v.tot)} A. La regla de la misma corriente solo vale para una única ruta en serie.`)];
    info(inf, m[0], m[1]); newQ();
  }
  function newQ() { const v = I(); pq = st.m === "s" ? (st.sw ? v.b : 0) : v.tot; setText($("#ciPQ", panel), st.m === "s" ? L(`What does A3 read now (in A)? A1 reads ${fmt(v.b)} A.`, `¿Qué marca A3 ahora (en A)? A1 marca ${fmt(v.b)} A.`) : L(`The two branch ammeters read ${fmt(v.b)} A each. What does the main ammeter read (in A)?`, `Los dos amperímetros de rama marcan ${fmt(v.b)} A cada uno. ¿Qué marca el amperímetro principal (en A)?`)); $("#ciPIn", panel).value = ""; }
  const bind = (id, fn) => $(id, panel).addEventListener("input", fn);
  bind("#ciCells", e => { st.cells = +e.target.value; setText($("#ciC", panel), String(st.cells)); note(); }); bind("#ciLamps", e => { st.lamps = +e.target.value; setText($("#ciL", panel), String(st.lamps)); note(); });
  $("#ciSw", panel).addEventListener("click", e => { st.sw = !st.sw; e.currentTarget.setAttribute("aria-pressed", st.sw); e.currentTarget.textContent = st.sw ? L("Switch: closed", "Interruptor: cerrado") : L("Switch: open", "Interruptor: abierto"); note(); });
  $("#ciFil", panel).addEventListener("click", e => { st.fil = !st.fil; e.currentTarget.setAttribute("aria-pressed", st.fil); e.currentTarget.textContent = st.fil ? L("Real filament lamps: on", "Lámparas reales de filamento: sí") : L("Real filament lamps: off", "Lámparas reales de filamento: no"); note(); });
  $$("#ciMode button", panel).forEach(b => b.addEventListener("click", () => { st.m = b.dataset.m; $$("#ciMode button", panel).forEach(x => x.setAttribute("aria-pressed", x === b)); $("#ciLamps", panel).disabled = st.m === "p"; note(); }));
  $("#ciPChk", panel).addEventListener("click", () => { const v = num($("#ciPIn", panel).value); if (isNaN(v)) { shake($("#ciPIn", panel)); return; } const ok = Math.abs(v - pq) < 0.0015; if (ok) { good++; burstOn($("#ciPChk", panel), "#3fd9a0"); toast(L("Correct!", "¡Correcto!")); if (good >= 2) award("circuit"); } else { shake($("#ciPIn", panel)); toast(L("Not quite. Look at the meters again.", "No exactamente. Mira otra vez los medidores.")); } });
  note(); frame();
}

/* ================================================================ 9. SOUND LAB: 3D bell jar + echo */
export function soundLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 10 · 3D", "Laboratorio · Unidad 10 · 3D"), title: L("Bell Jar and Echo Lab", "Laboratorio de la campana de vidrio y el eco"), desc: L("Strike the bell, pump the air out and listen. Then time an echo.", "Golpea la campana, saca el aire y escucha. Luego mide un eco.") });
  scene.innerHTML = `<div class="stage3d" id="soStage" aria-label="${L("3D bell inside a glass jar with air particles", "Campana 3D dentro de un frasco de vidrio con partículas de aire")}"></div><div class="lab__hud" id="soHud" aria-live="polite"></div>`;
  panel.innerHTML = `<label class="sl">${L("Air in the jar", "Aire en el frasco")} <b id="soAirL">100</b>%<input type="range" id="soAir" min="0" max="100" step="5" value="100"></label><div class="lab__btns"><button class="btn btn--signal" id="soHit">${L("Strike the bell", "Golpear la campana")}</button><button class="btn" id="soPump">${L("Pump air out", "Sacar aire")}</button><button class="btn btn--ghost" id="soBack">${L("Let air back in", "Dejar entrar aire")}</button></div><div class="meters"><div><span>${L("Loudness at your ear", "Volumen en tu oído")}</span><i class="m"><u id="soLoud"></u></i></div></div><div class="infocard" id="soInfo" aria-live="polite"></div><div class="ci__pred"><b>${L("Echo challenge", "Reto del eco")}</b><p id="ecQ"></p><div class="lab__btns"><input id="ecIn" class="en__in" inputmode="decimal" aria-label="${L("Distance in metres", "Distancia en metros")}"><span>m</span><button class="btn btn--signal" id="ecChk">${L("Check", "Comprobar")}</button><button class="btn btn--ghost" id="ecNew">${L("New echo", "Nuevo eco")}</button></div></div><p class="lab__tip">${L("Say it in order: source, vibration, medium, receiver. The bell still vibrates in a vacuum, and you can still see it.", "Dilo en orden: fuente, vibración, medio, receptor. La campana sigue vibrando en el vacío y aún puedes verla.")}</p>`;
  const inf = $("#soInfo", panel); let air = 100, strike = -9, hits = new Set(), echoOk = 0, ecAns = 0;
  let pts, home, hammer, bellG, rings = [];
  const S = make3D($("#soStage", scene), { cam: [0, 3.4, 12.5], target: [0, 1.9, 0], auto: 0.12, bg: 0x0d1424, real: true, hint: L("Drag sideways to look around the jar", "Arrastra hacia los lados para mirar el frasco"), onFrame: frame });
  if (S) {
    const THREE = S.THREE, base = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, 0.35, 48), mat(THREE, 0x3b4a63, { roughness: 0.5, metalness: 0.3 })); base.position.y = -0.18; base.receiveShadow = true; S.scene.add(base);
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 4.4, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, clearcoat: 1 })); jar.position.y = 2.2; S.scene.add(jar);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.7, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), jar.material); dome.position.y = 4.4; S.scene.add(dome);
    bellG = new THREE.Group(); const bell = new THREE.Mesh(new THREE.SphereGeometry(0.75, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(THREE, 0xd9a93a, { metalness: 0.85, roughness: 0.25 })); bell.scale.set(1, 1.1, 1); bellG.add(bell); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(THREE, 0xd9a93a, { metalness: 0.85, roughness: 0.3 })); knob.position.y = 0.88; bellG.add(knob); bellG.position.y = 1.4; S.scene.add(bellG);
    hammer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 10), mat(THREE, 0xc0c8d4, { metalness: 0.7 })); hammer.position.set(1.4, 1.5, 0); S.scene.add(hammer);
    const N = 340; home = []; const arr = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const r = Math.sqrt(Math.random()) * 2.5, a = Math.random() * 6.283, y = 0.2 + Math.random() * 3.9; home.push([Math.cos(a) * r, y, Math.sin(a) * r]); arr.set(home[i], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(arr, 3)); pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9ad8ff, size: 0.09, transparent: true, opacity: 0.85 })); S.scene.add(pts); S.pts = pts;
  }
  const loud = () => 0.04 + 0.96 * Math.pow(air / 100, 1.5);
  function frame(dt, t) {
    if (!pts) return; const N = home.length, show = Math.round(N * air / 100), a = pts.geometry.attributes.position, since = t - strike, amp = since < 3 && !reduced() ? Math.exp(-since * 1.4) * 0.28 : 0;
    for (let i = 0; i < N; i++) { const h = home[i], d = Math.hypot(h[0], h[1] - 1.4, h[2]), w = amp * Math.sin(since * 22 - d * 3.2) * (since > d * 0.12 ? 1 : 0), k = d > 0.01 ? w / d : 0; a.setXYZ(i, h[0] + h[0] * k, h[1] + (h[1] - 1.4) * k, h[2] + h[2] * k); }
    a.needsUpdate = true; pts.geometry.setDrawRange(0, show);
    bellG.rotation.z = Math.sin(since * 40) * Math.exp(-since * 2.2) * 0.12; hammer.rotation.z = since < 0.25 ? -0.9 * Math.sin(since / 0.25 * Math.PI) : 0; hammer.position.x = 1.4 - (since < 0.25 ? 0.5 * Math.sin(since / 0.25 * Math.PI) : 0);
  }
  function upd() { setText($("#soAirL", panel), String(air)); $("#soAir", panel).value = air; $("#soLoud", panel).style.width = Math.round(loud() * 100) + "%"; setText($("#soHud", scene), `${L("Air", "Aire")} ${air}% · ${L("Loudness", "Volumen")} ${Math.round(loud() * 100)}%`); }
  function hit() {
    strike = S ? S.clock : 0; hits.add(air <= 10 ? "low" : air >= 90 ? "full" : "mid");
    info(inf, air <= 10 ? L("Almost no air", "Casi sin aire") : L("The bell is struck", "Se golpea la campana"), air <= 10 ? L("The bell still vibrates (you can see it move), but there are too few air particles to carry the vibration. Only a faint sound reaches you, through the solid supports. In a perfect vacuum no sound would cross the gap. Light does, so you still see the bell.", "La campana sigue vibrando (la ves moverse), pero hay muy pocas partículas de aire para llevar la vibración. Solo te llega un sonido débil por los soportes sólidos. En un vacío perfecto ningún sonido cruzaría el hueco. La luz sí, por eso sigues viendo la campana.") : L("Source: the bell vibrates. Medium: air particles pass the vibration on, each one vibrating around its place. Receiver: the vibration reaches your ear.", "Fuente: la campana vibra. Medio: las partículas de aire pasan la vibración, cada una vibrando alrededor de su sitio. Receptor: la vibración llega a tu oído."));
    if (hits.has("low") && hits.has("full")) { popIt($("#soLoud", panel)); chk(); }
  }
  const setAir = v => { air = clamp(v, 0, 100); upd(); };
  $("#soHit", panel).addEventListener("click", hit); $("#soPump", panel).addEventListener("click", () => setAir(air - 25)); $("#soBack", panel).addEventListener("click", () => setAir(100)); $("#soAir", panel).addEventListener("input", e => setAir(+e.target.value));
  function echo() { const t = [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0, 1.2][Math.floor(Math.random() * 8)]; ecAns = 340 * t / 2; setText($("#ecQ", panel), L(`You clap and hear the echo ${t} s later. Sound travels at 340 m/s. How far away is the wall?`, `Aplaudes y oyes el eco ${t} s después. El sonido viaja a 340 m/s. ¿A qué distancia está la pared?`)); $("#ecIn", panel).value = ""; }
  $("#ecNew", panel).addEventListener("click", echo);
  $("#ecChk", panel).addEventListener("click", () => { const v = num($("#ecIn", panel).value); if (isNaN(v)) { shake($("#ecIn", panel)); return; } const ok = Math.abs(v - ecAns) < 0.01; if (ok) { echoOk++; burstOn($("#ecChk", panel), "#3fd9a0"); toast(L("Correct! Distance = speed × time ÷ 2", "¡Correcto! Distancia = velocidad × tiempo ÷ 2")); chk(); } else { shake($("#ecIn", panel)); toast(L(`Not quite: 340 × time ÷ 2 (the time covers there AND back). The answer was ${ecAns} m.`, `No exactamente: 340 × tiempo ÷ 2 (el tiempo cubre ida Y vuelta). La respuesta era ${ecAns} m.`)); } });
  function chk() { if (hits.has("low") && hits.has("full") && echoOk >= 1) award("sound"); }
  upd(); echo(); info(inf, L("Try it", "Pruébalo"), L("Strike the bell with full air, then pump the air out and strike again.", "Golpea la campana con todo el aire, luego saca el aire y golpea otra vez."));
}

/* ================================================================ 10. SCALE READER */
export function scaleLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 11", "Laboratorio · Unidad 11"), title: L("Scale Reader", "Lector de escalas"), desc: L("Work out what one gap is worth, then read the thermometer. Watch the minus signs.", "Calcula cuánto vale un espacio y luego lee el termómetro. Cuidado con los signos menos.") });
  scene.innerHTML = `<svg id="scSvg" viewBox="0 0 280 330" class="sc" role="img" aria-label=""></svg>`;
  panel.innerHTML = `<div class="tabs" id="scTabs"><button aria-selected="true" data-t="r">${L("Read the scale", "Leer la escala")}</button><button aria-selected="false" data-t="c">${L("Temperature change", "Cambio de temperatura")}</button></div><p id="scQ" class="ohm__q"></p><div class="lab__btns"><input id="scIn" class="en__in" inputmode="decimal" autocomplete="off" aria-label="${L("Your answer in degrees Celsius", "Tu respuesta en grados Celsius")}"><span>°C</span><button class="btn btn--signal" id="scChk">${L("Check", "Comprobar")}</button><button class="btn btn--ghost" id="scNew">${L("New scale", "Nueva escala")}</button></div><div class="lab__btns"><button class="btn btn--ghost" id="scHelp">${L("Show me how", "Muéstrame cómo")}</button></div><div class="infocard" id="scInfo" aria-live="polite"></div><p class="gx-out" id="scSc"></p>`;
  const svg = $("#scSvg", scene), inf = $("#scInfo", panel); let mode = "r", cur, ok = 0, tot = 0, done = false;
  $$("#scTabs button", panel).forEach(b => b.addEventListener("click", () => { mode = b.dataset.t; $$("#scTabs button", panel).forEach(x => x.setAttribute("aria-selected", x === b)); gen(); }));
  function therm(min, max, gaps, val) {
    const y0 = 300, y1 = 30, yv = y0 - (val - min) / (max - min) * (y0 - y1); let o = `<rect x="110" y="20" width="22" height="290" rx="11" fill="#e8f0f6" stroke="#9fb3c8" stroke-width="3"/><rect x="115" y="${yv}" width="12" height="${y0 + 8 - yv}" fill="#e5322d"/><circle cx="121" cy="318" r="14" fill="#e5322d"/>`;
    for (let i = 0; i <= gaps; i++) { const y = y0 - i / gaps * (y0 - y1), big = i === 0 || i === gaps; o += `<line x1="${big ? 94 : 100}" y1="${y}" x2="108" y2="${y}" stroke="#2b3a4d" stroke-width="${big ? 3 : 2}"/>`; if (big) o += `<text x="88" y="${y + 5}" text-anchor="end" font-size="17" font-weight="800" fill="#16202e">${(i === 0 ? min : max)} °C</text>`; }
    return o;
  }
  function gen() {
    done = false; $("#scIn", panel).value = ""; inf.innerHTML = "";
    if (mode === "r") { const spans = [[10, 5], [10, 10], [20, 10], [10, 2], [20, 5], [30, 10], [50, 10]], [span, gaps] = spans[Math.floor(Math.random() * spans.length)], min = [-30, -20, -10, 0, 10, 20, 30, 40][Math.floor(Math.random() * 8)], step = span / gaps, k = 1 + Math.floor(Math.random() * (gaps - 1)), val = min + k * step; cur = { min, max: min + span, gaps, k, step, ans: val }; svg.innerHTML = therm(cur.min, cur.max, gaps, val); svg.setAttribute("aria-label", L(`Thermometer from ${cur.min} to ${cur.max} degrees with ${gaps} equal gaps`, `Termómetro de ${cur.min} a ${cur.max} grados con ${gaps} espacios iguales`)); setText($("#scQ", panel), L(`The scale runs from ${cur.min} °C to ${cur.max} °C with ${gaps} equal gaps. The liquid top is ${k} gaps above ${cur.min} °C. What is the reading?`, `La escala va de ${cur.min} °C a ${cur.max} °C con ${gaps} espacios iguales. La parte alta del líquido está ${k} espacios sobre ${cur.min} °C. ¿Cuál es la lectura?`)); }
    else { const a = Math.floor(Math.random() * 21) - 15, b = a + 6 + Math.floor(Math.random() * 14); cur = { a, b, ans: b - a, min: -20, max: 20, gaps: 8 }; svg.innerHTML = therm(-20, 20, 8, a) + `<line x1="140" y1="${300 - (a + 20) / 40 * 270}" x2="140" y2="${300 - (b + 20) / 40 * 270}" stroke="#2f7dd1" stroke-width="3" stroke-dasharray="5 4"/>`; svg.setAttribute("aria-label", L(`Thermometer rising from ${a} to ${b} degrees`, `Termómetro subiendo de ${a} a ${b} grados`)); setText($("#scQ", panel), L(`A thermometer rises from ${a} °C to ${b} °C. How many degrees did the temperature increase?`, `Un termómetro sube de ${a} °C a ${b} °C. ¿Cuántos grados aumentó la temperatura?`)); }
  }
  function check() {
    if (done) return; const v = num($("#scIn", panel).value); if (isNaN(v)) { shake($("#scIn", panel)); return; } done = true; tot++;
    const good = Math.abs(v - cur.ans) < 0.001; if (good) { ok++; burstOn($("#scChk", panel), "#3fd9a0"); } else shake($("#scIn", panel));
    const wk = mode === "r" ? `(${cur.max} − (${cur.min})) ÷ ${cur.gaps} = ${cur.step} °C ${L("per gap", "por espacio")}; ${cur.min} + ${cur.k} × ${cur.step} = ${cur.ans} °C` : `${cur.b} − (${cur.a}) = ${cur.ans} °C`;
    info(inf, good ? L("Correct!", "¡Correcto!") : L("Not quite", "No exactamente"), wk); setText($("#scSc", panel), `${L("Right", "Aciertos")}: ${ok} / ${tot}`); if (ok >= 5) award("scale");
  }
  $("#scHelp", panel).addEventListener("click", () => info(inf, L("How to read it", "Cómo leerla"), mode === "r" ? L("1. Find two labelled marks. 2. Subtract them. 3. Divide by the number of GAPS (not tick marks). 4. Count gaps up from the bottom mark. Keep minus signs.", "1. Busca dos marcas con número. 2. Réstalas. 3. Divide entre el número de ESPACIOS (no de marcas). 4. Cuenta los espacios desde la marca inferior. Mantén los signos menos.") : L("Change = final − start. Subtracting a negative adds: 4 − (−6) = 10.", "Cambio = final − inicio. Restar un negativo suma: 4 − (−6) = 10.")));
  $("#scChk", panel).addEventListener("click", check); $("#scNew", panel).addEventListener("click", gen); $("#scIn", panel).addEventListener("keydown", e => { if (e.key === "Enter") check(); });
  gen();
}

/* ================================================================ 11. FAIR-TEST DESIGNER (pepper plants) */
export function fairLab(host, award) {
  const { scene, panel } = lab(host, { tag: L("Lab · Unit 12", "Laboratorio · Unidad 12"), title: L("Fair-Test Designer", "Diseñador de pruebas justas"), desc: L("Set up three groups of pepper plants. Change only the fertiliser. Then grow them for 12 weeks.", "Prepara tres grupos de plantas de pimiento. Cambia solo el fertilizante. Luego cultívalas 12 semanas.") });
  scene.innerHTML = `<canvas id="faCv" width="520" height="290" role="img" aria-label="${L("Bar chart of plant height at 12 weeks for each group", "Gráfica de barras de la altura de las plantas a las 12 semanas por grupo")}"></canvas><div class="lab__hud" id="faHud" aria-live="polite"></div>`;
  const G = [[L("Distilled water", "Agua destilada"), "#5aa9e6"], [L("Organic fertiliser", "Fertilizante orgánico"), "#8ab04a"], [L("Artificial fertiliser", "Fertilizante artificial"), "#e0a43a"]];
  panel.innerHTML = `<div class="fa__grid" id="faGrid"></div><div class="lab__btns"><button class="btn btn--signal" id="faGo">${L("Grow for 12 weeks", "Cultivar 12 semanas")}</button><button class="btn btn--ghost" id="faFix">${L("Make it fair", "Hacerlo justo")}</button></div><div class="infocard" id="faInfo" aria-live="polite"></div><div class="gx-table-wrap"><table class="gx-table"><thead><tr><th>${L("Group", "Grupo")}</th><th>4 ${L("wk", "sem")}</th><th>8 ${L("wk", "sem")}</th><th>12 ${L("wk", "sem")}</th><th>${L("Peppers", "Pimientos")}</th></tr></thead><tbody id="faLog"></tbody></table></div><p class="lab__tip">${L("In a fair test only the independent variable (the fertiliser) differs. Water, light and soil are controlled variables.", "En una prueba justa solo cambia la variable independiente (el fertilizante). El agua, la luz y el suelo son variables controladas.")}</p>`;
  const OPT = { w: [[L("100 mL a day", "100 mL al día"), 1], [L("50 mL a day", "50 mL al día"), 0.85], [L("200 mL a day", "200 mL al día"), 1.12]], l: [[L("Full sun", "Pleno sol"), 1], [L("Shade", "Sombra"), 0.8]], s: [[L("Same compost", "Mismo compost"), 1], [L("Sand", "Arena"), 0.7]] };
  const LAB_ = { w: L("Water", "Agua"), l: L("Light", "Luz"), s: L("Soil", "Suelo") }, DATA = [[38, 70, 98, 46], [42, 84, 124, 104], [48, 88, 130, 127]];
  const sel = [{ w: 0, l: 0, s: 0 }, { w: 0, l: 0, s: 0 }, { w: 0, l: 0, s: 0 }];
  const grid = $("#faGrid", panel); G.forEach((g, gi) => { const c = el("div", "fa__g"); c.style.setProperty("--c", g[1]); c.innerHTML = `<b>${g[0]}</b>` + ["w", "l", "s"].map(k => `<label>${LAB_[k]}<select data-g="${gi}" data-k="${k}">${OPT[k].map((o, i) => `<option value="${i}">${o[0]}</option>`).join("")}</select></label>`).join(""); grid.append(c); });
  $$("select", grid).forEach(s => s.addEventListener("change", () => { sel[+s.dataset.g][s.dataset.k] = +s.value; }));
  const cv = $("#faCv", scene), cx = cv.getContext("2d"), inf = $("#faInfo", panel); let ranFair = false, ranUnfair = false;
  const diff = () => ["w", "l", "s"].filter(k => !(sel[0][k] === sel[1][k] && sel[1][k] === sel[2][k]));
  function chart(vals) {
    cx.clearRect(0, 0, 520, 290); cx.fillStyle = "#0c1624"; cx.fillRect(0, 0, 520, 290); cx.strokeStyle = "#60738a"; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(60, 20); cx.lineTo(60, 240); cx.lineTo(500, 240); cx.stroke();
    cx.fillStyle = "#a9c9bc"; cx.font = "12px sans-serif"; cx.textAlign = "right"; for (let v = 0; v <= 160; v += 40) { const y = 240 - v / 160 * 210; cx.fillText(v, 54, y + 4); cx.strokeStyle = "#ffffff18"; cx.beginPath(); cx.moveTo(60, y); cx.lineTo(500, y); cx.stroke(); }
    cx.save(); cx.translate(14, 130); cx.rotate(-Math.PI / 2); cx.textAlign = "center"; cx.fillText(L("Height at 12 weeks (cm)", "Altura a las 12 semanas (cm)"), 0, 0); cx.restore();
    if (!vals) return; vals.forEach((v, i) => { const h = v / 160 * 210, x = 110 + i * 130; cx.fillStyle = G[i][1]; cx.fillRect(x, 240 - h, 80, h); cx.fillStyle = "#fff"; cx.font = "bold 14px sans-serif"; cx.textAlign = "center"; cx.fillText(Math.round(v) + " cm", x + 40, 232 - h); cx.font = "12px sans-serif"; cx.fillStyle = "#cfe3f0"; cx.fillText(G[i][0], x + 40, 258); });
  }
  function run() {
    const bad = diff(), f = gi => ["w", "l", "s"].reduce((m, k) => m * OPT[k][sel[gi][k]][1], 1);
    const res = DATA.map((d, i) => d.map((x, j) => x * (j === 3 ? Math.pow(f(i), 1.5) : f(i)))); chart(res.map(r => r[2]));
    $("#faLog", panel).insertAdjacentHTML("afterbegin", res.map((r, i) => `<tr><td>${G[i][0]}</td><td>${Math.round(r[0])}</td><td>${Math.round(r[1])}</td><td>${Math.round(r[2])}</td><td>${Math.round(r[3])}</td></tr>`).join("") + `<tr><td colspan="5" class="fa__sep">${bad.length ? L("Unfair run", "Prueba injusta") : L("Fair run", "Prueba justa")}</td></tr>`);
    setText($("#faHud", scene), bad.length ? L("NOT a fair test", "NO es una prueba justa") : L("Fair test", "Prueba justa"));
    if (bad.length) { ranUnfair = true; info(inf, L("Not a fair test", "No es una prueba justa"), L(`${bad.map(k => LAB_[k]).join(" and ")} differs between groups as well as the fertiliser, so you cannot tell which one caused the difference. Make only the fertiliser different.`, `${bad.map(k => LAB_[k]).join(" y ")} cambia entre los grupos además del fertilizante, así que no puedes saber cuál causó la diferencia. Haz que solo cambie el fertilizante.`)); shake($("#faHud", scene)); }
    else { ranFair = true; info(inf, L("A fair test", "Una prueba justa"), L("Only the fertiliser differs. At 12 weeks: water 98 cm, organic 124 cm (26 cm taller), artificial 130 cm (32 cm taller than water, 6 cm taller than organic). This is one investigation, so it does not prove artificial is best for every plant, dose, soil or cost.", "Solo cambia el fertilizante. A las 12 semanas: agua 98 cm, orgánico 124 cm (26 cm más alto), artificial 130 cm (32 cm más que el agua, 6 cm más que el orgánico). Es una sola investigación, así que no prueba que el artificial sea el mejor para toda planta, dosis, suelo o coste.")); burstOn($("#faGo", panel), "#3fd9a0"); if (ranUnfair) award("fair"); else toast(L("Now break the test on purpose, run it, and see why it is unfair.", "Ahora rompe la prueba a propósito, ejecútala y mira por qué es injusta.")); }
  }
  $("#faGo", panel).addEventListener("click", run);
  $("#faFix", panel).addEventListener("click", () => { sel.forEach(s => { s.w = s.l = s.s = 0; }); $$("select", grid).forEach(s => { s.value = 0; }); });
  chart(null); info(inf, L("Plan the test", "Planifica la prueba"), L("Try changing the water, light or soil for one group, then press Grow. Then make it fair and grow again.", "Prueba a cambiar el agua, la luz o el suelo de un grupo y pulsa Cultivar. Luego hazlo justo y cultiva otra vez."));
}

export const LABS_B = { ph: phLab, energy: energyLab, circuit: circuitLab, sound: soundLab, scale: scaleLab, fair: fairLab };
