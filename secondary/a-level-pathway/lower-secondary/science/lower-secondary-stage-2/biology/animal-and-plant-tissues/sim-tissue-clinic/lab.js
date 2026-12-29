/* Tissue Clinic: examine a mystery sample under the microscope, test what it does, then name the tissue.
   Bonus: Signal Rush - steer a nerve impulse down the right branch. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, glowSprite, sfx, reduced, rng, photoNotes, creditsHTML, miniGame } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";
import { TISSUES, tissueModel } from "../sim-tissue-builders/lab.js?v=1";

const CREDITS = () => creditsHTML([
  [L("Heart muscle", "Músculo cardíaco"), "Berkshire Community College Bioscience Image Library", "CC0", ""],
  [L("Cheek cells", "Células de la mejilla"), "Kyreb", "CC0", ""],
  [L("Plant stem section", "Corte de tallo"), "Matildalove12", "CC0", ""],
  [L("Nerve cell in brain tissue", "Neurona en tejido cerebral"), "Mikael Häggström, M.D.", "CC0", ""],
]);
export function orient(host) {
  host.innerHTML = `<svg viewBox="0 0 320 120" style="width:100%;height:auto" role="img" aria-label="${L("Cells make tissues and tissues make organs", "Las células forman tejidos y los tejidos forman órganos")}">
  <g fill="#e0525a">${[0,1,2].map(i => `<ellipse cx="${138+i*4}" cy="${34+i*18}" rx="34" ry="7"/>`).join("")}<ellipse cx="34" cy="52" rx="26" ry="8"/></g>
  <path d="M68 52h24m-7-6 7 6-7 6M186 52h24m-7-6 7 6-7 6" stroke="currentColor" stroke-width="3" fill="none"/>
  <path d="M232 30c22-16 62 4 54 36s-34 30-48 22 4-20 0-32-16-18-6-26Z" fill="#c4566a"/>
  <g font-size="13" font-weight="800" text-anchor="middle" fill="currentColor"><text x="34" y="105">${L("cell", "célula")}</text><text x="142" y="105">${L("tissue", "tejido")}</text><text x="260" y="105">${L("organ", "órgano")}</text></g></svg>`;
}
export function observation(host, sim) {
  photoNotes(host, sim, [
    { id: "muscle", src: "photos/muscle.jpg", alt: L("Muscle tissue under a microscope", "Tejido muscular al microscopio"), note: L("Look at the long strips, all lying in a similar direction.", "Fíjate en las tiras largas, casi todas en la misma dirección.") },
    { id: "cheek", src: "photos/cheek.jpg", alt: L("Cheek cells under a microscope", "Células de la mejilla al microscopio"), note: L("Flat cells that cover the inside of your mouth. Each has a dark dot: the nucleus.", "Células planas que recubren la boca. Cada una tiene un punto oscuro: el núcleo.") },
    { id: "stem", src: "photos/stem.jpg", alt: L("Section across a plant stem", "Corte transversal de un tallo"), note: L("Groups of round openings: these are tubes cut across.", "Grupos de aberturas redondas: son tubos cortados.") },
    { id: "neuron", src: "photos/neuron.jpg", alt: L("A nerve cell in brain tissue", "Una neurona en tejido cerebral"), note: L("One much larger cell stands out, with a shape unlike the small ones around it.", "Destaca una célula mucho más grande, distinta de las pequeñas que la rodean.") },
  ], CREDITS());
}

/* Mystery samples: a photo where we have one, otherwise a drawn slide. */
const SAMPLES = [["A", "muscle", "photos/muscle.jpg"], ["B", "epithelial", "photos/cheek.jpg"], ["C", "xylem", "photos/stem.jpg"], ["D", "nervous", "photos/neuron.jpg"], ["E", "blood", null], ["F", "roothair", null], ["G", "phloem", null]];
const DRAWN = {
  blood(g, w) { const r = rng(4); g.fillStyle = "#f6e3df"; g.fillRect(0, 0, w, w); for (let i = 0; i < 170; i++) { const x = r() * w, y = r() * w; g.fillStyle = "#c2404f"; g.beginPath(); g.arc(x, y, w / 34, 0, 7); g.fill(); g.fillStyle = "#e79aa2"; g.beginPath(); g.arc(x, y, w / 80, 0, 7); g.fill(); } for (let i = 0; i < 4; i++) { const x = r() * w, y = r() * w; g.fillStyle = "#c9b6e4"; g.beginPath(); g.arc(x, y, w / 24, 0, 7); g.fill(); g.fillStyle = "#5b3f8f"; g.beginPath(); g.arc(x, y, w / 45, 0, 7); g.fill(); } },
  roothair(g, w) { const r = rng(9); g.fillStyle = "#eef3e4"; g.fillRect(0, 0, w, w); g.fillStyle = "#b9a074"; g.fillRect(0, 0, w * .28, w); g.strokeStyle = "#8a6f45"; for (let y = 0; y < w; y += w / 11) g.strokeRect(0, y, w * .28, w / 11); g.lineCap = "round"; for (let i = 0; i < 15; i++) { const y = i * w / 15 + r() * 10; g.lineWidth = w / 60; g.beginPath(); g.moveTo(w * .28, y); g.quadraticCurveTo(w * .6, y + (r() - .5) * 40, w * (.6 + r() * .38), y + (r() - .5) * 50); g.stroke(); } },
  phloem(g, w) { const r = rng(14); g.fillStyle = "#e9f0d8"; g.fillRect(0, 0, w, w); for (let x = 0; x < 6; x++) { g.fillStyle = x % 2 ? "#cfe0a6" : "#dbe8bb"; g.fillRect(x * w / 6 + 4, 0, w / 6 - 8, w); g.strokeStyle = "#6d8a3a"; g.lineWidth = 3; g.strokeRect(x * w / 6 + 4, -5, w / 6 - 8, w + 10); for (let y = r() * 60; y < w; y += 70 + r() * 40) { g.fillStyle = "#6d8a3a"; for (let k = 0; k < 6; k++) g.fillRect(x * w / 6 + 10 + k * (w / 6 - 24) / 6, y, 4, 7); } } },
};
const TESTS = {
  pulse: [() => L("Electric pulse", "Impulso eléctrico"), { muscle: () => L("The cells shorten and pull.", "Las células se acortan y tiran."), nervous: () => L("The pulse races along the cells to the far end.", "El impulso recorre las células hasta el final.") }],
  water: [() => L("Blue dyed water", "Agua teñida de azul"), { xylem: () => L("The blue water climbs up inside the tubes.", "El agua azul sube por dentro de los tubos."), roothair: () => L("The hairs take up blue water from around them.", "Los pelos absorben el agua azul que los rodea.") }],
  sugar: [() => L("Tagged sugar", "Azúcar marcado"), { phloem: () => L("The tagged sugar travels along the living tubes.", "El azúcar marcado viaja por los tubos vivos."), blood: () => L("The sugar is carried along in the liquid between the cells.", "El azúcar viaja en el líquido entre las células.") }],
  germs: [() => L("Germ drop", "Gota con microbios"), { epithelial: () => L("The germs stay on top: the tight layer blocks them.", "Los microbios se quedan arriba: la capa compacta los frena.") }],
  oxygen: [() => L("Oxygen supply", "Aporte de oxígeno"), { blood: () => L("The red cells pick up the oxygen and carry it away.", "Los glóbulos rojos recogen el oxígeno y se lo llevan.") }],
};
const nothing = () => L("No special response.", "Sin respuesta especial.");

