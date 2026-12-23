/* Bones in Motion - stations 1-5 (Investigate). Every station: scaffolded words -> guided try -> your-turn try -> debrief question. */
import { L, ES, WORDS, SK, REGIONS, regionAt, centre, LOAD_PATH, SKULL, A_MIN, A_MAX, VIEW } from "./bones-data.js?v=1";
import { h, btn, shake, pop, burst, ask, wordRow, wordCard, stamp, dragMarker, shuffle, reduced } from "./bones-ui.js?v=2";
import { elbowView, pct, bicepsPct, forearmLen, sockets, wristAt, pose, clamp } from "./bones-elbow.js?v=1";

const NS = "http://www.w3.org/2000/svg";
const sv = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
const name = (k) => (ES() ? WORDS[k].es : WORDS[k].en);
export const PTS = ["s1a", "s1b", "s2a", "s2b", "s2c", "s3a", "s3b", "s4a", "s4b", "s5a", "s5b"];

/* ---------- the skeleton picture with clickable regions (shared by orient, station 1, station 2) ---------- */
export function skeletonStage({ regions = true } = {}) {
  const node = h("div", "bm-stage");
  const img = h("img", "base"); img.src = SK.src; img.width = 600; img.height = 1200; img.alt = L("An illustration of a human skeleton seen from the front", "Ilustración de un esqueleto humano visto de frente");
  const svg = sv("svg", { viewBox: `0 0 ${SK.w} ${SK.h}`, class: "over", "aria-hidden": "true" });
  node.append(img, svg);
  const regs = {};
  if (regions) REGIONS.forEach((r) => {
    const b = h("button", "bm-reg"); b.type = "button"; b.dataset.id = r.id; b.setAttribute("aria-label", name(r.id === "femur" || r.id === "tibia" || r.id === "feet" ? r.id : r.id));
    b.style.cssText = `left:${(r.box[0] / SK.w) * 100}%;top:${(r.box[1] / SK.h) * 100}%;width:${((r.box[2] - r.box[0]) / SK.w) * 100}%;height:${((r.box[3] - r.box[1]) / SK.h) * 100}%`;
    node.append(b); (regs[r.id] = regs[r.id] || []).push(b);
  });
  const native = (cx, cy) => { const q = img.getBoundingClientRect(); return [((cx - q.left) / q.width) * SK.w, ((cy - q.top) / q.height) * SK.h]; };
  const mark = (id, text, n) => { const c = centre(id); const m = h("span", "bm-mk", text || ""); m.style.left = (c[0] / SK.w) * 100 + "%"; m.style.top = (c[1] / SK.h) * 100 + "%"; node.append(m); return m; };
  const setCls = (ids, cls, on = true) => Object.entries(regs).forEach(([id, bs]) => bs.forEach((b) => b.classList.toggle(cls, on && ids.includes(id))));
  return { node, img, svg, regs, native, mark, setCls };
}

/* =====================================================================
   STATION 1 - STAND UP (support): build the weight path, then add a backpack.
   ===================================================================== */
function station1(p, ctx) {
  const { sim, award, finish } = ctx; const S = (sim.state.s1 = sim.state.s1 || { round: 1, idx: 0, done: false, pack: false });
  p.append(h("h3", "bm-title", L("1 · Stand Up: what holds you up?", "1 · De pie: ¿qué te mantiene en pie?")));
  p.append(h("p", "bm-task", L("When you stand, weight travels down through your bones to the floor. Drop the glowing weight marker on each bone it passes through, from top to bottom.", "Cuando estás de pie, el peso baja por tus huesos hasta el suelo. Suelta el marcador de peso sobre cada hueso por el que pasa, de arriba abajo.")));
  const grid = h("div", "bm-grid"); p.append(grid);
  const sk = skeletonStage(); grid.append(sk.node);
  const side = h("div", ""); grid.append(side);
  const prompt = h("p", "bm-task"); const note = h("div", "bm-note"); note.setAttribute("role", "status"); const tray = h("div", "bm-tray");
  const marker = h("button", "bm-marker", L("Weight", "Peso")); marker.type = "button"; marker.setAttribute("aria-label", L("Weight marker. Drag it onto a bone, or tap a bone, or use the buttons below.", "Marcador de peso. Arrástralo a un hueso, toca un hueso o usa los botones de abajo."));
  const dropRow = h("div", "bm-drop");
  tray.append(marker, h("span", "", L("← drag me onto the skeleton (or tap a bone, or use the buttons)", "← arrástrame al esqueleto (o toca un hueso, o usa los botones)")));
  side.append(prompt, tray, note);
  const words = wordRow(sim, LOAD_PATH.concat(["feet"]).filter((v, i, a) => a.indexOf(v) === i), L("Bone words (tap one to learn how to say it):", "Palabras de huesos (toca una para aprender a decirla):"));
  side.append(dropRow, words);
  const qHost = h("div", ""); side.append(qHost);
  ["skull", "ribcage", "spine", "pelvis", "femur", "tibia", "feet"].forEach((k) => { const b = btn(name(k), "btn btn--ghost", () => place(k)); b.setAttribute("aria-label", L("Place the marker on the ", "Poner el marcador en ") + name(k)); dropRow.append(b); });
  const flow = sv("polyline", { class: "bm-flow", "stroke-width": "14", points: "" }); const brk = sv("line", { class: "bm-break", x1: 0, y1: 0, x2: 0, y2: 0, visibility: "hidden" });
  sk.svg.append(flow, brk);
  let misses = 0; const markers = [];
  function paintFlow() { flow.setAttribute("points", LOAD_PATH.slice(0, S.idx).map((id) => centre(id).join(",")).join(" ")); flow.setAttribute("stroke-width", S.pack ? 30 : 14); }
  function glow() { sk.setCls([], "glow", false); sk.setCls([], "hint", false); if (S.done) return; if (S.round === 1) sk.setCls([LOAD_PATH[S.idx]], "glow"); }
  function paintPrompt() {
    if (S.done) { prompt.textContent = L("Weight path complete. Now add a heavy backpack!", "Camino del peso completo. ¡Ahora añade una mochila pesada!"); return; }
    const k = LOAD_PATH[S.idx];
    prompt.textContent = S.round === 1 ? L(`Round 1 (guided): put the marker on the glowing ${name(k).toUpperCase()}.`, `Ronda 1 (guiada): pon el marcador en ${name(k).toUpperCase()} que brilla.`) : L(`Round 2 (your turn, no glow): put the marker on the ${name(k).toUpperCase()}.`, `Ronda 2 (tu turno, sin brillo): pon el marcador en ${name(k).toUpperCase()}.`);
  }
  function rebuildMarkers() { markers.forEach((m) => m.remove()); markers.length = 0; LOAD_PATH.slice(0, S.idx).forEach((id, i) => markers.push(sk.mark(id, String(i + 1)))); paintFlow(); }
  function place(id, at) {
    if (S.done) return; const want = LOAD_PATH[S.idx];
    const row = { station: L("Stand", "De pie"), task: L(`Round ${S.round}: place on ${name(want)}`, `Ronda ${S.round}: colocar en ${name(want)}`), setting: name(id), result: id === want ? L("Correct", "Correcto") : L("Missed", "Fallo") };
    sim.recordTrial(row);
    if (id === want) {
      misses = 0; brk.setAttribute("visibility", "hidden"); stamp(sim, id === "ribcage" ? "ribcage" : id); S.idx++; sim.saveState();
      rebuildMarkers(); const c = centre(id); burst(sk.node, (c[0] / SK.w) * 100, (c[1] / SK.h) * 100, "#ffc75d");
      note.className = "bm-note good"; note.textContent = L(`Yes! ${name(id)}: ${L1(id)}`, `¡Sí! ${name(id)}: ${L1(id)}`);
      if (S.idx >= LOAD_PATH.length) {
        if (S.round === 1) { note.textContent += " " + L("Round 1 done. Round 2: no glowing hints.", "Ronda 1 lista. Ronda 2: sin pistas brillantes."); S.round = 2; S.idx = 0; sim.saveState(); setTimeout(() => { rebuildMarkers(); glow(); paintPrompt(); }, reduced() ? 0 : 900); }
        else { S.done = true; S.idx = LOAD_PATH.length; sim.saveState(); award("s1a"); paintPrompt(); glow(); pack(); }
      } else { glow(); paintPrompt(); }
    } else {
      misses++; shake(sk.node); note.className = "bm-note bad";
      const last = S.idx ? centre(LOAD_PATH[S.idx - 1]) : [443, 40]; const to = centre(id);
      brk.setAttribute("x1", last[0]); brk.setAttribute("y1", last[1]); brk.setAttribute("x2", to[0]); brk.setAttribute("y2", to[1]); brk.setAttribute("visibility", "visible");
      note.textContent = S.idx === 0 ? L(`Not yet: weight starts in the bone that runs down the middle of your back. Look for the ${name("spine")}.`, `Todavía no: el peso empieza en el hueso que baja por el medio de tu espalda. Busca la ${name("spine")}.`)
        : L(`Path broken! Weight cannot jump from the ${name(LOAD_PATH[S.idx - 1])} to the ${name(id)}. Which bone comes next on the way down?`, `¡Camino roto! El peso no puede saltar de ${name(LOAD_PATH[S.idx - 1])} a ${name(id)}. ¿Qué hueso viene después, hacia abajo?`);
      if (misses >= 2) { sk.setCls([want], "hint"); note.textContent += " " + L("Hint: that bone is now outlined.", "Pista: ese hueso está ahora marcado."); }
      setTimeout(() => brk.setAttribute("visibility", "hidden"), 2500);
    }
  }
  const L1 = (id) => L(WORDS[id].mean[0], WORDS[id].mean[1]);
  sk.node.addEventListener("click", (e) => { const b = e.target.closest(".bm-reg"); if (b) place(b.dataset.id); });
  dragMarker(marker, { onDrop: (x, y) => { const [nx, ny] = sk.native(x, y); const id = regionAt(nx, ny); if (id) place(id); else { shake(sk.node); note.className = "bm-note bad"; note.textContent = L("Drop the marker on a bone of the skeleton.", "Suelta el marcador sobre un hueso del esqueleto."); } } });
  function drawBag() { const bag = sv("g", { transform: "translate(560 380)" }); bag.innerHTML = `<rect x="-40" y="-60" width="110" height="140" rx="30" fill="#c0392b" stroke="#fff" stroke-width="6"/><rect x="-18" y="10" width="66" height="44" rx="12" fill="#e5604f" stroke="#fff" stroke-width="4"/>`; sk.svg.append(bag); paintFlow(); }
  function packQ() {
    ask(qHost, { q: L("Where does the extra weight of the backpack pass on its way to your legs?", "¿Por dónde pasa el peso extra de la mochila camino de tus piernas?"), hint: L("Follow the glowing path again.", "Sigue otra vez el camino brillante."), reason: L("Right: down the spine, through the pelvis, and into the femurs, tibias and feet. Your leg bones carry more weight.", "Correcto: por la columna, la pelvis y luego los fémures, las tibias y los pies. Tus huesos de las piernas aguantan más peso."),
      options: [{ t: L("Down the spine, then the pelvis, then the thigh bones", "Por la columna, luego la pelvis y después los fémures"), ok: true }, { t: L("Along the arm bones and out through the hands", "Por los huesos de los brazos y fuera por las manos") }, { t: L("Up through the skull and out of the top of the head", "Hacia arriba por el cráneo y fuera por la cabeza") }, { t: L("Only through the ribs, then straight into the feet", "Solo por las costillas y directo a los pies") }],
      onDone: () => { award("s1b"); } });
  }
  function pack() {
    qHost.innerHTML = ""; tray.style.display = "none"; dropRow.style.display = "none";
    if (S.pack) { drawBag(); if (!sim.state.pts.s1b) packQ(); else { note.className = "bm-note good"; note.textContent = L("Your leg bones carry the extra weight.", "Tus huesos de las piernas aguantan el peso extra."); } return; }
    const go = btn(L("🎒 Add a heavy backpack", "🎒 Añadir una mochila pesada"), "btn btn--signal", () => {
      S.pack = true; sim.saveState(); go.remove(); drawBag();
      sim.recordTrial({ station: L("Stand", "De pie"), task: L("Added backpack", "Mochila añadida"), setting: L("Heavy", "Pesada"), result: L("Weight path thicker", "Camino más grueso") });
      note.className = "bm-note good"; note.textContent = L("The weight path got thicker: more weight passes down the same bones.", "El camino del peso se hizo más grueso: pasa más peso por los mismos huesos.");
      packQ();
    });
    qHost.append(go);
  }
  rebuildMarkers(); glow(); paintPrompt();
  if (S.done) pack();
}

