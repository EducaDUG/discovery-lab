/* The Perfume Classroom: diffusion in a 3D school room, a fizzy bottle, a partially permeable membrane,
   the body, and agar cubes. Models run on a wall-clock setInterval; the 3D layer only reads them. */
/* global THREE */
import { L, T, C, loadThree, makeStage, hud, h, button, choice, row, sfx, rng, std, mesh, tag, canvasTex, glowTex, clamp, reduced } from "../../../../../../../../engine/lab-kit.js?v=1";

const ROOM = { x: 6, z: 4.5 };
const SOURCE = [-4.7, -3.1];
const D_BY_TEMP = { 10: .4, 20: .7, 30: 1.25 };
const PUFF = 700, MAXP = 2100, SMELL = 6, NOSE_R = 1.1;

const PUPILS = [
  { id: "mia", name: "Mia", pos: [-2.9, -1.9], col: "#ff5468", where: () => L("next to the spray", "junto al espray") },
  { id: "leo", name: "Leo", pos: [.2, .3], col: "#ffd54a", where: () => L("middle of the room", "centro del aula") },
  { id: "sam", name: "Sam", pos: [4.7, 3.2], col: "#35d0ff", where: () => L("opposite corner", "esquina opuesta") },
];

const MOL = {
  o2: { n: () => L("Oxygen", "Oxígeno"), small: true, col: 0x4fb8ff, atoms: [[-.09, 0, 0, .12], [.09, 0, 0, .12]] },
  starch: { n: () => L("Starch", "Almidón"), small: false, col: 0xffb0d0, chain: 7 },
  co2: { n: () => L("Carbon dioxide", "Dióxido de carbono"), small: true, col: 0xff9a3d, atoms: [[-.17, 0, 0, .1], [0, 0, 0, .11], [.17, 0, 0, .1]] },
  water: { n: () => L("Water", "Agua"), small: true, col: 0x8fe4ff, atoms: [[0, .04, 0, .12], [-.1, -.06, 0, .07], [.1, -.06, 0, .07]] },
  protein: { n: () => L("Protein", "Proteína"), small: false, col: 0xff6f8e, blob: 16 },
  glucose: { n: () => L("Glucose", "Glucosa"), small: true, col: 0xffd54a, ring: 6 },
  amino: { n: () => L("Amino acid", "Aminoácido"), small: true, col: 0x9dff7a, atoms: [[-.12, 0, 0, .1], [.02, .07, 0, .11], [.15, -.02, 0, .09]] },
  urea: { n: () => L("Urea", "Urea"), small: true, col: 0xc9a2ff, atoms: [[0, 0, 0, .11], [0, .14, 0, .08], [-.12, -.08, 0, .08], [.12, -.08, 0, .08]] },
};

const PLACES = {
  lungs: { n: () => L("Lungs", "Pulmones"), a: () => L("Air sac", "Alvéolo"), b: () => L("Blood", "Sangre"), mol: [["o2", 18, 3, "b"], ["co2", 3, 14, "a"]],
    why: () => L("Oxygen diffuses into the blood and carbon dioxide diffuses out to be breathed away. Millions of tiny air sacs give a huge surface area and very thin walls.", "El oxígeno difunde a la sangre y el dióxido de carbono sale para ser espirado. Millones de alvéolos dan una superficie enorme y paredes muy finas.") },
  gut: { n: () => L("Small intestine", "Intestino delgado"), a: () => L("Gut", "Intestino"), b: () => L("Blood", "Sangre"), mol: [["glucose", 17, 3, "b"], ["amino", 14, 3, "b"]],
    why: () => L("Digested food molecules are small enough to diffuse into the blood. Finger-shaped villi give the surface area.", "Las moléculas de alimento digerido son lo bastante pequeñas para difundir a la sangre. Las vellosidades dan la superficie.") },
  leaf: { n: () => L("Leaf in the light", "Hoja con luz"), a: () => L("Air", "Aire"), b: () => L("Leaf cell", "Célula de la hoja"), mol: [["co2", 17, 2, "b"], ["o2", 3, 16, "a"]],
    why: () => L("In the light, a leaf uses carbon dioxide and makes oxygen, so each gas diffuses the opposite way.", "Con luz, la hoja usa dióxido de carbono y produce oxígeno, así que cada gas difunde en sentido contrario.") },
  muscle: { n: () => L("Working muscle", "Músculo trabajando"), a: () => L("Blood", "Sangre"), b: () => L("Muscle cell", "Célula muscular"), mol: [["o2", 16, 3, "b"], ["glucose", 13, 2, "b"], ["co2", 3, 15, "a"]],
    why: () => L("The cell uses up oxygen and glucose for respiration and makes carbon dioxide, which keeps the gradients going.", "La célula gasta oxígeno y glucosa en la respiración y produce dióxido de carbono; así se mantienen los gradientes.") },
  liver: { n: () => L("Liver", "Hígado"), a: () => L("Liver cell", "Célula del hígado"), b: () => L("Blood", "Sangre"), mol: [["urea", 17, 3, "b"]],
    why: () => L("Urea is a waste made in liver cells. It diffuses into the blood, which carries it to the kidneys.", "La urea es un desecho que se forma en el hígado. Difunde a la sangre, que la lleva a los riñones.") },
};

/* each race: two tanks that differ in ONE thing. `fast` = which tank has the speed-up (mixed, so it cannot be guessed) */
const FACTORS = {
  temp: { n: () => L("Temperature", "Temperatura"), fast: 1, rule: () => L("A higher temperature", "Más temperatura"),
    tags: () => [L("Cold, 10 °C", "Frío, 10 °C"), L("Warm, 40 °C", "Caliente, 40 °C")], why: () => L("Warmer particles have more energy, so they move faster.", "Con más calor las partículas tienen más energía y se mueven más rápido.") },
  state: { n: () => L("Gas or liquid", "Gas o líquido"), fast: 0, rule: () => L("A gas rather than a liquid", "Un gas en vez de un líquido"),
    tags: () => [L("In air (gas)", "En aire (gas)"), L("In water (liquid)", "En agua (líquido)")], why: () => L("Particles in a gas are far apart, so they travel further before bumping into each other.", "En un gas las partículas están separadas y avanzan más antes de chocar.") },
  area: { n: () => L("Surface area", "Superficie"), fast: 1, rule: () => L("A larger surface area", "Más superficie"),
    tags: () => [L("Flat membrane", "Membrana plana"), L("Folded membrane", "Membrana plegada")], why: () => L("A folded membrane gives more places to cross at the same time.", "Una membrana plegada da más sitios para cruzar a la vez.") },
  dist: { n: () => L("Distance", "Distancia"), fast: 0, rule: () => L("A shorter distance", "Menos distancia"),
    tags: () => [L("Thin membrane", "Membrana fina"), L("Thick membrane", "Membrana gruesa")], why: () => L("Through a thin layer the particles have less far to go.", "Por una capa fina las partículas tienen menos camino.") },
  grad: { n: () => L("Concentration gradient", "Gradiente de concentración"), fast: 0, rule: () => L("A steeper concentration gradient", "Un gradiente de concentración mayor"),
    tags: () => [L("Big difference: 48 vs 0", "Gran diferencia: 48 y 0"), L("Small difference: 24 vs 0", "Poca diferencia: 24 y 0")], why: () => L("A bigger difference between the two sides means more net movement each second.", "Cuanta más diferencia entre los dos lados, más movimiento neto por segundo.") },
};
const TARGET = 10;

const CSS = `
.pf .lk{overflow:clip}
.pf .lk-view{height:clamp(320px,62vh,620px)}
@media (min-width:900px){.pf .lk{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(17rem,1fr);align-items:start}.pf .lk-top,.pf .lk-banner{grid-column:1/-1}.pf .lk-view{position:sticky;top:70px}.pf .lk-dock{align-content:start;max-height:620px;overflow:auto}}
@media (max-width:899px){.pf .lk-view{position:sticky;top:60px;height:44vh;z-index:5}}
.pf-tabs{display:flex;gap:6px;flex-wrap:wrap}
.pf-panel{display:grid;gap:10px}.pf-panel[hidden]{display:none}
.pf-meter{display:grid;grid-template-columns:7.5rem 1fr 4.6rem;gap:8px;align-items:center;font-weight:800;font-size:.8rem}
.pf-meter i{display:block;height:12px;border-radius:9px;background:#1d2944;overflow:hidden}.pf-meter i b{display:block;height:100%;width:0;transition:width .2s}
.pf-rules{margin:0;padding:0;list-style:none;display:grid;gap:4px;font-weight:800;font-size:.84rem}.pf-rules li{border:1px solid #2b3b60;border-radius:10px;padding:.35em .6em;color:#8c9bc4}.pf-rules li.on{border-color:#3ddc97;color:#3ddc97}
.pf-table{width:100%;border-collapse:collapse;font-size:.82rem;font-weight:700}.pf-table td,.pf-table th{border:1px solid #2b3b60;padding:.35em .5em;text-align:center}`;