export function investigate(host, sim) {
  host.innerHTML = "";
  const s = sim.state; s.named = s.named || {};
  let cur = s.cur || "A", focus = 0, mag = 100, test = null, seen = false, stage = null, slide = null, demo = null;
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Lab Trainee", "Aprendiz"), L("Microscopist", "Microscopista"), L("Histologist", "Histólogo"), L("Chief of Clinic", "Jefe de la clínica")],
    missions: [["focus", L("Focus a slide", "Enfoca una muestra")], ["animal", L("Identify 3 animal tissues", "Identifica 3 tejidos animales")], ["plant", L("Identify 2 plant tissues", "Identifica 2 tejidos vegetales")]] });
  const chip = ui.chip(L("Identified", "Identificados"));
  const eye = document.createElement("canvas"); eye.width = eye.height = 480; eye.style.cssText = "width:min(240px,60vw);aspect-ratio:1;border-radius:50%;border:8px solid #0a0f1c;box-shadow:0 0 0 2px #33466f;justify-self:center;background:#111";
  eye.setAttribute("role", "img"); eye.setAttribute("aria-label", L("View through the microscope", "Vista por el microscopio"));
  const pics = {};
  const focusS = slider(L("Focus knob", "Tornillo de enfoque"), { min: 0, max: 100, value: 0, fmt: v => v > 70 && v < 86 ? L("sharp", "nítido") : L("blurred", "borroso") }, v => { focus = v; draw(); if (v > 70 && v < 86) { ui.done("focus"); seen = true; } });
  ui.dock.append(choice(L("1. Put a sample on the stage", "1. Coloca una muestra"), SAMPLES.map(x => [x[0], L("Sample ", "Muestra ") + x[0]]), cur, id => { cur = s.cur = id; sim.saveState(); reset(); }),
    eye, row(null, focusS), choice(L("Magnification", "Aumento"), [[40, "x40"], [100, "x100"], [400, "x400"]], mag, v => { mag = v; draw(); }),
    row(L("2. Test what the tissue does", "2. Comprueba qué hace el tejido"), ...Object.entries(TESTS).map(([k, [n]]) => button(n(), () => run(k)))),
    row(L("3. Name this tissue", "3. Nombra este tejido"), ...Object.entries(TISSUES).map(([k, t]) => button(t.name(), () => name(k)))));
  const sample = () => SAMPLES.find(x => x[0] === cur);
  function draw() {
    const g = eye.getContext("2d"), [, id, src] = sample(); g.save(); g.fillStyle = "#111"; g.fillRect(0, 0, 480, 480);
    g.filter = `blur(${Math.abs(focus - 78) / 7}px)`;
    const z = mag === 40 ? 1 : mag === 100 ? 1.5 : 2.4;
    g.translate(240, 240); g.scale(z, z); g.translate(-240, -240);
    if (src) { let im = pics[src]; if (!im) { im = pics[src] = new Image(); im.onload = draw; im.src = src; } if (im.complete && im.naturalWidth) { const k = Math.max(480 / im.naturalWidth, 480 / im.naturalHeight); g.drawImage(im, 240 - im.naturalWidth * k / 2, 240 - im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k); } }
    else DRAWN[id](g, 480);
    g.restore();
  }
  function reset() {
    test = null; focus = 0; seen = false; focusS.input.value = 0; focusS.input.dispatchEvent(new Event("input")); draw();
    ui.msg(L(`Sample ${cur}: bring it into focus, then test it.`, `Muestra ${cur}: enfócala y después haz una prueba.`));
    if (stage && demo) { stage.scene.remove(demo.group); demo = null; }
    if (stage) slide.visible = true;
  }
  function run(k) {
    if (!seen) { ui.msg(L("Focus the microscope first so you can see the cells.", "Primero enfoca el microscopio para ver las células."), "bad"); return; }
    const id = sample()[1], res = TESTS[k][1][id];
    test = { k, res: !!res };
    ui.msg(`${TESTS[k][0]()}: ${(res || nothing)()}`, res ? "good" : "");
    if (stage) {
      if (demo) stage.scene.remove(demo.group); demo = null; slide.visible = !res;
      if (res) { demo = tissueModel(id); stage.scene.add(demo.group); stage.burst(new T.Vector3(0, 1.6, 0), TISSUES[id].col, 36); }
      else stage.punch(.95);
    }
  }
  function name(k) {
    const id = sample()[1];
    if (!test || !test.res) { ui.msg(L("Find a test that gets a response before you name it. That is your evidence.", "Antes de nombrarlo, encuentra una prueba con respuesta. Esa es tu evidencia."), "bad"); return; }
    if (k !== id) { ui.msg(L("The evidence does not fit that tissue. Look at what it did in the test.", "La evidencia no encaja con ese tejido. Fíjate en lo que hizo en la prueba."), "bad"); return; }
    if (s.named[id]) { ui.msg(L("Already identified. Try another sample.", "Ya identificado. Prueba otra muestra."), "good"); return; }
    s.named[id] = true; sim.saveState();
    sim.recordTrial({ sample: cur, test: TESTS[test.k][0](), seen: TESTS[test.k][1][id](), tissue: TISSUES[id].name(), type: TISSUES[id].kind === "animal" ? L("animal", "animal") : L("plant", "vegetal") });
    chip.set(`${Object.keys(s.named).length}/7`); ui.msg(L(`Correct: ${TISSUES[id].name()}. Saved to your record.`, `Correcto: ${TISSUES[id].name()}. Guardado en tu registro.`), "good"); sfx("coin");
    const n = kind => Object.keys(s.named).filter(x => TISSUES[x].kind === kind).length;
    if (n("animal") >= 3) ui.done("animal"); if (n("plant") >= 2) ui.done("plant");
  }
  chip.set(`${Object.keys(s.named).length}/7`); reset();
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .35, phi: 1.1, dist: 6, target: [0, .9, 0] }, limits: { minDist: 3, maxDist: 11 } });
    if (!stage) return;
    worldSet(stage, { theme: "hall", radius: 3.2 });
    /* the microscope */
    slide = new T.Group(); const metal = std(0xc8d4e8, .25, .85), dark = std(0x1c2740, .4, .6);
    const add = (geo, m, x, y, z, rz = 0) => { const o = mesh(geo, m, x, y, z); o.rotation.z = rz; slide.add(o); return o; };
    add(new T.BoxGeometry(1.7, .18, 1.2), dark, 0, .1, 0); add(new T.BoxGeometry(.28, 1.7, .3), metal, -.62, .95, 0, -.12); add(new T.BoxGeometry(1.25, .09, .95), metal, .02, .85, 0);
    add(new T.CylinderGeometry(.19, .15, 1.0, 28), dark, -.12, 1.65, 0, -.38); add(new T.CylinderGeometry(.14, .14, .28, 24), metal, -.34, 2.23, 0, -.38); add(new T.CylinderGeometry(.09, .06, .3, 20), metal, .08, 1.12, 0, -.38);
    add(new T.BoxGeometry(.6, .03, .28), new T.MeshPhysicalMaterial({ color: C(0xbfe6ff), transparent: true, opacity: .6 }), .12, .91, 0);
    const knob = add(new T.CylinderGeometry(.17, .17, .55, 24), metal, -.6, .9, 0); knob.rotation.x = Math.PI / 2;
    const lamp = glowSprite(0xfff1b0, .9); lamp.position.set(.12, .45, 0); slide.add(lamp);
    slide.scale.setScalar(1.15); stage.scene.add(slide);
    stage.onFrame.push((dt, t) => { knob.rotation.y = focus / 12; demo && demo.tick(reduced() ? 0 : t); });
    reset();
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); signalRush(bonus);
}

