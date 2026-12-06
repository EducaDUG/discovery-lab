/* Year 7 Cambridge Admission Test revision website (Lower Secondary Stage 1, Term 2).
   Renders 13 units from content-a/b/c.js, runs 11 live labs, real-photo hunt, the game-kit Mystery hub, a practice exam,
   the 70-mark mock test and a downloadable booklet. English and Spanish: every string is a [en, es] pair chosen with g(). */
import { UA } from "./content-a.js?v=2";
import { UB } from "./content-b.js?v=1";
import { UC } from "./content-c.js?v=1";
import { DIAG, BANK, CUM, GLOSS } from "./content-d.js?v=3";
import { DX, LONGER } from "./content-e.js?v=1";
import { leafLab, atomLab, ptableLab, particlesLab, ironLab } from "./labs-a.js?v=3";
import { LABS_B } from "./labs-b.js?v=5";
import { $, $$, el, shuffle, popIt, shake, burstOn, toast, L, isES, initLang, make3D, mat, rnd, reduced, makeSorter, makeMatch, makeOrder, initProgress, initHotspots, loadCredits, initQuiz, wireBooklet } from "../../../../../../engine/revision-kit.js?v=22";

await initLang();
const li = isES() ? 1 : 0, g = t => (Array.isArray(t) ? t[li] : t);
const UNITS = [...UA, ...UB, ...UC];
const LABS = { leaf: leafLab, atom: atomLab, ptable: ptableLab, particles: particlesLab, iron: ironLab, ...LABS_B };
const LABNAME = { leaf: L("Leaf Key Lab", "Laboratorio de claves"), atom: L("Atom Builder", "Constructor de átomos"), ptable: L("Periodic Table Explorer", "Explorador de la tabla"), particles: L("Particle Detective", "Detective de partículas"), iron: L("Iron and Sulphur Lab", "Laboratorio hierro y azufre"), ph: L("Indicator Lab", "Laboratorio de indicadores"), energy: L("Energy Balance Lab", "Balance de energía"), circuit: L("Circuit Workshop", "Taller de circuitos"), sound: L("Bell Jar and Echo Lab", "Campana y eco"), scale: L("Scale Reader", "Lector de escalas"), fair: L("Fair-Test Designer", "Diseñador de pruebas") };
const LABHOW = { leaf: L("Identify all five leaves with the key", "Identifica las cinco hojas con la clave"), atom: L("Complete three build goals", "Completa tres metas de construcción"), ptable: L("Answer five group and period challenges", "Responde cinco retos de grupo y periodo"), particles: L("Classify six diagrams correctly", "Clasifica seis diagramas correctamente"), iron: L("Finish all four steps", "Termina los cuatro pasos"), ph: L("Solve a mystery pH and neutralise an acid", "Resuelve un pH misterioso y neutraliza un ácido"), energy: L("Get five energy problems right", "Acierta cinco problemas de energía"), circuit: L("Predict the ammeter readings twice", "Predice las lecturas del amperímetro dos veces"), sound: L("Strike the bell with full and almost no air, and solve an echo", "Golpea la campana con todo el aire y casi sin aire, y resuelve un eco"), scale: L("Read five scales correctly", "Lee cinco escalas correctamente"), fair: L("Run an unfair then a fair test", "Haz una prueba injusta y luego una justa") };
const TIER = { S: { n: L("Support", "Apoyo"), d: L("Hints, word banks and partly completed answers. Same ideas as everyone, an easier route in.", "Pistas, bancos de palabras y respuestas a medias. Las mismas ideas que todos, con un camino más fácil.") }, I: { n: L("Core", "Núcleo"), d: L("Answer on your own. Use the starter or a hint only if you get stuck.", "Responde por tu cuenta. Usa el inicio o una pista solo si te atascas.") }, C: { n: L("Challenge", "Desafío"), d: L("Transfer the idea to a new situation and explain the limits.", "Aplica la idea a una situación nueva y explica los límites.") } };
const RANKS = [[0, L("Explorer", "Explorador")], [150, L("Navigator", "Navegante")], [350, L("Pathfinder", "Rastreador")], [600, L("Trailblazer", "Pionero")], [900, L("Cambridge Ready", "Listo para Cambridge")]];
const GROUPS = [[L("Biology", "Biología"), [1, 2], "#16a06f"], [L("Chemistry", "Química"), [3, 4, 5, 6], "#8a4fc0"], [L("Physics", "Física"), [7, 8, 9, 10], "#2f7dd1"], [L("Scientific skills and exam technique", "Habilidades científicas y técnica de examen"), [11, 12, 13], "#c9791b"]];
const uTitle = u => g(u.title);

