/* Bones in Motion - Orient, Observation and the Investigate shell (tabs, points, finish card, bonus). */
import { L, ES, WORDS, SK, centre } from "./bones-data.js?v=1";
import { h, btn, css, ask, wordRow, wordCard, passportBar, stamp, pop, burst, reduced } from "./bones-ui.js?v=2";
import { skeletonStage, STATIONS, PTS } from "./bones-stations.js?v=2";
import { mysteryCard } from "../../../../../../../../engine/game/mystery.js?v=29";

let styled = false;
function style() { if (styled) return; styled = true; const s = document.createElement("style"); s.textContent = css; document.head.append(s); }

/* ---------------- ORIENT: meet your skeleton (six tappable bones + the three jobs) ---------------- */
export function orient(host, sim) {
  style(); host.innerHTML = ""; host.classList.add("bm");
  host.append(h("p", "q__hint", L("Tap each numbered pin to meet a bone. Every word comes with how to say it and a memory trick.", "Toca cada pin numerado para conocer un hueso. Cada palabra trae cómo se dice y un truco para recordarla.")));
  const grid = h("div", "bm-grid"); host.append(grid);
  const sk = skeletonStage({ regions: false }); grid.append(sk.node);
  const TOUR = [["skull", 441, 87, 1], ["ribcage", 349, 445, 2], ["spine", 443, 636, 3], ["pelvis", 337, 757, 4], ["femur", 548, 1037, 5], ["tibia", 528, 1420, 6]];
  const card = h("div", ""); const jobs = h("div", "bm-row");
  const seen = {};
  TOUR.forEach(([k, x, y, n]) => {
    const b = h("button", "bm-pin", String(n)); b.type = "button"; b.setAttribute("aria-label", (ES() ? WORDS[k].es : WORDS[k].en));
    b.style.left = (x / SK.w) * 100 + "%"; b.style.top = (y / SK.h) * 100 + "%"; b.dataset.k = k;
    if (sim.state.pp && sim.state.pp[k]) b.classList.add("seen");
    b.addEventListener("click", () => { card.innerHTML = ""; card.append(wordCard(sim, k)); stamp(sim, k); b.classList.add("seen"); pop(card); burst(sk.node, (x / SK.w) * 100, (y / SK.h) * 100, "#62e6ca"); seen[k] = 1; });
    sk.node.append(b);
  });
  const side = h("div", ""); grid.append(side);
  side.append(h("p", "bm-task", L("Your skeleton has three big jobs. Tap a job to light up the bones that do it.", "Tu esqueleto tiene tres grandes trabajos. Toca un trabajo para iluminar los huesos que lo hacen.")), jobs);
  const JOBS = [["support", L("Support", "Sostén"), L("Holds your body upright.", "Mantiene tu cuerpo erguido."), ["spine", "pelvis", "femur", "tibia"]], ["protect", L("Protection", "Protección"), L("Shields soft organs, like the skull shields the brain.", "Protege órganos blandos, como el cráneo protege el cerebro."), ["skull", "ribcage"]], ["move", L("Movement", "Movimiento"), L("Bones are joined at joints and pulled by muscles.", "Los huesos se unen en articulaciones y los músculos tiran de ellos."), []]];
  const jn = h("div", "bm-note"); jn.setAttribute("role", "status"); jn.textContent = L("Tap a job…", "Toca un trabajo…");
  JOBS.forEach(([id, t, d, ks]) => jobs.append(btn(t, "bm-chip", () => {
    sk.node.querySelectorAll(".bm-pin").forEach((p) => { const on = ks.includes(p.dataset.k); p.style.outline = on ? "4px solid #fff" : "none"; p.style.scale = on ? "1.35" : "1"; });
    jn.className = "bm-note good"; jn.textContent = t + ": " + d + (id === "move" ? "" : ""); if (id === "move") { stamp(sim, "joint"); stamp(sim, "muscle"); }
  })));
  side.append(jn, h("p", "bm-note", L("Most adults have 206 bones. Babies are born with more, and some fuse together as we grow. This picture is for finding the big regions, not for counting bones.", "La mayoría de los adultos tiene 206 huesos. Los bebés nacen con más y algunos se fusionan al crecer. Esta imagen sirve para ubicar las grandes regiones, no para contar huesos.")), card);
  side.append(wordRow(sim, ["joint", "muscle", "tendon", "ligament"], L("Four more words you will meet soon:", "Cuatro palabras más que verás pronto:")));
  host.append(passportBar(sim));
}

