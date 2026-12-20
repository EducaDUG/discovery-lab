/* Flowering Plants Lab - the five stations (Investigate stage).
   Each station function (box, ctx) builds its UI into `box` and returns a stop() cleanup.
   Progress lives in ctx.lab (= sim.state.lab). Animation loops only DRAW. */
import { createFlowerArt, ES_LABELS } from "./flower-art.js?v=2";
import { SCENES, PARTS, PHOTOS, JOURNEY, JOURNEY_NAMES, SORT, LABS } from "./flower-data.js?v=2";
import { L, T, esc, reduced, shuffle, burstAt, shake, clamp } from "./kit.js?v=1";
import { getLang } from "../../../../../../../../engine/i18n.js?v=10";
import CREDITS from "./credits.js?v=1";

const es = () => getLang() === "es";
const first = s => { const i = s.indexOf(". "); return i > 0 ? s.slice(0, i + 1) : s; };
const tk = k => (es() && ES_LABELS[k]) || k;
/* ------------------------------------------------------------- thumbnails of the artwork */
const _thumbs = new Map(); let _tcv = null, _tart = null;
export function thumb(i) {
  if (!_thumbs.has(i)) {
    if (!_tcv) { _tcv = document.createElement("canvas"); _tcv.width = 408; _tcv.height = 160; _tart = createFlowerArt(_tcv); }
    _tart.setLang(es()); _tart.renderArt(i, .45, { hidden: true });
    _thumbs.set(i, _tcv.toDataURL("image/jpeg", .82));
  }
  return _thumbs.get(i);
}