/* ================================================================== page skeleton */
const nav = [["diag", L("Start", "Inicio")], ...UNITS.map(u => ["l" + u.n, "U" + u.n]), ["photos", L("Photos", "Fotos")], ["games", L("Games", "Juegos")], ["exam", L("Practice exam", "Examen de práctica")], ["mock", L("70-mark test", "Prueba de 70")], ["gloss", L("Glossary", "Glosario")]];
const dl = (cls = "btn btn--signal btn--lg") => `<a class="${cls}" href="Year7-Cambridge-Revision-Booklet-EN.pdf" data-booklet="Year7-Cambridge-Revision-Booklet" download><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0l-5-5m5 5l5-5M4 20h16"/></svg> ${L("Download the revision guide (PDF)", "Descargar la guía de repaso (PDF)")}</a>`;
let html = `
<section class="gx-hero" id="hero">
  <div class="gx-hero__text">
    <span class="gx-pill">${L("Lower Secondary Stage 1 · Term 2 · Cambridge Admission Test", "Secundaria inferior Etapa 1 · Trimestre 2 · Prueba de admisión Cambridge")}</span>
    <h1>${L('Year 7 <span class="gx-grad">Cambridge</span> Admission Test', 'Prueba de admisión <span class="gx-grad">Cambridge</span> de Year 7')}</h1>
    <p class="gx-lede">${L("Thirteen units from living things to fair tests. Learn it, practise it with support, then prove it. Eleven live labs, real photos, a mystery game hub, a practice exam and a 70-mark mock test.", "Trece unidades, de los seres vivos a las pruebas justas. Aprende, practica con apoyo y demuéstralo. Once laboratorios, fotos reales, un centro de juegos sorpresa, un examen de práctica y una prueba de 70 puntos.")}</p>
    <div class="gx-cta">${dl()}<a class="btn btn--ghost btn--lg" href="#diag">${L("Start with the quick check", "Empieza con la prueba rápida")}</a></div>
    <div class="gx-progress" aria-label="${L("Mastery progress", "Progreso")}">
      <div class="gx-progress__top"><b>${L("Your mastery", "Tu dominio")}</b><span id="pPct">0%</span></div>
      <div class="gx-bar"><div id="pBar"></div></div>
      <p class="xp" id="xp" aria-live="polite"></p>
      <div class="gx-badges" id="pBadges"></div>
      <details class="gx-how"><summary>${L("How do I earn each badge?", "¿Cómo gano cada insignia?")}</summary><ul id="pHow"></ul></details>
    </div>
  </div>
  <div class="gx-hero__stage"><div class="stage3d stage3d--hero" id="heroStage" role="img" aria-label="${L("3D floating atoms and molecules. Drag sideways to turn the view.", "Átomos y moléculas 3D flotando. Arrastra hacia los lados para girar la vista.")}"></div></div>
</section>
<section class="gx-routes" aria-label="${L("Choose your route", "Elige tu ruta")}">
  <div class="gx-card"><span class="gx-tag">1 · ${TIER.S.n}</span><p>${TIER.S.d}</p></div>
  <div class="gx-card"><span class="gx-tag" style="--c:#2f7dd1">2 · ${TIER.I.n}</span><p>${TIER.I.d}</p></div>
  <div class="gx-card"><span class="gx-tag" style="--c:#c43a52">3 · ${TIER.C.n}</span><p>${TIER.C.d}</p></div>
  <p class="gx-note">${L("Everyone studies the same core concepts. Support changes the route, not the learning goal. The target is at least 80% on a fresh topic check. This is a study target, not an official admission or grade threshold. The title is a course title, not a verified official Cambridge specification.", "Todos estudian los mismos conceptos básicos. El apoyo cambia el camino, no el objetivo. La meta es al menos un 80% en una prueba nueva del tema. Es una meta de estudio, no un umbral oficial de admisión ni de nota. El título es el de un curso, no una especificación oficial verificada de Cambridge.")}</p>
</section>
<nav class="gx-nav" aria-label="${L("Sections", "Secciones")}">${nav.map(n => `<a href="#${n[0]}" ${/^(photos|games)$/.test(n[0]) ? 'class="is-lab"' : n[0] === "exam" || n[0] === "mock" ? 'class="is-exam"' : ""}>${n[1]}</a>`).join("")}${dl("is-dl").replace("btn btn--signal btn--lg", "is-dl")}</nav>
<section class="gx-sec" id="diag">
  <header class="gx-sec__head"><span class="gx-lvl gx-lvl--lab">?</span><div><h2>${L("Quick check: where should I start?", "Prueba rápida: ¿por dónde empiezo?")}</h2><p>${L("12 questions drawn from a bank of 200, so each attempt is different. A wrong answer points you to the unit to study. It never blocks you.", "12 preguntas de un banco de 200, así que cada intento es distinto. Una respuesta incorrecta te lleva a la unidad que debes estudiar. Nunca te bloquea.")}</p></div></header>
  <div class="quiz" id="diagBox"></div>
</section>`;
GROUPS.forEach(gr => {
  html += `<div class="gx-unit" style="--gc:${gr[2]}"><b>${gr[0]}</b><span>${L("Units", "Unidades")} ${gr[1][0]}${gr[1].length > 1 ? "–" + gr[1][gr[1].length - 1] : ""}</span></div>`;
  gr[1].forEach(n => html += unitHTML(UNITS[n - 1]));
});
function unitHTML(u) {
  const t = c => (Array.isArray(c) ? g(c) : c);
  let h = `<section class="gx-sec" id="l${u.n}" style="--uc:${u.c}"><header class="gx-sec__head"><span class="gx-lvl" style="background:${u.c}">${u.n}</span><div><h2>${uTitle(u)}</h2><p>${g(u.tag)}</p></div><span class="gx-chip">${g(u.paper)}</span><button class="gx-done" data-lesson="${u.n}" aria-pressed="false">${L("Mark lesson complete", "Marcar lección completa")}</button></header>`;
  h += `<div class="gx-cards">` + u.learn.map((c, i) => `<div class="gx-card"><span class="gx-tag" style="--c:${u.c}">${g(c[0])}</span><ul class="gx-ticks">${c[1].map(b => `<li>${g(b)}</li>`).join("")}</ul></div>`).join("") + `</div>`;
  if (u.table) h += `<div class="gx-table-wrap"><table class="gx-table"><thead><tr>${u.table.head.map(c => `<th>${t(c)}</th>`).join("")}</tr></thead><tbody>${u.table.rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${t(c)}</td>` : `<th scope="row">${t(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  if (u.photos) h += `<div class="gx-figs">${u.photos.map(p => `<figure class="gx-fig"><img src="photos/${p[0]}.jpg" alt="${g(p[1])}" loading="lazy" width="480" height="360"><figcaption>${g(p[1])}</figcaption></figure>`).join("")}</div>`;
  h += `<div class="gx-worked"><b>${g(u.worked[0])}</b>${u.worked[1].map(p => `<p>${g(p)}</p>`).join("")}</div><aside class="gx-miscon"><b>${L("Watch out", "Ojo")}</b> ${g(u.miscon)}</aside>`;
  u.acts.forEach((a, i) => { h += `<h3 class="gx-h3">${a[0] === "match" ? L("Match them up", "Únelos") : a[0] === "order" ? L("Put it in order", "Ponlo en orden") : g(a[1])}</h3><div class="${a[0] === "match" ? "pmatch" : a[0] === "order" ? "order" : "sorter"}" id="act-${u.id}-${i}"></div>`; });
  (u.lab || []).forEach(l => { h += `<div class="labhost" data-lab="${l}" id="lab-${l}"><div class="labhost__ph">${LABNAME[l]}…</div></div>`; });
  if (u.id === "U07") h += `<h3 class="gx-h3">${L("Real photo: tap the part", "Foto real: toca la parte")}</h3><p class="gx-note">${L("Find where energy is supplied and transferred in a real hair dryer.", "Encuentra dónde se suministra y se transfiere energía en un secador real.")}</p><div class="hs hs--pin" data-hs="dryer"></div>`;
  h += `<div class="rt" id="rt-${u.id}"><h3 class="gx-h3">${L("Practise: choose your route", "Practica: elige tu ruta")}</h3><div class="rt__tabs" role="tablist"></div><p class="rt__desc"></p><div class="rt__panel"></div><p class="rt__nudge" aria-live="polite"></p></div>`;
  h += `<div class="gx-fact gx-success"><b>${L("Success check", "Comprobación de logro")}</b> ${g(u.success)}</div></section>`;
  return h;
}
html += `
<section class="gx-sec" id="photos"><header class="gx-sec__head"><span class="gx-lvl gx-lvl--lab">${L("Photo", "Foto")}</span><div><h2>${L("Real Photos: Tap the Part", "Fotos reales: toca la parte")}</h2><p>${L("Real objects from the units. Find every part on all three photos to earn the Photo hunter badge.", "Objetos reales de las unidades. Encuentra cada parte en las tres fotos para ganar la insignia de cazador de fotos.")}</p></div></header>
<div class="hs" id="hs"><div class="tabs hs__tabs" role="tablist" id="hsTabs"></div><div class="hs__stage"><img id="hsImg" alt="" width="800" height="600"><div class="hs__marks" id="hsMarks"></div></div><p class="hs__q" id="hsQ" aria-live="polite"></p><div class="hs__fb" id="hsFb" aria-live="polite"></div></div></section>
<section class="gx-sec" id="games"><header class="gx-sec__head"><span class="gx-lvl gx-lvl--lab">${L("Play", "Juega")}</span><div><h2>${L("Game Hub: Mystery Games", "Centro de juegos: juegos sorpresa")}</h2><p>${L("Pick the units you want to practise. Every play is a different 3D game, and you never know which one is next. Wrong answers show the right one with a memory hook. No lives, no marks.", "Elige las unidades que quieres practicar. Cada partida es un juego 3D distinto y nunca sabes cuál viene. Las respuestas incorrectas muestran la correcta con una pista. Sin vidas, sin notas.")}</p></div></header>
<div class="gx-row qpick" id="gmPick" role="group" aria-label="${L("Choose units to practise", "Elige unidades para practicar")}"></div>
<div class="gx-card gm"><div id="gmHost" class="gm__host"><p>${L("The game kit picks a random 3D game from a pool of twenty. Questions come from your chosen units, including ordering and matching questions.", "El kit de juegos elige un juego 3D al azar de un grupo de veinte. Las preguntas salen de tus unidades, con preguntas de ordenar y de unir.")}</p></div><div class="gx-row" style="justify-content:center"><button class="btn btn--signal btn--lg" id="gmGo">${L("Reveal my mystery game!", "¡Descubre mi juego sorpresa!")}</button></div><p class="gx-note">${L("Mystery game models: Kenney (CC0, public domain).", "Modelos del juego sorpresa: Kenney (CC0, dominio público).")}</p></div></section>
<section class="gx-sec" id="exam"><header class="gx-sec__head"><span class="gx-lvl gx-lvl--exam">?</span><div><h2>${L("Practice Exam", "Examen de práctica")}</h2><p id="examSub"></p></div><button class="btn" id="quizNew">${L("New exam", "Nuevo examen")}</button></header>
<div class="gx-row" id="quizPick" role="group" aria-label="${L("Choose units to practise", "Elige unidades para practicar")}"></div>
<div class="quiz" id="quiz"><div class="quiz__bar"><span>Question <b id="qNum">1</b> of <span id="qTot">20</span></span><span>Score <b id="qScore">0</b> / <span id="qDone">0</span></span><span class="qstreak" id="qStreak"></span></div><div class="quiz__prog"><i id="qProg"></i></div><h3 id="qText" class="quiz__q"></h3><div class="quiz__opts" id="qOpts"></div><div class="quiz__fb" id="qFb" aria-live="polite" hidden></div><div class="gx-row quiz__nav"><button class="btn btn--ghost" id="qPrev">Previous</button><button class="btn" id="qNext">Next</button></div></div></section>
<section class="gx-sec" id="mock"><header class="gx-sec__head"><span class="gx-lvl gx-lvl--exam">70</span><div><h2>${L("Cumulative 70-Mark Practice Test", "Prueba acumulativa de práctica de 70 puntos")}</h2><p>${L("Write each answer, then reveal the marking points and tick the ones you earned. Try it before you look.", "Escribe cada respuesta, luego muestra los puntos de corrección y marca los que lograste. Inténtalo antes de mirar.")}</p></div><span class="gx-chip" id="mockTot">0 / 70</span></header><div id="mockList"></div><div class="gx-fact" id="mockEnd"></div></section>
<section class="gx-sec" id="gloss"><header class="gx-sec__head"><span class="gx-lvl gx-lvl--lab">Aa</span><div><h2>${L("Glossary: words to use accurately", "Glosario: palabras para usar con precisión")}</h2><p>${L("Search a word or scroll the list.", "Busca una palabra o recorre la lista.")}</p></div></header><input class="gl__s" id="glS" type="search" placeholder="${L("Search the glossary…", "Buscar en el glosario…")}" aria-label="${L("Search the glossary", "Buscar en el glosario")}"><dl class="gl" id="glList">${GLOSS.map(e => `<div class="gl__i"><dt>${g(e[0])}</dt><dd>${g(e[1])}</dd></div>`).join("")}</dl></section>
<section class="gx-sec gx-end"><h2>${L("Take the revision guide with you", "Llévate la guía de repaso")}</h2><p>${L("Every key idea, worked example, practice question and the 70-mark test, ready to print.", "Cada idea clave, ejemplo resuelto, pregunta de práctica y la prueba de 70 puntos, lista para imprimir.")}</p>${dl()}<p class="gx-note">${L("Reasoning, not just facts: the answers explain why. Scope: the supplied paper covers Questions 3 to 25, so future papers may include more.", "Razonamiento, no solo datos: las respuestas explican el porqué. Alcance: el examen cubre las Preguntas 3 a 25, así que futuros exámenes pueden incluir más.")}</p><p class="gx-credit" id="credits"></p></section>`;
$("#app").innerHTML = html;

/* ================================================================== progress, XP */
const P = initProgress({
  store: "dl-y7cam-revision-v1",
  badges: prog => [
    ...UNITS.map(u => [L("Unit ", "Unidad ") + u.n, () => prog.lessons[u.n], L("Press “Mark lesson complete” on Unit ", "Pulsa «Marcar lección completa» en la Unidad ") + u.n]),
    ...Object.keys(LABNAME).map(k => [LABNAME[k], () => prog.labs[k], LABNAME[k] + ": " + LABHOW[k]]),
    [L("Photo hunter", "Cazador de fotos"), () => prog.labs.photos, L("Find every part on all three real photos", "Encuentra cada parte en las tres fotos reales")],
    [L("Game on!", "¡A jugar!"), () => prog.labs.game, L("Finish a Mystery game round", "Termina una ronda de juego sorpresa")],
    [L("Quick check", "Prueba rápida"), () => prog.diagDone, L("Finish the 12-question quick check", "Termina la prueba rápida de 12 preguntas")],
    [L("Exam 80%", "Examen 80%"), () => prog.quiz, L("Score 80% or more on a 20-question practice exam", "Saca 80% o más en un examen de práctica de 20 preguntas")],
    [L("Mock 80%", "Prueba 80%"), () => prog.mock, L("Score 56 out of 70 or more on the mock test", "Saca 56 de 70 o más en la prueba de práctica")]
  ]
});
P.prog.tasks = P.prog.tasks || {}; P.prog.cum = P.prog.cum || {}; P.prog.diag = P.prog.diag || {};
const award = P.award;
const xp = () => Math.round(Object.values(P.prog.tasks).reduce((a, v) => a + v * 10, 0) + Object.keys(P.prog.labs).filter(k => P.prog.labs[k]).length * 50 + (P.prog.quiz ? 100 : 0) + (P.prog.mock ? 100 : 0) + (P.prog.diagDone ? 20 : 0) + Object.values(P.prog.lessons).filter(Boolean).length * 20);
function renderXP() { const x = xp(); let r = 0; RANKS.forEach((k, i) => { if (x >= k[0]) r = i; }); const nx = RANKS[r + 1]; $("#xp").innerHTML = `<b>${x} XP</b> · ${L("Rank", "Rango")}: <b>${RANKS[r][1]}</b>${nx ? ` · ${nx[0] - x} XP ${L("to", "para")} ${nx[1]}` : ""}`; }
const _r = P.render; P.render = () => { _r(); renderXP(); };
const rec = (id, s, u) => { P.prog.tasks[id] = Math.max(P.prog.tasks[id] ?? 0, s); P.save(); renderXP(); if (u) refreshRoute(u); };

/* ================================================================== unit widgets */
UNITS.forEach(u => {
  u.acts.forEach((a, i) => {
    const host = $(`#act-${u.id}-${i}`);
    if (a[0] === "match") makeMatch(host, a[1].map(p => [g(p[0]), g(p[1])]));
    else if (a[0] === "sort") makeSorter(host, a[2].map(it => [g(it[0]), it[1], g(it[2])]), a[3].map(g));
    else makeOrder(host, a[1].map(s => [g(s[0]), g(s[1])]));
  });
  buildRoute(u);
});
/* labs mount when they scroll near the screen, so the page stays light */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); const id = e.target.dataset.lab; try { LABS[id](e.target, award); } catch (err) { console.error(id, err); e.target.innerHTML = `<p class="gx-note">${L("This lab could not start on this device.", "Este laboratorio no pudo iniciarse en este dispositivo.")}</p>`; } } }), { rootMargin: "500px" });
$$(".labhost").forEach(h => io.observe(h));

