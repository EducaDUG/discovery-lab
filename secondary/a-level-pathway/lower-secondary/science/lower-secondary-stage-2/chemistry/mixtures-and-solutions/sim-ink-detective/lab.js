/* Ink Detective: set up a fair chromatogram, measure the spots, and name the pen that wrote the note.
   Bonus: Spot Stop. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, sfx, reduced, glassMat, photoNotes, creditsHTML, miniGame } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";
import { drawPaper, DYES } from "../sim-ink-racer/lab.js?v=1";
import { INKS } from "../sim-ink-racer/lab.js?v=1";

/* the four suspects' pens share the racer's dye physics; the note matches the librarian's */
Object.assign(INKS, {
  s1: { name: () => L("Chef's pen", "Bolígrafo del cocinero"), dyes: ["pink", "blue"] },
  s2: { name: () => L("Coach's pen", "Bolígrafo del entrenador"), dyes: ["yellow", "blue", "red"] },
  s3: { name: () => L("Librarian's pen", "Bolígrafo del bibliotecario"), dyes: ["yellow", "pink", "blue"] },
  s4: { name: () => L("Gardener's pen", "Bolígrafo del jardinero"), dyes: ["yellow", "red"] },
  note: { name: () => L("The note", "La nota"), dyes: ["yellow", "pink", "blue"] },
});
const SUSPECTS = ["s1", "s2", "s3", "s4"];
export function orient(host) {
  host.innerHTML = `<svg viewBox="0 0 320 150" style="width:100%;height:auto" role="img" aria-label="${L("Solvent climbs paper and separates dyes", "El disolvente sube por el papel y separa los colorantes")}">
  <rect x="100" y="12" width="120" height="120" fill="#fbf7ee" stroke="currentColor" stroke-width="2"/><rect x="86" y="120" width="148" height="24" fill="#3d9be9" opacity=".45"/>
  <path d="M108 108h104" stroke="#888" stroke-width="2"/><circle cx="135" cy="76" r="8" fill="#2f7bff"/><circle cx="135" cy="42" r="8" fill="#ffd21f"/><circle cx="135" cy="60" r="8" fill="#ff4f9a"/><circle cx="188" cy="76" r="8" fill="#2f7bff"/>
  <g font-size="11" font-weight="800" fill="currentColor"><text x="226" y="112">${L("start line", "línea de salida")}</text><text x="6" y="137">${L("solvent", "disolvente")}</text><text x="6" y="60">${L("dyes", "colorantes")}</text></g></svg>`;
}
export function observation(host, sim) {
  photoNotes(host, sim, [
    { id: "chroma", src: "photos/chroma.jpg", alt: L("Black ink separated on paper", "Tinta negra separada en papel"), note: L("This ink looked black. On wet paper, several colours appear.", "Esta tinta parecía negra. En papel mojado aparecen varios colores.") },
  ], creditsHTML([[L("Black ink chromatography", "Cromatografía de tinta negra"), "Oscar", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0"]]));
}

export function investigate(host, sim) {
  host.innerHTML = "";
  const s = sim.state; s.ran = s.ran || {};
  let line = "pencil", depth = "low", solvent = "water", suspect = "s1", front = 0, running = false, stage = null, tex, pctx;
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Cadet", "Cadete"), L("Analyst", "Analista"), L("Detective", "Detective"), L("Chief Inspector", "Inspector jefe")],
    missions: [["fair", L("Run a fair test", "Haz una prueba justa")], ["all", L("Test all four pens", "Analiza los cuatro bolígrafos")], ["solve", L("Name the right pen", "Acierta el bolígrafo")]] });
  const fc = ui.chip(L("Solvent front", "Frente del disolvente"));
  const card = document.createElement("canvas"); card.width = 420; card.height = 420; card.style.cssText = "width:min(360px,100%);border-radius:10px;justify-self:center"; card.setAttribute("role", "img"); card.setAttribute("aria-label", L("Chromatogram with the note on the left and the suspect pen on the right", "Cromatograma con la nota a la izquierda y el bolígrafo sospechoso a la derecha"));
  const go = button(L("Run the chromatogram", "Hacer la cromatografía"), () => { if (running) return; front = 0; running = true; go.disabled = true; ui.msg(L("Running. Watch both lanes.", "En marcha. Observa los dos carriles.")); }, "go");
  const measure = h("p", "lk-note");
  ui.dock.append(choice(L("1. Draw the start line with", "1. Dibuja la línea de salida con"), [["pencil", L("Pencil", "Lápiz")], ["pen", L("Ink pen", "Bolígrafo")]], line, v => { line = v; reset(); }),
    choice(L("2. The solvent level sits", "2. El nivel del disolvente queda"), [["low", L("Below the line", "Por debajo de la línea")], ["high", L("Above the line", "Por encima de la línea")]], depth, v => { depth = v; reset(); }),
    choice(L("3. Solvent", "3. Disolvente"), [["water", L("Water", "Agua")], ["alcohol", L("Alcohol", "Alcohol")]], solvent, v => { solvent = v; reset(); }),
    choice(L("4. Which pen goes beside the note?", "4. ¿Qué bolígrafo pones junto a la nota?"), SUSPECTS.map(k => [k, INKS[k].name()]), suspect, v => { suspect = v; reset(); }),
    row(null, go), card, measure,
    row(L("5. Accuse: which pen wrote the note?", "5. Acusa: ¿qué bolígrafo escribió la nota?"), ...SUSPECTS.map(k => button(INKS[k].name(), () => accuse(k)))));
  const lanes = () => [{ ink: "note", label: INKS.note.name() }, { ink: suspect, label: INKS[suspect].name() }];
  function paint() {
    drawPaper(card.getContext("2d"), card.width, card.height, { front, lanes: lanes(), solvent, line, deep: depth === "high" });
    fc.set((front * 8).toFixed(1) + " cm");
    if (pctx) { drawPaper(pctx, 512, 512, { front, lanes: [{ ink: "note" }, { ink: suspect }], solvent, line, deep: depth === "high" }); tex.needsUpdate = true; }
  }
  function reset() { running = false; front = 0; go.disabled = false; measure.textContent = L("Distances appear here after a run.", "Aquí aparecen las distancias después."); paint(); ui.msg(L("Set up the paper, then run it.", "Prepara el papel y hazlo.")); }
  const dist = ink => depth === "high" ? [] : INKS[ink].dyes.map(d => [d, +(8 * DYES[d][solvent === "water" ? 1 : 2]).toFixed(1)]).sort((a, b) => b[1] - a[1]);
  const names = () => ({ yellow: L("yellow", "amarillo"), pink: L("pink", "rosa"), blue: L("blue", "azul"), red: L("red", "rojo") });
  const fmt = a => a.length ? a.map(([d, cm]) => `${names()[d]} ${cm} cm`).join(", ") : L("no spots", "sin manchas");
  function finish() {
    running = false; go.disabled = false;
    const fair = line === "pencil" && depth === "low", note = fmt(dist("note")), pen = fmt(dist(suspect));
    sim.recordTrial({ pen: INKS[suspect].name(), setup: `${line === "pencil" ? L("pencil", "lápiz") : L("pen", "bolígrafo")}, ${depth === "low" ? L("below", "debajo") : L("above", "encima")}`, solvent: solvent === "water" ? L("water", "agua") : L("alcohol", "alcohol"), note: line === "pen" ? L("smeared", "emborronado") : note, suspect: line === "pen" ? L("smeared", "emborronado") : pen });
    measure.textContent = `${INKS.note.name()}: ${note}  ·  ${INKS[suspect].name()}: ${pen}  ·  ${L("front", "frente")} 8.0 cm`;
    if (!fair) ui.msg(depth === "high" ? L("The spots sat in the solvent and washed off into it. Keep the line above the solvent.", "Las manchas estaban sumergidas y se disolvieron en el líquido. La línea va por encima.") : L("The pen line ran and hid the results. Pencil does not dissolve.", "La línea de bolígrafo se corrió y tapó los resultados. El lápiz no se disuelve."), "bad");
    else { ui.msg(L("Clean chromatogram. Compare the number of spots and their distances.", "Cromatograma limpio. Compara cuántas manchas hay y a qué distancia."), "good"); ui.done("fair"); s.ran[suspect] = true; sim.saveState(); if (SUSPECTS.every(k => s.ran[k])) ui.done("all"); }
  }
  function accuse(k) {
    if (!s.ran[k]) return ui.msg(L("No evidence yet: run a fair chromatogram for that pen first.", "Sin pruebas: haz primero una cromatografía justa con ese bolígrafo."), "bad");
    if (k !== "s3") return ui.msg(L("Its spots do not all match the note's. Check the number of dyes and their distances.", "Sus manchas no coinciden con las de la nota. Mira cuántas son y sus distancias."), "bad");
    ui.done("solve"); ui.msg(L("Case solved: same number of dyes at the same distances. That pen, or one with the same ink, wrote the note.", "Caso resuelto: mismos colorantes a las mismas distancias. Ese bolígrafo, u otro con la misma tinta, escribió la nota."), "good");
  }
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); if (running && ui.root.offsetParent) { front = Math.min(1, front + .016); paint(); if (front >= 1) finish(); } }, 100);
  reset();
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .2, phi: 1.3, dist: 7.8, target: [0, 1.7, 0] }, limits: { minDist: 3, maxDist: 12 }, swayAmp: .12 });
    if (!stage) return;
    worldSet(stage, { theme: "hall", radius: 3 });
    const c = document.createElement("canvas"); c.width = c.height = 512; pctx = c.getContext("2d"); tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    stage.scene.add(mesh(new T.PlaneGeometry(2.3, 2.8), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, toneMapped: false }), 0, 1.75, 0, false));
    stage.scene.add(mesh(new T.CylinderGeometry(1.45, 1.45, 2.9, 48, 1, true), glassMat(0xcfe8ff, .14), 0, 1.45, 0, false));
    const pool = mesh(new T.CylinderGeometry(1.4, 1.4, 1, 48), new T.MeshPhysicalMaterial({ color: C(0x3d9be9), transparent: true, opacity: .32, depthWrite: false }), 0, .2, 0, false); stage.scene.add(pool);
    stage.onFrame.push(() => { const hh = depth === "high" ? .85 : .38; pool.scale.y = hh; pool.position.y = hh / 2; pool.material.color.copy(C(solvent === "water" ? 0x3d9be9 : 0xb98cff)); });
    paint();
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); spotStop(bonus);
}

