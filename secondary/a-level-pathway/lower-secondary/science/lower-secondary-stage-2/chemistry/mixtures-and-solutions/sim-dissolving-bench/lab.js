/* Dissolving Bench: add solids to water, watch the particles, filter it, and weigh before and after. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, sfx, reduced, rng, glassMat } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

const SOLIDS = {
  salt: { col: 0xffffff, sol: true, name: () => L("Salt", "Sal") },
  sugar: { col: 0xffe2a8, sol: true, name: () => L("Sugar", "Azúcar") },
  sand: { col: 0xc79a55, sol: false, name: () => L("Sand", "Arena") },
  chalk: { col: 0xdfe8ff, sol: false, cloudy: true, name: () => L("Chalk powder", "Polvo de tiza") },
};

export function simulation(host, api) {
  const s = api.state; s.tried = s.tried || {}; s.filtered = s.filtered || {};
  let solid = "salt", added = false, progress = 0, temp = 20, stirring = 0, filtered = false, lens = false, stage = null, grains = [], water, flaskDots = [], funnel, clock;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Bench Helper", "Ayudante"), L("Mixer", "Mezclador"), L("Solution Solver", "Solucionador"), L("Particle Pro", "Experto en partículas")],
    missions: [["dissolve", L("Dissolve two solids", "Disuelve dos sólidos")], ["heat", L("Hot vs cold race", "Carrera frío contra calor")], ["filter", L("Filter a solution and a mixture", "Filtra una disolución y una mezcla")], ["mass", L("Find the hidden mass", "Encuentra la masa oculta")]] });
  const massChip = ui.chip(L("Balance", "Balanza")), doneChip = ui.chip(L("Dissolved", "Disuelto"));
  const stirB = button(L("Stir", "Remover"), () => { if (!added) return ui.msg(L("Add a solid first.", "Añade primero un sólido."), "bad"); stirring = 2.5; });
  ui.dock.append(choice(L("1. Choose a solid (solute?)", "1. Elige un sólido (¿soluto?)"), Object.entries(SOLIDS).map(([k, v]) => [k, v.name()]), solid, k => { solid = k; reset(); }),
    row(L("2. Mix it", "2. Mézclalo"), button(L("Add 5 g to 100 g of water", "Añadir 5 g a 100 g de agua"), add, "go"), stirB, button(L("Zoom to particles", "Ver partículas"), b => { lens = !lens; b.setAttribute("aria-pressed", String(lens)); view(); })),
    row(null, slider(L("Water temperature", "Temperatura del agua"), { min: 10, max: 80, step: 5, value: temp, fmt: v => v + " °C" }, v => temp = v)),
    row(L("3. Separate", "3. Separa"), button(L("Pour through filter paper", "Filtrar con papel"), filter), button(L("Empty the beaker", "Vaciar el vaso"), reset)));
  const sm = () => SOLIDS[solid];
  const log = { times: {} };
  function weigh() { massChip.set(added ? "105 g" : "100 g"); doneChip.set(added && sm().sol ? Math.round(progress * 100) + "%" : added ? "0%" : "-"); }
  function reset() {
    added = false; progress = 0; filtered = false; stirring = 0; weigh(); log.t = 0;
    ui.msg(L("Clean beaker: 100 g of water.", "Vaso limpio: 100 g de agua."));
    grains.forEach(g => g.visible = false); flaskDots.forEach(g => g.visible = false);
  }
  function add() {
    if (added) return ui.msg(L("One portion at a time. Empty the beaker to restart.", "Una porción cada vez. Vacía el vaso para empezar."), "bad");
    added = true; progress = 0; filtered = false; log.t = 0;
    grains.forEach((g, i) => { g.visible = true; g.material.color.copy(C(sm().col)); g.userData.y = 2.6 + (i % 9) * .08; });
    weigh(); sfx("pop");
    ui.msg(sm().sol ? L(`${sm().name()} is going in. Stir and watch.`, `Entra ${sm().name().toLowerCase()}. Remueve y observa.`) : L(`${sm().name()} is going in. Does it disappear?`, `Entra ${sm().name().toLowerCase()}. ¿Desaparece?`));
  }
  function filter() {
    if (!added) return ui.msg(L("There is nothing to filter yet.", "Todavía no hay nada que filtrar."), "bad");
    if (sm().sol && progress < 1) return ui.msg(L("Wait until it has fully dissolved. Stir it!", "Espera a que se disuelva del todo. ¡Remueve!"), "bad");
    filtered = true; s.filtered[sm().sol ? "sol" : "mix"] = true; api.save();
    flaskDots.forEach(d => d.visible = sm().sol);
    ui.msg(sm().sol ? L(`The ${sm().name().toLowerCase()} passed through: dissolved particles are smaller than the holes. Nothing is left on the paper.`, `El soluto (${sm().name().toLowerCase()}) pasó: las partículas disueltas son más pequeñas que los poros. No queda nada en el papel.`) : L(`The ${sm().name().toLowerCase()} stayed on the paper: it never dissolved.`, `${sm().name()} se quedó en el papel: nunca se disolvió.`), "good");
    if (s.filtered.sol && s.filtered.mix) ui.done("filter");
  }
  function view() {
    if (!stage) return ui.msg(L("Dissolved particles spread out between the water particles.", "Las partículas disueltas se reparten entre las de agua."));
    stage.flyTo(lens ? { dist: 2.6, target: [0, .9, 0], phi: 1.5, theta: 0 } : { dist: 6.5, target: [.6, 1.1, 0], phi: 1.2, theta: .2 });
    if (lens) ui.msg(sm().sol && progress >= 1 ? L("The solute has not gone: its particles are spread between the water particles, too small to see.", "El soluto no ha desaparecido: sus partículas están repartidas entre las del agua, demasiado pequeñas para verlas.") : L("The solid is still in clumps of many particles.", "El sólido sigue en grumos de muchas partículas."), "good");
  }
  const massRow = row(L("4. You added 5 g and it dissolved completely. What does the beaker's contents weigh now?", "4. Añadiste 5 g y se disolvió todo. ¿Cuánto pesa ahora el contenido del vaso?"),
    ...[["100 g", false], ["105 g", true], ["95 g", false]].map(([t, ok]) => button(t, () => {
      if (!s.tried.salt && !s.tried.sugar) return ui.msg(L("Dissolve something first, then answer.", "Disuelve algo primero y luego responde."), "bad");
      if (ok) { ui.msg(L("105 g: nothing is lost when something dissolves. The solute is still there.", "105 g: al disolver no se pierde nada. El soluto sigue ahí."), "good"); ui.done("mass"); }
      else ui.msg(L("Check the balance after it dissolves. Invisible is not the same as gone.", "Mira la balanza cuando se disuelva. Invisible no es lo mismo que desaparecido."), "bad");
    })));
  ui.dock.append(massRow);
  const times = h("p", "lk-note", L("Race: dissolve the same solid once below 30 °C and once above 60 °C, stirring both times.", "Carrera: disuelve el mismo sólido por debajo de 30 °C y por encima de 60 °C, removiendo las dos veces.")); ui.dock.append(times);
  const race = {};
  /* model on a wall clock: dissolving speed rises with temperature and stirring */
  clock = setInterval(() => {
    if (!ui.root.isConnected) return clearInterval(clock);
    stirring = Math.max(0, stirring - .1);
    if (added && sm().sol && progress < 1) {
      progress = Math.min(1, progress + .1 * (.025 + temp * .0016) * (stirring > 0 ? 2.6 : 1)); log.t += .1; if (temp <= 30) log.cold = true; if (temp >= 60) log.hot = true;
      weigh();
      if (progress >= 1) {
        s.tried[solid] = true; api.save(); sfx("ok");
        const secs = log.t.toFixed(1); ui.msg(L(`Dissolved in ${secs} s. It is now a solution: ${sm().name().toLowerCase()} is the solute, water is the solvent.`, `Disuelto en ${secs} s. Ahora es una disolución: ${sm().name().toLowerCase()} es el soluto y el agua el disolvente.`), "good");
        if (temp <= 30) race[solid + "c"] = secs; if (temp >= 60) race[solid + "h"] = secs;
        if (race[solid + "c"] && race[solid + "h"]) { times.textContent = L(`${sm().name()}: cold ${race[solid + "c"]} s, hot ${race[solid + "h"]} s. Hot water dissolves faster.`, `${sm().name()}: frío ${race[solid + "c"]} s, caliente ${race[solid + "h"]} s. El agua caliente disuelve más rápido.`); ui.done("heat"); }
        if (s.tried.salt && s.tried.sugar) ui.done("dissolve");
      }
    }
  }, 100);
  reset();
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .2, phi: 1.2, dist: 6.5, target: [.6, 1.1, 0] }, limits: { minDist: 2, maxDist: 11 }, swayAmp: .08 });
    if (!stage) return;
    worldSet(stage, { theme: "hall", radius: 3.6 });
    const add3 = (geo, m, x, y, z) => { const o = mesh(geo, m, x, y, z, false); stage.scene.add(o); return o; };
    add3(new T.CylinderGeometry(.95, .95, 2.0, 48, 1, true), glassMat(0xcfe8ff, .22), 0, 1.05, 0);
    add3(new T.TorusGeometry(.95, .03, 8, 48), std(0xe8f4ff, .1, .4), 0, 2.05, 0).rotation.x = Math.PI / 2;
    water = add3(new T.CylinderGeometry(.9, .9, 1.4, 48), new T.MeshPhysicalMaterial({ color: C(0x3d9be9), transparent: true, opacity: .26, roughness: .05, depthWrite: false }), 0, .76, 0);
    const rod = add3(new T.CylinderGeometry(.045, .045, 2.2, 10), std(0xdfe9f7, .2, .6), .4, 1.6, 0);
    const r = rng(3), gg = new T.IcosahedronGeometry(.05, 0), wg = new T.SphereGeometry(.026, 8, 6), wm = std(0x8fd0ff, .3);
    for (let i = 0; i < 110; i++) { const g = mesh(gg, std(0xffffff, .5), 0, 0, 0); g.userData = { a: r() * 6.28, d: Math.sqrt(r()) * .78, h: r(), rest: r() * .2, y: 2.6 }; g.visible = false; stage.scene.add(g); grains.push(g); }
    const wp = []; for (let i = 0; i < 130; i++) { const w = mesh(wg, wm, 0, 0, 0, false); w.userData = { a: r() * 6.28, d: Math.sqrt(r()) * .82, h: r(), v: r() }; stage.scene.add(w); wp.push(w); }
    /* filter funnel and flask */
    funnel = add3(new T.CylinderGeometry(.55, .08, .7, 32, 1, true), std(0xf4efe0, .9, 0, { side: T.DoubleSide }), 2.3, 1.75, 0);
    add3(new T.CylinderGeometry(.22, .72, 1.3, 36, 1, true), glassMat(0xcfe8ff, .25), 2.3, .68, 0);
    const filt = add3(new T.CylinderGeometry(.45, .68, .6, 36), new T.MeshPhysicalMaterial({ color: C(0x3d9be9), transparent: true, opacity: .4, depthWrite: false }), 2.3, .34, 0);
    const residue = add3(new T.CylinderGeometry(.22, .1, .16, 20), std(0xc79a55, 1), 2.3, 1.55, 0);
    for (let i = 0; i < 40; i++) { const d = mesh(gg, std(0xffffff, .5), 2.3 + (r() - .5) * .7, .1 + r() * .5, (r() - .5) * .7); d.visible = false; stage.scene.add(d); flaskDots.push(d); }
    const l1 = tag(L("beaker", "vaso"), "#35d0ff", .8); l1.position.set(0, 2.45, 0); stage.scene.add(l1);
    const l2 = tag(L("filtrate", "filtrado"), "#ffd54a", .8); l2.position.set(2.3, 2.45, 0); stage.scene.add(l2);
    let ang = 0;
    stage.onFrame.push((dt, t) => {
      const still = reduced(); ang += dt * (stirring > 0 ? 5 : .25) * (still ? 0 : 1);
      rod.position.set(Math.cos(stirring > 0 ? ang : 0) * .45, 1.55, Math.sin(stirring > 0 ? ang : 0) * .45);
      water.visible = !filtered; filt.visible = filtered; residue.visible = filtered && !sm().sol; if (residue.visible) residue.material.color.copy(C(sm().col));
      water.material.opacity = sm().cloudy && added ? .62 : .26; water.material.color.copy(C(sm().cloudy && added ? 0xdfe8f5 : 0x3d9be9));
      const speed = .3 + temp / 40;
      wp.forEach(w => { const u = w.userData, a = u.a + ang + (still ? 0 : Math.sin(t * speed * 2 + u.v * 9) * .25); w.visible = !filtered; w.position.set(Math.cos(a) * u.d, .15 + u.h * 1.2 + (still ? 0 : Math.sin(t * speed * 3 + u.v * 20) * .05), Math.sin(a) * u.d); });
      grains.forEach((g, i) => {
        if (!added) return; const u = g.userData; u.y = Math.max(.12 + u.rest, u.y - dt * 2.2);
        const gone = sm().sol && i / grains.length < progress, a = u.a + ang;
        if (gone) { g.scale.setScalar(.45); g.position.set(Math.cos(a) * u.d, .15 + u.h * 1.2 + (still ? 0 : Math.sin(t * speed * 3 + i) * .06), Math.sin(a) * u.d); }
        else { g.scale.setScalar(1.2); const float = !sm().sol && stirring > 0 || sm().cloudy; g.position.set(Math.cos(a) * u.d * .8, float ? .2 + u.h * 1.1 : u.y, Math.sin(a) * u.d * .8); }
        g.visible = !filtered;
      });
    });
  });
}