/* =====================================================================
   STATION 2 - GUARD DUTY (protection): brain into skull, heart and lungs into rib cage.
   ===================================================================== */
function station2(p, ctx) {
  const { sim, award, finish } = ctx; const S = (sim.state.s2 = sim.state.s2 || { a: false, b: false, qa: false, qb: false });
  p.append(h("h3", "bm-title", L("2 · Guard Duty: what protects your organs?", "2 · Guardia: ¿qué protege tus órganos?")));
  p.append(h("p", "bm-task", L("Some bones are armour. Put each organ inside the bones that guard it.", "Algunos huesos son una armadura. Pon cada órgano dentro de los huesos que lo protegen.")));
  p.append(wordRow(sim, ["skull", "ribcage"], L("Guard words:", "Palabras de guardia:")));
  /* ---- A: brain into the skull ---- */
  const A = h("div", "bm-grid"); p.append(A);
  const stage = h("div", "bm-stage"); stage.style.aspectRatio = "1/1";
  const pc = (v) => (v / SKULL.n) * 100 + "%";
  const sImg = h("img", "base"); sImg.src = SKULL.src; sImg.alt = L("A side view of a human skull", "Vista lateral de un cráneo humano"); sImg.width = 760; sImg.height = 760;
  const bImg = h("img", ""); bImg.src = SKULL.brain; bImg.alt = L("The brain, placed inside the skull", "El cerebro, colocado dentro del cráneo"); const bb = SKULL.brainBox;
  bImg.style.cssText = `position:absolute;left:${pc(bb[0])};top:${pc(bb[1])};width:${pc(bb[2])};height:${pc(bb[3])};object-fit:contain;display:none;z-index:2;filter:drop-shadow(0 0 12px #ff8f7a)`;
  const lid = h("img", ""); lid.src = SKULL.src; lid.alt = ""; lid.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;clip-path:inset(0 100% 0 0);transition:clip-path 1.2s ease-in-out";
  const target = h("div", ""); target.style.cssText = `position:absolute;left:${pc(bb[0])};top:${pc(bb[1])};width:${pc(bb[2])};height:${pc(bb[3])};border:3px dashed #fff;border-radius:50%;display:none;z-index:4;pointer-events:none`;
  stage.append(sImg, bImg, lid, target); A.append(stage);
  const sideA = h("div", ""); A.append(sideA);
  const noteA = h("div", "bm-note"); noteA.setAttribute("role", "status");
  const tray = h("div", "bm-tray"); const brain = h("button", "bm-marker", ""); brain.type = "button"; brain.style.cssText += ";width:6rem;height:4.6rem;border-radius:16px;background:#ffd9d2;border-color:#fff"; brain.setAttribute("aria-label", L("The brain. Drag it into the skull, or use the buttons.", "El cerebro. Arrástralo al cráneo o usa los botones."));
  const bi = h("img", ""); bi.src = SKULL.brain; bi.alt = ""; bi.style.cssText = "width:100%;height:100%;object-fit:contain;pointer-events:none"; brain.append(bi);
  tray.append(brain, h("span", "", L("← the brain: where should it go?", "← el cerebro: ¿dónde debe ir?")));
  const row = h("div", "bm-drop"); let missA = 0;
  const SP = { braincase: L("Big round case above and behind the eyes", "Caja redonda grande sobre y detrás de los ojos"), jaw: L("The jaw and teeth", "La mandíbula y los dientes"), neck: L("The neck", "El cuello") };
  function placeBrain(zone) {
    if (S.a) return;
    sim.recordTrial({ station: L("Guard", "Guardia"), task: L("Place the brain", "Colocar el cerebro"), setting: SP[zone], result: zone === "braincase" ? L("Correct", "Correcto") : L("Missed", "Fallo") });
    if (zone === "braincase") {
      S.a = true; sim.saveState(); target.style.display = "none"; bImg.style.display = "block"; burst(stage, 55, 45, "#ff9983"); pop(stage); tray.style.display = "none"; row.style.display = "none";
      noteA.className = "bm-note good"; noteA.textContent = L("The brain fits in the braincase. Watch the outer skull close over it...", "El cerebro encaja en la caja craneal. Mira cómo se cierra el cráneo sobre él...");
      setTimeout(() => { lid.style.clipPath = "inset(0 0 0 0)"; setTimeout(() => { noteA.textContent = L("Skull: a hard case that surrounds and protects the brain. (In real life the skull never opens: this animation just lets you see inside.)", "Cráneo: una caja dura que rodea y protege el cerebro. (En la vida real el cráneo nunca se abre: esta animación solo te deja ver dentro.)"); stamp(sim, "skull"); award("s2a"); heart(); }, reduced() ? 0 : 1300); }, reduced() ? 0 : 500);
    } else {
      missA++; shake(stage); noteA.className = "bm-note bad";
      noteA.textContent = zone === "jaw" ? L("The jaw holds your teeth. Which part of the skull is a round case that could hold a brain?", "La mandíbula sostiene los dientes. ¿Qué parte del cráneo es una caja redonda donde cabe un cerebro?") : L("The neck is below the head. The brain sits inside the head's bony case.", "El cuello está debajo de la cabeza. El cerebro está dentro de la caja ósea de la cabeza.");
      if (missA >= 2) { target.style.display = "block"; noteA.textContent += " " + L("The dashed outline shows the braincase.", "El contorno discontinuo muestra la caja craneal."); }
    }
  }
  Object.keys(SP).forEach((z) => row.append(btn(SP[z], "btn btn--ghost", () => placeBrain(z))));
  sideA.append(tray, row, noteA);
  dragMarker(brain, { onDrop: (x, y) => { const r = stage.getBoundingClientRect(); const nx = ((x - r.left) / r.width) * SKULL.n, ny = ((y - r.top) / r.height) * SKULL.n; if (nx < 0 || ny < 0 || nx > SKULL.n || ny > SKULL.n) { shake(stage); return; } const inB = nx > bb[0] && nx < bb[0] + bb[2] && ny > bb[1] && ny < bb[1] + bb[3] && !(nx < 500 && ny > 560); placeBrain(inB ? "braincase" : ny > 700 && nx < 700 ? "jaw" : "neck"); } });
  stage.addEventListener("click", (e) => { if (S.a) return; const r = stage.getBoundingClientRect(); const nx = ((e.clientX - r.left) / r.width) * SKULL.n, ny = ((e.clientY - r.top) / r.height) * SKULL.n; const inB = nx > bb[0] && nx < bb[0] + bb[2] && ny > bb[1] && ny < bb[1] + bb[3]; placeBrain(inB ? "braincase" : ny > 700 && nx < 700 ? "jaw" : "neck"); });
  if (S.a) { bImg.style.display = "block"; lid.style.transition = "none"; lid.style.clipPath = "inset(0)"; tray.style.display = "none"; row.style.display = "none"; noteA.textContent = L("The skull protects the brain.", "El cráneo protege el cerebro."); }

  /* ---- B: heart and lungs into the rib cage ---- */
  const B = h("div", ""); p.append(B);
  function heart() {
    B.innerHTML = ""; B.append(h("h4", "bm-title", L("Now the heart and lungs", "Ahora el corazón y los pulmones")));
    const grid = h("div", "bm-grid"); B.append(grid); const sk = skeletonStage(); grid.append(sk.node);
    const side = h("div", ""); grid.append(side);
    const note = h("div", "bm-note"); note.setAttribute("role", "status"); const qh = h("div", "");
    const tok = h("button", "bm-marker", ""); tok.type = "button"; tok.style.cssText += ";width:5.4rem;height:4.4rem;border-radius:16px;background:#12304a"; tok.setAttribute("aria-label", L("Heart and lungs token. Drag it onto the skeleton, or use the buttons.", "Ficha de corazón y pulmones. Arrástrala al esqueleto o usa los botones."));
    tok.innerHTML = `<svg viewBox="0 0 80 64" width="100%" height="100%" aria-hidden="true"><path d="M26 10C12 14 6 34 8 52c1 6 10 6 16 2l8-6V16c0-4-3-7-6-6Z" fill="#f4a7a0" stroke="#fff" stroke-width="2"/><path d="M54 10c14 4 20 24 18 42-1 6-10 6-16 2l-8-6V16c0-4 3-7 6-6Z" fill="#f4a7a0" stroke="#fff" stroke-width="2"/><path d="M40 52C26 42 28 28 36 28c3 0 4 2 4 4 0-2 1-4 4-4 8 0 10 14-4 24Z" fill="#d6453a" stroke="#fff" stroke-width="2"/></svg>`;
    const tray2 = h("div", "bm-tray"); tray2.append(tok, h("span", "", L("← heart and lungs: which bones guard them?", "← corazón y pulmones: ¿qué huesos los protegen?")));
    const row2 = h("div", "bm-drop"); let miss = 0;
    const done = () => { S.b = true; sim.saveState(); award("s2b"); tray2.style.display = "none"; row2.style.display = "none"; sk.setCls(["ribcage"], "ok"); stamp(sim, "ribcage"); burst(sk.node, 40, 25, "#f4a7a0"); note.className = "bm-note good"; note.textContent = L("Rib cage: curved ribs and the breastbone make a cage that protects the heart and lungs. Ribs also move a little when you breathe.", "Caja torácica: las costillas curvas y el esternón forman una jaula que protege el corazón y los pulmones. Las costillas también se mueven un poco al respirar."); questions(); };
    const tryR = (id) => {
      if (S.b) return;
      sim.recordTrial({ station: L("Guard", "Guardia"), task: L("Place heart and lungs", "Colocar corazón y pulmones"), setting: name(id === "femur" || id === "tibia" || id === "feet" ? id : id), result: id === "ribcage" ? L("Correct", "Correcto") : L("Missed", "Fallo") });
      if (id === "ribcage") done(); else { miss++; shake(sk.node); note.className = "bm-note bad"; note.textContent = L(`The ${name(id)} is not around the chest. Look for the bones that curve like a cage.`, `${name(id)} no está alrededor del pecho. Busca los huesos curvos como una jaula.`); if (miss >= 2) { sk.setCls(["ribcage"], "hint"); note.textContent += " " + L("The right region is now outlined: the chest.", "La región correcta está marcada: el pecho."); } }
    };
    ["skull", "ribcage", "pelvis", "femur"].forEach((k) => row2.append(btn(name(k), "btn btn--ghost", () => tryR(k))));
    side.append(tray2, row2, note, qh);
    sk.node.addEventListener("click", (e) => { const b = e.target.closest(".bm-reg"); if (b) tryR(b.dataset.id); });
    dragMarker(tok, { onDrop: (x, y) => { const [nx, ny] = sk.native(x, y); const id = regionAt(nx, ny); if (id) tryR(id); else { shake(sk.node); } } });
    function questions() {
      const q1 = h("div", ""), q2 = h("div", ""); qh.append(q1, q2);
      ask(q1, { q: L("Which bone structure surrounds the BRAIN?", "¿Qué estructura ósea rodea el CEREBRO?"), hint: L("It is in your head.", "Está en tu cabeza."), reason: L("The skull.", "El cráneo."),
        options: [{ t: L("The skull", "El cráneo"), ok: true }, { t: L("The rib cage", "La caja torácica") }, { t: L("The pelvis", "La pelvis") }],
        onDone: () => ask(q2, { q: L("Which bone structure surrounds the HEART AND LUNGS?", "¿Qué estructura ósea rodea el CORAZÓN Y LOS PULMONES?"), hint: L("Think of a cage around your chest.", "Piensa en una jaula alrededor del pecho."), reason: L("The rib cage. Both the skull and the rib cage guard organs, but they have different shapes.", "La caja torácica. El cráneo y la caja torácica protegen órganos, pero tienen formas distintas."),
          options: [{ t: L("The rib cage", "La caja torácica"), ok: true }, { t: L("The skull", "El cráneo") }, { t: L("The femur", "El fémur") }], onDone: () => { S.qb = true; sim.saveState(); award("s2c"); finish(1); } }) });
    }
    if (S.b) { tray2.style.display = "none"; row2.style.display = "none"; sk.setCls(["ribcage"], "ok"); note.className = "bm-note good"; note.textContent = L("The rib cage protects the heart and lungs.", "La caja torácica protege el corazón y los pulmones."); if (!sim.state.pts.s2c) questions(); }
  }
  if (S.a) heart();
}