/* a cosmetic loop that is cancelled by the returned stop() */
function loop(fn) {
  let raf = 0, alive = true, last = performance.now();
  const tick = now => { if (!alive) return; const dt = Math.min(100, now - last) / 1000; last = now; fn(dt); raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

/* ================================================================== STATION 1: CELL THEATRE */
export function station1(box, ctx) {
  const { sim, lab, addXp } = ctx;
  lab.studied = lab.studied || {};
  let idx = lab.cur || 0, playing = !reduced(), speed = 1, t = .6;
  const need = 5;
  box.innerHTML = `<p class="sc-lede">${L("Eight animated scenes follow a flower from pollen to fruit. Pick a scene, watch it, and tap every glowing dot to find out what that part does. Complete " + need + " scenes to finish this station.", "Ocho escenas animadas siguen a una flor desde el polen hasta el fruto. Elige una escena, mírala y toca cada punto brillante para saber qué hace esa parte. Completa " + need + " escenas para terminar esta estación.")}</p>
    <div class="sc-pills" role="tablist"></div>
    <div class="sc-stage"><canvas width="1632" height="640" role="img"></canvas><div class="sc-hots"></div></div>
    <div class="sc-ctrl"><button type="button" class="sc-btn sc-btn--ghost" data-a="prev" aria-label="${L("Previous scene", "Escena anterior")}">←</button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="play"></button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="slow"></button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="next" aria-label="${L("Next scene", "Escena siguiente")}">→</button></div>
    <div class="sc-card" role="status" aria-live="polite"></div><div class="sc-adapt"></div>`;
  const cv = box.querySelector("canvas"), art = createFlowerArt(cv); art.setLang(es());
  const pills = box.querySelector(".sc-pills"), hotsEl = box.querySelector(".sc-hots"), card = box.querySelector(".sc-card"), adapt = box.querySelector(".sc-adapt");
  const playBtn = box.querySelector('[data-a=play]'), slowBtn = box.querySelector('[data-a=slow]');
  const isDone = i => Object.keys(SCENES[i].parts).every(k => lab.studied[i] && lab.studied[i][k]);
  const doneCount = () => SCENES.filter((_, i) => isDone(i)).length;
  let hots = {};
  const paintCtl = () => { playBtn.textContent = playing ? L("Pause", "Pausa") : L("Play", "Reproducir"); slowBtn.textContent = speed === 1 ? L("Slow motion", "Cámara lenta") : L("Normal speed", "Velocidad normal"); };
  function paintPills() {
    pills.innerHTML = SCENES.map((c, i) => `<button type="button" role="tab" class="sc-pill ${i === idx ? "is-on" : ""} ${isDone(i) ? "done" : ""}" data-i="${i}" style="--c:${c.color}" aria-selected="${i === idx}">${isDone(i) ? "★ " : ""}${esc(T(c.name))}</button>`).join("");
    pills.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => select(+b.dataset.i)));
  }
  function showAdapt() {
    const c = SCENES[idx];
    adapt.innerHTML = isDone(idx) ? `<div class="sc-unlock"><b>★ ${L("Scene complete:", "Escena completada:")} ${esc(T(c.name))}</b><p>${esc(T(c.job))}.</p><ul>${Object.keys(c.parts).map(k => `<li><b>${esc(tk(k))}</b> → ${esc(T(c.parts[k]))}</li>`).join("")}</ul></div>` : "";
  }
  function select(i) {
    idx = i; lab.cur = i; sim.saveState(); t = .6;
    hotsEl.innerHTML = ""; hots = {};
    const c = SCENES[i];
    Object.keys(c.parts).forEach((k, n) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "sc-hot"; b.textContent = n + 1; b.hidden = true;
      b.setAttribute("aria-label", `${L("Find out about", "Descubre")} ${n + 1}`);
      b.addEventListener("click", () => found(k, b));
      hots[k] = b; if (lab.studied[i] && lab.studied[i][k]) b.classList.add("seen"); hotsEl.append(b);
    });
    cv.setAttribute("aria-label", `${T(c.name)}: ${T(c.job)}`);
    card.innerHTML = `<b>${esc(T(c.name))}</b><br>${esc(es() ? c.cap[2] : c.cap[0])}<br><span style="opacity:.85">${esc(es() ? c.cap[3] : c.cap[1])}</span> <i>${L("Tap a glowing dot.", "Toca un punto brillante.")}</i>`;
    paintPills(); showAdapt(); frame();
  }
  function found(k, b) {
    const c = SCENES[idx]; card.innerHTML = `<b>${esc(tk(k))}</b>: ${esc(T(c.parts[k]))}`;
    burstAt(b, c.color, 10);
    lab.studied[idx] = lab.studied[idx] || {};
    if (!lab.studied[idx][k]) {
      lab.studied[idx][k] = 1; b.classList.add("seen"); sim.saveState();
      sim.recordTrial({ station: L("1 Theatre", "1 Teatro"), part: T(c.name), step: tk(k), value: "", result: first(T(c.parts[k])) });
      addXp(10, b);
      if (isDone(idx)) { addXp(25, b); sim.toast(L(`${T(c.name)} complete!`, `¡${T(c.name)} completada!`), "success"); paintPills(); showAdapt(); burstAt(card, "#ffd75e", 22); }
      if (doneCount() >= need) ctx.done("s1");
      status();
    }
  }
  const status = () => { const n = doneCount(); ctx.setStatus(1, `${n}/${need}`); };
  function frame() {
    const tags = art.renderArt(idx, t % 1);
    const c = SCENES[idx], placed = [];
    for (const k in hots) {
      const g = tags.find(x => x.key === k || (c.alias && c.alias[x.key] === k)), b = hots[k];
      if (!g) { b.hidden = true; continue; }
      let x = clamp(g.x, .03, .97); const y = clamp(g.y, .06, .94);
      while (placed.some(p => Math.abs(p[0] - x) < .05 && Math.abs(p[1] - y) < .12)) x += .05;
      placed.push([x, y]); b.hidden = false; b.style.left = x * 100 + "%"; b.style.top = y * 100 + "%";
    }
  }
  box.querySelector('[data-a=prev]').addEventListener("click", () => select((idx + 7) % 8));
  box.querySelector('[data-a=next]').addEventListener("click", () => select((idx + 1) % 8));
  playBtn.addEventListener("click", () => { playing = !playing; paintCtl(); });
  slowBtn.addEventListener("click", () => { speed = speed === 1 ? .35 : 1; paintCtl(); });
  paintCtl(); select(idx); status();
  const stop = loop(dt => { if (playing) { t += dt * speed / art.seconds; frame(); } });
  return stop;
}
/* ================================================================== STATION 2: MYSTERY PART */
export function station2(box, ctx) {
  const { sim, lab, addXp } = ctx; const ROUNDS = 8;
  if (!lab.m) lab.m = { order: shuffle(PARTS.map((_, i) => i)), i: 0, score: 0, streak: 0, best: 0, ok: 0 };
  const m = lab.m; let stop = null, t = .45;
  box.innerHTML = `<p class="sc-lede">${L("The labels have been switched off! A gold ring marks one part of the flower. Name it. Stuck? Open a clue: it costs a few points, never your progress.", "¡Se han apagado las etiquetas! Un anillo dorado señala una parte de la flor. Ponle nombre. ¿Atascado? Abre una pista: cuesta unos puntos, nunca tu progreso.")}</p><div class="sc-round"></div>`;
  const root = box.querySelector(".sc-round");
  function round() {
    stop && stop();
    if (m.i >= ROUNDS) return summary();
    const pi = m.order[m.i], p = PARTS[pi]; let answered = false, hint = false;
    const opts = shuffle([pi, ...shuffle(PARTS.map((_, k) => k).filter(k => k !== pi)).slice(0, 3)]);
    root.innerHTML = `<div class="sc-rhead"><span>${L("Round", "Ronda")} <b>${m.i + 1}/${ROUNDS}</b></span><span>${L("Score", "Puntos")} <b>${m.score}</b></span><span>${L("Streak", "Racha")} <b>${m.streak}</b></span></div>
      <div class="sc-stage"><canvas width="1632" height="640" role="img" aria-label="${L("A flower with one part ringed", "Una flor con una parte señalada")}"></canvas><div class="sc-marks"><i class="sc-ring hint"></i></div></div>
      <div class="sc-clues"></div>
      <div class="sc-opts" role="group" aria-label="${L("Which part is ringed?", "¿Qué parte está señalada?")}">${opts.map(k => `<button type="button" class="sc-opt" data-k="${k}" style="--c:#ffce6b">${esc(T(PARTS[k].name))}</button>`).join("")}</div>
      <div class="sc-feed" role="status" aria-live="polite"></div>`;
    const art = createFlowerArt(root.querySelector("canvas")); art.setLang(es());
    const ring = root.querySelector(".sc-ring"), clue = root.querySelector(".sc-clues"), feed = root.querySelector(".sc-feed");
    const draw = tt => { const g = art.renderArt(p.scene, tt, { hidden: true }).find(x => x.key === p.key); if (g) ring.style.cssText = `left:${g.x * 100}%;top:${g.y * 100}%;width:7%;aspect-ratio:1/1`; };
    const paintClue = () => { clue.innerHTML = hint ? `<p class="sc-clue"><b>${L("Clue", "Pista")}</b> ${esc(T(p.clue))}</p>` : answered ? "" : `<button type="button" class="sc-btn sc-btn--ghost">${L("Open a clue", "Abrir una pista")} (-10)</button>`; const h = clue.querySelector("button"); if (h) h.addEventListener("click", () => { hint = true; paintClue(); }); };
    paintClue(); draw(t);
    stop = loop(dt => { if (!reduced()) t += dt / art.seconds; draw(t % 1); });
    root.querySelectorAll(".sc-opt").forEach(b => b.addEventListener("click", () => {
      if (answered) return; answered = true; const pick = +b.dataset.k, ok = pick === pi, pts = ok ? (hint ? 20 : 30) : 0;
      root.querySelectorAll(".sc-opt").forEach(o => { o.disabled = true; if (+o.dataset.k === pi) o.classList.add("right"); });
      if (ok) { m.score += pts; m.streak++; m.best = Math.max(m.best, m.streak); m.ok++; burstAt(b, "#ffd75e", 20); addXp(pts, b); feed.innerHTML = `<b class="good">${L("Yes!", "¡Sí!")} +${pts}</b> ${esc(T(p.hook))}`; }
      else { m.streak = 0; b.classList.add("wrong"); shake(b); feed.innerHTML = `<b class="bad">${L("Not this time.", "Esta vez no.")}</b> ${L("It was:", "Era:")} <b>${esc(T(p.name))}</b>. ${esc(T(p.hook))}`; }
      sim.recordTrial({ station: L("2 Mystery part", "2 Parte misteriosa"), part: T(p.name), step: `${L("Round", "Ronda")} ${m.i + 1}`, value: pts, result: ok ? L("correct", "correcto") : L(`missed (chose ${T(PARTS[pick].name)})`, `fallo (eligió ${T(PARTS[pick].name)})`) });
      m.i++; sim.saveState(); paintClue();
      const nx = document.createElement("button"); nx.type = "button"; nx.className = "sc-btn"; nx.textContent = m.i >= ROUNDS ? L("See my result", "Ver mi resultado") : L("Next one", "Siguiente"); nx.addEventListener("click", round); feed.append(nx);
    }));
  }
  function summary() {
    const acc = Math.round(m.ok / ROUNDS * 100);
    root.innerHTML = `<div class="sc-finish2"><b>${L("Mystery parts solved!", "¡Partes misteriosas resueltas!")}</b><div class="sc-stats"><span>${L("Score", "Puntos")}<b>${m.score}</b></span><span>${L("Correct", "Aciertos")}<b>${m.ok}/${ROUNDS}</b></span><span>${L("Best streak", "Mejor racha")}<b>${m.best}</b></span></div>
      <button type="button" class="sc-btn sc-btn--ghost" data-again>${L("Play again in a new order", "Jugar otra vez en otro orden")}</button></div>`;
    ctx.setStatus(2, `${acc}%`); ctx.done("s2");
    root.querySelector("[data-again]").addEventListener("click", () => { delete lab.m; sim.saveState(); station2(box, ctx); });
  }
  round();
  return () => stop && stop();
}

