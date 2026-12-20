/* Prokaryotes & Eukaryotes Lab - the five stations (Investigate stage).
   Each station function (box, ctx) builds its UI into `box` and returns a stop() cleanup.
   Progress lives in ctx.lab (= sim.state.lab) and is saved with ctx.sim.saveState().
   Animation loops (requestAnimationFrame) only DRAW; every game decision is made in click handlers. */
import { createCellArt, ES_LABELS } from "./cells-art.js?v=1";
import { SCENES, CHALLENGE, SPECIMENS, SCAN, CRISES, DIVE, MISSIONS, BACT_UM, SCALE_CELLS, PHOTO_CREDITS } from "./cells-data.js?v=1";
import { mountDive, webglOK } from "./dive3d.js?v=1";
import { L, T, esc, reduced, shuffle, burstAt, floatText, shake, clamp } from "./kit.js?v=1";
import { getLang } from "../../../../../../../../engine/i18n.js?v=10";

const es = () => getLang() === "es";
const lbl = k => (es() ? ES_LABELS[k] || k : k);
const canon = (sc, k) => (sc.alias && sc.alias[k]) || k;

/* ------------------------------------------------------------- thumbnails of the artwork */
const _thumbs = new Map(); const _tc = {};
export function thumb(i) {
  const wide = i === 0 || i === 7, k = wide ? "w" : "n";
  if (!_tc[k]) { const cv = document.createElement("canvas"); cv.width = wide ? 512 : 360; cv.height = wide ? 288 : 306; _tc[k] = { cv, art: createCellArt(cv) }; }
  const key = i + (es() ? "e" : "n");
  if (!_thumbs.has(key)) { const { cv, art } = _tc[k]; art.setLang(es()); art.renderArt(i, i === 7 ? .8 : .45, { hidden: i !== 0 && i !== 7 }); _thumbs.set(key, cv.toDataURL("image/jpeg", .85)); }
  return _thumbs.get(key);
}

