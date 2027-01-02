/* Fertilisation Station: one egg, one sperm, a new mix every time; then sort how young develop. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, sfx, glassMat, rng } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

const MUM = ["#ffb02e", "#35d0ff"], DAD = ["#ff5468", "#2bf0a0"];
const ANIMALS = [["turtle", () => L("Sea turtle", "Tortuga marina"), "ovi"], ["human", () => L("Human", "Ser humano"), "vivi"], ["hen", () => L("Hen", "Gallina"), "ovi"], ["shark", () => L("Some sharks (eggs hatch inside)", "Algunos tiburones (el huevo eclosiona dentro)"), "ovovivi"]];
const KINDS = [["ovi", () => L("Oviparous: lays eggs", "Ovíparo: pone huevos")], ["vivi", () => L("Viviparous: live birth, fed inside", "Vivíparo: nace vivo, se alimenta dentro")], ["ovovivi", () => L("Ovoviviparous: eggs hatch inside", "Ovovivíparo: el huevo eclosiona dentro")]];

export function simulation(host, api) {
  const s = api.state; s.mixes = s.mixes || []; s.sorted = s.sorted || {};
  let egg = 0, sperm = 0, k = 1, running = false, cub = null, animal = "turtle", stage = null;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Explorer", "Explorador"), L("Observer", "Observador"), L("Geneticist", "Genetista"), L("Life Scientist", "Biólogo")],
    missions: [["fert", L("Fertilise an egg", "Fecunda un óvulo")], ["vary", L("Make 3 different mixes", "Crea 3 mezclas distintas")], ["sort", L("Sort 4 animals", "Clasifica 4 animales")]] });
  const n = ui.chip(L("Different mixes", "Mezclas distintas"));
  ui.dock.append(
    choice(L("1. Egg cell from mum: which gene does it carry?", "1. Óvulo de la madre: ¿qué gen lleva?"), [[0, L("Gene A (orange)", "Gen A (naranja)")], [1, L("Gene B (blue)", "Gen B (azul)")]], 0, v => { egg = v; }),
    choice(L("2. Sperm cell from dad", "2. Espermatozoide del padre"), [[0, L("Gene C (red)", "Gen C (rojo)")], [1, L("Gene D (green)", "Gen D (verde)")]], 0, v => { sperm = v; }),
    row(L("3. Join them", "3. Únelos"), button(L("Fertilise", "Fecundar"), () => { if (running) return; k = 0; running = true; cub = null; sfx("pop"); }, "go")),
    choice(L("4. How does the young develop? Pick an animal", "4. ¿Cómo se desarrolla la cría? Elige un animal"), ANIMALS.map(a => [a[0], a[1]()]), animal, v => { animal = v; }),
    row(L("Then pick its group", "Y elige su grupo"), ...KINDS.map(([id, name]) => button(name(), () => {
      const a = ANIMALS.find(x => x[0] === animal);
      if (a[2] !== id) return ui.msg(L("Think where the egg is when the young grows.", "Piensa dónde está el huevo cuando crece la cría."), "bad");
      s.sorted[animal] = true; api.save(); sfx("ok"); if (Object.keys(s.sorted).length >= 4) ui.done("sort");
      ui.msg(L(`Yes. ${Object.keys(s.sorted).length} of 4 sorted.`, `Sí. ${Object.keys(s.sorted).length} de 4 clasificados.`), "good");
    }))));
  function finish() {
    running = false; cub = [egg, sperm]; const key = `${egg}${sperm}`; if (!s.mixes.includes(key)) s.mixes.push(key); api.save(); sfx("win");
    ui.done("fert"); if (s.mixes.length >= 3) ui.done("vary");
    ui.msg(L("Fertilised egg (zygote): one gene from each parent, so it is not an exact copy of either.", "Óvulo fecundado (cigoto): un gen de cada progenitor, así que no es copia exacta de ninguno."), "good");
  }
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); if (running) { k = Math.min(1, k + .025); if (k >= 1) finish(); } n.set(s.mixes.length + " / 4"); }, 70);
  ui.msg(L("Choose an egg and a sperm, then fertilise.", "Elige óvulo y espermatozoide y fecunda."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .15, phi: 1.3, dist: 6.4, target: [0, 1.3, 0] }, limits: { minDist: 3.5, maxDist: 11 } });
    if (!stage) return; worldSet(stage, { theme: "meadow", radius: 3.4, top: 0x5b2a5e });
    const eggG = new T.Group(); eggG.add(mesh(new T.SphereGeometry(.85, 48, 32), glassMat(0xffd1e8, .4), 0, 0, 0, false));
    const core = mesh(new T.SphereGeometry(.3, 32, 24), std(MUM[0], .4), 0, 0, 0); eggG.add(core); eggG.position.set(.6, 1.4, 0); stage.scene.add(eggG);
    const mkSperm = () => { const g = new T.Group(); const head = mesh(new T.SphereGeometry(.14, 20, 16), std(DAD[0], .35), 0, 0, 0); head.scale.x = 1.5; g.add(head); const tail = [...Array(8)].map((_, i) => { const m = mesh(new T.SphereGeometry(.05 - i * .004, 8, 8), std(0xdbe6ff, .6), -.24 - i * .1, 0, 0, false); g.add(m); return m; }); g.userData = { head, tail }; stage.scene.add(g); return g; };
    const hero = mkSperm(), others = [...Array(7)].map(mkSperm), r = rng(7);
    others.forEach(g => { g.userData.o = [-2.6 + r() * 1.2, .5 + r() * 2, (r() - .5) * 1.6, r() * 6]; });
    const halves = [mesh(new T.SphereGeometry(.17, 24, 18), std(MUM[0], .4), -.19, 0, 0), mesh(new T.SphereGeometry(.17, 24, 18), std(DAD[0], .4), .19, 0, 0)];
    halves.forEach(m => eggG.add(m));
    const lab = tag(L("egg", "óvulo"), "#ffd1e8", .8); lab.position.set(.6, 2.6, 0); stage.scene.add(lab);
    const lab2 = tag(L("sperm", "espermatozoide"), "#dbe6ff", .8); lab2.position.set(-2, 2.6, 0); stage.scene.add(lab2);
    stage.onFrame.push((dt, t) => {
      core.material.color.copy(C(MUM[egg])); hero.userData.head.material.color.copy(C(DAD[sperm]));
      const swim = (g, x, y, z, ph) => { g.position.set(x, y, z); g.userData.tail.forEach((m, i) => { m.position.y = Math.sin(t * 12 - i * .9 + ph) * .012 * (i + 1); }); };
      swim(hero, -2 + (running ? k * 1.85 : 0), 1.4 + Math.sin(k * 9) * .2 * (1 - k), 0, 0); hero.visible = !cub;
      others.forEach(g => { const o = g.userData.o; swim(g, o[0] + Math.sin(t + o[3]) * .25, o[1] + Math.cos(t * 1.3 + o[3]) * .15, o[2], o[3]); });
      core.visible = !cub; halves.forEach(m => m.visible = !!cub);
      if (cub) { halves[0].material.color.copy(C(MUM[cub[0]])); halves[1].material.color.copy(C(DAD[cub[1]])); }
      eggG.rotation.y = t * .5; eggG.scale.setScalar(1 + (cub ? Math.sin(t * 3) * .03 : 0));
    });
  });
}