/* ================================================================== STATION 3: PHOTO LAB (real photographs) */
export function station3(box, ctx) {
  const { sim, lab, addXp } = ctx; lab.ph = lab.ph || {}; let cur = lab.phcur || 0; const total = PHOTOS.reduce((n, p) => n + p.prompts.length, 0); const misses = {};
  box.innerHTML = `<p class="sc-lede">${L("These are REAL photographs. Read the task, then tap the right place on the photo.", "Estas son fotografías REALES. Lee la tarea y toca el lugar correcto de la foto.")}</p><div class="sc-pills sc-pills--photo"></div><div class="sc-pbody"></div>`;
  const pills = box.querySelector(".sc-pills"), body = box.querySelector(".sc-pbody");
  const key = (pi, qi) => `${PHOTOS[pi].id}${qi}`;
  const count = () => Object.keys(lab.ph).length;
  function paint() {
    const p = PHOTOS[cur];
    pills.innerHTML = PHOTOS.map((q, i) => { const dn = q.prompts.every((_, k) => lab.ph[key(i, k)]); return `<button type="button" class="sc-pill ${i === cur ? "is-on" : ""} ${dn ? "done" : ""}" data-i="${i}" style="--c:${SCENES[q.scene].color}">${dn ? "★ " : ""}${esc(T(q.name))}</button>`; }).join("");
    pills.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => { cur = +b.dataset.i; lab.phcur = cur; sim.saveState(); paint(); }));
    const qi = p.prompts.findIndex((_, k) => !lab.ph[key(cur, k)]); const cr = CREDITS[p.id];
    body.innerHTML = `<div class="sc-task" role="status" aria-live="polite"><b>${qi < 0 ? L("Photo complete ★", "Foto completa ★") : `${L("Task", "Tarea")} ${qi + 1}/${p.prompts.length}`}</b> ${qi < 0 ? esc(T(p.name)) : esc(T(p.prompts[qi].q))}</div>
      <div class="sc-photo"><img src="photos/${p.id}.jpg" alt="${esc(T(p.alt))}" draggable="false"><div class="sc-marks"></div></div><div class="sc-feed"></div>
      <p class="sc-credit">${L("Photo", "Foto")}: ${esc(cr.who)}, ${cr.licUrl ? `<a href="${cr.licUrl}" target="_blank" rel="noopener">${esc(cr.lic)}</a>` : esc(cr.lic)}, <a href="${cr.page}" target="_blank" rel="noopener">Wikimedia Commons</a>.</p>`;
    const wrap = body.querySelector(".sc-photo"), img = wrap.querySelector("img"), marks = wrap.querySelector(".sc-marks"), feed = body.querySelector(".sc-feed");
    const ring = (fx, fy, fr, cls) => { const d = document.createElement("i"); d.className = "sc-ring " + cls; d.style.cssText = `left:${fx * 100}%;top:${fy * 100}%;width:${fr * 200}%;aspect-ratio:1/1`; marks.append(d); return d; };
    p.prompts.forEach((pr, k) => { if (lab.ph[key(cur, k)]) { const t0 = pr.t[0]; ring(t0[0], t0[1], t0[2], "ok"); } });
    if (qi < 0) return;
    const pr = p.prompts[qi], mk = key(cur, qi);
    wrap.addEventListener("click", e => {
      if (lab.ph[mk]) return; const r = img.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const hit = pr.t.find(([fx, fy, fr]) => Math.hypot(x - fx * r.width, y - fy * r.height) <= fr * r.width);
      if (hit) {
        const first1 = !misses[mk]; lab.ph[mk] = first1 ? "first" : "hint"; sim.saveState();
        const rg = ring(hit[0], hit[1], hit[2], "ok"); burstAt(rg, "#7dffb4", 16); addXp(first1 ? 15 : 8, rg);
        sim.recordTrial({ station: L("3 Photo lab", "3 Lab de fotos"), part: T(p.name), step: T(pr.q), value: misses[mk] || 0, result: first1 ? L("found first try", "encontrado a la primera") : L("found after hints", "encontrado con pistas") });
        sim.toast(T(pr.ok), "success"); ctx.setStatus(3, `${count()}/${total}`); if (count() >= total) ctx.done("s3"); setTimeout(paint, 900);
      } else {
        misses[mk] = (misses[mk] || 0) + 1; const rg = ring((x / r.width), (y / r.height), .06, "bad"); shake(wrap); setTimeout(() => rg.remove(), 900);
        feed.innerHTML = `<b class="bad">${L("Not quite.", "Casi.")}</b> ${esc(T(pr.hint))}`;
        if (misses[mk] >= 2) { const t0 = pr.t[0]; const g = ring(t0[0], t0[1], t0[2], "hint"); setTimeout(() => g.remove(), 2600); }
      }
    });
  }
  paint(); ctx.setStatus(3, `${count()}/${total}`);
  return () => {};
}