/* =====================================================================
   STATION 3 - THE ELBOW LAB (movement)
   ===================================================================== */
function station3(p, ctx) {
  const { sim, award, finish } = ctx; const S = (sim.state.s3 = sim.state.s3 || { pred: null, saved: {}, qa: false, qb: false, hist: [A_MIN] });
  p.append(h("h3", "bm-title", L("3 · Elbow Lab: what moves when you bend?", "3 · Laboratorio del codo: ¿qué se mueve cuando doblas?")));
  p.append(h("p", "bm-task", L("Drag the wrist (the dashed ring) to bend the elbow. The upper-arm bone stays still. Watch the numbers.", "Arrastra la muñeca (el anillo discontinuo) para doblar el codo. El hueso del brazo no se mueve. Mira los números.")));
  p.append(wordRow(sim, ["humerus", "radius", "ulna", "joint", "biceps"], L("Arm words:", "Palabras del brazo:")));
  const gate = h("div", "bm-ask"); p.append(gate);
  const lab = h("div", ""); p.append(lab);
  const view = elbowView({ onAngle: onAngle, onPlay: (on) => { playB.textContent = on ? L("⏸ Pause", "⏸ Pausa") : L("▶ Play bend", "▶ Reproducir"); } });
  let locked = !S.pred; view.locked = locked; view.draw();
  lab.append(view.node);
  const read = h("div", "bm-read"); const tiles = {}; [["ang", L("Elbow angle", "Ángulo del codo")], ["gap", L("Wrist ↔ shoulder (% of start)", "Muñeca ↔ hombro (% del inicio)")], ["bic", L("Biceps length (% of start)", "Longitud del bíceps (% del inicio)")], ["fore", L("Forearm bone length", "Largo del hueso del antebrazo")]].forEach(([k, t]) => { const d = h("div", "", h("b", "", "—"), h("small", "", t)); tiles[k] = d.firstChild; read.append(d); });
  lab.append(read);
  const sliderRow = h("div", "bm-row"); const lbl = h("label", "", L("Angle: ", "Ángulo: ")); lbl.htmlFor = "bm-ang"; const slider = h("input", "bm-slider"); slider.type = "range"; slider.id = "bm-ang"; slider.min = A_MIN; slider.max = A_MAX; slider.step = 1; slider.value = A_MIN; slider.style.flex = "1 1 200px";
  sliderRow.append(lbl, slider); lab.append(sliderRow);
  const ctl = h("div", "bm-row"); lab.append(ctl);
  let speed = 36;
  const playB = btn(L("▶ Play bend", "▶ Reproducir"), "btn", () => { if (view.playing) view.stop(); else view.play(view.angle > A_MAX - 1 ? A_MIN : A_MAX, speed, () => {}); });
  const mk = (t, f) => { const b = btn(t, "btn btn--ghost", f); ctl.append(b); return b; };
  mk("−5°", () => step(-5)); mk("+5°", () => step(5)); ctl.append(playB);
  mk(L("Step ▸", "Paso ▸"), () => step(5)); mk(L("↺ Replay", "↺ Repetir"), () => { view.set(A_MIN); view.play(A_MAX, speed); });
  const spB = mk(L("Speed: normal", "Velocidad: normal"), () => { speed = speed === 36 ? 18 : 36; spB.textContent = speed === 36 ? L("Speed: normal", "Velocidad: normal") : L("Speed: half", "Velocidad: mitad"); });
  mk(L("Reset", "Reiniciar"), () => { view.stop(); view.ghost = null; view.overlay = null; S.hist = [A_MIN]; view.set(A_MIN); });
  const names = mk(L("Names: on", "Nombres: sí"), () => { view.names = !view.names; names.textContent = view.names ? L("Names: on", "Nombres: sí") : L("Names: off", "Nombres: no"); view.draw(); });
  const ghB = mk(L("Ghost of last pose", "Fantasma de la pose anterior"), () => { ghOn = !ghOn; ghB.setAttribute("aria-pressed", ghOn); upGhost(); }); ghB.setAttribute("aria-pressed", "false");
  const hintB = mk(L("Hint: show the tendon ends", "Pista: ver los extremos del tendón"), () => { view.overlay = view.overlay ? null : (c) => { const s = pose(view.angle), P = (q) => window.Elbow.point(VIEW, q); [[P(s.distal), L("muscle end", "extremo del músculo")], [P(s.ins), L("bone end", "extremo del hueso")]].forEach(([q, t]) => { c.strokeStyle = "#ffc75d"; c.lineWidth = 6; c.beginPath(); c.arc(q[0], q[1], 22, 0, 7); c.stroke(); c.font = "700 28px system-ui"; c.fillStyle = "#ffc75d"; c.fillText(t, q[0] + 30, q[1] + 8); }); }; view.draw(); });
  const eqB = mk(L("Compare bone lengths", "Comparar longitudes de los huesos"), () => { view.overlay = view.overlay ? null : (c) => { const e = VIEW.pivot; [[wristAt(A_MIN), "#ffffff", 12], [wristAt(view.angle), "#ffc75d", Math.round(view.angle)]].forEach(([w, col, a]) => { c.strokeStyle = col; c.lineWidth = 8; c.setLineDash([16, 10]); c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(w[0], w[1]); c.stroke(); c.setLineDash([]); c.fillStyle = col; c.font = "700 28px system-ui"; c.fillText(a + "°: " + Math.round(forearmLen(a)) + " px", (e[0] + w[0]) / 2 + 20, (e[1] + w[1]) / 2 + 10); }); }; view.draw(); });
  const lay = h("fieldset", "bm-row"); lay.append(h("legend", "", L("Show layers:", "Capas visibles:")));
  [["humerus", L("Upper arm", "Brazo")], ["forearm", L("Forearm", "Antebrazo")], ["ligament", L("Ligament", "Ligamento")], ["tendon", L("Tendon", "Tendón")], ["biceps", L("Biceps", "Bíceps")]].forEach(([k, t]) => { const l = h("label", "bm-chip"); const c = h("input"); c.type = "checkbox"; c.checked = true; c.addEventListener("change", () => view.setLayer(k, c.checked)); l.append(c, " " + t); lay.append(l); });
  lab.append(lay);
  let ghOn = false;
  function upGhost() { const hs = S.hist; view.ghost = ghOn ? (hs.length > 1 ? hs[hs.length - 2] : null) : null; view.draw(); }
  function step(d) { view.stop(); view.set(view.angle + d); }
  let settle = null;
  function onAngle(a) {
    slider.value = Math.round(a); tiles.ang.textContent = Math.round(a) + "°"; tiles.gap.textContent = pct(a).toFixed(0) + "%"; tiles.bic.textContent = bicepsPct(a).toFixed(0) + "%"; tiles.fore.textContent = (forearmLen(a) / forearmLen(A_MIN) * 100).toFixed(0) + "% (same)";
    clearTimeout(settle); settle = setTimeout(() => { const hs = S.hist; if (Math.abs(hs[hs.length - 1] - a) > 2) { hs.push(Math.round(a)); if (hs.length > 6) hs.shift(); sim.saveState(); upGhost(); } }, 500);
  }
  slider.addEventListener("input", () => { view.stop(); view.set(Number(slider.value)); });
  onAngle(A_MIN);
  /* prediction gate (about the muscle) */
  function lock(on) { locked = on; view.locked = on; slider.disabled = on; ctl.querySelectorAll("button").forEach((b) => (b.disabled = on)); lay.disabled = on; view.draw(); }
  if (!S.pred) {
    lock(true);
    gate.append(h("p", "bm-ask__q", L("Before you move anything: when the elbow bends, the BICEPS muscle will…", "Antes de mover nada: cuando el codo se dobla, el MÚSCULO BÍCEPS…")));
    const o = h("div", "bm-ask__opts");
    [["shorter", L("get shorter", "se acorta")], ["longer", L("get longer", "se alarga")], ["same", L("stay the same length", "queda igual de largo")]].forEach(([k, t]) => o.append(btn(t, "bm-opt", () => { S.pred = k; sim.saveState(); sim.recordTrial({ station: L("Elbow", "Codo"), task: L("Predicted biceps", "Predijo el bíceps"), setting: t, result: L("Recorded", "Registrado") }); gate.remove(); lock(false); sim.toast(L("Prediction saved. Now test it: bend the elbow!", "Predicción guardada. Ahora compruébala: ¡dobla el codo!"), "info"); })));
    gate.append(o);
  } else gate.remove();
  /* three poses to save */
  const poses = h("div", "bm-panel"); poses.style.marginTop = "1rem"; lab.append(poses);
  poses.append(h("h4", "bm-title", L("Save three poses", "Guarda tres poses")), h("p", "", L("Move to each angle, then press Save. (Tap Go if you want help getting exactly there.)", "Ve a cada ángulo y pulsa Guardar. (Toca Ir si quieres ayuda para llegar justo ahí.)")));
  const poseNote = h("div", "bm-note"); poseNote.setAttribute("role", "status"); const tb = h("table", "bm-tbl");
  tb.innerHTML = `<thead><tr><th>${L("Angle", "Ángulo")}</th><th>${L("Wrist ↔ shoulder", "Muñeca ↔ hombro")}</th><th>${L("Biceps length", "Longitud del bíceps")}</th><th>${L("Forearm bones", "Huesos del antebrazo")}</th></tr></thead><tbody></tbody>`;
  const tbody = tb.querySelector("tbody"), prow = h("div", "bm-row");
  [12, 60, 108].forEach((t) => { const g = btn(L(`Go to ${t}°`, `Ir a ${t}°`), "btn btn--ghost", () => { view.stop(); view.set(t); }); const s = btn(L(`Save ${t}°`, `Guardar ${t}°`), "btn btn--signal", () => save(t)); s.dataset.t = t; prow.append(g, s); });
  poses.append(prow, poseNote, tb, h("div", ""));
  const after = poses.lastChild;
  function paintTable() { tbody.innerHTML = ""; [12, 60, 108].forEach((t) => { const r = S.saved[t]; if (!r) return; tbody.innerHTML += `<tr><td>${t}°</td><td>${r.gap}%</td><td>${r.bic}%</td><td>${r.fore}%</td></tr>`; }); prow.querySelectorAll("[data-t]").forEach((b) => { if (S.saved[b.dataset.t]) { b.disabled = true; b.textContent = L("Saved ✓", "Guardado ✓"); } }); }
  function save(t) {
    if (locked) { shake(poses); poseNote.className = "bm-note bad"; poseNote.textContent = L("Make your prediction first.", "Primero haz tu predicción."); return; }
    if (Math.abs(view.angle - t) > 1.5) { shake(poses); poseNote.className = "bm-note bad"; poseNote.textContent = L(`You are at ${Math.round(view.angle)}°. Move to ${t}° first: press "Go to ${t}°".`, `Estás en ${Math.round(view.angle)}°. Ve primero a ${t}°: pulsa "Ir a ${t}°".`); return; }
    const a = t; S.saved[t] = { gap: pct(a).toFixed(1), bic: bicepsPct(a).toFixed(1), fore: (forearmLen(a) / forearmLen(A_MIN) * 100).toFixed(1) }; sim.saveState();
    sim.recordTrial({ station: L("Elbow", "Codo"), task: L("Saved pose", "Pose guardada"), setting: t + "°", result: L(`gap ${S.saved[t].gap}%, biceps ${S.saved[t].bic}%, bones ${S.saved[t].fore}%`, `distancia ${S.saved[t].gap}%, bíceps ${S.saved[t].bic}%, huesos ${S.saved[t].fore}%`) });
    poseNote.className = "bm-note good"; poseNote.textContent = L(`Saved ${t}°.`, `Guardado ${t}°.`); burst(poses, 50, 20); paintTable();
    sim.setScienceMethod({ variables: L("Independent: the elbow angle (12°, 60°, 108°). Dependent: wrist-to-shoulder distance and biceps length (as % of the starting value). Controlled: the bone lengths, the camera view and the single-muscle model.", "Independiente: el ángulo del codo (12°, 60°, 108°). Dependiente: la distancia muñeca-hombro y la longitud del bíceps (% del valor inicial). Controladas: la longitud de los huesos, la vista y el modelo de un solo músculo."), results: [12, 60, 108].filter((k) => S.saved[k]).map((k) => `${k}°: ${S.saved[k].gap}%`).join("; ") });
    if ([12, 60, 108].every((k) => S.saved[k])) { award("s3a"); compare(); }
  }
  function compare() {
    after.innerHTML = ""; const g1 = h("div", ""), g2 = h("div", ""); after.append(g1, g2);
    ask(g1, { q: L("Compare your saved poses. What happened to the wrist ↔ shoulder distance as the elbow bent from 12° to 108°?", "Compara tus poses guardadas. ¿Qué pasó con la distancia muñeca ↔ hombro cuando el codo pasó de 12° a 108°?"), hint: L("Look at the percentage column in your table.", "Mira la columna de porcentajes de tu tabla."), reason: L("It got smaller: the wrist moved closer to the shoulder.", "Se hizo menor: la muñeca se acercó al hombro."),
      options: [{ t: L("It got smaller: the wrist came closer to the shoulder", "Se hizo menor: la muñeca se acercó al hombro"), ok: true }, { t: L("It got bigger: the wrist moved further from the shoulder", "Se hizo mayor: la muñeca se alejó del hombro") }, { t: L("It stayed the same: the wrist did not really move at all", "Quedó igual: la muñeca no se movió realmente") }],
      onDone: () => ask(g2, { q: L("A classmate says: 'The radius gets shorter when the elbow bends.' Which statement tests that claim?", "Un compañero dice: 'El radio se acorta cuando el codo se dobla'. ¿Qué afirmación pone a prueba eso?"), hint: L("Use the Compare bone lengths button.", "Usa el botón Comparar longitudes."), reason: L("Right: the forearm bone length stayed 100%. The bones are rigid; the distance changes because the forearm ROTATES at the elbow joint.", "Correcto: el largo del hueso del antebrazo siguió en 100 %. Los huesos son rígidos; la distancia cambia porque el antebrazo GIRA en la articulación del codo."),
        options: [{ t: L("The forearm bone length stayed 100% in every pose, so it did not shrink", "El largo del hueso del antebrazo se mantuvo en 100 % en toda pose, así que no se acortó"), ok: true }, { t: L("The wrist got closer, so the forearm bone must have shortened", "La muñeca se acercó, así que el hueso del antebrazo debe haberse acortado"), on: () => { view.overlay = null; eqB.click(); sim.toast(L("Look: both dashed lines are the same length.", "Mira: las dos líneas discontinuas miden lo mismo."), "info"); }, why: L("Look at the overlay: both dashed lines are equally long.", "Mira la superposición: ambas líneas discontinuas miden lo mismo.") }, { t: L("Bones shrink when a muscle pulls on them hard enough", "Los huesos se encogen cuando un músculo tira de ellos con fuerza"), why: L("Bones are rigid; check the forearm column.", "Los huesos son rígidos; mira la columna del antebrazo.") }],
        onDone: () => { S.qb = true; sim.saveState(); award("s3b"); finish(2); } }) });
  }
  paintTable(); if ([12, 60, 108].every((k) => S.saved[k])) { compare(); }
  view.canvas.addEventListener("pointerdown", () => { if (locked) { poseNote.className = "bm-note bad"; poseNote.textContent = L("Make your prediction first, then you can drag.", "Haz primero tu predicción y luego podrás arrastrar."); } });
}