/* ---------------- OBSERVATION: watch, notice, and a first fact check ---------------- */
export function observation(host, sim) {
  style(); host.innerHTML = ""; host.classList.add("bm");
  host.append(h("p", "q__hint", L("Watch the 32-second animation. It shows four things: weight, protection, an elbow bending, and the strips that hold it together. Then tap the notice buttons.", "Mira la animación de 32 segundos. Muestra cuatro cosas: el peso, la protección, un codo que se dobla y las tiras que lo mantienen unido. Luego toca los botones de observación.")));
  const v = h("video", "bm-vid"); v.src = "clips/bones-in-motion.mp4"; v.controls = true; v.loop = true; v.muted = true; v.playsInline = true; v.preload = "metadata"; if (!reduced()) v.autoplay = true;
  v.setAttribute("aria-label", L("Animation: how bones support, protect and move the body", "Animación: cómo los huesos sostienen, protegen y mueven el cuerpo"));
  host.append(v, h("p", "bm-credit", L("Animation and artwork: supplied for this lesson.", "Animación e ilustraciones: aportadas para esta lección.")));
  const N = [
    [L("Light runs down the middle of the body, then splits into both legs.", "La luz baja por el medio del cuerpo y luego se reparte por las dos piernas."), 1],
    [L("The skull shows the brain inside it, and then the bone surrounds the brain.", "El cráneo muestra el cerebro dentro y luego el hueso lo rodea."), 2],
    [L("When the arm bends, the upper-arm bone stays still and the forearm swings around the elbow.", "Cuando el brazo se dobla, el hueso del brazo queda quieto y el antebrazo gira alrededor del codo."), 3],
    [L("A blue strip and a purple band cross the elbow. They are different widths and touch different things.", "Una tira azul y una banda morada cruzan el codo. Tienen distinto ancho y tocan cosas distintas."), 4],
  ];
  const grid = h("div", "bm-spots"); host.append(grid); let n = 0;
  N.forEach(([t], i) => { const b = btn("👁 " + L(`Notice something #${i + 1}`, `Observa algo #${i + 1}`), "bm-chip", () => { if (b.dataset.d) return; b.dataset.d = 1; b.textContent = "👁 " + t; sim.setScienceMethod({ observation: L("The student noticed: ", "El estudiante observó: ") + N.filter((_, j) => grid.children[j].dataset.d).map((x) => x[0]).join(" | ") }); n++; if (n === 4) note.textContent = L("Great noticing. Hold on to those four details: you will test them yourself.", "Buena observación. Recuerda esos cuatro detalles: los vas a comprobar tú mismo."); }); grid.append(b); });
  const note = h("div", "bm-note", L("Tap all four…", "Toca los cuatro…")); host.append(note);
  const q = h("div", ""); host.append(q);
  ask(q, { q: L("Quick check before we start: will every person in your class have exactly 206 bones?", "Comprobación rápida: ¿tendrá toda tu clase exactamente 206 huesos?"), hint: L("Think about the word 'adult'.", "Piensa en la palabra 'adulto'."), reason: L("No. 206 is the usual adult number. Some bones fuse as we grow, and people vary.", "No. 206 es la cifra habitual de un adulto. Algunos huesos se fusionan al crecer y las personas varían."),
    options: [{ t: L("No: 206 is the usual adult count, and it varies a little", "No: 206 es la cifra habitual de un adulto y varía un poco"), ok: true }, { t: L("Yes: every healthy person has exactly 206, from birth", "Sí: toda persona sana tiene exactamente 206 desde que nace") }, { t: L("Yes: but only the students who have stopped growing", "Sí: pero solo los estudiantes que ya dejaron de crecer") }] });
}