/* ================================================================== STATION 4: JOURNEY + SORTING */
export function station4(box, ctx) {
  const { sim, lab, addXp } = ctx;
  if (!lab.j) lab.j = { pool: shuffle(JOURNEY), n: 0, tries: 0, sorted: {}, sortTries: 0 };
  const j = lab.j, BINS = [L("Male (stamen)", "Masculino (estambre)"), L("Female (carpel)", "Femenino (carpelo)"), L("Neither", "Ninguno")];
  box.innerHTML = `<p class="sc-lede">${L("Two jobs. First tap the five events in the order they happen. Then sort each flower part into male, female or neither.", "Dos retos. Primero toca los cinco sucesos en el orden en que ocurren. Luego clasifica cada parte en masculina, femenina o ninguna.")}</p><div class="sc-jobs"></div>`;
  const root = box.querySelector(".sc-jobs");
  const status = () => { ctx.setStatus(4, `${j.n + Object.keys(j.sorted).length}/${JOURNEY.length + SORT.length}`); if (j.n >= JOURNEY.length && Object.keys(j.sorted).length >= SORT.length) ctx.done("s4"); };
  function paint() {
    if (j.n < JOURNEY.length) {
      root.innerHTML = `<div class="sc-vacancy"><small>${L("Step", "Paso")} ${j.n + 1}/${JOURNEY.length}</small><b>${L("What happens next?", "¿Qué pasa ahora?")}</b></div><ol class="sc-done">${JOURNEY.slice(0, j.n).map(i => `<li>${esc(T(JOURNEY_NAMES[i]))}</li>`).join("")}</ol><div class="sc-cards">${j.pool.filter(i => JOURNEY.indexOf(i) >= j.n).map(i => `<button type="button" class="sc-cc" data-i="${i}" style="--c:${SCENES[i].color}"><img src="${thumb(i)}" alt=""><b>${esc(T(JOURNEY_NAMES[i]))}</b></button>`).join("")}</div><div class="sc-feed" role="status" aria-live="polite"></div>`;
      root.querySelectorAll(".sc-cc").forEach(b => b.addEventListener("click", () => {
        const i = +b.dataset.i;
        if (i === JOURNEY[j.n]) { burstAt(b, "#7dffb4", 14); addXp(j.tries ? 8 : 15, b); sim.recordTrial({ station: L("4 Journey", "4 Recorrido"), part: L("Order of events", "Orden de sucesos"), step: `${L("Step", "Paso")} ${j.n + 1}`, value: j.tries, result: T(JOURNEY_NAMES[i]) }); j.n++; j.tries = 0; sim.saveState(); status(); paint(); }
        else { j.tries++; sim.saveState(); b.classList.add("wrong"); shake(b); root.querySelector(".sc-feed").innerHTML = `<b class="bad">${L("Not yet.", "Todavía no.")}</b> ${L("Something else has to happen first.", "Antes tiene que pasar otra cosa.")}`; }
      }));
      return;
    }
    const next = SORT.findIndex((_, k) => !j.sorted[k]);
    if (next < 0) { root.innerHTML = `<div class="sc-finish2"><b>${L("Journey complete and every part sorted!", "¡Recorrido completo y todas las partes clasificadas!")}</b><p>${L("Stamen = anther + filament (male). Carpel = stigma + style + ovary with ovules (female). Petals and sepals are neither.", "Estambre = antera + filamento (masculino). Carpelo = estigma + estilo + ovario con óvulos (femenino). Pétalos y sépalos no son ni lo uno ni lo otro.")}</p></div>`; return; }
    const it = SORT[next];
    root.innerHTML = `<div class="sc-vacancy"><small>${L("Sort", "Clasifica")} ${next + 1}/${SORT.length}</small><b>${esc(L(it[0], it[1]))}</b></div><div class="sc-feats">${BINS.map((n, k) => `<button type="button" class="sc-feat" data-k="${k}">${n}</button>`).join("")}</div><div class="sc-feed" role="status" aria-live="polite"></div>`;
    root.querySelectorAll(".sc-feat").forEach(b => b.addEventListener("click", () => {
      const k = +b.dataset.k;
      if (k === it[2]) { burstAt(b, "#7dffb4", 14); addXp(j.sortTries ? 5 : 10, b); sim.recordTrial({ station: L("4 Sorting", "4 Clasificar"), part: L(it[0], it[1]), step: L("Sort", "Clasifica"), value: j.sortTries, result: BINS[k] }); j.sorted[next] = 1; j.sortTries = 0; sim.saveState(); status(); paint(); }
      else { j.sortTries++; b.classList.add("wrong"); b.disabled = true; shake(b); root.querySelector(".sc-feed").innerHTML = `<b class="bad">${L("Not there.", "Ahí no.")}</b> ${L("Ask: does it make pollen, hold the egg cell, or neither?", "Pregúntate: ¿fabrica polen, guarda la ovocélula o ninguna de las dos?")}`; }
    }));
  }
  paint(); status();
  return () => {};
}

