/* Energy Audit: eat a snack, choose an activity and a time, and account for every kilojoule. Bonus: Pedal Power. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, sfx, photoNotes, creditsHTML, miniGame } from "../../../../../../../../engine/lab-kit.js?v=1";

const FOODS = { banana: { kj: 420, col: 0xffd84a, name: () => L("Banana", "Plátano") }, choc: { kj: 1000, col: 0x6b3b1f, name: () => L("Chocolate bar", "Chocolatina") }, water: { kj: 0, col: 0x7cc4ff, name: () => L("Glass of water", "Vaso de agua") } };
const ACTS = { sit: { rate: 6, speed: 0, name: () => L("Sitting", "Sentado") }, walk: { rate: 17, speed: 4, name: () => L("Walking", "Caminando") }, run: { rate: 42, speed: 11, name: () => L("Running", "Corriendo") } };

export function orient(host) {
  host.innerHTML = `<svg viewBox="0 0 320 110" style="width:100%;height:auto" role="img" aria-label="${L("Chemical energy in food moves to movement and heat", "La energía química de la comida pasa a movimiento y calor")}">
  <rect x="8" y="32" width="84" height="46" rx="12" fill="#ffb02e"/><rect x="220" y="6" width="92" height="42" rx="12" fill="#35d0ff"/><rect x="220" y="62" width="92" height="42" rx="12" fill="#ff5468"/>
  <path d="M96 55h50c30 0 30-28 70-28M146 55c30 0 30 28 70 28" fill="none" stroke="currentColor" stroke-width="4"/>
  <g font-size="12" font-weight="800" fill="#111" text-anchor="middle"><text x="50" y="59">${L("food", "comida")}</text><text x="266" y="31">${L("movement", "movimiento")}</text><text x="266" y="87">${L("heat", "calor")}</text></g></svg>`;
}
export function observation(host, sim) {
  photoNotes(host, sim, [
    { id: "banana", src: "photos/banana.jpg", alt: L("Bananas", "Plátanos"), note: L("Fruit grew using sunlight. Its sugars are a store you can eat.", "La fruta creció con luz solar. Sus azúcares son un almacén que se come.") },
    { id: "choc", src: "photos/choc.jpg", alt: L("Chocolate bar", "Chocolatina"), note: L("Small but packed with sugar and fat.", "Pequeña pero llena de azúcar y grasa.") },
    { id: "runner", src: "photos/runner.jpg", alt: L("Sprinters", "Velocistas"), note: L("Fast movement, flushed skin and sweat. Not all the energy becomes movement.", "Movimiento rápido, piel roja y sudor. No toda la energía se vuelve movimiento.") },
  ], creditsHTML([
    [L("Bananas", "Plátanos"), "Wilfredor", "CC0", ""], [L("Chocolate bar", "Chocolatina"), "Evan-Amos", L("Public domain", "Dominio público"), ""],
    [L("Sprinters", "Velocistas"), "André Zehetbauer", "CC BY-SA 2.0", "https://creativecommons.org/licenses/by-sa/2.0"],
  ]));
}
export function investigate(host, sim) {
  host.innerHTML = ""; const s = sim.state; s.runs = s.runs || [];
  let food = "banana", act = "walk", mins = 10, k = 0, running = false, stage = null;
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Snacker", "Picador"), L("Athlete", "Atleta"), L("Coach", "Entrenador"), L("Energy Scientist", "Científico de la energía")],
    missions: [["acts", L("Compare 2 activities", "Compara 2 actividades")], ["water", L("Test the water", "Prueba el agua")], ["use", L("Use a whole snack", "Gasta un tentempié entero")]] });
  const used = ui.chip(L("Energy used", "Energía usada")), left = ui.chip(L("Left over", "Sobra")), heat = ui.chip(L("Heat", "Calor"));
  const out = () => { const e = FOODS[food].kj, need = ACTS[act].rate * mins, u = Math.min(e, need); return { e, need, u, left: e - u, heat: Math.round(u * .75), move: u - Math.round(u * .75) }; };
  ui.dock.append(
    choice(L("1. Snack", "1. Tentempié"), Object.entries(FOODS).map(([i, v]) => [i, `${v.name()} (${v.kj} kJ)`]), food, v => { food = v; k = 0; }),
    choice(L("2. Activity", "2. Actividad"), Object.entries(ACTS).map(([i, v]) => [i, v.name()]), act, v => { act = v; k = 0; }),
    row(L("3. Time, then go", "3. Tiempo y adelante"), slider(L("Minutes", "Minutos"), { min: 5, max: 60, step: 5, value: mins, fmt: v => v + " min" }, v => { mins = v; k = 0; }),
      button(L("Start the activity", "Empezar la actividad"), () => { if (running) return; k = 0; running = true; sfx("pop"); }, "go")));
  function finish() {
    running = false; const o = out();
    sim.recordTrial({ food: FOODS[food].name(), act: ACTS[act].name(), mins, used: o.u, move: o.move, heat: o.heat, left: o.left });
    s.runs.push(act); if (new Set(s.runs).size >= 2) ui.done("acts");
    if (food === "water") ui.done("water"); if (o.e && o.left === 0) ui.done("use"); sim.saveState();
    ui.msg(food === "water" ? L("Water gives 0 kJ. It helps your body work but it is not a fuel.", "El agua da 0 kJ. Ayuda al cuerpo, pero no es un combustible.") : o.need > o.e ? L(`The snack ran out: you needed ${o.need} kJ. The rest comes from stores such as fat.`, `El tentempié se acabó: necesitabas ${o.need} kJ. El resto sale de reservas como la grasa.`) : L(`${o.u} kJ used: ${o.move} kJ movement and ${o.heat} kJ heat. ${o.left} kJ is still stored.`, `${o.u} kJ usados: ${o.move} kJ en movimiento y ${o.heat} kJ en calor. Quedan ${o.left} kJ almacenados.`), "good");
  }
  const clock = setInterval(() => {
    if (!ui.root.isConnected) return clearInterval(clock);
    if (running) { k = Math.min(1, k + .02); if (k >= 1) finish(); }
    const o = out(); used.set(Math.round(o.u * k) + " kJ"); left.set(Math.round(o.e - o.u * k) + " kJ"); heat.set(Math.round(o.heat * k) + " kJ");
  }, 80);
  ui.msg(L("Choose a snack and an activity, then start.", "Elige tentempié y actividad y empieza."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .5, phi: 1.2, dist: 6.4, target: [0, 1.1, 0] }, limits: { minDist: 4, maxDist: 11 } });
    if (!stage) return; labSet(stage, { radius: 3.4 });
    const skin = std(0xf2b48c, .65), kitM = std(0x2bd4a0, .45), body = new T.Group();
    const limb = (x, y, len, r, m) => { const g = new T.Group(); g.position.set(x, y, 0); g.add(mesh(new T.CylinderGeometry(r, r * .8, len, 14), m, 0, -len / 2, 0)); body.add(g); return g; };
    const head = mesh(new T.SphereGeometry(.26, 32, 24), skin.clone(), 0, 1.9, 0), trunk = mesh(new T.CylinderGeometry(.26, .2, .7, 24), kitM, 0, 1.3, 0); body.add(head, trunk);
    const legs = [limb(-.13, .95, .85, .1, skin), limb(.13, .95, .85, .1, skin)], arms = [limb(-.34, 1.6, .65, .07, skin), limb(.34, 1.6, .65, .07, skin)];
    stage.scene.add(body);
    const belt = mesh(new T.BoxGeometry(1.2, .14, 2.2), std(0x222b40, .8), 0, .03, 0); stage.scene.add(belt);
    const stripes = [...Array(7)].map((_, i) => { const m = mesh(new T.BoxGeometry(1.1, .02, .08), std(0x35d0ff, .5), 0, .11, -1 + i * .32, false); stage.scene.add(m); return m; });
    const snack = mesh(new T.SphereGeometry(.26, 24, 18), std(0xffd84a, .4), 1.5, .4, .3); stage.scene.add(snack);
    const bar = (x, col, label) => { const m = mesh(new T.BoxGeometry(.3, 1, .3), std(col, .3, .1, { emissive: C(col), emissiveIntensity: .4 }), x, 0, -.3); const t = tag(label, "#fff", .75); t.position.set(x, 2.55, -.3); stage.scene.add(m, t); return m; };
    const b1 = bar(-1.9, 0x35d0ff, L("Movement", "Movimiento")), b2 = bar(-1.2, 0xff5468, L("Heat", "Calor"));
    let phase = 0;
    stage.onFrame.push(dt => {
      const o = out(), sp = running ? ACTS[act].speed : 0, sw = Math.sin(phase) * Math.min(1, sp / 8);
      phase += dt * (3 + sp * .9);
      legs[0].rotation.x = sw; legs[1].rotation.x = -sw; arms[0].rotation.x = -sw; arms[1].rotation.x = sw; body.position.y = Math.abs(sw) * .08; body.rotation.x = sp > 8 ? .18 : 0;
      stripes.forEach(m => { m.position.z -= dt * sp * .35; if (m.position.z < -1) m.position.z += 2.24; });
      head.material.color.copy(C(0xf2b48c)).lerp(C(0xff5a4a), k * Math.min(1, o.u / 700));
      snack.material.color.copy(C(FOODS[food].col)); snack.scale.setScalar(Math.max(.15, 1 - (o.e ? o.u * k / o.e : 0) * .85));
      [[b1, o.move], [b2, o.heat]].forEach(([m, v]) => { const hh = Math.max(.02, v * k / 750 * 2.2); m.scale.y = hh; m.position.y = hh / 2; });
      if (running && sp && Math.random() < sp * .012) stage.burst({ x: (Math.random() - .5) * .5, y: 1.7, z: .2 }, 0x9fd8ff, 3, .6, .06);
    });
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); pedalPower(bonus);
}
/* Bonus: press left or right in time with the pedal marker to keep a lamp lit. */
function pedalPower(host) {
  miniGame(host, {
    title: L("Pedal Power", "Energía a pedales"), how: L("Press Left or Right when the marker reaches that pedal's green zone.", "Pulsa Izquierda o Derecha cuando el marcador llegue a la zona verde de ese pedal."),
    keys: [["ArrowLeft", L("◀ Left pedal", "◀ Pedal izquierdo")], ["ArrowRight", L("Right pedal ▶", "Pedal derecho ▶")]],
    make(api) {
      let x = .5, dir = 1, speed = .42, glow = 0, used = false, W = 1;
      const press = side => {
        const inZone = side < 0 ? x < .2 && dir < 0 : x > .8 && dir > 0;
        if (inZone && !used) { used = true; glow = Math.min(1, glow + .2); speed = Math.min(.9, speed + .025); api.good(L("Kinetic energy to electrical transfer: the lamp brightens.", "La energía cinética se transfiere a eléctrica: la lámpara brilla más.")); }
        else api.bad(L("Missed the push. Energy stays in your chemical store until you move.", "Empuje perdido. La energía sigue en tu almacén químico hasta que te mueves."));
      };
      return {
        key(k) { press(k === "ArrowLeft" ? -1 : 1); },
        tap(px) { press(px < W / 2 ? -1 : 1); },
        step(dt) { x += dir * speed * dt; if (x > 1) { x = 1; dir = -1; used = false; } if (x < 0) { x = 0; dir = 1; used = false; } glow = Math.max(0, glow - dt * .07); },
        draw(g, w, hh) {
          W = w; const y = hh * .7, px = 30 + x * (w - 60);
          const gr = g.createRadialGradient(w / 2, hh * .34, 4, w / 2, hh * .34, 40 + glow * 130); gr.addColorStop(0, `rgba(255,213,74,${.25 + glow * .75})`); gr.addColorStop(1, "rgba(255,213,74,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, hh);
          g.fillStyle = `rgb(255,${200 + glow * 50},${90 + glow * 100})`; g.beginPath(); g.arc(w / 2, hh * .34, 26, 0, 7); g.fill(); g.fillStyle = "#8fa3c8"; g.fillRect(w / 2 - 13, hh * .34 + 24, 26, 18);
          g.fillStyle = "#1d2944"; g.fillRect(30, y - 9, w - 60, 18); g.fillStyle = "rgba(43,240,160,.55)"; g.fillRect(30, y - 9, (w - 60) * .2, 18); g.fillRect(30 + (w - 60) * .8, y - 9, (w - 60) * .2, 18);
          g.fillStyle = "#fff"; g.beginPath(); g.arc(px, y, 14, 0, 7); g.fill();
        },
      };
    },
  });
}