/* =====================================================================
   STATION 4 - CONNECTORS (tendon or ligament?)
   ===================================================================== */
function station4(p, ctx) {
  const { sim, award, finish } = ctx; const S = (sim.state.s4 = sim.state.s4 || { traced: false, links: {}, insp: {}, ok: false, cls: false });
  p.append(h("h3", "bm-title", L("4 · Connectors: tendon or ligament?", "4 · Conectores: ¿tendón o ligamento?")));
  p.append(h("p", "bm-task", L("Bones, muscles and joints are held together by two kinds of strong strip. Can you tell which is which from what is at each end?", "Huesos, músculos y articulaciones se unen con dos tipos de tiras fuertes. ¿Sabes cuál es cuál según lo que hay en cada extremo?")));
  p.append(wordRow(sim, ["muscle", "tendon", "ligament"], L("Connector words:", "Palabras de conectores:")));
  const view = elbowView({}); view.handle = false; view.set(60, true); view.canvas.style.cursor = "default"; view.draw(); view.node.style.marginTop = ".6rem"; p.append(view.node);
  const note = h("div", "bm-note"); note.setAttribute("role", "status"); p.append(note);
  const stepsHost = h("div", ""); p.append(stepsHost);
  const ctrl = h("div", "bm-row"); p.append(ctrl);
  /* Part A: hide and trace */
  const A = h("div", "bm-panel"); A.style.marginTop = ".8rem"; stepsHost.append(A);
  A.append(h("h4", "bm-title", L("A · Hide and trace", "A · Oculta y sigue")));
  A.append(h("p", "", L("Press Hide to switch off the biceps and the blue strip. (Hiding only changes what you can see; nothing is removed.) Then tap the band that still joins two bones.", "Pulsa Ocultar para quitar de la vista el bíceps y la tira azul. (Ocultar solo cambia lo que ves; no se quita nada.) Luego toca la banda que aún une dos huesos.")));
  const hideB = btn(L("Hide biceps and blue strip", "Ocultar bíceps y tira azul"), "btn btn--signal", () => { const hide = view.layers.biceps; view.setLayer("biceps", !hide); view.setLayer("tendon", !hide); hideB.textContent = hide ? L("Show them again", "Mostrarlos otra vez") : L("Hide biceps and blue strip", "Ocultar bíceps y tira azul"); });
  A.append(hideB); const qA = h("div", ""); A.append(qA);
  view.canvas.addEventListener("click", (e) => {
    if (S.traced || view.layers.biceps) { if (!S.traced) { shake(view.node); note.className = "bm-note bad"; note.textContent = L("First press Hide to switch off the biceps and blue strip.", "Primero pulsa Ocultar para quitar el bíceps y la tira azul."); } return; }
    const pt = view.toCanvas(e), s = sockets(view.angle);
    if (view.hitSegment(pt, s.humerus, s.ulna, 34)) {
      S.traced = true; sim.saveState(); ring = [s.humerus, s.ulna]; view.draw();
      note.className = "bm-note good"; note.textContent = L("Found it! One end touches the humerus, the other end touches the ulna. Both ends are BONE.", "¡Lo encontraste! Un extremo toca el húmero y el otro toca el cúbito. Los dos extremos son HUESO."); burst(view.node, 50, 60, "#caa5ff");
      ask(qA, { q: L("A band with bone at BOTH ends is called a…", "Una banda con hueso en AMBOS extremos se llama…"), hint: L("Links bone to bone.", "Liga hueso con hueso."), reason: L("A ligament: it joins bone to bone and keeps the joint steady.", "Un ligamento: une hueso con hueso y mantiene firme la articulación."),
        options: [{ t: L("Ligament", "Ligamento"), ok: true }, { t: L("Tendon", "Tendón") }, { t: L("Muscle", "Músculo") }], onDone: () => { stamp(sim, "ligament"); award("s4b"); startBuild(); } });
    } else { shake(view.node); note.className = "bm-note bad"; note.textContent = L("That is not the band. Look for the one that crosses the elbow joint between the two bones.", "Esa no es la banda. Busca la que cruza la articulación del codo entre los dos huesos."); }
  });
  if (S.traced) { A.append(h("p", "bm-note good", L("Done: you found the ligament.", "Hecho: encontraste el ligamento."))); }
  /* Part B: build */
  const B = h("div", "bm-panel"); B.style.marginTop = ".8rem"; B.style.display = "none"; stepsHost.append(B);
  function startBuild() { ring = null; B.style.display = ""; view.layers.biceps = 1; view.layers.tendon = 0; view.layers.ligament = 0; view.handle = false; view.set(A_MIN, true); note.className = "bm-note"; note.textContent = L("Part B: the two strips have been taken off the model. Fit them back where they belong.", "Parte B: se quitaron las dos tiras del modelo. Vuelve a colocarlas donde corresponden."); view.draw(); B.scrollIntoView && B.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "nearest" }); }
  B.append(h("h4", "bm-title", L("B · Build the connectors", "B · Construye los conectores")));
  B.append(h("p", "", L("Two loose strips need fitting. Pick a strip, tap one end-point, then tap the other. Then inspect both ends before the lift test.", "Hay dos tiras sueltas por colocar. Elige una tira, toca un punto de unión y luego el otro. Después inspecciona los dos extremos antes de la prueba de levantamiento.")));
  const SOCK = { biceps: L("Biceps muscle", "Músculo bíceps"), radius: L("Radius bone", "Hueso radio"), humerus: L("Humerus bone", "Hueso húmero"), ulna: L("Ulna bone", "Hueso cúbito") };
  const TYPE = { biceps: L("muscle", "músculo"), radius: L("bone", "hueso"), humerus: L("bone", "hueso"), ulna: L("bone", "hueso") };
  const STRIP = { narrow: { t: L("Narrow strip", "Tira estrecha"), w: 10, col: "#64ebff", ok: ["biceps", "radius"] }, wide: { t: L("Wide band", "Banda ancha"), w: 22, col: "#caa5ff", ok: ["humerus", "ulna"] } };
  let sel = null, first = null, built = false, ring = null;
  const tray = h("div", "bm-spots"), inspHost = h("div", ""), repairHost = h("div", "bm-row");
  Object.entries(STRIP).forEach(([k, v]) => { const b = btn(`${v.t} (${k === "narrow" ? "▬" : "▰▰"})`, "bm-chip", () => { sel = k; first = null; tray.querySelectorAll(".bm-chip").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); note.className = "bm-note"; note.textContent = L(`${v.t} picked. Tap its first end-point.`, `${v.t} elegida. Toca su primer punto de unión.`); }); b.dataset.k = k; tray.append(b); });
  const spots = h("div", "bm-spots");
  Object.keys(SOCK).forEach((k) => spots.append(btn(SOCK[k], "btn btn--ghost", () => tap(k))));
  B.append(tray, spots, inspHost, repairHost);
  function tap(k) {
    if (built) return; if (!sel) { shake(tray); note.className = "bm-note bad"; note.textContent = L("Pick a strip first.", "Primero elige una tira."); return; }
    if (!first) { first = k; note.textContent = L(`${SOCK[k]} chosen. Now tap the other end-point.`, `${SOCK[k]} elegido. Ahora toca el otro punto de unión.`); return; }
    if (first === k) { shake(spots); return; }
    S.links[sel] = [first, k]; delete S.insp[sel]; first = null; sim.saveState(); paintLinks(); view.draw();
    note.className = "bm-note"; note.textContent = L("Strip placed. Press Inspect to see what its ends touch.", "Tira colocada. Pulsa Inspeccionar para ver qué tocan sus extremos.");
  }
  view.overlay = (c) => {
    const s = sockets(view.angle), P = (a) => s[a];
    if (!built) Object.entries(S.links).forEach(([k, [a, b]]) => { c.strokeStyle = STRIP[k].col; c.lineWidth = STRIP[k].w; c.lineCap = "round"; c.beginPath(); c.moveTo(...P(a)); c.lineTo(...P(b)); c.stroke(); c.fillStyle = "#fff"; c.font = "700 26px system-ui"; c.fillText(STRIP[k].t, (P(a)[0] + P(b)[0]) / 2 + 14, (P(a)[1] + P(b)[1]) / 2); });
    if (ring) ring.forEach((q) => { c.strokeStyle = "#ffc75d"; c.lineWidth = 8; c.beginPath(); c.arc(q[0], q[1], 28, 0, 7); c.stroke(); });
    if (!built && B.style.display !== "none") Object.keys(SOCK).forEach((k, i) => { c.strokeStyle = "#ffc75d"; c.lineWidth = 5; c.beginPath(); c.arc(P(k)[0], P(k)[1], 20, 0, 7); c.stroke(); });
  };
  function paintLinks() {
    inspHost.innerHTML = ""; repairHost.innerHTML = "";
    Object.entries(S.links).forEach(([k, [a, b]]) => {
      const ib = btn(L(`Inspect ${STRIP[k].t}`, `Inspeccionar ${STRIP[k].t}`), "btn btn--ghost", () => {
        S.insp[k] = true; sim.saveState(); const good = [a, b].every((x) => STRIP[k].ok.includes(x)) && a !== b;
        note.className = "bm-note" + (good ? " good" : " bad");
        note.textContent = L(`${STRIP[k].t}: one end touches the ${SOCK[a]} (${TYPE[a]}), the other end touches the ${SOCK[b]} (${TYPE[b]}).`, `${STRIP[k].t}: un extremo toca ${SOCK[a]} (${TYPE[a]}) y el otro toca ${SOCK[b]} (${TYPE[b]}).`) + (good ? "" : " " + L("Does that look right for this strip? You can repair just this one.", "¿Te parece correcto para esta tira? Puedes reparar solo esta."));
        if (!good) { const rb = btn(L(`Repair ${STRIP[k].t}`, `Reparar ${STRIP[k].t}`), "btn btn--signal", () => { delete S.links[k]; delete S.insp[k]; sim.saveState(); paintLinks(); view.draw(); note.className = "bm-note"; note.textContent = L("Link removed. Place it again.", "Unión quitada. Colócala de nuevo."); }); repairHost.append(rb); }
        paintTest();
      });
      inspHost.append(ib);
    });
    paintTest();
  }
  const testB = btn(L("Test the lift ▶", "Probar el levantamiento ▶"), "btn btn--signal", () => lift()); testB.disabled = true; ctrl.append(testB);
  function paintTest() { const both = S.links.narrow && S.links.wide && S.insp.narrow && S.insp.wide; testB.disabled = !both || built; }
  function lift() {
    const okN = STRIP.narrow.ok.every((x) => S.links.narrow.includes(x)), okW = STRIP.wide.ok.every((x) => S.links.wide.includes(x));
    sim.recordTrial({ station: L("Connect", "Conectar"), task: L("Lift test", "Prueba de levantamiento"), setting: `${S.links.narrow.join("-")} / ${S.links.wide.join("-")}`, result: okN && okW ? L("Arm moves", "El brazo se mueve") : L("Not active", "No se activa") });
    if (!(okN && okW)) { shake(view.node); note.className = "bm-note bad"; note.textContent = L("The arm will not move: a strip is joining the wrong things. The narrow strip must carry a muscle's pull to a bone. The wide band must hold two bones together. Inspect each strip and repair the wrong one.", "El brazo no se mueve: una tira une cosas equivocadas. La tira estrecha debe llevar la fuerza de un músculo a un hueso. La banda ancha debe mantener unidos dos huesos. Inspecciona cada tira y repara la equivocada."); return; }
    built = true; testB.disabled = true; S.ok = true; sim.saveState(); view.layers.biceps = 1; view.layers.tendon = 1; view.layers.ligament = 1; view.set(A_MIN, true);
    view.play(A_MAX, 30, () => view.play(A_MIN, 30, () => {}));
    note.className = "bm-note good"; note.textContent = L("It works! The biceps shortens, pulls the narrow strip, and the strip pulls the radius. The wide band keeps the elbow steady.", "¡Funciona! El bíceps se acorta, tira de la tira estrecha y esta tira del radio. La banda ancha mantiene firme el codo.");
    stamp(sim, "tendon"); stamp(sim, "ligament"); award("s4a"); burst(view.node, 50, 40, "#64ebff");
    const reveal = h("div", "bm-row"); reveal.append(wordCard(sim, "tendon"), wordCard(sim, "ligament")); reveal.style.alignItems = "stretch"; B.append(reveal); challenge();
  }
  /* Part C: optional disconnect */
  const C = h("div", "bm-panel"); C.style.marginTop = ".8rem"; stepsHost.append(C);
  function challenge() {
    C.innerHTML = ""; C.append(h("h4", "bm-title", L("C · Challenge: cut the narrow strip", "C · Reto: corta la tira estrecha")));
    C.append(h("p", "", L("In this one-muscle model, what happens if the narrow strip comes loose from the radius? Make a prediction, then test it.", "En este modelo de un solo músculo, ¿qué pasa si la tira estrecha se suelta del radio? Haz una predicción y compruébalo.")));
    const q = h("div", ""); C.append(q); const go = btn(L("Try the lift with the strip loose", "Probar con la tira suelta"), "btn", () => { view.disconnect = true; view.set(A_MIN, true); view.play(A_MAX, 30, () => { note.className = "bm-note"; note.textContent = L("The biceps shortened, but its pull no longer reached the radius, so the forearm did not rise. (In real life other muscles also help bend an elbow.)", "El bíceps se acortó, pero su fuerza ya no llegó al radio, así que el antebrazo no subió. (En la vida real otros músculos también ayudan a doblar el codo.)"); setTimeout(() => { view.disconnect = false; view.set(A_MIN, true); }, 1800); }); }); C.append(go);
    go.disabled = true;
    ask(q, { q: L("Predict: if the narrow strip comes loose from the radius, the forearm will…", "Predice: si la tira estrecha se suelta del radio, el antebrazo…"), hint: L("Think about what the strip passes on to the bone.", "Piensa en lo que la tira transmite al hueso."), reason: L("Right: the muscle still shortens, but without the strip its pull cannot reach the radius.", "Correcto: el músculo se sigue acortando, pero sin la tira su fuerza no llega al radio."), options: [{ t: L("stay down, because the muscle's pull no longer reaches the bone", "se queda abajo, porque la fuerza del músculo ya no llega al hueso"), ok: true }, { t: L("still rise, because the muscle still shortens a little bit anyway", "sube igual, porque el músculo se sigue acortando un poco igualmente"), }, { t: L("rise even higher, because there is less in the way of the pull", "sube aún más, porque hay menos cosas en medio del camino")}], onDone: () => { go.disabled = false; } });
  }
  paintLinks();
  if (S.traced) { startBuild(); }
  if (S.ok) { built = true; view.layers.tendon = 1; view.layers.ligament = 1; view.layers.biceps = 1; challenge(); testB.disabled = true; note.className = "bm-note good"; note.textContent = L("The connectors work: a tendon (muscle to bone) and a ligament (bone to bone).", "Los conectores funcionan: un tendón (músculo con hueso) y un ligamento (hueso con hueso)."); view.draw(); }
  if (S.traced && !sim.state.pts.s4b) { ask(qA, { q: L("A band with bone at BOTH ends is called a…", "Una banda con hueso en AMBOS extremos se llama…"), hint: L("Links bone to bone.", "Liga hueso con hueso."), reason: L("A ligament.", "Un ligamento."), options: [{ t: L("Ligament", "Ligamento"), ok: true }, { t: L("Tendon", "Tendón") }, { t: L("Muscle", "Músculo") }], onDone: () => { stamp(sim, "ligament"); award("s4b"); } }); }
  /* station completion is evaluated by caller */
}

