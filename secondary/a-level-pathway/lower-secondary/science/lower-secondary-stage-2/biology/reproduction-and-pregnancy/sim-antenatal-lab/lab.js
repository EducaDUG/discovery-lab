/* Antenatal Lab: measure growth at chosen weeks and test what changes the baby's oxygen supply. Bonus: Placenta Gate. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, tag, sfx, glassMat, photoNotes, creditsHTML, miniGame } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";

/* typical values, rounded for class use: [week, length cm, mass g] */
const GROW = [[4, .5, 0.1], [8, 1.6, 1], [12, 6, 15], [16, 12, 100], [20, 25, 300], [24, 30, 600], [28, 37, 1000], [32, 42, 1700], [36, 47, 2600], [40, 50, 3400]];
const at = (w, i) => { const b = GROW.findIndex(r => r[0] >= w); if (b <= 0) return GROW[0][i]; const a = GROW[b - 1], c = GROW[b]; return a[i] + (c[i] - a[i]) * (w - a[0]) / (c[0] - a[0]); };

export function orient(host) {
  host.innerHTML = `<svg viewBox="0 0 320 100" style="width:100%;height:auto" role="img" aria-label="${L("Mother's blood passes oxygen and food across the placenta to the baby", "La sangre de la madre pasa oxígeno y alimento al bebé a través de la placenta")}">
  <rect x="8" y="20" width="90" height="60" rx="14" fill="#ff5468"/><rect x="136" y="14" width="30" height="72" rx="10" fill="#b9384f"/><circle cx="262" cy="50" r="34" fill="#f2b9a0"/><path d="M100 38h32m-8-6 8 6-8 6M132 64h-32m8-6-8 6 8 6M168 50q34-30 62 0" fill="none" stroke="currentColor" stroke-width="3.5"/>
  <g font-size="10" font-weight="800" fill="currentColor" text-anchor="middle"><text x="53" y="96">${L("mother", "madre")}</text><text x="151" y="98">placenta</text><text x="262" y="98">${L("baby", "bebé")}</text></g></svg>`;
}
export function observation(host, sim) {
  photoNotes(host, sim, [
    { id: "egg", src: "photos/egg.jpg", alt: L("Human egg under a microscope", "Óvulo humano al microscopio"), note: L("One human egg cell: the start, smaller than a full stop.", "Un óvulo humano: el comienzo, menor que un punto.") },
    { id: "sperm", src: "photos/sperm.jpg", alt: L("Sperm cells", "Espermatozoides"), note: L("Sperm cells have tails and swim to the egg.", "Los espermatozoides tienen cola y nadan hacia el óvulo.") },
    { id: "ultra", src: "photos/ultra.jpg", alt: L("Ultrasound scan", "Ecografía"), note: L("An ultrasound scan shows the foetus inside the uterus.", "Una ecografía muestra el feto dentro del útero.") },
  ], creditsHTML([[L("Egg", "Óvulo"), "Ed Uthman", "CC BY 2.0", "https://creativecommons.org/licenses/by/2.0"], [L("Sperm", "Espermatozoides"), "Ajay Kumar Chaurasiya", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0"], [L("Scan", "Ecografía"), "Shypoetess", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0"]]));
}
export function investigate(host, sim) {
  host.innerHTML = ""; const s = sim.state; s.runs = s.runs || [];
  let week = 12, smoke = false, stage = null;
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Trainee", "Aprendiz"), L("Sonographer", "Ecografista"), L("Midwife", "Matrona"), L("Consultant", "Especialista")],
    missions: [["three", L("Measure 3 weeks", "Mide 3 semanas")], ["both", L("Span embryo and foetus", "Embrión y feto")], ["smoke", L("Compare smoking", "Compara fumar")]] });
  const oc = ui.chip(L("Oxygen supply", "Aporte de oxígeno")), lc = ui.chip(L("Length", "Longitud"));
  const oxy = () => smoke ? 80 : 100, len = () => Math.round(at(week, 1) * 10) / 10, mass = () => Math.round(at(week, 2));
  ui.dock.append(
    row(L("1. Choose the week", "1. Elige la semana"), slider(L("Week", "Semana"), { min: 6, max: 40, step: 2, value: week, fmt: v => v }, v => { week = v; })),
    row(L("2. Change one thing", "2. Cambia una cosa"), button(L("Mother smokes", "La madre fuma"), b => { smoke = !smoke; b.setAttribute("aria-pressed", String(smoke)); ui.msg(smoke ? L("Smoke reduces the oxygen her blood can carry.", "El humo reduce el oxígeno que lleva su sangre.") : L("No smoke: full oxygen supply.", "Sin humo: aporte completo.")); })),
    row(L("3. Measure", "3. Mide"), button(L("Take a scan", "Hacer ecografía"), () => {
      const st = week < 9 ? L("embryo", "embrión") : L("foetus", "feto");
      sim.recordTrial({ week, stage: st, len: len(), mass: mass(), oxy: oxy(), smoke: smoke ? L("yes", "sí") : "no" }); sfx("ok");
      s.runs.push({ week, smoke }); const u = s.runs;
      if (new Set(u.map(r => r.week)).size >= 3) ui.done("three"); if (u.some(r => r.week < 9) && u.some(r => r.week >= 9)) ui.done("both");
      if (u.some(a => a.smoke && u.some(b => !b.smoke && b.week === a.week))) ui.done("smoke"); sim.saveState();
      ui.msg(L(`Week ${week}: ${st}, about ${len()} cm and ${mass()} g. Oxygen supply ${oxy()}%.`, `Semana ${week}: ${st}, unos ${len()} cm y ${mass()} g. Aporte de oxígeno ${oxy()} %.`), "good");
    }, "go")));
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); oc.set(oxy() + "%"); lc.set(len() + " cm"); }, 150);
  ui.msg(L("Pick a week and take a scan.", "Elige una semana y haz una ecografía."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: -.15, phi: 1.3, dist: 6.4, target: [0, 1.5, 0] }, limits: { minDist: 3.5, maxDist: 11 } });
    if (!stage) return; worldSet(stage, { theme: "hall", radius: 3.4, top: 0x1f3a5f });
    const sac = mesh(new T.SphereGeometry(1.35, 48, 36), glassMat(0x9fd8ff, .18), -.1, 1.6, 0, false);
    const skin = std(0xf2b9a0, .55), baby = new T.Group();
    const head = mesh(new T.SphereGeometry(.36, 32, 24), skin, 0, .34, .05), body = mesh(new T.SphereGeometry(.33, 32, 24), skin, 0, -.18, 0); body.scale.y = 1.25; baby.add(head, body);
    [[-.3, -.05], [.3, -.05], [-.17, -.52], [.17, -.52]].forEach(([x, y]) => { const m = mesh(new T.SphereGeometry(.12, 16, 12), skin, x, y, .15); m.scale.y = 1.8; baby.add(m); });
    const plac = mesh(new T.SphereGeometry(.6, 32, 24), std(0xb9384f, .7), 1.2, 1.7, -.2); plac.scale.set(.45, 1, 1);
    const curve = new T.CatmullRomCurve3([new T.Vector3(-.05, 1.4, .25), new T.Vector3(.45, .95, .45), new T.Vector3(.95, 1.25, .2), new T.Vector3(1.1, 1.65, 0)]);
    stage.scene.add(sac, baby, plac, mesh(new T.TubeGeometry(curve, 40, .06, 10), std(0xd98fa0, .5), 0, 0, 0));
    const beads = [...Array(14)].map((_, i) => { const m = mesh(new T.SphereGeometry(.07, 10, 10), std(i % 2 ? 0x2bf0a0 : 0xff5468, .3, 0, { emissive: C(i % 2 ? 0x1aa06c : 0xa02030), emissiveIntensity: .8 }), 0, 0, 0, false); stage.scene.add(m); return m; });
    const tg = tag("placenta", "#fff", .75); tg.position.set(2.05, 2.2, 0); stage.scene.add(tg);
    stage.onFrame.push((dt, t) => {
      baby.scale.setScalar(.28 + Math.pow((week - 6) / 34, .7) * .9); baby.position.set(-.15, 1.6 + Math.sin(t * 1.4) * .05, 0); baby.rotation.z = week > 32 ? Math.PI : Math.sin(t * .6) * .15;
      beads.forEach((m, i) => { m.visible = !(smoke && i % 2 && i % 6 === 1); const u = (t * .25 + i / 14) % 1; m.position.copy(curve.getPoint(i % 2 ? 1 - u : u)); });
      if (smoke && Math.random() < .03) stage.burst({ x: 2, y: 1.2, z: .4 }, 0x8a93a3, 4, .5, .12);
    });
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); placentaGate(bonus);
}
/* Bonus: open the right side of the placenta for each particle. */
function placentaGate(host) {
  const KINDS = [["O₂", "in", "#2bf0a0"], ["glucose", "in", "#ffd54a"], ["CO₂", "out", "#ff5468"], ["urea", "out", "#c58bff"]];
  miniGame(host, {
    title: L("Placenta Gate", "La puerta de la placenta"), how: L("Each particle: press Right if the baby needs it, Left if the baby must get rid of it.", "Para cada partícula: Derecha si el bebé la necesita, Izquierda si debe eliminarla."),
    keys: [["ArrowLeft", L("◀ Waste out", "◀ Desecho fuera")], ["ArrowRight", L("To the baby ▶", "Al bebé ▶")]],
    make(api) {
      let item, y, W = 1;
      const next = () => { item = KINDS[Math.floor(Math.random() * KINDS.length)]; y = 0; };
      next();
      return {
        key(k) { const ok = (k === "ArrowRight") === (item[1] === "in"); if (ok) api.good(item[1] === "in" ? L("Needed for respiration and growth.", "Necesario para respirar y crecer.") : L("Waste passes to the mother's blood.", "El desecho pasa a la sangre materna.")); else api.bad(L("Think: does the baby use it, or make it as waste?", "Piensa: ¿el bebé lo usa o lo produce como desecho?")); next(); },
        tap(px) { this.key(px < W / 2 ? "ArrowLeft" : "ArrowRight"); },
        step(dt) { y += dt * .18; if (y > 1) next(); },
        draw(g, w, hh) {
          W = w; g.fillStyle = "#3b1d33"; g.fillRect(0, 0, w / 2, hh); g.fillStyle = "#1d3352"; g.fillRect(w / 2, 0, w / 2, hh); g.fillStyle = "#b9384f"; g.fillRect(w / 2 - 8, 0, 16, hh);
          g.fillStyle = "#fff"; g.font = "700 14px system-ui"; g.textAlign = "center"; g.fillText(L("mother", "madre"), w * .22, hh - 12); g.fillText(L("baby", "bebé"), w * .78, hh - 12);
          g.fillStyle = item[2]; g.beginPath(); g.arc(w / 2, 26 + y * (hh - 70), 24, 0, 7); g.fill(); g.fillStyle = "#111"; g.fillText(item[0], w / 2, 31 + y * (hh - 70));
        },
      };
    },
  });
}
