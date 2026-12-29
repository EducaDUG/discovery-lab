/* Energy Shift: you are the runner, climber, ball-dropper and rider; watch 100 J move between stores as you act. */
import { L, T, C, loadThree, hud, h, button, choice, row, sfx, std, mesh, glowSprite } from "../../../../../../../../engine/lab-kit.js?v=1";
import { makeWorld, makeAthlete, makeBike, energyCSS, energyBars, holdButton } from "../energy-world.js?v=4";

const STORES = [["chem", "#ffb02e", () => L("Chemical", "Química")], ["kin", "#35d0ff", () => L("Kinetic", "Cinética")], ["therm", "#ff5468", () => L("Thermal", "Térmica")], ["grav", "#b48bff", () => L("Gravitational", "Gravitatoria")]];
const EVENTS = {
  run: { name: () => L("Sprinter runs", "Atleta corre"), from: "chem", out: { kin: 25, therm: 75 }, act: () => L("HOLD to sprint", "MANTÉN para correr"), secs: 7 },
  climb: { name: () => L("Climb the stairs", "Subir escaleras"), from: "chem", out: { grav: 25, therm: 75 }, act: () => L("HOLD to climb", "MANTÉN para subir"), secs: 7 },
  drop: { name: () => L("Ball falls", "Cae una pelota"), from: "grav", out: { kin: 90, therm: 10 }, act: () => L("LET GO of the ball", "SUELTA la pelota"), secs: 2.4 },
  brake: { name: () => L("Bike brakes", "Frena la bici"), from: "kin", out: { therm: 100 }, act: () => L("HOLD to brake", "MANTÉN para frenar"), secs: 3.5 },
};