/* ---------------------------------------------------------------- practice route with three tiers */
function buildRoute(u) {
  const root = $("#rt-" + u.id), tabs = $(".rt__tabs", root), panel = $(".rt__panel", root); let cur = null;
  ["S", "I", "C"].forEach(k => { const b = el("button", "", ""); b.type = "button"; b.dataset.k = k; b.setAttribute("role", "tab"); b.addEventListener("click", () => show(k)); tabs.append(b); });
  const stat = k => { const ts = u.tasks.filter(t => t.t === k), done = ts.filter(t => P.prog.tasks[t.i] !== undefined), acc = done.length ? done.reduce((a, t) => a + P.prog.tasks[t.i], 0) / done.length : 0; return { n: ts.length, d: done.length, acc }; };
  function rec_() { const ds = P.prog.diag[u.n]; const s = stat("S"), i = stat("I"); if (s.d < s.n || s.acc < 0.8) return ds === true ? "I" : "S"; if (i.d < i.n || i.acc < 0.8) return "I"; return "C"; }
  function show(k) { cur = k; $$("button", tabs).forEach(b => b.setAttribute("aria-selected", b.dataset.k === k)); $(".rt__desc", root).textContent = TIER[k].d; panel.innerHTML = ""; u.tasks.filter(t => t.t === k).forEach(t => panel.append(taskCard(u, t, k))); if (root._refresh) root._refresh(); }
  root._refresh = () => { const r = rec_(); $$("button", tabs).forEach(b => { const s = stat(b.dataset.k); b.innerHTML = `${TIER[b.dataset.k].n} <small>${s.d}/${s.n}${s.d ? " · " + Math.round(s.acc * 100) + "%" : ""}</small>${b.dataset.k === r ? `<em>${L("Recommended", "Recomendado")}</em>` : ""}`; });
    const s = stat("S"), i = stat("I"), c = stat("C"); $(".rt__nudge", root).textContent = c.d === c.n && i.acc >= 0.8 ? L("Unit mastered! Mark the lesson complete.", "¡Unidad dominada! Marca la lección como completa.") : s.d === s.n && s.acc >= 0.8 && cur === "S" ? L("Strong Support score. Ready to try Core?", "Buen resultado en Apoyo. ¿Listo para probar Núcleo?") : i.d === i.n && i.acc >= 0.8 && cur === "I" ? L("Strong Core score. Ready for Challenge?", "Buen resultado en Núcleo. ¿Listo para el Desafío?") : ""; };
  root._show = show; root._rec = rec_; show(rec_()); root._refresh();
}
function refreshRoute(u) { const r = $("#rt-" + u.id); r && r._refresh && r._refresh(); }

