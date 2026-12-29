/* Tissue Builders: match seven tissues to seven jobs, watch each one work, then build organs from them. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, glowSprite, sfx, reduced, rng } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet, blueprint } from "../../../../../../../../engine/lab-world.js?v=5";

export const TISSUES = {
  muscle: { kind: "animal", col: 0xe0525a, name: () => L("Muscle", "Muscular"), job: () => L("Make the stomach wall squeeze the food.", "Haz que la pared del estómago apriete la comida."), how: () => L("Long cells shorten together, so the tissue pulls.", "Células alargadas se acortan a la vez y el tejido tira.") },
  nervous: { kind: "animal", col: 0xffd54a, name: () => L("Nervous", "Nervioso"), job: () => L("Send a warning from your finger to your brain.", "Envía un aviso desde el dedo al cerebro."), how: () => L("Very long cells carry electrical signals.", "Células muy largas transportan señales eléctricas.") },
  epithelial: { kind: "animal", col: 0xf3a3c0, name: () => L("Epithelial", "Epitelial"), job: () => L("Cover a surface and keep germs out.", "Cubre una superficie y no dejes pasar microbios."), how: () => L("Cells packed tightly side by side make a barrier.", "Células muy juntas forman una barrera.") },
  blood: { kind: "animal", col: 0xc92a3c, name: () => L("Connective (blood)", "Conectivo (sangre)"), job: () => L("Connect the whole body and deliver oxygen.", "Conecta todo el cuerpo y reparte oxígeno."), how: () => L("Cells floating in liquid carry things everywhere. Blood is a connective tissue.", "Células en un líquido llevan cosas a todas partes. La sangre es tejido conectivo.") },
  xylem: { kind: "plant", col: 0x35a7ff, name: () => L("Xylem", "Xilema"), job: () => L("Lift water from the roots to the leaves.", "Sube agua desde las raíces hasta las hojas."), how: () => L("Hollow tubes carry water and minerals upwards.", "Tubos huecos llevan agua y minerales hacia arriba.") },
  phloem: { kind: "plant", col: 0xff9a3c, name: () => L("Phloem", "Floema"), job: () => L("Move sugar made in the leaves to the rest of the plant.", "Lleva el azúcar de las hojas al resto de la planta."), how: () => L("Living tubes carry sugars up and down.", "Tubos vivos llevan azúcares arriba y abajo.") },
  roothair: { kind: "plant", col: 0xb98a55, name: () => L("Root hair", "Pelos radicales"), job: () => L("Soak up water from the soil.", "Absorbe agua del suelo."), how: () => L("Long thin hairs give a huge surface for absorbing water.", "Pelos largos y finos dan una superficie enorme para absorber agua.") },
};
const ORGANS = {
  stomach: { name: () => L("Stomach", "Estómago"), need: ["muscle", "epithelial", "nervous"] },
  heart: { name: () => L("Heart", "Corazón"), need: ["muscle", "nervous", "blood"] },
  leaf: { name: () => L("Leaf", "Hoja"), need: ["xylem", "phloem", "epithelial"] },
  root: { name: () => L("Root", "Raíz"), need: ["roothair", "xylem", "phloem"] },
};

/* A working 3D model of one tissue. Returns { group, tick(t) }. */
export function tissueModel(id) {
  const g = new T.Group(), r = rng(id.length * 97), ticks = [];
  const m = (geo, col, x, y, z, o = {}) => { const x_ = mesh(geo, std(col, .55, 0, o), x, y, z); g.add(x_); return x_; };
  const sph = (rad, col, x, y, z, o) => m(new T.SphereGeometry(rad, 18, 14), col, x, y, z, o);
  if (id === "muscle") {
    const cells = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const c = sph(.17, 0xe0525a, (j - 1) * 1.05 + (i % 2) * .4, .45 + i * .24, (i % 3 - 1) * .2); c.scale.set(3.1, .62, .8); cells.push(c); const n = sph(.05, 0x6a1030, c.position.x, c.position.y, c.position.z + .14); cells.push(n); }
    ticks.push(t => { const s = 1 - Math.max(0, Math.sin(t * 2.6)) * .26; g.scale.x = s; g.scale.z = 1 + (1 - s) * .7; });
  } else if (id === "nervous") {
    const nodes = [[-1.6, .7, 0], [-.55, 1.45, .3], [.55, .75, -.3], [1.6, 1.5, 0]];
    nodes.forEach(([x, y, z]) => { sph(.22, 0xffd54a, x, y, z); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; const d = m(new T.CylinderGeometry(.015, .03, .42, 6), 0xd9b23c, x + Math.cos(a) * .3, y + Math.sin(a) * .3, z); d.rotation.z = a - Math.PI / 2; } });
    const pts = nodes.map(p => new T.Vector3(...p));
    const curve = new T.CatmullRomCurve3(pts); g.add(mesh(new T.TubeGeometry(curve, 60, .045, 8), std(0xe8c755, .5), 0, 0, 0));
    const pulse = glowSprite(0xffffff, .7); g.add(pulse);
    ticks.push(t => pulse.position.copy(curve.getPoint((t * .55) % 1)));
  } else if (id === "epithelial") {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { m(new T.BoxGeometry(.48, .34, .48), 0xf3a3c0, (i - 2.5) * .5, .45, (j - 1.5) * .5); sph(.08, 0x93386a, (i - 2.5) * .5, .63, (j - 1.5) * .5); }
    const germs = []; for (let i = 0; i < 7; i++) { const s = sph(.1, 0x66e06a, (r() - .5) * 2.6, 1.5, (r() - .5) * 1.6, { emissive: C(0x1c5a1c) }); germs.push([s, r() * 6]); }
    ticks.push(t => germs.forEach(([s, p]) => { s.position.y = .76 + Math.abs(Math.sin(t * 1.7 + p)) * .9; }));
  } else if (id === "blood") {
    const tube = mesh(new T.CylinderGeometry(.62, .62, 4, 30, 1, true), new T.MeshPhysicalMaterial({ color: C(0xff9aa8), transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false }), 0, 1, 0, false); tube.rotation.z = Math.PI / 2; g.add(tube);
    const cells = []; for (let i = 0; i < 24; i++) { const white = i % 9 === 0; const c = sph(white ? .2 : .17, white ? 0xf4f0e6 : 0xc92a3c, 0, 1 + (r() - .5) * .75, (r() - .5) * .75); if (!white) c.scale.set(1, 1, .45); cells.push([c, r() * 4]); }
    ticks.push(t => cells.forEach(([c, p]) => { c.position.x = ((t * .7 + p) % 4) - 2; c.rotation.y = t + p; }));
  } else if (id === "xylem" || id === "phloem") {
    const up = id === "xylem", col = up ? 0x35a7ff : 0xff9a3c;
    [-.6, 0, .6].forEach(x => g.add(mesh(new T.CylinderGeometry(.22, .22, 2.6, 24, 1, true), new T.MeshPhysicalMaterial({ color: C(up ? 0x9fd08a : 0xc9e08a), transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false }), x, 1.4, 0, false)));
    const drops = []; for (let i = 0; i < 36; i++) { const d = sph(.07, col, ((i % 3) - 1) * .6 + (r() - .5) * .18, 0, (r() - .5) * .18, { emissive: C(col).multiplyScalar(.5) }); drops.push([d, r() * 2.4, !up && i % 3 === 2]); }
    ticks.push(t => drops.forEach(([d, p, down]) => { const k = (t * .55 + p) % 2.4; d.position.y = down || !up && d.position.x > .2 ? 2.6 - k : .2 + k; }));
  } else {
    m(new T.BoxGeometry(3.4, .5, 1.6), 0x6b4a2b, 0, .2, 0, { transparent: true, opacity: .55 });
    m(new T.CylinderGeometry(.34, .3, 2.4, 20), 0xe9dcc0, -1.2, 1.1, 0);
    const water = [];
    for (let i = 0; i < 5; i++) { const y = .42 + i * .34; const hair = m(new T.CylinderGeometry(.035, .06, 1.5, 8), 0xf1e6cc, -.15, y, 0); hair.rotation.z = -Math.PI / 2; for (let k = 0; k < 3; k++) { const w = sph(.06, 0x35a7ff, 0, y, 0, { emissive: C(0x1c5a9a) }); water.push([w, r(), y, (k - 1) * .18]); } }
    ticks.push(t => water.forEach(([w, p, y, z]) => { const k = (t * .4 + p) % 1; w.position.set(1.5 - k * 2.6, y + z * (1 - k), z * (1 - k)); }));
  }
  return { group: g, tick: t => ticks.forEach(f => f(t)) };
}

