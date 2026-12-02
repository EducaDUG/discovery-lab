/* Renewable Energy Revision Hubs (v2) - shared engine. One page per module is built from a config (modules/mN.js) and data (data/mN.js).
   Self-contained: vendored Three.js, the Discovery Lab game kit (Mystery game), accessibility + language switch from engine/. Progress is saved in localStorage only. */
import { $, $$, el, clamp, reduced, lang, disposeAll } from "./scene.js?v=4";
import { labWind, labGreenhouse, labDam, labTide, labGrid, labHome } from "./labs-a.js?v=4";
import { labSorter, labCommons, labPopulation, labCorridor, labCity } from "./labs-b.js?v=4";

const ES = lang() === "es";
const abs = p => new URL(p, location.href).href;
const L = (en, es) => (ES ? es : en);
const shuf = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const RANKS = [[0, "Spark", "Chispa"], [120, "Circuit", "Circuito"], [300, "Generator", "Generador"], [520, "Grid Engineer", "Ingeniero de red"], [800, "Energy Architect", "Arquitecto de energía"], [1150, "Sustainability Leader", "Líder de sostenibilidad"]];
const LAB_FN = { wind: labWind, greenhouse: labGreenhouse, dam: labDam, tide: labTide, grid: labGrid, home: labHome, commons: labCommons, population: labPopulation, corridor: labCorridor, city: labCity };
const LAB_NAME = { wind: "Wind Wake Lab", greenhouse: "Greenhouse Earth", dam: "Dam Power", tide: "Tidal Barrage", grid: "Grid Balance", home: "Efficient Home", commons: "Commons Pond", population: "Population Pressure", corridor: "Wildlife Corridors", city: "City Planner", sorter: "Sorting Conveyor" };