function taskCard(u, t, tier) {
  const c = el("div", "tk"); c.innerHTML = `<span class="tk__id">${t.i}</span>`; const q = el("p", "tk__q"); c.append(q); const body = el("div", "tk__b"); c.append(body); const fb = el("div", "tk__fb"); fb.setAttribute("aria-live", "polite"); c.append(fb);
  const done = () => P.prog.tasks[t.i] !== undefined;
  if (t.h || t.s) { const hint = el("p", "tk__hint", (t.h ? `<b>${L("Hint", "Pista")}:</b> ${g(t.h)}` : "") + (t.s ? ` <b>${L("Starter", "Inicio")}:</b> <i>${g(t.s)}</i>` : "")); if (tier !== "S") { hint.hidden = true; const hb = mkb(L("Need a hint?", "¿Necesitas una pista?"), "btn btn--ghost tk__hb", () => { hint.hidden = !hint.hidden; }); c.insertBefore(hb, body); } c.insertBefore(hint, body); }
  const explain = ok => { fb.className = "tk__fb " + (ok === 1 ? "ok" : ok === 0 ? "no" : "mid"); fb.innerHTML = `<b>${ok === 1 ? L("Correct!", "¡Correcto!") : ok === 0 ? L("Not yet.", "Aún no.") : L("Nearly.", "Casi.")}</b> ${t.x ? g(t.x) : ""}`; };
  if (t.k === "mc") {
    q.innerHTML = g(t.q); const opts = shuffle(t.o.map((o, i) => ({ s: g(o), ok: i === 0 })));
    opts.forEach(o => { const b = mkb(o.s, "tk__o", () => { if (b.disabled) return; $$(".tk__o", body).forEach(x => { x.disabled = true; }); b.classList.add(o.ok ? "ok" : "no"); if (!o.ok) $$(".tk__o", body)[opts.findIndex(x => x.ok)].classList.add("ok"); o.ok ? (popIt(b), burstOn(b, "#3fd9a0")) : shake(b); explain(o.ok ? 1 : 0); rec(t.i, o.ok ? 1 : 0, u); }); body.append(b); });
  } else if (t.k === "fill") {
    const parts = g(t.q).split("{}"); const sels = []; q.innerHTML = ""; parts.forEach((p, i) => { q.append(document.createRange().createContextualFragment(p)); if (i < t.b.length) { const s = el("select", "tk__sel"); s.setAttribute("aria-label", L("Blank", "Espacio") + " " + (i + 1)); s.append(new Option("…", "")); const os = shuffle(t.b[i].map((o, k) => ({ s: g(o), ok: k === 0 }))); os.forEach(o => s.append(new Option(o.s, o.ok ? "1" : "0"))); sels.push(s); q.append(s); } });
    body.append(mkb(L("Check", "Comprobar"), "btn btn--signal", ev => { if (sels.some(s => !s.value)) { shake(ev.currentTarget); return; } let good = 0; sels.forEach(s => { const ok = s.value === "1"; if (ok) good++; s.classList.add(ok ? "ok" : "no"); s.disabled = true; }); const sc = good / sels.length; explain(sc === 1 ? 1 : sc > 0 ? 0.5 : 0); if (sc === 1) burstOn(ev.currentTarget, "#3fd9a0"); rec(t.i, sc, u); ev.currentTarget.disabled = true; }));
  } else if (t.k === "num") {
    q.innerHTML = g(t.q); const row = el("div", "tk__num"); const inp = el("input", "en__in"); inp.setAttribute("inputmode", "decimal"); inp.setAttribute("autocomplete", "off"); inp.setAttribute("aria-label", L("Your answer", "Tu respuesta")); row.append(inp, el("span", "", t.u || ""));
    const chk = mkb(L("Check", "Comprobar"), "btn btn--signal", () => { const v = parseFloat(String(inp.value).replace(",", ".").replace("−", "-")); if (isNaN(v)) { shake(inp); return; } const ok = Math.abs(v - t.a) < 1e-6; explain(ok ? 1 : 0); ok ? (burstOn(chk, "#3fd9a0"), inp.disabled = true, chk.disabled = true) : shake(inp); rec(t.i, ok ? 1 : 0, u); });
    inp.addEventListener("keydown", e => { if (e.key === "Enter") chk.click(); }); row.append(chk); body.append(row);
  } else {
    q.innerHTML = g(t.q); const ta = el("textarea", "tk__ta"); ta.rows = 3; ta.setAttribute("aria-label", L("Write your answer", "Escribe tu respuesta")); ta.placeholder = L("Write your answer here, then reveal the model answer…", "Escribe aquí tu respuesta y luego muestra la respuesta modelo…"); body.append(ta);
    const reveal = mkb(L("Show the model answer and mark myself", "Mostrar la respuesta modelo y corregirme"), "btn btn--signal", () => {
      reveal.disabled = true; ta.readOnly = true; const m = el("div", "tk__model", `<b>${L("Model answer", "Respuesta modelo")}</b><p>${g(t.m)}</p><p class="tk__pts-h">${L("Tick each point you included in your own answer:", "Marca cada punto que incluiste en tu respuesta:")}</p>`);
      const out = el("p", "tk__sc"); const boxes = t.p.map(p => { const lb = el("label", "tk__pt"); const cb = el("input"); cb.type = "checkbox"; lb.append(cb, document.createTextNode(" " + g(p))); m.append(lb); cb.addEventListener("change", () => { const n = boxes.filter(x => x.checked).length; out.textContent = `${n} / ${t.p.length}`; explain2(n / t.p.length); rec(t.i, n / t.p.length, u); }); return cb; });
      m.append(out); body.append(m); m.scrollIntoView({ block: "nearest" });
    }); body.append(reveal);
    const explain2 = s => { fb.className = "tk__fb " + (s === 1 ? "ok" : s > 0 ? "mid" : "no"); fb.innerHTML = s === 1 ? `<b>${L("Full marks!", "¡Máxima puntuación!")}</b>` : s > 0 ? `<b>${L("Good start.", "Buen comienzo.")}</b> ${L("Read the model again and add the missing point.", "Lee otra vez el modelo y añade el punto que falta.")}` : `<b>${L("Not yet.", "Aún no.")}</b> ${L("Read the model answer, close it, and explain it again from memory.", "Lee la respuesta modelo, ciérrala y explícala otra vez de memoria.")}`; };
  }
  if (done()) { c.classList.add("tk--seen"); }
  return c;
}
function mkb(txt, cls, fn) { const b = el("button", cls, txt); b.type = "button"; b.addEventListener("click", fn); return b; }