/* Bonus: the dyes race up at their own speeds; freeze the race when the called dye crosses the target. */
function spotStop(host) {
  miniGame(host, {
    title: L("Spot Stop", "Para la mancha"), how: L("Press STOP (space bar or tap) when the called colour is on the dashed line.", "Pulsa PARAR (barra espaciadora o toca) cuando el color pedido esté sobre la línea."),
    keys: [[" ", L("STOP", "PARAR")]],
    make(api) {
      const cols = [["yellow", "#ffd21f", L("YELLOW", "AMARILLO"), .86], ["pink", "#ff4f9a", L("PINK", "ROSA"), .62], ["blue", "#2f7bff", L("BLUE", "AZUL"), .4]];
      let round = 0, front, want, target, wait = 0;
      const next = () => { want = (round * 2 + 1) % 3; target = .2 + ((round * 29) % 45) / 100 * cols[want][3]; front = 0; round++; };
      next();
      const stop = () => { if (wait > 0) return; const y = front * cols[want][3], miss = Math.abs(y - target); wait = 1;
        if (miss < .04) api.good(L("On the line! A more soluble dye moves further in the same time.", "¡En la línea! Un colorante más soluble llega más lejos en el mismo tiempo."), miss < .015 ? 20 : 10);
        else api.bad(y < target ? L("Too early: that dye had further to go.", "Demasiado pronto: aún le faltaba.") : L("Too late: it had gone past.", "Demasiado tarde: ya se había pasado.")); };
      return {
        key: stop, tap: stop,
        step(dt) { if (wait > 0) { wait -= dt; if (wait <= 0) next(); return; } front += dt * (.2 + Math.min(.16, round * .012)); if (front > 1.05) { api.bad(L("It ran off the top of the paper.", "Se salió del papel.")); wait = 1; } },
        draw(g, w, hh) {
          const px = w / 2 - 110, base = hh - 50, run = hh - 120; g.fillStyle = "#fbf7ee"; g.fillRect(px, 46, 220, hh - 76);
          g.fillStyle = "rgba(90,160,230,.2)"; g.fillRect(px, base - run * Math.min(1, front), 220, run * Math.min(1, front) + 20);
          g.strokeStyle = "#888"; g.beginPath(); g.moveTo(px, base); g.lineTo(px + 220, base); g.stroke();
          const ty = base - run * target; g.strokeStyle = cols[want][1]; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(px - 14, ty); g.lineTo(px + 234, ty); g.stroke(); g.setLineDash([]); g.lineWidth = 1;
          cols.forEach((c, i) => { g.fillStyle = c[1]; g.beginPath(); g.arc(px + 50 + i * 60, base - run * Math.min(1, front * c[3]), 14, 0, 7); g.fill(); });
          g.fillStyle = "#fff"; g.font = "900 20px system-ui"; g.textAlign = "center"; g.fillText(`${L("STOP on", "PARA en")} ${cols[want][2]}`, w / 2, 30);
        },
      };
    },
  });
}
