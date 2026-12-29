/* Ink Racer: dip the paper, watch the dyes race, stop the run, read the chromatogram. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, sfx, reduced, rng, glassMat, canvasTex } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

/* dye: colour, how far it travels as a fraction of the solvent front in water and in alcohol */
export const DYES = { yellow: ["#ffd21f", .86, .6], pink: ["#ff4f9a", .62, .82], blue: ["#2f7bff", .4, .5], red: ["#e8333f", .28, .66] };
export const INKS = {
  black: { name: () => L("Black pen", "Rotulador negro"), dyes: ["yellow", "pink", "blue"] },
  green: { name: () => L("Green sweets", "Caramelos verdes"), dyes: ["yellow", "blue"] },
  orange: { name: () => L("Orange drink", "Refresco naranja"), dyes: ["yellow", "red"] },
  blue: { name: () => L("Pure blue dye", "Colorante azul puro"), dyes: ["blue"] },
  perm: { name: () => L("Permanent marker", "Rotulador permanente"), dyes: ["red", "blue"], perm: true },
};
/* Draws a paper strip into a 2D canvas. o: {front 0..1, lanes:[{ink,label}], solvent, line: "pencil"|"pen", deep} */
export function drawPaper(g, w, hh, o) {
  g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, w, hh);
  const base = hh * .84, top = hh * .08, run = base - top, fy = base - run * o.front;
  if (o.front > 0) { g.fillStyle = "rgba(90,160,230,.16)"; g.fillRect(0, fy, w, hh - fy); g.strokeStyle = "rgba(60,120,200,.7)"; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, fy); g.lineTo(w, fy); g.stroke(); g.setLineDash([]); }
  g.strokeStyle = o.line === "pen" ? "#1a1a1a" : "#9a9a9a"; g.lineWidth = o.line === "pen" ? 4 : 1.5; g.beginPath(); g.moveTo(6, base); g.lineTo(w - 6, base); g.stroke();
  const blob = (x, y, col, rx, ry, a) => { g.globalAlpha = a; const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, col); gr.addColorStop(.6, col); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.globalAlpha = 1; };
  o.lanes.forEach((lane, i) => {
    const x = w * (i + .5) / o.lanes.length, ink = INKS[lane.ink], rx = Math.min(16, w / o.lanes.length * .34);
    const insoluble = ink.perm && o.solvent === "water";
    if (o.deep) { blob(x, base + 8, "#555", rx * 1.6, rx * .7, .25); }
    else if (o.front <= 0 || insoluble) blob(x, base, "#1d1d2a", rx, rx, 1);
    else { blob(x, base, "#1d1d2a", rx, rx * .8, Math.max(.06, 1 - o.front * 3));
      ink.dyes.forEach(d => { const [col, rw, ra] = DYES[d]; blob(x, base - run * o.front * (o.solvent === "water" ? rw : ra), col, rx, rx * (.7 + o.front * .5), .92); }); }
    if (lane.label) { g.fillStyle = "#333"; g.font = "700 12px system-ui"; g.textAlign = "center"; g.fillText(lane.label, x, hh - 6); }
  });
  if (o.line === "pen" && o.front > 0) { const gr = g.createLinearGradient(0, fy, 0, base); gr.addColorStop(0, "rgba(60,40,90,0)"); gr.addColorStop(1, "rgba(30,30,40,.45)"); g.fillStyle = gr; g.fillRect(0, fy, w, base - fy); }
}

