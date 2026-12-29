/* Energy Shift: pick a real event, say which store empties and which fill, run it and watch 100 J move. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, sfx, glowSprite } from "../../../../../../../../engine/lab-kit.js?v=1";

const STORES = [["chem", 0xffb02e, () => L("Chemical", "Química")], ["kin", 0x35d0ff, () => L("Kinetic", "Cinética")], ["therm", 0xff5468, () => L("Thermal", "Térmica")], ["grav", 0x9d7bff, () => L("Gravitational", "Gravitatoria")]];
const EVENTS = {
  run: { name: () => L("Sprinter runs", "Atleta corre"), from: "chem", out: { kin: 25, therm: 75 } },
  climb: { name: () => L("Climb the stairs", "Subir escaleras"), from: "chem", out: { grav: 25, therm: 75 } },
  drop: { name: () => L("Ball falls", "Cae una pelota"), from: "grav", out: { kin: 90, therm: 10 } },
  brake: { name: () => L("Bike brakes", "Frena la bici"), from: "kin", out: { therm: 100 } },
};

export function simulation(host, api) {
  const s = api.state; s.ran = s.ran || {};
  let ev = "run", pick = null, k = 0, running = false, towers = {}, stage = null, hero = null, ball = null;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Spotter", "Observador"), L("Tracker", "Rastreador"), L("Energy Accountant", "Contable de energía"), L("Energy Master", "Maestro de la energía")],
    missions: [["trace", L("Trace 3 transfers", "Sigue 3 transferencias")], ["waste", L("Find the wasted energy", "Halla la energía desperdiciada")], ["total", L("Check the total", "Comprueba el total")]] });
  const tot = ui.chip(L("Total energy", "Energía total"));
  const note = h("p", "lk-note", L("Food is a chemical store. Water is not: it has no energy to give.", "La comida es un almacén químico. El agua no: no aporta energía."));
  ui.dock.append(
    choice(L("1. Choose an event", "1. Elige un suceso"), Object.entries(EVENTS).map(([i, v]) => [i, v.name()]), ev, v => { ev = v; reset(); }),
    row(L("2. Which store fills most with USEFUL energy?", "2. ¿Qué almacén recibe más energía ÚTIL?"), ...STORES.map(([id, , n]) => button(n(), () => { pick = id; ui.msg(L("Prediction saved. Now run it.", "Predicción guardada. Ahora ejecútalo.")); }))),
    row(L("3. Run", "3. Ejecuta"), button(L("Run the transfer", "Ejecutar la transferencia"), go, "go")),
    row(L("4. 100 J went in. How much is there altogether now?", "4. Entraron 100 J. ¿Cuántos hay en total ahora?"), ...["25 J", "75 J", "100 J"].map(t => button(t, () => {
      if (!Object.keys(s.ran).length) return ui.msg(L("Run a transfer first.", "Ejecuta primero una transferencia."), "bad");
      if (t === "100 J") { ui.msg(L("100 J. Energy is never destroyed, only moved between stores.", "100 J. La energía no se destruye, solo cambia de almacén."), "good"); ui.done("total"); }
      else ui.msg(L("Add every tower together, the thermal one too.", "Suma todas las torres, también la térmica."), "bad");
    }))), note);
  function levels() { const e = EVENTS[ev], o = { chem: 0, kin: 0, therm: 0, grav: 0 }; o[e.from] = 100 * (1 - k); for (const i in e.out) o[i] += e.out[i] * k; return o; }
  function reset() { k = 0; running = false; pick = null; ui.msg(L("Predict, then run.", "Predice y ejecuta.")); }
  function go() {
    if (running) return;
    if (!pick) return ui.msg(L("Make your prediction first.", "Haz primero tu predicción."), "bad");
    k = 0; running = true; sfx("pop");
  }
  function finish() {
    running = false; const e = EVENTS[ev]; s.ran[ev] = true; api.save();
    const useful = Object.keys(e.out).find(i => i !== "therm") || "therm", n = STORES.find(x => x[0] === useful)[2]().toLowerCase();
    const ok = pick === useful;
    ui.msg(ev === "brake" ? L("All 100 J ended as thermal energy in the brakes and tyres.", "Los 100 J acaban como energía térmica en frenos y ruedas.") : L(`${e.out[useful]} J useful (${n}), ${e.out.therm} J wasted as heat.${ok ? " Good prediction." : ""}`, `${e.out[useful]} J útiles (${n}), ${e.out.therm} J perdidos como calor.${ok ? " Buena predicción." : ""}`), "good");
    if (Object.keys(s.ran).length >= 3) ui.done("trace");
    if (e.out.therm) ui.done("waste");
  }
  const clock = setInterval(() => {
    if (!ui.root.isConnected) return clearInterval(clock);
    if (running) { k = Math.min(1, k + .025); if (k >= 1) finish(); }
    tot.set("100 J");
  }, 60);
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .25, phi: 1.2, dist: 7.4, target: [0, 1.2, 0] }, limits: { minDist: 4, maxDist: 12 } });
    if (!stage) return; labSet(stage, { radius: 3.6 });
    STORES.forEach(([id, col, n], i) => {
      const x = -2.1 + i * 1.4;
      stage.scene.add(mesh(new T.CylinderGeometry(.34, .34, 2.4, 32, 1, true), new T.MeshPhysicalMaterial({ color: C(0xffffff), transparent: true, opacity: .16, roughness: .05, side: T.DoubleSide, depthWrite: false }), x, 1.2, -.6, false));
      const fill = mesh(new T.CylinderGeometry(.3, .3, 1, 32), std(col, .3, .1, { emissive: C(col), emissiveIntensity: .45 }), x, 0, -.6); stage.scene.add(fill);
      const glow = glowSprite(col, 1); glow.position.set(x, 0, -.6); stage.scene.add(glow);
      const lab = tag(n(), "#fff", .85); lab.position.set(x, 2.75, -.6); stage.scene.add(lab);
      towers[id] = { fill, glow };
    });
    hero = new T.Group(); const skin = std(0xf2b48c, .7), kit = std(0x2bd4a0, .5);
    hero.add(mesh(new T.SphereGeometry(.2, 24, 18), skin, 0, .92, 0), mesh(new T.CylinderGeometry(.16, .2, .46, 20), kit, 0, .5, 0));
    const legs = [-.1, .1].map(x => { const g = new T.Group(); g.position.set(x, .3, 0); g.add(mesh(new T.CylinderGeometry(.06, .05, .34, 12), skin, 0, -.15, 0)); hero.add(g); return g; });
    hero.position.set(0, 0, 1.2); stage.scene.add(hero);
    ball = mesh(new T.SphereGeometry(.24, 32, 24), std(0xffd54a, .3, .2), 0, .3, 1.2); stage.scene.add(ball);
    stage.onFrame.push((dt, t) => {
      const lv = levels();
      for (const id in towers) { const v = lv[id] / 100, f = towers[id].fill; f.scale.y = Math.max(.01, v * 2.3); f.position.y = v * 1.15; towers[id].glow.position.y = v * 2.3; towers[id].glow.material.opacity = v; }
      const person = ev === "run" || ev === "climb"; hero.visible = person; ball.visible = !person;
      if (person) { const sw = running ? Math.sin(t * 14) * .8 : 0; legs[0].rotation.x = sw; legs[1].rotation.x = -sw; hero.position.x = ev === "run" ? -1.5 + k * 3 : -1 + k * 2; hero.position.y = ev === "climb" ? k * .9 : Math.abs(sw) * .08; }
      else { ball.position.y = ev === "drop" ? .24 + 2 * (1 - k * k) : .24; ball.position.x = ev === "brake" ? -1.6 + 3 * (1 - (1 - k) * (1 - k)) : 0; ball.rotation.z = ev === "brake" ? -ball.position.x * 4 : 0; }
      if (running && ev === "brake" && Math.random() < .2) stage.burst(ball.position, 0xff5468, 6, 1, .08);
    });
  });
  reset();
}
