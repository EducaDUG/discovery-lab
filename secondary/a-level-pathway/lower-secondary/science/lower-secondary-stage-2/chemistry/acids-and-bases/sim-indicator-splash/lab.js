/* Indicator Splash: drip an indicator into a liquid and read the colour. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, sfx, glassMat } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet, benchSet } from "../../../../../../../../engine/lab-world.js?v=6";

const LIQ = { lemon: [2, () => L("Lemon juice", "Zumo de limón")], vinegar: [3, () => L("Vinegar", "Vinagre")], water: [7, () => L("Pure water", "Agua pura")], soap: [9, () => L("Soap solution", "Agua jabonosa")], bleach: [12, () => L("Bleach (diluted)", "Lejía (diluida)")] };
const UI_COL = p => p <= 2 ? "#e5383b" : p <= 4 ? "#ff7b2e" : p <= 6 ? "#ffd23f" : p === 7 ? "#4cc26b" : p <= 9 ? "#2a9d8f" : p <= 11 ? "#2f66d0" : "#5b2a86";
const INDS = { universal: [() => L("Universal indicator", "Indicador universal"), UI_COL], red: [() => L("Red litmus", "Tornasol rojo"), p => p > 7 ? "#3b5bdb" : "#e5383b"], blue: [() => L("Blue litmus", "Tornasol azul"), p => p < 7 ? "#e5383b" : "#3b5bdb"], cabbage: [() => L("Red cabbage juice", "Jugo de col lombarda"), p => p <= 3 ? "#e8467c" : p <= 6 ? "#b0429a" : p === 7 ? "#7b4fb0" : p <= 10 ? "#2a8f9d" : "#9bbf3a"] };

export function simulation(host, api) {
  const s = api.state; s.tests = s.tests || [];
  let liq = "lemon", ind = "universal", k = 0, dropping = false, shown = false, stage = null;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Dripper", "Gotero"), L("Tester", "Probador"), L("Analyst", "Analista"), L("pH Master", "Maestro del pH")],
    missions: [["types", L("Find acid, neutral, alkali", "Halla ácido, neutro y álcali")], ["litmus", L("Use both litmus papers", "Usa los dos tornasoles")], ["cabbage", L("Try cabbage juice", "Prueba la col")]] });
  const pc = ui.chip("pH");
  const reset = () => { k = 0; shown = false; dropping = false; };
  ui.dock.append(
    choice(L("1. Liquid", "1. Líquido"), Object.entries(LIQ).map(([i, v]) => [i, v[1]()]), liq, v => { liq = v; reset(); }),
    choice(L("2. Indicator", "2. Indicador"), Object.entries(INDS).map(([i, v]) => [i, v[0]()]), ind, v => { ind = v; reset(); }),
    row(L("3. Test it", "3. Pruébalo"), button(L("Add drops", "Añadir gotas"), () => { if (dropping) return; k = 0; shown = false; dropping = true; sfx("pop"); }, "go")),
    row(L("4. What is the liquid?", "4. ¿Qué es el líquido?"), ...[["acid", L("Acid", "Ácido")], ["neutral", L("Neutral", "Neutro")], ["alkali", L("Alkali", "Álcali")]].map(([id, name]) => button(name, () => {
      if (!shown) return ui.msg(L("Add the drops first.", "Primero añade las gotas."), "bad");
      const p = LIQ[liq][0], real = p < 7 ? "acid" : p > 7 ? "alkali" : "neutral";
      if (id !== real) return ui.msg(L("Check the colour again. One litmus paper alone may not be enough.", "Mira otra vez el color. Un solo tornasol puede no bastar."), "bad");
      s.tests.push({ liq, ind, id }); api.save(); sfx("ok"); ui.msg(L(`Yes: pH ${p}, ${name.toLowerCase()}.`, `Sí: pH ${p}, ${name.toLowerCase()}.`), "good");
      const t = s.tests; if (new Set(t.map(x => x.id)).size >= 3) ui.done("types"); if (t.some(x => x.ind === "red") && t.some(x => x.ind === "blue")) ui.done("litmus"); if (t.some(x => x.ind === "cabbage")) ui.done("cabbage");
    }))));
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); if (dropping) { k = Math.min(1, k + .03); if (k >= 1) { dropping = false; shown = true; sfx("ok"); ui.msg(L("Read the colour, then decide.", "Lee el color y decide.")); } } pc.set(shown && ind === "universal" ? LIQ[liq][0] : "?"); }, 60);
  ui.msg(L("Choose a liquid and an indicator.", "Elige un líquido y un indicador."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .2, phi: 1.25, dist: 6, target: [0, 1.3, 0] }, limits: { minDist: 3.5, maxDist: 10 } });
    if (!stage) return; worldSet(stage, { theme: "hall", radius: 3.2, kit: 0xf4f7fb, heroAt: [-1.75, 1.35] }); benchSet(stage);
    const liquid = mesh(new T.CylinderGeometry(.68, .68, 1, 48), std(0xdfeeff, .15, 0, { transparent: true, opacity: .75 }), 0, .6, 0, false);
    stage.scene.add(liquid, mesh(new T.CylinderGeometry(.72, .72, 1.5, 48, 1, true), glassMat(0xeaf6ff, .25), 0, .8, 0, false), mesh(new T.TorusGeometry(.72, .03, 10, 48), std(0xffffff, .2), 0, 1.56, 0).rotateX(Math.PI / 2));
    const drop = mesh(new T.SphereGeometry(.08, 16, 12), std(0x4cc26b, .2), 0, 2.4, 0), pipe = mesh(new T.CylinderGeometry(.07, .03, .8, 16), glassMat(0xffffff, .5), 0, 2.95, 0, false), bulb = mesh(new T.SphereGeometry(.16, 20, 16), std(0xc0453a, .6), 0, 3.4, 0);
    stage.scene.add(drop, pipe, bulb);
    const chart = [...Array(14)].map((_, i) => { const m = mesh(new T.BoxGeometry(.2, .3, .08), std(UI_COL(i + 1), .5), -1.56 + i * .24, .2, 1.35); stage.scene.add(m); return m; });
    stage.onFrame.push((dt, t) => {
      const p = LIQ[liq][0], col = INDS[ind][1](p), mix = shown ? 1 : Math.max(0, k - .25) / .75;
      liquid.material.color.copy(C(0xdfeeff)).lerp(C(col), mix);
      drop.visible = dropping; drop.position.y = 2.5 - ((k * 4) % 1) * 1.3; drop.material.color.copy(C(ind === "universal" ? 0x4cc26b : col));
      chart.forEach((m, i) => { m.visible = ind === "universal"; m.scale.y = shown && i + 1 === p ? 1.8 + Math.sin(t * 5) * .1 : 1; });
      if (dropping && Math.random() < .08) stage.burst({ x: (Math.random() - .5) * .4, y: 1.15, z: .2 }, new T.Color(col).getHex(), 4, .7, .06);
    });
  });
}