export function simulation(host, api) {
  const s = api.state;
  s.run = s.run || {};
  host.classList.add("pf");
  if (!document.getElementById("pf-css")) { const st = document.createElement("style"); st.id = "pf-css"; st.textContent = CSS; document.head.append(st); }
  const ui = hud(host, { store: s, save: api.save,
    ranks: [L("Sniffer", "Olfateador"), L("Particle Spotter", "Cazapartículas"), L("Gradient Guru", "As del gradiente"), L("Diffusion Master", "Maestro de la difusión")],
    missions: [["smell", L("Three hands up", "Tres manos arriba")], ["heat", L("Warm vs cold", "Calor contra frío")], ["fizz", L("Fizz myth", "Mito del gas")], ["membrane", L("Membrane test", "Prueba de la membrana")], ["body", L("Body delivery", "Reparto en el cuerpo")], ["cubes", L("Cube race", "Carrera de cubos")], ["factors", L("Five speed-ups", "Cinco aceleradores")]] });
  const r = rng(17);
  const gauss = () => Math.sqrt(-2 * Math.log(r() || 1e-6)) * Math.cos(6.2832 * r());
  const chip1 = ui.chip(" "), chip2 = ui.chip(" ");

  let scene = null;   /* the 3D layer, built once Three.js has loaded */

  /* ================================================ models ================= */
  const smoke = { p: new Float32Array(MAXP * 3), n: 0, t: 0, temp: 20, guess: null, count: [0, 0, 0], time: [null, null, null], hist: [], follow: false, map: false, trail: [] };
  const fizz = { shake: 0, open: false, flat: 0, burst: 0, seen: s.run.fizz || {} };
  const mem = { mode: "membrane", parts: [], mol: "o2", guess: null, cross: [0, 0], place: "lungs", chosen: {}, flow: false, tested: s.run.tested || {}, places: s.run.places || {} };
  const cube = { t: 0, on: false, guess: null, cut: false };

  function spray() {
    if (smoke.n >= MAXP) return ui.msg(L("The bottle is empty. Open the window to clear the air.", "El frasco está vacío. Abre la ventana para limpiar el aire."), "bad");
    for (let i = 0; i < PUFF; i++) { const k = (smoke.n + i) * 3; smoke.p[k] = SOURCE[0] + gauss() * .25; smoke.p[k + 1] = 1.75 + gauss() * .2; smoke.p[k + 2] = SOURCE[1] + gauss() * .25; }
    smoke.n += PUFF; sfx("pop"); if (scene) scene.sprayNow();
    ui.msg(L("Psssht! A high concentration of perfume particles in one corner. Watch them spread.", "¡Psssht! Mucha concentración de partículas de perfume en una esquina. Mira cómo se dispersan."), "good");
  }
  function clearAir() { smoke.n = 0; smoke.t = 0; smoke.count = [0, 0, 0]; smoke.time = [null, null, null]; smoke.hist = []; smoke.trail = []; ui.msg(L("Window opened: the air is clear. Spray again.", "Ventana abierta: aire limpio. Vuelve a rociar.")); }
  function stepSmoke(dt) {
    if (!smoke.n) return;
    smoke.t += dt;
    const sd = Math.sqrt(2 * D_BY_TEMP[smoke.temp] * dt), P = smoke.p, c = [0, 0, 0];
    const bounce = (v, lim) => v > lim ? 2 * lim - v : v < -lim ? -2 * lim - v : v;
    for (let i = 0; i < smoke.n; i++) {
      const k = i * 3, x = bounce(P[k] + gauss() * sd, ROOM.x - .1), z = bounce(P[k + 2] + gauss() * sd, ROOM.z - .1);
      let y = P[k + 1] + gauss() * sd * .5; if (y < .35) y = .7 - y; if (y > 3) y = 6 - y;
      P[k] = x; P[k + 1] = y; P[k + 2] = z;
      for (let j = 0; j < 3; j++) { const dx = x - PUPILS[j].pos[0], dz = z - PUPILS[j].pos[1]; if (dx * dx + dz * dz < NOSE_R * NOSE_R) c[j]++; }
    }
    smoke.count = c;
    if (smoke.follow) { smoke.trail.push(P[0], P[1], P[2]); if (smoke.trail.length > 300) smoke.trail.splice(0, 3); }
    c.forEach((v, j) => {
      if (smoke.time[j] != null || v < SMELL) return;
      smoke.time[j] = smoke.t; sfx("ok");
      const p = PUPILS[j];
      ui.msg(L(`${p.name} (${p.where()}) smells it after ${smoke.t.toFixed(1)} s!`, `¡${p.name} (${p.where()}) lo huele a los ${smoke.t.toFixed(1)} s!`), "good");
      if (j === 0 && smoke.guess) ui.msg(smoke.guess === "mia" ? L("Your prediction was right: Mia first, because the particles have the shortest way to go.", "Acertaste: Mia primero, porque las partículas tienen menos camino.") : L("Mia was first: the particles have the shortest way to go to reach her.", "Mia fue la primera: las partículas tienen menos camino hasta ella."), "good");
      if (j === 2) { s.run["far" + smoke.temp] = smoke.t; api.save(); compare(); }
      if (smoke.time.every(x => x != null)) ui.done("smell");
    });
    if (smoke.hist.length === 0 || smoke.t - smoke.hist[smoke.hist.length - 1][0] > .4) { smoke.hist.push([smoke.t, ...c]); if (smoke.hist.length > 120) smoke.hist.shift(); }
  }

  function resetMembrane() {
    mem.parts = []; mem.cross = [0, 0];
    const add = (mol, side, n) => { for (let i = 0; i < n; i++) mem.parts.push({ mol, x: side * (.5 + r() * 3.2), y: .5 + r() * 3, z: (r() - .5) * 1.6, spin: r() * 6 }); };
    if (mem.mode === "membrane") add(mem.mol, -1, MOL[mem.mol].small ? 26 : 9);
    else PLACES[mem.place].mol.forEach(([m, a, b]) => { add(m, -1, a); add(m, 1, b); });
    if (scene) scene.buildMolecules();
  }
  function sides(mol) { let a = 0, b = 0; mem.parts.forEach(p => { if (p.mol === mol) p.x < 0 ? a++ : b++; }); return [a, b]; }
  function stepMembrane(dt) {
    if (!mem.flow) return;
    mem.parts.forEach(p => {
      const big = !MOL[p.mol].small, sd = Math.sqrt(2 * (big ? .25 : 1.1) * dt);
      let x = p.x + gauss() * sd; p.y += gauss() * sd; p.z += gauss() * sd * .5; p.spin += dt;
      if ((x < 0) !== (p.x < 0) || Math.abs(x) < (big ? .55 : .12)) {
        const passes = !big && (x < 0) !== (p.x < 0) && r() < .6;
        if (passes) { mem.cross[x > 0 ? 0 : 1]++; x = x > 0 ? Math.max(x, .14) : Math.min(x, -.14); }
        else x = (p.x < 0 ? -1 : 1) * Math.max(Math.abs(x), big ? .6 : .14);
      }
      p.x = clamp(x, -4, 4); p.y = clamp(p.y, .35, 3.7); p.z = clamp(p.z, -.9, .9);
    });
    if (mem.mode === "membrane" && !mem.tested[mem.mol]) {
      const [, b] = sides(mem.mol);
      mem.t = (mem.t || 0) + dt;
      if ((MOL[mem.mol].small && b >= 8) || (!MOL[mem.mol].small && mem.t > 5)) {
        const m = MOL[mem.mol], ok = mem.guess === null ? null : mem.guess === m.small;
        mem.tested[mem.mol] = true; s.run.tested = mem.tested; api.save();
        ui.msg((ok === null ? "" : ok ? L("Correct prediction. ", "Buena predicción. ") : L("Surprise! ", "¡Sorpresa! ")) + (m.small
          ? L(`${m.n()} molecules are small enough to get through the membrane. Watch: some go back again, but more go from high to low.`, `Las moléculas de ${m.n().toLowerCase()} son lo bastante pequeñas para cruzar. Fíjate: algunas vuelven, pero van más de la zona alta a la baja.`)
          : L(`${m.n()} molecules are too big for the gaps. That is why the membrane is called partially permeable.`, `Las moléculas de ${m.n().toLowerCase()} son demasiado grandes. Por eso la membrana es parcialmente permeable.`)), "good");
        const keys = Object.keys(mem.tested);
        if (keys.filter(k => MOL[k].small).length >= 3 && keys.some(k => !MOL[k].small)) ui.done("membrane");
      }
    }
  }

  /* ================================================ panels ================= */
  const tabs = h("div", "pf-tabs"), panels = {};
  const STATIONS = [["smell", L("1. Perfume", "1. Perfume")], ["fizz", L("2. Fizzy drink", "2. Refresco")], ["membrane", L("3. Membrane", "3. Membrana")], ["body", L("4. In your body", "4. En tu cuerpo")], ["cubes", L("5. Cubes", "5. Cubos")], ["factors", L("6. Speed", "6. Velocidad")]];
  const tabBtns = STATIONS.map(([k, label]) => { const b = button(label, () => go(k)); b.dataset.id = k; tabs.append(b); panels[k] = h("div", "pf-panel"); return b; });
  ui.dock.append(tabs, ...Object.values(panels));
  let station = "smell";

  /* --- perfume --- */
  const meters = PUPILS.map(p => { const w = h("div", "pf-meter"), bar = h("i"), f = h("b"), v = h("span"); f.style.background = p.col; bar.append(f); w.append(h("span", null, p.name + " · " + p.where()), bar, v); return { w, f, v }; });
  let camMode = "room";
  panels.smell.append(
    h("p", "lk-note", L("Predict first, then spray. Each student puts a hand up when enough perfume particles reach their nose.", "Primero predice y luego rocía. Cada estudiante levanta la mano cuando llegan suficientes partículas a su nariz.")),
    choice(L("Who will smell it first?", "¿Quién lo olerá primero?"), PUPILS.map(p => [p.id, p.name]), null, k => { smoke.guess = k; }),
    choice(L("Room temperature", "Temperatura del aula"), [[10, "❄ 10 °C"], [20, "20 °C"], [30, "☀ 30 °C"]], 20, k => { if (smoke.n && k !== smoke.temp) clearAir(); smoke.temp = k; ui.msg(L("Warmer particles have more energy and move faster (the difference is exaggerated so you can see it).", "Con más calor las partículas tienen más energía y van más rápido (aquí se exagera la diferencia para verla).")); }),
    row(L("Do it", "Actúa"), button(L("Spray the perfume", "Rociar perfume"), spray, "go"), button(L("Open window (reset)", "Abrir ventana (reiniciar)"), clearAir)),
    row(L("Science goggles", "Gafas de ciencia"),
      button(L("Concentration map", "Mapa de concentración"), b => { smoke.map = !smoke.map; b.setAttribute("aria-pressed", smoke.map); }),
      button(L("Follow one particle", "Seguir una partícula"), b => { smoke.follow = !smoke.follow; smoke.trail = []; b.setAttribute("aria-pressed", smoke.follow); if (smoke.follow) ui.msg(L("One particle moves randomly, in every direction. The spreading comes from millions of random moves.", "Una partícula se mueve al azar, en todas direcciones. La dispersión nace de millones de movimientos aleatorios.")); })),
    row(L("Camera", "Cámara"), ...[["room", L("The room", "El aula")], ["top", L("Bird's-eye", "Desde arriba")], ["sam", L("Sam's seat", "Sitio de Sam")], ["board", L("Whiteboard", "Pizarra")]].map(([k, l]) => button(l, () => { camMode = k; aim(); }))),
    ...meters.map(m => m.w));
  const cmp = h("p", "lk-note"); panels.smell.append(cmp);
  function compare() {
    const a = s.run.far10, b = s.run.far20, c = s.run.far30, f = v => v ? v.toFixed(1) + " s" : "–";
    cmp.textContent = L(`Time to reach Sam: 10 °C ${f(a)} · 20 °C ${f(b)} · 30 °C ${f(c)}. Mission: get a time at 10 °C and at 30 °C.`, `Tiempo hasta Sam: 10 °C ${f(a)} · 20 °C ${f(b)} · 30 °C ${f(c)}. Misión: consigue un tiempo a 10 °C y otro a 30 °C.`);
    if (a && c) ui.done("heat");
  }
  compare();

  /* --- fizzy drink --- */
  const fizzNote = h("p", "lk-note", L("Carbon dioxide is squeezed into the drink under pressure. Try opening a still bottle, then a shaken one.", "El dióxido de carbono está disuelto a presión. Abre una botella quieta y luego una agitada."));
  function openBottle() {
    if (fizz.open) return ui.msg(L("It is already open. Put the cap back first.", "Ya está abierta. Pon el tapón primero."), "bad");
    fizz.open = true; const shaken = fizz.shake > .3; fizz.burst = shaken ? 1 : .15; fizz.seen[shaken ? "shaken" : "still"] = true; s.run.fizz = fizz.seen; api.save(); sfx(shaken ? "zap" : "pop");
    if (shaken) ui.msg(L("FOAM! Opening drops the pressure, so gas comes out of the liquid all at once. Shaking made thousands of tiny bubbles for it to grow on. The gas PUSHES the foam out.", "¡ESPUMA! Al abrir baja la presión y el gas sale de golpe. Al agitar se crearon miles de burbujitas donde crecer. El gas EMPUJA la espuma."), "good");
    else ui.msg(L("Just a gentle hiss: few bubble starters, so the gas leaves slowly.", "Solo un siseo suave: hay pocas burbujas iniciales y el gas sale despacio."), "good");
  }
  const fizzSay = h("p", "lk-note"); fizzSay.setAttribute("role", "status");
  function fizzAnswer(btn, right) {
    fizzQ.querySelectorAll("button").forEach(x => { x.style.borderColor = ""; x.style.background = ""; });
    btn.style.borderColor = right ? "#3ddc97" : "#ff6b7d"; btn.style.background = right ? "rgba(61,220,151,.22)" : "rgba(255,107,125,.2)";
    const text = right ? L("✓ Correct. The carbon dioxide spreads from high concentration (just above the bottle) to low concentration (the room), particles moving at random. That is diffusion.", "✓ Correcto. El dióxido de carbono pasa de mucha concentración (sobre la botella) a poca (el aula), con partículas moviéndose al azar. Eso es difusión.")
      : L("✗ Not this one. The expanding gas pushes the foam out, all in one direction. That is pressure, not particles spreading at random. Try the other answer.", "✗ Esta no. El gas al expandirse empuja la espuma, toda en una dirección. Es presión, no partículas moviéndose al azar. Prueba la otra.");
    fizzSay.textContent = text; ui.msg(text, right ? "good" : "bad"); fizzSay.scrollIntoView({ block: "nearest" });
    if (right) ui.done("fizz");
  }
  const fizzQ = row(L("Which part is mainly diffusion?", "¿Qué parte es sobre todo difusión?"),
    button(L("Foam shooting out of the neck", "La espuma que sale disparada"), b => fizzAnswer(b, false)),
    button(L("The gas slowly spreading through the air", "El gas que se dispersa por el aire"), b => fizzAnswer(b, true)), fizzSay);
  panels.fizz.append(fizzNote,
    row(L("Do it", "Actúa"), button(L("Shake it!", "¡Agitar!"), () => { if (fizz.open) return ui.msg(L("Not while it is open!", "¡Abierta no!"), "bad"); fizz.shake = Math.min(1, fizz.shake + .35); sfx("pop"); ui.msg(L("Shake shake... tiny bubbles are forming inside.", "Agita, agita... se forman burbujitas dentro.")); }),
      button(L("Open the cap", "Abrir el tapón"), openBottle, "go"),
      button(L("New bottle", "Botella nueva"), () => { fizz.open = false; fizz.shake = 0; fizz.flat = 0; fizz.burst = 0; ui.msg(L("A fresh, sealed bottle.", "Botella nueva y cerrada.")); })), fizzQ);

  /* --- membrane --- */
  const memCount = h("p", "lk-note");
  const molPick = choice(L("1. Choose a substance", "1. Elige una sustancia"), Object.entries(MOL).map(([k, m]) => [k, m.n()]), mem.mol, k => { mem.mol = k; mem.guess = null; mem.flow = false; mem.t = 0; delete mem.tested[k]; guessPick.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); resetMembrane(); ui.msg(L("Will it cross the membrane? Predict, then release.", "¿Cruzará la membrana? Predice y suelta.")); });
  const guessPick = choice(L("2. Predict: will it get through?", "2. Predice: ¿pasará?"), [["y", L("Yes", "Sí")], ["n", L("No", "No")]], null, k => { mem.guess = k === "y"; });
  panels.membrane.append(h("p", "lk-note", L("A cell membrane is partially permeable: some molecules get through, others cannot. Test 3 small ones and 1 large one.", "La membrana es parcialmente permeable: unas moléculas pasan y otras no. Prueba 3 pequeñas y 1 grande.")), molPick, guessPick,
    row(L("3. Go", "3. Adelante"), button(L("Release the molecules", "Soltar las moléculas"), () => { if (mem.guess === null) return ui.msg(L("Make your prediction first.", "Haz primero tu predicción."), "bad"); mem.flow = true; }, "go"), button(L("Reset", "Reiniciar"), () => { mem.flow = false; mem.t = 0; delete mem.tested[mem.mol]; resetMembrane(); })), memCount);

  /* --- body --- */
  const bodyAsk = h("div", "pf-panel"), bodyCount = h("p", "lk-note");
  function buildAsk() {
    bodyAsk.textContent = ""; mem.chosen = {};
    const pl = PLACES[mem.place];
    pl.mol.forEach(([m, , , to]) => {
      const opts = [["a", L("To: ", "Hacia: ") + pl.a()], ["b", L("To: ", "Hacia: ") + pl.b()]];
      bodyAsk.append(choice(L(`Net movement of ${MOL[m].n().toLowerCase()}?`, `¿Movimiento neto de ${MOL[m].n().toLowerCase()}?`), opts, null, k => {
        if (k !== to) { mem.chosen[m] = false; return ui.msg(L("Count the molecules on each side. Net movement goes from the higher number to the lower.", "Cuenta las moléculas de cada lado. El movimiento neto va de donde hay más a donde hay menos."), "bad"); }
        mem.chosen[m] = true; sfx("ok");
        if (pl.mol.every(([x]) => mem.chosen[x])) { mem.flow = true; mem.places[mem.place] = true; s.run.places = mem.places; api.save(); ui.msg(pl.why(), "good"); if (Object.keys(mem.places).length >= 3) ui.done("body"); }
        else ui.msg(L("Right. Now the next substance.", "Correcto. Ahora la siguiente sustancia."), "good");
      }));
    });
  }
  panels.body.append(h("p", "lk-note", L("Why living things need diffusion: every cell must get useful substances in and wastes out. Solve 3 places.", "Por qué los seres vivos necesitan la difusión: cada célula debe recibir sustancias útiles y sacar desechos. Resuelve 3 lugares.")),
    choice(L("Choose a place", "Elige un lugar"), Object.entries(PLACES).map(([k, p]) => [k, p.n()]), mem.place, k => { mem.place = k; mem.flow = false; resetMembrane(); buildAsk(); if (scene) scene.sideTags(); }), bodyAsk, bodyCount);

  /* --- cubes --- */
  const table = h("table", "pf-table");
  table.innerHTML = `<tr><th>${L("Side", "Lado")}</th><th>1 cm</th><th>2 cm</th><th>3 cm</th></tr><tr><th>${L("Surface area", "Superficie")}</th><td>6 cm²</td><td>24 cm²</td><td>54 cm²</td></tr><tr><th>${L("Volume", "Volumen")}</th><td>1 cm³</td><td>8 cm³</td><td>27 cm³</td></tr><tr><th>SA : V</th><td>6 : 1</td><td>3 : 1</td><td>2 : 1</td></tr>`;
  const cubeNote = h("p", "lk-note", L("Each cube of jelly is cut open so you can see how far the purple dye has diffused in.", "Cada cubo de gelatina está cortado para ver hasta dónde ha difundido el colorante morado."));
  panels.cubes.append(cubeNote, table,
    choice(L("Predict: which is purple all through first?", "Predice: ¿cuál se tiñe entero primero?"), [[1, "1 cm"], [2, "2 cm"], [3, "3 cm"]], null, k => { cube.guess = k; }),
    row(L("Do it", "Actúa"), button(L("Drop into the dye", "Meter en el colorante"), () => { if (!cube.guess) return ui.msg(L("Make your prediction first.", "Haz primero tu predicción."), "bad"); cube.on = true; cube.t = 0; cube.done = {}; sfx("pop"); }, "go"),
      button(L("Cut the 2 cm cube into eight", "Cortar el cubo de 2 cm en ocho"), b => { cube.cut = !cube.cut; b.setAttribute("aria-pressed", cube.cut); cube.on = false; cube.t = 0;
        ui.msg(cube.cut ? L("Same 8 cm³ of jelly, but 48 cm² of surface instead of 24. Drop them in again!", "Los mismos 8 cm³ de gelatina, pero 48 cm² de superficie en vez de 24. ¡Vuelve a meterlos!") : L("One 2 cm cube again.", "Otra vez un solo cubo de 2 cm."), "good"); })));
  const depth = () => .28 * Math.sqrt(cube.t);
  function stepCubes(dt) {
    if (!cube.on) return;
    cube.t += dt;
    [1, 2, 3].forEach(n => {
      const half = (n === 2 && cube.cut ? 1 : n) / 2;
      if (depth() >= half && !cube.done[n]) {
        cube.done[n] = cube.t; sfx("ok");
        ui.msg(L(`The ${n} cm ${n === 2 && cube.cut ? "pieces are" : "cube is"} purple all through after ${cube.t.toFixed(0)} s.`, `${n === 2 && cube.cut ? "Los trozos de" : "El cubo de"} ${n} cm: todo morado a los ${cube.t.toFixed(0)} s.`), "good");
        if (n === 3) { cube.on = false; ui.msg(L("The dye went in at the same speed everywhere. Small cubes finish first: more surface for each cm³ (bigger SA:V) and less distance to the centre.", "El colorante avanzó igual de rápido en todos. Los pequeños acaban antes: más superficie por cada cm³ (mayor SA:V) y menos distancia al centro."), "good"); ui.done("cubes"); }
      }
    });
  }

  /* --- speed factors: a fair race between two tanks --- */
  const fac = { k: "temp", guess: null, on: false, t: 0, lanes: [], run: 0, done: s.run.fac || {} };
  function setupRace() {
    const f = FACTORS[fac.k]; fac.on = false; fac.t = 0; fac.guess = null; fac.run++;
    fac.lanes = [0, 1].map(i => {
      const fast = i === f.fast, n = fac.k === "grad" ? (fast ? 48 : 24) : 32;
      const boost = !fast ? 1 : { temp: 1.8, state: 2.6, area: 2, dist: 2.4, grad: 1 }[fac.k];
      return { fast, n, boost, crossed: 0, acc: 0, time: null };
    });
  }
  function stepRace(dt) {
    if (!fac.on) return;
    fac.t += dt;
    fac.lanes.forEach(l => {
      if (l.time != null) return;
      l.acc += dt * .07 * l.boost * (l.n - 2 * l.crossed);   /* net rate follows the difference between the sides */
      while (l.acc >= 1 && l.crossed < TARGET) { l.acc--; l.crossed++; }
      if (l.crossed >= TARGET) { l.time = fac.t; sfx("ok"); }
    });
    if (fac.lanes.every(l => l.time != null)) finishRace();
  }
  function finishRace() {
    fac.on = false;
    const f = FACTORS[fac.k], [a, b] = fac.lanes, win = a.time < b.time ? "A" : "B";
    fac.done[fac.k] = true; s.run.fac = fac.done; api.save(); paintRules();
    const text = (fac.guess === win ? L("Correct prediction. ", "Buena predicción. ") : L("Surprise! ", "¡Sorpresa! ")) + L(`Tank ${win} won: A ${a.time.toFixed(1)} s, B ${b.time.toFixed(1)} s. ${f.why()}`, `Ganó el tanque ${win}: A ${a.time.toFixed(1)} s, B ${b.time.toFixed(1)} s. ${f.why()}`);
    facSay.textContent = text; ui.msg(text, "good");
    if (Object.keys(FACTORS).every(k => fac.done[k])) ui.done("factors");
  }
  const facSay = h("p", "lk-note"); facSay.setAttribute("role", "status");
  const rules = h("ul", "pf-rules");
  function paintRules() {
    rules.textContent = "";
    Object.entries(FACTORS).forEach(([k, f]) => rules.append(h("li", fac.done[k] ? "on" : "", fac.done[k] ? "✓ " + f.rule() : f.n() + ": ?")));
  }
  const facBars = ["A", "B"].map(n => { const w = h("div", "pf-meter"), bar = h("i"), f = h("b"), v = h("span"); f.style.background = n === "A" ? "#35d0ff" : "#ffd54a"; bar.append(f); w.append(h("span", null, L("Tank ", "Tanque ") + n), bar, v); return { w, f, v }; });
  const facTags = h("p", "lk-note");
  const facGuess = choice(L("2. Predict: which tank is faster?", "2. Predice: ¿qué tanque es más rápido?"), [["A", "A"], ["B", "B"]], null, k => { fac.guess = k; });
  function newRace(k) {
    fac.k = k; setupRace(); facSay.textContent = "";
    if (station === "factors") ui.msg(L("Predict which tank is faster, then start the race.", "Predice qué tanque es más rápido y empieza la carrera."));
    facGuess.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false"));
    const [a, b] = FACTORS[k].tags(); facTags.textContent = `A: ${a}.  B: ${b}.  ` + L("Everything else is the same.", "Todo lo demás es igual.");
    if (scene) scene.buildRace();
  }
  panels.factors.append(
    h("p", "lk-note", L("What speeds diffusion up? Race two tanks that differ in just one thing. First to move 10 particles across wins. (Not to scale: the differences are exaggerated.)", "¿Qué acelera la difusión? Compara dos tanques que solo difieren en una cosa. Gana el primero que pase 10 partículas. (No está a escala: las diferencias se exageran.)")),
    choice(L("1. Change one thing", "1. Cambia una cosa"), Object.entries(FACTORS).map(([k, f]) => [k, f.n()]), "temp", newRace), facTags, facGuess,
    row(L("3. Go", "3. Adelante"), button(L("Start the race", "Empezar la carrera"), () => { if (!fac.guess) return ui.msg(L("Make your prediction first.", "Haz primero tu predicción."), "bad"); const g = fac.guess; setupRace(); fac.guess = g; fac.on = true; facSay.textContent = ""; ui.msg(L("Racing... first to move 10 particles across wins.", "Carrera en marcha... gana el primero que pase 10 partículas.")); if (scene) scene.buildRace(); }, "go")),
    ...facBars.map(x => x.w), facSay, h("span", "lk-h", L("Diffusion is faster with...", "La difusión es más rápida con...")), rules);
  paintRules(); newRace("temp");

  /* ================================================ 3D ===================== */
  const CAMS = {
    room: { theta: .55, phi: 1.04, dist: 12, target: [0, .6, -.1] },
    top: { theta: 0, phi: .26, dist: 15, target: [0, 0, 0] },
    sam: { theta: .99, phi: 1.33, dist: 8.2, target: [-1.5, 1.3, -.9] },
    board: { theta: .05, phi: 1.4, dist: 6, target: [0, 2.2, -4.4] },
    fizz: { theta: .12, phi: 1.3, dist: 5, target: [2.6, 2, -2.9] },
    cubes: { theta: 0, phi: 1.12, dist: 5.4, target: [1.55, 1.3, -2.9] },
    micro: { theta: 0, phi: 1.45, dist: 10.5, target: [0, 1.9, 0] },
    factors: { theta: .12, phi: 1.42, dist: 10.5, target: [0, 2.1, 0] },
  };
  function aim(snap) {
    if (!scene) return;
    scene.st.flyTo(CAMS[station === "smell" ? camMode : station === "membrane" || station === "body" ? "micro" : station], snap);
  }
  function go(k) {
    station = k;
    tabBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === k)));
    Object.entries(panels).forEach(([x, p]) => { p.hidden = x !== k; });
    if (k === "membrane" || k === "body") { mem.mode = k; mem.flow = false; mem.t = 0; resetMembrane(); if (k === "body") buildAsk(); }
    if (scene) { scene.show(k); aim(true); }
    ui.msg({ smell: L("The classroom is ready. Who will smell the perfume first?", "El aula está lista. ¿Quién olerá primero el perfume?"), fizz: L("The bottle is on the teacher's bench.", "La botella está en la mesa del profesor."), membrane: L("Zoomed in: a cell membrane.", "Con zoom: una membrana celular."), body: L("Inside living things.", "Dentro de los seres vivos."), cubes: L("Three jelly cubes on the bench.", "Tres cubos de gelatina en la mesa."), factors: L("Two tanks, one difference. Predict, then race.", "Dos tanques, una diferencia. Predice y compite.") }[k]);
  }

  let last = performance.now();
  const clock = setInterval(() => {
    if (!ui.root.isConnected) return clearInterval(clock);
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    if (document.hidden) return;
    stepSmoke(dt); stepMembrane(dt); stepCubes(dt); stepRace(dt);
    facBars.forEach((m, i) => { const l = fac.lanes[i]; m.f.style.width = l.crossed / TARGET * 100 + "%"; const v = l.time != null ? l.time.toFixed(1) + " s" : l.crossed + " / " + TARGET; if (m.v.textContent !== v) m.v.textContent = v; });
    if (!fizz.open) fizz.shake = Math.max(0, fizz.shake - dt * .015); else { fizz.burst = Math.max(0, fizz.burst - dt * .22); fizz.flat = Math.min(1, fizz.flat + dt * .04); }
    meters.forEach((m, j) => { const v = smoke.count[j]; m.f.style.width = Math.min(100, v * 2) + "%"; const t = smoke.time[j]; m.v.textContent = t != null ? "✋ " + t.toFixed(1) + " s" : v ? v + "" : "–"; });
    if (station === "smell") { chip1.firstChild.textContent = L("Time", "Tiempo"); chip1.set(smoke.t.toFixed(1) + " s"); chip2.firstChild.textContent = L("Particles", "Partículas"); chip2.set(smoke.n); }
    else if (station === "cubes") { chip1.firstChild.textContent = L("Time", "Tiempo"); chip1.set(cube.t.toFixed(0) + " s"); chip2.firstChild.textContent = L("Dye depth", "Colorante"); chip2.set(depth().toFixed(1) + " cm"); }
    else if (station === "fizz") { chip1.firstChild.textContent = L("Shaken", "Agitado"); chip1.set(Math.round(fizz.shake * 100) + "%"); chip2.firstChild.textContent = L("Gas left", "Gas que queda"); chip2.set(Math.round(100 - fizz.flat * 100) + "%"); }
    else if (station === "factors") { chip1.firstChild.textContent = L("Time", "Tiempo"); chip1.set(fac.t.toFixed(1) + " s"); chip2.firstChild.textContent = L("Across A · B", "Cruzadas A · B"); chip2.set(fac.lanes[0].crossed + " · " + fac.lanes[1].crossed); }
    else {
      const list = [...new Set(mem.parts.map(p => p.mol))];
      const names = mem.mode === "body" ? [PLACES[mem.place].a(), PLACES[mem.place].b()] : [L("Outside", "Fuera"), L("Inside cell", "Dentro")];
      const txt = list.map(m => { const [a, b] = sides(m); return `${MOL[m].n()}: ${names[0]} ${a} · ${names[1]} ${b}`; }).join("  |  ");
      const el = mem.mode === "body" ? bodyCount : memCount;
      const full = mem.mode === "membrane" ? `${txt}. ${L("Crossings in", "Cruces hacia dentro")}: ${mem.cross[0]}, ${L("back out", "hacia fuera")}: ${mem.cross[1]}` : txt;
      if (el.textContent !== full) el.textContent = full;
      chip1.firstChild.textContent = names[0]; chip1.set(mem.parts.filter(p => p.x < 0).length); chip2.firstChild.textContent = names[1]; chip2.set(mem.parts.filter(p => p.x >= 0).length);
    }
  }, 50);
  resetMembrane(); buildAsk();
  go("smell");
  loadThree().then(() => {
    const st = makeStage(ui.view, { cam: CAMS.room, limits: { minDist: 3, maxDist: 18, minPhi: .2, maxPhi: 1.52 }, swayAmp: .05, sunPos: [5, 9, 6], sun: 1.3, hemi: .5, exposure: .9, shadowRange: 11, fitAspect: 1.4 });
    if (!st) return;
    scene = build(st);
    scene.show(station); aim(true);
  });

  /* ---------------------------------------------------------------- builder */
  function build(st) {
    st.scene.environment = null;
    const room = new T.Group(), micro = new T.Group(), bench = { fizz: new T.Group(), cubes: new T.Group() };
    const klass = new T.Group();   /* people and desks: hidden for the close-up bench stations */
    st.scene.add(room, micro); room.add(klass, bench.fizz, bench.cubes);
    const sky = canvasTex(8, 256, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, "#3f8fe0"); gr.addColorStop(.6, "#bfe4ff"); gr.addColorStop(1, "#e9f6ff"); g.fillStyle = gr; g.fillRect(0, 0, w, hh); });
    const deep = canvasTex(8, 256, (g, w, hh) => { const gr = g.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, "#1a0b33"); gr.addColorStop(.55, "#4a1f56"); gr.addColorStop(1, "#160a26"); g.fillStyle = gr; g.fillRect(0, 0, w, hh); });
    const add = (parent, geo, m, x, y, z, shadow = true) => { const o = mesh(geo, m, x, y, z, shadow); parent.add(o); return o; };
    const box = (parent, w, hh, d, col, x, y, z, rough = .7) => add(parent, new T.BoxGeometry(w, hh, d), std(col, rough), x, y, z);
    const flat = (parent, w, hh, tex, x, y, z, ry = 0) => { const m = add(parent, new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({ map: tex, toneMapped: false }), x, y, z, false); m.rotation.y = ry; return m; };

    /* ---- outside world ---- */
    const grass = add(room, new T.CircleGeometry(60, 48), std(0x5b9b45, 1), 0, -.06, 0, false); grass.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 13 + r() * 22, x = Math.cos(a) * d, z = Math.sin(a) * d, k = .8 + r(); add(room, new T.CylinderGeometry(.15 * k, .2 * k, 1.2 * k, 8), std(0x7a5232), x, .6 * k, z, false); add(room, new T.IcosahedronGeometry(.95 * k, 1), std([0x3f8f3a, 0x57a84a, 0x2f7d46][i % 3]), x, 1.8 * k, z, false); }

    /* ---- the classroom: one-sided walls, so the camera can always see in ---- */
    const planks = canvasTex(512, 512, g => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#c99a63", "#bd8d57", "#d2a56e", "#b98752"][i % 4]; g.fillRect(i * 64, 0, 64, 512); g.fillStyle = "rgba(60,30,10,.35)"; g.fillRect(i * 64, 0, 2, 512); for (let j = 0; j < 3; j++) g.fillRect(i * 64, (i * 97 + j * 190) % 512, 64, 2); for (let k = 0; k < 14; k++) { g.strokeStyle = "rgba(90,50,20,.18)"; g.beginPath(); const x = i * 64 + 6 + r() * 52; g.moveTo(x, r() * 512); g.lineTo(x + 3, r() * 512); g.stroke(); } } }, [3, 2]);
    const floor = add(room, new T.PlaneGeometry(12.4, 9.4), new T.MeshStandardMaterial({ map: planks, roughness: .55 }), 0, 0, 0, false); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    const wall = (w, x, z, ry, col) => { const m = add(room, new T.PlaneGeometry(w, 4.2), std(col, .95), x, 2.1, z, false); m.rotation.y = ry; return m; };
    wall(12.4, 0, -4.7, 0, 0xf3e7cf); wall(9.4, -6.2, 0, Math.PI / 2, 0xbfdce0); wall(9.4, 6.2, 0, -Math.PI / 2, 0xbfdce0); wall(12.4, 0, 4.7, Math.PI, 0xf3e7cf);
    const windowTex = canvasTex(256, 192, g => { const gr = g.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, "#56a8f0"); gr.addColorStop(1, "#dff2ff"); g.fillStyle = gr; g.fillRect(0, 0, 256, 192); g.fillStyle = "#fff"; [[60, 50], [180, 70]].forEach(([x, y]) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + i * 14 - 28, y + (i % 2) * 6, 15, 0, 7); g.fill(); } }); g.fillStyle = "#4f9d55"; g.beginPath(); g.arc(50, 215, 66, 0, 7); g.arc(190, 220, 80, 0, 7); g.fill(); g.strokeStyle = "#fbf7ee"; g.lineWidth = 12; g.strokeRect(0, 0, 256, 192); g.strokeRect(128, 0, 1, 192); g.strokeRect(0, 96, 256, 1); });
    [-2.4, 1.6].forEach(z => flat(room, 2.4, 1.8, windowTex, -6.17, 2.3, z, Math.PI / 2));
    [-1.8, 2].forEach((z, i) => flat(room, 1.5, 1.9, canvasTex(192, 256, g => { g.fillStyle = "#fffdf4"; g.fillRect(0, 0, 192, 256); g.fillStyle = i ? "#e4572e" : "#2a7de1"; g.fillRect(0, 0, 192, 50); g.fillStyle = "#fff"; g.font = "800 24px system-ui"; g.textAlign = "center"; g.fillText(i ? L("CELLS", "CÉLULAS") : L("PARTICLES", "PARTÍCULAS"), 96, 34); for (let k = 0; k < (i ? 3 : 26); k++) { g.fillStyle = ["#2a7de1", "#e4572e", "#2fbf71", "#f3a712"][k % 4]; g.beginPath(); i ? g.ellipse(96, 95 + k * 60, 55, 24, 0, 0, 7) : g.arc(20 + r() * 152, 70 + r() * 165, 8, 0, 7); g.fill(); } }), 6.17, 2.3, z, -Math.PI / 2));
    box(room, .12, 2.9, 1.3, 0x9a6236, -6.15, 1.45, 3.7); add(room, new T.SphereGeometry(.07, 10, 8), std(0xffd54a, .2, .8), -6.02, 1.45, 3.25);
    flat(room, .8, .8, canvasTex(128, 128, g => { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = "#1f2547"; g.lineWidth = 7; g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 22); g.moveTo(64, 64); g.lineTo(96, 74); g.stroke(); }), 4.9, 3.2, -4.67);
    [[5.4, -4], [-5.5, -4.1]].forEach(([x, z]) => { add(room, new T.CylinderGeometry(.3, .22, .55, 16), std(0xc4633b), x, .28, z); for (let i = 0; i < 9; i++) { const leaf = add(room, new T.SphereGeometry(.26, 10, 8), std(i % 2 ? 0x2f8f4e : 0x55b266, .8), x + (r() - .5) * .5, .75 + r() * .7, z + (r() - .5) * .4); leaf.scale.set(.7, 1.2, .45); } });

    /* ---- whiteboard with the live graph ---- */
    const bc = document.createElement("canvas"); bc.width = 1024; bc.height = 512;
    const boardTex = new T.CanvasTexture(bc); boardTex.encoding = T.sRGBEncoding; boardTex.anisotropy = 8;
    box(room, 5.3, 2.75, .08, 0x8d97a8, 0, 2.3, -4.66, .35); flat(room, 5.1, 2.55, boardTex, 0, 2.3, -4.6); box(room, 3, .07, .2, 0x8d97a8, 0, .97, -4.55);
    [0x2a7de1, 0xe4572e, 0x2fbf71].forEach((c, i) => add(room, new T.CylinderGeometry(.035, .035, .3, 10), std(c), -.5 + i * .4, 1.04, -4.52).rotation.z = Math.PI / 2);
    function drawBoard() {
      const g = bc.getContext("2d"); g.fillStyle = "#fbfdff"; g.fillRect(0, 0, 1024, 512);
      g.fillStyle = "#1f2547"; g.font = "800 46px system-ui"; g.textAlign = "left"; g.fillText(L("DIFFUSION: how strong is the smell?", "DIFUSIÓN: ¿cuánto se huele?"), 36, 62);
      g.font = "600 28px system-ui"; g.fillStyle = "#566082"; g.fillText(L("net movement from HIGH to LOW concentration", "movimiento neto de concentración ALTA a BAJA"), 36, 102);
      g.strokeStyle = "#1f2547"; g.lineWidth = 4; g.beginPath(); g.moveTo(80, 135); g.lineTo(80, 440); g.lineTo(990, 440); g.stroke();
      const tMax = Math.max(20, smoke.t), vMax = Math.max(30, ...smoke.hist.flatMap(x => x.slice(1)));
      const X = t => 80 + 910 * clamp((t - (smoke.hist[0] ? Math.min(smoke.hist[0][0], Math.max(0, smoke.t - 60)) : 0)) / tMax, 0, 1), Y = v => 440 - 290 * v / vMax;
      g.setLineDash([12, 10]); g.strokeStyle = "#8a93b0"; g.beginPath(); g.moveTo(80, Y(SMELL)); g.lineTo(990, Y(SMELL)); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#566082"; g.font = "600 24px system-ui"; g.fillText(L("can smell it", "se huele"), 880, Y(SMELL) - 8);
      ["#d92b45", "#c78a00", "#1474b8"].forEach((c, j) => { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); smoke.hist.forEach((row, i) => { i ? g.lineTo(X(row[0]), Y(row[j + 1])) : g.moveTo(X(row[0]), Y(row[j + 1])); }); g.stroke(); g.fillStyle = c; g.font = "800 30px system-ui"; g.fillText(PUPILS[j].name, 120 + j * 160, 492); });
      g.fillStyle = "#1f2547"; g.font = "600 26px system-ui"; g.fillText(L("time →", "tiempo →"), 860, 480);
      boardTex.needsUpdate = true;
    }

    /* ---- people ---- */
    function person(x, z, o) {
      const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = o.face; klass.add(g);
      const skin = o.skin, shirt = o.shirt, seat = o.stand ? .5 : 0;
      [-.13, .13].forEach(dx => {
        if (o.stand) add(g, new T.CylinderGeometry(.09, .08, .95, 12), std(0x2b3a5c), dx, .48, 0);
        else { const th = add(g, new T.CylinderGeometry(.1, .09, .42, 12), std(0x2b3a5c), dx, .56, .14); th.rotation.x = Math.PI / 2; add(g, new T.CylinderGeometry(.08, .07, .52, 12), std(0x2b3a5c), dx, .29, .34); }
        box(g, .17, .1, .28, 0xf3f4f8, dx, .06, o.stand ? .05 : .4);
      });
      const torso = add(g, new T.CylinderGeometry(.22, .27, .62, 20), std(shirt, .85), 0, .9 + seat, 0);
      add(g, new T.SphereGeometry(.22, 20, 12, 0, 6.3, 0, Math.PI / 2), std(shirt, .85), 0, 1.2 + seat, 0).scale.y = .55;
      const head = new T.Group(); head.position.set(0, 1.52 + seat, 0); g.add(head);
      add(head, new T.SphereGeometry(.23, 28, 20), std(skin, .65), 0, 0, 0);
      add(head, new T.SphereGeometry(.25, 28, 16, 0, 6.3, 0, Math.PI * .46), std(o.hair, .9), 0, .02, -.02).rotation.x = -.3;
      if (o.long) add(head, new T.SphereGeometry(.2, 16, 12), std(o.hair, .9), 0, -.1, -.14).scale.set(1.15, 1.35, .7);
      [-.08, .08].forEach(dx => { add(head, new T.SphereGeometry(.043, 10, 8), std(0xffffff, .3), dx, .02, .2, false); add(head, new T.SphereGeometry(.022, 8, 6), std(0x1a1d2e, .3), dx, .02, .24, false); });
      add(head, new T.SphereGeometry(.035, 8, 6), std(skin, .65), 0, -.05, .23);
      const smile = add(head, new T.TorusGeometry(.07, .012, 8, 16, Math.PI), std(0x8a2b3a, .5), 0, -.1, .205, false); smile.rotation.z = Math.PI;
      const arms = [-1, 1].map(side => {
        const piv = new T.Group(); piv.position.set(side * .27, 1.16 + seat, 0); g.add(piv);
        add(piv, new T.CylinderGeometry(.075, .065, .34, 10), std(shirt, .85), 0, -.15, 0); add(piv, new T.CylinderGeometry(.058, .05, .3, 10), std(skin, .65), 0, -.45, 0); add(piv, new T.SphereGeometry(.075, 12, 10), std(skin, .65), 0, -.63, 0);
        piv.rotation.z = side * .12; if (!o.stand) piv.rotation.x = -.55; return piv;
      });
      return { g, head, arms, torso };
    }
    function desk(x, z, face) {
      const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = face; klass.add(g);
      box(g, 1.15, .07, .6, 0xd9a866, 0, .86, .62, .4);
      [[-.52, .38], [.52, .38], [-.52, .86], [.52, .86]].forEach(([a, b]) => box(g, .06, .84, .06, 0x6c7488, a, .42, b, .3));
      box(g, .6, .06, .55, 0x2f6fd0, 0, .47, -.02); box(g, .6, .7, .06, 0x2f6fd0, 0, .88, -.3);
      [[-.25, -.22], [.25, -.22], [-.25, .2], [.25, .2]].forEach(([a, b]) => box(g, .05, .46, .05, 0x6c7488, a, .23, b, .3));
      box(g, .32, .025, .24, [0xffffff, 0xff8a5b, 0x5bd1a5][Math.floor(r() * 3)], .2, .91, .62); add(g, new T.CylinderGeometry(.015, .015, .22, 8), std(0x2a7de1), -.2, .91, .6).rotation.z = Math.PI / 2;
    }
    const SKINS = [0xf2c6a0, 0xc68642, 0x8d5524, 0xe0a57e, 0xffd9b8], HAIRS = [0x2b1a10, 0x6b3b17, 0xd9a441, 0x111118, 0xa23b1e], SHIRTS = [0x7c5cff, 0x16a085, 0xf28c28, 0x5d6d8e, 0xd6478b, 0x3c9d5d];
    const pupils = PUPILS.map((p, j) => {
      const f = Math.atan2(0 - p.pos[0], -4.6 - p.pos[1]);
      desk(p.pos[0], p.pos[1], f);
      const who = person(p.pos[0], p.pos[1], { face: f, shirt: new T.Color(p.col).getHex(), skin: SKINS[[0, 1, 3][j]], hair: HAIRS[[1, 3, 0][j]], long: j === 0 });
      const ring = add(klass, new T.TorusGeometry(.75, .035, 8, 48), new T.MeshBasicMaterial({ color: C(new T.Color(p.col).getHex()) }), p.pos[0], .02, p.pos[1], false); ring.rotation.x = Math.PI / 2;
      const name = tag(p.name, p.col, 1.15); name.position.set(p.pos[0], 2.05, p.pos[1]); klass.add(name);
      const smells = tag(L("I smell it!", "¡Lo huelo!"), p.col, 1.25); smells.position.set(p.pos[0], 2.45, p.pos[1]); smells.visible = false; klass.add(smells);
      return Object.assign(who, { smells, up: 0 });
    });
    [[-2.6, 1.2], [-2.6, 3.2], [.2, -1.9], [2.6, -1.4], [2.6, .8], [.2, 2.6], [2.6, 3.1], [4.8, -.4]].forEach(([x, z], i) => {
      const f = Math.atan2(0 - x, -4.6 - z); desk(x, z, f);
      pupils.push(Object.assign(person(x, z, { face: f, shirt: SHIRTS[i % 6], skin: SKINS[(i + 2) % 5], hair: HAIRS[(i + 1) % 5], long: i % 2 === 0 }), { extra: true, phase: r() * 6 }));
    });
    /* the sprayer, standing in the front corner */
    const sprayer = person(SOURCE[0] - .55, SOURCE[1] - .35, { stand: true, face: Math.atan2(.55, .35), shirt: 0x8e44ad, skin: SKINS[1], hair: HAIRS[3], long: true });
    sprayer.arms[1].rotation.set(-1.45, 0, -.1);
    const bottle = new T.Group(); bottle.position.set(0, -.68, .06); bottle.rotation.x = 1.45; sprayer.arms[1].add(bottle);
    add(bottle, new T.BoxGeometry(.17, .22, .1), new T.MeshStandardMaterial({ color: C(0xff4fa3), roughness: .1, metalness: .3, emissive: C(0x5a0f38) }), 0, 0, 0); add(bottle, new T.CylinderGeometry(.04, .04, .09, 10), std(0xffd54a, .2, .8), 0, .16, 0);
    const sTag = tag(L("perfume", "perfume"), "#ff6fb8", 1); sTag.position.set(SOURCE[0] - .4, 2.6, SOURCE[1] - .2); room.add(sTag);

    /* ---- perfume particles, concentration map, followed particle ---- */
    const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(smoke.p, 3).setUsage(T.DynamicDrawUsage)); pg.setDrawRange(0, 0);
    const cloud = new T.Points(pg, new T.PointsMaterial({ color: 0xe0006c, size: .24, map: glowTex(), transparent: true, opacity: 1, depthWrite: false })); cloud.frustumCulled = false; room.add(cloud);
    const mist = new T.Points(pg, new T.PointsMaterial({ color: 0xff4fb0, size: .95, map: glowTex(), transparent: true, opacity: .11, depthWrite: false })); mist.frustumCulled = false; room.add(mist);
    const mc = document.createElement("canvas"); mc.width = 24; mc.height = 18; const mapTex = new T.CanvasTexture(mc);
    const heat = add(room, new T.PlaneGeometry(12, 9), new T.MeshBasicMaterial({ map: mapTex, transparent: true, depthWrite: false, toneMapped: false }), 0, .012, 0, false); heat.rotation.x = -Math.PI / 2;
    function drawMap() {
      const g = mc.getContext("2d"), bins = new Float32Array(432);
      for (let i = 0; i < smoke.n; i++) { const x = clamp(Math.floor((smoke.p[i * 3] + 6) * 2), 0, 23), z = clamp(Math.floor((smoke.p[i * 3 + 2] + 4.5) * 2), 0, 17); bins[z * 24 + x]++; }
      g.clearRect(0, 0, 24, 18);
      bins.forEach((v, i) => { if (!v) return; const k = Math.min(1, v / 18); g.fillStyle = `hsla(${230 - 230 * k},95%,55%,${.35 + .5 * k})`; g.fillRect(i % 24, Math.floor(i / 24), 1, 1); });
      mapTex.needsUpdate = true;
    }
    const hero = add(room, new T.SphereGeometry(.11, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff }), 0, 0, 0, false);
    const tg = new T.BufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(new Float32Array(300), 3));
    const trail = new T.Line(tg, new T.LineBasicMaterial({ color: 0x1f2547 })); trail.frustumCulled = false; room.add(trail);

    /* ---- teacher's bench, bottle, cubes ---- */
    box(room, 4.6, .12, 1.1, 0x35405e, 2, .98, -2.9, .35); [-.1, 4.1].forEach(x => box(room, .14, .94, .9, 0x6c7488, x, .47, -2.9, .3));
    const fb = bench.fizz; fb.position.set(2.6, 1.05, -2.9);
    const prof = [[0, 0], [.34, 0], [.37, .08], [.37, .95], [.34, 1.08], [.15, 1.36], [.13, 1.55], [.15, 1.57]].map(([x, y]) => new T.Vector2(x, y));
    const bot = new T.Group(); fb.add(bot);
    const glass = new T.Mesh(new T.LatheGeometry(prof, 36), new T.MeshStandardMaterial({ color: C(0xd6f2ff), transparent: true, opacity: .28, roughness: .05, depthWrite: false, side: T.DoubleSide })); glass.renderOrder = 3; bot.add(glass);
    const liquid = add(bot, new T.CylinderGeometry(.335, .335, .95, 32), new T.MeshStandardMaterial({ color: C(0xc0491c), transparent: true, opacity: .75, roughness: .2 }), 0, .5, 0);
    add(bot, new T.CylinderGeometry(.374, .374, .34, 36, 1, true), new T.MeshStandardMaterial({ map: canvasTex(512, 128, g => { g.fillStyle = "#e4342f"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#fff"; g.font = "900 64px system-ui"; g.textAlign = "center"; g.fillText("FIZZ!", 128, 86); g.fillText("FIZZ!", 384, 86); }), roughness: .4 }), 0, .55, 0);
    const cap = add(bot, new T.CylinderGeometry(.17, .17, .12, 24), std(0xffd54a, .3, .5), 0, 1.62, 0);
    const bubG = new T.SphereGeometry(1, 10, 8), bubM = new T.MeshStandardMaterial({ color: C(0xfff3e0), roughness: .2, emissive: C(0x553311) }), foamM = std(0xfff1dc, .9), gasM = new T.MeshBasicMaterial({ color: C(0xff9a3d) });
    const mk = (n, m, scale) => Array.from({ length: n }, () => { const b = add(fb, bubG, m, 0, 0, 0, false); b.scale.setScalar(scale); b.userData = { a: r() * 6.28, d: r(), u: r(), v: .5 + r() }; b.visible = false; return b; });
    const bubbles = mk(60, bubM, .022), foam = mk(150, foamM, .095), gas = mk(70, gasM, .032);
    const cg = bench.cubes; cg.position.set(1.6, 1.05, -2.9);
    const cubeSets = [[1, -1.75], [2, -.45], [3, 1.45]].map(([n, x]) => {
      const c = document.createElement("canvas"); c.width = c.height = 128; const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
      const s1 = n * .34, faceM = new T.MeshBasicMaterial({ map: tex, toneMapped: false }), dyed = std(0x8e3fd6, .45);
      const whole = new T.Group(); cg.add(whole); whole.position.x = x;
      add(whole, new T.BoxGeometry(s1, s1, s1), [dyed, dyed, dyed, dyed, faceM, dyed], 0, s1 / 2, 0);
      let pieces = null;
      if (n === 2) { pieces = new T.Group(); cg.add(pieces); pieces.position.x = x; [0, 1].forEach(i => [0, 1].forEach(j => [0, 1].forEach(k => add(pieces, new T.BoxGeometry(.32, .32, .32), [dyed, dyed, dyed, dyed, faceM, dyed], (i - .5) * .44, .16 + j * .4, (k - .5) * .5)))); }
      const lab = tag(n + " cm", "#c9a2ff", .9); lab.position.set(x, s1 + .34, 0); cg.add(lab);
      return { n, c, tex, whole, pieces };
    });
    function drawCubes() {
      cubeSets.forEach(q => {
        const g = q.c.getContext("2d"), side = q.n === 2 && cube.cut ? 1 : q.n, px = Math.min(64, depth() / side * 128);
        g.fillStyle = "#8e3fd6"; g.fillRect(0, 0, 128, 128);
        if (px < 64) { g.fillStyle = "#fbf3d0"; g.fillRect(px + 3, px + 3, 122 - 2 * px > 0 ? 122 - 2 * px : 0, 122 - 2 * px > 0 ? 122 - 2 * px : 0); }
        if (!cube.t) { g.fillStyle = "#fbf3d0"; g.fillRect(3, 3, 122, 122); }
        q.tex.needsUpdate = true; q.whole.visible = !(q.pieces && cube.cut); if (q.pieces) q.pieces.visible = cube.cut;
      });
    }

    /* ---- microscopic world ---- */
    const head = std(0xffb347, .35), tail = std(0xf6e0a8, .8), sph = new T.SphereGeometry(.14, 16, 12), stick = new T.CylinderGeometry(.022, .022, .24, 6);
    for (let y = .3; y < 3.9; y += .3) for (let z = -1.05; z <= 1.06; z += .3) {
      if ((Math.round(y / .3) + Math.round(z / .3)) % 5 === 0) continue;   /* the gaps */
      [-1, 1].forEach(side => { add(micro, sph, head, side * .24, y, z, false); const tl = add(micro, stick, tail, side * .09, y, z, false); tl.rotation.z = Math.PI / 2; });
    }
    [1.2, 2.7].forEach(y => { const ch = add(micro, new T.TorusGeometry(.27, .13, 14, 24), std(0x6f7dff, .35), 0, y, 1.12, false); ch.rotation.y = Math.PI / 2; });
    const cellM = std(0xd93a55, .5), far = [];
    for (let i = 0; i < 26; i++) { const d = add(micro, new T.SphereGeometry(.6 + r() * .5, 20, 14), cellM, (r() - .5) * 24, r() * 7 - 1, -5 - r() * 9, false); d.scale.y = .35; d.rotation.set(r() * 3, r() * 3, r() * 3); far.push(d); }
    const dust = new Float32Array(900); for (let i = 0; i < 900; i += 3) { dust[i] = (r() - .5) * 16; dust[i + 1] = r() * 8 - 1; dust[i + 2] = (r() - .5) * 8; }
    const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(dust, 3));
    const motes = new T.Points(dg, new T.PointsMaterial({ color: 0xffd9a8, size: .08, map: glowTex(), transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending })); micro.add(motes);
    let tags = [];
    function sideTags() {
      tags.forEach(t => micro.remove(t));
      const names = mem.mode === "body" ? [PLACES[mem.place].a(), PLACES[mem.place].b()] : [L("Outside the cell", "Fuera de la célula"), L("Inside the cell", "Dentro de la célula")];
      tags = names.map((n, i) => { const t = tag(n, i ? "#ff8fa3" : "#8fe4ff", 1.6); t.position.set(i ? 2.6 : -2.6, 4.25, 0); micro.add(t); return t; });
      const m = tag(L("partially permeable membrane", "membrana parcialmente permeable"), "#ffb347", 1.1); m.position.set(0, .0, 1.2); micro.add(m); tags.push(m);
    }
    const atom = new T.SphereGeometry(1, 14, 10), mats = {};
    let mols = [];
    function buildMolecules() {
      mols.forEach(m => micro.remove(m)); sideTags();
      mols = mem.parts.map(p => {
        const d = MOL[p.mol], g = new T.Group(), m = mats[p.mol] || (mats[p.mol] = new T.MeshStandardMaterial({ color: C(d.col), roughness: .3, emissive: C(d.col), emissiveIntensity: .25 }));
        const ball = (x, y, z, s1) => { const a = new T.Mesh(atom, m); a.position.set(x, y, z); a.scale.setScalar(s1); g.add(a); };
        if (d.atoms) d.atoms.forEach(a => ball(...a));
        if (d.ring) for (let i = 0; i < 6; i++) ball(Math.cos(i * 1.047) * .14, Math.sin(i * 1.047) * .14, 0, .075);
        if (d.chain) for (let i = 0; i < d.chain; i++) ball((i - 3) * .15, Math.sin(i * 1.5) * .13, 0, .12);
        if (d.blob) for (let i = 0; i < d.blob; i++) ball((r() - .5) * .5, (r() - .5) * .5, (r() - .5) * .4, .16);
        micro.add(g); return g;
      });
    }

    /* ---- the two race tanks ---- */
    const race = new T.Group(); st.scene.add(race);
    const ball = new T.SphereGeometry(.085, 12, 10), pane = new T.BoxGeometry(1, 1, 1);
    const glow = c => new T.MeshStandardMaterial({ color: C(c), roughness: .3, emissive: C(c), emissiveIntensity: .35 });
    const see = (c, o) => new T.MeshStandardMaterial({ color: C(c), transparent: true, opacity: o, roughness: .1, depthWrite: false });
    let tanks = [];
    function buildRace() {
      race.children.slice().forEach(o => race.remove(o)); tanks = [];
      const tagText = FACTORS[fac.k].tags();
      fac.lanes.forEach((l, i) => {
        const y0 = i ? .15 : 2.35, g = new T.Group(); g.position.y = y0; race.add(g);
        const part = (m, w, hh, d, x, y, z) => { const o = new T.Mesh(pane, m); o.scale.set(w, hh, d); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; };
        const liquid = fac.k === "state" && !l.fast, hot = fac.k === "temp" && l.fast, cold = fac.k === "temp" && !l.fast;
        part(std(0x2b3b60, .5), 6.3, .08, 1.5, 0, 0, 0);
        part(see(liquid ? 0x2f8fff : hot ? 0xff7a3d : cold ? 0x7fd8ff : 0xbcd4ff, liquid ? .3 : fac.k === "temp" ? .16 : .06), 6.2, 1.5, 1.4, 0, .8, 0);
        [[-3.12, 0], [3.12, 0]].forEach(([x]) => part(see(0xdff4ff, .35), .05, 1.6, 1.5, x, .82, 0));
        const thick = fac.k === "dist" && !l.fast ? 1.1 : .24, folded = fac.k === "area" && l.fast;
        for (let row = 0; row < 9; row++) for (let dep = 0; dep < 5; dep++) {
          if ((row + dep) % 3 === 1) continue;
          const fold = folded ? (row % 2 ? .34 : -.34) : 0;
          for (let x = -thick / 2; x <= thick / 2 + .01; x += .22) { const b = new T.Mesh(ball, glow(0xffb347)); b.position.set(x + fold, .16 + row * .165, -.56 + dep * .28); g.add(b); }
          if (folded && row < 8) { const b = new T.Mesh(ball, glow(0xffb347)); b.position.set(0, .24 + row * .165, -.56 + dep * .28); g.add(b); }
        }
        if (hot) for (let k = 0; k < 9; k++) { const fl = new T.Mesh(new T.ConeGeometry(.1, .32, 10), glow(k % 2 ? 0xff5a1f : 0xffb02e)); fl.position.set(-2.4 + k * .6, -.2, .6); g.add(fl); }
        const name = tag((i ? "B: " : "A: ") + tagText[i], i ? "#ffd54a" : "#35d0ff", 1.25); name.position.set(0, 1.86, .7); g.add(name);
        const m = glow(i ? 0xffd54a : 0x35d0ff), half = thick / 2 + (folded ? .5 : .2);
        const dots = Array.from({ length: l.n }, () => { const b = new T.Mesh(ball, m); g.add(b); const u = { x: -(half + r() * (2.95 - half)), y: .15 + r() * 1.3, z: (r() - .5) * 1.2, p: r() * 6.28, q: r() * 6.28, to: half + r() * (2.95 - half) }; b.position.set(u.x, u.y, u.z); b.userData = u; return b; });
        tanks.push({ dots, lane: l });
      });
    }
    function moveRace(dt, t, still) {
      tanks.forEach(({ dots, lane }) => {
        const sp = fac.k === "temp" || fac.k === "state" ? (lane.fast ? 2.4 : 1) : 1.4, j = still ? 0 : .13;
        dots.forEach((b, i) => {
          const u = b.userData, tx = i < lane.crossed ? u.to : u.x, k = 1 - Math.exp(-dt * 4);
          b.position.x += (tx + Math.sin(t * 2.3 * sp + u.p) * j - b.position.x) * k;
          b.position.y = u.y + Math.sin(t * 3.1 * sp + u.q) * j; b.position.z = u.z + Math.cos(t * 2.7 * sp + u.p) * j;
        });
      });
    }

    function show(k) {
      const isMicro = k === "membrane" || k === "body", isRace = k === "factors";
      room.visible = !isMicro && !isRace; micro.visible = isMicro; race.visible = isRace;
      st.scene.background = isMicro || isRace ? deep : sky; st.scene.fog = isMicro || isRace ? new T.Fog(0x2a1038, 12, 30) : new T.Fog(0xdff0ff, 30, 70);
      bench.fizz.visible = k === "fizz"; bench.cubes.visible = k === "cubes"; klass.visible = k === "smell";
      if (isMicro) buildMolecules();
    }

    let tick = 0, sprayT = 0;
    st.onFrame.push((dt, t) => {
      const still = reduced(); tick += dt; sprayT = Math.max(0, sprayT - dt);
      if (room.visible) {
        pg.setDrawRange(0, smoke.n); pg.attributes.position.needsUpdate = true;
        cloud.visible = mist.visible = station === "smell";
        heat.visible = station === "smell" && smoke.map;
        const follow = station === "smell" && smoke.follow && smoke.n > 0; hero.visible = trail.visible = follow;
        if (follow) { hero.position.set(smoke.p[0], smoke.p[1], smoke.p[2]); tg.attributes.position.array.set(smoke.trail); tg.attributes.position.needsUpdate = true; tg.setDrawRange(0, smoke.trail.length / 3); }
        sTag.visible = station === "smell";
        sprayer.arms[1].rotation.x = -1.45 - (sprayT > 0 ? Math.sin(sprayT * 18) * .08 : 0);
        pupils.forEach((p, j) => {
          if (p.extra) { if (!still) p.head.rotation.y = Math.sin(t * .5 + p.phase) * .35; return; }
          const on = smoke.time[j] != null, k = 1 - Math.exp(-dt * 6);
          p.up += ((on ? 1 : 0) - p.up) * k; p.arms[1].rotation.x = -.55 * (1 - p.up); p.arms[1].rotation.z = .12 + p.up * (Math.PI - .35) + (on && !still ? Math.sin(t * 8) * .08 : 0);
          p.smells.visible = on && station === "smell"; const strength = Math.min(1, smoke.count[j] / 40); p.head.scale.setScalar(1 + strength * .08);
          if (!still) p.head.rotation.z = on ? Math.sin(t * 3 + j) * .08 : 0;
        });
        if (tick > .25) { tick = 0; drawBoard(); if (smoke.map) drawMap(); if (station === "cubes") drawCubes(); }
        /* bottle */
        bot.rotation.z = !fizz.open && fizz.shake > .05 && !still ? Math.sin(t * 40) * fizz.shake * .08 : 0;
        cap.position.set(fizz.open ? .55 : 0, fizz.open ? .06 : 1.62, fizz.open ? .2 : 0);
        liquid.scale.y = 1 - fizz.flat * .08;
        const show_ = station === "fizz";
        bubbles.forEach((b, i) => { const u = b.userData; u.u = (u.u + dt * u.v * (fizz.open ? .9 : .25)) % 1; b.visible = show_ && i < (fizz.open ? 60 * (1 - fizz.flat) : 60 * fizz.shake); b.position.set(Math.cos(u.a) * u.d * .3, .08 + u.u * .88, Math.sin(u.a) * u.d * .3); });
        foam.forEach((b, i) => { const u = b.userData; u.u = (u.u + dt * (.5 + u.v)) % 1; b.visible = show_ && fizz.open && i < fizz.burst * fizz.burst * 150; const q = u.u; b.position.set(Math.cos(u.a) * q * (.3 + u.d * .9), 1.55 + q * 2.6 - q * q * (2.6 + u.d), Math.sin(u.a) * q * (.3 + u.d * .9)); });
        gas.forEach(b => { const u = b.userData; u.u = (u.u + dt * u.v * .08) % 1; b.visible = show_ && fizz.open && fizz.flat < 1; const q = u.u; b.position.set(Math.cos(u.a + Math.sin(t + u.v * 9) * .5) * q * 2.2, 1.65 + q * (u.d * 2 - .4), Math.sin(u.a + Math.cos(t + u.d * 9) * .5) * q * 2.2); b.scale.setScalar(.032 * (1 - q * .5)); });
      } else if (race.visible) {
        moveRace(dt, t, still);
      } else {
        mem.parts.forEach((p, i) => { const g = mols[i]; if (!g) return; g.position.set(p.x, p.y + (mem.flow || still ? 0 : Math.sin(t * 2 + i) * .03), p.z); g.rotation.set(p.spin * .7, p.spin, i); });
        if (!still) { motes.rotation.y = Math.sin(t * .05) * .3; far.forEach((d, i) => { d.rotation.y += dt * .1; d.position.x += Math.sin(t * .2 + i) * dt * .1; }); }
      }
    });
    drawBoard(); drawCubes(); buildRace();
    return { st, show, buildRace, buildMolecules, sideTags, sprayNow: () => { sprayT = .6; st.punch(.96); } };
  }
}
