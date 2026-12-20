/* Zoom Chain: Levels of Organisation - the five stations (Investigate stage).
   Each station function (box, ctx) builds its UI into `box` and returns a stop() cleanup.
   Progress lives in ctx.lab (= sim.state.lab) and is saved with ctx.sim.saveState().
   requestAnimationFrame loops only DRAW; every game decision is made in click handlers and setTimeout. */
import { createLevelsArt } from "./levels-art.js?v=1";
import { mount3D, webgl } from "./scene3d.js?v=3";
import { LEVELS, EXAMPLES, JOB, HOTS, ITEMS, PHOTOS, PHOTO_CREDITS } from "./levels-data.js?v=1";
import { L, T, esc, reduced, shuffle, burstAt, floatText, shake, clamp } from "./kit.js?v=1";
import { getLang } from "../../../../../../../../engine/i18n.js?v=10";

const es = () => getLang() === "es";
const lvName = i => T(LEVELS[i].name);

/* ------------------------------------------------------------- thumbnails of the artwork */
const _thumbs = new Map(); let _tcv = null, _tart = null;
export function thumb(side, lvl) {
  const k = side + "-" + lvl + (es() ? "e" : "");
  if (!_thumbs.has(k)) {
    if (!_tcv) { _tcv = document.createElement("canvas"); _tcv.width = 360; _tcv.height = 280; _tart = createLevelsArt(_tcv); }
    _tart.setLang(es()); _tart.drawOne(side, lvl, .3, { hidden: true });
    _thumbs.set(k, _tcv.toDataURL("image/jpeg", .82));
  }
  return _thumbs.get(k);
}