/* a cosmetic loop that is cancelled by the returned stop() */
function loop(fn) {
  let raf = 0, alive = true, last = performance.now();
  const tick = now => { if (!alive) return; const dt = Math.min(100, now - last) / 1000; last = now; fn(dt); raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

/* the artwork stage used by stations 1 and 5: a canvas plus a layer of tap dots that follow the label pointers */
function artStage(stage) {
  stage.innerHTML = `<canvas role="img"></canvas><div class="sc-hots"></div>`;
  const cv = stage.querySelector("canvas"), hots = stage.querySelector(".sc-hots"), art = createCellArt(cv); art.setLang(es());
  let cur = -1;
  return {
    cv, hots, art,
    setScene(i) { cur = i; const w = art.wide(i); cv.width = w ? 1024 : 1017; cv.height = w ? 576 : 864; stage.style.aspectRatio = w ? "1024/576" : "678/576"; stage.classList.toggle("sc-stage--wide", w); hots.innerHTML = ""; },
    draw(t, hidden) { return art.renderArt(cur, t, { hidden }); },
  };
}

/* ================================================================== STATION 1: CELL THEATRE */
export function station1(box, ctx) {
  const { sim, lab, addXp } = ctx;
  lab.studied = lab.studied || {};
  let idx = lab.cur || 0, playing = !reduced(), speed = 1, t = .25, labels = false;
  const need = 6;
  box.innerHTML = `<p class="sc-lede">${L("Eight scenes are playing live. Pick one, watch it, then tap every glowing dot to find out what that part is and what it does. Finish " + need + " scenes to complete this station.", "Ocho escenas se reproducen en directo. Elige una, obsérvala y toca cada punto brillante para saber qué es esa parte y qué hace. Termina " + need + " escenas para completar esta estación.")}</p>
    <div class="sc-pills" role="tablist"></div>
    <div class="sc-stage"></div>
    <div class="sc-ctrl"><button type="button" class="sc-btn sc-btn--ghost" data-a="prev" aria-label="${L("Previous scene", "Escena anterior")}">←</button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="play"></button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="slow"></button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="labels"></button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="next" aria-label="${L("Next scene", "Escena siguiente")}">→</button></div>
    <div class="sc-card" role="status" aria-live="polite"></div><div class="sc-adapt"></div>`;
  const stage = box.querySelector(".sc-stage"), as = artStage(stage), pills = box.querySelector(".sc-pills"), card = box.querySelector(".sc-card"), adapt = box.querySelector(".sc-adapt");
  const playBtn = box.querySelector("[data-a=play]"), slowBtn = box.querySelector("[data-a=slow]"), labBtn = box.querySelector("[data-a=labels]");
  const sceneDone = i => i === 7 ? !!lab.chal : SCENES[i].need.every(k => lab.studied[i] && lab.studied[i][k]);
  const doneCount = () => [0, 1, 2, 3, 4, 5, 6, 7].filter(sceneDone).length;
  const hotEls = {}, keyNow = {};
  const paintCtl = () => { playBtn.textContent = playing ? L("Pause", "Pausa") : L("Play", "Reproducir"); slowBtn.textContent = speed === 1 ? L("Slow motion", "Cámara lenta") : L("Normal speed", "Velocidad normal"); labBtn.textContent = labels ? L("Hide labels", "Ocultar etiquetas") : L("Show labels", "Mostrar etiquetas"); labBtn.hidden = idx === 7 || idx === 0; };
  const sName = i => i === 7 ? L("Class challenge", "Reto de clase") : T(SCENES[i].name);
  function paintPills() {
    pills.innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<button type="button" role="tab" class="sc-pill ${i === idx ? "is-on" : ""} ${sceneDone(i) ? "done" : ""}" data-i="${i}" style="--c:${i === 7 ? "#ffd47c" : SCENES[i].color}" aria-selected="${i === idx}">${sceneDone(i) ? "★ " : ""}${esc(sName(i))}</button>`).join("");
    pills.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => select(+b.dataset.i)));
  }
  function showAdapt() {
    if (idx === 7) { adapt.innerHTML = ""; return; }
    const sc = SCENES[idx];
    adapt.innerHTML = sceneDone(idx) ? `<div class="sc-unlock"><b>★ ${L("Scene complete:", "Escena completa:")} ${esc(T(sc.name))}</b><p>${esc(T(sc.summary))}</p></div>` : `<p class="sc-hint">${L("Found", "Encontrado")} ${sc.need.filter(k => lab.studied[idx] && lab.studied[idx][k]).length}/${sc.need.length} ${L("key parts. Tap the dots.", "partes clave. Toca los puntos.")}</p>`;
  }
  function select(i) {
    idx = i; lab.cur = i; sim.saveState(); as.setScene(i); Object.keys(hotEls).forEach(k => delete hotEls[k]); t = i === 7 ? .85 : .25; paintPills(); paintCtl(); showAdapt();
    box.querySelector(".sc-challenge")?.remove();
    if (i === 7) { card.textContent = T(CHALLENGE.q); buildChallenge(); } else card.textContent = T(SCENES[i].teaser) + " " + L("Tap a glowing dot.", "Toca un punto brillante.");
  }
  function buildChallenge() {
    const wrap = document.createElement("div"); wrap.className = "sc-challenge";
    wrap.innerHTML = `<div class="sc-opts">${CHALLENGE.opts.map((o, k) => `<button type="button" class="sc-opt" style="--c:#ffd47c" data-k="${k}">${esc(T(o))}</button>`).join("")}</div><div class="sc-feed" role="status" aria-live="polite"></div>`;
    stage.after(wrap); const feed = wrap.querySelector(".sc-feed");
    if (lab.chal) { wrap.querySelectorAll(".sc-opt").forEach((b, k) => { b.disabled = true; if (k === CHALLENGE.ans) b.classList.add("right"); }); feed.innerHTML = `<span class="good">${esc(T(CHALLENGE.right))}</span>`; }
    wrap.querySelectorAll(".sc-opt").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.k;
      if (k === CHALLENGE.ans) { b.classList.add("right"); wrap.querySelectorAll(".sc-opt").forEach(x => x.disabled = true); feed.innerHTML = `<span class="good">${esc(T(CHALLENGE.right))}</span>`; if (!lab.chal) { lab.chal = true; sim.saveState(); addXp(10, b); burstAt(b, "#7dffb4", 16); sim.recordTrial({ station: L("Cell Theatre", "Teatro celular"), cell: L("Plant and animal cells", "Células vegetales y animales"), step: L("Class challenge", "Reto de clase"), value: T(CHALLENGE.opts[k]), result: L("Correct: eukaryotic", "Correcto: eucariotas") }); } paintPills(); afterProgress(); }
      else { b.classList.add("wrong"); shake(b); feed.innerHTML = `<span class="bad">${esc(T(CHALLENGE.wrong))}</span>`; sim.recordTrial({ station: L("Cell Theatre", "Teatro celular"), cell: L("Plant and animal cells", "Células vegetales y animales"), step: L("Class challenge", "Reto de clase"), value: T(CHALLENGE.opts[k]), result: L("Incorrect", "Incorrecto") }); }
    }));
  }
  function afterProgress() { if (doneCount() >= need) ctx.done("s1"); ctx.setStatus(1, doneCount() + "/8"); }
  function tapDot(sc, i, canonKey, el) {
    const real = keyNow[canonKey] || canonKey, txt = (sc.parts[real] || sc.parts[canonKey]);
    const nm = lbl(real.replace("#2", ""));
    card.innerHTML = `<b>${esc(nm)}</b> — ${esc(T(txt))}`; el.classList.add("seen"); burstAt(el, SCENES[i].color, 10);
    lab.studied[i] = lab.studied[i] || {};
    if (!lab.studied[i][canonKey]) {
      lab.studied[i][canonKey] = 1; sim.saveState(); addXp(3, el);
      sim.recordTrial({ station: L("Cell Theatre", "Teatro celular"), cell: T(sc.name), step: L("Found a part", "Encontró una parte"), value: nm, result: T(txt) });
      if (sceneDone(i)) { addXp(8, card); sim.toast(L("Scene complete: " + T(SCENES[i].name), "Escena completa: " + T(SCENES[i].name)), "success"); paintPills(); }
      showAdapt(); afterProgress();
    }
  }
  box.querySelectorAll(".sc-ctrl [data-a]").forEach(b => b.addEventListener("click", () => {
    const a = b.dataset.a;
    if (a === "prev") select((idx + 7) % 8); else if (a === "next") select((idx + 1) % 8);
    else if (a === "play") { playing = !playing; paintCtl(); } else if (a === "slow") { speed = speed === 1 ? .3 : 1; paintCtl(); }
    else if (a === "labels") { labels = !labels; paintCtl(); }
  }));
  select(idx);
  const stop = loop(dt => {
    if (playing && !reduced()) t = (t + dt / art_seconds() * speed) % 1;
    else if (reduced() && idx !== 7) t = .45;
    const hid = idx === 7 ? !lab.chal : (idx === 0 ? false : !labels);
    const tg = as.draw(idx === 7 && lab.chal ? Math.max(t, .55) : t, hid);
    if (idx === 7) { hotsClear(); return; }
    const sc = SCENES[idx], used = new Set();
    tg.forEach(g => {
      const ck = canon(sc, g.key); if (used.has(ck) || !(sc.parts[g.key] || sc.parts[ck])) return; used.add(ck); keyNow[ck] = g.key;
      let el = hotEls[ck];
      if (!el) { el = document.createElement("button"); el.type = "button"; el.className = "sc-hot" + (lab.studied[idx] && lab.studied[idx][ck] ? " seen" : ""); el.setAttribute("aria-label", lbl(g.key.replace("#2", ""))); el.addEventListener("click", () => tapDot(sc, idx, ck, el)); as.hots.append(el); hotEls[ck] = el; }
      el.style.left = g.x * 100 + "%"; el.style.top = g.y * 100 + "%";
    });
  });
  function hotsClear() { if (as.hots.firstChild) as.hots.innerHTML = ""; }
  function art_seconds() { return 9; }
  return stop;
}