/* ================================================================== STATION 5: ADAPTATION LAB (experiments with data) */
export function station5(box, ctx) {
  const { sim, lab, addXp } = ctx; lab.lb = lab.lb || { tab: 0, met: {}, runs: {} }; const S = lab.lb;
  let running = false, runStart = 0, stopLoop = null;
  box.innerHTML = `<p class="sc-lede">${L("Run three experiments on flower reproduction. Change one setting, press RUN, and read the result. Meet the target in all three. These are simplified models, not real measurements.", "Haz tres experimentos sobre la reproducción de las flores. Cambia un ajuste, pulsa EJECUTAR y lee el resultado. Alcanza el objetivo en los tres. Son modelos simplificados, no medidas reales.")}</p>
    <div class="sc-pills sc-pills--lab"></div><div class="sc-labbody"></div>`;
  const pills = box.querySelector(".sc-pills"), body = box.querySelector(".sc-labbody");
  function paint() {
    stopLoop && stopLoop(); const ex = LABS[S.tab];
    pills.innerHTML = LABS.map((e, i) => `<button type="button" class="sc-pill ${i === S.tab ? "is-on" : ""} ${S.met[e.id] ? "done" : ""}" data-i="${i}" style="--c:${SCENES[e.scene].color}">${S.met[e.id] ? "★ " : ""}${esc(T(e.title))}</button>`).join("");
    pills.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => { if (running) return; S.tab = +b.dataset.i; sim.saveState(); paint(); }));
    const runs = (S.runs[ex.id] = S.runs[ex.id] || []);
    const cur = { v: runs.length ? runs[runs.length - 1].v : ex.start, light: runs.length && runs[runs.length - 1].light != null ? runs[runs.length - 1].light : 50 };
    body.innerHTML = `<div class="sc-ask"><b>${esc(T(ex.ask))}</b></div>
      <div class="sc-labgrid"><div class="sc-stage sc-stage--lab"><canvas width="720" height="340" role="img" aria-label="${esc(T(ex.title))}"></canvas></div>
      <div class="sc-panel"><label class="sc-lab" for="sc-v">${esc(T(ex.label))}: <b id="sc-vv"></b></label><input id="sc-v" type="range" min="${ex.min}" max="${ex.max}" step="${ex.step}" value="${cur.v}">
        ${ex.light ? `<label class="sc-lab" for="sc-l">${L("Light level", "Nivel de luz")}: <b id="sc-lv"></b></label><input id="sc-l" type="range" min="0" max="100" step="25" value="${cur.light}">` : ""}
        <div class="sc-meter" aria-hidden="true"><i class="sc-meter__fill"></i><em class="sc-meter__mark" style="left:${ex.demand / ex.scale * 100}%"></em></div>
        <p class="sc-readout"><span>${esc(T(ex.outLabel))}: <b id="sc-out">-</b> ${esc(T(ex.outUnit))}</span><span>${L("Target", "Objetivo")}: <b>${ex.demand}</b> ${esc(T(ex.outUnit))}</span></p>
        <button type="button" class="sc-btn sc-btn--big" id="sc-run">${L("RUN the test", "EJECUTAR la prueba")}</button><div class="sc-feed" role="status" aria-live="polite"></div></div></div>
      <div class="sc-graphwrap"><p class="sc-gt">${L("Your results so far", "Tus resultados hasta ahora")}</p><svg class="sc-graph" viewBox="0 0 420 170" role="img" aria-label="${L("Scatter graph of your runs", "Gráfico de dispersión de tus pruebas")}"></svg></div>`;
    const cv = body.querySelector("canvas"), g = cv.getContext("2d"), vEl = body.querySelector("#sc-v"), lEl = body.querySelector("#sc-l"), feed = body.querySelector(".sc-feed"), fill = body.querySelector(".sc-meter__fill");
    const scaleMax = ex.scale;
    const model = () => ex.model(+vEl.value, lEl ? +lEl.value : 100);
    const readout = () => { const r = model(); body.querySelector("#sc-vv").textContent = `${vEl.value}${ex.unit ? " " + ex.unit : ""}`; if (lEl) body.querySelector("#sc-lv").textContent = lEl.value + "%"; body.querySelector("#sc-out").textContent = r.out; fill.style.width = clamp(r.out / scaleMax * 100, 0, 100) + "%"; fill.classList.toggle("ok", r.out >= ex.demand); };
    vEl.addEventListener("input", readout); lEl && lEl.addEventListener("input", readout); readout();
    function graph() {
      const svg = body.querySelector(".sc-graph"), xs = ex.max - ex.min, ymax = scaleMax; const X = v => 40 + (v - ex.min) / xs * 360, Y = o => 140 - clamp(o / ymax, 0, 1) * 120;
      svg.innerHTML = `<line x1="40" y1="140" x2="400" y2="140" stroke="#9db4c4"/><line x1="40" y1="20" x2="40" y2="140" stroke="#9db4c4"/><line x1="40" y1="${Y(ex.demand)}" x2="400" y2="${Y(ex.demand)}" stroke="#ff8a8a" stroke-dasharray="5 4"/><text x="404" y="${Y(ex.demand) + 4}" fill="#ff8a8a" font-size="10">${L("target", "objetivo")}</text>
        <text x="220" y="165" text-anchor="middle" fill="#c8dbe6" font-size="11">${esc(T(ex.label))}${ex.unit ? " (" + ex.unit + ")" : ""}</text><text x="10" y="80" fill="#c8dbe6" font-size="11" transform="rotate(-90 10 80)" text-anchor="middle">${esc(T(ex.outLabel))}</text>
        ${runs.map(r => `<circle cx="${X(r.v)}" cy="${Y(r.out)}" r="6" fill="${r.out >= ex.demand ? "#7dffb4" : ex.light ? `hsl(${40 + r.light * .4} 90% 60%)` : "#ffd75e"}" stroke="#04202c"/>`).join("")}`;
    }
    graph();
    /* cosmetic drawing */
    let ph = 0;
    stopLoop = loop(dt => { ph += dt; drawLab(g, ex, +vEl.value, lEl ? +lEl.value : 100, ph, running ? Math.min(1, (performance.now() - runStart) / 2600) : -1, model().out >= ex.demand); });
    if (reduced()) drawLab(g, ex, +vEl.value, lEl ? +lEl.value : 100, 1, -1, false);
    body.querySelector("#sc-run").addEventListener("click", ev => {
      if (running) return; running = true; runStart = performance.now(); ev.target.disabled = true; feed.textContent = L("Running the test...", "Ejecutando la prueba...");
      const v = +vEl.value, light = lEl ? +lEl.value : null;
      setTimeout(() => {
        running = false; ev.target.disabled = false; const r = ex.model(v, light == null ? 100 : light); const ok = r.out >= ex.demand;
        runs.push({ v, light, out: r.out }); sim.saveState(); graph();
        sim.recordTrial({ station: L("5 Experiment lab", "5 Lab de experimentos"), part: T(ex.title), step: `${T(ex.label)} = ${v}${ex.unit ? " " + ex.unit : ""}${light != null ? `, ${L("light", "luz")} ${light}%` : ""}`, value: r.out, result: ok ? L("target met", "objetivo alcanzado") : L(`short by ${ex.demand - r.out}`, `faltan ${ex.demand - r.out}`) });
        if (ok) { feed.innerHTML = `<b class="good">${L("Target met!", "¡Objetivo alcanzado!")}</b> ${r.out} ≥ ${ex.demand}. ${L("Now try another setting: does it still work?", "Prueba otro ajuste: ¿sigue funcionando?")}`; burstAt(fill, "#7dffb4", 22); addXp(S.met[ex.id] ? 5 : 30, fill); S.met[ex.id] = true; sim.saveState(); }
        else { feed.innerHTML = `<b class="bad">${L("Not enough yet.", "Todavía no basta.")}</b> ${L(`You made ${r.out}, the target is ${ex.demand}. Try a different setting.`, `Lograste ${r.out}, el objetivo es ${ex.demand}. Prueba otro ajuste.`)}`; shake(body.querySelector(".sc-meter")); addXp(5, fill); }
        ctx.setStatus(5, `${LABS.filter(e => S.met[e.id]).length}/3`); paintPillsOnly();
        if (LABS.every(e => S.met[e.id])) ctx.done("s5");
      }, reduced() ? 150 : 2600);
    });
  }
  function paintPillsOnly() { pills.querySelectorAll(".sc-pill").forEach((b, i) => { const e = LABS[i]; b.classList.toggle("done", !!S.met[e.id]); b.textContent = (S.met[e.id] ? "★ " : "") + T(e.title); }); }
  paint(); ctx.setStatus(5, `${LABS.filter(e => S.met[e.id]).length}/3`);
  return () => stopLoop && stopLoop();
}

