/* Fuel Test Bench: burn a measured mass of fuel under water and compare temperature rises fairly. Bonus: Turbine Keeper. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, sfx, glassMat, photoNotes, creditsHTML, miniGame } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

/* kJ per gram (rounded classroom values) */
const FUELS = { wood: { e: 16, col: 0x9a6b3a, soot: 1, name: () => L("Wood", "Madera") }, coal: { e: 30, col: 0x202026, soot: 2, name: () => L("Coal", "Carbón") }, oil: { e: 45, col: 0x8a6a1f, soot: 1, name: () => L("Oil", "Petróleo") }, gas: { e: 55, col: 0x58a8ff, soot: 0, name: () => L("Natural gas", "Gas natural") } };

export function orient(host) {
  host.innerHTML = `<svg viewBox="0 0 320 110" style="width:100%;height:auto" role="img" aria-label="${L("Fuel burns, water boils, steam turns a turbine and a generator makes electricity", "El combustible arde, el agua hierve, el vapor gira una turbina y un generador produce electricidad")}">
  <path d="M30 96c-14-8-8-20 0-28 9 8 14 20 0 28Z" fill="#ff8a3d"/><rect x="90" y="44" width="46" height="52" rx="8" fill="#35a7ff"/><circle cx="200" cy="70" r="24" fill="none" stroke="currentColor" stroke-width="4"/><path d="M200 46v48M176 70h48" stroke="currentColor" stroke-width="4"/><rect x="262" y="50" width="44" height="40" rx="8" fill="#ffd54a"/>
  <path d="M50 76h34M142 70h30M228 70h28" stroke="currentColor" stroke-width="3"/><g font-size="11" font-weight="800" fill="currentColor" text-anchor="middle"><text x="30" y="30">${L("fuel", "combustible")}</text><text x="113" y="30">${L("steam", "vapor")}</text><text x="200" y="30">${L("turbine", "turbina")}</text><text x="284" y="30">${L("generator", "generador")}</text></g></svg>`;
}
export function observation(host, sim) {
  photoNotes(host, sim, [
    { id: "coal", src: "photos/coal.jpg", alt: L("Lumps of coal", "Trozos de carbón"), note: L("A black solid rock that can burn.", "Una roca sólida negra que puede arder.") },
    { id: "gas", src: "photos/gas.jpg", alt: L("Gas burner flame", "Llama de gas"), note: L("A clean blue flame heating a kitchen.", "Una llama azul y limpia que calienta una cocina.") },
    { id: "station", src: "photos/station.jpg", alt: L("Power station", "Central eléctrica"), note: L("A power station: fuel is burned to make steam.", "Una central: se quema combustible para producir vapor.") },
  ], creditsHTML([
    [L("Coal", "Carbón"), "Nostrifikator", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"], [L("Gas flame", "Llama de gas"), "Federico Cardoner", "CC BY 2.0", "https://creativecommons.org/licenses/by/2.0"],
    [L("Power station", "Central"), "Tony Webster", "CC BY 2.0", "https://creativecommons.org/licenses/by/2.0"],
  ]));
}
export function investigate(host, sim) {
  host.innerHTML = ""; const s = sim.state; s.tested = s.tested || [];
  let fuel = "coal", mass = 1, water = 100, lid = false, k = 0, running = false, stage = null;
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Stoker", "Fogonero"), L("Tester", "Probador"), L("Analyst", "Analista"), L("Chief Engineer", "Ingeniero jefe")],
    missions: [["three", L("Test 3 fuels", "Prueba 3 combustibles")], ["fair", L("Run a fair comparison", "Haz una comparación justa")], ["lid", L("Cut the waste with a lid", "Reduce las pérdidas con tapa")]] });
  const tc = ui.chip(L("Water temperature", "Temperatura del agua")), sc = ui.chip(L("Soot on the can", "Hollín en el bote"));
  const rise = () => Math.min(80, Math.round(FUELS[fuel].e * mass * (lid ? .42 : .3) * 1000 / (water * 4.2)));
  ui.dock.append(
    choice(L("1. Fuel", "1. Combustible"), Object.entries(FUELS).map(([i, v]) => [i, v.name()]), fuel, v => { fuel = v; k = 0; }),
    row(L("2. Keep these the same for a fair test", "2. Mantén esto igual para una prueba justa"), slider(L("Fuel burned", "Combustible"), { min: .5, max: 1.5, step: .5, value: mass, fmt: v => v + " g" }, v => { mass = v; k = 0; }), slider(L("Water", "Agua"), { min: 100, max: 200, step: 50, value: water, fmt: v => v + " ml" }, v => { water = v; k = 0; })),
    row(L("3. Burn", "3. Quema"), button(L("Put a lid on", "Poner tapa"), b => { lid = !lid; k = 0; b.setAttribute("aria-pressed", String(lid)); }), button(L("Light the fuel", "Encender el combustible"), () => { if (running) return; k = 0; running = true; sfx("zap"); }, "go")));
  function finish() {
    running = false; const r = rise();
    sim.recordTrial({ fuel: FUELS[fuel].name(), grams: mass, water, lid: lid ? L("on", "con") : L("off", "sin"), start: 20, end: 20 + r, rise: r });
    s.tested.push({ fuel, mass, water, lid }); const u = s.tested;
    if (new Set(u.map(x => x.fuel)).size >= 3) ui.done("three");
    if (u.some(a => u.some(b => a.fuel !== b.fuel && a.mass === b.mass && a.water === b.water && a.lid === b.lid))) ui.done("fair");
    if (u.some(a => a.lid && u.some(b => !b.lid && a.fuel === b.fuel && a.mass === b.mass && a.water === b.water))) ui.done("lid");
    sim.saveState();
    ui.msg(L(`${FUELS[fuel].name()}: the water rose by ${r} °C. Some heat escaped to the air and the can, and CO₂ was given off.`, `${FUELS[fuel].name()}: el agua subió ${r} °C. Parte del calor escapó al aire y al bote, y se desprendió CO₂.`), "good");
  }
  const clock = setInterval(() => {
    if (!ui.root.isConnected) return clearInterval(clock);
    if (running) { k = Math.min(1, k + .02); if (k >= 1) finish(); }
    tc.set(Math.round(20 + rise() * k) + " °C"); sc.set([L("none", "nada"), L("some", "algo"), L("lots", "mucho")][k > .4 ? FUELS[fuel].soot : 0]);
  }, 80);
  ui.msg(L("Choose a fuel, set the amounts and light it.", "Elige combustible, ajusta las cantidades y enciende."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .2, phi: 1.25, dist: 6, target: [0, 1.25, 0] }, limits: { minDist: 3.5, maxDist: 10 } });
    if (!stage) return; worldSet(stage, { theme: "campsite", radius: 3.2 });
    const steel = std(0xc9d2d8, .3, .7);
    const dish = mesh(new T.CylinderGeometry(.55, .4, .2, 32), steel, 0, .12, 0), lump = mesh(new T.IcosahedronGeometry(.26, 0), std(0x202026, .8), 0, .34, 0);
    [-.75, .75].forEach(x => stage.scene.add(mesh(new T.CylinderGeometry(.04, .04, 1.5, 10), steel, x, .75, 0)));
    const can = mesh(new T.CylinderGeometry(.62, .62, 1.1, 40, 1, true), glassMat(0xdfeeff, .22), 0, 1.95, 0, false);
    const liquid = mesh(new T.CylinderGeometry(.6, .6, 1, 40), glassMat(0x3b9dff, .55), 0, 1.6, 0, false);
    const cap = mesh(new T.CylinderGeometry(.66, .66, .08, 40), steel, 0, 2.54, 0);
    const thermo = mesh(new T.CylinderGeometry(.035, .035, 1.6, 12), glassMat(0xffffff, .35), .3, 2.4, 0, false);
    const merc = mesh(new T.CylinderGeometry(.022, .022, 1, 10), std(0xff3b4e, .3, 0, { emissive: C(0xff3b4e), emissiveIntensity: .6 }), .3, 1.8, 0, false);
    const flames = [...Array(5)].map((_, i) => mesh(new T.ConeGeometry(.14, .6, 16), std(0xff8a2a, .4, 0, { emissive: C(0xff6a00), emissiveIntensity: 1, transparent: true, opacity: .85 }), (i - 2) * .14, .75, (i % 2) * .12, false));
    stage.scene.add(dish, lump, can, liquid, cap, thermo, merc, ...flames);
    const lb = tag(L("water", "agua"), "#7cc4ff", .8); lb.position.set(-1.35, 1.9, 0); stage.scene.add(lb);
    stage.onFrame.push((dt, t) => {
      const lv = water / 200; liquid.scale.y = lv; liquid.position.y = 1.4 + lv / 2;
      cap.visible = lid; const f = FUELS[fuel]; lump.material.color.copy(C(f.col)); lump.scale.setScalar(Math.max(.2, (1 - k * .8) * (.7 + mass * .3)));
      flames.forEach((m, i) => { m.visible = running; m.scale.y = .7 + Math.sin(t * 17 + i * 2) * .25 + f.e / 90; m.material.emissive.copy(C(fuel === "gas" ? 0x2f7bff : 0xff6a00)); m.material.color.copy(C(fuel === "gas" ? 0x6ab8ff : 0xff8a2a)); });
      can.material.color.copy(C(0xdfeeff)).lerp(C(0x222228), f.soot * .35 * k);
      const hh = .2 + (20 + rise() * k) / 100 * 1.3; merc.scale.y = hh; merc.position.y = 1.65 + hh / 2;
      if (running && f.soot && Math.random() < .08 * f.soot) stage.burst({ x: 0, y: 1.2, z: .7 }, 0x8892a4, 3, .5, .1);
    });
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); turbineKeeper(bonus);
}
/* Bonus: feed the boiler just enough to hold the turbine in the green band. */
function turbineKeeper(host) {
  miniGame(host, {
    title: L("Turbine Keeper", "Guardián de la turbina"), how: L("Keep the pressure needle in the green band. Stoke to add fuel; open the valve to let steam out.", "Mantén la aguja en la franja verde. Aviva para añadir combustible; abre la válvula para soltar vapor."),
    keys: [["ArrowUp", L("▲ Stoke", "▲ Avivar")], ["ArrowDown", L("▼ Open valve", "▼ Abrir válvula")]],
    make(api) {
      let p = .5, fire = .4, spin = 0, t = 0, check = 3, band = .55, W = 1, H = 1;
      return {
        key(k) { if (k === "ArrowUp") fire = Math.min(1, fire + .18); else { p = Math.max(0, p - .14); fire = Math.max(0, fire - .05); } },
        tap(px) { this.key(px < W / 2 ? "ArrowUp" : "ArrowDown"); },
        step(dt) {
          t += dt; fire = Math.max(0, fire - dt * .07); p = Math.max(0, Math.min(1, p + (fire - (.34 + .14 * Math.sin(t / 7))) * dt * .55)); band = .55 + .1 * Math.sin(t / 11);
          spin += p * dt * 9; check -= dt;
          if (check <= 0) { check = 3; if (Math.abs(p - band) < .13) api.good(L("Steady steam, steady electricity.", "Vapor constante, electricidad constante.")); else api.bad(p < band ? L("Pressure low: the turbine slows. Burn more fuel.", "Poca presión: la turbina frena. Quema más.") : L("Too much pressure: fuel and heat are wasted.", "Demasiada presión: se desperdicia combustible."));
          }
        },
        draw(g, w, hh) {
          W = w; H = hh; const cx = w * .68, cy = hh * .48, R = Math.min(w, hh) * .26;
          g.save(); g.translate(cx, cy); g.rotate(spin); g.fillStyle = "#c9d2d8"; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.ellipse(R * .55, 0, R * .5, R * .16, 0, 0, 7); g.fill(); } g.restore();
          const x = w * .14, top = hh * .14, len = hh * .66; g.fillStyle = "#1d2944"; g.fillRect(x, top, 34, len); g.fillStyle = "rgba(43,240,160,.55)"; g.fillRect(x, top + len * (1 - band - .13), 34, len * .26);
          g.fillStyle = "#fff"; g.fillRect(x - 10, top + len * (1 - p) - 3, 54, 6);
          g.fillStyle = "#ff8a3d"; g.beginPath(); g.ellipse(w * .36, hh * .8, 26, 14 + fire * 40, 0, 0, 7); g.fill();
        },
      };
    },
  });
}