export function simulation(host, api) {
  energyCSS();
  const s = api.state; s.ran = s.ran || {};
  let ev = "run", pick = null, k = 0, armed = false, done = false, stage = null, rig = null;
  const ui = hud(host, { store: s, save: api.save, ranks: [L("Spotter", "Observador"), L("Tracker", "Rastreador"), L("Energy Accountant", "Contable de energía"), L("Energy Master", "Maestro de la energía")],
    missions: [["trace", L("Trace 3 transfers", "Sigue 3 transferencias")], ["waste", L("Find the wasted energy", "Halla la energía desperdiciada")], ["total", L("Check the total", "Comprueba el total")]] });
  ui.view.classList.add("en-view");
  const tot = ui.chip(L("Total energy", "Energía total")), spd = ui.chip(L("Speed", "Velocidad"));
  const bars = energyBars(ui.view, STORES.map(([id, col, n]) => [id, n(), col]));
  const hold = holdButton(ui.view, L("HOLD to sprint", "MANTÉN para correr"));
  const note = h("p", "lk-note", L("Food is a chemical store. Water is not: it has no energy to give.", "La comida es un almacén químico. El agua no: no aporta energía."));
  ui.dock.append(
    choice(L("1. Choose your event", "1. Elige tu suceso"), Object.entries(EVENTS).map(([i, v]) => [i, v.name()]), ev, v => { ev = v; reset(); }),
    row(L("2. Predict: which store gets the most USEFUL energy?", "2. Predice: ¿qué almacén recibe más energía ÚTIL?"), ...STORES.map(([id, , n]) => button(n(), b => {
      pick = id; armed = true; b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      ui.msg(L("Ready! Use the big button in the game: ", "¡Listo! Usa el botón grande del juego: ") + EVENTS[ev].act() + ".");
    }))),
    row(L("3. 100 J went in. How much is there altogether now?", "3. Entraron 100 J. ¿Cuántos hay en total ahora?"), ...["25 J", "75 J", "100 J"].map(t => button(t, () => {
      if (!Object.keys(s.ran).length) return ui.msg(L("Run a transfer first.", "Ejecuta primero una transferencia."), "bad");
      if (t === "100 J") { ui.msg(L("100 J. Energy is never destroyed, only moved between stores.", "100 J. La energía no se destruye, solo cambia de almacén."), "good"); ui.done("total"); }
      else ui.msg(L("Add every bar together, the thermal one too.", "Suma todas las barras, también la térmica."), "bad");
    }))), note);
  ui.view.addEventListener("keydown", e => { if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && rig) { e.preventDefault(); rig.lane = Math.max(-2.6, Math.min(2.6, rig.lane + (e.key === "ArrowLeft" ? -.7 : .7))); } });
  function reset() {
    k = 0; done = false; armed = false; pick = null; hold.release(); hold.label(EVENTS[ev].act()); if (rig) rig.place(ev);
    ui.msg(L("First predict below, then play the event.", "Primero predice abajo y luego juega el suceso."));
    document.querySelectorAll(".lk-dock [aria-pressed]").forEach(() => {});
  }
  function levels() { const e = EVENTS[ev], o = { chem: 0, kin: 0, therm: 0, grav: 0 }; o[e.from] = 100 * (1 - k); for (const i in e.out) o[i] += e.out[i] * k; return o; }
  function finish() {
    done = true; const e = EVENTS[ev]; s.ran[ev] = true; api.save(); hold.release(); hold.label(L("Play it again", "Juégalo otra vez"));
    const useful = Object.keys(e.out).find(i => i !== "therm") || "therm", n = STORES.find(x => x[0] === useful)[2]().toLowerCase(), ok = pick === useful;
    sfx("win"); if (rig) rig.celebrate();
    ui.msg(ev === "brake" ? L("All 100 J ended as thermal energy in the brakes and tyres.", "Los 100 J acaban como energía térmica en frenos y ruedas.") : L(`${e.out[useful]} J useful (${n}), ${e.out.therm} J wasted as heat.${ok ? " Good prediction." : ""}`, `${e.out[useful]} J útiles (${n}), ${e.out.therm} J perdidos como calor.${ok ? " Buena predicción." : ""}`), "good");
    if (Object.keys(s.ran).length >= 3) ui.done("trace");
    if (e.out.therm) ui.done("waste");
  }
  let wasHeld = false, falling = false;
  const clock = setInterval(() => {
    if (!ui.root.isConnected) return clearInterval(clock);
    const held = hold.held, e = EVENTS[ev];
    if (held && !wasHeld) {
      if (done) { k = 0; done = false; hold.label(e.act()); if (rig) rig.place(ev); }
      else if (!armed) ui.msg(L("Make your prediction first (below the game).", "Haz primero tu predicción (debajo del juego)."), "bad");
      else if (ev === "drop") falling = true;
    }
    wasHeld = held; if (ev !== "drop") falling = false;
    const moving = armed && !done && (ev === "drop" ? falling : held);
    if (moving) { k = Math.min(1, k + .05 / e.secs); if (k >= 1) { falling = false; finish(); } }
    if (rig) rig.moving = moving;
    const lv = levels(); STORES.forEach(([id]) => bars[id](lv[id], 100, Math.round(lv[id]) + " J"));
    tot.set("100 J");
    spd.set((ev === "drop" ? (moving || done ? Math.round(Math.sqrt(k) * 24) : 0) : ev === "brake" ? Math.round(30 * Math.sqrt(1 - k)) : moving ? (ev === "run" ? 24 : 4) : 0) + " km/h");
  }, 50);
  loadThree().then(() => {
    stage = makeWorld(ui.view); if (!stage) return;
    ui.view.append(stage.seatButton(L("Change view", "Cambiar vista")));
    const hero = makeAthlete(); stage.scene.add(hero);
    const bike = makeBike(); stage.scene.add(bike);
    /* the lookout stairway */
    const tower = new T.Group(), STEPS = 34, RISE = .27, GO = .55, stone = std(0xe9e2d2, .85), rail = std(0xff7a3d, .4, .4);
    for (let i = 0; i < STEPS; i++) { const y = (i + 1) * RISE; tower.add(mesh(new T.BoxGeometry(3.2, y, GO), i % 2 ? stone : std(0xd7cdb8, .85), 0, y / 2, -2 - i * GO)); if (i % 4 === 0) [-1.7, 1.7].forEach(x => tower.add(mesh(new T.CylinderGeometry(.05, .05, 1.1, 8), rail, x, y + .55, -2 - i * GO))); }
    const TOPY = STEPS * RISE, TOPZ = -2 - STEPS * GO;
    [-1.7, 1.7].forEach(x => { const bar = mesh(new T.CylinderGeometry(.06, .06, Math.hypot(STEPS * GO, TOPY), 8), rail, x, TOPY / 2 + 1.1, -2 - STEPS * GO / 2); bar.rotation.x = -(Math.PI / 2 - Math.atan2(TOPY, STEPS * GO)); tower.add(bar); });
    tower.add(mesh(new T.BoxGeometry(5, .4, 4), stone, 0, TOPY - .2, TOPZ - 1.8), mesh(new T.CylinderGeometry(.9, 1.2, TOPY, 20), std(0x9fb4d0, .7), 0, TOPY / 2, TOPZ - 2.4));
    const pole = mesh(new T.CylinderGeometry(.05, .05, 2.6, 8), rail, 2, TOPY + 1.3, TOPZ - 3), flag = mesh(new T.BoxGeometry(1.2, .7, .05), std(0x2bf0a0, .5), 1.35, TOPY + 2.2, TOPZ - 3); tower.add(pole, flag);
    stage.scene.add(tower);
    const bb = new T.Group(); const sphere = mesh(new T.SphereGeometry(.34, 40, 30), std(0xffd54a, .3, .15), 0, 0, 0); bb.add(sphere, mesh(new T.TorusGeometry(.345, .025, 8, 40), std(0x1d2b52, .4), 0, 0, 0)); stage.scene.add(bb);
    const halo = glowSprite(0xffb02e, 2.4); stage.scene.add(halo);
    let dist = 0, squash = 0, spark = 0;
    rig = {
      lane: 0, moving: false,
      place(e) {
        hero.position.set(this.lane = 0, 0, 0); bike.position.set(0, 0, 0); bike.rotation.z = 0; dist = 0; stage.view.pos.set(0, 3, 6); stage.view.look.set(0, 1.3, -4);
        tower.visible = e === "climb" || e === "drop"; bike.visible = e === "brake"; bb.visible = e === "drop"; hero.visible = true;
        if (e === "drop") { hero.position.set(2.2, TOPY, TOPZ - .8); bb.position.set(3.4, TOPY + 1.3, TOPZ - .8); }
      },
      celebrate() { const p = ev === "drop" ? bb.position : hero.position; [0x2bf0a0, 0xffd54a, 0x35d0ff].forEach((c, i) => stage.burst({ x: p.x + (i - 1), y: p.y + 2, z: p.z - 1 }, c, 40, 3, .16)); },
    };
    rig.place(ev);
    stage.onFrame.push((dt, t) => {
      const mv = rig.moving; let focus = hero.position, extra = 0;
      halo.visible = false;
      if (ev === "run") {
        const v = mv ? 9 : 0; hero.position.z -= v * dt; hero.position.x += (rig.lane - hero.position.x) * Math.min(1, dt * 6); stage.wrap(hero);
        hero.userData.pose(mv ? "run" : "idle", v, dt, t);
        if (mv) { halo.visible = true; halo.position.set(hero.position.x, 1.2, hero.position.z); if (Math.random() < .5) stage.burst({ x: hero.position.x, y: 1.5, z: hero.position.z + .3 }, 0xff5468, 3, .7, .09); if (Math.random() < .3) stage.burst({ x: hero.position.x, y: .1, z: hero.position.z + .2 }, 0xd9c7a8, 4, .8, .12); }
      } else if (ev === "climb") {
        const prog = k * (STEPS - 1), i = Math.floor(prog); hero.position.set(0, k ? (prog + 1) * RISE : 0, k ? -2 - prog * GO : 0);
        hero.userData.pose(mv ? "climb" : "idle", 4, dt, t);
        if (mv && Math.random() < .35) stage.burst({ x: 0, y: hero.position.y + 1.5, z: hero.position.z + .2 }, 0xff5468, 3, .6, .08);
        if (mv && i % 8 === 0 && Math.random() < .2) stage.burst({ x: 0, y: hero.position.y + .2, z: hero.position.z }, 0xb48bff, 6, 1, .1);
      } else if (ev === "drop") {
        hero.userData.pose("idle", 0, dt, t);
        const y = .34 + (TOPY + 1) * (1 - k * k);
        bb.position.set(3.4, y, TOPZ - .8); sphere.rotation.x -= dt * 6 * (mv ? 1 : 0);
        squash = Math.max(0, squash - dt * 3); if (done && squash === 0 && bb.userData.hit !== true) { bb.userData.hit = true; squash = 1; stage.burst({ x: 3.4, y: .2, z: TOPZ - .8 }, 0xd9c7a8, 60, 4, .2); stage.punch && stage.punch(); }
        if (!done) bb.userData.hit = false;
        bb.scale.set(1 + squash * .5, 1 - squash * .4, 1 + squash * .5);
        halo.visible = true; halo.position.copy(bb.position); focus = bb.position; extra = -1.5;
        if (mv) stage.burst({ x: 3.4, y: y + .4, z: TOPZ - .8 }, 0x35d0ff, 4, .5, .1);
      } else {
        const v = done ? 0 : 11 * Math.sqrt(1 - k); dist += v * dt; bike.position.z -= v * dt; stage.wrap(bike); bike.position.x += (rig.lane - bike.position.x) * Math.min(1, dt * 6);
        hero.position.set(bike.position.x, -.02, bike.position.z + .26); hero.userData.pose("ride", mv ? 0 : v * .7, dt, t); bike.userData.spin(v * dt);
        bike.userData.disc.material.emissiveIntensity = k * 2.2; focus = bike.position;
        if (mv) { spark += dt; if (spark > .05) { spark = 0; stage.burst({ x: bike.position.x + .1, y: .35, z: bike.position.z + .7 }, 0xffa022, 10, 2.2, .1); stage.burst({ x: bike.position.x, y: .1, z: bike.position.z + .8 }, 0x9aa0ac, 3, .7, .22); } }
      }
      if (ev !== "brake") { const sk = hero.userData.skull.material.color; sk.copy(C(0xc98b62)).lerp(C(0xff5a4a), (ev === "run" || ev === "climb") ? k * .7 : 0); }
      stage.follow(focus, dt, extra);
    });
  });
  reset();
}
