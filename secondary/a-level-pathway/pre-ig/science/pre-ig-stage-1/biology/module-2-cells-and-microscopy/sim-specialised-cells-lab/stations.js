/* Specialised Cells Lab - the five stations (Investigate stage).
   Each station function (box, ctx) builds its UI into `box` and returns a stop() cleanup.
   Progress lives in ctx.lab (= sim.state.lab) and is saved with ctx.sim.saveState().
   Animation loops (requestAnimationFrame) only DRAW; every game decision is made in click handlers
   and setTimeout, never inside a frame loop. */
import { createCellArt } from "./cells-art.js?v=1";
import { CELLS, JOBS, PHOTOS, LABS, PHOTO_CREDITS } from "./cells-data.js?v=3";
import { L, T, esc, reduced, shuffle, burstAt, floatText, shake, clamp } from "./kit.js?v=1";
import { drawLab } from "./labart.js?v=2";
import { getLang } from "../../../../../../../../engine/i18n.js?v=10";

const es = () => getLang() === "es";
const first = s => { const i = s.indexOf(". "); return i > 0 ? s.slice(0, i + 1) : s; };

/* ------------------------------------------------------------- thumbnails of the artwork */
const _thumbs = new Map(); let _tcv = null, _tart = null;
export function thumb(i) {
  if (!_thumbs.has(i)) {
    if (!_tcv) { _tcv = document.createElement("canvas"); _tcv.width = 340; _tcv.height = 289; _tart = createCellArt(_tcv); }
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
  let idx = lab.cur || 0, playing = !reduced(), speed = 1, t = .2;
  const need = 6;
  box.innerHTML = `<p class="sc-lede">${L("Ten specialised cells are performing live. Pick a cell, watch it work, and tap every glowing dot to find out what that part does. Unlock " + need + " cells to finish this station.", "Diez células especializadas actúan en directo. Elige una célula, mira cómo trabaja y toca cada punto brillante para saber qué hace esa parte. Desbloquea " + need + " células para terminar esta estación.")}</p>
    <div class="sc-pills" role="tablist"></div>
    <div class="sc-stage"><canvas width="1017" height="864" role="img"></canvas><div class="sc-hots"></div></div>
    <div class="sc-ctrl"><button type="button" class="sc-btn sc-btn--ghost" data-a="prev" aria-label="${L("Previous cell", "Célula anterior")}">←</button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="play"></button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="slow"></button>
      <button type="button" class="sc-btn sc-btn--ghost" data-a="next" aria-label="${L("Next cell", "Célula siguiente")}">→</button></div>
    <div class="sc-card" role="status" aria-live="polite"></div><div class="sc-adapt"></div>`;
  const cv = box.querySelector("canvas"), art = createCellArt(cv); art.setLang(es());
  const pills = box.querySelector(".sc-pills"), hotsEl = box.querySelector(".sc-hots"), card = box.querySelector(".sc-card"), adapt = box.querySelector(".sc-adapt");
  const playBtn = box.querySelector('[data-a=play]'), slowBtn = box.querySelector('[data-a=slow]');
  const isDone = i => Object.keys(CELLS[i].parts).every(k => lab.studied[i] && lab.studied[i][k]);
  const doneCount = () => CELLS.filter((_, i) => isDone(i)).length;
  let hots = {};
  const paintCtl = () => { playBtn.textContent = playing ? L("Pause", "Pausa") : L("Play", "Reproducir"); slowBtn.textContent = speed === 1 ? L("Slow motion", "Cámara lenta") : L("Normal speed", "Velocidad normal"); };
  function paintPills() {
    pills.innerHTML = CELLS.map((c, i) => `<button type="button" role="tab" class="sc-pill ${i === idx ? "is-on" : ""} ${isDone(i) ? "done" : ""}" data-i="${i}" style="--c:${c.color}" aria-selected="${i === idx}">${isDone(i) ? "★ " : ""}${esc(T(c.name))}</button>`).join("");
    pills.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => select(+b.dataset.i)));
  }
  function showAdapt() {
    const c = CELLS[idx];
    adapt.innerHTML = isDone(idx) ? `<div class="sc-unlock"><b>★ ${L("Specialist unlocked:", "Especialista desbloqueado:")} ${esc(T(c.name))}</b><p>${esc(T(c.job))}.</p><ul>${c.adapt.map(a => `<li><b>${esc(T(a[0]))}</b> → ${esc(T(a[1]))}</li>`).join("")}</ul></div>` : "";
  }
  function select(i) {
    idx = i; lab.cur = i; sim.saveState(); t = .2;
    hotsEl.innerHTML = ""; hots = {};
    const c = CELLS[i];
    Object.keys(c.parts).forEach((k, n) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "sc-hot"; b.textContent = n + 1; b.hidden = true;
      b.setAttribute("aria-label", `${L("Find out about", "Descubre")} ${n + 1}`);
      b.addEventListener("click", () => found(k, b));
      hots[k] = b; if (lab.studied[i] && lab.studied[i][k]) b.classList.add("seen"); hotsEl.append(b);
    });
    cv.setAttribute("aria-label", `${T(c.name)}: ${T(c.job)}`);
    card.innerHTML = `<b>${esc(T(c.name))}</b> - ${esc(T(c.job))}. ${L("Tap a glowing dot.", "Toca un punto brillante.")}`;
    paintPills(); showAdapt(); frame();
  }
  function found(k, b) {
    const c = CELLS[idx]; card.innerHTML = `<b>${esc(L(k, translateKey(k)))}</b>: ${esc(T(c.parts[k]))}`;
    burstAt(b, c.color, 10);
    lab.studied[idx] = lab.studied[idx] || {};
    if (!lab.studied[idx][k]) {
      lab.studied[idx][k] = 1; b.classList.add("seen"); sim.saveState();
      sim.recordTrial({ station: L("1 Theatre", "1 Teatro"), cell: T(c.name), step: L(k, translateKey(k)), value: "", result: first(T(c.parts[k])) });
      addXp(10, b);
      if (isDone(idx)) { addXp(25, b); sim.toast(L(`${T(c.name)} unlocked!`, `¡${T(c.name)} desbloqueada!`), "success"); paintPills(); showAdapt(); burstAt(card, "#ffd75e", 22); }
      if (doneCount() >= need) ctx.done("s1");
      status();
    }
  }
  const status = () => { const n = doneCount(); ctx.setStatus(1, `${n}/${need}`); };
  function frame() {
    const tags = art.renderArt(idx, t % 1);
    const c = CELLS[idx];
    for (const k in hots) {
      const g = tags.find(x => x.key === k || (c.alias && c.alias[x.key] === k)), b = hots[k];
      if (!g) { b.hidden = true; continue; }
      b.hidden = false; b.style.left = (clamp(g.x, .03, .97) * 100) + "%"; b.style.top = (clamp(g.y, .04, .96) * 100) + "%";
    }
  }
  box.querySelector('[data-a=prev]').addEventListener("click", () => select((idx + 9) % 10));
  box.querySelector('[data-a=next]').addEventListener("click", () => select((idx + 1) % 10));
  playBtn.addEventListener("click", () => { playing = !playing; paintCtl(); });
  slowBtn.addEventListener("click", () => { speed = speed === 1 ? .35 : 1; paintCtl(); });
  paintCtl(); select(idx); status();
  const stop = loop(dt => { if (playing) { t += dt * speed / art.seconds; frame(); } });
  return stop;
}
/* Spanish names for the label keys */
function translateKey(k) { const m = { "Biconcave disc": "Disco bicóncavo", "Oxygen (O₂)": "Oxígeno (O₂)", Dendrites: "Dendritas", Myelin: "Mielina", Axon: "Axón", Impulse: "Impulso", Actin: "Actina", Myosin: "Miosina", Mucus: "Moco", "Trapped dust": "Polvo atrapado", Cilia: "Cilios", Egg: "Óvulo", Tail: "Cola", Mitochondria: "Mitocondrias", Water: "Agua", "Root hair": "Pelo radicular", Nucleus: "Núcleo", Lignin: "Lignina", "Mineral ions": "Iones minerales", Light: "Luz", Chloroplast: "Cloroplasto", Vacuole: "Vacuola", Sugars: "Azúcares", "Sieve plate": "Placa cribosa", "Companion cell": "Célula acompañante", "Guard cell": "Célula oclusiva", "Open pore": "Poro abierto", "CO₂ in": "CO₂ entra", "Water vapour out": "Vapor de agua sale" }; return m[k] || k; }