export function simulation(host, api) {
  const s = api.state; s.seen = s.seen || {};
  let inks = ["black", "green", "blue"], solvent = "water", front = 0, running = false, stage = null, tex, pctx, paper, pick = 0;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Dipper", "Principiante"), L("Spot Watcher", "Cazamanchas"), L("Separator", "Separador"), L("Ink Master", "Maestro de la tinta")],
    missions: [["run", L("Split a mixture into dyes", "Separa una mezcla en colorantes")], ["pure", L("Spot the pure dye", "Encuentra el colorante puro")], ["solvent", L("Rescue the marker that will not move", "Mueve el rotulador que no avanza")], ["race", L("Call the winner", "Acierta el ganador")]] });
  const fc = ui.chip(L("Solvent front", "Frente del disolvente"));
  const go = button(L("Lower the paper into the solvent", "Meter el papel en el disolvente"), () => { if (running) return; front = 0; running = true; go.disabled = true; ui.msg(L("The solvent climbs the paper, carrying the dyes with it.", "El disolvente sube por el papel arrastrando los colorantes.")); }, "go");
  const stop = button(L("Take the paper out", "Sacar el papel"), () => { if (running) end(); });
  const card = document.createElement("canvas"); card.width = 420; card.height = 340; card.style.cssText = "width:min(340px,100%);border-radius:10px;justify-self:center"; card.setAttribute("role", "img"); card.setAttribute("aria-label", "Chromatogram");
  ui.dock.append(row(L("1. Guess first: which colour will travel furthest in water?", "1. Predice: ¿qué color llegará más lejos en agua?"), ...[["yellow", L("Yellow", "Amarillo")], ["pink", L("Pink", "Rosa")], ["blue", L("Blue", "Azul")]].map(([k, n], i) => button(n, b => { pick = k; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); }))),
    choice(L("2. Choose the set of samples", "2. Elige las muestras"), [["a", L("Pen, sweets, pure dye", "Rotulador, caramelos, colorante puro")], ["b", L("Drink, permanent marker", "Refresco, rotulador permanente")]], "a", v => { inks = v === "a" ? ["black", "green", "blue"] : ["orange", "perm"]; reset(); }),
    choice(L("3. Solvent", "3. Disolvente"), [["water", L("Water", "Agua")], ["alcohol", L("Alcohol (ethanol)", "Alcohol (etanol)")]], solvent, v => { solvent = v; reset(); }),
    row(L("4. Run it", "4. Hazlo"), go, stop), card);
  function lanes() { return inks.map(k => ({ ink: k, label: INKS[k].name() })); }
  function paint() {
    const g = card.getContext("2d"); drawPaper(g, card.width, card.height, { front, lanes: lanes(), solvent, line: "pencil" });
    fc.set((front * 8).toFixed(1) + " cm");
    if (pctx) { drawPaper(pctx, 512, 512, { front, lanes: inks.map(k => ({ ink: k })), solvent, line: "pencil" }); tex.needsUpdate = true; }
  }
  function reset() { running = false; front = 0; go.disabled = false; paint(); ui.msg(L("Spots sit on a pencil line, above the solvent.", "Las manchas van sobre una línea de lápiz, por encima del disolvente.")); }
  function end() {
    running = false; go.disabled = false;
    if (front < .35) return ui.msg(L("Too soon: the dyes have not separated yet. Run it again.", "Demasiado pronto: los colorantes aún no se han separado."), "bad");
    sfx("ok");
    if (inks.includes("perm")) {
      if (solvent === "water") return ui.msg(L("The marker did not move: its dyes do not dissolve in water. Try another solvent.", "El rotulador no se movió: sus colorantes no se disuelven en agua. Prueba otro disolvente."), "bad");
      ui.done("solvent"); ui.msg(L("In alcohol the marker dyes dissolve and separate. Choose a solvent that dissolves your sample.", "En alcohol se disuelven y se separan. Elige un disolvente que disuelva la muestra."), "good"); return;
    }
    ui.done("run");
    ui.msg(L("Black and green split into several dyes: they are mixtures. Pure blue stays as one spot.", "El negro y el verde se separan en varios colorantes: son mezclas. El azul puro es una sola mancha."), "good");
    if (solvent === "water" && pick) { if (pick === "yellow") { ui.done("race"); } else ui.msg(L("Yellow won in water: it is the most soluble of these, so the solvent carries it furthest.", "En agua ganó el amarillo: es el más soluble, así que el disolvente lo lleva más lejos."), "bad"); }
  }
  ui.dock.append(row(L("5. Which sample was one pure dye?", "5. ¿Qué muestra era un solo colorante?"), ...["black", "green", "blue"].map(k => button(INKS[k].name(), () => {
    if (!s.explored.run) return ui.msg(L("Run a chromatogram first.", "Haz primero una cromatografía."), "bad");
    if (k === "blue") { ui.done("pure"); ui.msg(L("Yes: a pure substance gives one spot.", "Sí: una sustancia pura da una sola mancha."), "good"); } else ui.msg(L("That one made more than one spot.", "Esa dio más de una mancha."), "bad");
  }))));
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); if (running) { front = Math.min(1, front + .012); paint(); if (front >= 1) end(); } }, 100);
  reset();
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .25, phi: 1.3, dist: 7.8, target: [0, 1.7, 0] }, limits: { minDist: 3, maxDist: 12 }, swayAmp: .12 });
    if (!stage) return;
    worldSet(stage, { theme: "hall", radius: 3 });
    const c = document.createElement("canvas"); c.width = c.height = 512; pctx = c.getContext("2d"); tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    paper = mesh(new T.PlaneGeometry(2.3, 2.8), new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, toneMapped: false }), 0, 1.75, 0, false); stage.scene.add(paper);
    stage.scene.add(mesh(new T.CylinderGeometry(1.45, 1.45, 2.9, 48, 1, true), glassMat(0xcfe8ff, .14), 0, 1.45, 0, false));
    const pool = mesh(new T.CylinderGeometry(1.4, 1.4, .38, 48), new T.MeshPhysicalMaterial({ color: C(0x3d9be9), transparent: true, opacity: .35, depthWrite: false }), 0, .2, 0, false); stage.scene.add(pool);
    const rod = mesh(new T.CylinderGeometry(.06, .06, 3.4, 12), std(0xc9a26a, .6), 0, 3.2, 0); rod.rotation.z = Math.PI / 2; stage.scene.add(rod);
    stage.onFrame.push((dt, t) => { pool.material.color.copy(C(solvent === "water" ? 0x3d9be9 : 0xb98cff)); if (!reduced()) pool.scale.y = 1 + Math.sin(t * 2) * .03; });
    paint();
  });
}