/* ---------------- INVESTIGATE: five stations ---------------- */
export function investigate(host, sim) {
  style(); host.innerHTML = ""; host.classList.add("bm");
  sim.state.pts = sim.state.pts || {};
  sim.setScienceMethod({ variables: L("Independent: the elbow angle (12°, 60°, 108°). Dependent: wrist-to-shoulder distance and biceps length. Controlled: bone lengths and the model.", "Independiente: el ángulo del codo (12°, 60°, 108°). Dependiente: distancia muñeca-hombro y longitud del bíceps. Controladas: longitud de los huesos y el modelo.") });
  host.append(passportBar(sim));
  const tabs = h("div", "bm-tabs"); tabs.setAttribute("role", "tablist"); host.append(tabs);
  const panel = h("div", "bm-panel"); host.append(panel); panel.setAttribute("role", "tabpanel");
  const fin = h("div", ""); host.append(fin);
  let act = Math.min(sim.state.act || 0, STATIONS.length - 1);
  const stDone = (i) => STATIONS[i].pts.every((k) => sim.state.pts[k]);
  const ctx = { sim, award(k) { if (sim.state.pts[k]) return; sim.state.pts[k] = 1; sim.saveState(); sim.toast(L("Repair point earned! ", "¡Punto de reparación! ") + total() + "/" + PTS.length, "correct"); refresh(); }, finish() { refresh(); } };
  const total = () => PTS.filter((k) => sim.state.pts[k]).length;
  function paintTabs() {
    tabs.innerHTML = "";
    STATIONS.forEach((s, i) => { const t = h("button", "bm-tab" + (stDone(i) ? " done" : ""), h("span", "n", h("span", "", String(i + 1))), s.name()); t.type = "button"; t.setAttribute("role", "tab"); t.setAttribute("aria-selected", String(i === act)); t.addEventListener("click", () => { act = i; sim.state.act = i; sim.saveState(); show(); }); tabs.append(t); });
  }
  function show() { paintTabs(); panel.innerHTML = ""; STATIONS[act].build(panel, ctx); fin.innerHTML = ""; paintFinish(); }
  function refresh() { paintTabs(); paintFinish(); }
  function paintFinish() {
    if (!STATIONS.every((_, i) => stDone(i))) { fin.innerHTML = ""; return; }
    if (fin.dataset.on) return; fin.dataset.on = 1; fin.innerHTML = "";
    const c = h("div", "bm-done"); c.append(h("h3", "", L("Skeleton repaired! 🦴", "¡Esqueleto reparado! 🦴")),
      h("p", "", L(`You earned ${total()} of ${PTS.length} repair points and stamped ${Object.keys(sim.state.pp || {}).length} of 15 words in your Bone Passport.`, `Ganaste ${total()} de ${PTS.length} puntos de reparación y sellaste ${Object.keys(sim.state.pp || {}).length} de 15 palabras en tu Pasaporte óseo.`)),
      h("p", "", L("Support: spine, pelvis, femur, tibia. Protection: skull, rib cage. Movement: muscles pull bones through tendons; ligaments hold bones together at joints.", "Sostén: columna, pelvis, fémur, tibia. Protección: cráneo, caja torácica. Movimiento: los músculos tiran de los huesos mediante tendones; los ligamentos mantienen unidos los huesos en las articulaciones.")));
    fin.append(c); pop(c); burst(c, 50, 30, "#ffc75d");
    sim.mark("stations_complete", true); sim.setResult("repair_points", total() + "/" + PTS.length);
    fin.append(mysteryCard({ lang: ES() ? "es" : "en", questions: BONUS }));
  }
  const BONUS = [
    { q: L("Which bone is the thigh bone?", "¿Qué hueso es el del muslo?"), options: [L("Femur", "Fémur"), L("Tibia", "Tibia"), L("Humerus", "Húmero")], answer: 0, hook: L("Femur = Fat thigh bone.", "Fémur = el hueso fuerte del muslo.") },
    { q: L("What does the skull protect?", "¿Qué protege el cráneo?"), options: [L("The brain", "El cerebro"), L("The heart", "El corazón"), L("The stomach", "El estómago")], answer: 0, hook: L("The skull is a hard case around the brain.", "El cráneo es una caja dura alrededor del cerebro.") },
    { q: L("A tendon joins…", "Un tendón une…"), options: [L("muscle to bone", "músculo con hueso"), L("bone to bone", "hueso con hueso"), L("skin to muscle", "piel con músculo")], answer: 0, hook: L("Tendon = muscle To bone.", "Tendón = del músculo al hueso.") },
    { q: L("A ligament joins…", "Un ligamento une…"), options: [L("bone to bone", "hueso con hueso"), L("muscle to bone", "músculo con hueso"), L("muscle to muscle", "músculo con músculo")], answer: 0, hook: L("Ligament = Links bone to bone.", "Ligamento = Liga hueso con hueso.") },
    { q: L("Which bones guard the heart and lungs?", "¿Qué huesos protegen el corazón y los pulmones?"), options: [L("Ribs and breastbone", "Costillas y esternón"), L("Skull", "Cráneo"), L("Pelvis", "Pelvis")], answer: 0, hook: L("The rib cage is like a cage around a treasure.", "La caja torácica es como una jaula alrededor de un tesoro.") },
    { q: L("When your elbow bends, the biceps…", "Cuando el codo se dobla, el bíceps…"), options: [L("gets shorter", "se acorta"), L("gets longer", "se alarga"), L("stays exactly the same", "queda exactamente igual")], answer: 0, hook: L("Muscles pull by getting shorter.", "Los músculos tiran al acortarse.") },
    { type: "order", q: L("Which comes {pos}? (weight path, top to bottom)", "¿Cuál va {pos}? (camino del peso, de arriba abajo)"), items: [L("Spine", "Columna"), L("Pelvis", "Pelvis"), L("Femur", "Fémur"), L("Tibia", "Tibia")], pos: "second", hook: L("Spine, then pelvis, then femur, then tibia.", "Columna, luego pelvis, luego fémur, luego tibia.") },
    { type: "match", topic: L("Bones and jobs", "Huesos y trabajos"), q: L("Which is the job of {a}?", "¿Cuál es el trabajo de {a}?"), pairs: [[L("the skull", "el cráneo"), L("protects the brain", "protege el cerebro")], [L("the rib cage", "la caja torácica"), L("protects heart and lungs", "protege corazón y pulmones")], [L("the femur", "el fémur"), L("carries body weight", "aguanta el peso")], [L("a tendon", "un tendón"), L("passes a muscle's pull to a bone", "lleva la fuerza del músculo al hueso")]], hook: L("Each part of the skeleton has a job.", "Cada parte del esqueleto tiene un trabajo.") },
  ];
  show();
}