/* =====================================================================
   STATION 5 - NEW CASE: the heel raise (transfer, colour cues removed)
   ===================================================================== */
function station5(p, ctx) {
  const { sim, award, finish } = ctx; const S = (sim.state.s5 = sim.state.s5 || { ok: false, qa: false });
  p.append(h("h3", "bm-title", L("5 · New case: the heel raise", "5 · Caso nuevo: levantar el talón")));
  p.append(h("p", "bm-task", L("Stand on tiptoe: your heel rises. A drawing of a lower leg is missing its link. No colour clues this time: decide using what is at each end.", "Ponte de puntillas: el talón sube. Falta la unión en un dibujo de la parte baja de la pierna. Esta vez no hay pistas de color: decide según lo que hay en cada extremo.")));
  const wrap = h("div", "bm-calf"); p.append(wrap);
  wrap.innerHTML = `<svg viewBox="0 0 400 440" role="img" aria-label="${L("Side view of a lower leg: shin bone, calf muscle, heel bone and foot", "Vista lateral de una pierna: tibia, músculo de la pantorrilla, hueso del talón y pie")}">
   <rect x="0" y="400" width="400" height="40" fill="#0a1b2c"/>
   <g id="calf-leg">
    <rect id="p-tibia" class="part" tabindex="0" role="button" aria-label="${L("Shin bone", "Tibia")}" x="170" y="16" width="44" height="260" rx="22" fill="#f3e3c0" stroke="#fff" stroke-width="3"/>
    <text x="236" y="70" fill="#fff" font-size="22" font-weight="700">${L("Shin bone", "Tibia")}</text>
    <g id="calf-mus"><path id="p-calf" class="part" tabindex="0" role="button" aria-label="${L("Calf muscle", "Músculo de la pantorrilla")}" d="M96 100C90 150 100 200 140 236L160 236C176 190 178 140 170 90C150 84 110 86 96 100Z" fill="#9aa9b5" stroke="#fff" stroke-width="3"/></g>
    <text x="14" y="150" fill="#fff" font-size="22" font-weight="700">${L("Calf muscle", "Pantorrilla")}</text>
    <g id="calf-foot" style="transform-box:view-box;transform-origin:320px 380px;transition:transform 1.1s ease-in-out">
     <path id="p-foot" class="part" tabindex="0" role="button" aria-label="${L("Front of the foot", "Parte delantera del pie")}" d="M170 330 L330 350 Q352 358 340 384 L120 384 Q100 380 110 352Z" fill="#f3e3c0" stroke="#fff" stroke-width="3"/>
     <ellipse id="p-heel" class="part" tabindex="0" role="button" aria-label="${L("Heel bone", "Hueso del talón")}" cx="132" cy="352" rx="34" ry="30" fill="#e6cf9d" stroke="#fff" stroke-width="4"/>
     <text x="40" y="420" fill="#fff" font-size="22" font-weight="700">${L("Heel bone", "Hueso del talón")}</text>
     <path id="calf-link" d="" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" visibility="hidden"/>
    </g>
    <path id="calf-link2" d="M130 236L132 322" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-dasharray="2 14" visibility="hidden"/>
   </g></svg>`;
  const svg = wrap.querySelector("svg"), foot = svg.querySelector("#calf-foot"), link2 = svg.querySelector("#calf-link2"), calf = svg.querySelector("#calf-mus");
  const note = h("div", "bm-note"); note.setAttribute("role", "status"); p.append(note);
  const spots = h("div", "bm-spots"); p.append(spots); const qh = h("div", ""); p.append(qh);
  let sel = [];
  const parts = { calf: L("Calf muscle", "Pantorrilla"), heel: L("Heel bone", "Hueso del talón"), tibia: L("Shin bone", "Tibia"), foot: L("Front of foot", "Parte delantera del pie") };
  const ids = { "p-calf": "calf", "p-heel": "heel", "p-tibia": "tibia", "p-foot": "foot" };
  function pick(k) {
    if (S.ok) return; if (sel.includes(k)) sel = sel.filter((x) => x !== k); else sel.push(k); if (sel.length > 2) sel.shift();
    spots.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(sel.includes(b.dataset.k))));
    Object.entries(ids).forEach(([pid, kk]) => svg.querySelector("#" + pid).setAttribute("stroke", sel.includes(kk) ? "#ffc75d" : "#fff"));
    if (sel.length === 2) chooseTissue(); else note.textContent = L("Tap a second part to build a link between the two.", "Toca una segunda parte para unir las dos.");
  }
  Object.entries(parts).forEach(([k, t]) => { const b = btn(t, "bm-chip", () => pick(k)); b.dataset.k = k; b.setAttribute("aria-pressed", "false"); spots.append(b); });
  Object.entries(ids).forEach(([pid, k]) => { const el = svg.querySelector("#" + pid); el.addEventListener("click", () => pick(k)); el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(k); } }); });
  function chooseTissue() {
    const need = sel.includes("calf") && sel.includes("heel");
    qh.innerHTML = "";
    const types = { calf: L("muscle", "músculo"), heel: L("bone", "hueso"), tibia: L("bone", "hueso"), foot: L("bone", "hueso") };
    note.className = "bm-note"; note.textContent = L(`You are linking the ${parts[sel[0]]} (${types[sel[0]]}) and the ${parts[sel[1]]} (${types[sel[1]]}). What kind of strip joins ${types[sel[0]]} to ${types[sel[1]]}?`, `Unes ${parts[sel[0]]} (${types[sel[0]]}) y ${parts[sel[1]]} (${types[sel[1]]}). ¿Qué tipo de tira une ${types[sel[0]]} con ${types[sel[1]]}?`);
    const mix = types[sel[0]] === types[sel[1]];
    const row = h("div", "bm-row");
    [["tendon", L("Tendon: joins muscle to bone", "Tendón: une músculo con hueso")], ["ligament", L("Ligament: joins bone to bone", "Ligamento: une hueso con hueso")]].forEach(([k, t]) => row.append(btn(t, "btn btn--ghost", () => {
      const correctKind = mix ? "ligament" : "tendon"; const goodKind = k === correctKind;
      sim.recordTrial({ station: L("Heel", "Talón"), task: L(`Link ${parts[sel[0]]} + ${parts[sel[1]]}`, `Unir ${parts[sel[0]]} + ${parts[sel[1]]}`), setting: k === "tendon" ? L("Tendon", "Tendón") : L("Ligament", "Ligamento"), result: need && goodKind ? L("Heel rises", "El talón sube") : L("Not the lifting link", "No es la unión que levanta") });
      if (!goodKind) { shake(row); note.className = "bm-note bad"; note.textContent = L(`Look at the two ends again: ${types[sel[0]]} and ${types[sel[1]]}. ${mix ? "Both ends are bone." : "One end is muscle."}`, `Mira otra vez los dos extremos: ${types[sel[0]]} y ${types[sel[1]]}. ${mix ? "Los dos extremos son hueso." : "Un extremo es músculo."}`); return; }
      if (!need) { note.className = "bm-note"; note.textContent = L("A good link, but it will not lift the heel. To raise the heel, which muscle must pull on which bone?", "Una buena unión, pero no levanta el talón. Para subir el talón, ¿qué músculo debe tirar de qué hueso?"); sel = []; spots.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", "false")); Object.keys(ids).forEach((pid) => svg.querySelector("#" + pid).setAttribute("stroke", "#fff")); return; }
      S.ok = true; sim.saveState(); qh.innerHTML = ""; link2.setAttribute("visibility", "visible"); link2.removeAttribute("stroke-dasharray"); link2.setAttribute("stroke", "#fff");
      if (!reduced()) { foot.style.transform = "rotate(16deg)"; calf.style.transition = "transform 1.1s"; calf.style.transformOrigin = "130px 90px"; calf.style.transform = "scaleY(.82)"; setTimeout(() => link2.setAttribute("d", "M132 212L146 284"), 1150); } else { foot.style.transform = "rotate(16deg)"; calf.style.transform = "scaleY(.82)"; calf.style.transformOrigin = "130px 90px"; link2.setAttribute("d", "M132 212L146 284"); }
      note.className = "bm-note good"; note.textContent = L("The heel rises! The calf muscle shortens and pulls on the heel bone through its tendon: the Achilles tendon.", "¡El talón sube! El músculo de la pantorrilla se acorta y tira del hueso del talón a través de su tendón: el tendón de Aquiles."); stamp(sim, "tendon"); award("s5a"); burst(wrap, 40, 60, "#ffc75d"); explain();
    })));
    qh.append(row);
  }
  function explain() {
    ask(qh, { q: L("Why is the strip between the calf muscle and the heel bone called a TENDON?", "¿Por qué la tira entre el músculo de la pantorrilla y el hueso del talón se llama TENDÓN?"), hint: L("Name what is at each end.", "Nombra lo que hay en cada extremo."), reason: L("It joins a muscle (calf) to a bone (heel) and passes the muscle's pull to the bone.", "Une un músculo (pantorrilla) con un hueso (talón) y pasa la fuerza del músculo al hueso."),
      options: [{ t: L("It joins a muscle at one end to a bone at the other end", "Une un músculo en un extremo con un hueso en el otro"), ok: true }, { t: L("It joins two bones together to keep the ankle steady", "Une dos huesos entre sí para mantener firme el tobillo"), why: L("That describes a ligament. Check what is at each end.", "Eso describe un ligamento. Revisa qué hay en cada extremo.") }, { t: L("It is at the back of the leg, and back-of-leg strips are tendons", "Está en la parte trasera de la pierna, y las tiras de atrás son tendones"), why: L("Where it is does not decide its name; what it joins does.", "Dónde está no decide su nombre; lo que une sí.") }],
      onDone: () => { S.qa = true; sim.saveState(); award("s5b"); finish(4); } });
  }
  if (S.ok) { foot.style.transition = "none"; foot.style.transform = "rotate(16deg)"; calf.style.transform = "scaleY(.82)"; calf.style.transformOrigin = "130px 90px"; link2.setAttribute("visibility", "visible"); link2.removeAttribute("stroke-dasharray"); link2.setAttribute("d", "M132 212L146 284"); note.className = "bm-note good"; note.textContent = L("The heel is raised by the tendon.", "El talón se levanta por el tendón."); if (!S.qa) explain(); }
}

export const STATIONS = [
  { id: "s1", name: () => L("Stand Up", "De pie"), build: station1, pts: ["s1a", "s1b"] },
  { id: "s2", name: () => L("Guard Duty", "Guardia"), build: station2, pts: ["s2a", "s2b", "s2c"] },
  { id: "s3", name: () => L("Elbow Lab", "Laboratorio del codo"), build: station3, pts: ["s3a", "s3b"] },
  { id: "s4", name: () => L("Connectors", "Conectores"), build: station4, pts: ["s4a", "s4b"] },
  { id: "s5", name: () => L("New Case", "Caso nuevo"), build: station5, pts: ["s5a", "s5b"] },
];
