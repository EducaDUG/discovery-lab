/* Energy Audit: eat a snack, then walk, run or sit through the town and account for every kilojoule. Bonus: Pedal Power. */
import { L, T, C, loadThree, hud, h, button, choice, row, slider, std, mesh, sfx, muteButton, photoNotes, creditsHTML } from "../../../../../../../../engine/lab-kit.js?v=1";
import { makeWorld, makeAthlete, makeBike, energyCSS, energyBars, holdButton, glowSprite } from "../energy-world.js?v=4";

const FOODS = { banana: { kj: 420, col: 0xffd84a, name: () => L("Banana", "Plátano") }, choc: { kj: 1000, col: 0x6b3b1f, name: () => L("Chocolate bar", "Chocolatina") }, water: { kj: 0, col: 0x7cc4ff, name: () => L("Glass of water", "Vaso de agua") } };
const ACTS = { sit: { rate: 6, speed: 0, kmh: 0, name: () => L("Sitting", "Sentado") }, walk: { rate: 17, speed: 3, kmh: 5, name: () => L("Walking", "Caminando") }, run: { rate: 42, speed: 8.5, kmh: 10, name: () => L("Running", "Corriendo") } };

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
  host.innerHTML = ""; energyCSS(); const s = sim.state; s.runs = s.runs || [];
  let food = "banana", act = "walk", mins = 10, k = 0, running = false, stage = null, lane = 0;
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Snacker", "Picador"), L("Athlete", "Atleta"), L("Coach", "Entrenador"), L("Energy Scientist", "Científico de la energía")],
    missions: [["acts", L("Compare 2 activities", "Compara 2 actividades")], ["water", L("Test the water", "Prueba el agua")], ["use", L("Use a whole snack", "Gasta un tentempié entero")]] });
  ui.view.classList.add("en-view");
  const clockChip = ui.chip(L("Time", "Tiempo")), distChip = ui.chip(L("Distance", "Distancia")), rateChip = ui.chip(L("Power used", "Ritmo"));
  const bars = energyBars(ui.view, [["left", L("In food", "En comida"), "#ffb02e"], ["move", L("Movement", "Movimiento"), "#35d0ff"], ["heat", L("Heat", "Calor"), "#ff5468"]]);
  const go = holdButton(ui.view, L("GO!", "¡YA!"));
  const out = () => { const e = FOODS[food].kj, need = ACTS[act].rate * mins, u = Math.min(e, need); return { e, need, u, left: e - u, heat: Math.round(u * .75), move: u - Math.round(u * .75) }; };
  const reset = () => { if (!running) k = 0; };
  ui.dock.append(
    choice(L("1. Eat a snack", "1. Come un tentempié"), Object.entries(FOODS).map(([i, v]) => [i, `${v.name()} (${v.kj} kJ)`]), food, v => { food = v; reset(); }),
    choice(L("2. Choose what you do", "2. Elige qué haces"), Object.entries(ACTS).map(([i, v]) => [i, v.name()]), act, v => { act = v; reset(); }),
    row(L("3. For how long? Then press GO in the game and steer with the arrows", "3. ¿Cuánto tiempo? Pulsa ¡YA! en el juego y guía con las flechas"), slider(L("Minutes", "Minutos"), { min: 5, max: 60, step: 5, value: mins, fmt: v => v + " min" }, v => { mins = v; reset(); }),
      button(L("◀ Steer left", "◀ Izquierda"), () => { lane = Math.max(-2.6, lane - .9); }), button(L("Steer right ▶", "Derecha ▶"), () => { lane = Math.min(2.6, lane + .9); })));
  ui.view.addEventListener("keydown", e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); lane = Math.max(-2.6, Math.min(2.6, lane + (e.key === "ArrowLeft" ? -.7 : .7))); } });
  function finish() {
    running = false; const o = out(); go.label(L("GO again", "Otra vez"));
    sim.recordTrial({ food: FOODS[food].name(), act: ACTS[act].name(), mins, used: o.u, move: o.move, heat: o.heat, left: o.left });
    s.runs.push(act); if (new Set(s.runs).size >= 2) ui.done("acts");
    if (food === "water") ui.done("water"); if (o.e && o.left === 0) ui.done("use"); sim.saveState(); sfx("win");
    if (stage) stage.cheer();
    ui.msg(food === "water" ? L("Water gives 0 kJ. It helps your body work but it is not a fuel.", "El agua da 0 kJ. Ayuda al cuerpo, pero no es un combustible.") : o.need > o.e ? L(`The snack ran out: you needed ${o.need} kJ. The rest comes from stores such as fat.`, `El tentempié se acabó: necesitabas ${o.need} kJ. El resto sale de reservas como la grasa.`) : L(`${o.u} kJ used: ${o.move} kJ movement and ${o.heat} kJ heat. ${o.left} kJ is still stored.`, `${o.u} kJ usados: ${o.move} kJ en movimiento y ${o.heat} kJ en calor. Quedan ${o.left} kJ almacenados.`), "good");
  }
  let wasHeld = false;
  const tick = setInterval(() => {
    if (!ui.root.isConnected) return clearInterval(tick);
    if (go.held && !wasHeld && !running) { running = true; k = 0; go.label(act === "sit" ? L("Resting...", "Descansando...") : L("Go, go, go!", "¡Vamos!")); sfx("pop"); ui.msg(L("Watch the bars: the food store empties while you move.", "Mira las barras: el almacén de comida se vacía mientras te mueves.")); }
    wasHeld = go.held;
    if (running) { k = Math.min(1, k + .05 / (5 + mins * .13)); if (k >= 1) finish(); }
    const o = out(), max = Math.max(o.e, 420);
    bars.left(o.e - o.u * k, 1000, Math.round(o.e - o.u * k) + " kJ"); bars.move(o.move * k, max * .35, Math.round(o.move * k) + " kJ"); bars.heat(o.heat * k, max * .9, Math.round(o.heat * k) + " kJ");
    clockChip.set(Math.round(mins * k) + " / " + mins + " min"); distChip.set((ACTS[act].kmh * mins * k / 60).toFixed(1) + " km"); rateChip.set((running ? ACTS[act].rate : 0) + " kJ/min");
  }, 50);
  ui.msg(L("Choose a snack and an activity, then press GO.", "Elige tentempié y actividad y pulsa ¡YA!"));
  loadThree().then(() => {
    stage = makeWorld(ui.view); if (!stage) return;
    ui.view.append(stage.seatButton(L("Change view", "Cambiar vista")));
    const hero = makeAthlete(0x2bd4a0); stage.scene.add(hero);
    const bench = new T.Group(), wood = std(0x9a6b3a, .7); bench.add(mesh(new T.BoxGeometry(1.6, .1, .6), wood, 0, .5, 0), mesh(new T.BoxGeometry(1.6, .5, .08), wood, 0, .85, .32), mesh(new T.BoxGeometry(.1, .5, .5), wood, -.7, .25, 0), mesh(new T.BoxGeometry(.1, .5, .5), wood, .7, .25, 0)); stage.scene.add(bench);
    /* the snack floats beside the hero and is used up */
    const snack = new T.Group(), banana = mesh(new T.TorusGeometry(.26, .085, 14, 30, 2.3), std(0xffd84a, .45), 0, 0, 0), choc = new T.Group(), cup = new T.Group();
    banana.rotation.z = -2.7; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) choc.add(mesh(new T.BoxGeometry(.13, .13, .07), std(0x6b3b1f, .4), -.2 + i * .14, -.07 + j * .14, 0));
    cup.add(mesh(new T.CylinderGeometry(.16, .13, .4, 24, 1, true), new T.MeshPhysicalMaterial({ color: C(0xffffff), transparent: true, opacity: .35, roughness: .05, side: T.DoubleSide }), 0, 0, 0), mesh(new T.CylinderGeometry(.14, .12, .3, 24), std(0x49a8ff, .1, 0, { transparent: true, opacity: .8 }), 0, -.04, 0));
    snack.add(banana, choc, cup); stage.scene.add(snack);
    stage.cheer = () => [0x2bf0a0, 0xffd54a, 0x35d0ff, 0xff5468].forEach((c, i) => stage.burst({ x: hero.position.x + (i - 1.5) * .8, y: 2.6, z: hero.position.z - 1.5 }, c, 34, 3, .16));
    stage.onFrame.push((dt, t) => {
      const a = ACTS[act], sitting = act === "sit", o = out(), v = running ? a.speed : 0;
      hero.position.z -= v * dt; hero.position.x += ((sitting ? 0 : lane) - hero.position.x) * Math.min(1, dt * 6);
      const back = stage.wrap(hero); if (back) bench.position.z += back;
      bench.visible = sitting; if (sitting) bench.position.set(0, 0, hero.position.z + .05);
      hero.userData.pose(sitting ? "sit" : running ? act : "idle", v, dt, t);
      hero.userData.skull.material.color.copy(C(0xc98b62)).lerp(C(0xff5a4a), k * Math.min(1, o.u / 700));
      banana.visible = food === "banana"; choc.visible = food === "choc"; cup.visible = food === "water";
      const rest = o.e ? 1 - o.u * k / o.e : 1; snack.scale.setScalar(Math.max(.18, rest) * 1.1); snack.position.set(hero.position.x - 1.1, 1.75 + Math.sin(t * 2) * .08, hero.position.z - .3); snack.rotation.y = t;
      if (running && o.e && o.u * k < o.e && Math.random() < .25) stage.burst(snack.position, 0xffb02e, 3, .6, .09);
      if (running && v && Math.random() < v * .035) { stage.burst({ x: hero.position.x, y: 1.9, z: hero.position.z + .1 }, 0x9fd8ff, 3, .8, .07); stage.burst({ x: hero.position.x, y: 1.35, z: hero.position.z + .3 }, 0xff5468, 3, .6, .1); }
      stage.follow(hero.position, dt, 0);
    });
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); pedalPower(bonus);
}
/* Bonus: ride at night; pedal left then right to make the electricity that lights the street, lamp by lamp. */
function pedalPower(host) {
  const box = h("div", "lk"), top = h("div", "lk-top"), view = h("div", "lk-view en-view"), dock = h("div", "lk-dock");
  top.append(h("b", null, L("Bonus game: Pedal Power, light up the night", "Juego extra: Energía a pedales, ilumina la noche")), muteButton());
  const over = h("div", "lk-over"), chip = h("span", "lk-chip"), msg = h("div", "lk-msg", L("Tap left, right, left, right (or use the arrow keys). Keep a rhythm to light the lamps.", "Pulsa izquierda, derecha, izquierda, derecha (o usa las flechas). Lleva el ritmo para encender las farolas."));
  over.append(chip); view.append(over, msg);
  const start = button(L("Play (90 seconds)", "Jugar (90 segundos)"), () => run(), "go"); start.setAttribute("data-game-play", "");
  const lb = button(L("◀ Left pedal", "◀ Pedal izquierdo"), () => press(-1)), rb = button(L("Right pedal ▶", "Pedal derecho ▶"), () => press(1));
  dock.append(row(null, start, lb, rb)); box.append(top, view, dock); host.append(box);
  let on = false, speed = 0, lamps = 0, side = 0, travelled = 0, left = 0, timer = null, stage = null;
  const say = (t, k) => { msg.textContent = t; msg.className = "lk-msg " + (k || ""); };
  function press(dir) {
    if (!on) return;
    if (dir !== side) { side = dir; speed = Math.min(14, speed + 1.5); sfx("tick"); }
    else { speed = Math.max(0, speed - 2); sfx("bad"); say(L("Same foot twice: the chain slips. Alternate!", "El mismo pie dos veces: la cadena resbala. ¡Alterna!"), "bad"); }
  }
  box.addEventListener("keydown", e => { if (e.key === "ArrowLeft") { e.preventDefault(); press(-1); } if (e.key === "ArrowRight") { e.preventDefault(); press(1); } });
  view.addEventListener("pointerdown", e => { if (!on || e.target.closest("button")) return; const r = view.getBoundingClientRect(); press(e.clientX - r.left < r.width / 2 ? -1 : 1); });
  function run() {
    clearInterval(timer); on = true; speed = 0; lamps = 0; travelled = 0; left = 90; side = 0; start.disabled = true; start.textContent = L("Playing...", "Jugando..."); box.tabIndex = 0; box.focus({ preventScroll: true });
    let last = performance.now();
    timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
      if (!box.isConnected) return clearInterval(timer);
      if (!box.offsetParent) return;
      left -= dt; speed = Math.max(0, speed - dt * (1.2 + speed * .16)); travelled += speed * dt;
      const n = Math.floor(travelled / 12);
      if (n > lamps) { lamps = n; sfx("coin"); say(L(`Lamp ${lamps} is lit: kinetic → electrical → light (and some heat).`, `Farola ${lamps} encendida: cinética → eléctrica → luz (y algo de calor).`), "good"); if (stage) stage.light(lamps % 10 === 0); }
      chip.textContent = `${Math.ceil(Math.max(0, left))} s · ${lamps} ${L("lamps", "farolas")} · ${Math.round(speed * 3.6)} km/h · ${Math.round(speed * speed * .9)} W`;
      if (left <= 0) { clearInterval(timer); on = false; speed = 0; start.disabled = false; start.textContent = L("Play again", "Jugar otra vez"); say(L(`Time! You lit ${lamps} lamps.`, `¡Tiempo! Encendiste ${lamps} farolas.`), "good"); }
    }, 33);
  }
  loadThree().then(() => {
    stage = makeWorld(view, { night: true }); if (!stage) return;
    const hero = makeAthlete(0xffd54a), bike = makeBike(); stage.scene.add(hero, bike);
    const head = new T.PointLight(C(0xfff0b0), 1.4, 16, 2); stage.scene.add(head);
    const pool = [...Array(10)].map(() => { const g = new T.Group(); [-1, 1].forEach(sd => { const a = glowSprite(0xffd870, 3.2); a.position.set(sd * 5.3, 3.8, 0); const b = glowSprite(0xffb02e, 5); b.position.set(sd * 4, .3, 0); g.add(a, b); }); g.visible = false; stage.scene.add(g); return g; });
    let idx = 0;
    stage.light = fire => { const g = pool[idx++ % pool.length]; g.position.z = bike.position.z - 9; g.visible = true; stage.burst({ x: -5.3, y: 3.8, z: g.position.z }, 0xffd54a, 30, 2, .16); stage.burst({ x: 5.3, y: 3.8, z: g.position.z }, 0xffd54a, 30, 2, .16); if (fire) [0xff5468, 0x2bf0a0, 0x35d0ff, 0xb48bff].forEach((c, i) => stage.burst({ x: (i - 1.5) * 4, y: 9, z: bike.position.z - 22 }, c, 90, 6, .35)); };
    stage.onFrame.push((dt, t) => {
      bike.position.z -= speed * dt; const back = stage.wrap(bike); if (back) pool.forEach(g => { g.position.z += back; });
      bike.userData.spin(speed * dt); bike.position.x += (side * .12 - bike.position.x) * Math.min(1, dt * 4); bike.rotation.z = -side * .04;
      hero.position.set(bike.position.x, -.02, bike.position.z + .26); hero.rotation.z = bike.rotation.z; hero.userData.pose("ride", speed * .7, dt, t);
      head.position.set(bike.position.x, 1.2, bike.position.z - 2); head.intensity = .2 + speed * .22;
      stage.follow(bike.position, dt, 0);
    });
  });
}