/* a cosmetic loop that is cancelled by the returned stop() */
function loop(fn) {
  let raf = 0, alive = true, last = performance.now();
  const tick = now => { if (!alive) return; const dt = Math.min(100, now - last) / 1000; last = now; fn(dt, now); raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
  return () => { alive = false; cancelAnimationFrame(raf); };
}
const hotsKey = (side, lvl) => side + "-" + lvl;

/* ================================================================== STATION 1: ZOOM THEATRE */
export function station1(box, ctx) {
  const { sim, lab, addXp } = ctx;
  lab.studied = lab.studied || {};
  let side = lab.side || 1, lvl = lab.lvl || 0, playing = !reduced(), slow = false, t = .2, zoomFrom = 1, zoomAt = 0;
  const need = 8, W = 900, H = 700;
  box.innerHTML = `<p class="lv-lede">${L("Zoom through the six levels of organisation, first for a sunflower, then for a human. Tap every glowing dot to find out what each part does. Finish " + need + " of the 12 scenes to complete this station.", "Recorre los seis niveles de organización, primero en un girasol y luego en un ser humano. Toca cada punto brillante para saber qué hace cada parte. Completa " + need + " de las 12 escenas para terminar esta estación.")}</p>
    <div class="lv-pills lv-sides" role="tablist"></div>
    <div class="lv-chain" role="tablist"></div>
    <div class="lv-stage"><canvas width="${W}" height="${H}" role="img"></canvas><div class="lv-hots"></div><div class="lv-3d" hidden></div></div>
    <div class="lv-ctrl"><button type="button" class="lv-btn lv-btn--ghost" data-a="in" aria-label="${L("Zoom in one level", "Acercar un nivel")}">⬇ ${L("Zoom in", "Acercar")}</button>
      <button type="button" class="lv-btn lv-btn--ghost" data-a="play"></button>
      <button type="button" class="lv-btn lv-btn--ghost" data-a="slow"></button>
      <button type="button" class="lv-btn lv-btn--signal" data-a="3d" aria-pressed="false"></button>
      <button type="button" class="lv-btn" data-a="out" aria-label="${L("Zoom out one level", "Alejar un nivel")}">⬆ ${L("Zoom out", "Alejar")}</button></div>
    <div class="lv-card" role="status" aria-live="polite"></div><div class="lv-adapt"></div>`;
  const cv = box.querySelector("canvas"), art = createLevelsArt(cv); art.setLang(es());
  const sidesEl = box.querySelector(".lv-sides"), chainEl = box.querySelector(".lv-chain"), hotsEl = box.querySelector(".lv-hots"), card = box.querySelector(".lv-card"), adapt = box.querySelector(".lv-adapt");
  const playBtn = box.querySelector("[data-a=play]"), slowBtn = box.querySelector("[data-a=slow]");
  const isDone = (sd, lv) => HOTS[sd][lv].every((_, i) => lab.studied[hotsKey(sd, lv)] && lab.studied[hotsKey(sd, lv)][i]);
  const doneCount = () => [1, 2].reduce((n, sd) => n + LEVELS.filter((_, lv) => isDone(sd, lv)).length, 0);
  const paintCtl = () => { playBtn.textContent = playing ? L("Pause", "Pausa") : L("Play", "Reproducir"); slowBtn.textContent = slow ? L("Normal speed", "Velocidad normal") : L("Slow motion", "Cámara lenta"); };
  function paintTop() {
    sidesEl.innerHTML = [1, 2].map(sd => `<button type="button" role="tab" class="lv-pill ${sd === side ? "is-on" : ""}" style="--c:${EXAMPLES[sd].color}" data-s="${sd}" aria-selected="${sd === side}">${sd === 1 ? "🌻" : "🧍"} ${esc(T(EXAMPLES[sd].name))}</button>`).join("");
    chainEl.innerHTML = LEVELS.map((lv, i) => `<button type="button" role="tab" class="lv-step ${i === lvl ? "is-on" : ""} ${isDone(side, i) ? "done" : ""}" style="--c:${lv.color}" data-l="${i}" aria-selected="${i === lvl}"><small>${i + 1}</small><b>${esc(T(EXAMPLES[side].chain[i]))}</b><em>${esc(T(lv.name))}</em></button>`).join("");
    sidesEl.querySelectorAll(".lv-pill").forEach(b => b.addEventListener("click", () => go(+b.dataset.s, lvl)));
    chainEl.querySelectorAll(".lv-step").forEach(b => b.addEventListener("click", () => go(side, +b.dataset.l)));
  }
  function paintHots() {
    const s = art.scaleFor(W, H); hotsEl.innerHTML = "";
    HOTS[side][lvl].forEach((h, i) => {
      const seen = lab.studied[hotsKey(side, lvl)] && lab.studied[hotsKey(side, lvl)][i];
      const b = document.createElement("button"); b.type = "button"; b.className = "lv-hot" + (seen ? " seen" : ""); b.textContent = i + 1;
      b.style.left = (50 + h.x * s / W * 100) + "%"; b.style.top = (50 + h.y * s / H * 100) + "%"; b.setAttribute("aria-label", T(h.name));
      b.addEventListener("click", () => tap(i, b)); hotsEl.append(b);
    });
  }
  function showAdapt() {
    const ex = EXAMPLES[side];
    if (!isDone(side, lvl)) { adapt.innerHTML = ""; return; }
    const upper = lvl < 5 ? `${L("The", "El/la")} <b>${esc(T(ex.chain[lvl]))}</b> ${L("is one part of the", "es una parte de")} <b>${esc(T(ex.chain[lvl + 1]))}</b> (${esc(lvName(lvl + 1))}).` : L("This is the top of the chain: a whole living thing.", "Esta es la cima de la cadena: un ser vivo completo.");
    adapt.innerHTML = `<div class="lv-unlock"><b>★ ${L("Scene complete:", "Escena completa:")} ${esc(T(ex.chain[lvl]))} = ${esc(lvName(lvl))}</b><p>${esc(T(LEVELS[lvl].def))}</p><p>${upper}</p></div>`;
  }
  function tap(i, btn) {
    const h = HOTS[side][lvl][i], k = hotsKey(side, lvl); lab.studied[k] = lab.studied[k] || {};
    card.innerHTML = `<b>${esc(T(h.name))}</b><br>${esc(T(h.text))}`; btn.classList.add("seen"); burstAt(btn, EXAMPLES[side].color, 12);
    if (!lab.studied[k][i]) {
      lab.studied[k][i] = 1; sim.saveState(); addXp(5, btn);
      sim.recordTrial({ station: L("1 Zoom theatre", "1 Teatro del zoom"), level: lvName(lvl), item: T(EXAMPLES[side].chain[lvl]), step: `${L("Found", "Encontrado")}: ${T(h.name)}`, value: "", result: T(h.text).split(". ")[0] + "." });
      const was = isDone(side, lvl); if (was) { burstAt(card, LEVELS[lvl].color, 26); addXp(10, card); paintTop(); }
      showAdapt(); if (v3) v3.repaint(); ctx.setStatus(1, `${doneCount()}/${need}`); if (doneCount() >= need) ctx.done("s1");
    }
  }
  function go(sd, lv) {
    if (sd === side && lv === lvl) return; zoomFrom = lv > lvl && sd === side ? .5 : lv < lvl && sd === side ? 1.9 : .6; zoomAt = performance.now();
    if (v3) v3.refresh(); side = sd; lvl = lv; lab.side = side; lab.lvl = lvl; sim.saveState(); paintTop(); paintHots(); showAdapt(); intro(); drawNow();
    hotsEl.style.opacity = reduced() ? 1 : 0; if (!reduced()) setTimeout(() => { hotsEl.style.opacity = 1; }, 520);
  }
  function intro() {
    const ex = EXAMPLES[side];
    card.innerHTML = `<b>${esc(lvName(lvl))}: ${esc(T(ex.chain[lvl]))}</b><br>${esc(T(LEVELS[lvl].def))} ${esc(T(JOB[side][lvl]))}<br><span class="lv-sub">${L("Tap the numbered dots on the picture.", "Toca los puntos numerados de la imagen.")}</span>`;
  }
  const zoomNow = now => { const p = clamp((now - zoomAt) / 520, 0, 1), e = 1 - Math.pow(1 - p, 3); return zoomFrom + (1 - zoomFrom) * e; };
  function drawNow() { art.drawOne(side, lvl, t, { zoom: reduced() ? 1 : zoomNow(performance.now()) }); }
  playBtn.addEventListener("click", () => { playing = !playing; paintCtl(); drawNow(); });
  slowBtn.addEventListener("click", () => { slow = !slow; paintCtl(); });
  box.querySelector("[data-a=out]").addEventListener("click", () => go(side, Math.min(5, lvl + 1)));
  box.querySelector("[data-a=in]").addEventListener("click", () => go(side, Math.max(0, lvl - 1)));
  const stopLoop = loop(dt => { if (playing) t = (t + dt / (slow ? 28 : 8)) % 1; if (playing || performance.now() - zoomAt < 700) drawNow(); });
  /* ---- 3D view (hyper-real Three.js scene; same numbered parts as the 2D art) ---- */
  const d3 = box.querySelector('[data-a="3d"]'), host3 = box.querySelector(".lv-3d"); let v3 = null, on3 = !!lab.view3d && webgl();
  const paint3 = () => { d3.textContent = on3 ? L("Back to 2D", "Volver a 2D") : "🧊 " + L("See it in 3D", "Verlo en 3D"); d3.setAttribute("aria-pressed", on3); d3.hidden = !webgl(); };
  function set3(on) {
    on3 = on && webgl(); lab.view3d = on3; sim.saveState(); paint3();
    cv.hidden = on3; hotsEl.hidden = on3; host3.hidden = !on3;
    if (on3 && !v3) v3 = mount3D(host3, { getScene: () => [side, lvl], isSeen: i => !!(lab.studied[hotsKey(side, lvl)] && lab.studied[hotsKey(side, lvl)][i]), label: i => T(HOTS[side][lvl][i].name), alt: () => `${T(EXAMPLES[side].chain[lvl])} (3D)`, onTap: (i, b) => { tap(i, b); } });
    if (!on3 && v3) { v3.stop(); v3 = null; }
    if (on3) { box.querySelector(".lv-sub") && (box.querySelector(".lv-sub").textContent = L("Drag to turn it, scroll to zoom, tap the numbered dots.", "Arrastra para girarlo, usa la rueda para acercar y toca los puntos numerados.")); }
  }
  d3.addEventListener("click", () => { set3(!on3); burstAt(d3, "#5bdfff", 10); });
  paintCtl(); paintTop(); paintHots(); intro(); showAdapt(); drawNow();
  paint3(); if (on3) set3(true); ctx.setStatus(1, `${doneCount()}/${need}`);
  return () => { stopLoop(); if (v3) { v3.stop(); v3 = null; } };
}

/* ================================================================== STATION 2: LADDER BUILDER */
export function station2(box, ctx) {
  const { sim, lab, addXp } = ctx; lab.lad = lab.lad || {};
  let side = lab.ladSide || 1, sel = -1;
  box.innerHTML = `<p class="lv-lede">${L("Build each chain. Every rung of the ladder says what that level is made of. Tap a picture card, then tap the rung it belongs on. Smallest at the bottom, whole living thing at the top.", "Construye cada cadena. Cada peldaño dice de qué está hecho ese nivel. Toca una tarjeta con imagen y luego el peldaño al que pertenece. Lo más pequeño abajo y el ser vivo completo arriba.")}</p>
    <div class="lv-pills lv-sides2"></div><div class="lv-ladwrap"></div><div class="lv-feed" role="status" aria-live="polite"></div>`;
  const pills = box.querySelector(".lv-sides2"), wrap = box.querySelector(".lv-ladwrap"), feed = box.querySelector(".lv-feed");
  const st = sd => (lab.lad[sd] = lab.lad[sd] || { order: shuffle([0, 1, 2, 3, 4, 5]), placed: {}, tries: {} });
  const doneSide = sd => Object.keys(st(sd).placed).length === 6;
  function paint() {
    pills.innerHTML = [1, 2].map(sd => `<button type="button" class="lv-pill ${sd === side ? "is-on" : ""} ${doneSide(sd) ? "done" : ""}" data-s="${sd}" style="--c:${EXAMPLES[sd].color}">${doneSide(sd) ? "★ " : ""}${sd === 1 ? "🌻" : "🧍"} ${esc(T(EXAMPLES[sd].name))}</button>`).join("");
    pills.querySelectorAll(".lv-pill").forEach(b => b.addEventListener("click", () => { side = +b.dataset.s; lab.ladSide = side; sel = -1; sim.saveState(); feed.textContent = ""; paint(); }));
    const S = st(side), ex = EXAMPLES[side], unplaced = S.order.filter(l => S.placed[l] == null);
    const rungs = [5, 4, 3, 2, 1, 0].map(l => {
      const ok = S.placed[l] != null, label = ok ? `<span class="lv-rung__lv" style="color:${LEVELS[l].color}">${esc(lvName(l))}</span>` : `<span class="lv-rung__lv">?</span>`;
      const clue = l === 0 ? L("A structure inside a cell that does one job", "Una estructura dentro de una célula que hace un trabajo") : l === 1 ? L("The smallest living unit, made of organelles", "La unidad viva más pequeña, hecha de orgánulos") : l === 2 ? L("Made of many similar cells doing one job", "Hecho de muchas células parecidas con un solo trabajo") : l === 3 ? L("Made of different tissues working together", "Hecho de distintos tejidos que trabajan juntos") : l === 4 ? L("Made of several organs working together", "Hecho de varios órganos que trabajan juntos") : L("The whole living thing, made of organ systems", "El ser vivo completo, hecho de sistemas de órganos");
      return `<button type="button" class="lv-rung ${ok ? "filled" : ""}" data-l="${l}" style="--c:${LEVELS[l].color}" ${ok ? "disabled" : ""}><span class="lv-rung__n">${l + 1}</span>${ok ? `<img src="${thumb(side, l)}" alt="">` : `<span class="lv-rung__slot" aria-hidden="true"></span>`}<span class="lv-rung__t">${label}<small>${esc(clue)}</small>${ok ? `<em>${esc(T(ex.chain[l]))}</em>` : ""}</span></button>`;
    }).join("");
    wrap.innerHTML = `<div class="lv-lad">${rungs}</div><div class="lv-deck"><p class="lv-sub">${unplaced.length ? L("Your cards", "Tus tarjetas") : L("All six placed!", "¡Las seis colocadas!")}</p>${unplaced.map(l => `<button type="button" class="lv-cardpic ${sel === l ? "is-sel" : ""}" data-l="${l}"><img src="${thumb(side, l)}" alt=""><b>${esc(T(ex.chain[l]))}</b></button>`).join("")}</div>`;
    wrap.querySelectorAll(".lv-cardpic").forEach(b => b.addEventListener("click", () => { sel = +b.dataset.l; feed.innerHTML = `<span class="lv-sub">${L("Now tap the rung where", "Ahora toca el peldaño donde va")} <b>${esc(T(ex.chain[sel]))}</b>.</span>`; paint(); }));
    wrap.querySelectorAll(".lv-rung:not(.filled)").forEach(b => b.addEventListener("click", () => place(+b.dataset.l, b)));
  }
  function place(rung, btn) {
    const S = st(side), ex = EXAMPLES[side];
    if (sel < 0) { feed.innerHTML = `<b class="bad">${L("Pick a picture card first.", "Primero elige una tarjeta con imagen.")}</b>`; shake(wrap.querySelector(".lv-deck")); return; }
    if (sel === rung) {
      S.tries[rung] = S.tries[rung] || 0; S.placed[rung] = true; sim.saveState(); addXp(S.tries[rung] ? 6 : 12, btn);
      feed.innerHTML = `<b class="good">${L("Yes!", "¡Sí!")}</b> ${esc(T(ex.chain[rung]))} = ${esc(lvName(rung))}. ${rung > 0 ? esc(T(LEVELS[rung].part)) + ", " + L("so it sits above", "por eso va sobre") + " " + esc(T(ex.chain[rung - 1])) + "." : L("The smallest rung: the building block.", "El peldaño más pequeño: el bloque básico.")}`;
      sim.recordTrial({ station: L("2 Ladder builder", "2 Constructor de la escalera"), level: lvName(rung), item: T(ex.chain[rung]), step: `${L("Placed on rung", "Colocado en el peldaño")} ${rung + 1}`, value: S.tries[rung], result: L("correct", "correcto") });
      burstAt(btn, LEVELS[rung].color, 18); sel = -1; paint(); ctx.setStatus(2, `${[1, 2].filter(doneSide).length}/2`);
      if (doneSide(side)) { burstAt(wrap, EXAMPLES[side].color, 30); sim.toast(L("Chain complete!", "¡Cadena completa!"), "success"); }
      if (doneSide(1) && doneSide(2)) ctx.done("s2");
    } else {
      S.tries[rung] = (S.tries[rung] || 0) + 1; S.tries[sel] = (S.tries[sel] || 0) + 1; shake(btn);
      feed.innerHTML = `<b class="bad">${L("Not that rung.", "Ese peldaño no.")}</b> ${L("Read the clue on the rung: is your card made of the level below it? Is the next card made of it?", "Lee la pista del peldaño: ¿tu tarjeta está hecha del nivel de abajo? ¿La siguiente está hecha de ella?")}`;
    }
  }
  paint(); ctx.setStatus(2, `${[1, 2].filter(doneSide).length}/2`);
  return () => {};
}

/* ================================================================== STATION 3: LEVEL DETECTIVE */
export function station3(box, ctx) {
  const { sim, lab, addXp } = ctx;
  function fresh() {
    const byLv = LEVELS.map((_, l) => shuffle(ITEMS.map((it, i) => [it, i]).filter(x => x[0].lvl === l)));
    const picks = []; byLv.forEach(a => picks.push(a[0][1], a[1][1])); // two per level
    return { order: shuffle(picks), i: 0, streak: 0, best: 0, right: 0, wrong: 0, tries: 0 };
  }
  if (!lab.det) lab.det = fresh(); const D = lab.det;
  box.innerHTML = `<p class="lv-lede">${L("Detective work! A card appears. Decide which level of organisation it is, then tap that level (or press the number key 1 to 6). Build a streak for bonus XP.", "¡Trabajo de detective! Aparece una tarjeta. Decide a qué nivel de organización pertenece y toca ese nivel (o pulsa la tecla del 1 al 6). Haz una racha para ganar XP extra.")}</p><div class="lv-det"></div>`;
  const root = box.querySelector(".lv-det"); let lock = false;
  const onKey = e => { if (/^[1-6]$/.test(e.key) && !lock && D.i < D.order.length && box.isConnected) { const b = root.querySelectorAll(".lv-bin")[+e.key - 1]; b && b.click(); } };
  document.addEventListener("keydown", onKey);
  function paint() {
    if (D.i >= D.order.length) {
      root.innerHTML = `<div class="lv-finish2"><b>${L("Case closed!", "¡Caso cerrado!")}</b><p>${L("You classified every card. Right:", "Clasificaste todas las tarjetas. Aciertos:")} <b>${D.right}</b> · ${L("best streak:", "mejor racha:")} <b>${D.best}</b> · ${L("slips:", "fallos:")} <b>${D.wrong}</b></p><button type="button" class="lv-btn" id="lv-again">${L("Play another round", "Jugar otra ronda")}</button></div>`;
      root.querySelector("#lv-again").addEventListener("click", () => { lab.det = fresh(); box.innerHTML = ""; station3(box, ctx); }); ctx.setStatus(3, L("done", "hecho")); ctx.done("s3"); return;
    }
    const it = ITEMS[D.order[D.i]];
    root.innerHTML = `<div class="lv-dots">${D.order.map((_, n) => `<i class="${n < D.i ? "on" : n === D.i ? "cur" : ""}"></i>`).join("")}</div>
      <div class="lv-hudmini"><span>${L("Streak", "Racha")} <b>${D.streak}</b></span><span>${L("Best", "Mejor")} <b>${D.best}</b></span></div>
      <div class="lv-bigcard" aria-live="polite"><small>${L("Which level is this?", "¿De qué nivel es?")}</small><b>${esc(T(it.n))}</b></div>
      <div class="lv-bins">${LEVELS.map((lv, n) => `<button type="button" class="lv-bin" data-l="${n}" style="--c:${lv.color}"><kbd>${n + 1}</kbd><b>${esc(T(lv.name))}</b></button>`).join("")}</div><div class="lv-feed" role="status" aria-live="polite"></div>`;
    const feed = root.querySelector(".lv-feed"), card = root.querySelector(".lv-bigcard");
    root.querySelectorAll(".lv-bin").forEach(b => b.addEventListener("click", () => {
      if (lock) return; const l = +b.dataset.l;
      if (l === it.lvl) {
        lock = true; D.right++; D.streak++; D.best = Math.max(D.best, D.streak); const xp = 8 + Math.min(10, D.streak) + (D.tries ? 0 : 4); addXp(xp, b); b.classList.add("right"); burstAt(b, LEVELS[l].color, 20);
        feed.innerHTML = `<b class="good">${D.streak >= 3 ? "🔥 " + L("Streak", "Racha") + " x" + D.streak + "! " : L("Yes! ", "¡Sí! ")}</b>${esc(T(it.why))}`;
        sim.recordTrial({ station: L("3 Level detective", "3 Detective de niveles"), level: lvName(it.lvl), item: T(it.n), step: L("Classified", "Clasificado"), value: D.tries, result: L("correct", "correcto") });
        D.i++; D.tries = 0; sim.saveState(); ctx.setStatus(3, `${D.i}/${D.order.length}`);
        setTimeout(() => { lock = false; paint(); }, reduced() ? 600 : 1300);
      } else {
        D.tries++; D.wrong++; D.streak = 0; b.classList.add("wrong"); b.disabled = true; shake(b); shake(card);
        sim.recordTrial({ station: L("3 Level detective", "3 Detective de niveles"), level: lvName(l), item: T(it.n), step: L("Classified", "Clasificado"), value: D.tries, result: L("not this level", "no es este nivel") });
        feed.innerHTML = `<b class="bad">${L("Not", "No es")} ${esc(lvName(l))}.</b> ${D.tries >= 2 ? esc(T(LEVELS[it.lvl].def)) : L("Ask: is it made of cells? tissues? organs?", "Pregunta: ¿está hecho de células? ¿tejidos? ¿órganos?")}`;
        if (D.tries === 1) D.order.push(D.order[D.i]); /* it comes back once more */
        if (D.tries >= 3) { root.querySelectorAll(".lv-bin")[it.lvl].classList.add("hint"); }
        sim.saveState();
      }
    }));
  }
  paint(); ctx.setStatus(3, `${Math.min(D.i, D.order.length)}/${D.order.length}`);
  return () => document.removeEventListener("keydown", onKey);
}

/* ================================================================== STATION 4: PHOTO LAB (real photographs) */
export function station4(box, ctx) {
  const { sim, lab, addXp } = ctx; lab.ph = lab.ph || {}; let cur = lab.phcur || 0; const total = PHOTOS.reduce((n, p) => n + p.prompts.length + 1, 0); const misses = {};
  box.innerHTML = `<p class="lv-lede">${L("These are REAL photographs. Read each task and tap the right place on the picture. Then say which level of organisation the whole photo shows.", "Estas son fotografías REALES. Lee cada tarea y toca el lugar correcto de la imagen. Después di qué nivel de organización muestra toda la foto.")}</p><div class="lv-pills lv-pills--photo"></div><div class="lv-pbody"></div>`;
  const pills = box.querySelector(".lv-pills"), body = box.querySelector(".lv-pbody");
  const key = (pi, qi) => `${PHOTOS[pi].id}${qi}`, vkey = pi => `${PHOTOS[pi].id}v`;
  const count = () => Object.keys(lab.ph).length;
  const photoDone = i => PHOTOS[i].prompts.every((_, k) => lab.ph[key(i, k)]) && lab.ph[vkey(i)];
  function paint() {
    const p = PHOTOS[cur];
    pills.innerHTML = PHOTOS.map((q, i) => `<button type="button" class="lv-pill ${i === cur ? "is-on" : ""} ${photoDone(i) ? "done" : ""}" data-i="${i}" style="--c:${LEVELS[q.level].color}">${photoDone(i) ? "★ " : ""}${esc(T(q.name))}</button>`).join("");
    pills.querySelectorAll(".lv-pill").forEach(b => b.addEventListener("click", () => { cur = +b.dataset.i; lab.phcur = cur; sim.saveState(); paint(); }));
    const qi = p.prompts.findIndex((_, k) => !lab.ph[key(cur, k)]), verdictTime = qi < 0 && !lab.ph[vkey(cur)]; const cr = PHOTO_CREDITS[p.id];
    body.innerHTML = `<div class="lv-task" role="status" aria-live="polite"><b>${photoDone(cur) ? L("Photo complete ★", "Foto completa ★") : verdictTime ? L("Last task", "Última tarea") : `${L("Task", "Tarea")} ${qi + 1}/${p.prompts.length}`}</b> ${photoDone(cur) ? esc(T(p.name)) : verdictTime ? esc(T(p.verdict[0])) : esc(T(p.prompts[qi].q))}</div>
      <div class="lv-photo"><img src="photos/${p.id}.jpg" alt="${esc(T(p.alt))}" draggable="false"><div class="lv-marks"></div></div><div class="lv-verdict"></div><div class="lv-feed"></div>
      <p class="lv-credit">${L("Photo", "Foto")}: ${esc(cr.who)}, <a href="${cr.licUrl}" target="_blank" rel="noopener">${esc(cr.lic)}</a>, <a href="${cr.page}" target="_blank" rel="noopener">Wikimedia Commons</a>.</p>`;
    const wrap = body.querySelector(".lv-photo"), img = wrap.querySelector("img"), marks = wrap.querySelector(".lv-marks"), feed = body.querySelector(".lv-feed"), vd = body.querySelector(".lv-verdict");
    const ring = (fx, fy, fr, cls) => { const d = document.createElement("i"); d.className = "lv-ring " + cls; d.style.cssText = `left:${fx * 100}%;top:${fy * 100}%;width:${fr * 200}%;aspect-ratio:1/1`; marks.append(d); return d; };
    p.prompts.forEach((pr, k) => { if (lab.ph[key(cur, k)]) { const t0 = pr.t[0]; ring(t0[0], t0[1], t0[2], "ok"); } });
    if (verdictTime) {
      vd.innerHTML = `<div class="lv-bins lv-bins--sm">${LEVELS.map((lv, n) => `<button type="button" class="lv-bin" data-l="${n}" style="--c:${lv.color}"><b>${esc(T(lv.name))}</b></button>`).join("")}</div>`;
      vd.querySelectorAll(".lv-bin").forEach(b => b.addEventListener("click", () => {
        const l = +b.dataset.l, ans = p.verdict[1];
        if (l === ans) { lab.ph[vkey(cur)] = 1; sim.saveState(); b.classList.add("right"); burstAt(b, LEVELS[l].color, 20); addXp(15, b); sim.recordTrial({ station: L("4 Photo lab", "4 Lab de fotos"), level: lvName(ans), item: T(p.name), step: T(p.verdict[0]), value: misses[vkey(cur)] || 0, result: lvName(ans) }); ctx.setStatus(4, `${count()}/${total}`); if (count() >= total) ctx.done("s4"); setTimeout(paint, 900); }
        else { misses[vkey(cur)] = (misses[vkey(cur)] || 0) + 1; b.classList.add("wrong"); b.disabled = true; shake(b); feed.innerHTML = `<b class="bad">${L("Not quite.", "Casi.")}</b> ${esc(T(LEVELS[ans].def))}`; }
      }));
      return;
    }
    if (qi < 0) return;
    const pr = p.prompts[qi], mk = key(cur, qi);
    wrap.addEventListener("click", e => {
      if (lab.ph[mk]) return; const r = img.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const hit = pr.t.find(([fx, fy, fr]) => Math.hypot(x - fx * r.width, y - fy * r.width * 0 - fy * r.height) <= fr * r.width);
      if (hit) {
        const first1 = !misses[mk]; lab.ph[mk] = first1 ? "first" : "hint"; sim.saveState();
        const rg = ring(hit[0], hit[1], hit[2], "ok"); burstAt(rg, "#7dffb4", 16); addXp(first1 ? 15 : 8, rg);
        sim.recordTrial({ station: L("4 Photo lab", "4 Lab de fotos"), level: lvName(p.level), item: T(p.name), step: T(pr.q), value: misses[mk] || 0, result: first1 ? L("found first try", "encontrado a la primera") : L("found after hints", "encontrado con pistas") });
        sim.toast(T(pr.ok), "success"); ctx.setStatus(4, `${count()}/${total}`); setTimeout(paint, 900);
      } else {
        misses[mk] = (misses[mk] || 0) + 1; const rg = ring(x / r.width, y / r.height, .05, "bad"); shake(wrap); setTimeout(() => rg.remove(), 900);
        feed.innerHTML = `<b class="bad">${L("Not quite.", "Casi.")}</b> ${L("Look again at the task and try another spot.", "Vuelve a leer la tarea y prueba en otro sitio.")}`;
        if (misses[mk] >= 2) { const t0 = pr.t[0]; const g = ring(t0[0], t0[1], t0[2], "hint"); setTimeout(() => g.remove(), 2600); }
      }
    });
  }
  paint(); ctx.setStatus(4, `${count()}/${total}`);
  return () => {};
}

/* ================================================================== STATION 5: TEAMWORK LAB */
const LAB = [
  { id: "leaf", color: "#a5ef8e", title: ["Leaf Builder", "Constructor de hojas"], ask: ["A leaf is an ORGAN made of several tissues. Switch tissues off one at a time and see how much sugar still reaches the plant. Test the whole leaf and every missing tissue.", "Una hoja es un ÓRGANO hecho de varios tejidos. Apaga los tejidos uno a uno y mira cuánto azúcar llega aún a la planta. Prueba la hoja completa y cada tejido que falta."], target: 40 },
  { id: "heart", color: "#ff9e98", title: ["Heart Team", "Equipo del corazón"], ask: ["The heart is an ORGAN made of muscle, connective (valves) and nerve tissue. Break each tissue in turn and see how much blood is pumped. A healthy resting heart pumps about 5 litres each minute.", "El corazón es un ÓRGANO hecho de tejido muscular, conectivo (válvulas) y nervioso. Estropea cada tejido y mira cuánta sangre se bombea. Un corazón sano en reposo bombea unos 5 litros por minuto."], target: 4.5 },
  { id: "relay", color: "#baacff", title: ["Oxygen Relay", "Relevo de oxígeno"], ask: ["Two ORGAN SYSTEMS deliver oxygen to your muscles: the respiratory system (lungs) and the circulatory system (heart and blood). Set both so the muscles get enough oxygen for rest, a jog and a sprint.", "Dos SISTEMAS DE ÓRGANOS llevan oxígeno a tus músculos: el respiratorio (pulmones) y el circulatorio (corazón y sangre). Ajústalos para que los músculos reciban oxígeno suficiente en reposo, al trotar y al correr a toda velocidad."], target: 0 },
];
const DEMAND = { rest: 100, jog: 200, sprint: 300 };
const leafModel = (s) => { const made = Math.round(s.light * .6 * (s.pal ? 1 : .15) * (s.xyl ? 1 : .2) * (s.epi ? 1 : .5)); return { made, out: s.phl ? made : 0 }; };
const heartModel = (s) => { const hr = s.nerve ? 70 : 38, sv = 70 * s.muscle / 100 * (s.valve ? 1 : .5); return { hr, out: Math.round(hr * sv / 100) / 10 }; };
const relayModel = (s) => { const intake = s.breath * 10, deliver = Math.round(s.hr * 2.2); const out = Math.min(intake, deliver); return { intake, deliver, out, limit: intake <= deliver ? "lungs" : "heart" }; };

export function station5(box, ctx) {
  const { sim, lab, addXp } = ctx; lab.lb = lab.lb || { tab: 0, met: {}, seen: {}, runs: { leaf: [], heart: [], relay: [] }, set: { leaf: { pal: 1, xyl: 1, phl: 1, epi: 1, light: 100 }, heart: { muscle: 100, valve: 1, nerve: 1 }, relay: { breath: 12, hr: 70, act: "rest" } } };
  const S = lab.lb; let running = false, runStart = 0, stopLoop = null;
  box.innerHTML = `<p class="lv-lede">${L("Test how the parts at one level make the next level work. Change a setting, watch the model, press RUN to log a result. Complete all three experiments.", "Comprueba cómo las partes de un nivel hacen funcionar el siguiente. Cambia un ajuste, mira el modelo y pulsa EJECUTAR para registrar un resultado. Completa los tres experimentos.")}</p>
    <div class="lv-pills lv-pills--lab"></div><div class="lv-labbody"></div>`;
  const pills = box.querySelector(".lv-pills"), body = box.querySelector(".lv-labbody");
  const need = { leaf: ["full", "pal", "xyl", "phl", "epi"], heart: ["full", "valve", "nerve", "muscle"], relay: ["rest", "jog", "sprint"] };
  const doneExp = id => need[id].every(k => S.seen[id + k]);
  const nDone = () => LAB.filter(e => doneExp(e.id)).length;
  function paint() {
    stopLoop && stopLoop(); const ex = LAB[S.tab];
    pills.innerHTML = LAB.map((e, i) => `<button type="button" class="lv-pill ${i === S.tab ? "is-on" : ""} ${doneExp(e.id) ? "done" : ""}" data-i="${i}" style="--c:${e.color}">${doneExp(e.id) ? "★ " : ""}${esc(T(e.title))}</button>`).join("");
    pills.querySelectorAll(".lv-pill").forEach(b => b.addEventListener("click", () => { if (running) return; S.tab = +b.dataset.i; sim.saveState(); paint(); }));
    const st = S.set[ex.id];
    const checklist = need[ex.id].map(k => `<li class="${S.seen[ex.id + k] ? "ok" : ""}">${S.seen[ex.id + k] ? "✔" : "○"} ${esc(T(CHECK[ex.id][k]))}</li>`).join("");
    body.innerHTML = `<div class="lv-ask"><b>${esc(T(ex.ask))}</b></div>
      <div class="lv-labgrid"><div class="lv-stage lv-stage--lab"><canvas width="900" height="460" role="img" aria-label="${esc(T(ex.title))}"></canvas></div>
      <div class="lv-panel"><div class="lv-controls"></div><div class="lv-readout"></div>
        <button type="button" class="lv-btn lv-btn--big" id="lv-run">${L("RUN the test", "EJECUTAR la prueba")}</button><div class="lv-feed" role="status" aria-live="polite"></div>
        <p class="lv-gt">${L("Tests still to do", "Pruebas por hacer")}</p><ul class="lv-check">${checklist}</ul></div></div>
      <div class="lv-graphwrap"><p class="lv-gt">${L("Your results so far", "Tus resultados hasta ahora")}</p><div class="lv-bars"></div></div>`;
    const cv = body.querySelector("canvas"), g = cv.getContext("2d"), art = createLevelsArt(cv); art.setLang(es());
    const ctl = body.querySelector(".lv-controls"), ro = body.querySelector(".lv-readout"), feed = body.querySelector(".lv-feed");
    const sw = (key, label, on) => `<button type="button" class="lv-tog ${on ? "on" : ""}" data-k="${key}" aria-pressed="${!!on}"><span class="lv-tog__i"></span><b>${esc(T(label))}</b></button>`;
    if (ex.id === "leaf") ctl.innerHTML = `<p class="lv-gt">${L("Tissues in this leaf (tap to switch off/on)", "Tejidos de esta hoja (toca para apagar/encender)")}</p>${sw("pal", ["Palisade tissue (catches light)", "Tejido en empalizada (capta luz)"], st.pal)}${sw("xyl", ["Xylem (brings water in)", "Xilema (trae agua)"], st.xyl)}${sw("phl", ["Phloem (carries sugars away)", "Floema (lleva azúcares)"], st.phl)}${sw("epi", ["Epidermis (protective skin)", "Epidermis (piel protectora)"], st.epi)}
      <label class="lv-lab" for="lv-light">${L("Light level", "Nivel de luz")}: <b id="lv-lv"></b></label><input id="lv-light" type="range" min="25" max="100" step="25" value="${st.light}">`;
    if (ex.id === "heart") ctl.innerHTML = `<p class="lv-gt">${L("Tissues in this heart", "Tejidos de este corazón")}</p>${sw("valve", ["Valves (connective tissue)", "Válvulas (tejido conectivo)"], st.valve)}${sw("nerve", ["Nerve tissue (sets the timing)", "Tejido nervioso (marca el ritmo)"], st.nerve)}
      <label class="lv-lab" for="lv-mus">${L("Muscle tissue working", "Tejido muscular que funciona")}: <b id="lv-mv"></b></label><input id="lv-mus" type="range" min="20" max="100" step="10" value="${st.muscle}">`;
    if (ex.id === "relay") ctl.innerHTML = `<p class="lv-gt">${L("What are the muscles doing?", "¿Qué hacen los músculos?")}</p><div class="lv-acts">${["rest", "jog", "sprint"].map(a => `<button type="button" class="lv-act ${st.act === a ? "on" : ""}" data-a="${a}">${a === "rest" ? L("Rest", "Reposo") : a === "jog" ? L("Jog", "Trotar") : L("Sprint", "Correr")}</button>`).join("")}</div>
      <label class="lv-lab" for="lv-br">${L("Lungs: breaths per minute", "Pulmones: respiraciones por minuto")}: <b id="lv-brv"></b></label><input id="lv-br" type="range" min="6" max="30" step="2" value="${st.breath}">
      <label class="lv-lab" for="lv-hr">${L("Heart: beats per minute", "Corazón: latidos por minuto")}: <b id="lv-hrv"></b></label><input id="lv-hr" type="range" min="50" max="180" step="10" value="${st.hr}">`;
    const curModel = () => ex.id === "leaf" ? leafModel(st) : ex.id === "heart" ? heartModel(st) : relayModel(st);
    const readout = () => {
      const r = curModel();
      if (ex.id === "leaf") { body.querySelector("#lv-lv").textContent = st.light + "%"; ro.innerHTML = `<span>${L("Sugar made", "Azúcar fabricado")}: <b>${r.made}</b> ${L("units/min", "unidades/min")}</span><span>${L("Sugar reaching the plant", "Azúcar que llega a la planta")}: <b class="${r.out >= ex.target ? "okv" : ""}">${r.out}</b> ${L("units/min", "unidades/min")}</span><span>${L("Target", "Objetivo")}: <b>${ex.target}</b></span>`; }
      if (ex.id === "heart") { body.querySelector("#lv-mv").textContent = st.muscle + "%"; ro.innerHTML = `<span>${L("Heart rate", "Frecuencia cardíaca")}: <b>${r.hr}</b> ${L("beats/min", "latidos/min")}</span><span>${L("Blood pumped", "Sangre bombeada")}: <b class="${r.out >= ex.target ? "okv" : ""}">${r.out}</b> ${L("litres/min", "litros/min")}</span><span>${L("Healthy target", "Objetivo sano")}: <b>≥ ${ex.target}</b></span>`; }
      if (ex.id === "relay") { body.querySelector("#lv-brv").textContent = st.breath; body.querySelector("#lv-hrv").textContent = st.hr; const need2 = DEMAND[st.act]; ro.innerHTML = `<div class="lv-rbar"><i style="--w:${clamp(r.intake / 360 * 100, 0, 100)}%;--c:#5bdfff"></i><span>${L("Lungs take in", "Los pulmones toman")} <b>${r.intake}</b></span></div><div class="lv-rbar"><i style="--w:${clamp(r.deliver / 400 * 100, 0, 100)}%;--c:#ff9e98"></i><span>${L("Heart delivers", "El corazón entrega")} <b>${r.deliver}</b></span></div><div class="lv-rbar"><i style="--w:${clamp(need2 / 360 * 100, 0, 100)}%;--c:#ffce6b"></i><span>${L("Muscles need", "Los músculos necesitan")} <b>${need2}</b></span></div><span>${L("Reaching muscles", "Llega a los músculos")}: <b class="${r.out >= need2 ? "okv" : ""}">${r.out}</b> · ${L("limited by the", "limita el")} <b>${r.limit === "lungs" ? L("lungs", "pulmón") : L("heart", "corazón")}</b></span>`; }
    };
    ctl.querySelectorAll(".lv-tog").forEach(b => b.addEventListener("click", () => { if (running) return; const k = b.dataset.k; st[k] = st[k] ? 0 : 1; b.classList.toggle("on", !!st[k]); b.setAttribute("aria-pressed", !!st[k]); sim.saveState(); readout(); }));
    ctl.querySelectorAll(".lv-act").forEach(b => b.addEventListener("click", () => { if (running) return; st.act = b.dataset.a; ctl.querySelectorAll(".lv-act").forEach(x => x.classList.toggle("on", x === b)); sim.saveState(); readout(); }));
    [["#lv-light", "light"], ["#lv-mus", "muscle"], ["#lv-br", "breath"], ["#lv-hr", "hr"]].forEach(([sel, k]) => { const el = ctl.querySelector(sel); el && el.addEventListener("input", () => { st[k] = +el.value; sim.saveState(); readout(); }); });
    readout(); bars();
    function bars() {
      const runs = S.runs[ex.id].slice(-8), max = ex.id === "leaf" ? 60 : ex.id === "heart" ? 6 : 360;
      body.querySelector(".lv-bars").innerHTML = runs.length ? runs.map(r => `<div class="lv-bar"><span>${esc(r.label)}</span><i style="--w:${clamp(r.out / max * 100, 2, 100)}%;--c:${r.met ? "#7dffb4" : "#ffd75e"}"></i><b>${r.out}</b></div>`).join("") : `<p class="lv-sub">${L("Press RUN to add your first bar.", "Pulsa EJECUTAR para añadir tu primera barra.")}</p>`;
    }
    /* cosmetic drawing */
    let ph = 0, tArt = .25, hbPhase = 0;
    stopLoop = loop(dt => { ph += dt; drawLab(g, art, ex, st, ph, running ? Math.min(1, (performance.now() - runStart) / 2400) : -1, dt, { get t() { return tArt; }, set t(v) { tArt = v; } }); });
    if (reduced()) drawLab(g, art, ex, st, 1, -1, 0, { t: .3 });
    body.querySelector("#lv-run").addEventListener("click", ev => {
      if (running) return; running = true; runStart = performance.now(); ev.target.disabled = true; feed.textContent = L("Running the test...", "Ejecutando la prueba...");
      const snap = JSON.parse(JSON.stringify(st));
      setTimeout(() => {
        running = false; ev.target.disabled = false; const r = ex.id === "leaf" ? leafModel(snap) : ex.id === "heart" ? heartModel(snap) : relayModel(snap);
        let label, keyName, met, condition;
        if (ex.id === "leaf") {
          const off = [["pal", ["no palisade", "sin empalizada"]], ["xyl", ["no xylem", "sin xilema"]], ["phl", ["no phloem", "sin floema"]], ["epi", ["no epidermis", "sin epidermis"]]].filter(a => !snap[a[0]]);
          keyName = off.length === 0 ? "full" : off.length === 1 ? off[0][0] : null; label = off.length ? off.map(a => T(a[1])).join(" + ") : L("whole leaf", "hoja completa"); met = r.out >= ex.target; condition = `${label}, ${L("light", "luz")} ${snap.light}%`;
          if (keyName === "full" && snap.light < 75) keyName = null;
        } else if (ex.id === "heart") {
          keyName = !snap.valve && snap.nerve && snap.muscle === 100 ? "valve" : !snap.nerve && snap.valve && snap.muscle === 100 ? "nerve" : snap.valve && snap.nerve && snap.muscle <= 50 ? "muscle" : snap.valve && snap.nerve && snap.muscle === 100 ? "full" : null;
          const bits = [snap.valve ? "" : L("no valves", "sin válvulas"), snap.nerve ? "" : L("no nerve", "sin nervio"), snap.muscle < 100 ? snap.muscle + "% " + L("muscle", "músculo") : ""].filter(Boolean); label = bits.length ? bits.join(" + ") : L("healthy heart", "corazón sano"); met = r.out >= ex.target; condition = label;
        } else {
          const need2 = DEMAND[snap.act]; met = r.out >= need2; keyName = met ? snap.act : null; label = `${snap.act === "rest" ? L("rest", "reposo") : snap.act === "jog" ? L("jog", "trotar") : L("sprint", "correr")} ${snap.breath}/${snap.hr}`; condition = `${label} (${L("breaths", "resp.")}/${L("beats", "latidos")})`;
        }
        S.runs[ex.id].push({ label, out: ex.id === "relay" ? r.out : r.out, met }); if (keyName) { const first = !S.seen[ex.id + keyName]; S.seen[ex.id + keyName] = 1; if (first) addXp(25, body.querySelector(".lv-bars")); }
        addXp(5, body.querySelector("#lv-run")); sim.saveState();
        const unit = ex.id === "leaf" ? L("units/min delivered", "unidades/min entregadas") : ex.id === "heart" ? "L/min" : L("units/min to muscles", "unidades/min a los músculos");
        sim.recordTrial({ station: L("5 Teamwork lab", "5 Lab de trabajo en equipo"), level: ex.id === "relay" ? lvName(4) : lvName(3), item: T(ex.title), step: condition, value: r.out, result: `${met ? L("target met", "objetivo alcanzado") : L("target missed", "objetivo no alcanzado")} (${unit})` });
        if (met) { feed.innerHTML = `<b class="good">${L("Working!", "¡Funciona!")}</b> ${ex.id === "relay" ? L(`${r.out} reaches the muscles; they need ${DEMAND[snap.act]}.`, `Llegan ${r.out} a los músculos; necesitan ${DEMAND[snap.act]}.`) : L("Every part is doing its job.", "Cada parte hace su trabajo.")}`; burstAt(body.querySelector(".lv-bars"), "#7dffb4", 22); }
        else { feed.innerHTML = `<b class="bad">${L("Not enough.", "No basta.")}</b> ${ex.id === "leaf" ? (snap.out === 0 ? "" : "") + whyLeaf(snap, r) : ex.id === "heart" ? whyHeart(snap) : L(`Only ${r.out} reaches the muscles; they need ${DEMAND[snap.act]}. The ${r.limit === "lungs" ? "lungs" : "heart"} is the limit. Raise it.`, `Solo llegan ${r.out} a los músculos; necesitan ${DEMAND[snap.act]}. El límite es el ${r.limit === "lungs" ? "pulmón" : "corazón"}. Súbelo.`)}`; shake(body.querySelector(".lv-readout")); }
        bars(); paintPillsOnly(); ctx.setStatus(5, `${nDone()}/3`); box.querySelector(".lv-check").innerHTML = need[ex.id].map(k => `<li class="${S.seen[ex.id + k] ? "ok" : ""}">${S.seen[ex.id + k] ? "✔" : "○"} ${esc(T(CHECK[ex.id][k]))}</li>`).join("");
        if (nDone() === 3) ctx.done("s5");
      }, reduced() ? 150 : 2400);
    });
  }
  function paintPillsOnly() { pills.querySelectorAll(".lv-pill").forEach((b, i) => { const e = LAB[i]; b.classList.toggle("done", doneExp(e.id)); b.textContent = (doneExp(e.id) ? "★ " : "") + T(e.title); }); }
  paint(); ctx.setStatus(5, `${nDone()}/3`);
  return () => stopLoop && stopLoop();
}
const CHECK = {
  leaf: { full: [["Test the whole leaf (light 75% or more)", "Prueba la hoja completa (luz 75% o más)"], ["Test with palisade tissue off", "Prueba sin tejido en empalizada"]].slice(0, 1)[0], pal: ["Test with palisade tissue off", "Prueba sin tejido en empalizada"], xyl: ["Test with xylem off", "Prueba sin xilema"], phl: ["Test with phloem off", "Prueba sin floema"], epi: ["Test with epidermis off", "Prueba sin epidermis"] },
  heart: { full: ["Test the healthy heart", "Prueba el corazón sano"], valve: ["Test with valves off (muscle 100%)", "Prueba sin válvulas (músculo 100%)"], nerve: ["Test with nerve tissue off (muscle 100%)", "Prueba sin tejido nervioso (músculo 100%)"], muscle: ["Test with muscle at 50% or less", "Prueba con músculo al 50% o menos"] },
  relay: { rest: ["Meet the demand at rest", "Cubre la demanda en reposo"], jog: ["Meet the demand when jogging", "Cubre la demanda al trotar"], sprint: ["Meet the demand when sprinting", "Cubre la demanda al correr"] },
};
function whyLeaf(s, r) {
  if (!s.xyl) return L("No xylem means no water arrives, and the leaf needs water to make sugar.", "Sin xilema no llega agua, y la hoja necesita agua para fabricar azúcar.");
  if (!s.pal) return L("Without palisade tissue most of the light is not absorbed.", "Sin el tejido en empalizada casi no se absorbe luz.");
  if (!s.phl) return L("Sugar is made but cannot leave: no phloem means nothing reaches the rest of the plant.", "Se fabrica azúcar pero no puede salir: sin floema no llega nada al resto de la planta.");
  if (!s.epi) return L("Without the protective epidermis the leaf loses water and wilts.", "Sin la epidermis protectora la hoja pierde agua y se marchita.");
  return L("Raise the light level.", "Sube el nivel de luz.");
}
function whyHeart(s) {
  if (!s.valve) return L("Without valves blood leaks backwards, so less is pushed on round the body.", "Sin válvulas la sangre retrocede y se empuja menos hacia el cuerpo.");
  if (!s.nerve) return L("Without nerve tissue the beat loses its timing and slows down.", "Sin tejido nervioso el latido pierde el ritmo y se hace más lento.");
  return L("Too little muscle: each beat squeezes out less blood.", "Muy poco músculo: cada latido saca menos sangre.");
}

/* ---- drawing for the lab canvases (cosmetic only; reads state, never decides anything) ---- */
function drawLab(g, art, ex, st, ph, prog, dt, tref) {
  const cv = g.canvas, W = cv.width, H = cv.height, running = prog >= 0, p = running ? prog : 0, s = art.scaleFor(W, H);
  const X = x => W / 2 + x * s, Y = y => H / 2 + y * s;
  if (ex.id === "leaf") {
    const sick = !st.pal ? "hue-rotate(55deg) saturate(.45) brightness(1.15)" : !st.epi ? "saturate(.55) brightness(.85)" : "none";
    tref.t = (tref.t + dt / (st.xyl ? 8 : 30)) % 1;
    g.filter = sick; art.drawOne(1, 3, tref.t, { zoom: 1 }); g.filter = "none";
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 5; i++) { const f = (ph * .3 + i / 5) % 1; g.fillStyle = `rgba(255,243,170,${.35 * st.light / 100 * (1 - f)})`; g.beginPath(); g.moveTo(X(-60 + i * 55), 0); g.lineTo(X(-30 + i * 55), 0); g.lineTo(X(10 + i * 55), Y(-20)); g.lineTo(X(-20 + i * 55), Y(-20)); g.closePath(); g.fill(); }
    if (!st.xyl) { g.strokeStyle = "#ff6b84"; g.lineWidth = 7; const x = X(-118), y = Y(41); g.beginPath(); g.moveTo(x - 20, y - 20); g.lineTo(x + 20, y + 20); g.moveTo(x + 20, y - 20); g.lineTo(x - 20, y + 20); g.stroke(); lbl(g, L("No water arriving", "No llega agua"), x, y + 44, "#ff9aa8"); }
    if (!st.phl) { for (let i = 0; i < 14; i++) { const x = X(60 + (i * 17) % 60) + Math.sin(ph * 3 + i) * 5, y = Y(-10 + ((i * 29) % 70) - 30) + Math.cos(ph * 2 + i) * 4; g.fillStyle = "#ffce6b"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } lbl(g, L("Sugars stuck: no way out", "Azúcares atascados: sin salida"), X(80), Y(-110), "#ffd75e"); }
    if (!st.epi) { for (let i = 0; i < 12; i++) { const f = (ph * .5 + i / 12) % 1; g.fillStyle = `rgba(150,225,255,${1 - f})`; g.beginPath(); g.arc(X(-40 + (i * 31) % 150) + Math.sin(i + ph * 2) * 6, Y(-30) - f * 130 * s * .6, 5, 0, 7); g.fill(); } lbl(g, L("Water escaping, leaf wilting", "El agua escapa, la hoja se marchita"), X(40), Y(120), "#9fe6ff"); }
    if (!st.pal) lbl(g, L("Little light absorbed", "Se absorbe poca luz"), X(40), Y(120), "#ffe08a");
  } else if (ex.id === "heart") {
    const hr = st.nerve ? 70 : 38, wob = st.nerve ? 1 : .35 + Math.abs(Math.sin(ph * 1.7)) ** 3 * 1.3;
    tref.t = (tref.t + dt * hr / 540 * wob) % 1;
    g.filter = st.muscle < 60 ? "saturate(.55) brightness(.85)" : "none"; art.drawOne(2, 3, tref.t, { zoom: 1.12 }); g.filter = "none"; g.setTransform(1, 0, 0, 1, 0, 0);
    if (!st.valve) for (let i = 0; i < 7; i++) { const f = (ph * .6 + i / 7) % 1; g.fillStyle = `rgba(110,190,255,${1 - f})`; g.beginPath(); g.arc(X(30 + i * 3) - f * 16, Y(-120 + f * 110), 6, 0, 7); g.fill(); }
    if (!st.valve) lbl(g, L("Blood leaking backwards", "La sangre retrocede"), X(120), Y(-105), "#9fd4ff");
    if (!st.nerve) lbl(g, L("Irregular, slow beat", "Latido irregular y lento"), X(-150), Y(-110), "#ffd75e");
    if (st.muscle < 60) lbl(g, L("Weak muscle: small squeeze", "Músculo débil: apretón pequeño"), X(0), Y(150), "#ff9aa8");
    /* ECG strip */
    g.fillStyle = "#04121f"; g.fillRect(14, H - 78, 250, 64); g.strokeStyle = "#7dffb4"; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x < 250; x++) { const tt = ph * 90 - x, per = st.nerve ? 76 : 150 + Math.sin(Math.floor((ph * 90 - x) / 150) * 2.1) * 40, m = ((tt % per) + per) % per, y = m < 4 ? -26 : m < 8 ? 18 : m < 14 ? -4 : 0; x ? g.lineTo(14 + x, H - 46 + y) : g.moveTo(14 + x, H - 46 + y); } g.stroke();
  } else {
    const hr = st.hr, rate = st.breath, act = st.act;
    tref.t = (tref.t + dt * hr / 540) % 1; const r = relayModel(st), ok = r.out >= DEMAND[act];
    art.drawOne(2, 4, tref.t, { zoom: 1.12 }); g.setTransform(1, 0, 0, 1, 0, 0);
    const br = (Math.sin(ph * rate / 60 * 2 * Math.PI) + 1) / 2;
    for (const sx of [-1, 1]) { g.strokeStyle = `rgba(91,223,255,${.25 + .5 * br})`; g.lineWidth = 3; g.beginPath(); g.ellipse(X(sx * 11), Y(-57), (7 + br * 6) * s, (13 + br * 6) * s, sx * .2, 0, 7); g.stroke(); }
    const pulse = .5 + .5 * Math.sin(ph * 6); g.strokeStyle = ok ? "rgba(125,255,180,.85)" : `rgba(255,107,132,${.4 + .5 * pulse})`; g.lineWidth = 5; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(X(sx * 18), Y(55), 12 * s, 44 * s, sx * .08, 0, 7); g.stroke(); }
    lbl(g, ok ? L("Muscles get enough oxygen", "Los músculos reciben suficiente oxígeno") : L("Muscles short of oxygen", "A los músculos les falta oxígeno"), W / 2, H - 14, ok ? "#7dffb4" : "#ff9aa8");
    lbl(g, L("lungs", "pulmones"), X(-60), Y(-62), "#9fe6ff"); lbl(g, L("heart + blood", "corazón + sangre"), X(70), Y(-48), "#ffb3ab");
  }
  if (running) { g.fillStyle = "#04202c99"; g.fillRect(0, H - 8, W, 8); g.fillStyle = "#7dffb4"; g.fillRect(0, H - 8, W * p, 8); }
}
function lbl(g, text, x, y, col) { g.font = "700 22px system-ui, sans-serif"; g.textAlign = "center"; g.lineWidth = 5; g.strokeStyle = "#04121f"; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); }
