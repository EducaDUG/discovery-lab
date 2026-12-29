/* Water Station: choose a sample and apparatus, control heat and cooling, then test what you collected.
   Bonus: Catch the Vapour. */
import { L, T, C, loadThree, makeStage, labSet, hud, h, button, choice, row, slider, std, mesh, sfx, reduced, photoNotes, creditsHTML, miniGame } from "../../../../../../../../engine/lab-kit.js?v=1";
import { worldSet } from "../../../../../../../../engine/lab-world.js?v=5";
import { stillScene } from "../sim-castaway-still/lab.js?v=1";

const CREDITS = () => creditsHTML([
  [L("Salt ponds, Manaure", "Salinas de Manaure"), "Anfecaro", "CC0", ""],
  [L("Muddy water", "Agua con barro"), "EST blueprint", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0"],
  [L("Distillation apparatus", "Aparato de destilación"), "Baminnick", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0"],
]);
export function orient(host) {
  host.innerHTML = `<svg viewBox="0 0 320 140" style="width:100%;height:auto" role="img" aria-label="${L("Heat makes liquid evaporate and cooling makes the vapour condense", "El calor evapora el líquido y el frío condensa el vapor")}">
  <circle cx="55" cy="85" r="34" fill="none" stroke="currentColor" stroke-width="3"/><path d="M22 90a34 34 0 0 0 66 0Z" fill="#2f86d6"/>
  <path d="M55 51V30h60l120 55" fill="none" stroke="currentColor" stroke-width="3"/><rect x="132" y="35" width="80" height="24" rx="6" transform="rotate(25 172 47)" fill="#35a7ff" opacity=".35"/>
  <path d="M235 85v14M215 100v30h42v-30" fill="none" stroke="currentColor" stroke-width="3"/><path d="M217 115h38v13h-38Z" fill="#7cc4ff"/>
  <path d="M55 138c-12-6-8-16 0-22 8 6 12 16 0 22Z" fill="#ff8a3d"/>
  <g font-size="11" font-weight="800" fill="currentColor"><text x="92" y="76">${L("evaporate", "evaporar")}</text><text x="150" y="22">${L("condense", "condensar")}</text><text x="262" y="122">${L("collect", "recoger")}</text></g></svg>`;
}
export function observation(host, sim) {
  photoNotes(host, sim, [
    { id: "salt", src: "photos/salt.jpg", alt: L("Salt evaporation ponds", "Salinas"), note: L("Shallow ponds in the Sun. The water leaves; white solid stays behind.", "Estanques poco profundos al sol. El agua se va y queda un sólido blanco.") },
    { id: "mud", src: "photos/mud.jpg", alt: L("Muddy water", "Agua con barro"), note: L("Some things in water can be seen. Others, like salt, cannot.", "Algunas cosas del agua se ven. Otras, como la sal, no.") },
    { id: "distil", src: "photos/distil.jpg", alt: L("Laboratory distillation apparatus", "Aparato de destilación"), note: L("One end is heated. The long sloping tube has a second, outer layer.", "Un extremo se calienta. El tubo inclinado tiene una segunda capa exterior.") },
  ], CREDITS());
}
const SAMPLES = { sea: { col: 0x2f86d6, name: () => L("Sea water", "Agua de mar"), solid: () => L("white salt", "sal blanca") }, ink: { col: 0x3a2f8f, name: () => L("Blue ink", "Tinta azul"), solid: () => L("blue dye", "colorante azul") }, mud: { col: 0x8a6a42, name: () => L("Muddy salt water", "Agua salada con barro"), solid: () => L("mud and salt", "barro y sal") } };

export function investigate(host, sim) {
  host.innerHTML = "";
  const s = sim.state; s.done = s.done || {};
  let sample = "sea", mode = "distil", heat = .6, cool = .6, left = 1, got = 0, temp = 20, running = false, peak = 20, stage = null, scene = null, boil = false;
  const ui = hud(host, { store: s, save: () => sim.saveState(), ranks: [L("Trainee", "Aprendiz"), L("Technician", "Técnico"), L("Engineer", "Ingeniero"), L("Water Chief", "Jefe del agua")],
    missions: [["clean", L("Make pure water from 2 samples", "Obtén agua pura de 2 muestras")], ["compare", L("Compare strong and weak cooling", "Compara enfriar mucho y poco")], ["evap", L("Try evaporation", "Prueba la evaporación")]] });
  const tc = ui.chip(L("Thermometer", "Termómetro")), vc = ui.chip(L("Collected", "Recogido"));
  const hs = slider(L("Burner", "Mechero"), { min: 20, max: 100, step: 20, value: 60, fmt: v => v + "%" }, v => heat = v / 100);
  const cs = slider(L("Condenser cold water", "Agua fría del refrigerante"), { min: 0, max: 100, step: 20, value: 60, fmt: v => v + "%" }, v => cool = v / 100);
  const go = button(L("Start heating", "Empezar a calentar"), () => { if (running) return; left = 1; got = 0; temp = 20; peak = 20; running = true; go.disabled = true; ui.msg(L("Heating. Watch the thermometer and the end of the tube.", "Calentando. Vigila el termómetro y el final del tubo.")); }, "go");
  ui.dock.append(choice(L("1. Sample (100 ml)", "1. Muestra (100 ml)"), Object.entries(SAMPLES).map(([k, v]) => [k, v.name()]), sample, v => { sample = v; stop(); build(); }),
    choice(L("2. Apparatus", "2. Montaje"), [["distil", L("Distillation", "Destilación")], ["evap", L("Evaporation", "Evaporación")]], mode, v => { mode = v; stop(); }),
    row(L("3. Settings, then start", "3. Ajustes y empieza"), hs, cs, go));
  function stop() { running = false; go.disabled = false; left = 1; got = 0; temp = 20; boil = false; }
  function finish() {
    running = false; go.disabled = false; boil = false;
    const ml = mode === "distil" ? Math.round(got * 90) : 0;
    const liquid = mode === "evap" ? L("none: it went into the air", "nada: se fue al aire") : ml > 0 ? L("clear, colourless", "transparente, incolora") : L("none collected", "no se recogió");
    sim.recordTrial({ sample: SAMPLES[sample].name(), method: mode === "distil" ? L("distillation", "destilación") : L("evaporation", "evaporación"), heat: Math.round(heat * 100), cool: mode === "distil" ? Math.round(cool * 100) : "-", temp: Math.round(peak), water: ml, liquid, residue: SAMPLES[sample].solid() });
    if (mode === "evap") ui.done("evap");
    if (mode === "distil" && ml >= 50) { s.done[sample] = true; if (Object.keys(s.done).length >= 2) ui.done("clean"); }
    if (mode === "distil") { if (cool >= .8) s.strong = true; if (cool <= .4) s.weak = true; if (s.strong && s.weak) ui.done("compare"); }
    sim.saveState();
    ui.msg(mode === "evap" ? L(`Only the solid is left (${SAMPLES[sample].solid()}). The water was lost.`, `Solo queda el sólido (${SAMPLES[sample].solid()}). El agua se perdió.`) : L(`${ml} ml of clear water collected from 100 ml. ${SAMPLES[sample].solid()} stayed in the flask.`, `${ml} ml de agua transparente de 100 ml. En el matraz quedó: ${SAMPLES[sample].solid()}.`), mode === "distil" && ml < 50 ? "bad" : "good");
  }
  const clock = setInterval(() => {
    if (!ui.root.isConnected) return clearInterval(clock);
    if (!ui.root.offsetParent) return;
    if (running) {
      temp = Math.min(100, temp + heat * 6); peak = Math.max(peak, temp); boil = temp >= 100;
      if (boil) { const d = Math.min(left, heat * .018); left -= d; got = Math.min(1, got + d * (mode === "distil" ? Math.min(1, cool / Math.max(.2, heat) * .9) : 0)); if (left <= .001) { left = 0; finish(); } }
    }
    tc.set(Math.round(temp) + " °C"); vc.set(Math.round(got * 90) + " ml");
  }, 100);
  function build() {
    if (!stage) return; if (scene) stage.scene.remove(scene.group); scene = stillScene(stage, { water: SAMPLES[sample].col });
    scene.group.children[0].children.at(-1).material.color.copy(C(0x9fd4ff));   /* the distillate is always clear */
  }
  ui.msg(L("Choose a sample and a method, then start.", "Elige muestra y método y empieza."));
  loadThree().then(() => {
    stage = makeStage(ui.view, { cam: { theta: .1, phi: 1.3, dist: 6.6, target: [0, 1.35, 0] }, limits: { minDist: 4, maxDist: 11 }, swayAmp: .1 });
    if (!stage) return;
    worldSet(stage, { theme: "hall", radius: 3.4 }); build();
    stage.onFrame.push((dt, t) => scene.update(t, { mode, heat: running ? heat : 0, cool, left, got, solids: true, boiling: boil }));
  });
  const bonus = h("div"); bonus.style.marginTop = "var(--sp-5)"; host.append(bonus); vapourCatch(bonus);
}

/* Bonus: slide the cold plate under the rising vapour. Vapour that hits cold glass condenses; salt never rises. */
function vapourCatch(host) {
  miniGame(host, {
    title: L("Catch the Vapour", "Atrapa el vapor"), how: L("Move the cold plate (arrow keys or tap) to condense the steam. Avoid the salt that splashes up.", "Mueve la placa fría (flechas o toca) para condensar el vapor. Evita las salpicaduras de sal."),
    keys: [["ArrowLeft", L("◀ Left", "◀ Izquierda")], ["ArrowRight", L("Right ▶", "Derecha ▶")]],
    make(api) {
      let x = .5, target = .5, t = 0, next = 0, n = 0, W = 1; const items = [], pops = [];
      return {
        key(k) { target = Math.max(.08, Math.min(.92, target + (k === "ArrowLeft" ? -.17 : .17))); },
        tap(px) { target = Math.max(.08, Math.min(.92, px / W)); },
        step(dt) {
          t += dt; x += (target - x) * Math.min(1, dt * 12);
          if (t > next) { next = t + Math.max(.55, 1.1 - t / 160); n++; items.push({ x: .1 + ((n * 37) % 83) / 100, y: 1.05, salt: n % 5 === 0, v: .2 + (n % 3) * .025 + t / 1400 }); }
          for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i]; it.y -= it.v * dt;
            if (it.y < .2 && it.y > .12 && Math.abs(it.x - x) < .11) { items.splice(i, 1); pops.push({ x: it.x, a: 1 }); if (it.salt) api.bad(L("Salt splashed over: the water is not pure. Dissolved solids do not evaporate.", "Saltó sal: el agua ya no es pura. Los sólidos disueltos no se evaporan.")); else api.good(L("Condensed: vapour cooled back into liquid.", "Condensado: el vapor se enfrió y volvió a ser líquido.")); }
            else if (it.y < -.05) { items.splice(i, 1); if (!it.salt) api.bad(L("That vapour escaped. No cold surface, no condensing.", "Ese vapor se escapó. Sin superficie fría no se condensa.")); }
          }
          pops.forEach(p => p.a -= dt * 2); while (pops[0] && pops[0].a <= 0) pops.shift();
        },
        draw(g, w, hh) {
          W = w; g.fillStyle = "#2f86d6"; g.fillRect(0, hh - 26, w, 26);
          items.forEach(it => { const px = it.x * w, py = it.y * hh;
            if (it.salt) { g.fillStyle = "#fff"; g.save(); g.translate(px, py); g.rotate(it.y * 9); g.fillRect(-9, -9, 18, 18); g.restore(); }
            else { const gr = g.createRadialGradient(px, py, 0, px, py, 24); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(160,200,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(px, py, 24, 0, 7); g.fill(); } });
          const px = x * w, py = .15 * hh; g.fillStyle = "#35a7ff"; g.beginPath(); g.roundRect ? g.roundRect(px - w * .1, py - 14, w * .2, 20, 8) : g.rect(px - w * .1, py - 14, w * .2, 20); g.fill();
          g.fillStyle = "#e8f6ff"; g.font = "800 12px system-ui"; g.textAlign = "center"; g.fillText(L("COLD", "FRÍA"), px, py);
          pops.forEach(p => { g.fillStyle = `rgba(124,196,255,${p.a})`; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(p.x * w + (i - 1) * 14, py + 20 + (1 - p.a) * 50, 5, 0, 7); g.fill(); } });
        },
      };
    },
  });
}
