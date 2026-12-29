/* Island Power Planner: put a renewable source on each of three sites, test the weather, and justify the mix. Bonus: Cable Connect. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, sfx, glassMat, photoNotes, creditsHTML, miniGame, rng } from "../../../../../../../../engine/lab-kit.js?v=1";

const SRC = {
  solar: { cost: 3, name: () => L("Solar", "Solar") }, wind: { cost: 3, name: () => L("Wind", "Eólica") }, hydro: { cost: 5, name: () => L("Hydroelectric", "Hidroeléctrica") },
  geo: { cost: 6, name: () => L("Geothermal", "Geotérmica") }, bio: { cost: 2, name: () => L("Biomass", "Biomasa") },
};
const SITES = [
  { id: "hill", name: () => L("Windy hill", "Colina ventosa"), fit: { wind: 1, solar: .7, hydro: .1, geo: .2, bio: .4 }, pos: [-1.9, -.4] },
  { id: "river", name: () => L("River valley", "Valle del río"), fit: { hydro: 1, bio: .8, solar: .5, wind: .3, geo: .2 }, pos: [0, 1.4] },
  { id: "volc", name: () => L("Volcano foot", "Pie del volcán"), fit: { geo: 1, solar: .8, wind: .5, bio: .6, hydro: .1 }, pos: [1.9, -.4] },
];
const WEATHER = {
  sunny: { name: () => L("Sunny, calm day", "Día soleado y sin viento"), f: { solar: 1, wind: .2, hydro: .8, geo: 1, bio: 1 } },
  night: { name: () => L("Windy night", "Noche con viento"), f: { solar: 0, wind: 1, hydro: .8, geo: 1, bio: 1 } },
  dry: { name: () => L("Still, dry night", "Noche seca y sin viento"), f: { solar: 0, wind: .1, hydro: .3, geo: 1, bio: 1 } },
};
const MAX = { solar: 45, wind: 50, hydro: 55, geo: 50, bio: 30 }, DEMAND = 80;

export function orient(host) {
  host.innerHTML = `<svg viewBox="0 0 320 100" style="width:100%;height:auto" role="img" aria-label="${L("Sun, wind, water, Earth heat and biomass can all supply a town", "Sol, viento, agua, calor de la Tierra y biomasa pueden abastecer un pueblo")}">
  <circle cx="30" cy="42" r="18" fill="#ffd54a"/><path d="M95 70V30m0 0 0-18m0 18 16 10m-16-10-16 10" stroke="currentColor" stroke-width="4"/><path d="M135 40q12-10 24 0t24 0M135 58q12-10 24 0t24 0" fill="none" stroke="#35a7ff" stroke-width="5"/><path d="M205 70l26-44 26 44Z" fill="#8a5a3a"/><circle cx="231" cy="22" r="7" fill="#ff6a3d"/><path d="M290 66c-20-8-18-34 8-44 8 24 4 38-8 44Z" fill="#2fbf6b"/>
  <g font-size="10" font-weight="800" fill="currentColor" text-anchor="middle"><text x="30" y="92">${L("solar", "solar")}</text><text x="95" y="92">${L("wind", "viento")}</text><text x="159" y="92">${L("water", "agua")}</text><text x="231" y="92">${L("geothermal", "geotérmica")}</text><text x="288" y="92">${L("biomass", "biomasa")}</text></g></svg>`;
}
export function observation(host, sim) {
  photoNotes(host, sim, [
    { id: "solar", src: "photos/solar.jpg", alt: L("Solar farm", "Parque solar"), note: L("Flat panels in open, bright land. What happens at night?", "Paneles en terreno abierto y luminoso. ¿Qué pasa de noche?") },
    { id: "wind", src: "photos/wind.jpg", alt: L("Wind farm", "Parque eólico"), note: L("Tall turbines in wide open country. What happens on a still day?", "Turbinas altas en campo abierto. ¿Qué pasa sin viento?") },
    { id: "hydro", src: "photos/hydro.jpg", alt: L("Hydroelectric dam", "Presa hidroeléctrica"), note: L("A dam holds water high up. It needs a river.", "La presa guarda agua en alto. Necesita un río.") },
  ], creditsHTML([[L("Solar farm", "Parque solar"), "TheUltimateGrass", "CC0", ""], [L("Wind and dam photos", "Fotos de viento y presa"), L("see the Exam 2 revision credits", "ver créditos del repaso del Examen 2"), "Wikimedia Commons", ""]]));
}
export function investigate(host, sim) {
  host.innerHTML = ""; const s = sim.state; s.plan = s.plan || { hill: null, river: null, volc: null }; s.met = s.met || {};
  let site = "hill", weather = "sunny", stage = null; const builds = {};
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Surveyor", "Topógrafo"), L("Planner", "Planificador"), L("Grid Engineer", "Ingeniero de red"), L("Island Hero", "Héroe de la isla")],
    missions: [["build", L("Fill all 3 sites", "Llena los 3 sitios")], ["two", L("Power the town in 2 weathers", "Abastece el pueblo en 2 climas")], ["all", L("Survive the still, dry night", "Aguanta la noche seca")]] });
  const oc = ui.chip(L("Power", "Potencia")), cc = ui.chip(L("Cost", "Coste"));
  const output = (w = weather) => Math.round(SITES.reduce((a, x) => { const k = s.plan[x.id]; return a + (k ? MAX[k] * x.fit[k] * WEATHER[w].f[k] : 0); }, 0));
  const cost = () => SITES.reduce((a, x) => a + (s.plan[x.id] ? SRC[s.plan[x.id]].cost : 0), 0);
  ui.dock.append(
    choice(L("1. Pick a site", "1. Elige un sitio"), SITES.map(x => [x.id, x.name()]), site, v => { site = v; const p = SITES.find(x => x.id === v).pos; stage && stage.flyTo({ target: [p[0] * .5, .7, p[1] * .5] }); }),
    row(L("2. Build a source there", "2. Construye una fuente"), ...Object.entries(SRC).map(([k, v]) => button(`${v.name()} (${"$".repeat(v.cost > 4 ? 3 : v.cost > 2 ? 2 : 1)})`, () => {
      s.plan[site] = k; sim.saveState(); sfx("pop"); place(site);
      const f = SITES.find(x => x.id === site).fit[k];
      ui.msg(f >= .7 ? L("Good match for this land.", "Encaja bien con este terreno.") : L("It will work poorly here. Look at what the land offers.", "Aquí rendirá poco. Mira qué ofrece el terreno."), f >= .7 ? "good" : "bad");
      if (SITES.every(x => s.plan[x.id])) ui.done("build");
    }))),
    choice(L("3. Choose the weather", "3. Elige el clima"), Object.entries(WEATHER).map(([k, v]) => [k, v.name()]), weather, v => { weather = v; }),
    row(L("4. Test the grid", "4. Prueba la red"), button(L("Switch on the town", "Encender el pueblo"), test, "go")));
  function test() {
    if (!SITES.every(x => s.plan[x.id])) return ui.msg(L("Build on all three sites first.", "Construye primero en los tres sitios."), "bad");
    const o = output(), ok = o >= DEMAND;
    sim.recordTrial({ hill: SRC[s.plan.hill].name(), river: SRC[s.plan.river].name(), volc: SRC[s.plan.volc].name(), weather: WEATHER[weather].name(), out: o, cost: cost(), met: ok ? L("yes", "sí") : "no" });
    if (ok) { s.met[weather] = true; if (Object.keys(s.met).length >= 2) ui.done("two"); if (weather === "dry") ui.done("all"); }
    sim.saveState();
    ui.msg(ok ? L(`Lights on: ${o} MW for a need of ${DEMAND} MW.`, `Luces encendidas: ${o} MW para una necesidad de ${DEMAND} MW.`) : L(`Blackout: only ${o} MW of ${DEMAND}. Which sources stopped in this weather?`, `Apagón: solo ${o} de ${DEMAND} MW. ¿Qué fuentes fallaron con este clima?`), ok ? "good" : "bad");
  }
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); oc.set(`${output()} / ${DEMAND} MW`); cc.set("$".concat(cost(), "M")); }, 150);
  ui.msg(L("Pick a site, build a source, then test different weather.", "Elige un sitio, construye y prueba distintos climas."));
  function model(k) {
    const g = new T.Group(), steel = std(0xe8eef6, .35, .4); let spin = null;
    if (k === "solar") for (let i = 0; i < 4; i++) { const p = mesh(new T.BoxGeometry(.42, .03, .28), std(0x1d4ed8, .2, .7), (i % 2) * .48 - .24, .2, (i >> 1) * .36 - .18); p.rotation.x = -.5; g.add(p); }
    if (k === "wind") { g.add(mesh(new T.CylinderGeometry(.03, .06, 1.2, 12), steel, 0, .6, 0)); spin = new T.Group(); spin.position.set(0, 1.2, .08); for (let i = 0; i < 3; i++) { const b = new T.Group(); b.rotation.z = i * 2.094; b.add(mesh(new T.BoxGeometry(.07, .55, .02), steel, 0, .28, 0)); spin.add(b); } g.add(spin); }
    if (k === "hydro") { g.add(mesh(new T.BoxGeometry(.9, .45, .2), std(0xaab4c2, .8), 0, .22, 0), mesh(new T.BoxGeometry(.85, .34, .4), glassMat(0x2f86d6, .7), 0, .2, -.3, false), mesh(new T.BoxGeometry(.18, .3, .08), std(0x7cc4ff, .2), 0, .14, .13)); }
    if (k === "geo") { g.add(mesh(new T.BoxGeometry(.5, .3, .4), std(0xc96a3a, .7), 0, .15, 0)); [-.14, .14].forEach(x => g.add(mesh(new T.CylinderGeometry(.06, .08, .55, 14), steel, x, .5, 0))); }
    if (k === "bio") { g.add(mesh(new T.CylinderGeometry(.24, .24, .45, 24), std(0x3f8f4f, .6), 0, .22, 0), mesh(new T.SphereGeometry(.24, 24, 12, 0, 6.3, 0, 1.6), std(0x2fbf6b, .4), 0, .45, 0)); }
    g.userData.spin = spin; return g;
  }
  function place(id) {
    if (!stage) return; if (builds[id]) stage.scene.remove(builds[id]); const k = s.plan[id]; if (!k) return;
    const x = SITES.find(a => a.id === id), m = model(k); m.position.set(x.pos[0], id === "hill" ? .45 : .06, x.pos[1]); m.scale.setScalar(1.15); stage.scene.add(m); builds[id] = m; stage.burst({ x: x.pos[0], y: 1, z: x.pos[1] }, 0x2bf0a0, 18, 1.6);
  }
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .1, phi: .95, dist: 7.6, target: [0, .5, 0] }, limits: { minDist: 4, maxDist: 12 } });
    if (!stage) return; labSet(stage, { radius: 3.8, top: 0x1d6fb0 });
    stage.scene.add(mesh(new T.CylinderGeometry(3.1, 3.4, .12, 48), std(0x3f8f4f, .95), 0, .02, 0));
    stage.scene.add(mesh(new T.SphereGeometry(.9, 32, 16, 0, 6.3, 0, 1.6), std(0x4f9f55, .9), -1.9, -.4, -.4));
    stage.scene.add(mesh(new T.ConeGeometry(1, 1.5, 32), std(0x7a5640, .95), 2.3, .75, -1.6), mesh(new T.SphereGeometry(.14, 16, 12), std(0xff6a3d, .4, 0, { emissive: C(0xff4a00), emissiveIntensity: 1 }), 2.3, 1.52, -1.6));
    for (let i = 0; i < 9; i++) stage.scene.add(mesh(new T.BoxGeometry(.3, .08, .34), std(0x35a7ff, .15, .4), -.9 + i * .22, .09, .55 + Math.sin(i * .8) * .25));
    const r = rng(9), lamps = [];
    for (let i = 0; i < 7; i++) { const x = (r() - .5) * 1.5, z = (r() - .5) * .9 - .7; stage.scene.add(mesh(new T.BoxGeometry(.24, .2, .22), std(0xf0e4d0, .8), x, .18, z), mesh(new T.ConeGeometry(.2, .14, 4), std(0xc0453a, .7), x, .35, z)); const w = mesh(new T.BoxGeometry(.07, .07, .01), std(0x333844, .4), x, .18, z + .116, false); stage.scene.add(w); lamps.push(w); }
    SITES.forEach(x => { const t = tag(x.name(), "#fff", .8); t.position.set(x.pos[0], 1.95, x.pos[1]); stage.scene.add(t); place(x.id); });
    stage.onFrame.push((dt) => {
      const on = output() >= DEMAND; lamps.forEach(w => { w.material.emissive.copy(C(on ? 0xffd54a : 0x000000)); });
      const night = weather !== "sunny"; stage.sun.intensity += ((night ? .7 : 2.2) - stage.sun.intensity) * Math.min(1, dt * 3);
      SITES.forEach(x => { const m = builds[x.id], k = s.plan[x.id]; if (m && m.userData.spin) m.userData.spin.rotation.z -= dt * 6 * WEATHER[weather].f[k]; });
    });
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); cableConnect(bonus);
}
/* Bonus: rotate cable tiles until the power line reaches the town. */
function cableConnect(host) {
  miniGame(host, {
    title: L("Cable Connect", "Conecta el cable"), how: L("Tap a tile (or use the arrows and Turn) so the cable runs from the turbine to the town.", "Toca una pieza (o usa las flechas y Girar) para llevar el cable de la turbina al pueblo."),
    keys: [["ArrowLeft", "◀"], ["ArrowRight", "▶"], ["ArrowUp", "▲"], ["ArrowDown", "▼"], [" ", L("Turn", "Girar")]],
    make(api) {
      const N = 4, D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; let tiles = [], cur = 0, wait = 0, seed = 3, geo = { x: 0, y: 0, c: 1 };
      const conn = t => t.ends.map(e => (e + t.r) % 4);
      function build() {
        const r = rng(seed++); let x = 0, y = Math.floor(r() * N), from = 3; const path = [];
        while (x < N) {
          let dirs = [1]; if (y > 0 && from !== 0) dirs.push(0); if (y < N - 1 && from !== 2) dirs.push(2);
          const d = dirs[Math.floor(r() * dirs.length)]; path.push({ x, y, ends: [from, d] }); if (d === 1) { x++; from = 3; } else { y += D[d][1]; from = (d + 2) % 4; }
        }
        tiles = [...Array(N * N)].map((_, i) => ({ ends: r() < .5 ? [0, 2] : [0, 1], r: Math.floor(r() * 4) }));
        path.forEach(p => tiles[p.y * N + p.x] = { ends: p.ends, r: 1 + Math.floor(r() * 3) });
        tiles.start = path[0].y; tiles.end = path[path.length - 1].y;
      }
      function live() {
        const seen = new Set(); let x = 0, y = tiles.start, from = 3;
        while (x >= 0 && x < N && y >= 0 && y < N) { const i = y * N + x, c = conn(tiles[i]); if (seen.has(i) || !c.includes(from)) return { seen, done: false }; seen.add(i); const d = c[0] === from ? c[1] : c[0]; if (x === N - 1 && d === 1 && y === tiles.end) return { seen, done: true }; x += D[d][0]; y += D[d][1]; from = (d + 2) % 4; }
        return { seen, done: false };
      }
      function turn(i) { if (wait > 0) return; tiles[i].r = (tiles[i].r + 1) % 4; sfx("tick"); if (live().done) { wait = .9; api.good(L("Circuit of supply complete: the town has power.", "Línea completa: el pueblo tiene energía."), 20); } }
      build();
      return {
        key(k) { if (k === " ") return turn(cur); const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[k]; cur = (cur + d + N * N) % (N * N); },
        tap(px, py) { const i = Math.floor((px - geo.x) / geo.c), j = Math.floor((py - geo.y) / geo.c); if (i >= 0 && j >= 0 && i < N && j < N) { cur = j * N + i; turn(cur); } },
        step(dt) { if (wait > 0) { wait -= dt; if (wait <= 0) build(); } },
        draw(g, w, hh) {
          const c = Math.min((w - 90) / N, (hh - 60) / N), ox = (w - c * N) / 2, oy = 8; geo = { x: ox, y: oy, c };
          const on = live().seen;
          tiles.forEach((t, i) => { const x = ox + (i % N) * c, y = oy + Math.floor(i / N) * c, cx = x + c / 2, cy = y + c / 2; g.fillStyle = "#18233e"; g.fillRect(x + 2, y + 2, c - 4, c - 4); if (i === cur) { g.strokeStyle = "#ffd54a"; g.lineWidth = 3; g.strokeRect(x + 3, y + 3, c - 6, c - 6); }
            g.strokeStyle = on.has(i) ? "#2bf0a0" : "#7d8cb0"; g.lineWidth = Math.max(4, c * .14); g.beginPath(); const e = conn(t); g.moveTo(cx + D[e[0]][0] * c / 2, cy + D[e[0]][1] * c / 2); g.lineTo(cx, cy); g.lineTo(cx + D[e[1]][0] * c / 2, cy + D[e[1]][1] * c / 2); g.stroke(); });
          g.fillStyle = "#35d0ff"; g.beginPath(); g.arc(ox - 16, oy + tiles.start * c + c / 2, 11, 0, 7); g.fill();
          g.fillStyle = "#ffd54a"; g.fillRect(ox + N * c + 6, oy + tiles.end * c + c / 2 - 11, 22, 22);
        },
      };
    },
  });
}