/* ================================================================== STATION 2: 3D CELL DIVE */
const INFO = {
  "pro.wall": ["The cell wall: a tough outer layer that gives shape and stops the cell bursting.", "La pared celular: una capa exterior dura que da forma y evita que la célula reviente."],
  "pro.ribosome": ["Ribosomes: tiny protein-makers. Every cell has them.", "Ribosomas: diminutos fabricantes de proteínas. Todas las células los tienen."],
  "pro.membrane": ["The cell membrane: controls what enters and leaves.", "La membrana celular: controla lo que entra y sale."],
  "pro.nucleoid": ["The nucleoid: loose DNA, no membrane around it.", "El nucleoide: ADN suelto, sin membrana alrededor."],
  "pro.plasmid": ["A plasmid: a small extra ring of DNA.", "Un plásmido: un pequeño anillo extra de ADN."],
  "pro.flagellum": ["The flagellum: a spinning tail for swimming.", "El flagelo: una cola giratoria para nadar."],
  "ani.er": ["Endoplasmic reticulum: a network of membranes that helps build and move proteins (eukaryotes only).", "Retículo endoplasmático: una red de membranas que ayuda a fabricar y mover proteínas (solo eucariotas)."],
  "ani.ribosome": ["Ribosomes: tiny protein-makers.", "Ribosomas: diminutos fabricantes de proteínas."],
  "ani.nucleus": ["The nucleus: DNA wrapped in a double membrane.", "El núcleo: ADN envuelto en una doble membrana."],
  "ani.mito": ["A mitochondrion: releases energy by respiration.", "Una mitocondria: libera energía por respiración."],
  "ani.membrane": ["The cell membrane: the thin boundary of the cell.", "La membrana celular: el límite fino de la célula."],
  "pla.nucleus": ["The nucleus: a plant cell is a eukaryote too.", "El núcleo: una célula vegetal también es eucariota."],
  "pla.mito": ["A mitochondrion: plants respire as well as photosynthesise.", "Una mitocondria: las plantas respiran además de hacer fotosíntesis."],
  "pla.chloroplast": ["A chloroplast: absorbs light for photosynthesis.", "Un cloroplasto: absorbe luz para la fotosíntesis."],
  "pla.wall": ["The cellulose cell wall: supports the cell.", "La pared de celulosa: sostiene la célula."],
  "pla.vacuole": ["The vacuole: a big sap-filled space that keeps the cell firm.", "La vacuola: un gran espacio con savia que mantiene firme la célula."],
  "pla.membrane": ["The cell membrane just inside the wall.", "La membrana celular, justo dentro de la pared."],
  "pla.ribosome": ["Ribosomes: tiny protein-makers.", "Ribosomas: diminutos fabricantes de proteínas."],
};
export function station2(box, ctx) {
  const { sim, lab, addXp } = ctx;
  lab.m = lab.m || {}; lab.dcell = lab.dcell || "pro"; lab.mtry = lab.mtry || {};
  const need = 6, cells = ["pro", "ani", "pla"];
  box.innerHTML = `<p class="sc-lede">${L("Dive inside three cells in 3D. Drag to spin, scroll or press + / − to zoom, then complete the missions: tap the right part in the cell, or pick its name from the list. Solve " + need + " missions to finish this station.", "Sumérgete en tres células en 3D. Arrastra para girar, usa la rueda o los botones + / − para acercar y completa las misiones: toca la parte correcta en la célula o elige su nombre en la lista. Resuelve " + need + " misiones para terminar esta estación.")}</p>
    <div class="sc-pills" role="tablist">${cells.map(c => `<button type="button" role="tab" class="sc-pill" data-c="${c}" style="--c:${c === "pro" ? "#63ebcd" : c === "ani" ? "#8fceff" : "#b1ec7d"}">${esc(T(DIVE[c].name))}</button>`).join("")}</div>
    <div class="sc-stage sc-stage--dive"><div class="sc-dive"></div><div class="sc-nogl" hidden></div></div>
    <div class="sc-ctrl"><button type="button" class="sc-btn sc-btn--ghost" data-z="0.8" aria-label="${L("Zoom in", "Acercar")}">+</button><button type="button" class="sc-btn sc-btn--ghost" data-z="1.25" aria-label="${L("Zoom out", "Alejar")}">−</button><button type="button" class="sc-btn sc-btn--ghost" data-z="reset">${L("Reset view", "Restablecer vista")}</button></div>
    <div class="sc-task"></div><div class="sc-opts sc-listopts"></div><div class="sc-feed" role="status" aria-live="polite"></div>`;
  const host = box.querySelector(".sc-dive"), task = box.querySelector(".sc-task"), list = box.querySelector(".sc-listopts"), feed = box.querySelector(".sc-feed"), stageEl = box.querySelector(".sc-stage"), nogl = box.querySelector(".sc-nogl");
  let dive = null, alive = true, cur = null;
  const gi = m => MISSIONS.indexOf(m);
  const solved = () => Object.keys(lab.m).length;
  const cellMissions = c => MISSIONS.filter(m => m.cell === c);
  const pillsEl = box.querySelectorAll(".sc-pill");
  const paintPills = () => pillsEl.forEach(b => { const c = b.dataset.c, n = cellMissions(c).filter(m => lab.m[gi(m)]).length; b.classList.toggle("is-on", c === lab.dcell); b.classList.toggle("done", n === 3); b.textContent = (n === 3 ? "★ " : "") + T(DIVE[c].name) + " (" + n + "/3)"; });
  function nextMission() { cur = cellMissions(lab.dcell).find(m => !lab.m[gi(m)]) || null; }
  function paintMission(msg) {
    paintPills(); feed.innerHTML = msg || "";
    if (!cur) { task.innerHTML = `<b>★ ${L("All three missions in this cell are solved.", "Las tres misiones de esta célula están resueltas.")}</b> ${L("Switch cell, or keep tapping parts to explore.", "Cambia de célula o sigue tocando partes para explorar.")}`; list.innerHTML = ""; return; }
    task.innerHTML = `<small>${L("Mission", "Misión")} ${solved() + 1}</small><br><b>${esc(T(cur.q))}</b>`;
    const parts = Object.entries(DIVE[cur.cell].parts); const order = shuffle(parts, mulberry(gi(cur) + 7));
    list.innerHTML = `<p class="sc-hint" style="grid-column:1/-1">${L("Can't tap? Choose from the list:", "¿No puedes tocar? Elige de la lista:")}</p>` + order.map(([k, n]) => `<button type="button" class="sc-opt" style="--c:#5bdfff" data-p="${k}">${esc(T(n))}</button>`).join("");
    list.querySelectorAll(".sc-opt").forEach(b => b.addEventListener("click", () => answer(b.dataset.p, b)));
  }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function answer(part, el) {
    const cell = lab.dcell, pn = DIVE[cell].parts[part] ? T(DIVE[cell].parts[part]) : part, info = INFO[cell + "." + part];
    if (!cur) { if (info) feed.innerHTML = `<span class="good"><b>${esc(pn)}</b> — ${esc(T(info))}</span>`; dive && dive.flash(part); return; }
    const mi = gi(cur);
    if (part === cur.part) {
      lab.m[mi] = 1; const tries = lab.mtry[mi] || 0; sim.saveState(); addXp(tries ? 12 : 25, el || stageEl); burstAt(el || stageEl, "#7dffb4", 18);
      dive && (dive.flash(part), dive.focus(part));
      sim.recordTrial({ station: L("3D Cell Dive", "Inmersión 3D"), cell: T(DIVE[cell].name), step: T(cur.q).replace(/\.$/, ""), value: pn, result: tries ? L("Correct after " + tries + " wrong", "Correcto tras " + tries + " fallos") : L("Correct first try", "Correcto a la primera") });
      const fact = T(cur.fact); nextMission();
      paintMission(`<span class="good">✔ <b>${esc(pn)}</b> — ${esc(fact)}</span>` + (cur ? `<button type="button" class="sc-btn" data-n>${L("Next mission", "Siguiente misión")}</button>` : ""));
      feed.querySelector("[data-n]")?.addEventListener("click", () => { dive && dive.focus(null); paintMission(); });
      if (solved() >= need) ctx.done("s2"); ctx.setStatus(2, solved() + "/9");
    } else {
      lab.mtry[mi] = (lab.mtry[mi] || 0) + 1; sim.saveState(); shake(stageEl); if (el) shake(el);
      sim.recordTrial({ station: L("3D Cell Dive", "Inmersión 3D"), cell: T(DIVE[cell].name), step: T(cur.q).replace(/\.$/, ""), value: pn, result: L("Incorrect", "Incorrecto") });
      feed.innerHTML = `<span class="bad">${L("That is", "Eso es")}: <b>${esc(pn)}</b>${info ? " — " + esc(T(info)) : ""} ${L("Look again.", "Mira otra vez.")}</span>`;
      if (lab.mtry[mi] >= 2 && dive) { dive.flash(cur.part, 2600); feed.innerHTML += `<br><span class="sc-hint">${L("Hint: watch the part that is glowing.", "Pista: fíjate en la parte que brilla.")}</span>`; }
    }
  }
  function switchCell(c) { lab.dcell = c; sim.saveState(); nextMission(); dive && dive.setCell(c); paintMission(); }
  pillsEl.forEach(b => b.addEventListener("click", () => switchCell(b.dataset.c)));
  box.querySelectorAll("[data-z]").forEach(b => b.addEventListener("click", () => { if (!dive) return; b.dataset.z === "reset" ? (dive.setCell(lab.dcell)) : dive.zoom(+b.dataset.z); }));
  nextMission(); paintMission();
  if (!webglOK()) { nogl.hidden = false; nogl.textContent = L("3D is not available on this device. Use the list below to answer the missions.", "El 3D no está disponible en este dispositivo. Usa la lista de abajo para resolver las misiones."); }
  else mountDive(host, { onPick: p => { if (p && alive) answer(p, null); } }).then(d => { if (!alive) { d.dispose(); return; } dive = d; d.setCell(lab.dcell); }).catch(() => { nogl.hidden = false; nogl.textContent = L("3D could not start. Use the list below.", "No se pudo iniciar el 3D. Usa la lista de abajo."); });
  return () => { alive = false; dive && dive.dispose(); };
}

/* ================================================================== STATION 3: SPECIMEN LAB */
const DECIDES = { dna: true, organ: true, size: false, wall: false, move: false };
export function station3(box, ctx) {
  const { sim, lab, addXp } = ctx;
  lab.sp = lab.sp || {};
  const need = 6; let cur = lab.spcur || 0, mode = "scan";
  box.innerHTML = `<p class="sc-lede">${L("Eight specimens arrive. Use the scanners to gather clues, then give your verdict: prokaryote or eukaryote? Careful: some clues look important but cannot decide. Get " + need + " right to finish.", "Llegan ocho especímenes. Usa los escáneres para reunir pistas y da tu veredicto: ¿procariota o eucariota? Ojo: algunas pistas parecen importantes pero no deciden. Acierta " + need + " para terminar.")}</p>
    <div class="sc-pills sc-pills--spec"></div>
    <div class="sc-labgrid2"><div><div class="sc-photo sc-specimg"><img alt="" draggable="false"><div class="sc-ovl"></div></div><p class="sc-credit"></p></div>
    <div class="sc-panel"><div class="sc-scans"></div><div class="sc-clues2"></div><p class="sc-q">${L("Your verdict:", "Tu veredicto:")}</p>
    <div class="sc-verdict"><button type="button" class="sc-opt" data-v="pro" style="--c:#63ebcd">${L("Prokaryote", "Procariota")}</button><button type="button" class="sc-opt" data-v="euk" style="--c:#c9acff">${L("Eukaryote", "Eucariota")}</button></div>
    <div class="sc-feed" role="status" aria-live="polite"></div></div></div>`;
  const pills = box.querySelector(".sc-pills"), img = box.querySelector(".sc-specimg img"), ovl = box.querySelector(".sc-ovl"), credit = box.querySelector(".sc-credit"), scans = box.querySelector(".sc-scans"), clues = box.querySelector(".sc-clues2"), feed = box.querySelector(".sc-feed"), photoEl = box.querySelector(".sc-specimg"), verdict = box.querySelectorAll(".sc-verdict .sc-opt");
  const okCount = () => SPECIMENS.filter(s => lab.sp[s.id] && lab.sp[s.id].ok).length;
  const S = () => SPECIMENS[cur], st = () => (lab.sp[S().id] = lab.sp[S().id] || { scans: [], tries: 0 });
  let proofHandler = null;
  function paintPills() { pills.innerHTML = SPECIMENS.map((s, i) => `<button type="button" class="sc-pill ${i === cur ? "is-on" : ""} ${lab.sp[s.id] && lab.sp[s.id].ok ? "done" : ""}" data-i="${i}" style="--c:${s.group === "pro" && lab.sp[s.id] && lab.sp[s.id].ok ? "#63ebcd" : "#c9acff"}">${lab.sp[s.id] && lab.sp[s.id].ok ? "★ " : ""}${esc(T(s.name))}</button>`).join(""); pills.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => { cur = +b.dataset.i; lab.spcur = cur; sim.saveState(); show(); })); }
  function paintOvl() {
    ovl.innerHTML = ""; const s = S(), d = st();
    const fit = () => { const w = img.offsetWidth, h = img.offsetHeight; if (w) Object.assign(ovl.style, { inset: "auto", left: img.offsetLeft + "px", top: img.offsetTop + "px", width: w + "px", height: h + "px" }); }; fit(); if (!img.complete) img.addEventListener("load", fit, { once: true });
    if (d.scans.includes("dna")) { const r = document.createElement("i"); r.className = "sc-dna sc-dna--" + s.dna.kind; r.style.cssText = `left:${s.dna.x * 100}%;top:${s.dna.y * 100}%;width:${s.dna.r * 200}%;aspect-ratio:1`; ovl.append(r); }
    if (d.proofDone && s.proof) { const r = document.createElement("i"); r.className = "sc-ring"; r.style.cssText = `left:${s.proof.x * 100}%;top:${s.proof.y * 100}%;width:${s.proof.r * 200}%;aspect-ratio:1`; ovl.append(r); }
  }
  function paintClues() {
    const s = S(), d = st();
    scans.innerHTML = Object.keys(SCAN).map(k => `<button type="button" class="sc-scan ${d.scans.includes(k) ? "used" : ""}" data-k="${k}"><span aria-hidden="true">${SCAN[k].icon}</span>${esc(T(SCAN[k].name))}</button>`).join("");
    scans.querySelectorAll(".sc-scan").forEach(b => b.addEventListener("click", () => useScan(b.dataset.k)));
    clues.innerHTML = d.scans.map(k => { const txt = k === "dna" ? s.dna.text : k === "size" ? s.size : k === "wall" ? s.wall : k === "move" ? s.move : s.organ; const tag = d.ok ? `<em class="${DECIDES[k] ? "yes" : "no"}">${DECIDES[k] ? L("decides the group", "decide el grupo") : L("does NOT decide", "NO decide")}</em>` : ""; return `<div class="sc-clue2"><b>${SCAN[k].icon} ${esc(T(SCAN[k].name))}:</b> ${esc(T(txt))} ${tag}</div>`; }).join("") || `<p class="sc-hint">${L("Tap a scanner to gather a clue.", "Toca un escáner para reunir una pista.")}</p>`;
  }
  function useScan(k) {
    const s = S(), d = st(); if (d.ok && d.scans.includes(k)) return;
    if (!d.scans.includes(k)) { d.scans.push(k); sim.saveState(); sim.recordTrial({ station: L("Specimen Lab", "Lab de especímenes"), cell: T(s.name), step: L("Scan: ", "Escáner: ") + T(SCAN[k].name), value: "", result: T(k === "dna" ? s.dna.text : k === "size" ? s.size : k === "wall" ? s.wall : k === "move" ? s.move : s.organ) }); }
    paintClues(); paintOvl();
  }
  function setProof() {
    const s = S(), d = st(); feed.querySelector(".sc-proof")?.remove();
    if (!d.ok || !s.proof || d.proofDone) return;
    const p = document.createElement("div"); p.className = "sc-proof sc-task"; p.innerHTML = `<b>${L("Prove it (bonus):", "Demuéstralo (extra):")}</b> ${esc(T(s.proof.prompt))}`; feed.append(p);
    proofHandler = e => { const r = photoEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; const ok = Math.hypot((x - s.proof.x) * 1, (y - s.proof.y) * (r.height / r.width)) <= s.proof.r * 1.2; if (ok) { d.proofDone = true; sim.saveState(); addXp(10, photoEl); burstAt(photoEl, "#7dffb4", 16); p.innerHTML = `<span class="good">✔ ${esc(T(s.proof.note))}</span>`; sim.recordTrial({ station: L("Specimen Lab", "Lab de especímenes"), cell: T(s.name), step: L("Real-photo tap", "Toque en foto real"), value: T(s.proof.prompt), result: L("Correct", "Correcto") }); photoEl.removeEventListener("click", proofHandler); proofHandler = null; paintOvl(); } else { shake(photoEl); p.innerHTML = `<b>${L("Prove it (bonus):", "Demuéstralo (extra):")}</b> ${esc(T(s.proof.prompt))} <span class="bad">${L("Not there: try again.", "Ahí no: inténtalo otra vez.")}</span>`; } };
    photoEl.addEventListener("click", proofHandler);
  }
  function show() {
    if (proofHandler) { photoEl.removeEventListener("click", proofHandler); proofHandler = null; }
    const s = S(), d = st(); paintPills();
    img.src = s.img || thumb(s.art); img.alt = T(s.name);
    credit.innerHTML = s.cred ? `${esc(T(s.name))}: ${esc(PHOTO_CREDITS[s.cred].who)}, <a href="${PHOTO_CREDITS[s.cred].licUrl || PHOTO_CREDITS[s.cred].page}" target="_blank" rel="noopener">${esc(PHOTO_CREDITS[s.cred].lic)}</a> (Wikimedia Commons)` : L("Artwork: Prokaryotes & Eukaryotes animation.", "Ilustración: animación Procariotas y eucariotas.");
    verdict.forEach(b => { b.disabled = !!d.ok; b.classList.remove("right", "wrong"); if (d.ok && b.dataset.v === s.group) b.classList.add("right"); });
    paintClues(); paintOvl();
    feed.innerHTML = d.ok ? `<span class="good">✔ ${esc(T(s.why))}</span>` : "";
    setProof();
  }
  verdict.forEach(b => b.addEventListener("click", () => {
    const s = S(), d = st(), v = b.dataset.v; if (d.ok) return;
    const right = v === s.group, usedDna = d.scans.includes("dna") || d.scans.includes("organ");
    sim.recordTrial({ station: L("Specimen Lab", "Lab de especímenes"), cell: T(s.name), step: L("Verdict after scans: ", "Veredicto tras escáneres: ") + (d.scans.map(k => T(SCAN[k].name)).join(", ") || L("none", "ninguno")), value: v === "pro" ? L("Prokaryote", "Procariota") : L("Eukaryote", "Eucariota"), result: right ? L("Correct", "Correcto") : L("Incorrect", "Incorrecto") });
    if (right) {
      d.ok = true; const bonus = usedDna && !d.tries ? 5 : 0; sim.saveState(); addXp((d.tries ? 8 : 20) + bonus, b); burstAt(b, "#7dffb4", 18); b.classList.add("right");
      verdict.forEach(x => x.disabled = true);
      show(); feed.insertAdjacentHTML("beforeend", bonus ? ` <span class="good">+5 ${L("clean detective: you checked the deciding clue first!", "detective limpio: ¡miraste primero la pista decisiva!")}</span>` : (!usedDna ? `<br><span class="sc-hint">${L("Next time try the DNA stain first: it is the clue that actually decides.", "La próxima vez prueba primero la tinción de ADN: es la pista que de verdad decide.")}</span>` : ""));
      paintPills(); if (okCount() >= need) ctx.done("s3"); ctx.setStatus(3, okCount() + "/8");
    } else {
      d.tries++; sim.saveState(); b.classList.add("wrong"); shake(b); setTimeout(() => b.classList.remove("wrong"), 700);
      feed.innerHTML = `<span class="bad">${L("Not quite. Have you checked the clue that really decides? Is the DNA inside a nucleus or loose in the cell?", "No exactamente. ¿Has mirado la pista que de verdad decide? ¿El ADN está dentro de un núcleo o suelto en la célula?")}</span>`;
    }
  }));
  show();
  return () => { if (proofHandler) photoEl.removeEventListener("click", proofHandler); };
}