/* ================================================================== diagnostic */
(function diag() {
  const box = $("#diagBox"); let i = 0, ok = 0; const wrong = new Set();
  /* 200+ item bank (DIAG + DX). Each attempt: 12 questions, one per unit for 12 of the 13 units, always the least-seen item
     for that unit (so questions do not repeat until the bank is used up), options shuffled, alternative answer wordings picked at random. */
  const POOL = [...DIAG, ...DX].map(r => { const w = LONGER[r[1][0]]; return w ? [r[0], r[1], r[2], w[0], w[1], w[2], r[6]] : r; }), SEEN_KEY = "dl-y7cam-diag-seen";
  const pickW = x => (Array.isArray(x[0]) ? x[Math.floor(Math.random() * x.length)] : x);
  function draw() {
    let seen = {}; try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || "{}"); } catch (e) {}
    const units = shuffle([...new Set(POOL.map(r => r[0]))]).slice(0, 12), picks = [];
    units.forEach(un => { const c = POOL.map((r, k) => [r, k]).filter(([r]) => r[0] === un); const m = Math.min(...c.map(([, k]) => seen[k] || 0)); const best = shuffle(c.filter(([, k]) => (seen[k] || 0) === m)); picks.push(best[0]); });
    picks.forEach(([, k]) => { seen[k] = (seen[k] || 0) + 1; }); try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {}
    return shuffle(picks).map(([r]) => { const wr = [3, 4, 5].map(k => g(pickW(r[k]))), mx = Math.max(...wr.map(x => x.length)), cv = (Array.isArray(r[2][0]) ? r[2] : [r[2]]).map(g), fit = cv.filter(x => x.length <= mx), c = fit.length ? fit[Math.floor(Math.random() * fit.length)] : cv.reduce((a, b) => (b.length < a.length ? b : a));
      return { u: r[0], q: g(r[1]), o: shuffle([{ s: c, ok: true }, ...wr.map(s => ({ s }))]), x: g(r[6]) }; });
  }
  let rows = draw();
  function show() {
    if (i >= rows.length) { P.prog.diagDone = true; rows.forEach(r => { P.prog.diag[r.u] = !wrong.has(r.u); }); P.save(); P.render(); UNITS.forEach(u => { const r = $("#rt-" + u.id); r._show(r._rec()); r._refresh(); });
      const w = [...wrong].sort((a, b) => a - b); box.innerHTML = `<div class="qend"><h3>${ok} / ${rows.length}</h3><p>${w.length ? L("Study these units first. Your practice routes now start in Support for them:", "Estudia primero estas unidades. Tus rutas de práctica ahora empiezan en Apoyo para ellas:") : L("Strong start! Your practice routes start in Core. Try Challenge when you are ready.", "¡Gran comienzo! Tus rutas de práctica empiezan en Núcleo. Prueba el Desafío cuando estés listo.")}</p>${w.length ? `<ul>${w.map(n => `<li><a href="#l${n}">${L("Unit", "Unidad")} ${n}: ${uTitle(UNITS[n - 1])}</a></li>`).join("")}</ul>` : ""}<button class="btn" id="dgAgain">${L("Take it again", "Hacerla otra vez")}</button></div>`; $("#dgAgain").addEventListener("click", () => { i = 0; ok = 0; wrong.clear(); rows = draw(); show(); }); return; }
    const r = rows[i]; box.innerHTML = `<div class="quiz__bar"><span>${L("Question", "Pregunta")} <b>${i + 1}</b> ${L("of", "de")} ${rows.length}</span><span>${L("Score", "Puntos")} <b>${ok}</b></span></div><div class="quiz__prog"><i style="width:${i / rows.length * 100}%"></i></div><h3 class="quiz__q">${r.q}</h3><div class="quiz__opts"></div><div class="quiz__fb" hidden></div>`;
    const oh = $(".quiz__opts", box), fb = $(".quiz__fb", box);
    r.o.forEach(o => { const b = mkb(o.s, "", () => { $$("button", oh).forEach(x => { x.disabled = true; }); if (o.ok) { ok++; b.classList.add("ok"); popIt(b); burstOn(b, "#3fd9a0"); } else { wrong.add(r.u); b.classList.add("no"); shake(b); $$("button", oh)[r.o.findIndex(x => x.ok)].classList.add("ok"); } fb.hidden = false; fb.className = "quiz__fb " + (o.ok ? "ok" : "no"); fb.innerHTML = `<b>${o.ok ? L("Correct.", "Correcto.") : L("Not quite.", "No exactamente.")}</b> ${r.x} ${o.ok ? "" : `<a href="#l${r.u}">${L("Revise Unit", "Repasar Unidad")} ${r.u}</a>`} `; const nx = mkb(i + 1 >= rows.length ? L("See my results", "Ver mis resultados") : L("Next", "Siguiente"), "btn", () => { i++; show(); }); fb.append(nx); nx.focus(); }); oh.append(b); });
  }
  show();
})();