/* ---- drawing for the lab canvases (cosmetic) ---- */
function drawLab(g, ex, v, light, ph, prog, met) {
  const W = 720, H = 340; g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = "round";
  const running = prog >= 0, p = running ? prog : 0, out = ex.model(v).out;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#071a2e"); bg.addColorStop(1, "#0d2b25"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const grain = (x, y, r) => { g.fillStyle = "#ffc436"; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, d = i % 2 ? r : r * 1.3; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); };
  if (ex.id === "tube") {
    for (let i = 0; i < v * 2; i++) { g.fillStyle = "#ffffff44"; g.fillRect((i * 131) % W, (i * 67 + ph * 12) % H, 5, 5); }
    const shown = running ? out * p : out;
    for (let k = 0; k < 3; k++) { const x = 90, y = 70 + k * 95, len = shown * 3.6 * (1 - k * .12); g.strokeStyle = "#ffc886"; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y); for (let s = 0; s <= len; s += 8) g.lineTo(x + s, y + Math.sin(s / 34 + k) * 9); g.stroke(); grain(x, y, 24); }
  } else if (ex.id === "seeds") {
    g.fillStyle = "#2f8a45"; g.strokeStyle = "#cfffa0"; g.lineWidth = 4; g.beginPath(); g.ellipse(360, 225, 190, 90, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.rect(345, 60, 30, 76); g.fill(); g.stroke();
    for (let i = 0; i < Math.min(v, 30); i++) grain(300 + (i % 10) * 13, 52 - Math.floor(i / 10) * 13 + Math.sin(ph * 2 + i), 5);
    for (let i = 0; i < 12; i++) { const x = 250 + (i % 6) * 44, y = 200 + Math.floor(i / 6) * 52, full = i < (running ? Math.floor(out * p) : out); g.fillStyle = full ? "#ffb36b" : "#ffffff33"; g.beginPath(); g.ellipse(x, y, 16, 22, .2, 0, 7); g.fill(); }
  } else {
    const r = 18 + v * 2.2;
    for (let i = 0; i < 7; i++) { g.save(); g.translate(230, 170); g.rotate(i * .898 + Math.sin(ph) * .03); g.fillStyle = "#ff7ea0"; g.beginPath(); g.ellipse(0, -r * .75, r * .42, r * .75, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = "#ffd75e"; g.beginPath(); g.arc(230, 170, 24, 0, 7); g.fill();
    for (let i = 0; i < out; i++) { const a = ph * .7 + i * 2.4, d = 60 + (i * 29) % 260, x = 230 + Math.cos(a) * d * 1.4, y = 170 + Math.sin(a * 1.3) * d * .45; g.fillStyle = "#ffffff88"; g.beginPath(); g.ellipse(x - 2, y - 8, 8, 4, -.5, 0, 7); g.fill(); g.fillStyle = "#ffc030"; g.beginPath(); g.ellipse(x, y, 11, 8, 0, 0, 7); g.fill(); g.fillStyle = "#35230f"; g.fillRect(x - 2, y - 7, 4, 14); }
  }
  g.fillStyle = "#e8f4fb"; g.font = "600 14px system-ui";
  g.fillText(ex.id === "tube" ? L("pollen grains in sugar solution", "granos de polen en agua azucarada") : ex.id === "seeds" ? L("coloured ovules have become seeds", "los óvulos coloreados ya son semillas") : L("bees around the flower", "abejas alrededor de la flor"), 22, 325);
  if (running) { g.fillStyle = "#04202c99"; g.fillRect(0, H - 8, W, 8); g.fillStyle = met ? "#7dffb4" : "#ffd75e"; g.fillRect(0, H - 8, W * p, 8); }
}