/* ================================================================== STATION 4: SCALE LAB */
export function station4(box, ctx) {
  const { sim, lab, addXp } = ctx;
  lab.sc = lab.sc || {}; let cur = lab.sccur || 0, guess = 10, anim = null;
  box.innerHTML = `<p class="sc-lede">${L("A typical bacterium is about " + BACT_UM + " µm long (a µm is a thousandth of a millimetre). Predict how many bacteria would fit end to end across each eukaryotic cell, then release them and measure. Do all three cells.", "Una bacteria típica mide unos " + BACT_UM + " µm de largo (un µm es una milésima de milímetro). Predice cuántas bacterias cabrían en fila a lo largo de cada célula eucariota; luego suéltalas y mide. Haz las tres células.")}</p>
    <div class="sc-pills"></div>
    <div class="sc-stage sc-stage--lab"><canvas width="900" height="340" role="img" aria-label="${L("Bacteria lining up across a larger cell", "Bacterias alineándose a lo largo de una célula mayor")}"></canvas></div>
    <div class="sc-panel sc-scpanel"><label class="sc-lab" for="sc-guess">${L("Your prediction: bacteria across the cell =", "Tu predicción: bacterias a lo largo de la célula =")} <b id="sc-gv"></b></label>
    <input type="range" id="sc-guess" min="1" max="80" step="1"><div class="sc-ctrl"><button type="button" class="sc-btn" data-go>${L("Release the bacteria", "Soltar las bacterias")}</button></div><div class="sc-feed" role="status" aria-live="polite"></div></div>
    <div class="sc-graphwrap"><p class="sc-gt">${L("Your results: cell width (µm) against bacteria across", "Tus resultados: anchura de la célula (µm) frente a bacterias en fila")}</p><svg class="sc-graph" viewBox="0 0 560 200" role="img" aria-label="graph"></svg></div>`;
  const cv = box.querySelector("canvas"), g = cv.getContext("2d"), pills = box.querySelector(".sc-pills"), slider = box.querySelector("#sc-guess"), gv = box.querySelector("#sc-gv"), feed = box.querySelector(".sc-feed"), go = box.querySelector("[data-go]"), svg = box.querySelector(".sc-graph");
  const C = () => SCALE_CELLS[cur], actual = () => Math.round(C().um / BACT_UM);
  const doneN = () => SCALE_CELLS.filter(c => lab.sc[c.id]).length;
  function paintPills() { pills.innerHTML = SCALE_CELLS.map((c, i) => `<button type="button" class="sc-pill ${i === cur ? "is-on" : ""} ${lab.sc[c.id] ? "done" : ""}" data-i="${i}" style="--c:${c.color}">${lab.sc[c.id] ? "★ " : ""}${esc(T(c.name))} (${c.um} µm)</button>`).join(""); pills.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => { if (anim) return; cur = +b.dataset.i; lab.sccur = cur; sim.saveState(); sel(); })); }
  function bact(x, y, w, h, ph) { g.save(); g.translate(x, y); const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, "#baf6e3"); gr.addColorStop(.5, "#4cc6ac"); gr.addColorStop(1, "#1f7f86"); g.fillStyle = gr; g.strokeStyle = "#a9ffe6"; g.lineWidth = 1.5; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.stroke(); g.strokeStyle = "#ffcf55"; g.lineWidth = Math.max(1.2, h / 7); g.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, px = (u - .5) * w * .6, py = Math.sin(u * 9 + ph) * h * .22; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); }
  function draw(n, ph, shownFrac) {
    const W = cv.width, H = cv.height, c = C(), m = 40, span = W - 2 * m; g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#071a33"); bg.addColorStop(1, "#040b17"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const cx0 = m - 10, cy0 = 40, cw = span + 20, ch = H - 120;
    const rg = g.createRadialGradient(W / 2, cy0 + ch / 2, 20, W / 2, cy0 + ch / 2, cw * .55); rg.addColorStop(0, c.color + "55"); rg.addColorStop(.7, c.color + "22"); rg.addColorStop(1, c.color + "66");
    g.save(); g.shadowColor = c.color; g.shadowBlur = 26; g.fillStyle = rg; g.strokeStyle = c.color; g.lineWidth = 5; g.beginPath(); g.roundRect(cx0, cy0, cw, ch, 60); g.fill(); g.stroke(); g.restore();
    g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 2; g.beginPath(); g.roundRect(cx0 + 8, cy0 + 8, cw - 16, ch - 16, 52); g.stroke();
    for (let k = 0; k < 26; k++) { const px = cx0 + 30 + ((k * 137) % (cw - 60)), top = k % 2 === 0, py = top ? cy0 + 18 + ((k * 53) % 22) : cy0 + ch - 40 + ((k * 29) % 22), r = 4 + (k % 4) * 2.2 + Math.sin(ph / 3 + k) * .8; g.fillStyle = k % 3 === 0 ? "#ffd75e88" : k % 3 === 1 ? "#ff8fb288" : "#8fe3ff88"; g.beginPath(); g.ellipse(px, py, r * 1.5, r, k, 0, 7); g.fill(); }
    g.fillStyle = "#e8f4fb"; g.font = "600 17px 'Segoe UI',sans-serif"; g.textAlign = "center"; g.fillText(T(c.name) + " — " + c.um + " µm", W / 2, 28);
    const bw = span / actual(), bh = Math.min(70, bw * .5);
    for (let i = 0; i < n; i++) { const bx = m + bw * i + bw / 2; bact(bx, H / 2 - 20, bw * .9, bh, ph + i); }
    g.strokeStyle = "#ffd75e"; g.lineWidth = 3; g.beginPath(); g.moveTo(m, H - 50); g.lineTo(m + span, H - 50); g.moveTo(m, H - 58); g.lineTo(m, H - 42); g.moveTo(m + span, H - 58); g.lineTo(m + span, H - 42); g.stroke();
    g.fillStyle = "#ffd75e"; g.textAlign = "center"; g.fillText(c.um + " µm", W / 2, H - 22);
    if (n) { g.fillStyle = "#63ebcd"; g.font = "800 26px 'Segoe UI',sans-serif"; g.fillText(n + (n === 1 ? " " : " ") + L("bacteria", "bacterias"), W / 2, H - 100 + 8 - (H - 100 - (H / 2 + bh)) * 0); }
  }
  function sel() { paintPills(); const c = C(), r = lab.sc[c.id]; slider.value = r ? r.guess : 10; gv.textContent = slider.value; slider.disabled = !!r; go.disabled = !!r; feed.innerHTML = r ? resultMsg(r) : ""; draw(r ? actual() : 0, 0); drawGraph(); }
  function resultMsg(r) { const a = actual(), vol = Math.round(Math.pow(C().um / BACT_UM, 3)); return `<span class="good">${L("You predicted", "Predijiste")} ${r.guess}; ${L("the answer is", "la respuesta es")} <b>${a}</b>. ${L("Width ÷ bacterium length = " + C().um + " ÷ " + BACT_UM + ". In 3D, roughly " + vol.toLocaleString() + " bacteria would fit inside this cell.", "Anchura ÷ longitud de la bacteria = " + C().um + " ÷ " + BACT_UM + ". En 3D cabrían unas " + vol.toLocaleString() + " bacterias dentro de esta célula.")}</span>`; }
  function drawGraph() {
    const pts = SCALE_CELLS.filter(c => lab.sc[c.id]).map(c => ({ x: c.um, y: Math.round(c.um / BACT_UM), c })); const X = v => 50 + v / 110 * 480, Y = v => 170 - v / 60 * 140;
    let s = `<rect width="560" height="200" fill="rgba(255,255,255,.04)" rx="10"/><line x1="50" y1="170" x2="540" y2="170" stroke="#9db4c4"/><line x1="50" y1="20" x2="50" y2="170" stroke="#9db4c4"/>`;
    [0, 25, 50, 75, 100].forEach(v => s += `<text x="${X(v)}" y="188" fill="#9db4c4" font-size="11" text-anchor="middle">${v}</text>`); [0, 20, 40, 60].forEach(v => s += `<text x="44" y="${Y(v) + 4}" fill="#9db4c4" font-size="11" text-anchor="end">${v}</text>`);
    s += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(110)}" y2="${Y(55)}" stroke="#ffd75e55" stroke-dasharray="5 4"/>`;
    pts.forEach(p => s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="8" fill="${p.c.color}" stroke="#fff" stroke-width="2"/><text x="${X(p.x)}" y="${Y(p.y) - 13}" fill="#fff" font-size="12" text-anchor="middle">${p.y}</text>`);
    svg.innerHTML = s; if (!pts.length) svg.insertAdjacentHTML("beforeend", `<text x="300" y="100" fill="#9db4c4" font-size="13" text-anchor="middle">${L("Your points will appear here.", "Tus puntos aparecerán aquí.")}</text>`);
  }
  slider.addEventListener("input", () => { gv.textContent = slider.value; });
  go.addEventListener("click", () => {
    if (anim) return; const c = C(), a = actual(), guess = +slider.value; go.disabled = true; slider.disabled = true;
    let t0 = performance.now(); const dur = reduced() ? 10 : 1800 + a * 40;
    anim = loop(() => { const p = clamp((performance.now() - t0) / dur, 0, 1), n = Math.floor(p * a + (p >= 1 ? 0 : 0)); draw(Math.min(a, Math.max(0, Math.round(p * a))), performance.now() / 200); if (p >= 1) { anim(); anim = null; finish(c, a, guess); } });
  });
  function finish(c, a, guess) {
    const err = Math.abs(guess - a) / a, pts = err <= .15 ? 20 : err <= .4 ? 12 : 6; lab.sc[c.id] = { guess, actual: a }; sim.saveState();
    addXp(10 + pts, go); burstAt(cv, c.color, 22); draw(a, 0); feed.innerHTML = resultMsg(lab.sc[c.id]) + `<br><span class="sc-hint">${err <= .15 ? L("Great estimate!", "¡Gran estimación!") : L("Close the gap next time: divide the width by the bacterium length.", "Acorta la diferencia la próxima vez: divide la anchura por la longitud de la bacteria.")}</span>`;
    sim.recordTrial({ station: L("Scale Lab", "Lab de escala"), cell: T(c.name) + " (" + c.um + " µm)", step: L("Bacteria across: predicted → measured", "Bacterias en fila: predicción → medida"), value: guess + " → " + a, result: L("Cell is " + a + "x longer than a bacterium", "La célula es " + a + " veces más larga que una bacteria") });
    drawGraph(); paintPills(); if (doneN() >= 3) { ctx.done("s4"); sim.toast(L("Eukaryotic cells are tens of times bigger than bacteria.", "Las células eucariotas son decenas de veces mayores que las bacterias."), "info"); } ctx.setStatus(4, doneN() + "/3");
  }
  sel();
  return () => { if (anim) { anim(); anim = null; } };
}

/* ================================================================== STATION 5: CRISIS CONTROL */
export function station5(box, ctx) {
  const { sim, lab, addXp } = ctx;
  lab.cr = lab.cr || {}; lab.crtry = lab.crtry || {};
  box.innerHTML = `<p class="sc-lede">${L("Six cells are in trouble. Read each emergency, then tap the part (or pick its name) that fixes it. Labels are hidden: this is what you really know.", "Seis células tienen problemas. Lee cada emergencia y toca la parte (o elige su nombre) que la resuelve. Las etiquetas están ocultas: aquí se ve lo que de verdad sabes.")}</p>
    <div class="sc-dots"></div><div class="sc-vacancy"><small>${L("Emergency", "Emergencia")}</small><b class="sc-prob"></b></div>
    <div class="sc-stage"></div><div class="sc-opts sc-copts"></div><div class="sc-feed" role="status" aria-live="polite"></div>`;
  const dotsEl = box.querySelector(".sc-dots"), prob = box.querySelector(".sc-prob"), stage = box.querySelector(".sc-stage"), opts = box.querySelector(".sc-copts"), feed = box.querySelector(".sc-feed");
  const as = artStage(stage); let t = .3, ci = CRISES.findIndex((c, i) => !lab.cr[i]); if (ci < 0) ci = CRISES.length - 1; let hint = 0, flashKey = null, flashUntil = 0;
  const solvedN = () => Object.keys(lab.cr).length;
  function paintDots() { dotsEl.innerHTML = CRISES.map((c, i) => `<i class="${lab.cr[i] ? "on" : i === ci ? "cur" : ""}"></i>`).join(""); }
  function loadCrisis() {
    const c = CRISES[ci]; as.setScene(c.scene); prob.textContent = T(c.prob); paintDots(); feed.innerHTML = ""; hint = 0;
    const sc = SCENES[c.scene], names = [...new Set(Object.keys(sc.parts).filter(k => !k.includes("#")).map(k => canon(sc, k)))];
    opts.innerHTML = shuffle(names, () => .5 + Math.sin(ci * 9.7 + names.length) / 2 * .99).map(k => `<button type="button" class="sc-opt" style="--c:#5bdfff" data-k="${esc(k)}">${esc(lbl(k))}</button>`).join("");
    opts.querySelectorAll(".sc-opt").forEach(b => b.addEventListener("click", () => attempt(b.dataset.k, b)));
    if (lab.cr[ci]) { feed.innerHTML = `<span class="good">✔ ${esc(T(c.fix))}</span>`; lockOpts(c.key); }
  }
  function lockOpts(key) { opts.querySelectorAll(".sc-opt").forEach(b => { b.disabled = true; if (b.dataset.k === key) b.classList.add("right"); }); }
  function attempt(k, el) {
    const c = CRISES[ci], sc = SCENES[c.scene]; if (lab.cr[ci]) return;
    if (k === c.key) {
      lab.cr[ci] = 1; sim.saveState(); addXp(hint ? 10 : 25, el); burstAt(el, "#7dffb4", 20); flashKey = k; flashUntil = performance.now() + 2200; lockOpts(k);
      sim.recordTrial({ station: L("Crisis Control", "Control de crisis"), cell: T(SCENES[c.scene].name), step: T(c.prob).split("?")[0].split(".")[0], value: lbl(k), result: hint ? L("Fixed after " + hint + " wrong", "Resuelto tras " + hint + " fallos") : L("Fixed first try", "Resuelto a la primera") });
      feed.innerHTML = `<span class="good">✔ ${L("Emergency fixed!", "¡Emergencia resuelta!")} ${esc(T(c.fix))}</span>` + (ci < CRISES.length - 1 ? `<button type="button" class="sc-btn" data-n>${L("Next emergency", "Siguiente emergencia")}</button>` : "");
      feed.querySelector("[data-n]")?.addEventListener("click", () => { ci = CRISES.findIndex((x, i) => !lab.cr[i]); if (ci < 0) ci = CRISES.length - 1; loadCrisis(); });
      paintDots(); if (solvedN() >= CRISES.length) ctx.done("s5"); ctx.setStatus(5, solvedN() + "/" + CRISES.length);
    } else {
      hint++; lab.crtry[ci] = hint; sim.saveState(); shake(stage); shake(el);
      sim.recordTrial({ station: L("Crisis Control", "Control de crisis"), cell: T(SCENES[c.scene].name), step: T(c.prob).split("?")[0].split(".")[0], value: lbl(k), result: L("Incorrect", "Incorrecto") });
      const fact = sc.parts[k] || sc.parts[Object.keys(sc.parts).find(x => canon(sc, x) === k)];
      feed.innerHTML = `<span class="bad">${L("That is the", "Eso es")} <b>${esc(lbl(k))}</b>${fact ? ": " + esc(T(fact)) : ""} ${L("Not what this emergency needs.", "No es lo que necesita esta emergencia.")}</span>`;
      if (hint >= 2) { flashKey = c.key; flashUntil = performance.now() + 3000; feed.innerHTML += `<br><span class="sc-hint">${L("Hint: the correct dot is pulsing.", "Pista: el punto correcto está parpadeando.")}</span>`; }
    }
  }
  const hotEls = {};
  loadCrisis();
  const stop = loop(dt => {
    if (!reduced()) t = (t + dt / 9) % 1; else t = .45;
    const c = CRISES[ci], sc = SCENES[c.scene], tg = as.draw(t, true), used = new Set();
    if (as.hots.dataset.scene !== String(ci)) { as.hots.innerHTML = ""; as.hots.dataset.scene = String(ci); Object.keys(hotEls).forEach(k => delete hotEls[k]); }
    tg.forEach((g, n) => {
      const ck = canon(sc, g.key); if (used.has(ck) || !(sc.parts[g.key] || sc.parts[ck])) return; used.add(ck);
      let el = hotEls[ck]; if (!el) { el = document.createElement("button"); el.type = "button"; el.className = "sc-hot sc-hot--q"; el.textContent = "?"; el.setAttribute("aria-label", L("Part to tap", "Parte para tocar")); el.addEventListener("click", () => attempt(ck, el)); as.hots.append(el); hotEls[ck] = el; }
      el.style.left = g.x * 100 + "%"; el.style.top = g.y * 100 + "%"; el.classList.toggle("pulse", performance.now() < flashUntil && flashKey === ck);
    });
  });
  return stop;
}