/* ================================================================== real photos (hotspots; coordinates checked with a debug overlay) */
const HS = {
  dryer: { name: L("Hair dryer", "Secador de pelo"), img: "photos/hairdryer.jpg", alt: L("A chrome and black hair dryer lying on red cloth", "Un secador de pelo cromado y negro sobre una tela roja"), tasks: [
    [L("Tap the nozzle where the hot air leaves.", "Toca la boquilla por donde sale el aire caliente."), 0.09, 0.33, L("Nozzle (thermal)", "Boquilla (térmica)"), L("The heater warms the air, so the hot air carries thermal energy out of the nozzle.", "La resistencia calienta el aire, así que el aire caliente saca energía térmica por la boquilla.")],
    [L("Tap the silver housing that holds the heater and the fan motor.", "Toca la carcasa plateada que guarda la resistencia y el motor del ventilador."), 0.46, 0.27, L("Heater and motor", "Resistencia y motor"), L("Inside, the motor turns the fan (kinetic energy) and the heater warms the air (thermal energy).", "Dentro, el motor gira el ventilador (energía cinética) y la resistencia calienta el aire (energía térmica).")],
    [L("Tap the black handle.", "Toca el mango negro."), 0.60, 0.68, L("Handle", "Mango"), L("The handle holds the controls and the wires that bring electrical energy in.", "El mango guarda los controles y los cables que traen la energía eléctrica.")],
    [L("Tap the power cable at the bottom.", "Toca el cable de alimentación de abajo."), 0.62, 0.94, L("Power cable (electrical)", "Cable de alimentación (eléctrica)"), L("Energy enters the hair dryer here as electrical energy: the input.", "La energía entra en el secador aquí como energía eléctrica: la entrada.")]] },
  lab: { name: L("Lab glassware", "Material de vidrio"), img: "photos/glassware.jpg", alt: L("Conical flasks, tall measuring cylinders and beakers on a bench", "Matraces cónicos, probetas altas y vasos de precipitados sobre una mesa"), tasks: [
    [L("Tap a tall, narrow measuring cylinder.", "Toca una probeta alta y estrecha."), 0.62, 0.45, L("Measuring cylinder", "Probeta"), L("Tall and narrow with a graduated scale: the right choice to measure 25 mL of water.", "Alta y estrecha con escala graduada: la mejor opción para medir 25 mL de agua.")],
    [L("Tap the conical flask on the left.", "Toca el matraz cónico de la izquierda."), 0.30, 0.76, L("Conical flask", "Matraz cónico"), L("A flask holds and mixes liquids. Its markings are not for exact measuring.", "Un matraz contiene y mezcla líquidos. Sus marcas no sirven para medir con exactitud.")],
    [L("Tap the second tall measuring cylinder on the right.", "Toca la segunda probeta alta de la derecha."), 0.9, 0.42, L("Measuring cylinder", "Probeta"), L("Read the bottom of the curved meniscus with your eye level with it.", "Lee la parte baja del menisco curvo con tus ojos a su altura.")]] },
  bell: { name: L("Bell jar and pump", "Campana y bomba"), img: "photos/vacuum.jpg", alt: L("A glass bell jar on a plate connected to a brass hand pump", "Una campana de vidrio sobre un plato conectada a una bomba manual de latón"), tasks: [
    [L("Tap the glass bell jar.", "Toca la campana de vidrio."), 0.62, 0.22, L("Bell jar", "Campana de vidrio"), L("Air inside the jar is the medium that carries sound from a source to the glass.", "El aire dentro del frasco es el medio que lleva el sonido de la fuente al vidrio.")],
    [L("Tap the brass pump that removes the air.", "Toca la bomba de latón que saca el aire."), 0.45, 0.76, L("Pump", "Bomba"), L("Pumping out the air leaves fewer particles to carry vibrations, so sound gets quieter.", "Al sacar el aire quedan menos partículas para llevar vibraciones, así que el sonido se debilita.")],
    [L("Tap the wooden handle you push and pull.", "Toca el mango de madera que empujas y tiras."), 0.12, 0.7, L("Pump handle", "Mango de la bomba"), L("Each stroke removes more air from the jar.", "Cada movimiento saca más aire del frasco.")]] }
};
initHotspots(HS, "dryer", award);
/* the hair-dryer practice inside Unit 7 reuses the same widget shape */
$$(".hs--pin").forEach(h => { h.innerHTML = `<p class="gx-note">${L("Open the Real Photos section to tap the parts of this hair dryer.", "Abre la sección de fotos reales para tocar las partes de este secador.")} <a href="#photos">${L("Go to the photos", "Ir a las fotos")}</a></p>`; });

