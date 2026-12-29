/* Fossil Time Machine: lay down plants or sea life, bury it, wait millions of years, then drill and burn. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, sfx, glassMat, rng } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

export function simulation(host, api) {
  const s = api.state; s.made = s.made || {};
  let life = "swamp", layers = 0, years = 0, out = false, burning = 0, stage = null, deposit, sand = [], bits = [], rig, sea, smoke = [];
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Digger", "Excavador"), L("Geologist", "Geólogo"), L("Time Traveller", "Viajero del tiempo"), L("Fuel Expert", "Experto en combustibles")],
    missions: [["coal", L("Make coal", "Forma carbón")], ["oil", L("Make oil and gas", "Forma petróleo y gas")], ["burn", L("Burn your fuel", "Quema tu combustible")], ["renew", L("Beat the clock", "Gana al reloj")]] });
  const yc = ui.chip(L("Time passed", "Tiempo")), dc = ui.chip(L("Layers above", "Capas encima"));
  const reset = () => { layers = 0; years = 0; out = false; burning = 0; ui.msg(life === "swamp" ? L("A swamp forest. Plants are dying and falling into the mud.", "Un bosque pantanoso. Las plantas mueren y caen al barro.") : L("A warm sea. Tiny dead plankton sink to the sea bed.", "Un mar cálido. El plancton muerto se hunde al fondo.")); };
  const ys = slider(L("Wait (millions of years)", "Espera (millones de años)"), { min: 0, max: 300, step: 20, value: 0, fmt: v => v }, v => { years = v; if (years >= 100 && layers >= 3) sfx("ok"); });
  ui.dock.append(
    choice(L("1. What dies here?", "1. ¿Qué muere aquí?"), [["swamp", L("Swamp plants", "Plantas de pantano")], ["sea", L("Sea plankton", "Plancton marino")]], life, v => { life = v; ys.input.value = 0; ys.input.dispatchEvent(new Event("input")); reset(); }),
    row(L("2. Bury it", "2. Entiérralo"), button(L("Add a layer of mud and rock", "Añadir capa de barro y roca"), () => { if (layers < 5) { layers++; sfx("pop"); ui.msg(layers < 3 ? L("More layers means more pressure and heat.", "Más capas, más presión y calor.") : L("Deep, hot and squashed. Now give it time.", "Profundo, caliente y aplastado. Ahora dale tiempo."), "good"); } })),
    row(L("3. Time", "3. Tiempo"), ys),
    row(L("4. Use it", "4. Úsalo"), button(L("Drill and dig", "Perforar y excavar"), drill, "go"), button(L("Burn it", "Quemarlo"), burn)),
    row(L("5. You burned it all. When is it replaced?", "5. Lo has quemado todo. ¿Cuándo se repone?"), ...[[L("Next year", "El año que viene"), 0], [L("In 100 years", "En 100 años"), 0], [L("In millions of years", "En millones de años"), 1]].map(([t, ok]) => button(t, () => {
      if (!s.burned) return ui.msg(L("Make some fuel and burn it first.", "Forma combustible y quémalo primero."), "bad");
      if (ok) { ui.msg(L("Millions of years: we use it far faster than it forms, so it is non-renewable.", "Millones de años: lo gastamos mucho más rápido de lo que se forma, así que no es renovable."), "good"); ui.done("renew"); }
      else ui.msg(L("Look at the time slider you needed to make it.", "Mira el tiempo que hizo falta para formarlo."), "bad");
    }))));
  function drill() {
    if (layers < 3) return ui.msg(L("Not buried deeply enough: it has just rotted away.", "No está bastante enterrado: simplemente se ha podrido."), "bad");
    if (years < 100) return ui.msg(L("Far too soon. It is still sludge. Wait millions of years.", "Demasiado pronto. Aún es lodo. Espera millones de años."), "bad");
    out = true; s.made[life] = true; api.save(); sfx("win");
    if (life === "swamp") { ui.done("coal"); ui.msg(L("Coal: solid rock formed from buried land plants.", "Carbón: roca sólida formada de plantas enterradas."), "good"); }
    else { ui.done("oil"); ui.msg(L("Crude oil with natural gas above it, from buried sea organisms.", "Petróleo crudo con gas natural encima, de organismos marinos enterrados."), "good"); }
  }
  function burn() {
    if (!out) return ui.msg(L("Drill and dig first: there is no fuel at the surface.", "Primero excava: no hay combustible en la superficie."), "bad");
    burning = 4; s.burned = true; api.save(); ui.done("burn"); sfx("zap");
    ui.msg(L("Combustion: the chemical store becomes heat and light, and carbon dioxide goes into the air.", "Combustión: la energía química pasa a calor y luz, y el dióxido de carbono va al aire."), "good");
  }
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); yc.set(years + L(" million years", " millones de años")); dc.set(layers); burning = Math.max(0, burning - .1); }, 100);
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .4, phi: 1.25, dist: 7.6, target: [0, 1.3, 0] }, limits: { minDist: 4, maxDist: 12 } });
    if (!stage) return; worldSet(stage, { theme: "swamp", radius: 3.6 });
    deposit = mesh(new T.BoxGeometry(3, .45, 1.8), std(0x5d4a22, .9), 0, .25, 0); stage.scene.add(deposit);
    const r = rng(4);
    for (let i = 0; i < 26; i++) { const g = new T.Group(); g.add(mesh(new T.CylinderGeometry(.02, .03, .34, 8), std(0x7a5a2e, .9), 0, .17, 0), mesh(new T.IcosahedronGeometry(.11, 0), std(0x2fbf6b, .6), 0, .38, 0)); g.position.set((r() - .5) * 2.8, .48, (r() - .5) * 1.6); stage.scene.add(g); bits.push(g); }
    [0x8a6b45, 0x9c8760, 0x6f6a62, 0xa57a52, 0x77808c].forEach((c, i) => { const m = mesh(new T.BoxGeometry(3, .32, 1.8), std(c, .95), 0, 3.4, 0); stage.scene.add(m); sand.push(m); });
    sea = mesh(new T.BoxGeometry(3.02, 1.1, 1.82), glassMat(0x2f86d6, .28), 0, 1, 0, false); stage.scene.add(sea);
    rig = new T.Group(); const steel = std(0xd7dee8, .35, .6); [-.3, .3].forEach(x => { const leg = mesh(new T.CylinderGeometry(.04, .04, 1.7, 8), steel, x * .6, .85, 0); leg.rotation.z = x * .5; rig.add(leg); }); rig.add(mesh(new T.CylinderGeometry(.03, .03, 1.9, 8), steel, 0, .7, 0)); stage.scene.add(rig);
    const flame = mesh(new T.ConeGeometry(.3, .8, 20), std(0xff8a2a, .4, 0, { emissive: C(0xff6a00), emissiveIntensity: 1 }), 2.3, .5, 0); stage.scene.add(flame);
    for (let i = 0; i < 14; i++) { const p = mesh(new T.SphereGeometry(.09, 12, 8), glassMat(0x9aa4b4, .45), 2.3, 1, 0, false); stage.scene.add(p); smoke.push(p); }
    const l1 = tag(L("your deposit", "tu yacimiento"), "#ffd54a", .8); l1.position.set(-2.2, .4, .9); stage.scene.add(l1);
    const l2 = tag("CO₂", "#ff8a9a", .9); l2.position.set(2.3, 2.9, 0); stage.scene.add(l2);
    stage.onFrame.push((dt, t) => {
      const top = .48 + layers * .32, ripe = layers >= 3 && years >= 100;
      sand.forEach((m, i) => { m.visible = i < layers; const ty = .63 + i * .32; m.position.y += (ty - m.position.y) * Math.min(1, dt * 6); });
      deposit.material.color.copy(C(ripe ? (life === "swamp" ? 0x16161a : 0x241a10) : 0x5d4a22)); deposit.material.roughness = ripe ? .3 : .9;
      bits.forEach((b, i) => { b.visible = life === "swamp" && !layers; });
      sea.visible = life === "sea" && !layers;
      rig.visible = out; rig.position.y = top;
      flame.visible = l2.visible = burning > 0; flame.scale.y = 1 + Math.sin(t * 22) * .15;
      smoke.forEach((p, i) => { p.visible = burning > 0; const k = (t * .5 + i / smoke.length) % 1; p.position.set(2.3 + Math.sin(i * 3 + t) * .25 * k, .9 + k * 2, Math.cos(i * 5) * .2 * k); p.scale.setScalar(.5 + k * 1.6); });
    });
  });
  reset();
}