export function simulation(host, api) {
  const s = api.state; s.done = s.done || {}; s.organs = s.organs || {};
  const order = ["muscle", "nervous", "epithelial", "blood", "xylem", "phloem", "roothair"];
  let job = order.find(k => !s.done[k]) || "muscle", organ = "stomach", picks = new Set(), stage = null, live = null, extra = null;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Cell Rookie", "Novato celular"), L("Tissue Tech", "Técnico de tejidos"), L("Organ Maker", "Creador de órganos"), L("Master Builder", "Gran constructor")],
    missions: [["animal", L("Power 4 animal tissues", "Activa 4 tejidos animales")], ["plant", L("Power 3 plant tissues", "Activa 3 tejidos vegetales")], ["organ", L("Build 2 organs", "Construye 2 órganos")]] });
  const chip = ui.chip(L("Tissues working", "Tejidos activos"));
  const note = h("p", "lk-note");
  const picksRow = row(L("Which tissue can do this job?", "¿Qué tejido puede hacer este trabajo?"), ...order.map(k => button(TISSUES[k].name(), () => pick(k))));
  const next = button(L("Next job", "Siguiente trabajo"), () => { const left = order.filter(k => !s.done[k] && k !== job); job = left[0] || order[(order.indexOf(job) + 1) % 7]; brief(); }, "go");
  const organRow = choice(L("Organ workshop: choose an organ", "Taller de órganos: elige un órgano"), Object.entries(ORGANS).map(([k, o]) => [k, o.name()]), organ, k => { organ = k; picks.clear(); layerBtns.forEach(b => b.setAttribute("aria-pressed", "false")); ui.msg(L(`Pick the tissues a ${ORGANS[k].name().toLowerCase()} needs, then press Build.`, `Elige los tejidos que necesita: ${ORGANS[k].name().toLowerCase()}. Luego pulsa Construir.`)); });
  const layerBtns = order.map(k => button(TISSUES[k].name(), b => { picks.has(k) ? picks.delete(k) : picks.add(k); b.setAttribute("aria-pressed", String(picks.has(k))); }));
  ui.dock.append(note, picksRow, row(null, next), organRow, row(L("Add its tissues", "Añade sus tejidos"), ...layerBtns, button(L("Build it", "Construir"), build, "go")));

  function show(id) {
    if (!stage) return;
    [live, extra].forEach(x => x && stage.scene.remove(x.group));
    extra = null; live = tissueModel(id); stage.scene.add(live.group);
    stage.flyTo({ dist: 6, target: [0, 1.1, 0] });
  }
  function brief() {
    note.textContent = `${L("JOB", "TRABAJO")}: ${TISSUES[job].job()}`;
    chip.set(`${Object.keys(s.done).length}/7`);
    ui.msg(L("A tissue is a group of similar cells doing one job together.", "Un tejido es un grupo de células parecidas que hacen juntas un trabajo."));
    if (stage) { [live, extra].forEach(x => x && stage.scene.remove(x.group)); live = extra = null; }
  }
  function pick(k) {
    if (k !== job) { show(k); ui.msg(L(`${TISSUES[k].name()} tissue: ${TISSUES[k].how()} Not the best one for this job.`, `Tejido ${TISSUES[k].name().toLowerCase()}: ${TISSUES[k].how()} No es el mejor para este trabajo.`), "bad"); return; }
    show(k); s.done[k] = true; api.save(); chip.set(`${Object.keys(s.done).length}/7`);
    ui.msg(`${TISSUES[k].name()}: ${TISSUES[k].how()}`, "good");
    stage && stage.burst(new T.Vector3(0, 2, 0), TISSUES[k].col, 40);
    const count = kind => order.filter(x => s.done[x] && TISSUES[x].kind === kind).length;
    if (count("animal") === 4) ui.done("animal");
    if (count("plant") === 3) ui.done("plant");
  }
  function build() {
    const need = ORGANS[organ].need, extraPicks = [...picks].filter(k => !need.includes(k)), missing = need.filter(k => !picks.has(k));
    if (extraPicks.length || missing.length) {
      ui.msg((extraPicks.length ? L(`Not in this organ: ${extraPicks.map(k => TISSUES[k].name()).join(", ")}. `, `No está en este órgano: ${extraPicks.map(k => TISSUES[k].name()).join(", ")}. `) : "") + (missing.length ? L(`Still missing ${missing.length} tissue(s).`, `Faltan ${missing.length} tejido(s).`) : ""), "bad"); return;
    }
    s.organs[organ] = true; api.save();
    ui.msg(L(`${ORGANS[organ].name()} built: an ORGAN is different tissues working together.`, `${ORGANS[organ].name()} listo: un ÓRGANO son tejidos distintos que trabajan juntos.`), "good");
    if (stage) {
      [live, extra].forEach(x => x && stage.scene.remove(x.group)); live = null;
      const g = new T.Group(), parts = need.map((k, i) => { const p = tissueModel(k); p.group.scale.setScalar(.55); p.group.position.set((i - 1) * 2.3, 0, 0); g.add(p.group); const lb = tag(TISSUES[k].name(), "#" + TISSUES[k].col.toString(16).padStart(6, "0")); lb.position.set((i - 1) * 2.3, 2.1, 0); g.add(lb); return p; });
      const title = tag(ORGANS[organ].name(), "#2bf0a0", 1.6); title.position.set(0, 2.75, 0); g.add(title);
      extra = { group: g, tick: t => parts.forEach(p => p.tick(t)) }; stage.scene.add(g);
      stage.flyTo({ dist: 8, target: [0, 1.2, 0], theta: 0 }); stage.burst(new T.Vector3(0, 1.5, 0), 0x2bf0a0, 50);
    }
    if (Object.keys(s.organs).length >= 2) ui.done("organ");
  }
  brief();
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .3, phi: 1.15, dist: 6, target: [0, 1.1, 0] }, limits: { minDist: 3, maxDist: 12 }, swayAmp: .2 });
    if (!stage) return;
    worldSet(stage, { theme: "meadow", radius: 3.4 }); blueprint(stage, () => !live && !extra);
    stage.onFrame.push((dt, t) => { const k = reduced() ? 0 : t; live && live.tick(k); extra && extra.tick(k); });
  });
}