/* ================================================================== STATION 2: MYSTERY CELL */
export function station2(box, ctx) {
  const { sim, lab, addXp } = ctx; const ROUNDS = 8;
  if (!lab.m) lab.m = { order: shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, ROUNDS), i: 0, score: 0, streak: 0, best: 0, ok: 0 };
  const m = lab.m; let t = .1, hint = 0, answered = false, stopLoop = null;
  box.innerHTML = `<p class="sc-lede">${L("The labels have been switched off! Look at the cell at work and name it. Stuck? Open a clue: it costs a few points, never your progress.", "¡Se han apagado las etiquetas! Mira la célula trabajando y ponle nombre. ¿Atascado? Abre una pista: cuesta unos puntos, nunca tu progreso.")}</p><div class="sc-round"></div>`;
  const root = box.querySelector(".sc-round");
  function round() {
    stopLoop && stopLoop();
    if (m.i >= ROUNDS) return summary();
    const ci = m.order[m.i], c = CELLS[ci]; hint = 0; answered = false;
    const opts = shuffle([ci, ...shuffle(CELLS.map((_, k) => k).filter(k => k !== ci)).slice(0, 3)]);
    root.innerHTML = `<div class="sc-rhead"><span>${L("Round", "Ronda")} <b>${m.i + 1}/${ROUNDS}</b></span><span>${L("Score", "Puntos")} <b>${m.score}</b></span><span>${L("Streak", "Racha")} <b>${m.streak}</b></span></div>
      <div class="sc-stage sc-stage--mystery"><canvas width="1017" height="864" role="img" aria-label="${L("A mystery specialised cell with its labels hidden", "Una célula especializada misteriosa con las etiquetas ocultas")}"></canvas></div>
      <div class="sc-clues"></div>
      <div class="sc-opts" role="group" aria-label="${L("Which cell is this?", "¿Qué célula es esta?")}">${opts.map(k => `<button type="button" class="sc-opt" data-k="${k}" style="--c:${CELLS[k].color}">${esc(T(CELLS[k].name))}</button>`).join("")}</div>
      <div class="sc-feed" role="status" aria-live="polite"></div>`;
    const cv = root.querySelector("canvas"), art = createCellArt(cv); art.setLang(es());
    const clueEl = root.querySelector(".sc-clues"), feed = root.querySelector(".sc-feed");
    const paintClues = () => { clueEl.innerHTML = c.clues.slice(0, hint).map((q, n) => `<p class="sc-clue"><b>${L("Clue", "Pista")} ${n + 1}</b> ${esc(T(q))}</p>`).join("") + (hint < 3 && !answered ? `<button type="button" class="sc-btn sc-btn--ghost sc-hintbtn">${L("Open a clue", "Abrir una pista")} (-10)</button>` : ""); const hb = clueEl.querySelector(".sc-hintbtn"); if (hb) hb.addEventListener("click", () => { hint++; paintClues(); }); };
    paintClues();
    root.querySelectorAll(".sc-opt").forEach(b => b.addEventListener("click", () => {
      if (answered) return; answered = true; const pick = +b.dataset.k, ok = pick === ci, used = hint, pts = ok ? 30 - 10 * hint : 0;
      root.querySelectorAll(".sc-opt").forEach(o => { o.disabled = true; if (+o.dataset.k === ci) o.classList.add("right"); });
      if (ok) { m.score += pts; m.streak++; m.best = Math.max(m.best, m.streak); m.ok++; b.classList.add("right"); burstAt(b, c.color, 20); addXp(pts, b); feed.innerHTML = `<b class="good">${L("Yes!", "¡Sí!")} +${pts}</b> ${esc(T(c.name))}: ${esc(T(c.hook))}`; }
      else { m.streak = 0; b.classList.add("wrong"); shake(b); feed.innerHTML = `<b class="bad">${L("Not this time.", "Esta vez no.")}</b> ${L("It was the", "Era la")} <b>${esc(T(c.name))}</b>. ${esc(T(c.hook))}`; }
      hint = 3; paintClues();
      sim.recordTrial({ station: L("2 Mystery cell", "2 Célula misteriosa"), cell: T(c.name), step: `${L("Round", "Ronda")} ${m.i + 1}`, value: pts, result: ok ? L(`correct (${used} clue${used === 1 ? "" : "s"} used)`, `correcto (${used} pista${used === 1 ? "" : "s"})`) : L(`missed (chose ${T(CELLS[pick].name)})`, `fallo (eligió ${T(CELLS[pick].name)})`) });
      m.i++; sim.saveState();
      const nx = document.createElement("button"); nx.type = "button"; nx.className = "sc-btn"; nx.textContent = m.i >= ROUNDS ? L("See my result", "Ver mi resultado") : L("Next cell", "Siguiente célula"); nx.addEventListener("click", round); feed.append(nx);
    }));
    stopLoop = loop(dt => { if (!reduced()) { t += dt / art.seconds; } const tt = t % 1; art.renderArt(ci, tt, { hidden: true }); });
    if (reduced()) art.renderArt(ci, .45, { hidden: true });
  }
  function summary() {
    const acc = Math.round(m.ok / ROUNDS * 100);
    root.innerHTML = `<div class="sc-finish2"><b>${L("Mystery cells solved!", "¡Células misteriosas resueltas!")}</b><div class="sc-stats"><span>${L("Score", "Puntos")}<b>${m.score}</b></span><span>${L("Correct", "Aciertos")}<b>${m.ok}/${ROUNDS}</b></span><span>${L("Best streak", "Mejor racha")}<b>${m.best}</b></span></div>
      <button type="button" class="sc-btn sc-btn--ghost" data-again>${L("Play 8 new mystery cells", "Jugar 8 células misteriosas nuevas")}</button></div>`;
    ctx.setStatus(2, `${acc}%`); ctx.done("s2");
    root.querySelector("[data-again]").addEventListener("click", () => { delete lab.m; sim.saveState(); station2(box, ctx); });
  }
  round();
  return () => stopLoop && stopLoop();
}

