/* Salt Factory: choose an acid and a base, add until neutral, name the salt. Bonus: Name That Salt. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, std, mesh, tag, sfx, glassMat, rng, photoNotes, creditsHTML, miniGame } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet, benchSet } from "../../../../../../../../engine/lab-world.js?v=6";

const ACIDS = { hcl: { name: () => L("Hydrochloric acid", "Ácido clorhídrico"), end: ["chloride", "cloruro"] }, h2so4: { name: () => L("Sulfuric acid", "Ácido sulfúrico"), end: ["sulfate", "sulfato"] }, hno3: { name: () => L("Nitric acid", "Ácido nítrico"), end: ["nitrate", "nitrato"] } };
const BASES = { naoh: { name: () => L("Sodium hydroxide", "Hidróxido de sodio"), metal: ["Sodium", "sodio"], gas: false, need: 4 }, koh: { name: () => L("Potassium hydroxide", "Hidróxido de potasio"), metal: ["Potassium", "potasio"], gas: false, need: 4 }, mgo: { name: () => L("Magnesium oxide", "Óxido de magnesio"), metal: ["Magnesium", "magnesio"], gas: false, need: 3 }, caco3: { name: () => L("Calcium carbonate", "Carbonato de calcio"), metal: ["Calcium", "calcio"], gas: true, need: 3 } };
const saltName = (a, b) => L(`${BASES[b].metal[0]} ${ACIDS[a].end[0]}`, `${ACIDS[a].end[1][0].toUpperCase() + ACIDS[a].end[1].slice(1)} de ${BASES[b].metal[1]}`);
const COL = p => p <= 2 ? "#e5383b" : p <= 4 ? "#ff7b2e" : p <= 6 ? "#ffd23f" : p === 7 ? "#4cc26b" : p <= 10 ? "#2a9d8f" : "#5b2a86";

export function orient(host) {
  host.innerHTML = `<svg viewBox="0 0 320 90" style="width:100%;height:auto" role="img" aria-label="${L("Acid plus base gives salt plus water", "Ácido más base da sal más agua")}">
  <path d="M28 20h24v14l18 36H10l18-36Z" fill="#e5383b"/><path d="M108 20h24v14l18 36H90l18-36Z" fill="#5b2a86"/><path d="M206 68l12-30 14 30Zm16 0 16-44 12 44Z" fill="#e8eef6" stroke="currentColor"/><path d="M290 24q22 30 0 44-22-14 0-44Z" fill="#35a7ff"/>
  <g font-size="22" font-weight="800" fill="currentColor" text-anchor="middle"><text x="80" y="56">+</text><text x="178" y="56">→</text><text x="268" y="56">+</text></g></svg>`;
}
export function observation(host, sim) {
  photoNotes(host, sim, [
    { id: "litmus", src: "photos/litmus.jpg", alt: L("Litmus paper", "Papel tornasol"), note: L("Litmus: red in acid, blue in alkali.", "Tornasol: rojo en ácido, azul en álcali.") },
    { id: "cabbage", src: "photos/cabbage.jpg", alt: L("Red cabbage indicator", "Indicador de col lombarda"), note: L("One juice, many colours as the pH changes.", "Un solo jugo, muchos colores según el pH.") },
    { id: "uipaper", src: "photos/uipaper.jpg", alt: L("Universal indicator paper", "Papel indicador universal"), note: L("Universal indicator shows how strong, not just which.", "El indicador universal muestra la intensidad, no solo el tipo.") },
  ], creditsHTML([[L("Litmus", "Tornasol"), "Meganbeckett27", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0"], [L("Red cabbage", "Col lombarda"), L("see Exam 3 revision credits", "ver créditos del repaso 3"), "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0"], [L("Indicator paper", "Papel indicador"), "Albarubescens", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0"]]));
}
export function investigate(host, sim) {
  host.innerHTML = ""; const s = sim.state; s.made = s.made || [];
  let acid = "hcl", base = "naoh", n = 0, boil = false, stage = null, t1 = 0;
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Apprentice", "Aprendiz"), L("Technician", "Técnico"), L("Chemist", "Químico"), L("Factory Chief", "Jefe de fábrica")],
    missions: [["two", L("Make 2 salts", "Fabrica 2 sales")], ["acid", L("Change the acid", "Cambia el ácido")], ["gas", L("Find a gas", "Halla un gas")]] });
  const pc = ui.chip("pH"), gc = ui.chip(L("Spoonfuls", "Cucharadas"));
  const ph = () => n === 0 ? 1 : n < BASES[base].need ? Math.min(6, 1 + Math.round(n / BASES[base].need * 5)) : n === BASES[base].need ? 7 : BASES[base].gas || base === "mgo" ? 7 : Math.min(13, 7 + (n - BASES[base].need) * 3);
  const reset = () => { n = 0; boil = false; };
  ui.dock.append(
    choice(L("1. Acid", "1. Ácido"), Object.entries(ACIDS).map(([i, v]) => [i, v.name()]), acid, v => { acid = v; reset(); }),
    choice(L("2. Base", "2. Base"), Object.entries(BASES).map(([i, v]) => [i, v.name()]), base, v => { base = v; reset(); }),
    row(L("3. Add until the indicator turns green", "3. Añade hasta que el indicador sea verde"), button(L("Add a spoonful", "Añadir una cucharada"), () => {
      n++; boil = false; t1 = .8; sfx("pop");
      ui.msg(ph() === 7 ? (n > BASES[base].need ? L("Still neutral: the extra solid just sits there.", "Sigue neutro: el sólido que sobra no reacciona.") : L("Green: neutral. Now crystallise it.", "Verde: neutro. Ahora cristaliza.")) : ph() > 7 ? L("Too much: it is alkaline. Start again.", "Demasiado: es alcalino. Empieza otra vez.") : BASES[base].gas ? L("Fizzing: a gas is being made.", "Burbujea: se forma un gas.") : L("Still acidic.", "Aún ácido."), ph() === 7 ? "good" : "");
    }), button(L("Start again", "Empezar de nuevo"), reset)),
    row(L("4. Evaporate the water", "4. Evapora el agua"), button(L("Crystallise", "Cristalizar"), () => {
      if (ph() !== 7) return ui.msg(L("It must be neutral first.", "Primero debe ser neutro."), "bad");
      boil = true; sfx("win"); const gas = BASES[base].gas ? "CO₂" : L("none", "no");
      sim.recordTrial({ acid: L(ACIDS[acid].name().split(" ")[0], ACIDS[acid].name().split(" ")[1]), base: BASES[base].metal[L(0, 1)], spoons: n, ph: 7, salt: saltName(acid, base), gas });
      s.made.push({ acid, base }); const u = s.made; if (new Set(u.map(x => x.acid + x.base)).size >= 2) ui.done("two"); if (new Set(u.map(x => x.acid)).size >= 2) ui.done("acid"); if (u.some(x => BASES[x.base].gas)) ui.done("gas"); sim.saveState();
      ui.msg(L(`${saltName(acid, base)} crystals${BASES[base].gas ? ", water and carbon dioxide" : " and water"}.`, `Cristales de ${saltName(acid, base).toLowerCase()}${BASES[base].gas ? ", agua y dióxido de carbono" : " y agua"}.`), "good");
    }, "go")));
  const clock = setInterval(() => { if (!ui.root.isConnected) return clearInterval(clock); pc.set(ph()); gc.set(n); }, 120);
  ui.msg(L("Choose an acid and a base.", "Elige un ácido y una base."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .2, phi: 1.15, dist: 6, target: [0, 1, 0] }, limits: { minDist: 3.5, maxDist: 10 } });
    if (!stage) return; worldSet(stage, { theme: "hall", radius: 3.2, kit: 0xf4f7fb, heroAt: [-1.75, 1.35] }); benchSet(stage);
    const liquid = mesh(new T.CylinderGeometry(.86, .86, .8, 48), std(0xe5383b, .15, 0, { transparent: true, opacity: .78 }), 0, .55, 0, false);
    stage.scene.add(liquid, mesh(new T.CylinderGeometry(.9, .9, 1.3, 48, 1, true), glassMat(0xeaf6ff, .22), 0, .75, 0, false));
    const spoon = new T.Group(); spoon.add(mesh(new T.SphereGeometry(.17, 20, 12, 0, 6.3, 1.57, 1.6), std(0xc9d2d8, .3, .7), 0, 0, 0), mesh(new T.CylinderGeometry(.025, .025, .9, 8), std(0xc9d2d8, .3, .7), .5, .02, 0).rotateZ(1.57)); stage.scene.add(spoon);
    const r = rng(8), salt = [...Array(60)].map(() => { const m = mesh(new T.OctahedronGeometry(.09), std(0xffffff, .15, .15), (r() - .5) * 1.6, .18 + r() * .2, (r() - .5) * 1.6); m.rotation.set(r() * 3, r() * 3, r() * 3); stage.scene.add(m); return m; });
    stage.onFrame.push((dt, t) => {
      t1 = Math.max(0, t1 - dt);
      liquid.visible = !boil; liquid.material.color.lerp(C(COL(ph())), Math.min(1, dt * 6));
      spoon.position.set(t1 ? .1 : 1.6, t1 ? 1.75 : 1.9, 0); spoon.rotation.z = t1 ? .9 : 0;
      salt.forEach(m => m.visible = boil);
      if (t1 > .4 && Math.random() < .4) stage.burst({ x: (Math.random() - .5) * .3, y: 1.5, z: 0 }, 0xffffff, 3, .5, .06);
      if (!boil && BASES[base].gas && n && t1 && Math.random() < .5) stage.burst({ x: (Math.random() - .5), y: 1, z: (Math.random() - .5) }, 0xdfeeff, 4, 1, .08);
      if (boil && Math.random() < .15) stage.burst({ x: (Math.random() - .5) * .6, y: 1.3, z: 0 }, 0xbfd6ff, 3, .4, .12);
    });
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); saltNames(bonus);
}
/* Bonus: word equations fall in; pick the salt they make. */
function saltNames(host) {
  miniGame(host, {
    title: L("Name That Salt", "Nombra la sal"), how: L("Read the two reactants and press 1, 2 or 3 (or tap) for the salt they make.", "Lee los reactivos y pulsa 1, 2 o 3 (o toca) para elegir la sal."),
    keys: [["1", "1"], ["2", "2"], ["3", "3"]],
    make(api) {
      let a, b, opts, y = 0, W = 1;
      const A = Object.keys(ACIDS), B = Object.keys(BASES), pick = x => x[Math.floor(Math.random() * x.length)];
      const next = () => {
        a = pick(A); b = pick(B); y = 0; const set = new Set([saltName(a, b)]);
        while (set.size < 3) set.add(saltName(pick(A), pick(B)));
        opts = [...set].sort(() => Math.random() - .5);
      };
      next();
      return {
        key(k) { const o = opts[+k - 1]; if (o === saltName(a, b)) api.good(L("Metal from the base, ending from the acid.", "El metal viene de la base y el apellido del ácido.")); else api.bad(`${saltName(a, b)}: ${L("metal from the base, ending from the acid.", "el metal de la base y la terminación del ácido.")}`); next(); },
        tap(px) { this.key(String(Math.min(3, 1 + Math.floor(px / W * 3)))); },
        step(dt) { y += dt * .08; if (y > 1) next(); },
        draw(g, w, hh) {
          W = w; g.fillStyle = "#141d33"; g.fillRect(0, 0, w, hh); g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "800 15px system-ui";
          g.fillText(ACIDS[a].name(), w / 2, 30 + y * hh * .35); g.fillText("+ " + BASES[b].name(), w / 2, 52 + y * hh * .35);
          opts.forEach((o, i) => { const x = i * w / 3 + 6, bw = w / 3 - 12; g.fillStyle = "#24345c"; g.fillRect(x, hh - 76, bw, 62); g.fillStyle = "#ffd54a"; g.font = "800 13px system-ui"; g.fillText(String(i + 1), x + bw / 2, hh - 56); g.fillStyle = "#fff"; const p = o.split(" "); g.fillText(p[0], x + bw / 2, hh - 39); g.fillText(p.slice(1).join(" "), x + bw / 2, hh - 23); });
        },
      };
    },
  });
}