export async function mountHub(cfg, data) {
  const key = "dl-re-hub-v2-m" + cfg.num; let P = {}; try { P = JSON.parse(localStorage.getItem(key) || "{}"); } catch { }
  P = Object.assign({ xp: 0, lessons: {}, labs: {}, quiz: { best: 0, runs: 0 }, game: 0, photo: {}, flash: {} }, P);
  const save = () => { try { localStorage.setItem(key, JSON.stringify(P)); } catch { } };
  const app = $("#app"); app.innerHTML = "";
  document.documentElement.style.setProperty("--ha", cfg.theme[0]); document.documentElement.style.setProperty("--hb", cfg.theme[1]); document.documentElement.style.setProperty("--hc", cfg.theme[2]);

  /* ---------- shared UI helpers ---------- */
  const toastHost = el("div", "hub-toasts"); toastHost.setAttribute("aria-live", "polite"); document.body.appendChild(toastHost);
  const toast = msg => { const t = el("div", "hub-toast", msg); toastHost.appendChild(t); setTimeout(() => t.remove(), 2800); };
  const burst = node => { if (reduced() || !node) return; const r = node.getBoundingClientRect(); const h = el("div", "burst"); h.style.left = r.left + r.width / 2 + scrollX + "px"; h.style.top = r.top + r.height / 2 + scrollY + "px"; for (let i = 0; i < 12; i++) { const s = el("i"); const a = i / 12 * 6.283; s.style.setProperty("--dx", Math.cos(a) * (30 + Math.random() * 30) + "px"); s.style.setProperty("--dy", Math.sin(a) * (30 + Math.random() * 30) + "px"); s.style.background = cfg.theme[i % 3]; h.appendChild(s); } document.body.appendChild(h); setTimeout(() => h.remove(), 900); };
  const rankOf = xp => { let r = 0; RANKS.forEach((x, i) => { if (xp >= x[0]) r = i; }); return r; };
  const xpBar = el("div", "xpbar"); xpBar.innerHTML = `<div class="xpbar__rank"></div><div class="xpbar__track"><i></i></div><div class="xpbar__xp"></div>`;
  const paintXP = () => { const r = rankOf(P.xp), nx = RANKS[r + 1]; $(".xpbar__rank", xpBar).textContent = L(RANKS[r][1], RANKS[r][2]); $(".xpbar__xp", xpBar).textContent = P.xp + " XP"; $(".xpbar__track i", xpBar).style.width = (nx ? (P.xp - RANKS[r][0]) / (nx[0] - RANKS[r][0]) * 100 : 100) + "%"; };
  const ctx = { progress: P, burst, toast,
    xp(n, why) { const before = rankOf(P.xp); P.xp += n; save(); paintXP(); if (why) toast("+" + n + " XP  " + why); if (rankOf(P.xp) > before) { toast(L("Rank up: ", "¡Subes de rango: ") + L(RANKS[rankOf(P.xp)][1], RANKS[rankOf(P.xp)][2])); burst(xpBar); } paintBadges(); },
    saveLab(id, missions, done) { P.labs[id] = { missions, done }; save(); paintBadges(); } };

  /* ---------- hero ---------- */
  const hero = el("section", "hero"); hero.id = "top"; hero.style.setProperty("--img", `url(${abs(cfg.hero.photo)})`);
  hero.innerHTML = `<div class="hero__in"><span class="hero__kick">${cfg.kicker}</span><h1>${cfg.title}</h1><p class="hero__lede">${cfg.hero.lede}</p>
    <div class="hero__chips"><span><b>${data.lessons.length}</b> ${L("lessons", "lecciones")}</span><span><b>${cfg.labs.length + (cfg.sorter ? 1 : 0)}</b> ${L("3D labs", "laboratorios 3D")}</span><span><b>${data.bank.length}</b> ${L("exam questions", "preguntas de examen")}</span><span><b>18+</b> ${L("mystery games", "juegos sorpresa")}</span></div>
    <div class="hero__cta"><a class="hbtn hbtn--hot" href="#lessons">${L("Start the mission", "Empezar la misión")}</a><a class="hbtn" href="#exam">${L("Jump to practice exam", "Ir al examen de práctica")}</a></div></div>
    <div class="hero__credit">${cfg.hero.credit || ""}</div>`;
  app.appendChild(hero);
  const nav = el("nav", "pnav"); nav.setAttribute("aria-label", L("Sections", "Secciones"));
  const NAVS = [["lessons", L("Lessons", "Lecciones")], ["photolab", L("Photo Lab", "Laboratorio de fotos")], ["labs", L("3D Labs", "Laboratorios 3D")], ["game", L("Mystery Game", "Juego sorpresa")], ["exam", L("Practice Exam", "Examen")], ["badges", L("Badges", "Insignias")], ["more", L("Go further", "Más")]];
  NAVS.forEach(([id, t]) => nav.appendChild(Object.assign(el("a", "", t), { href: "#" + id }))); nav.appendChild(xpBar); app.appendChild(nav); paintXP();

  /* ---------- mission map ---------- */
  const map = el("section", "sec"); map.innerHTML = `<h2>${L("Your mission map", "Tu mapa de misión")}</h2><p class="sec__sub">${L("Complete lessons, labs, the photo lab, a mystery game and the exam to earn XP and rank up.", "Completa lecciones, laboratorios, fotos, un juego y el examen para ganar XP y subir de rango.")}</p><ol class="mmap" id="mmap"></ol>`; app.appendChild(map);

  /* ---------- lessons ---------- */
  const secL = el("section", "sec"); secL.id = "lessons"; secL.innerHTML = `<h2>${L("Lessons", "Lecciones")}</h2><p class="sec__sub">${L("Each lesson has three levels: start with the basics, deepen it, then stretch to expert analysis. Cover and test yourself, then try the flash check.", "Cada lección tiene tres niveles. Cubre y prueba tu memoria y luego haz el repaso rápido.")}</p>`; app.appendChild(secL);
  data.lessons.forEach((les, li) => {
    const phs = cfg.lessonPhotos[li] || []; const ph = phs[0]; const art = el("article", "lesson"); art.id = "l" + (li + 1);
    const levels = les.levels.filter(l => l.html.trim());
    art.innerHTML = `<header class="lesson__head" ${ph ? `style="--img:url(${abs(ph.src)})"` : ""}><div><span class="chip">${L("Lesson", "Lección")} ${li + 1}</span><h3>${les.title.replace(/^\d+\.\s*/, "")}</h3>${les.sub ? `<p>${les.sub}</p>` : ""}</div>${ph ? `<small class="credit">${ph.credit}</small>` : ""}</header>
      <div class="lesson__body">${phs.length > 1 ? `<div class="gallery">${phs.slice(1).map(p => `<figure><img src="${p.src}" alt="" loading="lazy"><figcaption>${p.credit}</figcaption></figure>`).join("")}</div>` : ""}<div class="tabs" role="tablist"></div><div class="panes"></div></div><footer class="lesson__foot"><div class="flash" id="flash${li}"></div><button type="button" class="hbtn hbtn--ok" data-done="${li}"></button></footer>`;
    secL.appendChild(art);
    const tabs = $(".tabs", art), panes = $(".panes", art);
    const names = { 1: L("Level 1 · Basics", "Nivel 1 · Básico"), 2: L("Level 2 · Deeper", "Nivel 2 · Profundiza"), 3: L("Level 3 · Expert", "Nivel 3 · Experto") };
    const pre = les.intro && les.intro.trim() ? `<div class="intro">${les.intro}</div>` : "";
    levels.forEach((lv, k) => { const id = `t${li}_${k}`; const b = el("button", "tab", levels.length === 1 ? L("Key ideas", "Ideas clave") : (names[lv.n] || (lv.label ? lv.label : "Part " + (k + 1)))); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", k === 0); b.dataset.k = k; tabs.appendChild(b); const p = el("div", "pane", (k === 0 ? pre : "") + lv.html); p.hidden = k !== 0; p.setAttribute("role", "tabpanel"); if (lv.n) p.dataset.level = lv.n; panes.appendChild(p); });
    if (levels.length < 2) tabs.hidden = true;
    tabs.addEventListener("click", e => { const b = e.target.closest(".tab"); if (!b) return; $$(".tab", tabs).forEach(x => x.setAttribute("aria-selected", x === b)); $$(".pane", panes).forEach((p, i) => p.hidden = i != b.dataset.k); });
    $$("details.selftest", art).forEach(d => d.addEventListener("toggle", () => { if (d.open && !d.dataset.xp) { d.dataset.xp = 1; ctx.xp(2, ""); } }));
    const db = $("[data-done]", art); const paintDone = () => { db.textContent = P.lessons[li] ? L("Lesson complete ✓", "Lección completada ✓") : L("Mark lesson complete (+30 XP)", "Marcar como completada (+30 XP)"); db.classList.toggle("is-done", !!P.lessons[li]); };
    db.addEventListener("click", () => { if (!P.lessons[li]) { P.lessons[li] = true; save(); ctx.xp(30, L("Lesson " + (li + 1) + " complete", "Lección " + (li + 1) + " completada")); burst(db); paintDone(); paintMap(); } }); paintDone();
    flashCheck($(".flash", art), li);
  });
  function flashCheck(host, li) {
    const pool = data.bank.filter(q => q.lesson === li); if (!pool.length) { host.remove(); return; }
    let qs, i, got; const start = () => { const seen = new Set(); qs = []; shuf(pool).forEach(q => { if (qs.length < 3 && !seen.has(q.g)) { seen.add(q.g); qs.push(q); } }); i = 0; got = 0; show(); };
    function show() {
      if (i >= qs.length) { host.innerHTML = `<div class="flash__done"><b>${L("Flash check", "Repaso rápido")}: ${got} / ${qs.length}</b> <button type="button" class="hbtn hbtn--ghost">${L("Again", "Otra vez")}</button></div>`; $("button", host).onclick = start; if (got === qs.length && !P.flash[li]) { P.flash[li] = 1; save(); ctx.xp(15, L("Perfect flash check", "Repaso perfecto")); burst(host); } return; }
      const q = qs[i], opts = shuf(q.options.map((t, k) => [t, k === q.a]));
      host.innerHTML = `<div class="flash__q"><small>${L("Flash check", "Repaso rápido")} ${i + 1}/${qs.length}</small><p>${q.q}</p><div class="opts"></div><p class="fb" hidden></p></div>`;
      const o = $(".opts", host); opts.forEach(([t, ok]) => { const b = el("button", "opt", t); b.type = "button"; b.onclick = () => { $$(".opt", o).forEach(x => { x.disabled = true; x.classList.toggle("ok", opts[[...o.children].indexOf(x)][1]); }); if (ok) { got++; burst(b); } else b.classList.add("no", "shake"); const f = $(".fb", host); f.hidden = false; f.textContent = (ok ? L("Correct. ", "¡Correcto! ") : L("Not quite. ", "No exacto. ")) + (q.why || ""); setTimeout(() => { i++; show(); }, 1800); }; o.appendChild(b); });
    }
    start();
  }

  /* ---------- photo lab ---------- */
  const secP = el("section", "sec"); secP.id = "photolab"; secP.innerHTML = `<h2>${L("Photo Lab: tap the part", "Laboratorio de fotos: toca la parte")}</h2><p class="sec__sub">${L("Real photographs. You are told which part to find: tap the numbered dot you think matches. Wrong taps give a hint.", "Fotos reales. Te decimos qué parte buscar: toca el punto numerado correcto. Si fallas, recibes una pista.")}</p><div class="photolab-grid"></div>`; app.appendChild(secP);
  cfg.hotspots.forEach((hs, hi) => {
    const box = el("div", "photolab"); box.innerHTML = `<div class="photolab__img"><img src="${hs.src}" alt="${hs.alt}"><div class="dots"></div></div><div class="photolab__side"><h4>${hs.title}</h4><p class="ask"></p><p class="why" aria-live="polite"></p><div class="prog"></div><small class="credit">${hs.credit}</small></div>`; $(".photolab-grid", secP).appendChild(box);
    const dots = $(".dots", box), ask = $(".ask", box), why = $(".why", box), prog = $(".prog", box); let order = shuf(hs.spots.map((s, k) => k)), cur = 0; const found = new Set();
    hs.spots.forEach((s, k) => { const d = el("button", "dot", String(k + 1)); d.type = "button"; d.style.left = s.x + "%"; d.style.top = s.y + "%"; d.setAttribute("aria-label", L("Point ", "Punto ") + (k + 1)); d.onclick = () => { if (cur >= order.length) return; if (k === order[cur]) { found.add(k); d.classList.add("found"); d.innerHTML = "✓"; const lab = el("span", "dotlab", s.name); d.appendChild(lab); why.textContent = s.why; burst(d); cur++; ctx.xp(6, ""); next(); } else { d.classList.add("shake", "wrong"); setTimeout(() => d.classList.remove("shake", "wrong"), 500); why.textContent = L("Hint: ", "Pista: ") + hs.spots[order[cur]].hint; } }; dots.appendChild(d); });
    function next() { prog.innerHTML = hs.spots.map((s, k) => `<i class="${found.has(k) ? "on" : ""}"></i>`).join(""); if (cur >= order.length) { ask.innerHTML = `<b>${L("All parts found!", "¡Todas las partes!")}</b>`; if (!P.photo[hi]) { P.photo[hi] = 1; save(); ctx.xp(25, L("Photo lab complete", "Fotos completadas")); paintBadges(); paintMap(); } return; } ask.innerHTML = L("Tap the ", "Toca ") + `<b>${hs.spots[order[cur]].name}</b>`; }
    next();
  });

  /* ---------- labs ---------- */
  const secB = el("section", "sec sec--dark"); secB.id = "labs"; secB.innerHTML = `<h2>${L("3D labs", "Laboratorios 3D")}</h2><p class="sec__sub">${L("Hands-on simulations you can orbit and change. Finish each lab's missions for XP.", "Simulaciones 3D en las que tú cambias las variables. Completa las misiones para ganar XP.")}</p><div class="labtabs" role="tablist"></div><div class="labhost"></div>`; app.appendChild(secB);
  const labList = [...cfg.labs.map(id => [id, LAB_NAME[id]]), ...(cfg.sorter ? [["sorter", cfg.sorter.title]] : [])];
  const mountLab = id => { disposeAll(); const host = $(".labhost", secB); host.innerHTML = ""; $$(".labtabs button", secB).forEach(b => b.setAttribute("aria-selected", b.dataset.id === id)); try { if (id === "sorter") labSorter(host, ctx, { id: "sorter", title: cfg.sorter.title, blurb: cfg.sorter.blurb, bins: data.bins, items: cfg.sorterItems }); else LAB_FN[id](host, ctx); } catch (e) { console.error(e); host.innerHTML = "<p>This lab could not start on this device.</p>"; } };
  labList.forEach(([id, name], i) => { const b = el("button", "labtab", name); b.type = "button"; b.dataset.id = id; b.setAttribute("role", "tab"); b.onclick = () => mountLab(id); $(".labtabs", secB).appendChild(b); });
  let labMounted = false; new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !labMounted) { labMounted = true; mountLab(labList[0][0]); ob.disconnect(); } }, { rootMargin: "300px" }).observe(secB);

  /* ---------- mystery game ---------- */
  const secG = el("section", "sec"); secG.id = "game"; secG.innerHTML = `<h2>${L("Mystery game", "Juego sorpresa")}</h2><p class="sec__sub">${L("A different 3D game every time, built from this module's questions. You never know which one you will get. No marks, just practice.", "Un juego 3D distinto cada vez, con preguntas de este módulo. Sin notas: solo práctica.")}</p><div id="gamehost"></div>`; app.appendChild(secG);
  const gq = () => { const seen = new Set(); const out = []; shuf(data.bank).forEach(q => { if (out.length < 14 && !seen.has(q.g) && q.options.length >= 3) { seen.add(q.g); out.push({ q: q.q, options: q.options, answer: q.a, hook: q.why || ("Answer: " + q.options[q.a]) }); } }); return out; };
  const gameCard = el("div", "gamecard"); gameCard.innerHTML = `<div class="gamecard__in"><h3>${L("Ready for a surprise?", "¿Lista para una sorpresa?")}</h3><p>${L("Door runners, cannons, balloons, mazes, boss fights and more. Each round uses new questions.", "Corredores, cañones, globos, laberintos, jefes y más. Cada ronda usa preguntas nuevas.")}</p><button type="button" class="hbtn hbtn--hot">${L("Reveal my mystery game", "Descubrir mi juego")}</button></div>`; $("#gamehost", secG).appendChild(gameCard);
  $("button", gameCard).onclick = async () => { try { const m = await import("../../../../../engine/game/mystery.js?v=23"); const h = $("#gamehost", secG); h.innerHTML = ""; const g = el("div", "gamerun"); h.appendChild(g); await m.mountMystery(g, { lang: ES ? "es" : "en", questions: gq(), onFinish: () => { P.game++; save(); ctx.xp(30, L("Mystery game played", "Juego completado")); paintBadges(); paintMap(); h.appendChild(Object.assign(el("button", "hbtn hbtn--hot", L("Play another mystery game", "Otro juego sorpresa")), { onclick: () => location.hash === "#game" && $("button", gameCard) })); } }); } catch (e) { console.error(e); $("#gamehost", secG).innerHTML = "<p>The game could not load on this device. Try a different browser.</p>"; } };

  /* ---------- practice exam ---------- */
  const secE = el("section", "sec"); secE.id = "exam"; secE.innerHTML = `<h2>${L("Practice exam", "Examen de práctica")}</h2><p class="sec__sub">${L("20 questions drawn at random from a bank of ", "20 preguntas al azar de un banco de ")}${data.bank.length}${L(". Answers reshuffle every time. Facts never repeat in one exam.", ". Las respuestas se reordenan cada vez. No se repiten datos.")}</p><div id="exam" class="exam"></div>`; app.appendChild(secE);
  (function exam() {
    const host = $(".exam", secE); let qs, idx, score, streak, done;
    function begin() {
      const seen = new Set(); qs = []; const order = shuf(data.bank); const byLesson = {}; order.forEach(q => (byLesson[q.lesson] = byLesson[q.lesson] || []).push(q));
      const lessonsKeys = Object.keys(byLesson); let k = 0; while (qs.length < 20 && k < 400) { const arr = byLesson[lessonsKeys[k % lessonsKeys.length]]; const q = arr.find(x => !seen.has(x.g) && !qs.includes(x)); if (q) { seen.add(q.g); qs.push(q); } k++; }
      qs = shuf(qs).map(q => ({ ...q, opts: shuf(q.options.map((t, j) => ({ t, ok: j === q.a }))), picked: -1 })); idx = 0; score = 0; streak = 0; done = 0; show();
    }
    function show() {
      if (idx >= qs.length) return result(); const q = qs[idx];
      host.innerHTML = `<div class="exam__top"><span>${L("Question", "Pregunta")} ${idx + 1} / ${qs.length}</span><span>${L("Score", "Puntos")} ${score}</span><span>${streak >= 3 ? "🔥 " + streak : ""}</span></div><div class="exam__bar"><i style="width:${idx / qs.length * 100}%"></i></div><p class="exam__q">${q.q}</p><div class="opts"></div><p class="fb" hidden></p><div class="exam__nav"><button type="button" class="hbtn hbtn--hot" hidden>${idx === qs.length - 1 ? L("See my results", "Ver resultados") : L("Next", "Siguiente")}</button></div>`;
      const o = $(".opts", host), nx = $(".exam__nav button", host);
      q.opts.forEach((op, j) => { const b = el("button", "opt", op.t); b.type = "button"; b.onclick = () => { if (q.picked >= 0) return; q.picked = j; done++; if (op.ok) { score++; streak++; burst(b); if (streak % 5 === 0) toast(L("Streak x", "Racha x") + streak); } else { streak = 0; b.classList.add("no", "shake"); } [...o.children].forEach((x, jj) => { x.disabled = true; if (q.opts[jj].ok) x.classList.add("ok"); }); const f = $(".fb", host); f.hidden = false; f.className = "fb " + (op.ok ? "good" : "bad"); f.textContent = (op.ok ? L("Correct. ", "¡Correcto! ") : L("The answer is: " + q.options[q.a] + ". ", "La respuesta es: " + q.options[q.a] + ". ")) + (q.why || ""); nx.hidden = false; nx.focus({ preventScroll: true }); }; o.appendChild(b); });
      nx.onclick = () => { idx++; show(); };
    }
    function result() {
      const pct = Math.round(score / qs.length * 100), by = {}; qs.forEach(q => { by[q.lesson] = by[q.lesson] || [0, 0]; by[q.lesson][1]++; if (q.opts[q.picked].ok) by[q.lesson][0]++; });
      const weak = Object.keys(by).filter(k => by[k][0] / by[k][1] < 0.7).map(k => `<li><a href="#l${+k + 1}">${data.lessons[k].title.replace(/^\d+\.\s*/, "")}</a>: ${by[k][0]} / ${by[k][1]}</li>`).join("");
      P.quiz.runs++; const first = pct > P.quiz.best; P.quiz.best = Math.max(P.quiz.best, pct); save(); ctx.xp(Math.round(pct / 2), L("Practice exam " + pct + "%", "Examen " + pct + "%")); paintBadges(); paintMap();
      host.innerHTML = `<div class="exam__res"><div class="ring" style="--p:${pct}"><b>${pct}%</b></div><h3>${pct >= 90 ? L("Outstanding!", "¡Sobresaliente!") : pct >= 70 ? L("Strong work", "Buen trabajo") : L("Keep practising", "Sigue practicando")}</h3><p>${score} / ${qs.length} ${L("correct", "correctas")} · ${L("best", "mejor")} ${P.quiz.best}%</p>${weak ? `<p><b>${L("Revise these lessons:", "Repasa estas lecciones:")}</b></p><ul>${weak}</ul>` : `<p>${L("No weak lessons this time. Excellent coverage.", "Ninguna lección débil. Excelente.")}</p>`}<button type="button" class="hbtn hbtn--hot">${L("New exam", "Nuevo examen")}</button></div>`; $("button", host).onclick = begin; if (pct >= 80) burst($(".ring", host));
    }
    begin();
  })();

  /* ---------- badges ---------- */
  const secBd = el("section", "sec"); secBd.id = "badges"; secBd.innerHTML = `<h2>${L("Badges", "Insignias")}</h2><div class="badges" id="bgs"></div>`; app.appendChild(secBd);
  const badgeDefs = () => [
    ...data.lessons.map((l, i) => [L("Lesson ", "Lección ") + (i + 1), !!P.lessons[i]]),
    ...cfg.labs.map(id => [LAB_NAME[id], !!(P.labs[id] && P.labs[id].done)]), ...(cfg.sorter ? [[cfg.sorter.title, !!(P.labs.sorter && P.labs.sorter.done)]] : []),
    [L("Photo hunter", "Cazador de fotos"), cfg.hotspots.every((h, i) => P.photo[i])], [L("Mystery game", "Juego sorpresa"), P.game > 0], [L("Exam 80%", "Examen 80%"), P.quiz.best >= 80], [L("Exam 100%", "Examen 100%"), P.quiz.best >= 100]];
  function paintBadges() { const h = $("#bgs"); if (!h) return; h.innerHTML = badgeDefs().map(([n, ok]) => `<span class="badge ${ok ? "on" : ""}"><i>${ok ? "★" : "☆"}</i>${n}</span>`).join(""); }
  function paintMap() {
    const nodes = [...data.lessons.map((l, i) => [i + 1, "#l" + (i + 1), !!P.lessons[i], L("Lesson", "Lección")]), [L("Photos", "Fotos"), "#photolab", cfg.hotspots.every((h, i) => P.photo[i]), "★"], [L("Labs", "Labs"), "#labs", labList.every(([id]) => P.labs[id] && P.labs[id].done), "3D"], [L("Game", "Juego"), "#game", P.game > 0, "★"], [L("Exam", "Examen"), "#exam", P.quiz.best >= 80, "★"]];
    $("#mmap").innerHTML = nodes.map(([n, h, ok, k]) => `<li class="${ok ? "on" : ""}"><a href="${h}"><b>${typeof n === "number" ? n : ok ? "✓" : "•"}</b><span>${typeof n === "number" ? k + " " + n : n}</span></a></li>`).join(""); }
  paintBadges(); paintMap();

  /* ---------- go further ---------- */
  const secM = el("section", "sec"); secM.id = "more"; secM.innerHTML = `<h2>${L("Take it further", "Ve más allá")}</h2><div class="more"><div class="more__card"><h3>${L("Study guide (PDF)", "Guía de estudio (PDF)")}</h3><p>${L("The full written study guide for this module.", "La guía de estudio completa de este módulo.")}</p><a class="hbtn hbtn--hot" href="${cfg.pdf}" download>${L("Download the PDF", "Descargar PDF")}</a></div><div class="more__card"><h3>${L("Keep exploring", "Sigue explorando")}</h3><ul class="links">${data.resources.map(r => `<li><a href="${r.u}" target="_blank" rel="noopener noreferrer">${r.t}</a></li>`).join("")}</ul><p class="note">${L("Outside websites. They do not record your work here.", "Sitios externos. No guardan tu trabajo aquí.")}</p></div></div><details class="credits"><summary>${L("Photo credits", "Créditos de las fotos")}</summary><ul>${cfg.credits.map(c => `<li>${c}</li>`).join("")}</ul></details>`; app.appendChild(secM);
  if (location.hash) setTimeout(() => { const t = document.getElementById(location.hash.slice(1)); t && t.scrollIntoView(); }, 50);
  window.__hubReady = true;
}