/* ================================================================== game hub (shared game kit Mystery) */
(function games() {
  const sel = new Set(UNITS.map(u => u.n)), pick = $("#gmPick");
  UNITS.forEach(u => { const b = mkb(`U${u.n}`, "", () => { const on = !sel.has(u.n); if (!on && sel.size === 1) return; on ? sel.add(u.n) : sel.delete(u.n); b.setAttribute("aria-pressed", on); }); b.setAttribute("aria-pressed", "true"); b.title = uTitle(u); pick.append(b); });
  function questions() {
    const qs = []; const rows = shuffle(BANK.filter(r => sel.has(r[0]))).slice(0, 14);
    rows.forEach(r => { const o = shuffle([{ s: g(r[2]), ok: true }, { s: g(r[3]) }, { s: g(r[4]) }, { s: g(r[5]) }]); qs.push({ q: g(r[1]), options: o.map(x => x.s), answer: o.findIndex(x => x.ok), hook: g(r[6]) }); });
    UNITS.filter(u => sel.has(u.n)).forEach(u => u.acts.forEach(a => {
      if (a[0] === "order" && a[1].length >= 3) { qs.push({ type: "order", topic: uTitle(u), q: L("Which step comes {pos}?", "¿Qué paso va {pos}?"), items: a[1].map(s => g(s[0])), pos: "first", hook: g(a[1][0][1]) }); qs.push({ type: "order", topic: uTitle(u), q: L("Which step comes {pos}?", "¿Qué paso va {pos}?"), items: a[1].map(s => g(s[0])), pos: "last", hook: g(a[1][a[1].length - 1][1]) }); }
      if (a[0] === "match" && a[1].length >= 3) qs.push({ type: "match", q: L("Which goes with {a}?", "¿Qué va con {a}?"), pairs: a[1].map(p => [g(p[0]), g(p[1])]), hook: uTitle(u) });
    }));
    return qs;
  }
  $("#gmGo").addEventListener("click", async () => {
    const host = $("#gmHost"); host.innerHTML = ""; $("#gmGo").disabled = true;
    try { const { mountMystery } = await import("../../../../../../engine/game/mystery.js?v=26"); await mountMystery(host, { lang: isES() ? "es" : "en", questions: questions(), onFinish: st => { award("game"); toast(L(`Game complete: score ${st.score}, ${st.accuracy}% accuracy.`, `Juego completo: puntos ${st.score}, ${st.accuracy}% de acierto.`)); } }); }
    catch (e) { console.error(e); host.innerHTML = `<p class="gx-note">${L("The game could not start on this device. Try the practice exam instead.", "El juego no pudo iniciarse en este dispositivo. Prueba el examen de práctica.")}</p>`; }
    $("#gmGo").disabled = false; $("#gmGo").textContent = L("Play another mystery game", "Jugar otro juego sorpresa");
  });
})();

/* ================================================================== practice exam (shared kit quiz) */
initQuiz({ BANK: BANK.map(r => [r[0], g(r[1]), g(r[2]), g(r[3]), g(r[4]), g(r[5]), g(r[6])]), labels: UNITS.map(u => uTitle(u).split(",")[0].split(" and ")[0].slice(0, 28)), first: 1, award, P });

