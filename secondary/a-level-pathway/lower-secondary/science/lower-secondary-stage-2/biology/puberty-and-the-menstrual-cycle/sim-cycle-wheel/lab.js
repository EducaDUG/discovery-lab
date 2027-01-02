/* Cycle Wheel: turn through 28 days, watch the lining and the egg, then see what changes if the egg is fertilised. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, sfx } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

const phase = d => d <= 5 ? ["period", L("Period: the lining leaves the body", "Regla: el revestimiento sale del cuerpo")] : d <= 12 ? ["build", L("The lining builds up again", "El revestimiento vuelve a crecer")] : d <= 15 ? ["ovu", L("Ovulation: an egg is released", "Ovulación: se libera un óvulo")] : ["ready", L("The lining stays thick, ready for a fertilised egg", "El revestimiento sigue grueso, listo para un óvulo fecundado")];

export function simulation(host, api) {
  const s = api.state; s.ph = s.ph || {};
  let day = 1, fert = false, stage = null;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Starter", "Principiante"), L("Tracker", "Seguidor"), L("Informed", "Informado"), L("Expert", "Experto")],
    missions: [["all", L("Visit all 4 phases", "Visita las 4 fases")], ["ovu", L("Find ovulation", "Halla la ovulación")], ["fert", L("Test fertilisation", "Prueba la fecundación")]] });
  const dc = ui.chip(L("Day", "Día")), tc = ui.chip(L("Lining", "Revestimiento"));
  const thick = () => fert && day > 14 ? 1 : day <= 5 ? 1 - day / 6 * .85 : day <= 14 ? .2 + (day - 5) / 9 * .7 : .95;
  ui.dock.append(
    row(L("1. Turn the days", "1. Gira los días"), slider(L("Day of the cycle", "Día del ciclo"), { min: 1, max: 28, step: 1, value: 1, fmt: v => v }, v => {
      day = v; const [id, text] = phase(v); s.ph[id] = true; api.save(); if (Object.keys(s.ph).length >= 4) ui.done("all"); ui.msg(text + ".");
    })),
    row(L("2. On which day is the egg usually released?", "2. ¿Qué día suele liberarse el óvulo?"), ...[1, 7, 14, 28].map(d => button(L("Day ", "Día ") + d, () => {
      if (d === 14) { ui.done("ovu"); sfx("ok"); ui.msg(L("About day 14 of a 28-day cycle. Real cycles vary.", "Hacia el día 14 de un ciclo de 28. Los ciclos reales varían."), "good"); }
      else ui.msg(L("Turn the wheel and watch for the egg leaving the ovary.", "Gira la rueda y mira cuándo sale el óvulo del ovario."), "bad");
    }))),
    row(L("3. What if the egg is fertilised?", "3. ¿Y si el óvulo se fecunda?"), button(L("Fertilise the egg", "Fecundar el óvulo"), b => {
      fert = !fert; b.setAttribute("aria-pressed", String(fert)); if (fert) { ui.done("fert"); sfx("win"); }
      ui.msg(fert ? L("The lining stays and the period does not come: pregnancy can begin.", "El revestimiento se queda y no llega la regla: puede empezar el embarazo.") : L("No fertilisation: the lining will break down.", "Sin fecundación: el revestimiento se desprenderá."), "good");
    }, "go")));
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); dc.set(day + " / 28"); tc.set(thick() > .65 ? L("thick", "grueso") : thick() > .35 ? L("growing", "creciendo") : L("thin", "fino")); }, 150);
  ui.msg(L("Drag the days to turn the cycle.", "Mueve los días para girar el ciclo."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: 0, phi: 1.3, dist: 7, target: [0, 1.5, 0] }, limits: { minDist: 4, maxDist: 12 } });
    if (!stage) return; worldSet(stage, { theme: "campsite", radius: 3.6, top: 0x3c2a55 });
    const ring = [...Array(28)].map((_, i) => { const a = Math.PI / 2 - i / 28 * Math.PI * 2, d = i + 1, col = d <= 5 ? 0xff5468 : d <= 12 ? 0xffb02e : d <= 15 ? 0x2bf0a0 : 0xb48bff; const m = mesh(new T.SphereGeometry(.1, 16, 12), std(col, .4), Math.cos(a) * 1.75, 1.7 + Math.sin(a) * 1.55, -.6); stage.scene.add(m); return m; });
    const uterus = mesh(new T.SphereGeometry(.75, 40, 30), std(0xd9728c, .6, 0, { transparent: true, opacity: .45 }), .1, 1.5, 0, false); uterus.scale.y = 1.15;
    const lining = mesh(new T.TorusGeometry(.45, .2, 20, 48), std(0xc2334f, .6), .1, 1.5, 0);
    const tubes = [-1, 1].map(d => mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(.1, 2.2, 0), new T.Vector3(.1 + d * .65, 2.45, 0), new T.Vector3(.1 + d * 1.05, 2.1, 0)]), 30, .07, 10), std(0xd9728c, .6), 0, 0, 0));
    const ovaries = [-1, 1].map(d => mesh(new T.SphereGeometry(.24, 24, 18), std(0xf0b4c0, .6), .1 + d * 1.15, 1.9, 0));
    const egg = mesh(new T.SphereGeometry(.11, 24, 18), std(0xffe9a8, .3, 0, { emissive: C(0xd8a400), emissiveIntensity: .7 }), 0, 0, .25);
    stage.scene.add(uterus, lining, ...tubes, ...ovaries, egg);
    stage.onFrame.push((dt, t) => {
      ring.forEach((m, i) => m.scale.setScalar(i + 1 === day ? 1.9 + Math.sin(t * 5) * .15 : 1));
      const k = thick(); lining.scale.set(1, 1.2, .35 + k * 1.1);
      egg.visible = day >= 13 && day <= 24;
      const u = Math.min(1, Math.max(0, (day - 14) / 6)); egg.position.set(1.25 - u * 1.15, 1.9 + Math.sin(u * Math.PI) * .55 - u * .4, .25); egg.material.color.copy(C(fert ? 0x2bf0a0 : 0xffe9a8));
      if (day <= 5 && !fert && Math.random() < .12) stage.burst({ x: .1, y: .75, z: .3 }, 0xff5468, 3, .5, .08);
    });
  });
}
