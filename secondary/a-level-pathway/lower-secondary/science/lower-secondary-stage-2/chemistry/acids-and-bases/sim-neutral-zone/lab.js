/* Neutral Zone: add alkali to acid drop by drop, find neutral, and see the salt left behind. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, sfx, glassMat, rng } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet, benchSet } from "../../../../../../../../engine/lab-world.js?v=6";

const COL = p => p <= 2 ? "#e5383b" : p <= 4 ? "#ff7b2e" : p <= 6 ? "#ffd23f" : p === 7 ? "#4cc26b" : p <= 9 ? "#2a9d8f" : p <= 11 ? "#2f66d0" : "#5b2a86";
const PH = [1, 2, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13];

export function simulation(host, api) {
  const s = api.state; s.got = s.got || {};
  let n = 0, steam = 0, crystals = false, stage = null;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Beginner", "Principiante"), L("Mixer", "Mezclador"), L("Balancer", "Equilibrista"), L("Neutraliser", "Neutralizador")],
    missions: [["neutral", L("Reach pH 7", "Llega a pH 7")], ["over", L("Overshoot to alkali", "Pásate a álcali")], ["salt", L("Get the salt out", "Saca la sal")]] });
  const pc = ui.chip("pH"), dc = ui.chip(L("Drops of alkali", "Gotas de álcali"));
  const ph = () => PH[Math.min(n, PH.length - 1)];
  function add(k) {
    n = Math.max(0, Math.min(PH.length - 1, n + k)); crystals = false; sfx("pop");
    if (ph() === 7) { ui.done("neutral"); ui.msg(L("Neutral: the acid and alkali have made salt and water.", "Neutro: ácido y álcali han formado sal y agua."), "good"); }
    else if (ph() > 7) { ui.done("over"); ui.msg(L("Too much alkali. Add a little acid to come back.", "Demasiado álcali. Añade un poco de ácido para volver."), "bad"); }
    else ui.msg(L("Still acidic.", "Aún es ácido."));
  }
  ui.dock.append(
    row(L("1. Hydrochloric acid is in the flask. Add sodium hydroxide", "1. En el matraz hay ácido clorhídrico. Añade hidróxido de sodio"), button(L("Add 1 drop", "Añadir 1 gota"), () => add(1), "go"), button(L("Add 3 drops", "Añadir 3 gotas"), () => add(3))),
    row(L("2. Gone too far? Add acid", "2. ¿Te has pasado? Añade ácido"), button(L("Add acid", "Añadir ácido"), () => add(-1))),
    row(L("3. Evaporate the water", "3. Evapora el agua"), button(L("Heat gently", "Calentar suavemente"), () => {
      if (ph() !== 7) return ui.msg(L("Make it neutral first, or your salt is not pure.", "Primero neutralízalo, o la sal no será pura."), "bad");
      steam = 4; setTimeout(() => { if (n === PH.indexOf(7)) { crystals = true; ui.done("salt"); sfx("win"); ui.msg(L("Sodium chloride crystals: acid + alkali → salt + water.", "Cristales de cloruro de sodio: ácido + álcali → sal + agua."), "good"); } }, 2200);
    })));
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); pc.set(ph()); dc.set(n); steam = Math.max(0, steam - .1); }, 100);
  ui.msg(L("The indicator is red: the flask holds acid.", "El indicador está rojo: el matraz tiene ácido."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .25, phi: 1.2, dist: 6, target: [0, 1.2, 0] }, limits: { minDist: 3.5, maxDist: 10 } });
    if (!stage) return; worldSet(stage, { theme: "hall", radius: 3.2, kit: 0xf4f7fb, heroAt: [-1.75, 1.35] }); benchSet(stage);
    const pts = [[0, 0], [1, 0], [.95, .2], [.32, 1.25], [.32, 1.7]].map(([x, y]) => new T.Vector2(x, y));
    const flask = mesh(new T.LatheGeometry(pts, 48), glassMat(0xeaf6ff, .25), 0, .08, 0, false);
    const liquid = mesh(new T.CylinderGeometry(.62, .93, .6, 48), std(0xe5383b, .15, 0, { transparent: true, opacity: .8 }), 0, .4, 0, false);
    const burette = mesh(new T.CylinderGeometry(.08, .08, 1.2, 16), glassMat(0xffffff, .5), 0, 2.7, 0, false), drop = mesh(new T.SphereGeometry(.07, 16, 12), std(0x9fd8ff, .2), 0, 2, 0);
    const r = rng(5), salt = [...Array(40)].map(() => { const m = mesh(new T.BoxGeometry(.1, .1, .1), std(0xffffff, .2, .1), (r() - .5) * 1.3, .16 + r() * .12, (r() - .5) * 1.3); m.rotation.set(r() * 3, r() * 3, r() * 3); stage.scene.add(m); return m; });
    stage.scene.add(flask, liquid, burette, drop);
    let last = 0, fall = 1;
    stage.onFrame.push((dt, t) => {
      if (n !== last) { last = n; fall = 0; } fall = Math.min(1, fall + dt * 2.4);
      drop.visible = fall < 1; drop.position.y = 2.1 - fall * 1.45;
      liquid.visible = !crystals; liquid.material.color.lerp(C(COL(ph())), Math.min(1, dt * 6)); liquid.rotation.y = t;
      salt.forEach(m => m.visible = crystals);
      if (steam > 0 && Math.random() < .25) stage.burst({ x: (Math.random() - .5) * .3, y: 1.8, z: 0 }, 0xdfeeff, 3, .5, .12);
    });
  });
}