/* ================================================================== 70-mark mock test (self-marked against the marking points) */
(function mock() {
  const host = $("#mockList"); const tot = () => Object.values(P.prog.cum).reduce((a, v) => a + v.filter(Boolean).length, 0);
  const upd = () => { const t = tot(); $("#mockTot").textContent = `${t} / 70`; const done = Object.keys(P.prog.cum).length; $("#mockEnd").innerHTML = `<b>${L("Your mock score", "Tu puntaje")}</b> ${t} / 70 (${Math.round(t / 70 * 100)}%). ${t >= 56 ? L("You are at or above the 80% study target. Well done!", "Estás en o por encima de la meta de estudio del 80%. ¡Bien hecho!") : done < CUM.length ? L("Keep going. Mark each question after you answer it.", "Sigue. Corrige cada pregunta después de responderla.") : L("Record each lost mark as a vocabulary error, a misconception, a method error or an incomplete answer, then revise that unit.", "Anota cada punto perdido como error de vocabulario, concepto equivocado, error de método o respuesta incompleta, y repasa esa unidad.")} ${L("A high practice score does not guarantee an admission result.", "Una nota alta en la práctica no garantiza un resultado de admisión.")}`; if (t >= 56 && !P.prog.mock) { P.prog.mock = true; P.save(); P.render(); toast(L("Badge earned! Mock 80%", "¡Insignia ganada! Prueba 80%")); } };
  CUM.forEach(m => {
    const c = el("div", "tk mk"); c.innerHTML = `<span class="tk__id">${m[0]} · ${m[2]} ${m[2] === 1 ? L("mark", "punto") : L("marks", "puntos")}</span><p class="tk__q">${g(m[1])}</p>`; const ta = el("textarea", "tk__ta"); ta.rows = 3; ta.setAttribute("aria-label", m[0]); c.append(ta);
    const b = mkb(L("Show the marking points", "Mostrar los puntos de corrección"), "btn btn--signal", () => { b.disabled = true; ta.readOnly = true; const box = el("div", "tk__model", `<p class="tk__pts-h">${L("Tick each point your answer earned:", "Marca cada punto que ganó tu respuesta:")}</p>`); const saved = P.prog.cum[m[0]] || []; m[3].forEach((p, i) => { const lb = el("label", "tk__pt"), cb = el("input"); cb.type = "checkbox"; cb.checked = !!saved[i]; lb.append(cb, document.createTextNode(" " + g(p))); box.append(lb); cb.addEventListener("change", () => { P.prog.cum[m[0]] = [...$$("input", box)].map(x => x.checked); P.save(); upd(); renderXP(); }); }); c.append(box); P.prog.cum[m[0]] = P.prog.cum[m[0]] || m[3].map(() => false); upd(); }); c.append(b); host.append(c);
  });
  upd();
})();

/* glossary search */
$("#glS").addEventListener("input", e => { const v = e.target.value.toLowerCase(); $$(".gl__i").forEach(i => { i.hidden = v && !i.textContent.toLowerCase().includes(v); }); });

/* ================================================================== 3D hero: floating atoms and molecules */
(function hero() {
  let items = [], els = [], core = null; const host = $("#heroStage"); const S = make3D(host, { cam: [0, 1.5, 11], target: [0, 0, 0], auto: 0.12, bg: 0x0c1a2b, real: true, hint: L("Drag sideways to turn the view", "Arrastra hacia los lados para girar la vista"), onFrame: frame }); if (!S) return; const THREE = S.THREE; S.scene.fog = new THREE.Fog(0x0c1a2b, 12, 30);
  const COL = { O: 0xe0453a, H: 0xf2f5f8, C: 0x4a5568, Na: 0x9b6bff, Cl: 0x3fd9a0 }, R = { O: 0.55, H: 0.32, C: 0.5, Na: 0.6, Cl: 0.62 };
  const atom = k => new THREE.Mesh(new THREE.SphereGeometry(R[k], 24, 18), mat(THREE, COL[k], { roughness: 0.3 }));
  const bond = (a, b) => { const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, d.length(), 8), mat(THREE, 0xb8c0cc)); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  const MOL = [
    () => { const g_ = new THREE.Group(), o = atom("O"), h1 = atom("H"), h2 = atom("H"); h1.position.set(0.75, 0.55, 0); h2.position.set(-0.75, 0.55, 0); g_.add(o, h1, h2, bond(o.position, h1.position), bond(o.position, h2.position)); return g_; },
    () => { const g_ = new THREE.Group(), c = atom("C"), o1 = atom("O"), o2 = atom("O"); o1.position.set(1.2, 0, 0); o2.position.set(-1.2, 0, 0); g_.add(c, o1, o2, bond(c.position, o1.position), bond(c.position, o2.position)); return g_; },
    () => { const g_ = new THREE.Group(), a = atom("O"), b = atom("O"); a.position.x = -0.55; b.position.x = 0.55; g_.add(a, b, bond(a.position, b.position)); return g_; },
    () => { const g_ = new THREE.Group(), a = atom("Na"), b = atom("Cl"); a.position.x = -0.65; b.position.x = 0.7; g_.add(a, b); return g_; }
  ];
  for (let i = 0; i < 22; i++) { const m = MOL[i % 4](); m.position.set(rnd(-6, 6), rnd(-3, 3.2), rnd(-4, 3)); m.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); m.userData = { v: [rnd(-.2, .2), rnd(-.2, .2), rnd(-.1, .1)], r: [rnd(-.5, .5), rnd(-.5, .5), rnd(-.5, .5)] }; S.scene.add(m); items.push(m); }
  core = new THREE.Mesh(new THREE.SphereGeometry(0.7, 28, 20), mat(THREE, 0xe0453a, { roughness: 0.3 })); S.scene.add(core);
  for (let s = 0; s < 2; s++) for (let i = 0; i < (s ? 6 : 2); i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), mat(THREE, 0x4ea3ff, { emissive: 0x16408a })); e.userData = { r: 1.7 + s * 0.9, a: i / (s ? 6 : 2) * 6.283, sp: 1.3 - s * 0.5 }; S.scene.add(e); els.push(e); }
  function frame(dt) { if (reduced() || !core) return; items.forEach(m => { m.position.x += m.userData.v[0] * dt; m.position.y += m.userData.v[1] * dt; m.position.z += m.userData.v[2] * dt; m.rotation.x += m.userData.r[0] * dt; m.rotation.y += m.userData.r[1] * dt; ["x", "y", "z"].forEach((k, j) => { const lim = [7, 3.8, 4][j]; if (Math.abs(m.position[k]) > lim) m.userData.v[j] *= -1; }); }); els.forEach(e => { e.userData.a += dt * e.userData.sp; e.position.set(Math.cos(e.userData.a) * e.userData.r, Math.sin(e.userData.a * 0.7) * 0.4, Math.sin(e.userData.a) * e.userData.r); }); core.rotation.y += dt; }
})();

loadCredits($("#credits")); wireBooklet("Year7-Cambridge-Revision-Booklet"); P.render();