/* Bonus: a nerve impulse races down a branching neuron; steer it to the muscle that needs it. */
function signalRush(host) {
  const PARTS = () => [L("Arm muscle", "Músculo del brazo"), L("Leg muscle", "Músculo de la pierna"), L("Stomach muscle", "Músculo del estómago")];
  const CALLS = () => [[L("Lift the cup!", "¡Levanta la taza!"), 0], [L("Kick the ball!", "¡Chuta la pelota!"), 1], [L("Squeeze the food!", "¡Aprieta la comida!"), 2], [L("Wave hello!", "¡Saluda!"), 0], [L("Jump up!", "¡Salta!"), 1], [L("Churn lunch!", "¡Remueve el almuerzo!"), 2], [L("Throw it!", "¡Lánzalo!"), 0], [L("Run!", "¡Corre!"), 1]];
  miniGame(host, {
    title: L("Signal Rush", "Carrera de señales"), how: L("Read the order, then send the nerve signal to the right muscle: keys 1, 2, 3 or tap.", "Lee la orden y envía la señal nerviosa al músculo correcto: teclas 1, 2, 3 o toca."),
    keys: [["1", "1 · " + PARTS()[0]], ["2", "2 · " + PARTS()[1]], ["3", "3 · " + PARTS()[2]]],
    make(api) {
      let call, pick, p, n = 0, speed = .32, twitch = 0, W = 1, H = 1;
      const next = () => { const c = CALLS(); call = c[(n * 5 + 2) % c.length]; n++; pick = null; p = 0; };
      next();
      const pt = (lane, k) => { const x = 30 + k * (W - 140), fork = .42; const y = k < fork ? H / 2 : H / 2 + (lane - 1) * H * .27 * Math.min(1, (k - fork) / .3); return [x, y]; };
      return {
        key(k) { pick = +k - 1; },
        tap(x, y) { if (x > W * .5) pick = y < H * .37 ? 0 : y < H * .63 ? 1 : 2; },
        step(dt, w, hh) { W = w; H = hh; twitch = Math.max(0, twitch - dt); p += dt * speed; if (p >= 1) { if (pick === call[1]) { api.good(L("Signal delivered: the muscle contracts.", "Señal entregada: el músculo se contrae.")); twitch = .5; speed = Math.min(.55, speed + .015); } else api.bad(L(`That order needed the ${PARTS()[call[1]].toLowerCase()}. Nervous tissue carries the message, muscle does the pulling.`, `Esa orden iba al ${PARTS()[call[1]].toLowerCase()}. El tejido nervioso lleva el mensaje; el muscular tira.`)); next(); } },
        draw(g, w, hh) {
          W = w; H = hh; g.lineCap = "round";
          for (let lane = 0; lane < 3; lane++) {
            g.strokeStyle = pick === lane ? "#ffd54a" : "#4a5f94"; g.lineWidth = pick === lane ? 9 : 6; g.beginPath(); for (let k = 0; k <= 1.001; k += .05) { const [x, y] = pt(lane, k); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
            const [x, y] = pt(lane, 1), hot = twitch > 0 && lane === call[1];
            for (let i = -1; i <= 1; i++) { g.fillStyle = hot ? "#ff8a90" : "#c4475a"; g.beginPath(); g.ellipse(x + 46, y + i * 11, hot ? 30 : 44, hot ? 8 : 5, 0, 0, 7); g.fill(); }
            g.fillStyle = "#eef4ff"; g.font = "800 12px system-ui"; g.textAlign = "center"; g.fillText(`${lane + 1}. ${PARTS()[lane]}`, x + 40, y - 26);
          }
          const [x, y] = pt(pick == null ? 1 : pick, p); const gr = g.createRadialGradient(x, y, 0, x, y, 24); gr.addColorStop(0, "#fff"); gr.addColorStop(.35, "#ffd54a"); gr.addColorStop(1, "rgba(255,213,74,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill();
          g.fillStyle = "#fff"; g.font = "900 24px system-ui"; g.textAlign = "center"; g.fillText(call[0], w / 2, 34);
        },
      };
    },
  });
}