/* ================================================================== STATION 3: PHOTO LAB (real photographs) */
export function station3(box, ctx) {
  const { sim, lab, addXp } = ctx; lab.ph = lab.ph || {}; let cur = lab.phcur || 0; const total = PHOTOS.reduce((n, p) => n + p.prompts.length, 0); const misses = {};
  box.innerHTML = `<p class="sc-lede">${L("These are REAL microscope photographs. Read the task, then tap the right place on the photo.", "Estas son fotografías REALES de microscopio. Lee la tarea y toca el lugar correcto de la foto.")}</p><div class="sc-pills sc-pills--photo"></div><div class="sc-pbody"></div>`;
  const pills = box.querySelector(".sc-pills"), body = box.querySelector(".sc-pbody");
  const key = (pi, qi) => `${PHOTOS[pi].id}${qi}`;
  const count = () => Object.keys(lab.ph).length;
  function paint() {
    const p = PHOTOS[cur], c = CELLS[p.cell];
    pills.innerHTML = PHOTOS.map((q, i) => { const dn = q.prompts.every((_, k) => lab.ph[key(i, k)]); return `<button type="button" class="sc-pill ${i === cur ? "is-on" : ""} ${dn ? "done" : ""}" data-i="${i}" style="--c:${CELLS[q.cell].color}">${dn ? "★ " : ""}${esc(T(CELLS[q.cell].name))}</button>`; }).join("");
    pills.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => { cur = +b.dataset.i; lab.phcur = cur; sim.saveState(); paint(); }));
    const qi = p.prompts.findIndex((_, k) => !lab.ph[key(cur, k)]); const cr = PHOTO_CREDITS[p.id];
    body.innerHTML = `<div class="sc-task" role="status" aria-live="polite"><b>${qi < 0 ? L("Photo complete ★", "Foto completa ★") : `${L("Task", "Tarea")} ${qi + 1}/${p.prompts.length}`}</b> ${qi < 0 ? esc(T(c.name)) : esc(T(p.prompts[qi].q))}</div>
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
        sim.recordTrial({ station: L("3 Photo lab", "3 Lab de fotos"), cell: T(c.name), step: T(pr.q), value: misses[mk] || 0, result: first1 ? L("found first try", "encontrado a la primera") : L("found after hints", "encontrado con pistas") });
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

/* ================================================================== STATION 4: JOB CENTRE */
export function station4(box, ctx) {
  const { sim, lab, addXp } = ctx;
  if (!lab.jc) lab.jc = { order: shuffle(JOBS.map((_, i) => i)), i: 0, tries: 0, step: 0, done: [] };
  const j = lab.jc;
  box.innerHTML = `<p class="sc-lede">${L("The Job Centre has six vacancies. For each one, pick the specialised cell that is built for the job, then pick the feature that does the work.", "El Centro de Empleo tiene seis vacantes. Para cada una, elige la célula especializada hecha para el trabajo y luego la característica que lo hace posible.")}</p><div class="sc-jobs"></div>`;
  const root = box.querySelector(".sc-jobs");
  function paint() {
    if (j.i >= JOBS.length) { root.innerHTML = `<div class="sc-finish2"><b>${L("All six jobs filled!", "¡Las seis vacantes cubiertas!")}</b><p>${L("Every cell has a feature that matches its job. That is what 'specialised' means.", "Cada célula tiene una característica que encaja con su trabajo. Eso significa 'especializada'.")}</p></div>`; ctx.setStatus(4, "6/6"); ctx.done("s4"); return; }
    const jb = JOBS[j.order[j.i]], c = CELLS[jb.cell];
    const dots = JOBS.map((_, n) => `<i class="${n < j.i ? "on" : n === j.i ? "cur" : ""}"></i>`).join("");
    root.innerHTML = `<div class="sc-dots">${dots}</div><div class="sc-vacancy"><small>${L("Vacancy", "Vacante")} ${j.i + 1}/${JOBS.length}</small><b>${esc(T(jb.job))}</b></div><div class="sc-pick"></div><div class="sc-feed" role="status" aria-live="polite"></div>`;
    const pick = root.querySelector(".sc-pick"), feed = root.querySelector(".sc-feed");
    if (j.step === 0) {
      const others = shuffle(CELLS.map((_, k) => k).filter(k => k !== jb.cell)).slice(0, 3), opts = shuffle([jb.cell, ...others]);
      pick.innerHTML = `<p class="sc-q">${L("Which cell is built for this job?", "¿Qué célula está hecha para este trabajo?")}</p><div class="sc-cards">${opts.map(k => `<button type="button" class="sc-cc" data-k="${k}" style="--c:${CELLS[k].color}"><img src="${thumb(k)}" alt=""><b>${esc(T(CELLS[k].name))}</b></button>`).join("")}</div>`;
      pick.querySelectorAll(".sc-cc").forEach(b => b.addEventListener("click", () => {
        const k = +b.dataset.k; if (k === jb.cell) { b.classList.add("right"); burstAt(b, c.color, 14); j.step = 1; sim.saveState(); setTimeout(paint, 450); }
        else { j.tries++; b.classList.add("wrong"); b.disabled = true; shake(b); feed.innerHTML = `<b class="bad">${L("Not this one.", "Esta no.")}</b> ${esc(T(CELLS[k].name))}: ${esc(T(CELLS[k].job))}. ${L("That is a different job. Try again.", "Es otro trabajo. Inténtalo otra vez.")}`; }
      }));
    } else {
      const opts = shuffle([c.adapt[jb.feat], ...jb.decoys.map(d => [d, null])].map((o, n) => ({ txt: T(o[0]), right: n === 0 && o[1] !== null, why: o[1] })));
      pick.innerHTML = `<p class="sc-q">${L("Great: the", "Bien: la")} <b>${esc(T(c.name))}</b>. ${L("Which feature lets it do this job?", "¿Qué característica le permite hacer este trabajo?")}</p><div class="sc-feats">${opts.map((o, n) => `<button type="button" class="sc-feat" data-n="${n}">${esc(o.txt)}</button>`).join("")}</div>`;
      pick.querySelectorAll(".sc-feat").forEach(b => b.addEventListener("click", () => {
        const o = opts[+b.dataset.n];
        if (o.right) {
          b.classList.add("right"); burstAt(b, "#7dffb4", 18); addXp(j.tries ? 15 : 25, b);
          feed.innerHTML = `<b class="good">${L("Yes!", "¡Sí!")}</b> ${esc(o.txt)}: ${esc(T(o.why))}.`;
          sim.recordTrial({ station: L("4 Job centre", "4 Centro de empleo"), cell: T(c.name), step: T(jb.job), value: j.tries, result: o.txt });
          pick.querySelectorAll("button").forEach(x => x.disabled = true); j.i++; j.step = 0; j.tries = 0; sim.saveState();
          const nx = document.createElement("button"); nx.type = "button"; nx.className = "sc-btn"; nx.textContent = j.i >= JOBS.length ? L("Finish", "Terminar") : L("Next vacancy", "Siguiente vacante"); nx.addEventListener("click", paint); feed.append(nx);
        } else { j.tries++; b.classList.add("wrong"); b.disabled = true; shake(b); feed.innerHTML = `<b class="bad">${L("Not that feature.", "Esa característica no.")}</b> ${L("Think about what the job needs: a big surface, a signal, a seal, or movement?", "Piensa en lo que necesita el trabajo: ¿superficie grande, señal, cierre o movimiento?")}`; }
      }));
    }
  }
  paint(); ctx.setStatus(4, `${Math.min(j.i, JOBS.length)}/${JOBS.length}`);
  return () => {};
}

/* ================================================================== STATION 5: ADAPTATION LAB (experiments with data) */
export function station5(box, ctx) {
  const { sim, lab, addXp } = ctx; lab.lb = lab.lb || { tab: 0, met: {}, runs: {} }; const S = lab.lb;
  let running = false, runStart = 0, stopLoop = null;
  box.innerHTML = `<p class="sc-lede">${L("Test how a cell's special feature changes how well it does its job. Change a setting, press RUN, and watch the cell work. Meet the target in all three experiments.", "Comprueba cómo la característica especial de una célula cambia lo bien que hace su trabajo. Cambia un ajuste, pulsa EJECUTAR y mira trabajar la célula. Alcanza el objetivo en los tres experimentos.")}</p>
    <div class="sc-pills sc-pills--lab"></div><div class="sc-labbody"></div>`;
  const pills = box.querySelector(".sc-pills"), body = box.querySelector(".sc-labbody");
  function paint() {
    stopLoop && stopLoop(); const ex = LABS[S.tab], c = CELLS[ex.cell];
    pills.innerHTML = LABS.map((e, i) => `<button type="button" class="sc-pill ${i === S.tab ? "is-on" : ""} ${S.met[e.id] ? "done" : ""}" data-i="${i}" style="--c:${CELLS[e.cell].color}">${S.met[e.id] ? "★ " : ""}${esc(T(e.title))}</button>`).join("");
    pills.querySelectorAll(".sc-pill").forEach(b => b.addEventListener("click", () => { if (running) return; S.tab = +b.dataset.i; sim.saveState(); paint(); }));
    const runs = (S.runs[ex.id] = S.runs[ex.id] || []);
    const cur = { v: runs.length ? runs[runs.length - 1].v : ex.start, light: runs.length && runs[runs.length - 1].light != null ? runs[runs.length - 1].light : 50 };
    body.innerHTML = `<div class="sc-ask"><b>${esc(T(ex.ask))}</b></div>
      <div class="sc-labgrid"><div class="sc-stage sc-stage--lab"><canvas width="720" height="340" role="img" aria-label="${esc(T(ex.title))}"></canvas></div>
      <div class="sc-panel"><label class="sc-lab" for="sc-v">${esc(T(ex.label))}: <b id="sc-vv"></b></label><input id="sc-v" type="range" min="${ex.min}" max="${ex.max}" step="${ex.step}" value="${cur.v}">
        ${ex.light ? `<label class="sc-lab" for="sc-l">${L("Light level", "Nivel de luz")}: <b id="sc-lv"></b></label><input id="sc-l" type="range" min="0" max="100" step="25" value="${cur.light}">` : ""}
        <div class="sc-meter" aria-hidden="true"><i class="sc-meter__fill"></i><em class="sc-meter__mark" style="left:${Math.min(100, ex.demand / (ex.id === "muscle" ? 140 : ex.id === "root" ? 150 : 60) * 100)}%"></em></div>
        <p class="sc-readout"><span>${esc(T(ex.outLabel))}: <b id="sc-out">-</b> ${esc(T(ex.outUnit))}</span>${ex.extra ? `<span>${esc(T(ex.extra))}: <b id="sc-ex">-</b> ${ex.extraUnit}</span>` : ""}<span>${L("Target", "Objetivo")}: <b>${ex.demand}</b> ${esc(T(ex.outUnit))}</span></p>
        <button type="button" class="sc-btn sc-btn--big" id="sc-run">${L("RUN the test", "EJECUTAR la prueba")}</button><div class="sc-feed" role="status" aria-live="polite"></div></div></div>
      <div class="sc-graphwrap"><p class="sc-gt">${L("Your results so far", "Tus resultados hasta ahora")}</p><svg class="sc-graph" viewBox="0 0 420 170" role="img" aria-label="${L("Scatter graph of your runs", "Gráfico de dispersión de tus pruebas")}"></svg></div>`;
    const cv = body.querySelector("canvas"), g = cv.getContext("2d"), vEl = body.querySelector("#sc-v"), lEl = body.querySelector("#sc-l"), feed = body.querySelector(".sc-feed"), fill = body.querySelector(".sc-meter__fill");
    const scaleMax = ex.id === "muscle" ? 140 : ex.id === "root" ? 150 : 60;
    const model = (e = ex, v = +vEl.value, li = lEl ? +lEl.value : 100) => e.model(v, li);
    const readout = () => { const r = model(); body.querySelector("#sc-vv").textContent = `${vEl.value}${ex.unit ? " " + ex.unit : ""}`; if (lEl) body.querySelector("#sc-lv").textContent = lEl.value + "%"; body.querySelector("#sc-out").textContent = r.out; const e = body.querySelector("#sc-ex"); if (e) e.textContent = r.area.toLocaleString(); fill.style.width = clamp(r.out / scaleMax * 100, 0, 100) + "%"; fill.classList.toggle("ok", r.out >= ex.demand); };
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
    stopLoop = loop(dt => { ph += dt; drawLab(g, ex, +vEl.value, lEl ? +lEl.value : 100, ph, running ? Math.min(1, (performance.now() - runStart) / 2600) : -1, model().out >= ex.demand, c, (e, v, li) => model(e, v, li).out); });
    if (reduced()) drawLab(g, ex, +vEl.value, lEl ? +lEl.value : 100, 1, -1, false, c, (e, v, li) => model(e, v, li).out);
    body.querySelector("#sc-run").addEventListener("click", ev => {
      if (running) return; running = true; runStart = performance.now(); ev.target.disabled = true; feed.textContent = L("Running the test...", "Ejecutando la prueba...");
      const v = +vEl.value, light = lEl ? +lEl.value : null;
      setTimeout(() => {
        running = false; ev.target.disabled = false; const r = ex.model(v, light == null ? 100 : light); const ok = r.out >= ex.demand;
        runs.push({ v, light, out: r.out }); sim.saveState(); graph();
        sim.recordTrial({ station: L("5 Adaptation lab", "5 Lab de adaptaciones"), cell: T(c.name), step: `${T(ex.label)} = ${v}${ex.unit ? " " + ex.unit : ""}${light != null ? `, ${L("light", "luz")} ${light}%` : ""}`, value: r.out, result: ok ? L("target met", "objetivo alcanzado") : L(`short by ${ex.demand - r.out}`, `faltan ${ex.demand - r.out}`) });
        if (ok) { feed.innerHTML = `<b class="good">${L("Target met!", "¡Objetivo alcanzado!")}</b> ${r.out} ≥ ${ex.demand}. ${L("Now try a smaller setting: what is the least that still works?", "Ahora prueba un ajuste menor: ¿cuál es el mínimo que aún funciona?")}`; burstAt(fill, "#7dffb4", 22); addXp(S.met[ex.id] ? 5 : 30, fill); S.met[ex.id] = true; sim.saveState(); }
        else { feed.innerHTML = `<b class="bad">${L("Not enough yet.", "Todavía no basta.")}</b> ${L(`You made ${r.out}, the target is ${ex.demand}. Raise the setting.`, `Lograste ${r.out}, el objetivo es ${ex.demand}. Sube el ajuste.`)}`; shake(body.querySelector(".sc-meter")); addXp(5, fill); }
        ctx.setStatus(5, `${LABS.filter(e => S.met[e.id]).length}/3`); paintPillsOnly();
        if (LABS.every(e => S.met[e.id])) ctx.done("s5");
      }, reduced() ? 150 : 2600);
    });
  }
  function paintPillsOnly() { pills.querySelectorAll(".sc-pill").forEach((b, i) => { const e = LABS[i]; b.classList.toggle("done", !!S.met[e.id]); b.textContent = (S.met[e.id] ? "★ " : "") + T(e.title); }); }
  paint(); ctx.setStatus(5, `${LABS.filter(e => S.met[e.id]).length}/3`);
  return () => stopLoop && stopLoop();
}

