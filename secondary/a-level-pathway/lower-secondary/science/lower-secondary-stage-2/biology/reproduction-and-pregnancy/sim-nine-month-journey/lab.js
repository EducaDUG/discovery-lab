/* Nine Month Journey: move through pregnancy week by week and find what keeps the baby alive. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, sfx, glassMat } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

const PARTS = { placenta: [() => L("Placenta", "Placenta"), () => L("Passes oxygen and nutrients to the baby and takes waste away.", "Pasa oxígeno y nutrientes al bebé y retira los desechos.")], cord: [() => L("Umbilical cord", "Cordón umbilical"), () => L("Carries blood between the baby and the placenta.", "Lleva la sangre entre el bebé y la placenta.")], sac: [() => L("Amniotic sac and fluid", "Saco y líquido amniótico"), () => L("Cushions the baby from bumps.", "Protege al bebé de los golpes.")] };
const stageName = w => w < 1 ? L("Fertilisation in the oviduct", "Fecundación en el oviducto") : w < 2 ? L("Attaching to the uterus lining", "Implantación en el útero") : w < 9 ? L("Embryo", "Embrión") : w < 38 ? L("Foetus", "Feto") : L("Ready for birth", "Listo para nacer");

export function simulation(host, api) {
  const s = api.state; s.seen = s.seen || {}; s.stages = s.stages || {};
  let week = 0, stage = null, flow = false;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Visitor", "Visitante"), L("Student Nurse", "Enfermero en prácticas"), L("Midwife", "Matrona"), L("Specialist", "Especialista")],
    missions: [["stages", L("Visit 3 stages", "Visita 3 etapas")], ["parts", L("Find 3 parts", "Halla 3 partes")], ["exchange", L("Watch the exchange", "Observa el intercambio")]] });
  const wc = ui.chip(L("Week", "Semana")), sc = ui.chip(L("Stage", "Etapa"));
  ui.dock.append(
    row(L("1. Travel through time", "1. Viaja en el tiempo"), slider(L("Week of pregnancy", "Semana de embarazo"), { min: 0, max: 40, step: 1, value: 0, fmt: v => v }, v => {
      week = v; s.stages[stageName(v)] = true; api.save(); if (Object.keys(s.stages).length >= 3) ui.done("stages"); ui.msg(stageName(v) + ".");
    })),
    row(L("2. What does each part do?", "2. ¿Qué hace cada parte?"), ...Object.entries(PARTS).map(([id, p]) => button(p[0](), () => {
      s.seen[id] = true; api.save(); sfx("pop"); ui.msg(p[1](), "good"); if (Object.keys(s.seen).length >= 3) ui.done("parts");
    }))),
    row(L("3. See what crosses the placenta", "3. Mira qué cruza la placenta"), button(L("Show the exchange", "Mostrar el intercambio"), () => {
      if (week < 9) return ui.msg(L("Move to week 9 or later to see a working cord.", "Avanza a la semana 9 o más para ver el cordón."), "bad");
      flow = true; ui.done("exchange"); sfx("ok"); ui.msg(L("Green: oxygen and nutrients go in. Red: carbon dioxide and waste come out. The two bloods do not mix.", "Verde: entran oxígeno y nutrientes. Rojo: salen dióxido de carbono y desechos. Las dos sangres no se mezclan."), "good");
    }, "go")));
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); wc.set(week); sc.set(week < 9 ? (week < 2 ? "-" : L("embryo", "embrión")) : L("foetus", "feto")); }, 150);
  ui.msg(L("Drag the week slider to start the journey.", "Mueve las semanas para empezar el viaje."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .2, phi: 1.3, dist: 6.4, target: [0, 1.5, 0] }, limits: { minDist: 3.5, maxDist: 11 } });
    if (!stage) return; worldSet(stage, { theme: "hall", radius: 3.4, top: 0x4a2348 });
    const womb = mesh(new T.SphereGeometry(1.45, 48, 36), glassMat(0xff7a9c, .2), 0, 1.6, 0, false), sac = mesh(new T.SphereGeometry(1.2, 48, 36), glassMat(0x9fd8ff, .16), 0, 1.6, 0, false);
    const skin = std(0xf2b9a0, .55), baby = new T.Group();
    const head = mesh(new T.SphereGeometry(.34, 32, 24), skin, 0, .34, .05), body = mesh(new T.SphereGeometry(.32, 32, 24), skin, 0, -.16, 0); body.scale.y = 1.25;
    baby.add(head, body); const limbs = [[-.3, -.05], [.3, -.05], [-.17, -.5], [.17, -.5]].map(([x, y]) => { const m = mesh(new T.SphereGeometry(.12, 16, 12), skin, x, y, .15); m.scale.y = 1.8; baby.add(m); return m; });
    const dot = mesh(new T.SphereGeometry(.14, 24, 18), std(0xffd1e8, .3, 0, { emissive: C(0xff7ab8), emissiveIntensity: .5 }), 0, 0, 0);
    const plac = mesh(new T.SphereGeometry(.55, 32, 24), std(0xb9384f, .7), .98, 2.15, -.2); plac.scale.set(.45, 1, 1);
    const curve = new T.CatmullRomCurve3([new T.Vector3(.02, 1.35, .25), new T.Vector3(.5, 1.05, .45), new T.Vector3(.95, 1.5, .25), new T.Vector3(.9, 2.05, -.05)]);
    const cord = mesh(new T.TubeGeometry(curve, 40, .06, 10), std(0xd98fa0, .5), 0, 0, 0);
    const beads = [...Array(12)].map((_, i) => { const m = mesh(new T.SphereGeometry(.07, 10, 10), std(i % 2 ? 0x2bf0a0 : 0xff5468, .3, 0, { emissive: C(i % 2 ? 0x1aa06c : 0xa02030), emissiveIntensity: .8 }), 0, 0, 0, false); stage.scene.add(m); return m; });
    stage.scene.add(womb, sac, baby, dot, plac, cord);
    [[L("placenta", "placenta"), 2.05, 2.55], [L("cord", "cordón"), 1.3, .9], [L("amniotic sac", "saco amniótico"), -1.75, 2.6]].forEach(([n, x, y]) => { const tg = tag(n, "#fff", .72); tg.position.set(x, y, 0); stage.scene.add(tg); });
    stage.onFrame.push((dt, t) => {
      const grown = Math.max(0, (week - 2) / 38), size = week < 2 ? 0 : .22 + Math.pow(grown, .7) * .95;
      baby.visible = week >= 2; baby.scale.setScalar(size); baby.position.set(0, 1.6 + Math.sin(t * 1.4) * .05, 0); baby.rotation.z = week > 32 ? Math.PI : Math.sin(t * .6) * .15;
      limbs.forEach((m, i) => { m.visible = week >= 8; m.position.z = .15 + Math.sin(t * 2 + i) * .04; });
      dot.visible = week < 2; dot.position.set(week < 1 ? -1.6 + Math.sin(t) * .05 : -.9, week < 1 ? 2.5 : 1.9, .3); dot.scale.setScalar(1 + Math.sin(t * 4) * .1);
      plac.visible = cord.visible = sac.visible = week >= 9;
      beads.forEach((m, i) => { m.visible = flow && week >= 9; const u = (t * .25 + i / 12) % 1; m.position.copy(curve.getPoint(i % 2 ? 1 - u : u)); });
    });
  });
}
