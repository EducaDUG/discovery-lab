/* Build a Cell, Run a Body: place organelles, climb from organelle to organism, then run a kidney. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, glowSprite, sfx, reduced, rng } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet, blueprint } from "../../../../../../../../engine/lab-world.js?v=5";

const PARTS = {
  nucleus: { both: true, col: 0x8b5cf6, name: () => L("Nucleus", "Núcleo"), does: () => L("controls the cell", "controla la célula") },
  membrane: { both: true, col: 0xffd54a, name: () => L("Cell membrane", "Membrana celular"), does: () => L("controls what goes in and out", "controla lo que entra y sale") },
  cytoplasm: { both: true, col: 0x7fd4ff, name: () => L("Cytoplasm", "Citoplasma"), does: () => L("is where chemical reactions happen", "es donde ocurren las reacciones químicas") },
  mito: { both: true, col: 0xff7a3d, name: () => L("Mitochondria", "Mitocondrias"), does: () => L("release energy by respiration", "liberan energía por respiración") },
  wall: { col: 0x3f8f3a, name: () => L("Cell wall", "Pared celular"), does: () => L("strengthens the plant cell", "da resistencia a la célula vegetal") },
  chloro: { col: 0x2bd06a, name: () => L("Chloroplasts", "Cloroplastos"), does: () => L("use light to make food", "usan la luz para fabricar alimento") },
  vacuole: { col: 0x35a7ff, name: () => L("Large vacuole", "Vacuola grande"), does: () => L("stores sap and keeps the cell firm", "almacena savia y mantiene firme la célula") },
};
const LADDER = [["organelle", () => L("Organelle", "Orgánulo")], ["cell", () => L("Cell", "Célula")], ["tissue", () => L("Tissue", "Tejido")], ["organ", () => L("Organ", "Órgano")], ["system", () => L("Organ system", "Sistema de órganos")], ["organism", () => L("Organism", "Organismo")]];
const SYSTEMS = [["digestive", () => L("Digestive", "Digestivo"), () => L("Break down food", "Descomponer la comida")], ["respiratory", () => L("Respiratory", "Respiratorio"), () => L("Take in oxygen", "Captar oxígeno")], ["circulatory", () => L("Circulatory", "Circulatorio"), () => L("Transport substances", "Transportar sustancias")], ["excretory", () => L("Excretory", "Excretor"), () => L("Remove waste from blood", "Eliminar desechos de la sangre")], ["nervous", () => L("Nervous", "Nervioso"), () => L("Send messages by nerves", "Enviar mensajes por los nervios")]];

function part(id, plant) {
  const g = new T.Group(), r = rng(id.length * 31);
  const m = (geo, col, x, y, z, o = {}) => { const k = mesh(geo, std(col, .45, 0, o), x, y, z); g.add(k); return k; };
  const glass = (geo, col, op, y = .5) => { const k = mesh(geo, new T.MeshPhysicalMaterial({ color: C(col), transparent: true, opacity: op, roughness: .1, depthWrite: false, side: T.DoubleSide }), 0, y, 0, false); g.add(k); return k; };
  const shape = (s, hh) => plant ? new T.BoxGeometry(3.4 * s, hh, 2.6 * s) : new T.CylinderGeometry(1.7 * s, 1.7 * s, hh, 48);
  if (id === "nucleus") { m(new T.SphereGeometry(.48, 30, 22), 0x8b5cf6, plant ? -.95 : -.3, .55, plant ? .55 : .1); m(new T.SphereGeometry(.16, 16, 12), 0x4c1d95, plant ? -.85 : -.2, .9, plant ? .65 : .2); }
  if (id === "membrane") { const e = new T.LineSegments(new T.EdgesGeometry(shape(1, .7), 30), new T.LineBasicMaterial({ color: C(0xffd54a) })); e.position.y = .45; g.add(e); glass(shape(1, .7), 0xffd54a, .12, .45); }
  if (id === "cytoplasm") { glass(shape(.96, .55), 0x7fd4ff, .26, .4); for (let i = 0; i < 60; i++) m(new T.SphereGeometry(.028, 8, 6), 0xbfeaff, (r() - .5) * 2.8, .25 + r() * .4, (r() - .5) * 2); }
  if (id === "mito") [[.8, .7], [-1.1, -.6], [.35, -.95], [1.15, .1]].forEach(([x, z], i) => { const k = m(new T.SphereGeometry(.2, 18, 12), 0xff7a3d, x, .5, z); k.scale.set(1.7, .75, .8); k.rotation.y = i; });
  if (id === "wall") { const e = mesh(new T.BoxGeometry(3.75, .9, 2.95), new T.MeshPhysicalMaterial({ color: C(0x3f8f3a), transparent: true, opacity: .28, depthWrite: false }), 0, .45, 0, false); g.add(e); [[0, 1.45], [0, -1.45]].forEach(([x, z]) => m(new T.BoxGeometry(3.75, .9, .12), 0x3f8f3a, x, .45, z)); [1.85, -1.85].forEach(x => m(new T.BoxGeometry(.12, .9, 3.0), 0x3f8f3a, x, .45, 0)); }
  if (id === "chloro") [[1.2, -.75], [-.3, -.85], [1.25, .8], [-1.3, -.1], [.2, .95]].forEach(([x, z], i) => { const k = m(new T.SphereGeometry(.2, 18, 12), 0x2bd06a, x, .62, z); k.scale.set(1.5, .55, .9); k.rotation.y = i * 1.3; });
  if (id === "vacuole") { const k = glass(new T.SphereGeometry(.8, 32, 22), 0x35a7ff, .55, .55); k.position.x = .5; k.scale.set(1.15, .65, .95); }
  return g;
}

export function simulation(host, api) {
  const s = api.state; s.cells = s.cells || {}; s.matched = s.matched || {};
  let view = "build", kind = s.kind || "animal", placed = new Set(), ladder = 0, sys = "digestive", stage = null, root = null, kidney = "healthy", waste = 70, clock = null;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Organelle Spotter", "Cazaorgánulos"), L("Cell Builder", "Constructor celular"), L("System Engineer", "Ingeniero de sistemas"), L("Body Boss", "Jefe del cuerpo")],
    missions: [["animal", L("Build an animal cell", "Construye una célula animal")], ["plant", L("Build a plant cell", "Construye una célula vegetal")], ["ladder", L("Climb the ladder", "Sube la escalera")], ["systems", L("Match 5 systems", "Une 5 sistemas")], ["kidney", L("Rescue the kidneys", "Salva los riñones")]] });
  const chip = ui.chip(L("Now", "Ahora"));
  const panel = h("div"); panel.style.display = "grid"; panel.style.gap = "10px";
  ui.dock.append(choice(L("Stations", "Estaciones"), [["build", L("1. Cell factory", "1. Fábrica celular")], ["ladder", L("2. Zoom ladder", "2. Escalera de zoom")], ["systems", L("3. Systems", "3. Sistemas")], ["kidney", L("4. Kidney room", "4. Sala del riñón")]], view, v => { view = v; render(); }), panel);
  function clear() { if (stage && root) stage.scene.remove(root); root = stage ? new T.Group() : null; if (stage) stage.scene.add(root); }
  function render() {
    clearInterval(clock); panel.innerHTML = ""; clear();
    ({ build, ladder: ladderView, systems, kidney: kidneyView })[view]();
  }
  function build() {
    placed = new Set(); chip.set(kind === "plant" ? L("plant cell", "célula vegetal") : L("animal cell", "célula animal"));
    panel.append(choice(L("Which cell are you building?", "¿Qué célula construyes?"), [["animal", L("Animal", "Animal")], ["plant", L("Plant", "Vegetal")]], kind, v => { kind = s.kind = v; api.save(); render(); }),
      row(L("Add every part it needs (and no extras)", "Añade todas sus partes (y ninguna de más)"), ...Object.entries(PARTS).map(([id, p]) => button(p.name(), b => add(id, b)))));
    ui.msg(L("Factory ready. Add the parts.", "Fábrica lista. Añade las partes."));
    stage && stage.flyTo({ dist: 6, target: [0, .5, 0], phi: .85 });
  }
  function add(id, b) {
    const p = PARTS[id];
    if (kind === "animal" && !p.both) { ui.msg(L(`Animal cells have no ${p.name().toLowerCase()}. Only plant cells do.`, `Las células animales no tienen ${p.name().toLowerCase()}. Solo las vegetales.`), "bad"); return; }
    if (placed.has(id)) return; placed.add(id); b.setAttribute("aria-pressed", "true");
    ui.msg(`${p.name()}: ${p.does()}.`, "good");
    if (root) { const g = part(id, kind === "plant"); root.add(g); g.position.y = 2; stage.tween(g.position, { y: 0 }, .55); stage.burst(new T.Vector3(0, .8, 0), p.col, 22); }
    const need = Object.entries(PARTS).filter(([, v]) => kind === "plant" || v.both).length;
    if (placed.size === need) { s.cells[kind] = true; api.save(); ui.done(kind); ui.msg(L(`Complete ${kind} cell: ${need} parts.`, `Célula ${kind === "plant" ? "vegetal" : "animal"} completa: ${need} partes.`), "good"); }
  }
  function ladderView() {
    ladder = 0; const btns = LADDER.map(([id, n], i) => button(n(), () => climb(i)));
    const mixed = [2, 5, 0, 3, 1, 4];
    panel.append(row(L("Tap the levels from SMALLEST to LARGEST", "Toca los niveles de MENOR a MAYOR"), ...mixed.map(i => btns[i])));
    ui.msg(L("Start with the smallest.", "Empieza por el más pequeño.")); chip.set("0/6");
    function climb(i) {
      if (i !== ladder) { ui.msg(L("Not that one yet. What is the next size up?", "Ese todavía no. ¿Cuál es el siguiente tamaño?"), "bad"); return; }
      btns[i].setAttribute("aria-pressed", "true"); btns[i].textContent = `${i + 1}. ${LADDER[i][1]()}`; ladder++; chip.set(`${ladder}/6`);
      if (root) {
        const x = (i - 2.5) * 1.15, hh = .3 + i * .28;
        const step = mesh(new T.BoxGeometry(1.0, hh, 1.0), std([0x8b5cf6, 0x35a7ff, 0x2bd06a, 0xffd54a, 0xff7a3d, 0xff5468][i], .35, .2), x, hh / 2, 0); root.add(step); step.scale.y = .01; stage.tween(step.scale, { y: 1 }, .5);
        const lb = tag(LADDER[i][1](), "#ffffff", .9); lb.position.set(x, hh + .3 + (i % 2) * .34, 0); root.add(lb); stage.burst(new T.Vector3(x, hh + .2, 0), 0xffffff, 16);
      }
      ui.msg([L("Mitochondrion: one part inside a cell.", "Mitocondria: una parte dentro de la célula."), L("Muscle cell: many organelles.", "Célula muscular: muchos orgánulos."), L("Muscle tissue: similar cells together.", "Tejido muscular: células parecidas juntas."), L("Stomach: several tissues.", "Estómago: varios tejidos."), L("Digestive system: organs working together.", "Sistema digestivo: órganos que colaboran."), L("You: all the systems together.", "Tú: todos los sistemas juntos.")][i], "good");
      if (ladder === 6) ui.done("ladder");
    }
    stage && stage.flyTo({ dist: 8, target: [0, 1, 0], phi: 1.25, theta: 0 });
  }
  function systems() {
    const open = () => SYSTEMS.filter(x => !s.matched[x[0]]);
    const note = h("p", "lk-note"); let cur = open()[0] || SYSTEMS[0];
    const ask = () => { note.textContent = `${L("Which system does this job?", "¿Qué sistema hace este trabajo?")} ${cur[2]()}`; chip.set(`${Object.keys(s.matched).length}/5`); };
    panel.append(note, row(null, ...[3, 0, 4, 2, 1].map(i => button(SYSTEMS[i][1](), () => {
      if (SYSTEMS[i][0] !== cur[0]) { ui.msg(L(`The ${SYSTEMS[i][1]().toLowerCase()} system has a different job: ${SYSTEMS[i][2]().toLowerCase()}.`, `El sistema ${SYSTEMS[i][1]().toLowerCase()} tiene otra función: ${SYSTEMS[i][2]().toLowerCase()}.`), "bad"); return; }
      s.matched[cur[0]] = true; api.save(); ui.msg(`${SYSTEMS[i][1]()}: ${cur[2]().toLowerCase()}.`, "good"); body(cur[0]);
      if (open().length) { cur = open()[0]; ask(); } else { ask(); ui.done("systems"); }
    }))));
    ask(); body(null); stage && stage.flyTo({ dist: 7, target: [0, 1.4, 0], phi: 1.4, theta: 0 });
    function body(id) {
      if (!root) return; root.clear();
      const skin = new T.MeshPhysicalMaterial({ color: C(0x9fc4ff), transparent: true, opacity: .14, roughness: .2, depthWrite: false });
      const blob = (geo, x, y, z, mat) => { const m = mesh(geo, mat, x, y, z, false); root.add(m); return m; };
      blob(new T.SphereGeometry(.36, 24, 18), 0, 2.75, 0, skin); blob(new T.CylinderGeometry(.62, .46, 1.5, 24), 0, 1.6, 0, skin);
      [-.3, .3].forEach(x => blob(new T.CylinderGeometry(.19, .14, 1.0, 16), x, .5, 0, skin)); [-.82, .82].forEach(x => { blob(new T.CylinderGeometry(.13, .1, 1.3, 14), x, 1.65, 0, skin).rotation.z = x > 0 ? .25 : -.25; });
      const on = c => std(c, .4, 0, { emissive: C(c).multiplyScalar(.45) });
      if (id === "digestive") { blob(new T.SphereGeometry(.24, 20, 14), .14, 1.6, .1, on(0xff9a3c)); const coil = blob(new T.TorusKnotGeometry(.22, .06, 90, 8, 3, 5), 0, 1.12, .1, on(0xffb86b)); coil.scale.z = .5; blob(new T.CylinderGeometry(.05, .05, .8, 10), 0, 2.15, .1, on(0xff9a3c)); }
      if (id === "respiratory") { [-.24, .24].forEach(x => { const l = blob(new T.SphereGeometry(.22, 20, 14), x, 1.85, .05, on(0xff8fb0)); l.scale.set(1, 1.6, .8); }); blob(new T.CylinderGeometry(.05, .05, .6, 10), 0, 2.3, .05, on(0x8fd8ff)); }
      if (id === "circulatory") { blob(new T.SphereGeometry(.18, 20, 14), .08, 1.85, .12, on(0xe0303f)); [[0, 1.7, 1.9, 0], [-.3, .7, 1.3, 0], [.3, .7, 1.3, 0], [-.55, 2.0, .9, 1.3], [.55, 2.0, .9, -1.3]].forEach(([x, y, l, rz]) => { blob(new T.CylinderGeometry(.03, .03, l, 8), x, y, .08, on(0xe0303f)).rotation.z = rz; }); }
      if (id === "excretory") { [-.22, .22].forEach(x => { const k = blob(new T.SphereGeometry(.14, 18, 12), x, 1.35, .05, on(0xb3475a)); k.scale.set(.8, 1.35, .7); blob(new T.CylinderGeometry(.025, .025, .42, 8), x * .5, 1.02, .05, on(0xffd54a)).rotation.z = x > 0 ? .4 : -.4; }); blob(new T.SphereGeometry(.15, 18, 12), 0, .82, .08, on(0xffd54a)); }
      if (id === "nervous") { blob(new T.SphereGeometry(.24, 20, 14), 0, 2.8, .1, on(0xffe066)); blob(new T.CylinderGeometry(.035, .035, 1.7, 8), 0, 1.75, .12, on(0xffe066)); [[-.45, 1.9, 1.2], [.45, 1.9, -1.2], [-.22, .75, -.3], [.22, .75, .3]].forEach(([x, y, rz]) => { blob(new T.CylinderGeometry(.02, .02, 1.0, 6), x, y, .12, on(0xffe066)).rotation.z = rz; }); }
      if (id) stage.burst(new T.Vector3(0, 1.6, .5), 0xffffff, 20);
    }
  }
  function kidneyView() {
    waste = 70; kidney = "healthy"; let rescued = { failed: false, dialysis: false };
    chip.set(`${waste}%`);
    panel.append(choice(L("Set the patient's kidneys", "Estado de los riñones"), [["healthy", L("Working", "Funcionan")], ["failed", L("Failing", "Fallan")], ["dialysis", L("Dialysis machine", "Máquina de diálisis")]], kidney, v => {
      kidney = v; ui.msg(v === "healthy" ? L("Kidneys filter the blood: urea and spare water leave as urine.", "Los riñones filtran la sangre: la urea y el agua sobrante salen como orina.") : v === "failed" ? L("Kidneys fail: waste builds up in the blood.", "Fallan los riñones: los desechos se acumulan en la sangre.") : L("A dialysis machine filters the blood outside the body. A transplant is the other treatment.", "La diálisis filtra la sangre fuera del cuerpo. El otro tratamiento es un trasplante."), v === "failed" ? "bad" : "good");
    }), h("p", "lk-note", L("Watch the waste in the blood. Let it build up, then bring it back below 30%.", "Vigila los desechos en la sangre. Deja que suban y luego bájalos por debajo del 30 %.")));
    ui.msg(L("Waste in the blood is shown at the top.", "Arriba se muestran los desechos en la sangre."));
    const dots = []; const r = rng(8);
    if (root) {
      const tube = mesh(new T.CylinderGeometry(.5, .5, 6, 30, 1, true), new T.MeshPhysicalMaterial({ color: C(0xff8a9a), transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false }), 0, 1.6, 0, false); tube.rotation.z = Math.PI / 2; root.add(tube);
      const kid = mesh(new T.TorusKnotGeometry(.45, .2, 80, 14, 2, 3), std(0xb3475a, .45), 0, 1.6, 0); kid.name = "kid"; root.add(kid);
      const bladder = mesh(new T.SphereGeometry(.4, 24, 18), std(0xffd54a, .3, 0, { transparent: true, opacity: .75 }), 0, .45, 0); root.add(bladder);
      for (let i = 0; i < 70; i++) { const red = i % 2 === 0; const d = mesh(new T.SphereGeometry(red ? .09 : .075, 10, 8), std(red ? 0xc92a3c : 0xffd54a, .5, 0, red ? {} : { emissive: C(0x8a6a00) }), 0, 1.6, 0); d.userData = { red, p: r() * 6, y: (r() - .5) * .6, z: (r() - .5) * .6, i }; root.add(d); dots.push(d); }
      stage.flyTo({ dist: 7, target: [0, 1.2, 0], phi: 1.35, theta: 0 });
    }
    let t = 0;
    clock = setInterval(() => {
      if (!panel.isConnected) return clearInterval(clock);
      t += .1; waste = Math.max(5, Math.min(95, waste + (kidney === "failed" ? 1.6 : -1.5))); chip.set(`${Math.round(waste)}%`);
      dots.forEach(d => { const u = d.userData, x = ((u.p + (reduced() ? 0 : t * .9)) % 6) - 3, out = !u.red && kidney !== "failed" && x > 0;
        d.position.set(out ? 0 : x, out ? 1.6 - ((x * .9) % 1.1) : 1.6 + u.y, u.z); d.visible = u.red || u.i / 70 * 100 < waste; });
      const k = root && root.getObjectByName("kid"); if (k) { k.material.color.copy(C(kidney === "failed" ? 0x5a4a55 : kidney === "dialysis" ? 0x35a7ff : 0xb3475a)); if (!reduced() && kidney !== "failed") k.rotation.x += .05; }
      if (kidney === "failed" && waste > 85) rescued.failed = true;
      if (rescued.failed && kidney === "dialysis" && waste < 30) { ui.done("kidney"); }
    }, 100);
  }
  render();
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .35, phi: 1.15, dist: 6, target: [0, .5, 0] }, limits: { minDist: 3, maxDist: 14 }, swayAmp: .1 });
    if (!stage) return;
    worldSet(stage, { theme: "hall", radius: 3.8 }); blueprint(stage, () => !root || !root.children.length); render();
  });
}
