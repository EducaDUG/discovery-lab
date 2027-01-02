/* Hazard Store: read each bottle's symbol, choose the right precaution and shelve it safely. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, sfx, glassMat, canvasTex } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

const BOTTLES = {
  acid: { col: 0xffd54a, sym: "corrosive", name: () => L("Hydrochloric acid", "Ácido clorhídrico"), safe: 0 },
  ethanol: { col: 0x9fd8ff, sym: "flame", name: () => L("Ethanol", "Etanol"), safe: 1 },
  copper: { col: 0x2f86ff, sym: "exclaim", name: () => L("Copper sulfate", "Sulfato de cobre"), safe: 2 },
  culture: { col: 0x6bd66a, sym: "bio", name: () => L("Bacteria plate", "Cultivo de bacterias"), safe: 3 },
};
const SYMBOLS = [["corrosive", () => L("Corrosive: damages skin and eyes", "Corrosivo: daña piel y ojos")], ["flame", () => L("Flammable: catches fire easily", "Inflamable: arde con facilidad")], ["exclaim", () => L("Harmful or irritant", "Nocivo o irritante")], ["bio", () => L("Biohazard: may carry disease", "Riesgo biológico: puede causar enfermedad")]];
const SAFE = [() => L("Goggles and gloves; wash splashes with water", "Gafas y guantes; lavar salpicaduras con agua"), () => L("Keep away from flames", "Lejos de las llamas"), () => L("Do not taste it; wash hands after", "No probar; lavarse las manos"), () => L("Keep sealed; disinfect the bench", "Mantener cerrado; desinfectar la mesa")];

function symbolTex(kind) {
  return canvasTex(256, 256, g => {
    g.translate(128, 128); g.save(); g.rotate(Math.PI / 4); g.fillStyle = "#fff"; g.fillRect(-85, -85, 170, 170); g.lineWidth = 16; g.strokeStyle = "#e01b24"; g.strokeRect(-85, -85, 170, 170); g.restore();
    g.fillStyle = "#111"; g.strokeStyle = "#111"; g.lineWidth = 9;
    if (kind === "exclaim") { g.fillRect(-11, -62, 22, 78); g.beginPath(); g.arc(0, 45, 14, 0, 7); g.fill(); }
    if (kind === "flame") { g.beginPath(); g.moveTo(-5, -65); g.bezierCurveTo(50, -15, 55, 45, 0, 48); g.bezierCurveTo(-55, 45, -40, 0, -22, -14); g.quadraticCurveTo(-18, 12, -4, 8); g.quadraticCurveTo(-28, -25, -5, -65); g.fill(); g.fillRect(-48, 55, 96, 10); }
    if (kind === "corrosive") { [-30, 30].forEach(x => { g.save(); g.translate(x, -35); g.rotate(x < 0 ? .7 : -.7); g.fillRect(-9, -25, 18, 45); g.restore(); g.beginPath(); g.arc(x * .8, 2, 7, 0, 7); g.fill(); }); g.fillRect(-52, 25, 40, 14); g.beginPath(); g.ellipse(30, 32, 26, 14, 0, 0, 7); g.fill(); }
    if (kind === "bio") { for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * 2.094); g.beginPath(); g.arc(0, -30, 27, 0, 7); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); }
  });
}
export function simulation(host, api) {
  const s = api.state; s.done = s.done || {}; s.named = s.named || {};
  let cur = "acid", stage = null; const groups = {};
  const ui = hud(host, { store: s, save: api.save, ranks: [L("New", "Nuevo"), L("Careful", "Cuidadoso"), L("Lab Monitor", "Monitor"), L("Safety Chief", "Jefe de seguridad")],
    missions: [["two", L("Read 2 symbols", "Lee 2 símbolos")], ["four", L("Read all 4", "Lee los 4")], ["shelf", L("Shelve all safely", "Guarda todo con seguridad")]] });
  const sc = ui.chip(L("Shelved", "Guardados"));
  ui.dock.append(
    choice(L("1. Pick up a bottle", "1. Coge un frasco"), Object.entries(BOTTLES).map(([i, v]) => [i, v.name()]), cur, v => { cur = v; }),
    row(L("2. What does its symbol mean?", "2. ¿Qué significa su símbolo?"), ...SYMBOLS.map(([id, name]) => button(name(), () => {
      if (BOTTLES[cur].sym !== id) return ui.msg(L("Look closely at the picture inside the red diamond.", "Mira bien el dibujo del rombo rojo."), "bad");
      s.named[cur] = true; api.save(); sfx("ok"); ui.msg(L("Correct. Now choose the precaution.", "Correcto. Ahora elige la precaución."), "good");
      const n = Object.keys(s.named).length; if (n >= 2) ui.done("two"); if (n >= 4) ui.done("four");
    }))),
    row(L("3. Choose the precaution and shelve it", "3. Elige la precaución y guárdalo"), ...SAFE.map((text, i) => button(text(), () => {
      if (!s.named[cur]) return ui.msg(L("Read the symbol first.", "Primero lee el símbolo."), "bad");
      if (BOTTLES[cur].safe !== i) return ui.msg(L("That would not deal with this danger.", "Eso no evita este peligro."), "bad");
      s.done[cur] = true; api.save(); sfx("win"); ui.msg(L("Shelved safely.", "Guardado con seguridad."), "good"); if (Object.keys(s.done).length >= 4) ui.done("shelf");
    }))));
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); sc.set(Object.keys(s.done).length + " / 4"); }, 150);
  ui.msg(L("Pick up a bottle and read its warning.", "Coge un frasco y lee su advertencia."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: 0, phi: 1.3, dist: 6.6, target: [0, 1.3, 0] }, limits: { minDist: 3.5, maxDist: 11 } });
    if (!stage) return; worldSet(stage, { theme: "hall", radius: 3.6, top: 0x24405c });
    stage.scene.add(mesh(new T.BoxGeometry(5, .12, .8), std(0x9a6b3a, .8), 0, 2.1, -1.2), mesh(new T.BoxGeometry(5, 2.6, .08), std(0x1b2942, .9), 0, 1.3, -1.7));
    Object.entries(BOTTLES).forEach(([id, b], i) => {
      const g = new T.Group();
      g.add(mesh(new T.CylinderGeometry(.34, .34, .66, 32), std(b.col, .25, .1), 0, .34, 0), mesh(new T.CylinderGeometry(.36, .36, .86, 32), glassMat(0xeaf6ff, .25), 0, .43, 0, false), mesh(new T.CylinderGeometry(.15, .15, .2, 24), std(0x20242c, .5), 0, .96, 0));
      const plate = new T.Mesh(new T.PlaneGeometry(.56, .56), new T.MeshBasicMaterial({ map: symbolTex(b.sym), transparent: true })); plate.position.set(0, .42, .375); g.add(plate);
      g.userData.x = -1.8 + i * 1.2; g.position.set(g.userData.x, .05, .2); stage.scene.add(g); groups[id] = g;
    });
    stage.onFrame.push((dt, t) => {
      for (const id in groups) {
        const g = groups[id], on = id === cur, done = s.done[id];
        const ty = done ? 2.16 : on ? .5 + Math.sin(t * 2) * .05 : .05, tz = done ? -1.2 : on ? 1 : .2, sc2 = on && !done ? 1.35 : 1;
        g.position.y += (ty - g.position.y) * Math.min(1, dt * 5); g.position.z += (tz - g.position.z) * Math.min(1, dt * 5); g.scale.setScalar(g.scale.x + (sc2 - g.scale.x) * Math.min(1, dt * 5));
      }
    });
  });
}
